import type { MemberRoleKey } from './i18n.ts';

export const APP_URLS = {
  client: import.meta.env.VITE_CLIENT_URL || 'https://client-production-8cd55b5b.up.railway.app',
  crm: import.meta.env.VITE_CRM_URL || 'https://crm-production-cd0f5ed8.up.railway.app',
  repo:
    import.meta.env.VITE_REPO_URL ||
    'https://github.com/femCodersClub-vonage-program/customer-support-logistics',
  org: 'https://github.com/femCodersClub-vonage-program',
  demoVideo: import.meta.env.VITE_DEMO_VIDEO_URL || '',
} as const;

export interface TeamMember {
  name: string;
  roleKey: MemberRoleKey;
  github: string;
  initials: string;
  linkedin?: string;
}

export const CORE_TEAM: readonly TeamMember[] = [
  {
    name: 'Elvia Benedith',
    roleKey: 'teamLead',
    github: 'ElviaBth',
    initials: 'EB',
    linkedin: 'https://www.linkedin.com/in/elvia-benedith/',
  },
  {
    name: 'Clàudia López',
    roleKey: 'developer',
    github: 'claudiabcn',
    initials: 'CL',
    linkedin: 'https://www.linkedin.com/in/claudia-lpez-torres',
  },
  {
    name: 'Paula García',
    roleKey: 'developer',
    github: 'paula-gi',
    initials: 'PG',
    linkedin: 'https://es.linkedin.com/in/paulagarc%C3%ADaiglesias',
  },
  {
    name: 'Alba Riera Velázquez',
    roleKey: 'developer',
    github: 'rieradipe',
    initials: 'AR',
    linkedin: 'https://www.linkedin.com/in/rieradipe/',
  },
  {
    name: 'Violeta Cobo',
    roleKey: 'qaEngineer',
    github: 'viio1',
    initials: 'VC',
    linkedin: 'https://www.linkedin.com/in/violeta-cobo',
  },
];

export const MENTORS: readonly TeamMember[] = [
  {
    name: 'Irina Ichim',
    roleKey: 'mentor',
    github: 'Irina-Ichim',
    initials: 'II',
    linkedin: 'https://www.linkedin.com/in/irina-ichim-desarrolladora/',
  },
  {
    name: 'Gabriela Bustamante',
    roleKey: 'mentor',
    github: 'GabyB73',
    initials: 'GB',
    linkedin: 'https://www.linkedin.com/in/gabriela-bustamante-/',
  },
  {
    name: 'Silvina Lucero',
    roleKey: 'mentor',
    github: 'silvinalucerobcn-spec',
    initials: 'SL',
    linkedin: 'https://www.linkedin.com/in/silvina-lucero/',
  },
];

export function githubProfileUrl(username: string): string {
  return `https://github.com/${username}`;
}

export function githubAvatarUrl(username: string): string {
  return `https://github.com/${username}.png?size=160`;
}
