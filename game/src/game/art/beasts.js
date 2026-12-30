// 동물형·물체형 적: 주인공(sd.js)과 같은 방식. 벡터 도형에 셀 그늘을 칠해 6배로 굽고 2칸씩 묶어 픽셀아트로 만든다.
// 좌표는 80칸 기준(발끝 y≈74, 오른쪽을 본다). 큰 적은 size/80 배로 키운다.
// 자세 q: { breathe 0..1, walk 0..1|null, atk -0.3..1, atkI 0..3, hurt 0|0.5|1 }
import { pixelize } from './pixelize.js';

const TAU = Math.PI * 2;
const P = () => new Path2D();
const LW = 0.75;
function pal(h, { shade = 0.28, light = 0.35, line = 0.62 } = {}) {
  const r = (h >> 16) & 255, g = (h >> 8) & 255, b = h & 255;
  const sh = (k) => `rgb(${Math.round(r * (1 - k) + 24 * k)},${Math.round(g * (1 - k) + 14 * k)},${Math.round(b * (1 - k) + 40 * k)})`;
  const li = `rgb(${Math.round(r + (255 - r) * light)},${Math.round(g + (255 - g) * light)},${Math.round(b + (240 - b) * light)})`;
  return [`rgb(${r},${g},${b})`, sh(shade), li, sh(line)];
}
function ell(x, y, rx, ry, rot = 0) { const p = P(); p.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); return p; }
function capsule(x1, y1, x2, y2, r1, r2) { const a = Math.atan2(y2 - y1, x2 - x1); const p = P(); p.arc(x1, y1, r1, a + Math.PI / 2, a - Math.PI / 2); p.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2); p.closePath(); return p; }
function poly(pts) { const p = P(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }
// 기본색 → 왼쪽 아래 그늘 → 오른쪽 위 밝은 띠 → 외곽선
function cel(ctx, p, c, { d = 1.3, hi = true, line = true, lw = LW } = {}) {
  ctx.fillStyle = c[0]; ctx.fill(p);
  ctx.save(); ctx.clip(p);
  const s = P(); s.rect(-300, -300, 700, 700); s.addPath(p, new DOMMatrix([1, 0, 0, 1, d * 0.8, -d])); ctx.fillStyle = c[1]; ctx.fill(s, 'evenodd');
  if (hi && c[2]) { const h = P(); h.rect(-300, -300, 700, 700); h.addPath(p, new DOMMatrix([1, 0, 0, 1, -d * 0.45, d * 0.55])); ctx.globalAlpha = 0.55; ctx.fillStyle = c[2]; ctx.fill(h, 'evenodd'); }
  ctx.restore();
  if (line) { ctx.lineWidth = lw; ctx.strokeStyle = c[3]; ctx.stroke(p); }
}
const dot = (ctx, x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
function shine(ctx, x, y, rx, ry, a = 0.8) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fffdf4'; ctx.fill(ell(x, y, rx, ry, -0.5)); ctx.restore(); }
// 둥근 눈: 흰자 + 눈동자 + 빛
function eyeR(ctx, x, y, r, iris, q, sharp = false) {
  if (q.hurt === 1) { ctx.strokeStyle = 'rgb(40,20,30)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x - r, y - r * 0.6); ctx.lineTo(x + r * 0.6, y); ctx.lineTo(x - r, y + r * 0.6); ctx.stroke(); return; }
  cel(ctx, ell(x, y, r, r * 1.15), ['#fbf8f2', '#d8d4e2', null, 'rgb(50,30,50)'], { d: 0.3, hi: false, lw: 0.5 });
  const pr = sharp ? ell(x + r * 0.2, y + 0.2, r * 0.35, r * 0.85) : ell(x + r * 0.22, y + 0.3, r * 0.62, r * 0.75);
  ctx.fillStyle = iris; ctx.fill(pr); dot(ctx, x + r * 0.05, y - r * 0.35, r * 0.28, '#ffffff');
}

// 생물마다 그리기 함수 (ctx, q, t)
const B = {};

// ── 젤리: 반투명한 몸 안에 작은 기포와 삼킨 물건이 보이고, 위에서 빛이 맺힌다
function jelly(ctx, q, o) {
  const { cx = 40, base = 74, rx = 20, ry = 16, col, eye = 'rgb(30,60,40)', inside } = o;
  const w = q.walk != null ? Math.sin(q.walk * TAU) : 0; const a = q.atk > 0 ? q.atk : 0;
  const sq = q.walk != null ? w * 0.14 : q.breathe * 0.06; const st = q.atk < 0 ? -q.atk * 0.5 : 0;
  const RX = rx * (1 + sq + a * 0.12 + st * 0.3), RY = ry * (1 - sq * 0.9 + a * 0.18 - st * 0.35);
  const X = cx + a * 5 - st * 3, top = base - RY * 2;
  const p = P(); p.moveTo(X - RX, base - 1); p.bezierCurveTo(X - RX * 1.05, top + RY * 0.7, X - RX * 0.55, top, X + RX * 0.05, top); p.bezierCurveTo(X + RX * 0.7, top, X + RX * 1.08, top + RY * 0.8, X + RX, base - 1);
  p.quadraticCurveTo(X + RX * 0.5, base + 1.2, X, base); p.quadraticCurveTo(X - RX * 0.5, base + 1.2, X - RX, base - 1); p.closePath();
  ctx.save(); ctx.globalAlpha = 0.95; cel(ctx, p, col, { d: RY * 0.35 }); ctx.restore();
  ctx.save(); ctx.clip(p);
  if (inside) inside(ctx, X, top, RX, RY, base);
  for (let k = 0; k < 4; k++) { const bx = X - RX * 0.5 + ((k * 37) % 10) / 10 * RX, by = base - 3 - ((k * 53) % 10) / 10 * RY * 1.2; ctx.globalAlpha = 0.55; ctx.strokeStyle = col[2]; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(bx, by, 0.9 + (k % 2) * 0.6, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.restore();
  shine(ctx, X - RX * 0.45, top + RY * 0.42, RX * 0.2, RY * 0.13);
  dot(ctx, X - RX * 0.7, top + RY * 0.8, 0.9, '#ffffff');
  const ey = top + RY * 0.95;
  eyeR(ctx, X + RX * 0.18, ey, RX * 0.13, eye, q); eyeR(ctx, X + RX * 0.55, ey, RX * 0.12, eye, q);
  // 입
  ctx.strokeStyle = col[3]; ctx.lineWidth = 0.6; ctx.beginPath();
  if (q.atk > 0.4) { ctx.fillStyle = 'rgb(70,20,40)'; ctx.fill(ell(X + RX * 0.38, ey + RY * 0.42, RX * 0.13, RY * 0.15)); }
  else { ctx.moveTo(X + RX * 0.3, ey + RY * 0.35); ctx.quadraticCurveTo(X + RX * 0.38, ey + RY * 0.47, X + RX * 0.46, ey + RY * 0.35); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,130,150,0.45)'; ctx.fill(ell(X + RX * 0.05, ey + RY * 0.3, RX * 0.09, RY * 0.06)); ctx.fill(ell(X + RX * 0.75, ey + RY * 0.3, RX * 0.08, RY * 0.06));
  return { X, top, RX, RY };
}
B.slime = (ctx, q) => jelly(ctx, q, { col: pal(0x6fcf8e, { shade: 0.3, light: 0.5 }), inside: (c, X, top, RX, RY, base) => { c.globalAlpha = 0.5; cel(c, ell(X - RX * 0.35, base - RY * 0.6, 2.2, 1.6, 0.4), pal(0x3e8a5a), { d: 0.4, line: false }); } });
B.golden_slime = (ctx, q) => { const j = jelly(ctx, q, { rx: 21, ry: 17, col: pal(0xf2c24e, { shade: 0.3, light: 0.6 }), eye: 'rgb(110,50,10)', inside: (c, X, top, RX, RY, base) => { for (let k = 0; k < 5; k++) { c.globalAlpha = 0.8; cel(c, ell(X - RX * 0.6 + k * RX * 0.3, base - 3 - (k % 2) * 2.5, 2.2, 1.3), pal(0xffe08a), { d: 0.3, lw: 0.4 }); } } });
  // 작은 왕관
  const cx = j.X + j.RX * 0.05, cy = j.top + 1.5; const cr = poly([[cx - 5, cy], [cx - 5.5, cy - 5], [cx - 2.6, cy - 2.4], [cx, cy - 6.2], [cx + 2.6, cy - 2.4], [cx + 5.5, cy - 5], [cx + 5, cy]]);
  cel(ctx, cr, pal(0xf4d36a, { light: 0.6 }), { d: 0.6, lw: 0.5 }); dot(ctx, cx, cy - 1.6, 0.9, 'rgb(230,60,90)'); };
B.giant_slime = (ctx, q) => jelly(ctx, q, { cx: 40, rx: 30, ry: 24, col: pal(0x52b87a, { shade: 0.34, light: 0.45 }), inside: (c, X, top, RX, RY, base) => {
  c.globalAlpha = 0.6; cel(c, capsule(X - RX * 0.55, base - RY * 0.5, X - RX * 0.1, base - RY * 0.75, 1.3, 1.1), pal(0xe8e0cc), { d: 0.3, lw: 0.4 }); cel(c, ell(X - RX * 0.05, base - RY * 0.78, 2, 1.8), pal(0xe8e0cc), { d: 0.3, lw: 0.4 });
  cel(c, ell(X + RX * 0.45, base - RY * 0.35, 3, 1.6, 0.3), pal(0x9a8a7a), { d: 0.3, lw: 0.4 }); } });

// ── 쥐: 통통한 몸, 큰 귀, 긴 꼬리. 걸을 때 다리 넷이 번갈아
B.rat = (ctx, q) => {
  const w = q.walk != null ? q.walk * TAU : 0; const L = q.atk > 0 ? q.atk * 6 : q.atk * 8; const bob = q.walk != null ? Math.abs(Math.sin(w)) * -1.2 : q.breathe * 0.4;
  const fur = pal(0x8a7a86, { shade: 0.32, light: 0.4 }), pink = pal(0xe8a6b0, { shade: 0.22 }), belly = pal(0xc8bcc4);
  const t = P(); t.moveTo(24, 64 + bob); t.bezierCurveTo(12, 66, 10, 54 - Math.sin(w) * 2, 3, 57); ctx.lineWidth = 2.2; ctx.strokeStyle = pink[3]; ctx.stroke(t); ctx.lineWidth = 1.4; ctx.strokeStyle = pink[0]; ctx.stroke(t);
  const legs = [[30, 0], [48, Math.PI]]; for (const [lx, ph] of legs) for (const back of [1, 0]) { const s = Math.sin(w + ph + (back ? Math.PI : 0)) * (q.walk != null ? 3 : 0); cel(ctx, capsule(lx + L + back * 2, 66 + bob, lx + L + back * 2 + s, 73, 2.2, 1.9), back ? pal(0x6a5a66) : fur, { d: 0.6 }); cel(ctx, ell(lx + L + back * 2 + s + 1, 73.5, 2.4, 1.1), pink, { d: 0.3, lw: 0.4 }); }
  const body = P(); body.ellipse(38 + L * 0.6, 62 + bob, 16, 10.5, -0.05, 0, TAU); cel(ctx, body, fur, { d: 3 });
  ctx.save(); ctx.clip(body); cel(ctx, ell(40 + L * 0.6, 70 + bob, 12, 4.5), belly, { d: 0.5, line: false }); ctx.restore();
  const hx = 53 + L, hy = 58 + bob + (q.atk > 0.5 ? 2 : 0);
  cel(ctx, ell(hx - 4, hy - 8, 5, 5.5, -0.3), fur, { d: 0.8 }); cel(ctx, ell(hx - 4, hy - 8, 3, 3.5, -0.3), pink, { d: 0.4, line: false });
  const head = P(); head.moveTo(hx - 7, hy - 5); head.bezierCurveTo(hx - 1, hy - 9, hx + 7, hy - 4, hx + 10, hy + 1); head.quadraticCurveTo(hx + 4, hy + 5, hx - 6, hy + 4); head.closePath(); cel(ctx, head, fur, { d: 1.2 });
  cel(ctx, ell(hx + 0.5, hy - 7, 4.5, 5, 0.2), fur, { d: 0.8 }); cel(ctx, ell(hx + 0.5, hy - 7, 2.8, 3.2, 0.2), pink, { d: 0.4, line: false });
  dot(ctx, hx + 10, hy + 0.6, 1.4, 'rgb(220,110,130)');
  if (q.hurt === 1) { ctx.strokeStyle = 'rgb(30,20,30)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(hx + 2, hy - 2.5); ctx.lineTo(hx + 4.5, hy - 1); ctx.stroke(); }
  else { dot(ctx, hx + 3.5, hy - 1.6, 1.5, 'rgb(30,16,26)'); dot(ctx, hx + 3.9, hy - 2.2, 0.5, '#fff'); }
  if (q.atk > 0.4) { ctx.fillStyle = '#fbf6ea'; ctx.fillRect(hx + 7, hy + 1.6, 1, 1.6); ctx.fillRect(hx + 8.4, hy + 1.6, 1, 1.6); }
  ctx.strokeStyle = 'rgba(240,230,240,0.8)'; ctx.lineWidth = 0.35; for (const dy of [-0.6, 0.8]) { ctx.beginPath(); ctx.moveTo(hx + 8, hy + 0.5); ctx.lineTo(hx + 14, hy + dy * 2); ctx.stroke(); }
};

// ── 박쥐 떼: 세 마리, 날갯짓 위상이 서로 다르다
function bat(ctx, x, y, s, ph, q) {
  const f = Math.sin(ph); const body = pal(0x5a4a6e, { shade: 0.34, light: 0.4 }), wing = pal(0x7a5a8a, { shade: 0.36 }), inner = pal(0xb07a9a);
  for (const sd of [-1, 1]) { const wp = P(); const tipY = y - 6 * s * f - 1 * s; wp.moveTo(x, y); wp.quadraticCurveTo(x + sd * 6 * s, tipY - 3 * s, x + sd * 11 * s, tipY); wp.lineTo(x + sd * 9 * s, tipY + 3 * s); wp.quadraticCurveTo(x + sd * 7.5 * s, tipY + 2 * s, x + sd * 6.5 * s, tipY + 4.5 * s); wp.quadraticCurveTo(x + sd * 4.5 * s, tipY + 3 * s, x + sd * 3.5 * s, y + 3 * s); wp.closePath(); cel(ctx, wp, sd < 0 ? body : wing, { d: 0.6, lw: 0.55 });
    ctx.save(); ctx.clip(wp); ctx.globalAlpha = 0.45; ctx.fillStyle = inner[0]; ctx.fill(ell(x + sd * 6 * s, tipY + 3 * s, 3 * s, 1.5 * s)); ctx.restore(); }
  cel(ctx, ell(x, y + 1 * s, 3.4 * s, 3.8 * s), body, { d: 0.8, lw: 0.55 });
  for (const sd of [-1, 1]) cel(ctx, poly([[x + sd * 1 * s, y - 2 * s], [x + sd * 2.6 * s, y - 6 * s], [x + sd * 3 * s, y - 1.5 * s]]), body, { d: 0.3, lw: 0.45 });
  const ec = q.hurt === 1 ? 'rgb(255,255,255)' : 'rgb(255,90,110)'; dot(ctx, x + 1.4 * s, y + 0.2 * s, 0.75 * s, ec); dot(ctx, x - 0.6 * s, y + 0.2 * s, 0.6 * s, ec);
  ctx.fillStyle = '#fff'; ctx.fillRect(x + 0.2 * s, y + 2.4 * s, 0.5 * s, 0.9 * s);
}
B.bat_swarm = (ctx, q, t) => {
  const ph = (q.walk != null ? q.walk : q.breathe * 0.5) * TAU * 2 + (q.atk > 0 ? q.atk * 3 : 0); const L = q.atk > 0 ? q.atk * 8 : 0;
  bat(ctx, 26 + L * 0.6, 42, 1.05, ph + 2, q); bat(ctx, 54 + L, 36, 1.2, ph, q); bat(ctx, 42 + L * 0.8, 56, 1.3, ph + 4, q);
};

// ── 늪 독사: S자로 몸을 접고 고개를 든다. 배는 밝은 띠
B.swamp_viper = (ctx, q) => {
  const w = q.walk != null ? q.walk * TAU : q.breathe * 1.2; const L = q.atk > 0 ? q.atk * 10 : q.atk * 6; const back = pal(0x5a9a4a, { shade: 0.34, light: 0.4 }), belly = pal(0xd8cf7a);
  const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([12 + u * 34 + L * u * u, 70 - Math.sin(u * Math.PI * 1.6 + w) * 4 * (1 - u * 0.5) - u * u * 16]); }
  for (let i = 0; i < pts.length - 1; i++) { const r = 2.2 + Math.sin((i / 14) * Math.PI) * 3.2; cel(ctx, capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], r, r), back, { d: 0.8, line: false }); }
  ctx.lineWidth = 0.75; ctx.strokeStyle = back[3]; // 무늬
  for (let i = 2; i < 13; i += 2) { const [x, y] = pts[i]; cel(ctx, ell(x, y - 1.5, 1.6, 1.1), pal(0x2e5a2a), { d: 0.2, line: false }); cel(ctx, ell(x + 0.6, y + 2.2, 2.2, 0.9), belly, { d: 0.2, line: false }); }
  const [hx, hy] = pts[14]; const hp = P(); hp.moveTo(hx - 4, hy + 2); hp.bezierCurveTo(hx - 3, hy - 5, hx + 6, hy - 6, hx + 10, hy - 1); hp.quadraticCurveTo(hx + 6, hy + 4, hx - 4, hy + 2); hp.closePath(); cel(ctx, hp, back, { d: 1 });
  dot(ctx, hx + 3.5, hy - 2.2, 1.4, 'rgb(250,210,60)'); ctx.fillStyle = 'rgb(20,20,10)'; ctx.fillRect(hx + 3.3, hy - 3.4, 0.6, 2.4);
  if (q.atk > 0.4) { ctx.strokeStyle = 'rgb(220,60,80)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(hx + 10, hy - 0.5); ctx.lineTo(hx + 14, hy - 1); ctx.lineTo(hx + 15.5, hy - 2.3); ctx.moveTo(hx + 14, hy - 1); ctx.lineTo(hx + 15.5, hy + 0.4); ctx.stroke(); }
};

// ── 독거미: 둥근 배에 초록 독 무늬, 다리 여덟
B.poison_spider = (ctx, q) => {
  const w = q.walk != null ? q.walk * TAU : 0; const L = q.atk > 0 ? q.atk * 5 : q.atk * 5; const body = pal(0x4a3450, { shade: 0.36, light: 0.35 }), leg = pal(0x3a2a40, { shade: 0.3 });
  for (const far of [1, 0]) for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.5; const s = Math.sin(w + i * 1.7 + far * Math.PI) * (q.walk != null ? 2.5 : 0); const sx = 44 + L + (far ? -1 : 0), sy = 62;
    const kx = sx + Math.sin(a + 0.4) * 16 * (i < 2 ? 1 : 1.1) * (i < 2 ? 1 : -0.9), ky = 50 - Math.abs(Math.cos(a)) * 2; const fx = kx + (i < 2 ? 6 : -6) + s, fy = 73;
    const c = far ? pal(0x2a1e30) : leg; cel(ctx, capsule(sx, sy, kx, ky, 1.6, 1.3), c, { d: 0.4, lw: 0.55 }); cel(ctx, capsule(kx, ky, fx, fy, 1.3, 0.7), c, { d: 0.4, lw: 0.55 }); }
  const ab = ell(32 + L * 0.5, 60, 13, 11, -0.15); cel(ctx, ab, body, { d: 3 });
  ctx.save(); ctx.clip(ab); for (const [x, y, r] of [[28, 55, 2.6], [34, 58, 2], [29, 63, 1.7]]) cel(ctx, ell(x + L * 0.5, y, r, r * 0.8), pal(0x7ae06a, { light: 0.6 }), { d: 0.4, line: false }); ctx.restore();
  shine(ctx, 27 + L * 0.5, 53, 3, 1.6, 0.5);
  cel(ctx, ell(48 + L, 63, 7.5, 6.5), body, { d: 1.4 });
  for (const [x, y, r] of [[51, 61, 1.3], [53.5, 61.5, 1.1], [50.5, 64, 0.8], [53, 64.3, 0.8]]) dot(ctx, x + L, y, r, q.hurt === 1 ? 'rgb(255,255,255)' : 'rgb(255,80,90)');
  cel(ctx, capsule(54 + L, 66, 56.5 + L + (q.atk > 0.4 ? 2 : 0), 69.5, 1, 0.5), pal(0xe8e0d0), { d: 0.2, lw: 0.4 });
};

// ── 골렘: 넓은 어깨, 작은 머리, 몸통에 빛나는 핵. 뼈/황금 두 가지
function golem(ctx, q, mat, core, deco) {
  const w = q.walk != null ? q.walk * TAU : 0; const bob = q.walk != null ? -Math.abs(Math.sin(w)) * 1.5 : q.breathe * 0.6; const L = q.atk > 0 ? q.atk * 4 : q.atk * 4; const raise = q.atk < 0 ? -q.atk * 30 : q.atk > 0.6 ? 0 : q.atk > 0 ? 8 : 0;
  for (const [x, s] of [[31, 1], [49, -1]]) { const st = Math.sin(w) * s * (q.walk != null ? 3 : 0); cel(ctx, capsule(x + L * 0.3, 58 + bob, x + st + L * 0.3, 70, 5.5, 5), mat, { d: 1.2 }); cel(ctx, ell(x + st + L * 0.3 + 1, 72, 7, 3.2), mat, { d: 0.8 }); }
  const torso = P(); torso.moveTo(24 + L, 34 + bob); torso.bezierCurveTo(30 + L, 26 + bob, 52 + L, 26 + bob, 58 + L, 34 + bob); torso.bezierCurveTo(60 + L, 46 + bob, 54 + L, 60 + bob, 41 + L, 61 + bob); torso.bezierCurveTo(28 + L, 60 + bob, 22 + L, 46 + bob, 24 + L, 34 + bob); torso.closePath();
  cel(ctx, capsule(22 + L, 36 + bob, 20 + L, 58 + bob, 6, 7), mat, { d: 1.5 });
  cel(ctx, torso, mat, { d: 4 }); if (deco) deco(ctx, L, bob);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(42 + L, 45 + bob, 0, 42 + L, 45 + bob, 8); g.addColorStop(0, core); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fill(ell(42 + L, 45 + bob, 8, 8)); ctx.restore();
  cel(ctx, ell(42 + L, 45 + bob, 3.2, 3.6), pal(0xfff0c0, { light: 0.7 }), { d: 0.5, lw: 0.5 });
  cel(ctx, ell(43 + L, 24 + bob, 7.5, 6.5), mat, { d: 1.4 });
  for (const x of [41, 46]) { ctx.fillStyle = q.hurt === 1 ? '#fff' : core; ctx.fillRect(x + L - 1, 23 + bob, 2.2, 1.6); }
  const ax = 62 + L + (q.atk > 0.4 ? 4 : 0); cel(ctx, capsule(58 + L, 36 + bob, ax, 56 + bob - raise, 6, 7.5), mat, { d: 1.5 });
}
const BONE = pal(0xe6dcc6, { shade: 0.26, light: 0.4 }), GOLDP = pal(0xe9b84a, { shade: 0.3, light: 0.55 });
B.bone_golem = (ctx, q) => golem(ctx, q, BONE, 'rgba(255,140,60,0.9)', (c, L, bob) => { c.strokeStyle = BONE[3]; c.lineWidth = 0.7; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(30 + L, 37 + k * 5 + bob); c.quadraticCurveTo(42 + L, 40 + k * 5 + bob, 54 + L, 37 + k * 5 + bob); c.stroke(); } });
B.gold_golem = (ctx, q) => golem(ctx, q, GOLDP, 'rgba(120,220,255,0.95)', (c, L, bob) => { for (const [x, y] of [[30, 34], [52, 35], [34, 54], [49, 55]]) cel(c, ell(x + L, y + bob, 1.4, 1.4), pal(0xfff0b0, { light: 0.7 }), { d: 0.3, lw: 0.4 }); c.strokeStyle = GOLDP[3]; c.lineWidth = 0.6; c.beginPath(); c.moveTo(28 + L, 46 + bob); c.lineTo(56 + L, 46 + bob); c.stroke(); });

// ── 미믹: 나무 상자, 금테, 벌리면 이빨과 혀
B.mimic = (ctx, q) => {
  const open = q.atk > 0 ? q.atk : q.atk < 0 ? 0 : q.walk != null ? 0.35 + Math.sin(q.walk * TAU) * 0.2 : q.breathe * 0.12; const hop = q.walk != null ? -Math.abs(Math.sin(q.walk * TAU)) * 3 : 0;
  const wood = pal(0x9a6a40, { shade: 0.34, light: 0.35 }), gold = pal(0xe8b84a, { light: 0.55 }); const y0 = 52 + hop;
  const box = P(); box.rect(18, y0, 44, 21); cel(ctx, box, wood, { d: 2 });
  ctx.strokeStyle = wood[3]; ctx.lineWidth = 0.5; for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(18, y0 + k * 7); ctx.lineTo(62, y0 + k * 7); ctx.stroke(); }
  for (const x of [18, 58]) cel(ctx, P2rect(x, y0, 4, 21), gold, { d: 0.5, lw: 0.5 });
  const ang = -open * 0.75; ctx.save(); ctx.translate(18, y0); ctx.rotate(ang);
  if (open > 0.12) { ctx.restore(); ctx.fillStyle = 'rgb(60,14,30)'; ctx.fill(poly([[19, y0], [61, y0], [61 + Math.sin(-ang) * 0, y0 - Math.sin(-ang) * 40], [19, y0 - 2]])); for (let k = 0; k < 7; k++) cel(ctx, poly([[21 + k * 6, y0], [23.5 + k * 6, y0 - 4], [26 + k * 6, y0]]), pal(0xf4eedc), { d: 0.2, lw: 0.4 });
    cel(ctx, capsule(44, y0 - 1, 56 + open * 8, y0 - 6 + open * 6, 2.2, 1.6), pal(0xe0607a), { d: 0.4, lw: 0.5 }); ctx.save(); ctx.translate(18, y0); ctx.rotate(ang); }
  const lid = P(); lid.moveTo(0, 0); lid.lineTo(44, 0); lid.lineTo(42, -11); lid.quadraticCurveTo(22, -16, 2, -11); lid.closePath(); cel(ctx, lid, wood, { d: 1.6 });
  cel(ctx, P2rect(0, -2.5, 44, 2.5), gold, { d: 0.4, lw: 0.5 });
  if (open > 0.12) for (let k = 0; k < 7; k++) cel(ctx, poly([[3 + k * 6, 0], [5.5 + k * 6, 4], [8 + k * 6, 0]]), pal(0xf4eedc), { d: 0.2, lw: 0.4 });
  cel(ctx, P2rect(19, -5, 6, 6), gold, { d: 0.4, lw: 0.5 });
  if (open > 0.2) { dot(ctx, 10, -6, 1.3, q.hurt === 1 ? '#fff' : 'rgb(255,220,70)'); dot(ctx, 34, -6, 1.3, q.hurt === 1 ? '#fff' : 'rgb(255,220,70)'); }
  ctx.restore();
};
function P2rect(x, y, w, h) { const p = P(); p.rect(x, y, w, h); return p; }

// ── 금화 더미 수집가: 금화 산 위에 웅크린 뿔 달린 작은 도깨비
B.vault_hoarder = (ctx, q) => {
  const L = q.atk > 0 ? q.atk * 5 : q.atk * 4; const bob = q.walk != null ? -Math.abs(Math.sin(q.walk * TAU)) * 1.5 : q.breathe * 0.6; const gold = pal(0xe9b84a, { shade: 0.3, light: 0.6 });
  const hill = P(); hill.moveTo(8, 74); hill.bezierCurveTo(12, 56, 28, 50, 40, 50); hill.bezierCurveTo(54, 50, 68, 56, 72, 74); hill.closePath(); cel(ctx, hill, gold, { d: 3 });
  for (let k = 0; k < 16; k++) { const x = 14 + ((k * 29) % 52), y = 70 - ((k * 17) % 16) - (x > 25 && x < 55 ? 4 : 0); cel(ctx, ell(x, y, 2.6, 1.4), pal(0xf6d070, { light: 0.6 }), { d: 0.3, lw: 0.4 }); }
  const skin = pal(0x9a5a8a, { shade: 0.3 }), cloth = pal(0x4a2a5a);
  cel(ctx, ell(42 + L, 46 + bob, 9, 8), cloth, { d: 1.5 });
  const ax = 52 + L + (q.atk > 0.4 ? 5 : 0); cel(ctx, capsule(48 + L, 42 + bob, ax, 47 + bob - (q.atk < 0 ? 6 : 0), 2.2, 1.8), skin, { d: 0.5 });
  for (let k = 0; k < 3; k++) cel(ctx, poly([[ax + 1, 45 + bob + k * 1.4], [ax + 4, 44 + bob + k * 1.8], [ax + 1.5, 46.5 + bob + k * 1.4]]), pal(0xf0e8d8), { d: 0.2, lw: 0.35 });
  cel(ctx, ell(44 + L, 34 + bob, 8, 7.5), skin, { d: 1.2 });
  for (const s of [-1, 1]) cel(ctx, poly([[44 + L + s * 4, 28 + bob], [44 + L + s * 8, 20 + bob], [44 + L + s * 6.5, 29 + bob]]), pal(0xf0e8d8), { d: 0.4, lw: 0.5 });
  eyeR(ctx, 46 + L, 34 + bob, 1.9, 'rgb(255,200,40)', q, true); eyeR(ctx, 50.5 + L, 34 + bob, 1.7, 'rgb(255,200,40)', q, true);
  ctx.strokeStyle = skin[3]; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(46 + L, 38.5 + bob); ctx.quadraticCurveTo(48.5 + L, 40 + bob, 51 + L, 38.3 + bob); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(47 + L, 38.6 + bob, 0.7, 1); ctx.fillRect(49.6 + L, 38.6 + bob, 0.7, 1);
  cel(ctx, ell(36 + L, 50 + bob, 4.5, 4), pal(0x8a5a2a), { d: 0.6 }); cel(ctx, ell(36 + L, 46.5 + bob, 1.8, 1), pal(0xd8a040), { d: 0.2, lw: 0.4 });
};

// 작은 것은 키운다 (발끝 기준)
for (const [id, k] of [['poison_spider', 1.45], ['swamp_viper', 1.35], ['slime', 1.15], ['rat', 1.15]]) { const f = B[id]; B[id] = (ctx, q) => { ctx.save(); ctx.translate(40, 74); ctx.scale(k, k); ctx.translate(-40, -74); f(ctx, q); ctx.restore(); }; }
export const BEASTS = new Set(Object.keys(B));
// 한 프레임 그리기: size 칸짜리 캔버스(픽셀 모드면 이미 픽셀아트로 줄인 것)
export function beastFrame(id, q, size) {
  const R = 6, W = size * R; const c = document.createElement('canvas'); c.width = W; c.height = W; const ctx = c.getContext('2d');
  ctx.scale(R * size / 80, R * size / 80); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  B[id](ctx, q);
  if (q.hurt) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = `rgba(255,255,255,${q.hurt === 1 ? 0.4 : 0.1})`; ctx.fillRect(0, 0, W, W); }
  return pixelize(c, 2, { rim: 0.16, alphaCut: 0.4 });
}
