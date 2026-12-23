import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
add({ id: 'void', plane: 'sky', box: [0, 0, 1, 0.12], tone: '#100e18', form: 'flat', pattern: { kind: 'clumps', cell: 0.08 } });
add({ id: 'backwall', plane: 'far', outline: [[0, 0.68], [0, 0.05], [0.25, 0.08], [0.5, 0.04], [0.75, 0.08], [1, 0.05], [1, 0.68]], tone: '#4c4a5a', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.08, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.08 }, edge: { kind: 'chip', amp: 0.012, cell: 0.04 }, wear: 0.25 });
const arch = (cx, top, w, bot) => [[cx - w / 2, bot], [cx - w / 2, top + 0.08], [cx - w * 0.4, top + 0.035], [cx - w * 0.22, top + 0.008], [cx, top], [cx + w * 0.22, top + 0.008], [cx + w * 0.4, top + 0.035], [cx + w / 2, top + 0.08], [cx + w / 2, bot]];
const alcoves = [['A', 0.2, '#ff5a48'], ['B', 0.5, '#ffd058'], ['C', 0.8, '#5aa8ff']];
for (const [k, cx] of alcoves) {
  const w = k === 'B' ? 0.18 : 0.15, top = k === 'B' ? 0.16 : 0.22;
  add({ id: 'frame' + k, plane: 'far', outline: arch(cx, top - 0.025, w + 0.04, 0.66), tone: '#6a6676', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.03 }, wear: 0.3 });
  add({ id: 'niche' + k, plane: 'far', outline: arch(cx, top, w, 0.66), tone: '#24222e', form: { kind: 'plane', pitch: -25 }, pattern: { kind: 'courses', cell: 0.04 } });
}
add({ id: 'pillarL', plane: 'mid', box: [0.335, 0.12, 0.05, 0.56], tone: '#5a5868', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.012, profile: 'round' } }, pattern: { kind: 'courses', cell: 0.07 }, wear: 0.3 });
add({ id: 'pillarR', plane: 'mid', box: [0.615, 0.12, 0.05, 0.56], tone: '#5a5868', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.012, profile: 'round' } }, pattern: { kind: 'courses', cell: 0.07 }, wear: 0.3 });
for (const [k, cx] of alcoves) add({ id: 'ped' + k, plane: 'mid', outline: [[cx - 0.05, 0.66], [cx - 0.045, 0.6], [cx - 0.035, 0.585], [cx - 0.03, 0.52], [cx - 0.045, 0.5], [cx + 0.045, 0.5], [cx + 0.03, 0.52], [cx + 0.035, 0.585], [cx + 0.045, 0.6], [cx + 0.05, 0.66]], tone: '#6a6676', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.03, profile: 'step' } }, pattern: { kind: 'marks', cell: 0.02 }, wear: 0.3 });
const glow = { form: 'flat', role: 'light', emis: 105, cast: 'none' };
add({ id: 'sword', plane: 'mid', outline: [[0.196, 0.47], [0.2, 0.32], [0.204, 0.47], [0.214, 0.47], [0.214, 0.478], [0.204, 0.478], [0.203, 0.495], [0.197, 0.495], [0.196, 0.478], [0.186, 0.478], [0.186, 0.47]], tone: '#ff6a50', ...glow, moves: { op: 'warp', field: 'wind', amp: 0.004, period: 4 }, pin: 'bottom' });
add({ id: 'star', plane: 'mid', outline: [[0.5, 0.32], [0.51, 0.375], [0.545, 0.38], [0.515, 0.405], [0.525, 0.45], [0.5, 0.425], [0.475, 0.45], [0.485, 0.405], [0.455, 0.38], [0.49, 0.375]], tone: '#ffd870', ...glow });
add({ id: 'shield', plane: 'mid', outline: [[0.77, 0.34], [0.83, 0.34], [0.83, 0.4], [0.82, 0.44], [0.8, 0.47], [0.78, 0.44], [0.77, 0.4]], tone: '#6ab4ff', ...glow });
add({ id: 'floor', plane: 'play', box: [0, 0.66, 1, 0.34], tone: '#4a4858', form: { kind: 'plane', pitch: 55, horizon: 0.42, ridged: { along: 'u', period: 0.07, profile: 'step' } }, pattern: { kind: 'tiles', cell: 0.07 }, gloss: 0.3, wear: 0.3, cast: 'none' });
add({ id: 'step', plane: 'play', outline: [[0.3, 0.74], [0.33, 0.68], [0.67, 0.68], [0.7, 0.74]], tone: '#5a586a', form: { kind: 'plane', pitch: 30, ridged: { along: 'u', period: 0.02, profile: 'step' } }, pattern: { kind: 'tiles', cell: 0.05 }, cast: 'none', wear: 0.3 });
add({ id: 'altar', plane: 'play', outline: [[0.41, 0.72], [0.42, 0.66], [0.405, 0.62], [0.4, 0.6], [0.6, 0.6], [0.595, 0.62], [0.58, 0.66], [0.59, 0.72]], tone: '#6a6878', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.025, profile: 'round' } }, pattern: { kind: 'courses', cell: 0.04 }, wear: 0.25, cast: 'none' });
add({ id: 'basin', plane: 'play', box: [0.42, 0.585, 0.16, 0.025], kind: 'ellipse', tone: '#a8e0ff', form: 'flat', role: 'light', emis: 98, cast: 'none' });
const rune = (id, pts) => ({ id, plane: 'play', outline: pts, tone: '#8ad0ff', form: 'flat', role: 'accent', emis: 96, unlit: true, cast: 'none' });
add(rune('runeA', [[0.24, 0.86], [0.26, 0.84], [0.265, 0.846], [0.246, 0.866]]));
add(rune('runeB', [[0.75, 0.85], [0.77, 0.87], [0.764, 0.876], [0.744, 0.856]]));
add(rune('runeC', [[0.36, 0.93], [0.38, 0.93], [0.38, 0.938], [0.36, 0.938]]));
add(rune('runeD', [[0.62, 0.92], [0.636, 0.94], [0.63, 0.946], [0.614, 0.926]]));
add({ id: 'colL', plane: 'fore', outline: [[0, 1], [0, 0.1], [0.06, 0.1], [0.07, 0.3], [0.075, 0.5], [0.09, 0.56], [0.1, 0.62], [0.1, 1]], tone: '#5a5666', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.018, profile: 'round' } }, pattern: { kind: 'courses', cell: 0.08 }, edge: { kind: 'chip', amp: 0.01, cell: 0.03 }, wear: 0.4 });
add({ id: 'colR', plane: 'fore', outline: [[1, 1], [1, 0.36], [0.95, 0.34], [0.93, 0.4], [0.915, 0.38], [0.905, 0.5], [0.9, 1]], tone: '#5a5666', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.018, profile: 'round' } }, pattern: { kind: 'courses', cell: 0.08 }, edge: { kind: 'chip', amp: 0.012, cell: 0.03 }, wear: 0.4 });
add({ id: 'rubbleR', plane: 'fore', outline: [[0.82, 1], [0.84, 0.94], [0.88, 0.92], [0.9, 0.95], [0.9, 1]], tone: '#5a5666', form: 'relief', pattern: { kind: 'clumps', cell: 0.02 } });
add({ id: 'vine', plane: 'fore', outline: [[0.06, 0.1], [0.075, 0.1], [0.085, 0.2], [0.08, 0.32], [0.09, 0.4], [0.078, 0.42], [0.07, 0.32], [0.072, 0.2]], tone: '#3a6a44', form: 'relief', pattern: { kind: 'clumps', cell: 0.012 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 150, elevation: 35, behind: false, color: '#c8c8e4', intensity: 1.5 },
    fill: { near: 0.12, far: 0.08 },
    haze: { color: '#1c1a28', from: 0.35, to: 0.7 },
    lamps: [
      { x: 0.2, y: 0.42, radius: 0.22, color: '#ff5a48', plane: 'mid', intensity: 0.9, fx: { pulse: 4, min: 0.7 } },
      { x: 0.5, y: 0.4, radius: 0.24, color: '#ffd058', plane: 'mid', intensity: 0.9, fx: { pulse: 4, min: 0.7 } },
      { x: 0.8, y: 0.42, radius: 0.22, color: '#5aa8ff', plane: 'mid', intensity: 0.9, fx: { pulse: 4, min: 0.7 } },
      { x: 0.5, y: 0.57, radius: 0.5, color: '#a8e0ff', plane: 'play', intensity: 0.8, fx: { pulse: 8, min: 0.8 } },
      { x: 0.5, y: 0.57, radius: 0.7, color: '#a8e0ff', plane: 'play', intensity: 1, fx: { paletteOnly: true } },
      { x: 0.5, y: 0.6, radius: 0.8, color: '#a8e0ff', plane: 'fore', fx: { paletteOnly: true } },
    ],
  },
  ambience: [
    { plane: 'play', source: 'emitter', x: 0.5, y: 0.58, emit: 'motes', rate: 5, colors: ['#c8f0ff', '#8ad0ff'], drift: [0, -10], life: 2.5, alpha: 0.75 },
    { plane: 'mid', source: 'emitter', x: 0.2, y: 0.4, emit: 'motes', rate: 2, colors: ['#ff8a70', '#ff5a48'], drift: [0, -5], life: 2, alpha: 0.7 },
    { plane: 'mid', source: 'emitter', x: 0.5, y: 0.38, emit: 'motes', rate: 2, colors: ['#ffe090', '#ffd058'], drift: [0, -5], life: 2, alpha: 0.7 },
    { plane: 'mid', source: 'emitter', x: 0.8, y: 0.4, emit: 'motes', rate: 2, colors: ['#90c8ff', '#5aa8ff'], drift: [0, -5], life: 2, alpha: 0.7 },
  ],
  motion: [],
  regions: [
    { name: 'backwall', box: [0.02, 0.06, 0.96, 0.12], shape: 'backwall' },
    { name: 'altar', box: [0.41, 0.61, 0.18, 0.1], shape: 'altar' },
    { name: 'pillarL', box: [0.335, 0.14, 0.05, 0.5], shape: 'pillarL' },
    { name: 'floor', box: [0.15, 0.8, 0.7, 0.12], shape: 'floor' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
