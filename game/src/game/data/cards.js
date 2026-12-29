// 카드 표. 효과는 데이터로만 적고 설명문은 자동으로 만든다(수치와 설명이 어긋나지 않게).
// cost = 기세. 기세는 매 턴 1씩 쌓인다(전투 밖에서도). 가벼운 카드 0~1, 보통 1, 결정타 2~3.
// 카드는 언제든 쓸 수 있다. 다만 손패를 새로 뽑고 덱을 다시 섞는 "순환"은 전투 중에만 돈다.
// target: enemy(적 하나, range 안·시선), self(나), tile(칸 지정), dir(방향 직선), none
// rarity: start(시작 덱 전용, 보상에 안 나옴) / common / uncommon / rare(희귀 몹·보스 보상) / curse
// arch: 직업 안의 덱 방향. 같은 방향 카드를 이미 갖고 있으면 보상에 더 자주 나온다.
//
// 직업마다 고유 자원이 하나씩 있고 서로 겹치지 않는다:
//   전사 = 반동(움직인 칸 수) · 철벽(제자리) · 피(잃은 체력)
//   도적 = 표식 · 독 · 덫(바닥)
//   마법사 = 화상 · 빙결 · 거리
//   성기사 = 성역(바닥) · 신앙(회복량) · 가시
// "power"(지속) 카드는 소멸하고, 이번 전투가 끝날 때까지 효과가 남는다.
export const ARCHES = {
  warrior: {
    charge: { name: '돌격', text: '움직인 칸만큼 반동이 쌓이고, 반동을 한 방에 터뜨린다. 적을 벽에 처박아라.' },
    fort: { name: '철벽', text: '제자리를 지키면 방어막이 쌓이고, 쌓인 방어막으로 후려친다.' },
    berserk: { name: '광전사', text: '피를 흘릴수록 힘이 오른다. 체력이 낮을 때 가장 무섭다.' },
  },
  rogue: {
    assassin: { name: '암살', text: '표식을 새기고 뒤로 돌아가 끝낸다. 표식 걸린 적을 잡으면 기세와 카드가 돌아온다.' },
    poison: { name: '맹독', text: '독을 쌓고 퍼뜨리고 터뜨린다. 단단하고 체력 많은 적에게 강하다.' },
    trap: { name: '덫꾼', text: '길목에 덫을 깔고 적을 끌어들인다. 날아다니는 적은 덫을 밟지 않는다.' },
  },
  mage: {
    fire: { name: '화염', text: '화상을 길게 늘리고 한꺼번에 태운다. 무리를 상대로 강하다.' },
    frost: { name: '냉기', text: '얼리고 묶어 아무것도 못 하게 한다. 얼린 적은 산산조각 낸다.' },
    arcane: { name: '비전', text: '멀리 있는 적일수록 세게 맞힌다. 순간 이동으로 거리를 지켜라.' },
  },
  paladin: {
    sanct: { name: '성역', text: '바닥을 축성해 진지를 만든다. 성역 위의 적은 타고, 나는 단단해진다.' },
    light: { name: '빛의 순환', text: '회복한 만큼 신앙이 쌓이고, 신앙을 심판으로 내리친다.' },
    retri: { name: '응징', text: '맞을수록 갚아 준다. 가시와 약화로 적의 공격을 꺾는다.' },
  },
};

export const CARDS = {
  // ═════ 전사 가레나 ═════
  // 시작: 일격 4 · 방어 4 · 돌진 베기 1
  w_strike:   { name: '일격', cost: 1, type: 'atk', rarity: 'start', cls: 'warrior', target: 'enemy', range: 1, fx: { dmg: 7 } },
  w_defend:   { name: '방어', cost: 1, type: 'def', rarity: 'start', cls: 'warrior', target: 'self', fx: { block: 7 } },
  w_charge:   { name: '돌진 베기', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'charge', target: 'enemy', range: 4, fx: { dash: 4, dmg: 5, momDmg: 2 } },
  // 돌격: 반동
  w_rush:     { name: '들이받기', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'charge', target: 'enemy', range: 1, fx: { dmg: 5, momDmg: 3, knock: 2 } },
  w_stride:   { name: '질풍 걸음', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'warrior', arch: 'charge', target: 'tile', range: 3, fx: { blink: 3, mom: 2 } },
  w_breach:   { name: '돌파', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'charge', target: 'dir', range: 4, fx: { line: 4, dmg: 8, momDmg: 4, knock: 1 } },
  w_slam:     { name: '벽꿍', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'warrior', arch: 'charge', target: 'self', exhaust: true, fx: { slamPow: 1, mom: 2 } },
  w_inertia:  { name: '관성', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'warrior', arch: 'charge', target: 'self', exhaust: true, fx: { inertia: 1 } },
  w_quake:    { name: '대지 가르기', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'charge', target: 'dir', range: 4, fx: { line: 4, dmg: 9, stun: 1 } },
  // 철벽: 제자리, 방어막 → 공격
  w_hold:     { name: '버티기', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'warrior', arch: 'fort', target: 'self', exhaust: true, fx: { fortify: 7, block: 6 } },
  w_shieldbash:{ name: '방패 치기', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'fort', target: 'enemy', range: 1, fx: { dmg: 5, blockDmg: 1 } },
  w_bulwark:  { name: '불굴', cost: 2, type: 'def', rarity: 'uncommon', cls: 'warrior', arch: 'fort', target: 'self', fx: { block: 18 } },
  w_iron:     { name: '철갑', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'warrior', arch: 'fort', target: 'self', exhaust: true, fx: { barricade: 1, block: 6 } },
  w_taunt:    { name: '도발', cost: 1, type: 'def', rarity: 'uncommon', cls: 'warrior', arch: 'fort', target: 'self', fx: { pullAll: 3, block: 7 } },
  // 광전사: 잃은 체력, 힘
  w_bloodlust:{ name: '피의 갈증', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'warrior', arch: 'berserk', target: 'self', fx: { selfDmg: 3, str: 2 } },
  w_scar:     { name: '흉터', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'warrior', arch: 'berserk', target: 'self', exhaust: true, fx: { scar: 1 } },
  w_heavy:    { name: '분노의 일격', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'berserk', target: 'enemy', range: 1, fx: { dmg: 16, vuln: 2 } },
  w_laststand:{ name: '최후의 일격', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'berserk', target: 'enemy', range: 1, fx: { dmg: 8, missing: 4 } },
  w_rampage:  { name: '광란', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'berserk', target: 'self', fx: { aoe: 1, dmg: 6, hits: 2 } },
  w_execute:  { name: '처형', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', arch: 'berserk', target: 'enemy', range: 1, fx: { dmg: 10, execute: 2 } },

  // ═════ 도적 네린 ═════
  // 시작: 단도 4 · 구르기 4 · 그림자 밟기 1
  r_dagger:   { name: '단도', cost: 1, type: 'atk', rarity: 'start', cls: 'rogue', target: 'enemy', range: 1, fx: { dmg: 6 } },
  r_roll:     { name: '구르기', cost: 1, type: 'def', rarity: 'start', cls: 'rogue', target: 'self', fx: { block: 5, retreat: 1 } },
  r_shadow:   { name: '그림자 밟기', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'assassin', target: 'tile', range: 4, fx: { blink: 4, empower: 5 } },
  // 암살: 표식
  r_mark:     { name: '표적', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'assassin', target: 'enemy', range: 6, fx: { mark: 4, draw: 1 } },
  r_backstab: { name: '배후 찌르기', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'rogue', arch: 'assassin', target: 'enemy', range: 1, fx: { dmg: 8, backstab: 10 } },
  r_assassin: { name: '암살', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'rogue', arch: 'assassin', target: 'enemy', range: 1, fx: { dmg: 14, markX: 2.5 } },
  r_vanish:   { name: '잠적', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'assassin', target: 'tile', range: 6, fx: { blink: 6, block: 6 } },
  r_ricochet: { name: '도탄 단검', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'rogue', arch: 'assassin', target: 'enemy', range: 6, fx: { dmg: 6, chain: 2 } },
  // 맹독
  r_venom:    { name: '독 바르기', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'poison', target: 'self', fx: { venom: 2 } },
  r_needle:   { name: '독침', cost: 0, type: 'atk', rarity: 'uncommon', cls: 'rogue', arch: 'poison', target: 'enemy', range: 4, fx: { dmg: 1, poison: 1 } },
  r_toxic:    { name: '맹독 구름', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'rogue', arch: 'poison', target: 'tile', range: 5, fx: { aoe: 1, dmg: 1, poison: 3 } },
  r_plague:   { name: '전염', cost: 2, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'poison', target: 'self', exhaust: true, fx: { plague: 1 } },
  r_rupture:  { name: '독 터뜨리기', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'rogue', arch: 'poison', target: 'enemy', range: 5, fx: { dmg: 0, poisonBurst: 1 } },
  // 덫꾼
  r_spike:    { name: '가시 덫', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'trap', target: 'tile', range: 4, fx: { trap: { dmg: 15, root: 2 } } },
  r_gas:      { name: '독가스 덫', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'trap', target: 'tile', range: 4, fx: { trap: { dmg: 2, poison: 6, aoe: 1 } } },
  r_lure:     { name: '휘파람', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'trap', target: 'self', fx: { lure: 2, block: 5 } },
  r_detonate: { name: '기폭', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'rogue', arch: 'trap', target: 'self', fx: { detonate: 1 } },
  r_snare:    { name: '올무 숙련', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'rogue', arch: 'trap', target: 'self', exhaust: true, fx: { trapPow: 5 } },
  // 어느 방향에나
  r_combo:    { name: '연격', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'rogue', target: 'enemy', range: 1, fx: { dmg: 4, hits: 3 } },
  r_smoke:    { name: '연막탄', cost: 1, type: 'def', rarity: 'uncommon', cls: 'rogue', target: 'self', fx: { block: 6, weakAll: 2 } },
  r_preparation:{ name: '준비', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'rogue', target: 'self', exhaust: true, fx: { draw: 3, charge: 1 } },

  // ═════ 마법사 아젤 ═════
  // 시작: 마력 화살 4 · 마력 방벽 4 · 서리 화살 1
  m_bolt:     { name: '마력 화살', cost: 1, type: 'atk', rarity: 'start', cls: 'mage', target: 'enemy', range: 6, fx: { dmg: 7 } },
  m_ward:     { name: '마력 방벽', cost: 1, type: 'def', rarity: 'start', cls: 'mage', target: 'self', fx: { block: 7 } },
  m_frost:    { name: '서리 화살', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'frost', target: 'enemy', range: 6, fx: { dmg: 4, root: 2 } },
  // 화염: 화상
  m_fireball: { name: '화염구', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'fire', target: 'enemy', range: 7, fx: { dmg: 5, burn: 3 } },
  m_ignite:   { name: '점화', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'fire', target: 'enemy', range: 7, fx: { burnX2: 1, dmg: 2 } },
  m_combust:  { name: '연소', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'fire', target: 'enemy', range: 7, fx: { dmg: 0, burnBurst: 3 } },
  m_nova:     { name: '불꽃 고리', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'fire', target: 'tile', range: 6, fx: { aoe: 1, dmg: 6, burn: 3 } },
  m_meteor:   { name: '운석', cost: 3, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'fire', target: 'tile', range: 7, fx: { aoe: 2, dmg: 15, burn: 3 } },
  // 냉기: 빙결
  m_freeze:   { name: '빙결', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'mage', arch: 'frost', target: 'enemy', range: 6, fx: { freeze: 3 } },
  m_shatter:  { name: '산산조각', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'frost', target: 'enemy', range: 6, fx: { dmg: 9, frozenX: 2 } },
  m_blizzard: { name: '눈보라', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'frost', target: 'tile', range: 6, fx: { aoe: 2, dmg: 5, root: 2 } },
  m_icearmor: { name: '얼음 갑옷', cost: 1, type: 'def', rarity: 'uncommon', cls: 'mage', arch: 'frost', target: 'self', fx: { block: 9, iceArmor: 3 } },
  m_coldsnap: { name: '한파', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'mage', arch: 'frost', target: 'self', fx: { freezeRooted: 1, block: 4 } },
  // 비전: 거리
  m_snipe:    { name: '비전 창', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'arcane', target: 'enemy', range: 9, fx: { dmg: 4, far: 2 } },
  m_blink:    { name: '순간 이동', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'mage', arch: 'arcane', target: 'tile', range: 6, fx: { blink: 6, block: 4 } },
  m_lightning:{ name: '번개', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'arcane', target: 'dir', range: 8, fx: { line: 8, dmg: 11 } },
  m_focus:    { name: '거리 감각', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'mage', arch: 'arcane', target: 'self', exhaust: true, fx: { farPow: 4 } },
  m_repel:    { name: '반발 파동', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'mage', arch: 'arcane', target: 'self', fx: { aoe: 1, dmg: 3, knock: 3 } },
  // 어느 방향에나
  m_chain:    { name: '연쇄 번개', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'enemy', range: 7, fx: { dmg: 8, chain: 3 } },
  m_arcane:   { name: '비전 지능', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'mage', target: 'self', fx: { draw: 3 } },
  m_spark:    { name: '불티', cost: 0, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'enemy', range: 6, fx: { dmg: 3, burn: 1 } },

  // ═════ 성기사 로젠 ═════
  // 시작: 성스러운 일격 4 · 방패 들기 4 · 축성 1
  p_holy:     { name: '성스러운 일격', cost: 1, type: 'atk', rarity: 'start', cls: 'paladin', target: 'enemy', range: 1, fx: { dmg: 6, holy: 1 } },
  p_shield:   { name: '방패 들기', cost: 1, type: 'def', rarity: 'start', cls: 'paladin', target: 'self', fx: { block: 7 } },
  p_consecrate:{ name: '축성', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'paladin', arch: 'sanct', target: 'self', fx: { aoe: 1, dmg: 4, holy: 1, sanctify: { r: 1, t: 3 } } },
  // 성역: 바닥
  p_sanctum:  { name: '성역 확장', cost: 2, type: 'def', rarity: 'uncommon', cls: 'paladin', arch: 'sanct', target: 'self', fx: { sanctify: { r: 2, t: 3 }, block: 4 } },
  p_pillar:   { name: '빛기둥', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'paladin', arch: 'sanct', target: 'tile', range: 5, fx: { aoe: 1, dmg: 4, holy: 1, sanctify: { r: 1, t: 2 } } },
  p_holyland: { name: '성지', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'paladin', arch: 'sanct', target: 'self', exhaust: true, fx: { sanctPow: 1 } },
  p_hammer:   { name: '정의의 망치', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'paladin', arch: 'sanct', target: 'tile', range: 5, fx: { aoe: 1, dmg: 7, holy: 1, stun: 1 } },
  p_beckon:   { name: '인도', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'paladin', arch: 'sanct', target: 'enemy', range: 5, fx: { pull: 4, block: 4 } },
  // 빛의 순환: 회복 → 신앙 → 심판
  p_heal:     { name: '신성한 치유', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'paladin', arch: 'light', target: 'self', fx: { heal: 7 } },
  p_overflow: { name: '넘치는 빛', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'paladin', arch: 'light', target: 'self', exhaust: true, fx: { overflow: 1, heal: 4 } },
  p_lifestrike:{ name: '생명의 일격', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'paladin', arch: 'light', target: 'enemy', range: 1, fx: { dmg: 6, holy: 1, heal: 3 } },
  p_judgement:{ name: '심판', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'paladin', arch: 'light', target: 'enemy', range: 5, fx: { dmg: 8, holy: 1, faithDmg: 1 } },
  p_radiance: { name: '광휘', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'paladin', arch: 'light', target: 'self', fx: { aoe: 3, dmg: 5, holy: 1, heal: 4 } },
  // 응징: 가시, 약화
  p_aegis:    { name: '수호의 맹세', cost: 1, type: 'def', rarity: 'uncommon', cls: 'paladin', arch: 'retri', target: 'self', fx: { block: 5, thorns: 2 } },
  p_smite:    { name: '응징', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'paladin', arch: 'retri', target: 'enemy', range: 4, fx: { dmg: 6, holy: 1, weak: 1 } },
  p_retribution:{ name: '보복', cost: 2, type: 'skill', rarity: 'uncommon', cls: 'paladin', arch: 'retri', target: 'self', exhaust: true, fx: { retri: 1, thorns: 1 } },
  p_penance:  { name: '참회', cost: 1, type: 'def', rarity: 'uncommon', cls: 'paladin', arch: 'retri', target: 'self', fx: { weakAll: 1, block: 5 } },
  p_vow:      { name: '맹세', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'paladin', arch: 'retri', target: 'self', exhaust: true, fx: { str: 1, charge: 1 } },

  // ── 공용 (어느 직업이나, 모든 계층) ──
  c_quick:    { name: '빠른 베기', cost: 0, type: 'atk', rarity: 'common', target: 'enemy', range: 1, fx: { dmg: 4 } },
  c_solid:    { name: '묵직한 일격', cost: 2, type: 'atk', rarity: 'common', target: 'enemy', range: 1, fx: { dmg: 16 } },
  c_pierce:   { name: '관통 찌르기', cost: 1, type: 'atk', rarity: 'common', target: 'dir', range: 2, fx: { line: 2, dmg: 7, poison: 1 } },
  c_guard:    { name: '수비 태세', cost: 1, type: 'def', rarity: 'common', target: 'self', fx: { block: 8 } },
  c_steady:   { name: '굳건한 수비', cost: 2, type: 'def', rarity: 'common', target: 'self', fx: { block: 17 } },
  c_counter:  { name: '반격 태세', cost: 1, type: 'def', rarity: 'common', target: 'self', fx: { block: 6, thorns: 3 } },
  c_breath:   { name: '숨 고르기', cost: 0, type: 'skill', rarity: 'common', target: 'self', exhaust: true, fx: { charge: 2 } },
  c_focus:    { name: '집중', cost: 1, type: 'skill', rarity: 'common', target: 'self', fx: { draw: 3, charge: 1 } },
  c_secondwind:{ name: '재정비', cost: 1, type: 'skill', rarity: 'common', target: 'self', exhaust: true, fx: { heal: 9 } },
  c_kick:     { name: '걷어차기', cost: 1, type: 'atk', rarity: 'common', target: 'enemy', range: 1, fx: { dmg: 4, knock: 2 } },
  c_stepback: { name: '물러서기', cost: 0, type: 'def', rarity: 'common', target: 'self', fx: { retreat: 2, block: 3 } },
  c_bolas:    { name: '올가미 투척', cost: 1, type: 'atk', rarity: 'common', target: 'enemy', range: 6, fx: { dmg: 3, root: 3 } },
  c_sweep:    { name: '쓸어 베기', cost: 1, type: 'atk', rarity: 'common', target: 'self', fx: { aoe: 1, dmg: 5 } },
  c_javelin:  { name: '투창', cost: 1, type: 'atk', rarity: 'common', target: 'enemy', range: 6, fx: { dmg: 7 } },
  c_bomb:     { name: '화약 단지', cost: 1, type: 'atk', rarity: 'common', target: 'tile', range: 5, fx: { aoe: 1, dmg: 6 } },
  c_sunder:   { name: '갑옷 쪼개기', cost: 1, type: 'atk', rarity: 'common', target: 'enemy', range: 1, fx: { dmg: 5, vuln: 2 } },
  c_hamstring:{ name: '힘줄 끊기', cost: 1, type: 'atk', rarity: 'common', target: 'enemy', range: 1, fx: { dmg: 5, weak: 2 } },
  c_hook:     { name: '갈고리', cost: 1, type: 'atk', rarity: 'common', target: 'enemy', range: 5, fx: { dmg: 3, pull: 4 } },
  c_sprint:   { name: '질주', cost: 0, type: 'skill', rarity: 'common', target: 'tile', range: 3, fx: { blink: 3 } },

  // ── 계층 드롭 (그 계층 이상에서 나온다) ──
  t1_double:  { name: '연속 강타', cost: 1, type: 'atk', rarity: 'uncommon', tier: 1, target: 'enemy', range: 1, fx: { dmg: 5, hits: 2 } },
  t1_iron:    { name: '철벽 방어', cost: 2, type: 'def', rarity: 'uncommon', tier: 1, target: 'self', fx: { block: 20 } },
  t1_acid:    { name: '산성 플라스크', cost: 1, type: 'atk', rarity: 'uncommon', tier: 1, target: 'tile', range: 5, fx: { aoe: 1, dmg: 3, poison: 4 } },
  t1_power:   { name: '힘 강화', cost: 1, type: 'skill', rarity: 'uncommon', tier: 1, target: 'self', fx: { str: 2 } },
  t1_sludge:  { name: '오물 투척', cost: 1, type: 'atk', rarity: 'uncommon', tier: 1, target: 'enemy', range: 5, fx: { dmg: 4, weak: 2, poison: 2 } },
  t2_whirl:   { name: '회오리 베기', cost: 1, type: 'atk', rarity: 'uncommon', tier: 2, target: 'self', fx: { aoe: 1, dmg: 8 } },
  t2_poison:  { name: '독 단검', cost: 1, type: 'atk', rarity: 'uncommon', tier: 2, target: 'enemy', range: 1, fx: { dmg: 4, poison: 5 } },
  t2_flame:   { name: '화염 폭발', cost: 2, type: 'atk', rarity: 'uncommon', tier: 2, target: 'tile', range: 5, fx: { aoe: 1, dmg: 9, burn: 3 } },
  t2_warcry:  { name: '함성', cost: 1, type: 'skill', rarity: 'uncommon', tier: 2, target: 'self', fx: { str: 1, weakAll: 2 } },
  t2_volley:  { name: '일제 사격', cost: 2, type: 'atk', rarity: 'uncommon', tier: 2, target: 'tile', range: 7, fx: { aoe: 2, dmg: 6 } },
  t3_soul:    { name: '영혼 베기', cost: 2, type: 'atk', rarity: 'uncommon', tier: 3, target: 'enemy', range: 1, fx: { dmg: 24 } },
  t3_plague:  { name: '역병 일격', cost: 1, type: 'atk', rarity: 'uncommon', tier: 3, target: 'enemy', range: 1, fx: { dmg: 3, poison: 8 } },
  t3_pact:    { name: '어둠의 계약', cost: 0, type: 'skill', rarity: 'uncommon', tier: 3, target: 'self', fx: { draw: 3, charge: 1, selfDmg: 4 } },
  t3_divine:  { name: '신성한 방패', cost: 1, type: 'def', rarity: 'uncommon', tier: 3, target: 'self', fx: { block: 11, heal: 3 } },
  t3_flash:   { name: '섬광 일격', cost: 1, type: 'atk', rarity: 'uncommon', tier: 3, target: 'enemy', range: 6, fx: { dash: 6, dmg: 9 } },
  t4_drain:   { name: '영혼 흡수', cost: 1, type: 'atk', rarity: 'uncommon', tier: 4, target: 'enemy', range: 3, fx: { dmg: 10, heal: 5 } },
  t4_chaos:   { name: '혼돈 화염', cost: 1, type: 'atk', rarity: 'uncommon', tier: 4, target: 'enemy', range: 7, fx: { dmg: 14, burn: 3, selfDmg: 4 } },
  t4_perfect: { name: '완벽한 가드', cost: 2, type: 'def', rarity: 'uncommon', tier: 4, target: 'self', fx: { block: 26 } },
  t4_rewind:  { name: '되감기', cost: 1, type: 'skill', rarity: 'uncommon', tier: 4, target: 'self', fx: { cycle: 1, charge: 1 } },
  t4_shadowbolt:{ name: '그림자 화살', cost: 1, type: 'atk', rarity: 'uncommon', tier: 4, target: 'enemy', range: 7, fx: { dmg: 8, vuln: 2, chain: 1 } },
  t5_storm:   { name: '뇌우', cost: 3, type: 'atk', rarity: 'uncommon', tier: 5, target: 'self', fx: { aoe: 4, dmg: 15 } },
  t5_bless:   { name: '축복', cost: 1, type: 'skill', rarity: 'uncommon', tier: 5, target: 'self', fx: { draw: 2, str: 2 } },
  t5_timestop:{ name: '시간 정지', cost: 2, type: 'skill', rarity: 'uncommon', tier: 5, target: 'self', exhaust: true, fx: { stunAll: 2 } },
  t5_goldwall:{ name: '황금 장벽', cost: 1, type: 'def', rarity: 'uncommon', tier: 5, target: 'self', fx: { block: 14, weakAll: 1 } },

  // ── 희귀 몹·보스 보상 전용 ──
  x_goldburst:{ name: '황금 폭발', cost: 2, type: 'atk', rarity: 'rare', target: 'tile', range: 6, fx: { aoe: 2, dmg: 13, gold: 10 } },
  x_warlord:  { name: '군주의 포효', cost: 1, type: 'skill', rarity: 'rare', target: 'self', exhaust: true, fx: { str: 4, charge: 2 } },
  x_bonearmor:{ name: '뼈 갑옷', cost: 1, type: 'def', rarity: 'rare', target: 'self', fx: { block: 14, thorns: 5 } },
  x_hexbreak: { name: '저주 끊기', cost: 0, type: 'skill', rarity: 'rare', target: 'self', fx: { cleanse: 1, draw: 3, charge: 1 } },
  x_vaultkey: { name: '곳간 열쇠', cost: 0, type: 'skill', rarity: 'rare', target: 'self', exhaust: true, fx: { charge: 3, draw: 3 } },
  x_phoenix:  { name: '불사조 깃털', cost: 2, type: 'skill', rarity: 'rare', target: 'self', exhaust: true, fx: { heal: 25, cleanse: 1 } },
  x_reaper:   { name: '사신의 낫', cost: 2, type: 'atk', rarity: 'rare', target: 'self', fx: { aoe: 2, dmg: 12, heal: 3 } },
  x_slimecore:{ name: '슬라임 핵', cost: 1, type: 'def', rarity: 'rare', target: 'self', fx: { block: 10, weakAll: 2 } },
  x_crown:    { name: '족장의 왕관', cost: 1, type: 'atk', rarity: 'rare', target: 'enemy', range: 6, fx: { dash: 6, dmg: 12, stun: 1 } },
  x_lich:     { name: '사령의 손길', cost: 1, type: 'atk', rarity: 'rare', target: 'enemy', range: 7, fx: { dmg: 8, chain: 4, poison: 2 } },

  // ── 저주 (적이 덱에 섞어 넣는다) ──
  z_doubt:    { name: '의심', cost: 1, type: 'curse', rarity: 'curse', target: 'self', exhaust: true, fx: {}, note: '쓸모없는 카드. 기세 1을 들여 털어낼 수 있다' },
  z_rot:      { name: '부패', cost: 1, type: 'curse', rarity: 'curse', target: 'self', exhaust: true, fx: {}, onDraw: { selfDmg: 2 }, note: '뽑을 때 체력 2를 잃는다. 기세 1로 털어낸다' },
};
for (const [id, c] of Object.entries(CARDS)) c.id = id;

const NAMES = { dmg: '피해', block: '방어막', heal: '회복', draw: '뽑기', charge: '기세', str: '힘', poison: '독', burn: '화상', root: '속박', stun: '기절', knock: '밀쳐내기', thorns: '가시', weak: '약화', vuln: '취약', mark: '표식', freeze: '빙결' };

export function cardText(c, p = null) {
  const f = c.fx, out = [];
  const str = p ? (p.status.str || 0) : 0;
  if (f.dash) out.push(`${f.dash}칸 안의 적에게 돌진`);
  if (f.blink) out.push(`${f.blink}칸 안으로 순간 이동`);
  if (f.pull) out.push(`${f.pull}칸 끌어당김`);
  if (f.pullAll) out.push(`주변 ${f.pullAll}칸 적을 모두 끌어당김`);
  if (f.lure) out.push(`보이는 적 모두 ${f.lure}칸 끌어당김`);
  if (f.trap) { const t = f.trap; const bits = []; if (t.dmg) bits.push(`${t.dmg} 피해`); if (t.root) bits.push(`속박 ${t.root}`); if (t.poison) bits.push(`독 ${t.poison}`); out.push(`덫 놓기: 밟으면 ${t.aoe ? `주변 ${t.aoe}칸 ` : ''}${bits.join(' · ')}`); }
  if (f.dmg != null && (f.dmg > 0 || !(f.poisonBurst || f.burnBurst))) {
    const d = f.dmg + (f.dmg ? str : 0);
    let s = `${d}${str ? '*' : ''} 피해${f.hits ? ` ×${f.hits}` : ''}`;
    if (f.aoe) s = (c.target === 'self' ? `주변 ${f.aoe}칸 모두 ` : `반경 ${f.aoe}칸 모두 `) + s;
    if (f.line) s = `직선 ${f.line}칸 관통 ` + s;
    out.push(s);
  }
  if (f.momDmg) out.push(`반동 1당 +${f.momDmg} (반동 소모)`);
  if (f.missing) out.push(`잃은 체력 ${f.missing}당 +1`);
  if (f.far) out.push(`떨어진 칸마다 +${f.far}`);
  if (f.faithDmg) out.push(`신앙 1당 +${f.faithDmg} (신앙 소모)`);
  if (f.poisonBurst) out.push(`적의 독 ×${f.poisonBurst} 피해, 독 제거`);
  if (f.burnBurst) out.push(`적의 화상 ×${f.burnBurst} 피해, 화상 제거`);
  if (f.blockDmg) out.push('지금 방어막만큼 피해');
  if (f.chain) out.push(`근처 적 ${f.chain}명에게 튐`);
  if (f.execute) out.push(`체력 절반 이하 적에게 ×${f.execute}`);
  if (f.backstab) out.push(`적 뒤에서 치면 +${f.backstab}`);
  if (f.markX) out.push(`표식 걸린 적에게 ×${f.markX}`);
  if (f.frozenX) out.push(`빙결·속박된 적에게 ×${f.frozenX}`);
  if (f.holy) out.push('신성');
  if (f.burnX2) out.push('적의 화상 두 배');
  for (const k of ['poison', 'burn', 'root', 'knock', 'stun', 'weak', 'vuln', 'mark', 'freeze']) if (f[k]) out.push(`${NAMES[k]} ${f[k]}`);
  if (f.freezeRooted) out.push('속박된 적 모두 빙결 1');
  if (f.weakAll) out.push(`보이는 적 모두 약화 ${f.weakAll}`);
  if (f.sanctify) out.push(`${c.target === 'tile' ? '그 칸' : '내'} 주변 ${f.sanctify.r}칸 성역 ${f.sanctify.t}턴`);
  if (f.block) out.push(`방어막 ${f.block}`);
  if (f.thorns) out.push(`가시 ${f.thorns} (3턴)`);
  if (f.iceArmor) out.push(`${f.iceArmor}턴 동안 나를 때린 적 속박 2`);
  if (f.retreat) out.push(`적에게서 ${f.retreat}칸 물러남`);
  if (f.heal) out.push(`체력 ${f.heal} 회복`);
  if (f.str) out.push(`힘 +${f.str}`);
  if (f.mom) out.push(`반동 +${f.mom}`);
  if (f.empower) out.push(`다음 공격 +${f.empower}`);
  if (f.venom) out.push(`다음 공격 ${f.venom}번에 독 2`);
  if (f.detonate) out.push('놓아 둔 덫을 모두 그 자리에서 터뜨림');
  // 지속(이번 전투 동안)
  if (f.inertia) out.push('지속: 반동 상한 +3, 반동을 써도 절반이 남음');
  if (f.slamPow) out.push('지속: 벽·적에 처박는 피해 2배');
  if (f.fortify) out.push(`지속: 제자리에서 기다릴 때마다 방어막 ${f.fortify}`);
  if (f.barricade) out.push('지속: 방어막이 턴마다 줄지 않음');
  if (f.scar) out.push('지속: 적에게 맞아 체력이 깎일 때마다 힘 +1 (전투당 최대 4)');
  if (f.plague) out.push('지속: 독 걸린 적이 죽으면 그 독이 주변 2칸 적에게 옮는다');
  if (f.trapPow) out.push(`지속: 덫 피해 +${f.trapPow}, 덫을 놓을 때 방어막 3`);
  if (f.farPow) out.push(`지속: 4칸 이상 떨어진 적에게 카드 피해 +${f.farPow}`);
  if (f.sanctPow) out.push(`지속: 성역 피해 +${f.sanctPow}, 성역 위에서 매 턴 체력 1 회복`);
  if (f.overflow) out.push('지속: 넘친 회복은 방어막이 되고, 신앙이 2배로 쌓인다');
  if (f.retri) out.push(`지속: 가시가 사라지지 않고 가시 +${f.retri}`);
  if (f.draw) out.push(`${f.draw}장 뽑기`);
  if (f.charge) out.push(`기세 +${f.charge}`);
  if (f.cycle) out.push('손패를 모두 버리고 그만큼 다시 뽑기');
  if (f.stunAll) out.push(`보이는 적 모두 ${f.stunAll}턴 기절`);
  if (f.cleanse) out.push('손패의 저주 모두 소멸');
  if (f.gold) out.push(`맞힌 적마다 금화 ${f.gold}`);
  if (f.selfDmg) out.push(`자신 체력 -${f.selfDmg}`);
  if (c.note) out.push(c.note);
  if (c.exhaust && c.type !== 'curse') out.push('소멸');
  if (c.range && c.target === 'enemy' && c.range > 1) out.unshift(`사거리 ${c.range}`);
  return out.join(' · ');
}

// 용어 풀이 (카드에 마우스를 올리면 아래에 뜬다)
export const GLOSSARY = {
  방어막: '적의 공격을 체력보다 먼저 막는다. 매 턴 절반이 사라진다.',
  기세: '카드를 쓰는 데 드는 힘. 매 턴 1씩 차고 3까지 모인다.',
  독: '매 턴 독 수치만큼 피해, 그 뒤 1 줄어든다. 단단함을 무시한다.',
  화상: '매 턴 3 피해, 그 뒤 1 줄어든다(수치 = 남은 턴). 단단함을 무시한다.',
  속박: '그 턴 수만큼 움직이지 못한다(공격은 한다).',
  기절: '그 턴 수만큼 아무것도 못 한다.',
  빙결: '그 턴 수만큼 아무것도 못 하고 방패도 못 든다. 얼어 있는 적은 피해를 25% 더 받고, 산산조각 카드에 맞으면 2배 피해와 함께 깨진다.',
  약화: '약화된 적은 주는 피해가 30% 줄어든다.',
  취약: '취약한 대상은 받는 피해가 50% 늘어난다.',
  가시: '나를 때린 적에게 그만큼 되돌려 준다.',
  힘: '모든 카드 공격 피해 +1씩. 전투가 끝나면 사라진다.',
  소멸: '쓰면 이번 전투 동안 사라진다. 전투가 끝나면 돌아온다.',
  신성: '해골·원혼처럼 되살아나는 적을 완전히 없앤다.',
  반동: '전사 전용. 전투 중 움직인 칸마다 1씩 쌓인다(최대 5). 반동 카드가 한꺼번에 쓴다.',
  표식: '도적 전용. 표식 걸린 적은 카드 피해를 50% 더 받고 정면 방패로 막지 못한다. 쓰러지면 기세 +1 · 카드 1장.',
  덫: '도적 전용. 바닥에 깔아 두면 걸어 들어온 적에게 터진다(한 번에 4개까지). 나는 밟아도 안전하다.',
  성역: '성기사 전용. 성역 위의 적은 매 턴 신성 피해 2, 성역 위의 나는 매 턴 방어막 2.',
  신앙: '성기사 전용. 전투 중 회복한 양만큼 쌓이고, 심판 카드가 피해로 바꾼다.',
  지속: '이번 전투가 끝날 때까지 계속되는 효과.',
  단단함: '단단한 적은 한 번 맞을 때마다 피해가 그만큼 줄어든다. 독·화상·덫·성역·벽 충돌은 그대로 들어간다.',
};

export function cardPool({ cls, tier, rarity }) {
  return Object.values(CARDS).filter(c => {
    if (c.rarity === 'start' || c.rarity === 'curse') return false;
    if (rarity && c.rarity !== rarity) return false;
    if (c.cls && c.cls !== cls) return false;
    if (c.tier && c.tier > tier) return false;
    return true;
  });
}
