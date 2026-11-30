import { tokenGenerate } from '@vonage/jwt';

import type { AuthRole } from '@csl/contracts';
import type { ACL } from '@vonage/jwt';

export const CLIENT_TOKEN_TTL_SECONDS = 15 * 60;

export const CUSTOMER_TOKEN_ACL: ACL = {
  paths: {
    '/*/sessions/**': { methods: ['POST', 'PUT'] },
    '/*/conversations/*': { methods: ['GET'] },
    '/*/conversations/*/rtc/*/answer': { methods: ['POST'] },
    '/*/conversations/*/rtc/*/offer/*': { methods: ['POST'] },
    '/*/conversations/*/members/*': { methods: ['PUT', 'DELETE'] },
    '/*/conversations/*/events': { methods: ['POST', 'GET'] },
    '/*/conversations/*/events/**': { methods: ['POST', 'GET'] },
    '/*/knocking/**': { methods: ['POST', 'DELETE'] },
    '/*/legs/**': { methods: ['POST', 'GET'] },
    '/*/v2/rtc/**': { methods: ['POST', 'GET'] },
  },
};

export const AGENT_TOKEN_ACL: ACL = {
  paths: {
    ...CUSTOMER_TOKEN_ACL.paths,
    '/*/conversations/*/members': { methods: ['GET'] },
  },
};

const ACL_BY_ROLE = {
  customer: CUSTOMER_TOKEN_ACL,
  agent: AGENT_TOKEN_ACL,
} as const satisfies Record<AuthRole, ACL>;

export interface ClientToken {
  token: string;
  expiresAt: Date;
}

export type ClientTokenSigner = (userName: string, role: AuthRole) => ClientToken;

export function createClientTokenSigner(
  { applicationId, privateKey }: { applicationId: string; privateKey: string },
  now: () => Date = () => new Date(),
): ClientTokenSigner {
  return (userName, role) => {
    const issuedAt = Math.floor(now().getTime() / 1000);
    const exp = issuedAt + CLIENT_TOKEN_TTL_SECONDS;

    return {
      token: tokenGenerate(applicationId, privateKey, {
        subject: userName,
        acl: ACL_BY_ROLE[role],
        issued_at: issuedAt,
        exp,
      }),
      expiresAt: new Date(exp * 1000),
    };
  };
}
