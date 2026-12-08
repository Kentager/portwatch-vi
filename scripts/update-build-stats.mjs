import { readFile, rename, writeFile } from 'node:fs/promises';

const data = new URL('../data/', import.meta.url);
const read = async (file) => JSON.parse(await readFile(new URL(file, data), 'utf8'));
const [community, hardware, tracker, previous] = await Promise.all([
  read('community.json'),
  read('hardware-samples.json'),
  read('tracker.json'),
  read('build-stats.json').catch(() => ({})),
]);
const retired = new Set((tracker.nukedBuilds || []).map(({ lab }) => lab));
const ids = [...new Set([...Object.keys(community.builds), ...hardware.builds.map(({ id }) => id)])]
  .filter((id) => /^[a-z0-9-]{1,40}$/.test(id) && !retired.has(id) && (community.builds[id]?.status ?? 'testing') === 'testing')
  .sort();

async function fetchStats(id) {
  try {
    const response = await fetch(`https://portwatch-vi.xyz/api/lab/stats/${id}`, { signal: AbortSignal.timeout(12_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const stats = await response.json();
    if (stats.build?.id !== id || !Number.isFinite(stats.at) || !stats.modes?.on || !stats.modes?.off
      || !Array.isArray(stats.modes.on.ladder) || !Array.isArray(stats.modes.off.ladder)
      || !Array.isArray(stats.recent) || !Array.isArray(stats.sameCards)) {
      throw new Error('Unexpected stats format');
    }
    return stats.at >= (previous[id]?.at || 0) ? stats : previous[id];
  } catch (err) {
    console.warn(`${id}: ${err.message}`);
    return previous[id];
  }
}

const rows = [];
for (let i = 0; i < ids.length; i += 4) {
  const batch = ids.slice(i, i + 4);
  const results = await Promise.all(batch.map(fetchStats));
  results.forEach((result, index) => {
    if (result) rows.push(`  "${batch[index]}": ${JSON.stringify(result)}`);
  });
}
if (!rows.length) throw new Error('Could not read any build statistics.');
const staging = new URL('.build-stats.tmp', data);
await writeFile(staging, `{\n${rows.join(',\n')}\n}\n`);
await rename(staging, new URL('build-stats.json', data));
console.log(`Published detailed statistics for ${rows.length} of ${ids.length} active builds.`);
