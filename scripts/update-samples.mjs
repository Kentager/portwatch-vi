import { readFile, rename, writeFile } from 'node:fs/promises';

const source = 'https://portwatch-vi.xyz/api/lab/samples';
const output = new URL('../data/hardware-samples.json', import.meta.url);
const staging = new URL('../data/.hardware-samples.tmp', import.meta.url);
const response = await fetch(source, { signal: AbortSignal.timeout(20_000) });
if (!response.ok) throw new Error(`Lab samples: HTTP ${response.status}`);
const { at, days, gpus, cpus, builds } = await response.json();
if (!Number.isFinite(at) || !Number.isInteger(days) || !gpus?.every?.((name) => typeof name === 'string')
  || !cpus?.every?.((name) => typeof name === 'string') || !Array.isArray(builds) || !builds.length) {
  throw new Error('The Lab returned an invalid hardware sample file.');
}
const projects = builds.map(({ id, name, modes }) => {
  if (!/^[a-z0-9-]{1,40}$/.test(id) || typeof name !== 'string' || !modes) throw new Error('Invalid project in Lab samples.');
  const publishedModes = Object.fromEntries(['off', 'on'].map((mode) => {
    const rows = modes[mode] ?? [];
    if (!Array.isArray(rows) || rows.some((row) => !Array.isArray(row) || row.length !== 8
      || !Number.isInteger(row[0]) || row[0] < 0 || row[0] >= gpus.length
      || !Number.isInteger(row[1]) || row[1] < -1 || row[1] >= cpus.length
      || !row.every((value, index) => (index === 5 || index === 6) && value === null || Number.isFinite(value)))) {
      throw new Error(`Invalid ${mode} records in Lab samples for ${id}.`);
    }
    return [mode, rows];
  }));
  return { id, name, modes: publishedModes };
});
const old = await readFile(output, 'utf8').then(JSON.parse).catch(() => null);
if (old?.at >= at) {
  console.log('The published hardware samples are already current.');
} else {
  await writeFile(staging, JSON.stringify({ at, days, gpus, cpus, builds: projects }) + '\n');
  await rename(staging, output);
  console.log(`Updated hardware samples for ${projects.length} projects.`);
}
