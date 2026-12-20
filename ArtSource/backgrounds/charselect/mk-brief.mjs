import fs from 'node:fs';
const sh = [];
const add = (o) => sh.push(o);
const r = (v) => +v.toFixed(4);
const P = (pts, c) => pts.map(([x, y]) => [r(c + x), r(y)]);
add({ id: 'void', plane: 'sky', box: [0, 0, 1, 0.1], tone: '#141220', form: 'flat', pattern: { kind: 'clumps', cell: 0.06 } });
add({ id: 'backwall', plane: 'far', outline: [[0, 0.7], [0, 0.04], [0.25, 0.07], [0.5, 0.03], [0.75, 0.07], [1, 0.04], [1, 0.7]], tone: '#4e4a58', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'courses', cell: 0.07 }, edge: { kind: 'chip', amp: 0.012, cell: 0.04 }, wear: 0.1 });
const st = [
  { k: 'W', c: 0.17, col: '#a83a30' },
  { k: 'R', c: 0.39, col: '#2f6a46' },
  { k: 'M', c: 0.61, col: '#5e46a0' },
  { k: 'P', c: 0.83, col: '#c8bc98' },
];
for (const { k, c, col } of st) {
  add({ id: 'rod' + k, plane: 'mid', box: [r(c - 0.065), 0.07, 0.13, 0.014], tone: '#6a5434', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'boards', cell: 0.02 } });
  add({ id: 'ban' + k, plane: 'mid', outline: P([[-0.05, 0.08], [0.05, 0.08], [0.05, 0.34], [0.02, 0.37], [0, 0.4], [-0.02, 0.37], [-0.05, 0.34]], c), tone: col, form: { kind: 'plane', ridged: { along: 'v', period: 0.016, profile: 'round' } }, pattern: { kind: 'streaks', cell: 0.01 }, wear: 0.1, moves: { op: 'warp', field: 'wind', amp: 0.005, period: 4 }, pin: 'top' });
}
const em = { tone: '#e8cc78', form: 'relief', gloss: 0.6 };
add({ id: 'emW', plane: 'mid', outline: P([[-0.005, 0.15], [0, 0.13], [0.005, 0.15], [0.005, 0.25], [0.02, 0.25], [0.02, 0.267], [0.005, 0.267], [0.005, 0.3], [-0.005, 0.3], [-0.005, 0.267], [-0.02, 0.267], [-0.02, 0.25], [-0.005, 0.25]], 0.17), ...em, moves: { op: 'warp', field: 'wind', amp: 0.005, period: 4 }, pin: 'top' });
add({ id: 'emR1', plane: 'mid', outline: P([[-0.03, 0.15], [-0.021, 0.145], [0.03, 0.29], [0.021, 0.297]], 0.39), ...em, moves: { op: 'warp', field: 'wind', amp: 0.005, period: 4 }, pin: 'top' });
add({ id: 'emR2', plane: 'mid', outline: P([[0.03, 0.15], [0.021, 0.145], [-0.03, 0.29], [-0.021, 0.297]], 0.39), ...em, moves: { op: 'warp', field: 'wind', amp: 0.005, period: 4 }, pin: 'top' });
add({ id: 'emM', plane: 'mid', outline: P([[0, 0.14], [0.026, 0.22], [0, 0.3], [-0.026, 0.22]], 0.61), ...em, moves: { op: 'warp', field: 'wind', amp: 0.005, period: 4 }, pin: 'top' });
add({ id: 'emP', plane: 'mid', box: [0.808, 0.18, 0.044, 0.078], kind: 'ellipse', ...em, tone: '#d8a030', moves: { op: 'warp', field: 'wind', amp: 0.005, period: 4 }, pin: 'top' });
const metal = { tone: '#9aa0b4', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 };
const wood = { tone: '#6a5434', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'boards', cell: 0.02 } };
// warrior: greatsword and round shield
add({ id: 'gswordW', plane: 'mid', outline: P([[-0.007, 0.62], [-0.007, 0.47], [0, 0.44], [0.007, 0.47], [0.007, 0.62]], 0.15), ...metal });
add({ id: 'gguardW', plane: 'mid', box: [0.128, 0.62, 0.044, 0.016], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 });
add({ id: 'ghiltW', plane: 'mid', box: [0.146, 0.636, 0.008, 0.04], ...wood });
add({ id: 'shieldW', plane: 'mid', box: [0.165, 0.47, 0.06, 0.11], kind: 'ellipse', tone: '#7a5a3c', form: { kind: 'round', of: 'sphere' }, pattern: { kind: 'boards', cell: 0.016 } });
add({ id: 'bossW', plane: 'mid', box: [0.188, 0.512, 0.014, 0.026], kind: 'ellipse', ...metal });
// rogue: crossed daggers and a hooded cloak
add({ id: 'cloakR', plane: 'mid', outline: P([[-0.022, 0.46], [0, 0.44], [0.022, 0.46], [0.03, 0.52], [0.042, 0.66], [0.015, 0.65], [0, 0.665], [-0.015, 0.65], [-0.042, 0.66], [-0.03, 0.52]], 0.39), tone: '#2a4434', form: { kind: 'plane', ridged: { along: 'v', period: 0.014, profile: 'round' } }, pattern: { kind: 'streaks', cell: 0.01 }, moves: { op: 'warp', field: 'wind', amp: 0.004, period: 4 }, pin: 'top' });
add({ id: 'peg', plane: 'mid', box: [0.386, 0.43, 0.008, 0.016], ...wood });
add({ id: 'dagR1', plane: 'mid', outline: [[0.335, 0.5], [0.341, 0.494], [0.36, 0.6], [0.354, 0.604]], ...metal });
add({ id: 'dagR2', plane: 'mid', outline: [[0.445, 0.5], [0.439, 0.494], [0.42, 0.6], [0.426, 0.604]], ...metal });
// mage: staff with crystal and books
add({ id: 'staffM', plane: 'mid', box: [0.597, 0.42, 0.008, 0.25], ...wood });
add({ id: 'crystM', plane: 'mid', outline: [[0.601, 0.36], [0.614, 0.392], [0.601, 0.425], [0.588, 0.392]], tone: '#c8a0ff', form: 'flat', role: 'light', emis: 112, cast: 'none' });
add({ id: 'booksM', plane: 'mid', box: [0.62, 0.6, 0.05, 0.065], tone: '#5a3a6a', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.016, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.012 } });
add({ id: 'scrollM', plane: 'mid', box: [0.625, 0.57, 0.04, 0.026], tone: '#d8c8a0', form: { kind: 'round', of: 'cylinder' } });
// paladin: kite shield with a gold cross, and a mace
add({ id: 'shieldP', plane: 'mid', outline: P([[-0.036, 0.45], [0.036, 0.45], [0.036, 0.55], [0.015, 0.61], [0, 0.64], [-0.015, 0.61], [-0.036, 0.55]], 0.81), tone: '#c8c0a8', form: { kind: 'round', of: 'cylinder' }, gloss: 0.5 });
add({ id: 'crossP1', plane: 'mid', box: [0.805, 0.465, 0.01, 0.14], tone: '#c8a040', form: 'relief', gloss: 0.7 });
add({ id: 'crossP2', plane: 'mid', box: [0.786, 0.5, 0.048, 0.018], tone: '#c8a040', form: 'relief', gloss: 0.7 });
add({ id: 'maceP', plane: 'mid', box: [0.862, 0.47, 0.007, 0.19], ...wood });
add({ id: 'maceH', plane: 'mid', box: [0.855, 0.44, 0.021, 0.04], kind: 'ellipse', ...metal });
// sconces between the stations
const sconce = (k, x) => {
  add({ id: 'brk' + k, plane: 'mid', outline: [[x - 0.008, 0.36], [x + 0.008, 0.36], [x + 0.005, 0.42], [x - 0.005, 0.42]], tone: '#4a4650', form: { kind: 'round', of: 'cylinder' }, gloss: 0.4 });
  add({ id: 'fl' + k, plane: 'mid', outline: [[x - 0.01, 0.362], [x - 0.008, 0.335], [x - 0.003, 0.32], [x, 0.3], [x + 0.004, 0.318], [x + 0.008, 0.332], [x + 0.01, 0.362]], tone: '#ffa050', form: 'flat', role: 'light', emis: 120, cast: 'none', moves: { op: 'warp', field: 'wind', amp: 0.008, period: 2 } });
};
sconce('A', 0.28); sconce('B', 0.5); sconce('C', 0.72);
// floor, rug
add({ id: 'floor', plane: 'play', box: [0, 0.68, 1, 0.32], tone: '#5a4636', form: { kind: 'plane', pitch: 55, horizon: 0.42, ridged: { along: 'u', period: 0.06, profile: 'round' } }, pattern: { kind: 'boards', cell: 0.06 }, gloss: 0.2, wear: 0.1, cast: 'none' });
add({ id: 'rug', plane: 'play', box: [0.4, 0.78, 0.2, 0.1], kind: 'ellipse', tone: '#8a2a30', form: { kind: 'plane', pitch: 55 }, pattern: { kind: 'tiles', cell: 0.02 }, cast: 'none' });
// fore: columns, a barrel of spears, a chest
for (const [k, x] of [['L', 0], ['R', 0.93]]) {
  add({ id: 'col' + k, plane: 'fore', box: [x, 0, 0.07, 1], tone: '#5a5666', form: { kind: 'round', of: 'cylinder', ridged: { along: 'v', period: 0.018, profile: 'round' } }, pattern: { kind: 'courses', cell: 0.08 }, wear: 0.1 });
}
add({ id: 'spear1', plane: 'fore', outline: [[0.1, 0.84], [0.1, 0.58], [0.104, 0.55], [0.108, 0.58], [0.108, 0.84]], tone: '#8a8ca0', form: { kind: 'round', of: 'cylinder' }, gloss: 0.6 });
add({ id: 'spear2', plane: 'fore', outline: [[0.122, 0.84], [0.122, 0.62], [0.126, 0.59], [0.13, 0.62], [0.13, 0.84]], tone: '#8a8ca0', form: { kind: 'round', of: 'cylinder' }, gloss: 0.6 });
add({ id: 'barrel', plane: 'fore', box: [0.085, 0.8, 0.065, 0.2], tone: '#6a5030', form: { kind: 'round', of: 'cylinder', ridged: { along: 'u', period: 0.012, profile: 'round' } }, pattern: { kind: 'streaks', cell: 0.012 } });
add({ id: 'chest', plane: 'fore', box: [0.8, 0.82, 0.12, 0.18], tone: '#6a4a2c', form: { kind: 'round', of: 'cylinder' }, pattern: { kind: 'boards', cell: 0.03 } });
add({ id: 'chestband', plane: 'fore', box: [0.8, 0.86, 0.12, 0.016], tone: '#c8a040', form: { kind: 'round', of: 'cylinder' }, gloss: 0.7 });
const warm = '#ffa050', gold = '#ffc860', vio = '#b890ff';
const lamps = [];
for (const [i, x] of [0.28, 0.5, 0.72].entries()) lamps.push({ x, y: 0.33, radius: 0.2, color: warm, plane: 'mid', intensity: 0.9, fx: { flicker: i } });
lamps.push({ x: 0.601, y: 0.39, radius: 0.13, color: vio, plane: 'mid', intensity: 0.8, fx: { pulse: 4, min: 0.7 } });
lamps.push({ x: 0.5, y: 0.75, radius: 0.45, color: warm, plane: 'play', intensity: 0.5, fx: { pulse: 8, min: 0.85 } });
lamps.push({ x: 0.5, y: 0.75, radius: 0.6, color: warm, plane: 'play', intensity: 1, fx: { paletteOnly: true } });
lamps.push({ x: 0.5, y: 0.8, radius: 0.8, color: warm, plane: 'fore', fx: { paletteOnly: true } });
const brief = {
  size: [480, 270], scene: [1, 1], planes: ['mid', 'far'], backdrop: true, loop: 8,
  shapes: sh,
  light: {
    key: { azimuth: 150, elevation: 35, behind: false, color: '#c8c8e4', intensity: 1.2 },
    fill: { near: 0.08, far: 0.06 },
    haze: { color: '#1c1a28', from: 0.35, to: 0.7 },
    lamps,
  },
  ambience: [
    { plane: 'mid', source: 'emitter', x: 0.601, y: 0.38, emit: 'motes', rate: 4, colors: ['#d8b8ff', '#a080ff'], drift: [0, -6], life: 2, alpha: 0.8 },
    { plane: 'mid', source: 'emitter', x: 0.28, y: 0.3, emit: 'motes', rate: 2, colors: ['#ffb060', '#ff7030'], drift: [1, -10], life: 1.5, alpha: 0.8 },
    { plane: 'mid', source: 'emitter', x: 0.72, y: 0.3, emit: 'motes', rate: 2, colors: ['#ffb060', '#ff7030'], drift: [-1, -10], life: 1.5, alpha: 0.8 },
    { plane: 'play', source: 'opening', x: 0.5, y: 0.55, w: 0.8, h: 0.4, emit: 'dust', rate: 5, colors: ['#8a7c70', '#a09080'], drift: [2, -1], life: 4, alpha: 0.5 },
  ],
  motion: [],
  regions: [
    { name: 'backwall', box: [0.02, 0.06, 0.96, 0.12], shape: 'backwall' },
    { name: 'floor', box: [0.15, 0.8, 0.7, 0.12], shape: 'floor' },
    { name: 'banW', box: [0.13, 0.1, 0.08, 0.2], shape: 'banW' },
    { name: 'shieldP', box: [0.78, 0.46, 0.06, 0.08], shape: 'shieldP' },
  ],
  planeDepth: { fore: -0.03 },
};
fs.writeFileSync('brief.json', JSON.stringify(brief, null, 1));
