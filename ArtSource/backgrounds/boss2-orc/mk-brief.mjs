import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
add({ id: 'smoke', plane: 'sky', box: [0, 0, 1, 0.66], tone: '#140e0c', form: 'flat', pattern: { kind: 'clumps', cell: 0.08 } });
add({ id: 'hallwall', plane: 'far', outline: [[0, 0.66], [0, 0.08], [0.18, 0.06], [0.34, 0.09], [0.5, 0.05], [0.66, 0.09], [0.82, 0.06], [1, 0.08], [1, 0.66]], tone: '#4a3c34', form: { kind: 'round', of: 'cylinder', bands: 12, ridged: { along: 'u', period: 0.09, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.09 }, edge: { kind: 'chip', amp: 0.015, cell: 0.04 }, wear: 0.5 });
add({ id: 'beamL', plane: 'far', box: [0.24, 0.06, 0.035, 0.6], tone: '#5a3a24', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'grain', cell: 0.03 }, wear: 0.4 });
add({ id: 'beamR', plane: 'far', box: [0.725, 0.06, 0.035, 0.6], tone: '#5a3a24', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'grain', cell: 0.03 }, wear: 0.4 });
add({ id: 'crossbeam', plane: 'far', box: [0.2, 0.1, 0.6, 0.04], tone: '#5a3a24', form: { kind: 'plane', pitch: -20, ridged: { along: 'u', period: 0.04, profile: 'round' } }, pattern: { kind: 'grain', cell: 0.03 }, wear: 0.4 });
add({ id: 'skulltrophy', plane: 'far', outline: [[0.44, 0.2], [0.4, 0.15], [0.385, 0.16], [0.41, 0.21], [0.455, 0.25], [0.47, 0.3], [0.5, 0.32], [0.53, 0.3], [0.545, 0.25], [0.59, 0.21], [0.615, 0.16], [0.6, 0.15], [0.56, 0.2], [0.5, 0.19]], tone: '#c8bc9c', form: 'relief', pattern: { kind: 'marks', cell: 0.02 }, wear: 0.4 });
add({ id: 'bannerL', plane: 'mid', outline: [[0.07, 0.06], [0.19, 0.06], [0.185, 0.4], [0.16, 0.47], [0.13, 0.41], [0.1, 0.48], [0.075, 0.4]], tone: '#7a2018', form: 'flat', pattern: { kind: 'weave', cell: 0.02 }, moves: { op: 'warp', field: 'wind', amp: 0.01, period: 4 }, pin: 'top' });
add({ id: 'bannerR', plane: 'mid', outline: [[0.81, 0.06], [0.93, 0.06], [0.925, 0.4], [0.9, 0.48], [0.87, 0.41], [0.84, 0.47], [0.815, 0.4]], tone: '#7a2018', form: 'flat', pattern: { kind: 'weave', cell: 0.02 }, moves: { op: 'warp', field: 'wind', amp: 0.01, period: 4 }, pin: 'top' });
add({ id: 'markL', plane: 'mid', box: [0.11, 0.16, 0.04, 0.07], kind: 'ellipse', tone: '#1a1210', form: 'flat', moves: { op: 'warp', field: 'wind', amp: 0.01, period: 4 }, pin: 'top' });
add({ id: 'markR', plane: 'mid', box: [0.85, 0.16, 0.04, 0.07], kind: 'ellipse', tone: '#1a1210', form: 'flat', moves: { op: 'warp', field: 'wind', amp: 0.01, period: 4 }, pin: 'top' });
add({ id: 'dais', plane: 'mid', outline: [[0.34, 0.66], [0.36, 0.6], [0.4, 0.58], [0.6, 0.58], [0.64, 0.6], [0.66, 0.66]], tone: '#54463c', form: { kind: 'plane', pitch: 30, ridged: { along: 'u', period: 0.025, profile: 'step' } }, pattern: { kind: 'courses', cell: 0.04 }, wear: 0.5 });
add({ id: 'throne', plane: 'mid', outline: [[0.43, 0.58], [0.43, 0.42], [0.42, 0.34], [0.44, 0.36], [0.45, 0.3], [0.47, 0.33], [0.5, 0.27], [0.53, 0.33], [0.55, 0.3], [0.56, 0.36], [0.58, 0.34], [0.57, 0.42], [0.57, 0.58]], tone: '#4a3020', form: 'relief', pattern: { kind: 'grain', cell: 0.025 }, wear: 0.5 });
add({ id: 'fur', plane: 'mid', outline: [[0.44, 0.58], [0.45, 0.47], [0.5, 0.45], [0.55, 0.47], [0.56, 0.58]], tone: '#6a5a48', form: 'relief', pattern: { kind: 'streaks', cell: 0.012 } });
add({ id: 'tripodL', plane: 'mid', outline: [[0.25, 0.66], [0.285, 0.44], [0.295, 0.44], [0.33, 0.66], [0.32, 0.66], [0.29, 0.5], [0.26, 0.66]], tone: '#3a3230', form: { kind: 'round', of: 'cylinder' }, gloss: 0.3 });
add({ id: 'bowlL', plane: 'mid', outline: [[0.25, 0.39], [0.33, 0.39], [0.32, 0.44], [0.26, 0.44]], tone: '#4a3a30', form: { kind: 'round', of: 'cylinder' }, gloss: 0.4 });
add({ id: 'fireL', plane: 'mid', outline: [[0.262, 0.39], [0.266, 0.36], [0.275, 0.335], [0.282, 0.31], [0.29, 0.33], [0.297, 0.3], [0.305, 0.33], [0.314, 0.355], [0.318, 0.39]], tone: '#ffa040', form: 'flat', role: 'light', emis: 118, moves: { op: 'warp', field: 'wind', amp: 0.014, period: 2 } });
add({ id: 'tripodR', plane: 'mid', outline: [[0.67, 0.66], [0.705, 0.44], [0.715, 0.44], [0.75, 0.66], [0.74, 0.66], [0.71, 0.5], [0.68, 0.66]], tone: '#3a3230', form: { kind: 'round', of: 'cylinder' }, gloss: 0.3 });
add({ id: 'bowlR', plane: 'mid', outline: [[0.67, 0.39], [0.75, 0.39], [0.74, 0.44], [0.68, 0.44]], tone: '#4a3a30', form: { kind: 'round', of: 'cylinder' }, gloss: 0.4 });
add({ id: 'fireR', plane: 'mid', outline: [[0.682, 0.39], [0.686, 0.36], [0.695, 0.335], [0.702, 0.31], [0.71, 0.33], [0.717, 0.3], [0.725, 0.33], [0.734, 0.355], [0.738, 0.39]], tone: '#ffa040', form: 'flat', role: 'light', emis: 118, moves: { op: 'warp', field: 'wind', amp: 0.014, period: 2 } });
add({ id: 'drumL', plane: 'mid', box: [0.1, 0.54, 0.1, 0.12], tone: '#6a4428', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.025, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.025 }, wear: 0.4 });
add({ id: 'drumtopL', plane: 'mid', box: [0.1, 0.525, 0.1, 0.035], kind: 'ellipse', tone: '#b09a78', form: { kind: 'plane', pitch: 70 } });
add({ id: 'drumR', plane: 'mid', box: [0.8, 0.56, 0.08, 0.1], tone: '#6a4428', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.025, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.025 }, wear: 0.4 });
add({ id: 'drumtopR', plane: 'mid', box: [0.8, 0.548, 0.08, 0.028], kind: 'ellipse', tone: '#b09a78', form: { kind: 'plane', pitch: 70 } });
add({ id: 'floor', plane: 'play', box: [0, 0.66, 1, 0.34], tone: '#4a3a30', form: { kind: 'plane', pitch: 50, horizon: 0.42 }, pattern: { kind: 'cells', cell: 0.12 }, wear: 0.6 });
add({ id: 'rug', plane: 'play', outline: [[0.36, 0.7], [0.64, 0.7], [0.7, 0.86], [0.3, 0.86]], tone: '#6a5642', form: { kind: 'plane', pitch: 50 }, pattern: { kind: 'streaks', cell: 0.015 }, edge: { kind: 'chip', amp: 0.012, cell: 0.025 }, cast: 'none' });
add({ id: 'bones', plane: 'play', outline: [[0.16, 0.8], [0.2, 0.785], [0.23, 0.79], [0.22, 0.805], [0.18, 0.81]], tone: '#b8ac90', form: 'relief', pattern: { kind: 'marks', cell: 0.01 }, cast: 'none' });
add({ id: 'axe', plane: 'play', outline: [[0.79, 0.84], [0.84, 0.77], [0.845, 0.775], [0.8, 0.845]], tone: '#5a3a24', form: { kind: 'round', of: 'cylinder' }, cast: 'none' });
add({ id: 'axehead', plane: 'play', outline: [[0.83, 0.765], [0.86, 0.75], [0.865, 0.775], [0.845, 0.785]], tone: '#7a7a84', form: 'flat', gloss: 0.6, cast: 'none' });
add({ id: 'chains', plane: 'fore', outline: [[0.3, 0], [0.31, 0], [0.312, 0.12], [0.298, 0.12]], tone: '#4a4040', form: 'relief', pattern: { kind: 'scales', cell: 0.012 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
add({ id: 'chains2', plane: 'fore', outline: [[0.69, 0], [0.7, 0], [0.702, 0.09], [0.688, 0.09]], tone: '#4a4040', form: 'relief', pattern: { kind: 'scales', cell: 0.012 }, moves: { op: 'warp', field: 'wind', amp: 0.006, period: 4 }, pin: 'top' });
add({ id: 'stakesL', plane: 'fore', outline: [[0, 1], [0, 0.78], [0.02, 0.7], [0.04, 0.8], [0.06, 0.74], [0.08, 0.84], [0.11, 0.8], [0.14, 0.9], [0.17, 0.88], [0.2, 1]], tone: '#3a281c', form: 'relief', pattern: { kind: 'grain', cell: 0.02 } });
add({ id: 'stakesR', plane: 'fore', outline: [[1, 1], [1, 0.76], [0.98, 0.69], [0.96, 0.79], [0.94, 0.73], [0.92, 0.83], [0.89, 0.79], [0.86, 0.9], [0.83, 0.88], [0.8, 1]], tone: '#3a281c', form: 'relief', pattern: { kind: 'grain', cell: 0.02 } });
const fire = '#ff9a40';
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 150, elevation: 30, behind: false, color: '#a08070', intensity: 1.1 },
    fill: { near: 0.18, far: 0.2 },
    haze: { color: '#2a1a14', from: 0.25, to: 0.6 },
    lamps: [
      { x: 0.29, y: 0.36, radius: 0.32, color: fire, plane: 'mid', intensity: 1, fx: { flicker: 0 } },
      { x: 0.71, y: 0.36, radius: 0.32, color: fire, plane: 'mid', intensity: 1, fx: { flicker: 1 } },
      { x: 0.29, y: 0.36, radius: 0.35, color: '#d07a3a', plane: 'far', intensity: 0.9 },
      { x: 0.71, y: 0.36, radius: 0.35, color: '#d07a3a', plane: 'far', intensity: 0.9 },
      { x: 0.29, y: 0.36, radius: 0.5, color: fire, plane: 'play', fx: { paletteOnly: true } },
      { x: 0.71, y: 0.36, radius: 0.5, color: fire, plane: 'play', fx: { paletteOnly: true } },
      { x: 0.29, y: 0.36, radius: 0.6, color: fire, plane: 'fore', fx: { paletteOnly: true } },
      { x: 0.71, y: 0.36, radius: 0.6, color: fire, plane: 'fore', fx: { paletteOnly: true } },
    ],
  },
  ambience: [
    { plane: 'mid', source: 'emitter', x: 0.29, y: 0.32, emit: 'motes', rate: 4, colors: ['#ffc060', '#ff8a30'], drift: [1, -12], life: 2, alpha: 0.75 },
    { plane: 'mid', source: 'emitter', x: 0.71, y: 0.32, emit: 'motes', rate: 4, colors: ['#ffc060', '#ff8a30'], drift: [-1, -12], life: 2, alpha: 0.75 },
    { plane: 'far', source: 'opening', x: 0.5, y: 0.12, w: 0.9, h: 0.1, emit: 'dust', rate: 5, colors: ['#3a2a24', '#4a3630'], drift: [5, -1], life: 6, alpha: 0.35 },
  ],
  motion: [],
  regions: [
    { name: 'hallwall', box: [0.02, 0.15, 0.96, 0.45], shape: 'hallwall' },
    { name: 'throne', box: [0.43, 0.3, 0.14, 0.28], shape: 'throne' },
    { name: 'bannerL', box: [0.08, 0.07, 0.1, 0.32], shape: 'bannerL' },
    { name: 'drumL', box: [0.1, 0.55, 0.1, 0.1], shape: 'drumL' },
    { name: 'floor', box: [0.02, 0.66, 0.96, 0.04], shape: 'floor' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
