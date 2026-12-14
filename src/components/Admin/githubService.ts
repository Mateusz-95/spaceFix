export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
}

export interface ModifiedFile {
  path: string;
  content: string;
}

export interface PublishProgress {
  step: 'auth' | 'fetching' | 'blobs' | 'tree' | 'commit' | 'push' | 'done' | 'error';
  message: string;
  commitSha?: string;
  commitUrl?: string;
  actionsUrl?: string;
  error?: string;
}

const GITHUB_API_URL = 'https://api.github.com';
const API_VERSION = '2022-11-28';

function repoUrl(config: GitHubConfig, path: string): string {
  return `${GITHUB_API_URL}/repos/${config.owner}/${config.repo}${path}`;
}

function authHeaders(token: string, withJsonBody = false): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': API_VERSION,
  };
  if (token.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  if (withJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
}

async function readGithubError(res: Response): Promise<string> {
  const status = res.status || 0;
  let apiMessage = '';
  try {
    const body = (await res.json()) as { message?: string; errors?: { message?: string }[] };
    apiMessage = body?.message?.trim() || '';
    const nested = body?.errors?.map((item) => item.message).filter(Boolean).join('; ');
    if (nested) apiMessage = apiMessage ? `${apiMessage} (${nested})` : nested;
  } catch {
    /* body is not JSON */
  }

  if (status === 401) {
    return 'Token GitHub jest nieprawidłowy albo wygasł. Wygeneruj nowy Personal Access Token z uprawnieniem Contents: Read and Write i wklej go w konfiguracji publikacji.';
  }
  if (status === 403) {
    return apiMessage
      ? `Brak uprawnień (403): ${apiMessage}`
      : 'Token nie ma uprawnień do tej operacji (403). Potrzebne jest Contents: Read and Write dla repozytorium spaceFix.';
  }
  if (status === 404) {
    return apiMessage && apiMessage !== 'Not Found'
      ? `Nie znaleziono (404): ${apiMessage}`
      : 'GitHub zwrócił 404 — zwykle token nie ma dostępu do zawartości repozytorium albo wskazuje złe repo. Nadaj tokenowi Contents: Read and Write dla Mateusz-95/spaceFix.';
  }

  const fallback = res.statusText?.trim() || `HTTP ${status || 'błąd sieci'}`;
  return apiMessage ? `${apiMessage} (${fallback})` : fallback;
}

async function githubJson<T>(
  url: string,
  init: RequestInit,
): Promise<{ ok: true; data: T; status: number } | { ok: false; status: number; message: string }> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : 'błąd sieci';
    return {
      ok: false,
      status: 0,
      message: `Nie udało się połączyć z GitHub API (${detail}). Sprawdź sieć i czy rozszerzenia przeglądarki nie blokują api.github.com.`,
    };
  }

  if (!res.ok) {
    return { ok: false, status: res.status, message: await readGithubError(res) };
  }

  try {
    return { ok: true, data: (await res.json()) as T, status: res.status };
  } catch {
    return { ok: false, status: res.status, message: 'GitHub zwrócił odpowiedź, której nie da się odczytać.' };
  }
}

interface BranchResponse {
  name: string;
  commit: { sha: string };
}

interface RefResponse {
  object: { sha: string };
}

interface CommitResponse {
  sha: string;
  tree: { sha: string };
  html_url?: string;
}

interface BlobResponse {
  sha: string;
}

interface TreeResponse {
  sha: string;
}

async function getBranchHeadSha(config: GitHubConfig): Promise<string> {
  const branch = config.branch.trim();
  const token = config.token.trim();
  const attempts: { url: string; useToken: boolean }[] = [
    { url: repoUrl(config, `/branches/${encodeURIComponent(branch)}`), useToken: true },
    { url: repoUrl(config, `/git/refs/heads/${encodeURIComponent(branch)}`), useToken: true },
    { url: repoUrl(config, `/git/ref/heads/${encodeURIComponent(branch)}`), useToken: true },
  ];

  let lastMessage = '';
  let sawAuthFailure = false;

  for (const attempt of attempts) {
    const result = await githubJson<BranchResponse & RefResponse>(attempt.url, {
      headers: authHeaders(attempt.useToken ? token : ''),
    });
    if (result.ok) {
      const sha = result.data.commit?.sha || result.data.object?.sha;
      if (sha) return sha;
      lastMessage = 'Odpowiedź GitHub nie zawiera SHA commita.';
      continue;
    }
    lastMessage = result.message;
    if (result.status === 401 || result.status === 403 || result.status === 404) {
      sawAuthFailure = true;
    }
  }

  if (sawAuthFailure) {
    const publicAttempts = [
      repoUrl(config, `/branches/${encodeURIComponent(branch)}`),
      repoUrl(config, `/git/refs/heads/${encodeURIComponent(branch)}`),
    ];
    for (const url of publicAttempts) {
      const result = await githubJson<BranchResponse & RefResponse>(url, {
        headers: authHeaders(''),
      });
      if (result.ok) {
        const sha = result.data.commit?.sha || result.data.object?.sha;
        if (sha) return sha;
      } else {
        lastMessage = result.message;
      }
    }
  }

  throw new Error(`Nie udało się pobrać gałęzi ${branch}: ${lastMessage}`);
}

export async function checkGitHubAccess(config: GitHubConfig): Promise<{ success: boolean; message: string }> {
  try {
    const repoRes = await githubJson<{ full_name: string; permissions?: { push?: boolean } }>(
      repoUrl(config, ''),
      { headers: authHeaders(config.token) },
    );
    if (!repoRes.ok) {
      return { success: false, message: repoRes.message };
    }

    const canPush = repoRes.data.permissions?.push ?? true;
    if (!canPush) {
      return { success: false, message: 'Token nie ma uprawnień do zapisu (push) w tym repozytorium.' };
    }

    try {
      const sha = await getBranchHeadSha(config);
      return {
        success: true,
        message: `Połączono z ${repoRes.data.full_name}, gałąź ${config.branch} (${sha.slice(0, 7)}).`,
      };
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : 'nieznany błąd gałęzi';
      return { success: false, message: detail };
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Nieznany błąd sieci podczas łączenia z GitHubem';
    return { success: false, message: errorMsg };
  }
}

function siblingDeployBranch(branch: string): 'main' | 'prod' | null {
  if (branch === 'prod') return 'main';
  if (branch === 'main') return 'prod';
  return null;
}

export async function publishCommitToGitHub(
  config: GitHubConfig,
  files: ModifiedFile[],
  commitMessage: string,
  onProgress?: (progress: PublishProgress) => void,
): Promise<{ success: boolean; commitSha?: string; commitUrl?: string; error?: string }> {
  const token = config.token.trim();

  try {
    onProgress?.({ step: 'fetching', message: `Pobieranie stanu gałęzi ${config.branch}...` });
    const baseCommitSha = await getBranchHeadSha(config);

    const commitRes = await githubJson<CommitResponse>(repoUrl(config, `/git/commits/${baseCommitSha}`), {
      headers: authHeaders(token),
    });
    if (!commitRes.ok) {
      throw new Error(`Błąd pobierania commita ${baseCommitSha}: ${commitRes.message}`);
    }
    const baseTreeSha = commitRes.data.tree.sha;

    onProgress?.({ step: 'blobs', message: `Przygotowywanie ${files.length} plików do wysłania...` });
    const treeEntries = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      onProgress?.({
        step: 'blobs',
        message: `Wgrywanie pliku ${i + 1}/${files.length}: ${file.path}...`,
      });

      const blobRes = await githubJson<BlobResponse>(repoUrl(config, '/git/blobs'), {
        method: 'POST',
        headers: authHeaders(token, true),
        body: JSON.stringify({
          content: file.content,
          encoding: 'utf-8',
        }),
      });

      if (!blobRes.ok) {
        throw new Error(`Błąd tworzenia blobu dla ${file.path}: ${blobRes.message}`);
      }

      treeEntries.push({
        path: file.path,
        mode: '100644',
        type: 'blob',
        sha: blobRes.data.sha,
      });
    }

    onProgress?.({ step: 'tree', message: 'Budowanie drzewa plików na GitHubie...' });
    const treeRes = await githubJson<TreeResponse>(repoUrl(config, '/git/trees'), {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeEntries,
      }),
    });
    if (!treeRes.ok) {
      throw new Error(`Błąd tworzenia drzewa plików: ${treeRes.message}`);
    }

    onProgress?.({ step: 'commit', message: 'Tworzenie commita...' });
    const newCommitRes = await githubJson<CommitResponse>(repoUrl(config, '/git/commits'), {
      method: 'POST',
      headers: authHeaders(token, true),
      body: JSON.stringify({
        message: commitMessage || 'Aktualizacja cennika z panelu SpaceFix',
        tree: treeRes.data.sha,
        parents: [baseCommitSha],
      }),
    });
    if (!newCommitRes.ok) {
      throw new Error(`Błąd tworzenia commita: ${newCommitRes.message}`);
    }

    const newCommitSha = newCommitRes.data.sha;

    onProgress?.({ step: 'push', message: `Publikowanie zmian na gałąź ${config.branch}...` });
    const updateRefRes = await githubJson<unknown>(
      repoUrl(config, `/git/refs/heads/${encodeURIComponent(config.branch)}`),
      {
        method: 'PATCH',
        headers: authHeaders(token, true),
        body: JSON.stringify({
          sha: newCommitSha,
          force: false,
        }),
      },
    );
    if (!updateRefRes.ok) {
      throw new Error(`Błąd aktualizacji gałęzi ${config.branch}: ${updateRefRes.message}`);
    }

    const sibling = siblingDeployBranch(config.branch);
    if (sibling) {
      const siblingRes = await githubJson<unknown>(repoUrl(config, `/git/refs/heads/${sibling}`), {
        method: 'PATCH',
        headers: authHeaders(token, true),
        body: JSON.stringify({
          sha: newCommitSha,
          force: false,
        }),
      });
      if (!siblingRes.ok) {
        onProgress?.({
          step: 'push',
          message: `Opublikowano na ${config.branch}. Gałąź ${sibling} nie została dograna (${siblingRes.message}).`,
        });
      }
    }

    const commitUrl = `https://github.com/${config.owner}/${config.repo}/commit/${newCommitSha}`;
    const actionsUrl = `https://github.com/${config.owner}/${config.repo}/actions`;

    onProgress?.({
      step: 'done',
      message: 'Zmiany opublikowane pomyślnie! Wdrożenie na serwer wystartowało.',
      commitSha: newCommitSha,
      commitUrl,
      actionsUrl,
    });

    return {
      success: true,
      commitSha: newCommitSha,
      commitUrl,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : 'Wystąpił błąd podczas publikacji na GitHubie';
    onProgress?.({
      step: 'error',
      message: errorMsg,
      error: errorMsg,
    });
    return {
      success: false,
      error: errorMsg,
    };
  }
}
