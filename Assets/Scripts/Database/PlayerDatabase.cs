using System.Collections.Generic;

// 직업 수치 (2026-11-30 조정): 마법사는 초반을 올리고(HP 45→52, 공격 0→+1) 후반 성장을 줄임(마나 3→4마다 +1).
// 전사·도적·성기사는 시작 수치를 낮추고 레벨당 성장을 키워, 1층에선 넷 다 비슷하게 어렵고 3층에선 비슷하게 강해지게 함.
// 근거: Tools/BattleSim/results/2026-11-30-class-curve.md
public static class PlayerDatabase
{
    private static readonly Dictionary<CharacterClass, PlayerData> table =
        new Dictionary<CharacterClass, PlayerData>
    {
        [CharacterClass.Warrior] = new PlayerData
        {
            characterClass     = CharacterClass.Warrior,
            displayName        = "전사",
            maxHp              = 60,
            maxCost            = 3,
            startHandSize      = 5,
            baseAttackBonus    = 0,
            baseBlockBonus     = 1,
            manaPerKill        = 0,
            hpPerLevel         = 9,      // 레벨업 성장 - 전사: 체력·방어 위주
            attackPerLevel     = 1f,
            blockPerLevel      = 0.6f,
            starterDeckCardIds = new[]
            {
                "strike","strike","strike","strike","strike",
                "defend","defend","defend","defend",
                "heavy_strike"
            }
        },

        [CharacterClass.Rogue] = new PlayerData
        {
            characterClass     = CharacterClass.Rogue,
            displayName        = "도적",
            maxHp              = 47,
            maxCost            = 3,
            startHandSize      = 6,
            baseAttackBonus    = 4,
            baseBlockBonus     = -1,
            manaPerKill        = 0,
            hpPerLevel         = 4,      // 레벨업 성장 - 도적: 공격 위주
            attackPerLevel     = 1.1f,
            blockPerLevel      = 0f,
            starterDeckCardIds = new[]
            {
                "dagger","dagger","dagger","dagger","dagger","dagger",
                "evade","evade","evade",
                "combo"
            }
        },

        [CharacterClass.Mage] = new PlayerData
        {
            characterClass     = CharacterClass.Mage,
            displayName        = "마법사",
            maxHp              = 52,
            maxCost            = 4,
            startHandSize      = 5,
            baseAttackBonus    = 1,
            baseBlockBonus     = 0,
            manaPerKill        = 1,
            hpPerLevel         = 2,      // 레벨업 성장 - 마법사: 체력만 조금, 성장은 마나로(4마다 +1)
            attackPerLevel     = 0f,
            blockPerLevel      = 0f,
            starterDeckCardIds = new[]
            {
                "fireball","fireball","fireball","fireball",
                "mana_shield","mana_shield","mana_shield",
                "lightning",
                "draw_spell"
            }
        },

        [CharacterClass.Paladin] = new PlayerData
        {
            characterClass     = CharacterClass.Paladin,
            displayName        = "성기사",
            maxHp              = 58,
            maxCost            = 3,
            startHandSize      = 5,
            baseAttackBonus    = 1,
            baseBlockBonus     = 0,
            manaPerKill        = 0,
            hpPerLevel         = 8,      // 레벨업 성장 - 성기사: 전사보다 체력·방어가 조금 덜 오름
            attackPerLevel     = 0.8f,
            blockPerLevel      = 0.5f,
            starterDeckCardIds = new[]
            {
                "holy_strike","holy_strike","holy_strike","holy_strike",
                "shield_bash","shield_bash","shield_bash",
                "sacred_heal","sacred_heal",
                "judgement"
            }
        },
    };

    public static PlayerData Get(CharacterClass cls)
    {
        if (table.TryGetValue(cls, out PlayerData data)) return data;
        UnityEngine.Debug.LogError($"PlayerDatabase: '{cls}' 없음");
        return null;
    }
}
