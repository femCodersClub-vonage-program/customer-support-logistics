import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEvents } from '../lib/events/EventsProvider';

import { IncidentLive } from './IncidentLive';

import type { StreamMessage } from '../lib/events/EventsProvider';
import type { IncidentStreamEventType } from '@csl/shared-types';

const { refresh, router } = vi.hoisted(() => {
  const refresh = vi.fn();

  return {
    refresh,
    router: { refresh },
  };
});

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('../lib/events/EventsProvider', () => ({ useEvents: vi.fn() }));

const incidentId = '11111111-1111-4111-8111-111111111111';

let emit: (message: StreamMessage) => void = () => {};
let unsubscribe: () => void;

function event(type: IncidentStreamEventType, id = incidentId): StreamMessage {
  return {
    kind: 'event',
    event: {
      type,
      incidentId: id,
      updatedAt: '2026-11-21T10:00:00Z',
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  refresh.mockReset();
  unsubscribe = vi.fn(() => {});

  vi.mocked(useEvents).mockReturnValue({
    state: 'connected',
    subscribe: (listener) => {
      emit = listener;
      return unsubscribe;
    },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('IncidentLive', () => {
  it('refreshes the matching incident after a status change', () => {
    render(<IncidentLive incidentId={incidentId} />);

    act(() => emit(event('incident.status_changed')));

    expect(refresh).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(300));

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('ignores events from other incidents', () => {
    render(<IncidentLive incidentId={incidentId} />);

    act(() => emit(event('incident.status_changed', 'another-incident')));
    act(() => vi.advanceTimersByTime(300));

    expect(refresh).not.toHaveBeenCalled();
  });

  it('ignores incident creation events', () => {
    render(<IncidentLive incidentId={incidentId} />);

    act(() => emit(event('incident.created')));
    act(() => vi.advanceTimersByTime(300));

    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes after a burst of matching events only once', () => {
    render(<IncidentLive incidentId={incidentId} />);

    act(() => {
      emit(event('incident.status_changed'));
      emit(event('incident.assigned'));
      emit(event('incident.evidence_added'));
      emit(event('incident.communication_added'));
      emit(event('incident.communication_updated'));
    });

    act(() => vi.advanceTimersByTime(300));

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('refreshes after reconnecting', () => {
    render(<IncidentLive incidentId={incidentId} />);

    act(() => emit({ kind: 'reconnected' }));
    act(() => vi.advanceTimersByTime(300));

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('unsubscribes and cancels pending refresh on unmount', () => {
    const { unmount } = render(<IncidentLive incidentId={incidentId} />);

    act(() => emit(event('incident.status_changed')));

    unmount();

    act(() => vi.advanceTimersByTime(300));

    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
  });
});
