// SD(2~2.5등신) 주인공 그림과 모션. 이미지 파일 없이 Canvas2D 곡선으로 그리고, 프레임은 처음 쓸 때 만들어 둔다.
// 좌표: 80x80 논리 칸, 오른쪽을 보는 3/4 시점, 발은 y=77. 실제 캔버스는 SD_RES배.
import { CFG } from '../config.js';

export const SD_RES = 3;
export const SD_CLASSES = ['warrior', 'rogue', 'mage', 'paladin'];
const U = CFG.UNIT || 80; const FPS = 12; const LW = 0.75;

// ───────── 색 ─────────
const hx = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// [기본, 그늘, 밝은 쪽, 선]: 그늘은 보랏빛으로 어둡게, 선은 같은 색 계열로 아주 어둡게
function pal(h, { shade = 0.28, light = 0.35, line = 0.62 } = {}) {
  const c = hx(h); const sh = mix(mix(c, [70, 40, 110], 0.35), [0, 0, 0], shade); const li = mix(c, [255, 255, 240], light); const ln = mix(mix(c, [40, 20, 50], 0.5), [0, 0, 0], line);
  return [css(c), css(sh), css(li), css(ln)];
}
const SKIN = ['rgb(255,227,211)', 'rgb(242,190,172)', 'rgb(255,242,234)', 'rgb(150,86,80)'];
const WHITE = pal(0xf6f4fa, { shade: 0.12 }); const BLACK = pal(0x2a2433, { light: 0.18, line: 0.5 }); const GOLD = pal(0xe8b840); const STEEL = pal(0xb8c2d0, { shade: 0.2 });

// ───────── 네 주인공 ─────────
const HEROES = {
  warrior: { hair: pal(0xd23a44), eye: [0xffc030, 0x9a4a10], style: 'side', hairLen: 44, top: WHITE, plate: STEEL, trim: pal(0xc8303a), skirt: pal(0xc8303a), sleeve: WHITE, glove: STEEL, thigh: SKIN, shin: STEEL, boot: pal(0x7d8798), acc: 'scarf', accC: pal(0xd8303a), weapon: 'greatsword' },
  rogue: { hair: pal(0xc4bdea, { shade: 0.3 }), eye: [0xb070ff, 0x4a1a90], style: 'pony', hairLen: 46, top: pal(0x1f6a70), plate: pal(0x2b8a8a), trim: pal(0xc0a060), skirt: BLACK, shorts: true, sleeve: pal(0x1f6a70), glove: BLACK, thigh: BLACK, shin: BLACK, boot: pal(0x3a2e3a), acc: 'hood', accC: pal(0x1a5a60), weapon: 'daggers' },
  mage: { hair: pal(0x92ccff, { shade: 0.3 }), eye: [0x40e0ff, 0x1050a0], style: 'twin', hairLen: 52, top: pal(0x2c3480), plate: WHITE, trim: GOLD, skirt: pal(0x2c3480), longSkirt: true, sleeve: pal(0x2c3480), wide: true, glove: SKIN, thigh: pal(0x2c3480), shin: pal(0x2c3480), stripes: true, boot: pal(0x8a5a32), acc: 'hat', accC: pal(0x2a2e6e), weapon: 'staff', cape: pal(0x2c3480) },
  paladin: { hair: pal(0xf6d264, { shade: 0.3, light: 0.45 }), eye: [0x40d080, 0x0a6a3a], style: 'braid', hairLen: 50, top: WHITE, plate: GOLD, trim: GOLD, skirt: WHITE, longSkirt: true, sleeve: WHITE, glove: GOLD, thigh: WHITE, shin: WHITE, boot: GOLD, acc: 'tiara', accC: GOLD, weapon: 'mace', cape: WHITE, gem: pal(0x3a7aff) },
};

// ───────── 도형 도우미 ─────────
const P = () => new Path2D();
function capsule(x1, y1, x2, y2, r1, r2) {
  const a = Math.atan2(y2 - y1, x2 - x1); const p = P(); p.arc(x1, y1, r1, a + Math.PI / 2, a - Math.PI / 2); p.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2); p.closePath(); return p;
}
function ell(x, y, rx, ry, rot = 0) { const p = P(); p.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2); return p; }
// 칠하기: 기본색 → 왼쪽 아래 그늘(셀) → 오른쪽 위 밝은 띠 → 외곽선
function cel(ctx, p, c, { d = 1.3, hi = true, line = true, lw = LW } = {}) {
  ctx.fillStyle = c[0]; ctx.fill(p);
  ctx.save(); ctx.clip(p);
  const s = P(); s.rect(-200, -200, 500, 500); s.addPath(p, new DOMMatrix([1, 0, 0, 1, d * 0.8, -d])); ctx.fillStyle = c[1]; ctx.fill(s, 'evenodd');
  if (hi && c[2]) { const h = P(); h.rect(-200, -200, 500, 500); h.addPath(p, new DOMMatrix([1, 0, 0, 1, -d * 0.45, d * 0.55])); ctx.globalAlpha = 0.55; ctx.fillStyle = c[2]; ctx.fill(h, 'evenodd'); }
  ctx.restore();
  if (line) { ctx.lineWidth = lw; ctx.strokeStyle = c[3]; ctx.stroke(p); }
}
const dir = (a) => [Math.sin(a), Math.cos(a)]; // 0 = 아래, +π/2 = 앞(오른쪽), π = 위
const dcache = new Map();
function darker(c) { if (dcache.has(c)) return dcache.get(c); const d = c.map((s) => s.replace(/rgba?\(([\d.]+),([\d.]+),([\d.]+)/, (_, r, g, b) => `rgba(${r * 0.8},${g * 0.78},${b * 0.86}`).replace(/\)$/, s.startsWith('rgba') ? ')' : ',1)')); dcache.set(c, d); return d; }

// ───────── 머리카락 ─────────
function star(ctx, x, y, R, r, c) { const p = P(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r : R; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (i) p.lineTo(px, py); else p.moveTo(px, py); } p.closePath(); cel(ctx, p, c, { d: 0.5, lw: 0.5 }); }
function twinTail(ctx, c) {
  const t = P(); t.moveTo(1, -2); t.bezierCurveTo(-7, 2, -9, 14, -6, 22); t.quadraticCurveTo(-4, 27, -7, 31); t.quadraticCurveTo(0, 28, 0, 20); t.bezierCurveTo(1, 11, 3, 4, 4, 1); t.closePath(); cel(ctx, t, c, { d: 1.3 });
  star(ctx, 1, -1, 3, 1.4, GOLD);
}
function hairBack(ctx, h, q) {
  const c = h.hair; const sw = (q.hair || 0) + (q.lean || 0) * 0.6; const L = h.hairLen;
  const p = P(); p.moveTo(26, 33); p.bezierCurveTo(23, 15, 59, 14, 56.5, 33);
  p.bezierCurveTo(57, L - 6, 53, L, 50, L - 1); p.quadraticCurveTo(46, L - 5, 42, L + 1); p.quadraticCurveTo(37, L - 4, 33, L); p.quadraticCurveTo(28, L - 3, 27, L - 6); p.bezierCurveTo(25, 42, 25.5, 38, 26, 33); p.closePath();
  cel(ctx, p, darker(c), { d: 1.6 });
  ctx.save();
  if (h.style === 'side') { ctx.translate(29, 21); ctx.rotate(-0.25 + sw); const t = P(); t.moveTo(0, -2); t.bezierCurveTo(-9, -4, -14, 8, -11, 22); t.quadraticCurveTo(-10, 28, -6, 31); t.quadraticCurveTo(-7, 24, -3, 16); t.bezierCurveTo(-1, 9, 2, 3, 3, 1); t.closePath(); cel(ctx, t, c, { d: 1.4 }); cel(ctx, ell(0, 0, 2.4, 2.2), GOLD, { d: 0.6 }); }
  if (h.style === 'pony') { ctx.translate(30, 36); ctx.rotate(0.1 + sw); const t = P(); t.moveTo(1, -3); t.bezierCurveTo(-8, 2, -10, 14, -7, 24); t.quadraticCurveTo(-5, 30, -9, 34); t.quadraticCurveTo(-1, 31, -1, 22); t.bezierCurveTo(0, 12, 3, 4, 4, 0); t.closePath(); cel(ctx, t, c, { d: 1.4 }); cel(ctx, ell(0.5, -1, 2.2, 1.8), h.accC, { d: 0.6 }); }
  if (h.style === 'twin') { ctx.translate(28, 27); ctx.rotate(0.15 + sw); twinTail(ctx, c); }
  if (h.style === 'braid') { ctx.translate(31, 36); ctx.rotate(0.05 + sw * 0.7); for (let i = 0; i < 6; i++) cel(ctx, ell(-1.2 + Math.sin(i * 1.3) * 0.6, i * 3.6, 2.8 - i * 0.18, 2.3, 0.3 * (i % 2 ? 1 : -1)), c, { d: 0.8 }); cel(ctx, ell(-1, 21.5, 1.8, 1.2), h.gem, { d: 0.5 }); const tip = P(); tip.moveTo(-3, 22); tip.quadraticCurveTo(-1, 27, -2.5, 29); tip.quadraticCurveTo(1, 26, 1, 22); tip.closePath(); cel(ctx, tip, c, { d: 0.6 }); }
  ctx.restore();
}
function hairFront(ctx, h, q) {
  const c = h.hair;
  const tips = [[51.5, 31.6], [47.6, 30.4], [44, 32.4], [40.2, 30.2], [36.4, 31.8], [33, 30.4]];
  const roots = [[53.6, 26.5], [49.6, 25.8], [45.8, 26.4], [42, 25.6], [38.2, 26.2], [34.6, 25.8], [31.2, 27]];
  const p = P(); p.moveTo(26.4, 39);
  p.bezierCurveTo(23.5, 24, 31, 17, 41.5, 17); p.bezierCurveTo(52, 17, 59, 24, 56.3, 39);
  p.quadraticCurveTo(56.6, 44, 55, 47.5); p.quadraticCurveTo(53.2, 42, 52.8, 35.5);
  p.lineTo(roots[0][0], roots[0][1]);
  for (let i = 0; i < tips.length; i++) { const [tx, ty] = tips[i], [rx, ry] = roots[i], [nx, ny] = roots[i + 1]; p.quadraticCurveTo(rx + 0.6, (ry + ty) / 2 + 1, tx, ty); p.quadraticCurveTo(nx + 1.4, (ny + ty) / 2, nx, ny); }
  p.quadraticCurveTo(30.4, 38, 29.4, 45.5); p.quadraticCurveTo(27, 42, 26.4, 39); p.closePath();
  cel(ctx, p, c, { d: 1.2 });
  ctx.strokeStyle = c[1]; ctx.lineWidth = 0.55; ctx.lineCap = 'round';
  for (const [tx, ty] of tips.slice(1, 5)) { ctx.beginPath(); ctx.moveTo(tx + 1.3, ty - 4.5); ctx.quadraticCurveTo(tx + 1.6, ty - 2, tx + 0.6, ty - 0.8); ctx.stroke(); }
  // 윤기(천사 고리)
  ctx.save(); ctx.clip(p); const g = P(); g.ellipse(42, 23.5, 12.5, 4.2, -0.06, Math.PI * 1.05, Math.PI * 1.95); g.ellipse(42, 25.2, 11, 3.2, -0.06, Math.PI * 1.95, Math.PI * 1.05, true); g.closePath(); ctx.fillStyle = c[2]; ctx.globalAlpha = 0.85; ctx.fill(g);
  ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(46.5, 20.6, 2.2, 0.8); ctx.fillRect(36, 21.2, 1.4, 0.7); ctx.restore();
  // 바보털
  const a = P(); a.moveTo(41, 18); a.bezierCurveTo(41, 13, 46, 10, 48, 12.5); a.bezierCurveTo(45.5, 11.8, 43, 13.5, 42.6, 18); a.closePath(); cel(ctx, a, c, { d: 0.5, lw: 0.6 });
  if (h.style === 'twin') { ctx.save(); ctx.translate(55, 27); ctx.rotate(-0.12 + (q.hair || 0) * 0.8 + (q.lean || 0) * 0.5); ctx.scale(-1, 1); twinTail(ctx, c); ctx.restore(); }
}
function accessory(ctx, h, q) {
  if (h.acc === 'hat') {
    ctx.save(); ctx.translate(41, 21); ctx.rotate(-0.1 + (q.hair || 0) * 0.3);
    cel(ctx, ell(0, 0.5, 19.5, 4.6), h.accC, { d: 1 });
    const cone = P(); cone.moveTo(-11, 0); cone.bezierCurveTo(-9, -10, -6, -17, -6, -20); cone.quadraticCurveTo(-11, -22, -16, -18 + Math.sin((q.hair || 0) * 3) * 1.5); cone.quadraticCurveTo(-7, -26, -2, -20); cone.bezierCurveTo(2, -14, 8, -8, 11, 0); cone.closePath(); cel(ctx, cone, h.accC, { d: 1.4 });
    const band = P(); band.moveTo(-11, -0.5); band.quadraticCurveTo(0, -4.5, 11, -0.5); band.lineTo(10.2, -3); band.quadraticCurveTo(0, -7, -10.2, -3); band.closePath(); cel(ctx, band, GOLD, { d: 0.5, lw: 0.5 });
    star(ctx, 3, -9.5, 2.6, 1.1, GOLD); ctx.restore();
  }
  if (h.acc === 'tiara') { const t = P(); t.moveTo(33, 20.5); t.quadraticCurveTo(41.5, 15, 50, 20.5); t.lineTo(48.5, 21.5); t.lineTo(45.5, 17.6); t.lineTo(43.5, 19.2); t.lineTo(41.5, 14.2); t.lineTo(39.5, 19.2); t.lineTo(37.5, 17.6); t.lineTo(34.5, 21.5); t.closePath(); cel(ctx, t, GOLD, { d: 0.5, lw: 0.55 }); cel(ctx, ell(41.5, 18.4, 1.1, 1.1), h.gem, { d: 0.3, lw: 0.4 }); }
}

// ───────── 얼굴 ─────────
function face(ctx, h, q) {
  const f = P(); f.moveTo(28.5, 33); f.bezierCurveTo(28.5, 21, 53.8, 21, 53.8, 33); f.bezierCurveTo(53.8, 40.5, 49.5, 45.8, 44, 45.8); f.bezierCurveTo(36, 45.8, 28.5, 41, 28.5, 33); f.closePath();
  ctx.fillStyle = SKIN[0]; ctx.fill(f); ctx.save(); ctx.clip(f);
  ctx.fillStyle = SKIN[1]; ctx.beginPath(); ctx.ellipse(41.5, 26, 14, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(242,190,172,0.6)'; ctx.beginPath(); ctx.ellipse(30, 38, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); ctx.lineWidth = LW; ctx.strokeStyle = SKIN[3]; ctx.stroke(f);
  const bl = 0.32 + (q.blush || 0) * 0.45; ctx.fillStyle = `rgba(255,120,140,${bl})`; ctx.beginPath(); ctx.ellipse(49.2, 40.4, 2.7, 1.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(34.6, 40.4, 2, 1.1, 0, 0, Math.PI * 2); ctx.fill();
  if ((q.blush || 0) > 0.3) { ctx.strokeStyle = `rgba(230,80,100,${q.blush})`; ctx.lineWidth = 0.4; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(47.8 + k * 1.1, 41); ctx.lineTo(48.6 + k * 1.1, 39.8); ctx.stroke(); } }
  eye(ctx, h, q, 46.6, 36.2, 1); eye(ctx, h, q, 37, 36.2, 0.72);
  mouth(ctx, q.mouth || 'smile', 44.4, 42.3);
  if (q.tear > 0.05) { ctx.fillStyle = `rgba(140,200,255,${0.85 * q.tear})`; const t = P(); t.moveTo(49.6, 39.5); t.quadraticCurveTo(51, 42.5 + q.tear * 2, 49.6, 43.5 + q.tear * 2); t.quadraticCurveTo(48.2, 42.5 + q.tear * 2, 49.6, 39.5); ctx.fill(t); }
}
function eye(ctx, h, q, cx, cy, w) {
  const ex = q.eyes || 'open'; const dark = 'rgb(58,30,46)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const s = w === 1 ? 1 : -1;
  const brow = (dy = 0, tilt = 0) => { ctx.strokeStyle = 'rgba(90,50,60,0.85)'; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(cx - 2.6 * w, cy - 6.2 + dy - tilt); ctx.quadraticCurveTo(cx, cy - 7 + dy, cx + 2.8 * w, cy - 6.3 + dy + tilt); ctx.stroke(); };
  const arc = (up) => { ctx.strokeStyle = dark; ctx.lineWidth = 1.05; ctx.beginPath(); ctx.moveTo(cx - 3 * w, cy + 0.5); ctx.quadraticCurveTo(cx, cy + (up ? -3.5 : 2.2), cx + 3 * w, cy + 0.5); ctx.stroke(); };
  if (ex === 'closed') { arc(false); brow(1); return; }
  if (ex === 'happy') { arc(true); brow(-0.5); return; }
  if (ex === 'wince') { ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - 2.6 * w * s, cy - 2.4); ctx.lineTo(cx + 2.2 * w * s, cy); ctx.lineTo(cx - 2.6 * w * s, cy + 2.2); ctx.stroke(); brow(1.2, 1.2 * s); return; }
  if (ex === 'dizzy') { ctx.strokeStyle = dark; ctx.lineWidth = 0.6; ctx.beginPath(); for (let a = 0; a < 14; a += 0.3) { const r = 0.25 * a * w; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.stroke(); return; }
  const rx = 3 * w, ry = 4.3; const wide = ex === 'wide'; const lid = ex === 'half' ? 0.5 : ex === 'focus' ? 0.22 : ex === 'angry' ? 0.28 : 0;
  ctx.save();
  const sc = ell(cx, cy + 0.2, rx, ry); ctx.fillStyle = '#fffdfd'; ctx.fill(sc); ctx.clip(sc);
  const ir = wide ? 0.62 : 1; const ic = hx(h.eye[0]), id = hx(h.eye[1]);
  const gr = ctx.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, css(mix(id, [0, 0, 0], 0.35))); gr.addColorStop(0.45, css(id)); gr.addColorStop(0.8, css(ic)); gr.addColorStop(1, css(mix(ic, [255, 255, 255], 0.5)));
  ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(cx + 0.3 * w, cy + 0.5, 2.55 * w * ir, 3.9 * ir, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = css(mix(id, [0, 0, 0], 0.55)); ctx.beginPath(); ctx.ellipse(cx + 0.3 * w, cy + 0.1, 1.2 * w * ir, 1.9 * ir, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.ellipse(cx - 0.8 * w, cy - 1.6, 1.15 * w, 1.25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 1.2 * w, cy + 2.1, 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(cx + 0.3 * w, cy + 2.6, 1.6 * w, 0.8, 0, 0, Math.PI * 2); ctx.fill();
  if (lid) { ctx.fillStyle = SKIN[0]; ctx.fillRect(cx - 4 * w, cy - ry - 1, 8 * w, ry * 2 * lid + 0.6); }
  ctx.restore();
  const ly = cy - ry + 0.4 + ry * 2 * lid; const tilt = ex === 'angry' ? 1.6 * s : 0;
  ctx.fillStyle = dark; const lp = P(); lp.moveTo(cx - 3.4 * w, ly + 1.6 - tilt); lp.quadraticCurveTo(cx - 0.5 * w, ly - 1.6, cx + 3.3 * w, ly + 0.5 + tilt); lp.lineTo(cx + 4.3 * w, ly - 0.4 + tilt); lp.lineTo(cx + 3.6 * w, ly + 1.4 + tilt); lp.quadraticCurveTo(cx - 0.4 * w, ly - 0.2, cx - 3.4 * w, ly + 2.4 - tilt); lp.closePath(); ctx.fill(lp);
  ctx.strokeStyle = 'rgba(58,30,46,0.5)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(cx - 1.5 * w, cy + ry + 0.2); ctx.lineTo(cx + 2 * w, cy + ry); ctx.stroke();
  if (ex === 'sad') brow(-0.8, -1.4 * s); else if (ex === 'angry' || ex === 'focus') brow(1.4, ex === 'angry' ? 1.3 * s : 0.4); else brow(wide ? -1.2 : 0);
}
function mouth(ctx, m, x, y) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgb(120,50,60)'; ctx.lineWidth = 0.55;
  const fillM = (p, tongue = true) => { ctx.fillStyle = 'rgb(150,40,60)'; ctx.fill(p); if (tongue) { ctx.save(); ctx.clip(p); ctx.fillStyle = 'rgb(255,130,140)'; ctx.beginPath(); ctx.ellipse(x, y + 2.2, 1.8, 1.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } ctx.stroke(p); };
  if (m === 'smile') { ctx.beginPath(); ctx.moveTo(x - 1.3, y - 0.2); ctx.quadraticCurveTo(x, y + 1, x + 1.3, y - 0.2); ctx.stroke(); }
  else if (m === 'flat') { ctx.beginPath(); ctx.moveTo(x - 1, y + 0.2); ctx.lineTo(x + 1, y + 0.2); ctx.stroke(); }
  else if (m === 'frown') { ctx.beginPath(); ctx.moveTo(x - 1.2, y + 0.7); ctx.quadraticCurveTo(x, y - 0.4, x + 1.2, y + 0.7); ctx.stroke(); }
  else if (m === 'cat') { ctx.beginPath(); ctx.moveTo(x - 1.6, y - 0.2); ctx.quadraticCurveTo(x - 0.8, y + 0.9, x, y); ctx.quadraticCurveTo(x + 0.8, y + 0.9, x + 1.6, y - 0.2); ctx.stroke(); }
  else if (m === 'o') fillM(ell(x, y + 0.6, 0.9, 1.2), false);
  else if (m === 'open') { const p = P(); p.moveTo(x - 1.6, y - 0.3); p.quadraticCurveTo(x, y + 0.2, x + 1.6, y - 0.3); p.quadraticCurveTo(x + 0.8, y + 2.6, x, y + 2.6); p.quadraticCurveTo(x - 0.8, y + 2.6, x - 1.6, y - 0.3); fillM(p); }
  else if (m === 'shout') { const p = P(); p.moveTo(x - 2, y - 0.8); p.quadraticCurveTo(x, y - 1.2, x + 2, y - 0.8); p.quadraticCurveTo(x + 1.4, y + 3.4, x, y + 3.4); p.quadraticCurveTo(x - 1.4, y + 3.4, x - 2, y - 0.8); fillM(p); }
  else if (m === 'grit') { const p = P(); p.rect(x - 1.8, y - 0.6, 3.6, 1.8); ctx.fillStyle = '#fff'; ctx.fill(p); ctx.stroke(p); ctx.beginPath(); ctx.moveTo(x - 1.8, y + 0.3); ctx.lineTo(x + 1.8, y + 0.3); ctx.stroke(); }
  else if (m === 'pain') { ctx.beginPath(); ctx.moveTo(x - 1.8, y + 0.4); for (let i = 1; i <= 4; i++) ctx.lineTo(x - 1.8 + i * 0.9, y + (i % 2 ? -0.4 : 0.4)); ctx.stroke(); }
}

// ───────── 몸 ─────────
function limbEnd(sx, sy, a1, a2, l1, l2) { const [d1x, d1y] = dir(a1); const ex = sx + d1x * l1, ey = sy + d1y * l1; const [d2x, d2y] = dir(a1 + a2); return { ex, ey, hx: ex + d2x * l2, hy: ey + d2y * l2, fa: a1 + a2 }; }
function limb(ctx, sx, sy, a1, a2, l1, l2, r1, r2, c1, c2) {
  const L = limbEnd(sx, sy, a1, a2, l1, l2);
  cel(ctx, capsule(sx, sy, L.ex, L.ey, r1, r1 * 0.92), c1, { d: 0.8 }); cel(ctx, capsule(L.ex, L.ey, L.hx, L.hy, r1 * 0.9, r2), c2, { d: 0.8 });
  return L;
}
function leg(ctx, h, side, a1, a2, back) {
  const sx = side > 0 ? 42 : 38.4, sy = 62.5; const tint = back ? darker : (c) => c;
  const L = limb(ctx, sx, sy, a1, a2, 6.6, 6.4, 2.05, 1.75, tint(h.thigh), tint(h.shin));
  if (h.stripes) { ctx.save(); ctx.clip(capsule(L.ex, L.ey, L.hx, L.hy, 1.85, 1.75)); ctx.strokeStyle = 'rgba(240,240,255,0.85)'; ctx.lineWidth = 0.9; for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.22; const x = L.ex + (L.hx - L.ex) * t, y = L.ey + (L.hy - L.ey) * t; ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y); ctx.stroke(); } ctx.restore(); }
  const fa = (a1 + a2) * 0.35; const b = P(); b.moveTo(L.hx - 2.2, L.hy - 2.6); b.lineTo(L.hx + 2, L.hy - 2.6); b.quadraticCurveTo(L.hx + 4.6, L.hy - 0.6, L.hx + 4.4, L.hy + 1.6); b.lineTo(L.hx - 2.4, L.hy + 1.8); b.closePath();
  ctx.save(); ctx.translate(L.hx, L.hy); ctx.rotate(-fa); ctx.translate(-L.hx, -L.hy); cel(ctx, b, tint(h.boot), { d: 0.7 }); ctx.restore();
}
function arm(ctx, h, side, a1, a2, back) {
  const sx = side > 0 ? 44.6 : 35.6, sy = 51.2; const tint = back ? darker : (c) => c;
  const L = limb(ctx, sx, sy, a1, a2, 5.4, 5, 1.7, h.wide ? 2.4 : 1.45, tint(h.sleeve), tint(h.wide ? h.sleeve : h.glove));
  if (h.wide) { const [dx, dy] = dir(L.fa); cel(ctx, ell(L.hx - dx * 0.8, L.hy - dy * 0.8, 2.6, 1.2, Math.atan2(dy, dx) + Math.PI / 2), tint(WHITE), { d: 0.4, lw: 0.5 }); }
  cel(ctx, ell(L.hx, L.hy, 1.75, 1.75), tint(h.wide ? SKIN : h.glove), { d: 0.5, lw: 0.6 });
  if (h.plate === STEEL || h.plate === GOLD) cel(ctx, ell(sx, sy + 0.4, 2.7, 2.3, 0.2), tint(h.plate), { d: 0.7, lw: 0.6 });
  return L;
}
function torso(ctx, h, q) {
  if (h.cape) { const sw = (q.hair || 0) * 6 + (q.lean || 0) * 8; const c = P(); c.moveTo(35, 50); c.quadraticCurveTo(30 - sw * 0.3, 60, 27 - sw, 70); c.quadraticCurveTo(32 - sw * 0.5, 71, 36, 69); c.lineTo(44, 69); c.lineTo(45.5, 50); c.closePath(); cel(ctx, c, darker(h.cape), { d: 1.2 }); }
  const sk = P(); const by = h.longSkirt ? 69 : h.shorts ? 64 : 66.5; const fl = h.shorts ? 2.5 : h.longSkirt ? 7 : 6.5;
  sk.moveTo(35.6, 56.5); sk.lineTo(44.6, 56.5); sk.quadraticCurveTo(46 + fl * 0.6, by - 4, 45 + fl, by);
  if (!h.shorts) { const n = 5; const W = 10 + fl * 2; for (let i = 1; i <= n; i++) { const x = 45 + fl - (i / n) * W; sk.quadraticCurveTo(x + W / n / 2, by + (i % 2 ? 1.3 : 0.4), x, by); } }
  else { sk.lineTo(40.6, by); sk.lineTo(40.2, 60); sk.lineTo(39.6, by); sk.lineTo(35 - fl, by); }
  sk.quadraticCurveTo(34 - fl * 0.6, by - 4, 35.6, 56.5); sk.closePath(); cel(ctx, sk, h.skirt, { d: 1.2 });
  if (!h.shorts) { ctx.save(); ctx.clip(sk); ctx.strokeStyle = h.skirt[1]; ctx.lineWidth = 0.5; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(40.1 + k * 2, 58); ctx.lineTo(40.1 + k * (3 + fl * 0.5), by); ctx.stroke(); } ctx.fillStyle = h.trim[0]; ctx.fillRect(25, by - 1.2, 30, 1.2); ctx.restore(); }
  const t = P(); t.moveTo(35, 50.6); t.quadraticCurveTo(40, 48.6, 45.4, 50.6); t.lineTo(44.6, 57.4); t.quadraticCurveTo(40, 58.2, 35.6, 57.4); t.closePath(); cel(ctx, t, h.top, { d: 1 });
  if (h.weapon === 'greatsword') { const b = P(); b.moveTo(35.6, 51.6); b.quadraticCurveTo(40.4, 50, 45, 51.6); b.lineTo(44.4, 56); b.quadraticCurveTo(40, 57.5, 36, 56); b.closePath(); cel(ctx, b, STEEL, { d: 0.8 }); ctx.strokeStyle = h.trim[0]; ctx.lineWidth = 0.6; ctx.stroke(b); }
  if (h.weapon === 'daggers') { ctx.strokeStyle = h.trim[0]; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(35.4, 51.5); ctx.lineTo(44.8, 56.6); ctx.stroke(); cel(ctx, ell(38, 57.6, 1.6, 1.3), pal(0x6a4a2a), { d: 0.3, lw: 0.4 }); }
  if (h.weapon === 'staff') { const c = P(); c.moveTo(36, 50.5); c.lineTo(44.6, 50.5); c.lineTo(42, 54.5); c.lineTo(40.3, 52.4); c.lineTo(38.6, 54.5); c.closePath(); cel(ctx, c, WHITE, { d: 0.5, lw: 0.5 }); star(ctx, 40.3, 55.2, 1.6, 0.7, GOLD); }
  if (h.weapon === 'mace') { const b = P(); b.moveTo(36.4, 51.4); b.quadraticCurveTo(40.4, 50, 44.4, 51.4); b.lineTo(43.4, 55.2); b.quadraticCurveTo(40.4, 56.4, 37.4, 55.2); b.closePath(); cel(ctx, b, GOLD, { d: 0.7, lw: 0.6 }); cel(ctx, ell(40.4, 53, 1.3, 1.5), h.gem, { d: 0.3, lw: 0.4 }); }
  ctx.fillStyle = h.trim[1]; ctx.fillRect(35.6, 56.2, 9, 1.4); ctx.fillStyle = GOLD[0]; ctx.fillRect(41.4, 56, 1.6, 1.8);
  if (h.acc === 'scarf') { const s = P(); s.moveTo(35.6, 48.6); s.quadraticCurveTo(40.6, 51.6, 46, 48.4); s.lineTo(45.4, 51); s.quadraticCurveTo(40.6, 53.4, 35.6, 51.2); s.closePath(); cel(ctx, s, h.accC, { d: 0.8 }); }
  if (h.acc === 'hood') { const s = P(); s.moveTo(33.6, 47.6); s.quadraticCurveTo(40.4, 54, 47, 47.4); s.quadraticCurveTo(46.4, 51.6, 40.4, 52.6); s.quadraticCurveTo(34.4, 51.6, 33.6, 47.6); s.closePath(); cel(ctx, s, h.accC, { d: 0.8 }); }
}
function scarfTail(ctx, h, q) {
  if (h.acc !== 'scarf') return; const sw = (q.hair || 0) * 8 + (q.lean || 0) * 10;
  const s = P(); s.moveTo(36.6, 50); s.bezierCurveTo(31, 51 - sw * 0.3, 27 - sw * 0.5, 53, 23 - sw, 55 + sw * 0.2); s.lineTo(25 - sw, 57.6); s.bezierCurveTo(29 - sw * 0.5, 55.6, 32, 54.4, 37, 52.4); s.closePath(); cel(ctx, s, darker(h.accC), { d: 0.8 });
}

// ───────── 무기·들고 있는 것 ─────────
function weapon(ctx, h, L, q, back) {
  if (!(q.wv > 0.5)) return; const a = L.fa + (q.wa || 0); const [dx, dy] = dir(a); const s = q.ws || 1;
  ctx.save(); ctx.translate(L.hx, L.hy); ctx.rotate(Math.atan2(dy, dx)); ctx.scale(s, s);
  if (h.weapon === 'greatsword' && !back) {
    cel(ctx, capsule(-3.5, 0, 1.5, 0, 0.9, 0.9), pal(0x8a2030), { d: 0.3, lw: 0.5 }); cel(ctx, ell(-4.4, 0, 1.3, 1.3), GOLD, { d: 0.3, lw: 0.5 });
    const g = P(); g.rect(1.4, -4.2, 1.6, 8.4); cel(ctx, g, GOLD, { d: 0.4, lw: 0.5 });
    const b = P(); b.moveTo(3, -2.1); b.lineTo(27, -1.6); b.lineTo(30.5, 0); b.lineTo(27, 1.6); b.lineTo(3, 2.1); b.closePath(); cel(ctx, b, pal(0xd0d8e4, { shade: 0.2, light: 0.6 }), { d: 0.7, lw: 0.6 });
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.moveTo(4, -1.2); ctx.lineTo(26.5, -0.9); ctx.stroke(); ctx.strokeStyle = 'rgba(120,130,160,0.8)'; ctx.beginPath(); ctx.moveTo(4, 0.2); ctx.lineTo(24, 0.2); ctx.stroke();
  }
  if (h.weapon === 'daggers') {
    if (back) ctx.scale(-1, 1);
    cel(ctx, capsule(-1.6, 0, 1, 0, 0.7, 0.7), BLACK, { d: 0.2, lw: 0.45 }); cel(ctx, capsule(1.2, -1.8, 1.2, 1.8, 0.5, 0.5), GOLD, { d: 0.2, lw: 0.4 });
    const b = P(); b.moveTo(1.6, -1.1); b.lineTo(10, -0.3); b.lineTo(12, 0.4); b.lineTo(1.6, 1.1); b.closePath(); cel(ctx, b, pal(0xd8dcea, { light: 0.6 }), { d: 0.4, lw: 0.5 });
  }
  if (h.weapon === 'staff' && !back) {
    cel(ctx, capsule(-9, 0, 24, 0, 0.95, 0.95), pal(0x9a6a3a), { d: 0.5, lw: 0.55 });
    cel(ctx, capsule(22, -2, 26.5, 0, 0.7, 0.7), GOLD, { d: 0.2, lw: 0.4 }); cel(ctx, capsule(22, 2, 26.5, 0, 0.7, 0.7), GOLD, { d: 0.2, lw: 0.4 });
    const gl = 0.4 + ((q.fx || []).includes('glow_staff') ? 0.6 : 0); const gr = ctx.createRadialGradient(27.5, 0, 0.5, 27.5, 0, 5 + gl * 7); gr.addColorStop(0, `rgba(170,245,255,${0.7 * gl})`); gr.addColorStop(1, 'rgba(80,160,255,0)'); ctx.fillStyle = gr; ctx.fillRect(14, -13, 28, 26);
    const cr = P(); cr.moveTo(24.5, 0); cr.lineTo(27.5, -2.6); cr.lineTo(30.5, 0); cr.lineTo(27.5, 3.2); cr.closePath(); cel(ctx, cr, pal(0x70e8ff, { light: 0.6 }), { d: 0.6, lw: 0.5 });
  }
  if (h.weapon === 'mace') {
    if (!back) { cel(ctx, capsule(-2, 0, 11, 0, 0.8, 0.8), pal(0x8a6a4a), { d: 0.3, lw: 0.5 }); cel(ctx, ell(13.5, 0, 3.4, 3.2), GOLD, { d: 1, lw: 0.6 }); for (const k of [-1, 1]) { const f = P(); f.moveTo(11.5, k * 2.4); f.lineTo(13.5, k * 5); f.lineTo(15.5, k * 2.4); f.closePath(); cel(ctx, f, GOLD, { d: 0.3, lw: 0.4 }); } cel(ctx, ell(17, 0, 1, 1), GOLD, { d: 0.2, lw: 0.4 }); }
    else { ctx.rotate(-Math.atan2(dy, dx)); cel(ctx, ell(1, 0, 5.6, 5.9), WHITE, { d: 1.2 }); cel(ctx, ell(1, 0, 4.2, 4.5), GOLD, { d: 0.6, lw: 0.5, line: false }); ctx.fillStyle = WHITE[0]; ctx.fillRect(0.3, -3.2, 1.4, 6.4); ctx.fillRect(-1.6, -1, 5.2, 1.4); cel(ctx, ell(1, -0.3, 0.9, 0.9), h.gem, { d: 0.2, lw: 0.3 }); }
  }
  ctx.restore();
}
function heldItem(ctx, L, item) {
  if (!item) return; ctx.save(); ctx.translate(L.hx, L.hy);
  if (item === 'potion') { cel(ctx, ell(0, -2.6, 2.6, 2.6), pal(0xe8304a, { light: 0.6 }), { d: 0.7, lw: 0.5 }); cel(ctx, capsule(0, -5, 0, -7.4, 0.9, 0.9), pal(0xc0e0f0), { d: 0.2, lw: 0.4 }); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-1.4, -3.8, 0.8, 0.8); }
  if (item === 'coin') cel(ctx, ell(0, -2.2, 1.9, 1.9), GOLD, { d: 0.5, lw: 0.5 });
  if (item === 'cards') for (let k = -1; k <= 1; k++) { ctx.save(); ctx.rotate(k * 0.35); const c = P(); c.roundRect(-1.6, -7, 3.2, 4.6, 0.5); cel(ctx, c, k ? WHITE : pal(0xffd070), { d: 0.3, lw: 0.4 }); ctx.restore(); }
  ctx.restore();
}

// ───────── 효과 ─────────
function fxDraw(ctx, h, q, Lf, tt) {
  const cc = hx(h.eye[0]);
  for (const f of q.fx || []) {
    ctx.save();
    if (f === 'slash' || f === 'slash2' || f === 'spin') { ctx.translate(46, 52); const a0 = f === 'slash2' ? -2.2 : f === 'spin' ? 0 : -1.3, a1 = f === 'slash2' ? 0.6 : f === 'spin' ? Math.PI * 2 : 1.3; const r = f === 'spin' ? 21 : 22; const gr = ctx.createLinearGradient(-r, 0, r, 0); gr.addColorStop(0, css(cc, 0)); gr.addColorStop(1, 'rgba(255,255,255,0.95)'); ctx.strokeStyle = gr; ctx.lineCap = 'round'; for (const [w, rr] of [[3.4, r], [1.4, r + 2.6]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.arc(-6, 0, rr, a0, a1); ctx.stroke(); } }
    if (f === 'thrust') { ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(50 + k * 3, 47.6 + k * 2.4); ctx.lineTo(70 + k * 2, 47.6 + k * 2.4); ctx.stroke(); } star(ctx, 70, 50, 3, 1, pal(0xfff0a0)); }
    if (f === 'spark' && Lf) star(ctx, Lf.hx + 3, Lf.hy - 1, 4.5, 1.6, pal(0xffffff));
    if ((f === 'fire_hand' || f === 'ice_hand') && Lf) { const fire = f === 'fire_hand'; const x = Lf.hx + 4, y = Lf.hy - 1; const gr = ctx.createRadialGradient(x, y, 0.5, x, y, 7); gr.addColorStop(0, fire ? 'rgba(255,250,200,1)' : 'rgba(240,255,255,1)'); gr.addColorStop(0.4, fire ? 'rgba(255,150,40,0.95)' : 'rgba(120,220,255,0.9)'); gr.addColorStop(1, fire ? 'rgba(255,60,20,0)' : 'rgba(60,140,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); if (!fire) for (let k = 0; k < 5; k++) { const a = k * 1.25; const p = P(); p.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); p.lineTo(x + Math.cos(a + 0.2) * 8, y + Math.sin(a + 0.2) * 8); p.lineTo(x + Math.cos(a + 0.4) * 3, y + Math.sin(a + 0.4) * 3); cel(ctx, p, pal(0xb0f0ff, { light: 0.7 }), { d: 0.3, lw: 0.4 }); } }
    if (f === 'holy') { const gr = ctx.createLinearGradient(0, 0, 0, 77); gr.addColorStop(0, 'rgba(255,240,170,0.7)'); gr.addColorStop(1, 'rgba(255,220,120,0)'); ctx.fillStyle = gr; ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(52, 0); ctx.lineTo(58, 77); ctx.lineTo(24, 77); ctx.closePath(); ctx.fill(); }
    if (f === 'shield_flash') { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(140,200,255,0.9)'; ctx.fillStyle = 'rgba(90,160,255,0.25)'; ctx.lineWidth = 1; const p = P(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; const x = 54 + Math.cos(a) * 4.5, y = 50 + Math.sin(a) * 11; if (k) p.lineTo(x, y); else p.moveTo(x, y); } p.closePath(); ctx.fill(p); ctx.stroke(p); }
    if (f === 'stars') for (let k = 0; k < 3; k++) { const a = tt * 7 + k * 2.1; star(ctx, 41 + Math.cos(a) * 11, 17 + Math.sin(a) * 3, 2.4, 1, pal(0xffe060)); }
    if (f === 'sweatdrop') { const p = P(); p.moveTo(56, 22); p.quadraticCurveTo(60, 28, 57.5, 30); p.quadraticCurveTo(54, 30, 56, 22); cel(ctx, p, pal(0xa0d8ff, { light: 0.6 }), { d: 0.5, lw: 0.5 }); }
    if (f === 'zzz') { ctx.fillStyle = 'rgba(220,230,255,0.95)'; ctx.font = 'bold 6px sans-serif'; ctx.fillText('z', 55, 20); ctx.font = 'bold 8px sans-serif'; ctx.fillText('Z', 59, 13); }
    if (f === 'heart') { const y = 14 - (tt * 6 % 4); const p = P(); p.moveTo(57, y + 3); p.bezierCurveTo(52, y, 54, y - 3.5, 57, y - 1); p.bezierCurveTo(60, y - 3.5, 62, y, 57, y + 3); cel(ctx, p, pal(0xff5a8a, { light: 0.5 }), { d: 0.5, lw: 0.5 }); }
    if (f === 'anger') { ctx.strokeStyle = 'rgb(230,40,60)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; for (const [ax, ay] of [[54, 15], [59, 15], [54, 20], [59, 20]]) { ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(56.5, 17.5); ctx.stroke(); } }
    if (f === 'exclaim' || f === 'question') { ctx.fillStyle = f === 'exclaim' ? 'rgb(255,220,60)' : 'rgb(200,220,255)'; ctx.strokeStyle = 'rgb(80,50,30)'; ctx.lineWidth = 0.8; ctx.font = 'bold 12px sans-serif'; const ch = f === 'exclaim' ? '!' : '?'; ctx.strokeText(ch, 54, 16); ctx.fillText(ch, 54, 16); }
    if (f === 'music') { ctx.fillStyle = 'rgb(255,200,90)'; ctx.font = 'bold 9px sans-serif'; ctx.fillText('♪', 56, 14 - (tt * 8 % 4)); }
    if (f === 'bubbles') for (let k = 0; k < 4; k++) { const y = 30 - ((tt * 14 + k * 6) % 20); cel(ctx, ell(48 + Math.sin(k * 2 + tt * 5) * 6, y, 1.3, 1.3), pal(0x7be05a, { light: 0.6 }), { d: 0.3, lw: 0.4 }); }
    if (f === 'flame') for (let k = 0; k < 4; k++) { const x = 34 + k * 4, y = 56 - (k % 2) * 6; const fl = 1 + Math.sin(tt * 20 + k) * 0.25; const p = P(); p.moveTo(x - 2, y); p.quadraticCurveTo(x - 1.6, y - 4 * fl, x, y - 7 * fl); p.quadraticCurveTo(x + 1.6, y - 4 * fl, x + 2, y); p.closePath(); ctx.globalAlpha = 0.85; cel(ctx, p, pal(0xff9a30, { light: 0.6 }), { d: 0.6, lw: 0.4 }); }
    if (f === 'sparkle') for (let k = 0; k < 5; k++) { const a = k * 1.3 + tt * 3; const r = 16 + (k % 2) * 6; star(ctx, 40 + Math.cos(a) * r, 44 + Math.sin(a) * r * 0.8, 2 + (k % 2), 0.7, pal(0xfff6b0, { light: 0.7 })); }
    if (f === 'speed') { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.8; for (let k = 0; k < 5; k++) { const y = 34 + k * 8; ctx.beginPath(); ctx.moveTo(10 + (k % 2) * 4, y); ctx.lineTo(28, y); ctx.stroke(); } }
    if (f === 'dust') for (let k = 0; k < 3; k++) cel(ctx, ell(30 + k * 4 - tt * 10, 75 - k, 2.6 - k * 0.4, 1.8 - k * 0.3), pal(0xd8ccb8), { d: 0.5, lw: 0.4 });
    if (f === 'mark') { ctx.strokeStyle = 'rgba(200,120,255,0.95)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(70, 50, 5, 0, Math.PI * 2); ctx.moveTo(62, 50); ctx.lineTo(78, 50); ctx.moveTo(70, 42); ctx.lineTo(70, 58); ctx.stroke(); }
    if (f === 'drop') for (let k = 0; k < 3; k++) { const y = 12 + ((tt * 18 + k * 7) % 14); const p = P(); p.moveTo(34 + k * 7, y - 2); p.quadraticCurveTo(36 + k * 7, y + 1, 34 + k * 7, y + 1.5); p.quadraticCurveTo(32 + k * 7, y + 1, 34 + k * 7, y - 2); cel(ctx, p, pal(0x80f0a0, { light: 0.6 }), { d: 0.3, lw: 0.4 }); }
    if (f === 'fan3') for (let k = -1; k <= 1; k++) { ctx.save(); ctx.translate(64, 48); ctx.rotate(k * 0.3); cel(ctx, capsule(0, 0, 8, 0, 0.6, 0.3), pal(0xd8dcea, { light: 0.6 }), { d: 0.2, lw: 0.4 }); ctx.restore(); }
    ctx.restore();
  }
}

// ───────── 한 자세 그리기 ─────────
export function drawSD(ctx, cls, q, tt = 0) {
  const h = HEROES[cls] || HEROES.warrior; ctx.save(); ctx.scale(SD_RES, SD_RES); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.save();
  ctx.translate(40 + (q.x || 0), 77 + (q.y || 0)); ctx.rotate(q.lean || 0); ctx.scale(1 + (q.sq || 0), 1 - (q.sq || 0)); ctx.translate(-40, -77);
  const hd = () => { ctx.save(); ctx.translate(40.6 + (q.hx || 0), 48 + (q.hy || 0)); ctx.rotate(q.ht || 0); ctx.translate(-40.6, -48); };
  hd(); hairBack(ctx, h, q); ctx.restore();
  scarfTail(ctx, h, q);
  const Lb = arm(ctx, h, -1, q.ab1, q.ab2, true);
  const shieldFront = h.weapon === 'mace' && q.ab1 > 1.0;
  if (!shieldFront) weapon(ctx, h, Lb, q, true);
  leg(ctx, h, -1, q.lb1, q.lb2, true);
  torso(ctx, h, q);
  leg(ctx, h, 1, q.lf1, q.lf2, false);
  if (shieldFront) weapon(ctx, h, Lb, q, true);
  cel(ctx, capsule(40.4, 45, 40.4, 49.6, 1.7, 1.7), SKIN, { d: 0.6 });
  hd(); face(ctx, h, q); hairFront(ctx, h, q); accessory(ctx, h, q); ctx.restore();
  // 긴 무기(대검·지팡이)는 손 뒤로, 짧은 무기는 손 앞으로
  let Lf;
  if (h.weapon === 'staff' || h.weapon === 'greatsword') { weapon(ctx, h, limbEnd(44.6, 51.2, q.af1, q.af2, 5.4, 5), q, false); Lf = arm(ctx, h, 1, q.af1, q.af2, false); }
  else { Lf = arm(ctx, h, 1, q.af1, q.af2, false); weapon(ctx, h, Lf, q, false); }
  heldItem(ctx, Lf, q.item);
  ctx.restore();
  ctx.save(); ctx.translate(q.x || 0, q.y || 0); fxDraw(ctx, h, q, Lf, tt); ctx.restore();
  ctx.restore();
}

// ───────── 직업별 기본 자세 ─────────
const BASE = { x: 0, y: 0, sq: 0, lean: 0, hx: 0, hy: 0, ht: 0, lf1: 0.06, lf2: 0, lb1: -0.06, lb2: 0, wa: 0, ws: 1, wv: 1, blush: 0, sweat: 0, tear: 0, hair: 0, alpha: 1, eyes: 'open', mouth: 'smile', fx: [], item: null, tint: null };
const REST = {
  warrior: { af1: 0.42, af2: 1.55, wa: 0.6, ab1: 0.18, ab2: 0.35 },
  rogue: { af1: 0.35, af2: 1.1, wa: -0.2, ab1: 0.3, ab2: 1.0 },
  mage: { af1: 0.55, af2: 0.85, wa: 1.75, ab1: 0.2, ab2: 0.4 },
  paladin: { af1: 0.3, af2: 1.25, wa: 1.2, ab1: 0.45, ab2: 0.7 },
};
const GUARD = { warrior: { af1: 1.1, af2: 1.4, wa: 0.4, ab1: 1.2, ab2: 1.2 }, rogue: { af1: 1.2, af2: 1.5, wa: 0.2, ab1: 1.3, ab2: 1.5 }, mage: { af1: 1.2, af2: 0.9, wa: 1.6, ab1: 1.2, ab2: 1.1 }, paladin: { af1: 0.6, af2: 1.4, ab1: 1.5, ab2: 0.3 } };

// ───────── 모션 ─────────
// 키: [t(0~1), 자세]. '+이름'은 기본 자세에 더하는 값, G:1은 방어 자세를 바탕으로 쓴다는 뜻.
const K = (...ks) => ks;
const RED = (a) => [255, 70, 80, a];
const SIT = { y: 6, lf1: 1.4, lf2: 2.2, lb1: 1.2, lb2: 2.3, ab1: 0.9, ab2: 0.6, af1: 0.9, af2: 0.4, wa: 1.8 };
const KNEEL = { y: 3, lf1: 0.7, lf2: 1.4, lb1: -0.4, lb2: 1.3 };
const STANCE = { lf1: 0.4, lf2: 0.3, lb1: -0.4, lb2: 0.3 };
const TIRED = { lean: 0.12, hy: 1.5, ht: 0.1, eyes: 'half', '+af1': -0.25, '+ab1': -0.1, fx: ['sweatdrop'] };
const COMMON = {
  idle: { dur: 1.6, loop: true, keys: K([0, {}], [0.5, { sq: 0.025, y: 0.3, hair: 0.04, '+ab1': 0.05 }], [0.9, {}], [0.93, { eyes: 'closed' }], [0.97, {}], [1, {}]) },
  idle_look: { dur: 2, loop: true, keys: K([0, {}], [0.25, { ht: -0.12, hx: -1, hair: 0.1 }], [0.5, { ht: -0.12, hx: -1, mouth: 'o' }], [0.75, { ht: 0.06, hx: 0.5, hair: -0.05 }], [1, {}]) },
  idle_stretch: { dur: 1.4, keys: K([0, {}], [0.4, { af1: 2.9, af2: 0.2, ab1: 2.9, ab2: 0.2, wv: 0, y: -1, sq: -0.06, eyes: 'happy', mouth: 'open' }], [0.7, { af1: 2.9, af2: 0.2, ab1: 2.9, ab2: 0.2, wv: 0, y: -1.5, sq: -0.07, eyes: 'closed', mouth: 'cat' }], [1, {}]) },
  idle_tired: { dur: 1.8, loop: true, keys: K([0, { ...TIRED, mouth: 'open' }], [0.5, { ...TIRED, lean: 0.15, hy: 2.2, ht: 0.14, sq: 0.04, mouth: 'pain' }], [1, { ...TIRED, mouth: 'open' }]) },
  ready: { dur: 1, loop: true, keys: K([0, { ...STANCE, y: 1, lean: 0.08, eyes: 'focus', mouth: 'flat', '+af1': 0.35, '+ab1': 0.5 }], [0.5, { ...STANCE, lf2: 0.35, y: 1.5, lean: 0.1, eyes: 'focus', mouth: 'flat', '+af1': 0.38, '+ab1': 0.55, hair: 0.05 }], [1, { ...STANCE, y: 1, lean: 0.08, eyes: 'focus', mouth: 'flat', '+af1': 0.35, '+ab1': 0.5 }]) },
  walk: { dur: 0.52, loop: true, keys: K(
    [0, { lf1: 0.5, lf2: 0.1, lb1: -0.45, lb2: 0.35, '+ab1': 0.45, '+af1': -0.12, hair: 0.08, lean: 0.06 }],
    [0.25, { lf1: 0.05, lf2: 0.25, lb1: 0.05, lb2: 0.9, y: -1.6, sq: -0.02, hair: 0.14, lean: 0.06 }],
    [0.5, { lf1: -0.45, lf2: 0.35, lb1: 0.5, lb2: 0.1, '+ab1': -0.4, '+af1': 0.12, hair: 0.08, lean: 0.06 }],
    [0.75, { lf1: 0.05, lf2: 0.9, lb1: 0.05, lb2: 0.25, y: -1.6, sq: -0.02, hair: 0.14, lean: 0.06 }],
    [1, { lf1: 0.5, lf2: 0.1, lb1: -0.45, lb2: 0.35, '+ab1': 0.45, '+af1': -0.12, hair: 0.08, lean: 0.06 }]) },
  walk_tired: { dur: 0.8, loop: true, keys: K(
    [0, { ...TIRED, lf1: 0.3, lf2: 0.1, lb1: -0.3, lb2: 0.3, lean: 0.16, mouth: 'pain', '+ab1': 0.15 }],
    [0.5, { ...TIRED, lf1: -0.3, lf2: 0.3, lb1: 0.3, lb2: 0.1, lean: 0.18, hy: 2, y: -0.5, mouth: 'open', '+ab1': -0.15 }],
    [1, { ...TIRED, lf1: 0.3, lf2: 0.1, lb1: -0.3, lb2: 0.3, lean: 0.16, mouth: 'pain', '+ab1': 0.15 }]) },
  walk_combat: { dur: 0.52, loop: true, keys: K(
    [0, { lf1: 0.45, lf2: 0.3, lb1: -0.3, lb2: 0.45, y: 1, lean: 0.1, eyes: 'focus', mouth: 'flat', '+af1': 0.35, '+ab1': 0.5 }],
    [0.25, { lf1: 0.1, lf2: 0.6, lb1: 0, lb2: 0.6, lean: 0.1, eyes: 'focus', mouth: 'flat', '+af1': 0.35, '+ab1': 0.5, hair: 0.08 }],
    [0.5, { lf1: -0.3, lf2: 0.45, lb1: 0.45, lb2: 0.3, y: 1, lean: 0.1, eyes: 'focus', mouth: 'flat', '+af1': 0.35, '+ab1': 0.5 }],
    [0.75, { lf1: 0, lf2: 0.6, lb1: 0.1, lb2: 0.6, lean: 0.1, eyes: 'focus', mouth: 'flat', '+af1': 0.35, '+ab1': 0.5, hair: 0.08 }],
    [1, { lf1: 0.45, lf2: 0.3, lb1: -0.3, lb2: 0.45, y: 1, lean: 0.1, eyes: 'focus', mouth: 'flat', '+af1': 0.35, '+ab1': 0.5 }]) },
  dash: { dur: 0.25, keys: K([0, { lean: 0.2, sq: 0.06 }], [0.3, { lean: 0.42, lf1: 0.9, lf2: 0.4, lb1: -0.9, lb2: 0.3, x: 2, '+ab1': -0.9, '+af1': 0.4, hair: 0.4, eyes: 'focus', mouth: 'grit', fx: ['speed', 'dust'] }], [0.8, { lean: 0.35, lf1: 0.6, lb1: -0.6, x: 1.5, hair: 0.35, eyes: 'focus', mouth: 'grit', fx: ['speed'] }], [1, {}]) },
  backstep: { dur: 0.3, keys: K([0, {}], [0.4, { lean: -0.25, y: -4, x: -2, lf1: 0.5, lf2: 0.6, lb1: -0.2, lb2: 0.8, hair: -0.25, '+ab1': 0.6, eyes: 'focus', mouth: 'o' }], [0.8, { lean: -0.1, sq: 0.08, x: -1 }], [1, {}]) },
  blink_out: { dur: 0.25, keys: K([0, { fx: ['sparkle'] }], [0.5, { sq: -0.25, alpha: 0.6, fx: ['sparkle'] }], [1, { sq: -0.6, alpha: 0, fx: ['sparkle'] }]) },
  blink_in: { dur: 0.25, keys: K([0, { sq: -0.6, alpha: 0, fx: ['sparkle'] }], [0.5, { sq: 0.12, alpha: 0.8, fx: ['sparkle'] }], [1, {}]) },
  stairs_down: { dur: 0.5, keys: K([0, {}], [0.3, { y: -2, sq: -0.05, '+ab1': 0.4 }], [1, { y: 12, alpha: 0, '+ab1': 0.6 }]) },
  stairs_up: { dur: 0.5, keys: K([0, { y: 12, alpha: 0 }], [0.6, { y: -1, alpha: 1 }], [0.8, { sq: 0.06 }], [1, {}]) },
  defend: { dur: 0.3, keys: K([0, {}], [0.5, { G: 1, ...STANCE, x: -1, sq: 0.05, eyes: 'focus', mouth: 'grit', fx: ['shield_flash'] }], [1, { G: 1, ...STANCE, y: 1, eyes: 'focus', mouth: 'flat' }]) },
  defend_hold: { dur: 0.8, loop: true, keys: K([0, { G: 1, ...STANCE, y: 1, eyes: 'focus', mouth: 'flat' }], [0.5, { G: 1, ...STANCE, lf2: 0.35, lb2: 0.35, y: 1.4, x: 0.3, eyes: 'focus', mouth: 'flat' }], [1, { G: 1, ...STANCE, y: 1, eyes: 'focus', mouth: 'flat' }]) },
  block_hit: { dur: 0.3, keys: K([0, { G: 1, y: 1, eyes: 'focus' }], [0.25, { G: 1, x: -2.2, lean: -0.08, y: 1, sq: 0.06, eyes: 'focus', mouth: 'grit', fx: ['shield_flash'], tint: [150, 200, 255, 0.25] }], [1, { G: 1, y: 1, eyes: 'focus', mouth: 'flat' }]) },
  hurt_light: { dur: 0.3, keys: K([0, {}], [0.25, { x: -1.2, lean: -0.1, ht: -0.12, eyes: 'wince', mouth: 'pain', tint: RED(0.22), hair: -0.1 }], [1, {}]) },
  hurt_mid: { dur: 0.45, keys: K([0, {}], [0.18, { x: -3.5, lean: -0.22, ht: -0.25, hy: -1, eyes: 'wince', mouth: 'open', tint: RED(0.4), '+ab1': 0.8, '+af1': -0.3, hair: -0.3, fx: ['sweatdrop'] }], [0.55, { x: -2, lean: -0.08, ht: 0.05, eyes: 'wince', mouth: 'pain', tint: RED(0.15), fx: ['sweatdrop'] }], [1, {}]) },
  hurt_heavy: { dur: 0.7, keys: K([0, {}], [0.12, { x: -7, y: -3, lean: -0.5, ht: -0.4, hy: -1.5, eyes: 'wince', mouth: 'shout', tint: RED(0.55), '+ab1': 1.6, '+af1': -0.9, lf1: 0.6, lf2: 0.4, lb1: -0.2, lb2: 0.6, hair: -0.5, tear: 0.5 }], [0.4, { x: -5, y: 1.5, lean: -0.15, sq: 0.12, ht: 0.2, eyes: 'dizzy', mouth: 'pain', tint: RED(0.25), lf1: 0.5, lf2: 0.6, lb1: -0.4, lb2: 0.6, fx: ['stars'], tear: 0.5 }], [0.75, { x: -2, y: 0.5, eyes: 'wince', mouth: 'pain', fx: ['stars'] }], [1, {}]) },
  knockdown: { dur: 0.6, keys: K([0, {}], [0.3, { x: -4, y: -2, lean: -0.7, eyes: 'wince', mouth: 'shout', '+ab1': 1.5, hair: -0.4 }], [1, { x: -6, y: 3, lean: -1.35, sq: 0.05, eyes: 'dizzy', mouth: 'pain', '+ab1': 0.6, lf1: 1.3, lf2: 0.2, lb1: 0.9, lb2: 0.6, fx: ['stars'] }]) },
  get_up: { dur: 0.6, keys: K([0, { x: -6, y: 3, lean: -1.35, eyes: 'dizzy', mouth: 'pain', lf1: 1.3, lf2: 0.2, lb1: 0.9, lb2: 0.6 }], [0.5, { x: -3, y: 4, lean: 0.2, sq: 0.1, lf1: 0.9, lf2: 1.4, lb1: -0.3, lb2: 1.4, eyes: 'wince', mouth: 'grit' }], [1, {}]) },
  death: { dur: 1.2, keys: K([0, {}], [0.2, { x: -2, lean: -0.2, eyes: 'wince', mouth: 'shout', tint: RED(0.5) }], [0.5, { y: 5, lean: 0.25, lf1: 1, lf2: 1.6, lb1: -0.2, lb2: 1.5, ht: 0.3, eyes: 'closed', mouth: 'pain', '+af1': -0.8, '+ab1': -0.2, wa: 1 }], [1, { y: 8, x: 3, lean: 1.3, lf1: 1, lf2: 1.4, lb1: 0.4, lb2: 1, ht: 0.3, eyes: 'closed', mouth: 'flat', alpha: 0.35, '+af1': -0.6 }]) },
  heal: { dur: 0.7, keys: K([0, {}], [0.35, { af1: 1.9, af2: 0.3, ab1: 1.9, ab2: 0.3, y: -1, eyes: 'closed', tint: [120, 255, 160, 0.3], fx: ['sparkle', 'drop'], blush: 0.4 }], [0.8, { af1: 1.6, af2: 0.4, ab1: 1.6, ab2: 0.4, eyes: 'happy', mouth: 'open', tint: [120, 255, 160, 0.15], fx: ['sparkle'] }], [1, {}]) },
  drink: { dur: 0.8, keys: K([0, {}], [0.25, { af1: 1.6, af2: 1.6, wv: 0, item: 'potion' }], [0.55, { af1: 2.4, af2: 1.7, wv: 0, item: 'potion', ht: -0.3, eyes: 'closed', mouth: 'o', blush: 0.3 }], [0.85, { af1: 1.2, af2: 1.2, wv: 0, eyes: 'happy', mouth: 'open', fx: ['sparkle'] }], [1, {}]) },
  pickup: { dur: 0.4, keys: K([0, {}], [0.45, { y: 4, lean: 0.35, lf1: 0.9, lf2: 1.5, lb1: -0.3, lb2: 1.3, ab1: 0.8, ab2: 0.1, mouth: 'o' }], [0.8, { y: -1.5, sq: -0.05, eyes: 'happy', mouth: 'open' }], [1, {}]) },
  open: { dur: 0.5, keys: K([0, {}], [0.4, { lean: 0.2, x: 2, af1: 1.4, af2: 0.1, ab1: 1.5, ab2: 0.1, wv: 0, eyes: 'focus', mouth: 'grit' }], [0.75, { lean: 0.05, af1: 2.2, af2: 0.2, ab1: 2.2, ab2: 0.2, wv: 0, eyes: 'wide', mouth: 'open', fx: ['sparkle'] }], [1, {}]) },
  pray: { dur: 1, keys: K([0, {}], [0.3, { ...KNEEL, af1: 1.3, af2: 1.4, ab1: 1.4, ab2: 1.3, wv: 0, ht: 0.15, eyes: 'closed', mouth: 'flat', fx: ['holy'] }], [0.8, { ...KNEEL, af1: 1.3, af2: 1.4, ab1: 1.4, ab2: 1.3, wv: 0, ht: 0.15, eyes: 'closed', fx: ['holy', 'sparkle'] }], [1, {}]) },
  buy: { dur: 0.6, keys: K([0, {}], [0.4, { ab1: 1.5, ab2: 0.2, lean: 0.08, eyes: 'happy', mouth: 'open' }], [0.7, { ab1: 1.6, ab2: 0.1, lean: 0.1, eyes: 'happy', mouth: 'cat' }], [1, {}]) },
  victory: { dur: 0.9, keys: K([0, {}], [0.2, { y: 2, sq: 0.12, eyes: 'happy' }], [0.45, { y: -8, sq: -0.08, ab1: 3.0, ab2: 0.1, af1: 2.6, af2: 0.4, eyes: 'happy', mouth: 'open', fx: ['sparkle'], hair: 0.3 }], [0.75, { sq: 0.08, ab1: 2.8, ab2: 0.2, eyes: 'happy', mouth: 'open', fx: ['sparkle'] }], [1, { eyes: 'happy' }]) },
  levelup: { dur: 0.9, keys: K([0, {}], [0.3, { y: -6, sq: -0.3, ab1: 2.6, eyes: 'happy', mouth: 'open', fx: ['sparkle', 'music'] }], [0.5, { y: -7, sq: 0.3, eyes: 'happy', mouth: 'open', fx: ['sparkle', 'music'] }], [0.75, { sq: 0.1, eyes: 'happy', mouth: 'open', fx: ['sparkle', 'music'] }], [1, { eyes: 'happy' }]) },
  surprised: { dur: 0.5, keys: K([0, {}], [0.2, { y: -4, sq: -0.08, '+ab1': 1, '+af1': 0.4, eyes: 'wide', mouth: 'o', hair: 0.3, fx: ['exclaim'] }], [0.6, { eyes: 'wide', mouth: 'o', fx: ['exclaim'] }], [1, { eyes: 'focus', mouth: 'flat' }]) },
  poisoned: { dur: 0.6, keys: K([0, {}], [0.35, { lean: 0.25, hy: 2, ht: 0.2, ab1: 1.2, ab2: 1.6, eyes: 'wince', mouth: 'pain', tint: [120, 220, 90, 0.35], fx: ['bubbles'] }], [0.7, { lean: 0.15, eyes: 'half', mouth: 'pain', tint: [120, 220, 90, 0.2], fx: ['bubbles'] }], [1, {}]) },
  burning: { dur: 0.6, keys: K([0, {}], [0.25, { y: -3, ab1: 1.4, ab2: 1.5, lf1: 0.6, lf2: 0.8, eyes: 'wince', mouth: 'shout', tint: [255, 140, 40, 0.35], fx: ['flame'] }], [0.5, { sq: 0.08, eyes: 'wince', mouth: 'pain', fx: ['flame'] }], [0.75, { y: -2.5, lb1: 0.5, lb2: 0.8, eyes: 'wince', mouth: 'shout', tint: [255, 140, 40, 0.25], fx: ['flame'] }], [1, {}]) },
  rooted: { dur: 0.6, loop: true, keys: K([0, { lean: -0.12, lf1: 0.2, lf2: 0.4, ab1: 1, eyes: 'focus', mouth: 'grit', fx: ['sweatdrop'] }], [0.5, { lean: 0.1, lf1: 0.1, lf2: 0.6, ab1: 0.6, eyes: 'wince', mouth: 'grit', fx: ['sweatdrop'] }], [1, { lean: -0.12, lf1: 0.2, lf2: 0.4, ab1: 1, eyes: 'focus', mouth: 'grit', fx: ['sweatdrop'] }]) },
  stunned: { dur: 0.9, loop: true, keys: K([0, { lean: -0.15, ht: -0.15, eyes: 'dizzy', mouth: 'pain', fx: ['stars'], '+af1': -0.4 }], [0.5, { lean: 0.15, ht: 0.15, eyes: 'dizzy', mouth: 'o', fx: ['stars'], '+af1': -0.4 }], [1, { lean: -0.15, ht: -0.15, eyes: 'dizzy', mouth: 'pain', fx: ['stars'], '+af1': -0.4 }]) },
  weak: { dur: 0.8, keys: K([0, {}], [0.5, { lean: 0.15, hy: 2, ht: 0.2, '+af1': -0.6, '+ab1': -0.2, eyes: 'sad', mouth: 'frown', fx: ['sweatdrop'] }], [1, { lean: 0.1, hy: 1, '+af1': -0.3, eyes: 'sad', mouth: 'frown' }]) },
  rest: { dur: 1, loop: true, keys: K([0, { ...SIT, eyes: 'closed' }], [0.5, { ...SIT, y: 6.3, sq: 0.02, eyes: 'closed' }], [1, { ...SIT, eyes: 'closed' }]) },
  sleep: { dur: 1.6, loop: true, keys: K([0, { ...SIT, ht: 0.3, hy: 1.5, eyes: 'closed', mouth: 'o', fx: ['zzz'] }], [0.5, { ...SIT, y: 6.5, sq: 0.03, ht: 0.38, hy: 2, eyes: 'closed', mouth: 'o', fx: ['zzz'] }], [1, { ...SIT, ht: 0.3, hy: 1.5, eyes: 'closed', mouth: 'o', fx: ['zzz'] }]) },
  wake: { dur: 0.5, keys: K([0, { ...SIT, ht: 0.3, eyes: 'closed' }], [0.3, { y: 2, eyes: 'wide', mouth: 'o', fx: ['exclaim'] }], [0.6, { y: -3, sq: -0.06, eyes: 'wide', fx: ['exclaim'] }], [1, {}]) },
  shuffle: { dur: 0.6, keys: K([0, {}], [0.3, { ab1: 1.3, ab2: 0.9, af1: 1.1, af2: 0.5, wv: 0, item: 'cards', eyes: 'focus', mouth: 'cat' }], [0.6, { ab1: 1.5, ab2: 0.6, af1: 1.4, af2: 0.4, wv: 0, item: 'cards', eyes: 'happy' }], [1, {}]) },
  deny: { dur: 0.5, keys: K([0, {}], [0.2, { ht: -0.18, hx: -0.8, eyes: 'closed', mouth: 'frown', fx: ['sweatdrop'] }], [0.4, { ht: 0.18, hx: 0.8, eyes: 'closed', mouth: 'frown', fx: ['sweatdrop'] }], [0.6, { ht: -0.15, eyes: 'closed', mouth: 'frown', fx: ['sweatdrop'] }], [1, {}]) },
  power: { dur: 0.6, keys: K([0, {}], [0.35, { y: 1.5, sq: 0.08, ab1: 1.6, ab2: 2, lf1: 0.4, lb1: -0.4, eyes: 'focus', mouth: 'grit', fx: ['sparkle'], tint: [255, 230, 150, 0.2] }], [0.7, { y: -1, sq: -0.05, ab1: 2.4, ab2: 1.2, eyes: 'focus', mouth: 'open', fx: ['sparkle'] }], [1, {}]) },
  cast_charge: { dur: 0.6, loop: true, keys: K([0, { af1: 1.5, af2: 0.2, ab1: 1.3, ab2: 0.6, wa: 1.6, lf1: 0.3, lb1: -0.3, eyes: 'focus', mouth: 'flat', fx: ['glow_staff', 'spark'] }], [0.5, { af1: 1.55, af2: 0.2, ab1: 1.35, ab2: 0.6, wa: 1.6, y: 0.5, lf1: 0.3, lb1: -0.3, eyes: 'focus', mouth: 'flat', fx: ['glow_staff'], hair: 0.15 }], [1, { af1: 1.5, af2: 0.2, ab1: 1.3, ab2: 0.6, wa: 1.6, lf1: 0.3, lb1: -0.3, eyes: 'focus', mouth: 'flat', fx: ['glow_staff', 'spark'] }]) },
  happy: { dur: 0.7, keys: K([0, {}], [0.25, { y: -4, sq: -0.06, eyes: 'happy', mouth: 'open', blush: 0.6, fx: ['heart'], '+ab1': 1 }], [0.5, { sq: 0.08, eyes: 'happy', mouth: 'cat', blush: 0.6, fx: ['heart'] }], [0.75, { y: -2.5, eyes: 'happy', mouth: 'open', fx: ['heart'] }], [1, { eyes: 'happy' }]) },
  angry: { dur: 0.6, keys: K([0, {}], [0.3, { y: -2, lf1: 0.6, lf2: 0.6, eyes: 'angry', mouth: 'shout', fx: ['anger'], ab1: 0.9, ab2: 2 }], [0.55, { y: 1, sq: 0.1, eyes: 'angry', mouth: 'grit', fx: ['anger'], ab1: 0.9, ab2: 2 }], [1, { eyes: 'angry', mouth: 'frown' }]) },
  sad: { dur: 0.9, keys: K([0, {}], [0.4, { ht: 0.25, hy: 1.5, lean: 0.06, eyes: 'sad', mouth: 'frown', tear: 0.7, '+af1': -0.3, '+ab1': -0.1 }], [1, { ht: 0.2, hy: 1, eyes: 'sad', mouth: 'frown', tear: 0.5 }]) },
  turn: { dur: 0.2, keys: K([0, {}], [0.5, { hair: 0.4, mouth: 'o', sq: 0.05 }], [1, {}]) },
  kick: { dur: 0.35, keys: K([0, {}], [0.3, { lean: -0.2, lf1: -0.3, lf2: 1.2, '+ab1': 0.5, eyes: 'focus', mouth: 'grit' }], [0.55, { lean: -0.25, x: 2, lf1: 1.6, lf2: 0, '+ab1': 0.8, eyes: 'focus', mouth: 'shout', fx: ['spark'] }], [1, {}]) },
  taunt: { dur: 0.7, keys: K([0, {}], [0.3, { ab1: 1.6, ab2: 1.6, ht: -0.12, eyes: 'focus', mouth: 'cat' }], [0.5, { ab1: 1.6, ab2: 2.2, ht: -0.12, eyes: 'focus', mouth: 'cat' }], [0.7, { ab1: 1.6, ab2: 1.6, eyes: 'happy', mouth: 'cat' }], [1, {}]) },
};
// 직업 공격 6종 (직업마다 다른 동작)
const CLASS = {
  warrior: {
    atk1: { dur: 0.45, keys: K([0, {}], [0.3, { af1: 2.7, af2: 0.5, wa: 0.1, ab1: 2.4, ab2: 0.6, lean: -0.15, x: -1, lf1: 0.4, lb1: -0.4, eyes: 'focus', mouth: 'grit', hair: -0.15 }], [0.5, { af1: 1.45, af2: 0, wa: 0, ab1: 1.3, ab2: 0.3, lean: 0.25, x: 3, lf1: 0.6, lf2: 0.3, lb1: -0.5, lb2: 0.3, eyes: 'focus', mouth: 'shout', fx: ['slash'], hair: 0.3 }], [0.75, { af1: 0.7, af2: 0, ab1: 0.6, ab2: 0.3, lean: 0.15, x: 2, eyes: 'focus', mouth: 'flat' }], [1, {}]) },
    atk2: { dur: 0.5, keys: K([0, {}], [0.15, { y: 2, sq: 0.1, eyes: 'focus' }], [0.4, { y: -7, sq: -0.08, af1: 3.0, af2: 0.4, ab1: 2.9, ab2: 0.4, lean: -0.1, eyes: 'focus', mouth: 'shout', hair: -0.3 }], [0.6, { sq: 0.12, af1: 1.2, af2: 0.1, ab1: 1.1, ab2: 0.2, lean: 0.3, x: 3, eyes: 'focus', mouth: 'grit', fx: ['slash2', 'dust'], hair: 0.4 }], [0.85, { af1: 1.0, af2: 0.1, lean: 0.2, x: 2 }], [1, {}]) },
    atk_heavy: { dur: 0.7, keys: K([0, {}], [0.45, { af1: 2.9, af2: 0.9, ab1: 2.8, ab2: 0.9, lean: -0.3, x: -3, sq: 0.06, lf1: 0.6, lf2: 0.3, lb1: -0.6, lb2: 0.4, eyes: 'angry', mouth: 'grit', tint: [255, 200, 120, 0.2], hair: -0.3 }], [0.6, { af1: 1.3, af2: 0, ab1: 1.2, ab2: 0.2, lean: 0.4, x: 5, lf1: 0.8, lf2: 0.3, lb1: -0.7, lb2: 0.3, eyes: 'angry', mouth: 'shout', fx: ['slash', 'speed'], ws: 1.15, hair: 0.5 }], [0.85, { af1: 0.5, af2: 0, lean: 0.3, x: 4, eyes: 'focus', mouth: 'flat' }], [1, {}]) },
    atk_aoe: { dur: 0.6, keys: K([0, {}], [0.25, { af1: 2.0, af2: 0.3, ab1: 1.8, lean: -0.2, sq: 0.08, eyes: 'focus', mouth: 'grit' }], [0.5, { af1: 1.6, af2: 0, ab1: 1.5, sq: -0.4, eyes: 'focus', mouth: 'shout', fx: ['spin'], hair: 0.6 }], [0.75, { af1: 1.6, af2: 0, sq: 0.1, fx: ['spin', 'dust'] }], [1, {}]) },
    atk_throw: { dur: 0.4, keys: K([0, {}], [0.35, { ab1: 2.8, ab2: 1.0, lean: -0.15, eyes: 'focus', mouth: 'grit' }], [0.55, { ab1: 1.5, ab2: 0, lean: 0.2, x: 2, eyes: 'focus', mouth: 'shout', fx: ['thrust'] }], [1, {}]) },
    atk_special: { dur: 0.6, keys: K([0, {}], [0.3, { lean: 0.45, x: -1, sq: 0.08, af1: 1.2, af2: 1.6, ab1: 1.4, ab2: 1.6, eyes: 'angry', mouth: 'grit' }], [0.55, { lean: 0.55, x: 7, lf1: 1, lf2: 0.3, lb1: -0.9, lb2: 0.3, af1: 1.3, ab1: 1.5, eyes: 'angry', mouth: 'shout', fx: ['speed', 'dust', 'spark'], hair: 0.6 }], [0.8, { lean: 0.2, x: 4 }], [1, {}]) },
  },
  rogue: {
    atk1: { dur: 0.4, keys: K([0, {}], [0.2, { af1: 1.6, af2: 0, wa: 0, lean: 0.25, x: 3, eyes: 'focus', mouth: 'flat', fx: ['thrust'] }], [0.4, { af1: 0.7, af2: 1.4, lean: 0.1, x: 1 }], [0.6, { ab1: 1.6, ab2: 0, af1: 0.6, af2: 1.4, lean: 0.25, x: 3, eyes: 'focus', mouth: 'grit', fx: ['thrust'] }], [1, {}]) },
    atk2: { dur: 0.45, keys: K([0, {}], [0.25, { af1: 2.6, af2: 0.4, ab1: 2.4, ab2: 0.5, lean: -0.2, sq: 0.06, eyes: 'focus', mouth: 'cat' }], [0.5, { af1: 0.9, af2: 0, ab1: 1.2, ab2: 0, lean: 0.3, x: 3, sq: -0.15, fx: ['slash'], eyes: 'focus', mouth: 'grit', hair: 0.5 }], [1, {}]) },
    atk_heavy: { dur: 0.7, keys: K([0, {}], [0.3, { y: 2, sq: 0.15, lean: 0.2, eyes: 'focus', mouth: 'grit' }], [0.55, { y: -10, x: 4, lean: 0.4, af1: 2.4, af2: 0.4, ab1: 2.3, ab2: 0.5, lf1: 0.9, lf2: 1.2, lb1: 0.3, lb2: 1.5, eyes: 'angry', mouth: 'shout', hair: -0.4 }], [0.75, { x: 6, sq: 0.12, af1: 1.4, af2: 0, ab1: 1.3, ab2: 0, lean: 0.5, eyes: 'angry', mouth: 'grit', fx: ['slash2', 'dust'] }], [1, {}]) },
    atk_aoe: { dur: 0.6, keys: K([0, {}], [0.35, { af1: 2.5, af2: 1.2, lean: -0.2, eyes: 'focus', mouth: 'cat' }], [0.55, { af1: 1.5, af2: 0, lean: 0.25, x: 2, eyes: 'focus', mouth: 'grit', fx: ['fan3'], wv: 0 }], [1, {}]) },
    atk_throw: { dur: 0.4, keys: K([0, {}], [0.35, { af1: 1.0, af2: 2.2, lean: -0.15, eyes: 'focus', mouth: 'cat' }], [0.55, { af1: 1.6, af2: 0, lean: 0.2, x: 2, wv: 0, eyes: 'focus', mouth: 'grit', fx: ['speed'] }], [1, {}]) },
    atk_special: { dur: 0.6, keys: K([0, {}], [0.35, { af1: 1.6, af2: 0, wa: 0, eyes: 'focus', mouth: 'cat', fx: ['mark'] }], [0.75, { af1: 1.6, af2: 0, eyes: 'focus', mouth: 'cat', fx: ['mark', 'sparkle'] }], [1, {}]) },
  },
  mage: {
    atk1: { dur: 0.45, keys: K([0, {}], [0.3, { af1: 1.2, af2: 1.0, wa: 1.4, ab1: 0.8, ab2: 1.2, lean: -0.1, eyes: 'focus', mouth: 'flat', fx: ['glow_staff'] }], [0.5, { af1: 1.6, af2: 0, wa: 0, ab1: 1.5, ab2: 0, lean: 0.15, x: 2, eyes: 'focus', mouth: 'open', fx: ['glow_staff', 'fire_hand'], hair: 0.3 }], [1, {}]) },
    atk2: { dur: 0.45, keys: K([0, {}], [0.3, { ab1: 2.9, ab2: 1.3, lean: -0.2, x: -1, eyes: 'focus', mouth: 'grit' }], [0.55, { ab1: 1.5, ab2: 0, lean: 0.25, x: 2, lf1: 0.5, lb1: -0.5, eyes: 'focus', mouth: 'shout', fx: ['speed'], hair: 0.4 }], [1, {}]) },
    atk_heavy: { dur: 0.7, keys: K([0, {}], [0.45, { af1: 2.8, af2: 0.1, wa: 0.2, ab1: 2.6, ab2: 0.3, y: -1, eyes: 'focus', mouth: 'grit', fx: ['glow_staff', 'sparkle'], tint: [140, 220, 255, 0.2], hair: 0.3 }], [0.65, { af1: 1.5, af2: 0, wa: 0, ab1: 1.4, ab2: 0.2, lean: 0.2, x: 2, eyes: 'angry', mouth: 'shout', fx: ['glow_staff', 'spark', 'speed'], hair: 0.5 }], [1, {}]) },
    atk_aoe: { dur: 0.6, keys: K([0, {}], [0.35, { af1: 2.6, af2: 0.2, wa: 0.2, y: -2, eyes: 'focus', mouth: 'grit', fx: ['glow_staff'] }], [0.55, { af1: 0.8, af2: 0.2, wa: 2.4, y: 2, sq: 0.12, lf1: 0.5, lf2: 0.6, lb1: -0.5, lb2: 0.5, eyes: 'focus', mouth: 'shout', fx: ['ice_hand', 'dust', 'sparkle'] }], [1, {}]) },
    atk_throw: { dur: 0.4, keys: K([0, {}], [0.3, { af1: 1.3, af2: 0.4, wa: 0.2, eyes: 'focus', fx: ['glow_staff'] }], [0.5, { af1: 1.6, af2: 0, wa: 0, x: 1, lean: 0.1, eyes: 'focus', mouth: 'open', fx: ['glow_staff', 'spark'] }], [1, {}]) },
    atk_special: { dur: 0.6, keys: K([0, {}], [0.4, { af1: 1.5, af2: 0.2, wa: 0.1, ab1: 1.6, ab2: 0, eyes: 'focus', mouth: 'flat', fx: ['ice_hand', 'glow_staff'], tint: [140, 210, 255, 0.15] }], [0.7, { af1: 1.6, af2: 0, ab1: 1.7, ab2: 0, x: 1, eyes: 'focus', mouth: 'open', fx: ['ice_hand', 'sparkle'], tint: [140, 210, 255, 0.15] }], [1, {}]) },
  },
  paladin: {
    atk1: { dur: 0.45, keys: K([0, {}], [0.3, { af1: 2.9, af2: 0.6, wa: 0, lean: -0.15, x: -1, eyes: 'focus', mouth: 'grit' }], [0.5, { af1: 1.2, af2: 0.1, lean: 0.25, x: 3, sq: 0.06, eyes: 'focus', mouth: 'shout', fx: ['slash2'] }], [0.75, { af1: 0.9, af2: 0.2, lean: 0.15, x: 2 }], [1, {}]) },
    atk2: { dur: 0.45, keys: K([0, {}], [0.3, { ab1: 1.2, ab2: 0.4, lean: -0.15, x: -1.5, eyes: 'focus', mouth: 'grit' }], [0.5, { ab1: 1.6, ab2: 0, lean: 0.3, x: 5, lf1: 0.7, lf2: 0.2, lb1: -0.6, lb2: 0.3, eyes: 'angry', mouth: 'shout', fx: ['shield_flash', 'speed'] }], [1, {}]) },
    atk_heavy: { dur: 0.7, keys: K([0, {}], [0.25, { y: 2, sq: 0.12, eyes: 'focus' }], [0.45, { y: -9, af1: 3.0, af2: 0.4, lean: -0.15, eyes: 'focus', mouth: 'shout', fx: ['holy'], hair: -0.4 }], [0.65, { sq: 0.15, af1: 1.1, af2: 0.1, lean: 0.35, x: 3, eyes: 'angry', mouth: 'grit', fx: ['holy', 'slash2', 'dust'] }], [1, {}]) },
    atk_aoe: { dur: 0.6, keys: K([0, {}], [0.3, { af1: 2.8, af2: 0.4, y: -2, eyes: 'focus', mouth: 'grit' }], [0.55, { ...KNEEL, af1: 0.6, af2: 0, wa: 0, lean: 0.25, lf2: 1.2, lb2: 1.2, eyes: 'focus', mouth: 'shout', fx: ['holy', 'dust', 'sparkle'] }], [0.85, { ...KNEEL, af1: 0.6, af2: 0, lean: 0.25, lf2: 1.2, lb2: 1.2, fx: ['holy'] }], [1, {}]) },
    atk_throw: { dur: 0.4, keys: K([0, {}], [0.4, { ab1: 1.6, ab2: 0, x: 1, eyes: 'focus', mouth: 'open', fx: ['shield_flash', 'holy'] }], [0.75, { ab1: 1.6, ab2: 0, eyes: 'focus', mouth: 'flat', fx: ['holy'] }], [1, {}]) },
    atk_special: { dur: 0.6, keys: K([0, {}], [0.35, { ...KNEEL, af1: 0.6, af2: 0, wa: 0, ab1: 1.4, ab2: 1.2, eyes: 'closed', mouth: 'flat', fx: ['holy'] }], [0.75, { ...KNEEL, af1: 0.6, af2: 0, ab1: 1.4, ab2: 1.2, eyes: 'focus', fx: ['holy', 'sparkle'] }], [1, {}]) },
  },
};
export const CLIP_NAMES = [...Object.keys(COMMON), 'atk1', 'atk2', 'atk_heavy', 'atk_aoe', 'atk_throw', 'atk_special'];
function getClip(cls, name) { return CLASS[cls]?.[name] || COMMON[name] || COMMON.idle; }
export function clipInfo(name, cls = 'warrior') { const c = getClip(cls, name); return { dur: c.dur, loop: !!c.loop }; }

function resolve(cls, k) {
  const q = { ...BASE, ...(REST[cls] || REST.warrior) }; if (k.G) Object.assign(q, GUARD[cls]);
  for (const [n, v] of Object.entries(k)) { if (n === 'G') continue; if (n[0] === '+') q[n.slice(1)] = (q[n.slice(1)] || 0) + v; else q[n] = v; }
  return q;
}
const ease = (t) => t * t * (3 - 2 * t);
function poseAt(cls, clip, u) {
  const ks = clip.keys; let i = 0; while (i < ks.length - 2 && u > ks[i + 1][0]) i++;
  const [t0, k0] = ks[i], [t1, k1] = ks[Math.min(i + 1, ks.length - 1)]; const a = resolve(cls, k0), b = resolve(cls, k1);
  const f = t1 > t0 ? ease(Math.min(1, Math.max(0, (u - t0) / (t1 - t0)))) : 0; const q = {};
  for (const n of Object.keys(a)) { const x = a[n], y = b[n]; q[n] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * f : (f > 0.5 && n !== 'fx' && n !== 'eyes' && n !== 'mouth' && n !== 'item' && n !== 'tint' ? y : x); }
  // 긴 동작이 끝나 갈 때 이전 키의 효과가 남지 않게
  if (f > 0.85 && !k1.fx && k1 !== k0) q.fx = b.fx;
  if (typeof a.tint === 'object' && a.tint && b.tint === null) q.tint = [a.tint[0], a.tint[1], a.tint[2], a.tint[3] * (1 - f)];
  return q;
}

// ───────── 프레임 ─────────
const cache = new Map(); let layer = null;
export function sdFrame(cls, name, t) {
  const clip = getClip(cls, name); const n = Math.max(1, Math.round(clip.dur * FPS)); let fi = Math.floor(t * FPS);
  fi = clip.loop ? ((fi % n) + n) % n : Math.max(0, Math.min(n, fi));
  const key = `${cls}|${name}|${fi}`; if (cache.has(key)) return cache.get(key);
  const q = poseAt(cls, clip, clip.loop ? fi / n : Math.min(1, fi / n));
  const W = U * SD_RES; const out = document.createElement('canvas'); out.width = W; out.height = W;
  if (!layer) { layer = document.createElement('canvas'); layer.width = W; layer.height = W; }
  const lc = layer.getContext('2d'); lc.clearRect(0, 0, W, W); drawSD(lc, cls, q, fi / FPS);
  if (q.tint && q.tint[3] > 0.01) { lc.save(); lc.globalCompositeOperation = 'source-atop'; lc.fillStyle = `rgba(${q.tint[0]},${q.tint[1]},${q.tint[2]},${q.tint[3]})`; lc.fillRect(0, 0, W, W); lc.restore(); }
  const oc = out.getContext('2d'); oc.globalAlpha = q.alpha ?? 1; oc.drawImage(layer, 0, 0);
  cache.set(key, out); return out;
}
export function sdLegacy(cls) {
  const frames = {}; const mk = (name, k, cnt) => { const d = clipInfo(name, cls).dur; for (let i = 0; i < cnt; i++) frames[k + i] = sdFrame(cls, name, d * i / cnt); };
  mk('idle', 'idle', 4); mk('walk', 'walk', 8); mk('atk1', 'atk', 4); frames.hurt0 = sdFrame(cls, 'hurt_mid', 0.1); frames.hurt1 = sdFrame(cls, 'hurt_mid', 0.25); frames.hurt = frames.hurt0;
  return { size: U, res: SD_RES, frames };
}
