// node mk-page.mjs <class>  (run inside the class's project folder): main.js from the sheet template with that hero
import fs from 'node:fs';
const cls = process.argv[2];
let s = fs.readFileSync(new URL('./sheet-template.js', import.meta.url), 'utf8');
s = s.replace("  createUiTheme, uiText } from './engine/pixelcore.js';", "  createUiTheme, uiText, loopSway, loopBlink } from './engine/pixelcore.js';\nconst KEYOUT = new URLSearchParams(location.search).has('keyout'), KEYC = 0xff00ff;   // keyout: magenta paper and no contact shadow, keyed to alpha for Unity\nimport { CLASSES, SKIN as HSKIN, RAMPS } from './classes.js';\nconst HERO = '" + cls + "', SPEC = CLASSES[HERO];");
s = s.replace("registerPalette('sheet', buildPalette({ ramps: [SKIN, COAT, CLOTH, HAIR, PAPER] }));", "registerPalette('sheet', buildPalette({ ramps: [...RAMPS, PAPER, ...(KEYOUT ? [rampFrom([0x300030, 0x700070, 0xb000b0, 0xff00ff, 0xff80ff], 8)] : [])] }));");
s = s.replace("const makeRig = () => createBiped({ H: FIG_H, skin: SKIN, top: COAT, legs: CLOTH, hair: HAIR, outline: 0x0b0a0e, belt: true, light: KEY, z: Z.ACTOR });",
  "const WALK_H = 28;   // the in-game sprite: row 1\nconst makeRig = (/** @type {any} */ _, /** @type {number} */ i) => createBiped({ H: i >= SHEET.cols ? WALK_H : FIG_H, skin: HSKIN, ...SPEC, outline: 0x0b0a0e, light: KEY, z: Z.ACTOR, shadow: !KEYOUT });");
if (!s.includes("const HERO") || !s.includes("...RAMPS, PAPER") || !s.includes("...SPEC")) { console.error('template changed: a replacement missed'); process.exit(1); }
const r2 = (a, b) => { if (!s.includes(a)) { console.error('MISS', a); process.exit(1); } s = s.replace(a, b); };
r2("P.rect(0, 0, W, H, PAPER[6]);", "P.rect(0, 0, W, H, KEYOUT ? KEYC : PAPER[6]);");
r2("C.y0 + C.h - C.floor, PAPER[4]);", "C.y0 + C.h - C.floor, KEYOUT ? KEYC : PAPER[4]);");
r2("p.legs = 'stand'; p.stride = 0; }", "p.legs = 'stand'; p.stride = 0; p.breath = loopSway(r.time, T, 2); p.blink = loopBlink(r.time, T, 3 + C.col, 2); }");
r2("const T = 4, STEPS = 2;", "const T = 4, STEPS = 4;");
r2("      R.build();", "      if (SPEC.pose) SPEC.pose(p, C.row === 0 ? FIG_H : WALK_H);   // a class that holds its prop in a fixed hand\n      R.build();");
fs.writeFileSync('main.js', s);
fs.copyFileSync(new URL('./classes.js', import.meta.url), 'classes.js');
console.log('main.js for', cls);
