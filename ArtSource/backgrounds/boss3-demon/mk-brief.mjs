import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
add({ id: 'void', plane: 'sky', box: [0, 0, 1, 0.66], tone: '#160a10', form: 'flat', pattern: { kind: 'clumps', cell: 0.1 } });
add({ id: 'obsidian', plane: 'far', outline: [[0, 0.66], [0, 0.04], [0.15, 0.07], [0.3, 0.03], [0.5, 0.06], [0.7, 0.03], [0.85, 0.07], [1, 0.04], [1, 0.66]], tone: '#2e2430', form: { kind: 'round', of: 'cylinder', bands: 12, ridged: { along: 'u', period: 0.1, profile: 'step' } }, pattern: { kind: 'panels', cell: 0.1 }, edge: { kind: 'chip', amp: 0.015, cell: 0.04 }, wear: 0.35 });
add({ id: 'board', plane: 'far', box: [0.27, 0.08, 0.46, 0.44], tone: '#3a2a22', form: { kind: 'plane', pitch: -8, ridged: { along: 'u', period: 0.088, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.04 }, edge: { kind: 'step', amp: 0.01, cell: 0.04 }, wear: 0.4 });
for (let k = 0; k < 5; k++) {
  const y = 0.12 + k * 0.088;
  add({ id: `rod${k}`, plane: 'far', box: [0.285, y + 0.018, 0.43, 0.008], tone: '#c89a40', form: 'flat', role: 'light', emis: 92 });
  const x0 = 0.3 + ((k * 7) % 5) * 0.018, w = 0.1 + ((k * 3) % 4) * 0.03;
  add({ id: `beadsA${k}`, plane: 'far', box: [x0, y + 0.004, w, 0.036], tone: '#a8843a', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'scales', cell: 0.022 }, gloss: 0.6 });
  const x1 = 0.72 - (0.06 + ((k * 5) % 4) * 0.025);
  add({ id: `beadsB${k}`, plane: 'far', box: [x1, y + 0.004, 0.72 - x1 - 0.005, 0.036], tone: '#7a3a30', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'scales', cell: 0.022 }, gloss: 0.5 });
}
add({ id: 'pillarL', plane: 'mid', box: [0.08, 0.2, 0.07, 0.46], tone: '#2a2230', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.03, profile: 'round' } }, pattern: { kind: 'courses', cell: 0.06 }, gloss: 0.5, wear: 0.3 });
add({ id: 'pillarR', plane: 'mid', box: [0.85, 0.2, 0.07, 0.46], tone: '#2a2230', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.03, profile: 'round' } }, pattern: { kind: 'courses', cell: 0.06 }, gloss: 0.5, wear: 0.3 });
add({ id: 'cupL', plane: 'mid', outline: [[0.07, 0.15], [0.16, 0.15], [0.15, 0.2], [0.08, 0.2]], tone: '#3a2a2a', form: { kind: 'round', of: 'cylinder' }, gloss: 0.5 });
add({ id: 'cupR', plane: 'mid', outline: [[0.84, 0.15], [0.93, 0.15], [0.92, 0.2], [0.85, 0.2]], tone: '#3a2a2a', form: { kind: 'round', of: 'cylinder' }, gloss: 0.5 });
const flame = (id, x) => ({ id, plane: 'mid', outline: [[x - 0.035, 0.15], [x - 0.03, 0.12], [x - 0.02, 0.095], [x - 0.012, 0.065], [x - 0.004, 0.09], [x + 0.006, 0.055], [x + 0.014, 0.085], [x + 0.024, 0.11], [x + 0.035, 0.15]], tone: '#ff5030', form: 'flat', role: 'light', emis: 120, moves: { op: 'warp', field: 'wind', amp: 0.014, period: 2 } });
add(flame('fireL', 0.115)); add(flame('fireR', 0.885));
add({ id: 'dais', plane: 'mid', outline: [[0.33, 0.66], [0.35, 0.61], [0.39, 0.585], [0.61, 0.585], [0.65, 0.61], [0.67, 0.66]], tone: '#2e2632', form: { kind: 'plane', pitch: 30, ridged: { along: 'u', period: 0.025, profile: 'step' } }, pattern: { kind: 'panels', cell: 0.05 }, gloss: 0.4, wear: 0.3 });
add({ id: 'throne', plane: 'mid', outline: [[0.42, 0.585], [0.42, 0.42], [0.405, 0.3], [0.395, 0.22], [0.42, 0.28], [0.44, 0.36], [0.46, 0.33], [0.5, 0.3], [0.54, 0.33], [0.56, 0.36], [0.58, 0.28], [0.605, 0.22], [0.595, 0.3], [0.58, 0.42], [0.58, 0.585]], tone: '#1e1620', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.04, profile: 'round' } }, pattern: { kind: 'panels', cell: 0.04 }, gloss: 0.6, wear: 0.2 });
add({ id: 'seat', plane: 'mid', box: [0.445, 0.46, 0.11, 0.125], tone: '#5a1a22', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'weave', cell: 0.012 } });
add({ id: 'gem', plane: 'mid', box: [0.488, 0.345, 0.024, 0.04], kind: 'ellipse', tone: '#ff4060', form: 'flat', role: 'accent', emis: 100 });
add({ id: 'floor', plane: 'play', box: [0, 0.66, 1, 0.34], tone: '#241c26', form: { kind: 'plane', pitch: 55, horizon: 0.42 }, pattern: { kind: 'tiles', cell: 0.11 }, gloss: 0.3, wear: 0.35 });
const crack = (id, pts) => ({ id, plane: 'play', outline: pts, tone: '#ff4a28', form: 'flat', role: 'light', emis: 96, cast: 'none' });
add(crack('crack1', [[0.12, 0.98], [0.16, 0.9], [0.2, 0.86], [0.26, 0.8], [0.265, 0.805], [0.205, 0.866], [0.166, 0.905], [0.128, 0.982]]));
add(crack('crack2', [[0.88, 0.97], [0.84, 0.91], [0.8, 0.88], [0.74, 0.83], [0.736, 0.836], [0.795, 0.886], [0.834, 0.915], [0.872, 0.975]]));
add(crack('crack3', [[0.5, 0.69], [0.49, 0.74], [0.5, 0.78], [0.506, 0.78], [0.497, 0.74], [0.507, 0.69]]));
add({ id: 'coins', plane: 'play', outline: [[0.3, 0.86], [0.33, 0.84], [0.37, 0.845], [0.38, 0.87], [0.34, 0.875]], tone: '#a8843a', form: 'relief', pattern: { kind: 'scales', cell: 0.014 }, gloss: 0.6, cast: 'none' });
add({ id: 'coins2', plane: 'play', outline: [[0.62, 0.79], [0.645, 0.775], [0.68, 0.78], [0.69, 0.8], [0.65, 0.805]], tone: '#a8843a', form: 'relief', pattern: { kind: 'scales', cell: 0.014 }, gloss: 0.6, cast: 'none' });
add({ id: 'spikesL', plane: 'fore', outline: [[0, 1], [0, 0.72], [0.03, 0.62], [0.05, 0.76], [0.08, 0.68], [0.1, 0.82], [0.14, 0.78], [0.17, 0.9], [0.21, 1]], tone: '#2a2030', form: 'relief', pattern: { kind: 'marks', cell: 0.03 }, edge: { kind: 'chip', amp: 0.01, cell: 0.02 } });
add({ id: 'spikesR', plane: 'fore', outline: [[1, 1], [1, 0.7], [0.97, 0.6], [0.95, 0.74], [0.92, 0.66], [0.9, 0.8], [0.86, 0.77], [0.83, 0.9], [0.79, 1]], tone: '#2a2030', form: 'relief', pattern: { kind: 'marks', cell: 0.03 }, edge: { kind: 'chip', amp: 0.01, cell: 0.02 } });
add({ id: 'chainA', plane: 'fore', outline: [[0.22, 0], [0.232, 0], [0.234, 0.16], [0.22, 0.16]], tone: '#4a3c48', form: 'relief', pattern: { kind: 'scales', cell: 0.012 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
add({ id: 'chainB', plane: 'fore', outline: [[0.77, 0], [0.782, 0], [0.784, 0.12], [0.77, 0.12]], tone: '#4a3c48', form: 'relief', pattern: { kind: 'scales', cell: 0.012 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
const red = '#ff5a3a';
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 150, elevation: 30, behind: false, color: '#9a7088', intensity: 1.2 },
    fill: { near: 0.16, far: 0.16 },
    haze: { color: '#24101a', from: 0.25, to: 0.6 },
    lamps: [
      { x: 0.115, y: 0.11, radius: 0.32, color: red, plane: 'mid', intensity: 1, fx: { flicker: 0 } },
      { x: 0.885, y: 0.11, radius: 0.32, color: red, plane: 'mid', intensity: 1, fx: { flicker: 1 } },
      { x: 0.5, y: 0.3, radius: 0.36, color: '#ffc060', plane: 'far', intensity: 0.9 },
      { x: 0.5, y: 0.4, radius: 0.3, color: '#ffb050', plane: 'mid', intensity: 0.45 },
      { x: 0.5, y: 0.85, radius: 0.6, color: red, plane: 'play', intensity: 0.45, fx: { pulse: 4, min: 0.7 } },
      { x: 0.5, y: 0.85, radius: 0.7, color: red, plane: 'play', intensity: 1, fx: { paletteOnly: true } },
      { x: 0.5, y: 0.85, radius: 0.8, color: red, plane: 'fore', fx: { paletteOnly: true } },
    ],
  },
  ambience: [
    { plane: 'mid', source: 'emitter', x: 0.115, y: 0.08, emit: 'motes', rate: 4, colors: ['#ff9060', '#ff4030'], drift: [1, -12], life: 2, alpha: 0.75 },
    { plane: 'mid', source: 'emitter', x: 0.885, y: 0.08, emit: 'motes', rate: 4, colors: ['#ff9060', '#ff4030'], drift: [-1, -12], life: 2, alpha: 0.75 },
    { plane: 'play', source: 'opening', x: 0.5, y: 0.86, w: 0.8, h: 0.14, emit: 'motes', rate: 6, colors: ['#ff7040', '#ffb060'], drift: [0, -8], life: 1.8, alpha: 0.7 },
  ],
  motion: [],
  regions: [
    { name: 'obsidian', box: [0.02, 0.1, 0.96, 0.5], shape: 'obsidian' },
    { name: 'board', box: [0.28, 0.09, 0.44, 0.42], shape: 'board' },
    { name: 'throne', box: [0.42, 0.24, 0.16, 0.34], shape: 'throne' },
    { name: 'pillarL', box: [0.085, 0.22, 0.06, 0.42], shape: 'pillarL' },
    { name: 'floor', box: [0.02, 0.67, 0.96, 0.05], shape: 'floor' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
