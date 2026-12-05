import { CheckCircle2, ExternalLink, MoreVertical, Share, Smartphone } from 'lucide-react';
import { useState } from 'react';

import { APP_URLS } from '../config.ts';

import { QrCode } from './QrCode.tsx';

type Platform = 'android' | 'ios';

const GUIDES = {
  android: {
    badge: 'Android · Google Chrome',
    badgeClass: 'install-badge install-badge--android',
    steps: [
      'Open the Customer App URL in Google Chrome on your Android phone.',
      'Tap the “Install app” banner at the bottom—or open the Chrome menu (three dots) at the top right.',
      'Select “Add to Home screen” and confirm to install it like a native app.',
    ],
  },
  ios: {
    badge: 'iPhone · Safari (iOS)',
    badgeClass: 'install-badge install-badge--ios',
    steps: [
      'Open the Customer App URL in Safari on your iPhone.',
      'Tap the Share icon (square with an upward arrow) in the bottom toolbar.',
      'Scroll down, select “Add to Home Screen”, and tap “Add”.',
    ],
  },
} as const;

export function InstallPwaGuide() {
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>('android');

  return (
    <section id="install-pwa" className="section section--soft">
      <div className="container">
        <p className="section__eyebrow">Customer Mobile App (PWA)</p>
        <h2 className="section__title">Install the app on your phone in 10 seconds</h2>
        <p className="section__lead">
          No App Store or Google Play download required. The Customer App is a lightweight
          Progressive Web App with full-screen access and automatic updates.
        </p>

        <div className="install-tabs" role="tablist" aria-label="Choose your mobile platform">
          <button
            type="button"
            role="tab"
            id="tab-android"
            aria-selected={selectedPlatform === 'android'}
            aria-controls="panel-android"
            className={`install-tab${selectedPlatform === 'android' ? ' install-tab--active' : ''}`}
            onClick={() => setSelectedPlatform('android')}
          >
            Android · Chrome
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
            iPhone · Safari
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
              <span className={GUIDES.android.badgeClass}>{GUIDES.android.badge}</span>
              <MoreVertical
                size={18}
                strokeWidth={2}
                className="install-card__hint-icon"
                aria-hidden="true"
              />
            </div>

            <ol className="install-steps">
              {GUIDES.android.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <p className="install-card__note">
              <CheckCircle2 size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Full-screen experience with automatic updates</span>
            </p>
          </article>

          <article
            id="panel-ios"
            role="tabpanel"
            aria-labelledby="tab-ios"
            className={`install-card${selectedPlatform === 'ios' ? ' install-card--active' : ''}`}
          >
            <div className="install-card__header">
              <span className={GUIDES.ios.badgeClass}>{GUIDES.ios.badge}</span>
              <Share
                size={18}
                strokeWidth={2}
                className="install-card__hint-icon"
                aria-hidden="true"
              />
            </div>

            <ol className="install-steps">
              {GUIDES.ios.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <p className="install-card__note">
              <CheckCircle2 size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Launches directly from your iPhone Home Screen</span>
            </p>
          </article>

          <aside className="qr-card" aria-label="Scan QR code to open Customer App on mobile">
            <div className="qr-card__top">
              <Smartphone size={18} strokeWidth={2.2} aria-hidden="true" />
              <h3 className="qr-card__title">Scan from your phone</h3>
            </div>

            <div className="qr-card__frame">
              <QrCode
                value={APP_URLS.client}
                label={`QR code linking to Customer App at ${APP_URLS.client}`}
              />
            </div>

            <p className="qr-card__caption">Point your camera to open the Customer PWA directly</p>

            <a
              href={APP_URLS.client}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary qr-card__cta"
            >
              <span>Open Customer App</span>
              <ExternalLink size={15} strokeWidth={2.2} aria-hidden="true" />
            </a>
          </aside>
        </div>
      </div>
    </section>
  );
}
