/**
 * La actividad de GitHub que se muestra en la portada.
 *
 * El blog es público: de los repositorios privados solo salen recuentos y agregados
 * (contribuciones por día, lenguajes), nunca nombres, mensajes ni rutas.
 */

export interface ContributionDay {
  readonly date: string;
  readonly count: number;
}

export interface LanguageShare {
  readonly name: string;
  readonly color: string;
  readonly share: number;
}

export interface GitHubActivity {
  readonly totalContributions: number;
  readonly commits: number;
  readonly pullRequests: number;
  readonly reviews: number;
  readonly longestStreak: number;
  readonly weeks: readonly (readonly ContributionDay[])[];
  readonly languages: readonly LanguageShare[];
}

/** La parte de la respuesta GraphQL de GitHub que usa la portada. */
export interface GitHubActivityResponse {
  readonly viewer: {
    readonly contributionsCollection: {
      readonly totalCommitContributions: number;
      readonly totalPullRequestContributions: number;
      readonly totalPullRequestReviewContributions: number;
      readonly contributionCalendar: {
        readonly totalContributions: number;
        readonly weeks: readonly {
          readonly contributionDays: readonly { readonly date: string; readonly contributionCount: number }[];
        }[];
      };
    };
    readonly repositories: {
      readonly nodes: readonly {
        readonly languages: {
          readonly edges: readonly {
            readonly size: number;
            readonly node: { readonly name: string; readonly color: string | null };
          }[];
        };
      }[];
    };
  };
}

const MAX_LANGUAGES = 5;
const FALLBACK_COLOR = '#c9c6bd';

export function longestStreak(days: readonly ContributionDay[]): number {
  let longest = 0;
  let current = 0;
  for (const day of days) {
    current = day.count > 0 ? current + 1 : 0;
    longest = Math.max(longest, current);
  }
  return longest;
}

/** Reparte el código de todos los repositorios entre lenguajes, por bytes. */
export function languageShares(
  repositories: GitHubActivityResponse['viewer']['repositories']['nodes'],
  limit = MAX_LANGUAGES,
): LanguageShare[] {
  const totals = new Map<string, { size: number; color: string }>();
  for (const repository of repositories) {
    for (const { size, node } of repository.languages.edges) {
      const known = totals.get(node.name);
      totals.set(node.name, { size: (known?.size ?? 0) + size, color: node.color ?? FALLBACK_COLOR });
    }
  }
  const all = [...totals.values()].reduce((sum, language) => sum + language.size, 0);
  if (all === 0) return [];
  return [...totals.entries()]
    .sort(([, a], [, b]) => b.size - a.size)
    .slice(0, limit)
    .map(([name, { size, color }]) => ({ name, color, share: size / all }));
}

/** Intensidad de 0 a 4 de una casilla del calendario, relativa al día con más contribuciones. */
export function contributionLevel(count: number, max: number): number {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(4, Math.ceil((count / max) * 4));
}

export function summarizeActivity(response: GitHubActivityResponse): GitHubActivity {
  const collection = response.viewer.contributionsCollection;
  const weeks = collection.contributionCalendar.weeks.map((week) =>
    week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount })),
  );
  return {
    totalContributions: collection.contributionCalendar.totalContributions,
    commits: collection.totalCommitContributions,
    pullRequests: collection.totalPullRequestContributions,
    reviews: collection.totalPullRequestReviewContributions,
    longestStreak: longestStreak(weeks.flat()),
    weeks,
    languages: languageShares(response.viewer.repositories.nodes),
  };
}
