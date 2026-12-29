import { j } from './josa.js';
// 적 AI.
// 공통 뼈대(모든 적): 잠 → 배회 → 추적 → (도망) 상태 기계. 감지는 플레이어 시야와 대칭.
// 공통 행동: melee(붙어서 때림), ranged(거리 유지하며 쏨).
// 계층 고유 행동: splitter·erratic·ambusher·thief(1), pack·charger(2), reviver·phaser·webber(3), curser·shield_front·smasher(4), mimic(5)
// 희귀·보스: 위 행동을 섞고, 주변 몹을 강화(오라)하거나 부른다.
import { astar, cheb, DIRS8, canStep, distanceMap } from '../engine/path.js';
import { CFG } from './config.js';
import { ENEMIES } from './data/enemies.js';
import { T } from './levelgen.js';

const R = (g, [a, b]) => g.rng.int(a, b);

// ───────── 이동 ─────────
function passFor(g, e) {
  return (x, y) => {
    if (!g.inb(x, y)) return false;
    if (e.def.ai === 'phaser' || e.def.ai === 'rare_death') { const t = g.tile(x, y); if (t === T.VOID) return false; if (x <= 0 || y <= 0 || x >= g.level.W - 1 || y >= g.level.H - 1) return false; }
    else if (!g.walkable(x, y)) return false;
    const o = g.enemyAt(x, y); return !o || o === e;
  };
}
function stepTo(g, e, x, y) {
  if (e.status.root > 0) return false;
  const fx = e.x, fy = e.y; if (x !== e.x) e.facing = Math.sign(x - e.x);
  e.x = x; e.y = y; g.events.push({ type: 'move', ent: e, fx, fy, tx: e.x, ty: e.y }); g.onEnterTile(e); return true;
}
function stepToward(g, e, tx, ty) {
  if (e.status.root > 0) return false;
  const pass = passFor(g, e);
  const path = astar(g.level.W, g.level.H, e.x, e.y, tx, ty, (x, y) => pass(x, y) && !(x === g.player.x && y === g.player.y), { maxNodes: 1500, adjacentOk: tx === g.player.x && ty === g.player.y });
  if (path && path.length) { const [x, y] = path[0]; if (x === g.player.x && y === g.player.y) return false; return stepTo(g, e, x, y); }
  // 막혔으면 가까워지는 아무 칸
  let best = null, bd = cheb(e.x, e.y, tx, ty);
  for (const [dx, dy] of DIRS8) { const nx = e.x + dx, ny = e.y + dy; if (!canStep(pass, e.x, e.y, dx, dy) || (nx === g.player.x && ny === g.player.y)) continue; const d = cheb(nx, ny, tx, ty); if (d < bd) { bd = d; best = [nx, ny]; } }
  return best ? stepTo(g, e, best[0], best[1]) : false;
}
function stepAway(g, e, fromX, fromY) {
  if (e.status.root > 0) return false; const pass = passFor(g, e);
  let best = null, bd = cheb(e.x, e.y, fromX, fromY);
  for (const [dx, dy] of DIRS8) { const nx = e.x + dx, ny = e.y + dy; if (!canStep(pass, e.x, e.y, dx, dy) || (nx === g.player.x && ny === g.player.y)) continue; const d = cheb(nx, ny, fromX, fromY) + g.rng.float() * 0.1; if (d > bd) { bd = d; best = [nx, ny]; } }
  return best ? stepTo(g, e, best[0], best[1]) : false;
}
const adj = (g, e) => cheb(e.x, e.y, g.player.x, g.player.y) === 1 && canStep((x, y) => g.walkable(x, y) || (x === g.player.x && y === g.player.y), e.x, e.y, Math.sign(g.player.x - e.x), Math.sign(g.player.y - e.y));
const sees = (g, e) => g.isVisible(e.x, e.y) && cheb(e.x, e.y, g.player.x, g.player.y) <= CFG.SIGHT + 1;
const dist = (g, e) => cheb(e.x, e.y, g.player.x, g.player.y);

// 몬스터 쪽 이점: 무리·오라·분노 보너스
function bonus(g, e) {
  let b = 0;
  if (e.def.ai === 'pack') b += g.enemies.filter(o => o !== e && o.alive && cheb(o.x, o.y, g.player.x, g.player.y) === 1).length;
  if (!e.rare && !e.boss && g.enemies.some(o => o.alive && (o.rare || o.boss) && cheb(o.x, o.y, e.x, e.y) <= CFG.RARE_AURA_RADIUS)) b += 1;
  if (e.status.rage > 0) b += 2;
  return b;
}
function hit(g, e, dmg, opts = {}) {
  if (!e.alive) return 0;
  if (g.player.x !== e.x) e.facing = Math.sign(g.player.x - e.x);
  g.events.push({ type: 'attack', ent: e, tx: g.player.x, ty: g.player.y });
  let total = Math.max(1, Math.round((dmg + bonus(g, e)) * CFG.ENEMY_DMG_MULT)); if (e.status.weak > 0) total = Math.floor(total * 0.7);
  const dealt = g.damage(g.player, total, e, opts);
  if (e.def.poison && dealt > 0) { const cur = g.player.status.poison || 0; if (cur < e.def.poison + 1) g.addStatus(g.player, 'poison', Math.min(e.def.poison, e.def.poison + 1 - cur)); }
  if (e.def.drain && dealt > 0) g.heal(e, dealt);
  return dealt;
}
function melee(g, e) { if (adj(g, e)) { hit(g, e, R(g, e.def.dmg)); return true; } return stepToward(g, e, g.player.x, g.player.y); }
function ranged(g, e, { range = e.def.range || 4, keep = e.def.keep || 3, kind = 'stone' } = {}) {
  const d = dist(g, e);
  if (d <= 1 && stepAway(g, e, g.player.x, g.player.y)) return true;
  if (d <= range && sees(g, e) && g.los(e.x, e.y, g.player.x, g.player.y)) { g.events.push({ type: 'proj', fx: e.x, fy: e.y, tx: g.player.x, ty: g.player.y, kind }); hit(g, e, R(g, e.def.dmg)); return true; }
  if (d < keep) return stepAway(g, e, g.player.x, g.player.y);
  return stepToward(g, e, g.player.x, g.player.y);
}
function summon(g, e, id, n, near = e) {
  let made = 0;
  for (const [dx, dy] of g.rng.shuffle([...DIRS8, [2, 0], [-2, 0], [0, 2], [0, -2]])) { if (made >= n) break; const x = near.x + dx, y = near.y + dy; if (g.free(x, y)) { const s = g.spawn(id, x, y, { state: 'hunt' }); s.ai.summoned = true; s.ai.lastSeen = [g.player.x, g.player.y]; g.events.push({ type: 'summon', x, y }); made++; } }
  return made;
}
function lineTo(g, e, maxLen) { // 플레이어까지 8방향 직선이면 그 칸들
  const dx = g.player.x - e.x, dy = g.player.y - e.y; if (!(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return null;
  const sx = Math.sign(dx), sy = Math.sign(dy); const n = Math.max(Math.abs(dx), Math.abs(dy)); if (n < 2 || n > maxLen) return null;
  const cells = []; for (let k = 1; k <= n + 1; k++) { const x = e.x + sx * k, y = e.y + sy * k; if (!g.walkable(x, y)) break; cells.push([x, y]); }
  if (cells.length < n) return null; return cells;
}
function windup(g, e, kind, cells, dmg, label) { e.ai.windup = { kind, cells, dmg, label }; g.events.push({ type: 'windup', ent: e, cells }); g.say(`${e.def.name}: ${label}`, 'warn'); }
function release(g, e) {
  const w = e.ai.windup; e.ai.windup = null;
  if (w.kind === 'charge') {
    // 직선 돌진: 플레이어나 장애물에 닿을 때까지
    let last = [e.x, e.y]; let hitP = false;
    for (const [x, y] of w.cells) { if (x === g.player.x && y === g.player.y) { hitP = true; break; } if (!g.free(x, y)) break; last = [x, y]; }
    if (last[0] !== e.x || last[1] !== e.y) { const fx = e.x, fy = e.y; e.x = last[0]; e.y = last[1]; g.events.push({ type: 'move', ent: e, fx, fy, tx: e.x, ty: e.y, dash: true }); }
    if (hitP) { hit(g, e, R(g, w.dmg)); g.knockback(g.player, 1, [e.x, e.y]); g.events.push({ type: 'shake', x: g.player.x, y: g.player.y, big: true }); }
    else { g.say(`${e.def.name}의 돌진이 빗나갔다 — 비틀거린다`, 'good'); e.status.stun = 1; }
    return;
  }
  // 범위 공격: 표시된 칸에 아직 서 있으면 맞는다
  g.events.push({ type: 'area', x: w.cells[0][0], y: w.cells[0][1], cells: w.cells, kind: w.kind === 'flames' ? 'fire' : w.kind === 'shadow' ? 'shadow' : 'smash' });
  if (w.cells.some(([x, y]) => x === g.player.x && y === g.player.y)) { hit(g, e, R(g, w.dmg)); g.events.push({ type: 'shake', big: true }); }
  else g.say('피했다!', 'good');
}
const around = (cx, cy, r) => { const out = []; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) out.push([cx + x, cy + y]); return out; };

// ───────── 감지 (공통) ─────────
function perceive(g, e) {
  const st = e.ai.state;
  if (st === 'disguised' || st === 'bones') return;
  const see = sees(g, e);
  if (st === 'sleep') {
    if (!see) return;
    let p = 0.18 + Math.max(0, 6 - dist(g, e)) * 0.07; if (g.hasRelic('lantern')) p -= 0.06; if (g.run.cls === 'rogue') p -= 0.08;
    if (g.rng.chance(p)) wake(g, e);
    return;
  }
  if (see) { if (st !== 'hunt' && st !== 'flee') { if (st === 'wander' && !g.rng.chance(0.75)) return; wake(g, e); } e.ai.lastSeen = [g.player.x, g.player.y]; e.ai.lost = 0; }
  else if (st === 'hunt') {
    // 놓쳐도 한동안은 발소리를 따라 끝까지 쫓아온다 (벽 뒤에 숨어 한 대씩 치기 방지)
    e.ai.lost++;
    if (e.ai.lost <= CFG.CHASE_TURNS) e.ai.lastSeen = [g.player.x, g.player.y];
    else if (e.ai.lost > CFG.CHASE_TURNS + 6) { e.ai.state = 'wander'; e.ai.wanderTo = null; }
  }
}
export function wake(g, e) {
  if (e.ai.state === 'hunt') return;
  e.ai.state = 'hunt'; e.ai.lastSeen = [g.player.x, g.player.y]; e.ai.lost = 0; g.events.push({ type: 'alert', ent: e });
  // 희귀 몹·보스가 깨면 호위가 같이 깬다
  if (e.rare || e.boss) for (const o of g.enemies) if (o.alive && o.ai.leader === e.id) wake(g, o);
  if (e.def.ai === 'pack' || e.def.ai === 'rare_chief') for (const o of g.enemies) if (o.alive && o !== e && (o.def.ai === 'pack' || o.def.ai === 'ranged') && cheb(o.x, o.y, e.x, e.y) <= 8 && o.ai.state !== 'hunt') { o.ai.state = 'hunt'; o.ai.lastSeen = [g.player.x, g.player.y]; g.events.push({ type: 'alert', ent: o }); }
}
function wander(g, e) {
  // 호위는 대장을 따라다닌다
  if (e.ai.leader) { const L = g.enemies.find(o => o.id === e.ai.leader && o.alive); if (L) { if (cheb(e.x, e.y, L.x, L.y) > 2) stepToward(g, e, L.x, L.y); return; } }
  if (!e.ai.wanderTo || (e.x === e.ai.wanderTo[0] && e.y === e.ai.wanderTo[1]) || g.rng.chance(0.03)) { const rm = g.rng.pick(g.level.rooms); e.ai.wanderTo = g.rng.pick(rm.cells); }
  if (g.rng.chance(0.85)) stepToward(g, e, e.ai.wanderTo[0], e.ai.wanderTo[1]);
}

// ───────── 행동 표 ─────────
const B = {
  melee, ranged: (g, e) => ranged(g, e),
  erratic: (g, e) => { if (g.rng.chance(0.45)) { const [dx, dy] = g.rng.pick(DIRS8); if (canStep(passFor(g, e), e.x, e.y, dx, dy) && !(e.x + dx === g.player.x && e.y + dy === g.player.y)) return stepTo(g, e, e.x + dx, e.y + dy); } return melee(g, e); },
  splitter: melee,
  ambusher: (g, e) => { if (e.ai.hidden && adj(g, e)) { e.ai.hidden = false; g.say(`${j(e.def.name, '이가')} 풀숲에서 튀어나왔다!`, 'bad'); hit(g, e, Math.round(R(g, e.def.dmg) * 1.5)); return true; } return melee(g, e); },
  thief: (g, e) => {
    if (e.ai.state === 'flee') { if (!sees(g, e)) { e.ai.gone = (e.ai.gone || 0) + 1; if (e.ai.gone > 6) { e.alive = false; g.events.push({ type: 'vanish', ent: e }); g.say(`${j(e.def.name, '이가')} 금화 ${e.stolen}개를 들고 사라졌다`, 'bad'); } } return stepAway(g, e, g.player.x, g.player.y); }
    if (adj(g, e)) { const d = hit(g, e, R(g, e.def.dmg)); if (d > 0 && g.run.gold > 0) { const s = Math.min(g.run.gold, g.rng.int(10, 25) * g.run.tier); g.run.gold -= s; e.stolen = (e.stolen || 0) + s; g.say(`${j(e.def.name, '이가')} 금화 ${s}개를 훔쳤다!`, 'bad'); e.ai.state = 'flee'; } return true; }
    return stepToward(g, e, g.player.x, g.player.y);
  },
  pack: (g, e) => {
    const allies = g.enemies.filter(o => o !== e && o.alive && o.ai.state === 'hunt' && cheb(o.x, o.y, g.player.x, g.player.y) <= 4).length;
    if (adj(g, e)) { hit(g, e, R(g, e.def.dmg)); return true; }
    if (allies === 0 && dist(g, e) <= 3 && e.hp < e.maxHp) return stepAway(g, e, g.player.x, g.player.y); // 혼자 다쳤으면 물러나 동료를 기다림
    // 옆구리 노리기: 동료와 반대쪽 빈 칸으로
    const cand = DIRS8.map(([dx, dy]) => [g.player.x + dx, g.player.y + dy]).filter(([x, y]) => g.free(x, y));
    if (cand.length) { const others = g.enemies.filter(o => o !== e && o.alive && cheb(o.x, o.y, g.player.x, g.player.y) <= 2);
      cand.sort((a, b) => score(b) - score(a)); function score([x, y]) { return others.reduce((s, o) => s + cheb(x, y, o.x, o.y), 0) - cheb(x, y, e.x, e.y) * 0.6; }
      return stepToward(g, e, cand[0][0], cand[0][1]); }
    return stepToward(g, e, g.player.x, g.player.y);
  },
  charger: (g, e, cdmg = e.def.chargeDmg || [e.def.dmg[0] * 2, e.def.dmg[1] * 2]) => {
    if (adj(g, e)) { hit(g, e, R(g, e.def.dmg)); return true; }
    if (!(e.ai.cd.charge > 0)) { const cells = lineTo(g, e, 5); if (cells && sees(g, e)) { windup(g, e, 'charge', cells, cdmg, '돌진 준비! (붉은 줄에서 비켜서라)'); e.ai.cd.charge = 4; return true; } }
    return stepToward(g, e, g.player.x, g.player.y);
  },
  reviver: melee,
  phaser: melee,
  webber: (g, e) => {
    const d = dist(g, e);
    if (!(e.ai.cd.web > 0) && d >= 2 && d <= (e.def.range || 4) && sees(g, e) && g.los(e.x, e.y, g.player.x, g.player.y)) {
      g.events.push({ type: 'proj', fx: e.x, fy: e.y, tx: g.player.x, ty: g.player.y, kind: 'web' }); g.addStatus(g.player, 'root', 2); g.say('거미줄에 묶였다! (속박 2 — 카드는 쓸 수 있다)', 'bad'); e.ai.cd.web = 6;
      for (const [dx, dy] of DIRS8) if (g.rng.chance(0.3) && g.walkable(g.player.x + dx, g.player.y + dy)) g.webs[(g.player.y + dy) * g.level.W + g.player.x + dx] = 1;
      return true;
    }
    return melee(g, e);
  },
  curser: (g, e) => {
    const d = dist(g, e);
    if (d <= 1 && !(e.ai.cd.tele > 0)) { teleportAway(g, e, 4, 6); e.ai.cd.tele = 5; return true; }
    if (!(e.ai.cd.curse > 0) && d <= (e.def.range || 5) && sees(g, e)) { curse(g, e); e.ai.cd.curse = 6; return true; }
    return ranged(g, e, { kind: 'shadow', keep: e.def.keep || 4 });
  },
  shield_front: (g, e) => melee(g, e),
  smasher: (g, e) => {
    if (dist(g, e) <= 2 && !(e.ai.cd.smash > 0) && sees(g, e)) { windup(g, e, 'smash', around(g.player.x, g.player.y, 1), e.def.smashDmg, '내려찍기 준비! (붉은 칸에서 벗어나라)'); e.ai.cd.smash = 3; return true; }
    return melee(g, e);
  },
  mimic: melee,

  // 희귀 몹
  rare_chief: (g, e) => {
    if (!e.ai.cried) { e.ai.cried = true; for (const o of g.enemies) if (o.alive && cheb(o.x, o.y, e.x, e.y) <= 8) { o.status.rage = 6; wake(g, o); } g.say('고블린 두목의 함성! 주변 몹이 격분했다 (+2 피해)', 'bad'); g.events.push({ type: 'roar', ent: e }); return true; }
    if (!(e.ai.cd.call > 0) && e.hp < e.maxHp * 0.5) { summon(g, e, 'goblin_scout', 2); e.ai.cd.call = 99; g.say('고블린 두목이 부하를 불렀다', 'bad'); return true; }
    return B.charger(g, e);
  },
  rare_knight: (g, e) => {
    if (adj(g, e) && !(e.ai.cd.cleave > 0)) { const fx = Math.sign(g.player.x - e.x), fy = Math.sign(g.player.y - e.y); const cells = [[e.x + fx, e.y + fy], [e.x + fx + fy, e.y + fy + fx], [e.x + fx - fy, e.y + fy - fx], [e.x + fx * 2, e.y + fy * 2]]; windup(g, e, 'smash', cells, [12, 16], '대검을 크게 치켜들었다!'); e.ai.cd.cleave = 3; return true; }
    return melee(g, e);
  },
  rare_death: (g, e) => {
    if (!e.ai.summoned2 && e.hp < e.maxHp * 0.5) { e.ai.summoned2 = true; summon(g, e, 'skeleton', 2); g.say('죽음의 기사가 해골을 일으켰다', 'bad'); return true; }
    if (dist(g, e) <= 1 && !(e.ai.cd.sweep > 0)) { windup(g, e, 'shadow', around(e.x, e.y, 1), [14, 19], '낫을 크게 휘두르려 한다! (주변 1칸)'); e.ai.cd.sweep = 3; return true; }
    return melee(g, e);
  },
  rare_hoarder: (g, e) => {
    if (dist(g, e) <= 2 && !(e.ai.cd.smash > 0)) { windup(g, e, 'smash', around(g.player.x, g.player.y, 1), [15, 20], '금화 더미를 들어 올렸다!'); e.ai.cd.smash = 3; return true; }
    if (adj(g, e)) { const d = hit(g, e, R(g, e.def.dmg)); if (d > 0 && g.run.gold > 0) { const s = Math.min(g.run.gold, 20); g.run.gold -= s; e.stolen = (e.stolen || 0) + s; g.heal(e, s); g.say(`탐욕의 화신이 금화 ${s}를 삼키고 회복했다`, 'bad'); } return true; }
    return stepToward(g, e, g.player.x, g.player.y);
  },

  // 보스
  boss_slime: (g, e) => {
    const ph = e.hp / e.maxHp; e.ai.phase = e.ai.phase || 0;
    if ((ph < 0.66 && e.ai.phase < 1) || (ph < 0.33 && e.ai.phase < 2)) { e.ai.phase++; summon(g, e, 'slime', 3); g.say('거대 슬라임이 갈라졌다!', 'bad'); return true; }
    if (dist(g, e) <= 3 && !(e.ai.cd.slam > 0)) { windup(g, e, 'smash', around(g.player.x, g.player.y, 1), [7, 10], '몸을 부풀린다! (붉은 칸에서 벗어나라)'); e.ai.cd.slam = 3; return true; }
    return melee(g, e);
  },
  boss_orc: (g, e) => {
    const ph = e.hp / e.maxHp; e.ai.phase = e.ai.phase || 0;
    if ((ph < 0.6 && e.ai.phase < 1) || (ph < 0.3 && e.ai.phase < 2)) { e.ai.phase++; summon(g, e, 'orc_grunt', 2); e.status.rage = 5; g.say('오크 족장의 전투 함성! 졸병이 몰려온다', 'bad'); g.events.push({ type: 'roar', ent: e }); return true; }
    return B.charger(g, e);
  },
  boss_necro: (g, e) => {
    const minions = g.enemies.filter(o => o.alive && o.ai.summoned).length;
    if (!(e.ai.cd.raise > 0) && minions < 4) { summon(g, e, 'skeleton', 2); e.ai.cd.raise = 5; g.say('사령술사가 해골을 일으킨다', 'bad'); return true; }
    if (dist(g, e) <= 1 && !(e.ai.cd.tele > 0)) { teleportAway(g, e, 4, 7); e.ai.cd.tele = 4; return true; }
    return ranged(g, e, { range: 6, keep: 4, kind: 'necro' });
  },
  boss_witch: (g, e) => {
    const ph = e.hp / e.maxHp; e.ai.phase = e.ai.phase || 0;
    if (ph < 0.5 && e.ai.phase < 1) { e.ai.phase = 1; summon(g, e, 'wraith', 2); g.say('그림자 여왕이 원혼을 부른다', 'bad'); return true; }
    if (!(e.ai.cd.flames > 0) && sees(g, e)) { const cells = around(g.player.x, g.player.y, 2).filter(([x, y]) => g.walkable(x, y) && g.rng.chance(0.42)); cells.push([g.player.x, g.player.y]); windup(g, e, 'shadow', cells, [10, 14], '발밑에 그림자 불꽃이 번진다!'); e.ai.cd.flames = 3; return true; }
    return B.curser(g, e);
  },
  boss_demon: (g, e) => {
    const ph = e.hp / e.maxHp; e.ai.phase = e.ai.phase || 0;
    if (ph < 0.66 && e.ai.phase < 1) { e.ai.phase = 1; curse(g, e); curse(g, e); g.say('마왕: "가져가는 만큼, 내놓아라."', 'title'); return true; }
    if (ph < 0.33 && e.ai.phase < 2) { e.ai.phase = 2; summon(g, e, 'ash_wraith', 3); e.speedBoost = 1.5; g.say('마왕의 몸에서 재의 원혼이 쏟아진다 — 마왕이 빨라졌다', 'bad'); return true; }
    if (e.ai.phase >= 1 && !(e.ai.cd.cross > 0) && sees(g, e)) { const cells = []; for (let k = -6; k <= 6; k++) { cells.push([g.player.x + k, g.player.y]); if (k) cells.push([g.player.x, g.player.y + k]); } windup(g, e, 'flames', cells.filter(([x, y]) => g.walkable(x, y)), [14, 20], '지옥불 십자가! (가로·세로 줄에서 벗어나라)'); e.ai.cd.cross = 4; return true; }
    return B.charger(g, e, [16, 22]);
  },
};
function teleportAway(g, e, min, max) {
  const cells = []; for (let y = -max; y <= max; y++) for (let x = -max; x <= max; x++) { const nx = g.player.x + x, ny = g.player.y + y; const d = cheb(nx, ny, g.player.x, g.player.y); if (d >= min && d <= max && g.free(nx, ny) && g.los(nx, ny, g.player.x, g.player.y)) cells.push([nx, ny]); }
  if (!cells.length) return false; const [x, y] = g.rng.pick(cells); const fx = e.x, fy = e.y; e.x = x; e.y = y; g.events.push({ type: 'blink', ent: e, fx, fy, tx: e.x, ty: e.y }); return true;
}
function curse(g, e) {
  const id = g.rng.chance(0.5) ? 'z_doubt' : 'z_rot'; g.addCardToDeck(id, 'draw');
  g.events.push({ type: 'proj', fx: e.x, fy: e.y, tx: g.player.x, ty: g.player.y, kind: 'curse' });
  g.say(`${j(e.def.name, '이가')} 저주를 걸었다 — 덱에 ${id === 'z_doubt' ? "'의심'이" : "'부패'가"} 섞였다`, 'bad');
}

// ───────── 한 턴 ─────────
// 반드시 bind 해야 하는 행동(희귀 몹 일부가 다른 행동을 빌려 씀)
B.rare_golden = (g, e) => {
  if (!(e.ai.cd.drip > 0) && e.hp > 12) { e.hp -= 6; summon(g, e, 'slime', 1); e.ai.cd.drip = 4; g.say('황금 슬라임에서 슬라임이 흘러내렸다', 'warn'); return true; }
  if (e.hp < e.maxHp * 0.35 && dist(g, e) <= 3) return stepAway(g, e, g.player.x, g.player.y);
  if (dist(g, e) <= 2 && !(e.ai.cd.smash > 0)) { windup(g, e, 'smash', around(g.player.x, g.player.y, 1), [8, 11], '황금 덩어리가 출렁인다!'); e.ai.cd.smash = 3; return true; }
  return melee(g, e);
};

export function enemyTurn(g, e) {
  for (const k in e.ai.cd) if (e.ai.cd[k] > 0) e.ai.cd[k]--;
  if (e.ai.state === 'bones') { e.ai.revive--; if (e.ai.revive <= 0) { if (g.entAt(e.x, e.y) && g.entAt(e.x, e.y) !== e) { e.ai.revive = 1; return; } e.ai.state = 'hunt'; e.hp = Math.ceil(e.maxHp / 2); g.say(`${j(e.def.name, '이가')} 다시 일어났다!`, 'bad'); g.events.push({ type: 'revive', ent: e }); } return; }
  if (e.ai.state === 'disguised') return;
  if (e.status.stun > 0) { e.status.stun--; return; }
  if (e.status.frozen > 0) { e.status.frozen--; return; }
  if (e.ai.windup) { release(g, e); return; }
  perceive(g, e);
  const st = e.ai.state;
  if (st === 'sleep') return;
  if (st === 'wander') { if (e.def.ai === 'ambusher' && [T.GRASS, T.WATER].includes(g.tile(e.x, e.y))) { e.ai.hidden = true; return; } wander(g, e); return; }
  if (st === 'flee' && e.def.ai !== 'thief') { if (!stepAway(g, e, g.player.x, g.player.y)) melee(g, e); return; }
  // 추적: 플레이어를 못 보면 마지막 위치로
  if (st === 'hunt' && !sees(g, e) && e.ai.lastSeen && !(e.def.ai === 'phaser') && !adj(g, e)) { const [lx, ly] = e.ai.lastSeen; if (e.x === lx && e.y === ly) { e.ai.lost += 2; return; } stepToward(g, e, lx, ly); return; }
  (B[e.def.ai] || melee)(g, e);
}

// 다음 행동 예고 (머리 위 아이콘 + 바닥 표시)
export function planIntent(g, e) {
  const st = e.ai.state;
  if (st === 'sleep') { e.intent = { icon: 'zzz' }; return; }
  if (st === 'disguised' || st === 'bones') { e.intent = st === 'bones' ? { icon: 'skull', text: `${e.ai.revive}턴 뒤 부활` } : null; return; }
  if (st === 'wander') { e.intent = null; return; }
  if (e.ai.windup) { e.intent = { icon: e.ai.windup.kind === 'charge' ? 'charge' : 'sword', dmg: e.ai.windup.dmg, cells: e.ai.windup.cells, danger: true }; return; }
  if (e.status.stun > 0 || e.status.frozen > 0) { e.intent = { icon: 'stun' }; return; }
  if (st === 'flee') { e.intent = { icon: 'flee' }; return; }
  const ai = e.def.ai; const b = bonus(g, e);
  const wk = (v) => e.status.weak > 0 ? Math.floor(v * 0.7) : v;
  const d = [wk(e.def.dmg[0] + b), wk(e.def.dmg[1] + b)];
  if (adj(g, e)) e.intent = { icon: 'sword', dmg: d };
  else if ((ai === 'ranged' || ai === 'boss_necro' || ai === 'curser' || ai === 'boss_witch') && sees(g, e)) e.intent = { icon: 'bow', dmg: d };
  else if (ai === 'webber' && !(e.ai.cd.web > 1)) e.intent = { icon: 'web' };
  else e.intent = { icon: 'alert', dmg: d, move: true };
}

// 맞았을 때: 깨어남, 분열, 정면 방패, 매복 해제, 미믹 정체
export function onEnemyDamaged(g, e, dmg, src, opts) {
  if (e.ai.state === 'disguised') { e.ai.state = 'hunt'; g.say('상자가 아니었다! 미믹이다!', 'bad'); g.events.push({ type: 'alert', ent: e }); hit(g, e, R(g, e.def.dmg)); return dmg; }
  if (e.ai.state === 'sleep' || e.ai.state === 'wander') wake(g, e);
  e.ai.hidden = false;
  if ((e.def.ai === 'shield_front' || e.def.ai === 'rare_knight') && src === g.player && !opts.knock && !opts.thorns && !opts.trap && !opts.sanct && dmg > 0 && !(e.status.mark > 0) && !(e.status.frozen > 0) && !(e.status.stun > 0)) {
    const fx = e.facing || 1; const fromFront = Math.sign(g.player.x - e.x) === fx || g.player.x === e.x;
    if (fromFront && e.ai.state === 'hunt') { const before = dmg; dmg = Math.round(dmg * 0.3); g.say(`방패에 막혔다 (${before}→${dmg}) — 옆이나 뒤로 돌아가라`, 'warn'); g.events.push({ type: 'block', x: e.x, y: e.y, n: before - dmg }); }
  }
  if (e.def.ai === 'splitter' && dmg > 0 && dmg < e.hp && e.hp - dmg >= 8 && (e.ai.gen || 0) < 1) {
    const left = e.hp - dmg; const half = Math.floor(left / 2);
    const cell = DIRS8.map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => g.free(x, y));
    if (cell) { e.hp = left - half + dmg; const s = g.spawn('slime', cell[0], cell[1], { state: 'hunt' }); s.hp = half; s.maxHp = Math.max(half, 6); s.ai.gen = (e.ai.gen || 0) + 1; e.ai.gen = s.ai.gen; s.ai.lastSeen = [g.player.x, g.player.y]; g.events.push({ type: 'summon', x: cell[0], y: cell[1] }); g.say('슬라임이 갈라졌다', 'warn'); }
  }
  return dmg;
}

export function onEnemyDeath(g, e, opts) {
  if ((e.def.ai === 'reviver' || (e.def.ai === 'rare_knight' && !e.ai.revivedOnce)) && !opts.holy && e.ai.state !== 'bones') {
    if (e.def.ai === 'rare_knight') e.ai.revivedOnce = true;
    e.ai.state = 'bones'; e.ai.revive = 4; e.hp = 0; e.ai.windup = null; e.intent = { icon: 'skull', text: '4턴 뒤 부활' };
    g.say(`${j(e.def.name, '이가')} 뼈 무더기가 되었다 — 4턴 안에 부수지 않으면 다시 일어난다 (부딪쳐서 부수기)`, 'warn');
    g.events.push({ type: 'bones', ent: e });
    return 'revive';
  }
}

export { ENEMIES };
void distanceMap;
