// @ts-check
// 황금 곳간 backgrounds: one page for every loop. It is pixelcore's loop page (assets/pages/loop.js) plus what the
// first background (l1-battle) needed, driven from plan.json so each background is only its brief:
//   · every shape painted through the surface primitives (forms, patterns, wear), not the flat blockout
//   · lamp fx (copied into the plan by post-plan.mjs from brief.light.lamps[i]):
//       intensity           the lamp's strength (default 1; all lamps are soft: a plain point light rings on walls)
//       fx.flicker: k       a torch: one seeded value per held step of 6 ticks over the whole loop; lamps that share
//                           k flicker together (a torch and its spill on the wall behind)
//       fx.pulse: s         a slow glow: a cosine of period s seconds (s divides the loop), sampled in the same holds
//       fx.min              the low end of the flicker or pulse (default .55 flicker, .7 pulse)
//       fx.paletteOnly      not drawn: it only puts what that light makes of a material into the palette (a torch on
//                           the mid plane lighting the floor of the play plane needs one on the play plane)
//   · plan.ambience (from brief.ambience): specks in the air, closed-form in a loop. A row is pixelcore's ambience row
//     with x, y, w, h as shares of the frame, colours as "#rrggbb", and `plane` naming the plan plane it lives on.
// Every period divides LOOP: record.mjs … --check says so (t = T byte-identical to t = 0).
import plan from './plan.json' with { type: 'json' };
import { createApp, setFrame, withUrlEnv, STEP, bakeScene, blockoutScene, buildPalette, registerPalette, hexToLinear,
  createWind, createLife, createField, createPart, createWarp, liftArt, planShapeBox, createParticles, createAmbience,
  shapeOf, formOf, materialOf, paintSurface } from './engine/pixelcore.js';

const P = /** @type {any} */ (plan);
const T = P.loop ?? 8;  // THE LOOP, seconds
const [W, H] = P.size, S = setFrame(W, H);
const SHAPES = /** @type {any[]} */ (P.shapes), TURNS = (P.motion ?? []).map((/** @type {any} */ m) => m.op === 'turn' && m.shape);
const B = blockoutScene({ ...P, shapes: SHAPES.map((s) => {
  const b = planShapeBox(s.shape);
  return !b || !TURNS.includes(s.id) || /plane|round/.test(s.form?.kind) ? s : { ...s, form: { kind: 'round', of: b[2] * W < b[3] * H ? 'cylinder' : 'cylinderX', bands: 3 } };
}) }, { view: [W, H], paint: { shapeOf, formOf, materialOf, paintSurface } });
registerPalette('plan', buildPalette({ colors: B.colors }));
const ENV = withUrlEnv(B.stack.apply({ ...B.env, palette: 'plan', loop: T, bloom: { halo: 0 }, lights: { dither: 0.008 } }));

const LAMPS = /** @type {any[]} */ (P.light?.lamps ?? []);
if (LAMPS.length !== B.lamps.length) console.warn(`plan has ${LAMPS.length} lamps, the blockout ${B.lamps.length}: lamp fx may be misaligned`);
/** The lamps that are drawn, each with its fx. */
const LIGHTS = B.lamps.map((l, i) => ({ l, fx: LAMPS[i]?.fx ?? {}, intensity: LAMPS[i]?.intensity ?? 1, i }))
  .filter((d) => !d.fx.paletteOnly)
  .map((d) => ({ fx: d.fx, light: { name: `lamp${d.i + 1}`, ...d.l, color: hexToLinear(d.l.color), kind: 'point', soft: true, intensity: d.intensity } }));

/** Held steps of 6 ticks (0.1 s); a seeded table per flicker group spans the whole loop. Pure functions of the tick. */
const HOLD = 6, GROUPS = 4, FLK = (() => { let a = 0x9e3779b9 ^ B.seed; const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: GROUPS }, () => Array.from({ length: (T * 60) / HOLD }, () => r())); })();
/** @param {any} fx @param {number} tick */
function level(fx, tick) {
  const held = Math.floor(tick / HOLD);
  if (fx.flicker != null) { const lo = fx.min ?? 0.55, t = FLK[fx.flicker % GROUPS]; return lo + (1 - lo) * t[held % t.length]; }
  if (fx.pulse) { const lo = fx.min ?? 0.7; return lo + (1 - lo) * (0.5 + 0.5 * Math.cos((2 * Math.PI * held * HOLD) / (fx.pulse * 60))); }
  return 1;
}

/** Steps in a turn: the count nearest 24 whose hold is a multiple of 12 ticks (whole frames at 60, 30 and 25 fps),
 *  else of 2, else of one. @param {number} frames ticks per turn */
function turnSteps(frames) {
  for (const unit of [12, 2, 1]) {
    let best = 0;
    for (let n = 12; n <= 40; n++) if (frames % (n * unit) === 0 && Math.abs(n - 24) < Math.abs(best - 24)) best = n;
    if (best) return best;
  }
  return 24;
}

/** "#rrggbb" or a number → a number. @param {any} c */
const hex = (c) => (typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c);

/** The plan's motion rows and ambience as kits. @param {any} baked @param {any} events */
function createMovers(baked, events) {
  const wind = createWind({ x: S.len(10), gust: S.len(16), seed: B.seed, loop: T });
  const ps = createParticles({ capacity: 1024, seed: B.seed });
  const life = createLife({ wind, particles: ps, events, view: [W, H], seed: B.seed, loop: T, layers: B.stack });
  const air = life.add(createField('wind', { amp: S.len(3) }));
  /** @type {any[]} */ const turns = [], todo = [], styles = [];
  for (const m of B.motion) {
    const layer = baked.buffers[m.layer], plane = B.stack.planes.find((p) => p.name === m.layer), [x, y, w, h] = m.box;
    if (!layer) continue;
    const on = { layer, name: m.layer, ...(plane ? { plane } : {}) };
    if (m.op === 'turn') {
      const frames = Math.round((T * 60) / Math.max(1, Math.round(T / (m.period ?? T)))), n = turnSteps(frames);
      turns.push({ n, hold: frames / n, part: life.add(createPart({ ...on, art: liftArt(layer, x, y, w, h), x: x + (w >> 1), y: y + (h >> 1), pivot: [w >> 1, h >> 1], angles: n })) });
    } else if (m.op === 'cycle' || m.op === 'flicker') todo.push(m.shape);
    else life.add(createWarp({ ...on, x, y, w, h, field: air, pin: m.pin ?? 'bottom', amp: m.amp }));
  }
  // ambience rows grouped by plane (one kit per plane: the kit anchors its rows in that plane's layer px)
  /** @type {Record<string, any[]>} */ const byPlane = {};
  for (const a of /** @type {any[]} */ (P.ambience ?? [])) (byPlane[a.plane ?? ''] ??= []).push({
    ...a, plane: undefined, x: Math.round(W * a.x), y: Math.round(H * a.y),
    ...(a.w != null ? { w: Math.round(W * a.w) } : {}), ...(a.h != null ? { h: Math.round(H * a.h) } : {}),
    ...(a.y0 != null ? { y0: Math.round(H * a.y0), y1: Math.round(H * a.y1) } : {}),
    ...(a.colors ? { colors: a.colors.map(hex) } : {}) });
  for (const [name, rows] of Object.entries(byPlane)) {
    const plane = name ? B.stack.planes.find((p) => p.name === name) : null;
    styles.push(life.add(createAmbience(ps, rows, plane ? { plane } : {})).styles);
  }
  return { life, turns, todo, ps, styles: Object.assign({}, ...styles) };
}

/** @type {ReturnType<typeof createMovers>} */ let M;
/** @param {any} app */
const scene = (app) => {
  let tick = 0;
  /** dt 0 places the movers: frame 0 */
  const step = (/** @type {number} */ dt) => {
    if (dt > 0) tick++;
    for (const t of M.turns) t.part.turnTo((Math.floor(tick / t.hold) % t.n) * (360 / t.n));
    M.life.update(dt, scene.camera);
  };
  const scene = {
    camera: { x: B.first[0], y: B.first[1] },
    enter() {
      const baked = bakeScene({ layers: B.stack.layers, stages: B.stages, view: [W, H], size: B.size, seed: B.seed });
      app.renderer.setEnvironment(ENV);
      app.renderer.preloadPalette('plan');
      app.setLayers(baked);
      M = createMovers(baked, app.events);
      step(0);
    },
    update() { step(STEP); },
    /** @param {number} t */
    time(t) { M.life.reset(); tick = 0; for (let i = 0, n = Math.round(t / STEP); i < n; i++) step(STEP); step(0); },
    /** @param {any} r */
    render(r) {
      M.life.draw(r.batch, 0, r.camera);
      M.life.draw(r.batch, 1);
      M.ps.drawInto(r.batch, r.fx, M.styles);
      M.life.drawFx(r.fx);
      M.life.lights(r);
      for (const d of LIGHTS) r.addLight({ ...d.light, intensity: d.light.intensity * level(d.fx, tick) });
    },
    inspect: () => ({ warnings: [...B.warnings, ...M.life.warnings], lamps: LIGHTS.length, motion: B.motion.length, todo: M.todo, regions: B.regions.length, loop: T, life: { ...M.life.stats } }),
    boxes: () => B.figures.map((f) => ({ name: f.id, x: f.box[0], y: f.box[1], w: f.box[2], h: f.box[3] })),
  };
  return scene;
};

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), width: W, height: H,
  seed: B.seed, rendererOptions: { depth: B.stack.depth }, scenes: { main: scene }, initial: 'main' });
const px = /** @type {any} */ (globalThis).__px;
if (px) { px.life = () => (M ? M.life.stats : null); px.lights = () => LIGHTS.map((d) => d.light); }
app.start();
