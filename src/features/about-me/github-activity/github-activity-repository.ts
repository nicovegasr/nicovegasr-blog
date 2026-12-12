import { summarizeActivity, type GitHubActivity, type GitHubActivityResponse } from './github-activity';

const ENDPOINT = 'https://api.github.com/graphql';

const QUERY = `
  query PortadaActivity {
    viewer {
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
        nodes {
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name color } }
          }
        }
      }
    }
  }
`;

/**
 * Pide la actividad del último año al compilar. El token solo vive en el entorno del build.
 * Sin token, o si GitHub falla, la portada se queda sin esta parada en vez de romper el build.
 */
export async function findGitHubActivity(
  token: string | undefined,
  request: typeof fetch = fetch,
): Promise<GitHubActivity | undefined> {
  if (token === undefined || token === '') return undefined;
  try {
    const response = await request(ENDPOINT, {
      method: 'POST',
      headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query: QUERY }),
    });
    if (!response.ok) {
      console.warn(`[github-activity] GitHub respondió ${response.status}; la portada sale sin estadísticas.`);
      return undefined;
    }
    const body = (await response.json()) as { data?: GitHubActivityResponse; errors?: unknown[] };
    if (body.data === undefined || (body.errors?.length ?? 0) > 0) {
      console.warn('[github-activity] La consulta devolvió errores; la portada sale sin estadísticas.');
      return undefined;
    }
    return summarizeActivity(body.data);
  } catch (error) {
    console.warn('[github-activity] No se pudo contactar con GitHub; la portada sale sin estadísticas.', error);
    return undefined;
  }
}
