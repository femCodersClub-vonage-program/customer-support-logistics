import { ApiError } from '@csl/api-client';
import { useCallback, useEffect, useReducer, useRef } from 'react';

import { api } from '../api.ts';

import { loadVonageClient } from './call-client.ts';
import { callReducer, initialCallState, isCallActive } from './call-state.ts';
import { requestMicrophone } from './microphone.ts';

import type { CallClient, CallClientEvent, CallClientLoader } from './call-client.ts';
import type { CallAction, CallFailure, CallState } from './call-state.ts';
import type { MicrophoneAccess } from './microphone.ts';
import type { ClientTokenResponse } from '@csl/contracts';
import type { Dispatch } from 'react';

export const TOKEN_REFRESH_MARGIN_MS = 60_000;

export const TOKEN_REFRESH_RETRY_MS = 15_000;

export interface UseVonageCallOptions {
  loadClient?: CallClientLoader;
  requestMic?: () => Promise<MicrophoneAccess>;
}

export interface VonageCall {
  state: CallState;
  join: () => Promise<void>;
  hangup: () => Promise<void>;
  toggleMute: () => Promise<void>;
}

interface Connection {
  client: CallClient;
  listeners: [CallClientEvent, symbol][];
  refreshTimer: ReturnType<typeof setTimeout> | undefined;
  hungUp: boolean;
  terminated: boolean;
  closed: boolean;
}

function toFailure(error: unknown): CallFailure {
  if (error instanceof ApiError) {
    return error.status === 404 || error.status === 409 ? 'not_available' : 'unknown';
  }

  if (error instanceof TypeError || !navigator.onLine) {
    return 'no_connection';
  }

  return 'unknown';
}

function listen(
  connection: Connection,
  dispatch: Dispatch<CallAction>,
  callId: () => string | null,
  ownUserName: string,
) {
  const { client } = connection;
  const isOurs = (id: string) => callId() === null || callId() === id;

  connection.listeners = [
    [
      'legStatusUpdate',
      client.on('legStatusUpdate', (id, legId, status) => {
        // Vonage emits legStatusUpdate for every leg in the conversation, including other
        // participants when they hang up or are removed. Only react to the customer's own leg;
        // the customer's call ending is reported via callHangup (or legId === id).
        if (!isOurs(id) || legId !== id) {
          return;
        }

        dispatch({ type: 'leg', status, at: Date.now() });
      }),
    ],
    [
      'memberJoined',
      client.on('memberJoined', (userName) => {
        // The customer's own member joining means they are in the call, even if the SDK never
        // sends the `ANSWERED` status of their leg.
        if (userName === ownUserName) {
          dispatch({ type: 'joined', at: Date.now() });
        }
      }),
    ],
    [
      'callHangup',
      client.on('callHangup', (id, _quality, reason) => {
        if (isOurs(id)) {
          connection.hungUp = true;
          connection.terminated = true;
          dispatch({ type: 'hangup', by: reason === 'LOCAL_HANGUP' ? 'local' : 'remote' });
        }
      }),
    ],
    [
      'callMediaReconnecting',
      client.on('callMediaReconnecting', (id) => {
        if (isOurs(id)) {
          dispatch({ type: 'reconnecting' });
        }
      }),
    ],
    [
      'callMediaReconnection',
      client.on('callMediaReconnection', (id) => {
        if (isOurs(id)) {
          dispatch({ type: 'reconnected' });
        }
      }),
    ],
    [
      'callMediaDisconnect',
      client.on('callMediaDisconnect', (id) => {
        if (isOurs(id)) {
          connection.terminated = true;
          dispatch({ type: 'failed', failure: 'no_connection' });
        }
      }),
    ],
    ['reconnecting', client.on('reconnecting', () => dispatch({ type: 'reconnecting' }))],
    ['reconnection', client.on('reconnection', () => dispatch({ type: 'reconnected' }))],
    [
      'sessionError',
      client.on('sessionError', (reason) => {
        connection.terminated = true;
        dispatch({
          type: 'failed',
          failure: reason === 'EXPIRED_TOKEN' ? 'session_expired' : 'no_connection',
        });
      }),
    ],
  ];
}

async function close(connection: Connection, hangupCallId: string | null = null): Promise<void> {
  if (connection.closed) {
    return;
  }

  connection.closed = true;
  clearTimeout(connection.refreshTimer);

  for (const [event, listener] of connection.listeners) {
    connection.client.off(event, listener);
  }

  // Hang up the WebRTC leg before deleting the session: deleteSession only disconnects the
  // signaling socket and would otherwise leave media alive or race with hangup.
  if (hangupCallId !== null && !connection.hungUp) {
    connection.hungUp = true;
    await connection.client.hangup(hangupCallId).catch(() => undefined);
  }

  await connection.client.deleteSession().catch(() => undefined);
}

export function useVonageCall(
  incidentId: string,
  { loadClient = loadVonageClient, requestMic = requestMicrophone }: UseVonageCallOptions = {},
): VonageCall {
  const [state, dispatch] = useReducer(callReducer, initialCallState);
  const connectionRef = useRef<Connection | null>(null);
  const callIdRef = useRef<string | null>(null);
  // Counts the attempts to join. Whatever changes it (leaving the page, hanging up, or a new
  // attempt) makes the one still waiting for the token, the SDK or the call stop where it is.
  const attemptRef = useRef(0);
  const statusRef = useRef(state.status);

  statusRef.current = state.status;

  const scheduleRefresh = useCallback(
    (connection: Connection, expiresAt: string) => {
      const refresh = async () => {
        try {
          const next = await api.createClientToken(incidentId);

          if (!connection.closed) {
            await connection.client.refreshSession(next.token);
            scheduleRefresh(connection, next.expiresAt);
          }
        } catch {
          if (!connection.closed && Date.parse(expiresAt) - Date.now() > TOKEN_REFRESH_RETRY_MS) {
            connection.refreshTimer = setTimeout(refresh, TOKEN_REFRESH_RETRY_MS);
          }
        }
      };

      const delay = Math.max(0, Date.parse(expiresAt) - Date.now() - TOKEN_REFRESH_MARGIN_MS);

      connection.refreshTimer = setTimeout(refresh, delay);
    },
    [incidentId],
  );

  const join = useCallback(async () => {
    if (isCallActive(statusRef.current)) {
      return;
    }

    const attempt = ++attemptRef.current;
    const stale = () => attemptRef.current !== attempt;

    dispatch({ type: 'join' });
    callIdRef.current = null;

    const microphone = await requestMic();

    if (stale()) {
      return;
    }

    if (microphone !== 'granted') {
      dispatch({
        type: 'failed',
        failure: microphone === 'denied' ? 'microphone_denied' : 'microphone_unavailable',
      });
      return;
    }

    let connection: Connection | null = null;

    try {
      const [token, client]: [ClientTokenResponse, CallClient] = await Promise.all([
        api.createClientToken(incidentId),
        loadClient(),
      ]);

      if (stale()) {
        return;
      }

      connection = {
        client,
        listeners: [],
        refreshTimer: undefined,
        hungUp: false,
        terminated: false,
        closed: false,
      };
      connectionRef.current = connection;

      await client.createSession(token.token);

      if (stale()) {
        if (connectionRef.current === connection) {
          connectionRef.current = null;
        }
        await close(connection);
        return;
      }

      listen(connection, dispatch, () => callIdRef.current, token.userName);
      scheduleRefresh(connection, token.expiresAt);

      const callId = await client.serverCall({ incidentId });

      if (stale() || connection.terminated) {
        // The customer left or the session failed while the call was being placed: hang up the
        // leg that was just created before deleting the session.
        if (connectionRef.current === connection) {
          connectionRef.current = null;
        }
        await close(connection, callId);
        return;
      }

      callIdRef.current = callId;
      dispatch({ type: 'placed', callId });
    } catch (error) {
      if (connection !== null) {
        if (connectionRef.current === connection) {
          connectionRef.current = null;
        }
        void close(connection);
      }

      if (!stale()) {
        dispatch({ type: 'failed', failure: toFailure(error) });
      }
    }
  }, [incidentId, loadClient, requestMic, scheduleRefresh]);

  const hangup = useCallback(async () => {
    attemptRef.current += 1;

    const connection = connectionRef.current;
    const callId = callIdRef.current;

    if (connection !== null && callId !== null) {
      connectionRef.current = null;
      await close(connection, callId);
    }

    dispatch({ type: 'hangup', by: 'local' });
  }, []);

  const toggleMute = useCallback(async () => {
    const connection = connectionRef.current;
    const callId = callIdRef.current;

    if (connection === null || callId === null) {
      return;
    }

    const muted = !state.muted;

    try {
      await (muted ? connection.client.mute(callId) : connection.client.unmute(callId));
      dispatch({ type: 'muted', muted });
    } catch {
      return;
    }
  }, [state.muted]);

  useEffect(() => {
    const connection = connectionRef.current;
    const callId = callIdRef.current;

    if (!isCallActive(state.status) && connection !== null && callId !== null) {
      connectionRef.current = null;
      void close(connection, callId);
    }
  }, [state.status]);

  useEffect(
    () => () => {
      attemptRef.current += 1;

      const connection = connectionRef.current;
      const callId = callIdRef.current;

      // Without a call id, join() is still placing the call: it sees that it is stale and hangs
      // up and closes by itself, once it knows which call it created.
      if (connection === null || callId === null) {
        return;
      }

      connectionRef.current = null;
      void close(connection, callId);
    },
    [],
  );

  return { state, join, hangup, toggleMute };
}
