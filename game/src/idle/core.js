// 곳간 원정 (방치형 성장 모드) — 규칙과 저장 구조. 화면(DOM)과 상관없는 순수 로직이라 node 로도 돈다.
// 저장 구조는 설계 문서의 DB 표와 1:1 이다: 여러 줄 표는 배열, 계정당 한 줄인 표(account, wallet,
// expedition, progress)는 객체 하나. 서버로 옮길 때 이 모양 그대로 표에 넣으면 된다.
import { CLASSES, RELICS } from '../game/data/classes.js';
import { CARDS } from '../game/data/cards.js';
import { TIERS } from '../game/data/enemies.js';

export const SAVE_VERSION = 1;
export const HERO_ORDER = ['warrior', 'rogue', 'mage', 'paladin'];
// 던전 모드와 같은 해금 순서: 계층 보스(10층마다)를 잡으면 다음 주인공이 합류한다.
export const HERO_UNLOCK_STAGE = { warrior: 0, rogue: 10, mage: 20, paladin: 30 };

// 밸런스 손잡이. tools/sim-idle.mjs 로 진행 속도를 확인하며 바꾼다.
export const IDLE = {
  STAGE_KILLS: 10,        // 한 층에서 잡아야 다음 층
  ENEMY_HP: 14, ENEMY_HP_GROW: 1.19,
  ENEMY_DMG: 2.2, ENEMY_DMG_GROW: 1.16,
  ENEMY_GOLD: 2, ENEMY_GOLD_GROW: 1.15,
  BOSS_HP: 9, BOSS_DMG: 1.6, BOSS_GOLD: 12,
  RARE_HP: 3, RARE_DMG: 1, RARE_GOLD: 10, RARE_BASE: 0.01, RARE_PER_GREED: 0.0004,
  ATK_INTERVAL: 1.5, ENEMY_INTERVAL: 1.2,
  HERO_COST: 12, HERO_COST_GROW: 1.21, HERO_PER_LEVEL: 0.13,
  CARD_PER_LEVEL: 0.05, CARD_GOLD: 40, CARD_GOLD_GROW: 1.7,
  SHARD_CHANCE: 0.03,
  RELIC_BONUS: 0.06,
  GREED_PER_SEC: 1 / 6,   // 10분이면 탐욕 100
  WIPE_LOSS: 0.5,
  OFFLINE_HOURS: 8,
  SEAL_MIN_STAGE: 15, SEAL_BONUS: 0.1,
};

export const BUILDINGS = {
  storehouse: { name: '창고', text: '오프라인 보상 시간 +2시간', base: 200 },
  vault:      { name: '금고', text: '얻는 금화 +15%', base: 150 },
  forge:      { name: '대장간', text: '카드 강화 금화 -8% (최대 5단계)', base: 300, max: 5 },
  altar:      { name: '제단', text: '희귀 몹 +1%, 유물 강화 확률 +2%', base: 400 },
};
export const buildingCost = (id, lvl) => Math.round(BUILDINGS[id].base * Math.pow(2.4, lvl));

// ── 저장 ──
export function newSave(now = Date.now()) {
  return {
    save_version: SAVE_VERSION,
    account: { account_id: 'local', platform: 'local', platform_user_id: null, nickname: '곳간지기', created_at: now, last_seen_at: now },
    wallet: { gold: 0, shards: 0, seals: 0, gem_paid: 0, gem_free: 0 },
    hero: [{ hero_id: 'warrior', level: 1, xp: 0, unlocked_at: now }],
    hero_deck: CLASSES.warrior.deck.map((card_id, slot) => ({ hero_id: 'warrior', slot, card_id })),
    card: [...new Set(CLASSES.warrior.deck)].map(card_id => ({ card_id, level: 0, shards: 0 })),
    relic: [],
    building: Object.keys(BUILDINGS).map(building_id => ({ building_id, level: 0, upgrade_done_at: null })),
    expedition: { stage_id: 0, party: ['warrior'], greed: 0, greed_limit: 50, carried_gold: 0, kills: 0, enemy_hp: null, rare: false, party_hp: null, wall: null, started_at: now, last_tick_at: now },
    progress: { best_stage_id: 0, prestige_count: 0, total_seals: 0, play_seconds: 0, boss_kills: [] },
    mission: [],
    cosmetic: [],
  };
}

// 옛 저장을 지금 구조로 올린다. 구조가 바뀌면 save_version 을 올리고 여기에 단계를 더한다.
export function migrate(s) {
  if (!s || typeof s !== 'object' || !s.save_version) return null;
  if (s.save_version > SAVE_VERSION) return null;
  return s;
}

const row = (arr, key, id) => arr.find(r => r[key] === id);
export const bld = (s, id) => row(s.building, 'building_id', id)?.level || 0;
export const heroRow = (s, id) => row(s.hero, 'hero_id', id);
export const cardRow = (s, id) => row(s.card, 'card_id', id);

// ── 층과 적 ──
export function stageInfo(stage) {
  const tier = Math.min(5, Math.floor(stage / 10) + 1), floor = stage % 10 + 1, boss = floor === 10;
  const deep = stage >= 50 ? Math.floor(stage / 10) - 4 : 0; // 5계층 뒤로는 끝없는 심연
  const T = TIERS[tier];
  const name = deep ? `심연 ${deep} · ${floor}층` : `${tier}계층 ${T.name} · ${floor}층`;
  return { stage, tier, floor, boss, name, roster: T.enemies.map(e => e[0]), bossId: T.boss, rareId: T.rare };
}
export function enemyStats(stage, kind = 'normal') {
  const I = IDLE; let hp = I.ENEMY_HP * Math.pow(I.ENEMY_HP_GROW, stage), dmg = I.ENEMY_DMG * Math.pow(I.ENEMY_DMG_GROW, stage), gold = I.ENEMY_GOLD * Math.pow(I.ENEMY_GOLD_GROW, stage);
  if (kind === 'boss') { hp *= I.BOSS_HP; dmg *= I.BOSS_DMG; gold *= I.BOSS_GOLD; }
  if (kind === 'rare') { hp *= I.RARE_HP; dmg *= I.RARE_DMG; gold *= I.RARE_GOLD; }
  return { hp, dmg, gold };
}

// ── 원정대 힘 ──
const startAtk = cls => CARDS[CLASSES[cls].deck.find(id => CARDS[id].type === 'atk')].fx.dmg;
export function heroStats(s, cls) {
  const h = heroRow(s, cls); if (!h) return null;
  const deck = s.hero_deck.filter(d => d.hero_id === cls).map(d => CARDS[d.card_id]);
  const lv = (type) => deck.filter(c => c.type === type).reduce((a, c) => a + (cardRow(s, c.id)?.level || 0), 0);
  const lvl = 1 + IDLE.HERO_PER_LEVEL * (h.level - 1);
  const relic = 1 + IDLE.RELIC_BONUS * s.relic.reduce((a, r) => a + r.level, 0);
  const seal = 1 + IDLE.SEAL_BONUS * s.wallet.seals;
  const atk = startAtk(cls) * lvl * (1 + IDLE.CARD_PER_LEVEL * lv('atk')) * relic * seal;
  const hp = CLASSES[cls].hp * lvl * (1 + IDLE.CARD_PER_LEVEL * lv('def')) * relic * seal;
  return { atk, hp, dps: atk / IDLE.ATK_INTERVAL };
}
export function partyStats(s) {
  let dps = 0, hp = 0; for (const c of s.expedition.party) { const h = heroStats(s, c); if (h) { dps += h.dps; hp += h.hp; } }
  return { dps, hp };
}
export const goldMult = (s) => (1 + 0.15 * bld(s, 'vault')) * (1 + IDLE.SEAL_BONUS * s.wallet.seals);

// ── 한 걸음 (1초) ──
// 화면이 켜져 있을 때도, 꺼져 있던 시간을 몰아서 계산할 때도 같은 함수를 쓴다.
// log 에는 화면에 띄울 일만 쌓는다. 돌려주는 값: 이번 걸음에 생긴 일 묶음.
export function step(s, rng, log) {
  const e = s.expedition, P = partyStats(s), info = stageInfo(e.stage_id);
  if (e.party_hp == null || e.party_hp > P.hp) e.party_hp = P.hp;
  if (e.enemy_hp == null) spawn(s, rng);
  const kind = info.boss ? 'boss' : e.rare ? 'rare' : 'normal', E = enemyStats(e.stage_id, kind);
  e.enemy_hp -= P.dps; e.party_hp -= E.dmg / IDLE.ENEMY_INTERVAL;
  e.greed = Math.min(100, e.greed + IDLE.GREED_PER_SEC);
  s.progress.play_seconds++;
  if (e.enemy_hp <= 0) return kill(s, rng, info, kind, E, log);
  if (e.party_hp <= 0) return wipe(s, log);
  if (e.greed >= e.greed_limit && e.carried_gold > 0) deposit(s, log, true);
  return null;
}
function spawn(s, rng) {
  const e = s.expedition, info = stageInfo(e.stage_id);
  e.rare = !info.boss && rng() < IDLE.RARE_BASE + 0.01 * bld(s, 'altar') + IDLE.RARE_PER_GREED * e.greed;
  e.enemy_hp = enemyStats(e.stage_id, info.boss ? 'boss' : e.rare ? 'rare' : 'normal').hp;
  e.enemy_id = info.boss ? info.bossId : e.rare ? info.rareId : info.roster[Math.floor(rng() * info.roster.length)];
}
function kill(s, rng, info, kind, E, log) {
  const e = s.expedition, P = partyStats(s);
  const gold = Math.round(E.gold * goldMult(s) * (1 + e.greed / 100));
  e.carried_gold += gold; e.enemy_hp = null;
  if (kind === 'rare') { s.wallet.shards += 1; log?.push({ t: 'rare', text: `희귀 몹을 잡았다! 금화 +${gold}, 만능 조각 +1` }); }
  if (rng() < IDLE.SHARD_CHANCE || kind !== 'normal') dropShard(s, rng, log);
  if (kind === 'boss') {
    const first = !s.progress.boss_kills.includes(e.stage_id);
    if (first) { s.progress.boss_kills.push(e.stage_id); giveRelic(s, rng, log); }
    else if (rng() < 0.05 + 0.02 * bld(s, 'altar') && s.relic.length) { const r = s.relic[Math.floor(rng() * s.relic.length)]; r.level++; log?.push({ t: 'relic', text: `${RELICS[r.relic_id].name}이(가) 강해졌다 (${r.level}단계)` }); }
    advance(s, log); e.party_hp = P.hp; return { gold, boss: true };
  }
  e.kills++;
  // 한 번 밀려난 층(wall)에는 무언가 키우기 전까지 다시 올라가지 않는다. 꺼 둔 동안 같은 층에서 계속 전멸하지 않게.
  if (e.kills >= IDLE.STAGE_KILLS) { e.kills = 0; e.party_hp = P.hp; if (e.wall == null || e.stage_id + 1 < e.wall) advance(s, log); }
  return { gold };
}
function advance(s, log) {
  const e = s.expedition; e.stage_id++; e.kills = 0;
  if (e.stage_id > s.progress.best_stage_id) {
    s.progress.best_stage_id = e.stage_id;
    for (const [cls, at] of Object.entries(HERO_UNLOCK_STAGE)) if (at && e.stage_id === at) unlockHero(s, cls, log);
  }
}
function wipe(s, log) {
  const e = s.expedition, lost = Math.floor(e.carried_gold * IDLE.WIPE_LOSS);
  e.carried_gold -= lost; e.greed = 0; e.wall = e.stage_id; e.stage_id = Math.max(0, e.stage_id - 1); e.kills = 0; e.enemy_hp = null; e.party_hp = null;
  log?.push({ t: 'wipe', text: `원정대가 무너졌다. 들고 있던 금화 ${lost}을(를) 잃고 한 층 물러난다` });
  return { wipe: true, lost };
}
export function deposit(s, log, auto = false) {
  const e = s.expedition; if (e.carried_gold <= 0) return 0;
  const g = e.carried_gold; s.wallet.gold += g; e.carried_gold = 0; e.greed = 0;
  log?.push({ t: 'deposit', text: `${auto ? '탐욕 한도에 닿아 ' : ''}금화 ${g}을(를) 곳간에 넣었다` });
  return g;
}
function dropShard(s, rng, log) {
  const ids = [...new Set(s.hero_deck.filter(d => s.expedition.party.includes(d.hero_id)).map(d => d.card_id))];
  const c = cardRow(s, ids[Math.floor(rng() * ids.length)]); c.shards++;
}
function giveRelic(s, rng, log) {
  const have = new Set(s.relic.map(r => r.relic_id));
  const pool = Object.values(RELICS).filter(r => !r.start && !have.has(r.id) && (!r.cls || s.expedition.party.includes(r.cls)));
  if (!pool.length) return;
  const r = pool[Math.floor(rng() * pool.length)]; s.relic.push({ relic_id: r.id, level: 1, equipped_hero_id: null });
  log?.push({ t: 'relic', text: `보스를 처음 쓰러뜨려 유물 ${r.name}을(를) 얻었다` });
}
export function unlockHero(s, cls, log, now = Date.now()) {
  if (heroRow(s, cls)) return;
  s.hero.push({ hero_id: cls, level: 1, xp: 0, unlocked_at: now });
  CLASSES[cls].deck.forEach((card_id, slot) => s.hero_deck.push({ hero_id: cls, slot, card_id }));
  for (const id of new Set(CLASSES[cls].deck)) if (!cardRow(s, id)) s.card.push({ card_id: id, level: 0, shards: 0 });
  if (s.expedition.party.length < 4) s.expedition.party.push(cls);
  log?.push({ t: 'hero', text: `${CLASSES[cls].hero}이(가) 원정대에 합류했다` });
}

// ── 사기 (모두 곳간 금화로) ──
export const heroCost = (s, cls) => Math.round(IDLE.HERO_COST * Math.pow(IDLE.HERO_COST_GROW, heroRow(s, cls).level - 1));
export function buyHeroLevel(s, cls) { const c = heroCost(s, cls); if (s.wallet.gold < c) return false; s.wallet.gold -= c; heroRow(s, cls).level++; clearWall(s); return true; }
export const cardCost = (s, id) => { const lv = cardRow(s, id).level; return { shards: 2 + lv, gold: Math.round(IDLE.CARD_GOLD * Math.pow(IDLE.CARD_GOLD_GROW, lv) * (1 - 0.08 * Math.min(5, bld(s, 'forge')))) }; };
export function buyCard(s, id) {
  const c = cardRow(s, id), k = cardCost(s, id); const need = Math.max(0, k.shards - c.shards);
  if (s.wallet.gold < k.gold || s.wallet.shards < need) return false;
  s.wallet.gold -= k.gold; s.wallet.shards -= need; c.shards -= k.shards - need; c.level++; clearWall(s); return true;
}
export function buyBuilding(s, id) {
  const r = row(s.building, 'building_id', id), B = BUILDINGS[id]; if (B.max && r.level >= B.max) return false;
  const c = buildingCost(id, r.level); if (s.wallet.gold < c) return false; s.wallet.gold -= c; r.level++; return true;
}
function clearWall(s) { s.expedition.wall = null; }

// ── 봉인 (환생) ──
export const sealGain = (s) => s.progress.best_stage_id < IDLE.SEAL_MIN_STAGE ? 0 : Math.floor(Math.pow((s.progress.best_stage_id - 10) / 5, 1.3));
export function prestige(s, now = Date.now()) {
  const g = sealGain(s); if (!g) return 0;
  const keep = { account: s.account, wallet: { ...s.wallet, gold: 0, seals: s.wallet.seals + g }, card: s.card, relic: s.relic, cosmetic: s.cosmetic, mission: s.mission,
    progress: { ...s.progress, best_stage_id: 0, prestige_count: s.progress.prestige_count + 1, total_seals: s.progress.total_seals + g, boss_kills: [] } };
  const fresh = newSave(now);
  // 합류한 주인공은 남기되 레벨은 1로
  const heroes = s.hero.map(h => h.hero_id);
  Object.assign(s, fresh, keep, { hero: heroes.map(id => ({ hero_id: id, level: 1, xp: 0, unlocked_at: heroRow(s, id).unlocked_at })), hero_deck: s.hero_deck });
  s.expedition.party = heroes.slice(0, 4);
  return g;
}

// ── 오프라인 보상 ──
// 마지막 걸음부터 지금까지(창고 상한까지) 같은 규칙으로 몰아서 돌린다. 시계가 뒤로 가 있으면 0.
export function offlineCatchUp(s, now, rng) {
  const e = s.expedition, capH = IDLE.OFFLINE_HOURS + 2 * bld(s, 'storehouse');
  const away = Math.max(0, Math.floor((now - e.last_tick_at) / 1000)), secs = Math.min(away, capH * 3600);
  const before = { gold: s.wallet.gold + e.carried_gold, stage: e.stage_id, relics: s.relic.length, heroes: s.hero.length };
  let wipes = 0, lost = 0; const log = [];
  for (let i = 0; i < secs; i++) { const r = step(s, rng, log); if (r?.wipe) { wipes++; lost += r.lost; } }
  e.last_tick_at = now; s.account.last_seen_at = now;
  return { away, secs, capH, gold: s.wallet.gold + e.carried_gold - before.gold, stage: e.stage_id - before.stage, wipes, lost, relics: s.relic.length - before.relics, heroes: s.hero.length - before.heroes, log };
}

export function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
