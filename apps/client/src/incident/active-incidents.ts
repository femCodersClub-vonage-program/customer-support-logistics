import { readCustomerIncidents } from './known-incidents.ts';

import type { ListOrdersResponse } from '@csl/contracts';
import type { IncidentStatus } from '@csl/shared-types';

export const ACTIVE_INCIDENT_POLL_MS = 5_000;

export function isClosedIncidentStatus(status: IncidentStatus): boolean {
  return status === 'resolved' || status === 'escalated';
}

export function collectCustomerIncidentIds(
  customerId: string | null,
  orders: ListOrdersResponse | undefined,
): string[] {
  const seen = new Set<string>();

  for (const order of orders?.items ?? []) {
    if (order.incidentId !== null) {
      seen.add(order.incidentId);
    }
  }

  if (customerId !== null) {
    for (const id of readCustomerIncidents(customerId)) {
      seen.add(id);
    }
  }

  return Array.from(seen);
}
