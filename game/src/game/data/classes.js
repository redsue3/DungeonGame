export const CLASSES = {
  warrior: {
    name: '전사', hero: '가론', hp: 80, hand: 5, sight: 8,
    blurb: '튼튼한 근접형. 움직인 칸만큼 반동이 쌓인다. 돌격 · 철벽 · 광전사.',
    deck: ['w_strike', 'w_strike', 'w_strike', 'w_strike', 'w_defend', 'w_defend', 'w_defend', 'w_defend', 'w_charge'],
    unlock: null,
    color: 0xb8453a,
  },
  rogue: {
    name: '도적', hero: '네린', hp: 64, hand: 6, sight: 9,
    blurb: '손패 6장, 순간 이동으로 등 뒤를 잡는다. 암살 · 맹독 · 덫꾼.',
    deck: ['r_dagger', 'r_dagger', 'r_dagger', 'r_dagger', 'r_roll', 'r_roll', 'r_roll', 'r_roll', 'r_shadow'],
    unlock: { text: '1계층 보스를 쓰러뜨리면 열린다', tier: 2 },
    color: 0x3e8a5c,
  },
  mage: {
    name: '마법사', hero: '아젤', hp: 58, hand: 5, sight: 9,
    blurb: '사거리 6으로 먼저 친다. 붙으면 약하다. 화염 · 냉기 · 비전.',
    deck: ['m_bolt', 'm_bolt', 'm_bolt', 'm_bolt', 'm_ward', 'm_ward', 'm_ward', 'm_ward', 'm_frost'],
    unlock: { text: '2계층 보스를 쓰러뜨리면 열린다', tier: 3 },
    color: 0x4a5bc4,
  },
  paladin: {
    name: '성기사', hero: '로젠', hp: 70, hand: 5, sight: 8,
    blurb: '모든 공격이 신성이라 해골·원혼에 강하다. 성역 · 빛의 순환 · 응징.',
    deck: ['p_holy', 'p_holy', 'p_holy', 'p_holy', 'p_shield', 'p_shield', 'p_shield', 'p_shield', 'p_consecrate'],
    unlock: { text: '3계층 보스를 쓰러뜨리면 열린다', tier: 4 },
    color: 0xd9b24a,
  },
};

export const RELICS = {
  hourglass:  { name: '모래시계', text: '덱을 다시 섞을 때마다 기세 +2', rarity: 'common' },
  whetstone:  { name: '숫돌', text: '카드 공격 피해 +1', rarity: 'common' },
  boots:      { name: '가죽 장화', text: '전투 중 3칸 연속으로 움직이면 방어막 4', rarity: 'common' },
  lantern:    { name: '등불', text: '시야 +2, 자는 적에게 들킬 확률 감소', rarity: 'common' },
  thorn_ring: { name: '가시 반지', text: '맞을 때마다 때린 적에게 2 피해', rarity: 'common' },
  blood_vial: { name: '피 병', text: '적을 쓰러뜨리면 체력 2 회복', rarity: 'common' },
  gold_tooth: { name: '황금 이빨', text: '얻는 금화 +50%', rarity: 'common' },
  war_drum:   { name: '전쟁 북', text: '전투가 시작될 때 기세 +1', rarity: 'rare' },
  cracked_bell:{ name: '금 간 종', text: '손패 한도 +1', rarity: 'common' },
  vampire_fang:{ name: '흡혈 송곳니', text: '카드로 준 피해의 15%만큼 회복', rarity: 'rare' },
  iron_heart: { name: '강철 심장', text: '최대 체력 +12', rarity: 'common' },
  swift_feather:{ name: '날랜 깃털', text: '기세 상한 +1', rarity: 'rare' },
  serpent_eye:{ name: '뱀의 눈', text: '거는 독 +1', rarity: 'common' },
  ember:      { name: '불씨', text: '거는 화상 +1', rarity: 'common' },
};
for (const [id, r] of Object.entries(RELICS)) r.id = id;
