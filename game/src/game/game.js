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
import { enemyTurn, planIntent, onEnemyDamaged, onEnemyDeath } from './ai.js';

let NEXT_ID = 1;

export class Game {
  constructor({ cls = 'warrior', seed = Date.now() % 1e9, tierCount = CFG.TIER_COUNT, startTier = 1, startFloor = 1 } = {}) {
    const C = CLASSES[cls];
    this.seed = seed; this.rng = new RNG(`run:${seed}`); this.tierCount = tierCount;
    this.run = { cls, tier: startTier, floor: startFloor, gold: 0, deck: [...C.deck], relics: [], potions: 1, kills: 0, turns: 0, removedCard: false, rareKills: 0 };
    this.player = { id: NEXT_ID++, kind: 'player', type: cls, x: 0, y: 0, hp: C.hp, maxHp: C.hp, block: 0, status: {}, facing: 1, alive: true };
    this.combat = { active: false, draw: [], hand: [], discard: [], exhaust: [], charge: 0, calm: 0, moveStreak: 0 };
    this.log = []; this.events = []; this.pendingReward = null; this.over = null;
    this.enterFloor();
  }

  // ───────── 층 ─────────
  get tierInfo() { return TIERS[this.run.tier]; }
  get pal() { return this.tierInfo.pal; }
  get handSize() { return CLASSES[this.run.cls].hand + (this.hasRelic('cracked_bell') ? 0 : 0); }
  get chargeCap() { return CFG.CHARGE_CAP + (this.hasRelic('swift_feather') ? 1 : 0); }
  get sight() { return CLASSES[this.run.cls].sight + (this.hasRelic('lantern') ? 2 : 0); }
  hasRelic(id) { return this.run.relics.includes(id); }

  enterFloor() {
    const { tier, floor } = this.run;
    const L = generateLevel(`${this.seed}`, tier, floor);
    this.level = L; this.rng = new RNG(`run:${this.seed}:${tier}:${floor}`);
    const N = L.W * L.H;
    this.seen = new Uint8Array(N); this.visible = new Uint8Array(N); this.trampled = new Uint8Array(N); this.webs = new Uint8Array(N);
    this.enemies = []; this.items = []; this.telegraphs = []; this.torches = [];
    const ent = L.rooms.find(r => r.type === 'entrance');
    this.player.x = ent.center[0]; this.player.y = ent.center[1];
    this.player.status = {}; this.player.block = 0;
    this.endCombat(true);
    this.populate();
    this.placeTorches();
    this.updateFov();
    const tierName = this.tierInfo.name;
    this.say(L.isBoss ? `${tier}계층 ${tierName} — 보스가 기다린다` : `${tier}계층 ${tierName} · ${floor}층`, 'title');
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
    const rooms = L.rooms.filter(rm => rm !== ent && rm.type !== 'shrine' && rm.type !== 'treasure');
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
      const id = r.weighted(tier.enemies); const e = this.spawn(id, c[0], c[1], { state: r.chance(0.6) ? 'sleep' : 'wander' }); void e; placed++;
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
      if (rm.type === 'shrine') this.items.push({ kind: 'shrine', x: rm.shrine[0], y: rm.shrine[1] });
    }
  }

  spawn(id, x, y, { state = 'wander' } = {}) {
    const d = ENEMIES[id]; const tierScale = 1 + (this.run.floor - 1) * 0.06;
    const hp = Math.round(d.hp * (d.family === 'boss' ? 1 : tierScale));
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
  walkable(x, y) { const t = this.tile(x, y); if (!PASSABLE.has(t)) return false; const it = this.itemAt(x, y); return !(it && (it.kind === 'chest' || it.kind === 'shrine')); }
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
    else if (a.type === 'wait') { used = true; }
    else if (a.type === 'card') used = this.playCard(a.index, a.target);
    else if (a.type === 'interact') used = this.interact();
    else if (a.type === 'potion') used = this.drinkPotion();
    if (used) this.endTurn(a.type);
    return used;
  }

  tryMove(dx, dy) {
    const p = this.player; const nx = p.x + dx, ny = p.y + dy; if (dx) p.facing = Math.sign(dx);
    const e = this.enemyAt(nx, ny);
    if (e && e.ai.state !== 'bones') { if (e.ai.state === 'disguised') { onEnemyDamaged(this, e, 0, p); } this.meleeBump(e); return true; }
    if (e && e.ai.state === 'bones') { this.say('뼈 무더기를 부숴 버렸다', 'good'); this.kill(e, p, { holy: true }); this.events.push({ type: 'attack', ent: p, tx: nx, ty: ny }); return true; }
    const it = this.itemAt(nx, ny);
    if (it && (it.kind === 'chest' || it.kind === 'shrine')) { this.openThing(it); return false; }
    if (p.status.root > 0) { this.say('발이 묶여 움직일 수 없다', 'warn'); return false; }
    if (!canStep((x, y) => this.walkable(x, y), p.x, p.y, dx, dy)) return false;
    if (this.entAt(nx, ny)) return false;
    const fx = p.x, fy = p.y; p.x = nx; p.y = ny;
    this.events.push({ type: 'move', ent: p, fx, fy, tx: p.x, ty: p.y });
    this.onEnterTile(p);
    if (this.combat.active) { this.combat.moveStreak++; if (this.hasRelic('boots') && this.combat.moveStreak >= 3) { this.combat.moveStreak = 0; this.addBlock(p, 4); } }
    return true;
  }

  onEnterTile(ent) {
    const L = this.level, i = ent.y * L.W + ent.x;
    if (this.tile(ent.x, ent.y) === T.GRASS) this.trampled[i] = 1;
    if (ent.kind === 'player') {
      if (this.webs[i]) { this.webs[i] = 0; ent.status.root = Math.max(ent.status.root || 0, 2); this.say('거미줄에 걸렸다! (속박 2)', 'bad'); }
      for (const it of this.items.filter(i => i.x === ent.x && i.y === ent.y)) {
        if (it.kind === 'gold') { const g = Math.round(it.amount * (this.hasRelic('gold_tooth') ? 1.5 : 1)); this.run.gold += g; this.items.splice(this.items.indexOf(it), 1); this.say(`금화 ${g}개`, 'gold'); this.events.push({ type: 'pickup', x: ent.x, y: ent.y, kind: 'gold' }); }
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
    if (this.boss && !this.boss.alive && this.level.rooms.find(r => r.type === 'boss')?.exitCell?.every((v, k) => v === [p.x, p.y][k])) { this.descend(); return false; }
    for (const [dx, dy] of DIRS8) { const it = this.itemAt(p.x + dx, p.y + dy); if (it && (it.kind === 'chest' || it.kind === 'shrine')) { this.openThing(it); return false; } }
    return false;
  }

  drinkPotion() {
    if (this.run.potions <= 0) { this.say('물약이 없다', 'warn'); return false; }
    this.run.potions--; const h = Math.round(this.player.maxHp * 0.4); this.heal(this.player, h); this.say(`물약을 마셨다 (+${h})`, 'good'); return true;
  }

  openThing(it) {
    if (it.kind === 'chest') {
      if (it.opened) return; it.opened = true;
      this.pendingReward = { kind: 'cards', title: '보물 상자', cards: this.rollCards(3, 'uncommon'), skipGold: 15 };
      this.events.push({ type: 'chest', x: it.x, y: it.y });
    } else if (it.kind === 'shrine') {
      if (it.used) { this.say('제단의 빛이 꺼져 있다', 'info'); return; }
      this.pendingReward = { kind: 'shrine', title: '곳간의 제단', item: it };
    }
  }

  descend() {
    if (this.combat.active) { this.say('전투 중에는 내려갈 수 없다', 'warn'); return; }
    this.run.floor++;
    if (this.run.floor > CFG.FLOORS_PER_TIER) { this.run.floor = 1; this.run.tier++; }
    if (this.run.tier > this.tierCount) { this.over = { win: true }; this.say('곳간의 셈법에 처음으로 금이 갔다.', 'title'); return; }
    this.heal(this.player, Math.round(this.player.maxHp * 0.2));
    this.enterFloor();
  }

  // ───────── 전투 / 덱 ─────────
  startCombat(byPlayer = false) {
    const c = this.combat; if (c.active) return;
    c.active = true; c.calm = 0; c.moveStreak = 0;
    c.draw = this.rng.shuffle([...this.run.deck]); c.hand = []; c.discard = []; c.exhaust = [];
    this.player.status.str = 0;
    c.charge = byPlayer ? CFG.CARD_COST : CFG.CHARGE_AT_COMBAT;
    if (this.hasRelic('war_drum')) c.charge += 2;
    c.charge = Math.min(this.chargeCap, c.charge);
    const n = this.handSize + (this.hasRelic('cracked_bell') ? 1 : 0);
    for (let k = 0; k < n; k++) this.drawCard();
    this.say(byPlayer ? '먼저 덮쳤다! 덱을 섞는다 (기세 가득)' : '들켰다! 전투 시작 — 덱을 섞는다', byPlayer ? 'good' : 'bad');
    this.events.push({ type: 'combat', on: true });
  }
  endCombat(silent = false) {
    const c = this.combat; const was = c.active;
    c.active = false; c.draw = []; c.hand = []; c.discard = []; c.exhaust = []; c.charge = 0; c.calm = 0;
    this.player.status.str = 0; this.player.status.empower = 0; this.player.status.venom = 0;
    // 저주 카드는 전투가 끝나도 덱에 남는다(run.deck에 들어가 있음)
    if (was && !silent) { this.say('전투가 끝났다 — 카드를 덱으로 거둬들인다', 'info'); this.events.push({ type: 'combat', on: false }); }
  }
  drawCard() {
    const c = this.combat;
    if (c.hand.length >= 8) return false;
    if (!c.draw.length) {
      if (!c.discard.length) return false;
      c.draw = this.rng.shuffle(c.discard); c.discard = [];
      this.say('덱을 다 썼다 — 버린 카드를 다시 섞는다', 'info'); this.events.push({ type: 'reshuffle' });
      if (this.hasRelic('hourglass')) { c.charge = Math.min(this.chargeCap, c.charge + 2); this.say('모래시계: 기세 +2', 'good'); }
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
      if (d > (card.range || 1)) return { ok: false, why: `사거리 밖 (${card.range})`, card };
      if (d > 1 && !this.los(p.x, p.y, tx, ty)) return { ok: false, why: '보이지 않는다', card };
      if (card.fx.dash && d > 1 && !this.dashPath(e, card.fx.dash)) return { ok: false, why: '돌진할 길이 없다', card };
      return { ok: true, card, e };
    }
    if (card.target === 'tile') {
      if (d > card.range || !this.isVisible(tx, ty)) return { ok: false, why: '사거리 밖', card };
      if (card.fx.blink && !this.free(tx, ty)) return { ok: false, why: '빈 칸이어야 한다', card };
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
    if (card.type === 'curse') { this.say(`${j(card.name, '을를')} 털어냈다`, 'info'); this.run.deck.splice(this.run.deck.indexOf(id), 1); c.exhaust.push(id); this.drawCard(); return true; }
    // 이동 효과 먼저
    if (f.dash && chk.e) { const path = this.dashPath(chk.e, f.dash) || []; for (const [x, y] of path) { const fx = p.x, fy = p.y; p.x = x; p.y = y; this.events.push({ type: 'move', ent: p, fx, fy, tx: p.x, ty: p.y, dash: true }); this.onEnterTile(p); } }
    if (f.blink) { const fx = p.x, fy = p.y; p.x = target[0]; p.y = target[1]; this.events.push({ type: 'blink', ent: p, fx, fy, tx: p.x, ty: p.y }); this.onEnterTile(p); }
    // 피해
    if (f.dmg != null) {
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
        for (let h = 0; h < (f.hits || 1); h++) {
          if (!e.alive) break;
          let dmg = f.dmg + (p.status.str || 0) + (this.hasRelic('whetstone') ? 1 : 0) + (p.status.empower || 0);
          if (f.backstab && this.isBehind(e)) { dmg += f.backstab; this.say('배후 공격!', 'good'); }
          if (e.ai.state === 'sleep') { dmg *= CFG.SURPRISE_MULT; this.say('기습!', 'good'); }
          const dealt = this.damage(e, dmg, p, { card: true, holy: !!f.holy });
          if (this.hasRelic('vampire_fang') && dealt > 0) this.heal(p, Math.max(1, Math.round(dealt * 0.15)));
          if (f.heal && card.type === 'atk') {}
          if (p.status.venom > 0) { this.addStatus(e, 'poison', 2); p.status.venom--; }
        }
        if (e.alive) {
          if (f.poison) this.addStatus(e, 'poison', f.poison + (this.hasRelic('serpent_eye') ? 1 : 0));
          if (f.burn) this.addStatus(e, 'burn', f.burn + (this.hasRelic('ember') ? 1 : 0));
          if (f.root) this.addStatus(e, 'root', f.root);
          if (f.knock) this.knockback(e, f.knock, card.target === 'self' ? [p.x, p.y] : [p.x, p.y]);
        }
        if (f.gold) { this.run.gold += f.gold; }
      }
      if (p.status.empower) p.status.empower = 0;
    }
    if (f.block) this.addBlock(p, f.block);
    if (f.heal) this.heal(p, f.heal);
    if (f.str) { p.status.str = (p.status.str || 0) + f.str; }
    if (f.empower) p.status.empower = (p.status.empower || 0) + f.empower;
    if (f.venom) p.status.venom = (p.status.venom || 0) + f.venom;
    if (f.thorns) p.status.thorns = { v: f.thorns, t: 3 };
    if (f.selfDmg) this.loseHp(p, f.selfDmg);
    if (f.retreat) this.retreat(p, f.retreat);
    if (f.charge) c.charge = Math.min(this.chargeCap + 2, c.charge + f.charge);
    if (f.stunAll) for (const e of this.enemies) if (e.alive && this.isVisible(e.x, e.y)) this.addStatus(e, 'stun', f.stunAll);
    if (f.cleanse) { const cur = c.hand.filter(h => CARDS[h].type === 'curse'); for (const h of cur) { c.hand.splice(c.hand.indexOf(h), 1); c.exhaust.push(h); this.run.deck.splice(this.run.deck.indexOf(h), 1); } if (cur.length) this.say(`저주 ${cur.length}장을 없앴다`, 'good'); }
    // 카드 이동
    (card.exhaust ? c.exhaust : c.discard).push(id);
    if (f.cycle) { const n = c.hand.length; c.discard.push(...c.hand); c.hand = []; for (let k = 0; k < n; k++) this.drawCard(); }
    const draws = 1 + (f.draw || 0); for (let k = 0; k < draws; k++) if (c.hand.length < this.handSize || k > 0) this.drawCard();
    return true;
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
        this.damage(e, 3 * left, this.player, { knock: true }); this.say(`벽에 부딪쳤다! (${3 * left})`, 'good');
        if (other && other !== this.player) this.damage(other, 2 * left, this.player, { knock: true });
        this.events.push({ type: 'shake', x: e.x, y: e.y });
        return;
      }
      const fx = e.x, fy = e.y; e.x = nx; e.y = ny; this.events.push({ type: 'move', ent: e, fx, fy, tx: e.x, ty: e.y, knock: true });
      if (this.tile(nx, ny) === T.GRASS) this.trampled[ny * this.level.W + nx] = 1;
    }
  }
  retreat(ent, n) {
    for (let k = 0; k < n; k++) {
      let best = null, bestD = -1; const foes = this.enemies.filter(e => e.alive && this.isVisible(e.x, e.y));
      if (!foes.length) return;
      for (const [dx, dy] of DIRS8) { const nx = ent.x + dx, ny = ent.y + dy; if (!canStep((x, y) => this.walkable(x, y), ent.x, ent.y, dx, dy) || this.entAt(nx, ny)) continue; const d = Math.min(...foes.map(e => cheb(nx, ny, e.x, e.y))); if (d > bestD) { bestD = d; best = [nx, ny]; } }
      if (!best) return; const fx = ent.x, fy = ent.y; ent.x = best[0]; ent.y = best[1]; this.events.push({ type: 'move', ent, fx, fy, tx: ent.x, ty: ent.y, dash: true }); this.onEnterTile(ent);
    }
  }

  // ───────── 피해 ─────────
  addBlock(ent, n) { ent.block += n; this.events.push({ type: 'block', x: ent.x, y: ent.y, n }); }
  heal(ent, n) { const before = ent.hp; ent.hp = Math.min(ent.maxHp, ent.hp + n); if (ent.hp > before) this.events.push({ type: 'heal', x: ent.x, y: ent.y, n: ent.hp - before }); }
  loseHp(ent, n) { ent.hp -= n; this.events.push({ type: 'dmg', x: ent.x, y: ent.y, n, ent }); if (ent.hp <= 0) this.onZero(ent, null, {}); }
  addStatus(ent, k, n) { ent.status[k] = (ent.status[k] || 0) + n; this.events.push({ type: 'status', x: ent.x, y: ent.y, k, n }); }

  // 피해 처리: 방어막 → 체력. 반환: 실제로 깎인 체력
  damage(dst, amount, src, opts = {}) {
    if (!dst.alive) return 0;
    let dmg = Math.max(0, Math.round(amount));
    if (dst.status.vuln) dmg = Math.round(dmg * 1.5);
    if (dst.kind === 'enemy') dmg = onEnemyDamaged(this, dst, dmg, src, opts);
    const absorbed = Math.min(dst.block, dmg); dst.block -= absorbed; dmg -= absorbed;
    dst.hp -= dmg;
    this.events.push({ type: 'dmg', x: dst.x, y: dst.y, n: dmg, blocked: absorbed, ent: dst, crit: opts.card && amount >= 12 });
    if (dst.kind === 'player' && src && src.kind === 'enemy') {
      if (dst.status.thorns?.t > 0) this.damage(src, dst.status.thorns.v, dst, { thorns: true });
      if (this.hasRelic('thorn_ring')) this.damage(src, 2, dst, { thorns: true });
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
    this.events.push({ type: 'death', ent: e });
    const g = Math.round((e.def.gold + (e.stolen || 0)) * (this.hasRelic('gold_tooth') ? 1.5 : 1));
    if (g > 0) this.items.push({ kind: 'gold', x: e.x, y: e.y, amount: g });
    if (this.rng.chance(e.def.family === 'common' ? 0.06 : 0.09)) this.items.push({ kind: 'potion', x: e.x, y: e.y });
    if (this.hasRelic('blood_vial')) this.heal(this.player, 2);
    this.say(`${j(e.def.name, '을를')} 쓰러뜨렸다`, 'good');
    if (e.rare) { this.run.rareKills++; this.pendingReward = { kind: 'rare', title: `희귀 몹 ${e.def.name} 처치!`, cards: this.rollCards(3, 'rare'), relic: this.rollRelic() }; }
    if (e.boss) {
      const rm = this.level.rooms.find(r => r.type === 'boss');
      if (rm) { const [x, y] = rm.exitCell; this.level.tiles[y * this.level.W + x] = T.EXIT; }
      this.heal(this.player, Math.round(this.player.maxHp * 0.3));
      this.pendingReward = { kind: 'boss', title: `${e.def.name} 격파 — 계단이 열렸다`, cards: this.rollCards(3, 'uncommon'), relics: [this.rollRelic(), this.rollRelic(), this.rollRelic()].filter((v, i, a) => v && a.indexOf(v) === i) };
      for (const x of this.enemies) if (x.alive && x.ai.summoned) { x.alive = false; this.events.push({ type: 'death', ent: x }); }
    }
  }

  rollCards(n, rarity) {
    const pool = cardPool({ cls: this.run.cls, tier: this.run.tier, rarity: rarity === 'rare' ? 'rare' : null }).filter(c => rarity === 'rare' || c.rarity !== 'rare');
    const out = []; const r = this.rng; let guard = 0;
    while (out.length < n && guard++ < 100) {
      // 직업 카드 가중치 2배, 지금 계층 드롭 가중치 1.5배
      const c = r.weighted(pool.map(c => [c, (c.cls ? 2 : 1) * (c.tier === this.run.tier ? 1.5 : 1)]));
      if (!out.includes(c.id)) out.push(c.id);
    }
    return out;
  }
  rollRelic() { const owned = new Set(this.run.relics); const pool = Object.values(RELICS).filter(r => !owned.has(r.id)); return pool.length ? this.rng.pick(pool).id : null; }

  // 보상 고르기 (UI에서 호출)
  resolveReward(choice) {
    const R = this.pendingReward; if (!R) return;
    if (R.kind === 'cards' || R.kind === 'rare' || R.kind === 'boss') {
      if (choice?.card) { this.run.deck.push(choice.card); this.say(`${j(CARDS[choice.card].name, '을를')} 덱에 넣었다`, 'good'); }
      else if (R.skipGold) { this.run.gold += R.skipGold; this.say(`건너뛰고 금화 ${R.skipGold}`, 'gold'); }
      const relic = choice?.relic || R.relic; if (relic && !this.hasRelic(relic)) { this.run.relics.push(relic); this.say(`유물: ${RELICS[relic].name} — ${RELICS[relic].text}`, 'gold'); if (relic === 'iron_heart') { this.player.maxHp += 12; this.player.hp += 12; } }
      if (R.kind === 'rare') this.run.gold += 40;
    } else if (R.kind === 'shrine') {
      if (choice?.remove) { const i = this.run.deck.indexOf(choice.remove); if (i >= 0) { this.run.deck.splice(i, 1); this.say(`${j(CARDS[choice.remove].name, '을를')} 덱에서 뺐다 (덱 압축)`, 'good'); } }
      else if (choice?.pray) { this.heal(this.player, Math.round(this.player.maxHp * 0.35)); this.say('제단의 빛이 상처를 메웠다', 'good'); }
      else if (choice?.buy && this.run.gold >= 60) { this.run.gold -= 60; const r = this.rollRelic(); if (r) { this.run.relics.push(r); this.say(`금화 60을 바쳐 유물을 얻었다: ${RELICS[r].name}`, 'gold'); if (r === 'iron_heart') { this.player.maxHp += 12; this.player.hp += 12; } } }
      else { this.pendingReward = null; return; }
      R.item.used = true;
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
    p.block = Math.floor(p.block * CFG.BLOCK_DECAY);
    for (const e of this.enemies) e.block = Math.floor(e.block * 0.5);
    this.updateFov();
    // 전투 상태
    const hostile = this.enemies.some(e => e.alive && e.ai.state === 'hunt' && (this.isVisible(e.x, e.y) || cheb(e.x, e.y, p.x, p.y) <= 2));
    if (!c.active && hostile) this.startCombat(false);
    else if (c.active) {
      c.charge = Math.min(this.chargeCap, c.charge + CFG.CHARGE_PER_TURN);
      c.calm = hostile ? 0 : c.calm + 1;
      if (c.calm >= CFG.COMBAT_CALM_TURNS) this.endCombat();
    } else if (this.run.turns % CFG.REGEN_EVERY === 0) this.heal(p, 1);
    // 다음 행동 예고
    for (const e of this.enemies) if (e.alive) planIntent(this, e);
  }

  tickStatus(ent) {
    const s = ent.status;
    if (s.poison > 0) { this.loseHpStatus(ent, s.poison, 'poison'); s.poison--; }
    if (s.burn > 0 && ent.alive) { this.loseHpStatus(ent, 2, 'burn'); s.burn--; }
    if (s.root > 0) s.root--;
    if (s.stun > 0 && ent.kind === 'player') s.stun--;
    if (s.thorns?.t > 0) s.thorns.t--;
    if (s.vuln > 0) s.vuln--;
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
      const it = this.itemAt(x, y); if (it && !(x === p.x && y === p.y) && it.kind !== 'chest' && it.kind !== 'shrine' && d[i] < bd) { bd = d[i]; best = [x, y]; }
    }
    return best;
  }
}

export { CARDS, CLASSES, RELICS, ENEMIES, TIERS, T, bline };
