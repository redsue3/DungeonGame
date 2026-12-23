using System;
using System.Collections.Generic;
using UnityEngine;

// 방 격자 + 단일 시간 흐름 모드 (docs/design/room-turn-combat.md).
// 이동·카드·대기 모두 TurnSystem 한 곳에서 1턴씩 처리하고, 여기서는 그 결과를 런(보상·상점·층 이동·유물)에 잇는다.
public partial class DungeonManager
{
    public RoomFloor  Rooms { get; private set; }
    public TurnSystem Turns { get; private set; }
    public event Action<string> GameLog;     // 방 화면의 한 줄 기록
    public event Action RoomStateChanged;    // 방 화면이 다시 그려야 할 때 (층 교체 등)

    public static readonly Vector2Int RoomCenter = new Vector2Int(6, 3);   // 휴식·상점·성소 아이콘 칸

    private RoomNode currentNode;                                  // 지금 보상·이벤트를 처리 중인 방
    private readonly HashSet<string> usedOnceRelics = new HashSet<string>();
    private readonly System.Random roomRng = new System.Random();

    // 현재 계층의 방 격자를 새로 만들고 시작 방에 들어간다
    private void BuildLayer()
    {
        if (Turns != null)
        {
            Turns.RoomEntered  -= OnRoomEntered;
            Turns.RoomCleared  -= OnRoomCleared;
            Turns.PlayerDied   -= OnPlayerDied;
            Turns.RoundStarted -= OnRoundStarted;
            Turns.EnemyDied    -= OnEnemyDied;
            Turns.Log          -= ForwardLog;
            Turns.Detach();   // 보스 처치 직후 층이 바뀌면 옛 TurnSystem은 남은 턴 처리를 멈춘다
        }

        Rooms = RoomFloorGenerator.Generate(currentLayer, roomRng, RoomTemplateLibrary.LoadDefault());
        Turns = new TurnSystem(Rooms, Player);
        Turns.RoomEntered  += OnRoomEntered;
        Turns.RoomCleared  += OnRoomCleared;
        Turns.PlayerDied   += OnPlayerDied;
        Turns.RoundStarted += OnRoundStarted;
        Turns.EnemyDied    += OnEnemyDied;
        Turns.Log          += ForwardLog;
        currentNode = null;
        Turns.Begin();
        RoomStateChanged?.Invoke();
    }

    // ── 방 화면(RoomUI)에서 부르는 행동 3가지: 각각 성공하면 정확히 1턴 ──
    public TurnResult RoomMove(int dx, int dy)
    {
        if (CurrentState != GameState.DungeonMap || Turns == null) return TurnResult.Blocked;
        TurnResult r = Turns.TryMove(dx, dy);
        if (r == TurnResult.Moved || r == TurnResult.ChangedRoom) AfterAction(stepped: true);
        return r;
    }

    public TurnResult RoomPlayCard(int handIndex, Enemy target = null)
    {
        if (CurrentState != GameState.DungeonMap || Turns == null) return TurnResult.Blocked;
        TurnResult r = Turns.TryPlayCard(handIndex, target);
        if (r == TurnResult.PlayedCard) AfterAction(stepped: false);
        return r;
    }

    public TurnResult RoomWait()
    {
        if (CurrentState != GameState.DungeonMap || Turns == null) return TurnResult.Blocked;
        TurnResult r = Turns.Wait();
        if (r == TurnResult.Waited) AfterAction(stepped: false);
        return r;
    }

    private void AfterAction(bool stepped)
    {
        if (CurrentState != GameState.DungeonMap) return;   // 보상·사망 등으로 이미 화면이 바뀜
        if (Turns.InCombat) CheckHpBelowTriggers();
        if (!stepped) return;

        RoomNode room = Rooms.current;
        var p = new Vector2Int(Rooms.playerX, Rooms.playerY);

        if (room.items.Remove(p)) PickUpItem();

        if (!room.cleared && p == RoomCenter)
        {
            switch (room.kind)
            {
                case RoomKind.Rest:
                    OpenRoomEvent(room, GameState.Rest);
                    break;
                case RoomKind.Shop:
                    shop.Generate(currentLayer, Player);
                    shopCardRemovePurchased = false;
                    shopPurchasedThisVisit  = false;
                    OpenRoomEvent(room, GameState.Shop);
                    break;
                case RoomKind.Shrine:
                    pendingShrineOptions = ShrineSystem.GenerateOptions(Player);
                    OpenRoomEvent(room, GameState.Shrine);
                    break;
            }
        }
    }

    private void OpenRoomEvent(RoomNode room, GameState state)
    {
        currentRoom = null;   // 옛 큰 맵의 방 정보는 이 모드에서 쓰지 않는다
        currentNode = room;
        TransitionTo(state);
    }

    // 방 틀의 '*' 칸: 음식 (없으면 골드)
    private void PickUpItem()
    {
        string foodId = LootTable.RollFoodDrop(currentLayer);
        if (foodId != null)
        {
            Player.inventory.AddFood(foodId);
            ForwardLog($"{FoodDatabase.Get(foodId)?.displayName ?? foodId}을(를) 주웠다");
        }
        else
        {
            int gold = roomRng.Next(5, 16) * currentLayer;
            Player.gold += gold;
            ForwardLog($"골드 {gold}을(를) 주웠다");
        }
    }

    // 휴식·상점·성소를 썼을 때 그 방을 소모 처리 (옛 맵·방 격자 공용)
    private void MarkRoomDone()
    {
        if (currentRoom != null) currentRoom.isCleared = true;
        if (currentNode != null) currentNode.cleared = true;
    }

    // ── TurnSystem 이벤트 ──
    private void OnRoomEntered(RoomNode room)
    {
        if (room.HasLivingEnemies)
        {
            Player.strengthStack = 0;   // 힘은 전투(방) 하나 동안만 - 빈 방에서 쌓아 둔 힘도 여기서 사라진다
            foreach (RoomEnemy re in room.enemies)
                if (re.IsAlive) MonsterLoreDatabase.MarkDiscovered(re.enemyId);   // 도감: 맞붙은 적은 설정이 열린다
            usedOnceRelics.Clear();
            HungerSystem.OnBattleStart(Player);
            ApplyRelicTrigger(RelicTrigger.OnBattleStart);
        }
    }

    private void OnRoomCleared(RoomNode room, List<Enemy> defeated)
    {
        currentRoom = null;
        currentNode = room;
        Player.strengthStack = 0;
        GrantVictory(defeated, room.kind == RoomKind.Boss, room.kind == RoomKind.Elite);
    }

    private void OnPlayerDied() => TransitionTo(GameState.GameOver);

    private void OnRoundStarted()
    {
        if (Turns != null && Turns.InCombat) ApplyRelicTrigger(RelicTrigger.OnTurnStart);
    }

    private void OnEnemyDied(Enemy e) => ApplyRelicTrigger(RelicTrigger.OnKill);

    private void ForwardLog(string line) => GameLog?.Invoke(line);

    // ── 유물 발동 (BattleManager와 같은 규칙) ──
    private void ApplyRelicTrigger(RelicTrigger trigger)
    {
        foreach (string id in Player.relics.GetAll())
        {
            RelicData relic = RelicDatabase.Get(id);
            if (relic == null) continue;
            foreach (RelicEffect eff in relic.effects)
            {
                if (eff.trigger != trigger) continue;
                ExecuteRelicEffect(eff);
                ForwardLog($"[유물] {relic.displayName}");
            }
        }
    }

    // HP 30% 이하: 전투(방)마다 유물당 한 번
    private void CheckHpBelowTriggers()
    {
        if ((float)Player.currentHp / Player.maxHp > 0.3f) return;
        foreach (string id in Player.relics.GetAll())
        {
            if (usedOnceRelics.Contains(id)) continue;
            RelicData relic = RelicDatabase.Get(id);
            if (relic == null) continue;
            foreach (RelicEffect eff in relic.effects)
            {
                if (eff.trigger != RelicTrigger.OnHpBelow30) continue;
                ExecuteRelicEffect(eff);
                usedOnceRelics.Add(id);
                ForwardLog($"[유물] {relic.displayName} 발동 (HP 30% 이하)");
            }
        }
    }

    private void ExecuteRelicEffect(RelicEffect eff)
    {
        switch (eff.effectType)
        {
            case RelicEffectType.GainBlock:    Player.AddBlock(eff.value);        break;
            case RelicEffectType.GainCost:     Player.currentCost += eff.value;   break;
            case RelicEffectType.DrawCard:     Player.deck.DrawCards(eff.value);  break;
            case RelicEffectType.GainStrength: Player.strengthStack += eff.value; break;
            case RelicEffectType.HealHp:       Player.Heal(eff.value);            break;
        }
    }
}
