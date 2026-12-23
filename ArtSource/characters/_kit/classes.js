// @ts-check
// classes.js — the four heroes of PlayerDatabase (Warrior, Rogue, Mage, Paladin) as createBiped options and parts.
// Colours follow the character-select banners: warrior red, rogue green, mage violet, paladin ivory and gold.
import { rampFrom } from './engine/pixelcore.js';

const R = (/** @type {number[]} */ a, /** @type {number} */ n) => rampFrom(a, n);
export const SKIN = R([0x2c1810, 0x6e4030, 0xb07858, 0xdcaa84, 0xf6dcc0], 6);
const STEEL = R([0x12141a, 0x2e3440, 0x56606e, 0x8a96a4, 0xd0d8e2], 6);
const GOLD = R([0x2a1a06, 0x6a4a12, 0xb08a2a, 0xe0c060, 0xfff0b0], 5);
const WOOD = R([0x1a1008, 0x3e2a16, 0x6a4a2c, 0x9a7448], 4);
const LEATHER = R([0x140e0a, 0x34241a, 0x5a4030, 0x84624a], 5);
const BROWN_HAIR = R([0x0e0a0a, 0x2a1c18, 0x4c3428, 0x74523a], 4);
const RED = R([0x1e0808, 0x5a1612, 0x9a2e24, 0xc8503c, 0xe88a6c], 6);
const GREEN = R([0x08120c, 0x183222, 0x2c5a3c, 0x4a8058, 0x7aaa80], 6);
const DARK = R([0x0c0c10, 0x202028, 0x383844, 0x56566a], 5);
const VIOLET = R([0x100a1e, 0x2c1e50, 0x4e3888, 0x7a5ab8, 0xb090e0], 6);
const WHITE = R([0x4a4a52, 0x8a8a94, 0xc0c0c8, 0xe8e8f0], 4);
const IVORY = R([0x3a3428, 0x7a705a, 0xb8aa88, 0xe0d4b0, 0xfaf2dc], 6);
const BLUE = R([0x0a1020, 0x1c2c50, 0x2e4a84, 0x4a6cb0, 0x7a9ad8], 6);
const CRYSTAL = R([0x4a2a8a, 0x8a5ae0, 0xc8a0ff, 0xf0e0ff], 4);
export const RAMPS = [SKIN, STEEL, GOLD, WOOD, LEATHER, BROWN_HAIR, RED, GREEN, DARK, VIOLET, WHITE, IVORY, BLUE, CRYSTAL];

/** @typedef {{ parts: Record<string, any>, add: (fig: any, J: any, layer: string) => void, [k: string]: any }} HeroSpec */

/** a hand-held blade or haft: from the near hand, up and forward */
const held = (/** @type {any} */ fig, /** @type {any} */ J, /** @type {number} */ len, /** @type {number} */ lean, /** @type {number} */ r, /** @type {string} */ part) => {
  const H = J.H, u = J.handU[0], v = J.handV[0];
  fig.z(J.sz);
  fig.capsule(u, v, u + lean * H, v + len * H, r * H, r * H * 0.7, fig.part[part]);
};


/** a cape from the shoulders, behind the body (or over it, seen from behind): solid so it has width across */
const cape = (/** @type {any} */ fig, /** @type {any} */ J, /** @type {number} */ low, /** @type {number} */ part) => {
  const H = J.H; fig.z(0); fig.solid(1.8);
  fig.poly([J.neckU - 0.05 * H, J.neckU + 0.03 * H, J.hipU - 0.02 * H, J.hipU - 0.18 * H, J.hipU - 0.13 * H], [J.neckV + 0.02 * H, J.neckV + 0.02 * H, low * H, (low - 0.04) * H, J.neckV - 0.05 * H], 5, part);
};
/** a domed steel helm with a nasal bar seen from the front half */
const helm = (/** @type {any} */ fig, /** @type {any} */ J, /** @type {number} */ part) => {
  const hr = J.headR; fig.z(0); fig.solid(1);
  fig.ellipse(J.headU - 0.08 * hr, J.headV + 0.74 * hr, 1.1 * hr, 0.6 * hr, part);
  if (fig.front > 0.1) fig.capsule(J.headU + 0.95 * hr, J.headV + 0.3 * hr, J.headU + 1.0 * hr, J.headV - 0.22 * hr, 0.12 * hr, 0.1 * hr, part);
};

/** @type {Record<string, HeroSpec>} */
export const CLASSES = {
  warrior: {
    top: STEEL, over: RED, overSpan: [0.66, 0.22], legs: LEATHER, hair: BROWN_HAIR, belt: true, build: 1.1, face: true, hem: 0.3, brow: 0x2a1c18,
    parts: { shield: { ramp: WOOD, layer: 'back' }, boss: { ramp: STEEL, layer: 'back', finish: 'metal' },
      helm: { ramp: STEEL, layer: 'head', finish: 'metal' }, blade: { ramp: STEEL, layer: 'front', finish: 'metal' }, hilt: { ramp: GOLD, layer: 'front', finish: 'metal' } },
    add(fig, J, layer) {
      const H = J.H;
      if (layer === 'back') { fig.z(-J.sz); fig.solid(0.3); fig.ellipse(J.handU[1] + 0.02 * H, J.handV[1] + 0.1 * H, 0.15 * H, 0.17 * H, fig.part.shield); fig.ellipse(J.handU[1] + 0.02 * H, J.handV[1] + 0.1 * H, 0.04 * H, 0.045 * H, fig.part.boss); }
      if (layer === 'head') helm(fig, J, fig.part.helm);
      if (layer === 'front') { held(fig, J, -0.3, 0.24, 0.026, 'blade'); const u = J.handU[0], v = J.handV[0]; fig.capsule(u - 0.055 * H, v - 0.05 * H, u + 0.055 * H, v + 0.05 * H, 0.016 * H, 0.016 * H, fig.part.hilt); }
    },
  },
  rogue: {
    top: GREEN, legs: DARK, belt: true, build: 0.95, face: true, hem: 0.34, brow: 0x0e0a0a, hair: GREEN, hairLen: 0.22,
    parts: { capeB: { ramp: GREEN, layer: 'back', dim: 1 }, dagger2: { ramp: STEEL, layer: 'back', finish: 'metal', dim: 1 },
      capeF: { ramp: GREEN, layer: 'body', dim: 1 }, hood: { ramp: GREEN, layer: 'head' }, mask: { ramp: DARK, layer: 'head' },
      dagger: { ramp: STEEL, layer: 'front', finish: 'metal' } },
    add(fig, J, layer) {
      const H = J.H, hr = J.headR, behind = fig.front < -0.2;
      if (layer === (behind ? 'body' : 'back')) cape(fig, J, 0.24, behind ? fig.part.capeF : fig.part.capeB);
      if (layer === 'back') { fig.z(-J.sz); fig.capsule(J.handU[1], J.handV[1], J.handU[1] + 0.1 * H, J.handV[1] + 0.16 * H, 0.022 * H, 0.012 * H, fig.part.dagger2); }
      if (layer === 'head') {
        fig.z(0); fig.solid(1);
        if (fig.front < 0.3) fig.capsule(J.headU - 0.8 * hr, J.headV + 0.7 * hr, J.headU - 1.5 * hr, J.headV - 0.3 * hr, 0.3 * hr, 0.12 * hr, fig.part.hood);
        if (fig.front > -0.2) fig.ellipse(J.headU + 0.4 * hr, J.headV - 0.58 * hr, 0.62 * hr, 0.3 * hr, fig.part.mask);
      }
      if (layer === 'front') held(fig, J, 0.18, 0.12, 0.024, 'dagger');
    },
  },
  mage: {
    pose(/** @type {any} */ p, /** @type {number} */ H) { p.hands = [0.2 * H, 0.48 * H, NaN, NaN]; },   // the near hand holds the staff out in front
    top: VIOLET, legs: DARK, shoes: LEATHER, hem: 0.14, build: 0.95, face: true, hair: WHITE, hairLen: 0.15, brow: 0x4a4a52,
    parts: { hat: { ramp: VIOLET, layer: 'head' }, band: { ramp: GOLD, layer: 'head', finish: 'metal' }, beard: { ramp: WHITE, layer: 'head' },
      staff: { ramp: WOOD, layer: 'front' }, crystal: { ramp: CRYSTAL, layer: 'front', finish: 'gloss' } },
    add(fig, J, layer) {
      const H = J.H, hr = J.headR;
      const hy = H < 40 ? 0.18 * hr : 0;   // the small sprite: the hat sits higher so the eye shows under the band
      if (layer === 'head') {
        fig.z(0); fig.solid(1);
        if (fig.front > -0.2) fig.ellipse(J.headU + 0.55 * hr, J.headV - (H < 40 ? 1.32 : 1.05) * hr, 0.5 * hr, (H < 40 ? 0.5 : 0.62) * hr, fig.part.beard);
        fig.poly([J.headU - 1.35 * hr, J.headU + 1.35 * hr, J.headU + 0.2 * hr, J.headU - 0.9 * hr], [J.headV + 0.5 * hr + hy, J.headV + 0.5 * hr + hy, J.headV + 1.6 * hr + hy, J.headV + 2.7 * hr + hy], 4, fig.part.hat);
        fig.ellipse(J.headU, J.headV + 0.55 * hr + hy, 1.3 * hr, 0.18 * hr, fig.part.band);
      }
      if (layer === 'front') {
        const u = J.handU[0] + 0.015 * H; fig.z(J.sz);
        fig.capsule(u, 0.02 * H, u, J.handV[0] + 0.5 * H, 0.022 * H, 0.02 * H, fig.part.staff);
        fig.solid(1); fig.ellipse(u, J.handV[0] + 0.56 * H, 0.045 * H, 0.06 * H, fig.part.crystal);
      }
    },
  },
  paladin: {
    top: STEEL, over: IVORY, overSpan: [0.68, 0.2], legs: STEEL, belt: true, build: 1.1, face: true, hem: 0.32, brow: 0x2a1c18, hair: BROWN_HAIR,
    parts: { capeB: { ramp: BLUE, layer: 'back', dim: 1 }, kite: { ramp: IVORY, layer: 'back' }, sun: { ramp: GOLD, layer: 'back', finish: 'metal' },
      capeF: { ramp: BLUE, layer: 'body', dim: 1 },
      helm: { ramp: STEEL, layer: 'head', finish: 'metal' }, crest: { ramp: GOLD, layer: 'head', finish: 'metal' },
      haft: { ramp: WOOD, layer: 'front' }, mace: { ramp: STEEL, layer: 'front', finish: 'metal' } },
    add(fig, J, layer) {
      const H = J.H, hr = J.headR, behind = fig.front < -0.2;
      if (layer === (behind ? 'body' : 'back')) cape(fig, J, 0.12, behind ? fig.part.capeF : fig.part.capeB);
      if (layer === 'back') {
        const u = J.handU[1] + 0.03 * H, v = J.handV[1] + 0.08 * H; fig.z(-J.sz); fig.solid(0.3);
        fig.poly([u - 0.12 * H, u + 0.12 * H, u + 0.12 * H, u, u - 0.12 * H], [v + 0.16 * H, v + 0.16 * H, v - 0.02 * H, v - 0.2 * H, v - 0.02 * H], 5, fig.part.kite);
        fig.ellipse(u, v + 0.04 * H, 0.045 * H, 0.05 * H, fig.part.sun);
      }
      if (layer === 'head') { helm(fig, J, fig.part.helm); fig.capsule(J.headU + 0.45 * hr, J.headV + 1.22 * hr, J.headU - 0.75 * hr, J.headV + 1.12 * hr, 0.2 * hr, 0.16 * hr, fig.part.crest); }
      if (layer === 'front') { held(fig, J, 0.22, 0.1, 0.018, 'haft'); const u = J.handU[0] + 0.1 * H, v = J.handV[0] + 0.24 * H; fig.z(J.sz); fig.solid(1); fig.ellipse(u, v, 0.05 * H, 0.06 * H, fig.part.mace); }
    },
  },
};
