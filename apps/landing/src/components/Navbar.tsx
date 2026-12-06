import { ExternalLink } from 'lucide-react';

import { APP_URLS } from '../config.ts';

import type { LandingMessages, Locale } from '../i18n.ts';

interface NavbarProps {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  messages: LandingMessages['nav'];
}

export function Navbar({ locale, onLocaleChange, messages }: Readonly<NavbarProps>) {
  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <a className="navbar__brand" href="#top">
          <span className="brand-mark" aria-hidden="true">
            CSL
          </span>
          <span className="navbar__title">Customer Support Logistics</span>
        </a>

        <nav className="navbar__nav" aria-label={messages.ariaLabel}>
          <a href="#how-it-works" className="navbar__link">
            {messages.howItWorks}
          </a>
          <a href="#demo" className="navbar__link">
            {messages.demo}
          </a>
          <a href="#install-pwa" className="navbar__link">
            {messages.install}
          </a>
          <a href="#team" className="navbar__link">
            {messages.team}
          </a>

          <div className="lang-switch" role="group" aria-label={messages.languageLabel}>
            <button
              type="button"
              className={`lang-switch__btn${locale === 'en' ? ' lang-switch__btn--active' : ''}`}
              aria-pressed={locale === 'en'}
              onClick={() => onLocaleChange('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={`lang-switch__btn${locale === 'es' ? ' lang-switch__btn--active' : ''}`}
              aria-pressed={locale === 'es'}
              onClick={() => onLocaleChange('es')}
            >
              ES
            </button>
          </div>

          <a
            href={APP_URLS.repo}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--primary btn--sm"
          >
            <span>{messages.github}</span>
            <ExternalLink size={15} strokeWidth={2.2} aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}
