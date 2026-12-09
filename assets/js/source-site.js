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

export async function fetchSourceJson(path, fallbackPath = null) {
  try {
    return await readJson(sourceUrl(path));
  } catch (error) {
    if (!fallbackPath) throw error;
    return readJson(fallbackPath);
  }
}
