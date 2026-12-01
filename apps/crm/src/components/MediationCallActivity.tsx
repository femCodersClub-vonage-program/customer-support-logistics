'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { createContext, use, useMemo, useState } from 'react';

import type { Incident } from '@csl/shared-types';
import type { ReactNode } from 'react';

interface MediationCallActivityValue {
  inCall: boolean;
  setInCall: (active: boolean) => void;
}

const MediationCallActivityContext = createContext<MediationCallActivityValue>({
  inCall: false,
  setInCall: () => undefined,
});

export function MediationCallActivityProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [inCall, setInCall] = useState(false);
  const value = useMemo(() => ({ inCall, setInCall }), [inCall]);

  return <MediationCallActivityContext value={value}>{children}</MediationCallActivityContext>;
}

export function useMediationCallActivity(): MediationCallActivityValue {
  return use(MediationCallActivityContext);
}

function ExternalLinkIcon() {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

interface MediationViewIncidentLinkProps {
  incidentId: Incident['id'];
  className?: string;
}

export function MediationViewIncidentLink({
  incidentId,
  className,
}: Readonly<MediationViewIncidentLinkProps>) {
  const t = useTranslations('mediation');
  const { inCall } = useMediationCallActivity();
  const href = `/incidents/${incidentId}`;

  if (inCall) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        title={t('viewIncidentNewTab')}
      >
        {t('viewIncident')}
        <ExternalLinkIcon />
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {t('viewIncident')}
    </Link>
  );
}
