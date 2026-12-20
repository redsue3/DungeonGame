// Top-down room brief for one dungeon layer (1, 2, 3): node mk-room.mjs <layer> > writes ./brief.json in the cwd
import fs from 'node:fs';
const L = +process.argv[2];
const T = {
  1: { door: '#0e0c12', wear: 0.15, pool: 0.45, floor: '#4c5870', rim: '#262a36', face: '#4a5266', key: '#b8c4e8', flame: '#ffa050', haze: '#141822' },
  2: { door: '#0c0806', wear: 0.1, pool: 0, floor: '#6a5636', rim: '#2a241c', face: '#5a4c38', key: '#d0c4a0', flame: '#ffa050', haze: '#18140e' },
  3: { door: '#0e0c12', wear: 0.12, pool: 0, floor: '#4a2e3e', rim: '#24161e', face: '#4e3446', key: '#c8b0d8', flame: '#c070ff', haze: '#180e16' },
}[L];
const sh = [];
const add = (o) => sh.push(o);
const r = (v) => +v.toFixed(4);
// walls: the top wall's face (mid), the wall tops round the room (fore), doors
add({ id: 'face', plane: 'mid', box: [0, 0.04, 1, 0.17], tone: T.face, form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.035 } });
add({ id: 'doorT', plane: 'mid', outline: [[0.46, 0.21], [0.46, 0.1], [0.47, 0.075], [0.485, 0.064], [0.5, 0.06], [0.515, 0.064], [0.53, 0.075], [0.54, 0.1], [0.54, 0.21]], tone: '#0e0c12', form: 'flat', unlit: true, cast: 'none' });
add({ id: 'archT', plane: 'mid', outline: [[0.445, 0.21], [0.445, 0.095], [0.46, 0.062], [0.48, 0.048], [0.5, 0.044], [0.52, 0.048], [0.54, 0.062], [0.555, 0.095], [0.555, 0.21], [0.54, 0.21], [0.54, 0.1], [0.53, 0.075], [0.515, 0.064], [0.5, 0.06], [0.485, 0.064], [0.47, 0.075], [0.46, 0.1], [0.46, 0.21]], tone: '#6a6878', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.02 } });
for (const [k, x] of [['A', 0.27], ['B', 0.73]]) {
  add({ id: 'brk' + k, plane: 'play', outline: [[x - 0.007, 0.13], [x + 0.007, 0.13], [x + 0.004, 0.17], [x - 0.004, 0.17]], tone: '#3a3640', form: { kind: 'round', of: 'cylinder' }, gloss: 0.4 });
  add({ id: 'fl' + k, plane: 'play', outline: [[x - 0.009, 0.132], [x - 0.007, 0.11], [x - 0.002, 0.098], [x, 0.082], [x + 0.004, 0.097], [x + 0.008, 0.11], [x + 0.009, 0.132]], tone: T.flame, form: 'flat', role: 'light', emis: 120, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.008, period: 2 } });
}
const rim = { plane: 'fore', tone: T.rim, form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.03, profile: 'round' } }, pattern: L === 1 ? { kind: 'courses', cell: 0.04 } : { kind: 'clumps', cell: 0.06 }, edge: { kind: 'chip', amp: 0.006, cell: 0.025 } };
add({ id: 'rimT', ...rim, box: [0, 0, 1, 0.045], form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.03, profile: 'round' } } });
add({ id: 'rimL1', ...rim, box: [0, 0, 0.045, 0.47] });
add({ id: 'rimL2', ...rim, box: [0, 0.66, 0.045, 0.34] });
add({ id: 'rimR1', ...rim, box: [0.955, 0, 0.045, 0.47] });
add({ id: 'rimR2', ...rim, box: [0.955, 0.66, 0.045, 0.34] });
add({ id: 'rimB1', ...rim, box: [0.045, 0.95, 0.41, 0.05], form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.03, profile: 'round' } } });
add({ id: 'rimB2', ...rim, box: [0.545, 0.95, 0.41, 0.05], form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.03, profile: 'round' } } });
// floor and the doorways cut through the side and bottom walls
const floorPat = { 1: { kind: 'tiles', cell: 0.065 }, 2: { kind: 'tiles', cell: 0.08 }, 3: { kind: 'tiles', cell: 0.07 } }[L];
add({ id: 'floor', plane: 'play', box: [0.03, 0.2, 0.94, 0.78], tone: T.floor, form: { kind: 'plane', ridged: { along: 'u', period: floorPat.cell, profile: 'round' } }, pattern: floorPat, wear: T.wear, gloss: L === 2 ? 0 : 0.2, cast: 'none' });
for (const [id, box] of [['doorL', [0, 0.47, 0.03, 0.19]], ['doorR', [0.97, 0.47, 0.03, 0.19]], ['doorB', [0.455, 0.96, 0.09, 0.04]]]) add({ id, plane: 'play', box, tone: T.door, form: 'flat', unlit: true, cast: 'none' });
const lamps = [
  { x: 0.27, y: 0.11, radius: 0.16, color: T.flame, plane: 'mid', intensity: 0.9, fx: { flicker: 0 } },
  { x: 0.73, y: 0.11, radius: 0.16, color: T.flame, plane: 'mid', intensity: 0.9, fx: { flicker: 1 } },
  { x: 0.27, y: 0.26, radius: 0.32, color: T.flame, plane: 'play', intensity: 0.45, fx: { pulse: 4, min: 0.8 } },
  { x: 0.73, y: 0.26, radius: 0.32, color: T.flame, plane: 'play', intensity: 0.45, fx: { pulse: 4, min: 0.8 } },
  { x: 0.5, y: 0.45, radius: 0.75, color: T.flame, plane: 'play', intensity: 1, fx: { paletteOnly: true } },
  { x: 0.5, y: 0.5, radius: 0.9, color: T.flame, plane: 'fore', fx: { paletteOnly: true } },
];
for (const [k, x] of (L === 2 ? [] : [['C', 0.055], ['D', 0.945]])) {
  add({ id: 'brk' + k, plane: 'play', box: [x - 0.007, 0.8, 0.014, 0.03], tone: '#3a3640', form: { kind: 'round', of: 'cylinder' }, gloss: 0.4 });
  add({ id: 'fl' + k, plane: 'play', outline: [[x - 0.009, 0.802], [x - 0.007, 0.78], [x - 0.002, 0.768], [x, 0.752], [x + 0.004, 0.767], [x + 0.008, 0.78], [x + 0.009, 0.802]], tone: T.flame, form: 'flat', role: 'light', emis: 120, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.008, period: 2 } });
  lamps.push({ x: x === 0.055 ? 0.08 : 0.92, y: 0.8, radius: 0.3, color: T.flame, plane: 'play', intensity: 0.45, fx: { pulse: 4, min: 0.8 } });
}
if (T.pool) lamps.push({ x: 0.5, y: 0.56, radius: 0.42, color: T.key, plane: 'play', intensity: T.pool, fx: { pulse: 8, min: 0.85 } });
const ambience = [
  { plane: 'mid', source: 'emitter', x: 0.27, y: 0.09, emit: 'motes', rate: 2, colors: [T.flame, '#ff7030'], drift: [1, -8], life: 1.2, alpha: 0.8 },
  { plane: 'mid', source: 'emitter', x: 0.73, y: 0.09, emit: 'motes', rate: 2, colors: [T.flame, '#ff7030'], drift: [-1, -8], life: 1.2, alpha: 0.8 },
  { plane: 'mid', source: 'opening', x: 0.5, y: 0.12, w: 0.9, h: 0.14, emit: 'dust', rate: 4, colors: [T.face, '#8a8478'], drift: [0, 6], life: 3, alpha: 0.6 },
  { plane: 'play', source: 'opening', x: 0.5, y: 0.6, w: 0.85, h: 0.7, emit: 'dust', rate: L === 1 ? 5 : 2, colors: ['#8a8478', '#a09888'], drift: [2, -1], life: 4, alpha: 0.45 },
];
// small helpers for props
const STONES = [[[0, 0.6], [0.2, 0.15], [0.6, 0], [1, 0.35], [0.9, 0.85], [0.45, 1], [0.1, 0.9]], [[0, 0.4], [0.35, 0], [0.8, 0.1], [1, 0.55], [0.7, 1], [0.2, 0.85]], [[0.1, 0.2], [0.55, 0], [1, 0.3], [0.85, 0.8], [0.5, 1], [0, 0.75]], [[0, 0.5], [0.15, 0.1], [0.5, 0.05], [0.75, 0], [1, 0.45], [0.8, 1], [0.3, 0.95]]];
let stoneN = 0;
const stone = (id, x, y, w, h, tone) => add({ id, plane: 'play', outline: (L === 1 ? STONES[0] : STONES[stoneN++ % 4]).map(([u, v]) => [x + w * u, y + h * v]).map(([a, b]) => [r(a), r(b)]), tone, form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.012, profile: 'step' } }, pattern: { kind: 'marks', cell: L === 1 ? 0.008 : 0.016 }, edge: { kind: 'chip', amp: 0.004, cell: 0.01 } });
const coin = (id, x, y) => add({ id, plane: 'play', box: [r(x), r(y), 0.01, 0.016], kind: 'ellipse', tone: '#d8a830', form: { kind: 'round', of: 'sphere' }, gloss: 0.8, cast: 'none' });
const bone = (id, pts) => add({ id, plane: 'play', outline: pts, tone: '#cfc6ac', form: { kind: 'round', of: 'cylinder' }, cast: 'none' });
if (L === 1) {
  for (const [k, [x, y, w, h]] of [[0.12, 0.3, 0.12, 0.09], [0.7, 0.74, 0.14, 0.1]].entries()) add({ id: 'pud' + k, plane: 'play', outline: [[x, y + h * 0.5], [x + w * 0.15, y + h * 0.1], [x + w * 0.5, y], [x + w * 0.85, y + h * 0.15], [x + w, y + h * 0.55], [x + w * 0.8, y + h * 0.95], [x + w * 0.4, y + h], [x + w * 0.1, y + h * 0.85]].map(([a, b]) => [r(a), r(b)]), tone: '#2e4058', form: { kind: 'plane', ridged: { along: 'u', period: 0.065, profile: 'round' } }, gloss: 0.85, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.002, period: 4 } });
  for (const [k, [x, y]] of [[0.05, 0.22], [0.9, 0.22], [0.05, 0.85], [0.6, 0.22]].entries()) add({ id: 'moss' + k, plane: 'play', outline: [[x, y], [x + 0.05, y - 0.005], [x + 0.07, y + 0.03], [x + 0.04, y + 0.07], [x + 0.01, y + 0.06]].map(([a, b]) => [r(a), r(b)]), tone: '#3c6a46', form: 'relief', pattern: { kind: 'clumps', cell: 0.012 }, cast: 'none' });
  for (const [k, [x, y, s]] of [[0.07, 0.62, 1], [0.1, 0.66, 0.7], [0.86, 0.36, 1], [0.89, 0.41, 0.8], [0.84, 0.86, 0.9]].entries()) stone('rub' + k, x, y, r(0.028 * s), r(0.045 * s), '#6a7084');
  add({ id: 'skull', plane: 'play', box: [0.33, 0.8, 0.022, 0.036], kind: 'ellipse', tone: '#d8d0b8', form: { kind: 'round', of: 'sphere' } });
  for (const [k, x] of [[0, 0.335], [1, 0.343]]) add({ id: 'eye' + k, plane: 'play', box: [x, 0.812, 0.005, 0.01], tone: '#1a1820', form: 'flat', unlit: true, cast: 'none' });
  const crack = (id, pts) => add({ id, plane: 'play', outline: pts, tone: '#1a2030', form: 'flat', unlit: true, cast: 'none' });
  crack('crA', [[0.22, 0.5], [0.27, 0.52], [0.3, 0.5], [0.34, 0.53], [0.34, 0.536], [0.3, 0.507], [0.27, 0.527], [0.22, 0.506]]);
  crack('crB', [[0.62, 0.68], [0.65, 0.7], [0.67, 0.69], [0.7, 0.72], [0.7, 0.726], [0.67, 0.697], [0.65, 0.707], [0.62, 0.686]]);
  add({ id: 'grate', plane: 'play', box: [0.475, 0.55, 0.05, 0.085], tone: '#24262e', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.008, profile: 'round' } }, gloss: 0.6, cast: 'none' });
  for (const [k, [x, y]] of [[0.2, 0.7], [0.215, 0.715], [0.6, 0.35], [0.8, 0.6]].entries()) coin('coin' + k, x, y);
  add({ id: 'webL', plane: 'play', outline: [[0.045, 0.045], [0.11, 0.045], [0.095, 0.075], [0.07, 0.115], [0.045, 0.14]], tone: '#9a9aaa', form: 'flat', pattern: { kind: 'streaks', cell: 0.006 }, moves: { op: 'warp', field: 'wind', amp: 0.007, period: 4 }, pin: 'top' });
  add({ id: 'webR', plane: 'play', outline: [[0.955, 0.045], [0.89, 0.045], [0.905, 0.075], [0.93, 0.11], [0.955, 0.13]], tone: '#9a9aaa', form: 'flat', pattern: { kind: 'streaks', cell: 0.006 } });
}
if (L === 2) {
  const ch = [[0.03, 0.5], [0.15, 0.48], [0.3, 0.515], [0.45, 0.49], [0.6, 0.52], [0.75, 0.495], [0.9, 0.51], [0.97, 0.5], [0.97, 0.63], [0.88, 0.64], [0.72, 0.615], [0.58, 0.645], [0.44, 0.62], [0.28, 0.645], [0.14, 0.62], [0.03, 0.63]];
  add({ id: 'water', plane: 'play', outline: ch, tone: '#2e4436', form: 'flat', pattern: { kind: 'streaks', cell: 0.04 }, gloss: 0.85, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.003, period: 4 } });
  add({ id: 'bridge', plane: 'play', outline: [[0.38, 0.47], [0.44, 0.47], [0.445, 0.66], [0.385, 0.66]], tone: '#7a5a36', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.03, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.02 } });
  for (const [k, [x, y]] of [[0.2, 0.46], [0.62, 0.46], [0.8, 0.62], [0.1, 0.62]].entries()) add({ id: 'reed' + k, plane: 'play', outline: [[x, y + 0.05], [x + 0.004, y], [x + 0.01, y + 0.03], [x + 0.016, y - 0.01], [x + 0.02, y + 0.03], [x + 0.028, y + 0.005], [x + 0.03, y + 0.05]].map(([a, b]) => [r(a), r(b)]), tone: '#4a6a3a', form: 'relief', moves: { op: 'warp', field: 'wind', amp: 0.004, period: 4 }, pin: 'bottom' });
  add({ id: 'pole', plane: 'play', box: [0.11, 0.22, 0.008, 0.16], tone: '#5a4028', form: { kind: 'round', of: 'cylinder' } });
  add({ id: 'flag', plane: 'play', outline: [[0.118, 0.23], [0.17, 0.24], [0.16, 0.27], [0.172, 0.3], [0.118, 0.29]], tone: '#8a2a22', form: { kind: 'plane', ridged: { along: 'u', period: 0.014, profile: 'round' } }, pattern: { kind: 'streaks', cell: 0.008 }, moves: { op: 'warp', field: 'wind', amp: 0.004, period: 4 }, pin: 'left' });
  add({ id: 'totemskull', plane: 'play', box: [0.106, 0.2, 0.018, 0.03], kind: 'ellipse', tone: '#d8d0b8', form: { kind: 'round', of: 'sphere' } });
  add({ id: 'ash', plane: 'play', box: [0.15, 0.78, 0.08, 0.11], kind: 'ellipse', tone: '#2a2420', form: 'flat', pattern: { kind: 'clumps', cell: 0.03 }, cast: 'none' });
  for (let i = 0; i < 7; i++) { const an = (i / 7) * Math.PI * 2 + 0.3; const sz = 0.85 + 0.3 * ((i * 37) % 7) / 7; stone('rs' + i, 0.19 + Math.cos(an) * 0.05 - 0.011, 0.835 + Math.sin(an) * 0.075 - 0.018, r(0.022 * sz), r(0.036 * sz), i % 2 ? '#6a625a' : '#5e564e'); }
  add({ id: 'logA', plane: 'play', outline: [[0.165, 0.85], [0.21, 0.88], [0.206, 0.892], [0.161, 0.862]], tone: '#4a3420', form: { kind: 'round', of: 'cylinder' }, cast: 'none' });
  add({ id: 'logB', plane: 'play', outline: [[0.215, 0.85], [0.17, 0.88], [0.174, 0.892], [0.219, 0.862]], tone: '#4a3420', form: { kind: 'round', of: 'cylinder' }, cast: 'none' });
  add({ id: 'fire', plane: 'play', outline: [[0.167, 0.865], [0.168, 0.835], [0.175, 0.845], [0.178, 0.805], [0.185, 0.825], [0.19, 0.775], [0.196, 0.818], [0.202, 0.795], [0.207, 0.838], [0.212, 0.82], [0.213, 0.865]], tone: '#ffa050', form: 'relief', role: 'light', emis: 120, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.008, period: 2 } });
  lamps.push({ x: 0.19, y: 0.83, radius: 0.3, color: '#ffa050', plane: 'play', intensity: 0.6, fx: { flicker: 2 } });
  ambience.push({ plane: 'play', source: 'emitter', x: 0.19, y: 0.8, emit: 'motes', rate: 2, colors: ['#ffb060', '#ff7030'], drift: [1, -10], life: 1.5, alpha: 0.8 });
  for (const [k, [x, y]] of [[0.78, 0.76], [0.86, 0.78]].entries()) add({ id: 'crate' + k, plane: 'play', box: [x, y, 0.07, 0.12], tone: '#6a4a2c', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.014, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.03 } });
  for (const [k, [x, y, s]] of [[0.06, 0.25, 1], [0.92, 0.3, 0.9], [0.55, 0.75, 0.7], [0.92, 0.88, 0.8]].entries()) stone('rub' + k, x, y, r(0.03 * s), r(0.048 * s), '#5e5448');
  bone('boneA', [[0.6, 0.3], [0.65, 0.29], [0.652, 0.298], [0.602, 0.31]]);
  bone('boneB', [[0.63, 0.32], [0.66, 0.34], [0.656, 0.347], [0.626, 0.327]]);
  for (const [k, [x, y]] of [[0.3, 0.33], [0.7, 0.85], [0.5, 0.78]].entries()) coin('coin' + k, x, y);
}
if (L === 3) {
  const vein = (id, pts) => add({ id, plane: 'play', outline: pts, tone: '#ff4a6a', form: 'flat', role: 'accent', emis: 100, unlit: true, cast: 'none' });
  vein('veinA', [[0.1, 0.4], [0.2, 0.44], [0.3, 0.42], [0.3, 0.428], [0.2, 0.448], [0.1, 0.408]]);
  vein('veinB', [[0.68, 0.8], [0.78, 0.74], [0.9, 0.76], [0.9, 0.768], [0.78, 0.748], [0.68, 0.808]]);
  vein('veinC', [[0.62, 0.3], [0.7, 0.36], [0.74, 0.34], [0.742, 0.348], [0.7, 0.368], [0.62, 0.308]]);
  for (const [x, y] of [[0.2, 0.43], [0.79, 0.77], [0.68, 0.34]]) lamps.push({ x, y, radius: 0.16, color: '#ff4a6a', plane: 'play', intensity: 1, fx: { paletteOnly: true } });
  const cx = 0.5, cy = 0.6;
  const ring = []; const N = 28; for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2; ring.push([r(cx + Math.cos(t) * 0.16), r(cy + Math.sin(t) * 0.205)]); } for (let i = N; i >= 0; i--) { const t = (i / N) * Math.PI * 2; ring.push([r(cx + Math.cos(t) * 0.152), r(cy + Math.sin(t) * 0.193)]); }
  add({ id: 'ring', plane: 'play', outline: ring, tone: '#9a50d0', form: 'flat', role: 'accent', emis: 94, unlit: true, cast: 'none' });
  const G = [[[0, -1], [0.35, 0], [0, 1], [-0.35, 0]], [[-0.4, -1], [0.4, -1], [0.1, 0], [0.4, 1], [-0.4, 1], [-0.1, 0]], [[-0.15, -1], [0.15, -1], [0.15, -0.2], [0.5, 0.3], [0.3, 0.5], [0, 0.1], [-0.3, 0.5], [-0.5, 0.3], [-0.15, -0.2]], [[-0.5, -0.15], [-0.15, -0.15], [-0.15, -1], [0.15, -1], [0.15, -0.15], [0.5, -0.15], [0.5, 0.15], [0.15, 0.15], [0.15, 1], [-0.15, 1], [-0.15, 0.15], [-0.5, 0.15]]];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const x = cx + Math.cos(a) * 0.125, y = cy + Math.sin(a) * 0.16; add({ id: 'rune' + i, plane: 'play', outline: G[i % 4].map(([u, v]) => [r(x + u * 0.011), r(y + v * 0.02)]), tone: '#c070ff', form: 'flat', role: 'accent', emis: 100, unlit: true, cast: 'none' }); }
  lamps.push({ x: cx, y: cy, radius: 0.32, color: '#c070ff', plane: 'play', intensity: 0.3, fx: { pulse: 8, min: 0.6 } });
  for (const [k, [x, y]] of [[0.1, 0.27], [0.86, 0.27], [0.1, 0.84], [0.86, 0.84]].entries()) {
    const bw = [0.045, 0.05, 0.042, 0.048][k], bh = [0.06, 0.066, 0.056, 0.062][k];
    add({ id: 'bowl' + k, plane: 'play', box: [x, y, bw, bh], kind: 'ellipse', tone: '#3a3040', form: { kind: 'round', of: 'sphere' }, gloss: 0.5, cast: 'none' });
    add({ id: 'cf' + k, plane: 'play', outline: [[0.006, 0.035], [0.01, 0.01], [0.018, -0.01], [0.022, -0.03], [0.028, -0.008], [0.036, 0.01], [0.04, 0.035]].map(([a, b]) => [r(x + (k % 2 ? 0.046 - a : a)), r(y + b * [1, 1.15, 0.9, 1.25][k])]), tone: '#c070ff', form: 'flat', role: 'light', emis: 120, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.008, period: 2 } });
    lamps.push({ x: r(x + 0.022), y: r(y + 0.02), radius: 0.22, color: '#c070ff', plane: 'play', intensity: 0.35, fx: { flicker: k } });
  }
  ambience.push({ plane: 'play', source: 'opening', x: cx, y: cy, w: 0.3, h: 0.35, emit: 'motes', rate: 4, colors: ['#d8a0ff', '#a060ff'], drift: [0, -6], life: 2.5, alpha: 0.75 });
  for (const [k, [x, y]] of [[0.17, 0.62], [0.8, 0.45]].entries()) { bone('bA' + k, [[x, y], [x + 0.028, y - 0.016], [x + 0.031, y - 0.01], [x + 0.003, y + 0.006]]); bone('bB' + k, [[x + 0.004, y - 0.022], [x + 0.03, y + 0.006], [x + 0.026, y + 0.011], [x, y - 0.017]]); bone('bC' + k, [[x + 0.02, y + 0.012], [x + 0.045, y + 0.016], [x + 0.044, y + 0.023], [x + 0.019, y + 0.019]]); add({ id: 'sk' + k, plane: 'play', box: [x + 0.03, y - 0.045, 0.02, 0.032], kind: 'ellipse', tone: '#d8d0b8', form: { kind: 'round', of: 'sphere' } }); for (const [j, ex] of [[0, x + 0.034], [1, x + 0.042]]) add({ id: 'se' + k + j, plane: 'play', box: [r(ex), r(y - 0.033), 0.004, 0.009], tone: '#1a1820', form: 'flat', unlit: true, cast: 'none' }); }
  for (const [k, x] of [[0, 0.38], [1, 0.62]]) add({ id: 'chain' + k, plane: 'play', box: [x, 0.045, 0.006, 0.12], tone: '#7a7480', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.012, profile: 'round' } }, gloss: 0.6, moves: { op: 'warp', field: 'wind', amp: 0.003, period: 4 }, pin: 'top' });
  for (const [k, [x, y]] of [[0.3, 0.8], [0.315, 0.815], [0.72, 0.28], [0.4, 0.3]].entries()) coin('coin' + k, x, y);
}
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 135, elevation: 55, behind: false, color: T.key, intensity: L === 3 ? 0.85 : 1.0 },
    fill: { near: 0.14, far: 0.1 },
    haze: { color: T.haze, from: 0.8, to: 0.95 },
    lamps,
  },
  ambience,
  motion: [],
  regions: [
    { name: 'floor', box: [0.2, 0.3, 0.6, 0.15], shape: 'floor' },
    { name: 'face', box: [0.05, 0.06, 0.9, 0.12], shape: 'face' },
    { name: 'rimL', box: [0, 0.1, 0.045, 0.35], shape: 'rimL1' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
