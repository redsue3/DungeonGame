import { j } from './josa.js';
// 게임 규칙 본체. 화면(DOM) 없이 돌아가서 node로 자동 시뮬레이션을 돌릴 수 있다.
import { RNG } from '../engine/rng.js';
import { astar, canStep, cheb, line as bline, DIRS8, distanceMap } from '../engine/path.js';
import { computeFov, hasLos } from '../engine/fov.js';
import { CFG } from './config.js';
import { generateLevel, T, PASSABLE } from './levelgen.js';
import { CARDS, cardPool } from './data/cards.js';
import { CLASSES, RELICS } from './data/classes.js';
import { ENEMIES, TIERS } from './data/enemies.js';
import { enemyTurn, planIntent, onEnemyDamaged, onEnemyDeath, wake as wakeUp } from './ai.js';

// 지속(파워) 카드가 거는 상태. 전투가 끝나면 다른 전투용 상태와 함께 지워진다.
const POWERS = ['inertia', 'slamPow', 'fortify', 'barricade', 'scar', 'plague', 'trapPow', 'farPow', 'sanctPow', 'overflow', 'retri'];
const STRUCT = new Set(['chest', 'shrine', 'shop']);
const COMBAT_STATUS = ['str', 'empower', 'venom', 'mom', 'faith', 'iceArmor', 'thorns', 'scarN', ...POWERS];

let NEXT_ID = 1;

export class Game {
  constructor({ cls = 'warrior', seed = Date.now() % 1e9, tierCount = CFG.TIER_COUNT, startTier = 1, startFloor = 1 } = {}) {
    const C = CLASSES[cls];
    this.seed = seed; this.rng = new RNG(`run:${seed}`); this.tierCount = tierCount;
    this.run = { cls, tier: startTier, floor: startFloor, gold: 0, deck: [...C.deck], relics: [C.relic].filter(Boolean), potions: 1, removals: 0, regenLeft: 0, kills: 0, turns: 0, removedCard: false, rareKills: 0, level: 1, xp: 0, deepest: (startTier - 1) * CFG.FLOORS_PER_TIER + startFloor, bossesKilled: [] };
    this.player = { id: NEXT_ID++, kind: 'player', type: cls, x: 0, y: 0, hp: C.hp, maxHp: C.hp, block: 0, status: {}, facing: 1, alive: true };
    // 카드 더미는 판 내내 이어진다. 손패는 전투가 끝나도 남고, 새로 뽑기·다시 섞기(순환)는 전투 중에만 돈다.
    this.combat = { active: false, draw: [], hand: [], discard: [], exhaust: [], charge: CFG.CHARGE_START, calm: 0, moveStreak: 0 };
    this.log = []; this.events = []; this.pendingReward = null; this.over = null;
    this.floors = new Map();
    this.enterFloor();
    this.combat.draw = this.rng.shuffle([...this.run.deck]);
    for (let k = 0; k < this.handSize; k++) this.drawCard(true);
  }

  // ───────── 층 ─────────
  get tierInfo() { return TIERS[this.run.tier]; }
  get pal() { return this.tierInfo.pal; }
  get handSize() { return CLASSES[this.run.cls].hand + (this.hasRelic('r_hands') ? 1 : 0); }
  // 침식: 깊이 내려갈수록 모든 회복이 줄어든다 (1층 0% → 깊이마다 +3.5%, 최대 50%). 호박 부적이 있으면 절반
  get erosion() { const e = Math.min(0.5, (this.depth - 1) * CFG.EROSION_PER_DEPTH); return this.hasRelic('amber') ? e / 2 : e; }
  cardRange(card) { const r = card.range || 1; return r >= 2 && this.hasRelic('m_lens') ? r + 1 : r; }
  get chargeCap() { return CFG.CHARGE_CAP + (this.hasRelic('swift_feather') ? 1 : 0); }
  get sight() { return CLASSES[this.run.cls].sight + (this.hasRelic('lantern') ? 2 : 0) + (this.hasRelic('m_lens') ? 1 : 0); }
  get momCap() { return 5 + (this.player.status.inertia ? 3 : 0) + (this.hasRelic('w_greaves') ? 2 : 0); }
  addMom(n) { if (this.run.cls !== 'warrior' || !this.combat.active) return; const s = this.player.status; s.mom = Math.min(this.momCap, (s.mom || 0) + n); }
  hasRelic(id) { return this.run.relics.includes(id); }

  get floorKey() { return `${this.run.tier}:${this.run.floor}`; }
  get depth() { return (this.run.tier - 1) * CFG.FLOORS_PER_TIER + this.run.floor; }
  saveFloor() {
    if (!this.level) return;
    this.floors.set(this.floorKey, { level: this.level, seen: this.seen, trampled: this.trampled, webs: this.webs, traps: this.traps, holy: this.holy, enemies: this.enemies, items: this.items, torches: this.torches, boss: this.boss, respawnClock: this.respawnClock || 0, spawnTarget: this.spawnTarget });
  }
  // dir: 'down'(입구에서 시작) | 'up'(위로 올라와서 출구 옆에서 시작)
  enterFloor(dir = 'down') {
    const { tier, floor } = this.run;
    const saved = this.floors.get(this.floorKey);
    if (saved) {
      Object.assign(this, { level: saved.level, seen: saved.seen, trampled: saved.trampled, webs: saved.webs, traps: saved.traps || new Map(), holy: saved.holy || new Uint8Array(saved.level.W * saved.level.H), enemies: saved.enemies, items: saved.items, torches: saved.torches, boss: saved.boss, respawnClock: saved.respawnClock, spawnTarget: saved.spawnTarget });
      this.visible = new Uint8Array(this.level.W * this.level.H); this.telegraphs = [];
      this.rng = new RNG(`run:${this.seed}:${tier}:${floor}:${this.run.turns}`);
    } else {
      const L = generateLevel(`${this.seed}`, tier, floor);
      this.level = L; this.rng = new RNG(`run:${this.seed}:${tier}:${floor}`);
      const N = L.W * L.H;
      this.seen = new Uint8Array(N); this.visible = new Uint8Array(N); this.trampled = new Uint8Array(N); this.webs = new Uint8Array(N); this.traps = new Map(); this.holy = new Uint8Array(N);
      this.enemies = []; this.items = []; this.telegraphs = []; this.torches = []; this.respawnClock = 0;
      const ent0 = L.rooms.find(r => r.type === 'entrance'); this.player.x = ent0.center[0]; this.player.y = ent0.center[1];
      this.populate();
      this.spawnTarget = this.enemies.filter(e => !e.boss && !e.rare && !e.ai.leader).length;
      this.placeTorches();
    }
    const L = this.level;
    if (dir === 'up') {
      // 내려가는 계단 옆
      let ex = null; for (let i = 0; i < L.tiles.length; i++) if (L.tiles[i] === T.EXIT) { ex = [i % L.W, Math.floor(i / L.W)]; break; }
      if (!ex) { const rm = L.rooms.find(r => r.type === 'exit' || r.type === 'boss'); ex = rm.exitCell || rm.center; }
      this.player.x = ex[0]; this.player.y = ex[1];
    } else {
      const ent = L.rooms.find(r => r.type === 'entrance');
      let sx = ent.center[0], sy = ent.center[1];
      for (let i = 0; i < L.tiles.length; i++) if (L.tiles[i] === T.ENTRANCE) { sx = i % L.W; sy = Math.floor(i / L.W); break; }
      this.player.x = sx; this.player.y = sy;
    }
    // 계단 위에 적이 있으면 비켜 세운다
    for (const e of this.enemies) if (e.alive && e.x === this.player.x && e.y === this.player.y) { const c = DIRS8.map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => this.free(x, y)); if (c) { e.x = c[0]; e.y = c[1]; } }
    this.player.status = {}; this.player.block = 0;
    this.endCombat(true);
    this.updateFov();
    const tierName = this.tierInfo.name;
    this.say(L.isBoss && this.boss?.alive ? `${tier}계층 ${tierName} — 보스가 기다린다` : `${tier}계층 ${tierName} · ${floor}층${saved ? ' (다시 왔다)' : ''}`, 'title');
    this.events.push({ type: 'floor' });
  }

  placeTorches() {
    const L = this.level; const I = (x, y) => y * L.W + x;
    for (const rm of L.rooms) {
      const cand = [];
      for (const [x, y] of rm.cells) { const above = I(x, y - 1); if (L.tiles[above] === T.WALL && L.tiles[I(x, y - 2)] !== T.FLOOR) cand.push([x, y - 1]); }
      const n = rm.type === 'boss' ? 4 : rm.type === 'normal' ? this.rng.int(0, 2) : 1;
      for (let k = 0; k < n && cand.length; k++) { const c = cand.splice(this.rng.int(0, cand.length - 1), 1)[0]; if (!this.torches.some(t => Math.abs(t[0] - c[0]) < 3 && t[1] === c[1])) this.torches.push(c); }
    }
  }

  populate() {
    const L = this.level, r = this.rng, tier = this.tierInfo; const ent = L.rooms.find(x => x.type === 'entrance');
    const free = (x, y) => PASSABLE.has(L.tiles[y * L.W + x]) && L.tiles[y * L.W + x] !== T.ENTRANCE && L.tiles[y * L.W + x] !== T.EXIT && !this.enemyAt(x, y) && !this.itemAt(x, y) && !(x === this.player.x && y === this.player.y);
    const randomCell = (rm) => { for (let k = 0; k < 30; k++) { const c = r.pick(rm.cells); if (free(c[0], c[1])) return c; } return null; };
    const rooms = L.rooms.filter(rm => rm !== ent && rm.type !== 'shrine' && rm.type !== 'shop' && rm.type !== 'treasure');
    // 보스
    const bossRoom = L.rooms.find(x => x.type === 'boss');
    if (bossRoom) { const b = this.spawn(tier.boss, bossRoom.center[0], bossRoom.center[1] - 1, { state: 'sleep' }); b.boss = true; this.boss = b; }
    else this.boss = null;
    // 일반 몹: 계층 깊을수록 많이, 방마다 0~3
    const depth = L.depth; const want = Math.round((3 + depth * 0.45) * tier.density) + (L.isBoss ? -2 : 0);
    let placed = 0, guard = 0;
    while (placed < want && guard++ < 200) {
      const rm = r.pick(rooms); if (rm.type === 'boss') continue;
      if (this.enemies.filter(e => L.roomAt[e.y * L.W + e.x] === rm.id).length >= 3) continue;
      const c = randomCell(rm); if (!c) continue; if (cheb(c[0], c[1], ent.center[0], ent.center[1]) < 7) continue;
      const id = r.weighted(tier.enemies); const e = this.spawn(id, c[0], c[1], { state: r.chance(0.35) ? 'sleep' : 'wander' }); void e; placed++;
    }
    // 미믹: 상자인 척
    if (this.run.tier >= 5 || (this.run.tier >= 3 && r.chance(0.2))) { const rm = r.pick(rooms.filter(x => x.type === 'normal')); const c = rm && randomCell(rm); if (c) this.spawn('mimic', c[0], c[1], { state: 'disguised' }); }
    // 희귀 몹: 호위 둘을 데리고 돌아다닌다
    if (!L.isBoss && r.chance(CFG.RARE_CHANCE + (this.run.floor === 2 ? 0.15 : 0))) {
      const far = rooms.filter(x => x.type === 'normal').sort((a, b) => cheb(b.center[0], b.center[1], ent.center[0], ent.center[1]) - cheb(a.center[0], a.center[1], ent.center[0], ent.center[1]));
      const rm = far[r.int(0, Math.min(2, far.length - 1))];
      const c = rm && randomCell(rm);
      if (c) { const boss = this.spawn(tier.rare, c[0], c[1], { state: 'wander' }); boss.rare = true;
        for (let k = 0; k < 2; k++) { const d = randomCell(rm); if (d) { const esc = this.spawn(r.weighted(tier.enemies), d[0], d[1], { state: 'wander' }); esc.ai.leader = boss.id; } } }
    }
    // 아이템
    for (let k = 0; k < r.int(2, 4); k++) { const rm = r.pick(rooms); const c = randomCell(rm); if (c) this.items.push({ kind: 'gold', x: c[0], y: c[1], amount: r.int(5, 12) * this.run.tier }); }
    if (r.chance(0.55)) { const rm = r.pick(rooms); const c = randomCell(rm); if (c) this.items.push({ kind: 'potion', x: c[0], y: c[1] }); }
    for (const rm of L.rooms) {
      if (rm.type === 'treasure') this.items.push({ kind: 'chest', x: rm.chest[0], y: rm.chest[1] });
      if (rm.type === 'shrine' || rm.type === 'shop') this.items.push({ kind: rm.type, x: rm.shrine[0], y: rm.shrine[1] });
    }
  }

  spawn(id, x, y, { state = 'wander' } = {}) {
    const d = ENEMIES[id]; const tierScale = 1 + (this.run.floor - 1) * 0.06;
    const hp = Math.round(d.hp * (d.family === 'boss' ? 1 : tierScale) * CFG.ENEMY_HP_MULT);
    const e = { id: NEXT_ID++, kind: 'enemy', type: id, def: d, x, y, hp, maxHp: hp, block: 0, status: {}, facing: -1, alive: true, energy: 0,
      ai: { state, lastSeen: null, lost: 0, cd: {}, gen: 0, wanderTo: null }, intent: null };
    this.enemies.push(e); return e;
  }

  // ───────── 질의 ─────────
  inb(x, y) { return x >= 0 && y >= 0 && x < this.level.W && y < this.level.H; }
  tile(x, y) { return this.inb(x, y) ? this.level.tiles[y * this.level.W + x] : T.VOID; }
  enemyAt(x, y) { return this.enemies.find(e => e.alive && e.x === x && e.y === y); }
  itemAt(x, y) { return this.items.find(i => i.x === x && i.y === y); }
  entAt(x, y) { if (this.player.x === x && this.player.y === y) return this.player; return this.enemyAt(x, y); }
  walkable(x, y) { const t = this.tile(x, y); if (!PASSABLE.has(t)) return false; const it = this.itemAt(x, y); return !(it && (STRUCT.has(it.kind))); }
  free(x, y) { return this.walkable(x, y) && !this.entAt(x, y); }
  opaque(x, y) {
    const t = this.tile(x, y);
    if (t === T.WALL || t === T.VOID || t === T.PILLAR) return true;
    if (t === T.DOOR) return !this.entAt(x, y);
    if (t === T.GRASS) return !this.trampled[y * this.level.W + x];
    return false;
  }
  isVisible(x, y) { return this.inb(x, y) && this.visible[y * this.level.W + x] === 1; }
  los(ax, ay, bx, by) { return hasLos(ax, ay, bx, by, (x, y) => this.opaque(x, y)); }
  updateFov() {
    const L = this.level; computeFov(L.W, L.H, this.player.x, this.player.y, this.sight, (x, y) => this.opaque(x, y), this.visible);
    for (let i = 0; i < this.visible.length; i++) if (this.visible[i]) this.seen[i] = 1;
  }
  say(text, kind = 'info') { this.log.push({ text, kind, turn: this.run.turns }); if (this.log.length > 60) this.log.shift(); }

  // ───────── 플레이어 행동 ─────────
  // 반환: 턴을 썼으면 true
  act(a) {
    if (this.over || this.pendingReward) return false;
    let used = false;
    if (this.player.status.stun > 0) { this.say('기절해서 움직일 수 없다', 'warn'); used = true; }
    else if (a.type === 'move') used = this.tryMove(a.dx, a.dy);
    else if (a.type === 'wait') { used = true; if (this.combat.active) { const b = (this.player.status.fortify || 0) + (this.hasRelic('w_tower') ? 4 : 0); if (b) { this.addBlock(this.player, b); this.events.push({ type: 'pose', clip: 'defend' }); } } }
    else if (a.type === 'card') used = this.playCard(a.index, a.target);
    else if (a.type === 'interact') used = this.interact();
    else if (a.type === 'potion') used = this.drinkPotion();
    if (used) this.endTurn(a.type);
    return used;
  }

  tryMove(dx, dy) {
    const p = this.player; const nx = p.x + dx, ny = p.y + dy; if (dx) p.facing = Math.sign(dx);
    const e = this.enemyAt(nx, ny);
    // 맨손 공격도 벽 모서리를 넘어 대각선으로 칠 수 없다 (적도 똑같이 못 친다)
    const reach = canStep((x, y) => this.walkable(x, y) || (x === nx && y === ny), p.x, p.y, dx, dy);
    if (e && !reach) { this.say('벽 모서리 너머로는 칠 수 없다', 'warn'); return false; }
    if (e && e.ai.state !== 'bones') { if (e.ai.state === 'disguised') { onEnemyDamaged(this, e, 0, p); } this.meleeBump(e); return true; }
    if (e && e.ai.state === 'bones') { this.say('뼈 무더기를 부숴 버렸다', 'good'); this.kill(e, p, { holy: true }); this.events.push({ type: 'attack', ent: p, tx: nx, ty: ny }); return true; }
    const it = this.itemAt(nx, ny);
    if (it && (STRUCT.has(it.kind))) { this.openThing(it); return false; }
    if (p.status.root > 0) { this.say('발이 묶여 움직일 수 없다', 'warn'); return false; }
    if (!canStep((x, y) => this.walkable(x, y), p.x, p.y, dx, dy)) return false;
    if (this.entAt(nx, ny)) return false;
    const fx = p.x, fy = p.y; p.x = nx; p.y = ny;
    this.events.push({ type: 'move', ent: p, fx, fy, tx: p.x, ty: p.y });
    this.onEnterTile(p);
    if (this.combat.active) { this.addMom(1); this.combat.moveStreak++; if (this.hasRelic('boots') && this.combat.moveStreak >= 3) { this.combat.moveStreak = 0; this.addBlock(p, 4); } }
    return true;
  }

  onEnterTile(ent) {
    const L = this.level, i = ent.y * L.W + ent.x;
    if (this.tile(ent.x, ent.y) === T.GRASS) this.trampled[i] = 1;
    if (ent.kind === 'enemy' && ent.alive && !ent.def.flying && this.traps?.has(i)) this.triggerTrap(ent.x, ent.y);
    if (ent.kind === 'player') {
      if (this.webs[i]) { this.webs[i] = 0; ent.status.root = Math.max(ent.status.root || 0, 2); this.say('거미줄에 걸렸다! (속박 2)', 'bad'); }
      for (const it of this.items.filter(i => i.x === ent.x && i.y === ent.y)) {
        if (it.kind === 'gold') { const g = Math.round(it.amount * (this.hasRelic('gold_tooth') ? 1.5 : 1)) || 1; this.run.gold += g; this.items.splice(this.items.indexOf(it), 1); this.say(`금화 ${g}개`, 'gold'); this.events.push({ type: 'pickup', x: ent.x, y: ent.y, kind: 'gold' }); }
        else if (it.kind === 'potion') { this.run.potions++; this.items.splice(this.items.indexOf(it), 1); this.say('치유 물약을 주웠다 (Q로 마시기)', 'good'); this.events.push({ type: 'pickup', x: ent.x, y: ent.y, kind: 'potion' }); }
      }
    }
  }

  meleeBump(e) {
    const p = this.player; let dmg = this.rng.int(...CFG.FIST_DMG);
    if (e.ai.state === 'sleep') { dmg *= CFG.SURPRISE_MULT; this.say('기습!', 'good'); }
    this.events.push({ type: 'attack', ent: p, tx: e.x, ty: e.y });
    this.damage(e, dmg, p, { melee: true });
  }

  interact() {
    const p = this.player; const t = this.tile(p.x, p.y);
    if (t === T.EXIT) { this.descend(); return false; }
    if (t === T.ENTRANCE) { this.ascend(); return false; }
    if (this.boss && !this.boss.alive && this.level.rooms.find(r => r.type === 'boss')?.exitCell?.every((v, k) => v === [p.x, p.y][k])) { this.descend(); return false; }
    for (const [dx, dy] of DIRS8) { const it = this.itemAt(p.x + dx, p.y + dy); if (it && (STRUCT.has(it.kind))) { this.openThing(it); return false; } }
    return false;
  }

  drinkPotion() {
    if (this.run.potions <= 0) { this.say('물약이 없다', 'warn'); return false; }
    this.run.potions--; this.events.push({ type: 'pose', clip: 'drink' }); const got = this.heal(this.player, Math.round(this.player.maxHp * 0.4 * (this.hasRelic('potion_belt') ? 1.5 : 1))); this.say(`물약을 마셨다 (+${got}${this.erosion > 0 ? `, 침식 ${Math.round(this.erosion * 100)}%` : ''})`, 'good'); return true;
  }

  openThing(it) {
    if (it.kind === 'chest') {
      if (it.opened) return; it.opened = true;
      this.pendingReward = this.makeCardReward('cards', '보물 상자', this.rollCards(3, 'uncommon'), { skipGold: 15 * this.run.tier });
      this.events.push({ type: 'chest', x: it.x, y: it.y });
    } else if (it.kind === 'shrine') {
      if (it.used) { this.say('제단의 빛이 꺼져 있다', 'info'); return; }
      // 유물은 금화를 바친 뒤에야 셋이 드러난다 (미리 보고 고를 수 없다)
      this.pendingReward = { kind: 'shrine', title: '곳간의 제단', item: it, relics: it.paid ? it.relics : null };
    } else if (it.kind === 'shop') {
      if (!it.stock) { const cards = this.rollCards(3, 'uncommon'); it.stock = { cards: cards.map(id => ({ id, price: CARDS[id].cls ? 55 : 40, sold: false })), potion: true }; }
      this.pendingReward = { kind: 'shop', title: '떠돌이 상인', item: it };
    }
  }

  descend() {
    if (this.combat.active) { this.say('전투 중에는 계단을 쓸 수 없다', 'warn'); return; }
    this.saveFloor();
    this.run.floor++;
    if (this.run.floor > CFG.FLOORS_PER_TIER) { this.run.floor = 1; this.run.tier++; }
    if (this.run.tier > this.tierCount) { this.over = { win: true }; this.say('곳간의 셈법에 처음으로 금이 갔다.', 'title'); return; }
    const first = this.depth > this.run.deepest; if (first) { this.run.deepest = this.depth; this.heal(this.player, Math.round(this.player.maxHp * 0.15)); }
    this.enterFloor('down');
  }
  ascend() {
    if (this.combat.active) { this.say('전투 중에는 계단을 쓸 수 없다', 'warn'); return; }
    if (this.run.tier === 1 && this.run.floor === 1) { this.say('여기가 맨 위층이다. 위로는 바깥뿐', 'info'); return; }
    this.saveFloor();
    this.run.floor--;
    if (this.run.floor < 1) { this.run.tier--; this.run.floor = CFG.FLOORS_PER_TIER; }
    this.enterFloor('up');
  }

  // ───────── 전투 / 덱 ─────────
  // 전투 시작: 손패를 한도까지 채운다(필요하면 버린 더미를 섞는다). 기세는 그대로 이어진다.
  startCombat(byPlayer = false) {
    const c = this.combat; if (c.active) return;
    c.active = true; c.calm = 0; c.moveStreak = 0;
    if (this.hasRelic('war_drum')) c.charge = Math.min(this.chargeCap, c.charge + 1);
    if (this.hasRelic('m_crystal')) c.charge = Math.min(this.chargeCap, c.charge + 1);
    let drew = 0; while (c.hand.length < this.handSize && this.drawCard()) drew++;
    if (this.hasRelic('satchel') && this.drawCard(true)) drew++;
    if (this.hasRelic('r_cloak')) { if (this.drawCard(true)) drew++; const p = this.player; const t = this.enemies.filter(e => e.alive && e.ai.state !== 'disguised' && this.isVisible(e.x, e.y)).sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y))[0]; if (t) { t.status.mark = Math.max(t.status.mark || 0, 3); this.events.push({ type: 'status', x: t.x, y: t.y, k: 'mark', n: 3 }); } }
    if (this.hasRelic('w_greaves')) this.addMom(2);
    if (this.hasRelic('p_grail')) this.sanctify(this.player.x, this.player.y, 1, 3);
    this.say(byPlayer ? `먼저 쳤다! 전투 시작${drew ? ` — 손패를 채운다 (+${drew}장)` : ""}` : `들켰다! 전투 시작${drew ? ` — 손패를 채운다 (+${drew}장)` : ""}`, byPlayer ? 'good' : 'bad');
    this.events.push({ type: 'combat', on: true });
  }
  // 전투 끝: 손패와 더미는 그대로 남는다. 소멸한 카드만 버린 더미로 돌아온다.
  endCombat(silent = false) {
    const c = this.combat; const was = c.active;
    c.active = false; c.calm = 0;
    // 숨 돌리기: 전투가 끝나면 최대 체력의 25%까지만 천천히 회복할 몫이 생긴다 (쌓이지 않는다)
    if (was) this.run.regenLeft = Math.round(this.player.maxHp * CFG.REGEN_POOL);
    c.discard.push(...c.exhaust.filter(id => this.run.deck.includes(id))); c.exhaust = [];
    const ps = this.player.status; for (const k of COMBAT_STATUS) delete ps[k];
    if (was && !silent) { this.say('전투가 끝났다 — 손패는 그대로. 새 카드는 다음 전투에서 뽑는다', 'info'); this.events.push({ type: 'combat', on: false }); }
  }
  // 덱에 카드 넣기·빼기 (보상, 저주, 제거)
  addCardToDeck(id, where = 'discard') { this.run.deck.push(id); if (where === 'draw') this.combat.draw.splice(this.rng.int(0, this.combat.draw.length), 0, id); else this.combat.discard.push(id); }
  removeCardFromDeck(id) {
    const i = this.run.deck.indexOf(id); if (i < 0) return false; this.run.deck.splice(i, 1);
    for (const pile of ['discard', 'draw', 'hand', 'exhaust']) { const k = this.combat[pile].indexOf(id); if (k >= 0) { this.combat[pile].splice(k, 1); break; } }
    return true;
  }
  drawCard(force = false) {
    const c = this.combat;
    if (!c.active && !force) return false;
    if (c.hand.length >= 8) return false;
    if (!c.draw.length) {
      if (!c.discard.length) return false;
      c.draw = this.rng.shuffle(c.discard); c.discard = [];
      this.say('덱을 다 썼다 — 버린 카드를 다시 섞는다', 'info'); this.events.push({ type: 'reshuffle' });
      if (this.hasRelic('m_tome')) { c.charge = Math.min(this.chargeCap, c.charge + 2); this.say('낡은 마도서: 기세 +2', 'good'); }
    }
    const id = c.draw.pop(); c.hand.push(id);
    const card = CARDS[id];
    if (card.onDraw?.selfDmg) { this.loseHp(this.player, card.onDraw.selfDmg); this.say(`${card.name}: 체력 -${card.onDraw.selfDmg}`, 'bad'); }
    return true;
  }

  // 카드를 지금 쓸 수 있는지, 대상이 맞는지
  cardCheck(index, target) {
    const c = this.combat, p = this.player; const id = c.hand[index]; if (!id) return { ok: false, why: '카드 없음' };
    const card = CARDS[id];
    if (c.charge < card.cost) return { ok: false, why: `기세가 모자라다 (${c.charge}/${card.cost})` };
    if (card.type === 'curse') return { ok: true, card };
    if (card.target === 'self' || card.target === 'none') {
      if (card.fx.aoe && card.fx.dmg != null && !this.enemiesInRadius(p.x, p.y, card.fx.aoe).length) return { ok: false, why: '주변에 적이 없다' };
      return { ok: true, card };
    }
    if (!target) return { ok: false, why: '대상을 고르세요', needTarget: true, card };
    const [tx, ty] = target; const d = cheb(p.x, p.y, tx, ty);
    if (card.target === 'enemy') {
      const e = this.enemyAt(tx, ty); if (!e || e.ai.state === 'disguised') return { ok: false, why: '적을 골라야 한다', card };
      if (d > this.cardRange(card)) return { ok: false, why: `사거리 밖 (${this.cardRange(card)})`, card };
      if (d > 1 && !this.los(p.x, p.y, tx, ty)) return { ok: false, why: '보이지 않는다', card };
      if (card.fx.dash && d > 1 && !this.dashPath(e, card.fx.dash)) return { ok: false, why: '돌진할 길이 없다', card };
      return { ok: true, card, e };
    }
    if (card.target === 'tile') {
      if (d > this.cardRange(card) || !this.isVisible(tx, ty)) return { ok: false, why: '사거리 밖', card };
      if (card.fx.blink && !this.free(tx, ty)) return { ok: false, why: '빈 칸이어야 한다', card };
      if (card.fx.trap && (!this.walkable(tx, ty) || this.entAt(tx, ty) || this.traps.has(ty * this.level.W + tx))) return { ok: false, why: '덫은 빈 바닥에만 놓는다', card };
      if (!this.los(p.x, p.y, tx, ty)) return { ok: false, why: '보이지 않는다', card };
      return { ok: true, card };
    }
    if (card.target === 'dir') { if (tx === p.x && ty === p.y) return { ok: false, why: '방향을 고르세요', card }; return { ok: true, card }; }
    return { ok: true, card };
  }

  dashPath(e, n) {
    const p = this.player; const path = astar(this.level.W, this.level.H, p.x, p.y, e.x, e.y, (x, y) => this.free(x, y), { adjacentOk: true, maxNodes: 600 });
    if (!path) return null; if (path.length > n) return null; return path;
  }

  playCard(index, target) {
    const chk = this.cardCheck(index, target); if (!chk.ok) { if (!chk.needTarget) this.say(chk.why, 'warn'); return false; }
    const c = this.combat, p = this.player, card = chk.card, f = card.fx; const id = c.hand[index];
    c.charge -= card.cost; c.hand.splice(index, 1); c.moveStreak = 0;
    this.events.push({ type: 'card', id, x: p.x, y: p.y, tx: target?.[0], ty: target?.[1] });
    if (card.type === 'curse') { this.say(`${j(card.name, '을를')} 털어냈다`, 'info'); this.run.deck.splice(this.run.deck.indexOf(id), 1); this.drawCard(); return true; }
    // 이동 효과 먼저
    if (f.dash && chk.e) { const path = this.dashPath(chk.e, f.dash) || []; for (const [x, y] of path) { const fx = p.x, fy = p.y; p.x = x; p.y = y; this.events.push({ type: 'move', ent: p, fx, fy, tx: p.x, ty: p.y, dash: true }); this.onEnterTile(p); this.addMom(1); } }
    if (f.blink) { const fx = p.x, fy = p.y; p.x = target[0]; p.y = target[1]; this.events.push({ type: 'blink', ent: p, fx, fy, tx: p.x, ty: p.y }); this.onEnterTile(p); }
    if (f.pull && chk.e) this.pull(chk.e, f.pull);
    if (f.pullAll) for (const e of this.enemiesInRadius(p.x, p.y, f.pullAll)) this.pull(e, f.pullAll);
    if (f.lure) for (const e of this.enemies.filter(e => e.alive && e.ai.state !== 'disguised' && this.isVisible(e.x, e.y))) { if (e.ai.state === 'sleep' || e.ai.state === 'wander') wakeUp(this, e); this.pull(e, f.lure); }
    if (f.mom) this.addMom(f.mom);
    // 반동·신앙은 피해 계산 전에 한꺼번에 꺼내 쓴다
    const momUsed = f.momDmg ? (p.status.mom || 0) : 0; if (f.momDmg) p.status.mom = p.status.inertia ? Math.floor(momUsed / 2) : 0;
    const faithUsed = f.faithDmg ? (p.status.faith || 0) : 0; if (f.faithDmg) p.status.faith = 0;
    // 돌격 박차: 반동 3 이상이면 공격 카드가 반동을 모두 쓴다
    let spurUsed = 0; if (this.hasRelic('w_banner') && card.type === 'atk' && !f.momDmg && (p.status.mom || 0) >= 3 && (f.dmg != null || f.blockDmg)) { spurUsed = p.status.mom; p.status.mom = 0; this.say(`돌격 박차! 반동 ${spurUsed}`, 'good'); }
    if (momUsed >= 3) this.say(`반동 ${momUsed}!`, 'good');
    if (f.block && f.blockDmg) { this.addBlock(p, f.block); }
    // 피해
    if (f.dmg != null || f.blockDmg) {
      let targets = [];
      if (card.target === 'enemy') targets = [chk.e];
      else if (card.target === 'self' && f.aoe) targets = this.enemiesInRadius(p.x, p.y, f.aoe);
      else if (card.target === 'tile' && f.aoe != null) targets = this.enemiesInRadius(target[0], target[1], f.aoe, target);
      else if (card.target === 'dir') targets = this.lineTargets(target, f.line);
      if (card.target === 'tile' || (card.target === 'self' && f.aoe)) this.events.push({ type: 'area', x: card.target === 'self' ? p.x : target[0], y: card.target === 'self' ? p.y : target[1], r: f.aoe, kind: f.burn ? 'fire' : f.holy ? 'holy' : f.poison ? 'poison' : 'slash' });
      if (card.target === 'dir') this.events.push({ type: 'beam', fx: p.x, fy: p.y, cells: this.lineCells(target, f.line), kind: 'lightning' });
      if (card.target === 'enemy' && (card.range || 1) > 1 && !f.dash) this.events.push({ type: 'proj', fx: p.x, fy: p.y, tx: target[0], ty: target[1], kind: f.burn ? 'fire' : f.root ? 'frost' : f.holy ? 'holy' : 'blade' });
      else if (card.target === 'enemy') this.events.push({ type: 'attack', ent: p, tx: target[0], ty: target[1] });
      for (const e of targets) {
        if (!e.alive) continue;
        const dist = cheb(p.x, p.y, e.x, e.y);
        for (let h = 0; h < (f.hits || 1); h++) {
          if (!e.alive) break;
          let dmg = (f.dmg || 0) + (f.blockDmg ? p.block : 0) + (p.status.str || 0) + (this.hasRelic('whetstone') ? 1 : 0) + (p.status.empower || 0);
          if (f.momDmg) dmg += momUsed * f.momDmg;
          if (spurUsed && h === 0) dmg += spurUsed * 2;
          if (this.hasRelic('w_mask') && p.hp <= p.maxHp / 2) dmg += 3;
          if (this.hasRelic('m_crystal') && dist >= 4) dmg += 2;
          if (this.hasRelic('p_halo') && e.def.undead) dmg += 4;
          if (f.missing) dmg += Math.floor((p.maxHp - p.hp) / f.missing);
          if (f.far) dmg += f.far * dist;
          if (p.status.farPow && dist >= 4) dmg += p.status.farPow;
          if (f.faithDmg) dmg += faithUsed * f.faithDmg;
          if (f.poisonBurst && h === 0) { dmg += Math.round((e.status.poison || 0) * f.poisonBurst); e.status.poison = 0; }
          if (f.burnBurst && h === 0) { dmg += (e.status.burn || 0) * f.burnBurst; e.status.burn = 0; }
          if (f.backstab && this.isBehind(e)) { dmg += f.backstab; this.say('배후 공격!', 'good'); }
          if (f.execute && e.hp <= e.maxHp / 2) dmg *= f.execute;
          if (e.status.mark > 0) dmg = Math.round(dmg * (f.markX || 1.5));
          if (e.status.frozen > 0 && f.frozenX) { dmg = Math.round(dmg * f.frozenX); e.status.frozen = 0; this.say('산산조각!', 'good'); }
          else if (e.status.frozen > 0) dmg = Math.round(dmg * 1.25);
          else if (f.frozenX && e.status.root > 0) dmg *= f.frozenX;
          if (e.ai.state === 'sleep') { dmg *= CFG.SURPRISE_MULT; this.say('기습!', 'good'); }
          const dealt = this.damage(e, dmg, p, { card: true, holy: !!f.holy });
          void dealt;
          if (f.heal && card.type === 'atk') {}
          if (p.status.venom > 0 && e.alive) { this.addStatus(e, 'poison', 2); p.status.venom--; }
        }
        if (e.alive) this.applyCardStatus(e, f);
        if (f.gold) { this.run.gold += f.gold; }
      }
      // 튀는 공격: 맞은 적 근처의 다른 적에게 차례로 (피해 70%)
      if (f.chain && targets[0]) {
        let from = targets[0]; const hitSet = new Set(targets);
        for (let k = 0; k < f.chain; k++) {
          const next = this.enemies.filter(e => e.alive && !hitSet.has(e) && e.ai.state !== 'disguised' && cheb(e.x, e.y, from.x, from.y) <= 3 && this.isVisible(e.x, e.y)).sort((a, b) => cheb(a.x, a.y, from.x, from.y) - cheb(b.x, b.y, from.x, from.y))[0];
          if (!next) break; hitSet.add(next);
          this.events.push({ type: 'proj', fx: from.x, fy: from.y, tx: next.x, ty: next.y, kind: f.poison ? 'necro' : 'lightning' });
          this.damage(next, Math.round(((f.dmg || 0) + (p.status.str || 0)) * 0.7), p, { card: true });
          if (next.alive && f.poison) this.addStatus(next, 'poison', f.poison);
          from = next;
        }
      }
      if (p.status.empower) p.status.empower = 0;
    } else if (card.target === 'enemy' && chk.e) {
      // 피해 없는 대상 카드 (표적, 빙결, 인도)
      this.events.push({ type: 'proj', fx: p.x, fy: p.y, tx: target[0], ty: target[1], kind: f.freeze ? 'frost' : f.mark ? 'blade' : 'holy' });
      onEnemyDamaged(this, chk.e, 0, p, {}); this.applyCardStatus(chk.e, f);
    }
    if (f.freezeRooted) for (const e of this.enemies) if (e.alive && e.status.root > 0 && this.isVisible(e.x, e.y)) this.addStatus(e, 'frozen', 1);
    if (f.trap) { this.traps.set(target[1] * this.level.W + target[0], { ...f.trap }); if (this.traps.size > (this.hasRelic('r_wire') ? 6 : 4)) this.traps.delete(this.traps.keys().next().value); this.events.push({ type: 'trap', x: target[0], y: target[1] }); if (p.status.trapPow) this.addBlock(p, 3); }
    if (f.detonate) { const all = [...this.traps.keys()]; if (!all.length) this.say('터뜨릴 덫이 없다', 'warn'); for (const i of all) this.triggerTrap(i % this.level.W, Math.floor(i / this.level.W), true); }
    if (f.sanctify) { const [cx, cy] = card.target === 'tile' ? target : [p.x, p.y]; this.sanctify(cx, cy, f.sanctify.r, f.sanctify.t); }
    for (const k of POWERS) if (f[k]) p.status[k] = (p.status[k] || 0) + f[k];
    if (f.iceArmor) p.status.iceArmor = Math.max(p.status.iceArmor || 0, f.iceArmor);
    if (f.block && !f.blockDmg) this.addBlock(p, f.block);
    if (f.weakAll) for (const e of this.enemies) if (e.alive && this.isVisible(e.x, e.y)) this.addStatus(e, 'weak', f.weakAll);
    if (f.heal) this.heal(p, f.heal + (this.hasRelic('p_grail') ? 2 : 0));
    if (f.str) { p.status.str = (p.status.str || 0) + f.str; }
    if (f.empower) p.status.empower = (p.status.empower || 0) + f.empower;
    if (f.venom) p.status.venom = (p.status.venom || 0) + f.venom;
    if (f.thorns) p.status.thorns = { v: f.thorns, t: 3 };
    if (f.selfDmg) this.loseHp(p, f.selfDmg);
    if (f.retreat) this.retreat(p, f.retreat);
    if (f.charge) c.charge = Math.min(this.chargeCap + 2, c.charge + f.charge);
    if (f.stunAll) for (const e of this.enemies) if (e.alive && this.isVisible(e.x, e.y)) this.addStatus(e, 'stun', f.stunAll);
    if (f.cleanse) { const cur = c.hand.filter(h => CARDS[h].type === 'curse'); for (const h of cur) { c.hand.splice(c.hand.indexOf(h), 1); c.exhaust.push(h); this.run.deck.splice(this.run.deck.indexOf(h), 1); } if (cur.length) this.say(`저주 ${cur.length}장을 없앴다`, 'good'); }
    // 카드 이동. 뽑기 효과는 언제든 되지만, 쓴 카드를 메우는 1장은 전투 중에만 뽑는다.
    (card.exhaust ? c.exhaust : c.discard).push(id);
    if (f.cycle) { const n = c.hand.length; c.discard.push(...c.hand); c.hand = []; for (let k = 0; k < n; k++) this.drawCard(true); }
    for (let k = 0; k < (f.draw || 0); k++) this.drawCard(true);
    if (c.active && c.hand.length < this.handSize) this.drawCard();
    return true;
  }

  sanctify(cx, cy, r, t) { t += this.hasRelic('p_censer') ? 1 : 0; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (this.walkable(x, y)) { const i = y * this.level.W + x; this.holy[i] = Math.max(this.holy[i], t); } }
  applyCardStatus(e, f) {
    if (f.poison) this.addStatus(e, 'poison', f.poison + (this.hasRelic('r_whet') ? 1 : 0));
    if (f.burn) this.addStatus(e, 'burn', f.burn + (this.hasRelic('m_ember') ? 1 : 0));
    if (f.root) this.addStatus(e, 'root', f.root);
    if (f.weak) this.addStatus(e, 'weak', f.weak);
    if (f.vuln) this.addStatus(e, 'vuln', f.vuln);
    if (f.stun) this.addStatus(e, 'stun', f.stun);
    if (f.mark) { e.status.mark = Math.max(e.status.mark || 0, f.mark); this.events.push({ type: 'status', x: e.x, y: e.y, k: 'mark', n: f.mark }); }
    if (f.freeze) { const n = e.def.family === 'boss' ? 1 : f.freeze + (this.hasRelic('m_frost') ? 1 : 0); e.status.frozen = Math.max(e.status.frozen || 0, n); this.events.push({ type: 'status', x: e.x, y: e.y, k: 'frozen', n }); }
    if (f.burnX2 && e.status.burn > 0) { e.status.burn *= 2; this.say(`화상이 번졌다 (${e.status.burn})`, 'good'); }
    if (f.knock) this.knockback(e, f.knock, [this.player.x, this.player.y]);
  }
  // 덫 터뜨리기. 날아다니는 적은 밟지 않지만, 기폭하면 폭발에 휘말린다.
  triggerTrap(x, y, detonated = false) {
    const i = y * this.level.W + x; const t = this.traps.get(i); if (!t) return; this.traps.delete(i);
    const r = detonated ? Math.max(1, t.aoe || 0) : (t.aoe || 0); const bonus = (this.player.status.trapPow || 0) + (this.hasRelic('r_wire') ? 3 : 0);
    const hit = this.enemies.filter(e => e.alive && e.ai.state !== 'disguised' && e.ai.state !== 'bones' && cheb(x, y, e.x, e.y) <= r && (detonated || !e.def.flying || cheb(x, y, e.x, e.y) > 0));
    this.events.push({ type: 'area', x, y, r, kind: t.poison ? 'poison' : 'slash' });
    if (hit.length) this.say(detonated ? '덫을 터뜨렸다!' : '덫이 걸렸다!', 'good');
    for (const e of hit) {
      if (t.dmg) this.damage(e, t.dmg + bonus, this.player, { trap: true });
      if (e.alive && t.root) this.addStatus(e, 'root', t.root);
      if (e.alive && t.poison) this.addStatus(e, 'poison', t.poison + (this.hasRelic('r_whet') ? 1 : 0));
    }
  }
  isBehind(e) { const p = this.player; const fx = e.facing || 1; return Math.sign(p.x - e.x) === -fx || e.ai.state !== 'hunt'; }
  enemiesInRadius(x, y, r, from = null) { return this.enemies.filter(e => e.alive && e.ai.state !== 'disguised' && cheb(x, y, e.x, e.y) <= r && (cheb(x, y, e.x, e.y) <= 1 || this.los(from ? from[0] : x, from ? from[1] : y, e.x, e.y))); }
  lineCells(target, len) {
    const p = this.player; const dx = Math.sign(target[0] - p.x), dy = Math.sign(target[1] - p.y); const out = [];
    let x = p.x, y = p.y; for (let k = 0; k < len; k++) { x += dx; y += dy; if (this.opaque(x, y) && !this.enemyAt(x, y)) break; out.push([x, y]); }
    return out;
  }
  lineTargets(target, len) { return this.lineCells(target, len).map(([x, y]) => this.enemyAt(x, y)).filter(Boolean); }

  knockback(e, n, [ox, oy]) {
    const dx = Math.sign(e.x - ox), dy = Math.sign(e.y - oy); if (!dx && !dy) return;
    if (e.def?.family === 'boss') n = Math.max(0, n - 2);
    for (let k = 0; k < n; k++) {
      const nx = e.x + dx, ny = e.y + dy;
      if (!this.walkable(nx, ny) || this.entAt(nx, ny)) {
        const left = n - k; const other = this.entAt(nx, ny);
        const m = this.player.status.slamPow ? 2 : 1; const sd = 3 * left * m + (this.hasRelic('w_anvil') ? 4 : 0);
        this.damage(e, sd, this.player, { knock: true }); this.say(`벽에 부딪쳤다! (${sd})`, 'good');
        if (other && other !== this.player) this.damage(other, 2 * left * m, this.player, { knock: true });
        this.events.push({ type: 'shake', x: e.x, y: e.y });
        return;
      }
      const fx = e.x, fy = e.y; e.x = nx; e.y = ny; this.events.push({ type: 'move', ent: e, fx, fy, tx: e.x, ty: e.y, knock: true });
      this.onEnterTile(e); if (!e.alive) return;
    }
  }
  pull(e, n) {
    const p = this.player; if (e.def?.family === 'boss') n = Math.max(0, n - 2);
    for (let k = 0; k < n; k++) {
      if (cheb(e.x, e.y, p.x, p.y) <= 1) break;
      const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y); const nx = e.x + dx, ny = e.y + dy;
      if (!this.walkable(nx, ny) || this.entAt(nx, ny)) break;
      const fx = e.x, fy = e.y; e.x = nx; e.y = ny; this.events.push({ type: 'move', ent: e, fx, fy, tx: e.x, ty: e.y, knock: true });
      this.onEnterTile(e); if (!e.alive) return;
    }
  }
  retreat(ent, n) {
    for (let k = 0; k < n; k++) {
      let best = null, bestD = -1; const foes = this.enemies.filter(e => e.alive && this.isVisible(e.x, e.y));
      if (!foes.length) return;
      for (const [dx, dy] of DIRS8) { const nx = ent.x + dx, ny = ent.y + dy; if (!canStep((x, y) => this.walkable(x, y), ent.x, ent.y, dx, dy) || this.entAt(nx, ny)) continue; const d = Math.min(...foes.map(e => cheb(nx, ny, e.x, e.y))); if (d > bestD) { bestD = d; best = [nx, ny]; } }
      if (!best) return; const fx = ent.x, fy = ent.y; ent.x = best[0]; ent.y = best[1]; this.events.push({ type: 'move', ent, fx, fy, tx: ent.x, ty: ent.y, dash: true }); this.onEnterTile(ent); if (ent === this.player) this.addMom(1);
    }
  }

  // ───────── 피해 ─────────
  addBlock(ent, n) { ent.block += n; this.events.push({ type: 'block', x: ent.x, y: ent.y, n }); }
  heal(ent, n) {
    if (ent === this.player && n > 0) n = Math.max(1, Math.round(n * (1 - this.erosion)));
    const before = ent.hp; ent.hp = Math.min(ent.maxHp, ent.hp + n); const got = ent.hp - before;
    if (got > 0) this.events.push({ type: 'heal', x: ent.x, y: ent.y, n: got });
    // 성기사: 전투 중 회복한 만큼 신앙. 넘치는 빛이 있으면 넘친 회복은 방어막, 신앙은 2배
    if (ent === this.player && this.combat?.active && this.run.cls === 'paladin') {
      const s = ent.status; s.faith = (s.faith || 0) + (s.overflow ? 2 * n : got) + (this.hasRelic('p_rosary') ? 3 : 0);
      if (s.overflow && n > got) this.addBlock(ent, n - got);
    }
    return got;
  }
  loseHp(ent, n) { ent.hp -= n; this.events.push({ type: 'dmg', x: ent.x, y: ent.y, n, ent }); if (ent.hp <= 0) this.onZero(ent, null, {}); }
  addStatus(ent, k, n) { ent.status[k] = (ent.status[k] || 0) + n; this.events.push({ type: 'status', x: ent.x, y: ent.y, k, n }); }

  // 피해 처리: 방어막 → 체력. 반환: 실제로 깎인 체력
  damage(dst, amount, src, opts = {}) {
    if (!dst.alive) return 0;
    let dmg = Math.max(0, Math.round(amount));
    if (dst.status.vuln) dmg = Math.round(dmg * 1.5);
    if (dst.kind === 'enemy' && dst.def.armor && (opts.card || opts.melee) && dmg > 0) dmg = Math.max(1, dmg - dst.def.armor);
    if (dst.kind === 'enemy') dmg = onEnemyDamaged(this, dst, dmg, src, opts);
    const absorbed = Math.min(dst.block, dmg); dst.block -= absorbed; dmg -= absorbed;
    dst.hp -= dmg;
    this.events.push({ type: 'dmg', x: dst.x, y: dst.y, n: dmg, blocked: absorbed, ent: dst, crit: opts.card && amount >= 12 });
    if (dst.kind === 'player' && src && src.kind === 'enemy') {
      if (dmg > 0 && dst.status.scar && (dst.status.scarN || 0) < 4) { dst.status.scarN = (dst.status.scarN || 0) + 1; dst.status.str = (dst.status.str || 0) + dst.status.scar; this.events.push({ type: 'status', x: dst.x, y: dst.y, k: 'str', n: dst.status.scar }); }
      if (dst.status.iceArmor > 0 && src.alive) this.addStatus(src, 'root', 2);
      if (dst.status.thorns?.t > 0 && src.alive) { this.damage(src, dst.status.thorns.v + (dst.status.retri || 0), dst, { thorns: true }); }
      if (this.hasRelic('p_spiked') && src.alive) this.damage(src, 3, dst, { thorns: true });
    }
    if (dst.hp <= 0) this.onZero(dst, src, opts);
    return dmg;
  }
  onZero(ent, src, opts) {
    if (ent.kind === 'player') { ent.hp = 0; ent.alive = false; this.over = { win: false, by: src?.def?.name || '상처' }; this.say(`쓰러졌다… 곳간이 ${j(CLASSES[this.run.cls].hero, '을를')} 거두어 간다`, 'bad'); this.events.push({ type: 'death', ent }); return; }
    this.kill(ent, src, opts);
  }
  kill(e, src, opts = {}) {
    if (onEnemyDeath(this, e, opts) === 'revive') return;
    e.alive = false; e.hp = 0; this.run.kills++;
    if (e.status.mark > 0) { this.combat.charge = Math.min(this.chargeCap + 2, this.combat.charge + 1); this.drawCard(true); this.say('표식 처치 — 기세 +1, 카드 1장', 'good'); if (this.hasRelic('r_crow')) this.heal(this.player, 3); }
    if (this.player.status.plague && e.status.poison > 0) { for (const o of this.enemies) if (o.alive && o !== e && cheb(o.x, o.y, e.x, e.y) <= 2) this.addStatus(o, 'poison', e.status.poison); this.say('독이 옮아갔다', 'good'); }
    this.events.push({ type: 'death', ent: e });
    const g = Math.round((e.def.gold * (e.respawned || e.ai.summoned ? 0.4 : 1) + (e.stolen || 0)) * (this.hasRelic('gold_tooth') ? 1.5 : 1));
    if (!e.ai.summoned) { const xp = this.xpFor(e); if (xp > 0) { this.gainXp(xp); this.events.push({ type: 'xp', x: e.x, y: e.y, n: xp }); } }
    if (g > 0) this.items.push({ kind: 'gold', x: e.x, y: e.y, amount: g });
    if (this.rng.chance(e.def.family === 'common' ? 0.06 : 0.09)) this.items.push({ kind: 'potion', x: e.x, y: e.y });

    this.say(`${j(e.def.name, '을를')} 쓰러뜨렸다`, 'good');
    if (e.rare) { this.run.rareKills++; this.pendingReward = this.makeCardReward('rare', `희귀 몹 ${e.def.name} 처치!`, this.rollCards(3, 'rare'), { relic: this.rollRelic() }); }
    if (e.boss) {
      const rm = this.level.rooms.find(r => r.type === 'boss');
      if (rm) { const [x, y] = rm.exitCell; this.level.tiles[y * this.level.W + x] = T.EXIT; }
      this.heal(this.player, Math.round(this.player.maxHp * 0.3));
      this.pendingReward = this.makeCardReward('boss', `${e.def.name} 격파 — 계단이 열렸다`, this.rollCards(3, 'uncommon'), { relics: [this.rollRelic(), this.rollRelic(), this.rollRelic()].filter((v, i, a) => v && a.indexOf(v) === i) });
      if (!this.run.bossesKilled.includes(this.run.tier)) this.run.bossesKilled.push(this.run.tier);
      for (const x of this.enemies) if (x.alive && x.ai.summoned) { x.alive = false; this.events.push({ type: 'death', ent: x }); }
    }
  }

  rollCards(n, rarity) {
    const pool = cardPool({ cls: this.run.cls, tier: this.run.tier, rarity: rarity === 'rare' ? 'rare' : null }).filter(c => rarity === 'rare' || c.rarity !== 'rare');
    const out = []; const r = this.rng; let guard = 0; const archs = new Set(this.run.deck.map(id => CARDS[id]?.arch).filter(Boolean));
    while (out.length < n && guard++ < 100) {
      // 직업 카드 가중치 2배, 지금 계층 드롭 가중치 1.5배
      const c = r.weighted(pool.map(c => [c, (c.cls ? 2 : 1) * (c.tier === this.run.tier ? 1.5 : 1) * (c.arch && archs.has(c.arch) ? 1.6 : 1)]));
      if (!out.includes(c.id)) out.push(c.id);
    }
    return out;
  }
  // 유물 뽑기: 시작 유물과 다른 직업 유물은 빼고, 내 직업 유물은 2배로 나온다
  relicPool() { const owned = new Set(this.run.relics); return Object.values(RELICS).filter(r => !owned.has(r.id) && !r.start && (!r.cls || r.cls === this.run.cls)); }
  rollRelic() { const pool = this.relicPool(); return pool.length ? this.rng.weighted(pool.map(r => [r, r.cls ? 2 : 1])).id : null; }
  rollRelics(n) { const pool = this.relicPool(); const out = []; while (out.length < n && pool.length) { const r = this.rng.weighted(pool.map(r => [r, r.cls ? 2 : 1])); out.push(r.id); pool.splice(pool.indexOf(r), 1); } return out; }
  gainRelic(relic) { if (!relic || this.hasRelic(relic)) return; this.run.relics.push(relic); if (relic === 'iron_heart') { this.player.maxHp += 12; this.player.hp += 12; } if (relic === 'potion_belt') this.run.potions++; }
  removePrice() { return 50 + 25 * this.run.removals; }

  // 보상 고르기 (UI에서 호출)
  resolveReward(choice) {
    const R = this.pendingReward; if (!R) return;
    if (R.kind === 'cards' || R.kind === 'rare' || R.kind === 'boss' || R.kind === 'level') {
      if (choice?.removeInstead && R.canRemove) { if (this.removeCardFromDeck(choice.removeInstead)) this.say(`${j(CARDS[choice.removeInstead].name, '을를')} 덱에서 지웠다`, 'good'); }
      else if (choice?.card) { this.addCardToDeck(choice.card); this.say(`${j(CARDS[choice.card].name, '을를')} 덱에 넣었다 (버린 더미로 — 다음 순환 때 손에 들어온다)`, 'good'); }
      else if (R.skipGold) { this.run.gold += R.skipGold; this.say(`건너뛰고 금화 ${R.skipGold}`, 'gold'); }
      const relic = choice?.relic || R.relic; if (relic && !this.hasRelic(relic)) { this.gainRelic(relic); this.say(`유물: ${RELICS[relic].name} — ${RELICS[relic].text}`, 'gold'); }
      if (R.kind === 'rare') this.run.gold += 40;
    } else if (R.kind === 'shrine') {
      const it = R.item;
      if (choice?.pay && !it.paid) { if (this.run.gold < 60) { this.say('금화가 모자라다 (60 필요)', 'warn'); return; } this.run.gold -= 60; it.paid = true; this.events.push({ type: 'pose', clip: 'buy' }); it.relics = this.rollRelics(3); R.relics = it.relics; this.say('금화 60을 바쳤다 — 유물 셋이 떠올랐다', 'gold'); return; }
      if (choice?.pray && !it.paid) { this.events.push({ type: 'pose', clip: 'pray' }); this.heal(this.player, Math.round(this.player.maxHp * 0.35)); this.say('제단의 빛이 상처를 메웠다', 'good'); }
      else if (choice?.buy && it.paid && R.relics?.includes(choice.buy)) { this.gainRelic(choice.buy); this.say(`유물을 얻었다: ${RELICS[choice.buy].name} — ${RELICS[choice.buy].text}`, 'gold'); }
      else { this.pendingReward = null; return; }
      it.used = true;
    } else if (R.kind === 'shop') {
      const st = R.item.stock;
      if (choice?.buyCard) { const s = st.cards.find(x => x.id === choice.buyCard && !x.sold); if (!s) return; if (this.run.gold < s.price) { this.say(`금화가 모자라다 (${s.price} 필요)`, 'warn'); return; } this.run.gold -= s.price; s.sold = true; this.events.push({ type: 'pose', clip: 'buy' }); this.addCardToDeck(s.id); this.say(`${j(CARDS[s.id].name, '을를')} 샀다 (금화 ${s.price})`, 'gold'); return; }
      if (choice?.buyPotion) { if (!st.potion) return; if (this.run.gold < 30) { this.say('금화가 모자라다 (30 필요)', 'warn'); return; } this.run.gold -= 30; st.potion = false; this.run.potions++; this.say('물약을 샀다 (금화 30)', 'gold'); return; }
      if (choice?.remove) { const price = this.removePrice(); if (this.run.gold < price) { this.say(`금화가 모자라다 (${price} 필요)`, 'warn'); return; } if (this.run.deck.length <= 5) { this.say('덱이 너무 얇다 (5장 이하)', 'warn'); return; } if (this.removeCardFromDeck(choice.remove)) { this.run.gold -= price; this.run.removals++; this.say(`${j(CARDS[choice.remove].name, '을를')} 덱에서 지웠다 (금화 ${price})`, 'good'); } return; }
      this.pendingReward = null; return;
    }
    this.pendingReward = null;
  }

  // ───────── 턴 진행 ─────────
  endTurn(kind) {
    const p = this.player, c = this.combat; this.run.turns++;
    if (kind !== 'move') c.moveStreak = 0;
    // 적 차례 (속도만큼 행동)
    for (const e of [...this.enemies]) {
      if (!e.alive) continue;
      e.energy += (e.speedBoost || e.def.speed || 1) * (e.status.slow ? 0.5 : 1);
      let guard = 0;
      while (e.alive && e.energy >= 1 && guard++ < 3 && !this.over) { e.energy -= 1; enemyTurn(this, e); }
    }
    // 상태 효과
    for (const ent of [p, ...this.enemies.filter(e => e.alive)]) this.tickStatus(ent);
    if (this.over) return;
    // 방어막 감소 (다음 내 턴 시작)
    if (!p.status.barricade) p.block = Math.floor(p.block * CFG.BLOCK_DECAY);
    for (const e of this.enemies) e.block = Math.floor(e.block * 0.5);
    this.tickHoly();
    if (this.over) return;
    this.updateFov();
    // 전투 상태
    // 기세는 전투 밖에서도 찬다 → 멀리서 먼저 칠 수 있다
    c.charge = Math.min(this.chargeCap, c.charge + CFG.CHARGE_PER_TURN);
    const hostile = this.enemies.some(e => e.alive && (e.ai.state === 'hunt' || e.ai.state === 'flee') && (this.isVisible(e.x, e.y) || cheb(e.x, e.y, p.x, p.y) <= 2));
    if (!c.active && hostile) this.startCombat(kind === 'card');
    else if (c.active) {
      c.calm = hostile ? 0 : c.calm + 1;
      if (c.calm >= CFG.COMBAT_CALM_TURNS) this.endCombat();
    } else if (this.run.turns % CFG.REGEN_EVERY === 0 && this.run.regenLeft > 0 && p.hp < p.maxHp) { this.heal(p, 1); this.run.regenLeft--; }
    this.respawnTick();
    // 다음 행동 예고
    for (const e of this.enemies) if (e.alive) planIntent(this, e);
  }

  // 픽셀 던전처럼 시간이 지나면 몹이 다시 나온다(반복 파밍). 처음 숫자보다 많아지지 않는다.
  respawnTick() {
    this.respawnClock = (this.respawnClock || 0) + 1;
    if (this.respawnClock < CFG.RESPAWN_TURNS) return;
    const alive = this.enemies.filter(e => e.alive && !e.boss && !e.rare && !e.ai.leader && !e.ai.summoned).length;
    if (alive >= (this.spawnTarget || 0)) { this.respawnClock = 0; return; }
    const L = this.level, p = this.player; const cand = [];
    for (const rm of L.rooms) { if (rm.type === 'boss' || rm.type === 'entrance') continue; for (const [x, y] of rm.cells) if (this.free(x, y) && !this.isVisible(x, y) && cheb(x, y, p.x, p.y) >= 10 && PASSABLE.has(this.tile(x, y)) && this.tile(x, y) !== T.EXIT) cand.push([x, y]); }
    if (!cand.length) return;
    const [x, y] = this.rng.pick(cand); const e = this.spawn(this.rng.weighted(this.tierInfo.enemies), x, y, { state: 'wander' }); e.respawned = true;
    if (this.rng.chance(0.35)) { e.ai.state = 'hunt'; e.ai.lastSeen = [p.x, p.y]; e.ai.lost = 0; } // 냄새를 맡고 찾아온다
    this.respawnClock = 0;
  }

  // ───────── 레벨 ─────────
  // 적 레벨 = 그 적이 나온 깊이. 내 레벨이 깊이보다 많이 높으면 얻는 경험치가 줄어든다(낮은 층 파밍은 효율이 떨어진다).
  xpFor(e) {
    const base = { common: 3, tier: 4, rare: 30, boss: 60 }[e.def.family] || 3;
    const enemyLevel = this.depth + 1; const over = this.run.level - enemyLevel - CFG.XP_FREE_LEVELS;
    const mult = over <= 0 ? 1 : Math.max(0, 1 - over * CFG.XP_FALLOFF);
    return Math.round(base * this.run.tier * mult);
  }
  xpToNext() { return 12 + this.run.level * 10; }
  gainXp(n) {
    if (n <= 0) return;
    this.run.xp += n;
    while (this.run.xp >= this.xpToNext()) {
      this.run.xp -= this.xpToNext(); this.run.level++;
      this.player.maxHp += CFG.LEVEL_HP; this.heal(this.player, CFG.LEVEL_HP);
      this.say(`레벨 ${this.run.level}! 최대 체력 +${CFG.LEVEL_HP}`, 'title'); this.events.push({ type: 'levelup', x: this.player.x, y: this.player.y });
      if (this.run.level % 2 === 0 && !this.pendingReward) this.pendingReward = this.makeCardReward('level', `레벨 ${this.run.level} — 새 카드`, this.rollCards(3, 'uncommon'));
    }
  }
  // 카드 보상. 카드를 얻는 기회의 약 1/10 확률로 "대신 카드 1장 지우기"가 붙는다.
  makeCardReward(kind, title, cards, extra = {}) {
    const R = { kind, title, cards, ...extra };
    if (this.rng.chance(CFG.REMOVE_CHANCE)) R.canRemove = true;
    return R;
  }

  // 성역: 그 위의 적은 신성 피해, 그 위의 나는 방어막. 턴마다 1씩 꺼진다.
  tickHoly() {
    const H = this.holy, W = this.level.W; let any = false;
    for (let i = 0; i < H.length; i++) if (H[i]) { any = true; break; }
    if (!any) return;
    const p = this.player, pw = p.status.sanctPow || 0;
    for (const e of this.enemies) if (e.alive && e.ai.state !== 'disguised' && e.ai.state !== 'bones' && H[e.y * W + e.x]) this.damage(e, 2 + pw, p, { holy: true, sanct: true });
    if (H[p.y * W + p.x]) { this.addBlock(p, 2); if (pw) this.heal(p, 1); }
    for (let i = 0; i < H.length; i++) if (H[i]) H[i]--;
  }
  tickStatus(ent) {
    const s = ent.status;
    if (s.poison > 0) { this.loseHpStatus(ent, s.poison, 'poison'); s.poison--; }
    if (s.burn > 0 && ent.alive) { this.loseHpStatus(ent, 3, 'burn'); s.burn--; }
    if (s.root > 0) s.root--;
    if (s.stun > 0 && ent.kind === 'player') s.stun--;
    if (s.thorns?.t > 0 && !s.retri) s.thorns.t--;
    if (s.mark > 0) s.mark--;
    if (s.iceArmor > 0) s.iceArmor--;
    if (s.vuln > 0) s.vuln--;
    if (s.weak > 0) s.weak--;
    if (s.rage > 0) s.rage--;
  }
  loseHpStatus(ent, n, kind) { if (!ent.alive) return; ent.hp -= n; this.events.push({ type: 'dmg', x: ent.x, y: ent.y, n, ent, kind }); if (ent.hp <= 0) this.onZero(ent, null, { [kind]: true }); }

  // 자동 이동용 경로 (본 칸만, 보이는 적 피함)
  pathTo(tx, ty) {
    const p = this.player, L = this.level;
    return astar(L.W, L.H, p.x, p.y, tx, ty, (x, y) => this.seen[y * L.W + x] && this.walkable(x, y) && !(this.enemyAt(x, y) && this.isVisible(x, y)), { maxNodes: 8000, adjacentOk: !this.walkable(tx, ty) });
  }
  // 아직 안 가 본 곳 중 가장 가까운 곳
  exploreTarget() {
    const L = this.level, p = this.player;
    const d = distanceMap(L.W, L.H, [[p.x, p.y]], (x, y) => this.walkable(x, y) && this.seen[y * L.W + x] && !(this.enemyAt(x, y) && this.isVisible(x, y)));
    let best = null, bd = Infinity;
    for (let y = 1; y < L.H - 1; y++) for (let x = 1; x < L.W - 1; x++) {
      const i = y * L.W + x; if (!this.seen[i] || d[i] === Infinity || d[i] >= bd) continue;
      // 이웃에 안 본 칸이 있는 본 칸 = 탐험 경계
      if (!(x === p.x && y === p.y) && DIRS8.some(([dx, dy]) => !this.seen[(y + dy) * L.W + x + dx] && PASSABLE.has(this.tile(x + dx, y + dy)))) { bd = d[i]; best = [x, y]; }
      const it = this.itemAt(x, y); if (it && !(x === p.x && y === p.y) && !STRUCT.has(it.kind) && d[i] < bd) { bd = d[i]; best = [x, y]; }
    }
    return best;
  }
}

export { CARDS, CLASSES, RELICS, ENEMIES, TIERS, T, bline };
