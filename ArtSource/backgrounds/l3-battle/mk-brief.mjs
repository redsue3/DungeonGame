import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
add({ id: 'void', plane: 'sky', box: [0, 0, 1, 0.66], tone: '#0b0912', form: 'flat' });
add({ id: 'vaultwall', plane: 'far', outline: [[0, 0.66], [0, 0.05], [0.2, 0.08], [0.35, 0.04], [0.5, 0.06], [0.65, 0.04], [0.8, 0.08], [1, 0.05], [1, 0.66]], tone: '#3c3550', form: { kind: 'round', of: 'cylinder', bands: 12, ridged: { along: 'u', period: 0.07, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.07 }, edge: { kind: 'chip', amp: 0.015, cell: 0.04 }, wear: 0.4 });
add({ id: 'doorframe', plane: 'far', box: [0.34, 0.08, 0.32, 0.56], kind: 'ellipse', tone: '#2c2638', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'courses', cell: 0.05 }, wear: 0.3 });
add({ id: 'door', plane: 'far', box: [0.365, 0.125, 0.27, 0.47], kind: 'ellipse', tone: '#7a6230', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'panels', cell: 0.07 }, gloss: 0.5, wear: 0.45 });
add({ id: 'seam', plane: 'far', outline: [[0.497, 0.13], [0.503, 0.13], [0.505, 0.36], [0.503, 0.59], [0.497, 0.59], [0.495, 0.36]], tone: '#ffd070', form: 'flat', role: 'light', emis: 110 });
add({ id: 'pillarL', plane: 'mid', box: [0.03, 0.04, 0.085, 0.64], tone: '#4a4260', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.06 }, wear: 0.35 });
add({ id: 'pillarR', plane: 'mid', box: [0.885, 0.04, 0.085, 0.64], tone: '#4a4260', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.06 }, wear: 0.35 });
add({ id: 'standL', plane: 'mid', outline: [[0.175, 0.66], [0.185, 0.46], [0.205, 0.46], [0.215, 0.66]], tone: '#3a3240', form: { kind: 'round', of: 'cylinder' }, gloss: 0.3 });
add({ id: 'bowlL', plane: 'mid', outline: [[0.155, 0.4], [0.235, 0.4], [0.222, 0.46], [0.168, 0.46]], tone: '#5a4a30', form: { kind: 'round', of: 'cylinder' }, gloss: 0.5 });
add({ id: 'fireL', plane: 'mid', outline: [[0.172, 0.4], [0.176, 0.37], [0.184, 0.35], [0.19, 0.325], [0.196, 0.345], [0.204, 0.33], [0.212, 0.36], [0.218, 0.4]], tone: '#c88cff', form: 'flat', role: 'light', emis: 115, moves: { op: 'warp', field: 'wind', amp: 0.012, period: 2 } });
add({ id: 'standR', plane: 'mid', outline: [[0.785, 0.66], [0.795, 0.46], [0.815, 0.46], [0.825, 0.66]], tone: '#3a3240', form: { kind: 'round', of: 'cylinder' }, gloss: 0.3 });
add({ id: 'bowlR', plane: 'mid', outline: [[0.765, 0.4], [0.845, 0.4], [0.832, 0.46], [0.778, 0.46]], tone: '#5a4a30', form: { kind: 'round', of: 'cylinder' }, gloss: 0.5 });
add({ id: 'fireR', plane: 'mid', outline: [[0.782, 0.4], [0.786, 0.37], [0.794, 0.35], [0.8, 0.325], [0.806, 0.345], [0.814, 0.33], [0.822, 0.36], [0.828, 0.4]], tone: '#c88cff', form: 'flat', role: 'light', emis: 115, moves: { op: 'warp', field: 'wind', amp: 0.012, period: 2 } });
add({ id: 'heapL', plane: 'mid', outline: [[0.1, 0.68], [0.13, 0.6], [0.2, 0.56], [0.27, 0.58], [0.33, 0.64], [0.35, 0.68]], tone: '#9a7a34', form: 'relief', pattern: { kind: 'scales', cell: 0.02 }, gloss: 0.6, wear: 0.2 });
add({ id: 'heapR', plane: 'mid', outline: [[0.64, 0.68], [0.67, 0.62], [0.73, 0.57], [0.8, 0.58], [0.86, 0.62], [0.9, 0.68]], tone: '#9a7a34', form: 'relief', pattern: { kind: 'scales', cell: 0.02 }, gloss: 0.6, wear: 0.2 });
add({ id: 'swordL', plane: 'mid', outline: [[0.262, 0.6], [0.268, 0.42], [0.272, 0.42], [0.278, 0.6]], tone: '#8a8aa0', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 });
add({ id: 'hiltL', plane: 'mid', box: [0.255, 0.41, 0.03, 0.012], tone: '#6a5228', form: 'flat' });
add({ id: 'shieldR', plane: 'mid', box: [0.68, 0.5, 0.05, 0.09], kind: 'ellipse', tone: '#4a3a5a', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'panels', cell: 0.03 }, gloss: 0.4, wear: 0.5 });
add({ id: 'floor', plane: 'play', box: [0, 0.66, 1, 0.34], tone: '#2e2838', form: { kind: 'plane', pitch: 55, horizon: 0.42 }, pattern: { kind: 'tiles', cell: 0.12 }, reflect: 0.35, gloss: 0.4, wear: 0.4 });
add({ id: 'coins', plane: 'play', outline: [[0.36, 0.8], [0.4, 0.77], [0.46, 0.78], [0.48, 0.81], [0.42, 0.82]], tone: '#a8843a', form: 'relief', pattern: { kind: 'scales', cell: 0.015 }, gloss: 0.6, cast: 'none' });
add({ id: 'archL', plane: 'fore', outline: [[0, 0], [0.3, 0], [0.22, 0.03], [0.14, 0.07], [0.08, 0.13], [0.04, 0.22], [0.02, 0.34], [0, 0.4]], tone: '#2a2234', form: 'relief', pattern: { kind: 'courses', cell: 0.05 } });
add({ id: 'archR', plane: 'fore', outline: [[1, 0], [0.7, 0], [0.78, 0.03], [0.86, 0.07], [0.92, 0.13], [0.96, 0.22], [0.98, 0.34], [1, 0.4]], tone: '#2a2234', form: 'relief', pattern: { kind: 'courses', cell: 0.05 } });
add({ id: 'chainL', plane: 'fore', outline: [[0.12, 0.06], [0.13, 0.06], [0.132, 0.3], [0.118, 0.3]], tone: '#4a4458', form: 'relief', pattern: { kind: 'scales', cell: 0.012 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
add({ id: 'pileFL', plane: 'fore', outline: [[0, 1], [0, 0.86], [0.06, 0.82], [0.14, 0.83], [0.22, 0.88], [0.27, 1]], tone: '#6a5430', form: 'relief', pattern: { kind: 'scales', cell: 0.025 } });
add({ id: 'brokenR', plane: 'fore', outline: [[1, 1], [0.8, 1], [0.82, 0.9], [0.85, 0.86], [0.88, 0.84], [0.92, 0.8], [0.95, 0.82], [0.98, 0.78], [1, 0.8]], tone: '#2e2838', form: 'relief', pattern: { kind: 'courses', cell: 0.04 }, edge: { kind: 'chip', amp: 0.015, cell: 0.03 } });
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 150, elevation: 30, behind: false, color: '#8a7cc0', intensity: 1.1 },
    fill: { near: 0.2, far: 0.26 },
    haze: { color: '#1e1830', from: 0.25, to: 0.6 },
    lamps: [
      { x: 0.195, y: 0.37, radius: 0.3, color: '#b070ff', plane: 'mid', intensity: 1, fx: { flicker: 0 } },
      { x: 0.805, y: 0.37, radius: 0.3, color: '#b070ff', plane: 'mid', intensity: 1, fx: { flicker: 1 } },
      { x: 0.5, y: 0.36, radius: 0.3, color: '#ffc060', plane: 'far', intensity: 0.9, fx: { pulse: 8, min: 0.7 } },
      { x: 0.195, y: 0.37, radius: 0.45, color: '#b070ff', plane: 'play', intensity: 0.6, fx: { flicker: 0 } },
      { x: 0.805, y: 0.37, radius: 0.45, color: '#b070ff', plane: 'play', intensity: 0.6, fx: { flicker: 1 } },
      { x: 0.5, y: 0.36, radius: 0.5, color: '#ffc060', plane: 'play', fx: { paletteOnly: true } },
      { x: 0.195, y: 0.37, radius: 0.5, color: '#b070ff', plane: 'fore', fx: { paletteOnly: true } },
      { x: 0.805, y: 0.37, radius: 0.5, color: '#b070ff', plane: 'fore', fx: { paletteOnly: true } },
    ],
    mirrors: [{ axis: 'y', line: 0.66, plane: 'play' }],
  },
  ambience: [
    { plane: 'mid', source: 'emitter', x: 0.195, y: 0.34, emit: 'motes', rate: 3, colors: ['#d8a8ff', '#a060ff'], drift: [1, -10], life: 2, alpha: 0.7 },
    { plane: 'mid', source: 'emitter', x: 0.805, y: 0.34, emit: 'motes', rate: 3, colors: ['#d8a8ff', '#a060ff'], drift: [-1, -10], life: 2, alpha: 0.7 },
    { plane: 'far', source: 'opening', x: 0.5, y: 0.34, w: 0.92, h: 0.5, emit: 'motes', rate: 10, colors: ['#e0c070', '#b09050'], drift: [1, -4], life: 7, alpha: 0.45 },
  ],
  motion: [],
  regions: [
    { name: 'vaultwall', box: [0.02, 0.1, 0.3, 0.5], shape: 'vaultwall' },
    { name: 'door', box: [0.38, 0.14, 0.24, 0.44], shape: 'door' },
    { name: 'heapL', box: [0.13, 0.57, 0.2, 0.1], shape: 'heapL' },
    { name: 'floor', box: [0.25, 0.7, 0.5, 0.28], shape: 'floor' },
    { name: 'pillarR', box: [0.89, 0.1, 0.075, 0.55], shape: 'pillarR' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
