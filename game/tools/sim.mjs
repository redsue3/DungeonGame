// 자동 플레이 시뮬레이션: 단순한 봇이 직업별로 여러 판을 돌려 어디서 죽는지, 몇 턴 걸리는지 센다.
// 봇은 사람보다 서툴다(예고 공격 피하기·지형 활용을 대충 함). 난이도 곡선을 보는 용도.
// 사용: node tools/sim.mjs [판 수] [직업]
import { Game, CARDS, T } from '../src/game/game.js';
import { cheb, DIRS8 } from '../src/engine/path.js';
import { CFG } from '../src/game/config.js';

const argv = globalThis.process?.argv || [];
const N = +(argv[2] || 20); const only = argv[3];
const classes = only ? [only] : ['warrior', 'rogue', 'mage', 'paladin'];

function botStep(g) {
  const p = g.player, c = g.combat;
  if (g.pendingReward) { const R = g.pendingReward;
    if (R.kind === 'shrine') g.resolveReward({ pray: true });
    else if (R.kind === 'shop') g.resolveReward(null);
    else { const weak = g.run.deck.find(id => ['z_doubt', 'z_rot', 'w_defend', 'r_roll', 'm_ward'].includes(id)); g.resolveReward(R.canRemove && weak ? { removeInstead: weak, relic: R.relics?.[0] } : { card: R.cards?.[0], relic: R.relics?.[0] }); }
    return true; }
  const foes = g.enemies.filter(e => e.alive && (e.ai.state === 'hunt' || e.ai.state === 'flee') && g.isVisible(e.x, e.y));
  // 예고 공격 피하기
  const danger = new Set(); for (const e of g.enemies) if (e.alive && e.ai.windup) for (const [x, y] of e.ai.windup.cells) danger.add(`${x},${y}`);
  if (danger.has(`${p.x},${p.y}`) && !p.status.root) { for (const [dx, dy] of DIRS8) { const nx = p.x + dx, ny = p.y + dy; if (g.free(nx, ny) && !danger.has(`${nx},${ny}`)) return g.act({ type: 'move', dx, dy }) || true; } }
  if (c.active) {
    if (p.hp < p.maxHp * 0.35 && g.run.potions > 0) return g.act({ type: 'potion' });
    const order = c.hand.map((id, i) => [i, CARDS[id]]).sort((a, b) => (b[1].fx.dmg || 0) - (a[1].fx.dmg || 0));
    for (const [i, card] of order) {
      if (card.cost > c.charge) continue;
      if (card.type === 'curse') { if (c.charge >= card.cost && foes.every(f => cheb(f.x, f.y, p.x, p.y) > 2)) { if (g.act({ type: 'card', index: i })) return true; } continue; }
      if (card.target === 'self') { const near = foes.some(f => cheb(f.x, f.y, p.x, p.y) <= 1); if ((card.type === 'def' && near) || (card.type !== 'def' && (card.fx.aoe ? g.enemiesInRadius(p.x, p.y, card.fx.aoe).length : true))) { if (g.act({ type: 'card', index: i })) return true; } continue; }
      const tgts = [...foes].sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y));
      for (const e of tgts) { if (card.fx.blink) break; if (g.cardCheck(i, [e.x, e.y]).ok) { if (g.act({ type: 'card', index: i, target: [e.x, e.y] })) return true; } }
    }
    const t = foes.sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y))[0];
    if (t) { if (cheb(t.x, t.y, p.x, p.y) === 1) return g.act({ type: 'move', dx: Math.sign(t.x - p.x), dy: Math.sign(t.y - p.y) }) || g.act({ type: 'wait' });
      // 멀리 있는 적: 기다리며 기세를 모은다(카드가 2턴에 1장이니 먼저 들어가면 손해)
      if (c.charge < 2) return g.act({ type: 'wait' });
      const path = g.pathTo(t.x, t.y); if (path && path.length) return g.act({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }) || g.act({ type: 'wait' }); }
    // 보스 방 뼈 부수기
    const bones = g.enemies.find(e => e.alive && e.ai.state === 'bones' && cheb(e.x, e.y, p.x, p.y) <= 6);
    if (bones) { const path = g.pathTo(bones.x, bones.y); if (path && path.length) return g.act({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }) || g.act({ type: 'wait' }); }
    return g.act({ type: 'wait' });
  }
  if (p.hp < p.maxHp * 0.35 && g.run.potions > 0) return g.act({ type: 'potion' });
  if (p.hp < p.maxHp * 0.5 && g.run.regenLeft > 0) return g.act({ type: 'wait' }); // 쉬어서 회복 (전투 뒤 몫만큼)
  const L = g.level;
  // 상자·제단
  const thing = g.items.find(it => (it.kind === 'chest' && !it.opened) || (it.kind === 'shrine' && !it.used));
  if (thing && g.seen[thing.y * L.W + thing.x]) { if (cheb(thing.x, thing.y, p.x, p.y) === 1) { g.act({ type: 'move', dx: thing.x - p.x, dy: thing.y - p.y }); return true; } const path = g.pathTo(thing.x, thing.y); if (path && path.length) return g.act({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }) || g.act({ type: 'wait' }); }
  const tgt = g.exploreTarget();
  if (tgt) { const path = g.pathTo(tgt[0], tgt[1]); if (path && path.length) return g.act({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }) || g.act({ type: 'wait' }); }
  if (g.tile(p.x, p.y) === T.EXIT) { g.act({ type: 'interact' }); return true; }
  let ex = null; for (let i = 0; i < L.W * L.H; i++) if (L.tiles[i] === T.EXIT) ex = [i % L.W, (i / L.W) | 0];
  if (ex) { const path = g.pathTo(ex[0], ex[1]); if (path && path.length) return g.act({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }) || g.act({ type: 'wait' }); }
  // 보스가 살아 있으면 찾아간다
  const boss = g.enemies.find(e => e.alive && e.boss); if (boss) { const path = g.pathTo(boss.x, boss.y); if (path && path.length) return g.act({ type: 'move', dx: path[0][0] - p.x, dy: path[0][1] - p.y }) || g.act({ type: 'wait' }); }
  return g.act({ type: 'wait' });
}

export { botStep };
if ((argv[1] || "").endsWith("sim.mjs")) {
const t0 = Date.now();
for (const cls of classes) {
  const deaths = {}; let wins = 0, turns = 0, rare = 0, cardsPlayed = 0, combats = 0;
  for (let s = 0; s < N; s++) {
    const g = new Game({ cls, seed: 1000 + s });
    let steps = 0;
    while (!g.over && steps++ < 30000) { const before = g.run.turns; botStep(g); g.events.length = 0; if (g.run.turns === before && !g.pendingReward) { g.act({ type: 'wait' }); } }
    if (g.over?.win) wins++; else { const k = `${g.run.tier}-${g.run.floor}`; deaths[k] = (deaths[k] || 0) + 1; }
    turns += g.run.turns; rare += g.run.rareKills;
    void cardsPlayed; void combats;
  }
  console.log(`${cls}: 클리어 ${wins}/${N}, 평균 ${Math.round(turns / N)}턴, 희귀 처치 ${rare}, 죽은 곳(계층-층) ${JSON.stringify(Object.fromEntries(Object.entries(deaths).sort()))}`);
}
console.log(`${((Date.now() - t0) / 1000).toFixed(1)}초`);
}
