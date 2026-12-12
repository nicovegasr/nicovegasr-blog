import type { Locale } from '@/i18n/locale';

/** Each area has its own costume for the mascot and its own little diagram on the trail. */
export type SkillAreaId = 'backend' | 'infrastructure' | 'observability' | 'databases' | 'ai' | 'frontend';

export type SkillArea = {
  readonly id: SkillAreaId;
  readonly title: string;
  readonly summary: string;
  readonly technologies: readonly string[];
  /** A last, highlighted tag with a wink. */
  readonly asideTag?: string;
};

const technologies: Record<SkillAreaId, readonly string[]> = {
  backend: ['Java', 'Spring', 'Spring Batch', 'Python', 'Node', '.NET', 'C++', 'RabbitMQ'],
  infrastructure: ['Docker', 'Kubernetes', 'OpenShift', 'ArgoCD', 'GitHub Actions', 'Jenkins', 'AWS'],
  observability: ['OpenTelemetry', 'Graylog', 'GELF'],
  databases: ['PostgreSQL', 'Oracle', 'MongoDB', 'S3'],
  ai: ['Claude Code', 'Codex', 'Copilot'],
  frontend: ['TypeScript', 'React', 'React Native', 'Redux', 'TanStack Query'],
};

const skillAreasByLocale: Record<Locale, readonly SkillArea[]> = {
  es: [
    {
      id: 'backend',
      title: 'Backend',
      summary:
        'Sistemas distribuidos y microservicios, procesamiento asíncrono y por lotes, integraciones entre sistemas y resiliencia con circuit breakers. Con tests para poder seguir cambiándolo.',
      technologies: technologies.backend,
    },
    {
      id: 'infrastructure',
      title: 'Infraestructura',
      summary:
        'Cómo llega el código a producción: contenedores, imágenes que adapto en el CI/CD, configuración y despliegues en Kubernetes y OpenShift, y diagnóstico en el entorno donde corre.',
      technologies: technologies.infrastructure,
    },
    {
      id: 'observability',
      title: 'Observabilidad',
      summary:
        'Instrumentación con OpenTelemetry, métricas y logging estructurado. Sigo una incidencia por logs y métricas hasta encontrar la causa.',
      technologies: [...technologies.observability, 'Logging estructurado', 'Métricas'],
    },
    {
      id: 'databases',
      title: 'Bases de datos',
      summary:
        'Diseño para el volumen cuando el problema lo requiere: índices, particionado e integridad referencial dentro de cada base de datos.',
      technologies: [...technologies.databases, 'Object storage'],
    },
    {
      id: 'ai',
      title: 'IA',
      summary:
        'Trabajo con agentes como con un equipo: fijo criterios de arquitectura y restricciones, delego, reviso lo que entregan y documento las decisiones.',
      technologies: [...technologies.ai, 'Agentes', 'Skills'],
    },
    {
      id: 'frontend',
      title: 'Frontend',
      summary:
        'Como complemento: construyo interfaces completas, con manejo del estado, caché de peticiones, rutas protegidas y paginación.',
      technologies: technologies.frontend,
      asideTag: 'UX/UI… ya se me complica',
    },
  ],
  en: [
    {
      id: 'backend',
      title: 'Backend',
      summary:
        'Distributed systems and microservices, asynchronous and batch processing, integrations between systems and resilience with circuit breakers. With tests, so it can keep changing.',
      technologies: technologies.backend,
    },
    {
      id: 'infrastructure',
      title: 'Infrastructure',
      summary:
        'How code reaches production: containers, images I adapt in CI/CD, configuration and deployments on Kubernetes and OpenShift, and diagnosis where it runs.',
      technologies: technologies.infrastructure,
    },
    {
      id: 'observability',
      title: 'Observability',
      summary:
        'Instrumentation with OpenTelemetry, metrics and structured logging. I follow an incident through logs and metrics until I find the cause.',
      technologies: [...technologies.observability, 'Structured logging', 'Metrics'],
    },
    {
      id: 'databases',
      title: 'Databases',
      summary:
        'I design for volume when the problem calls for it: indexes, partitioning and referential integrity within each database.',
      technologies: [...technologies.databases, 'Object storage'],
    },
    {
      id: 'ai',
      title: 'AI',
      summary:
        'I work with agents as I would with a team: I set architecture criteria and constraints, delegate, review what they deliver and document the decisions.',
      technologies: [...technologies.ai, 'Agents', 'Skills'],
    },
    {
      id: 'frontend',
      title: 'Frontend',
      summary:
        'As a complement: I build complete interfaces, with state management, request caching, protected routes and pagination.',
      technologies: technologies.frontend,
      asideTag: "UX/UI… that's where it gets hard",
    },
  ],
};

export const findSkillAreas = (locale: Locale): readonly SkillArea[] => skillAreasByLocale[locale];
