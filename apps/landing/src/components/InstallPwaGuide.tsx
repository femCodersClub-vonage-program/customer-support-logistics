import { CheckCircle2, ExternalLink, MoreVertical, Share, Smartphone } from 'lucide-react';
import { useState } from 'react';

import { APP_URLS } from '../config.ts';

import { QrCode } from './QrCode.tsx';

import type { LandingMessages } from '../i18n.ts';

type Platform = 'android' | 'ios';

interface InstallPwaGuideProps {
  messages: LandingMessages['install'];
}

export function InstallPwaGuide({ messages }: Readonly<InstallPwaGuideProps>) {
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>('android');

  return (
    <section id="install-pwa" className="section section--soft">
      <div className="container">
        <p className="section__eyebrow">{messages.eyebrow}</p>
        <h2 className="section__title">{messages.title}</h2>
        <p className="section__lead">{messages.lead}</p>

        <div className="install-tabs" role="tablist" aria-label={messages.tabsAriaLabel}>
          <button
            type="button"
            role="tab"
            id="tab-android"
            aria-selected={selectedPlatform === 'android'}
            aria-controls="panel-android"
            className={`install-tab${selectedPlatform === 'android' ? ' install-tab--active' : ''}`}
            onClick={() => setSelectedPlatform('android')}
          >
            {messages.androidTab}
          </button>
          <button
            type="button"
            role="tab"
            id="tab-ios"
            aria-selected={selectedPlatform === 'ios'}
            aria-controls="panel-ios"
            className={`install-tab${selectedPlatform === 'ios' ? ' install-tab--active' : ''}`}
            onClick={() => setSelectedPlatform('ios')}
          >
            {messages.iosTab}
          </button>
        </div>

        <div className="install-grid">
          <article
            id="panel-android"
            role="tabpanel"
            aria-labelledby="tab-android"
            className={`install-card${selectedPlatform === 'android' ? ' install-card--active' : ''}`}
          >
            <div className="install-card__header">
              <span className="install-badge install-badge--android">{messages.androidBadge}</span>
              <MoreVertical
                size={18}
                strokeWidth={2}
                className="install-card__hint-icon"
                aria-hidden="true"
              />
            </div>

            <ol className="install-steps">
              {messages.androidSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <p className="install-card__note">
              <CheckCircle2 size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>{messages.androidNote}</span>
            </p>
          </article>

          <article
            id="panel-ios"
            role="tabpanel"
            aria-labelledby="tab-ios"
            className={`install-card${selectedPlatform === 'ios' ? ' install-card--active' : ''}`}
          >
            <div className="install-card__header">
              <span className="install-badge install-badge--ios">{messages.iosBadge}</span>
              <Share
                size={18}
                strokeWidth={2}
                className="install-card__hint-icon"
                aria-hidden="true"
              />
            </div>

            <ol className="install-steps">
              {messages.iosSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <p className="install-card__note">
              <CheckCircle2 size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>{messages.iosNote}</span>
            </p>
          </article>

          <aside className="qr-card" aria-label={messages.qrAsideAriaLabel}>
            <div className="qr-card__top">
              <Smartphone size={18} strokeWidth={2.2} aria-hidden="true" />
              <h3 className="qr-card__title">{messages.qrTitle}</h3>
            </div>

            <div className="qr-card__frame">
              <QrCode value={APP_URLS.client} label={messages.qrAriaLabel(APP_URLS.client)} />
            </div>

            <p className="qr-card__caption">{messages.qrCaption}</p>

            <a
              href={APP_URLS.client}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary qr-card__cta"
            >
              <span>{messages.openClient}</span>
              <ExternalLink size={15} strokeWidth={2.2} aria-hidden="true" />
            </a>
          </aside>
        </div>
      </div>
    </section>
  );
}
