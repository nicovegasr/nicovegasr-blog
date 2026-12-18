import { defineCopy } from '@/i18n/copy';

const es = {
  metaTitle: 'Nicolás Vegas Rodríguez (nicovegasr) — Ingeniero de software',
  metaDescription:
    'Nicolás Vegas Rodríguez (Nico Vegas), ingeniero de software de backend, arquitectura e infraestructura: lo que aporto, mi trayectoria y lo que conozco.',
  trailLabel: 'Nicolás Vegas: recorrido por lo que aporto, mi trayectoria y lo que conozco',
  name: 'Nicolás Vegas',
  role: 'Ingeniero de software · Backend, arquitectura e infraestructura',
  intro:
    'Investigo problemas complejos, hago más fiables los sistemas que ya están en producción y automatizo lo que se repite.',
  portraitAlt: 'Foto de Nicolás Vegas',
  campAlt:
    'Campamento de montaña por la mañana: hoguera, tendedero, mochila, lago y un sendero que baja hacia el bosque',
  scrollCue: 'Desliza para empezar',
  throwStone: 'Tirar una piedra al arbusto',
  projectsLink: 'Ver proyectos',
  stokeFire: 'Avivar el fuego',
  deskToggle: 'Subir o bajar la mesa',
  knockTent: 'Llamar a la tienda',
  grumbles: ['¿Mmm?', 'Cinco minutos más…', '¡Ya voy, ya voy!'],
  achievements: {
    unlocked: '¡Logro desbloqueado!',
    items: {
      heat: { icon: '🔥' },
      coffee: { icon: '☕' },
      watcher: { icon: '👀' },
      desk: { icon: '💻' },
    },
  },
  greetings: { morning: '¡buenos días!', afternoon: '¡buenas tardes!', night: '¡buenas noches!' },
  stages: ['Bajada', 'Lago', 'Escalera', 'Páramo', 'Llegada'],
  contributionsTitle: 'Lo que aporto',
  timelineTitle: 'Trayectoria',
  skillsTitle: 'Lo que conozco',
  arrival: 'Llegada.',
  present: 'Actualidad',
  organizationWebsite: 'Web de',
  contact: {
    kicker: '¿Hablamos?',
    text: 'Si tienes un proyecto entre manos, cuéntamelo.',
    action: 'Escríbeme',
  },
  github: {
    section: 'En GitHub',
    title: 'Mi último año, en commits.',
    numberLocale: 'es-ES',
    contributions: 'contribuciones el último año',
    commits: 'commits',
    pullRequests: 'pull requests',
    reviews: 'revisiones',
    longestStreak: 'racha más larga',
    days: (count: string) => `${count} días`,
    summary: (count: string) => `${count} contribuciones en GitHub el último año`,
  },
  explainers: {
    backend: { result: '1.000.000', caption: 'registros en 5 minutos', batches: 'Lotes de 1.000 ↓' },
    infrastructure: {
      result: '0 downtime',
      caption: 'al desplegar una nueva versión',
      starting: 'arrancando',
      leaving: 'saliendo',
    },
    observability: {
      result: 'Causa raíz',
      caption: 'aislando campo a campo un log que no llegaba',
      conflict: '↑ campo en conflicto',
    },
    databases: {
      result: '+100K → 4',
      caption: 'páginas de PostgreSQL leídas para encontrar 1 fila entre 10 millones',
      withoutIndex: 'Sin índice',
      withIndex: 'Con índice',
      andSoOn: '…y así +100K páginas',
    },
    ai: {
      result: 'Guardarraíles',
      caption: 'en la memoria de cada agente, no solo en un repositorio',
      myRules: 'Mis reglas',
      myReview: 'Mi revisión',
    },
    frontend: {
      result: '≈10 s → ≈2 s',
      caption: 'menos espera al cargar',
      visits: ['Primera visita', 'Segunda visita', 'Tercera visita'],
    },
  },
};

const en: typeof es = {
  metaTitle: 'Nicolás Vegas Rodríguez (nicovegasr) — Software engineer',
  metaDescription:
    'Nicolás Vegas Rodríguez (Nico Vegas), software engineer in backend, architecture and infrastructure: what I bring, my journey and what I know.',
  trailLabel: 'Nicolás Vegas: a trail through what I bring, my journey and what I know',
  name: 'Nicolás Vegas',
  role: 'Software engineer · Backend, architecture and infrastructure',
  intro: 'I investigate complex problems, make systems already in production more reliable and automate what repeats.',
  portraitAlt: 'Photo of Nicolás Vegas',
  campAlt: 'Mountain camp in the morning: campfire, clothesline, backpack, lake and a trail going down into the forest',
  scrollCue: 'Scroll to start',
  throwStone: 'Throw a stone at the bush',
  projectsLink: 'View projects',
  stokeFire: 'Stoke the fire',
  deskToggle: 'Raise or lower the desk',
  knockTent: 'Knock on the tent',
  grumbles: ['Hmm?', 'Five more minutes…', 'Okay, okay!'],
  achievements: {
    unlocked: 'Achievement unlocked!',
    items: {
      heat: { icon: '🔥' },
      coffee: { icon: '☕' },
      watcher: { icon: '👀' },
      desk: { icon: '💻' },
    },
  },
  greetings: { morning: 'good morning!', afternoon: 'good afternoon!', night: 'good evening!' },
  stages: ['Descent', 'Lake', 'Staircase', 'Moor', 'Arrival'],
  contributionsTitle: 'What I bring',
  timelineTitle: 'Journey',
  skillsTitle: 'What I know',
  arrival: 'Arrival.',
  present: 'Present',
  organizationWebsite: 'Website of',
  contact: {
    kicker: 'Shall we talk?',
    text: 'If you have a project in hand, tell me about it.',
    action: 'Write to me',
  },
  github: {
    section: 'On GitHub',
    title: 'My last year, in commits.',
    numberLocale: 'en-US',
    contributions: 'contributions in the last year',
    commits: 'commits',
    pullRequests: 'pull requests',
    reviews: 'reviews',
    longestStreak: 'longest streak',
    days: (count: string) => `${count} days`,
    summary: (count: string) => `${count} contributions on GitHub in the last year`,
  },
  explainers: {
    backend: { result: '1,000,000', caption: 'records in 5 minutes', batches: 'Batches of 1,000 ↓' },
    infrastructure: {
      result: '0 downtime',
      caption: 'when deploying a new version',
      starting: 'starting',
      leaving: 'leaving',
    },
    observability: {
      result: 'Root cause',
      caption: 'isolating, field by field, a log that never arrived',
      conflict: '↑ conflicting field',
    },
    databases: {
      result: '100K+ → 4',
      caption: 'PostgreSQL pages read to find 1 row among 10 million',
      withoutIndex: 'No index',
      withIndex: 'With index',
      andSoOn: '…and so on, 100K+ pages',
    },
    ai: {
      result: 'Guardrails',
      caption: "in every agent's memory, not just in a repository",
      myRules: 'My rules',
      myReview: 'My review',
    },
    frontend: {
      result: '≈10 s → ≈2 s',
      caption: 'less waiting to load',
      visits: ['First visit', 'Second visit', 'Third visit'],
    },
  },
};

export const aboutMeCopy = defineCopy({ es, en });

export type AboutMeCopy = typeof es;
