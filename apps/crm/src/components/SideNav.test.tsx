import { fireEvent, screen } from '@testing-library/react';
import { usePathname, useSearchParams } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithIntl } from '../test/render';

import { AppShell } from './AppShell';
import { SideNav } from './SideNav';

vi.mock('next/navigation', () => ({
  usePathname: vi.fn(),
  useSearchParams: vi.fn(),
}));

vi.mock('./ConnectionStatus', () => ({
  ConnectionStatus: () => null,
}));

vi.mock('./LocaleSwitcher', () => ({
  LocaleSwitcher: () => null,
}));

vi.mock('./LogoutButton', () => ({
  LogoutButton: () => null,
}));

describe('SideNav', () => {
  beforeEach(() => {
    vi.mocked(usePathname).mockReset();
    vi.mocked(useSearchParams)
      .mockReset()
      .mockReturnValue(new URLSearchParams() as never);
  });

  it('renders links for inbox views', () => {
    vi.mocked(usePathname).mockReturnValue('/incidents/123');

    renderWithIntl(<SideNav id="test-navigation" collapsed={false} onToggle={() => {}} />);

    const inbox = screen.getByRole('link', { name: 'Inbox' });

    expect(inbox).toHaveAttribute('href', '/inbox');
    expect(inbox).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('link', { name: 'My tickets' })).toHaveAttribute(
      'href',
      '/inbox?agentId=me',
    );
    expect(screen.getByRole('link', { name: 'Escalated' })).toHaveAttribute(
      'href',
      '/inbox?status=escalated',
    );
    expect(screen.getByRole('link', { name: 'Resolved' })).toHaveAttribute(
      'href',
      '/inbox?status=resolved',
    );
  });

  it('marks the inbox link as the current page when on the inbox', () => {
    vi.mocked(usePathname).mockReturnValue('/inbox');

    renderWithIntl(<SideNav id="test-navigation" collapsed={false} onToggle={() => {}} />);

    expect(screen.getByRole('link', { name: 'Inbox' })).toHaveAttribute('aria-current', 'page');
  });

  it('marks My tickets as active when filtering by agentId=me', () => {
    vi.mocked(usePathname).mockReturnValue('/inbox');
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams('agentId=me') as never);

    renderWithIntl(<SideNav id="test-navigation" collapsed={false} onToggle={() => {}} />);

    expect(screen.getByRole('link', { name: 'My tickets' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('link', { name: 'Inbox' })).not.toHaveAttribute('aria-current');
  });

  it('renders the navigation in Spanish', () => {
    vi.mocked(usePathname).mockReturnValue('/inbox');

    renderWithIntl(<SideNav id="test-navigation" collapsed={false} onToggle={() => {}} />, {
      locale: 'es',
    });

    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Bandeja de entrada' })).toHaveAttribute(
      'href',
      '/inbox',
    );
    expect(screen.getByRole('link', { name: 'Mis tickets' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Escalados' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Resueltos' })).toBeInTheDocument();
  });

  it('hides the navigation and makes it inert when collapsed', () => {
    vi.mocked(usePathname).mockReturnValue('/inbox');

    renderWithIntl(<SideNav id="test-navigation" collapsed onToggle={() => {}} />);

    const navigation = document.getElementById('test-navigation');

    expect(navigation).toHaveAttribute('aria-hidden', 'true');
    expect(navigation).toHaveAttribute('inert');
  });
});

describe('AppShell navigation toggle', () => {
  beforeEach(() => {
    vi.mocked(usePathname).mockReset().mockReturnValue('/inbox');
    vi.mocked(useSearchParams)
      .mockReset()
      .mockReturnValue(new URLSearchParams() as never);
  });

  it('starts expanded and collapses when the toggle is clicked', () => {
    renderWithIntl(
      <AppShell>
        <div>Page content</div>
      </AppShell>,
    );

    const toggle = screen.getByRole('button', { name: 'Collapse navigation' });
    const navigation = document.getElementById('crm-side-navigation');

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', 'crm-side-navigation');
    expect(navigation).toHaveAttribute('aria-hidden', 'false');

    fireEvent.click(toggle);

    expect(screen.getByRole('button', { name: 'Expand navigation' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(navigation).toHaveAttribute('aria-hidden', 'true');
    expect(navigation).toHaveAttribute('inert');

    fireEvent.click(screen.getByRole('button', { name: 'Expand navigation' }));

    expect(screen.getByRole('button', { name: 'Collapse navigation' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(navigation).toHaveAttribute('aria-hidden', 'false');
    expect(navigation).not.toHaveAttribute('inert');
  });

  it('uses the Spanish toggle labels', () => {
    renderWithIntl(
      <AppShell>
        <div>Contenido</div>
      </AppShell>,
      { locale: 'es' },
    );

    expect(screen.getByRole('button', { name: 'Contraer navegación' })).toBeInTheDocument();
  });
});
