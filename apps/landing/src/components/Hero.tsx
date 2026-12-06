import {
  ArrowDown,
  ExternalLink,
  Headphones,
  Lock,
  Mic,
  PhoneCall,
  PlayCircle,
  Smartphone,
} from 'lucide-react';

import { APP_URLS } from '../config.ts';

import type { LandingMessages } from '../i18n.ts';

interface HeroProps {
  messages: LandingMessages['hero'];
}

export function Hero({ messages }: Readonly<HeroProps>) {
  const { preview } = messages;

  return (
    <section id="top" className="hero">
      <div className="container hero__grid">
        <div className="hero__content">
          <p className="hero__badge">
            <span className="hero__badge-dot" aria-hidden="true" />
            <span>{messages.badge}</span>
          </p>

          <h1 className="hero__title">{messages.title}</h1>

          <p className="hero__subtitle">{messages.subtitle}</p>

          <div className="hero__actions">
            <a
              href={APP_URLS.client}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--primary btn--lg"
            >
              <Smartphone size={19} strokeWidth={2.2} aria-hidden="true" />
              <span>{messages.openClient}</span>
              <ExternalLink size={16} strokeWidth={2.2} aria-hidden="true" />
            </a>

            <a
              href={APP_URLS.crm}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--ghost-dark btn--lg"
            >
              <Headphones size={19} strokeWidth={2.2} aria-hidden="true" />
              <span>{messages.openCrm}</span>
              <ExternalLink size={16} strokeWidth={2.2} aria-hidden="true" />
            </a>
          </div>

          <div className="hero__secondary-links">
            <a href="#demo" className="hero__anchor">
              <PlayCircle size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>{messages.watchDemo}</span>
            </a>

            <a href="#install-pwa" className="hero__anchor">
              <ArrowDown size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>{messages.installLink}</span>
            </a>
          </div>
        </div>

        <div className="hero__preview" aria-hidden="true">
          <div className="preview-crm">
            <div className="preview-crm__chrome">
              <span className="preview-crm__dot preview-crm__dot--coral" />
              <span className="preview-crm__dot preview-crm__dot--amber" />
              <span className="preview-crm__dot preview-crm__dot--green" />
              <span className="preview-crm__label">{preview.crmLabel}</span>
            </div>

            <div className="preview-crm__body">
              <div className="preview-card preview-card--highlight">
                <div className="preview-card__row">
                  <span className="preview-card__title">{preview.callTitle}</span>
                  <span className="preview-pill preview-pill--live">{preview.livePill}</span>
                </div>
                <p className="preview-card__meta">{preview.callMeta}</p>
              </div>

              <div className="preview-card">
                <span className="preview-card__title">{preview.timelineTitle}</span>
                <ul className="preview-timeline">
                  <li>{preview.timelineItems[0]}</li>
                  <li>{preview.timelineItems[1]}</li>
                  <li className="preview-timeline__accent">{preview.timelineItems[2]}</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="preview-phone">
            <p className="preview-phone__privacy">
              <Lock size={12} strokeWidth={2.2} />
              <span>{preview.protectedLabel}</span>
            </p>
            <p className="preview-phone__title">{preview.phoneTitle}</p>
            <p className="preview-phone__timer">01:24</p>
            <ul className="preview-phone__list">
              {preview.participants.map((participant, index) => (
                <li
                  key={participant.name}
                  className={`preview-phone__participant${index === 0 ? ' preview-phone__participant--active' : ''}`}
                >
                  <span
                    className={`preview-phone__avatar${index === 0 ? ' preview-phone__avatar--primary' : ''}`}
                  >
                    {participant.initial}
                  </span>
                  <div>
                    <span className="preview-phone__name">{participant.name}</span>
                    <span className="preview-phone__role">{participant.role}</span>
                  </div>
                </li>
              ))}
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
