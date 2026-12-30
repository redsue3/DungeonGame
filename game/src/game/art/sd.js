// SD(2~2.5등신) 주인공 그림과 모션. 이미지 파일 없이 Canvas2D 곡선으로 그리고, 프레임은 처음 쓸 때 만들어 둔다.
// 좌표: 80x80 논리 칸, 오른쪽을 보는 3/4 시점, 발은 y=77. 실제 캔버스는 SD_RES배.
import { CFG } from '../config.js';
import { pixelize } from './pixelize.js';

export const SD_RES = 6; const PX_N = 2; // 6배로 그려 2칸씩 묶는다 → 80칸 캐릭터가 240픽셀 픽셀아트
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
const SKIN = ['rgb(255,234,224)', 'rgb(244,200,190)', 'rgb(255,246,240)', 'rgb(150,90,92)'];
let SK = SKIN; // 지금 그리는 인물의 피부
const WHITE = pal(0xf6f4fa, { shade: 0.12 }); const BLACK = pal(0x2a2433, { light: 0.18, line: 0.5 }); const GOLD = pal(0xe8b840); const STEEL = pal(0xb8c2d0, { shade: 0.2 });

// ───────── 네 주인공 ─────────
const HEROES = {
  // 가레나: 와인빛 적갈색 단발에 한쪽 땋은 머리, 크림색 상의와 청회색 경갑, 겨자색 장식, 청록 숄. 깃털 머리핀
  warrior: { hair: pal(0x8e3b46, { shade: 0.3, light: 0.32 }), eye: [0xf0a830, 0x8a4a18], style: 'sidebraid', hairLen: 46, top: pal(0xefe4d0, { shade: 0.16 }), plate: pal(0x7d8ca3, { shade: 0.22, light: 0.45 }), trim: pal(0xc9a24a), skirt: pal(0x3f6f74), sleeve: pal(0xefe4d0, { shade: 0.16 }), glove: pal(0x6a4a3a), thigh: pal(0x3a3440), shin: pal(0x7d8ca3, { shade: 0.22 }), boot: pal(0x5a3e34), acc: 'scarf', accC: pal(0x3f7f7a), acc2: 'feather', weapon: 'greatsword', bow: pal(0xc9a24a) },
  // 네린: 숯빛 라일락 단발에 가늘고 긴 뒷머리, 짙은 청록 짧은 재킷과 크림 셔츠, 산호색 목도리. 초승달 귀걸이
  rogue: { hair: pal(0x5b5470, { shade: 0.3, light: 0.4 }), eye: [0x6fd8b4, 0x1f6a58], style: 'bobtail', hairLen: 41, top: pal(0x3f6e6a), plate: pal(0x3f6e6a), trim: pal(0xe27d60), skirt: pal(0x2a2a34), shorts: true, sleeve: pal(0x3f6e6a), glove: pal(0x2a2a34), thigh: pal(0x2a2a34), shin: pal(0x3a3440), boot: pal(0x4a3a36), acc: 'scarf', accC: pal(0xe27d60), acc2: 'earring', weapon: 'daggers', bow: pal(0xe27d60) },
  // 아젤: 연보라빛 하늘색 긴 웨이브 머리, 자두색 로브와 상아색 깃, 은은한 금색. 작은 베레모와 별 핀, 초승달 머리핀
  mage: { hair: pal(0xa9b4e8, { shade: 0.3, light: 0.4 }), eye: [0xe77fa0, 0x8a2a50], style: 'wavy', hairLen: 60, top: pal(0x4b2f5a), plate: pal(0xf2ead8, { shade: 0.14 }), trim: pal(0xd8b56a), skirt: pal(0x4b2f5a), longSkirt: true, sleeve: pal(0x4b2f5a), wide: true, glove: SKIN, thigh: pal(0x3a2a44), shin: pal(0x3a2a44), boot: pal(0x6a4a3a), acc: 'beret', accC: pal(0x6a3f7a), acc2: 'moonpin', noAhoge: true, weapon: 'staff', cape: pal(0x3a2448), bow: pal(0xd8b56a), crystal: 0xf0a0d0 },
  // 로젠: 복숭앗빛 백금발 양쪽 올림머리, 흰 옷과 하늘색, 금 장식. 월계수 머리띠
  paladin: { hair: pal(0xf3dcc4, { shade: 0.26, light: 0.5 }), eye: [0x3fa6c8, 0x1a5a7a], style: 'buns', hairLen: 45, top: WHITE, plate: pal(0xd8b56a), trim: pal(0xd8b56a), skirt: pal(0x8fb7d9, { shade: 0.22 }), longSkirt: true, sleeve: WHITE, glove: pal(0xd8b56a), thigh: WHITE, shin: WHITE, boot: pal(0xd8b56a), acc: 'circlet', accC: pal(0x8ab070), noAhoge: true, weapon: 'mace', cape: pal(0x8fb7d9, { shade: 0.22 }), gem: pal(0x3fa6c8), bow: pal(0x8fb7d9) },
};


// ───────── 사람 모양 적: 주인공과 같은 SD 뼈대와 모션을 쓰고, 옷·피부·머리·무기만 다르다 ─────────
// base = 자세를 빌려 올 주인공 직업 (칼=warrior, 단검=rogue, 지팡이=mage, 둔기·방패=paladin)
const SKN = { human: SKIN, goblin: pal(0x86c25a, { shade: 0.3 }), orc: pal(0x5f8f46, { shade: 0.32 }), bone: pal(0xeae2cc, { shade: 0.22 }), ghoul: pal(0x9aa890, { shade: 0.3 }), demon: pal(0xd2504e, { shade: 0.3 }), pale: pal(0xd6cdee, { shade: 0.22 }), ash: pal(0x8a8494, { shade: 0.3 }) };
function mon(o) {
  const top = o.top || pal(0x5a4a3a);
  return { mon: true, noBlush: true, noAhoge: true, skin: SKN.human, hair: pal(0x3a2e2a), style: 'none', hairLen: 37, top, plate: o.plate || top, trim: pal(0x8a6a3a), skirt: o.skirt || top, shorts: true, sleeve: top, glove: pal(0x5a3e2a), thigh: pal(0x4a3a30), shin: pal(0x4a3a30), boot: pal(0x3a2a22), eye: [0xe0c060, 0x6a4010], acc: null, accC: pal(0x444444), weapon: 'greatsword', base: 'warrior', ...o };
}
// 체형: [가로, 세로, 머리 크기]. 발끝을 기준으로 늘리거나 줄여 적마다 실루엣이 다르게 보이게
const BUILD = {
  thief: [0.92, 1.0, 1], bandit_raider: [1.08, 1.02, 0.96],
  goblin_scout: [0.95, 0.8, 1.12], goblin_slinger: [0.92, 0.78, 1.12], goblin_chief: [1.08, 0.86, 1.1],
  orc_grunt: [1.22, 1.08, 0.88], orc: [1.28, 1.12, 0.86], orc_warchief: [1.36, 1.2, 0.86],
  skeleton: [0.82, 1.04, 0.92], skeleton_knight: [1.02, 1.1, 0.88], ghoul: [0.94, 0.9, 1], cursed_warrior: [1.08, 1.1, 0.88],
  fallen_knight: [1.12, 1.14, 0.86], death_knight: [1.24, 1.24, 0.84],
  shadow_witch: [0.9, 1.1, 0.94], witch_queen: [0.94, 1.16, 0.92], necromancer: [0.88, 1.14, 0.9],
  vault_warden: [1.3, 1.22, 0.82], demon_lord: [1.34, 1.3, 0.84], wraith: [1, 1.12, 0.9], ash_wraith: [1.06, 1.18, 0.88],
};
const IRON = pal(0x8e98a8, { shade: 0.25 }); const DARKIRON = pal(0x4a4e60, { shade: 0.3, light: 0.25 }); const RUST = pal(0x9a5a3a);
const MON = {
  thief: mon({ base: 'rogue', weapon: 'daggers', top: pal(0x46465a), acc: 'hoodup', accC: pal(0x34344a), bald: true, glove: BLACK, thigh: BLACK, shin: BLACK, eye: [0xe0d070, 0x705010], mask: true }),
  bandit_raider: mon({ weapon: 'axe', top: pal(0x8a4a32), plate: pal(0x6a5a4a), hair: pal(0x5a3424), style: 'side', acc: 'bandana', accC: pal(0xb83a30), eye: [0xd09040, 0x603010] }),
  goblin_scout: mon({ skin: SKN.goblin, base: 'rogue', weapon: 'spear', top: pal(0x6a5236), acc: 'ears', bald: true, eye: [0xffe040, 0xa06000], eyeGlow: true, short: true }),
  goblin_slinger: mon({ skin: SKN.goblin, base: 'rogue', weapon: 'daggers', top: pal(0x5a6a3a), acc: 'ears', acc2: 'bandana', accC: pal(0x8a6a3a), bald: true, eye: [0xffe040, 0xa06000], eyeGlow: true, short: true }),
  goblin_chief: mon({ skin: SKN.goblin, weapon: 'axe', top: pal(0x7a3a2a), plate: GOLD, acc: 'ears', acc2: 'crown', bald: true, eye: [0xff7030, 0xa02000], eyeGlow: true, cape: pal(0xa83030) }),
  orc_grunt: mon({ skin: SKN.orc, weapon: 'club', top: pal(0x6a5a44), acc: 'tusks', hair: pal(0x2a2420), style: 'none', eye: [0xff5040, 0x801010], eyeGlow: true, bulky: true }),
  orc: mon({ skin: SKN.orc, weapon: 'axe', top: RUST, plate: IRON, acc: 'tusks', acc2: 'bandana', accC: pal(0x3a3a3a), bald: true, eye: [0xff5040, 0x801010], eyeGlow: true, bulky: true }),
  orc_warchief: mon({ skin: SKN.orc, weapon: 'axe', top: pal(0x5a2a22), plate: DARKIRON, acc: 'tusks', acc2: 'horns', accC: pal(0xe8e0c8), bald: true, eye: [0xff3020, 0x800000], eyeGlow: true, bulky: true, cape: pal(0x7a1a1a) }),
  skeleton: mon({ skin: SKN.bone, face: 'skull', weapon: 'greatsword', top: SKN.bone, sleeve: SKN.bone, glove: SKN.bone, thigh: SKN.bone, shin: SKN.bone, boot: SKN.bone, skirt: RUST, bald: true, eye: [0x80e0ff, 0x2060a0] }),
  skeleton_knight: mon({ skin: SKN.bone, face: 'skull', weapon: 'greatsword', top: IRON, plate: IRON, glove: IRON, shin: IRON, boot: DARKIRON, skirt: pal(0x4a3a6a), acc: 'helm', accC: IRON, bald: true, eye: [0x80e0ff, 0x2060a0], cape: pal(0x3a2a5a) }),
  ghoul: mon({ skin: SKN.ghoul, base: 'rogue', weapon: 'claws', top: pal(0x4e5446), hair: pal(0x3a4038), style: 'none', hairLen: 44, eye: [0xd0ff60, 0x406000], eyeGlow: true, torn: true }),
  cursed_warrior: mon({ skin: SKN.ash, weapon: 'greatsword', top: pal(0x3e3450), plate: DARKIRON, glove: DARKIRON, shin: DARKIRON, acc: 'helm', accC: DARKIRON, plume: pal(0x7a40c0), bald: true, eye: [0xc070ff, 0x5010a0], eyeGlow: true }),
  fallen_knight: mon({ weapon: 'greatsword', top: WHITE, plate: IRON, glove: IRON, shin: IRON, boot: DARKIRON, skirt: pal(0x7a2a30), acc: 'helm', accC: IRON, plume: pal(0xc83a40), bald: true, eye: [0xff6060, 0x801010], eyeGlow: true, cape: pal(0x7a2a30) }),
  death_knight: mon({ skin: SKN.ash, weapon: 'greatsword', top: pal(0x2a2434), plate: DARKIRON, glove: DARKIRON, shin: DARKIRON, boot: DARKIRON, skirt: pal(0x2a2434), acc: 'helm', accC: DARKIRON, plume: pal(0x30d0a0), bald: true, eye: [0x40ffc0, 0x008060], eyeGlow: true, cape: pal(0x1e1a28), bulky: true }),
  shadow_witch: mon({ skin: SKN.pale, base: 'mage', weapon: 'staff', crystal: 0xc060ff, top: pal(0x3a2a5a), skirt: pal(0x3a2a5a), longSkirt: true, shorts: false, wide: true, hair: pal(0x6a3a9a), style: 'twin', hairLen: 50, acc: 'hat', accC: pal(0x2a1a44), eye: [0xd080ff, 0x6020a0], noAhoge: true }),
  witch_queen: mon({ skin: SKN.pale, base: 'mage', weapon: 'staff', crystal: 0xff4090, top: pal(0x4a1a3a), plate: GOLD, skirt: pal(0x4a1a3a), longSkirt: true, shorts: false, wide: true, hair: pal(0xe8e0f0), style: 'braid', hairLen: 52, gem: pal(0xff4090), acc: 'crown', accC: GOLD, eye: [0xff60a0, 0x901040], cape: pal(0x2a0a20) }),
  necromancer: mon({ skin: SKN.bone, face: 'skull', base: 'mage', weapon: 'staff', crystal: 0x60ff90, top: pal(0x2a2a3a), skirt: pal(0x2a2a3a), longSkirt: true, shorts: false, wide: true, acc: 'hoodup', accC: pal(0x24243a), bald: true, eye: [0x60ff90, 0x10a040], cape: pal(0x1a1a2a) }),
  vault_warden: mon({ base: 'paladin', weapon: 'mace', top: pal(0x3a4a6a), plate: GOLD, glove: GOLD, shin: GOLD, boot: GOLD, skirt: pal(0x3a4a6a), acc: 'helm', accC: GOLD, plume: pal(0x3a7aff), bald: true, gem: pal(0x3a7aff), eye: [0x60c0ff, 0x1050a0], eyeGlow: true, bulky: true }),
  demon_lord: mon({ skin: SKN.demon, weapon: 'greatsword', top: pal(0x2a1418), plate: DARKIRON, glove: DARKIRON, shin: DARKIRON, boot: DARKIRON, skirt: pal(0x5a1418), hair: pal(0x1a1218), style: 'side', hairLen: 48, acc: 'horns', accC: pal(0xf0e8d8), eye: [0xffd040, 0xc03000], eyeGlow: true, cape: pal(0x3a0a10), bulky: true }),
  wraith: mon({ skin: pal(0x2a2a40), face: 'void', base: 'mage', weapon: 'none', top: pal(0xb8c8e8, { shade: 0.2 }), skirt: pal(0xb8c8e8, { shade: 0.2 }), longSkirt: true, shorts: false, wide: true, acc: 'hoodup', accC: pal(0xc8d4f0, { shade: 0.2 }), bald: true, eye: [0x80f0ff, 0x2080c0], ghost: true }),
  ash_wraith: mon({ skin: pal(0x2a2024), face: 'void', base: 'mage', weapon: 'scythe', top: pal(0x6a6068), skirt: pal(0x6a6068), longSkirt: true, shorts: false, wide: true, acc: 'hoodup', accC: pal(0x5a5058), bald: true, eye: [0xff8040, 0xa03000], ghost: true }),
};
for (const k in BUILD) if (MON[k]) MON[k].build = BUILD[k];
Object.assign(HEROES, MON);
export const SD_MONSTERS = new Set(Object.keys(MON));
const poseCls = (cls) => HEROES[cls]?.base || cls;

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
// 머리카락 결: 경로 안에 어두운 결(그늘색)과 밝은 결(윤기)을 여러 가닥 긋는다
function strands(ctx, p, c, x0, x1, y0, y1, n = 6, hi = true) {
  ctx.save(); ctx.clip(p); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const x = x0 + (x1 - x0) * t; const bend = (t - 0.5) * 5;
    ctx.strokeStyle = c[1]; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x - bend * 0.3, y0 + (y1 - y0) * 0.25 + (i % 2) * 2); ctx.quadraticCurveTo(x + bend * 0.6, y0 + (y1 - y0) * 0.6, x + bend, y1 + 1); ctx.stroke();
    if (hi && i % 2 === 0) { ctx.strokeStyle = c[2]; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(x + 1.2 - bend * 0.2, y0 + (y1 - y0) * 0.12); ctx.quadraticCurveTo(x + 1.4 + bend * 0.2, y0 + (y1 - y0) * 0.3, x + 1.3 + bend * 0.4, y0 + (y1 - y0) * 0.42); ctx.stroke(); } }
  ctx.restore();
}
function twinTail(ctx, c) {
  ctx.scale(1.3, 1.3); const t = P(); t.moveTo(1, -2); t.bezierCurveTo(-8, 2, -11, 14, -7, 22); t.quadraticCurveTo(-4, 27, -8, 32); t.quadraticCurveTo(-3, 30, -2, 27); t.quadraticCurveTo(-1, 30, 1, 29); t.quadraticCurveTo(0, 26, 0.5, 20); t.bezierCurveTo(1.5, 11, 3, 4, 4, 1); t.closePath(); cel(ctx, t, c, { d: 1.3 }); strands(ctx, t, c, -9, 3, -2, 31, 4);
  star(ctx, 1, -1, 3, 1.4, GOLD);
}
function hairBack(ctx, h, q) {
  const c = h.hair; const sw = (q.hair || 0) + (q.lean || 0) * 0.6; const L = h.hairLen;
  const p = P(); p.moveTo(25, 33); p.bezierCurveTo(21, 13, 61, 12, 58, 33);
  p.bezierCurveTo(59.5, L - 7, 57, L - 1, 54, L); p.quadraticCurveTo(52, L - 4, 50, L - 1); p.quadraticCurveTo(47, L - 5, 44, L + 1); p.quadraticCurveTo(40, L - 4, 36, L + 0.5); p.quadraticCurveTo(32, L - 4, 29, L - 1); p.quadraticCurveTo(25.5, L - 3, 25, L - 7); p.bezierCurveTo(23, 43, 23.5, 38, 25, 33); p.closePath();
  cel(ctx, p, darker(c), { d: 1.6 }); strands(ctx, p, darker(c), 24, 58, 22, L, 7, false);
  ctx.save();
  if (h.style === 'side') { ctx.translate(29, 21); ctx.rotate(-0.25 + sw); const t = P(); t.moveTo(0, -2); ctx.scale(1.25, 1.35); t.bezierCurveTo(-10, -4, -16, 8, -13, 22); t.quadraticCurveTo(-12, 28, -7, 32); t.quadraticCurveTo(-7.5, 28, -5, 27); t.quadraticCurveTo(-6, 22, -3, 16); t.bezierCurveTo(-1, 9, 2, 3, 3, 1); t.closePath(); cel(ctx, t, c, { d: 1.4 }); strands(ctx, t, c, -14, 2, -3, 31, 4); cel(ctx, ell(0, 0, 2.4, 2.2), GOLD, { d: 0.6 }); }
  if (h.style === 'pony') { ctx.translate(30, 36); ctx.rotate(0.1 + sw); const t = P(); t.moveTo(1, -3); ctx.scale(1.2, 1.25); t.bezierCurveTo(-8, 2, -10, 14, -7, 24); t.quadraticCurveTo(-5, 30, -9, 34); t.quadraticCurveTo(-1, 31, -1, 22); t.bezierCurveTo(0, 12, 3, 4, 4, 0); t.closePath(); cel(ctx, t, c, { d: 1.4 }); strands(ctx, t, c, -9, 3, -3, 33, 3); cel(ctx, ell(0.5, -1, 2.2, 1.8), h.accC, { d: 0.6 }); }
  if (h.style === 'twin') { ctx.translate(28, 27); ctx.rotate(0.15 + sw); twinTail(ctx, c); }
  if (h.style === 'bobtail') { ctx.translate(36, 40); ctx.rotate(0.15 + sw); const t = P(); t.moveTo(1.5, -2); t.bezierCurveTo(-3, 4, -4, 14, -2.5, 24); t.quadraticCurveTo(-2, 28, -4, 31); t.quadraticCurveTo(0.5, 28, 0.8, 22); t.bezierCurveTo(1.2, 13, 2.5, 5, 3.5, 0); t.closePath(); cel(ctx, t, c, { d: 1 }); strands(ctx, t, c, -4, 3, -2, 30, 2); cel(ctx, ell(1.8, 0, 1.8, 1.4), h.accC, { d: 0.4, lw: 0.4 }); }
  if (h.style === 'wavy') { for (const [x, d] of [[26.5, -1], [56, 1]]) { const w = P(); w.moveTo(x, 30); w.bezierCurveTo(x + d * 4, 40, x + d * 1, 46, x + d * 4.5, 52); w.bezierCurveTo(x + d * 7, 57, x + d * 3, 61, x + d * 5.5, 64 + sw * 2); w.quadraticCurveTo(x + d * 0.5, 61, x - d * 1, 55); w.bezierCurveTo(x - d * 3, 48, x - d * 1, 42, x - d * 2.5, 32); w.closePath(); cel(ctx, w, c, { d: 1.2 }); strands(ctx, w, c, Math.min(x - d * 3, x + d * 7), Math.max(x - d * 3, x + d * 7), 30, 64, 3); } }
  if (h.style === 'buns') for (const [x, y] of [[29.5, 22], [53.5, 21.5]]) { cel(ctx, ell(x, y, 5, 4.6), c, { d: 1 }); ctx.save(); ctx.clip(ell(x, y, 5, 4.6)); ctx.strokeStyle = c[1]; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x + 0.6, y + 0.4, 2.6, 0.4, 4.4); ctx.stroke(); ctx.restore(); cel(ctx, ell(x + (x < 40 ? 3.2 : -3.2), y + 3.4, 1.6, 1.1), h.gem, { d: 0.3, lw: 0.4 }); }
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
  cel(ctx, p, c, { d: 1.2 }); strands(ctx, p, c, 27, 56, 17, 33, 7);
  // 앞머리 다발: 끝마다 따로 그린 다발(밝은 쪽·그늘 쪽·결 사이 어두운 선)로 손으로 찍은 듯한 층을 만든다
  { const deep = darker(darker(c)); const all = [[55, 40.5, 3.4], ...tips.map(([x, y]) => [x, y, 3.6]), [29.6, 41, 3.4]];
    all.forEach(([tx, ty, w], i) => { const top = 20 + Math.abs(tx - 42) * 0.12; const cx = tx + (tx - 42) * 0.12; const k = P(); k.moveTo(cx - w, top); k.quadraticCurveTo(cx - w * 0.9, ty - 6, tx, ty + 0.4); k.quadraticCurveTo(cx + w * 0.8, ty - 5, cx + w, top); k.closePath();
      ctx.save(); ctx.clip(p); ctx.fillStyle = c[0]; ctx.fill(k); ctx.clip(k); ctx.fillStyle = c[1]; ctx.fillRect(cx + w * 0.25, top, w, 40); ctx.fillStyle = deep[1]; ctx.fillRect(cx + w * 0.7, ty - 7, w, 12);
      ctx.fillStyle = c[2]; ctx.fillRect(cx - w * 0.55, top + 3 + (i % 3), w * 0.45, (ty - top) * 0.35); ctx.restore();
      ctx.save(); ctx.clip(p); ctx.strokeStyle = deep[1]; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(cx + w, top + 2); ctx.quadraticCurveTo(cx + w * 0.8, ty - 5, tx + 0.3, ty); ctx.stroke(); ctx.restore(); }); }
  // 옆머리: 얼굴 양옆으로 길게 내려와 얼굴을 감싼다
  if (!h.mon || h.style !== 'none') for (const [x0, x1, len, d] of [[52.2, 57.4, 51, 1], [26, 30.8, 48, -1]]) { const sl = P(); sl.moveTo(x0, 27); sl.quadraticCurveTo(x1 + d * 0.8, 33, x1 + d * 0.4, len - 4); sl.quadraticCurveTo((x0 + x1) / 2 + d * 0.6, len - 2, (x0 + x1) / 2, len + 1.5); sl.quadraticCurveTo((x0 + x1) / 2 - d * 0.6, len - 3, x0 - d * 0.4, len - 6); sl.quadraticCurveTo(x0 - d * 1.4, 36, x0, 27); sl.closePath(); cel(ctx, sl, c, { d: 0.9 }); strands(ctx, sl, c, Math.min(x0, x1), Math.max(x0, x1), 28, len, 2); }
  ctx.strokeStyle = c[1]; ctx.lineWidth = 0.55; ctx.lineCap = 'round';
  for (const [tx, ty] of tips.slice(1, 5)) { ctx.beginPath(); ctx.moveTo(tx + 1.3, ty - 4.5); ctx.quadraticCurveTo(tx + 1.6, ty - 2, tx + 0.6, ty - 0.8); ctx.stroke(); }
  // 윤기(천사 고리)
  ctx.save(); ctx.clip(p); const g = P(); g.ellipse(42, 23.5, 12.5, 4.2, -0.06, Math.PI * 1.05, Math.PI * 1.95); g.ellipse(42, 25.2, 11, 3.2, -0.06, Math.PI * 1.95, Math.PI * 1.05, true); g.closePath(); ctx.fillStyle = c[2]; ctx.globalAlpha = 0.85; ctx.fill(g);
  ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(46.5, 20.6, 2.2, 0.8); ctx.fillRect(36, 21.2, 1.4, 0.7); ctx.restore();
  // 바보털
  if (!h.noAhoge) { const a = P(); a.moveTo(41, 18); a.bezierCurveTo(41, 13, 46, 10, 48, 12.5); a.bezierCurveTo(45.5, 11.8, 43, 13.5, 42.6, 18); a.closePath(); cel(ctx, a, c, { d: 0.5, lw: 0.6 }); }
  if (h.style === 'sidebraid') { ctx.save(); ctx.translate(55.2, 38); ctx.rotate(-0.05 + (q.hair || 0) * 0.5 + (q.lean || 0) * 0.4); for (let i = 0; i < 6; i++) { const e = ell(Math.sin(i * 1.4) * 0.5, i * 3.1, 2.4 - i * 0.16, 2, 0.35 * (i % 2 ? 1 : -1)); cel(ctx, e, c, { d: 0.6, lw: 0.55 }); } cel(ctx, ell(0, 18.6, 1.7, 1.1), h.trim, { d: 0.3, lw: 0.4 }); const tip = P(); tip.moveTo(-1.6, 19.4); tip.quadraticCurveTo(-0.5, 23.5, -1.4, 25); tip.quadraticCurveTo(1.4, 23, 1.4, 19.4); tip.closePath(); cel(ctx, tip, c, { d: 0.4, lw: 0.5 }); ctx.restore(); }
  if (h.style === 'twin') { ctx.save(); ctx.translate(55, 27); ctx.rotate(-0.12 + (q.hair || 0) * 0.8 + (q.lean || 0) * 0.5); ctx.scale(-1, 1); twinTail(ctx, c); ctx.restore(); }
}
function accessoryBack(ctx, h, q) {
  if (h.acc === 'hoodup') { const p = P(); p.moveTo(24, 40); p.bezierCurveTo(20, 18, 62, 18, 58, 40); p.quadraticCurveTo(60, 52, 54, 54); p.lineTo(28, 54); p.quadraticCurveTo(22, 52, 24, 40); p.closePath(); cel(ctx, p, darker(h.accC), { d: 1.4 }); }
  if (h.acc === 'ears' || h.acc2 === 'ears') { for (const [x, y, dx] of [[27.5, 33, -10], [55, 32.5, 9]]) { const p = P(); p.moveTo(x, y - 3); p.quadraticCurveTo(x + dx * 0.6, y - 5, x + dx, y - 7); p.quadraticCurveTo(x + dx * 0.5, y + 1, x, y + 3); p.closePath(); cel(ctx, p, SK, { d: 0.8 }); } }
}
function accExtra(ctx, h, q, acc) {
  if (acc === 'feather') { ctx.save(); ctx.translate(31.5, 23.5); ctx.rotate(-0.7 + (q.hair || 0) * 0.4); const fe = P(); fe.moveTo(0, 0); fe.bezierCurveTo(-2.5, -4, -2, -10, 0.5, -13); fe.bezierCurveTo(2.4, -9, 2.2, -4, 0, 0); fe.closePath(); cel(ctx, fe, pal(0xf2ead8, { shade: 0.2 }), { d: 0.5, lw: 0.5 }); ctx.strokeStyle = 'rgba(120,100,90,0.8)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-0.2, -6, 0.4, -12); ctx.stroke(); const tipf = P(); tipf.moveTo(-1.2, -8.5); tipf.quadraticCurveTo(0.4, -14, 0.5, -13); tipf.quadraticCurveTo(2, -10, 1.6, -8); tipf.closePath(); cel(ctx, tipf, h.accC, { d: 0.3, lw: 0.4 }); cel(ctx, ell(0, 0.4, 1.6, 1.2), h.trim, { d: 0.3, lw: 0.45 }); ctx.restore(); }
  if (acc === 'earring') { ctx.strokeStyle = 'rgb(220,200,140)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(53.2, 41.5); ctx.lineTo(53.2, 43.2); ctx.stroke(); const m = P(); m.arc(53.2, 45, 1.6, -1.2, 2.2); m.arc(53.9, 44.6, 1.2, 2.0, -1.0, true); m.closePath(); cel(ctx, m, pal(0xe8d08a, { light: 0.6 }), { d: 0.2, lw: 0.35 }); }
  if (acc === 'beret') { ctx.save(); ctx.translate(44, 19.5); ctx.rotate(0.18 + (q.hair || 0) * 0.2); const b = P(); b.ellipse(0, 0, 11.5, 4.2, 0, Math.PI, 0); b.quadraticCurveTo(9, 2.2, 0, 2.4); b.quadraticCurveTo(-9, 2.2, -11.5, 0); b.closePath(); cel(ctx, b, h.accC, { d: 1 }); cel(ctx, capsule(-10.5, 1.4, 10.5, 1.4, 1, 1), darker(h.accC), { d: 0.3, lw: 0.5 }); cel(ctx, capsule(0, -4.2, 0.4, -5.6, 0.7, 0.5), darker(h.accC), { d: 0.2, lw: 0.4 }); star(ctx, 6.5, -1.6, 2.1, 0.9, pal(0xd8b56a, { light: 0.6 })); ctx.restore(); }
  if (acc === 'moonpin') { const m = P(); m.arc(31.4, 27, 2.4, -1.3, 2.3); m.arc(32.4, 26.4, 1.8, 2.1, -1.1, true); m.closePath(); cel(ctx, m, pal(0xe8d08a, { light: 0.6 }), { d: 0.3, lw: 0.4 }); }
  if (acc === 'circlet') { ctx.strokeStyle = pal(0xd8b56a)[3]; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(28.5, 25.5); ctx.quadraticCurveTo(41.5, 19.5, 55, 25); ctx.stroke(); ctx.strokeStyle = pal(0xd8b56a)[0]; ctx.lineWidth = 0.6; ctx.stroke(); for (let k = 0; k < 7; k++) { const t = k / 6; const x = 30 + t * 23, y = 24.7 - Math.sin(t * Math.PI) * 3.4; for (const d of [-1, 1]) cel(ctx, ell(x + d * 1.1, y - 0.6, 1.3, 0.6, d * 0.6), h.accC, { d: 0.2, lw: 0.35 }); } cel(ctx, ell(41.8, 21.8, 1.3, 1.5), h.gem, { d: 0.3, lw: 0.4 }); }
  if (acc === 'helm') {
    const p = P(); p.moveTo(26.5, 44); p.bezierCurveTo(22, 14, 61, 14, 56, 44); p.quadraticCurveTo(48, 47.5, 41, 47); p.quadraticCurveTo(32, 47.5, 26.5, 44); p.closePath(); cel(ctx, p, h.accC, { d: 1.4 });
    ctx.fillStyle = 'rgb(18,14,24)'; ctx.fillRect(31, 33.5, 22, 3.4); ctx.fillRect(40.6, 33.5, 2.6, 9);
    const gc = hx(h.eye[0]); ctx.fillStyle = css(gc); ctx.fillRect(44.5, 34.4, 3.2, 1.6); ctx.fillRect(35.5, 34.4, 2.4, 1.6);
    ctx.strokeStyle = h.accC[2]; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(41.5, 18); ctx.lineTo(41.5, 31); ctx.stroke();
    if (h.plume) { const pl = P(); pl.moveTo(40, 18); pl.bezierCurveTo(36, 8, 26, 8, 20, 16 + (q.hair || 0) * 4); pl.bezierCurveTo(27, 12, 34, 14, 43, 19); pl.closePath(); cel(ctx, pl, h.plume, { d: 1 }); }
  }
  if (acc === 'hoodup') { const p = P(); p.moveTo(24.5, 46); p.bezierCurveTo(19, 12, 64, 12, 58, 46); p.lineTo(55, 46); p.bezierCurveTo(57, 26, 27, 26, 28, 46); p.closePath(); cel(ctx, p, h.accC, { d: 1.3 }); ctx.save(); const f = P(); f.ellipse(41.5, 33, 13, 9, 0, Math.PI, 0); ctx.clip(f); ctx.fillStyle = 'rgba(10,8,20,0.45)'; ctx.fillRect(25, 22, 34, 11); ctx.restore(); }
  if (acc === 'horns') for (const [x, d] of [[33, -1], [50, 1]]) { const p = P(); p.moveTo(x - 3, 23); p.bezierCurveTo(x + d * 1, 16, x + d * 4, 12, x + d * 8, 11); p.bezierCurveTo(x + d * 6, 14, x + d * 4.5, 18, x + 3, 23.5); p.closePath(); cel(ctx, p, h.accC, { d: 0.8 }); }
  if (acc === 'crown') { const t = P(); t.moveTo(34, 20.5); t.lineTo(34, 14); t.lineTo(37.5, 17.5); t.lineTo(41.5, 11.5); t.lineTo(45.5, 17.5); t.lineTo(49, 14); t.lineTo(49, 20.5); t.quadraticCurveTo(41.5, 18.5, 34, 20.5); t.closePath(); cel(ctx, t, GOLD, { d: 0.6, lw: 0.55 }); cel(ctx, ell(41.5, 17.6, 1.2, 1.2), pal(0xff3050), { d: 0.3, lw: 0.4 }); }
  if (acc === 'bandana') { const b = P(); b.moveTo(26.5, 28); b.quadraticCurveTo(41.5, 21, 56.5, 28); b.lineTo(56.3, 31.5); b.quadraticCurveTo(41.5, 25, 26.7, 31.5); b.closePath(); cel(ctx, b, h.accC, { d: 0.6 }); const t = P(); t.moveTo(27, 29); t.quadraticCurveTo(21, 30 + (q.hair || 0) * 3, 18, 34); t.lineTo(21, 34.5); t.quadraticCurveTo(24, 32, 27.5, 31.5); t.closePath(); cel(ctx, t, h.accC, { d: 0.5 }); }
  if (acc === 'tusks') for (const x of [40.5, 47]) { const p = P(); p.moveTo(x - 0.9, 43.4); p.lineTo(x, 39.8); p.lineTo(x + 0.9, 43.4); p.closePath(); cel(ctx, p, WHITE, { d: 0.2, lw: 0.4 }); }
}
function accessory(ctx, h, q, acc) {
  if (acc === 'hat') {
    ctx.save(); ctx.translate(41, 21); ctx.rotate(-0.1 + (q.hair || 0) * 0.3);
    cel(ctx, ell(0, 0.5, 19.5, 4.6), h.accC, { d: 1 });
    const cone = P(); cone.moveTo(-11, 0); cone.bezierCurveTo(-9, -10, -6, -17, -6, -20); cone.quadraticCurveTo(-11, -22, -16, -18 + Math.sin((q.hair || 0) * 3) * 1.5); cone.quadraticCurveTo(-7, -26, -2, -20); cone.bezierCurveTo(2, -14, 8, -8, 11, 0); cone.closePath(); cel(ctx, cone, h.accC, { d: 1.4 });
    const band = P(); band.moveTo(-11, -0.5); band.quadraticCurveTo(0, -4.5, 11, -0.5); band.lineTo(10.2, -3); band.quadraticCurveTo(0, -7, -10.2, -3); band.closePath(); cel(ctx, band, GOLD, { d: 0.5, lw: 0.5 });
    star(ctx, 3, -9.5, 2.6, 1.1, GOLD); ctx.restore();
  }
  accExtra(ctx, h, q, acc);
  if (acc === 'tiara') { const t = P(); t.moveTo(33, 20.5); t.quadraticCurveTo(41.5, 15, 50, 20.5); t.lineTo(48.5, 21.5); t.lineTo(45.5, 17.6); t.lineTo(43.5, 19.2); t.lineTo(41.5, 14.2); t.lineTo(39.5, 19.2); t.lineTo(37.5, 17.6); t.lineTo(34.5, 21.5); t.closePath(); cel(ctx, t, GOLD, { d: 0.5, lw: 0.55 }); cel(ctx, ell(41.5, 18.4, 1.1, 1.1), h.gem, { d: 0.3, lw: 0.4 }); }
}

// ───────── 얼굴 ─────────
function face(ctx, h, q) {
  if (h.face === 'void' || h.face === 'skull') return monFace(ctx, h, q);
  const f = P(); f.moveTo(28.6, 33); f.bezierCurveTo(28.6, 21, 53.8, 21, 53.8, 33); f.bezierCurveTo(54, 39.5, 50, 44.4, 43.4, 44.6); f.bezierCurveTo(35.6, 44.6, 28.4, 40.4, 28.6, 33); f.closePath();
  ctx.fillStyle = SK[0]; ctx.fill(f); ctx.save(); ctx.clip(f);
  ctx.fillStyle = SK[1]; ctx.beginPath(); ctx.ellipse(41.5, 26, 14, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(242,190,172,0.6)'; ctx.beginPath(); ctx.ellipse(30, 38, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); ctx.lineWidth = LW; ctx.strokeStyle = SK[3]; ctx.stroke(f);
  if (h.mask) { const m = P(); m.moveTo(28.6, 38); m.quadraticCurveTo(41, 35.5, 53.8, 37.5); m.bezierCurveTo(53, 44, 48, 46.5, 43, 46.2); m.bezierCurveTo(35, 46, 29, 42, 28.6, 38); m.closePath(); cel(ctx, m, h.accC, { d: 0.6 }); }
  const bl = h.noBlush ? 0 : 0.32 + (q.blush || 0) * 0.45; ctx.fillStyle = `rgba(255,120,140,${bl})`; ctx.beginPath(); ctx.ellipse(49.2, 40.4, 2.7, 1.25, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(34.6, 40.4, 2, 1.1, 0, 0, Math.PI * 2); ctx.fill();
  if ((q.blush || 0) > 0.3) { ctx.strokeStyle = `rgba(230,80,100,${q.blush})`; ctx.lineWidth = 0.4; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(47.8 + k * 1.1, 41); ctx.lineTo(48.6 + k * 1.1, 39.8); ctx.stroke(); } }
  eye(ctx, h, q, 46.4, 37.2, 1); eye(ctx, h, q, 37.6, 37.2, 0.78);
  if (!h.mask) mouth(ctx, h.mon && (q.mouth || 'smile') === 'smile' ? 'frown' : q.mouth || 'smile', 43.8, 42.2);
  if (q.tear > 0.05) { ctx.fillStyle = `rgba(140,200,255,${0.85 * q.tear})`; const t = P(); t.moveTo(49.6, 39.5); t.quadraticCurveTo(51, 42.5 + q.tear * 2, 49.6, 43.5 + q.tear * 2); t.quadraticCurveTo(48.2, 42.5 + q.tear * 2, 49.6, 39.5); ctx.fill(t); }
}
function monFace(ctx, h, q) {
  const f = P(); f.moveTo(28.6, 33); f.bezierCurveTo(28.6, 21, 53.8, 21, 53.8, 33); f.bezierCurveTo(54, 39.5, 50, 44.4, 43.4, 44.6); f.bezierCurveTo(35.6, 44.6, 28.4, 40.4, 28.6, 33); f.closePath();
  cel(ctx, f, SK, { d: 1.2 }); const gc = hx(h.eye[0]); const shut = q.eyes === 'closed' || q.eyes === 'wince';
  if (h.face === 'skull') {
    for (const [x, w] of [[46.6, 3.4], [36.8, 2.6]]) { ctx.fillStyle = 'rgb(30,20,30)'; ctx.beginPath(); ctx.ellipse(x, 35.6, w, 3.6, 0, 0, Math.PI * 2); ctx.fill(); if (!shut) { ctx.fillStyle = css(gc); ctx.beginPath(); ctx.ellipse(x + 0.4, 35.8, w * 0.38, 1.3, 0, 0, Math.PI * 2); ctx.fill(); } }
    ctx.fillStyle = 'rgb(40,28,36)'; ctx.beginPath(); ctx.moveTo(42.4, 39.2); ctx.lineTo(43.8, 41.4); ctx.lineTo(41.2, 41.4); ctx.fill();
    ctx.strokeStyle = 'rgb(60,44,50)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(38, 43.2); ctx.lineTo(50, 43.2); for (let k = 0; k < 6; k++) { ctx.moveTo(39 + k * 2, 42.2); ctx.lineTo(39 + k * 2, 44.4); } ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(6,4,14,0.92)'; ctx.fill(f);
    if (!shut) for (const [x, w] of [[46.8, 2.6], [37.4, 2]]) { ctx.fillStyle = css(mix(gc, [255, 255, 255], 0.5)); ctx.beginPath(); ctx.ellipse(x, 36, w, 1.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = css(gc); ctx.beginPath(); ctx.ellipse(x, 36.3, w * 0.7, 0.9, 0, 0, Math.PI * 2); ctx.fill(); }
  }
}
function eye(ctx, h, q, cx, cy, w) { ctx.save(); ctx.translate(cx, cy + 0.6); ctx.scale(1.0, 1.12); ctx.translate(-cx, -cy); eye0(ctx, h, q, cx, cy, w); ctx.restore(); }
function eye0(ctx, h, q, cx, cy, w) {
  const ex = q.eyes || 'open'; const dark = 'rgb(58,30,46)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (h.eyeGlow && ex !== 'closed' && ex !== 'wince' && ex !== 'dizzy') { const gc = hx(h.eye[0]); const p = P(); p.moveTo(cx - 3 * w, cy + 0.6); p.quadraticCurveTo(cx, cy - 3.4, cx + 3.2 * w, cy - 1.2); p.quadraticCurveTo(cx + 0.4 * w, cy + 2.6, cx - 3 * w, cy + 0.6); p.closePath(); ctx.fillStyle = 'rgb(30,14,20)'; ctx.fill(p); ctx.fillStyle = css(gc); ctx.beginPath(); ctx.ellipse(cx + 0.4 * w, cy - 0.2, 1.3 * w, 1.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgb(255,250,220)'; ctx.fillRect(cx + 0.1 * w, cy - 0.9, 0.7, 0.7); ctx.strokeStyle = dark; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(cx - 3.2 * w, cy - 2.6 + (w === 1 ? 0 : 1.2)); ctx.lineTo(cx + 3 * w, cy - 4.6 + (w === 1 ? 1.4 : 0)); ctx.stroke(); return; }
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
  if (lid) { ctx.fillStyle = SK[0]; ctx.fillRect(cx - 4 * w, cy - ry - 1, 8 * w, ry * 2 * lid + 0.6); }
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
  const L = limb(ctx, sx, sy, a1, a2, 7.4, 7.2, 2.35, 1.95, tint(h.thigh), tint(h.shin));
  if (h.stripes) { ctx.save(); ctx.clip(capsule(L.ex, L.ey, L.hx, L.hy, 1.85, 1.75)); ctx.strokeStyle = 'rgba(240,240,255,0.85)'; ctx.lineWidth = 0.9; for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.22; const x = L.ex + (L.hx - L.ex) * t, y = L.ey + (L.hy - L.ey) * t; ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y); ctx.stroke(); } ctx.restore(); }
  const fa = (a1 + a2) * 0.35; const b = P(); b.moveTo(L.hx - 2.2, L.hy - 2.6); b.lineTo(L.hx + 2, L.hy - 2.6); b.quadraticCurveTo(L.hx + 4.6, L.hy - 0.6, L.hx + 4.4, L.hy + 1.6); b.lineTo(L.hx - 2.4, L.hy + 1.8); b.closePath();
  ctx.save(); ctx.translate(L.hx, L.hy); ctx.rotate(-fa); ctx.translate(-L.hx, -L.hy); cel(ctx, b, tint(h.boot), { d: 0.7 }); ctx.restore();
}
function arm(ctx, h, side, a1, a2, back) {
  const sx = side > 0 ? 45.6 : 34.8, sy = 51.2; const tint = back ? darker : (c) => c;
  const L = limb(ctx, sx, sy, a1, a2, 5.4, 5, 1.7, h.wide ? 2.4 : 1.45, tint(h.sleeve), tint(h.wide ? h.sleeve : h.glove));
  if (h.wide) { const [dx, dy] = dir(L.fa); cel(ctx, ell(L.hx - dx * 0.8, L.hy - dy * 0.8, 2.6, 1.2, Math.atan2(dy, dx) + Math.PI / 2), tint(WHITE), { d: 0.4, lw: 0.5 }); }
  cel(ctx, ell(L.hx, L.hy, 1.75, 1.75), tint(h.wide ? SK : h.glove), { d: 0.5, lw: 0.6 });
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
  if (!h.mon && !h.shorts) { ctx.save(); ctx.fillStyle = 'rgb(250,246,252)'; ctx.strokeStyle = 'rgba(120,110,140,0.9)'; ctx.lineWidth = 0.4; const fy = (h.longSkirt ? 69 : 66.5); const fl = h.longSkirt ? 7 : 6.5; const x0 = 35 - fl - 0.5, x1 = 45 + fl + 0.5; ctx.beginPath(); ctx.moveTo(x0, fy - 1.2); for (let x = x0; x <= x1; x += 2.2) { ctx.quadraticCurveTo(x + 1.1, fy + 1.6, x + 2.2, fy - 0.2); } ctx.lineTo(x1, fy - 1.6); ctx.lineTo(x0, fy - 1.6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if (!h.mon && h.bow) { const bc = h.bow; for (const d of [-1, 1]) { const w = P(); w.moveTo(40.3, 50.2); w.quadraticCurveTo(40.3 + d * 3.5, 47.6, 40.3 + d * 3.6, 50.4); w.quadraticCurveTo(40.3 + d * 3.4, 52.6, 40.3, 50.6); w.closePath(); cel(ctx, w, bc, { d: 0.4, lw: 0.45 }); } for (const d of [-1, 1]) { const tl = P(); tl.moveTo(40.1, 50.6); tl.lineTo(40.1 + d * 1.8, 54.2); tl.lineTo(40.1 + d * 0.4, 54); tl.closePath(); cel(ctx, tl, bc, { d: 0.3, lw: 0.4 }); } cel(ctx, ell(40.3, 50.5, 1, 1), bc, { d: 0.2, lw: 0.4 }); }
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
    const cr = P(); cr.moveTo(24.5, 0); cr.lineTo(27.5, -2.6); cr.lineTo(30.5, 0); cr.lineTo(27.5, 3.2); cr.closePath(); cel(ctx, cr, pal(h.crystal || 0x70e8ff, { light: 0.6 }), { d: 0.6, lw: 0.5 });
  }
  const WOOD = pal(0x8a5e38);
  if (!back && h.weapon === 'axe') { cel(ctx, capsule(-4, 0, 20, 0, 0.9, 0.9), WOOD, { d: 0.4, lw: 0.5 }); const b = P(); b.moveTo(14, -0.8); b.quadraticCurveTo(15, -6, 21, -8); b.quadraticCurveTo(23.5, -1, 21, 6); b.quadraticCurveTo(15, 4.5, 14, 0.8); b.closePath(); cel(ctx, b, IRON, { d: 0.8, lw: 0.55 }); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(21.4, -6.6); ctx.quadraticCurveTo(23, -1, 20.8, 4.6); ctx.stroke(); }
  if (!back && h.weapon === 'spear') { cel(ctx, capsule(-10, 0, 24, 0, 0.75, 0.75), WOOD, { d: 0.3, lw: 0.5 }); const b = P(); b.moveTo(23, -1.8); b.lineTo(31, 0); b.lineTo(23, 1.8); b.closePath(); cel(ctx, b, IRON, { d: 0.4, lw: 0.5 }); cel(ctx, ell(22.4, 0, 1, 1.6), pal(0xc04030), { d: 0.2, lw: 0.4 }); }
  if (!back && h.weapon === 'club') { const b = P(); b.moveTo(-3, -1); b.lineTo(10, -2.4); b.quadraticCurveTo(19, -4.2, 19.5, 0); b.quadraticCurveTo(19, 4.2, 10, 2.4); b.lineTo(-3, 1); b.closePath(); cel(ctx, b, WOOD, { d: 0.9, lw: 0.55 }); for (const [x, y] of [[13, -3], [16, 2.6], [17.5, -1.8]]) cel(ctx, ell(x, y, 0.8, 0.8), IRON, { d: 0.2, lw: 0.3 }); }
  if (!back && h.weapon === 'scythe') { cel(ctx, capsule(-10, 0, 25, 0, 0.8, 0.8), pal(0x4a3a40), { d: 0.3, lw: 0.5 }); const b = P(); b.moveTo(24, -0.5); b.bezierCurveTo(22, -12, 10, -16, 0, -13); b.bezierCurveTo(10, -12.5, 18, -9, 22, 1); b.closePath(); cel(ctx, b, pal(0xc0c4d4, { light: 0.6 }), { d: 0.6, lw: 0.55 }); }
  if (h.weapon === 'claws') for (let k = -1; k <= 1; k++) { const c = P(); c.moveTo(0.5, k * 1.2 - 0.4); c.lineTo(5.5, k * 1.8); c.lineTo(0.5, k * 1.2 + 0.4); c.closePath(); cel(ctx, c, pal(0xe8e0c8), { d: 0.2, lw: 0.35 }); }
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
    if (f === 'slash' || f === 'slash2' || f === 'spin' || f === 'slash_fade') {
      // 칼 궤적: 바깥은 흰색, 안쪽 꼬리는 하늘색인 두꺼운 초승달. _fade는 다음 프레임에 흩어지는 잔상
      const two = f === 'slash2'; const a0 = two ? -2.4 : f === 'spin' ? -3.1 : -1.5, a1 = two ? 0.9 : f === 'spin' ? 3.1 : 1.45; const r = f === 'spin' ? 24 : 27;
      const fade = f === 'slash_fade';
      const band = (rr, th, col, broken) => { const N = 28; const pts = []; for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N; const w = th * Math.pow(Math.sin(Math.PI * Math.min(1, i / N * 1.15)), 0.7); pts.push([a, rr, rr - w]); }
        ctx.fillStyle = col; if (!broken) { ctx.beginPath(); pts.forEach(([a, o], k) => { const x = Math.cos(a) * o, y = Math.sin(a) * o; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); for (let k = pts.length - 1; k >= 0; k--) { const [a, , n] = pts[k]; ctx.lineTo(Math.cos(a) * n, Math.sin(a) * n); } ctx.closePath(); ctx.fill(); }
        else for (let k = 0; k < N; k += 4) { const [a, o, n] = pts[k], [b] = pts[Math.min(N, k + 2)]; ctx.beginPath(); ctx.moveTo(Math.cos(a) * o, Math.sin(a) * o); ctx.lineTo(Math.cos(b) * o, Math.sin(b) * o); ctx.lineTo(Math.cos(b) * (n + (o - n) * 0.5), Math.sin(b) * (n + (o - n) * 0.5)); ctx.closePath(); ctx.fill(); } };
      ctx.translate(45, 50);
      if (!fade) { band(r, 10, 'rgb(150,186,236)', false); band(r, 5.5, 'rgb(226,236,255)', false); band(r + 1.2, 2.2, 'rgb(255,255,255)', false); }
      else { band(r + 2, 6, 'rgb(170,196,236)', true); band(r + 6, 3, 'rgb(220,230,250)', true); }
    }
    if (f === 'hitspark') { ctx.translate(52, 46); ctx.fillStyle = 'rgb(255,255,255)'; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.3; const L2 = k % 2 ? 7 : 12; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.12) * 2, Math.sin(a - 0.12) * 2); ctx.lineTo(Math.cos(a) * L2, Math.sin(a) * L2); ctx.lineTo(Math.cos(a + 0.12) * 2, Math.sin(a + 0.12) * 2); ctx.fill(); } ctx.fillStyle = 'rgb(255,236,150)'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill(); ctx.translate(-52, -46); }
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
const HEAD = 0.9;
const LONG = new Set(['staff', 'greatsword', 'axe', 'spear', 'scythe', 'club']);
export function drawSD(ctx, cls, q, tt = 0) {
  const h = HEROES[cls] || HEROES.warrior; SK = h.skin || SKIN; ctx.save(); ctx.scale(SD_RES, SD_RES); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.save(); { const b = h.build || (h.bulky ? [1.12, 1.06, 1] : null); if (b) { ctx.translate(40, 77); ctx.scale(b[0], b[1]); ctx.translate(-40, -77); } } ctx.translate(0, -1.6);
  ctx.translate(40 + (q.x || 0), 77 + (q.y || 0)); ctx.rotate(q.lean || 0); ctx.scale(1 + (q.sq || 0), 1 - (q.sq || 0)); ctx.translate(-40, -77);
  // 머리는 목 기준으로 0.84배: 얼굴이 몸에 비해 너무 크지 않게 (2026-12-30 비율 조정)
  const hd = () => { ctx.save(); ctx.translate(40.6 + (q.hx || 0), 51.4 + (q.hy || 0)); ctx.rotate(q.ht || 0); { const hs = HEAD * (h.build ? h.build[2] / Math.sqrt(h.build[0] * h.build[1]) * 1.0 : 1); ctx.scale(hs, hs); } ctx.translate(-40.6, -48); };
  hd(); if (!h.bald) hairBack(ctx, h, q); accessoryBack(ctx, h, q); ctx.restore();
  scarfTail(ctx, h, q);
  const Lb = arm(ctx, h, -1, q.ab1, q.ab2, true);
  const shieldFront = h.weapon === 'mace' && q.ab1 > 1.0;
  if (!shieldFront) weapon(ctx, h, Lb, q, true);
  if (!h.ghost) leg(ctx, h, -1, q.lb1, q.lb2, true);
  ctx.save(); ctx.translate(40.3, 0); ctx.scale(1.16, 1); ctx.translate(-40.3, 0); torso(ctx, h, q); ctx.restore();
  if (!h.ghost) leg(ctx, h, 1, q.lf1, q.lf2, false);
  if (shieldFront) weapon(ctx, h, Lb, q, true);
  cel(ctx, capsule(40.4, 45, 40.4, 49.6, 1.7, 1.7), SK, { d: 0.6 });
  hd(); ctx.save(); ctx.translate(41.5, 39); ctx.scale(0.92, 0.94); ctx.translate(-41.5, -39); face(ctx, h, q); ctx.restore(); if (!h.bald) hairFront(ctx, h, q); accessory(ctx, h, q, h.acc); if (h.acc2) accessory(ctx, h, q, h.acc2); ctx.restore();
  // 긴 무기(대검·지팡이)는 손 뒤로, 짧은 무기는 손 앞으로
  let Lf;
  if (LONG.has(h.weapon)) { weapon(ctx, h, limbEnd(45.6, 51.2, q.af1, q.af2, 5.4, 5), q, false); Lf = arm(ctx, h, 1, q.af1, q.af2, false); }
  else { Lf = arm(ctx, h, 1, q.af1, q.af2, false); weapon(ctx, h, Lf, q, false); }
  heldItem(ctx, Lf, q.item);
  ctx.restore();
  ctx.save(); ctx.translate(q.x || 0, q.y || 0); fxDraw(ctx, h, q, Lf, tt); ctx.restore();
  ctx.restore();
}

// ───────── 직업별 기본 자세 ─────────
const BASE = { x: 0, y: 0, sq: 0, lean: 0, hx: 0, hy: 0, ht: 0, lf1: 0.06, lf2: 0, lb1: -0.06, lb2: 0, wa: 0, ws: 1, wv: 1, blush: 0, sweat: 0, tear: 0, hair: 0, dis: 0, alpha: 1, eyes: 'open', mouth: 'smile', fx: [], item: null, tint: null };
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
  hurt_light: { dur: 0.3, keys: K([0, {}], [0.25, { x: -1.2, lean: -0.1, ht: -0.12, eyes: 'wince', mouth: 'pain', tint: [255, 255, 255, 0.45], fx: ['hitspark'], hair: -0.1 }], [1, {}]) },
  hurt_mid: { dur: 0.45, keys: K([0, {}], [0.18, { x: -3.5, lean: -0.22, ht: -0.25, hy: -1, eyes: 'wince', mouth: 'open', tint: [255, 255, 255, 0.6], '+ab1': 0.8, '+af1': -0.3, hair: -0.3, fx: ['hitspark', 'sweatdrop'] }], [0.55, { x: -2, lean: -0.08, ht: 0.05, eyes: 'wince', mouth: 'pain', tint: RED(0.15), fx: ['sweatdrop'] }], [1, {}]) },
  hurt_heavy: { dur: 0.7, keys: K([0, {}], [0.12, { x: -7, y: -3, lean: -0.5, ht: -0.4, hy: -1.5, eyes: 'wince', mouth: 'shout', tint: [255, 255, 255, 0.75], fx: ['hitspark'], '+ab1': 1.6, '+af1': -0.9, lf1: 0.6, lf2: 0.4, lb1: -0.2, lb2: 0.6, hair: -0.5, tear: 0.5 }], [0.4, { x: -5, y: 1.5, lean: -0.15, sq: 0.12, ht: 0.2, eyes: 'dizzy', mouth: 'pain', tint: RED(0.18), lf1: 0.5, lf2: 0.6, lb1: -0.4, lb2: 0.6, fx: ['stars'], tear: 0.5 }], [0.75, { x: -2, y: 0.5, eyes: 'wince', mouth: 'pain', fx: ['stars'] }], [1, {}]) },
  knockdown: { dur: 0.6, keys: K([0, {}], [0.3, { x: -4, y: -2, lean: -0.7, eyes: 'wince', mouth: 'shout', '+ab1': 1.5, hair: -0.4 }], [1, { x: -6, y: 3, lean: -1.35, sq: 0.05, eyes: 'dizzy', mouth: 'pain', '+ab1': 0.6, lf1: 1.3, lf2: 0.2, lb1: 0.9, lb2: 0.6, fx: ['stars'] }]) },
  get_up: { dur: 0.6, keys: K([0, { x: -6, y: 3, lean: -1.35, eyes: 'dizzy', mouth: 'pain', lf1: 1.3, lf2: 0.2, lb1: 0.9, lb2: 0.6 }], [0.5, { x: -3, y: 4, lean: 0.2, sq: 0.1, lf1: 0.9, lf2: 1.4, lb1: -0.3, lb2: 1.4, eyes: 'wince', mouth: 'grit' }], [1, {}]) },
  death: { dur: 1.8, keys: K([0, {}], [0.1, { x: -3, y: -2, lean: -0.35, ht: -0.3, eyes: 'wince', mouth: 'shout', tint: [255, 255, 255, 0.9], fx: ['hitspark'], hair: -0.4 }], [0.3, { x: -5, y: 4, lean: -0.6, lf1: 1, lf2: 1.6, lb1: -0.2, lb2: 1.5, ht: -0.2, eyes: 'closed', mouth: 'pain', '+af1': -0.8, '+ab1': 0.6, wa: 1.6, hair: 0.3 }], [0.5, { x: 15, y: -3, lean: -1.3, lf1: 1.2, lf2: 0.6, lb1: 0.9, lb2: 0.4, ht: -0.2, eyes: 'closed', mouth: 'flat', '+af1': -0.4, wa: 2.4 }], [0.62, { x: 16, y: -3, lean: -1.32, lf1: 1.2, lf2: 0.6, lb1: 0.9, lb2: 0.4, ht: -0.2, eyes: 'closed', mouth: 'flat', '+af1': -0.4, wa: 2.4, dis: 0 }], [1, { x: 16, y: -3, lean: -1.32, lf1: 1.2, lf2: 0.6, lb1: 0.9, lb2: 0.4, ht: -0.2, eyes: 'closed', mouth: 'flat', '+af1': -0.4, wa: 2.4, dis: 1 }]) },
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
// 칼질 다음 키에는 궤적이 흩어지는 잔상을 남긴다
for (const set of [COMMON, ...Object.values(CLASS)]) for (const c of Object.values(set)) { const ks = c.keys || []; for (let i = 0; i < ks.length - 1; i++) { const fx = ks[i][1].fx || []; if (fx.some((f) => f === 'slash' || f === 'slash2' || f === 'spin') && !ks[i + 1][1].fx) ks[i + 1][1] = { ...ks[i + 1][1], fx: ['slash_fade'] }; } }
export const CLIP_NAMES = [...Object.keys(COMMON), 'atk1', 'atk2', 'atk_heavy', 'atk_aoe', 'atk_throw', 'atk_special'];
function getClip(cls, name) { cls = poseCls(cls); return CLASS[cls]?.[name] || COMMON[name] || COMMON.idle; }
export function clipInfo(name, cls = 'warrior') { const c = getClip(cls, name); return { dur: c.dur, loop: !!c.loop }; }

function resolve(cls, k) {
  cls = poseCls(cls); const q = { ...BASE, ...(REST[cls] || REST.warrior) }; if (k.G) Object.assign(q, GUARD[cls]);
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
// 픽셀아트로 굽기 (?pixel=0 이면 예전 매끈한 그림)
const PIXEL = typeof location === 'undefined' || new URLSearchParams(location.search).get('pixel') !== '0';
// 쓰러진 뒤 몸이 빛 조각으로 흩어져 위로 날아간다
function dissolve(cv, d) {
  const c = cv.getContext('2d'); const W = cv.width, H = cv.height; const K = W / 80, B = Math.max(2, Math.round(K * 1.5)); const src = c.getImageData(0, 0, W, H); const s = src.data; const o = new Uint8ClampedArray(s.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; if (!s[k + 3]) continue;
    const h = ((((x / B | 0) * 73856093) ^ ((y / B | 0) * 19349663)) >>> 0) % 1000 / 1000; const start = (1 - (y / H)) * 0.35 + h * 0.45; const u = (d - start) / 0.3;
    if (u <= 0) { o.set(s.subarray(k, k + 4), k); continue; } if (u >= 1) continue;
    // 두 칸씩 덩어리로 움직여 반짝이 가루처럼 보이지 않게
    const nx = x + Math.round(Math.sin(h * 40) * u * 6 * K), ny = y - Math.round(u * u * 26 * K); if (nx < 0 || ny < 0 || nx >= W) continue;
    const t = (ny * W + nx) * 4; const m = Math.min(1, u * 1.6); o[t] = s[k] + (190 - s[k]) * m; o[t + 1] = s[k + 1] + (225 - s[k + 1]) * m; o[t + 2] = s[k + 2] + (255 - s[k + 2]) * m; o[t + 3] = 255 * (1 - u * u); }
  c.putImageData(new ImageData(o, W, H), 0, 0);
}
// 유령: 아래로 갈수록 투명해진다
function ghostFade(cv) { const c = cv.getContext('2d'); const d = c.getImageData(0, 0, cv.width, cv.height); const H = cv.height; for (let y = 0; y < H; y++) { const a = Math.max(0, Math.min(1, (H * 0.97 - y) / (H * 0.22))); for (let x = 0; x < cv.width; x++) { const k = (y * cv.width + x) * 4; d.data[k + 3] *= ((x + y) & 1) && a < 0.6 ? 0 : Math.max(a, 0.0) > 0.3 ? 1 : 0; } } c.putImageData(d, 0, 0); }
// 프레임 수를 적게: 동작마다 몇 장만 그려 딱딱 끊어지는 도트 게임 느낌으로 (?fps=12 로 예전처럼 부드럽게)
const FPS_OVERRIDE = typeof location !== 'undefined' ? +new URLSearchParams(location.search).get('fps') || 0 : 0;
function clipFps(name, clip) {
  if (FPS_OVERRIDE) return FPS_OVERRIDE;
  if (clip.fps) return clip.fps;
  if (name.startsWith('walk')) return 8;              // 걷기 4장
  if (name === 'death') return 6;                      // 쓰러짐은 천천히, 흩어지는 부분만 장수가 늘어남
  if (clip.loop) return name === 'idle' || name === 'idle_look' || name === 'sleep' || name === 'rest' ? 2.5 : 4; // 숨쉬기 2~4장
  return 9;                                            // 공격·피격 등 3~6장
}
export function sdFrame(cls, name, t, size = U) {
  const clip = getClip(cls, name); const F = clipFps(name, clip); const n = Math.max(1, Math.round(clip.dur * F)); let fi = Math.floor(t * F);
  fi = clip.loop ? ((fi % n) + n) % n : Math.max(0, Math.min(n, fi));
  const key = `${cls}|${name}|${fi}|${size}`; if (cache.has(key)) return cache.get(key);
  const q = poseAt(cls, clip, clip.loop ? fi / n : Math.min(1, fi / n));
  const W = size * SD_RES; const out = document.createElement('canvas'); out.width = W; out.height = W;
  if (!layer || layer.width !== W) { layer = document.createElement('canvas'); layer.width = W; layer.height = W; }
  const lc = layer.getContext('2d'); lc.clearRect(0, 0, W, W); lc.save(); lc.scale(size / U, size / U); drawSD(lc, cls, q, fi / F); lc.restore();
  if (q.tint && q.tint[3] > 0.01) { lc.save(); lc.globalCompositeOperation = 'source-atop'; lc.fillStyle = `rgba(${q.tint[0]},${q.tint[1]},${q.tint[2]},${q.tint[3]})`; lc.fillRect(0, 0, W, W); lc.restore(); }
  const px = PIXEL ? pixelize(layer, PX_N, { rim: 0.18 }) : layer;
  if (HEROES[cls]?.ghost && PIXEL) ghostFade(px);
  if (PIXEL) { out.width = px.width; out.height = px.height; }
  if (PIXEL && q.dis > 0.001) dissolve(px, q.dis);
  const oc = out.getContext('2d'); oc.globalAlpha = q.alpha ?? 1; oc.drawImage(px, 0, 0);
  cache.set(key, out); return out;
}
export function sdLegacy(cls) {
  const frames = {}; const mk = (name, k, cnt) => { const d = clipInfo(name, cls).dur; for (let i = 0; i < cnt; i++) frames[k + i] = sdFrame(cls, name, d * i / cnt); };
  mk('idle', 'idle', 4); mk('walk', 'walk', 8); mk('atk1', 'atk', 4); frames.hurt0 = sdFrame(cls, 'hurt_mid', 0.1); frames.hurt1 = sdFrame(cls, 'hurt_mid', 0.25); frames.hurt = frames.hurt0;
  return { size: U, res: PIXEL ? SD_RES / PX_N : SD_RES, frames };
}
