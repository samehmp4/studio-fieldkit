import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const metrics = ['instances', 'triangles', 'lights', 'textureBytes'];

function quantity(value, label, positive = false) {
  if (!Number.isSafeInteger(value) || value < Number(positive)) throw new Error('Invalid ' + label);
  return value;
}

export function reviewScene(input) {
  if (!Array.isArray(input?.objects) || !Array.isArray(input?.profiles) || !input.profiles.length) {
    throw new Error('Provide an objects array and one or more budget profiles.');
  }
  const totals = Object.fromEntries(metrics.map(key => [key, 0]));
  const zones = new Map();
  for (const object of input.objects) {
    if (typeof object?.zone !== 'string' || !object.zone.trim()) throw new Error('Every object needs a zone.');
    const zone = zones.get(object.zone) ?? Object.fromEntries(metrics.map(key => [key, 0]));
    zones.set(object.zone, zone);
    const count = quantity(object.count ?? 1, 'object count', true);
    const figures = {
      instances: count,
      triangles: quantity(object.triangles ?? 0, 'triangle count') * count,
      lights: quantity(object.lights ?? 0, 'light count') * count,
      textureBytes: quantity(object.textureBytes ?? 0, 'texture bytes') * count,
    };
    for (const key of metrics) {
      zone[key] = quantity(zone[key] + figures[key], 'zone total');
      totals[key] = quantity(totals[key] + figures[key], 'scene total');
    }
  }
  const names = new Set();
  const profiles = input.profiles.map(profile => {
    const name = profile?.name?.trim?.();
    if (!name || names.has(name)) throw new Error('Profile names must be unique and nonempty.');
    names.add(name);
    const unknown = Object.keys(profile.limits ?? {}).filter(key => !metrics.includes(key));
    if (unknown.length) throw new Error('Unknown metrics: ' + unknown.join(', '));
    const limits = Object.entries(profile.limits ?? {});
    if (!limits.length) throw new Error('Add at least one limit to ' + name);
    const exceeded = limits.flatMap(([metric, maximum]) => {
      const limit = quantity(maximum, 'limit for ' + metric);
      if (totals[metric] <= limit) return [];
      const hotspots = [...zones].map(([zone, values]) => ({ zone, amount: values[metric] }))
        .filter(item => item.amount > 0).sort((a, b) => b.amount - a.amount || a.zone.localeCompare(b.zone)).slice(0, 3);
      return [{ metric, actual: totals[metric], limit, over: totals[metric] - limit, hotspots }];
    });
    return { name, withinBudget: exceeded.length === 0, exceeded };
  });
  return { totals, zones: Object.fromEntries(zones), profiles };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const [input, ...rest] = process.argv.slice(2);
    if (!input || rest.length) throw new Error('Usage: node budget.mjs demo | <scene.json>');
    const report = reviewScene(JSON.parse(await readFile(input === 'demo' ? new URL('./example.json', import.meta.url) : input, 'utf8')));
    console.log(JSON.stringify(report, null, 2));
    if (input !== 'demo' && report.profiles.some(profile => !profile.withinBudget)) process.exitCode = 2;
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
