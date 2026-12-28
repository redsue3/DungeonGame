// 캐릭터·몬스터 그림. 뼈대(rig)에 부위(캡슐·타원)를 붙이고 자세 값으로 프레임을 뽑는다.
// 프레임: idle 0~1(숨쉬기), walk 0~3, atk 0~1, hurt. 모두 오른쪽을 본다(왼쪽은 그릴 때 뒤집음).
import { Pix, ramp, mix } from '../../engine/pixel.js';
import { M } from './palettes.js';
import { CFG } from '../config.js';

const TAU = Math.PI * 2;
export const FRAMES = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'atk0', 'atk1', 'hurt'];
function poseOf(name) {
  if (name.startsWith('idle')) return { breathe: +name[4], walk: null, atk: 0 };
  if (name.startsWith('walk')) return { breathe: 0, walk: +name[4] / 4, atk: 0 };
  if (name === 'atk0') return { breathe: 0, walk: null, atk: 0.35 };
  if (name === 'atk1') return { breathe: 0, walk: null, atk: 1 };
  return { breathe: 0, walk: null, atk: 0, hurt: true };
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
const WHITE = [246, 242, 236];
function darker(c, k = 0.45) { return mix(c, [16, 10, 26], k); }
function hairBack(p, hx, hy, s, o) {
  const hr = o.hair || M.hair; const st = o.hairStyle || 'short';
  if (st === 'long' || st === 'pony') p.poly([[hx - 9 * s, hy - 4 * s], [hx + 3 * s, hy - 6 * s], [hx + 1 * s, hy + 15 * s], [hx - 7 * s, hy + 17 * s], [hx - 12 * s, hy + 8 * s]], hr, { v: 0.32 });
  if (st === 'pony') p.capsule(hx - 10 * s, hy - 4 * s, hx - 16 * s, hy + 10 * s, 3.6 * s, 2 * s, hr, { amb: 0.15 });
  p.ellipse(hx - 1 * s, hy - 1.5 * s, 10.8 * s, 10.6 * s, hr, { bulge: 0.55, amb: 0.2 });
}
function hairFront(p, hx, hy, s, o) {
  const hr = o.hair || M.hair; const st = o.hairStyle || 'short';
  // 정수리를 덮는 머리
  p.ellipse(hx - 0.5 * s, hy - 3.2 * s, 10.4 * s, 7.6 * s, hr, { bulge: 0.6, amb: 0.3, clip: (x, y) => y < hy - 2.2 * s });
  // 앞머리: 갈래 진 뾰족한 다발
  const tips = st === 'spiky' ? [1.5, -0.5, 2.5, 0.5, 2] : [2.5, 1, 3.2, 1.6, 2.6];
  for (let k = 0; k < 5; k++) {
    const x0 = hx - 8.6 * s + k * 3.6 * s; const tip = hy + tips[k] * s;
    p.poly([[x0 - 0.6 * s, hy - 4.6 * s], [x0 + 4.2 * s, hy - 4.6 * s], [x0 + 2.4 * s + (k - 2) * 0.4 * s, tip]], hr, { v: k < 2 ? 0.7 : 0.6 });
  }
  // 가까운 쪽 옆머리
  p.poly([[hx + 6.5 * s, hy - 4 * s], [hx + 10 * s, hy - 3 * s], [hx + 9 * s, hy + 5.5 * s]], hr, { v: 0.45 });
  if (st === 'spiky') for (let k = 0; k < 4; k++) { const bx = hx - 8 * s + k * 5 * s; p.poly([[bx, hy - 8 * s], [bx + 5 * s, hy - 9 * s], [bx + 1.5 * s - k * 1.2 * s, hy - 15 * s + k * 1.2 * s]], hr, { v: 0.62 }); }
  if (st === 'bun') p.ellipse(hx - 3 * s, hy - 11 * s, 4.2 * s, 3.8 * s, hr, { amb: 0.3 });
  // 머릿결 광택(애니풍 하이라이트 띠)
  for (let k = -3; k <= 3; k++) { const x = hx - 2 * s + k * 1.4 * s; const y = hy - 7.4 * s + Math.abs(k) * 0.55 * s; p.px(x, y, hr[5]); if (k % 2 === 0) p.px(x, y + 1, hr[4]); }
}
function animeEyes(p, hx, hy, s, o) {
  const sk = o.skin || M.skin; const lash = o.lash || [34, 20, 34]; const iris = o.iris || ramp(0x3a6ad0);
  const sharp = o.eyeStyle === 'sharp'; const ey = Math.round(hy + 1.2 * s); const h = sharp ? 3 : Math.round(4.4 * s);
  const eye = (ex, w) => {
    ex = Math.round(ex);
    p.fill(ex, ey, w, h, WHITE);
    const ix = w > 2 ? ex + 1 : ex, iw = w > 2 ? w - 1 : w;
    p.fill(ix, ey, iw, h, iris[2]); p.fill(ix, ey + h - Math.max(1, h >> 1), iw, Math.max(1, h >> 1), iris[4]);
    p.fill(ix, ey, iw, 1, iris[0]);
    p.fill(ix + (iw > 2 ? 1 : 0), ey + 1, 1, Math.max(1, h - 3), iris[0]); // 동공
    if (!sharp) { p.px(ix, ey + 1, WHITE); p.px(ix, ey + 2, WHITE); }
    // 위 속눈썹은 굵게, 바깥 끝을 한 칸 더
    p.fill(ex - 1, ey - 1, w + 2, 1, lash); p.px(ex + w, ey, lash);
    if (sharp) { p.px(ex - 1, ey - 2, lash); }
  };
  eye(hx + 1.6 * s, 4); eye(hx - 5.4 * s, 3);
  // 눈썹
  const br = darker(o.hair || o.skin || M.skin, 0.3); const by = ey - 3 - (sharp ? 0 : 1);
  if (sharp) { p.line(hx + 1 * s, by - 1, hx + 5 * s, by + 1, br); p.line(hx - 6 * s, by, hx - 3 * s, by + 1, br); }
  else { p.fill(Math.round(hx + 1.6 * s), by, 4, 1, br); p.fill(Math.round(hx - 5.8 * s), by, 3, 1, br); }
  // 코·입·볼
  p.px(hx + 6.6 * s, hy + 4.2 * s, sk[2]);
  p.fill(Math.round(hx + 2.4 * s), Math.round(hy + 7.2 * s), o.fangs ? 3 : 2, 1, mix(sk[0], [110, 30, 40], 0.5));
  if (o.fangs) { p.px(hx + 2.4 * s, hy + 8.2 * s, WHITE); p.px(hx + 4.4 * s, hy + 8.2 * s, WHITE); }
  if (!sharp && !o.noBlush) { const bl = mix(sk[4], [240, 110, 120], 0.4); p.px(hx + 6.6 * s, hy + 6.4 * s, bl); p.px(hx + 7.4 * s, hy + 6.4 * s, bl); p.px(hx - 6 * s, hy + 6.4 * s, bl); }
}
function faceShape(p, hx, hy, s, rp) {
  // 둥근 이마 + 오른쪽 아래로 모이는 턱
  p.ellipse(hx, hy - 0.5 * s, 9.4 * s, 9.2 * s, rp, { bulge: 0.55, amb: 0.42, diff: 0.7 });
  p.poly([[hx - 8.2 * s, hy], [hx + 9 * s, hy], [hx + 6.4 * s, hy + 7.6 * s], [hx + 2.6 * s, hy + 10.2 * s], [hx - 3.4 * s, hy + 8 * s]], rp, { v: 0.7 });
  p.poly([[hx - 8.2 * s, hy], [hx - 3.4 * s, hy + 8 * s], [hx - 6.4 * s, hy + 5 * s]], rp, { v: 0.5 });
}

function humanoid(p, o, pose) {
  p.cel = true;
  const s = (o.k || 1) * 1.14; const cx = o.cx ?? p.w / 2, foot = o.foot ?? p.h - 4; const W = o.wide || 1;
  const B = pose.breathe ? 1 : 0;
  const ph = pose.walk; const stride = ph == null ? 0 : Math.sin(ph * TAU) * 5 * s; const lift = ph == null ? 0 : Math.max(0, Math.cos(ph * TAU)) * 3;
  const bob = ph == null ? 0 : Math.abs(Math.sin(ph * TAU)) * -2;
  const lunge = pose.atk * 4; const hurt = pose.hurt ? -3 : 0;
  const hipY = foot - 15 * s + bob, shY = hipY - 14 * s + B, headY = shY - 11 * s + B;
  const X = cx + lunge + hurt; const hx = X + 1, hy = headY;
  const body = o.body, arms = o.arms || o.body;
  // 망토·뒷머리
  if (o.cape) p.poly([[X - 6 * s, shY], [X + 3 * s, shY], [X - 2 * s - stride * 0.3, foot - 3], [X - 14 * s - stride * 0.4, foot - 5]], o.cape, { v: 0.45 });
  const faceHead = !['skull', 'greathelm'].includes(o.head);
  if (faceHead && o.head !== 'hood' && o.head !== 'hoodShadow') hairBack(p, hx, hy, s, o);
  if (o.head === 'hood' || o.head === 'hoodShadow') p.ellipse(hx - 1, hy - 0.5 * s, 12 * s, 12 * s, o.headR || M.clothGreen, { bulge: 0.5, amb: 0.2 });
  // 다리
  const leg = (sx, fwd, liftv, back) => { const hx2 = X + sx * W, fx = X + sx * W + fwd; const kneeX = (hx2 + fx) / 2 + 1.5, kneeY = (hipY + foot) / 2 - liftv; const r = back ? mixR(o.legs, -1) : o.legs;
    p.capsule(hx2, hipY, kneeX, kneeY, 3.2 * s * W, 2.7 * s, r); p.capsule(kneeX, kneeY, fx, foot - 3 - liftv, 2.7 * s, 2.4 * s, r);
    const bt = o.boots || M.darkLeather; p.capsule(fx - 1, foot - 2.5 - liftv, fx + 3.6 * s, foot - 2 - liftv, 2.8 * s, 2.3 * s, back ? mixR(bt, -1) : bt); };
  leg(-2.6, -stride, ph != null && stride < 0 ? lift : 0, true);
  // 뒷팔
  const backHand = [X - 8 * s * W + lunge * 0.5, shY + 12 * s];
  p.capsule(X - 5.5 * s * W, shY + 2, backHand[0], backHand[1], 2.7 * s, 2.3 * s, mixR(arms, -1));
  leg(2.6, stride, ph != null && stride > 0 ? lift : 0, false);
  // 몸통: 어깨가 넓고 허리가 좁은 사다리꼴
  if (o.robe) {
    p.poly([[X - 7 * s, shY], [X + 7 * s, shY], [X + 11 * s + stride * 0.2, foot - 1], [X - 11 * s + stride * 0.2, foot - 1]], body, { v: 0.58, gradX: 0.35 });
    p.poly([[X - 1 * s, shY + 2], [X + 2 * s, shY + 2], [X + 3 * s + stride * 0.2, foot - 1], [X + 0 * s + stride * 0.2, foot - 1]], o.trim || M.gold, { v: 0.6 });
  } else {
    p.poly([[X - 7.6 * s * W, shY], [X + 7.6 * s * W, shY], [X + 5.6 * s * W, hipY], [X - 5.6 * s * W, hipY]], body, { v: 0.6, gradX: 0.38 });
    if (o.plate) p.poly([[X - 6 * s * W, shY + 1], [X + 7 * s * W, shY + 1], [X + 5.5 * s * W, shY + 8 * s], [X - 4.5 * s * W, shY + 8 * s]], o.plate, { v: 0.66, gradX: 0.3 });
    if (o.skirt) p.poly([[X - 6 * s, hipY - 2], [X + 6 * s, hipY - 2], [X + 8.5 * s + stride * 0.15, hipY + 6 * s], [X - 8.5 * s + stride * 0.15, hipY + 6 * s]], o.skirt, { v: 0.52, gradX: 0.3 });
    p.rect(X - 6 * s * W, hipY - 3, 12 * s * W, 3, o.belt || M.darkLeather, { v: 0.45 }); p.rect(X - 1.5, hipY - 3, 3, 3, M.gold, { v: 0.7 });
  }
  // 목과 옷깃
  if (faceHead) { p.rect(hx - 2 * s, shY - 3 * s, 4 * s, 4 * s, o.skin || M.skin, { v: 0.4 }); if (!o.robe && o.collar !== false) p.poly([[X - 3 * s, shY], [X + 4 * s, shY], [X + 0.5 * s, shY + 4 * s]], o.skin || M.skin, { v: 0.5 }); }
  if (o.shield) { const [bx, by] = backHand; p.ellipse(bx + 1, by - 3, 7.5 * s, 9 * s, o.shield, { bulge: 0.5, amb: 0.3 }); p.ellipse(bx + 1, by - 3, 2.6 * s, 2.6 * s, M.gold, { amb: 0.45 }); }
  // 머리
  if (o.head === 'skull') {
    p.ellipse(hx, hy, 9.4 * s, 9 * s, M.bone, { bulge: 0.6, amb: 0.4 }); p.poly([[hx - 5 * s, hy + 4 * s], [hx + 7 * s, hy + 4 * s], [hx + 5 * s, hy + 10 * s], [hx - 3 * s, hy + 10 * s]], M.bone, { v: 0.62 });
    p.ellipse(hx + 3.6 * s, hy + 1.5 * s, 2.6 * s, 3.2 * s, ramp(0x120a18), { flat: 0.1 }); p.ellipse(hx - 3.6 * s, hy + 1.5 * s, 2 * s, 3 * s, ramp(0x120a18), { flat: 0.1 });
    for (let k = 0; k < 4; k++) p.px(hx - 2 * s + k * 2 * s, hy + 8 * s, [40, 30, 34]);
    if (o.glowEyes) { p.glow(hx + 3.6 * s, hy + 1.5 * s, 3.5 * s, o.glowEyes, 0.9); p.px(hx + 3.6 * s, hy + 1.5 * s, [255, 255, 255]); }
  } else if (o.head === 'greathelm') {
    p.ellipse(hx, hy, 10.4 * s, 10.6 * s, o.headR || M.steel, { bulge: 0.7, amb: 0.35 });
    p.fill(Math.round(hx - 3 * s), Math.round(hy + 1 * s), Math.round(12 * s), 2, [14, 10, 18]);
    p.rect(hx - 1 * s, hy - 10 * s, 2 * s, 9 * s, ramp(darker((o.headR || M.steel)[3], 0.1)), { v: 0.75 });
    if (o.glowEyes) { p.glow(hx + 4 * s, hy + 2 * s, 4 * s, o.glowEyes, 0.9); p.px(hx + 4 * s, hy + 1.5 * s, [255, 255, 255]); }
  } else {
    const sk = o.skin || M.skin;
    faceShape(p, hx, hy, s, sk);
    if (o.head === 'ears') { p.poly([[hx + 6 * s, hy - 1 * s], [hx + 16 * s, hy - 7 * s], [hx + 7 * s, hy + 4 * s]], sk, { v: 0.62 }); p.poly([[hx - 7 * s, hy - 1 * s], [hx - 15 * s, hy - 6 * s], [hx - 7 * s, hy + 3 * s]], sk, { v: 0.4 }); }
    if (o.head === 'hoodShadow') { p.ellipse(hx + 1, hy + 2 * s, 7.6 * s, 7.8 * s, ramp(0x0c0812), { flat: 0.1 }); if (o.glowEyes) { const ey = hy + 2 * s; p.fill(Math.round(hx + 2 * s), Math.round(ey), 3, 2, o.glowEyes); p.fill(Math.round(hx - 4 * s), Math.round(ey), 2, 2, o.glowEyes); p.glow(hx + 3 * s, ey, 5 * s, o.glowEyes, 0.7); } }
    else animeEyes(p, hx, hy, s, o);
    if (o.mask) p.poly([[hx - 7 * s, hy + 4.6 * s], [hx + 9 * s, hy + 4.6 * s], [hx + 6 * s, hy + 9.6 * s], [hx - 3 * s, hy + 8.6 * s]], o.mask, { v: 0.5 });
    if (o.glowEyes && o.head !== 'hoodShadow') { p.glow(hx + 3 * s, hy + 3 * s, 4 * s, o.glowEyes, 0.55); }
    switch (o.head) {
      case 'hood': case 'hoodShadow': {
        const hr = o.headR || M.clothGreen;
        p.ellipse(hx - 0.5, hy - 2 * s, 11.6 * s, 10 * s, hr, { bulge: 0.55, amb: 0.3, clip: (x, y) => y < hy - 3 * s || x < hx - 7 * s });
        p.poly([[hx - 11 * s, hy - 3 * s], [hx - 7 * s, hy - 3 * s], [hx - 5 * s, hy + 9 * s], [hx - 10 * s, hy + 10 * s]], hr, { v: 0.4 });
        p.poly([[hx - 4 * s, hy - 5 * s], [hx + 10 * s, hy - 5 * s], [hx + 9.5 * s, hy - 3 * s], [hx - 5 * s, hy - 2 * s]], ramp(darker(hr[3], 0.15)), { v: 0.7 });
        break; }
      case 'hat': {
        hairFront(p, hx, hy, s, o); const hr = o.headR || M.clothBlue;
        p.ellipse(hx, hy - 6 * s, 14 * s, 3 * s, hr, { amb: 0.3 });
        p.poly([[hx - 7 * s, hy - 7 * s], [hx + 8 * s, hy - 7 * s], [hx - 2 * s, hy - 26 * s], [hx - 9 * s, hy - 22 * s]], hr, { v: 0.58, gradX: 0.35 });
        p.rect(hx - 7 * s, hy - 9 * s, 15 * s, 2 * s, o.trim || M.gold, { v: 0.65 }); p.px(hx - 8 * s, hy - 22 * s, M.gold[5]);
        break; }
      case 'helm': {
        hairFront(p, hx, hy, s, o); const hr = o.headR || M.steel;
        p.ellipse(hx, hy - 4 * s, 10.6 * s, 7.6 * s, hr, { bulge: 0.7, amb: 0.35, clip: (x, y) => y < hy - 2.5 * s });
        p.rect(hx - 10 * s, hy - 4 * s, 20 * s, 2.4 * s, ramp(darker(hr[3], 0.1)), { v: 0.7 });
        if (o.plume) p.capsule(hx - 2 * s, hy - 11 * s, hx - 11 * s, hy - 15 * s, 2.6 * s, 1.4 * s, o.plume);
        break; }
      case 'circlet': hairFront(p, hx, hy, s, o); p.rect(hx - 8 * s, hy - 5.6 * s, 17 * s, 1.6 * s, M.gold, { v: 0.7 }); p.px(hx + 1 * s, hy - 5 * s, M.sapphire[5]); break;
      case 'horns': hairFront(p, hx, hy, s, o); p.capsule(hx - 4 * s, hy - 7 * s, hx - 11 * s, hy - 17 * s, 2.6 * s, 0.9 * s, M.bone); p.capsule(hx + 4 * s, hy - 7 * s, hx + 10 * s, hy - 18 * s, 2.6 * s, 0.9 * s, M.bone); break;
      default: hairFront(p, hx, hy, s, o); break;
    }
  }
  // 앞팔 + 무기: 공격 때 위에서 앞으로 휘두름
  const swing = pose.atk ? (-1.9 + pose.atk * 2.4) : (o.weaponIdle ?? -0.9) + (ph == null ? 0 : Math.sin(ph * TAU) * 0.2);
  const ax = X + 5.5 * s * W, ay = shY + 2; const handX = ax + Math.cos(swing + 0.9) * 11 * s, handY = ay + Math.sin(swing + 0.9) * 11 * s;
  p.capsule(ax, ay, handX, handY, 2.8 * s, 2.3 * s, arms);
  p.ellipse(handX, handY, 2.3 * s, 2.3 * s, o.gloves || o.skin || M.skin);
  weapon(p, o.weapon, handX, handY, swing, o);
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
  const fn = D[id] || D.slime; const size = sizeOf(id); const frames = {};
  for (const f of FRAMES) {
    const p = new Pix(size, size); const q = poseOf(f);
    fn(p, q);
    if (q.hurt) for (let i = 0; i < p.d.length; i += 4) if (p.d[i + 3]) { p.d[i] = Math.min(255, p.d[i] * 0.6 + 110); p.d[i + 1] *= 0.75; p.d[i + 2] *= 0.75; }
    p.outline();
    frames[f] = p.toCanvas();
  }
  const out = { frames, size }; cache.set(id, out); return out;
}
export const HAS_ART = (id) => !!D[id];
