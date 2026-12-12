import type { Locale } from '@/i18n/locale';

/** What I bring, in the order the trail walks it: a claim, its detail and what the mascot says on arrival. */
export type Contribution = {
  readonly claim: string;
  readonly detail: string;
  readonly exclamation: string;
};

const contributionsByLocale: Record<Locale, readonly Contribution[]> = {
  es: [
    {
      claim: 'Investigo hasta dar con la causa.',
      detail:
        'Formulo hipótesis, reproduzco el problema aislado y bajo por las capas del sistema hasta entenderlo. Primero entender, después cambiar.',
      exclamation: '¿y si…?',
    },
    {
      claim: 'Sistemas que aguantan.',
      detail:
        'Mejoro servicios que ya están en producción para que fallen menos y se recuperen solos, sin reescribirlos desde cero.',
      exclamation: '¡pum!',
    },
    {
      claim: 'Lo sencillo primero.',
      detail:
        'Entiendo qué necesita el negocio y construyo la solución completa, sin tecnología ni complejidad que no se justifiquen.',
      exclamation: 'mira',
    },
    {
      claim: 'Más allá del código.',
      detail:
        'Me ocupo de cómo se construye, se despliega y se vigila lo que hago, y automatizo lo repetitivo para que el sistema dé menos trabajo.',
      exclamation: 'listo',
    },
    {
      claim: 'Lo cuento.',
      detail:
        'Aviso de los riesgos, cuestiono decisiones y propongo alternativas. Y lo que aprendo lo comparto en artículos, píldoras y laboratorios.',
      exclamation: '¡hola!',
    },
  ],
  en: [
    {
      claim: 'I dig until I find the cause.',
      detail:
        'I form hypotheses, reproduce the problem in isolation and work down through the layers of the system until I understand it. Understand first, change later.',
      exclamation: 'what if…?',
    },
    {
      claim: 'Systems that hold up.',
      detail:
        'I improve services that are already in production so they fail less and recover on their own, without rewriting them from scratch.',
      exclamation: 'boom!',
    },
    {
      claim: 'Simple first.',
      detail:
        'I understand what the business needs and build the complete solution, without technology or complexity that is not justified.',
      exclamation: 'look',
    },
    {
      claim: 'Beyond the code.',
      detail:
        'I take care of how my work is built, deployed and monitored, and I automate the repetitive parts so the system needs less looking after.',
      exclamation: 'done',
    },
    {
      claim: 'I speak up.',
      detail:
        'I flag risks, question decisions and propose alternatives. And what I learn, I share in articles, pills and labs.',
      exclamation: 'hi!',
    },
  ],
};

export const findContributions = (locale: Locale): readonly Contribution[] => contributionsByLocale[locale];
