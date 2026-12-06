import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { App } from './App.tsx';
import { APP_URLS, CORE_TEAM, MENTORS, githubProfileUrl } from './config.ts';

describe('Landing App', () => {
  it('links to the Customer PWA and Support CRM from the hero', () => {
    render(<App />);

    const clientCta = screen.getByRole('link', { name: 'Open Customer App (PWA)' });
    const crmCta = screen.getByRole('link', { name: 'Open Support CRM' });

    expect(clientCta).toHaveAttribute('href', APP_URLS.client);
    expect(clientCta).toHaveAttribute('target', '_blank');
    expect(clientCta).toHaveAttribute('rel', 'noopener noreferrer');

    expect(crmCta).toHaveAttribute('href', APP_URLS.crm);
    expect(crmCta).toHaveAttribute('target', '_blank');
    expect(crmCta).toHaveAttribute('rel', 'noopener noreferrer');

    expect(screen.getByRole('link', { name: 'Watch demo video (2:30)' })).toHaveAttribute(
      'href',
      '#demo',
    );
  });

  it('renders the embedded privacy-safe demo video section with poster', () => {
    const { container } = render(<App />);

    const video = container.querySelector('video.demo-player__video');
    expect(video).not.toBeNull();
    expect(video).toHaveAttribute('src', './demo.mp4');
    expect(video).toHaveAttribute('poster', './demo-poster.jpg');
    expect(video).toHaveAttribute('controls');
  });

  it('switches mobile install instructions between Android and iPhone and renders a QR code', () => {
    render(<App />);

    const androidTab = screen.getByRole('tab', { name: 'Android · Chrome' });
    const iosTab = screen.getByRole('tab', { name: 'iPhone · Safari' });

    expect(androidTab).toHaveAttribute('aria-selected', 'true');
    expect(iosTab).toHaveAttribute('aria-selected', 'false');

    fireEvent.click(iosTab);

    expect(androidTab).toHaveAttribute('aria-selected', 'false');
    expect(iosTab).toHaveAttribute('aria-selected', 'true');

    expect(
      screen.getByRole('img', { name: `QR code linking to Customer App at ${APP_URLS.client}` }),
    ).toBeInTheDocument();
  });

  it('renders the Core Team and Mentors with verified GitHub profile links', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 3, name: 'Core Team' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Mentors' })).toBeInTheDocument();

    for (const member of [...CORE_TEAM, ...MENTORS]) {
      expect(screen.getByRole('heading', { level: 4, name: member.name })).toBeInTheDocument();
      const link = screen.getByRole('link', { name: `GitHub · @${member.github}` });
      expect(link).toHaveAttribute('href', githubProfileUrl(member.github));
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('falls back to initials if a GitHub avatar fails to load', () => {
    const { container } = render(<App />);

    const firstAvatar = container.querySelector('img.member-avatar');
    expect(firstAvatar).not.toBeNull();

    fireEvent.error(firstAvatar!);

    expect(container.querySelector('.member-avatar--core')).toHaveTextContent(
      CORE_TEAM[0]!.initials,
    );
  });
});
