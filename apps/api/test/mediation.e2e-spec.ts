import {
  apiErrorResponseSchema,
  communicationSchema,
  startMediationResponseSchema,
} from '@csl/contracts';
import { and, asc, eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { communications, incidentEvents, incidents } from '../src/database/schema/index.js';
import { mediationKeys } from '../src/incidents/mediation-keys.js';
import { STALE_QUEUED_CALL_MS } from '../src/incidents/mediation.service.js';
import { VonageRequestError } from '../src/vonage/vonage.errors.js';

import { createTestApp, resetDatabase, waitForLockWait } from './fixtures/app.js';
import { sessionCookiesFor } from './fixtures/auth.js';
import { actor, ids, seed } from './fixtures/seed.js';
import { vonageFixture } from './fixtures/vonage/index.js';
import { signVonageJwt } from './fixtures/vonage/sign.js';

import type { TestApp } from './fixtures/app.js';
import type { ApiErrorResponse } from '@csl/contracts';
import type { IncidentStatus } from '@csl/shared-types';

const DRIVER_PHONE = '+34600000009';

const CUSTOMER_PHONE = '+34600000001';

const driverPromptNcco = (incidentId: string, orderId: string) => [
  {
    action: 'talk',
    text: `Incidencia en el pedido ${orderId}. Pulse 1 para conectar con soporte.`,
    language: 'es-ES',
  },
  {
    action: 'input',
    type: ['dtmf'],
    dtmf: { maxDigits: 1, timeOut: 8 },
    eventUrl: [`https://csl.test/webhooks/voice/input?incident=${incidentId}`],
  },
];

describe('Mediation (e2e)', () => {
  let testApp: TestApp;
  let cookie: Record<keyof typeof actor, string>;

  const http = () => request(testApp.app.getHttpServer());

  const startMediation = (incidentId: string, as: string = cookie.agentA) =>
    http().post(`/incidents/${incidentId}/mediation`).set('Cookie', as);

  const callDriver = (incidentId: string, as: string = cookie.agentA) =>
    http().post(`/incidents/${incidentId}/mediation/driver-call`).set('Cookie', as);

  const endCall = (incidentId: string, as: string = cookie.agentA) =>
    http().post(`/incidents/${incidentId}/mediation/end`).set('Cookie', as);

  const removeParticipant = (incidentId: string, participant: string, as: string = cookie.agentA) =>
    http()
      .post(`/incidents/${incidentId}/mediation/participants/${participant}/remove`)
      .set('Cookie', as);

  const expectError = (body: unknown, code: ApiErrorResponse['error']['code']) => {
    expect(apiErrorResponseSchema.parse(body).error.code).toBe(code);
  };

  const incidentRow = async (incidentId: string) => {
    const [row] = await testApp.db.select().from(incidents).where(eq(incidents.id, incidentId));

    return row!;
  };

  const updateIncident = (incidentId: string, values: Partial<typeof incidents.$inferInsert>) =>
    testApp.db.update(incidents).set(values).where(eq(incidents.id, incidentId));

  const setStatus = (incidentId: string, status: IncidentStatus) =>
    updateIncident(incidentId, { status });

  const eventsOf = (incidentId: string) =>
    testApp.db.select().from(incidentEvents).where(eq(incidentEvents.incidentId, incidentId));

  const voiceCallsOf = (incidentId: string) =>
    testApp.db
      .select()
      .from(communications)
      .where(and(eq(communications.incidentId, incidentId), eq(communications.channel, 'voice')));

  const smsReservationsOf = (incidentId: string) =>
    testApp.db
      .select()
      .from(communications)
      .where(and(eq(communications.incidentId, incidentId), eq(communications.channel, 'sms')))
      .orderBy(asc(communications.toNumber));

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(testApp.db);
    await seed(testApp.db);
    cookie = await sessionCookiesFor(testApp, actor);
    testApp.vonage.reset();
  });

  afterAll(async () => {
    await resetDatabase(testApp.db);
    await testApp.app.close();
  });

  describe('POST /incidents/:id/mediation', () => {
    it('moves a notified incident to in_mediation, assigns the agent and schedules the call', async () => {
      const response = await startMediation(ids.notifiedIncident).expect(201);

      const { incident, call } = startMediationResponseSchema.parse(response.body);

      expect(incident).toMatchObject({
        id: ids.notifiedIncident,
        status: 'in_mediation',
        agentId: ids.agentA,
      });
      expect(call).toBeNull();
      expect(testApp.vonage.calls).toEqual([]);
      expect(await smsReservationsOf(ids.notifiedIncident)).toEqual([
        expect.objectContaining({ toNumber: CUSTOMER_PHONE, status: 'pending' }),
        expect.objectContaining({ toNumber: DRIVER_PHONE, status: 'pending' }),
      ]);
      expect(await eventsOf(ids.notifiedIncident)).toEqual([
        expect.objectContaining({
          fromStatus: 'notified',
          toStatus: 'in_mediation',
          actor: 'agent',
          actorId: ids.agentA,
        }),
      ]);
      expect(await voiceCallsOf(ids.notifiedIncident)).toEqual([]);
    });

    it('keeps the agent already assigned to the incident', async () => {
      await updateIncident(ids.notifiedIncident, { agentId: ids.agentB });

      const response = await startMediation(ids.notifiedIncident).expect(201);

      expect(startMediationResponseSchema.parse(response.body).incident.agentId).toBe(ids.agentB);
    });

    it('schedules the call without a new event when the incident is already in mediation', async () => {
      await setStatus(ids.notifiedIncident, 'in_mediation');

      await startMediation(ids.notifiedIncident).expect(201);

      expect(await eventsOf(ids.notifiedIncident)).toEqual([]);
      expect(await smsReservationsOf(ids.notifiedIncident)).toHaveLength(2);
    });

    it.each([
      ['open', ids.openIncident],
      ['resolved', ids.resolvedIncident],
      ['escalated', ids.escalatedIncident],
    ] as const)('returns 409 for a %s incident and calls nobody', async (status, incidentId) => {
      const response = await startMediation(incidentId).expect(409);

      expectError(response.body, 'INVALID_TRANSITION');
      expect((await incidentRow(incidentId)).status).toBe(status);
      expect(testApp.vonage.calls).toEqual([]);
    });

    it('returns 409 and changes nothing when the incident has no driver', async () => {
      await setStatus(ids.mediationIncident, 'notified');
      await updateIncident(ids.mediationIncident, { agentId: null });
      const eventsBefore = await eventsOf(ids.mediationIncident);

      const response = await startMediation(ids.mediationIncident).expect(409);

      expectError(response.body, 'CONFLICT');
      expect(await incidentRow(ids.mediationIncident)).toMatchObject({
        status: 'notified',
        agentId: null,
      });
      expect(await eventsOf(ids.mediationIncident)).toHaveLength(eventsBefore.length);
      expect(testApp.vonage.calls).toEqual([]);
    });

    it('schedules a single mediation when two agents start it at the same time', async () => {
      const responses = await Promise.all([
        startMediation(ids.notifiedIncident),
        startMediation(ids.notifiedIncident),
      ]);

      expect(responses.map(({ status }) => status)).toEqual([201, 201]);
      expect(await smsReservationsOf(ids.notifiedIncident)).toHaveLength(2);
      expect(await eventsOf(ids.notifiedIncident)).toHaveLength(1);
    });

    it('returns 403 for customers', async () => {
      const response = await startMediation(ids.notifiedIncident, cookie.ana).expect(403);

      expectError(response.body, 'FORBIDDEN');
      expect((await incidentRow(ids.notifiedIncident)).status).toBe('notified');
      expect(testApp.vonage.calls).toEqual([]);
    });

    it('returns 401 without a session', async () => {
      const response = await http()
        .post(`/incidents/${ids.notifiedIncident}/mediation`)
        .expect(401);

      expectError(response.body, 'UNAUTHORIZED');
      expect((await incidentRow(ids.notifiedIncident)).status).toBe('notified');
      expect(testApp.vonage.calls).toEqual([]);
    });

    it('returns 404 for an unknown incident', async () => {
      const response = await startMediation(ids.missing).expect(404);

      expectError(response.body, 'NOT_FOUND');
    });
  });

  describe('POST /incidents/:id/mediation/driver-call', () => {
    beforeEach(async () => {
      await setStatus(ids.notifiedIncident, 'in_mediation');
    });

    it('calls the driver again without changing the incident', async () => {
      const response = await callDriver(ids.notifiedIncident).expect(201);

      expect(communicationSchema.parse(response.body)).toMatchObject({
        incidentId: ids.notifiedIncident,
        direction: 'outbound',
        toNumber: DRIVER_PHONE,
        status: 'queued',
      });
      expect(testApp.vonage.callsTo('createCall')).toEqual([
        {
          operation: 'createCall',
          to: DRIVER_PHONE,
          ncco: driverPromptNcco(ids.notifiedIncident, ids.anaRoutedOrder),
        },
      ]);
      expect(await incidentRow(ids.notifiedIncident)).toMatchObject({
        status: 'in_mediation',
        agentId: null,
      });
      expect(await eventsOf(ids.notifiedIncident)).toEqual([]);
    });

    it('calls again once the previous call has failed', async () => {
      await callDriver(ids.notifiedIncident).expect(201);
      await callDriver(ids.notifiedIncident).expect(409);
      await testApp.db
        .update(communications)
        .set({ status: 'failed' })
        .where(eq(communications.vonageUuid, 'fake-call-1'));

      await callDriver(ids.notifiedIncident).expect(201);

      expect(testApp.vonage.callsTo('createCall')).toHaveLength(2);
    });

    it('ignores a queued call that never got a status update', async () => {
      await testApp.db.insert(communications).values({
        incidentId: ids.notifiedIncident,
        channel: 'voice',
        direction: 'outbound',
        toNumber: DRIVER_PHONE,
        vonageUuid: 'stuck-call',
        status: 'queued',
        createdAt: new Date(Date.now() - STALE_QUEUED_CALL_MS - 1000),
      });

      await callDriver(ids.notifiedIncident).expect(201);

      expect(testApp.vonage.callsTo('createCall')).toHaveLength(1);
    });

    it('returns 502 when Vonage fails, and the agent can retry', async () => {
      testApp.vonage.failNext(
        'createCall',
        new VonageRequestError('createCall', { status: 500, reason: 'Internal Error' }),
      );

      const response = await callDriver(ids.notifiedIncident).expect(502);

      expectError(response.body, 'BAD_GATEWAY');
      expect(await voiceCallsOf(ids.notifiedIncident)).toEqual([]);

      await callDriver(ids.notifiedIncident).expect(201);

      expect(await voiceCallsOf(ids.notifiedIncident)).toHaveLength(1);
    });

    it('lets the voice event webhook update the call it created', async () => {
      await callDriver(ids.notifiedIncident).expect(201);

      const body = JSON.stringify(vonageFixture('voice-event-answered', { uuid: 'fake-call-1' }));

      await http()
        .post('/webhooks/voice/event')
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${signVonageJwt({ body })}`)
        .send(body)
        .expect(204);

      expect(await voiceCallsOf(ids.notifiedIncident)).toEqual([
        expect.objectContaining({ vonageUuid: 'fake-call-1', status: 'in_progress' }),
      ]);
    });

    it('returns 409 while a scheduled call to the driver is being placed', async () => {
      await testApp.db.insert(communications).values({
        incidentId: ids.notifiedIncident,
        channel: 'voice',
        direction: 'outbound',
        toNumber: DRIVER_PHONE,
        status: 'pending',
      });

      const response = await callDriver(ids.notifiedIncident).expect(409);

      expectError(response.body, 'CONFLICT');
      expect(testApp.vonage.calls).toEqual([]);
    });

    it('returns 409 when the incident is not in mediation', async () => {
      await setStatus(ids.notifiedIncident, 'notified');

      const response = await callDriver(ids.notifiedIncident).expect(409);

      expectError(response.body, 'CONFLICT');
      expect(testApp.vonage.calls).toEqual([]);
    });

    it('returns 403 for customers', async () => {
      const response = await callDriver(ids.notifiedIncident, cookie.ana).expect(403);

      expectError(response.body, 'FORBIDDEN');
      expect(testApp.vonage.calls).toEqual([]);
    });

    it('returns 401 without a session', async () => {
      const response = await http()
        .post(`/incidents/${ids.notifiedIncident}/mediation/driver-call`)
        .expect(401);

      expectError(response.body, 'UNAUTHORIZED');
      expect(testApp.vonage.calls).toEqual([]);
    });
  });

  describe('hanging up the conversation', () => {
    const insertLeg = (
      incidentId: string,
      vonageUuid: string,
      values: Partial<typeof communications.$inferInsert> = {},
    ) =>
      testApp.db.insert(communications).values({
        incidentId,
        channel: 'voice',
        direction: 'inbound',
        vonageUuid,
        status: 'in_progress',
        ...values,
      });

    const hungUp = () =>
      testApp.vonage
        .callsTo('hangupCall')
        .map(({ callId }) => callId)
        .sort();

    const stopEvents = async () =>
      (await eventsOf(ids.notifiedIncident)).filter(({ kind }) =>
        ['participant_removed', 'mediation_call_ended'].includes(kind),
      );

    const joinAsCustomer = () => {
      const browserLeg = vonageFixture('voice-answer-app', {
        custom_data: JSON.stringify({ incidentId: ids.notifiedIncident }),
      });

      return http()
        .get('/webhooks/voice/answer')
        .query(browserLeg)
        .set('Authorization', `Bearer ${signVonageJwt()}`)
        .expect(200);
    };

    const joinAsAgent = () =>
      http()
        .get('/webhooks/voice/answer')
        .query(
          vonageFixture('voice-answer-app', {
            from_user: `agent-${ids.agentA}`,
            custom_data: JSON.stringify({ incidentId: ids.notifiedIncident }),
          }),
        )
        .set('Authorization', `Bearer ${signVonageJwt()}`)
        .expect(200);

    const joinedConversation = [expect.objectContaining({ action: 'conversation' })];

    const callInAsDriver = () =>
      http()
        .get('/webhooks/voice/answer')
        .query(vonageFixture('voice-answer-driver', { from: '34600000009', to: '34900000000' }))
        .set('Authorization', `Bearer ${signVonageJwt()}`)
        .expect(200);

    const pressOneAsDriver = () => {
      const body = JSON.stringify(vonageFixture('voice-input-dtmf'));

      return http()
        .post(`/webhooks/voice/input?incident=${ids.notifiedIncident}`)
        .set('Content-Type', 'application/json')
        .set('Authorization', `Bearer ${signVonageJwt({ body })}`)
        .send(body)
        .expect(200);
    };

    const driverJoinedEvents = async () =>
      (await eventsOf(ids.notifiedIncident)).filter(({ kind }) => kind === 'driver_joined');

    const reserveDriverCall = () =>
      testApp.db.insert(communications).values({
        incidentId: ids.notifiedIncident,
        idempotencyKey: mediationKeys.call(ids.notifiedIncident, 1),
        channel: 'voice',
        direction: 'outbound',
        toNumber: DRIVER_PHONE,
        vonageUuid: null,
        status: 'pending',
      });

    const statusesOf = async (incidentId: string) =>
      Object.fromEntries(
        (await voiceCallsOf(incidentId)).map(({ vonageUuid, status }) => [
          vonageUuid ?? '',
          status,
        ]),
      );

    beforeEach(async () => {
      await setStatus(ids.notifiedIncident, 'in_mediation');

      await insertLeg(ids.notifiedIncident, 'driver-leg', {
        direction: 'outbound',
        toNumber: DRIVER_PHONE,
      });
      await insertLeg(ids.notifiedIncident, 'customer-leg', { fromNumber: `cust-${ids.ana}` });
      await insertLeg(ids.notifiedIncident, 'agent-leg', { fromNumber: `agent-${ids.agentA}` });
      await insertLeg(ids.notifiedIncident, 'ended-leg', {
        direction: 'outbound',
        toNumber: DRIVER_PHONE,
        status: 'completed',
      });
      await testApp.db.insert(communications).values({
        incidentId: ids.notifiedIncident,
        channel: 'sms',
        direction: 'outbound',
        toNumber: DRIVER_PHONE,
        vonageUuid: 'sms-1',
        status: 'queued',
      });
      await insertLeg(ids.mediationIncident, 'other-incident-leg', {
        fromNumber: `cust-${ids.ana}`,
      });
    });

    describe('POST /incidents/:id/mediation/end', () => {
      it('hangs up every leg that is still on the call and nothing else', async () => {
        await endCall(ids.notifiedIncident).expect(204);

        expect(hungUp()).toEqual(['agent-leg', 'customer-leg', 'driver-leg']);
      });

      it('leaves the incident and the legs as they were, for the voice events to update', async () => {
        await endCall(ids.notifiedIncident).expect(204);

        expect(await incidentRow(ids.notifiedIncident)).toMatchObject({ status: 'in_mediation' });
        expect(await statusesOf(ids.notifiedIncident)).toEqual({
          'driver-leg': 'in_progress',
          'customer-leg': 'in_progress',
          'agent-leg': 'in_progress',
          'ended-leg': 'completed',
        });
      });

      it('records the end of the call once, with the agent who ended it', async () => {
        await endCall(ids.notifiedIncident).expect(204);
        await endCall(ids.notifiedIncident).expect(204);

        expect(await stopEvents()).toEqual([
          expect.objectContaining({
            kind: 'mediation_call_ended',
            actor: 'agent',
            actorId: ids.agentA,
            reason: null,
          }),
        ]);
      });

      it('does not let anyone join again, the agent included', async () => {
        await endCall(ids.notifiedIncident).expect(204);

        expect((await joinAsCustomer()).body).toEqual([]);
        expect((await joinAsAgent()).body).toEqual([]);
        expect((await callInAsDriver()).body).toEqual([]);
        expect((await pressOneAsDriver()).body).toEqual([]);
        expect(await driverJoinedEvents()).toEqual([]);
      });

      it('waits for an in-flight call end before answering a customer call and leaves no leg behind', async () => {
        const browserLeg = vonageFixture('voice-answer-app', {
          uuid: 'racing-customer-leg',
          custom_data: JSON.stringify({ incidentId: ids.notifiedIncident }),
        });

        const { pending } = await testApp.db.transaction(async (tx) => {
          await tx
            .select({ id: incidents.id })
            .from(incidents)
            .where(eq(incidents.id, ids.notifiedIncident))
            .for('update');

          const pendingAnswer = http()
            .get('/webhooks/voice/answer')
            .query(browserLeg)
            .set('Authorization', `Bearer ${signVonageJwt()}`)
            .expect(200)
            .then((response) => response);

          await waitForLockWait(testApp.db);

          await tx.insert(incidentEvents).values({
            incidentId: ids.notifiedIncident,
            kind: 'mediation_call_ended',
            fromStatus: 'in_mediation',
            toStatus: 'in_mediation',
            actor: 'agent',
            actorId: ids.agentA,
          });

          return { pending: pendingAnswer };
        });

        const response = await pending;

        expect(response.body).toEqual([]);
        expect(await statusesOf(ids.notifiedIncident)).not.toHaveProperty('racing-customer-leg');
      });

      it('never leaves a customer leg open when answering races with ending the call', async () => {
        const browserLeg = vonageFixture('voice-answer-app', {
          uuid: 'concurrent-customer-leg',
          custom_data: JSON.stringify({ incidentId: ids.notifiedIncident }),
        });

        const [answer] = await Promise.all([
          http()
            .get('/webhooks/voice/answer')
            .query(browserLeg)
            .set('Authorization', `Bearer ${signVonageJwt()}`)
            .expect(200),
          endCall(ids.notifiedIncident).expect(204),
        ]);

        if (Array.isArray(answer.body) && answer.body.length > 0) {
          expect(answer.body).toEqual(joinedConversation);
          expect(hungUp()).toContain('concurrent-customer-leg');
        } else {
          expect(answer.body).toEqual([]);
          expect(await statusesOf(ids.notifiedIncident)).not.toHaveProperty(
            'concurrent-customer-leg',
          );
        }
      });

      it('does not call the driver afterwards, and says the call has ended', async () => {
        await endCall(ids.notifiedIncident).expect(204);

        const response = await callDriver(ids.notifiedIncident).expect(409);

        expectError(response.body, 'CONFLICT');
        expect(apiErrorResponseSchema.parse(response.body).error.message).toBe(
          'The mediation call has ended',
        );
        expect(testApp.vonage.callsTo('createCall')).toEqual([]);
      });

      describe('reopening with POST /incidents/:id/mediation', () => {
        it('records the reopening once, with the agent who reopened it', async () => {
          await endCall(ids.notifiedIncident).expect(204);

          await startMediation(ids.notifiedIncident).expect(201);
          await startMediation(ids.notifiedIncident).expect(201);

          expect(
            (await eventsOf(ids.notifiedIncident)).filter(
              ({ kind }) => kind === 'mediation_reopened',
            ),
          ).toEqual([
            expect.objectContaining({ actor: 'agent', actorId: ids.agentA, reason: null }),
          ]);
        });

        it('does not record a reopening when the call was not ended', async () => {
          await startMediation(ids.notifiedIncident).expect(201);

          expect((await eventsOf(ids.notifiedIncident)).map(({ kind }) => kind)).not.toContain(
            'mediation_reopened',
          );
        });

        it('lets everyone join again and the agent call the driver', async () => {
          await endCall(ids.notifiedIncident).expect(204);
          await startMediation(ids.notifiedIncident).expect(201);

          expect((await joinAsCustomer()).body).toEqual(joinedConversation);
          expect((await joinAsAgent()).body).toEqual(joinedConversation);
          expect((await callInAsDriver()).body).toEqual(joinedConversation);

          await testApp.db
            .update(communications)
            .set({ status: 'completed' })
            .where(eq(communications.incidentId, ids.notifiedIncident));

          await callDriver(ids.notifiedIncident).expect(201);
        });

        it('can end the reopened call again', async () => {
          await endCall(ids.notifiedIncident).expect(204);
          await startMediation(ids.notifiedIncident).expect(201);
          await joinAsCustomer();

          await endCall(ids.notifiedIncident).expect(204);

          expect((await joinAsCustomer()).body).toEqual([]);
          expect(
            (await stopEvents()).filter(({ kind }) => kind === 'mediation_call_ended'),
          ).toHaveLength(2);
        });

        it('keeps a removed customer out', async () => {
          await removeParticipant(ids.notifiedIncident, 'customer').expect(204);
          await endCall(ids.notifiedIncident).expect(204);
          await startMediation(ids.notifiedIncident).expect(201);

          expect((await joinAsCustomer()).body).toEqual([]);
          expect((await joinAsAgent()).body).toEqual(joinedConversation);
        });

        it('keeps a removed driver out and does not call them', async () => {
          await removeParticipant(ids.notifiedIncident, 'driver').expect(204);
          await endCall(ids.notifiedIncident).expect(204);
          await startMediation(ids.notifiedIncident).expect(201);

          expect((await callInAsDriver()).body).toEqual([]);

          const response = await callDriver(ids.notifiedIncident).expect(409);

          expect(apiErrorResponseSchema.parse(response.body).error.message).toBe(
            'The driver was removed from the call',
          );
        });
      });

      it('cancels a driver call that is reserved but not created yet', async () => {
        await reserveDriverCall();

        await endCall(ids.notifiedIncident).expect(204);

        expect(await statusesOf(ids.notifiedIncident)).toMatchObject({ '': 'failed' });
      });

      it('ends the call even when nobody is on it yet, so the scheduled call to the driver is not placed', async () => {
        await testApp.db
          .update(communications)
          .set({ status: 'completed' })
          .where(eq(communications.incidentId, ids.notifiedIncident));

        await endCall(ids.notifiedIncident).expect(204);

        expect(testApp.vonage.calls).toEqual([]);
        expect(await stopEvents()).toHaveLength(1);
      });

      it('hangs up a call to the driver that is still ringing and the driver calling in', async () => {
        await testApp.db
          .update(communications)
          .set({ status: 'queued' })
          .where(eq(communications.vonageUuid, 'driver-leg'));
        await insertLeg(ids.notifiedIncident, 'driver-call-in', { fromNumber: DRIVER_PHONE });

        await endCall(ids.notifiedIncident).expect(204);

        expect(hungUp()).toEqual(['agent-leg', 'customer-leg', 'driver-call-in', 'driver-leg']);
      });

      it('does not hang up a queued leg that never got a status update', async () => {
        await insertLeg(ids.notifiedIncident, 'stuck-leg', {
          direction: 'outbound',
          toNumber: DRIVER_PHONE,
          status: 'queued',
          createdAt: new Date(Date.now() - STALE_QUEUED_CALL_MS - 1000),
        });

        await endCall(ids.notifiedIncident).expect(204);

        expect(hungUp()).toEqual(['agent-leg', 'customer-leg', 'driver-leg']);
      });

      it('returns 409 when no leg is on the call and the driver has already joined', async () => {
        await testApp.db
          .update(communications)
          .set({ status: 'completed' })
          .where(eq(communications.incidentId, ids.notifiedIncident));
        await testApp.db.insert(incidentEvents).values({
          incidentId: ids.notifiedIncident,
          kind: 'driver_joined',
          fromStatus: 'in_mediation',
          toStatus: 'in_mediation',
          actor: 'driver',
        });

        const response = await endCall(ids.notifiedIncident).expect(409);

        expectError(response.body, 'CONFLICT');
        expect(testApp.vonage.calls).toEqual([]);
        expect(await stopEvents()).toEqual([]);
      });

      it('returns 409 for an incident that never had a call', async () => {
        const response = await endCall(ids.openIncident).expect(409);

        expectError(response.body, 'CONFLICT');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it('returns 502 when Vonage fails and still hangs up the other legs', async () => {
        testApp.vonage.failNext(
          'hangupCall',
          new VonageRequestError('hangupCall', { status: 500, reason: 'Internal Error' }),
        );

        const response = await endCall(ids.notifiedIncident).expect(502);

        expectError(response.body, 'BAD_GATEWAY');
        expect(hungUp()).toEqual(['agent-leg', 'customer-leg', 'driver-leg']);
        expect(await incidentRow(ids.notifiedIncident)).toMatchObject({ status: 'in_mediation' });
        expect(await statusesOf(ids.notifiedIncident)).toEqual({
          'driver-leg': 'in_progress',
          'customer-leg': 'in_progress',
          'agent-leg': 'in_progress',
          'ended-leg': 'completed',
        });

        expect(await stopEvents()).toHaveLength(1);

        await endCall(ids.notifiedIncident).expect(204);

        expect(testApp.vonage.callsTo('hangupCall')).toHaveLength(6);
        expect(await stopEvents()).toHaveLength(1);
      });

      it('returns 502 when the hang-up fails for a reason that is not a Vonage error', async () => {
        testApp.vonage.failNext('hangupCall', new TypeError('fetch failed'));

        const response = await endCall(ids.notifiedIncident).expect(502);

        expectError(response.body, 'BAD_GATEWAY');
        expect(await incidentRow(ids.notifiedIncident)).toMatchObject({ status: 'in_mediation' });
      });

      it('returns 404 for an unknown incident', async () => {
        const response = await endCall(ids.missing).expect(404);

        expectError(response.body, 'NOT_FOUND');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it('returns 400 for an id that is not a UUID', async () => {
        const response = await endCall('not-a-uuid').expect(400);

        expectError(response.body, 'VALIDATION_FAILED');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it('returns 403 for customers', async () => {
        const response = await endCall(ids.notifiedIncident, cookie.ana).expect(403);

        expectError(response.body, 'FORBIDDEN');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it('returns 401 without a session', async () => {
        const response = await http()
          .post(`/incidents/${ids.notifiedIncident}/mediation/end`)
          .expect(401);

        expectError(response.body, 'UNAUTHORIZED');
        expect(testApp.vonage.calls).toEqual([]);
      });
    });

    describe('POST /incidents/:id/mediation/participants/:participant/remove', () => {
      it('hangs up only the leg of the customer', async () => {
        await removeParticipant(ids.notifiedIncident, 'customer').expect(204);

        expect(hungUp()).toEqual(['customer-leg']);
      });

      it('hangs up only the calls of the driver, whoever placed them', async () => {
        await insertLeg(ids.notifiedIncident, 'driver-call-in', { fromNumber: DRIVER_PHONE });

        await removeParticipant(ids.notifiedIncident, 'driver').expect(204);

        expect(hungUp()).toEqual(['driver-call-in', 'driver-leg']);
      });

      it.each(['customer', 'driver'])('records the removal of the %s', async (who) => {
        await removeParticipant(ids.notifiedIncident, who).expect(204);

        expect(await stopEvents()).toEqual([
          expect.objectContaining({
            kind: 'participant_removed',
            actor: 'agent',
            actorId: ids.agentA,
            reason: who,
          }),
        ]);
      });

      it('does not let the removed customer join again, but the driver can', async () => {
        await removeParticipant(ids.notifiedIncident, 'customer').expect(204);

        expect((await joinAsCustomer()).body).toEqual([]);
        expect((await callInAsDriver()).body).toEqual([
          expect.objectContaining({ action: 'conversation' }),
        ]);
      });

      it('does not let the removed driver join again, but the customer can', async () => {
        await removeParticipant(ids.notifiedIncident, 'driver').expect(204);

        expect((await callInAsDriver()).body).toEqual([]);
        expect((await pressOneAsDriver()).body).toEqual([]);
        expect(await driverJoinedEvents()).toEqual([]);
        expect((await joinAsCustomer()).body).toEqual([
          expect.objectContaining({ action: 'conversation' }),
        ]);
      });

      it('does not call a removed driver again', async () => {
        await removeParticipant(ids.notifiedIncident, 'driver').expect(204);

        const response = await callDriver(ids.notifiedIncident).expect(409);

        expectError(response.body, 'CONFLICT');
        expect(testApp.vonage.callsTo('createCall')).toEqual([]);
      });

      it('cancels a driver call that is reserved but not created yet when the driver is removed', async () => {
        await reserveDriverCall();

        await removeParticipant(ids.notifiedIncident, 'driver').expect(204);

        expect(await statusesOf(ids.notifiedIncident)).toMatchObject({ '': 'failed' });
      });

      it('leaves the incident and the legs as they were, for the voice events to update', async () => {
        await removeParticipant(ids.notifiedIncident, 'driver').expect(204);

        expect(await incidentRow(ids.notifiedIncident)).toMatchObject({ status: 'in_mediation' });
        expect(await statusesOf(ids.notifiedIncident)).toMatchObject({
          'driver-leg': 'in_progress',
          'customer-leg': 'in_progress',
          'agent-leg': 'in_progress',
        });
      });

      it('hangs up the leg of a customer who joined through the answer webhook', async () => {
        await testApp.db
          .delete(communications)
          .where(eq(communications.vonageUuid, 'customer-leg'));

        const browserLeg = vonageFixture('voice-answer-app', {
          custom_data: JSON.stringify({ incidentId: ids.notifiedIncident }),
        });

        await http()
          .get('/webhooks/voice/answer')
          .query(browserLeg)
          .set('Authorization', `Bearer ${signVonageJwt()}`)
          .expect(200);

        await removeParticipant(ids.notifiedIncident, 'customer').expect(204);

        expect(hungUp()).toEqual([browserLeg.uuid]);
      });

      it('hangs up a pre-#95 customer leg saved without fromNumber', async () => {
        await testApp.db
          .delete(communications)
          .where(eq(communications.vonageUuid, 'customer-leg'));
        await insertLeg(ids.notifiedIncident, 'legacy-customer-leg', {
          fromNumber: null,
          toNumber: null,
        });

        await removeParticipant(ids.notifiedIncident, 'customer').expect(204);

        expect(hungUp()).toEqual(['legacy-customer-leg']);
      });

      it('returns 409 when the participant is not on the call', async () => {
        await testApp.db
          .update(communications)
          .set({ status: 'completed' })
          .where(eq(communications.vonageUuid, 'customer-leg'));

        const response = await removeParticipant(ids.notifiedIncident, 'customer').expect(409);

        expectError(response.body, 'CONFLICT');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it('returns 409 for the driver of an incident without one', async () => {
        const response = await removeParticipant(ids.mediationIncident, 'driver').expect(409);

        expectError(response.body, 'CONFLICT');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it('returns 502 when Vonage fails, and the agent can retry', async () => {
        testApp.vonage.failNext(
          'hangupCall',
          new VonageRequestError('hangupCall', { status: 500, reason: 'Internal Error' }),
        );

        const response = await removeParticipant(ids.notifiedIncident, 'customer').expect(502);

        expectError(response.body, 'BAD_GATEWAY');
        expect(await statusesOf(ids.notifiedIncident)).toMatchObject({
          'customer-leg': 'in_progress',
        });

        await removeParticipant(ids.notifiedIncident, 'customer').expect(204);

        expect(hungUp()).toEqual(['customer-leg', 'customer-leg']);
      });

      it('returns 400 for a participant that cannot be removed', async () => {
        const response = await removeParticipant(ids.notifiedIncident, 'agent').expect(400);

        expectError(response.body, 'VALIDATION_FAILED');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it('returns 404 for an unknown incident', async () => {
        const response = await removeParticipant(ids.missing, 'customer').expect(404);

        expectError(response.body, 'NOT_FOUND');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it.each(['customer', 'driver'])('returns 403 for customers removing the %s', async (who) => {
        const response = await removeParticipant(ids.notifiedIncident, who, cookie.ana).expect(403);

        expectError(response.body, 'FORBIDDEN');
        expect(testApp.vonage.calls).toEqual([]);
      });

      it('returns 401 without a session', async () => {
        const response = await http()
          .post(`/incidents/${ids.notifiedIncident}/mediation/participants/customer/remove`)
          .expect(401);

        expectError(response.body, 'UNAUTHORIZED');
        expect(testApp.vonage.calls).toEqual([]);
      });
    });
  });
});
