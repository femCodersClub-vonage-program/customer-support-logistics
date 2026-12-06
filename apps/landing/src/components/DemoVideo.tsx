import { PlayCircle } from 'lucide-react';

import { APP_URLS } from '../config.ts';

import type { LandingMessages } from '../i18n.ts';

interface DemoVideoProps {
  messages: LandingMessages['demo'];
}

export function DemoVideo({ messages }: Readonly<DemoVideoProps>) {
  const videoSrc = APP_URLS.demoVideo || './demo.mp4';

  return (
    <section id="demo" className="section section--dark">
      <div className="container">
        <p className="section__eyebrow section__eyebrow--dark">{messages.eyebrow}</p>
        <h2 className="section__title section__title--dark">{messages.title}</h2>
        <p className="section__lead section__lead--dark">{messages.lead}</p>

        <div className="demo-player">
          <div className="demo-player__chrome">
            <span className="demo-player__badge">
              <PlayCircle size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>{messages.badge}</span>
            </span>
          </div>

          <video
            className="demo-player__video"
            src={videoSrc}
            poster="./demo-poster.jpg"
            controls
            preload="metadata"
            playsInline
            aria-label={messages.videoAriaLabel}
          >
            {messages.fallback}
          </video>

          <ul className="demo-chapters" aria-label={messages.chaptersAriaLabel}>
            {messages.chapters.map((chapter) => (
              <li key={chapter.time} className="demo-chapters__item">
                <span className="demo-chapters__time">{chapter.time}</span>
                <span className="demo-chapters__label">{chapter.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
