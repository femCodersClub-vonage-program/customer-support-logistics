import { useQueries, useQuery } from '@tanstack/react-query';
import { PhoneCall } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useTranslations } from 'use-intl';

import { api } from '../api.ts';
import { useSession } from '../auth/session-context.ts';
import {
  ACTIVE_INCIDENT_POLL_MS,
  collectCustomerIncidentIds,
  isClosedIncidentStatus,
} from '../incident/active-incidents.ts';
import { canJoinCall } from '../incident/progress.ts';

import type { IncidentDetail } from '@csl/contracts';

export function ActiveCallBanner() {
  const t = useTranslations('activeCallBanner');
  const { pathname } = useLocation();
  const { state } = useSession();
  const customerId = state.status === 'ready' ? (state.user?.id ?? null) : null;

  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: ({ signal }) => api.listOrders({ signal }),
    enabled: customerId !== null,
    refetchInterval: ACTIVE_INCIDENT_POLL_MS,
  });

  const incidentIds = collectCustomerIncidentIds(customerId, orders);

  const results = useQueries({
    queries: incidentIds.map((id) => ({
      queryKey: ['incidents', id],
      queryFn: ({ signal }: { signal: AbortSignal }) => api.getIncident(id, { signal }),
      refetchInterval: (query: { state: { data?: IncidentDetail } }) =>
        query.state.data && isClosedIncidentStatus(query.state.data.status)
          ? false
          : ACTIVE_INCIDENT_POLL_MS,
    })),
  });

  const callableIncident = results
    .map((result) => result.data)
    .filter(
      (incident): incident is IncidentDetail => incident !== undefined && canJoinCall(incident),
    )
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];

  if (!callableIncident || pathname === `/incidents/${callableIncident.id}`) {
    return null;
  }

  return (
    <div className="active-call-banner" role="status" aria-live="polite">
      <div className="active-call-banner__inner">
        <span className="active-call-banner__icon" aria-hidden="true">
          <PhoneCall size={20} strokeWidth={2.2} />
        </span>
        <div className="active-call-banner__copy">
          <p className="active-call-banner__title">{t('title')}</p>
          <p className="active-call-banner__description">{t('description')}</p>
        </div>
        <Link to={`/call/${callableIncident.id}`} className="active-call-banner__action">
          {t('join')}
        </Link>
      </div>
    </div>
  );
}
