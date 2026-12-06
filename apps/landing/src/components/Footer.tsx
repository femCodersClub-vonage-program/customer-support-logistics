import { ExternalLink } from 'lucide-react';

import { APP_URLS } from '../config.ts';

import type { LandingMessages } from '../i18n.ts';

interface FooterProps {
  messages: LandingMessages['footer'];
}

export function Footer({ messages }: Readonly<FooterProps>) {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <span className="brand-mark" aria-hidden="true">
            CSL
          </span>
          <div>
            <p className="footer__title">Customer Support Logistics</p>
            <p className="footer__meta">{messages.meta}</p>
          </div>
        </div>

        <div className="footer__links">
          <a
            href={APP_URLS.client}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--ghost-dark btn--sm"
          >
            <span>{messages.clientApp}</span>
            <ExternalLink size={14} strokeWidth={2.2} aria-hidden="true" />
          </a>

          <a
            href={APP_URLS.crm}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--ghost-dark btn--sm"
          >
            <span>{messages.supportCrm}</span>
            <ExternalLink size={14} strokeWidth={2.2} aria-hidden="true" />
          </a>

          <a
            href={APP_URLS.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--primary btn--sm"
          >
            <span>{messages.githubRepo}</span>
            <ExternalLink size={14} strokeWidth={2.2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
