import { Vonage } from '@vonage/server-sdk';

import type { NccoAction } from './ncco.js';
import type { Channels, SilentAuthChannel } from '@vonage/verify2';

type PhoneEndpoint = {
  type: 'phone';
  number: string;
};

export interface VonageClient {
  messages: {
    send(params: {
      channel: 'sms';
      messageType: 'text';
      to: string;
      from: string;
      text: string;
    }): Promise<{ messageUUID: string }>;
  };
  voice: {
    createOutboundCall(call: {
      to: PhoneEndpoint[];
      from: PhoneEndpoint;
      ncco: NccoAction[];
    }): Promise<{ uuid: string }>;
    transferCallWithNCCO(uuid: string, ncco: NccoAction[]): Promise<void>;
    hangupCall(uuid: string): Promise<void>;
    getCall(uuid: string): Promise<{ status?: string }>;
  };
  verify2: {
    newRequest(params: {
      brand: string;
      locale: string;
      codeLength: 6;
      channelTimeout: number;
      workflow: (
        | { channel: Channels.SMS; to: string }
        | { channel: SilentAuthChannel.SILENT_AUTH; to: string; redirectUrl: string }
      )[];
    }): Promise<{ requestId: string; checkUrl?: string }>;
    checkCode(requestId: string, code: string): Promise<string>;
    nextWorkflow(requestId: string): Promise<boolean>;
  };
  users: {
    createUser(user: { name: string }): Promise<{ id?: string }>;
  };
}

export interface VonageCredentials {
  apiKey: string;
  apiSecret: string;
  applicationId: string;
  privateKey: string;
}

export const VONAGE_TIMEOUT_MS = 10_000;

export function createVonageClient(credentials: VonageCredentials): VonageClient {
  return new Vonage(credentials, { timeout: VONAGE_TIMEOUT_MS });
}
