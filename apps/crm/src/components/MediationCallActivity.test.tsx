import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { api } from '../lib/api';
import { createFakeCallClient } from '../test/fake-call-client';
import { INCIDENT_ID } from '../test/incident-detail';
import { renderWithIntl } from '../test/render';

import { MediationCall } from './MediationCall';
import { MediationCallActivityProvider, MediationViewIncidentLink } from './MediationCallActivity';

vi.mock('../lib/api', () => ({
  api: { createClientToken: vi.fn() },
}));

vi.mock('../app/incidents/[id]/mediation/actions', () => ({
  endMediationCall: vi.fn(),
  removeMediationParticipant: vi.fn(),
  startMediation: vi.fn(),
}));

describe('MediationCallActivity', () => {
  beforeEach(() => {
    vi.mocked(api.createClientToken).mockResolvedValue({
      token: 'token-1',
      userName: 'agent-1',
      expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    });
  });

  it('opens View full incident in the same tab when idle, in a new tab during an active call, and guards beforeunload only while in call', async () => {
    const fake = createFakeCallClient();

    renderWithIntl(
      <MediationCallActivityProvider>
        <MediationViewIncidentLink incidentId={INCIDENT_ID} />
        <MediationCall
          incidentId={INCIDENT_ID}
          customerName="Lucía Pérez"
          driverName="Marc Soler"
          callEnded={false}
          loadClient={async () => fake.client}
          requestMic={async () => 'granted'}
        />
      </MediationCallActivityProvider>,
    );

    const idleLink = screen.getByRole('link', { name: 'View full incident' });
    expect(idleLink).toHaveAttribute('href', `/incidents/${INCIDENT_ID}`);
    expect(idleLink).not.toHaveAttribute('target');

    const idleUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(idleUnload);
    expect(idleUnload.defaultPrevented).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Join call' }));
    await waitFor(() => expect(fake.client.serverCall).toHaveBeenCalled());
    await fake.emit('legStatusUpdate', 'call-1', 'call-1', 'ANSWERED');

    const activeLink = screen.getByRole('link', { name: 'View full incident' });
    expect(activeLink).toHaveAttribute('href', `/incidents/${INCIDENT_ID}`);
    expect(activeLink).toHaveAttribute('target', '_blank');
    expect(activeLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(activeLink).toHaveAttribute(
      'title',
      'Opens the full incident in a new tab so the call stays connected',
    );

    const activeUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(activeUnload);
    expect(activeUnload.defaultPrevented).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Leave the call' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Call ended'));

    await waitFor(() => {
      const endedLink = screen.getByRole('link', { name: 'View full incident' });
      expect(endedLink).not.toHaveAttribute('target');
      expect(endedLink).not.toHaveAttribute('rel');
    });

    const endedUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(endedUnload);
    expect(endedUnload.defaultPrevented).toBe(false);
  });

  it('uses the Spanish tooltip when opening in a new tab during a call', async () => {
    const fake = createFakeCallClient();

    renderWithIntl(
      <MediationCallActivityProvider>
        <MediationViewIncidentLink incidentId={INCIDENT_ID} />
        <MediationCall
          incidentId={INCIDENT_ID}
          customerName="Lucía Pérez"
          driverName="Marc Soler"
          callEnded={false}
          loadClient={async () => fake.client}
          requestMic={async () => 'granted'}
        />
      </MediationCallActivityProvider>,
      { locale: 'es' },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Unirme a la llamada' }));
    await waitFor(() => expect(fake.client.serverCall).toHaveBeenCalled());

    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Ver ficha completa' })).toHaveAttribute(
        'title',
        'Abre la ficha en una pestaña nueva para no cortar la llamada',
      ),
    );
  });
});
