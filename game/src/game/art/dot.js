// 새 도트 그래픽 (기본). 주인공은 32×36 도트를 한 칸씩 찍은 시트, 바닥·벽은 계층별 26×26 도트.
// ?art=illust 는 일러스트, ?art=pixel 은 예전 픽셀.
import { TileArt } from './tiles.js';
const ART = typeof location !== 'undefined' ? (new URLSearchParams(location.search).get('art') || 'dot') : 'pixel';
export const DOT_ON = ART === 'dot';

const CELL = 40;           // 시트 한 칸 (발끝 = 칸 아래에서 1칸 위)
const SC = 2;              // 도트 1칸 = 월드 2px (타일 52 = 도트 26칸)
const FR = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'atk0', 'atk1', 'atk2', 'hurt', 'blink', 'dead'];
const HEROES = new Set(['warrior', 'rogue', 'mage', 'paladin']);
const sheets = {};
function sheet(path) {
  let im = sheets[path];
  if (!im) { im = sheets[path] = new Image(); im.src = new URL(`../../../assets/dot/${path}.png`, import.meta.url).href; }
  return im.complete && im.naturalWidth ? im : null;
}
export function dotHero(cls) { return DOT_ON && HEROES.has(cls) ? sheet('heroes/' + cls) : null; }

// m: { name, u(0~1), t(초), dir, flip }
export function drawDotHero(ctx, im, bx, by, m) {
  const n = m.name || 'idle', u = Math.max(0, Math.min(1, m.u || 0)), t = m.t || 0, d = m.dir || 1;
  let f = 'idle0', ox = 0, oy = 0, flash = 0, alpha = 1;
  if (n === 'death') { f = u < 0.25 ? 'hurt' : 'dead'; alpha = u > 0.85 ? 1 - (u - 0.85) / 0.15 : 1; flash = u < 0.1 ? 1 : 0; }
  else if (n.startsWith('hurt')) { f = 'hurt'; const k = u < 0.5 ? 1 : 0; ox = -d * (n === 'hurt_heavy' ? 3 : n === 'hurt_light' ? 1 : 2) * k; flash = u < 0.18 ? 1 : 0; }
  else if (n.startsWith('atk') || n === 'cast' || n === 'atk_throw') { f = u < 0.35 ? 'atk0' : u < 0.62 ? 'atk1' : 'atk2'; ox = f === 'atk1' ? d * 3 : f === 'atk0' ? -d : 0; }
  else if (n.startsWith('walk')) f = 'walk' + (Math.floor(t * 8) % 4);
  else { const k = Math.floor(t * 2.5); f = (k % 2) ? 'idle1' : 'idle0'; if (k % 9 === 4) f = 'blink'; }
  const i = FR.indexOf(f);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = false;
  const x = Math.round(bx) + ox * SC, y = Math.round(by) + oy * SC;
  ctx.translate(x, y); if (m.flip) ctx.scale(-1, 1);
  if (flash) ctx.filter = 'brightness(3) saturate(0)';
  ctx.drawImage(im, i * CELL, 0, CELL, CELL, -CELL / 2 * SC, -(CELL - 1) * SC, CELL * SC, CELL * SC);
  ctx.restore();
}

// ── 바닥·벽: 계층 시트(바닥 8, 벽면 4, 벽 위 2)에서 칸마다 골라 쓴다 ──
const TP = 26, tileMemo = new Map();
const h2 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return (h ^ (h >>> 16)) >>> 0; };
function cut(pal, idx, key, post) {
  const im = sheet('tiles/' + pal); if (!im) return null; key = pal + ':' + key;
  let c = tileMemo.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = TP; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(im, idx * TP, 0, TP, TP, 0, 0, TP, TP); if (post) post(g); tileMemo.set(key, c); return c;
}
if (DOT_ON) {
  const base = { ...TileArt };
  TileArt.floor = (pal, x, y) => { const v = h2(x, y, 1) % 8; return cut(pal, v, 'f' + v) || base.floor(pal, x, y); };
  TileArt.wallFace = (pal, x, y) => { const v = 8 + h2(x, y, 2) % 4; return cut(pal, v, 'w' + v) || base.wallFace(pal, x, y); };
  TileArt.wallTop = (pal, m, x, y) => { const v = 12 + h2(x, y, 3) % 2; return cut(pal, v, 't' + v + ':' + m, g => {
    // 바닥과 닿은 쪽에 1칸 밝은 테두리
    g.fillStyle = 'rgba(255,240,220,0.16)';
    if (m & 1) g.fillRect(0, 0, TP, 1); if (m & 2) g.fillRect(TP - 1, 0, 1, TP); if (m & 4) g.fillRect(0, TP - 1, TP, 1); if (m & 8) g.fillRect(0, 0, 1, TP);
  }) || base.wallTop(pal, m, x, y); };
}
