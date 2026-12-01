import { within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { createTranslator } from 'next-intl';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { getMessages } from '../../../i18n/messages';
import { renderWithIntl } from '../../../test/render';
import { server } from '../../../test/server';

import IncidentPage from './page';

import type { IncidentDetail } from '@csl/contracts';
import type { IncidentEvent, Locale } from '@csl/shared-types';

const { mockGetLocale, mockGetTranslations } = vi.hoisted(() => ({
  mockGetLocale: vi.fn(),
  mockGetTranslations: vi.fn(),
}));

vi.mock('next-intl/server', () => ({
  getLocale: mockGetLocale,
  getTranslations: mockGetTranslations,
}));

vi.mock('next/headers', () => ({
  cookies: () => Promise.resolve({ toString: () => 'csl_session=test-session' }),
  headers: () => Promise.resolve({ get: () => null }),
}));

vi.mock('../../../components/IncidentActions', () => ({
  IncidentActions: () => <div>Actions</div>,
}));

vi.mock('../../../components/IncidentLive', () => ({
  IncidentLive: () => null,
}));

const incidentId = '11111111-1111-4111-8111-111111111111';

const incident: IncidentDetail = {
  id: incidentId,
  orderId: '22222222-2222-4222-8222-222222222222',
  type: 'not_delivered',
  status: 'open',
  agentId: '33333333-3333-4333-8333-333333333333',
  resolution: null,
  createdAt: '2026-11-15T10:00:00.000Z',
  updatedAt: '2026-11-15T10:30:00.000Z',
  closedAt: null,
  description: null,
  order: {
    id: '22222222-2222-4222-8222-222222222222',
    customerId: '44444444-4444-4444-8444-444444444444',
    routeId: null,
    address: 'Main Street 10',
    status: 'failed',
    createdAt: '2026-11-14T10:00:00.000Z',
  },
  customer: {
    id: '44444444-4444-4444-8444-444444444444',
    name: 'Test Customer',
    phone: '+34600000000',
    locale: 'en',
  },
  driver: null,
  events: [
    {
      id: '55555555-5555-4555-8555-555555555555',
      incidentId,
      kind: 'status_changed',
      fromStatus: null,
      toStatus: 'open',
      actor: 'system',
      actorId: null,
      reason: 'Incident created',
      occurredAt: '2026-11-15T10:00:00.000Z',
    },
    {
      id: '66666666-6666-4666-8666-666666666666',
      incidentId,
      kind: 'driver_replied',
      fromStatus: 'notified',
      toStatus: 'notified',
      actor: 'driver',
      actorId: null,
      reason: 'resolve_with_store',
      occurredAt: '2026-11-15T10:05:00.000Z',
    },
  ],
  communications: [],
  evidence: [],
  mediationInvite: null,
};

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  server.resetHandlers();
  vi.clearAllMocks();
});

afterAll(() => {
  server.close();
});

describe('IncidentPage', () => {
  it('loads the incident through the API and renders its details', async () => {
    let requestCookie: string | null = null;

    mockGetLocale.mockResolvedValue('en');
    mockGetTranslations.mockResolvedValue((key: string, values?: { id?: string }) => {
      if (key === 'title') {
        return 'Incident';
      }

      if (key === 'reference') {
        return `Incident ${values?.id}`;
      }

      if (key === 'type.not_delivered') {
        return 'Not delivered';
      }

      if (key === 'actor.system') {
        return 'System';
      }

      return key;
    });

    server.use(
      http.get('http://localhost:3000/incidents/:id', ({ request, params }) => {
        expect(params.id).toBe(incidentId);
        requestCookie = request.headers.get('cookie');

        return HttpResponse.json(incident);
      }),
      http.get('http://localhost:3000/incidents/:id/evidence', () => HttpResponse.json([])),
      http.get('http://localhost:3000/auth/me', () =>
        HttpResponse.json({
          role: 'agent',
          id: '5eed0000-0000-4000-8000-0000000000a1',
          name: 'Marta Vidal',
        }),
      ),
    );

    const page = await IncidentPage({
      params: Promise.resolve({ id: incidentId }),
    });

    const { getByRole, getByText } = renderWithIntl(page);

    expect(await getByRole('heading', { name: 'Incident' })).toBeTruthy();
    expect(getByText(`Incident ${incidentId}`)).toBeTruthy();
    expect(getByText('Test Customer')).toBeTruthy();
    expect(getByText('Main Street 10')).toBeTruthy();
    expect(getByText(/Incident created/)).toBeTruthy();
    expect(getByText(/driverReply\.resolve_with_store/)).toBeTruthy();
    expect(requestCookie).toBe('csl_session=test-session');
  });

  const allTimelineEvents: IncidentEvent[] = [
    {
      id: 'e-01',
      incidentId,
      kind: 'status_changed',
      fromStatus: null,
      toStatus: 'open',
      actor: 'customer',
      actorId: null,
      reason: null,
      occurredAt: '2026-11-15T10:00:00.000Z',
    },
    {
      id: 'e-02',
      incidentId,
      kind: 'evidence_uploaded',
      fromStatus: 'open',
      toStatus: 'open',
      actor: 'customer',
      actorId: null,
      reason: null,
      occurredAt: '2026-11-15T10:01:00.000Z',
    },
    {
      id: 'e-03',
      incidentId,
      kind: 'assigned',
      fromStatus: 'open',
      toStatus: 'open',
      actor: 'agent',
      actorId: null,
      reason: null,
      occurredAt: '2026-11-15T10:02:00.000Z',
    },
    {
      id: 'e-04',
      incidentId,
      kind: 'status_changed',
      fromStatus: 'open',
      toStatus: 'notified',
      actor: 'agent',
      actorId: null,
      reason: null,
      occurredAt: '2026-11-15T10:03:00.000Z',
    },
    {
      id: 'e-05',
      incidentId,
      kind: 'driver_notification_resent',
      fromStatus: 'notified',
      toStatus: 'notified',
      actor: 'agent',
      actorId: null,
      reason: null,
      occurredAt: '2026-11-15T10:04:00.000Z',
    },
    {
      id: 'e-06',
      incidentId,
      kind: 'driver_replied',
      fromStatus: 'notified',
      toStatus: 'notified',
      actor: 'driver',
      actorId: null,
      reason: 'resolve_with_store',
      occurredAt: '2026-11-15T10:05:00.000Z',
    },
    {
      id: 'e-07',
      incidentId,
      kind: 'status_changed',
      fromStatus: 'notified',
      toStatus: 'in_mediation',
      actor: 'driver',
      actorId: null,
      reason: 'request_mediation',
      occurredAt: '2026-11-15T10:06:00.000Z',
    },
    {
      id: 'e-08',
      incidentId,
      kind: 'driver_joined',
      fromStatus: 'in_mediation',
      toStatus: 'in_mediation',
      actor: 'driver',
      actorId: null,
      reason: null,
      occurredAt: '2026-11-15T10:07:00.000Z',
    },
    {
      id: 'e-09',
      incidentId,
      kind: 'driver_unreachable',
      fromStatus: 'in_mediation',
      toStatus: 'in_mediation',
      actor: 'system',
      actorId: null,
      reason: 'no_answer_after_retries',
      occurredAt: '2026-11-15T10:08:00.000Z',
    },
    {
      id: 'e-10',
      incidentId,
      kind: 'participant_removed',
      fromStatus: 'in_mediation',
      toStatus: 'in_mediation',
      actor: 'agent',
      actorId: null,
      reason: 'driver',
      occurredAt: '2026-11-15T10:09:00.000Z',
    },
    {
      id: 'e-11',
      incidentId,
      kind: 'participant_removed',
      fromStatus: 'in_mediation',
      toStatus: 'in_mediation',
      actor: 'agent',
      actorId: null,
      reason: 'customer',
      occurredAt: '2026-11-15T10:10:00.000Z',
    },
    {
      id: 'e-12',
      incidentId,
      kind: 'mediation_call_ended',
      fromStatus: 'in_mediation',
      toStatus: 'in_mediation',
      actor: 'agent',
      actorId: null,
      reason: null,
      occurredAt: '2026-11-15T10:11:00.000Z',
    },
    {
      id: 'e-13',
      incidentId,
      kind: 'mediation_reopened',
      fromStatus: 'in_mediation',
      toStatus: 'in_mediation',
      actor: 'agent',
      actorId: null,
      reason: null,
      occurredAt: '2026-11-15T10:12:00.000Z',
    },
    {
      id: 'e-14',
      incidentId,
      kind: 'status_changed',
      fromStatus: 'in_mediation',
      toStatus: 'escalated',
      actor: 'agent',
      actorId: null,
      reason: 'follow_up_needed: hellooo',
      occurredAt: '2026-11-15T10:13:00.000Z',
    },
    {
      id: 'e-15',
      incidentId,
      kind: 'status_changed',
      fromStatus: 'in_mediation',
      toStatus: 'escalated',
      actor: 'agent',
      actorId: null,
      reason: 'follow_up_needed',
      occurredAt: '2026-11-15T10:14:00.000Z',
    },
    {
      id: 'e-16',
      incidentId,
      kind: 'status_changed',
      fromStatus: 'escalated',
      toStatus: 'resolved',
      actor: 'agent',
      actorId: null,
      reason: 'Left with neighbour',
      occurredAt: '2026-11-15T10:15:00.000Z',
    },
  ];

  it.each([
    {
      locale: 'es' as Locale,
      orderHeading: 'Pedido',
      orderStatus: 'No entregado',
      expectedEntries: [
        'Incidencia creada',
        'Evidencia subida',
        'Incidencia asignada',
        'Abierta → Notificada',
        'Aviso reenviado al repartidor',
        'Lo resuelve con la tienda',
        'Notificada → En mediación — Pide una llamada a tres',
        'El repartidor se unió a la llamada',
        'No se pudo contactar con el repartidor tras varios intentos',
        'Repartidor expulsado de la llamada',
        'Cliente expulsado de la llamada',
        'Llamada de mediación terminada para todos',
        'Llamada de mediación reabierta',
        'En mediación → Escalada — Necesita seguimiento: hellooo',
        'En mediación → Escalada — Necesita seguimiento',
        'Escalada → Resuelta — Left with neighbour',
      ],
    },
    {
      locale: 'en' as Locale,
      orderHeading: 'Order',
      orderStatus: 'Failed',
      expectedEntries: [
        'Incident created',
        'Evidence uploaded',
        'Incident assigned',
        'Open → Notified',
        'Driver notification resent',
        'Solving it with the store',
        'Notified → In mediation — Asks for a three-way call',
        'Driver joined the call',
        'Driver could not be reached after retries',
        'Driver removed from the call',
        'Customer removed from the call',
        'Mediation call ended for everyone',
        'Mediation call reopened',
        'In mediation → Escalated — Follow-up needed: hellooo',
        'In mediation → Escalated — Follow-up needed',
        'Escalated → Resolved — Left with neighbour',
      ],
    },
  ])(
    'renders localized timeline events, structured reasons, and order status in $locale',
    async ({ locale, orderHeading, orderStatus, expectedEntries }) => {
      const messages = getMessages(locale);
      mockGetLocale.mockResolvedValue(locale);
      mockGetTranslations.mockImplementation((namespace: 'incident' | 'mediation.summary') =>
        Promise.resolve(createTranslator({ locale, messages, namespace })),
      );

      server.use(
        http.get('http://localhost:3000/incidents/:id', () =>
          HttpResponse.json({ ...incident, events: allTimelineEvents }),
        ),
        http.get('http://localhost:3000/incidents/:id/evidence', () => HttpResponse.json([])),
        http.get('http://localhost:3000/auth/me', () =>
          HttpResponse.json({
            role: 'agent',
            id: '5eed0000-0000-4000-8000-0000000000a1',
            name: 'Marta Vidal',
          }),
        ),
      );

      const page = await IncidentPage({ params: Promise.resolve({ id: incidentId }) });
      const { getAllByRole, getByRole } = renderWithIntl(page, { locale });

      const orderSection = getByRole('region', { name: orderHeading });
      expect(within(orderSection).getByText(orderStatus)).toBeTruthy();

      const items = getAllByRole('listitem').map((item) => item.textContent ?? '');

      expect(items).toHaveLength(expectedEntries.length);

      for (const [index, expected] of expectedEntries.entries()) {
        expect(items[index]).toContain(expected);
      }

      const fullTimelineText = items.join('\n');
      expect(fullTimelineText).not.toContain('in_mediation');
      expect(fullTimelineText).not.toContain('follow_up_needed');
      expect(fullTimelineText).not.toContain('no_answer_after_retries');
    },
  );
});
