import {
  ArrowDown,
  ExternalLink,
  Headphones,
  Lock,
  Mic,
  PhoneCall,
  Smartphone,
} from 'lucide-react';

import { APP_URLS } from '../config.ts';

export function Hero() {
  return (
    <section id="top" className="hero">
      <div className="container hero__grid">
        <div className="hero__content">
          <p className="hero__badge">
            <span className="hero__badge-dot" aria-hidden="true" />
            <span>femCodersClub × Vonage Program</span>
          </p>

          <h1 className="hero__title">
            Real-time delivery mediation without exposing phone numbers
          </h1>

          <p className="hero__subtitle">
            Connect customers via a mobile PWA, support agents in a real-time CRM, and couriers over
            native SMS and voice calls—powered end-to-end by Vonage APIs.
          </p>

          <div className="hero__actions">
            <a
              href={APP_URLS.client}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary btn--lg"
            >
              <Smartphone size={19} strokeWidth={2.2} aria-hidden="true" />
              <span>Open Customer App (PWA)</span>
              <ExternalLink size={16} strokeWidth={2.2} aria-hidden="true" />
            </a>

            <a
              href={APP_URLS.crm}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--ghost-dark btn--lg"
            >
              <Headphones size={19} strokeWidth={2.2} aria-hidden="true" />
              <span>Open Support CRM</span>
              <ExternalLink size={16} strokeWidth={2.2} aria-hidden="true" />
            </a>
          </div>

          <div className="hero__secondary-links">
            <a href="#install-pwa" className="hero__anchor">
              <ArrowDown size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>How to install the Customer App on your phone</span>
            </a>

            {APP_URLS.demoVideo && (
              <a
                href={APP_URLS.demoVideo}
                target="_blank"
                rel="noopener noreferrer"
                className="hero__anchor"
              >
                <PhoneCall size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Watch demo video</span>
              </a>
            )}
          </div>
        </div>

        <div className="hero__preview" aria-hidden="true">
          <div className="preview-crm">
            <div className="preview-crm__chrome">
              <span className="preview-crm__dot preview-crm__dot--coral" />
              <span className="preview-crm__dot preview-crm__dot--amber" />
              <span className="preview-crm__dot preview-crm__dot--green" />
              <span className="preview-crm__label">Support CRM · Live Mediation</span>
            </div>

            <div className="preview-crm__body">
              <div className="preview-card preview-card--highlight">
                <div className="preview-card__row">
                  <span className="preview-card__title">3-Way Mediation Call</span>
                  <span className="preview-pill preview-pill--live">Connected · 01:24</span>
                </div>
                <p className="preview-card__meta">Agent · Customer (PWA) · Driver (Phone)</p>
              </div>

              <div className="preview-card">
                <span className="preview-card__title">Real-time Audit Timeline (SSE)</span>
                <ul className="preview-timeline">
                  <li>Driver alerted automatically via Vonage SMS</li>
                  <li>Driver replied &ldquo;2&rdquo; to request mediation</li>
                  <li className="preview-timeline__accent">
                    3 participants bridged via virtual number
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="preview-phone">
            <p className="preview-phone__privacy">
              <Lock size={12} strokeWidth={2.2} />
              <span>Protected · Numbers hidden</span>
            </p>
            <p className="preview-phone__title">Mediation call</p>
            <p className="preview-phone__timer">01:24</p>
            <ul className="preview-phone__list">
              <li className="preview-phone__participant preview-phone__participant--active">
                <span className="preview-phone__avatar preview-phone__avatar--primary">S</span>
                <div>
                  <span className="preview-phone__name">Support</span>
                  <span className="preview-phone__role">In call</span>
                </div>
              </li>
              <li className="preview-phone__participant">
                <span className="preview-phone__avatar">D</span>
                <div>
                  <span className="preview-phone__name">Driver</span>
                  <span className="preview-phone__role">By phone</span>
                </div>
              </li>
              <li className="preview-phone__participant">
                <span className="preview-phone__avatar">Y</span>
                <div>
                  <span className="preview-phone__name">You</span>
                  <span className="preview-phone__role">Mic active</span>
                </div>
              </li>
            </ul>
            <div className="preview-phone__controls">
              <span className="preview-phone__btn preview-phone__btn--mute">
                <Mic size={16} strokeWidth={2.2} />
              </span>
              <span className="preview-phone__btn preview-phone__btn--end">
                <PhoneCall size={16} strokeWidth={2.2} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
