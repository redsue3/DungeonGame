// 새 도트 그래픽 (기본). 주인공은 32×36 도트를 한 칸씩 찍은 시트, 바닥·벽은 계층별 26×26 도트.
// ?art=illust 는 일러스트, ?art=pixel 은 예전 픽셀.
import { TileArt } from './tiles.js';
import { PropArt } from './props.js';
const ART = typeof location !== 'undefined' ? (new URLSearchParams(location.search).get('art') || 'dot') : 'pixel';
export const DOT_ON = ART === 'dot';
import { Rig, idlePose } from './rig.js';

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
  // 방 이야기 소품: 계층별 5종 (tools/dot/tiles.py PROPS)
  const baseDeco = PropArt.deco;
  PropArt.deco = (pal, kind) => {
    const key = 'deco:' + pal + ':' + kind; let c = tileMemo.get(key); if (c) return c;
    const im = sheet('tiles/' + pal + '_props'); if (!im) return baseDeco(pal, kind);
    c = document.createElement('canvas'); c.width = c.height = TP * 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(im, (kind - 1) * TP, 0, TP, TP, 0, 0, TP * 2, TP * 2); tileMemo.set(key, c); return c;
  };
}

// ── 적: 7칸 시트 (idle0 idle1 atk0 atk1 atk2 hurt dead), 칸 크기 = 시트 높이 × (너비/7) ──
const MON = new Set(['rat', 'slime', 'golden_slime', 'giant_slime', 'bat_swarm', 'swamp_viper', 'thief', 'goblin_scout', 'goblin_slinger', 'orc_grunt', 'orc',
  'bandit_raider', 'goblin_chief', 'orc_warchief', 'skeleton', 'wraith', 'poison_spider', 'ghoul', 'skeleton_knight', 'necromancer', 'cursed_warrior', 'shadow_witch',
  'fallen_knight', 'bone_golem', 'death_knight', 'witch_queen', 'gold_golem', 'mimic', 'vault_warden', 'ash_wraith', 'vault_hoarder', 'demon_lord']);
export function dotMon(type) { return DOT_ON && MON.has(type) ? sheet('mon/' + type) : null; }
export function drawDotMon(ctx, im, bx, by, m) {
  const n = m.name || 'idle', u = Math.max(0, Math.min(1, m.u || 0)), t = m.t || 0, d = m.dir || 1;
  let i = 0, ox = 0, flash = 0, alpha = 1;
  if (n === 'death') { i = u < 0.3 ? 5 : 6; flash = u < 0.1 ? 1 : 0; alpha = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1; }
  else if (n.startsWith('hurt')) { i = 5; ox = -d * (n === 'hurt_heavy' ? 3 : n === 'hurt_light' ? 1 : 2) * (u < 0.5 ? 1 : 0); flash = u < 0.18 ? 1 : 0; }
  else if (n.startsWith('atk') || n === 'cast') { i = u < 0.35 ? 2 : u < 0.62 ? 3 : 4; ox = i === 3 ? d * 4 : i === 2 ? -d : 0; }
  else if (n === 'walk') i = Math.floor(t * 6) % 2;
  else i = Math.floor(t * 2.2) % 2;
  const cw = im.naturalWidth / 7, ch = im.naturalHeight;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(bx) + ox * SC, Math.round(by)); if (m.flip) ctx.scale(-1, 1);
  if (flash) ctx.filter = 'brightness(3) saturate(0)';
  ctx.drawImage(im, i * cw, 0, cw, ch, -cw / 2 * SC, -ch * SC, cw * SC, ch * SC);
  ctx.restore();
}

// ── 카드 그림: 58×28 장면 34종 (tools/dot/cards.py 순서) ──
const SCENES = ['slash', 'pierce', 'shield', 'dash', 'slam', 'fire', 'frost', 'bolt', 'poison', 'trap', 'holy', 'heal', 'str', 'knives', 'arrows',
  'bomb', 'root', 'eye', 'blink', 'curse', 'gold', 'whirl', 'soul', 'blood', 'time', 'stun', 'thorns', 'shout', 'bone', 'crown', 'feather', 'scythe', 'key', 'slime'];
const BY_ID = { w_charge: 'dash', w_rush: 'dash', w_stride: 'dash', w_breach: 'dash', w_slam: 'slam', w_quake: 'slam', w_inertia: 'dash', w_hold: 'shield', w_shieldbash: 'shield',
  w_bulwark: 'shield', w_iron: 'shield', w_taunt: 'shout', w_bloodlust: 'blood', w_scar: 'blood', w_rampage: 'blood', w_execute: 'scythe', w_laststand: 'blood',
  r_dagger: 'knives', r_ricochet: 'knives', r_roll: 'dash', r_shadow: 'blink', r_vanish: 'blink', r_mark: 'eye', r_backstab: 'knives', r_assassin: 'scythe', r_spike: 'trap', r_gas: 'trap',
  r_snare: 'root', r_lure: 'shout', r_detonate: 'bomb', r_smoke: 'bomb', r_preparation: 'eye', r_combo: 'knives',
  m_bolt: 'blink', m_ward: 'shield', m_meteor: 'fire', m_nova: 'fire', m_freeze: 'frost', m_shatter: 'frost', m_blizzard: 'frost', m_icearmor: 'frost', m_coldsnap: 'frost',
  m_snipe: 'pierce', m_blink: 'blink', m_lightning: 'bolt', m_chain: 'bolt', m_focus: 'eye', m_arcane: 'eye', m_repel: 'whirl', m_spark: 'fire',
  p_hammer: 'slam', p_pillar: 'holy', p_beckon: 'holy', p_aegis: 'shield', p_retribution: 'thorns', p_penance: 'blood', p_vow: 'crown', p_judgement: 'bolt',
  c_pierce: 'pierce', c_counter: 'thorns', c_breath: 'heal', c_focus: 'eye', c_secondwind: 'heal', c_kick: 'stun', c_stepback: 'dash', c_bolas: 'root', c_sweep: 'whirl',
  c_javelin: 'pierce', c_bomb: 'bomb', c_sunder: 'slam', c_hamstring: 'blood', c_hook: 'root', c_sprint: 'dash',
  t1_double: 'slash', t1_acid: 'poison', t1_power: 'str', t1_sludge: 'poison', t2_whirl: 'whirl', t2_poison: 'knives', t2_flame: 'fire', t2_warcry: 'shout', t2_volley: 'arrows',
  t3_soul: 'soul', t3_plague: 'poison', t3_pact: 'curse', t3_divine: 'shield', t3_flash: 'holy', t4_drain: 'soul', t4_chaos: 'fire', t4_perfect: 'shield', t4_rewind: 'time',
  t4_shadowbolt: 'blink', t5_storm: 'bolt', t5_bless: 'holy', t5_timestop: 'time', t5_goldwall: 'gold',
  x_goldburst: 'gold', x_warlord: 'shout', x_bonearmor: 'bone', x_hexbreak: 'holy', x_vaultkey: 'key', x_phoenix: 'feather', x_reaper: 'scythe', x_slimecore: 'slime', x_crown: 'crown', x_lich: 'soul' };
export function cardScene(id, card) {
  if (BY_ID[id]) return BY_ID[id]; const f = card.fx || {};
  if (card.type === 'curse') return 'curse';
  if (f.burn) return 'fire'; if (f.freeze || f.frozenX) return 'frost'; if (f.poison || f.venom) return 'poison'; if (f.trap) return 'trap';
  if (f.heal) return 'heal'; if (f.holy || f.sanctify) return 'holy'; if (f.root) return 'root'; if (f.stun || f.stunAll) return 'stun'; if (f.thorns) return 'thorns';
  if (card.type === 'def' || f.block) return 'shield'; if (f.dash || f.blink || f.retreat) return 'dash'; if (f.str) return 'str'; if (f.draw || f.charge) return 'eye';
  if ((card.range || 1) > 1 || card.target === 'dir') return 'arrows'; return 'slash';
}
export function drawCardScene(ctx, id, card, x, y, w, h) {
  if (!DOT_ON) return false; const im = sheet('cards'); if (!im) return false;
  const i = SCENES.indexOf(cardScene(id, card)); if (i < 0) return false;
  // 칸 가장자리(빈 테두리)는 잘라도 되니, 정수 배율을 키울 수 있으면 가운데만 잘라 크게
  const k = Math.max(1, Math.floor(Math.min(w / 50, h / 26))); const sw = Math.min(58, Math.floor(w / k)), sh = Math.min(28, Math.floor(h / k));
  const sx = i * 58 + Math.floor((58 - sw) / 2), sy = Math.floor((28 - sh) / 2), dw = sw * k, dh = sh * k;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, sx, sy, sw, sh, Math.round(x + (w - dw) / 2), Math.round(y + (h - dh) / 2), dw, dh); ctx.restore(); return true;
}

// ── 증서 카드 틀: 곳간 장부에서 찢은 양피지. 도트 1칸 = 화면 2px 로 그려 키운다 ──
const frameMemo = new Map();
const PAPER = { base: [200, 180, 138], shade: [168, 146, 106], light: [220, 202, 160], edge: [92, 70, 48], stain: [182, 160, 118] };
const CURSE_P = { base: [74, 58, 86], shade: [56, 42, 66], light: [96, 78, 110], edge: [30, 20, 38], stain: [64, 50, 76] };
const BAND = { atk: [[138, 52, 46], [96, 32, 30], [168, 78, 66]], def: [[52, 84, 132], [34, 56, 92], [78, 114, 164]], skill: [[58, 106, 70], [38, 74, 48], [84, 136, 94]], curse: [[40, 26, 50], [24, 14, 32], [64, 44, 78]] };
export function cardFrame(type, rarity, w, h, key = 0) {
  const W = Math.floor(w / 2), H = Math.floor(h / 2), k = `${type}:${rarity}:${W}:${H}:${key}`;
  let c = frameMemo.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const id = g.createImageData(W, H), D = id.data;
  let s = (W * 131 + H * 7 + key * 977) >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const P = type === 'curse' ? CURSE_P : PAPER, B = BAND[type] || BAND.skill;
  // 찢긴 가장자리: 세 줄마다 0~1칸 안쪽으로
  const inL = [], inR = []; for (let y = 0; y < H; y += 3) { const a = rnd() < 0.35 ? 1 : 0, b = rnd() < 0.35 ? 1 : 0; for (let j = 0; j < 3; j++) { inL[y + j] = a; inR[y + j] = b; } }
  const inB = []; for (let x = 0; x < W; x += 2) { const a = rnd() < 0.5 ? 1 : 0; inB[x] = inB[x + 1] = a; }
  const inside = (x, y) => x >= inL[y] && x < W - inR[y] && y >= 0 && y < H - inB[x];
  const put = (x, y, col, a = 255) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = a; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    put(x, y, edge ? P.edge : (!inside(x, y + 2) || !inside(x + 2, y)) ? P.shade : (!inside(x - 2, y) || !inside(x, y - 2)) ? P.light : P.base);
  }
  // 얼룩 (2~3칸 덩어리)
  for (let n = 0; n < 5; n++) { const x = 3 + Math.floor(rnd() * (W - 8)), y = 44 + Math.floor(rnd() * Math.max(1, H - 52)); put(x, y, P.stain); put(x + 1, y, P.stain); if (rnd() < 0.6) put(x, y + 1, P.stain); }
  // 위쪽 종류 띠
  for (let y = 2; y <= 11; y++) for (let x = 2; x < W - 2; x++) if (inside(x, y)) put(x, y, y === 11 ? B[1] : y === 2 ? B[2] : B[0]);
  // 그림 창 (ui.js 의 그림 자리 x+8,y+30,w-16,54 와 같은 곳) — 잉크 테두리
  const ax0 = 3, ay0 = 14, ax1 = W - 4, ay1 = 14 + 28;
  for (let y = ay0; y <= ay1; y++) for (let x = ax0; x <= ax1; x++) put(x, y, (x === ax0 || x === ax1 || y === ay0 || y === ay1) ? [46, 32, 24] : [30, 22, 20]);
  // 희귀도 모서리: 금박·은박 삼각형
  const foil = rarity === 'rare' ? [[232, 188, 80], [170, 124, 40]] : rarity === 'uncommon' ? [[200, 208, 220], [130, 138, 152]] : null;
  if (foil) for (let y = 0; y < 6; y++) for (let x = 0; x < 6 - y; x++) { put(W - 1 - x - inR[y], y, x + y === 5 - 0 ? foil[1] : foil[0]); put(x + inL[H - 1 - y] , H - 1 - y - inB[x], x + y === 5 ? foil[1] : foil[0]); }
  // 비용 금화 도장 (왼쪽 위)
  const cx = 8, cy = 8, r = 7.2;
  for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const d = Math.hypot(x - cx, y - cy); if (d > r) continue;
    put(x, y, d > r - 1.2 ? [110, 72, 24] : d > r - 2.2 ? [232, 188, 80] : (x - cx + y - cy < -3 ? [248, 220, 130] : x - cx + y - cy > 4 ? [176, 128, 44] : [216, 170, 70])); }
  g.putImageData(id, 0, 0); frameMemo.set(k, c); return c;
}
export const CARD_INK = '#2e2016', CARD_INK_SOFT = '#5a4630';

// ── 나무·놋쇠 판: 상태창·버튼·창 (도트 1칸 = 2px) ── kind: 'panel' | 'button' | 'hot' | 'gold'
const panelMemo = new Map();
export function woodPanel(w, h, kind = 'panel') {
  const W = Math.max(8, Math.floor(w / 2)), H = Math.max(8, Math.floor(h / 2)), k = `${W}:${H}:${kind}`;
  let c = panelMemo.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const id = g.createImageData(W, H), D = id.data;
  const put = (x, y, col) => { const i = (y * W + x) * 4; D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = 255; };
  const wood = kind === 'hot' ? [[92, 60, 36], [74, 46, 28], [110, 74, 46]] : kind === 'gold' ? [[120, 84, 34], [96, 64, 24], [142, 104, 46]] : [[50, 36, 30], [40, 28, 24], [60, 44, 36]];
  const brass = kind === 'gold' || kind === 'hot' ? [[240, 200, 110], [200, 150, 60], [120, 82, 30]] : [[196, 158, 88], [150, 112, 52], [84, 58, 26]];
  let s = W * 31 + H; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const plank = 5; const seams = []; for (let y = 0; y < H; y += plank) seams.push(Math.floor(rnd() * W));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const bx = Math.min(x, W - 1 - x), by = Math.min(y, H - 1 - y), b = Math.min(bx, by);
    if (b === 0) { put(x, y, [24, 16, 12]); continue; }
    if (b === 1) { put(x, y, (x === 1 || y === 1) && !(x === W - 2 || y === H - 2) ? brass[0] : brass[2]); continue; }
    if (b === 2) { put(x, y, brass[1]); continue; }
    if (b === 3) { put(x, y, [20, 14, 12]); continue; }
    const py = y % plank, sx = seams[Math.floor(y / plank)];
    let col = py === plank - 1 ? wood[1] : py === 0 ? wood[2] : wood[0];
    if (x === sx || x === (sx + Math.floor(W / 2)) % W) col = wood[1];
    if (py === 2 && ((x * 7 + y * 3) % 11 === 0)) col = wood[1];
    put(x, y, col);
  }
  // 모서리 리벳
  for (const [x, y] of [[1, 1], [W - 3, 1], [1, H - 3], [W - 3, H - 3]]) { put(x, y, brass[0]); put(x + 1, y, brass[1]); put(x, y + 1, brass[1]); put(x + 1, y + 1, brass[2]); }
  g.putImageData(id, 0, 0); panelMemo.set(k, c); return c;
}
export function drawPanel(ctx, x, y, w, h, kind) {
  const c = woodPanel(w, h, kind); const ps = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, Math.round(x), Math.round(y), c.width * 2, c.height * 2); ctx.imageSmoothingEnabled = ps;
}

// ── 캐릭터 선택 화면: LD(사람 비율) 큰 도트 + 2D 메시 리그 (tools/dot/ld.py) ──
const ldRigs = {}; let ldDef = null, ldDefLoading = false;
export function ldHero(cls) {
  if (!DOT_ON || !HEROES.has(cls)) return null;
  if (!ldDef) { if (!ldDefLoading) { ldDefLoading = true; fetch(new URL('../../../assets/dot/ld/rig.json', import.meta.url)).then(r => r.json()).then(j => { ldDef = j; }).catch(() => {}); } return null; }
  if (ldRigs[cls]) return ldRigs[cls];
  const im = sheet('ld/' + cls); if (!im) return null;
  ldRigs[cls] = new Rig(im, { bones: ldDef[cls] }); return ldRigs[cls];
}
// t 초, sel 이면 무기 든 팔을 든다. (x, y) = 발 가운데, sc = 정수 배율
export function drawLdHero(ctx, cls, t, sel, lift, x, y, sc) {
  const r = ldHero(cls); if (!r) return false;
  const cv = r.render(idlePose(t + cls.length * 0.7, sel, lift));
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(Math.round(x - 14 * sc), Math.round(y - sc), 28 * sc, 2 * sc);
  ctx.drawImage(cv, Math.round(x - (r.w / 2 + r.pad) * sc), Math.round(y - (r.h + r.pad) * sc), cv.width * sc, cv.height * sc); ctx.restore(); return true;
}
