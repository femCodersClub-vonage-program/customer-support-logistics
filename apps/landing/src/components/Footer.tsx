import { ExternalLink } from 'lucide-react';

import { APP_URLS } from '../config.ts';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <span className="brand-mark" aria-hidden="true">
            CSL
          </span>
          <div>
            <p className="footer__title">Customer Support Logistics</p>
            <p className="footer__meta">Built for the femCodersClub × Vonage Program</p>
          </div>
        </div>

        <div className="footer__links">
          <a
            href={APP_URLS.client}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--ghost-dark btn--sm"
          >
            <span>Customer App</span>
            <ExternalLink size={14} strokeWidth={2.2} aria-hidden="true" />
          </a>

          <a
            href={APP_URLS.crm}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--ghost-dark btn--sm"
          >
            <span>Support CRM</span>
            <ExternalLink size={14} strokeWidth={2.2} aria-hidden="true" />
          </a>

          <a
            href={APP_URLS.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--primary btn--sm"
          >
            <span>GitHub Repo</span>
            <ExternalLink size={14} strokeWidth={2.2} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}
