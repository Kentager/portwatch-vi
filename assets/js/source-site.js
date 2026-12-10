// Public data and article pages are maintained on PortWatch's primary site.
export const SOURCE_SITE = 'https://portwatch-vi.xyz';

export function sourceUrl(path) {
  return new URL(String(path).replace(/^\/+/, ''), `${SOURCE_SITE}/`).href;
}

async function readJson(url) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok || !(response.headers.get('content-type') || '').includes('application/json')) {
    throw new Error(`Could not load JSON from ${url} (HTTP ${response.status})`);
  }
  return response.json();
}

function localDataUrl(path) {
  const source = new URL(String(path), `${SOURCE_SITE}/`);
  if (!source.pathname.startsWith('/data/')) return null;
  // GitHub Pages cannot read the primary host's JSON unless that host allows this origin with CORS.
  return new URL(`../../${source.pathname.slice(1)}${source.search}`, import.meta.url).href;
}

export async function fetchSourceJson(path, fallbackPath = null) {
  try {
    return await readJson(sourceUrl(path));
  } catch (error) {
    const fallback = fallbackPath || localDataUrl(path);
    if (!fallback) throw error;
    return readJson(fallback);
  }
}
