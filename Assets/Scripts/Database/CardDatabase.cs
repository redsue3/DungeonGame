using System.Collections.Generic;
using UnityEngine;

public static class CardDatabase
{
    // 밸런스 기준 (2026-12-23). 에너지 1 ≈ 6점, 2코스트 ≈ 13점, 3코스트 ≈ 20점, 0코스트 ≈ 3점.
    //   데미지·방어막 1 = 1점, 드로우 1장 = 3점, 회복 1 = 1.2점, 힘 1 = 3점, 독·화상 1 = 1.5점, 자해 1 = -1점,
    //   사거리 1칸 늘 때마다 +1점, 광역은 ×1.5. 공용 카드는 1점 약하게, 2·3계층 드롭은 1·2점 강하게.
    //   같은 코스트에 같은 효과면 같은 수치: 1코스트 순수 드로우는 2장(드로우 마법·집중), 3장은 체력을 내는 어둠의 계약뿐.
    // 직업 스타터는 직업 체력·에너지와 함께 맞춘 것이라 기준에서 조금 벗어난다(마법사 화염구 등).
    private static readonly Dictionary<string, Card> table = new Dictionary<string, Card>
    {
        // 전사 스타터
        ["strike"]        = new Card("strike",        "전사의 일격",   1, CardType.Attack,  dmg:  6),
        ["defend"]        = new Card("defend",        "방어",         1, CardType.Defense, blk:  5),
        ["heavy_strike"]  = new Card("heavy_strike",  "분노의 일격",   2, CardType.Attack,  dmg: 14),

        // 도적 스타터
        ["dagger"]        = new Card("dagger",        "단도",         1, CardType.Attack,  dmg: 4),
        ["evade"]         = new Card("evade",         "회피",         1, CardType.Defense, blk: 4),
        ["combo"]         = new Card("combo",         "연격",         2, CardType.Attack,  dmg: 8, draw: 1),   // 12-23: 5→8 (2코스트인데 1코스트 단도 하나 남짓이었음)

        // 마법사 스타터
        // fireball/lightning은 4단계(전투 그리드) 부터 사거리 3짜리 원거리 주문 - 마법사의 "키이팅" 정체성
        ["fireball"]      = new Card("fireball",      "화염구",       1, CardType.Attack,  dmg:  7, range: 3),
        ["mana_shield"]   = new Card("mana_shield",   "마력 방벽",    1, CardType.Defense, blk:  4),
        ["lightning"]     = new Card("lightning",     "번개",         2, CardType.Attack,  dmg: 15, range: 3),   // 12-23: 18→15 (분노의 일격 14가 근접인데 원거리 3칸이 더 셌음)
        ["draw_spell"]    = new Card("draw_spell",    "드로우 마법",  1, CardType.Skill,   draw: 2),

        // 성기사 스타터
        // judgement는 원거리 신성 주문 취급 (사거리 2)
        ["holy_strike"]   = new Card("holy_strike",   "성스러운 일격", 1, CardType.Attack,  dmg: 5),
        ["shield_bash"]   = new Card("shield_bash",   "방패 강타",    1, CardType.Defense, blk: 6),
        ["sacred_heal"]   = new Card("sacred_heal",   "신성한 치유",  2, CardType.Skill,   heal: 10),   // 12-23: 8→10
        ["judgement"]     = new Card("judgement",     "심판",         2, CardType.Attack,  dmg: 14, range: 2),

        // 1계층 드롭
        ["double_strike"] = new Card("double_strike", "연속 강타",    2, CardType.Attack,  dmg: 10, draw: 1),   // 12-23: 같은 1계층 분노의 일격(14)보다 약하기만 해서 드로우 1 추가
        ["iron_defense"]  = new Card("iron_defense",  "철벽 방어",    2, CardType.Defense, blk: 12),
        ["power_up"]      = new Card("power_up",      "힘 강화",      1, CardType.Skill,   str: 2),
        ["quick_draw"]    = new Card("quick_draw",    "신속 드로우",  0, CardType.Skill,   draw: 1),   // 12-23: 1코스트 3장 → 0코스트 1장 (1코스트 2장 카드들과 어긋났음)
        ["acid_slime"]    = new Card("acid_slime",    "산성 슬라임",  1, CardType.Attack,  dmg: 3, poison: 2, range: 2),   // 던지는 카드: 사거리 2
        ["holy_blade"]    = new Card("holy_blade",    "성검",         2, CardType.Attack,  dmg: 10, heal: 4),

        // 2계층 드롭
        ["whirlwind"]     = new Card("whirlwind",     "회오리 베기",  2, CardType.Attack,  dmg: 8,  aoe: true, range: 1),  // 광역: 붙어 있는 적 모두
        ["poison_blade"]  = new Card("poison_blade",  "독 단검",      1, CardType.Attack,  dmg: 4, poison: 3),
        ["flame_burst"]   = new Card("flame_burst",   "화염 폭발",    2, CardType.Attack,  dmg: 7, burn: 2, aoe: true, range: 2), // 광역 2칸. 12-23: 10→7
        ["mana_surge"]    = new Card("mana_surge",    "마나 폭주",    2, CardType.Skill,   draw: 4),   // 12-23: 1코스트 2장은 집중과 똑같아서 2코스트 4장으로
        ["fortify"]       = new Card("fortify",       "요새화",       2, CardType.Defense, blk: 14),
        ["dark_pact"]     = new Card("dark_pact",     "어둠의 계약",  1, CardType.Skill,   draw: 3, selfDmg: 3),
        ["divine_shield"] = new Card("divine_shield", "신성한 방패",  2, CardType.Defense, blk: 10, heal: 3),

        // 3계층 드롭
        ["soul_slash"]    = new Card("soul_slash",    "영혼 베기",    2, CardType.Attack,  dmg: 18),
        ["perfect_guard"] = new Card("perfect_guard", "완벽한 가드",  2, CardType.Defense, blk: 18),
        ["plague_strike"] = new Card("plague_strike", "역병 일격",    1, CardType.Attack,  dmg: 3, poison: 5),   // 12-23: 5→3
        ["soul_drain"]    = new Card("soul_drain",    "영혼 흡수",    2, CardType.Attack,  dmg: 10, heal: 6),
        ["chaos_flame"]   = new Card("chaos_flame",   "혼돈 화염",    1, CardType.Attack,  dmg: 8, burn: 3, selfDmg: 4, range: 3),   // 12-23: 0→1코스트
        ["thunder_storm"] = new Card("thunder_storm", "뇌우",         3, CardType.Attack,  dmg: 15, aoe: true, range: Card.WholeRoom),   // 방 전체. 12-23: 12→15
        ["blessing"]      = new Card("blessing",      "축복",         1, CardType.Skill,   draw: 2, str: 1),

        // 기본(일반) 카드 — 직업 무관, 전 계층 공통 등장 (2026-07-05 추가)
        // 코스트는 2026-07-09에 전 직업 공용 매커닉으로 전환되며 실제 위력에 맞춰 재산정 (기존엔 마법사 전용 매커닉이라 전부 0코스트였음)
        ["quick_slash"]    = new Card("quick_slash",    "빠른 베기",     0, CardType.Attack,  dmg: 3),   // 12-23: 1→0코스트 (1코스트 3은 너무 약했음)
        ["solid_strike"]   = new Card("solid_strike",   "묵직한 일격",   2, CardType.Attack,  dmg: 11),
        ["puncture"]       = new Card("puncture",       "관통",         1, CardType.Attack,  dmg: 3, poison: 1, range: 2),   // 찌르기: 사거리 2. 12-23: 6→3 (공용인데 전사 일격보다 셌음)
        ["guard_up"]       = new Card("guard_up",       "수비 태세",     1, CardType.Defense, blk: 5),   // 12-23: 6→5 (공용인데 전사 방어보다 셌음)
        ["steady_guard"]   = new Card("steady_guard",   "굳건한 수비",   2, CardType.Defense, blk: 11),
        ["counter_stance"] = new Card("counter_stance", "반격 태세",     1, CardType.Defense, blk: 3, draw: 1),   // 12-23: 5→3
        ["focus"]          = new Card("focus",          "집중",         1, CardType.Skill,   draw: 2),
        ["adrenaline"]     = new Card("adrenaline",     "아드레날린",    1, CardType.Skill,   str: 1, draw: 1),
        ["second_wind"]    = new Card("second_wind",    "재정비",       1, CardType.Skill,   heal: 5),
        ["toughen"]        = new Card("toughen",        "담금질",       1, CardType.Skill,   str: 1, blk: 3),   // 12-23: 힘 강화(1계층)와 똑같아서 힘 1 + 방어막 3으로
    };

    public static Card Create(string id)
    {
        if (table.TryGetValue(id, out Card card)) return card.Clone();
        Debug.LogError($"CardDatabase: '{id}' 없음");
        return null;
    }

    public static bool Exists(string id) => table.ContainsKey(id);

    public static IEnumerable<string> AllIds => table.Keys;
}
