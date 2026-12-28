export const CLASSES = {
  warrior: {
    name: '전사', hero: '가론', hp: 80, hand: 5, sight: 8,
    blurb: '튼튼한 몸과 돌진. 앞에서 버티며 밀쳐 내는 근접형.',
    deck: ['w_strike', 'w_strike', 'w_strike', 'w_strike', 'w_defend', 'w_defend', 'w_defend', 'w_charge', 'w_cleave', 'w_heavy'],
    unlock: null,
    color: 0xb8453a,
  },
  rogue: {
    name: '도적', hero: '네린', hp: 64, hand: 6, sight: 9,
    blurb: '가벼운 카드를 몰아 쓰고 빠진다. 손패 6장, 들키지 않고 다가가기 쉽다.',
    deck: ['r_dagger', 'r_dagger', 'r_dagger', 'r_dagger', 'r_roll', 'r_roll', 'r_roll', 'r_throw', 'r_throw', 'r_fan', 'r_shadow'],
    unlock: { text: '1계층 보스를 쓰러뜨리면 열린다', tier: 2 },
    color: 0x3e8a5c,
  },
  mage: {
    name: '마법사', hero: '아젤', hp: 54, hand: 5, sight: 9,
    blurb: '사거리 7로 먼저 친다. 붙으면 약하니 거리를 지켜야 한다.',
    deck: ['m_fireball', 'm_fireball', 'm_fireball', 'm_frost', 'm_frost', 'm_ward', 'm_ward', 'm_ward', 'm_lightning', 'm_nova'],
    unlock: { text: '2계층 보스를 쓰러뜨리면 열린다', tier: 3 },
    color: 0x4a5bc4,
  },
  paladin: {
    name: '성기사', hero: '로젠', hp: 70, hand: 5, sight: 8,
    blurb: '방어와 회복, 신성 피해. 해골과 원혼에 강하다.',
    deck: ['p_holy', 'p_holy', 'p_holy', 'p_bash', 'p_bash', 'p_bash', 'p_heal', 'p_judgement', 'p_consecrate', 'w_defend'],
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
