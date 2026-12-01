import { API_URL } from '../../../lib/api-config';

import type { NextRequest } from 'next/server';

const REQUEST_HEADERS = [
  'accept',
  'authorization',
  'content-type',
  'cookie',
  'idempotency-key',
] as const;

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

const NULL_BODY_STATUSES = new Set([204, 205, 304]);

async function proxyRequest(request: NextRequest): Promise<Response> {
  const apiPath = request.nextUrl.pathname.replace(/^\/api/, '');
  const targetUrl = new URL(`${apiPath}${request.nextUrl.search}`, API_URL);

  const headers = new Headers();

  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);

    if (value) {
      headers.set(name, value);
    }
  }

  const init: RequestInit = {
    method: request.method,
    headers,
    cache: 'no-store',
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.arrayBuffer();
  }

  const apiResponse = await fetch(targetUrl, init);
  const responseHeaders = new Headers();

  for (const [name, value] of apiResponse.headers) {
    if (name !== 'set-cookie' && !HOP_BY_HOP_HEADERS.has(name)) {
      responseHeaders.set(name, value);
    }
  }

  for (const cookie of apiResponse.headers.getSetCookie()) {
    responseHeaders.append('set-cookie', cookie);
  }

  const body = NULL_BODY_STATUSES.has(apiResponse.status) ? null : await apiResponse.arrayBuffer();

  return new Response(body, {
    status: apiResponse.status,
    headers: responseHeaders,
  });
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
