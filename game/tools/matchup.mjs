// 덱 방향(아키타입) × 적 상성표.
// 직업마다 덱 방향 3개 + 시작 덱만 쓴 기준선을 만들어, 계층별 적 무리와 맞붙여 본다.
// 봇이 카드 효과를 대충 이해하고 쓰므로 절대값보다 "덱끼리, 적끼리의 차이"를 본다.
// 사용: node tools/matchup.mjs [판 수=8] [직업] [--tier N]
import { Game, CARDS, CLASSES, ENEMIES, TIERS, T } from '../src/game/game.js';
import { ARCHES } from '../src/game/data/cards.js';
import { cheb, DIRS8 } from '../src/engine/path.js';

const argv = process.argv.slice(2);
const N = +(argv.find(a => /^\d+$/.test(a)) || 8);
const onlyCls = argv.find(a => CLASSES[a]);
const onlyTier = argv.includes('--tier') ? +argv[argv.indexOf('--tier') + 1] : 0;
const POWERS = ['inertia', 'slamPow', 'fortify', 'barricade', 'scar', 'plague', 'trapPow', 'farPow', 'sanctPow', 'overflow', 'retri'];

// ── 덱 만들기: 시작 9장 + 그 방향 카드(계층이 깊을수록 더 많이, 앞쪽 카드부터 2장씩) + 공용 몇 장
function archDeck(cls, arch, tier) {
  const deck = [...CLASSES[cls].deck];
  if (!arch) { for (let k = 0; k < tier; k++) deck.push(['c_guard', 'c_javelin', 'c_sunder', 'c_focus', 'c_solid'][k]); return deck; }
  const cards = Object.values(CARDS).filter(c => c.cls === cls && c.arch === arch).map(c => c.id);
  const want = 3 + tier * 1.5;
  for (let k = 0; deck.length - 9 < want; k++) deck.push(cards[k % cards.length]);
  return deck;
}

// ── 싸움터: 진짜 층을 만들고 적을 다 지운 뒤, 넓은 방에 상대를 풀어 놓는다
function arena(cls, deck, tier, group, seed) {
  const g = new Game({ cls, seed, startTier: tier, startFloor: 1 });
  g.run.deck = [...deck]; g.combat.draw = g.rng.shuffle([...deck]); g.combat.hand = []; g.combat.discard = []; g.combat.exhaust = [];
  g.run.level = 1 + (tier - 1) * 3; g.player.maxHp = CLASSES[cls].hp + (g.run.level - 1) * 4; g.player.hp = g.player.maxHp;
  g.enemies = []; g.items = []; g.boss = null; g.spawnTarget = 0; g.respawnClock = -1e9;
  const L = g.level; const room = [...L.rooms].filter(r => r.type === 'normal').sort((a, b) => b.cells.length - a.cells.length)[0];
  // 방 한가운데에 나, 4~6칸 떨어진 곳에 적
  const p = g.player; const c = room.cells.filter(([x, y]) => g.free(x, y)).sort((a, b) => cheb(a[0], a[1], room.center[0], room.center[1]) - cheb(b[0], b[1], room.center[0], room.center[1]))[0];
  p.x = c[0]; p.y = c[1];
  const spots = []; for (let r = 4; r <= 7 && spots.length < 12; r++) for (const [x, y] of room.cells) if (cheb(x, y, p.x, p.y) === r && g.free(x, y)) spots.push([x, y]);
  if (spots.length < group.length) return null;
  const foes = group.map((id, k) => { const s = spots[k * 2 % spots.length]; const e = g.spawn(id, s[0], s[1], { state: 'hunt' }); e.ai.lastSeen = [p.x, p.y]; e.ai.lost = 0; if (ENEMIES[id].family === 'rare') e.rare = true; return e; });
  g.updateFov(); g.combat.charge = 2; g.startCombat(false); g.events.length = 0; g.log.length = 0;
  for (const e of g.enemies) if (e.alive) { /* 다음 행동 예고 */ }
  return { g, foes };
}

// ── 봇: 카드마다 "지금 이 적에게 얼마나 들어가나"를 어림해 가장 좋은 걸 쓴다
function estDmg(g, card, e) {
  const p = g.player, f = card.fx; const dist = cheb(p.x, p.y, e.x, e.y);
  let d = (f.dmg || 0) + (f.blockDmg ? p.block : 0) + (p.status.str || 0) + (p.status.empower || 0);
  if (f.momDmg) d += (p.status.mom || 0) * f.momDmg + (f.dash ? Math.max(0, dist - 1) * f.momDmg : 0);
  if (f.missing) d += Math.floor((p.maxHp - p.hp) / f.missing);
  if (f.far) d += f.far * dist; if (p.status.farPow && dist >= 4) d += p.status.farPow;
  if (f.faithDmg) d += (p.status.faith || 0) * f.faithDmg;
  if (f.poisonBurst) d += (e.status.poison || 0) * f.poisonBurst;
  if (f.burnBurst) d += (e.status.burn || 0) * f.burnBurst;
  if (f.backstab && g.isBehind(e)) d += f.backstab;
  if (f.execute && e.hp <= e.maxHp / 2) d *= f.execute;
  if (e.status.mark > 0) d *= f.markX || 1.5;
  if (e.status.frozen > 0) d *= f.frozenX || 1.25; else if (f.frozenX && e.status.root > 0) d *= f.frozenX;
  if (e.def.armor && d > 0) d = Math.max(1, d - e.def.armor);
  d *= f.hits || 1;
  if (f.poison) d += f.poison * 1.8; if (f.burn) d += f.burn * 1.6;
  if (f.burnX2) d += (e.status.burn || 0) * 2;
  if (f.knock) d += 2; if (f.stun || f.root) d += 3;
  return Math.min(d, e.hp + 4);
}
function botCombat(g, foes) {
  const p = g.player, c = g.combat, L = g.level;
  const live = foes.filter(e => e.alive && e.ai.state !== 'bones');
  const bones = g.enemies.find(e => e.alive && e.ai.state === 'bones');
  if (p.hp < p.maxHp * 0.3 && g.run.potions > 0) return g.act({ type: 'potion' });
  const near = live.filter(e => cheb(e.x, e.y, p.x, p.y) <= 1);
  const incoming = live.reduce((s, e) => s + ((e.intent?.dmg && (cheb(e.x, e.y, p.x, p.y) <= 2 || (e.def.range || 0) > 1)) ? e.intent.dmg[1] : 0), 0);
  const hand = c.hand.map((id, i) => [i, CARDS[id]]).filter(([, k]) => k.cost <= c.charge);
  const tryCard = (i, t) => g.cardCheck(i, t).ok && g.act({ type: 'card', index: i, target: t });
  // 1) 지속 카드
  for (const [i, k] of hand) if (POWERS.some(x => k.fx[x] && !p.status[x]) && live.length) { if (tryCard(i)) return true; }
  // 2) 준비 카드
  for (const [i, k] of hand) {
    const f = k.fx;
    if (k.type === 'curse') continue;
    if (f.mark) { const t = [...live].sort((a, b) => b.hp - a.hp).find(e => !(e.status.mark > 0)); if (t && tryCard(i, [t.x, t.y])) return true; }
    if (f.venom && !p.status.venom && live.length) { if (tryCard(i)) return true; }
    if (f.freeze) { const t = [...live].filter(e => !(e.status.frozen > 0)).sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y))[0]; if (t && cheb(t.x, t.y, p.x, p.y) <= 2 && tryCard(i, [t.x, t.y])) return true; }
    if (f.freezeRooted && live.some(e => e.status.root > 0)) { if (tryCard(i)) return true; }
    if (f.trap) { const t = [...live].filter(e => !e.def.flying).sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y))[0];
      if (t && cheb(t.x, t.y, p.x, p.y) >= 2) { const path = g.pathTo(t.x, t.y); const cell = path?.[Math.min(path.length - 2, 0)] || path?.[0]; if (cell && tryCard(i, cell)) return true; } }
    if (f.lure && g.traps.size && live.some(e => cheb(e.x, e.y, p.x, p.y) >= 2)) { if (tryCard(i)) return true; }
    if (f.detonate && [...g.traps.keys()].some(ix => live.some(e => cheb(e.x, e.y, ix % L.W, Math.floor(ix / L.W)) <= 1))) { if (tryCard(i)) return true; }
    if (f.sanctify && k.target === 'self' && f.dmg == null && !g.holy[p.y * L.W + p.x] && live.some(e => cheb(e.x, e.y, p.x, p.y) <= 2)) { if (tryCard(i)) return true; }
    if (f.mom && f.blink) { const t = live.sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y))[0]; if (t && cheb(t.x, t.y, p.x, p.y) >= 3) { const cell = DIRS8.map(([dx, dy]) => [t.x + dx, t.y + dy]).filter(([x, y]) => g.free(x, y) && cheb(x, y, p.x, p.y) <= f.blink).sort((a, b) => cheb(b[0], b[1], p.x, p.y) - cheb(a[0], a[1], p.x, p.y))[0]; if (cell && tryCard(i, cell)) return true; } }
    if (f.pull && !f.dmg) { const t = live.find(e => cheb(e.x, e.y, p.x, p.y) >= 3); if (t && tryCard(i, [t.x, t.y])) return true; }
    if (f.str && !f.dmg && live.length && (!f.selfDmg || p.hp > p.maxHp * 0.4)) { if (tryCard(i)) return true; }
  }
  // 버티기가 있으면 붙은 적 앞에서는 기다리는 게 방어 카드보다 낫다
  if (p.status.fortify && near.length && c.charge < 2) return g.act({ type: 'wait' });
  // 3) 막기: 들어올 피해가 방어막보다 크면
  if (incoming > p.block + 2) { const defs = hand.filter(([, k]) => k.fx.block && k.type !== 'atk' && !k.fx.blink && !POWERS.some(x => k.fx[x])).sort((a, b) => b[1].fx.block - a[1].fx.block); for (const [i] of defs) if (tryCard(i)) return true; }
  // 4) 공격: 기세 1당 어림 피해가 가장 큰 카드·대상
  let best = null;
  for (const [i, k] of hand) {
    const f = k.fx; if (k.type === 'curse' || (f.dmg == null && !f.blockDmg)) continue;
    let cands = [];
    if (k.target === 'enemy') cands = live.map(e => [[e.x, e.y], estDmg(g, k, e)]);
    else if (k.target === 'self') { const hit = g.enemiesInRadius(p.x, p.y, f.aoe || 0); if (hit.length) cands = [[null, hit.reduce((s, e) => s + estDmg(g, k, e), 0)]]; }
    else if (k.target === 'tile') cands = live.map(e => [[e.x, e.y], g.enemiesInRadius(e.x, e.y, f.aoe || 0, [e.x, e.y]).reduce((s, x) => s + estDmg(g, k, x), 0)]);
    else if (k.target === 'dir') cands = DIRS8.map(([dx, dy]) => [[p.x + dx, p.y + dy], g.lineTargets([p.x + dx, p.y + dy], f.line).reduce((s, e) => s + estDmg(g, k, e), 0)]);
    for (const [t, v] of cands) { if (v <= 0) continue; const score = v / Math.max(0.6, k.cost); if ((!best || score > best.s) && g.cardCheck(i, t).ok) best = { i, t, s: score }; }
  }
  if (best && g.act({ type: 'card', index: best.i, target: best.t })) return true;
  if (bones && cheb(bones.x, bones.y, p.x, p.y) <= 6) { const path = g.pathTo(bones.x, bones.y); if (path?.length) return g.act({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }) || g.act({ type: 'wait' }); }
  // 5) 움직이기
  const t = [...live].sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y))[0]; if (!t) return g.act({ type: 'wait' });
  const ranged = g.run.cls === 'mage';
  if (p.status.fortify && near.length) return g.act({ type: 'wait' });
  if (ranged && cheb(t.x, t.y, p.x, p.y) <= 2) { let bestC = null, bd = -1; for (const [dx, dy] of DIRS8) { const nx = p.x + dx, ny = p.y + dy; if (!g.free(nx, ny)) continue; const d = Math.min(...live.map(e => cheb(nx, ny, e.x, e.y))); if (d > bd) { bd = d; bestC = [dx, dy]; } } if (bestC && bd > cheb(t.x, t.y, p.x, p.y)) return g.act({ type: 'move', dx: bestC[0], dy: bestC[1] }) || g.act({ type: 'wait' }); }
  if (cheb(t.x, t.y, p.x, p.y) === 1) { if (c.charge >= 1 && hand.length) return g.act({ type: 'wait' }); return g.act({ type: 'move', dx: Math.sign(t.x - p.x), dy: Math.sign(t.y - p.y) }) || g.act({ type: 'wait' }); }
  if (ranged || c.charge < 2) return g.act({ type: 'wait' });
  const path = g.pathTo(t.x, t.y); if (path?.length) return g.act({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }) || g.act({ type: 'wait' });
  return g.act({ type: 'wait' });
}

function fight(cls, arch, tier, group, seed) {
  const a = arena(cls, archDeck(cls, arch, tier), tier, group, seed); if (!a) return null;
  const { g, foes } = a; const hp0 = g.player.hp; let turns = 0;
  for (const e of g.enemies) if (e.alive) e.intent = null;
  while (!g.over && turns < 160 && g.enemies.some(e => e.alive && !e.ai.summoned || (e.alive && e.ai.state === 'bones'))) {
    if (g.pendingReward) { g.pendingReward = null; continue; }
    const before = g.run.turns; botCombat(g, g.enemies.filter(e => e.alive)); g.events.length = 0;
    if (g.run.turns === before) g.act({ type: 'wait' });
    turns = g.run.turns;
    if (!foes.some(e => e.alive) && !g.enemies.some(e => e.alive && e.ai.state === 'bones')) break;
  }
  const win = !g.over && !foes.some(e => e.alive);
  return { win, lost: Math.max(0, hp0 - g.player.hp) / g.player.maxHp, turns };
}

// 계층별 상대: 일반 적은 같은 종류 둘(약한 건 셋), 희귀·보스는 혼자
function groups(tier) {
  const ti = TIERS[tier]; const out = [];
  for (const [id] of ti.enemies) { const e = ENEMIES[id]; out.push({ name: e.name, ids: e.hp <= 12 ? [id, id, id] : [id, id] }); }
  out.push({ name: '섞인 무리', ids: ti.enemies.slice(0, 4).map(x => x[0]) });
  out.push({ name: ENEMIES[ti.rare].name, ids: [ti.rare] });
  out.push({ name: ENEMIES[ti.boss].name, ids: [ti.boss] });
  return out;
}

const classes = onlyCls ? [onlyCls] : Object.keys(CLASSES);
const tiers = onlyTier ? [onlyTier] : [1, 2, 3, 4, 5];
const t0 = Date.now(); const summary = [];
for (const tier of tiers) {
  const G = groups(tier);
  console.log(`\n■ ${tier}계층 ${TIERS[tier].name} — 칸: 이긴 % / 잃은 체력 %(최대 체력 대비)`);
  console.log(['덱'.padEnd(12), ...G.map(x => x.name.slice(0, 6).padEnd(9))].join(' '));
  for (const cls of classes) for (const arch of [null, ...Object.keys(ARCHES[cls])]) {
    const label = `${CLASSES[cls].name}·${arch ? ARCHES[cls][arch].name : '기본'}`;
    const row = []; let wsum = 0, lsum = 0, cnt = 0;
    for (const grp of G) {
      let w = 0, l = 0, n = 0;
      for (let s = 0; s < N; s++) { const r = fight(cls, arch, tier, grp.ids, 5000 + s * 7 + tier * 101); if (!r) continue; n++; if (r.win) w++; l += r.win ? r.lost : 1; }
      const wr = n ? w / n : 0, lr = n ? l / n : 1; wsum += wr; lsum += lr; cnt++;
      row.push(`${String(Math.round(wr * 100)).padStart(3)}/${String(Math.round(lr * 100)).padStart(3)}`.padEnd(9));
    }
    summary.push({ tier, cls, arch: arch || 'base', win: wsum / cnt, lost: lsum / cnt });
    console.log([label.padEnd(12), ...row].join(' '));
  }
}
console.log('\n■ 덱 방향별 평균 (모든 계층·상대)');
const agg = {}; for (const s of summary) { const k = `${s.cls}:${s.arch}`; (agg[k] ||= { w: 0, l: 0, n: 0 }); agg[k].w += s.win; agg[k].l += s.lost; agg[k].n++; }
for (const [k, v] of Object.entries(agg)) { const [cls, arch] = k.split(':'); console.log(`${CLASSES[cls].name}·${arch === 'base' ? '기본' : ARCHES[cls][arch].name}`.padEnd(12), `이김 ${Math.round(v.w / v.n * 100)}%  잃은 체력 ${Math.round(v.l / v.n * 100)}%`); }
console.log(`${((Date.now() - t0) / 1000).toFixed(1)}초`);
void T;
