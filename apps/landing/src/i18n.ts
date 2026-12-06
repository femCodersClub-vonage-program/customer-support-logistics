export type Locale = 'en' | 'es';

export type MemberRoleKey = 'teamLead' | 'developer' | 'qaEngineer' | 'mentor';

export interface LandingMessages {
  documentTitle: string;
  nav: {
    ariaLabel: string;
    howItWorks: string;
    demo: string;
    install: string;
    team: string;
    github: string;
    languageLabel: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    openClient: string;
    openCrm: string;
    watchDemo: string;
    installLink: string;
    preview: {
      crmLabel: string;
      callTitle: string;
      livePill: string;
      callMeta: string;
      timelineTitle: string;
      timelineItems: readonly [string, string, string];
      protectedLabel: string;
      phoneTitle: string;
      participants: readonly [
        { initial: string; name: string; role: string },
        { initial: string; name: string; role: string },
        { initial: string; name: string; role: string },
      ];
    };
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    lead: string;
    steps: readonly [
      { number: string; title: string; description: string; tag: string },
      { number: string; title: string; description: string; tag: string },
      { number: string; title: string; description: string; tag: string },
    ];
    vonageAriaLabel: string;
    vonageTitle: string;
    vonageApis: readonly { name: string; summary: string }[];
  };
  demo: {
    eyebrow: string;
    title: string;
    lead: string;
    badge: string;
    videoAriaLabel: string;
    fallback: string;
    chaptersAriaLabel: string;
    chapters: readonly { time: string; label: string }[];
  };
  install: {
    eyebrow: string;
    title: string;
    lead: string;
    tabsAriaLabel: string;
    androidTab: string;
    iosTab: string;
    androidBadge: string;
    iosBadge: string;
    androidSteps: readonly [string, string, string];
    iosSteps: readonly [string, string, string];
    androidNote: string;
    iosNote: string;
    qrAsideAriaLabel: string;
    qrTitle: string;
    qrAriaLabel: (url: string) => string;
    qrCaption: string;
    openClient: string;
  };
  team: {
    eyebrow: string;
    title: string;
    lead: string;
    coreHeading: string;
    mentorsHeading: string;
    roles: Record<MemberRoleKey, string>;
  };
  footer: {
    meta: string;
    clientApp: string;
    supportCrm: string;
    githubRepo: string;
  };
}

export const LOCALE_STORAGE_KEY = 'csl.landing.locale';

export const MESSAGES: Record<Locale, LandingMessages> = {
  en: {
    documentTitle: 'Customer Support Logistics — Real-Time Delivery Mediation',
    nav: {
      ariaLabel: 'Primary navigation',
      howItWorks: 'How it works',
      demo: 'Demo',
      install: 'Install mobile app',
      team: 'Team',
      github: 'GitHub',
      languageLabel: 'Select language',
    },
    hero: {
      badge: 'femCodersClub × Vonage Program',
      title: 'Real-time delivery mediation without exposing phone numbers',
      subtitle:
        'Connect customers via a mobile PWA, support agents in a real-time CRM, and couriers over native SMS and voice calls—powered end-to-end by Vonage APIs.',
      openClient: 'Open Customer App (PWA)',
      openCrm: 'Open Support CRM',
      watchDemo: 'Watch demo video (2:30)',
      installLink: 'How to install the Customer App on your phone',
      preview: {
        crmLabel: 'Support CRM · Live Mediation',
        callTitle: '3-Way Mediation Call',
        livePill: 'Connected · 01:24',
        callMeta: 'Agent · Customer (PWA) · Driver (Phone)',
        timelineTitle: 'Real-time Audit Timeline (SSE)',
        timelineItems: [
          'Driver alerted automatically via Vonage SMS',
          'Driver replied “2” to request mediation',
          '3 participants bridged via virtual number',
        ],
        protectedLabel: 'Protected · Numbers hidden',
        phoneTitle: 'Mediation call',
        participants: [
          { initial: 'S', name: 'Support', role: 'In call' },
          { initial: 'D', name: 'Driver', role: 'By phone' },
          { initial: 'Y', name: 'You', role: 'Mic active' },
        ],
      },
    },
    howItWorks: {
      eyebrow: 'About the project',
      title: 'A unified workflow for last-mile delivery issues',
      lead: 'Designed to cut resolution times and protect personal phone numbers from the first report to automated closure.',
      steps: [
        {
          number: '01',
          title: 'Customer reports with photo evidence',
          description:
            'Passwordless OTP login via Vonage Verify v2. Customers select the order, capture photo or video evidence right in the browser, and track progress live.',
          tag: 'Customer PWA · Verify v2',
        },
        {
          number: '02',
          title: 'Driver responds by SMS—no app needed',
          description:
            'The assigned courier immediately receives an automated SMS summary and replies directly from native Messages to resolve or request a live mediation call.',
          tag: 'Two-Way SMS · Messages API',
        },
        {
          number: '03',
          title: 'Privacy-first 3-way mediation call',
          description:
            'Support and customer join from their browsers (WebRTC) while the driver dials in via a Vonage virtual number. Personal phone numbers stay hidden on both sides.',
          tag: 'Client SDK + Voice API',
        },
      ],
      vonageAriaLabel: 'Vonage APIs powering the platform',
      vonageTitle: 'Powered by Vonage APIs',
      vonageApis: [
        { name: 'Verify v2', summary: 'Passwordless SMS OTP & Silent Auth customer login' },
        {
          name: 'Messages API',
          summary: 'Automated two-way SMS alerts, replies & closure notices',
        },
        { name: 'Voice API', summary: 'Masked virtual-number outbound calls with DTMF opt-in' },
        { name: 'Client SDK', summary: 'Browser-based 3-way WebRTC mediation with live controls' },
      ],
    },
    demo: {
      eyebrow: 'Live walkthrough',
      title: 'Watch the full 2:30 demo',
      lead: 'See the real Customer PWA, Support CRM, and driver mobile flows working together end-to-end—with all personal phone numbers masked for privacy.',
      badge: 'End-to-End MVP Demo · 1080p HD',
      videoAriaLabel: 'Customer Support Logistics end-to-end MVP demo video',
      fallback: 'Your browser does not support embedded MP4 videos.',
      chaptersAriaLabel: 'Demo video highlights',
      chapters: [
        { time: '0:04', label: 'Passwordless OTP Login' },
        { time: '0:15', label: 'Photo Evidence Report' },
        { time: '0:50', label: 'CRM Inbox & Driver SMS' },
        { time: '1:06', label: 'Live 3-Way Mediation Call' },
        { time: '2:00', label: 'Resolution & Audit Trail' },
      ],
    },
    install: {
      eyebrow: 'Customer Mobile App (PWA)',
      title: 'Install the app on your phone in 10 seconds',
      lead: 'No App Store or Google Play download required. The Customer App is a lightweight Progressive Web App with full-screen access and automatic updates.',
      tabsAriaLabel: 'Choose your mobile platform',
      androidTab: 'Android · Chrome',
      iosTab: 'iPhone · Safari',
      androidBadge: 'Android · Google Chrome',
      iosBadge: 'iPhone · Safari (iOS)',
      androidSteps: [
        'Open the Customer App URL in Google Chrome on your Android phone.',
        'Tap the “Install app” banner at the bottom—or open the Chrome menu (three dots) at the top right.',
        'Select “Add to Home screen” and confirm to install it like a native app.',
      ],
      iosSteps: [
        'Open the Customer App URL in Safari on your iPhone.',
        'Tap the Share icon (square with an upward arrow) in the bottom toolbar.',
        'Scroll down, select “Add to Home Screen”, and tap “Add”.',
      ],
      androidNote: 'Full-screen experience with automatic updates',
      iosNote: 'Launches directly from your iPhone Home Screen',
      qrAsideAriaLabel: 'Scan QR code to open Customer App on mobile',
      qrTitle: 'Scan from your phone',
      qrAriaLabel: (url) => `QR code linking to Customer App at ${url}`,
      qrCaption: 'Point your camera to open the Customer PWA directly',
      openClient: 'Open Customer App',
    },
    team: {
      eyebrow: 'The people behind CSL',
      title: 'Meet the Team & Mentors',
      lead: 'Built collaboratively as part of the femCodersClub × Vonage Program.',
      coreHeading: 'Core Team',
      mentorsHeading: 'Mentors',
      roles: {
        teamLead: 'Team Lead',
        developer: 'Developer',
        qaEngineer: 'QA Engineer',
        mentor: 'Mentor',
      },
    },
    footer: {
      meta: 'Built for the femCodersClub × Vonage Program',
      clientApp: 'Customer App',
      supportCrm: 'Support CRM',
      githubRepo: 'GitHub Repo',
    },
  },
  es: {
    documentTitle: 'Customer Support Logistics — Mediación de entregas en tiempo real',
    nav: {
      ariaLabel: 'Navegación principal',
      howItWorks: 'Cómo funciona',
      demo: 'Demo',
      install: 'Instalar en móvil',
      team: 'Equipo',
      github: 'GitHub',
      languageLabel: 'Seleccionar idioma',
    },
    hero: {
      badge: 'Programa femCodersClub × Vonage',
      title: 'Mediación de entregas en tiempo real, sin exponer teléfonos',
      subtitle:
        'Conecta a clientes desde una PWA móvil, agentes de soporte en un CRM en tiempo real y repartidores por SMS y llamadas de voz, impulsado de principio a fin por las APIs de Vonage.',
      openClient: 'Abrir App Cliente (PWA)',
      openCrm: 'Abrir CRM de Soporte',
      watchDemo: 'Ver vídeo demo (2:30)',
      installLink: 'Cómo instalar la App Cliente en tu móvil',
      preview: {
        crmLabel: 'CRM de Soporte · Mediación en directo',
        callTitle: 'Llamada de mediación a 3',
        livePill: 'Conectada · 01:24',
        callMeta: 'Agente · Cliente (PWA) · Repartidor (Teléfono)',
        timelineTitle: 'Timeline en tiempo real (SSE)',
        timelineItems: [
          'Repartidor avisado automáticamente por SMS de Vonage',
          'El repartidor responde «2» para solicitar mediación',
          '3 participantes unidos mediante número virtual',
        ],
        protectedLabel: 'Protegida · Números ocultos',
        phoneTitle: 'Llamada de mediación',
        participants: [
          { initial: 'S', name: 'Soporte', role: 'En llamada' },
          { initial: 'R', name: 'Repartidor', role: 'Por teléfono' },
          { initial: 'T', name: 'Tú', role: 'Mic activo' },
        ],
      },
    },
    howItWorks: {
      eyebrow: 'Sobre el proyecto',
      title: 'Un flujo unificado para incidencias de última milla',
      lead: 'Pensado para acortar los tiempos de resolución y proteger los teléfonos personales desde el primer aviso hasta el cierre automático.',
      steps: [
        {
          number: '01',
          title: 'El cliente reporta con foto de evidencia',
          description:
            'Acceso sin contraseña mediante OTP con Vonage Verify v2. El cliente elige el pedido, hace una foto o vídeo desde el navegador y sigue el estado en vivo.',
          tag: 'App Cliente · Verify v2',
        },
        {
          number: '02',
          title: 'El repartidor responde por SMS, sin instalar app',
          description:
            'El repartidor asignado recibe al instante un SMS automático y responde desde Mensajes para resolver el aviso o pedir una llamada de mediación.',
          tag: 'SMS bidireccional · Messages API',
        },
        {
          number: '03',
          title: 'Llamada de mediación a 3 con privacidad total',
          description:
            'Soporte y cliente entran desde el navegador (WebRTC) y el repartidor se une por teléfono con un número virtual de Vonage, sin exponer números personales.',
          tag: 'Client SDK + Voice API',
        },
      ],
      vonageAriaLabel: 'APIs de Vonage que impulsan la plataforma',
      vonageTitle: 'Impulsado por las APIs de Vonage',
      vonageApis: [
        { name: 'Verify v2', summary: 'Login sin contraseña con SMS OTP y Silent Auth' },
        {
          name: 'Messages API',
          summary: 'Avisos SMS automáticos, respuestas y confirmación de cierre',
        },
        {
          name: 'Voice API',
          summary: 'Llamadas salientes con número virtual enmascarado y acceso por DTMF',
        },
        {
          name: 'Client SDK',
          summary: 'Mediación WebRTC a 3 bandas en el navegador con controles en vivo',
        },
      ],
    },
    demo: {
      eyebrow: 'Recorrido en directo',
      title: 'Mira la demo completa de 2:30',
      lead: 'Descubre la App Cliente (PWA), el CRM de Soporte y los flujos móviles del repartidor funcionando de extremo a extremo, con todos los teléfonos personales ocultos.',
      badge: 'Demo MVP completa · 1080p HD',
      videoAriaLabel: 'Vídeo demo completo de Customer Support Logistics',
      fallback: 'Tu navegador no soporta vídeos MP4 integrados.',
      chaptersAriaLabel: 'Momentos destacados del vídeo demo',
      chapters: [
        { time: '0:04', label: 'Login OTP sin contraseña' },
        { time: '0:15', label: 'Reporte con foto' },
        { time: '0:50', label: 'CRM y SMS al repartidor' },
        { time: '1:06', label: 'Llamada de mediación a 3' },
        { time: '2:00', label: 'Resolución y timeline' },
      ],
    },
    install: {
      eyebrow: 'App Cliente móvil (PWA)',
      title: 'Instala la app en tu móvil en 10 segundos',
      lead: 'Sin pasar por App Store ni Google Play. La App Cliente es una Progressive Web App ligera con acceso a pantalla completa y actualizaciones automáticas.',
      tabsAriaLabel: 'Elige tu plataforma móvil',
      androidTab: 'Android · Chrome',
      iosTab: 'iPhone · Safari',
      androidBadge: 'Android · Google Chrome',
      iosBadge: 'iPhone · Safari (iOS)',
      androidSteps: [
        'Abre la URL de la App Cliente desde Google Chrome en tu móvil Android.',
        'Pulsa el banner «Instalar app» abajo o abre el menú de Chrome (tres puntos) arriba a la derecha.',
        'Elige «Añadir a pantalla de inicio» y confirma para usarla como una app nativa.',
      ],
      iosSteps: [
        'Abre la URL de la App Cliente desde Safari en tu iPhone.',
        'Pulsa el botón Compartir (cuadrado con una flecha hacia arriba) en la barra inferior.',
        'Baja, selecciona «Añadir a pantalla de inicio» y pulsa «Añadir».',
      ],
      androidNote: 'Experiencia a pantalla completa con actualizaciones automáticas',
      iosNote: 'Se abre directamente desde la pantalla de inicio de tu iPhone',
      qrAsideAriaLabel: 'Escanea el código QR para abrir la App Cliente en tu móvil',
      qrTitle: 'Escanea desde tu móvil',
      qrAriaLabel: (url) => `Código QR con enlace a la App Cliente en ${url}`,
      qrCaption: 'Apunta con tu cámara para abrir la PWA Cliente directamente',
      openClient: 'Abrir App Cliente',
    },
    team: {
      eyebrow: 'Quién está detrás de CSL',
      title: 'Conoce al equipo y mentoras',
      lead: 'Desarrollado colaborativamente dentro del programa femCodersClub × Vonage.',
      coreHeading: 'Equipo',
      mentorsHeading: 'Mentoras',
      roles: {
        teamLead: 'Team Lead',
        developer: 'Developer',
        qaEngineer: 'QA Engineer',
        mentor: 'Mentora',
      },
    },
    footer: {
      meta: 'Desarrollado para el programa femCodersClub × Vonage',
      clientApp: 'App Cliente',
      supportCrm: 'CRM Soporte',
      githubRepo: 'Repo GitHub',
    },
  },
};

function parseLocale(value: string | null): Locale | null {
  if (value === 'en' || value === 'es') {
    return value;
  }

  return null;
}

export function resolveInitialLocale(): Locale {
  if (typeof window === 'undefined') {
    return 'en';
  }

  const fromQuery = parseLocale(new URLSearchParams(window.location.search).get('lang'));

  if (fromQuery) {
    return fromQuery;
  }

  try {
    const stored = parseLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));

    if (stored) {
      return stored;
    }
  } catch {
    // Storage may be unavailable in restricted contexts.
  }

  return 'en';
}

export function saveLocale(locale: Locale): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage write errors.
  }
}
