import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
add({ id: 'void', plane: 'sky', box: [0, 0, 1, 0.1], tone: '#120e0c', form: 'flat', pattern: { kind: 'clumps', cell: 0.08 } });
add({ id: 'backwall', plane: 'far', outline: [[0, 0.7], [0, 0.04], [0.2, 0.06], [0.4, 0.03], [0.6, 0.06], [0.8, 0.03], [1, 0.05], [1, 0.7]], tone: '#5a4a3e', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.08, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.08 }, edge: { kind: 'chip', amp: 0.012, cell: 0.04 }, wear: 0.35 });
add({ id: 'sign', plane: 'far', box: [0.38, 0.1, 0.24, 0.12], tone: '#6a4a2c', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.04, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.04 }, edge: { kind: 'step', amp: 0.008, cell: 0.03 }, wear: 0.4 });
add({ id: 'signcoin', plane: 'far', box: [0.475, 0.125, 0.05, 0.07], kind: 'ellipse', tone: '#d0a040', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'marks', cell: 0.008 }, gloss: 0.7 });
add({ id: 'beam', plane: 'mid', box: [0, 0.06, 1, 0.045], tone: '#5a3a22', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.022, profile: 'round' } }, pattern: { kind: 'grain', cell: 0.03 }, wear: 0.4 });
const shelf = (id, x) => ({ id, plane: 'mid', box: [x, 0.16, 0.26, 0.48], tone: '#4a3220', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.12, profile: 'step' } }, pattern: { kind: 'boards', cell: 0.05 }, wear: 0.4 });
add(shelf('shelfL', 0.03)); add(shelf('shelfR', 0.71));
const jar = (id, x, y, w, h, tone, gloss = 0.7) => add({ id, plane: 'mid', box: [x, y, w, h], kind: 'ellipse', tone, form: { kind: 'round', of: 'sphere' }, gloss });
jar('jarA', 0.05, 0.2, 0.04, 0.07, '#3a6a5a'); jar('jarB', 0.1, 0.21, 0.035, 0.06, '#7a3a3a'); jar('jarC', 0.15, 0.2, 0.045, 0.07, '#5a5a8a');
jar('potA', 0.22, 0.205, 0.05, 0.065, '#8a6a4a', 0.3);
add({ id: 'scrolls', plane: 'mid', box: [0.05, 0.33, 0.2, 0.055], tone: '#c8b490', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'scales', cell: 0.025 } });
add({ id: 'books', plane: 'mid', box: [0.05, 0.45, 0.21, 0.07], tone: '#6a2a2a', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.02, profile: 'step' } }, pattern: { kind: 'streaks', cell: 0.012 } });
add({ id: 'cheese', plane: 'mid', box: [0.73, 0.2, 0.08, 0.07], kind: 'ellipse', tone: '#d8a840', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'marks', cell: 0.01 } });
add({ id: 'loaves', plane: 'mid', outline: [[0.83, 0.27], [0.84, 0.225], [0.87, 0.21], [0.9, 0.215], [0.93, 0.23], [0.95, 0.27]], tone: '#a8743a', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'marks', cell: 0.012 } });
add({ id: 'sacks', plane: 'mid', outline: [[0.73, 0.39], [0.735, 0.34], [0.76, 0.32], [0.79, 0.335], [0.82, 0.32], [0.86, 0.33], [0.9, 0.32], [0.94, 0.34], [0.95, 0.39]], tone: '#8a7450', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'weave', cell: 0.008 } });
jar('appleA', 0.74, 0.47, 0.03, 0.035, '#a8302a', 0.5); jar('appleB', 0.77, 0.475, 0.03, 0.035, '#b8402a', 0.5); jar('pear', 0.8, 0.465, 0.025, 0.04, '#8a9a3a', 0.4);
add({ id: 'chest', plane: 'mid', box: [0.84, 0.45, 0.1, 0.07], tone: '#5a3a22', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.035, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.03 }, edge: { kind: 'step', amp: 0.005, cell: 0.02 } });
add({ id: 'chestgold', plane: 'mid', box: [0.85, 0.435, 0.08, 0.025], tone: '#c8a040', form: 'relief', pattern: { kind: 'scales', cell: 0.012 }, gloss: 0.7 });
const ham = (id, x, len) => ({ id, plane: 'mid', outline: [[x, 0.1], [x + 0.006, 0.1], [x + 0.022, len - 0.06], [x + 0.026, len - 0.02], [x + 0.012, len], [x - 0.008, len - 0.02], [x - 0.012, len - 0.06]], tone: '#8a4a32', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'marks', cell: 0.012 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
add(ham('hamA', 0.32, 0.24)); add(ham('hamB', 0.68, 0.22));
const garlic = (id, x) => ({ id, plane: 'mid', outline: [[x, 0.1], [x + 0.004, 0.1], [x + 0.016, 0.15], [x + 0.012, 0.2], [x - 0.004, 0.21], [x - 0.012, 0.17]], tone: '#d8ccb0', form: 'relief', pattern: { kind: 'clumps', cell: 0.012 }, moves: { op: 'warp', field: 'wind', amp: 0.005, period: 4 }, pin: 'top' });
add(garlic('garlicA', 0.36)); add(garlic('garlicB', 0.635));
const lantern = (id, x) => [
  { id: id + 'chain', plane: 'mid', box: [x - 0.002, 0.1, 0.005, 0.07], tone: '#4a4040', form: 'relief', pattern: { kind: 'scales', cell: 0.008 } },
  { id: id + 'cage', plane: 'mid', outline: [[x - 0.02, 0.17], [x + 0.02, 0.17], [x + 0.024, 0.19], [x + 0.02, 0.25], [x - 0.02, 0.25], [x - 0.024, 0.19]], tone: '#3a3030', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.01, profile: 'step' } }, gloss: 0.5 },
  { id: id + 'glow', plane: 'mid', box: [x - 0.013, 0.185, 0.026, 0.055], kind: 'ellipse', tone: '#ffc870', form: 'flat', role: 'light', emis: 115 },
];
for (const s of [...lantern('lanL', 0.43), ...lantern('lanR', 0.57)]) add(s);
add({ id: 'floor', plane: 'play', box: [0, 0.7, 1, 0.3], tone: '#4a3a2e', form: { kind: 'plane', pitch: 55, horizon: 0.45, ridged: { along: 'u', period: 0.06, profile: 'step' } }, pattern: { kind: 'boards', cell: 0.06 }, wear: 0.5, cast: 'none' });
add({ id: 'counter', plane: 'play', box: [0.18, 0.6, 0.64, 0.2], tone: '#6a4428', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.05, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.05 }, wear: 0.4 });
add({ id: 'countertop', plane: 'play', box: [0.17, 0.585, 0.66, 0.03], tone: '#8a6038', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.015, profile: 'round' } }, pattern: { kind: 'grain', cell: 0.03 }, gloss: 0.4 });
add({ id: 'scalepost', plane: 'play', box: [0.497, 0.48, 0.006, 0.105], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 });
add({ id: 'scalebar', plane: 'play', box: [0.45, 0.48, 0.1, 0.008], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 });
add({ id: 'panL', plane: 'play', outline: [[0.44, 0.535], [0.47, 0.535], [0.466, 0.55], [0.444, 0.55]], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 });
add({ id: 'panR', plane: 'play', outline: [[0.53, 0.53], [0.56, 0.53], [0.556, 0.545], [0.534, 0.545]], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 });
add({ id: 'stacks', plane: 'play', outline: [[0.25, 0.585], [0.25, 0.55], [0.27, 0.55], [0.27, 0.535], [0.29, 0.535], [0.29, 0.585]], tone: '#c8a040', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.008, profile: 'step' } }, gloss: 0.6 });
add({ id: 'ledger', plane: 'play', outline: [[0.62, 0.585], [0.63, 0.565], [0.71, 0.565], [0.72, 0.585]], tone: '#5a2a24', form: 'relief', pattern: { kind: 'streaks', cell: 0.008 } });
add({ id: 'candle', plane: 'play', box: [0.345, 0.54, 0.012, 0.045], tone: '#e0d0b0', form: { kind: 'round', of: 'cylinder' } });
add({ id: 'flame', plane: 'play', outline: [[0.346, 0.54], [0.35, 0.522], [0.352, 0.51], [0.355, 0.522], [0.358, 0.54]], tone: '#ffc060', form: 'flat', role: 'light', emis: 120, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.004, period: 2 } });
add({ id: 'barrelL', plane: 'fore', outline: [[0, 1], [0, 0.6], [0.04, 0.58], [0.1, 0.58], [0.14, 0.6], [0.15, 0.8], [0.14, 1]], tone: '#5a3a24', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.05, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.04 }, wear: 0.4 });
add({ id: 'cratesR', plane: 'fore', outline: [[1, 1], [1, 0.56], [0.88, 0.56], [0.88, 0.7], [0.84, 0.7], [0.84, 1]], tone: '#6a4a2c', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.04, profile: 'step' } }, pattern: { kind: 'boards', cell: 0.04 }, edge: { kind: 'chip', amp: 0.006, cell: 0.02 }, wear: 0.4 });
const warm = '#ffc070';
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 130, elevation: 35, behind: false, color: '#d8c0a0', intensity: 1.3 },
    fill: { near: 0.12, far: 0.1 },
    haze: { color: '#2a1e18', from: 0.35, to: 0.7 },
    lamps: [
      { x: 0.43, y: 0.27, radius: 0.32, color: warm, plane: 'mid', intensity: 1, fx: { pulse: 4, min: 0.85 } },
      { x: 0.57, y: 0.27, radius: 0.32, color: warm, plane: 'mid', intensity: 1, fx: { pulse: 4, min: 0.85 } },
      { x: 0.42, y: 0.5, radius: 0.45, color: warm, plane: 'play', intensity: 0.8 },
      { x: 0.5, y: 0.5, radius: 0.7, color: warm, plane: 'play', intensity: 1, fx: { paletteOnly: true } },
      { x: 0.5, y: 0.5, radius: 0.8, color: warm, plane: 'fore', fx: { paletteOnly: true } },
    ],
  },
  ambience: [
    { plane: 'mid', source: 'opening', x: 0.5, y: 0.3, w: 0.5, h: 0.35, emit: 'dust', rate: 8, colors: ['#e0c090', '#b89870'], drift: [1, 2], life: 4, alpha: 0.55 },
    { plane: 'play', source: 'emitter', x: 0.352, y: 0.5, emit: 'dust', rate: 2, colors: ['#6a5a50', '#7a6a60'], drift: [1, -6], life: 2, alpha: 0.4 },
  ],
  motion: [],
  regions: [
    { name: 'backwall', box: [0.02, 0.06, 0.96, 0.1], shape: 'backwall' },
    { name: 'shelfL', box: [0.03, 0.16, 0.26, 0.48], shape: 'shelfL' },
    { name: 'counter', box: [0.2, 0.62, 0.6, 0.16], shape: 'counter' },
    { name: 'floor', box: [0.15, 0.82, 0.7, 0.12], shape: 'floor' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
