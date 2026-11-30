import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
  CUSTOMER,
  apiError,
  apiUrl,
  incidentDetailOf,
  incidentOf,
  ordersOf,
  renderApp,
  sessionOf,
} from '../test/app.tsx';

import type { ListOrdersResponse } from '@csl/contracts';

const order: ListOrdersResponse['items'][number] = {
  id: '11111111-1111-4111-8111-111111111111',
  customerId: CUSTOMER.id,
  routeId: null,
  address: 'Calle Mayor 1',
  status: 'pending',
  createdAt: '2026-11-01T12:00:00.000Z',
  incidentId: null,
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

      expect(loading).toHaveAttribute('role', 'status');
      expect(document.querySelectorAll('.order-card[aria-hidden="true"]')).toHaveLength(3);
    } finally {
      releaseOrders();
    }

    expect(await screen.findByText('You have no orders yet.')).toBeInTheDocument();
    expect(screen.queryByText('Loading your orders...')).not.toBeInTheDocument();
    expect(document.querySelectorAll('.order-card[aria-hidden="true"]')).toHaveLength(0);
    expect(screen.getByText('No orders to show.')).toHaveAttribute('role', 'status');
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

  it('links to the open incident when the order has one', async () => {
    const incidentId = '22222222-2222-4222-8222-222222222222';

    server.use(ordersOf([{ ...order, incidentId }]), incidentOf(incidentDetailOf(incidentId)));

    renderApp('/orders');

    const link = await screen.findByRole('link', {
      name: /view my incident/i,
    });

    expect(link).toHaveAttribute('href', `/incidents/${incidentId}`);
  });

  it('links to report a problem when the order has no open incident', async () => {
    server.use(ordersOf([order]));

    renderApp('/orders');

    const link = await screen.findByRole('link', {
      name: /report a problem/i,
    });

    expect(link).toHaveAttribute('href', `/report/${order.id}`);
  });

  it('displays the order reference, address and status', async () => {
    server.use(ordersOf([order]));

    renderApp('/orders');

    expect(
      await screen.findByRole('heading', {
        name: `Order ${order.id}`,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Address: Calle Mayor 1')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByText('You have 1 order.')).toHaveAttribute('role', 'status');
  });

  it('displays an empty state when the customer has no orders', async () => {
    server.use(ordersOf());

    renderApp('/orders');

    expect(await screen.findByText('You have no orders yet.')).toBeInTheDocument();
  });

  it('displays an error message when loading orders fails', async () => {
    server.use(http.get(apiUrl('/orders'), () => apiError(500, 'INTERNAL_ERROR')));

    renderApp('/orders');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "We couldn't load your orders. Please try again.",
    );

    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
