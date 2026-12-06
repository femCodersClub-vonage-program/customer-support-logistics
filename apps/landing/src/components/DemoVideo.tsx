import { PlayCircle } from 'lucide-react';

import { APP_URLS } from '../config.ts';

const CHAPTERS = [
  { time: '0:04', label: 'Passwordless OTP Login' },
  { time: '0:15', label: 'Photo Evidence Report' },
  { time: '0:50', label: 'CRM Inbox & Driver SMS' },
  { time: '1:06', label: 'Live 3-Way Mediation Call' },
  { time: '2:00', label: 'Resolution & Audit Trail' },
] as const;

export function DemoVideo() {
  const videoSrc = APP_URLS.demoVideo || './demo.mp4';

  return (
    <section id="demo" className="section section--dark">
      <div className="container">
        <p className="section__eyebrow section__eyebrow--dark">Live walkthrough</p>
        <h2 className="section__title section__title--dark">Watch the full 2:30 demo</h2>
        <p className="section__lead section__lead--dark">
          See the real Customer PWA, Support CRM, and driver mobile flows working together
          end-to-end—with all personal phone numbers masked for privacy.
        </p>

        <div className="demo-player">
          <div className="demo-player__chrome">
            <span className="demo-player__badge">
              <PlayCircle size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>End-to-End MVP Demo · 1080p HD</span>
            </span>
          </div>

          <video
            className="demo-player__video"
            src={videoSrc}
            poster="./demo-poster.jpg"
            controls
            preload="metadata"
            playsInline
            aria-label="Customer Support Logistics end-to-end MVP demo video"
          >
            Your browser does not support embedded MP4 videos.
          </video>

          <ul className="demo-chapters" aria-label="Demo video highlights">
            {CHAPTERS.map((chapter) => (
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
