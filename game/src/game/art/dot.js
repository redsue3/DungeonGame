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
