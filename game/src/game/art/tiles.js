// 타일 그림 (52×52). 모두 코드로 그린다. 같은 칸은 위치 해시로 늘 같은 변형이 나온다.
import { Pix, mix, fbm, bayer } from '../../engine/pixel.js';
import { RNG, hash2 } from '../../engine/rng.js';
import { palette, M } from './palettes.js';
import { CFG } from '../config.js';

const S = CFG.TILE;
const cache = new Map();
const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

// 바닥 돌 (2026-12-30 다시 그림): SD 픽셀 캐릭터에 맞춰 깔끔한 판석. 칸을 2×2 판석으로 나누되 가끔 합쳐 격자 티를 줄이고,
// 판석마다 윗·왼쪽은 밝은 테, 아래·오른쪽은 어두운 테(베벨)를 2단으로 넣는다. 질감은 아주 옅게, 금은 드물게.
function floorPix(pal, v) {
  const p = new Pix(S, S); p.cel = true; const r = new RNG(`floor2:${pal.name}:${v}`);
  p.fill(0, 0, S, S, pal.mortar[1]);
  const h = S >> 1; let rects;
  const k = r.int(0, 5);
  if (k === 0) rects = [[0, 0, S, S]];
  else if (k === 1) rects = [[0, 0, S, h], [0, h, h, S - h], [h, h, S - h, S - h]];
  else if (k === 2) rects = [[0, 0, h, S], [h, 0, S - h, h], [h, h, S - h, S - h]];
  else rects = [[0, 0, h, h], [h, 0, S - h, h], [0, h, h, S - h], [h, h, S - h, S - h]];
  const vault = pal.name === 'vault';
  for (const [x, y, w, hh] of rects) {
    const base = r.chance(0.25) ? pal.floor2 : pal.floor; const tone = 2 + (r.chance(0.2) ? 1 : 0);
    const x0 = x + 1, y0 = y + 1, x1 = x + w - 2, y1 = y + hh - 2;
    p.fill(x0, y0, x1 - x0 + 1, y1 - y0 + 1, base[tone]);
    // 가운데를 아주 살짝 밝게 (판석이 볼록해 보이게)
    for (let yy = y0 + 3; yy <= y1 - 3; yy++) for (let xx = x0 + 3; xx <= x1 - 3; xx++) { const n = fbm(xx / 6 + v * 3.1, yy / 6, 5 + v); if (n > 0.66) p.px(xx, yy, base[tone + 1]); else if (n < 0.24) p.px(xx, yy, base[Math.max(1, tone - 1)]); }
    // 베벨: 위·왼쪽 밝게, 아래·오른쪽 어둡게
    for (let xx = x0; xx <= x1; xx++) { p.px(xx, y0, base[tone + 2]); p.px(xx, y1, base[Math.max(0, tone - 2)]); p.px(xx, y1 - 1, base[tone - 1]); }
    for (let yy = y0; yy <= y1; yy++) { p.px(x0, yy, base[tone + 1]); p.px(x1, yy, base[Math.max(0, tone - 2)]); }
    p.px(x0, y0, base[tone + 3] || base[5]);
    // 모서리 깎기
    for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) p.px(cx, cy, pal.mortar[2]);
    if (r.chance(0.12)) { let cx = x0 + r.int(4, Math.max(5, w - 8)), cy = y0 + r.int(4, Math.max(5, hh - 8)); for (let q = 0; q < r.int(4, 8); q++) { p.px(cx, cy, base[0]); cx += r.int(0, 1); cy += r.int(-1, 1); if (cx > x1 - 2 || cy < y0 + 2 || cy > y1 - 2) break; } }
    if (vault && r.chance(0.3)) { const gx = x0 + (w >> 1) - 2, gy = y0 + (hh >> 1) - 2; p.fill(gx, gy, 3, 3, M.gold[3]); p.px(gx, gy, M.gold[5]); }
  }
  return p;
}
function wallFace(pal, v, kind = 'brick') {
  // 정면 벽: 위 8px는 벽 윗면 테두리, 아래는 벽돌. 3/4 시점(픽셀 던전과 같은 시점)
  const p = new Pix(S, S); p.cel = true; const r = new RNG(`wall:${pal.name}:${v}:${kind}`);
  p.fill(0, 0, S, S, pal.mortar[1]);
  const camp = pal.name === 'camp';
  if (camp) { // 나무 말뚝 울타리
    let x = 0; while (x < S) { const w = r.int(9, 13); p.rect(x, 6, w - 1, S - 6, M.wood, { v: 0.5 + r.float() * 0.1, bevel: 0.25, tex: 0.225, texScale: 1.6, gradX: 0.35, seed: r.int(0, 99) }); p.line(x + 2, 6 + r.int(4, 30), x + 2, S, M.wood[1]); x += w; }
    p.rect(0, 20, S, 5, M.darkSteel, { v: 0.45, bevel: 0.2 });
  } else {
    const rows = 4, bh = Math.floor((S - 6) / rows);
    for (let row = 0; row < rows; row++) {
      const y0 = 6 + row * bh; let x = row % 2 ? -r.int(8, 14) : -r.int(0, 5);
      while (x < S) { const w = r.int(13, 20); p.rect(x + 1, y0 + 1, w - 2, bh - 2, pal.wall, { v: 0.48 + r.float() * 0.14 - row * 0.03, bevel: 0.2, tex: 0.135, texScale: 3, seed: r.int(0, 99) }); x += w; }
    }
  }
  // 윗면 테두리(캡)
  p.rect(0, 0, S, 7, pal.wallTop, { v: 0.75, bevel: 0.15, tex: 0.09 });
  for (let x = 0; x < S; x++) p.px(x, 7, pal.mortar[0]);
  // 아래로 갈수록 어둡게 (바닥과 만나는 곳)
  for (let y = S - 5; y < S; y++) for (let x = 0; x < S; x++) { const c = p.get(x, y); if (c && bayer(x, y) < (y - (S - 5)) / 6) p.px(x, y, mix(c, [0, 0, 0], 0.35)); }
  if (pal.name === 'sewer' && r.chance(0.5)) { // 물때·이끼 흘러내림
    const x0 = r.int(4, S - 8); for (let y = 8; y < S; y++) { const w = Math.max(0, 4 - Math.floor((y - 8) / 9)); for (let k = 0; k < w; k++) p.px(x0 + k + ((y >> 3) & 1), y, pal.moss[1 + (k === 1 ? 1 : 0)]); }
  }
  if (pal.name === 'crypt' && r.chance(0.4)) { const cx = r.int(10, S - 10), cy = r.int(18, 34); p.ellipse(cx, cy, 5, 4, M.bone, { amb: 0.3 }); p.px(cx - 2, cy, [20, 16, 24]); p.px(cx + 1, cy, [20, 16, 24]); p.px(cx - 1, cy + 2, [40, 30, 30]); }
  if (pal.name === 'vault' && r.chance(0.5)) { const cx = r.int(8, S - 8); p.rect(cx - 3, 14, 6, 26, M.gold, { v: 0.6, bevel: 0.3 }); }
  if (pal.name === 'cursed' && r.chance(0.4)) { const cx = r.int(8, S - 8), cy = r.int(16, 40); for (let k = 0; k < 7; k++) p.px(cx + Math.round(Math.cos(k) * 4), cy + Math.round(Math.sin(k * 1.7) * 4), pal.accent[4]); p.glow(cx, cy, 6, [255, 80, 160], 0.5); }
  return p;
}

// 벽 윗면 (아래가 벽인 벽). mask 비트: 1=위,2=오른쪽,4=아래,8=왼쪽 이 바닥 쪽(테두리를 그림)
function wallTop(pal, mask, v) {
  const p = new Pix(S, S); p.cel = true; const r = new RNG(`top:${pal.name}:${v}`);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const n = fbm(x / 5 + v * 7, y / 5, 3); p.px(x, y, pal.wallTop[n > 0.62 ? 2 : n > 0.4 ? 1 : 0]); }
  const edge = pal.wallTop[3], hi = pal.wallTop[4];
  if (mask & 1) { p.fill(0, 0, S, 3, edge); p.fill(0, 0, S, 1, hi); }
  if (mask & 8) { p.fill(0, 0, 3, S, edge); p.fill(0, 0, 1, S, hi); }
  if (mask & 2) p.fill(S - 3, 0, 3, S, edge);
  if (mask & 4) p.fill(0, S - 3, S, 3, edge);
  void r; return p;
}

function waterPix(pal, frame, mask) {
  const p = new Pix(S, S); p.cel = true; const t = frame * 0.9;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = fbm(x / 9 + t * 0.6, y / 6 + Math.sin(t + x / 13) * 0.3, 21, 3); const w = Math.sin((x * 0.25 + y * 0.6) + t * 2 + n * 4);
    let v = 0.35 + n * 0.25 + (w > 0.92 ? 0.3 : 0); const c = p.shadeAt(x, y, pal.water, v); p.px(x, y, c);
  }
  // 물가: 땅과 닿는 쪽 테두리를 밝게(거품) + 안쪽 그림자
  const foam = pal.water[5];
  const edgeFn = [(x, y) => y, (x, y) => S - 1 - x, (x, y) => S - 1 - y, (x, y) => x];
  for (let b = 0; b < 4; b++) if (mask & (1 << b)) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = edgeFn[b](x, y); if (d < 2) p.px(x, y, foam); else if (d < 4 && bayer(x + frame, y) > 0.4) p.px(x, y, pal.water[4]); else if (d < 7 && b === 0) p.px(x, y, mix(p.get(x, y), [0, 0, 0], 0.3));
  }
  return p;
}

function grassPix(pal, v, trampled) {
  const p = floorPix(pal, v % 4).clone(); const r = new RNG(`grass:${pal.name}:${v}:${trampled}`);
  const blades = trampled ? 40 : 95;
  for (let k = 0; k < blades; k++) {
    const x = r.int(0, S - 1), y = r.int(trampled ? 20 : 6, S - 1); const h = trampled ? r.int(3, 6) : r.int(10, 22); const lean = (r.float() - 0.5) * (trampled ? 10 : 6);
    for (let i = 0; i < h; i++) { const t = i / h; const xx = Math.round(x + lean * t * t), yy = y - i; const tone = Math.min(5, 1 + Math.floor(t * 4) + (r.chance(0.2) ? 1 : 0)); p.px(xx, yy, pal.grass[tone]); if (i < h * 0.4 && !trampled) p.px(xx + 1, yy, pal.grass[Math.max(0, tone - 1)]); }
  }
  if (!trampled && r.chance(0.4)) { const fx = r.int(6, S - 6), fy = r.int(8, 30); p.px(fx, fy, pal.accent[5]); p.px(fx + 1, fy, pal.accent[4]); p.px(fx, fy + 1, pal.accent[3]); }
  return p;
}

function doorPix(pal, open, arch) {
  const p = wallFace(pal, 99, 'door').clone();
  // 문틀
  const x0 = 10, x1 = S - 10, top = 9;
  if (arch || open) {
    for (let y = top; y < S; y++) for (let x = x0; x < x1; x++) { const d = Math.min(1, (y - top) / 40); p.px(x, y, mix([6, 5, 10], pal.fog, 0.3 + d * 0.2)); }
    p.rect(x0 - 4, top - 2, 4, S - top + 2, pal.wall, { v: 0.7, bevel: 0.25 }); p.rect(x1, top - 2, 4, S - top + 2, pal.wall, { v: 0.45, bevel: 0.25 });
    p.rect(x0 - 5, top - 4, x1 - x0 + 10, 5, pal.wallTop, { v: 0.85, bevel: 0.2 });
    if (open && !arch) p.rect(x0 - 1, top, 4, S - top, M.wood, { v: 0.35, bevel: 0.2 });
    return p;
  }
  p.rect(x0 - 4, top - 3, x1 - x0 + 8, S - top + 3, M.darkLeather, { v: 0.4, bevel: 0.2 });
  for (let k = 0; k < 4; k++) p.rect(x0 + k * 8, top, 8, S - top, M.wood, { v: 0.5 + (k % 2) * 0.06, bevel: 0.22, tex: 0.203, texScale: 1.4, seed: k });
  for (const yy of [top + 7, S - 12]) p.rect(x0, yy, x1 - x0, 4, M.darkSteel, { v: 0.55, bevel: 0.3 });
  p.ellipse(x1 - 7, (top + S) / 2 + 2, 2.5, 2.5, M.gold, { amb: 0.3 });
  return p;
}

function stairsPix(pal, down) {
  const p = floorPix(pal, 1).clone();
  if (down) {
    for (let i = 0; i < 6; i++) { const y = 6 + i * 7; const inset = i * 2.5; p.rect(6 + inset, y, S - 12 - inset * 2, 7, pal.floor, { v: 0.6 - i * 0.09, bevel: 0.2 }); p.fill(Math.round(6 + inset), y + 5, Math.round(S - 12 - inset * 2), 2, mix(pal.mortar[0], [0, 0, 0], 0.4 + i * 0.1)); }
    p.rect(4, 4, 3, S - 8, pal.wall, { v: 0.6, bevel: 0.2 }); p.rect(S - 7, 4, 3, S - 8, pal.wall, { v: 0.4, bevel: 0.2 });
    for (let y = 30; y < S - 4; y++) for (let x = 8; x < S - 8; x++) if (bayer(x, y) < (y - 30) / 22) p.px(x, y, [5, 4, 8]);
  } else {
    for (let i = 0; i < 6; i++) { const y = S - 10 - i * 7; p.rect(8 + i, y, S - 16 - i * 2, 8, pal.floor, { v: 0.4 + i * 0.07, bevel: 0.25 }); }
    p.rect(5, 2, 3, S - 4, M.wood, { v: 0.5, bevel: 0.2 }); p.rect(S - 8, 2, 3, S - 4, M.wood, { v: 0.4, bevel: 0.2 });
    p.glow(S / 2, 6, 14, [255, 230, 180], 0.35);
  }
  return p;
}

function carpetPix(pal, v) {
  const p = new Pix(S, S); p.cel = true; const col = pal.name === 'vault' ? M.cloth : pal.name === 'crypt' ? M.clothPurple : M.cloth;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const pat = ((x + y) % 12 < 2 || (x - y + 120) % 12 < 2) ? 0.62 : 0.42; p.px(x, y, p.shadeAt(x, y, col, pat + (fbm(x / 3, y / 3, v) - 0.5) * 0.2)); }
  p.fill(0, 0, S, 3, M.gold[3]); p.fill(0, S - 3, S, 3, M.gold[2]);
  return p;
}

// 높이가 있는 물체(기둥 등): 52×88로 그려 아래를 칸에 맞춘다
function pillarPix(pal) {
  const p = new Pix(S, 88); p.cel = true; const base = pal.name === 'vault' ? M.gold : pal.wall;
  p.ellipse(S / 2, 80, 20, 6, pal.mortar, { amb: 0.2, flat: 0.1 });
  p.rect(9, 70, 34, 10, base, { v: 0.5, bevel: 0.25 });
  p.capsule(S / 2, 18, S / 2, 70, 13, 14, base, { tex: 0.113, texScale: 2.5 });
  for (let k = 0; k < 4; k++) p.line(S / 2 - 8 + k * 5, 20, S / 2 - 8 + k * 5, 68, base[1 + (k === 1 ? 2 : 0)]);
  p.rect(7, 8, 38, 10, base, { v: 0.62, bevel: 0.3 });
  p.outline(null, { inner: false });
  return p;
}

export const TileArt = {
  floor: (pal, x, y) => memo(`f:${pal}:${Math.floor(hash2(x, y, 1) * 6)}`, () => floorPix(palette(pal), Math.floor(hash2(x, y, 1) * 6)).toCanvas()),
  wallFace: (pal, x, y) => memo(`wf:${pal}:${Math.floor(hash2(x, y, 2) * 5)}`, () => wallFace(palette(pal), Math.floor(hash2(x, y, 2) * 5)).toCanvas()),
  wallTop: (pal, mask, x, y) => memo(`wt:${pal}:${mask}:${Math.floor(hash2(x, y, 3) * 3)}`, () => wallTop(palette(pal), mask, Math.floor(hash2(x, y, 3) * 3)).toCanvas()),
  water: (pal, frame, mask) => memo(`w:${pal}:${frame}:${mask}`, () => waterPix(palette(pal), frame, mask).toCanvas()),
  grass: (pal, x, y, trampled) => memo(`g:${pal}:${Math.floor(hash2(x, y, 4) * 4)}:${trampled}`, () => grassPix(palette(pal), Math.floor(hash2(x, y, 4) * 4), trampled).toCanvas()),
  door: (pal, open, arch) => memo(`d:${pal}:${open}:${arch}`, () => doorPix(palette(pal), open, arch).toCanvas()),
  stairs: (pal, down) => memo(`s:${pal}:${down}`, () => stairsPix(palette(pal), down).toCanvas()),
  carpet: (pal, x, y) => memo(`c:${pal}:${(x + y) & 1}`, () => carpetPix(palette(pal), (x + y) & 1).toCanvas()),
  pillar: (pal) => memo(`p:${pal}`, () => pillarPix(palette(pal)).toCanvas()),
};
