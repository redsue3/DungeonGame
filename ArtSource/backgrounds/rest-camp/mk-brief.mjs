import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
add({ id: 'void', plane: 'sky', box: [0, 0, 1, 0.64], tone: '#100e16', form: 'flat', pattern: { kind: 'clumps', cell: 0.1 } });
add({ id: 'cavewall', plane: 'far', outline: [[0, 0.64], [0, 0.02], [0.12, 0.06], [0.26, 0.02], [0.42, 0.07], [0.58, 0.03], [0.74, 0.08], [0.88, 0.03], [1, 0.06], [1, 0.64]], tone: '#463e4c', form: { kind: 'round', of: 'cylinder', bands: 12, ridged: { along: 'u', period: 0.09, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.08 }, edge: { kind: 'chip', amp: 0.015, cell: 0.04 }, wear: 0.45 });
add({ id: 'tunnel', plane: 'far', outline: [[0.62, 0.64], [0.62, 0.42], [0.635, 0.36], [0.66, 0.32], [0.7, 0.3], [0.74, 0.32], [0.765, 0.36], [0.78, 0.42], [0.78, 0.64]], tone: '#1a1c2a', form: { kind: 'plane', pitch: -25 }, pattern: { kind: 'courses', cell: 0.04 } });
add({ id: 'archstones', plane: 'far', outline: [[0.6, 0.64], [0.6, 0.41], [0.617, 0.345], [0.648, 0.3], [0.7, 0.275], [0.752, 0.3], [0.783, 0.345], [0.8, 0.41], [0.8, 0.64], [0.78, 0.64], [0.78, 0.42], [0.765, 0.36], [0.74, 0.32], [0.7, 0.3], [0.66, 0.32], [0.635, 0.36], [0.62, 0.42], [0.62, 0.64]], tone: '#5a5262', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.03 }, wear: 0.4 });
const root = (id, x, len) => ({ id, plane: 'far', outline: [[x, 0.02], [x + 0.03, 0.02], [x + 0.025, len * 0.5], [x + 0.032, len], [x + 0.018, len * 0.8], [x + 0.012, len + 0.02], [x + 0.006, len * 0.7], [x - 0.004, len * 0.9]], tone: '#4a3a2c', form: 'relief', pattern: { kind: 'streaks', cell: 0.01 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
add(root('rootA', 0.18, 0.2)); add(root('rootB', 0.36, 0.14)); add(root('rootC', 0.86, 0.22));
add({ id: 'rockL', plane: 'mid', outline: [[0, 0.66], [0, 0.38], [0.04, 0.34], [0.1, 0.35], [0.15, 0.4], [0.2, 0.47], [0.22, 0.58], [0.21, 0.66]], tone: '#4e4656', form: 'relief', pattern: { kind: 'clumps', cell: 0.05 }, edge: { kind: 'chip', amp: 0.012, cell: 0.03 }, wear: 0.4 });
add({ id: 'rockR', plane: 'mid', outline: [[1, 0.66], [1, 0.4], [0.95, 0.38], [0.9, 0.43], [0.86, 0.5], [0.84, 0.6], [0.85, 0.66]], tone: '#4e4656', form: 'relief', pattern: { kind: 'clumps', cell: 0.05 }, edge: { kind: 'chip', amp: 0.012, cell: 0.03 }, wear: 0.4 });
add({ id: 'sword', plane: 'mid', outline: [[0.205, 0.4], [0.214, 0.4], [0.226, 0.6], [0.218, 0.6]], tone: '#9a98a8', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 });
add({ id: 'hilt', plane: 'mid', outline: [[0.19, 0.39], [0.23, 0.385], [0.231, 0.395], [0.191, 0.4]], tone: '#6a4a2a', form: 'relief' });
add({ id: 'floor', plane: 'play', box: [0, 0.64, 1, 0.36], tone: '#3e3634', form: { kind: 'plane', pitch: 55, horizon: 0.4 }, pattern: { kind: 'tiles', cell: 0.11 }, wear: 0.6 });
add({ id: 'bedroll', plane: 'play', box: [0.12, 0.73, 0.22, 0.075], kind: 'ellipse', tone: '#7a3a2a', form: { kind: 'plane', pitch: 40, ridged: { along: 'v', period: 0.03, profile: 'round' } }, pattern: { kind: 'streaks', cell: 0.012 }, wear: 0.3 });
add({ id: 'pillow', plane: 'play', box: [0.12, 0.72, 0.06, 0.05], kind: 'ellipse', tone: '#a89a78', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'streaks', cell: 0.01 } });
add({ id: 'pack', plane: 'play', outline: [[0.25, 0.73], [0.25, 0.66], [0.26, 0.63], [0.29, 0.62], [0.31, 0.64], [0.315, 0.73]], tone: '#6a5434', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'marks', cell: 0.012 }, wear: 0.4 });
add({ id: 'ring', plane: 'play', box: [0.4, 0.72, 0.2, 0.07], kind: 'ellipse', tone: '#5e5660', form: 'relief', pattern: { kind: 'clumps', cell: 0.022 }, edge: { kind: 'chip', amp: 0.01, cell: 0.02 } });
add({ id: 'ash', plane: 'play', box: [0.42, 0.735, 0.16, 0.045], kind: 'ellipse', tone: '#2a2224', form: 'relief', pattern: { kind: 'clumps', cell: 0.012 } });
add({ id: 'logs', plane: 'play', outline: [[0.43, 0.76], [0.44, 0.74], [0.5, 0.735], [0.56, 0.74], [0.57, 0.76], [0.5, 0.765]], tone: '#5e3e24', form: 'relief', pattern: { kind: 'boards', cell: 0.02 } });
add({ id: 'legL', plane: 'play', outline: [[0.425, 0.77], [0.433, 0.77], [0.503, 0.5], [0.497, 0.5]], tone: '#3a3036', form: { kind: 'round', of: 'cylinder' } });
add({ id: 'legR', plane: 'play', outline: [[0.567, 0.77], [0.575, 0.77], [0.503, 0.5], [0.497, 0.5]], tone: '#3a3036', form: { kind: 'round', of: 'cylinder' } });
add({ id: 'pot', plane: 'play', outline: [[0.468, 0.565], [0.532, 0.565], [0.536, 0.6], [0.525, 0.625], [0.475, 0.625], [0.464, 0.6]], tone: '#2e2a32', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'marks', cell: 0.01 }, gloss: 0.5, wear: 0.3 });
add({ id: 'fire', plane: 'play', outline: [[0.45, 0.745], [0.455, 0.71], [0.467, 0.685], [0.476, 0.66], [0.486, 0.69], [0.495, 0.645], [0.505, 0.68], [0.515, 0.655], [0.526, 0.69], [0.538, 0.7], [0.545, 0.745]], tone: '#ff9a3a', form: 'flat', role: 'light', emis: 120, moves: { op: 'warp', field: 'wind', amp: 0.012, period: 2 }, cast: 'none' });
add({ id: 'bread', plane: 'play', outline: [[0.62, 0.745], [0.63, 0.725], [0.66, 0.72], [0.68, 0.73], [0.685, 0.745]], tone: '#a8743a', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'marks', cell: 0.01 } });
add({ id: 'apples', plane: 'play', box: [0.69, 0.725, 0.035, 0.03], kind: 'ellipse', tone: '#a8302a', form: { kind: 'round', of: 'sphere' }, gloss: 0.5 });
add({ id: 'logseat', plane: 'play', outline: [[0.7, 0.8], [0.71, 0.77], [0.88, 0.765], [0.895, 0.79], [0.88, 0.81], [0.71, 0.815]], tone: '#5a4030', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.02, profile: 'round' } }, pattern: { kind: 'grain', cell: 0.02 }, wear: 0.4 });
add({ id: 'stonesL', plane: 'fore', outline: [[0, 1], [0, 0.6], [0.04, 0.58], [0.08, 0.66], [0.12, 0.74], [0.17, 0.82], [0.2, 0.92], [0.22, 1]], tone: '#4a4250', form: 'relief', pattern: { kind: 'clumps', cell: 0.04 }, edge: { kind: 'chip', amp: 0.012, cell: 0.03 } });
add({ id: 'stonesR', plane: 'fore', outline: [[1, 1], [1, 0.56], [0.96, 0.6], [0.92, 0.7], [0.88, 0.8], [0.84, 0.9], [0.82, 1]], tone: '#4a4250', form: 'relief', pattern: { kind: 'clumps', cell: 0.04 }, edge: { kind: 'chip', amp: 0.012, cell: 0.03 } });
add({ id: 'stalac', plane: 'fore', outline: [[0, 0], [0.3, 0], [0.26, 0.04], [0.22, 0.03], [0.19, 0.09], [0.16, 0.04], [0.12, 0.13], [0.09, 0.05], [0.05, 0.08], [0, 0.06]], tone: '#3e3846', form: 'relief', pattern: { kind: 'clumps', cell: 0.03 } });
const warm = '#ff9a48';
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 50, elevation: 35, behind: false, color: '#7080b0', intensity: 1.1 },
    fill: { near: 0.17, far: 0.2 },
    haze: { color: '#161a2a', from: 0.25, to: 0.6 },
    lamps: [
      { x: 0.5, y: 0.68, radius: 0.45, color: warm, plane: 'mid', intensity: 0.9, fx: { flicker: 0 } },
      { x: 0.5, y: 0.62, radius: 0.6, color: warm, plane: 'far', intensity: 0.7, fx: { flicker: 0 } },
      { x: 0.5, y: 0.71, radius: 0.42, color: warm, plane: 'play', intensity: 0.5, fx: { flicker: 0 } },
      { x: 0.5, y: 0.71, radius: 0.6, color: warm, plane: 'play', intensity: 1, fx: { paletteOnly: true } },
      { x: 0.5, y: 0.71, radius: 0.7, color: warm, plane: 'fore', fx: { paletteOnly: true } },
      { x: 0.7, y: 0.5, radius: 0.2, color: '#5878c8', plane: 'far', intensity: 0.5, fx: { pulse: 8, min: 0.6 } },
    ],
  },
  ambience: [
    { plane: 'play', source: 'emitter', x: 0.5, y: 0.66, emit: 'motes', rate: 6, colors: ['#ffc060', '#ff7a30'], drift: [1, -14], life: 1.6, alpha: 0.8 },
    { plane: 'mid', source: 'emitter', x: 0.5, y: 0.52, emit: 'dust', rate: 4, colors: ['#3e3a48', '#4e4a58'], drift: [3, -8], life: 4, alpha: 0.4 },
    { plane: 'far', source: 'opening', x: 0.7, y: 0.47, w: 0.15, h: 0.3, emit: 'dust', rate: 6, colors: ['#6a7aa8', '#8494c4'], drift: [0, -2], life: 4, alpha: 0.5 },
  ],
  motion: [],
  regions: [
    { name: 'cavewall', box: [0.25, 0.1, 0.33, 0.3], shape: 'cavewall' },
    { name: 'rockL', box: [0.02, 0.42, 0.15, 0.2], shape: 'rockL' },
    { name: 'ring', box: [0.4, 0.72, 0.2, 0.07], shape: 'ring' },
    { name: 'bedroll', box: [0.14, 0.74, 0.18, 0.05], shape: 'bedroll' },
    { name: 'floor', box: [0.25, 0.85, 0.5, 0.1], shape: 'floor' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
