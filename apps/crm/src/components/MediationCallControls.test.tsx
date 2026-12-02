import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  endMediationCall,
  removeMediationParticipant,
  startMediation,
} from '../app/incidents/[id]/mediation/actions';
import { api } from '../lib/api';
import { IDLE_STATE } from '../lib/mediation';
import { CONVERSATION_ID, createFakeCallClient } from '../test/fake-call-client';
import { INCIDENT_ID } from '../test/incident-detail';
import { renderWithIntl } from '../test/render';

import { MediationCall } from './MediationCall';

vi.mock('../app/incidents/[id]/mediation/actions', () => ({
  endMediationCall: vi.fn(),
  removeMediationParticipant: vi.fn(),
  startMediation: vi.fn(),
}));

vi.mock('../lib/api', () => ({
  api: { createClientToken: vi.fn() },
}));

const OWN = 'agent-1';
const CUSTOMER = 'cust-9';
const DRIVER = 'PSTN-abc';

async function connectedCall(locale: 'en' | 'es' = 'en', callEnded = false) {
  const fake = createFakeCallClient();
  const loadClient = vi.fn(async () => fake.client);
  const requestMic = vi.fn(async () => 'granted' as const);

  renderWithIntl(
    <MediationCall
      incidentId={INCIDENT_ID}
      customerName="Lucía Pérez"
      driverName="Marc Soler"
      callEnded={callEnded}
      loadClient={loadClient}
      requestMic={requestMic}
    />,
    { locale },
  );

  fireEvent.click(
    screen.getByRole('button', { name: locale === 'en' ? 'Join call' : 'Unirme a la llamada' }),
  );
  await waitFor(() => expect(fake.client.serverCall).toHaveBeenCalled());
  await fake.emit('legStatusUpdate', 'call-1', 'call-1', 'ANSWERED');
  await waitFor(() => expect(fake.client.getMembers).toHaveBeenCalled());

  const memberEvent = (
    kind: 'member:invited' | 'member:joined' | 'member:left',
    userName: string,
  ) => fake.emit('memberEvent', { kind, conversationId: CONVERSATION_ID, userName });

  await memberEvent('member:joined', OWN);
  await memberEvent('member:joined', CUSTOMER);
  await memberEvent('member:joined', DRIVER);

  return { ...fake, memberEvent };
}

describe('call controls', () => {
  beforeEach(() => {
    vi.mocked(api.createClientToken)
      .mockReset()
      .mockResolvedValue({
        token: 'token-1',
        userName: OWN,
        expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
      });
    vi.mocked(endMediationCall).mockReset().mockResolvedValue(IDLE_STATE);
    vi.mocked(removeMediationParticipant).mockReset().mockResolvedValue(IDLE_STATE);
    vi.mocked(startMediation).mockReset().mockResolvedValue(IDLE_STATE);
  });

  it('only offers to end the call for everyone before joining', () => {
    renderWithIntl(
      <MediationCall
        incidentId={INCIDENT_ID}
        customerName="Lucía Pérez"
        driverName={null}
        callEnded={false}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Mute microphone' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Leave the call' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'End call for everyone' })).toBeInTheDocument();
  });

  describe('mute', () => {
    it('mutes and unmutes the agent, and shows it as pressed', async () => {
      const { client } = await connectedCall();
      const mute = screen.getByRole('button', { name: 'Mute microphone' });

      expect(mute).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(mute);
      await waitFor(() => expect(client.mute).toHaveBeenCalledWith('call-1'));
      await waitFor(() => expect(mute).toHaveAttribute('aria-pressed', 'true'));
      expect(screen.getByText('Your microphone is muted')).toBeInTheDocument();

      fireEvent.click(mute);
      await waitFor(() => expect(client.unmute).toHaveBeenCalledWith('call-1'));
      await waitFor(() => expect(mute).toHaveAttribute('aria-pressed', 'false'));
    });

    it('stays as it was when the SDK fails', async () => {
      const { client } = await connectedCall();

      client.mute.mockRejectedValue(new Error('no'));
      fireEvent.click(screen.getByRole('button', { name: 'Mute microphone' }));

      await waitFor(() => expect(client.mute).toHaveBeenCalled());
      expect(screen.getByRole('button', { name: 'Mute microphone' })).toHaveAttribute(
        'aria-pressed',
        'false',
      );
    });
  });

  describe('duration', () => {
    it('counts the time outside the status region', async () => {
      const start = Date.now();
      const now = vi.spyOn(Date, 'now').mockReturnValue(start);

      try {
        await connectedCall();

        expect(screen.getByText('00:00')).toBeInTheDocument();

        now.mockReturnValue(start + 75_000);

        const duration = await screen.findByText('01:15', {}, { timeout: 3_000 });

        expect(duration.closest('time')).toHaveAttribute('datetime', 'PT75S');
        expect(screen.getByRole('status')).not.toContainElement(duration);
        expect(duration.closest('[aria-live]')).toBeNull();
      } finally {
        now.mockRestore();
      }
    });
  });

  describe('leave', () => {
    it('hangs up this browser and leaves the others on the call', async () => {
      const { client } = await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: 'Leave the call' }));

      await waitFor(() => expect(client.hangup).toHaveBeenCalledWith('call-1'));
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Call ended'));
      expect(endMediationCall).not.toHaveBeenCalled();
      expect(screen.queryByRole('button', { name: 'Leave the call' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Join again' })).toBeEnabled();
    });

    it('hangs up the call that was being placed when the agent leaves while joining', async () => {
      const fake = createFakeCallClient();
      let placeCall!: (callId: string) => void;

      fake.client.serverCall.mockReturnValue(
        new Promise<string>((resolve) => {
          placeCall = resolve;
        }),
      );

      renderWithIntl(
        <MediationCall
          incidentId={INCIDENT_ID}
          customerName="Lucía Pérez"
          driverName="Marc Soler"
          callEnded={false}
          loadClient={async () => fake.client}
          requestMic={async () => 'granted'}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Join call' }));
      await waitFor(() => expect(fake.client.serverCall).toHaveBeenCalled());

      fireEvent.click(screen.getByRole('button', { name: 'Leave the call' }));
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Call ended'));
      expect(fake.client.hangup).not.toHaveBeenCalled();

      await act(async () => {
        placeCall('call-late');
      });

      await waitFor(() => expect(fake.client.hangup).toHaveBeenCalledWith('call-late'));
      expect(fake.client.deleteSession).toHaveBeenCalled();
      expect(fake.listenerCount()).toBe(0);
      expect(screen.getByRole('status')).toHaveTextContent('Call ended');
      expect(screen.queryByRole('button', { name: 'Mute microphone' })).not.toBeInTheDocument();
    });
  });

  describe('end call for everyone', () => {
    it('asks first and moves the focus to the dialog', async () => {
      await connectedCall();
      const trigger = screen.getByRole('button', { name: 'End call for everyone' });

      trigger.focus();
      fireEvent.click(trigger);

      const dialog = screen.getByRole('alertdialog', { name: 'End the call for everyone?' });

      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveAccessibleDescription(/disconnected/i);
      expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
      expect(endMediationCall).not.toHaveBeenCalled();
    });

    it('does nothing when it is cancelled, and gives the focus back', async () => {
      await connectedCall();
      const trigger = screen.getByRole('button', { name: 'End call for everyone' });

      trigger.focus();
      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
      expect(endMediationCall).not.toHaveBeenCalled();
      expect(screen.getByRole('status')).toHaveTextContent('Connected');
    });

    it('is cancelled with Escape', async () => {
      await connectedCall();
      const trigger = screen.getByRole('button', { name: 'End call for everyone' });

      trigger.focus();
      fireEvent.click(trigger);
      fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });

    it('keeps the focus inside while it is open', async () => {
      await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: 'End call for everyone' }));
      const dialog = screen.getByRole('alertdialog');
      const confirm = within(dialog).getByRole('button', { name: 'End call for everyone' });

      confirm.focus();
      fireEvent.keyDown(dialog, { key: 'Tab' });
      expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();

      fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
      expect(confirm).toHaveFocus();
    });

    it('ends the call for everyone when it is confirmed', async () => {
      const { client } = await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: 'End call for everyone' }));
      fireEvent.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'End call for everyone',
        }),
      );

      await waitFor(() => expect(endMediationCall).toHaveBeenCalledWith(INCIDENT_ID));
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Call ended'));
      expect(client.hangup).not.toHaveBeenCalled();
      expect(client.deleteSession).toHaveBeenCalled();
    });

    it('keeps the focus in the dialog while it works', async () => {
      let finish!: () => void;

      vi.mocked(endMediationCall).mockReturnValue(
        new Promise((done) => {
          finish = () => done(IDLE_STATE);
        }),
      );
      await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: 'End call for everyone' }));
      const dialog = screen.getByRole('alertdialog');
      const confirm = within(dialog).getByRole('button', { name: 'End call for everyone' });
      const cancel = within(dialog).getByRole('button', { name: 'Cancel' });

      confirm.focus();
      fireEvent.click(confirm);
      await waitFor(() => expect(endMediationCall).toHaveBeenCalledTimes(1));

      await waitFor(() => expect(confirm).toHaveAttribute('aria-disabled', 'true'));
      expect(confirm).toHaveFocus();

      fireEvent.click(confirm);
      fireEvent.click(cancel);
      fireEvent.keyDown(dialog, { key: 'Escape' });
      expect(endMediationCall).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();

      fireEvent.keyDown(dialog, { key: 'Tab' });
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
      expect(cancel).toHaveFocus();

      await act(async () => {
        finish();
      });
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    });

    it('shows the error and keeps the call when Vonage fails', async () => {
      vi.mocked(endMediationCall).mockResolvedValue({ error: 'BAD_GATEWAY' });
      await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: 'End call for everyone' }));
      fireEvent.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'End call for everyone',
        }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent("Vonage couldn't place the call");
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Connected');
    });
  });

  describe('remove participant', () => {
    it.each([
      ['customer', 'Lucía Pérez'],
      ['driver', 'Marc Soler'],
    ] as const)('removes the %s only after confirming', async (role, name) => {
      await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: `Remove ${name} from the call` }));

      const dialog = screen.getByRole('alertdialog', { name: `Remove ${name} from the call?` });

      expect(dialog).toHaveTextContent(
        `${name} will be disconnected from the call and won't be able to rejoin this incident's call.`,
      );
      expect(removeMediationParticipant).not.toHaveBeenCalled();

      fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));

      await waitFor(() =>
        expect(removeMediationParticipant).toHaveBeenCalledWith(INCIDENT_ID, role),
      );
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
      expect(endMediationCall).not.toHaveBeenCalled();
      expect(screen.getByRole('status')).toHaveTextContent('Connected');
    });

    it('does nothing when it is cancelled', async () => {
      await connectedCall();
      const trigger = screen.getByRole('button', { name: 'Remove Marc Soler from the call' });

      trigger.focus();
      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(removeMediationParticipant).not.toHaveBeenCalled();
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    });

    it('is only offered for the customer and the driver, never for the agent', async () => {
      await connectedCall();

      expect(screen.getAllByRole('button', { name: /^Remove .* from the call$/ })).toHaveLength(2);
      expect(screen.queryByRole('button', { name: /support agent/i })).not.toBeInTheDocument();
    });

    it('is not offered once the participant has left', async () => {
      const { memberEvent } = await connectedCall();

      await memberEvent('member:left', DRIVER);

      expect(
        screen.queryByRole('button', { name: 'Remove Marc Soler from the call' }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Remove Lucía Pérez from the call' }),
      ).toBeInTheDocument();
    });

    it('keeps the agent connected when removing a participant emits legStatusUpdate for their leg', async () => {
      const { client, emit, memberEvent } = await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: 'Remove Marc Soler from the call' }));
      fireEvent.click(
        within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Remove' }),
      );

      await waitFor(() =>
        expect(removeMediationParticipant).toHaveBeenCalledWith(INCIDENT_ID, 'driver'),
      );

      await emit('legStatusUpdate', 'call-1', 'driver-leg-99', 'COMPLETED');
      await memberEvent('member:left', DRIVER);

      expect(screen.getByRole('status')).toHaveTextContent('Connected');
      expect(client.deleteSession).not.toHaveBeenCalled();
      expect(
        screen.getByRole('button', { name: 'Remove Lucía Pérez from the call' }),
      ).toBeInTheDocument();
    });

    it('shows the error inside the dialog when it fails', async () => {
      vi.mocked(removeMediationParticipant).mockResolvedValue({ error: 'CONFLICT' });
      await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: 'Remove Lucía Pérez from the call' }));
      fireEvent.click(
        within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Remove' }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent("This can't be done right now");
      expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    });
  });

  describe('joining again after ending for everyone', () => {
    async function endForEveryone() {
      const call = await connectedCall();

      fireEvent.click(screen.getByRole('button', { name: 'End call for everyone' }));
      fireEvent.click(
        within(screen.getByRole('alertdialog')).getByRole('button', {
          name: 'End call for everyone',
        }),
      );
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Call ended'));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Reopen the call and join' })).toBeEnabled(),
      );

      return call;
    }

    it('reopens the mediation before joining', async () => {
      const { client } = await endForEveryone();

      expect(screen.getByText(/ended for everyone/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Reopen the call and join' }));

      await waitFor(() => expect(startMediation).toHaveBeenCalledWith(INCIDENT_ID));
      await waitFor(() => expect(client.serverCall).toHaveBeenCalledTimes(2));
      expect(vi.mocked(startMediation).mock.invocationCallOrder[0]).toBeLessThan(
        client.serverCall.mock.invocationCallOrder[1] ?? 0,
      );
      await waitFor(() =>
        expect(screen.getByRole('button', { name: /In the call|Joining/ })).toBeInTheDocument(),
      );
      expect(screen.queryByText(/ended for everyone/i)).not.toBeInTheDocument();
    });

    it('does not join when the mediation cannot be reopened', async () => {
      const { client } = await endForEveryone();

      vi.mocked(startMediation).mockResolvedValue({ error: 'BAD_GATEWAY' });
      fireEvent.click(screen.getByRole('button', { name: 'Reopen the call and join' }));

      expect(await screen.findByRole('alert')).toHaveTextContent("Vonage couldn't place the call");
      expect(client.serverCall).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('button', { name: 'Reopen the call and join' })).toBeEnabled();
    });

    it('also reopens when the page loads with the call already ended', async () => {
      const fake = createFakeCallClient();

      renderWithIntl(
        <MediationCall
          incidentId={INCIDENT_ID}
          customerName="Lucía Pérez"
          driverName="Marc Soler"
          callEnded
          loadClient={async () => fake.client}
          requestMic={async () => 'granted'}
        />,
      );

      expect(screen.getByText(/ended for everyone/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Reopen the call and join' }));

      await waitFor(() => expect(startMediation).toHaveBeenCalledWith(INCIDENT_ID));
      await waitFor(() => expect(fake.client.serverCall).toHaveBeenCalled());
    });

    it('joins directly when the call was not ended for everyone', async () => {
      await connectedCall();
      fireEvent.click(screen.getByRole('button', { name: 'Leave the call' }));
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Call ended'));

      expect(screen.getByRole('button', { name: 'Join again' })).toBeEnabled();
      expect(startMediation).not.toHaveBeenCalled();
    });
  });

  it('has the controls in Spanish', async () => {
    await connectedCall('es');

    expect(screen.getByRole('button', { name: 'Silenciar micrófono' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salir de la llamada' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Quitar a Marc Soler de la llamada' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Terminar la llamada para todos' }));

    expect(
      screen.getByRole('alertdialog', { name: '¿Terminar la llamada para todos?' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
  });
});
