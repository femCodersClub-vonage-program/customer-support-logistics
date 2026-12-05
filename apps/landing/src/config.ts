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
  role: string;
  github: string;
  initials: string;
}

export const CORE_TEAM: readonly TeamMember[] = [
  {
    name: 'Elvia Benedith',
    role: 'Team Lead',
    github: 'ElviaBth',
    initials: 'EB',
  },
  {
    name: 'Clàudia López',
    role: 'Developer',
    github: 'claudiabcn',
    initials: 'CL',
  },
  {
    name: 'Paula García',
    role: 'Developer',
    github: 'paula-gi',
    initials: 'PG',
  },
  {
    name: 'Alba Riera Velázquez',
    role: 'Developer',
    github: 'rieradipe',
    initials: 'AR',
  },
  {
    name: 'Violeta Cobo',
    role: 'QA Engineer',
    github: 'viio1',
    initials: 'VC',
  },
];

export const MENTORS: readonly TeamMember[] = [
  {
    name: 'Irina Ichim',
    role: 'Mentor',
    github: 'Irina-Ichim',
    initials: 'II',
  },
  {
    name: 'Gabriela Bustamante',
    role: 'Mentor',
    github: 'GabyB73',
    initials: 'GB',
  },
  {
    name: 'Silvina Lucero',
    role: 'Mentor',
    github: 'silvinalucerobcn-spec',
    initials: 'SL',
  },
];

export const VONAGE_APIS = [
  {
    name: 'Verify v2',
    summary: 'Passwordless SMS OTP & Silent Auth customer login',
  },
  {
    name: 'Messages API',
    summary: 'Automated two-way SMS alerts, replies & closure notices',
  },
  {
    name: 'Voice API',
    summary: 'Masked virtual-number outbound calls with DTMF opt-in',
  },
  {
    name: 'Client SDK',
    summary: 'Browser-based 3-way WebRTC mediation with live controls',
  },
] as const;

export function githubProfileUrl(username: string): string {
  return `https://github.com/${username}`;
}

export function githubAvatarUrl(username: string): string {
  return `https://github.com/${username}.png?size=160`;
}
