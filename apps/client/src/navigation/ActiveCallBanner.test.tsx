import { screen } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
  CUSTOMER,
  incidentDetailOf,
  incidentOf,
  ordersOf,
  renderApp,
  sessionOf,
} from '../test/app.tsx';

import type { ListOrdersResponse } from '@csl/contracts';

const INCIDENT_ID = '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d';
const ORDER: ListOrdersResponse['items'][number] = {
  id: '3c4d5e6f-0000-4000-8000-000000000001',
  customerId: CUSTOMER.id,
  routeId: null,
  address: 'Calle Mayor 1, Madrid',
  status: 'delivered',
  createdAt: '2026-11-20T09:30:00.000Z',
  incidentId: INCIDENT_ID,
};

const INVITE = {
  url: `https://client.test/call/${INCIDENT_ID}`,
  sentAt: '2026-11-20T10:15:00.000Z',
};

const server = setupServer(sessionOf(CUSTOMER));

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  localStorage.clear();
  server.resetHandlers();
});
afterAll(() => server.close());

describe('ActiveCallBanner', () => {
  it('shows a join notification on the orders page when a mediation call is ready', async () => {
    server.use(
      ordersOf([ORDER]),
      incidentOf(
        incidentDetailOf(INCIDENT_ID, {
          status: 'in_mediation',
          mediationInvite: INVITE,
        }),
      ),
    );

    renderApp('/orders', 'en');

    expect(await screen.findByText('Your mediation call is ready')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Join the call' })).toHaveAttribute(
      'href',
      `/call/${INCIDENT_ID}`,
    );
  });

  it('renders the notification in Spanish', async () => {
    server.use(
      ordersOf([ORDER]),
      incidentOf(
        incidentDetailOf(INCIDENT_ID, {
          status: 'in_mediation',
          mediationInvite: INVITE,
        }),
      ),
    );

    renderApp('/orders', 'es');

    expect(await screen.findByText('Tu llamada de mediación está lista')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Unirme a la llamada' })).toHaveAttribute(
      'href',
      `/call/${INCIDENT_ID}`,
    );
  });

  it('stays hidden when the incident has no mediation invite yet', async () => {
    server.use(
      ordersOf([ORDER]),
      incidentOf(
        incidentDetailOf(INCIDENT_ID, {
          status: 'in_mediation',
          mediationInvite: null,
        }),
      ),
    );

    renderApp('/orders', 'en');

    expect(await screen.findByRole('link', { name: /view my incident/i })).toBeInTheDocument();
    expect(screen.queryByText('Your mediation call is ready')).not.toBeInTheDocument();
  });

  it('does not duplicate the join call banner on the incident page itself', async () => {
    server.use(
      ordersOf([ORDER]),
      incidentOf(
        incidentDetailOf(INCIDENT_ID, {
          status: 'in_mediation',
          mediationInvite: INVITE,
        }),
      ),
    );

    renderApp(`/incidents/${INCIDENT_ID}`, 'en');

    expect(await screen.findByRole('link', { name: 'Join the call' })).toHaveAttribute(
      'href',
      `/call/${INCIDENT_ID}`,
    );
    expect(screen.queryByText('Your mediation call is ready')).not.toBeInTheDocument();
  });
});
