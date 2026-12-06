import { ExternalLink } from 'lucide-react';

import { APP_URLS } from '../config.ts';

export function Navbar() {
  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <a className="navbar__brand" href="#top">
          <span className="brand-mark" aria-hidden="true">
            CSL
          </span>
          <span className="navbar__title">Customer Support Logistics</span>
        </a>

        <nav className="navbar__nav" aria-label="Primary navigation">
          <a href="#how-it-works" className="navbar__link">
            How it works
          </a>
          <a href="#demo" className="navbar__link">
            Demo
          </a>
          <a href="#install-pwa" className="navbar__link">
            Install mobile app
          </a>
          <a href="#team" className="navbar__link">
            Team
          </a>
          <a
            href={APP_URLS.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--primary btn--sm"
          >
            <span>GitHub</span>
            <ExternalLink size={15} strokeWidth={2.2} aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}
