// 카드 표. 효과는 데이터로만 적고 설명문은 자동으로 만든다(수치와 설명이 어긋나지 않게).
// cost = 기세. 기세는 매 턴 1씩 쌓이고 보통 카드가 2 → "2턴에 1장". 1코스트는 가벼운 카드, 3코스트는 무거운 카드.
// target: enemy(적 하나, range 안·시선), self(나), tile(빈 칸 포함 칸 지정), dir(방향 직선), none
// 효과 키: dmg hits aoe line block heal draw charge str poison burn weak vuln root stun knock dash blink retreat
//          selfDmg empower thorns holy exhaust(카드 속성) gold cleanse
// rarity: start / common / uncommon / rare(희귀 몹 보상) / curse
export const CARDS = {
  // ── 전사 가론 ──
  w_strike:   { name: '일격', cost: 2, type: 'atk', rarity: 'start', cls: 'warrior', target: 'enemy', range: 1, fx: { dmg: 7 } },
  w_defend:   { name: '방어', cost: 2, type: 'def', rarity: 'start', cls: 'warrior', target: 'self', fx: { block: 9 } },
  w_charge:   { name: '돌진 베기', cost: 2, type: 'atk', rarity: 'start', cls: 'warrior', target: 'enemy', range: 4, fx: { dash: 4, dmg: 6 } },
  w_heavy:    { name: '분노의 일격', cost: 3, type: 'atk', rarity: 'start', cls: 'warrior', target: 'enemy', range: 1, fx: { dmg: 16 } },
  w_shove:    { name: '방패 밀치기', cost: 2, type: 'atk', rarity: 'start', cls: 'warrior', target: 'enemy', range: 1, fx: { dmg: 4, knock: 3 } },
  w_cleave:   { name: '휩쓸기', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'warrior', target: 'self', fx: { aoe: 1, dmg: 6 } },
  w_bloodlust:{ name: '피의 갈증', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'warrior', target: 'self', fx: { selfDmg: 3, str: 2 } },

  // ── 도적 네린 (손패 6장, 가벼운 카드) ──
  r_dagger:   { name: '단도', cost: 1, type: 'atk', rarity: 'start', cls: 'rogue', target: 'enemy', range: 1, fx: { dmg: 4 } },
  r_roll:     { name: '구르기', cost: 1, type: 'def', rarity: 'start', cls: 'rogue', target: 'self', fx: { block: 3, retreat: 2 } },
  r_throw:    { name: '단검 투척', cost: 1, type: 'atk', rarity: 'start', cls: 'rogue', target: 'enemy', range: 4, fx: { dmg: 3 } },
  r_combo:    { name: '연격', cost: 2, type: 'atk', rarity: 'start', cls: 'rogue', target: 'enemy', range: 1, fx: { dmg: 4, hits: 2 } },
  r_shadow:   { name: '그림자 밟기', cost: 2, type: 'skill', rarity: 'start', cls: 'rogue', target: 'tile', range: 4, fx: { blink: 4, empower: 5 } },
  r_venom:    { name: '독 바르기', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'rogue', target: 'self', fx: { venom: 3 } },
  r_backstab: { name: '배후 찌르기', cost: 2, type: 'atk', rarity: 'uncommon', cls: 'rogue', target: 'enemy', range: 1, fx: { dmg: 6, backstab: 8 } },

  // ── 마법사 아젤 ──
  m_fireball: { name: '화염구', cost: 2, type: 'atk', rarity: 'start', cls: 'mage', target: 'enemy', range: 5, fx: { dmg: 6, burn: 2 } },
  m_ward:     { name: '마력 방벽', cost: 2, type: 'def', rarity: 'start', cls: 'mage', target: 'self', fx: { block: 7, draw: 1 } },
  m_lightning:{ name: '번개', cost: 3, type: 'atk', rarity: 'start', cls: 'mage', target: 'dir', range: 6, fx: { line: 6, dmg: 11 } },
  m_frost:    { name: '서리 화살', cost: 2, type: 'atk', rarity: 'start', cls: 'mage', target: 'enemy', range: 5, fx: { dmg: 3, root: 2 } },
  m_spark:    { name: '불티', cost: 1, type: 'atk', rarity: 'start', cls: 'mage', target: 'enemy', range: 3, fx: { dmg: 2, burn: 1 } },
  m_blink:    { name: '순간 이동', cost: 1, type: 'skill', rarity: 'uncommon', cls: 'mage', target: 'tile', range: 5, fx: { blink: 5 } },
  m_meteor:   { name: '운석', cost: 3, type: 'atk', rarity: 'uncommon', cls: 'mage', target: 'tile', range: 5, fx: { aoe: 1, dmg: 10, burn: 2 } },

  // ── 성기사 로젠 ──
  p_holy:     { name: '성스러운 일격', cost: 2, type: 'atk', rarity: 'start', cls: 'paladin', target: 'enemy', range: 1, fx: { dmg: 6, block: 3, holy: 1 } },
  p_bash:     { name: '방패 강타', cost: 2, type: 'def', rarity: 'start', cls: 'paladin', target: 'enemy', range: 1, fx: { block: 6, dmg: 3, knock: 1 } },
  p_heal:     { name: '신성한 치유', cost: 2, type: 'skill', rarity: 'start', cls: 'paladin', target: 'self', exhaust: true, fx: { heal: 9 } },
  p_judgement:{ name: '심판', cost: 3, type: 'atk', rarity: 'start', cls: 'paladin', target: 'enemy', range: 3, fx: { dmg: 13, holy: 1 } },
  p_consecrate:{ name: '축성', cost: 2, type: 'atk', rarity: 'start', cls: 'paladin', target: 'self', fx: { aoe: 1, dmg: 5, holy: 1 } },
  p_aegis:    { name: '수호의 맹세', cost: 2, type: 'def', rarity: 'uncommon', cls: 'paladin', target: 'self', fx: { block: 8, thorns: 3 } },

  // ── 공용 (어느 직업이나, 모든 계층) ──
  c_quick:    { name: '빠른 베기', cost: 1, type: 'atk', rarity: 'common', target: 'enemy', range: 1, fx: { dmg: 3 } },
  c_solid:    { name: '묵직한 일격', cost: 3, type: 'atk', rarity: 'common', target: 'enemy', range: 1, fx: { dmg: 13 } },
  c_pierce:   { name: '관통 찌르기', cost: 2, type: 'atk', rarity: 'common', target: 'dir', range: 2, fx: { line: 2, dmg: 6, poison: 1 } },
  c_guard:    { name: '수비 태세', cost: 1, type: 'def', rarity: 'common', target: 'self', fx: { block: 4 } },
  c_steady:   { name: '굳건한 수비', cost: 3, type: 'def', rarity: 'common', target: 'self', fx: { block: 15 } },
  c_counter:  { name: '반격 태세', cost: 2, type: 'def', rarity: 'common', target: 'self', fx: { block: 5, thorns: 3 } },
  c_breath:   { name: '숨 고르기', cost: 0, type: 'skill', rarity: 'common', target: 'self', exhaust: true, fx: { charge: 2 } },
  c_focus:    { name: '집중', cost: 1, type: 'skill', rarity: 'common', target: 'self', fx: { draw: 2 } },
  c_adrenaline:{ name: '아드레날린', cost: 1, type: 'skill', rarity: 'common', target: 'self', fx: { str: 1, draw: 1 } },
  c_secondwind:{ name: '재정비', cost: 2, type: 'skill', rarity: 'common', target: 'self', exhaust: true, fx: { heal: 7 } },
  c_kick:     { name: '걷어차기', cost: 1, type: 'atk', rarity: 'common', target: 'enemy', range: 1, fx: { dmg: 2, knock: 2 } },
  c_stepback: { name: '물러서기', cost: 1, type: 'def', rarity: 'common', target: 'self', fx: { retreat: 2, block: 3 } },
  c_bolas:    { name: '올가미 투척', cost: 2, type: 'atk', rarity: 'common', target: 'enemy', range: 4, fx: { dmg: 2, root: 3 } },

  // ── 계층 드롭 (tier 이상에서 나온다) ──
  t1_double:  { name: '연속 강타', cost: 2, type: 'atk', rarity: 'uncommon', tier: 1, target: 'enemy', range: 1, fx: { dmg: 5, hits: 2 } },
  t1_iron:    { name: '철벽 방어', cost: 3, type: 'def', rarity: 'uncommon', tier: 1, target: 'self', fx: { block: 17 } },
  t1_acid:    { name: '산성 플라스크', cost: 2, type: 'atk', rarity: 'uncommon', tier: 1, target: 'tile', range: 4, fx: { aoe: 1, dmg: 3, poison: 2 } },
  t1_power:   { name: '힘 강화', cost: 2, type: 'skill', rarity: 'uncommon', tier: 1, target: 'self', fx: { str: 2 } },
  t2_whirl:   { name: '회오리 베기', cost: 2, type: 'atk', rarity: 'uncommon', tier: 2, target: 'self', fx: { aoe: 1, dmg: 7 } },
  t2_poison:  { name: '독 단검', cost: 1, type: 'atk', rarity: 'uncommon', tier: 2, target: 'enemy', range: 1, fx: { dmg: 3, poison: 3 } },
  t2_flame:   { name: '화염 폭발', cost: 3, type: 'atk', rarity: 'uncommon', tier: 2, target: 'tile', range: 3, fx: { aoe: 1, dmg: 7, burn: 3 } },
  t2_warcry:  { name: '함성', cost: 2, type: 'skill', rarity: 'uncommon', tier: 2, target: 'self', fx: { str: 1, charge: 1, draw: 1 } },
  t3_soul:    { name: '영혼 베기', cost: 3, type: 'atk', rarity: 'uncommon', tier: 3, target: 'enemy', range: 1, fx: { dmg: 20 } },
  t3_plague:  { name: '역병 일격', cost: 2, type: 'atk', rarity: 'uncommon', tier: 3, target: 'enemy', range: 1, fx: { dmg: 3, poison: 6 } },
  t3_pact:    { name: '어둠의 계약', cost: 0, type: 'skill', rarity: 'uncommon', tier: 3, target: 'self', fx: { draw: 2, charge: 1, selfDmg: 4 } },
  t3_divine:  { name: '신성한 방패', cost: 2, type: 'def', rarity: 'uncommon', tier: 3, target: 'self', fx: { block: 10, heal: 3 } },
  t3_flash:   { name: '섬광 일격', cost: 2, type: 'atk', rarity: 'uncommon', tier: 3, target: 'enemy', range: 5, fx: { dash: 5, dmg: 8 } },
  t4_drain:   { name: '영혼 흡수', cost: 2, type: 'atk', rarity: 'uncommon', tier: 4, target: 'enemy', range: 2, fx: { dmg: 9, heal: 5 } },
  t4_chaos:   { name: '혼돈 화염', cost: 2, type: 'atk', rarity: 'uncommon', tier: 4, target: 'enemy', range: 5, fx: { dmg: 12, burn: 3, selfDmg: 4 } },
  t4_perfect: { name: '완벽한 가드', cost: 3, type: 'def', rarity: 'uncommon', tier: 4, target: 'self', fx: { block: 22 } },
  t4_rewind:  { name: '되감기', cost: 1, type: 'skill', rarity: 'uncommon', tier: 4, target: 'self', fx: { cycle: 1 } },
  t5_storm:   { name: '뇌우', cost: 3, type: 'atk', rarity: 'uncommon', tier: 5, target: 'self', fx: { aoe: 4, dmg: 12 } },
  t5_bless:   { name: '축복', cost: 1, type: 'skill', rarity: 'uncommon', tier: 5, target: 'self', fx: { draw: 2, str: 1 } },
  t5_timestop:{ name: '시간 정지', cost: 3, type: 'skill', rarity: 'uncommon', tier: 5, target: 'self', exhaust: true, fx: { stunAll: 2 } },

  // ── 희귀 몹 보상 전용 ──
  x_goldburst:{ name: '황금 폭발', cost: 3, type: 'atk', rarity: 'rare', target: 'tile', range: 4, fx: { aoe: 2, dmg: 10, gold: 10 } },
  x_warlord:  { name: '군주의 포효', cost: 2, type: 'skill', rarity: 'rare', target: 'self', exhaust: true, fx: { str: 3, charge: 2 } },
  x_bonearmor:{ name: '뼈 갑옷', cost: 2, type: 'def', rarity: 'rare', target: 'self', fx: { block: 12, thorns: 4 } },
  x_hexbreak: { name: '저주 끊기', cost: 1, type: 'skill', rarity: 'rare', target: 'self', fx: { cleanse: 1, draw: 2, charge: 1 } },
  x_vaultkey: { name: '곳간 열쇠', cost: 0, type: 'skill', rarity: 'rare', target: 'self', exhaust: true, fx: { charge: 3, draw: 2 } },
  x_phoenix:  { name: '불사조 깃털', cost: 3, type: 'skill', rarity: 'rare', target: 'self', exhaust: true, fx: { heal: 18, cleanse: 1 } },
  x_reaper:   { name: '사신의 낫', cost: 3, type: 'atk', rarity: 'rare', target: 'self', fx: { aoe: 2, dmg: 9, heal: 2 } },

  // ── 저주 (적이 덱에 섞어 넣는다) ──
  z_doubt:    { name: '의심', cost: 2, type: 'curse', rarity: 'curse', target: 'self', exhaust: true, fx: {}, note: '쓸모없는 카드. 기세 2를 들여 털어낼 수 있다' },
  z_rot:      { name: '부패', cost: 2, type: 'curse', rarity: 'curse', target: 'self', exhaust: true, fx: {}, onDraw: { selfDmg: 2 }, note: '뽑을 때 체력 2를 잃는다. 기세 2로 털어낸다' },
};
for (const [id, c] of Object.entries(CARDS)) c.id = id;

const NAMES = { dmg: '피해', block: '방어막', heal: '회복', draw: '뽑기', charge: '기세', str: '힘', poison: '독', burn: '화상', root: '속박', stun: '기절', knock: '밀쳐내기', thorns: '가시' };

export function cardText(c, p = null) {
  const f = c.fx, out = [];
  const str = p ? (p.status.str || 0) + (p.relicBonus?.dmg || 0) : 0;
  if (f.dash) out.push(`${f.dash}칸 안의 적에게 돌진`);
  if (f.blink) out.push(`${f.blink}칸 안으로 순간 이동`);
  if (f.dmg != null) {
    const d = f.dmg + (f.dmg ? str : 0);
    let s = `${d}${str ? '*' : ''} 피해${f.hits ? ` ×${f.hits}` : ''}`;
    if (f.aoe) s = (c.target === 'self' ? `주변 ${f.aoe}칸 모두 ` : `반경 ${f.aoe}칸 모두 `) + s;
    if (f.line) s = `직선 ${f.line}칸 관통 ` + s;
    out.push(s);
  }
  if (f.backstab) out.push(`적 뒤에서 치면 +${f.backstab}`);
  if (f.holy) out.push('신성(해골은 다시 못 일어남)');
  for (const k of ['poison', 'burn', 'root', 'knock']) if (f[k]) out.push(`${NAMES[k]} ${f[k]}`);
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

export function cardPool({ cls, tier, rarity }) {
  return Object.values(CARDS).filter(c => {
    if (c.rarity === 'start' || c.rarity === 'curse') return false;
    if (rarity && c.rarity !== rarity) return false;
    if (c.cls && c.cls !== cls) return false;
    if (c.tier && c.tier > tier) return false;
    return true;
  });
}
