// 카드 표. 효과는 데이터로만 적고 설명문은 자동으로 만든다(수치와 설명이 어긋나지 않게).
// cost = 기세. 기세는 매 턴 1씩 쌓인다(전투 밖에서도). 가벼운 카드 0~1, 보통 1, 결정타 2~3.
// 카드는 언제든 쓸 수 있다. 다만 손패를 새로 뽑고 덱을 다시 섞는 "순환"은 전투 중에만 돈다.
// target: enemy(적 하나, range 안·시선), self(나), tile(칸 지정), dir(방향 직선), none
// 효과 키: dmg hits aoe line chain execute block blockDmg heal draw charge str poison burn burnX2 weak weakAll vuln
//          root stun knock pull pullAll dash blink retreat selfDmg empower venom thorns holy backstab cycle stunAll cleanse gold
// rarity: start / common / uncommon / rare(희귀 몹·보스 보상) / curse
export const CARDS = {
  // ── 전사 가론: 앞에서 버티고 밀쳐 낸다 ──
  w_strike:   { name: '일격', cost: 1, type: 'atk', rarity: 'start', cls: 'warrior', target: 'enemy', range: 1, fx: { dmg: 7 } },
  w_defend:   { name: '방어', cost: 1, type: 'def', rarity: 'start', cls: 'warrior', target: 'self', fx: { block: 7 } },
  w_charge:   { name: '돌진 베기', cost: 1, type: 'atk', rarity: 'start', cls: 'warrior', target: 'enemy', range: 5, fx: { dash: 5, dmg: 7 } },
  w_cleave:   { name: '휩쓸기', cost: 2, type: 'atk', rarity: 'start', cls: 'warrior', target: 'self', fx: { aoe: 1, dmg: 9 } },
  w_heavy:    { name: '분노의 일격', cost: 2, type: 'atk', rarity: 'start', cls: 'warrior', target: 'enemy', range: 1, fx: { dmg: 18, vuln: 2 } },
  w_shove:    { name: '방패 밀치기', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'warrior', target: 'enemy', range: 1, fx: { dmg: 5, knock: 3 } },
  w_bloodlust:{ name: '피의 갈증', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'warrior', target: 'self', fx: { selfDmg: 3, str: 3 } },
  w_quake:    { name: '대지 가르기', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', target: 'dir', range: 4, fx: { line: 4, dmg: 10, stun: 1 } },
  w_bulwark:  { name: '불굴', cost: 2, type: 'def', rarity: 'uncommon', cls: 'warrior', target: 'self', fx: { block: 16, thorns: 3 } },
  w_execute:  { name: '처형', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', target: 'enemy', range: 1, fx: { dmg: 10, execute: 2 } },
  w_taunt:    { name: '도발', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'warrior', target: 'self', fx: { pullAll: 3, block: 6 } },
  w_shieldwall:{ name: '방패 치기', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'warrior', target: 'enemy', range: 1, fx: { blockDmg: 1 } },
  w_rampage:  { name: '광란', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', target: 'self', fx: { aoe: 1, dmg: 6, hits: 2 } },
  w_iron:     { name: '강철 피부', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'warrior', target: 'self', exhaust: true, fx: { str: 1, block: 10 } },

  // ── 도적 네린: 가벼운 카드를 몰아 쓰고 빠진다 ──
  r_dagger:   { name: '단도', cost: 1, type: 'atk', rarity: 'start', cls: 'rogue', target: 'enemy', range: 1, fx: { dmg: 6 } },
  r_roll:     { name: '구르기', cost: 1, type: 'def', rarity: 'start', cls: 'rogue', target: 'self', fx: { block: 5, retreat: 2 } },
  r_throw:    { name: '단검 투척', cost: 1, type: 'atk', rarity: 'start', cls: 'rogue', target: 'enemy', range: 6, fx: { dmg: 5 } },
  r_fan:      { name: '부채 던지기', cost: 1, type: 'atk', rarity: 'start', cls: 'rogue', target: 'self', fx: { aoe: 2, dmg: 4 } },
  r_shadow:   { name: '그림자 밟기', cost: 1, type: 'skill', rarity: 'start', cls: 'rogue', target: 'tile', range: 5, fx: { blink: 5, empower: 6 } },
  r_combo:    { name: '연격', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'rogue', target: 'enemy', range: 1, fx: { dmg: 4, hits: 3 } },
  r_venom:    { name: '독 바르기', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'rogue', target: 'self', fx: { venom: 4 } },
  r_backstab: { name: '배후 찌르기', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'rogue', target: 'enemy', range: 1, fx: { dmg: 7, backstab: 12 } },
  r_smoke:    { name: '연막탄', cost: 1, type: 'def', rarity: 'uncommon', cls: 'rogue', target: 'self', fx: { block: 6, weakAll: 2 } },
  r_ricochet: { name: '도탄 단검', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'rogue', target: 'enemy', range: 6, fx: { dmg: 5, chain: 2 } },
  r_preparation:{ name: '준비', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'rogue', target: 'self', exhaust: true, fx: { draw: 3, charge: 1 } },
  r_toxic:    { name: '맹독 구름', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'rogue', target: 'tile', range: 5, fx: { aoe: 1, dmg: 2, poison: 6 } },
  r_flurry:   { name: '칼날 폭풍', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'rogue', target: 'self', fx: { aoe: 1, dmg: 4, hits: 3 } },
  r_vanish:   { name: '잠적', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'rogue', target: 'tile', range: 6, fx: { blink: 6, block: 6 } },

  // ── 마법사 아젤: 멀리서 먼저 친다 ──
  m_fireball: { name: '화염구', cost: 1, type: 'atk', rarity: 'start', cls: 'mage', target: 'enemy', range: 7, fx: { dmg: 6, burn: 2 } },
  m_ward:     { name: '마력 방벽', cost: 1, type: 'def', rarity: 'start', cls: 'mage', target: 'self', fx: { block: 6 } },
  m_frost:    { name: '서리 화살', cost: 1, type: 'atk', rarity: 'start', cls: 'mage', target: 'enemy', range: 7, fx: { dmg: 4, root: 2 } },
  m_lightning:{ name: '번개', cost: 2, type: 'atk', rarity: 'start', cls: 'mage', target: 'dir', range: 8, fx: { line: 8, dmg: 12 } },
  m_nova:     { name: '불꽃 고리', cost: 2, type: 'atk', rarity: 'start', cls: 'mage', target: 'tile', range: 6, fx: { aoe: 1, dmg: 7, burn: 2 } },
  m_spark:    { name: '불티', cost: 0, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'enemy', range: 6, fx: { dmg: 3, burn: 1 } },
  m_blink:    { name: '순간 이동', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'mage', target: 'tile', range: 6, fx: { blink: 6, block: 4 } },
  m_meteor:   { name: '운석', cost: 3, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'tile', range: 7, fx: { aoe: 2, dmg: 16, burn: 3 } },
  m_chain:    { name: '연쇄 번개', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'enemy', range: 7, fx: { dmg: 9, chain: 3 } },
  m_blizzard: { name: '눈보라', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'tile', range: 6, fx: { aoe: 2, dmg: 4, root: 2 } },
  m_arcane:   { name: '비전 지능', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'mage', target: 'self', fx: { draw: 3 } },
  m_mirror:   { name: '거울 방벽', cost: 2, type: 'def', rarity: 'uncommon', cls: 'mage', target: 'self', fx: { block: 12, thorns: 4 } },
  m_ignite:   { name: '점화', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'enemy', range: 7, fx: { burnX2: 1, dmg: 2 } },
  m_pyro:     { name: '화염 폭풍', cost: 3, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'self', fx: { aoe: 3, dmg: 9, burn: 3 } },

  // ── 성기사 로젠: 버티며 신성으로 끝낸다 ──
  p_holy:     { name: '성스러운 일격', cost: 1, type: 'atk', rarity: 'start', cls: 'paladin', target: 'enemy', range: 1, fx: { dmg: 7, block: 3, holy: 1 } },
  p_bash:     { name: '방패 강타', cost: 1, type: 'def', rarity: 'start', cls: 'paladin', target: 'enemy', range: 1, fx: { block: 7, dmg: 3, knock: 1 } },
  p_heal:     { name: '신성한 치유', cost: 1, type: 'skill', rarity: 'start', cls: 'paladin', target: 'self', exhaust: true, fx: { heal: 12 } },
  p_judgement:{ name: '심판', cost: 2, type: 'atk', rarity: 'start', cls: 'paladin', target: 'enemy', range: 5, fx: { dmg: 14, holy: 1 } },
  p_consecrate:{ name: '축성', cost: 1, type: 'atk', rarity: 'start', cls: 'paladin', target: 'self', fx: { aoe: 1, dmg: 6, holy: 1 } },
  p_aegis:    { name: '수호의 맹세', cost: 1, type: 'def', rarity: 'uncommon', cls: 'paladin', target: 'self', fx: { block: 10, thorns: 3 } },
  p_smite:    { name: '응징', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'paladin', target: 'enemy', range: 4, fx: { dmg: 8, holy: 1, weak: 2 } },
  p_sanctuary:{ name: '성역', cost: 2, type: 'def', rarity: 'uncommon', cls: 'paladin', target: 'self', fx: { block: 14, heal: 4 } },
  p_hammer:   { name: '정의의 망치', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'paladin', target: 'tile', range: 5, fx: { aoe: 1, dmg: 10, holy: 1, stun: 1 } },
  p_shieldrush:{ name: '방패 돌격', cost: 1, type: 'atk', rarity: 'uncommon', cls: 'paladin', target: 'enemy', range: 4, fx: { dash: 4, block: 4, blockDmg: 1 } },
  p_radiance: { name: '광휘', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'paladin', target: 'self', fx: { aoe: 3, dmg: 6, holy: 1, heal: 3 } },
  p_vow:      { name: '맹세', cost: 0, type: 'skill', rarity: 'uncommon', cls: 'paladin', target: 'self', exhaust: true, fx: { str: 2, charge: 1 } },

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

const NAMES = { dmg: '피해', block: '방어막', heal: '회복', draw: '뽑기', charge: '기세', str: '힘', poison: '독', burn: '화상', root: '속박', stun: '기절', knock: '밀쳐내기', thorns: '가시', weak: '약화', vuln: '취약' };

export function cardText(c, p = null) {
  const f = c.fx, out = [];
  const str = p ? (p.status.str || 0) : 0;
  if (f.dash) out.push(`${f.dash}칸 안의 적에게 돌진`);
  if (f.blink) out.push(`${f.blink}칸 안으로 순간 이동`);
  if (f.pull) out.push(`${f.pull}칸 끌어당김`);
  if (f.pullAll) out.push(`주변 ${f.pullAll}칸 적을 모두 끌어당김`);
  if (f.dmg != null) {
    const d = f.dmg + (f.dmg ? str : 0);
    let s = `${d}${str ? '*' : ''} 피해${f.hits ? ` ×${f.hits}` : ''}`;
    if (f.aoe) s = (c.target === 'self' ? `주변 ${f.aoe}칸 모두 ` : `반경 ${f.aoe}칸 모두 `) + s;
    if (f.line) s = `직선 ${f.line}칸 관통 ` + s;
    out.push(s);
  }
  if (f.blockDmg) out.push('지금 방어막만큼 피해');
  if (f.chain) out.push(`근처 적 ${f.chain}명에게 튐`);
  if (f.execute) out.push(`체력 절반 이하 적에게 ×${f.execute}`);
  if (f.backstab) out.push(`적 뒤에서 치면 +${f.backstab}`);
  if (f.holy) out.push('신성');
  if (f.burnX2) out.push('적의 화상 두 배');
  for (const k of ['poison', 'burn', 'root', 'knock', 'stun', 'weak', 'vuln']) if (f[k]) out.push(`${NAMES[k]} ${f[k]}`);
  if (f.weakAll) out.push(`보이는 적 모두 약화 ${f.weakAll}`);
  if (f.block) out.push(`방어막 ${f.block}`);
  if (f.thorns) out.push(`가시 ${f.thorns} (3턴)`);
  if (f.retreat) out.push(`적에게서 ${f.retreat}칸 물러남`);
  if (f.heal) out.push(`체력 ${f.heal} 회복`);
  if (f.str) out.push(`힘 +${f.str}`);
  if (f.empower) out.push(`다음 공격 +${f.empower}`);
  if (f.venom) out.push(`공격 ${f.venom}번에 독 2`);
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
  독: '매 턴 독 수치만큼 피해, 그 뒤 1 줄어든다.',
  화상: '매 턴 2 피해, 그 뒤 1 줄어든다.',
  속박: '그 턴 수만큼 움직이지 못한다(공격은 한다).',
  기절: '그 턴 수만큼 아무것도 못 한다.',
  약화: '약화된 적은 주는 피해가 30% 줄어든다.',
  취약: '취약한 대상은 받는 피해가 50% 늘어난다.',
  가시: '나를 때린 적에게 그만큼 되돌려 준다.',
  힘: '모든 카드 공격 피해 +1씩. 전투가 끝나면 사라진다.',
  소멸: '쓰면 이번 전투 동안 사라진다. 전투가 끝나면 돌아온다.',
  신성: '해골·원혼처럼 되살아나는 적을 완전히 없앤다.',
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
