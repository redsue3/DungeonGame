// 바닥 장식·아이템·효과 그림
import { Pix, ramp } from '../../engine/pixel.js';
import { M, palette } from './palettes.js';
import { CFG } from '../config.js';
import { creatureFrames } from './creatures.js';

const S = CFG.TILE; const cache = new Map();
const memo = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };

const DECO = {
  1: (p) => { p.capsule(14, 38, 30, 34, 2.2, 2, M.bone); p.ellipse(13, 38, 3, 3, M.bone); p.ellipse(31, 34, 3, 3, M.bone); p.ellipse(36, 40, 5, 4.5, M.bone); p.px(37, 40, [30, 20, 20]); p.px(35, 40, [30, 20, 20]); },
  2: (p, pal) => { for (let k = 0; k < 6; k++) p.ellipse(12 + k * 5 + (k % 2) * 3, 38 - (k % 3) * 3, 3.5 - (k % 2), 3 - (k % 2), pal.wall, { tex: 0.3 }); },
  3: (p, pal) => { p.capsule(26, 40, 26, 26, 2.6, 2.4, M.bone); p.ellipse(26, 41, 6, 2.5, M.darkSteel); p.ellipse(26, 22, 2, 3, ramp(0xffe080), { flat: 0.95 }); p.glow(26, 22, 8, pal.light, 0.5); },
  4: (p) => { for (let k = 0; k < 9; k++) p.ellipse(18 + (k * 5) % 18, 40 - Math.floor(k / 3) * 3, 3.5, 2.2, M.gold, { amb: 0.4 }); },
  5: (p, pal) => { for (let k = 0; k < 20; k++) p.px(14 + (k * 7) % 24, 30 + (k * 5) % 12, pal.moss[2 + (k % 3)]); },
};
export const PropArt = {
  deco: (pal, kind) => memo(`deco:${pal}:${kind}`, () => { const p = new Pix(S, S); DECO[kind](p, palette(pal)); p.outline(null, { inner: false }); return p.toCanvas(); }),
  torch: (frame) => memo(`torch:${frame}`, () => {
    const p = new Pix(S, S); p.rect(22, 26, 8, 4, M.darkSteel, { v: 0.5, bevel: 0.3 }); p.capsule(26, 30, 26, 40, 2.4, 2, M.wood);
    const f = [0, 1, 2, 1][frame]; p.ellipse(26, 20 - f, 5 + (f === 2 ? 1 : 0), 8 + f, M.fire, { flat: 0.6 }); p.ellipse(26, 22 - f, 3, 5, M.fire, { flat: 0.95 }); p.outline(null, { inner: false }); return p.toCanvas();
  }),
  chest: (open) => memo(`chest:${open}`, () => { const p = new Pix(S, S); p.rect(8, 22, 36, 22, M.wood, { v: 0.5, bevel: 0.25, tex: 0.3 }); p.rect(8, 20, 36, 4, M.gold, { v: 0.6, bevel: 0.3 });
    if (open) { p.fill(10, 12, 32, 10, [40, 24, 20]); p.glow(26, 18, 12, [255, 220, 120], 0.7); } else { p.poly([[6, 22], [46, 22], [43, 11], [9, 11]], M.wood, { v: 0.62, bevel: 0.25, tex: 0.3 }); p.rect(22, 18, 8, 8, M.gold, { v: 0.6, bevel: 0.3 }); }
    p.outline(); return p.toCanvas(); }),
  shrine: () => memo('shrine', () => { const p = new Pix(S, 80); p.rect(8, 56, 36, 18, M.stone, { v: 0.5, bevel: 0.3, tex: 0.2 }); p.rect(14, 30, 24, 28, M.stone, { v: 0.55, bevel: 0.3 }); p.ellipse(26, 22, 9, 9, M.amethyst, { amb: 0.4, diff: 1.1 }); p.glow(26, 22, 20, [200, 150, 255], 0.6); p.outline(); return p.toCanvas(); }),
  shop: () => memo('shop', () => { const p = new Pix(S, 80); p.rect(4, 50, 44, 24, M.wood, { v: 0.5, bevel: 0.25, tex: 0.3 }); p.rect(6, 22, 3, 30, M.wood, { v: 0.55 }); p.rect(43, 22, 3, 30, M.wood, { v: 0.55 }); for (let k = 0; k < 5; k++) p.poly([[2 + k * 10, 14], [12 + k * 10, 14], [12 + k * 10, 26], [2 + k * 10, 26]], k % 2 ? M.ruby : ramp(0xf0e8d8), { v: 0.6, bevel: 0.2 }); p.ellipse(15, 46, 4, 4, M.ruby, { amb: 0.3 }); p.rect(24, 40, 8, 10, M.amethyst, { v: 0.6, bevel: 0.3 }); p.ellipse(39, 47, 4, 2.6, M.gold, { amb: 0.45 }); p.outline(); return p.toCanvas(); }),
  gold: () => memo('gold', () => { const p = new Pix(S, S); for (let k = 0; k < 7; k++) p.ellipse(18 + (k * 6) % 16, 38 - Math.floor(k / 3) * 3, 4, 2.6, M.gold, { amb: 0.45 }); p.outline(); return p.toCanvas(); }),
  potion: () => memo('potion', () => { const p = new Pix(S, S); p.ellipse(26, 34, 9, 9, M.ruby, { amb: 0.3, diff: 1.1 }); p.rect(23, 18, 6, 9, ramp(0xa0c0d0), { v: 0.7, bevel: 0.3 }); p.rect(22, 15, 8, 4, M.wood, { v: 0.5 }); p.px(22, 30, [255, 240, 240]); p.outline(); return p.toCanvas(); }),
  bones: () => memo('bonepile', () => { const p = new Pix(S, S); DECO[1](p); p.capsule(16, 42, 36, 44, 2, 2, M.bone); p.outline(null, { inner: false }); return p.toCanvas(); }),
  web: () => memo('web', () => { const p = new Pix(S, S); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; p.line(26, 26, 26 + Math.cos(a) * 24, 26 + Math.sin(a) * 24, [220, 220, 230], 170); } for (const r of [8, 15, 22]) for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; p.px(26 + Math.cos(a) * r, 26 + Math.sin(a) * r, [230, 230, 240], 150); } return p.toCanvas(); }),
  mimicChest: () => creatureFrames('mimic').frames.idle0,
};

// 상태·의도 아이콘 (16×16, 화면에 2배로 그림)
const ICON = {
  sword: (p) => { p.capsule(3, 13, 12, 4, 1.4, 0.8, M.steel); p.line(2, 11, 6, 15, M.gold[4]); },
  bow: (p) => { p.line(3, 3, 13, 13, M.wood[3]); p.ellipse(8, 8, 2, 2, M.steel); p.line(12, 2, 14, 4, [255, 255, 255]); },
  charge: (p) => { p.poly([[2, 4], [9, 8], [2, 12]], ramp(0xff5040), { v: 0.7 }); p.poly([[7, 4], [14, 8], [7, 12]], ramp(0xff5040), { v: 0.8 }); },
  shield: (p) => { p.ellipse(8, 8, 5.5, 6.5, M.steel, { bulge: 0.5 }); },
  skull: (p) => { p.ellipse(8, 7, 5, 5, M.bone); p.px(6, 7, [20, 10, 20]); p.px(10, 7, [20, 10, 20]); p.fill(6, 11, 5, 2, M.bone[3]); },
  curse: (p) => { p.ellipse(8, 8, 5, 5, M.amethyst, { amb: 0.4 }); p.glow(8, 8, 7, [220, 120, 255], 0.6); },
  zzz: (p) => { p.line(4, 4, 9, 4, [220, 220, 255]); p.line(9, 4, 4, 9, [220, 220, 255]); p.line(4, 9, 9, 9, [220, 220, 255]); },
  alert: (p) => { p.fill(7, 2, 2, 8, [255, 220, 60]); p.fill(7, 12, 2, 2, [255, 220, 60]); },
  web: (p) => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; p.line(8 - Math.cos(a) * 6, 8 - Math.sin(a) * 6, 8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, [230, 230, 240]); } },
  summon: (p) => { p.ellipse(8, 8, 6, 6, M.emerald, { amb: 0.4 }); p.glow(8, 8, 8, [120, 255, 160], 0.6); },
  flee: (p) => { p.poly([[13, 4], [6, 8], [13, 12]], ramp(0xffe070), { v: 0.7 }); p.line(2, 8, 7, 8, [255, 230, 120]); },
  poison: (p) => { p.ellipse(8, 9, 4.5, 5, M.emerald, { amb: 0.35 }); p.px(7, 3, M.emerald[4]); },
  burn: (p) => { p.ellipse(8, 9, 4, 5, M.fire, { flat: 0.6 }); p.ellipse(8, 10, 2, 3, M.fire, { flat: 0.95 }); },
  root: (p) => { p.line(3, 13, 8, 4, M.wood[3]); p.line(13, 13, 8, 6, M.wood[3]); p.line(8, 13, 8, 4, M.wood[2]); },
  stun: (p) => { for (let k = 0; k < 5; k++) p.px(8 + Math.cos(k * 1.3) * 5, 8 + Math.sin(k * 1.3) * 3, [255, 240, 120]); },
  str: (p) => { p.capsule(4, 11, 12, 5, 2, 2, M.cloth); p.ellipse(12, 5, 3, 3, M.skin); },
  thorns: (p) => { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; p.line(8, 8, 8 + Math.cos(a) * 6, 8 + Math.sin(a) * 6, M.wood[4]); } },
  crown: (p) => { p.poly([[2, 12], [2, 5], [5, 9], [8, 3], [11, 9], [14, 5], [14, 12]], M.gold, { v: 0.7, bevel: 0.3 }); },
};
export const IconArt = (name) => memo(`icon:${name}`, () => { const p = new Pix(16, 16); (ICON[name] || ICON.alert)(p); p.outline(); return p.toCanvas(); });
