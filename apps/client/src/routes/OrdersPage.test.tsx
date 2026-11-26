import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { CUSTOMER, apiUrl, ordersOf, renderApp, sessionOf } from '../test/app.tsx';

import type { Order } from '@csl/shared-types';

const order: Order = {
  id: '11111111-1111-4111-8111-111111111111',
  customerId: CUSTOMER.id,
  routeId: null,
  address: 'Calle Mayor 1',
  status: 'pending',
  createdAt: '2026-11-01T12:00:00.000Z',
};
const server = setupServer(sessionOf(CUSTOMER));

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('OrdersPage', () => {
  it('shows loading skeletons until the orders are loaded', async () => {
    let releaseOrders!: () => void;

    const pendingOrders = new Promise<void>((resolve) => {
      releaseOrders = resolve;
    });

    server.use(
      http.get(apiUrl('/orders'), async () => {
        await pendingOrders;
        return HttpResponse.json({ items: [] });
      }),
    );

    renderApp('/orders');

    try {
      const loading = await screen.findByText('Loading your orders...');
      const status = loading.closest('[role="status"]');

      expect(status).not.toBeNull();
      expect(status?.querySelectorAll('.order-card[aria-hidden="true"]')).toHaveLength(3);
    } finally {
      releaseOrders();
    }
    expect(await screen.findByText('You have no orders yet.')).toBeInTheDocument();
    expect(screen.queryByText('Loading your orders...')).not.toBeInTheDocument();
  });

  it('displays the order date in English', async () => {
    server.use(ordersOf([order]));

    renderApp('/orders', 'en');

    expect(await screen.findByText('November 1, 2026')).toBeInTheDocument();
  });

  it('displays the order date in Spanish', async () => {
    server.use(ordersOf([order]));

    renderApp('/orders', 'es');

    expect(await screen.findByText('1 de noviembre de 2026')).toBeInTheDocument();
  });
});
