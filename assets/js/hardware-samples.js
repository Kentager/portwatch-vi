import { GPUS } from './lab-hardware.js';
import { LADDER } from './lab-engine.js';

const osNames = ['', 'Windows', 'Linux'];
const vendors = new Map(GPUS.map(({ name, vendor }) => [name, vendor]));
const playable = LADDER.indexOf('playable');

// The Lab's public samples contain hardware and outcomes, with no tester IDs.
export function readHardwareSamples({ at, days, gpus, cpus, builds }) {
  const projects = builds.map(({ id, name, modes }) => ({
    id,
    name,
    modes: Object.fromEntries(['off', 'on'].map((mode) => [mode, (modes[mode] || []).map(
      ([gpu, cpu, ram, os, step, fps, low, flags]) => ({
        card: gpus[gpu], vendor: vendors.get(gpus[gpu]), cpu: cpus[cpu], ram, os: osNames[os],
        step, fps, low, ramOut: Boolean(flags & 8), vramOut: Boolean(flags & 4),
      }),
    )])),
  }));
  return { at, days, projects };
}

export function matchesHardware(row, filters, except = '') {
  return (!filters.gpu || row.vendor === filters.gpu)
    && (!filters.os || row.os === filters.os)
    && (except === 'card' || !filters.card || row.card === filters.card)
    && (except === 'cpu' || !filters.cpu || row.cpu === filters.cpu)
    && (except === 'ram' || !filters.ram || String(row.ram) === filters.ram);
}

export function summarizeSamples(rows) {
  const values = rows.map(({ fps }) => fps).filter(Number.isFinite).sort((a, b) => a - b);
  const middle = (values.length - 1) / 2;
  return {
    count: rows.length,
    fpsCount: values.length,
    median: values.length ? (values[Math.floor(middle)] + values[Math.ceil(middle)]) / 2 : null,
    min: values[0],
    max: values.at(-1),
    playable: rows.filter(({ step }) => step >= playable).length,
    ramOut: rows.filter(({ ramOut }) => ramOut).length,
    vramOut: rows.filter(({ vramOut }) => vramOut).length,
  };
}
