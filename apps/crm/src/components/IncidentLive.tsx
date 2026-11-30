'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useEvents } from '../lib/events/EventsProvider';

import type { IncidentStreamEventType } from '@csl/shared-types';

const REFRESH_EVENTS = new Set<IncidentStreamEventType>([
  'incident.status_changed',
  'incident.assigned',
  'incident.evidence_added',
  'incident.communication_added',
  'incident.communication_updated',
]);

const REFRESH_DELAY_MS = 300;

interface IncidentLiveProps {
  incidentId: string;
}

export function IncidentLive({ incidentId }: IncidentLiveProps) {
  const router = useRouter();
  const { subscribe } = useEvents();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const refreshSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        router.refresh();
      }, REFRESH_DELAY_MS);
    };

    const unsubscribe = subscribe((message) => {
      if (message.kind === 'reconnected') {
        refreshSoon();
        return;
      }

      if (message.event.incidentId === incidentId && REFRESH_EVENTS.has(message.event.type)) {
        refreshSoon();
      }
    });

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [incidentId, router, subscribe]);

  return null;
}
