import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
add({ id: 'sky', plane: 'sky', box: [0, 0, 1, 0.6], tone: '#1a1a36', form: 'flat', pattern: { kind: 'clumps', cell: 0.12 } });
add({ id: 'moon', plane: 'sky', box: [0.8, 0.08, 0.07, 0.124], kind: 'ellipse', tone: '#e8e0c0', form: 'flat', role: 'accent', emis: 95, unlit: true });
add({ id: 'peaks', plane: 'far', outline: [[0, 0.6], [0, 0.4], [0.08, 0.32], [0.14, 0.36], [0.22, 0.24], [0.3, 0.3], [0.36, 0.22], [0.44, 0.27], [0.5, 0.18], [0.57, 0.26], [0.64, 0.22], [0.72, 0.3], [0.8, 0.26], [0.88, 0.34], [0.94, 0.3], [1, 0.36], [1, 0.6]], tone: '#34344e', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.04, profile: 'step' } }, pattern: { kind: 'clumps', cell: 0.06 }, edge: { kind: 'chip', amp: 0.012, cell: 0.03 } });
add({ id: 'cliff', plane: 'mid', outline: [[0.12, 0.74], [0.14, 0.5], [0.2, 0.42], [0.26, 0.36], [0.33, 0.3], [0.4, 0.26], [0.47, 0.24], [0.53, 0.24], [0.6, 0.26], [0.67, 0.3], [0.74, 0.36], [0.8, 0.42], [0.86, 0.5], [0.88, 0.74]], tone: '#4e4a5e', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.05, profile: 'step' } }, pattern: { kind: 'clumps', cell: 0.05 }, edge: { kind: 'chip', amp: 0.015, cell: 0.03 } });
const arch = (cx, top, w, bot) => [[cx - w / 2, bot], [cx - w / 2, top + 0.1], [cx - w * 0.4, top + 0.045], [cx - w * 0.22, top + 0.01], [cx, top], [cx + w * 0.22, top + 0.01], [cx + w * 0.4, top + 0.045], [cx + w / 2, top + 0.1], [cx + w / 2, bot]];
add({ id: 'gateframe', plane: 'mid', outline: arch(0.5, 0.3, 0.26, 0.74), tone: '#7a7080', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.03, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.035 } });
add({ id: 'keystone', plane: 'mid', outline: [[0.48, 0.29], [0.52, 0.29], [0.515, 0.34], [0.485, 0.34]], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'marks', cell: 0.008 }, gloss: 0.7 });
add({ id: 'gap', plane: 'mid', outline: arch(0.5, 0.34, 0.2, 0.74), tone: '#ffd070', form: 'flat', role: 'light', emis: 112, cast: 'none' });
add({ id: 'doorL', plane: 'mid', outline: [[0.4, 0.74], [0.4, 0.44], [0.41, 0.395], [0.43, 0.36], [0.455, 0.345], [0.475, 0.34], [0.482, 0.74]], tone: '#6a5434', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.02, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.03 }, gloss: 0.3 });
add({ id: 'doorR', plane: 'mid', outline: [[0.6, 0.74], [0.6, 0.44], [0.59, 0.395], [0.57, 0.36], [0.545, 0.345], [0.525, 0.34], [0.53, 0.74]], tone: '#6a5434', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.02, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.03 }, gloss: 0.3 });
add({ id: 'studsL', plane: 'mid', box: [0.405, 0.5, 0.07, 0.012], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'scales', cell: 0.01 }, gloss: 0.7 });
add({ id: 'studsR', plane: 'mid', box: [0.532, 0.5, 0.065, 0.012], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'scales', cell: 0.01 }, gloss: 0.7 });
const brazier = (k, x) => [
  { id: 'post' + k, plane: 'mid', outline: [[x - 0.012, 0.74], [x - 0.008, 0.6], [x + 0.008, 0.6], [x + 0.012, 0.74]], tone: '#5a5464', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.03 } },
  { id: 'bowl' + k, plane: 'mid', outline: [[x - 0.03, 0.57], [x + 0.03, 0.57], [x + 0.02, 0.605], [x - 0.02, 0.605]], tone: '#6a5a40', form: { kind: 'round', of: 'cylinder' }, gloss: 0.5 },
  { id: 'fire' + k, plane: 'mid', outline: [[x - 0.026, 0.572], [x - 0.02, 0.54], [x - 0.012, 0.52], [x - 0.004, 0.535], [x + 0.002, 0.5], [x + 0.008, 0.53], [x + 0.016, 0.515], [x + 0.02, 0.545], [x + 0.026, 0.572]], tone: '#ff9a40', form: 'flat', role: 'light', emis: 120, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.01, period: 2 } },
];
for (const s of [...brazier('L', 0.31), ...brazier('R', 0.69)]) add(s);
add({ id: 'ground', plane: 'play', box: [0, 0.72, 1, 0.28], tone: '#3e3a4c', form: { kind: 'plane', pitch: 55, horizon: 0.45 }, pattern: { kind: 'clumps', cell: 0.05 }, cast: 'none' });
add({ id: 'stairs', plane: 'play', outline: [[0.2, 1], [0.38, 0.74], [0.62, 0.74], [0.8, 1]], tone: '#6a6474', form: { kind: 'plane', pitch: 40, ridged: { along: 'u', period: 0.035, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.06 }, cast: 'none' });
add({ id: 'coins', plane: 'play', outline: [[0.44, 0.84], [0.46, 0.82], [0.5, 0.825], [0.52, 0.84], [0.48, 0.85]], tone: '#c8a040', form: 'relief', pattern: { kind: 'scales', cell: 0.012 }, gloss: 0.7, cast: 'none' });
add({ id: 'coins2', plane: 'play', outline: [[0.56, 0.92], [0.58, 0.9], [0.62, 0.905], [0.63, 0.925], [0.59, 0.93]], tone: '#c8a040', form: 'relief', pattern: { kind: 'scales', cell: 0.012 }, gloss: 0.7, cast: 'none' });
add({ id: 'rocksL', plane: 'fore', outline: [[0, 1], [0, 0.66], [0.05, 0.62], [0.1, 0.66], [0.14, 0.74], [0.18, 0.84], [0.2, 1]], tone: '#4a4658', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.05, profile: 'step' } }, pattern: { kind: 'clumps', cell: 0.04 }, edge: { kind: 'chip', amp: 0.012, cell: 0.03 } });
add({ id: 'rocksR', plane: 'fore', outline: [[1, 1], [1, 0.6], [0.95, 0.62], [0.9, 0.7], [0.86, 0.8], [0.82, 0.92], [0.8, 1]], tone: '#4a4658', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.05, profile: 'step' } }, pattern: { kind: 'clumps', cell: 0.04 }, edge: { kind: 'chip', amp: 0.012, cell: 0.03 } });
add({ id: 'branch', plane: 'fore', outline: [[0, 0.05], [0.06, 0.08], [0.12, 0.07], [0.18, 0.1], [0.22, 0.09], [0.18, 0.115], [0.12, 0.1], [0.07, 0.12], [0.03, 0.15], [0, 0.16]], tone: '#2e2a34', form: 'relief', pattern: { kind: 'streaks', cell: 0.01 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'left' });
add({ id: 'grassL', plane: 'fore', outline: [[0.12, 0.76], [0.13, 0.7], [0.14, 0.74], [0.155, 0.69], [0.16, 0.75], [0.175, 0.72], [0.18, 0.78]], tone: '#3a5a44', form: 'relief', pattern: { kind: 'streaks', cell: 0.008 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 } });
add({ id: 'grassR', plane: 'fore', outline: [[0.83, 0.74], [0.84, 0.68], [0.855, 0.72], [0.865, 0.67], [0.875, 0.73], [0.885, 0.7], [0.89, 0.76]], tone: '#3a5a44', form: 'relief', pattern: { kind: 'streaks', cell: 0.008 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 } });
const gold = '#ffc860';
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 40, elevation: 35, behind: false, color: '#b8c0e8', intensity: 1.2 },
    fill: { near: 0.08, far: 0.08 },
    haze: { color: '#1e1e38', from: 0.35, to: 0.7 },
    lamps: [
      { x: 0.5, y: 0.56, radius: 0.34, color: gold, plane: 'mid', intensity: 1, fx: { pulse: 4, min: 0.8 } },
      { x: 0.31, y: 0.52, radius: 0.2, color: '#ff9a48', plane: 'mid', intensity: 0.9, fx: { flicker: 0 } },
      { x: 0.69, y: 0.52, radius: 0.2, color: '#ff9a48', plane: 'mid', intensity: 0.9, fx: { flicker: 1 } },
      { x: 0.5, y: 0.73, radius: 0.42, color: gold, plane: 'play', intensity: 0.7, fx: { pulse: 4, min: 0.8 } },
      { x: 0.5, y: 0.73, radius: 0.6, color: gold, plane: 'play', intensity: 1, fx: { paletteOnly: true } },
      { x: 0.5, y: 0.73, radius: 0.8, color: gold, plane: 'fore', fx: { paletteOnly: true } },
    ],
  },
  ambience: [
    { plane: 'mid', source: 'opening', x: 0.5, y: 0.55, w: 0.16, h: 0.3, emit: 'motes', rate: 6, colors: ['#ffe090', '#ffc050'], drift: [0, -6], life: 3, alpha: 0.75 },
    { plane: 'mid', source: 'emitter', x: 0.31, y: 0.5, emit: 'motes', rate: 3, colors: ['#ffb060', '#ff7030'], drift: [1, -12], life: 1.5, alpha: 0.8 },
    { plane: 'mid', source: 'emitter', x: 0.69, y: 0.5, emit: 'motes', rate: 3, colors: ['#ffb060', '#ff7030'], drift: [-1, -12], life: 1.5, alpha: 0.8 },
    { plane: 'far', source: 'opening', x: 0.5, y: 0.55, w: 1, h: 0.1, emit: 'dust', rate: 8, colors: ['#3a3a58', '#4a4a68'], drift: [3, 0], life: 4, alpha: 0.5 },
  ],
  motion: [],
  regions: [
    { name: 'cliff', box: [0.15, 0.3, 0.7, 0.4], shape: 'cliff' },
    { name: 'gateframe', box: [0.37, 0.3, 0.26, 0.44], shape: 'gateframe' },
    { name: 'stairs', box: [0.3, 0.8, 0.4, 0.12], shape: 'stairs' },
    { name: 'peaks', box: [0.02, 0.3, 0.96, 0.25], shape: 'peaks' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
