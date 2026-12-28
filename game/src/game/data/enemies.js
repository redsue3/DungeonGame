// 적 표. ai는 공통 행동(melee·ranged) 위에 계층 고유 행동을 얹는 방식이다(ai.js 참고).
// family: 'common'(공통 AI만 씀) / 'tier'(계층 고유 AI) / 'rare' / 'boss'
// telegraph가 있는 공격은 한 턴 전에 바닥에 붉은 표시를 띄운다 → 이동으로 피할 수 있다.
export const ENEMIES = {
  // ── 1계층 · 이끼 낀 저수로 ──
  rat:        { name: '시궁쥐', tier: 1, family: 'common', hp: 8, dmg: [1, 2], ai: 'melee', gold: 2 },
  slime:      { name: '슬라임', tier: 1, family: 'tier', hp: 12, dmg: [1, 3], ai: 'splitter', speed: 0.75, gold: 3 },
  bat_swarm:  { name: '박쥐떼', tier: 1, family: 'tier', hp: 8, dmg: [1, 2], ai: 'erratic', speed: 2, flying: true, gold: 2 },
  swamp_viper:{ name: '늪지 독사', tier: 1, family: 'tier', hp: 12, dmg: [2, 4], ai: 'ambusher', poison: 2, gold: 4 },
  thief:      { name: '도둑', tier: 1, family: 'tier', hp: 12, dmg: [1, 3], ai: 'thief', gold: 8 },
  // 희귀: 황금 슬라임 — 도망치며 분열, 주변 슬라임을 키운다
  golden_slime:{ name: '황금 슬라임', tier: 1, family: 'rare', hp: 46, dmg: [4, 6], ai: 'rare_golden', speed: 1, gold: 60, size: 'big' },
  giant_slime:{ name: '거대 슬라임', tier: 1, family: 'boss', hp: 90, dmg: [4, 7], ai: 'boss_slime', speed: 0.75, gold: 80, size: 'boss' },

  // ── 2계층 · 침략자의 진지 ──
  goblin_scout:{ name: '고블린 정찰병', tier: 2, family: 'tier', hp: 16, dmg: [2, 4], ai: 'pack', gold: 5 },
  goblin_slinger:{ name: '고블린 투석병', tier: 2, family: 'tier', hp: 12, dmg: [2, 4], ai: 'ranged', range: 4, keep: 3, gold: 5 },
  orc_grunt:  { name: '오크 졸병', tier: 2, family: 'common', hp: 24, dmg: [3, 5], ai: 'melee', gold: 6 },
  orc:        { name: '오크 전사', tier: 2, family: 'tier', hp: 30, dmg: [3, 5], ai: 'charger', chargeDmg: [9, 12], gold: 8 },
  bandit_raider:{ name: '도적 약탈자', tier: 2, family: 'tier', hp: 20, dmg: [3, 5], ai: 'thief', gold: 12 },
  goblin_chief:{ name: '고블린 두목', tier: 2, family: 'rare', hp: 70, dmg: [5, 8], ai: 'rare_chief', gold: 80, size: 'big' },
  orc_warchief:{ name: '오크 족장', tier: 2, family: 'boss', hp: 170, dmg: [6, 10], ai: 'boss_orc', chargeDmg: [14, 18], gold: 110, size: 'boss', armor: 2 },

  // ── 3계층 · 무너진 납골당 ──
  skeleton:   { name: '해골 병사', tier: 3, family: 'tier', hp: 22, dmg: [4, 6], ai: 'reviver', undead: true, gold: 6 },
  wraith:     { name: '원혼', tier: 3, family: 'tier', hp: 18, dmg: [3, 6], ai: 'phaser', undead: true, flying: true, drain: true, gold: 7 },
  poison_spider:{ name: '독 거미', tier: 3, family: 'tier', hp: 20, dmg: [3, 5], ai: 'webber', poison: 3, range: 4, gold: 7 },
  ghoul:      { name: '구울', tier: 3, family: 'common', hp: 28, dmg: [4, 7], ai: 'melee', undead: true, gold: 7 },
  skeleton_knight:{ name: '해골 기사', tier: 3, family: 'rare', hp: 95, dmg: [7, 10], ai: 'rare_knight', undead: true, gold: 100, size: 'big', armor: 3 },
  necromancer:{ name: '사령술사', tier: 3, family: 'boss', hp: 190, dmg: [6, 9], ai: 'boss_necro', range: 5, undead: false, gold: 140, size: 'boss' },

  // ── 4계층 · 저주받은 회랑 ──
  cursed_warrior:{ name: '저주받은 전사', tier: 4, family: 'common', hp: 38, dmg: [6, 9], ai: 'melee', gold: 9 },
  shadow_witch:{ name: '그림자 마녀', tier: 4, family: 'tier', hp: 30, dmg: [4, 7], ai: 'curser', range: 5, keep: 4, gold: 10 },
  fallen_knight:{ name: '타락한 기사', tier: 4, family: 'tier', hp: 44, dmg: [6, 9], ai: 'shield_front', gold: 11, armor: 2 },
  bone_golem: { name: '뼈 골렘', tier: 4, family: 'tier', hp: 60, dmg: [8, 12], ai: 'smasher', speed: 0.5, smashDmg: [14, 18], gold: 12, armor: 3 },
  death_knight:{ name: '죽음의 기사', tier: 4, family: 'rare', hp: 140, dmg: [9, 13], ai: 'rare_death', undead: true, gold: 130, size: 'big', armor: 3 },
  witch_queen:{ name: '그림자 여왕', tier: 4, family: 'boss', hp: 230, dmg: [8, 12], ai: 'boss_witch', range: 6, gold: 170, size: 'boss' },

  // ── 5계층 · 곳간의 심장 ──
  gold_golem: { name: '황금 골렘', tier: 5, family: 'tier', hp: 70, dmg: [9, 13], ai: 'smasher', speed: 0.5, smashDmg: [16, 22], gold: 20, armor: 4 },
  mimic:      { name: '미믹', tier: 5, family: 'tier', hp: 50, dmg: [10, 14], ai: 'mimic', gold: 40 },
  vault_warden:{ name: '곳간 집행자', tier: 5, family: 'tier', hp: 52, dmg: [8, 11], ai: 'charger', chargeDmg: [16, 20], gold: 14, armor: 2 },
  ash_wraith: { name: '재의 원혼', tier: 5, family: 'common', hp: 34, dmg: [6, 10], ai: 'phaser', undead: true, flying: true, gold: 10 },
  vault_hoarder:{ name: '탐욕의 화신', tier: 5, family: 'rare', hp: 180, dmg: [11, 15], ai: 'rare_hoarder', gold: 220, size: 'big' },
  demon_lord: { name: '마왕', tier: 5, family: 'boss', hp: 320, dmg: [10, 15], ai: 'boss_demon', range: 6, gold: 0, size: 'boss', armor: 2 },
};
for (const [id, e] of Object.entries(ENEMIES)) e.id = id;

// 계층: 이름, 색, 지형 성향, 나오는 적(가중치). 계층이 깊을수록 한 방에 나오는 수가 늘고 같은 방 안에서 서로 돕는다.
export const TIERS = [
  null,
  { name: '이끼 낀 저수로', sub: '곳간의 입구', pal: 'sewer', water: 0.35, grass: 0.25, enemies: [['rat', 3], ['slime', 3], ['bat_swarm', 2], ['swamp_viper', 2], ['thief', 1]], rare: 'golden_slime', boss: 'giant_slime', density: 0.9 },
  { name: '침략자의 진지', sub: '삼켜진 군대', pal: 'camp', water: 0.1, grass: 0.35, enemies: [['goblin_scout', 3], ['goblin_slinger', 2], ['orc_grunt', 2], ['orc', 2], ['bandit_raider', 1]], rare: 'goblin_chief', boss: 'orc_warchief', density: 1.0 },
  { name: '무너진 납골당', sub: '미련이 남은 자들', pal: 'crypt', water: 0.08, grass: 0.05, enemies: [['skeleton', 3], ['ghoul', 2], ['wraith', 2], ['poison_spider', 2]], rare: 'skeleton_knight', boss: 'necromancer', density: 1.1 },
  { name: '저주받은 회랑', sub: '곳간의 셈법', pal: 'cursed', water: 0.05, grass: 0.0, enemies: [['cursed_warrior', 3], ['shadow_witch', 2], ['fallen_knight', 2], ['bone_golem', 1]], rare: 'death_knight', boss: 'witch_queen', density: 1.15 },
  { name: '곳간의 심장', sub: '가져가는 만큼 내놓아라', pal: 'vault', water: 0.0, grass: 0.0, enemies: [['vault_warden', 3], ['ash_wraith', 2], ['gold_golem', 1], ['mimic', 1]], rare: 'vault_hoarder', boss: 'demon_lord', density: 1.2 },
];
