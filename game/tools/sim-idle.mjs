// 곳간 원정 진행 속도 시험: node tools/sim-idle.mjs [시간(기본 12)] [씨앗]
// 욕심 없는 봇이 1분마다 가장 싼 성장을 사며 돌린다. 몇 분 만에 몇 층에 닿는지 찍는다.
import { newSave, step, deposit, heroCost, buyHeroLevel, cardCost, buyCard, buyBuilding, buildingCost, bld, sealGain, prestige, partyStats, stageInfo, mulberry, offlineCatchUp } from '../src/idle/core.js';

const hours = +(process.argv[2] || 12), rng = mulberry(+(process.argv[3] || 1));
const s = newSave(0); const marks = [10, 20, 30, 40, 50]; let wipes = 0, prest = 0, bestSeen = 0, bestAt = 0;
const fmt = (sec) => sec < 3600 ? `${Math.round(sec / 60)}분` : `${(sec / 3600).toFixed(1)}시간`;
function shop() {
  for (let n = 0; n < 50; n++) {
    const opts = [];
    for (const h of s.hero) opts.push({ c: heroCost(s, h.hero_id), f: () => buyHeroLevel(s, h.hero_id) });
    for (const c of s.card) { const k = cardCost(s, c.card_id); if (c.shards + s.wallet.shards >= k.shards) opts.push({ c: k.gold, f: () => buyCard(s, c.card_id) }); }
    if (bld(s, 'vault') < 6) opts.push({ c: buildingCost('vault', bld(s, 'vault')) * 1.5, f: () => buyBuilding(s, 'vault') });
    opts.sort((a, b) => a.c - b.c); if (!opts.length || !opts[0].f()) return;
  }
}
for (let t = 1; t <= hours * 3600; t++) {
  const r = step(s, rng, null); if (r?.wipe) wipes++;
  if (t % 60 === 0) { deposit(s, null); shop(); }
  if (s.progress.best_stage_id > bestSeen) { bestSeen = s.progress.best_stage_id; bestAt = t; }
  if (t % 600 === 0 && sealGain(s) > 0 && t - bestAt > 1800) { bestSeen = 0; bestAt = t; const g = prestige(s, 0); prest++; console.log(`${fmt(t)}: 봉인 ${prest}회, 인장 +${g}`); }
  while (marks.length && s.progress.best_stage_id >= marks[0]) { const m = marks.shift(); const P = partyStats(s); console.log(`${fmt(t)}: ${stageInfo(m).name} 도달 (주인공 ${s.hero.length}, 레벨 ${s.hero.map(h => h.level).join('/')}, 유물 ${s.relic.length}, 전투력 ${Math.round(P.dps)}·${Math.round(P.hp)})`); }
  for (const v of Object.values(s.expedition)) if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('숫자가 깨짐: ' + JSON.stringify(s.expedition));
}
console.log(`${hours}시간 뒤: 최고 ${s.progress.best_stage_id}층, 지금 ${stageInfo(s.expedition.stage_id).name}, 전멸 ${wipes}회, 봉인 ${prest}회, 곳간 금화 ${s.wallet.gold}`);
// 오프라인 8시간 한 번 몰아 돌리기 (시간 재기)
const t0 = performance.now(); const off = offlineCatchUp(s, s.expedition.last_tick_at + 9 * 3600 * 1000, rng);
console.log(`오프라인 ${off.capH}시간 몰아 계산: ${Math.round(performance.now() - t0)}ms, 금화 +${off.gold}, 층 ${off.stage >= 0 ? '+' : ''}${off.stage}, 전멸 ${off.wipes}`);
