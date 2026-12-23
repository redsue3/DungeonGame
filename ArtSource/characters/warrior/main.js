// @ts-check
// A character or model sheet: the views on the top row, a walk strip on the bottom row, on plain paper under one even
// light. `new-project --kind character` copies this file as main.js. There is no plan.json and no blockout here.
//   the paper     ONE baked layer: a backdrop at Z.WALL with occ 0 (at occ 255 it would put every figure in shade;
//                 with no layer at all the sheet light's dark sky shows) and, under each row, a floor one step darker
//   the light     sheetEnv(): ambient and one soft key, no fog, no lamps, no cast shadows. No layerStack, no keyLight
//   the boxes     one per cell, named figure:<view>, each from its OWN rig, so the lit-frame check reads that cell's
//                 silhouette: `round.mjs --box figure:front`, `shot.mjs index.html --box figure:side --scale 4`
// REPLACE the body (the table of characters.md §0 names the plan: createBiped, createQuadruped, createPlan), its ramps
// and parts. A view must read as DRAWN from that side: both eyes, both legs and the feet from the front, no face from
// behind. A figure stands 80 px or more where the cells allow, never under 40.
import { createApp, setFrame, withUrlEnv, bakeScene, Z, rampFrom, buildPalette, registerPalette, cycle,
  createBiped, createPoseSheet, createSheetCell, sheetCell, turnaroundView, sheetEnv, actorBoxFrom, actorBoxes,
  createUiTheme, uiText, loopSway, loopBlink } from './engine/pixelcore.js';
const KEYOUT = new URLSearchParams(location.search).has('keyout'), KEYC = 0xff00ff;   // keyout: magenta paper and no contact shadow, keyed to alpha for Unity
import { CLASSES, SKIN as HSKIN, RAMPS } from './classes.js';
const HERO = 'warrior', SPEC = CLASSES[HERO];

const FRAME = { width: 480, height: 270 };                   // px:size  (new-project --size rewrites this line)
const S = setFrame(FRAME.width, FRAME.height), W = FRAME.width, H = FRAME.height;
const T = 4, STEPS = 4;                                      // the walk strip's loop, seconds, and the strides in it
const KEY = /** @type {[number, number]} */ ([-0.55, -0.83]);   // the direction TO the key: the sheet's and every figure's

// PLACEHOLDER ramps, dark → light. Plan the VALUES: hair dark, skin light, top mid, legs dark, two steps apart.
const SKIN = rampFrom([0x2c1810, 0x6e4030, 0xb07858, 0xdcaa84, 0xf6dcc0], 6);
const COAT = rampFrom([0x0e1420, 0x223448, 0x3c5a74, 0x6688a0, 0xa4c0cc], 6);
const CLOTH = rampFrom([0x16130f, 0x34302a, 0x5a544a, 0x8a8474, 0xc8c2ae], 6);
const HAIR = rampFrom([0x0e0a0a, 0x2a1c18, 0x4c3428, 0x74523a], 4);
const PAPER = rampFrom([0x3a3c44, 0x6c7078, 0xa4a8ae, 0xd4d6d8], 10);  // neutral, and fine enough to hold a shadow's tone on the floor
registerPalette('sheet', buildPalette({ ramps: [...RAMPS, PAPER, ...(KEYOUT ? [rampFrom([0x300030, 0x700070, 0xb000b0, 0xff00ff, 0xff80ff], 8)] : [])] }));
const ENV = withUrlEnv({ palette: 'sheet', ...sheetEnv({ key: KEY }) });

const VIEWS = 4;                                             // front, 3/4, side, back (5 adds the 3/4 back, 8 goes round)
const SHEET = createPoseSheet({ cols: VIEWS, rows: 2, view: [W, H], pad: S.px(10), label: 12 });
const C = createSheetCell(), V = { yaw: 0, label: '' };
const FIG_H = Math.max(24, Math.round((SHEET.floor - SHEET.label) * 0.82));
// no `name`: a rig's own box has ONE name, so every cell would overwrite the last; the cells report their own below
const WALK_H = 28;   // the in-game sprite: row 1
const makeRig = (/** @type {any} */ _, /** @type {number} */ i) => createBiped({ H: i >= SHEET.cols ? WALK_H : FIG_H, skin: HSKIN, ...SPEC, outline: 0x0b0a0e, light: KEY, z: Z.ACTOR, shadow: !KEYOUT });
const RIGS = Array.from({ length: SHEET.n }, makeRig);
/** each cell's label and box name, fixed once */
const CELLS = RIGS.map((_, i) => {
  sheetCell(SHEET, i, C);
  const label = C.row === 0 ? turnaroundView(C.col, VIEWS, V).label : `walk ${C.col + 1}`;
  return { label, name: `figure:${label.replace(/[^a-z0-9]+/gi, '-')}` };
});
const theme = createUiTheme({ text: PAPER[0], ink: PAPER[9] });
const FLOOR_BAND = [Z.SURFACE - 0.02, Z.SURFACE + 0.03];     // where a contact shadow may land: the floor, never the backdrop

/** @param {any} app */
const scene = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ seed: 1, view: [W, H], size: [W, H], layers: [{ name: 'surface', z: Z.SURFACE, parallax: 1 }],
      stages: [{ name: 'paper', paint(ctx) {
        const P = ctx.layers.surface;
        P.brush({ z: Z.WALL, occ: 0 }); P.rect(0, 0, W, H, KEYOUT ? KEYC : PAPER[6]);
        P.brush({ z: Z.SURFACE, occ: 0 });                    // the floor: from each row's foot line to the row's end
        for (let row = 0; row < SHEET.rows; row++) { sheetCell(SHEET, row * SHEET.cols, C); P.rect(0, C.floor, W, C.y0 + C.h - C.floor, KEYOUT ? KEYC : PAPER[4]); }
      } }] });
    app.renderer.setEnvironment(ENV);
    app.renderer.preloadPalette('sheet');
    app.setLayers(baked);
  },
  /** @param {any} r */
  render(r) {
    r.fx.style({ on: FLOOR_BAND });
    for (let i = 0; i < SHEET.n; i++) {
      sheetCell(SHEET, i, C);
      const R = RIGS[i], p = R.pose;
      if (C.row === 0) { p.yaw = turnaroundView(C.col, VIEWS, V).yaw; p.legs = 'stand'; p.stride = 0; p.breath = loopSway(r.time, T, 2); p.blink = loopBlink(r.time, T, 3 + C.col, 2); }
      else { p.yaw = NaN; p.turn = 1; p.legs = 'walk'; p.stride = C.col / SHEET.cols + cycle(r.time, T, STEPS); }   // whole strides per loop
      if (SPEC.pose) SPEC.pose(p, C.row === 0 ? FIG_H : WALK_H);   // a class that holds its prop in a fixed hand
      R.build();
      R.draw(r, C.x, C.floor);
      actorBoxFrom(CELLS[i].name, R.fig, C.x, C.floor, r.time);
    }
    r.fx.style({ on: null });
  },
  /** @param {any} ui */
  drawUi(ui) { for (let i = 0; i < SHEET.n; i++) { sheetCell(SHEET, i, C); uiText(ui, CELLS[i].label, C.lx, C.ly, theme); } },
  time() {},                                                 // nothing to replay: render reads r.time
  inspect: () => ({ warnings: [], views: VIEWS, cells: SHEET.n, figure: FIG_H, loop: T }),
  boxes: () => actorBoxes(),                                 // __px.boxes() and the lit-frame check (__px.figures())
});

const app = await createApp({ canvas: /** @type {HTMLCanvasElement} */ (document.getElementById('view')), ...FRAME, seed: 1,
  scenes: { main: scene }, initial: 'main' });
app.start();
