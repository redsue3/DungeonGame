// 상황에 맞춰 판(한 게임)마다 한 번씩만 뜨는 안내. '모두 끄기'만 이 PC(localStorage)에 기억한다. 다시 보려면 H.
const KEY = 'dg.tips.v1';
const TIPS = {
  move: '방향키·WASD로 걷거나, 가고 싶은 칸을 클릭하세요. 걷기·쉬기·카드 모두 한 턴입니다.',
  cards: '아래가 손패입니다. 숫자키(1~8)로 카드를 고르고 노란 칸을 클릭해 씁니다. 카드는 왼쪽 아래 주황 구슬(기세)을 씁니다. 기세는 턴마다 1 찹니다.',
  enemy: '적이 보입니다! 사거리 안이면 지금 바로 카드로 먼저 칠 수 있어요. 적 위에 마우스를 올리면 정보가 나옵니다.',
  combat: '전투 시작: 손패를 가득 채웠습니다. 전투 중에는 카드를 쓰면 새 카드를 뽑습니다. 적 머리 위 숫자는 다음 공격량입니다.',
  block: '파란 방패 숫자가 방어막입니다. 다음 내 턴이 올 때까지 그만큼 피해를 먼저 막아 줍니다.',
  item: '반짝이며 떠 있는 것은 아이템(밟으면 줍기), 바닥에 붙은 상자·제단·기둥은 구조물(부딪치면 사용)입니다.',
  stairs: '노란 계단은 내려가기, 파란 계단은 올라가기입니다. 계단 위에서 E를 누르세요. 위층으로 돌아가 사냥할 수도 있어요.',
  reward: '카드 보상: 하나를 고르거나 건너뛰세요. 덱이 가벼울수록 좋은 카드가 자주 손에 옵니다.',
  levelup: '레벨이 올랐습니다! 2레벨마다 카드 보상이 있어요. 계층보다 레벨이 너무 높으면 경험치가 줄어드니 계속 내려가는 편이 좋습니다.',
  charge: '기세가 모자랍니다. 한 턴 걷거나 Space로 쉬면 1씩 찹니다.',
  help: '조작이 헷갈리면 H를 누르세요. 이 안내는 오른쪽 X로 끌 수 있습니다.',
};
export class Tutorial {
  constructor() { this.cur = null; let d = {}; try { d = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* 저장소 없음 */ } this.done = {}; this.off = !!d.off; }
  reset() { this.done = {}; this.cur = null; }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ off: this.off })); } catch { /* 무시 */ } }
  seen(id) { return !!this.done[id] || this.off; }
  show(id, turn = 0) { if (this.off || this.done[id] || (this.cur && this.cur.id === id)) return; if (this.cur && id !== 'charge') return; this.cur = { id, text: TIPS[id], at: turn }; this.done[id] = true; this.save(); }
  check(g) {
    if (this.off) return; const p = g.player, t = g.run.turns;
    if (this.cur && t - this.cur.at >= (this.cur.id === 'cards' ? 12 : 7)) this.cur = null;
    const vis = (it) => g.isVisible(it.x, it.y);
    if (g.pendingReward) this.show('reward', t);
    else if (g.combat.active) this.show('combat', t);
    if (p.block > 0) this.show('block', t);
    if (g.run.level >= 2) this.show('levelup', t);
    if (g.enemies.some(e => e.alive && vis(e) && e.ai.state !== 'disguised')) this.show('enemy', t);
    this.show('move', t);
    if (t >= 4) this.show('cards', t);
    if (g.items.some(it => vis(it) && (it.kind === 'gold' || it.kind === 'potion'))) this.show('item', t);
    if (!this.done.stairs) { const L = g.level; for (let i = 0; i < L.tiles.length; i++) if (g.visible[i] && L.tiles[i] === 7) { this.show('stairs', t); break; } }
    if (t >= 30) this.show('help', t);
  }
  dismiss() { this.cur = null; }
  disable() { this.off = true; this.cur = null; this.save(); }
}
