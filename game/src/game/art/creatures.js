// 캐릭터·몬스터 그림. 뼈대(rig)에 부위(캡슐·타원)를 붙이고 자세 값으로 프레임을 뽑는다.
// 프레임: idle 0~3(숨쉬기), walk 0~7, atk 0~3(준비·휘두르기·타격·되돌리기), hurt 0~1. 2배 해상도(CFG.ART_RES)로 굽는다. 모두 오른쪽을 본다.
import { Pix, ramp, mix } from '../../engine/pixel.js';
import { M } from './palettes.js';
import { CFG } from '../config.js';
import { pixelize } from './pixelize.js';
import { BEASTS, beastFrame } from './beasts.js';
const PIXEL = typeof location === 'undefined' || new URLSearchParams(location.search).get('pixel') !== '0';

const TAU = Math.PI * 2;
export const FRAMES = ['idle0', 'idle1', 'idle2', 'idle3', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7', 'atk0', 'atk1', 'atk2', 'atk3', 'hurt0', 'hurt1'];
export const FRAME_COUNT = { idle: 4, walk: 8, atk: 4, hurt: 2 };
// 프레임 이름 → 자세 값. idle: 숨쉬기 0..1, walk: 걸음 위상 0..1, atk: 준비(-)→타격(1)→되돌림, hurt: 1(움찔)·0.5(회복)
function poseOf(name) {
  const n = +name.replace(/\D/g, '');
  if (name.startsWith('idle')) return { breathe: (1 - Math.cos(n / 4 * TAU)) / 2, walk: null, atk: 0 };
  if (name.startsWith('walk')) return { breathe: 0, walk: n / 8, atk: 0 };
  if (name.startsWith('atk')) return { breathe: 0, walk: null, atk: [-0.3, 0.55, 1, 0.5][n], atkI: n };
  return { breathe: 0, walk: null, atk: 0, hurt: n === 0 ? 1 : 0.5 };
}

// ───────────── 사람형 뼈대 ─────────────
function weapon(p, kind, hx, hy, ang, o) {
  const dx = Math.cos(ang), dy = Math.sin(ang); const s = o.k || 1;
  const along = (d) => [hx + dx * d * s, hy + dy * d * s];
  if (kind === 'sword' || kind === 'greatsword') {
    const L = kind === 'greatsword' ? 30 : 22; const [tx, ty] = along(L);
    p.capsule(hx - dx * 4, hy - dy * 4, hx + dx * 2, hy + dy * 2, 1.6, 1.6, M.leather);
    p.capsule(hx - dy * 5, hy + dx * 5, hx + dy * 5, hy - dx * 5, 1.4, 1.4, M.gold);
    p.capsule(hx + dx * 3, hy + dy * 3, tx, ty, kind === 'greatsword' ? 3.2 : 2.4, 0.8, o.blade || M.steel, { amb: 0.35, diff: 1.1 });
    p.line(hx + dx * 4, hy + dy * 4, tx - dx * 3, ty - dy * 3, (o.blade || M.steel)[5]);
  } else if (kind === 'dagger') {
    const [tx, ty] = along(12); p.capsule(hx - dx * 2, hy - dy * 2, hx + dx * 2, hy + dy * 2, 1.5, 1.5, M.darkLeather); p.capsule(hx + dx * 2, hy + dy * 2, tx, ty, 1.8, 0.6, M.steel, { amb: 0.4 });
  } else if (kind === 'staff') {
    const [tx, ty] = along(28); const [bx, by] = along(-14); p.capsule(bx, by, tx, ty, 1.6, 1.6, M.wood, { tex: 0.4, texScale: 1.5 });
    p.ellipse(tx, ty, 4.2, 4.2, o.orb || M.sapphire, { amb: 0.4, diff: 1.1 }); p.glow(tx, ty, 9, (o.orb || M.sapphire)[5], 0.55);
  } else if (kind === 'mace') {
    const [tx, ty] = along(18); p.capsule(hx - dx * 3, hy - dy * 3, tx, ty, 1.5, 1.5, M.wood); p.ellipse(tx, ty, 4.6, 4.6, M.steel, { amb: 0.3 }); for (let k = 0; k < 6; k++) p.px(tx + Math.cos(k) * 6, ty + Math.sin(k) * 6, M.steel[4]);
  } else if (kind === 'axe') {
    const [tx, ty] = along(20); p.capsule(hx - dx * 3, hy - dy * 3, tx, ty, 1.6, 1.6, M.wood);
    const nx = -dy, ny = dx; p.poly([[tx - dx * 6, ty - dy * 6], [tx + nx * 9 - dx * 8, ty + ny * 9 - dy * 8], [tx + nx * 10 + dx * 4, ty + ny * 10 + dy * 4], [tx + dx * 1, ty + dy * 1]], o.blade || M.steel, { v: 0.55, bevel: 0.3 });
  } else if (kind === 'spear') {
    const [tx, ty] = along(30); const [bx, by] = along(-10); p.capsule(bx, by, tx, ty, 1.3, 1.3, M.wood); const [sx, sy] = along(36); p.capsule(tx, ty, sx, sy, 2.4, 0.5, M.steel);
  } else if (kind === 'sling') {
    p.line(hx, hy, hx + dx * 8, hy + 6, M.leather[2]); p.ellipse(hx + dx * 8, hy + 7, 2.5, 2.5, M.stone);
  } else if (kind === 'scythe') {
    const [tx, ty] = along(32); const [bx, by] = along(-8); p.capsule(bx, by, tx, ty, 1.5, 1.5, M.darkLeather);
    p.poly([[tx, ty], [tx + 14, ty + 4], [tx + 20, ty + 14], [tx + 10, ty + 6]], M.steel, { v: 0.6, bevel: 0.3 });
  } else if (kind === 'claw') { /* 맨손 */ }
}

// 애니풍 사람형: 큰 머리(몸의 약 1/3), 아래쪽에 큰 눈, 갈래 진 앞머리, 가는 팔다리, 셀 셰이딩.
// 모두 오른쪽 3/4 방향을 본다. 가까운 눈(오른쪽)이 크고 먼 눈(왼쪽)은 좁다.
// 사람형 (2배 해상도). 머리:몸 = 약 1:3.3의 날렵한 비율, 무릎·팔꿈치가 있는 2마디 팔다리(IK),
// 8프레임 걷기(딛기·내려앉기·지나가기·올라서기), 4프레임 공격(준비·휘두르기·타격·되돌리기), 2프레임 피격.
// 얼굴은 실제 픽셀 단위(dot/dfill)로 그려 눈·속눈썹·입이 곱게 나온다. 모두 오른쪽을 본다.
const WHITE = [246, 242, 236];
function darker(c, k = 0.45) { return mix(c, [16, 10, 26], k); }
// 두 마디 관절 위치: (ax,ay)에서 (bx,by)로, 길이 L1·L2, bend=+1이면 관절이 앞(오른쪽)으로 꺾인다
function ik(ax, ay, bx, by, L1, L2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.01; const dm = L1 + L2 - 0.05;
  if (d > dm) { bx = ax + dx / d * dm; by = ay + dy / d * dm; dx = bx - ax; dy = by - ay; d = dm; }
  const a = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))); const ang = Math.atan2(dy, dx) - a * bend;
  return [ax + Math.cos(ang) * L1, ay + Math.sin(ang) * L1, bx, by];
}
// 휘두른 자리에 남는 잔상(스미어)
function smear(p, cx, cy, a0, a1, r0, r1, col) {
  const k = p.k || 1; const X = cx * k, Y = cy * k, R0 = r0 * k, R1 = r1 * k; const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
  for (let y = Math.floor(Y - R1); y <= Y + R1; y++) for (let x = Math.floor(X - R1); x <= X + R1; x++) {
    const dx = x + 0.5 - X, dy = y + 0.5 - Y; const r = Math.hypot(dx, dy); if (r < R0 || r > R1) continue;
    let a = Math.atan2(dy, dx); while (a < lo) a += Math.PI * 2; if (a > hi) continue;
    const t = (a - a0) / (a1 - a0); const w = (r - R0) / (R1 - R0); const al = t * (0.25 + 0.75 * w);
    if (al < 0.12) continue; p._px(x, y, col, Math.round(Math.min(1, al) * 200 / 32) * 32);
  }
}

function hairBack(p, hx, hy, s, o, sway) {
  const hr = o.hair || M.hair; const st = o.hairStyle || 'short';
  if (st === 'long') p.poly([[hx - 7 * s, hy - 5 * s], [hx + 2 * s, hy - 6 * s], [hx + 0.5 * s + sway, hy + 16 * s], [hx - 4 * s + sway, hy + 18 * s], [hx - 8 * s + sway * 0.6, hy + 13 * s], [hx - 9.5 * s, hy + 3 * s]], hr, { v: 0.34 });
  if (st === 'pony') { p.capsule(hx - 7.5 * s, hy - 4 * s, hx - 12 * s + sway, hy + 4 * s, 3.2 * s, 2.4 * s, hr, { amb: 0.2 }); p.capsule(hx - 12 * s + sway, hy + 4 * s, hx - 12.5 * s + sway * 1.6, hy + 12 * s, 2.4 * s, 0.9 * s, hr, { amb: 0.2 }); p.ellipse(hx - 7.5 * s, hy - 4.2 * s, 1.6 * s, 1.6 * s, o.trim || M.gold, { amb: 0.4 }); }
  p.ellipse(hx - 1 * s, hy - 1.5 * s, 9.6 * s, 9.4 * s, hr, { bulge: 0.55, amb: 0.22 });
}
function hairFront(p, hx, hy, s, o, sway) {
  const hr = o.hair || M.hair; const st = o.hairStyle || 'short';
  p.ellipse(hx - 0.2 * s, hy - 3 * s, 9.2 * s, 6.8 * s, hr, { bulge: 0.6, amb: 0.3, clip: (x, y) => y < hy - 2.4 * s });
  // 앞머리: 길이와 각도가 조금씩 다른 뾰족한 다발
  const L = st === 'spiky' ? [0.6, -1.2, 1.4, -0.4, 1, -0.8] : [1.6, -0.2, 2.2, 0.4, 1.8, -0.4];
  for (let k = 0; k < 6; k++) {
    const x0 = hx - 6.8 * s + k * 2.7 * s; const tip = hy + L[k] * s; const lean = (k - 2) * 0.35 * s + sway * 0.15;
    p.poly([[x0 - 0.4 * s, hy - 4.4 * s], [x0 + 3.2 * s, hy - 4.4 * s], [x0 + 1.9 * s + lean, tip]], hr, { v: k % 2 ? 0.56 : 0.66 });
  }
  // 가까운 쪽(왼쪽) 옆머리: 귀를 덮고 턱선까지
  p.poly([[hx - 8.6 * s, hy - 3.5 * s], [hx - 5 * s, hy - 3 * s], [hx - 5.2 * s + sway * 0.2, hy + 7.5 * s], [hx - 7.4 * s + sway * 0.3, hy + 5 * s]], hr, { v: 0.5 });
  p.poly([[hx + 6.4 * s, hy - 3.6 * s], [hx + 8.6 * s, hy - 2 * s], [hx + 7.6 * s, hy + 3 * s]], hr, { v: 0.62 });
  if (st === 'spiky') for (let k = 0; k < 4; k++) { const bx = hx - 7 * s + k * 4.2 * s; p.poly([[bx, hy - 7 * s], [bx + 4.6 * s, hy - 8 * s], [bx + 0.8 * s - k * 1.3 * s + sway * 0.3, hy - 13.5 * s + k * 1.2 * s]], hr, { v: 0.62 }); }
  // 머릿결 광택 고리(애니풍): 실제 픽셀 단위로 끊어진 호
  const K = p.k || 1;
  for (let i = -9; i <= 7; i++) { if (i % 4 === 0) continue; const x = hx - 0.8 * s + i * 0.55 * s; const y = hy - 6.6 * s + (i * i) * 0.018 * s; p.dot(x, y, hr[5]); p.dot(x, y + 1 / K, hr[4]); }
}
function face(p, hx, hy, s, o, ex) {
  const sk = o.skin || M.skin; const K = p.k || 1; const u = 1 / K; // u = 실제 픽셀 1칸
  // 이마는 둥글게, 턱은 오른쪽 아래로 갸름하게
  p.ellipse(hx - 0.4 * s, hy - 0.8 * s, 8.3 * s, 8.1 * s, sk, { bulge: 0.5, amb: 0.45, diff: 0.7 });
  p.poly([[hx - 7.6 * s, hy - 0.5 * s], [hx + 7.9 * s, hy - 1 * s], [hx + 7.4 * s, hy + 3.6 * s], [hx + 4.6 * s, hy + 7.2 * s], [hx + 1.6 * s, hy + 8.3 * s], [hx - 2.6 * s, hy + 6.8 * s], [hx - 6.6 * s, hy + 3.6 * s]], sk, { v: 0.72 });
  p.poly([[hx - 7.6 * s, hy - 0.5 * s], [hx - 2.6 * s, hy + 6.8 * s], [hx - 6.6 * s, hy + 3.6 * s]], sk, { v: 0.5 });
  if (o.head === 'skull') p.ellipse(hx - 5.6 * s, hy + 1.6 * s, 1.5 * s, 2.1 * s, sk, { amb: 0.5 }); // 귀(머리카락이 덮지 않을 때만)
  if (o.head === 'hoodShadow') return;
  const lash = o.lash || [36, 22, 38]; const iris = o.iris || ramp(0x3a6ad0); const sharp = o.eyeStyle === 'sharp';
  const ey = hy + 1.6 * s; const H = sharp ? 3 : 8; const nearX = hx - 0.6 * s, farX = hx + 4.8 * s;
  // 눈 템플릿(실제 픽셀). L 속눈썹, D 홍채 위(짙음), I 홍채, B 홍채 아래(밝음), P 동공, H 빛, W 흰자
  const NEAR = ['LLLLLL.', 'LDDDDDL', '.HHPPIW', '.HHPPIW', '.IIPPIW', '.BBBBBW', '.BBBBB.', '..BBB..'];
  const FAR = ['.LLLLL', 'LDDDDL', 'WIHHI.', 'WIPPI.', 'WIPPI.', '.BBBB.', '..BB..'];
  const SNEAR = ['LLLLLL.', '.IPPIWL', '..LLLL.'], SFAR = ['.LLLLL', 'WIPPI.', '.LLL..'];
  const col = { L: lash, D: iris[0], I: iris[2], B: iris[4], P: mix(iris[0], [10, 6, 20], 0.5), H: WHITE, W: WHITE };
  const eye = (x, tpl, outerLeft, w) => {
    if (ex === 'hurt') { const h = 6; const mx = outerLeft ? x + (w - 1) * u : x; const tx = outerLeft ? x : x + (w - 1) * u; p.thin(tx, ey, mx, ey + 3 * u, lash); p.thin(mx, ey + 3 * u, tx, ey + h * u, lash); return; }
    let rows = tpl; if (ex === 'fierce' && !sharp) rows = [tpl[0], ...tpl.slice(3)];
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = col[r[i]]; if (c) p.dot(x + (i - 1) * u, ey + j * u, c); } });
  };
  eye(nearX, sharp ? SNEAR : NEAR, true, 7); eye(farX, sharp ? SFAR : FAR, false, 6);
  const nw = 6, fw = 4;
  // 눈썹: 가늘게, 공격 때는 안쪽이 내려간다
  const br = darker(o.hair || lash, 0.15); const by = ey - (sharp ? 3 : 4.2) * s; const dn = ex === 'fierce' || ex === 'shout' || sharp ? 1 : 0;
  p.thin(nearX, by, nearX + (nw - 1) * u, by + dn * u * 2, br); p.thin(farX, by + dn * u * 2, farX + (fw - 1) * u, by, br);
  // 코·입·볼
  p.dot(hx + 7.4 * s, hy + 3.8 * s, sk[2]); p.dot(hx + 7.4 * s, hy + 3.8 * s + u, sk[2]);
  const mx = hx + 3.2 * s, my = hy + 6 * s; const mc = mix(sk[0], [110, 30, 40], 0.55);
  if (ex === 'hurt' || ex === 'shout') { p.dfill(mx, my, 3, ex === 'shout' ? 3 : 2, [70, 20, 34]); p.dot(mx + u, my + (ex === 'shout' ? 2 : 1) * u, [210, 90, 100]); }
  else p.dfill(mx, my, 3, 1, mc);
  if (o.fangs) { p.dot(mx, my + u, WHITE); p.dot(mx + 2 * u, my + u, WHITE); }
  if (!sharp && !o.noBlush) { const bl = mix(sk[4], [240, 110, 120], 0.45); p.dfill(nearX - u, ey + (H + 2) * u, 3, 1, bl); p.dfill(farX + 2 * u, ey + (H + 2) * u, 2, 1, bl); }
}

function humanoid(p, o, pose) {
  p.cel = true;
  const s = (o.k || 1) * 1.04; const W = o.wide || 1;
  const cx = (o.cx ?? p.lw / 2) - 3 * s, foot = o.foot ?? p.lh - 4;
  const walk = pose.walk, th = walk == null ? 0 : walk * TAU; const ai = pose.atkI; const hurt = pose.hurt || 0; const br = pose.breathe || 0;
  const thrust = o.weapon === 'dagger' || o.weapon === 'spear'; const cast = o.weapon === 'staff';
  // ── 몸 전체 자세 ──
  let bob = 0, lean = 0, shift = 0;
  if (walk != null) { bob = 0.7 * s - 1.8 * s * (1 - Math.abs(Math.cos(th))); lean = 1.3 * s; }
  if (ai != null) { shift = [-1.5, 1.5, 4.5, 2][ai] * s; lean = [-2, 1.6, 3.2, 1.2][ai] * s; bob = [0.6, 0, 1.4, 0.6][ai] * s; }
  if (hurt) { shift = -3.2 * hurt * s; lean = -2.6 * hurt * s; bob = 0.6 * hurt * s; }
  const X = cx + shift; const breathe = br * 0.8 * s;
  const L1 = 10.8 * s, L2 = 10.6 * s; const hipY = foot - 23.2 * s + bob;
  const waistY = hipY - 5 * s, shY = hipY - 15.5 * s - breathe * 0.5, neckY = shY - 1.5 * s;
  const hs = s * 1.1; const hx = X + 1.6 * s + lean, hy = shY - 11 * s - breathe * 0.35 + (hurt ? 0.6 * s : 0);
  const sway = (walk != null ? -2.2 * s - Math.sin(th * 2 + 1) * 0.8 * s : 0) + (hurt ? 2 * s * hurt : 0) + (ai != null ? [1.5, -1.5, -3, -1.5][ai] * s : 0) + br * 0.6 * s;
  const expr = hurt ? 'hurt' : ai === 2 ? 'shout' : ai != null ? 'fierce' : 'normal';
  const body = o.body, arms = o.arms || o.body, legs = o.legs || o.body;
  // ── 발 위치 ──
  const hipB = [X - 2.4 * W * s + lean * 0.2, hipY], hipF = [X + 2.2 * W * s + lean * 0.25, hipY];
  let fB, fF; // [x, 들림]
  if (walk != null) { const R = 5.2 * s, LF = 3.4 * s; fF = [X + 1.5 * s + R * Math.cos(th), Math.max(0, -Math.sin(th)) * LF]; fB = [X - 1 * s + R * Math.cos(th + Math.PI), Math.max(0, -Math.sin(th + Math.PI)) * LF]; }
  else if (ai != null) { fF = [X + [3, 5, 8.5, 6.5][ai] * s, ai === 1 ? 1.2 * s : 0]; fB = [X - [4, 4.5, 5.5, 4.8][ai] * s, 0]; }
  else if (hurt) { fF = [X + 1.5 * s, 0]; fB = [X - 4.5 * s, 0]; }
  else { fF = [X + 3.4 * s, 0]; fB = [X - 3 * s, 0]; }
  // ── 망토(맨 뒤) ──
  if (o.cape) { const tip = -5 * s + sway * 0.9; p.poly([[X - 5 * s + lean * 0.6, shY + 0.5 * s], [X + 3 * s + lean, shY], [X - 1 * s + tip * 0.3, foot - 4 * s], [X - 7 * s + tip, foot - 5.5 * s + Math.abs(sway) * 0.3], [X - 10 * s + tip, foot - 8 * s]], o.cape, { v: 0.42, gradX: 0.25 }); }
  const faceHead = !['skull', 'greathelm'].includes(o.head);
  if (faceHead && o.head !== 'hood' && o.head !== 'hoodShadow') hairBack(p, hx, hy, hs, o, sway);
  if (o.head === 'hood' || o.head === 'hoodShadow') { const hr = o.headR || M.clothGreen; p.ellipse(hx - 1 * hs, hy - 0.5 * hs, 10.6 * hs, 10.6 * hs, hr, { bulge: 0.5, amb: 0.2 }); p.poly([[hx - 9 * s, hy + 2 * s], [hx - 3 * s, hy + 6 * s], [hx - 6 * s + sway * 0.4, hy + 14 * s], [hx - 11 * s + sway * 0.6, hy + 11 * s]], hr, { v: 0.36 }); }
  // ── 먼 쪽 팔(뒤) ──
  const shB = [X - 4.6 * W * s + lean * 0.7, shY + 1.6 * s], shF = [X + 4.4 * W * s + lean, shY + 1.8 * s];
  let hB;
  if (o.shield) hB = ai != null && ai >= 1 ? [shB[0] + 6 * s, shY + 8 * s] : [shB[0] + 2.5 * s, shY + 10.5 * s];
  else if (walk != null) hB = [shB[0] + 4.2 * s * Math.cos(th), shY + 12 * s - Math.abs(Math.cos(th)) * 0.8 * s];
  else if (ai != null) hB = [shB[0] - [1, 3, 4, 2.5][ai] * s, shY + [10, 9.5, 9, 10][ai] * s];
  else if (hurt) hB = [shB[0] - 5 * s, shY + 6 * s];
  else hB = [shB[0] + 0.5 * s, shY + 12.2 * s + br * 0.4 * s];
  { const [ex, ey] = ik(shB[0], shB[1], hB[0], hB[1], 6.8 * s, 6.4 * s, -1); const r = mixR(arms, -1);
    p.capsule(shB[0], shB[1], ex, ey, 2.4 * s, 2.1 * s, r); p.capsule(ex, ey, hB[0], hB[1], 2.1 * s, 1.8 * s, r); p.ellipse(hB[0], hB[1], 1.9 * s, 1.9 * s, mixR(o.gloves || o.skin || M.skin, -1)); }
  // ── 다리: 먼 다리 → 가까운 다리 ──
  const leg = (hip, f, back) => {
    const fx = f[0], fy = foot - 2.4 * s - f[1]; const [kx, ky, ax, ay] = ik(hip[0], hip[1], fx, fy, L1, L2, 1);
    const r = back ? mixR(legs, -1) : legs; const bt = back ? mixR(o.boots || M.darkLeather, -1) : (o.boots || M.darkLeather);
    p.capsule(hip[0], hip[1], kx, ky, 3.1 * s * W, 2.5 * s, r); p.capsule(kx, ky, ax, ay, 2.5 * s, 2 * s, r);
    // 장화: 정강이 아래 + 앞코가 있는 발
    p.capsule(kx + (ax - kx) * 0.45, ky + (ay - ky) * 0.45, ax, ay, 2.6 * s, 2.3 * s, bt); const toe = f[1] > 0.5 * s ? -0.25 : 0;
    p.poly([[ax - 2.4 * s, ay - 1.2 * s], [ax + 1.6 * s, ay - 1.8 * s], [ax + 4.6 * s, ay + 0.6 * s + toe * 4 * s], [ax + 4.4 * s, ay + 2.4 * s + toe * 4 * s], [ax - 2.4 * s, ay + 2.4 * s]], bt, { v: back ? 0.42 : 0.55, bevel: 0.12 });
    if (!back && o.plate) p.ellipse(kx + 0.5 * s, ky, 1.3 * s, 1.2 * s, o.plate, { amb: 0.2, diff: 0.6 }); // 무릎 보호대
  };
  if (!o.robe) { leg(hipB, fB, true); leg(hipF, fF, false); }
  // ── 몸통 ──
  if (o.robe) {
    const hem = walk != null ? Math.cos(th) * 1.8 * s : ai != null ? [-1, 1, 2.5, 1][ai] * s : 0;
    p.poly([[X - 5.8 * s + lean * 0.7, shY], [X + 5.8 * s + lean, shY], [X + 5 * s + lean * 0.4, waistY], [X + 9.5 * s + hem, foot - 1.5 * s], [X - 9 * s + hem * 0.6, foot - 1.5 * s], [X - 5 * s + lean * 0.3, waistY]], body, { v: 0.58, gradX: 0.4 });
    p.poly([[X - 0.6 * s + lean * 0.8, shY + 2 * s], [X + 1.8 * s + lean * 0.8, shY + 2 * s], [X + 2.6 * s + hem, foot - 1.5 * s], [X - 0.6 * s + hem, foot - 1.5 * s]], o.trim || M.gold, { v: 0.62 });
    p.rect(X - 5 * s + lean * 0.3, waistY - 1.2 * s, 10.4 * s, 2.2 * s, o.belt || o.trim || M.gold, { v: 0.6 });
    for (const f of [fB, fF]) p.ellipse(f[0] + 1.5 * s, foot - 1.6 * s - f[1] * 0.5, 3.4 * s, 1.8 * s, o.boots || M.darkLeather, { amb: 0.3 });
  } else {
    p.poly([[X - 5.2 * W * s + lean * 0.3, waistY], [X + 5 * W * s + lean * 0.35, waistY], [X + 5.4 * W * s + lean * 0.25, hipY + 1.5 * s], [X - 5.6 * W * s + lean * 0.2, hipY + 1.5 * s]], legs, { v: 0.5, gradX: 0.3 });
    p.poly([[X - 6.4 * W * s + lean * 0.7, shY], [X + 6.6 * W * s + lean, shY], [X + 7 * W * s + lean * 0.8, shY + 4 * s], [X + 4.8 * W * s + lean * 0.4, waistY + 0.6 * s], [X - 4.8 * W * s + lean * 0.3, waistY + 0.6 * s], [X - 6.6 * W * s + lean * 0.6, shY + 4 * s]], body, { v: 0.6, gradX: 0.42 });
    if (o.head === 'skull') for (let k = 0; k < 4; k++) p.thin(X - 4 * s + lean * 0.5, shY + (3 + k * 2.4) * s, X + 4.6 * s + lean * 0.6, shY + (3.4 + k * 2.4) * s, [40, 30, 40]);
    if (o.plate) { p.poly([[X - 5.4 * W * s + lean * 0.7, shY + 0.6 * s], [X + 6.2 * W * s + lean, shY + 0.6 * s], [X + 5.6 * W * s + lean * 0.8, shY + 7.5 * s], [X + 0.6 * s + lean * 0.6, shY + 9 * s], [X - 4.4 * W * s + lean * 0.5, shY + 7.5 * s]], o.plate, { v: 0.68, gradX: 0.35, bevel: 0.12 }); p.thin(X + 0.8 * s + lean * 0.8, shY + 1.5 * s, X + 0.8 * s + lean * 0.6, shY + 8.4 * s, o.plate[1]); }
    if (o.skirt) { const fl = walk != null ? Math.cos(th) * 1.2 * s : ai === 2 ? 1.5 * s : 0; p.poly([[X - 5.4 * s + lean * 0.3, hipY - 1.6 * s], [X + 5.4 * s + lean * 0.35, hipY - 1.6 * s], [X + 7.6 * s + fl, hipY + 6.4 * s], [X - 7.4 * s + fl * 0.6, hipY + 6.4 * s]], o.skirt, { v: 0.52, gradX: 0.3 }); }
    p.rect(X - 5.2 * W * s + lean * 0.3, waistY - 1.4 * s, 10.4 * W * s, 2.6 * s, o.belt || M.darkLeather, { v: 0.45 }); p.rect(X - 1.2 * s + lean * 0.35, waistY - 1.6 * s, 2.8 * s, 3 * s, M.gold, { v: 0.72, bevel: 0.2 });
    if (o.plate) { p.ellipse(shF[0] - 0.4 * s, shF[1] - 0.6 * s, 3.4 * s, 2.8 * s, o.plate, { amb: 0.4, bulge: 0.8 }); }
  }
  // 목
  if (faceHead) { p.capsule(hx - 0.8 * s, hy + 6 * s, X + 0.6 * s + lean * 0.8, neckY + 1 * s, 2 * s, 2.2 * s, o.skin || M.skin, { amb: 0.3, diff: 0.5 }); if (!o.robe && o.collar !== false && !o.plate) p.poly([[X - 2.6 * s + lean * 0.8, shY], [X + 3.6 * s + lean * 0.8, shY], [X + 0.6 * s + lean * 0.8, shY + 3.6 * s]], o.skin || M.skin, { v: 0.5 }); }
  // 방패
  if (o.shield) { const [bx, by] = hB; p.ellipse(bx + 1.5 * s, by - 2 * s, 6.4 * s, 8 * s, o.shield, { bulge: 0.55, amb: 0.3 }); p.ellipse(bx + 1.5 * s, by - 2 * s, 4.4 * s, 6 * s, mixR(o.shield, -1), { bulge: 0.3, amb: 0.4 }); p.ellipse(bx + 1.5 * s, by - 2 * s, 1.8 * s, 1.8 * s, M.gold, { amb: 0.5 }); }
  // ── 머리 ──
  if (o.head === 'skull') {
    p.ellipse(hx, hy, 8.6 * hs, 8.4 * hs, M.bone, { bulge: 0.6, amb: 0.4 }); p.poly([[hx - 4 * hs, hy + 3.6 * hs], [hx + 7 * hs, hy + 3.6 * hs], [hx + 5.4 * hs, hy + 9 * hs], [hx - 2 * hs, hy + 9 * hs]], M.bone, { v: 0.62 });
    p.ellipse(hx + 1 * hs, hy + 1.6 * hs, 2.4 * hs, 2.9 * hs, ramp(0x120a18), { flat: 0.1 }); p.ellipse(hx + 5.8 * hs, hy + 1.6 * hs, 1.6 * hs, 2.6 * hs, ramp(0x120a18), { flat: 0.1 });
    for (let k = 0; k < 4; k++) p.thin(hx - 0.5 * hs + k * 1.8 * hs, hy + 7 * hs, hx - 0.5 * hs + k * 1.8 * hs, hy + 8.8 * hs, [40, 30, 34]);
    if (o.glowEyes) { p.glow(hx + 1 * hs, hy + 1.6 * hs, 3.6 * hs, o.glowEyes, 0.9); p.dfill(hx + 0.6 * hs, hy + 1.2 * hs, 2, 2, [255, 255, 255]); }
  } else if (o.head === 'greathelm') {
    const hr = o.headR || M.steel; p.ellipse(hx, hy, 9.4 * hs, 9.8 * hs, hr, { bulge: 0.7, amb: 0.35 });
    p.dfill(hx - 1 * hs, hy + 1 * hs, Math.round(10 * hs * (p.k || 1)), 3, [14, 10, 18]); p.rect(hx - 1.6 * hs, hy - 9.6 * hs, 2.4 * hs, 8.6 * hs, ramp(darker(hr[3], 0.1)), { v: 0.75 });
    for (let k = 0; k < 3; k++) p.dfill(hx + (2 + k * 2) * hs, hy + 4 * hs, 1, 3, [14, 10, 18]);
    if (o.glowEyes) { p.glow(hx + 4 * hs, hy + 1.8 * hs, 4 * hs, o.glowEyes, 0.9); p.dfill(hx + 3.6 * hs, hy + 1.2 * hs, 3, 2, [255, 255, 255]); }
  } else {
    face(p, hx, hy, hs, o, expr);
    const sk = o.skin || M.skin;
    if (o.head === 'ears') { p.poly([[hx - 5 * hs, hy - 1 * hs], [hx - 15 * hs, hy - 7 * hs + sway * 0.2], [hx - 6 * hs, hy + 4 * hs]], sk, { v: 0.6 }); p.poly([[hx - 6 * hs, hy], [hx - 12.5 * hs, hy - 5 * hs], [hx - 6.5 * hs, hy + 2.4 * hs]], mix(sk[2], [200, 120, 120], 0.3) ? sk : sk, { v: 0.4 }); }
    if (o.head === 'hoodShadow') { p.ellipse(hx + 1.6 * hs, hy + 2 * hs, 7 * hs, 7.4 * hs, ramp(0x0c0812), { flat: 0.1 }); if (o.glowEyes) { const ey = hy + 2 * hs; p.dfill(hx + 1 * hs, ey, 4, 3, o.glowEyes); p.dfill(hx + 5.6 * hs, ey, 2, 3, o.glowEyes); p.glow(hx + 2.6 * hs, ey, 5 * hs, o.glowEyes, 0.7); } }
    if (o.mask) p.poly([[hx - 5 * hs, hy + 4.4 * hs], [hx + 8.4 * hs, hy + 4 * hs], [hx + 5 * hs, hy + 9 * hs], [hx - 2 * hs, hy + 8 * hs]], o.mask, { v: 0.5 });
    if (o.glowEyes && o.head !== 'hoodShadow') p.glow(hx + 2.4 * hs, hy + 3 * hs, 4 * hs, o.glowEyes, 0.5);
    switch (o.head) {
      case 'hood': case 'hoodShadow': {
        const hr = o.headR || M.clothGreen;
        p.ellipse(hx - 0.6 * hs, hy - 2 * hs, 10.6 * hs, 9.4 * hs, hr, { bulge: 0.55, amb: 0.3, clip: (x, y) => y < hy - 3.4 * hs || x < hx - 4.6 * hs });
        p.poly([[hx - 3 * hs, hy - 4.8 * hs], [hx + 9.6 * hs, hy - 4.6 * hs], [hx + 9 * hs, hy - 2.6 * hs], [hx - 4 * hs, hy - 2.2 * hs]], ramp(darker(hr[3], 0.15)), { v: 0.7 });
        if (o.head === 'hood') hairFront(p, hx, hy + 1.2 * hs, hs * 0.9, { ...o, hairStyle: 'short' }, sway);
        p.ellipse(hx - 0.6 * hs, hy - 2 * hs, 10.6 * hs, 9.4 * hs, hr, { bulge: 0.55, amb: 0.3, clip: (x, y) => y < hy - 4.2 * hs });
        break; }
      case 'hat': {
        hairFront(p, hx, hy, hs, o, sway); const hr = o.headR || M.clothBlue;
        p.ellipse(hx + 0.5 * hs, hy - 5.6 * hs, 13.5 * hs, 2.8 * hs, hr, { amb: 0.3 });
        p.poly([[hx - 6.6 * hs, hy - 6.6 * hs], [hx + 7.6 * hs, hy - 6.6 * hs], [hx - 1 * hs + sway * 0.3, hy - 24 * hs], [hx - 7 * hs + sway * 0.6, hy - 21 * hs + Math.abs(sway) * 0.2]], hr, { v: 0.58, gradX: 0.35 });
        p.rect(hx - 6.6 * hs, hy - 8.6 * hs, 14.2 * hs, 2 * hs, o.trim || M.gold, { v: 0.66 }); p.ellipse(hx - 7 * hs + sway * 0.6, hy - 21.5 * hs, 1.4 * hs, 1.4 * hs, M.gold, { amb: 0.5 });
        break; }
      case 'helm': {
        hairFront(p, hx, hy, hs, o, sway); const hr = o.headR || M.steel;
        p.ellipse(hx, hy - 3.6 * hs, 9.6 * hs, 7 * hs, hr, { bulge: 0.7, amb: 0.35, clip: (x, y) => y < hy - 2.4 * hs });
        p.rect(hx - 9.4 * hs, hy - 3.6 * hs, 18.8 * hs, 2.2 * hs, ramp(darker(hr[3], 0.1)), { v: 0.7 });
        if (o.plume) p.capsule(hx - 2 * hs, hy - 10 * hs, hx - 10 * hs + sway, hy - 14 * hs, 2.4 * hs, 1.2 * hs, o.plume);
        break; }
      case 'circlet': hairFront(p, hx, hy, hs, o, sway); p.rect(hx - 7.4 * hs, hy - 5.2 * hs, 15.6 * hs, 1.4 * hs, M.gold, { v: 0.72 }); p.dfill(hx + 1 * hs, hy - 5.4 * hs, 2, 2, M.sapphire[5]); break;
      case 'horns': hairFront(p, hx, hy, hs, o, sway); p.capsule(hx - 3.6 * hs, hy - 6.6 * hs, hx - 10 * hs, hy - 15.5 * hs, 2.4 * hs, 0.8 * hs, M.bone); p.capsule(hx + 3.6 * hs, hy - 6.6 * hs, hx + 9 * hs, hy - 16.5 * hs, 2.4 * hs, 0.8 * hs, M.bone); break;
      default: hairFront(p, hx, hy, hs, o, sway); break;
    }
  }
  // ── 가까운 팔 + 무기 ──
  let hand, ang, sm = null;
  if (ai != null) {
    if (thrust) { hand = [[shF[0] - 4 * s, shY + 6 * s], [shF[0] + 4 * s, shY + 4.5 * s], [shF[0] + 10.5 * s, shY + 3.8 * s], [shF[0] + 6 * s, shY + 5.2 * s]][ai]; ang = [-0.2, -0.08, 0, -0.12][ai]; }
    else if (cast) { hand = [[shF[0] + 1 * s, shY - 1.5 * s], [shF[0] + 5 * s, shY + 0.5 * s], [shF[0] + 8.5 * s, shY + 2 * s], [shF[0] + 5.5 * s, shY + 4 * s]][ai]; ang = [-1.95, -1.3, -0.6, -1][ai]; }
    else { hand = [[shF[0] - 2 * s, shY - 5.5 * s], [shF[0] + 5 * s, shY - 3 * s], [shF[0] + 8.5 * s, shY + 6.5 * s], [shF[0] + 6 * s, shY + 7.5 * s]][ai]; ang = [-2.05, -1.1, 0.75, 0.3][ai]; if (ai === 1) sm = [-2.05, -1.1]; if (ai === 2) sm = [-1.4, 0.75]; }
  } else if (hurt) { hand = [shF[0] - 3.5 * s, shY + 7 * s]; ang = -1.9; }
  else if (walk != null) { const f = -4.2 * s * Math.cos(th); hand = [shF[0] + 1 * s + f, shY + 11.5 * s - Math.abs(f) * 0.12]; ang = (o.weaponIdle ?? -0.9) + Math.cos(th) * 0.18; }
  else { hand = [shF[0] + 1.6 * s, shY + 11.6 * s + br * 0.5 * s]; ang = (o.weaponIdle ?? -0.9) - br * 0.05; }
  if (cast && ai == null && !hurt) { hand[0] += 3.5 * s; hand[1] -= 1 * s; ang = -1.38; }
  const [ex, ey] = ik(shF[0], shF[1], hand[0], hand[1], 6.8 * s, 6.4 * s, -1);
  p.capsule(shF[0], shF[1], ex, ey, 2.5 * s, 2.2 * s, arms); p.capsule(ex, ey, hand[0], hand[1], 2.2 * s, 1.9 * s, arms);
  if (o.plate) p.ellipse(shF[0], shF[1] - 0.4 * s, 3.4 * s, 3 * s, o.plate, { amb: 0.42, bulge: 0.8 });
  if (sm) { const reach = (o.weapon === 'greatsword' ? 30 : o.weapon === 'scythe' ? 26 : 20) * (o.k || 1); smear(p, shF[0] + 1 * s, shF[1], sm[0], sm[1], reach * 0.55, reach * 1.05, (o.blade || M.steel)[5]); }
  if (thrust && ai === 2) for (let k = 0; k < 3; k++) p.thin(hand[0] - 10 * s, hand[1] - 2.5 * s + k * 2.5 * s, hand[0] - 4 * s, hand[1] - 2.5 * s + k * 2.5 * s, [255, 255, 255], 150);
  weapon(p, o.weapon, hand[0], hand[1], ang, o);
  if (cast && ai === 2) { const d = 28 * (o.k || 1); const tx = hand[0] + Math.cos(ang) * d, ty = hand[1] + Math.sin(ang) * d; p.glow(tx, ty, 14 * s, (o.orb || M.sapphire)[5], 0.85); }
  p.ellipse(hand[0], hand[1], 2 * s, 2 * s, o.gloves || o.skin || M.skin, { amb: 0.4 });
}

function mixR(r, d) { return d < 0 ? r.map((c) => mix(c, [20, 14, 34], 0.22)) : r; }

// ───────────── 몬스터 그림 함수 ─────────────
const D = {};
D.warrior = (p, q) => humanoid(p, { body: ramp(0xb83a3a), plate: M.steel, legs: M.darkSteel, arms: M.steel, boots: M.darkLeather, head: 'hair', hair: M.hairRed, hairStyle: 'spiky', iris: ramp(0xd8a030), skin: M.skin, weapon: 'greatsword', cape: M.cloth, belt: M.leather }, q);
D.rogue = (p, q) => humanoid(p, { body: M.clothGreen, legs: M.darkLeather, arms: M.leather, boots: M.darkLeather, head: 'hood', headR: ramp(0x2e5a40), hair: ramp(0x2a2030), iris: ramp(0x40b070), skin: M.skin, weapon: 'dagger', cape: ramp(0x2e4a36), collar: false }, q);
D.mage = (p, q) => humanoid(p, { body: M.clothBlue, robe: true, legs: M.clothBlue, arms: M.clothBlue, head: 'hat', headR: ramp(0x2e3a8a), hair: ramp(0xc8d0f0), hairStyle: 'long', iris: ramp(0x8a60e0), skin: M.skinPale, weapon: 'staff', orb: M.sapphire, weaponIdle: -1.5 }, q);
D.paladin = (p, q) => humanoid(p, { body: M.clothWhite, plate: M.gold, legs: M.steel, arms: M.steel, boots: M.steel, head: 'circlet', hair: M.hairBlond, hairStyle: 'pony', iris: ramp(0x3a7ae0), skin: M.skin, weapon: 'mace', shield: M.gold, cape: ramp(0x2a4a9a), skirt: ramp(0x2a4a9a) }, q);

function blob(p, cx, cy, rx, ry, rp, q, o = {}) {
  const sq = q.walk != null ? Math.sin(q.walk * TAU) * 0.12 : q.breathe ? 0.05 : 0; const at = q.atk ? 0.15 * q.atk : 0;
  const RX = rx * (1 + sq + at), RY = ry * (1 - sq - at * 0.5); const Y = cy + (ry - RY);
  p.ellipse(cx, Y, RX, RY, rp, { bulge: 0.8, amb: 0.25, rim: 0.15 });
  // 속 거품과 반사광
  for (let k = 0; k < (o.bubbles || 4); k++) { const a = k * 2.1, d = 0.4 + (k % 3) * 0.15; p.ellipse(cx + Math.cos(a) * RX * d, Y + Math.sin(a) * RY * d * 0.6 + 3, 1.6 + (k % 2), 1.6 + (k % 2), rp, { flat: 0.85 }); }
  p.ellipse(cx - RX * 0.35, Y - RY * 0.45, RX * 0.22, RY * 0.14, rp, { flat: 0.99 });
  const ey = Y - RY * 0.15; const e = o.eye || [16, 30, 18];
  p.ellipse(cx + RX * 0.18, ey, 2.4, 3.4, ramp(0xffffff), { flat: 0.95 }); p.ellipse(cx + RX * 0.48, ey, 2.4, 3.4, ramp(0xffffff), { flat: 0.95 });
  p.fill(Math.round(cx + RX * 0.18), Math.round(ey - 1), 2, 3, e); p.fill(Math.round(cx + RX * 0.48), Math.round(ey - 1), 2, 3, e);
  if (q.hurt) { p.line(cx + RX * 0.1, ey - 3, cx + RX * 0.3, ey + 1, e); }
  return { RX, RY, Y };
}
D.slime = (p, q) => { blob(p, 40, 56, 19, 16, M.slime, q); };
D.golden_slime = (p, q) => { const b = blob(p, 52, 72, 26, 22, M.slimeGold, q, { bubbles: 6, eye: [70, 40, 10] }); p.poly([[52 - 12, b.Y - b.RY + 2], [52 - 8, b.Y - b.RY - 9], [52 - 3, b.Y - b.RY - 2], [52 + 2, b.Y - b.RY - 11], [52 + 7, b.Y - b.RY - 2], [52 + 12, b.Y - b.RY - 9], [52 + 14, b.Y - b.RY + 2]], M.gold, { v: 0.7, bevel: 0.3 }); };
D.giant_slime = (p, q) => { const b = blob(p, 68, 96, 46, 36, ramp(0x46b45a), q, { bubbles: 9 }); for (let k = 0; k < 4; k++) p.ellipse(68 - 20 + k * 13, b.Y + 6 + (k % 2) * 5, 3, 3, M.bone, { amb: 0.4 }); };

D.rat = (p, q) => {
  const ph = q.walk ?? 0; const st = Math.sin(ph * TAU) * 3, lunge = q.atk * 6;
  p.capsule(18, 60, 6, 52 - Math.sin(ph * TAU) * 3, 1.6, 0.8, ramp(0xc89a8a));
  for (const [lx, o] of [[30, st], [44, -st]]) p.capsule(lx, 62, lx + o + 2, 70, 2.2, 1.8, ramp(0x5a4a44));
  p.ellipse(36 + lunge, 58, 16, 10, M.fur, { tex: 0.35, texScale: 1.5 });
  p.ellipse(52 + lunge, 56, 8, 7, M.fur, { tex: 0.3, texScale: 1.5 }); p.ellipse(59 + lunge, 58, 3, 2.5, ramp(0xc89a8a));
  p.ellipse(48 + lunge, 49, 3.5, 4, ramp(0xc89a8a)); p.px(55 + lunge, 54, [200, 30, 30]); p.px(56 + lunge, 54, [255, 80, 60]);
};
D.bat_swarm = (p, q) => {
  const bats = [[40, 34, 1], [24, 48, 0.8], [56, 52, 0.85]];
  bats.forEach(([bx, by, k], i) => {
    const flap = Math.sin(((q.walk ?? (q.breathe * 0.5)) + i * 0.33) * TAU); const y = by + flap * 3 - q.atk * 4;
    for (const sgn of [-1, 1]) p.poly([[bx, y], [bx + sgn * 16 * k, y - 6 * k - flap * 7 * k], [bx + sgn * 12 * k, y + 2], [bx + sgn * 8 * k, y - 1 * k - flap * 3], [bx + sgn * 5 * k, y + 4]], M.batFur, { v: 0.4, grad: 0.3, bevel: 0.2 });
    p.ellipse(bx, y + 1, 5 * k, 6 * k, M.batFur, { tex: 0.3 }); p.px(bx + 2, y - 1, [255, 70, 70]); p.px(bx - 1, y - 1, [255, 70, 70]);
    p.fill(bx - 3, y - 6 * k, 2, 3, M.batFur[2]); p.fill(bx + 2, y - 6 * k, 2, 3, M.batFur[2]);
  });
};
D.swamp_viper = (p, q) => {
  const ph = q.walk ?? q.breathe * 0.1; const pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([12 + t * 40, 66 - t * 8 + Math.sin(t * 9 + ph * TAU) * 5 * (1 - t)]); }
  for (let i = 0; i < pts.length - 1; i++) p.capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2 + i * 0.35, 2 + (i + 1) * 0.35, M.scale, { tex: 0.2, texScale: 1.2 });
  const hx = 54 + q.atk * 10, hy = 44 - q.atk * 4; p.capsule(50, 58, hx, hy, 5.5, 5, M.scale); p.ellipse(hx + 3, hy - 1, 7.5, 5.5, M.scale);
  for (let i = 1; i < pts.length - 1; i += 2) p.px(pts[i][0], pts[i][1] - 2, ramp(0xd8c050)[4]);
  p.px(hx + 6, hy - 3, [250, 220, 60]); p.px(hx + 6, hy - 2, [20, 10, 10]); if (q.atk) p.line(hx + 9, hy + 1, hx + 15, hy + 2, [220, 40, 60]);
};
D.thief = (p, q) => humanoid(p, { eyeStyle: 'sharp', body: ramp(0x4a4a5a), legs: M.darkLeather, arms: ramp(0x4a4a5a), head: 'hoodShadow', headR: ramp(0x3a3a4a), skin: M.skin, weapon: 'dagger', glowEyes: [255, 220, 120], cape: ramp(0x2e2e3a) }, q);
D.bandit_raider = (p, q) => humanoid(p, { eyeStyle: 'sharp', iris: ramp(0xc04030), hairStyle: 'spiky', body: M.leather, legs: M.darkLeather, arms: M.skin, head: 'hair', hair: ramp(0x2a2018), mask: ramp(0x8a2a2a), skin: M.skin, weapon: 'axe', belt: M.darkSteel }, q);
D.goblin_scout = (p, q) => humanoid(p, { eyeStyle: 'sharp', fangs: 1, hair: ramp(0x3a3020), iris: ramp(0xe0c030), k: 0.85, body: M.leather, legs: ramp(0x5a4a2a), arms: M.skinGreen, head: 'ears', skin: M.skinGreen, weapon: 'spear', eyes: [240, 200, 40] }, q);
D.goblin_slinger = (p, q) => humanoid(p, { eyeStyle: 'sharp', fangs: 1, hair: ramp(0x5a3020), iris: ramp(0xe0c030), k: 0.82, body: ramp(0x6a5a32), legs: ramp(0x5a4a2a), arms: M.skinGreen, head: 'ears', skin: M.skinGreen, weapon: 'sling', eyes: [240, 200, 40] }, q);
D.goblin_chief = (p, q) => humanoid(p, { eyeStyle: 'sharp', fangs: 1, hair: ramp(0x1a1a14), hairStyle: 'spiky', iris: ramp(0xff7030), k: 1.15, dx: 12, body: M.darkSteel, plate: M.gold, legs: M.leather, arms: M.skinGreen, head: 'ears', skin: M.skinGreen, weapon: 'axe', blade: M.gold, cape: M.cloth, eyes: [255, 120, 40] }, q);
D.orc_grunt = (p, q) => humanoid(p, { eyeStyle: 'sharp', fangs: 1, wide: 1.25, hair: ramp(0x1e1a14), hairStyle: 'spiky', iris: ramp(0xc03020), k: 1.05, body: M.leather, legs: M.darkLeather, arms: M.skinOrc, head: 'tusks', skin: M.skinOrc, weapon: 'axe' }, q);
D.orc = (p, q) => humanoid(p, { eyeStyle: 'sharp', fangs: 1, wide: 1.3, hair: ramp(0x1e1a14), hairStyle: 'spiky', iris: ramp(0xc03020), k: 1.1, body: M.darkSteel, plate: M.darkSteel, legs: M.darkLeather, arms: M.skinOrc, head: 'tusks', skin: M.skinOrc, weapon: 'greatsword', blade: M.darkSteel, eyes: [200, 40, 30] }, q);
D.orc_warchief = (p, q) => humanoid(p, { eyeStyle: 'sharp', fangs: 1, wide: 1.35, hair: ramp(0x2a1a14), hairStyle: 'long', iris: ramp(0xff4020), k: 1.55, dx: 28, body: M.darkSteel, plate: M.gold, legs: M.darkLeather, arms: M.skinOrc, head: 'horns', skin: M.skinOrc, weapon: 'axe', blade: M.gold, cape: ramp(0x8a1f1f), eyes: [255, 60, 30] }, q);
D.skeleton = (p, q) => humanoid(p, { body: M.bone, legs: M.bone, arms: M.bone, boots: M.bone, head: 'skull', weapon: 'sword', shield: ramp(0x6a4a2a), tex: 0.3, glowEyes: [120, 200, 255] }, q);
D.skeleton_knight = (p, q) => humanoid(p, { k: 1.2, dx: 12, body: M.darkSteel, plate: M.darkSteel, legs: M.bone, arms: M.bone, head: 'greathelm', headR: M.darkSteel, weapon: 'greatsword', shield: M.darkSteel, cape: ramp(0x3a2a5a), glowEyes: [120, 220, 255] }, q);
D.ghoul = (p, q) => humanoid(p, { eyeStyle: 'sharp', fangs: 1, hairStyle: 'long', iris: ramp(0xd8d040), body: ramp(0x6a7a6a), legs: ramp(0x4a5a4a), arms: ramp(0x7a8a6a), head: 'hair', hair: ramp(0x2a2a22), skin: ramp(0x8a9a7a), weapon: 'claw', eyes: [220, 220, 80], tex: 0.25 }, q);
D.cursed_warrior = (p, q) => humanoid(p, { k: 1.05, body: ramp(0x5a3a4a), plate: M.darkSteel, legs: M.darkSteel, arms: M.darkSteel, head: 'greathelm', headR: ramp(0x4a3a4a), weapon: 'greatsword', blade: ramp(0x8a3a6a), glowEyes: [255, 70, 150] }, q);
D.fallen_knight = (p, q) => humanoid(p, { eyeStyle: 'sharp', hair: ramp(0xd0d0d8), iris: ramp(0xff5050), k: 1.05, body: M.darkSteel, plate: ramp(0x8a8aa0), legs: M.darkSteel, arms: M.darkSteel, head: 'helm', headR: ramp(0x6a6a80), plume: ramp(0x5a1a2a), weapon: 'sword', shield: ramp(0x5a5a70), cape: ramp(0x3a1a2a), glowEyes: [255, 90, 90] }, q);
D.death_knight = (p, q) => humanoid(p, { k: 1.25, dx: 12, body: ramp(0x2a2a36), plate: ramp(0x3a3a4a), legs: ramp(0x2a2a36), arms: ramp(0x2a2a36), head: 'greathelm', headR: ramp(0x2a2a36), weapon: 'scythe', cape: ramp(0x1a1a24), glowEyes: [120, 255, 200] }, q);
D.shadow_witch = (p, q) => humanoid(p, { eyeStyle: 'sharp', hair: ramp(0x6a3a8a), hairStyle: 'long', iris: ramp(0xd070ff), body: M.clothPurple, robe: true, legs: M.clothPurple, arms: M.clothPurple, head: 'hat', headR: ramp(0x2a1a3a), skin: ramp(0xb8a0c0), weapon: 'staff', orb: M.amethyst, weaponIdle: -1.5, glowEyes: [220, 120, 255] }, q);
D.witch_queen = (p, q) => humanoid(p, { eyeStyle: 'sharp', hair: ramp(0x2a1030), hairStyle: 'long', iris: ramp(0xff50c0), k: 1.55, dx: 28, body: ramp(0x3a1a4a), robe: true, legs: ramp(0x3a1a4a), arms: ramp(0x3a1a4a), head: 'horns', skin: ramp(0xc0a8d0), weapon: 'staff', orb: M.ruby, weaponIdle: -1.5, cape: ramp(0x1a0a24), glowEyes: [255, 80, 200] }, q);
D.necromancer = (p, q) => humanoid(p, { k: 1.5, dx: 28, body: ramp(0x1e1e2a), robe: true, legs: ramp(0x1e1e2a), arms: ramp(0x1e1e2a), head: 'hoodShadow', headR: ramp(0x1e1e2a), weapon: 'staff', orb: M.emerald, weaponIdle: -1.5, glowEyes: [120, 255, 140], cape: ramp(0x2a1a2a) }, q);
D.vault_warden = (p, q) => humanoid(p, { k: 1.12, body: M.gold, plate: M.gold, legs: M.darkSteel, arms: M.gold, boots: M.darkSteel, head: 'greathelm', headR: M.gold, weapon: 'spear', glowEyes: [255, 240, 150] }, q);
D.demon_lord = (p, q) => humanoid(p, { eyeStyle: 'sharp', fangs: 1, wide: 1.3, hair: ramp(0x1a0a0a), hairStyle: 'long', iris: ramp(0xffc030), k: 1.6, dx: 28, body: ramp(0x5a1a1a), plate: ramp(0x2a1a1a), legs: ramp(0x3a1010), arms: ramp(0x7a2a22), head: 'horns', skin: ramp(0x8a2a22), weapon: 'greatsword', blade: M.fire, cape: ramp(0x1a0a0a), glowEyes: [255, 200, 60] }, q);
D.vault_hoarder = (p, q) => { // 금화 산을 짊어진 탐욕의 화신
  const b = blob(p, 52, 80, 30, 18, ramp(0xb08830), q, { bubbles: 0, eye: [40, 10, 10] });
  for (let k = 0; k < 14; k++) p.ellipse(52 - 24 + (k * 7) % 48, b.Y - b.RY + 4 - (k % 3) * 5, 4, 3, M.gold, { amb: 0.45 });
  humanoid(p, { eyeStyle: 'sharp', fangs: 1, hair: ramp(0x3a1a2a), iris: ramp(0xffd040), k: 0.95, foot: 70, body: ramp(0x6a2a5a), legs: ramp(0x6a2a5a), arms: ramp(0x8a6a50), head: 'horns', skin: ramp(0x8a6a50), weapon: 'claw', glowEyes: [255, 220, 60] }, { ...q, walk: null });
};
D.wraith = (p, q, rp = M.ghost) => {
  const fl = Math.sin(((q.walk ?? 0) + q.breathe * 0.25) * TAU) * 2; const X = 40 + q.atk * 6;
  p.poly([[X - 12, 30 + fl], [X + 12, 30 + fl], [X + 16, 60 + fl], [X + 9, 70], [X + 3, 62 + fl], [X - 3, 72], [X - 8, 62 + fl], [X - 15, 70]], rp, { v: 0.55, grad: 0.6, gradX: 0.25, bevel: 0.15 });
  p.ellipse(X, 26 + fl, 10, 11, rp, { amb: 0.3 }); p.ellipse(X + 3, 26 + fl, 6, 7, ramp(0x0a0a14));
  p.glow(X + 5, 25 + fl, 5, [180, 255, 255], 1); p.px(X + 5, 25 + fl, [240, 255, 255]); p.px(X + 1, 25 + fl, [240, 255, 255]);
  p.capsule(X + 8, 38 + fl, X + 18 + q.atk * 6, 46 + fl - q.atk * 6, 3, 2, rp, { amb: 0.4 });
};
D.ash_wraith = (p, q) => D.wraith(p, q, ramp(0x8a6a5a));
D.poison_spider = (p, q) => {
  const ph = q.walk ?? 0; const X = 40 + q.atk * 4;
  for (let i = 0; i < 4; i++) for (const sgn of [-1, 1]) { const a = (i - 1.5) * 0.45; const w = Math.sin(ph * TAU + i * 1.6) * 3; const kx = X + sgn * (14 + i * 2), ky = 50 - 8 + i * 2; const fx = X + sgn * (22 + i * 3) + w, fy = 68 + i;
    const r = sgn < 0 ? mixR(ramp(0x3a2a2a), -1) : ramp(0x3a2a2a); p.capsule(X + sgn * 5, 54 + a * 4, kx, ky + w * 0.5, 2, 1.6, r); p.capsule(kx, ky + w * 0.5, fx, fy, 1.6, 1, r); }
  p.ellipse(X - 10, 52, 13, 11, ramp(0x4a2a3a), { tex: 0.2 }); for (let k = 0; k < 3; k++) p.ellipse(X - 12 + k * 3, 48 + k * 3, 2, 1.5, ramp(0x60d050), { flat: 0.7 });
  p.ellipse(X + 6, 56, 8, 7, ramp(0x3a2a2a)); for (let k = 0; k < 3; k++) { p.px(X + 9 + k, 53, [255, 60, 60]); p.px(X + 9 + k, 55, [255, 60, 60]); }
};
D.bone_golem = (p, q, rp = M.bone, big = 1) => {
  const s = big; const X = 40 + q.atk * 5, by = q.walk != null ? Math.abs(Math.sin(q.walk * TAU)) * -2 : 0; const raise = q.atk ? -12 * q.atk : 0;
  p.capsule(X - 10 * s, 56 * s + by, X - 12 * s, 74, 6 * s, 5 * s, rp); p.capsule(X + 10 * s, 56 * s + by, X + 12 * s, 74, 6 * s, 5 * s, rp);
  p.ellipse(X, 42 * s + by, 20 * s, 18 * s, rp, { tex: 0.35, texScale: 2 });
  for (let k = 0; k < 4; k++) p.line(X - 14 * s, 34 * s + k * 5 + by, X + 14 * s, 34 * s + k * 5 + by, rp[1]);
  p.ellipse(X + 2, 22 * s + by, 9 * s, 8 * s, rp); p.px(X + 5, 21 * s + by, [255, 120, 40]); p.px(X, 21 * s + by, [255, 120, 40]); p.glow(X + 3, 21 * s + by, 4, [255, 140, 40], 0.7);
  p.capsule(X - 18 * s, 34 * s + by, X - 22 * s, 58 * s + by + raise, 6 * s, 7 * s, rp); p.capsule(X + 18 * s, 34 * s + by, X + 22 * s, 58 * s + by + raise, 6 * s, 8 * s, rp);
};
D.gold_golem = (p, q) => D.bone_golem(p, q, M.gold, 1);
D.mimic = (p, q) => {
  const open = q.atk ? q.atk : q.walk != null ? 0.4 + Math.sin(q.walk * TAU) * 0.2 : q.breathe * 0.1;
  p.rect(16, 48, 48, 24, M.wood, { v: 0.5, bevel: 0.25, tex: 0.3, texScale: 1.5 });
  p.rect(16, 46, 48, 4, M.gold, { v: 0.6, bevel: 0.3 });
  if (open > 0.15) { p.fill(18, 40 - open * 14, 44, 8 + open * 14, [60, 10, 20]); for (let k = 0; k < 7; k++) { p.poly([[19 + k * 6, 46], [22 + k * 6, 40], [25 + k * 6, 46]], M.bone, { v: 0.8 }); p.poly([[19 + k * 6, 40 - open * 14], [22 + k * 6, 46 - open * 14], [25 + k * 6, 40 - open * 14]], M.bone, { v: 0.7 }); } p.capsule(40, 44, 56, 52, 3, 2, ramp(0xd85a7a)); }
  p.poly([[14, 40 - open * 16], [66, 40 - open * 16], [62, 28 - open * 16], [18, 28 - open * 16]], M.wood, { v: 0.62, bevel: 0.25, tex: 0.3 });
  p.rect(36, 40 - open * 16, 8, 8, M.gold, { v: 0.6, bevel: 0.3 });
  if (open > 0.15) { p.px(28, 36 - open * 16, [255, 230, 60]); p.px(50, 36 - open * 16, [255, 230, 60]); }
};
D.chest = (p) => D.mimic(p, { breathe: 0, walk: null, atk: 0 });

// 크기 분류
const BIG = new Set(['golden_slime', 'goblin_chief', 'skeleton_knight', 'death_knight', 'vault_hoarder']);
const BOSS = new Set(['giant_slime', 'orc_warchief', 'necromancer', 'witch_queen', 'demon_lord']);
export function sizeOf(id) { return BOSS.has(id) ? CFG.UNIT_BOSS : BIG.has(id) ? CFG.UNIT_BIG : CFG.UNIT; }

const cache = new Map();
// 한 생물의 프레임을 처음 쓸 때 만든다
export function creatureFrames(id) {
  if (cache.has(id)) return cache.get(id);
  if (PIXEL && BEASTS.has(id)) { const size = sizeOf(id); const frames = {}; for (const f of FRAMES) frames[f] = beastFrame(id, poseOf(f), size); frames.hurt = frames.hurt0; const out = { frames, size, res: 3 }; cache.set(id, out); return out; }
  const fn = D[id] || D.slime; const size = sizeOf(id); const R = PIXEL ? 6 : CFG.ART_RES || 1; const frames = {}; // 픽셀 모드: 6배로 굽고 2칸씩 묶어 주인공과 같은 3배 밀도
  for (const f of FRAMES) {
    const p = new Pix(size * R, size * R); p.k = R; const q = poseOf(f);
    fn(p, q);
    if (q.hurt) { const t = q.hurt; for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3]) { p.d[i] = Math.min(255, p.d[i] * (1 - 0.3 * t) + 90 * t); p.d[i + 1] *= 1 - 0.2 * t; p.d[i + 2] *= 1 - 0.18 * t; } }
    frames[f] = PIXEL ? pixelize(p.toCanvas(), 2, { rim: 0.12, alphaCut: 0.3 }) : (p.outline(), p.toCanvas());
  }
  frames.hurt = frames.hurt0;
  const out = { frames, size, res: PIXEL ? R / 2 : R }; cache.set(id, out); return out;
}
export const HAS_ART = (id) => !!D[id];
