import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { App } from './App.tsx';
import { APP_URLS, CORE_TEAM, MENTORS, githubProfileUrl } from './config.ts';
import { LOCALE_STORAGE_KEY } from './i18n.ts';

describe('Landing App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('defaults to English and links to the Customer PWA, Support CRM, and Demo section', () => {
    render(<App />);

    expect(document.documentElement.lang).toBe('en');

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

  it('switches between English and Spanish, updates document metadata, and persists choice', () => {
    render(<App />);

    const enButton = screen.getByRole('button', { name: 'EN' });
    const esButton = screen.getByRole('button', { name: 'ES' });

    expect(enButton).toHaveAttribute('aria-pressed', 'true');
    expect(esButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(esButton);

    expect(document.documentElement.lang).toBe('es');
    expect(document.title).toContain('Mediación de entregas en tiempo real');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('es');
    expect(esButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Abrir App Cliente (PWA)' })).toHaveAttribute(
      'href',
      APP_URLS.client,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Equipo' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Mentoras' })).toBeInTheDocument();

    fireEvent.click(enButton);

    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('en');
    expect(screen.getByRole('link', { name: 'Open Customer App (PWA)' })).toBeInTheDocument();
  });

  it('respects ?lang=es in the URL query string', () => {
    window.history.replaceState({}, '', '/?lang=es');

    render(<App />);

    expect(document.documentElement.lang).toBe('es');
    expect(screen.getByRole('button', { name: 'ES' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Abrir CRM de Soporte' })).toHaveAttribute(
      'href',
      APP_URLS.crm,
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

  it('renders LinkedIn profile links only for members with a configured URL', () => {
    render(<App />);

    for (const member of [...CORE_TEAM, ...MENTORS]) {
      const linkName = `LinkedIn · ${member.name}`;

      if (member.linkedin) {
        const link = screen.getByRole('link', { name: linkName });

        expect(link).toHaveAttribute('href', member.linkedin);
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      } else {
        expect(screen.queryByRole('link', { name: linkName })).not.toBeInTheDocument();
      }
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
