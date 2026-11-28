import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createTestApp } from './fixtures/app.js';

import type { TestApp } from './fixtures/app.js';

describe('OpenAPI (e2e)', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it('serves the Swagger UI at /docs', async () => {
    await request(testApp.app.getHttpServer())
      .get('/docs')
      .expect(200)
      .expect('Content-Type', /text\/html/);
  });

  it('serves the OpenAPI document generated from the contracts', async () => {
    const response = await request(testApp.app.getHttpServer()).get('/docs/json').expect(200);
    const document = response.body as {
      openapi: string;
      paths: Record<string, Record<string, unknown>>;
      components: { schemas: Record<string, unknown> };
    };

    expect(document.openapi).toBe('3.1.0');
    expect(Object.keys(document.paths)).toEqual([
      '/auth/agent/login',
      '/auth/customer/start',
      '/auth/customer/sms',
      '/auth/customer/check',
      '/auth/logout',
      '/auth/me',
      '/events/stream',
      '/incidents',
      '/incidents/{id}',
      '/incidents/{id}/evidence/upload-url',
      '/incidents/{id}/evidence/{evidenceId}/complete',
      '/incidents/{id}/evidence',
      '/incidents/{id}/status',
      '/incidents/{id}/assign-to-me',
      '/incidents/{id}/notify-driver',
      '/incidents/{id}/notify-driver/again',
      '/incidents/{id}/mediation',
      '/incidents/{id}/mediation/driver-call',
      '/incidents/{id}/mediation/end',
      '/incidents/{id}/mediation/participants/{participant}/remove',
      '/orders',
      '/vonage/client-token',
    ]);
    expect(Object.keys(document.paths['/incidents'] ?? {})).toEqual(['post', 'get']);
    expect(Object.keys(document.paths['/incidents/{id}/assign-to-me'] ?? {})).toEqual([
      'post',
    ]);
    expect(Object.keys(document.paths['/incidents/{id}/notify-driver'] ?? {})).toEqual([
      'post',
    ]);
    expect(Object.keys(document.paths['/incidents/{id}/notify-driver/again'] ?? {})).toEqual([
      'post',
    ]);
    expect(document.components.schemas).toHaveProperty('ApiErrorResponse');
    expect(document.components.schemas).toHaveProperty('IncidentStatus');
    expect(document.components.schemas).toHaveProperty('StartMediationResponse');
    expect(document.components.schemas).toHaveProperty('ClientTokenResponse');
    expect(document.components.schemas).toHaveProperty('IncidentStreamEvent');
    expect(document.components.schemas).toHaveProperty('OrderListItem');
  });
});
