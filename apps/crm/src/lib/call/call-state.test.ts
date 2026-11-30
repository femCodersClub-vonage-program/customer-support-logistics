import { describe, expect, it } from 'vitest';

import { callReducer, initialCallState, isCallActive } from './call-state';

import type { CallAction, CallState } from './call-state';

function run(...actions: CallAction[]): CallState {
  return actions.reduce(callReducer, initialCallState);
}

describe('callReducer', () => {
  it('starts connecting when the agent joins', () => {
    expect(run({ type: 'join' }).status).toBe('connecting');
  });

  it('keeps connecting while the call is placed and rings', () => {
    expect(
      run(
        { type: 'join' },
        { type: 'placed', callId: 'c1' },
        { type: 'leg', status: 'RINGING', at: 1_000 },
      ),
    ).toEqual({
      status: 'connecting',
      callId: 'c1',
      muted: false,
      connectedAt: null,
      failure: null,
    });
  });

  it('is connected when the leg is answered', () => {
    expect(run({ type: 'join' }, { type: 'leg', status: 'ANSWERED', at: 1_000 }).status).toBe(
      'connected',
    );
  });

  it('remembers when the call was first answered', () => {
    const state = run(
      { type: 'join' },
      { type: 'leg', status: 'ANSWERED', at: 1_000 },
      { type: 'leg', status: 'ANSWERED', at: 9_000 },
    );

    expect(state.connectedAt).toBe(1_000);
  });

  it('keeps track of the microphone, and unmutes when joining again', () => {
    const muted = run({ type: 'join' }, { type: 'muted', muted: true });

    expect(muted.muted).toBe(true);
    expect(callReducer(callReducer(muted, { type: 'ended' }), { type: 'join' }).muted).toBe(false);
  });

  it("is connected when the agent's own member joins, without the leg being answered", () => {
    expect(run({ type: 'join' }, { type: 'joined', at: 1_000 }).status).toBe('connected');
  });

  it('ignores the own member joining when the call is not starting', () => {
    expect(run({ type: 'joined', at: 1_000 }).status).toBe('idle');
    expect(run({ type: 'join' }, { type: 'ended' }, { type: 'joined', at: 1_000 }).status).toBe(
      'ended',
    );
  });

  it('goes to reconnecting and back only from connected', () => {
    const connected = run({ type: 'join' }, { type: 'leg', status: 'ANSWERED', at: 1_000 });

    expect(callReducer(connected, { type: 'reconnecting' }).status).toBe('reconnecting');
    expect(
      callReducer(callReducer(connected, { type: 'reconnecting' }), { type: 'reconnected' }).status,
    ).toBe('connected');
    expect(run({ type: 'join' }, { type: 'reconnecting' }).status).toBe('connecting');
  });

  it.each(['COMPLETED', 'FAILED', 'BUSY', 'TIMEOUT', 'CANCELLED', 'REJECTED'] as const)(
    'ends when the connected leg is %s',
    (status) => {
      expect(
        run(
          { type: 'join' },
          { type: 'leg', status: 'ANSWERED', at: 1_000 },
          { type: 'leg', status, at: 2_000 },
        ).status,
      ).toBe('ended');
    },
  );

  it.each(['COMPLETED', 'FAILED', 'BUSY', 'TIMEOUT', 'CANCELLED', 'REJECTED'] as const)(
    'is not available when the leg is %s without ever being answered',
    (status) => {
      expect(run({ type: 'join' }, { type: 'leg', status, at: 1_000 })).toMatchObject({
        status: 'failed',
        failure: 'not_available',
      });
    },
  );

  it('is not available when the call is dropped before it was connected', () => {
    expect(run({ type: 'join' }, { type: 'dropped' })).toMatchObject({
      status: 'failed',
      failure: 'not_available',
    });
  });

  it('ends when a connected call is dropped', () => {
    expect(run({ type: 'join' }, { type: 'joined', at: 1_000 }, { type: 'dropped' }).status).toBe(
      'ended',
    );
  });

  it('ends, not fails, when the agent leaves before it was connected', () => {
    expect(run({ type: 'join' }, { type: 'ended' }).status).toBe('ended');
  });

  it('fails with a reason', () => {
    expect(run({ type: 'join' }, { type: 'failed', failure: 'microphone_denied' })).toMatchObject({
      status: 'failed',
      failure: 'microphone_denied',
    });
  });

  it('ignores events once the call is over, and lets the agent join again', () => {
    const ended = run({ type: 'join' }, { type: 'ended' });

    expect(callReducer(ended, { type: 'reconnecting' })).toBe(ended);
    expect(callReducer(ended, { type: 'join' }).status).toBe('connecting');
  });

  it('does not restart a call in progress', () => {
    const connected = run({ type: 'join' }, { type: 'leg', status: 'ANSWERED', at: 1_000 });

    expect(callReducer(connected, { type: 'join' })).toBe(connected);
  });

  it('tells which statuses are active', () => {
    expect(['idle', 'ended', 'failed'].some((status) => isCallActive(status as never))).toBe(false);
    expect(['connecting', 'connected', 'reconnecting'].every((s) => isCallActive(s as never))).toBe(
      true,
    );
  });
});
