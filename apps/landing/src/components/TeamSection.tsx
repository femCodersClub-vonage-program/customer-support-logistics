import { ExternalLink } from 'lucide-react';
import { useState } from 'react';

import { CORE_TEAM, MENTORS, githubAvatarUrl, githubProfileUrl } from '../config.ts';

import type { TeamMember } from '../config.ts';

function MemberAvatar({
  member,
  variant,
}: Readonly<{ member: TeamMember; variant: 'core' | 'mentor' }>) {
  const [imageFailed, setImageFailed] = useState(false);

  if (imageFailed) {
    return (
      <span className={`member-avatar member-avatar--${variant}`} aria-hidden="true">
        {member.initials}
      </span>
    );
  }

  return (
    <img
      src={githubAvatarUrl(member.github)}
      alt=""
      width={56}
      height={56}
      loading="lazy"
      className="member-avatar member-avatar--photo"
      onError={() => setImageFailed(true)}
    />
  );
}

function MemberCard({
  member,
  variant,
}: Readonly<{ member: TeamMember; variant: 'core' | 'mentor' }>) {
  return (
    <li className="member-card">
      <div className="member-card__top">
        <MemberAvatar member={member} variant={variant} />
        <div className="member-card__info">
          <h4 className="member-card__name">{member.name}</h4>
          <span className={`member-card__role member-card__role--${variant}`}>{member.role}</span>
        </div>
      </div>

      <a
        href={githubProfileUrl(member.github)}
        target="_blank"
        rel="noopener noreferrer"
        className="member-card__link"
      >
        <span>GitHub · @{member.github}</span>
        <ExternalLink size={14} strokeWidth={2.2} aria-hidden="true" />
      </a>
    </li>
  );
}

export function TeamSection() {
  return (
    <section id="team" className="section section--white">
      <div className="container">
        <p className="section__eyebrow">The people behind CSL</p>
        <h2 className="section__title">Meet the Team &amp; Mentors</h2>
        <p className="section__lead">
          Built collaboratively as part of the femCodersClub × Vonage Program.
        </p>

        <div className="team-group">
          <h3 className="team-group__heading">Core Team</h3>
          <ul className="team-grid">
            {CORE_TEAM.map((member) => (
              <MemberCard key={member.github} member={member} variant="core" />
            ))}
          </ul>
        </div>

        <div className="team-group">
          <h3 className="team-group__heading">Mentors</h3>
          <ul className="team-grid team-grid--mentors">
            {MENTORS.map((member) => (
              <MemberCard key={member.github} member={member} variant="mentor" />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
