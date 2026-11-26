import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { CUSTOMER, apiUrl, renderApp, sessionOf } from '../test/app.tsx';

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
});
