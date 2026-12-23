import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
add({ id: 'dome', plane: 'sky', box: [0, 0, 1, 0.64], tone: '#0c1014', form: 'flat', pattern: { kind: 'courses', cell: 0.08 } });
add({ id: 'roundwall', plane: 'far', outline: [[0, 0.64], [0, 0.16], [0.12, 0.1], [0.26, 0.06], [0.4, 0.04], [0.5, 0.035], [0.6, 0.04], [0.74, 0.06], [0.88, 0.1], [1, 0.16], [1, 0.64]], tone: '#3c4844', form: { kind: 'round', of: 'cylinder', bands: 12, ridged: { along: 'u', period: 0.08, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.08 }, edge: { kind: 'chip', amp: 0.012, cell: 0.04 }, wear: 0.5 });
add({ id: 'trail1', plane: 'far', outline: [[0.3, 0.2], [0.315, 0.2], [0.318, 0.4], [0.322, 0.64], [0.304, 0.64], [0.302, 0.42]], tone: '#3e7a3a', form: 'relief', pattern: { kind: 'streaks', cell: 0.012 }, gloss: 0.6 });
add({ id: 'trail2', plane: 'far', outline: [[0.66, 0.16], [0.672, 0.16], [0.676, 0.34], [0.682, 0.64], [0.662, 0.64], [0.664, 0.36]], tone: '#3e7a3a', form: 'relief', pattern: { kind: 'streaks', cell: 0.012 }, gloss: 0.6 });
add({ id: 'grate', plane: 'far', box: [0.43, 0.12, 0.14, 0.2], kind: 'ellipse', tone: '#2a302e', form: { kind: 'plane', pitch: -15, ridged: { along: 'v', period: 0.02, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.02 }, wear: 0.4 });
add({ id: 'pipeL', plane: 'mid', outline: [[0, 0.24], [0.16, 0.24], [0.18, 0.26], [0.18, 0.32], [0.16, 0.34], [0, 0.34]], tone: '#4a4e48', form: { kind: 'round', of: 'cylinder', axis: 'x' }, pattern: { kind: 'panels', cell: 0.05 }, gloss: 0.4, wear: 0.6 });
add({ id: 'pourL', plane: 'mid', outline: [[0.162, 0.32], [0.182, 0.32], [0.19, 0.44], [0.196, 0.56], [0.19, 0.64], [0.168, 0.64], [0.164, 0.55], [0.166, 0.44]], tone: '#7ee070', form: 'flat', role: 'light', emis: 100, moves: { op: 'warp', field: 'wind', amp: 0.008, period: 2 }, pin: 'top' });
add({ id: 'pipeR', plane: 'mid', outline: [[1, 0.2], [0.84, 0.2], [0.82, 0.22], [0.82, 0.28], [0.84, 0.3], [1, 0.3]], tone: '#4a4e48', form: { kind: 'round', of: 'cylinder', axis: 'x' }, pattern: { kind: 'panels', cell: 0.05 }, gloss: 0.4, wear: 0.6 });
add({ id: 'pourR', plane: 'mid', outline: [[0.818, 0.28], [0.838, 0.28], [0.834, 0.42], [0.83, 0.54], [0.836, 0.64], [0.812, 0.64], [0.808, 0.54], [0.814, 0.42]], tone: '#7ee070', form: 'flat', role: 'light', emis: 100, moves: { op: 'warp', field: 'wind', amp: 0.008, period: 2 }, pin: 'top' });
add({ id: 'pillarL', plane: 'mid', outline: [[0.04, 0.66], [0.04, 0.42], [0.06, 0.38], [0.075, 0.4], [0.09, 0.36], [0.11, 0.39], [0.11, 0.66]], tone: '#56605a', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.05 }, edge: { kind: 'chip', amp: 0.01, cell: 0.03 }, wear: 0.5 });
add({ id: 'pillarR', plane: 'mid', outline: [[0.89, 0.66], [0.89, 0.46], [0.905, 0.42], [0.925, 0.45], [0.94, 0.41], [0.96, 0.44], [0.96, 0.66]], tone: '#56605a', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.05 }, edge: { kind: 'chip', amp: 0.01, cell: 0.03 }, wear: 0.5 });
add({ id: 'floor', plane: 'play', box: [0, 0.64, 1, 0.36], tone: '#3a423e', form: { kind: 'plane', pitch: 55, horizon: 0.42 }, pattern: { kind: 'cells', cell: 0.1 }, wear: 0.6 });
add({ id: 'poolrim', plane: 'play', box: [0.12, 0.7, 0.76, 0.26], kind: 'ellipse', tone: '#56605a', form: { kind: 'plane', pitch: 55 }, pattern: { kind: 'courses', cell: 0.04 }, edge: { kind: 'chip', amp: 0.01, cell: 0.03 }, wear: 0.4 });
add({ id: 'pool', plane: 'play', box: [0.15, 0.72, 0.7, 0.22], kind: 'ellipse', tone: '#4fae48', form: { kind: 'plane', pitch: 70, ridged: { along: 'u', period: 0.05, profile: 'round' } }, reflect: 0.35, emis: 60, moves: { op: 'flow', field: 'wave', amp: 0.006, period: 4 } });
add({ id: 'coinsP', plane: 'play', outline: [[0.6, 0.86], [0.63, 0.84], [0.67, 0.845], [0.68, 0.87], [0.63, 0.875]], tone: '#a8843a', form: 'relief', pattern: { kind: 'scales', cell: 0.014 }, gloss: 0.6, cast: 'none' });
add({ id: 'hilt', plane: 'play', outline: [[0.335, 0.82], [0.34, 0.77], [0.345, 0.77], [0.35, 0.82]], tone: '#8a8aa0', form: { kind: 'round', of: 'cylinder' }, gloss: 0.6, cast: 'none' });
add({ id: 'guard', plane: 'play', box: [0.326, 0.77, 0.032, 0.01], tone: '#6a5228', form: 'flat', cast: 'none' });
add({ id: 'dripsTop', plane: 'fore', outline: [[0, 0], [1, 0], [1, 0.06], [0.93, 0.08], [0.9, 0.16], [0.88, 0.07], [0.78, 0.05], [0.7, 0.06], [0.66, 0.12], [0.64, 0.05], [0.5, 0.04], [0.38, 0.05], [0.35, 0.1], [0.33, 0.05], [0.22, 0.06], [0.14, 0.07], [0.11, 0.18], [0.09, 0.07], [0, 0.06]], tone: '#24402a', form: 'relief', pattern: { kind: 'streaks', cell: 0.015 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
add({ id: 'rubbleL', plane: 'fore', outline: [[0, 1], [0, 0.86], [0.05, 0.83], [0.1, 0.85], [0.16, 0.9], [0.2, 1]], tone: '#2e3630', form: 'relief', pattern: { kind: 'clumps', cell: 0.03 }, edge: { kind: 'chip', amp: 0.015, cell: 0.03 } });
add({ id: 'rubbleR', plane: 'fore', outline: [[1, 1], [0.82, 1], [0.86, 0.9], [0.9, 0.87], [0.95, 0.84], [1, 0.85]], tone: '#2e3630', form: 'relief', pattern: { kind: 'clumps', cell: 0.03 }, edge: { kind: 'chip', amp: 0.015, cell: 0.03 } });
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 150, elevation: 30, behind: false, color: '#7a8aa0', intensity: 1.1 },
    fill: { near: 0.2, far: 0.2 },
    haze: { color: '#18241e', from: 0.25, to: 0.6 },
    lamps: [
      { x: 0.5, y: 0.82, radius: 0.5, color: '#70e060', plane: 'play', intensity: 0.8, fx: { pulse: 4, min: 0.75 } },
      { x: 0.5, y: 0.66, radius: 0.45, color: '#5ac050', plane: 'far', intensity: 0.9 },
      { x: 0.18, y: 0.5, radius: 0.22, color: '#70e060', plane: 'mid', intensity: 0.8 },
      { x: 0.82, y: 0.48, radius: 0.22, color: '#70e060', plane: 'mid', intensity: 0.8 },
      { x: 0.5, y: 0.82, radius: 0.6, color: '#70e060', plane: 'fore', fx: { paletteOnly: true } },
    ],
    mirrors: [{ axis: 'y', line: 0.72, plane: 'play' }],
  },
  ambience: [
    { plane: 'play', source: 'opening', x: 0.5, y: 0.83, w: 0.6, h: 0.12, emit: 'motes', rate: 6, colors: ['#b0ff90', '#70e060'], drift: [0, -6], life: 1.6, alpha: 0.8 },
    { plane: 'far', source: 'opening', x: 0.5, y: 0.4, w: 0.9, h: 0.5, emit: 'motes', rate: 8, colors: ['#6aa070', '#4a8058'], drift: [1, -3], life: 7, alpha: 0.4 },
    { plane: 'mid', source: 'emitter', x: 0.18, y: 0.63, emit: 'motes', rate: 3, colors: ['#b0ff90'], drift: [0, -8], life: 1, alpha: 0.8 },
    { plane: 'mid', source: 'emitter', x: 0.82, y: 0.63, emit: 'motes', rate: 3, colors: ['#b0ff90'], drift: [0, -8], life: 1, alpha: 0.8 },
  ],
  motion: [],
  regions: [
    { name: 'roundwall', box: [0.02, 0.15, 0.96, 0.45], shape: 'roundwall' },
    { name: 'pool', box: [0.2, 0.74, 0.6, 0.18], shape: 'pool' },
    { name: 'pipeL', box: [0.02, 0.25, 0.15, 0.08], shape: 'pipeL' },
    { name: 'pillarR', box: [0.89, 0.46, 0.07, 0.19], shape: 'pillarR' },
    { name: 'floor', box: [0.02, 0.66, 0.96, 0.06], shape: 'floor' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
