import { Camera, MessageSquareText, PhoneCall } from 'lucide-react';

import type { LandingMessages } from '../i18n.ts';

const STEP_ICONS = [Camera, MessageSquareText, PhoneCall] as const;

interface HowItWorksProps {
  messages: LandingMessages['howItWorks'];
}

export function HowItWorks({ messages }: Readonly<HowItWorksProps>) {
  return (
    <section id="how-it-works" className="section section--white">
      <div className="container">
        <p className="section__eyebrow">{messages.eyebrow}</p>
        <h2 className="section__title">{messages.title}</h2>
        <p className="section__lead">{messages.lead}</p>

        <ol className="steps-grid">
          {messages.steps.map(({ number, title, description, tag }, index) => {
            const Icon = STEP_ICONS[index]!;

            return (
              <li key={number} className="step-card">
                <div className="step-card__top">
                  <span className="step-card__num">{number}</span>
                  <span className="step-card__icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={2} />
                  </span>
                </div>
                <h3 className="step-card__title">{title}</h3>
                <p className="step-card__desc">{description}</p>
                <span className="step-card__tag">{tag}</span>
              </li>
            );
          })}
        </ol>

        <div className="vonage-strip" aria-label={messages.vonageAriaLabel}>
          <div className="vonage-strip__header">
            <span className="vonage-strip__title">{messages.vonageTitle}</span>
          </div>
          <ul className="vonage-strip__list">
            {messages.vonageApis.map((api) => (
              <li key={api.name} className="vonage-strip__item">
                <strong className="vonage-strip__name">{api.name}</strong>
                <span className="vonage-strip__summary">{api.summary}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
