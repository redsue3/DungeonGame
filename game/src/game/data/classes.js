export const CLASSES = {
  warrior: {
    name: '전사', hero: '가레나', hp: 80, hand: 5, sight: 8,
    blurb: '튼튼한 근접형. 움직인 칸만큼 반동이 쌓인다. 시작 유물 돌격 박차. 돌격 · 철벽 · 광전사.',
    deck: ['w_strike', 'w_strike', 'w_strike', 'w_strike', 'w_defend', 'w_defend', 'w_defend', 'w_defend'],
    relic: 'w_banner',
    unlock: null,
    color: 0xb8453a,
  },
  rogue: {
    name: '도적', hero: '네린', hp: 64, hand: 6, sight: 9,
    blurb: '손패 6장. 시작 유물 그림자 망토로 전투마다 표식을 건다. 암살 · 맹독 · 덫꾼.',
    deck: ['r_dagger', 'r_dagger', 'r_dagger', 'r_dagger', 'r_roll', 'r_roll', 'r_roll', 'r_roll'],
    relic: 'r_cloak',
    unlock: { text: '1계층 보스를 쓰러뜨리면 열린다', tier: 2 },
    color: 0x3e8a5c,
  },
  mage: {
    name: '마법사', hero: '아젤', hp: 58, hand: 5, sight: 9,
    blurb: '사거리 6으로 먼저 친다. 붙으면 약하다. 시작 유물 공명 수정. 화염 · 냉기 · 비전.',
    deck: ['m_bolt', 'm_bolt', 'm_bolt', 'm_bolt', 'm_ward', 'm_ward', 'm_ward', 'm_ward'],
    relic: 'm_crystal',
    unlock: { text: '2계층 보스를 쓰러뜨리면 열린다', tier: 3 },
    color: 0x4a5bc4,
  },
  paladin: {
    name: '성기사', hero: '로젠', hp: 70, hand: 5, sight: 8,
    blurb: '모든 공격이 신성이라 해골·원혼에 강하다. 시작 유물 작은 성배. 성역 · 빛의 순환 · 응징.',
    deck: ['p_holy', 'p_holy', 'p_holy', 'p_holy', 'p_shield', 'p_shield', 'p_shield', 'p_shield'],
    relic: 'p_grail',
    unlock: { text: '3계층 보스를 쓰러뜨리면 열린다', tier: 4 },
    color: 0xd9b24a,
  },
};

// 유물. cls가 있으면 그 직업에게만 나온다. start: 직업 시작 유물(보상에 안 나옴).
// 효과는 game.js에서 hasRelic('id')로 확인한다.
export const RELICS = {
  // ── 직업 시작 유물 ──
  w_banner:   { name: '돌격 박차', cls: 'warrior', start: true, text: '공격 카드를 쓸 때 반동이 3 이상이면 반동을 모두 써서 반동 1당 피해 +2' },
  r_cloak:    { name: '그림자 망토', cls: 'rogue', start: true, text: '전투가 시작되면 가장 가까운 적에게 표식 3, 카드 1장 더 뽑기' },
  m_crystal:  { name: '공명 수정', cls: 'mage', start: true, text: '4칸 이상 떨어진 적에게 카드 피해 +2. 전투가 시작되면 기세 +1' },
  p_grail:    { name: '작은 성배', cls: 'paladin', start: true, text: '전투가 시작되면 내 주변 1칸이 3턴간 성역. 카드로 회복할 때 +2' },
  // ── 전사 ──
  w_greaves:  { name: '무쇠 정강이받이', cls: 'warrior', text: '반동 상한 +2. 전투가 시작되면 반동 +2' },
  w_tower:    { name: '탑 방패', cls: 'warrior', text: '전투 중 제자리에서 기다리면 방어막 4' },
  w_mask:     { name: '광전사의 가면', cls: 'warrior', text: '체력이 절반 이하이면 카드 공격 피해 +3' },
  w_anvil:    { name: '모루', cls: 'warrior', text: '적을 벽이나 다른 적에 처박는 피해 +4' },
  // ── 도적 ──
  r_whet:     { name: '독 숫돌', cls: 'rogue', text: '거는 독 +1' },
  r_wire:     { name: '철사 뭉치', cls: 'rogue', text: '덫을 2개 더 깔 수 있고, 덫 피해 +3' },
  r_crow:     { name: '까마귀 가면', cls: 'rogue', text: '표식 걸린 적을 쓰러뜨리면 체력 3 회복' },
  r_hands:    { name: '빠른 손', cls: 'rogue', text: '손패 한도 +1' },
  // ── 마법사 ──
  m_ember:    { name: '꺼지지 않는 불씨', cls: 'mage', text: '거는 화상 +1' },
  m_frost:    { name: '서리 보석', cls: 'mage', text: '빙결이 1턴 더 간다 (보스 제외)' },
  m_lens:     { name: '망원 렌즈', cls: 'mage', text: '사거리 2 이상인 카드의 사거리 +1, 시야 +1' },
  m_tome:     { name: '낡은 마도서', cls: 'mage', text: '덱을 다시 섞을 때마다 기세 +2' },
  // ── 성기사 ──
  p_censer:   { name: '은 향로', cls: 'paladin', text: '성역이 1턴 더 가고, 성역 피해 +1' },
  p_rosary:   { name: '묵주', cls: 'paladin', text: '회복할 때마다 신앙 +3' },
  p_spiked:   { name: '가시 방패', cls: 'paladin', text: '맞을 때마다 때린 적에게 3 피해' },
  p_halo:     { name: '후광', cls: 'paladin', text: '언데드에게 카드 피해 +4' },
  // ── 공통 ──
  whetstone:  { name: '숫돌', text: '카드 공격 피해 +1' },
  war_drum:   { name: '전쟁 북', text: '전투가 시작되면 기세 +1' },
  satchel:    { name: '두루마리 주머니', text: '전투가 시작되면 카드 1장 더 뽑기' },
  iron_heart: { name: '강철 심장', text: '최대 체력 +12' },
  gold_tooth: { name: '황금 이빨', text: '얻는 금화 +50%' },
  lantern:    { name: '등불', text: '시야 +2' },
  swift_feather:{ name: '날랜 깃털', text: '기세 상한 +1' },
  potion_belt:{ name: '물약 띠', text: '물약 회복량 +50%, 지금 물약 +1' },
  amber:      { name: '호박 부적', text: '침식이 절반만 쌓인다 (회복이 덜 줄어든다)' },
  boots:      { name: '가죽 장화', text: '전투 중 3칸 연속으로 움직이면 방어막 4' },
};
for (const [id, r] of Object.entries(RELICS)) r.id = id;
