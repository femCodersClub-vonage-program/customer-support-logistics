import { Camera, MessageSquareText, PhoneCall } from 'lucide-react';

import { VONAGE_APIS } from '../config.ts';

const STEPS = [
  {
    number: '01',
    icon: Camera,
    title: 'Customer reports with photo evidence',
    description:
      'Passwordless OTP login via Vonage Verify v2. Customers select the order, capture photo or video evidence right in the browser, and track progress live.',
    tag: 'Customer PWA · Verify v2',
  },
  {
    number: '02',
    icon: MessageSquareText,
    title: 'Driver responds by SMS—no app needed',
    description:
      'The assigned courier immediately receives an automated SMS summary and replies directly from native Messages to resolve or request a live mediation call.',
    tag: 'Two-Way SMS · Messages API',
  },
  {
    number: '03',
    icon: PhoneCall,
    title: 'Privacy-first 3-way mediation call',
    description:
      'Support and customer join from their browsers (WebRTC) while the driver dials in via a Vonage virtual number. Personal phone numbers stay hidden on both sides.',
    tag: 'Client SDK + Voice API',
  },
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" className="section section--white">
      <div className="container">
        <p className="section__eyebrow">About the project</p>
        <h2 className="section__title">A unified workflow for last-mile delivery issues</h2>
        <p className="section__lead">
          Designed to cut resolution times and protect personal phone numbers from the first report
          to automated closure.
        </p>

        <ol className="steps-grid">
          {STEPS.map(({ number, icon: Icon, title, description, tag }) => (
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
          ))}
        </ol>

        <div className="vonage-strip" aria-label="Vonage APIs powering the platform">
          <div className="vonage-strip__header">
            <span className="vonage-strip__title">Powered by Vonage APIs</span>
          </div>
          <ul className="vonage-strip__list">
            {VONAGE_APIS.map((api) => (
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
