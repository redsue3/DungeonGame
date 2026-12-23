using System.Collections.Generic;
using System.Linq;
using UnityEngine;

public enum GameState { CharacterSelect, DungeonMap, Battle, Reward, Rest, Shop, Shrine, GameOver, Victory }

public partial class DungeonManager : MonoBehaviour
{
    public static DungeonManager Instance;

    public GameState       CurrentState  { get; private set; }
    public PlayerCharacter Player        { get; private set; }
    public DungeonFloor    CurrentFloor  { get; private set; }
    public int             CurrentLayer  => currentLayer;

    private static int FinalLayer => GameVersion.FinalLayer; // 이 계층의 보스를 잡으면 게임 승리 (얼리엑세스는 1층)

    private int            currentLayer = 1;
    private RoomInfo       currentRoom;   // 지금 상호작용 중인 방 (전투/휴식/상점/성소 공용)
    private BattleReward   pendingReward;
    private ShopSystem     shop = new ShopSystem();
    private bool           shopCardRemovePurchased = false;
    private bool           shopPurchasedThisVisit  = false;
    private ShrineOption[] pendingShrineOptions;

    void Awake() => Instance = this;

    public void StartRun(CharacterClass cls)
    {
        Player       = PlayerFactory.Create(cls);
        currentLayer = 1;
        CurrentFloor = null;   // 옛 큰 맵은 쓰지 않는다 (방 격자 모드)
        ResetExploration(1, null);
        BuildLayer();
        Debug.Log($"[DungeonManager] 런 시작: {Player.characterName}  계층:{currentLayer}");
        TransitionTo(GameState.DungeonMap);
    }

    // 세이브 파일에서 이어하기 - CharacterSelectUI의 이어하기 버튼에서 호출
    // 맵 자체는 저장되지 않으므로(계층 번호만 저장) 해당 계층 던전을 새로 생성해서 입장 전 상태로 되돌린다.
    public bool LoadRun()
    {
        SaveData data = SaveSystem.Load();
        if (data == null) return false;

        Player       = SaveSystem.RestorePlayer(data);
        currentLayer = data.currentLayer;
        CurrentFloor = null;
        ResetExploration(Mathf.Max(data.maxReachedLayer, data.currentLayer), data.cardsGainedPerLayer);
        BuildLayer();
        Debug.Log($"[DungeonManager] 이어하기: {Player.characterName}  계층:{currentLayer}");
        TransitionTo(GameState.DungeonMap);
        return true;
    }

    // 플레이어 한 칸 이동 - 맵 UI에서 호출. 벽이면 무시, 바닥이면 이동 후 적 AI 한 스텝 + 조우 판정.
    public bool TryMove(int dx, int dy)
    {
        if (CurrentState != GameState.DungeonMap) return false;

        int nx = CurrentFloor.PlayerX + dx;
        int ny = CurrentFloor.PlayerY + dy;
        if (!CurrentFloor.IsWalkable(nx, ny)) return false;

        CurrentFloor.PlayerX = nx;
        CurrentFloor.PlayerY = ny;
        CurrentFloor.RevealAround(nx, ny, FloorGenerator.VisionRadius);

        HungerSystem.OnPlayerMove(Player);
        MapCardSystem.OnPlayerMove(Player);
        if (!Player.IsAlive)
        {
            TransitionTo(GameState.GameOver);
            return true;
        }

        if (TryEngageEnemyAt(nx, ny)) return true;

        // 적 AI 스텝 - 쫓아오던 적이 플레이어에게 닿으면 그 적이 전투를 건다
        EnemySpawn attacker = EnemyAiSystem.StepAll(CurrentFloor);
        if (attacker != null)
        {
            Engage(attacker);
            return true;
        }

        TryEnterRoomEvent(nx, ny);
        return true;
    }

    private bool TryEngageEnemyAt(int x, int y)
    {
        EnemySpawn spawn = CurrentFloor.EnemyAt(x, y);
        if (spawn == null) return false;
        Engage(spawn);
        return true;
    }

    // spawn이 속한 방의 살아있는 적 전원과 전투 시작 (집단 조우)
    private void Engage(EnemySpawn spawn)
    {
        RoomInfo homeRoom = CurrentFloor.Rooms.FirstOrDefault(r => r.id == spawn.roomId);
        currentRoom = homeRoom; // 보상/처치 판정(OnBattleWon)은 실제 방 id/타입이 필요해서 그대로 유지

        var spawns = CurrentFloor.AliveEnemiesInRoom(spawn.roomId).ToList();
        var enemyList = new List<Enemy>();
        foreach (EnemySpawn s in spawns)
        {
            Enemy e = EnemyFactory.Create(s.enemyTemplateId);
            if (e == null) continue;
            MonsterLoreDatabase.MarkDiscovered(s.enemyTemplateId); // 도감: 한 번이라도 맞붙은 적은 설정이 열린다
            // 4단계 - 전투는 이 EnemySpawn이 서 있던 그리드 좌표에서 그대로 이어진다.
            // spawnId를 들고 있어야 도주 시 최종 위치를 다시 EnemySpawn에 되돌려줄 수 있다.
            e.spawnId = s.id;
            e.x = s.x;
            e.y = s.y;
            enemyList.Add(e);
        }

        // 플레이어가 적 타일로 직접 걸어 들어가 조우한 경우, 그 적의 좌표가 플레이어 좌표와
        // 겹친 채로 전투가 시작된다 - 배틀 그리드는 한 칸에 하나만 있다고 가정하므로(BattleGridSystem.
        // TryMovePlayer의 occupant 체크, BattleUI의 isPlayer→occupant=null 렌더링) 겹친 적을
        // 인접한 빈 칸으로 밀어내야 그리드에 보이고 타겟팅도 된다.
        ResolvePlayerTileOverlap(enemyList);

        // 4단계 - 이동/도주 경계는 homeRoom 사각형이 아니라 "실제 접촉 위치를 포함하도록 넓힌" 경계를 쓴다.
        // Chasing 상태의 적은 EnemyAiSystem이 맵 전체를 BFS로 쫓아오게 하므로, 홈룸 밖(복도 등)에서
        // 접촉하는 경우가 흔하다 - homeRoom을 그대로 쓰면 그 순간 이미 "방 밖"이라 첫 이동에 오작동 도주가 나거나
        // 다른 무리원이 경계 밖에 있어 영원히 접근 못 하는 상태가 된다.
        RoomInfo battleBounds = BuildBattleBounds(homeRoom, CurrentFloor.PlayerX, CurrentFloor.PlayerY, spawns);

        BattleManager.Instance.StartBattle(Player, enemyList, CurrentFloor, battleBounds);
        TransitionTo(GameState.Battle);
    }

    // enemyList 중 플레이어와 같은 칸에 있는 적(직접 접촉 조우)을 인접한 빈 칸으로 밀어낸다.
    // 4방향을 먼저 시도하고(대각선 벽 모서리를 새로 파고들지 않도록), 막혀 있으면 대각선 →
    // 반경을 넓혀가며 첫 번째로 걸을 수 있는 빈 칸을 찾는다.
    private void ResolvePlayerTileOverlap(List<Enemy> enemyList)
    {
        int px = CurrentFloor.PlayerX, py = CurrentFloor.PlayerY;
        foreach (Enemy e in enemyList)
        {
            if (e.x != px || e.y != py) continue;

            (int dx, int dy)? found = FindNearestFreeTile(px, py, enemyList);
            if (found.HasValue)
            {
                e.x = px + found.Value.dx;
                e.y = py + found.Value.dy;
            }
            else
            {
                Debug.LogWarning($"[DungeonManager] 접촉한 적을 플레이어 칸({px},{py})에서 밀어낼 빈 칸을 못 찾음 - 겹친 채로 전투 시작");
            }
        }
    }

    private (int dx, int dy)? FindNearestFreeTile(int px, int py, List<Enemy> enemyList)
    {
        (int dx, int dy)[] fourWay = { (0, -1), (0, 1), (-1, 0), (1, 0) };
        (int dx, int dy)[] diagonal = { (-1, -1), (1, -1), (-1, 1), (1, 1) };

        foreach (var d in fourWay) if (IsFreeTile(px + d.dx, py + d.dy, enemyList)) return d;
        foreach (var d in diagonal) if (IsFreeTile(px + d.dx, py + d.dy, enemyList)) return d;

        // 반경은 BuildBattleBounds의 패딩(2칸)을 넘으면 안 된다 - 그 밖으로 밀어내면
        // BattleGridSystem.BfsPath가 room.Contains 필터에 막혀 해당 적이 영구히 접근을 못 한다.
        const int radius = 2;
        for (int dx = -radius; dx <= radius; dx++)
            for (int dy = -radius; dy <= radius; dy++)
            {
                if (System.Math.Max(System.Math.Abs(dx), System.Math.Abs(dy)) != radius) continue;
                if (IsFreeTile(px + dx, py + dy, enemyList)) return (dx, dy);
            }

        return null; // 못 찾음 - 극히 드문 케이스(반경 2칸, 24칸이 전부 벽/적) - 겹친 채로 전투 시작(플레이어 칸은 항상 battleBounds 안이라 경계 밖 폴백보다 안전)
    }

    private bool IsFreeTile(int x, int y, List<Enemy> enemyList) =>
        CurrentFloor.IsWalkable(x, y) && !enemyList.Any(e => e.x == x && e.y == y);

    // homeRoom 사각형 + 플레이어/적들의 실제 좌표를 전부 포함하도록 확장한 뒤 여유 패딩을 준 경계.
    // Contains()가 벽 칸까지 true를 반환해도 무해하다 - BattleGridSystem은 어차피 IsWalkable로 한 번 더 거른다.
    private RoomInfo BuildBattleBounds(RoomInfo homeRoom, int px, int py, List<EnemySpawn> spawns)
    {
        int minX = homeRoom?.x ?? px;
        int minY = homeRoom?.y ?? py;
        int maxX = homeRoom != null ? homeRoom.x + homeRoom.w - 1 : px;
        int maxY = homeRoom != null ? homeRoom.y + homeRoom.h - 1 : py;

        minX = Mathf.Min(minX, px); minY = Mathf.Min(minY, py);
        maxX = Mathf.Max(maxX, px); maxY = Mathf.Max(maxY, py);
        foreach (EnemySpawn s in spawns)
        {
            minX = Mathf.Min(minX, s.x); minY = Mathf.Min(minY, s.y);
            maxX = Mathf.Max(maxX, s.x); maxY = Mathf.Max(maxY, s.y);
        }

        const int pad = 2;
        minX -= pad; minY -= pad; maxX += pad; maxY += pad;
        return new RoomInfo { id = -1, x = minX, y = minY, w = maxX - minX + 1, h = maxY - minY + 1 };
    }

    // 휴식/상점/성소는 아이콘이 표시되는 방 중심 타일에 직접 접촉했을 때만 발동 (방 전체 범위 아님)
    private bool TryEnterRoomEvent(int x, int y)
    {
        RoomInfo room = CurrentFloor.RoomAt(x, y);
        if (room == null || room.isCleared || x != room.CenterX || y != room.CenterY) return false;

        switch (room.roomType)
        {
            case TileType.Rest:
                EnterRoom(room, GameState.Rest);
                return true;

            case TileType.Shop:
                shop.Generate(currentLayer, Player);
                shopCardRemovePurchased = false;
                shopPurchasedThisVisit  = false;
                EnterRoom(room, GameState.Shop);
                return true;

            case TileType.Shrine:
                pendingShrineOptions = ShrineSystem.GenerateOptions(Player);
                EnterRoom(room, GameState.Shrine);
                return true;

            default:
                return false;
        }
    }

    private void EnterRoom(RoomInfo room, GameState state)
    {
        currentRoom = room;
        TransitionTo(state);
    }

    // BattleManager에서 호출 - 처치한 적 목록으로 보상을 굴린다
    public void OnBattleWon(List<Enemy> defeatedEnemies)
    {
        if (currentRoom != null)
        {
            currentRoom.isCleared = true;
            foreach (EnemySpawn s in CurrentFloor.AliveEnemiesInRoom(currentRoom.id).ToList())
                s.isDead = true;
        }
        GrantVictory(defeatedEnemies, currentRoom?.roomType == TileType.Boss, currentRoom?.roomType == TileType.EliteEnemy);
    }

    // 전투 승리 보상 (옛 전투·방 격자 공용): 골드·음식·유물을 주고 카드 보상 화면으로
    private void GrantVictory(List<Enemy> defeatedEnemies, bool isBoss, bool isElite)
    {

        // 골드는 처치한 적별 보상(EnemyData의 rewardGold 범위) 합산 - 조우 난이도에 자연히 비례한다
        int gold = RelicDatabase.ApplyGoldBonus(defeatedEnemies.Sum(e => e.RollGoldReward()), Player);
        Player.gold += gold;
        Debug.Log($"[DungeonManager] 전투 승리! 골드 +{gold}");

        string foodId = LootTable.RollFoodDrop(currentLayer);
        if (foodId != null)
        {
            Player.inventory.AddFood(foodId);
            Debug.Log($"[DungeonManager] 식료품 획득: {FoodDatabase.Get(foodId)?.displayName}");
        }

        string relicId = null;
        if (isBoss || isElite)
        {
            relicId = LootTable.RollRelicDrop(isBoss, Player);
            if (relicId != null)
            {
                Player.relics.Add(relicId);
                RelicDatabase.ApplyAcquisitionEffects(relicId, Player);
                Debug.Log($"[DungeonManager] 유물 획득: {RelicDatabase.Get(relicId)?.displayName}");
            }
        }

        // 마지막 계층 보스 처치 → 바로 승리. 보상 화면을 거치지 않으므로 카드 보상은 굴리지 않는다.
        if (isBoss && currentLayer >= FinalLayer)
        {
            TransitionTo(GameState.Victory);
            return;
        }

        pendingRewardLayer = currentLayer;   // 보스를 잡으면 아래에서 층이 바뀌므로, 카드는 잡은 층의 몫으로 센다
        pendingReward = new BattleReward
        {
            cardChoices = CardCapReached(currentLayer) ? new List<string>()
                        : LootTable.RollCardRewards(currentLayer, isBoss ? 3 : isElite ? 2 : 1),
            gold        = gold,
            foodId      = foodId,
            relicId     = relicId,
        };

        if (isBoss)
        {
            currentLayer++;
            maxReachedLayer = Mathf.Max(maxReachedLayer, currentLayer);
            BuildLayer();   // 다음 계층의 방 격자 (보상 화면을 닫으면 그 시작 방에 서 있다)
        }

        TransitionTo(GameState.Reward);
    }

    public void OnBattleLost() => TransitionTo(GameState.GameOver);

    // BattleManager에서 호출 - 전투 중 도주 성공. 보상은 없고, 적의 최종 위치/생사만 EnemySpawn에 되돌린다.
    // 죽인 적은 그대로 사망 처리, 살아남은 적은 위치를 옮기고 Chasing 상태를 유지해서 계속 쫓아오게 한다.
    public void OnBattleFled(DungeonFloor battleFloor, List<Enemy> battleEnemies)
    {
        foreach (Enemy e in battleEnemies)
        {
            EnemySpawn spawn = battleFloor.Enemies.FirstOrDefault(s => s.id == e.spawnId);
            if (spawn == null) continue;

            if (!e.IsAlive) { spawn.isDead = true; continue; }
            spawn.x = e.x;
            spawn.y = e.y;
            spawn.state = EnemyAiState.Chasing;
        }

        Debug.Log("[DungeonManager] 도주 성공 - 맵으로 복귀");
        TransitionTo(GameState.DungeonMap);
    }

    // 카드 보상 선택 (UI에서 호출)
    public void ChooseCard(string cardId)
    {
        Card card = CardDatabase.Create(cardId);
        if (card != null)
        {
            Player.deck.AddCard(card);
            CountCardGained(pendingRewardLayer);
            Debug.Log($"[DungeonManager] 카드 획득: {card.cardName}");
        }
        SaveRun();
        TransitionTo(GameState.DungeonMap);
    }

    public void SkipCardReward()
    {
        SaveRun();
        TransitionTo(GameState.DungeonMap);
    }

    // 휴식
    public void UseRestSite()
    {
        int heal = Mathf.RoundToInt(Player.maxHp * 0.3f);
        Player.Heal(heal);
        MarkRoomDone();
        SaveRun();
        TransitionTo(GameState.DungeonMap);
    }

    // 휴식하지 않고 그냥 지나치기 - 모닥불을 소모하지 않으므로 나중에 다시 방문 가능
    public void LeaveRestSite()
    {
        TransitionTo(GameState.DungeonMap);
    }

    // 상점 구매 - UI에서 호출 (index: ShopSystem.Items 인덱스)
    public bool BuyShopItem(int index)
    {
        bool isCard = index >= 0 && index < shop.Items.Count && shop.Items[index].type == ShopItemType.Card;
        if (isCard && CardCapReached(currentLayer))
        {
            ForwardLog($"이 층에서 얻을 수 있는 카드를 다 모았다 ({CardCapFor(currentLayer)}장)");
            return false;
        }
        bool success = shop.TryBuy(index, Player);
        if (success)
        {
            ShopItem item = shop.Items[index];
            if (isCard) CountCardGained(currentLayer);
            if (item.type == ShopItemType.RemoveCard) shopCardRemovePurchased = true;
            shopPurchasedThisVisit = true;
        }
        return success;
    }

    // 카드 제거 서비스 사용 - UI에서 카드 선택 후 호출.
    // 같은 id가 여러 장이어도 고른 그 카드(인스턴스)만 제거된다.
    public bool RemoveCardFromDeck(Card card)
    {
        if (!shopCardRemovePurchased) return false;
        bool removed = shop.RemoveCard(card, Player);
        if (removed) shopCardRemovePurchased = false;
        return removed;
    }

    // 식료품 섭취 - 인벤토리 UI에서 호출
    public bool UseFoodItem(string foodId)
    {
        FoodData food = FoodDatabase.Get(foodId);
        if (food == null) return false;
        if (!Player.inventory.RemoveFood(foodId)) return false;

        Player.ChangeHunger(food.hungerRestore);
        Debug.Log($"[DungeonManager] {food.displayName} 섭취 → 배고픔 +{food.hungerRestore} (현재 {Player.hunger}/{Player.maxHunger})");
        if (Turns == null || !Turns.InCombat) SaveRun();   // 전투 중 저장 → 이어하기로 전투를 빠져나가는 것 막기
        return true;
    }

    // 맵 탐색 중 비공격 카드 사용 - MapCardUI에서 호출. 덱은 소모하지 않고 코스트만 지불한다.
    public bool UseMapCard(Card card)
    {
        if (CurrentState != GameState.DungeonMap) return false;
        if (!MapCardSystem.UseCard(Player, card)) return false;

        if (!Player.IsAlive) TransitionTo(GameState.GameOver); // 자해 효과가 있는 카드 대비
        return true;
    }

    public ShopSystem GetShop() => shop;

    // 성소 3분기 중 카드 선택 - UI에서 호출 (index: 0=공격, 1=유틸, 2=방어)
    public ShrineOption[] GetPendingShrineOptions() => pendingShrineOptions;

    public bool ChooseShrineCard(int index)
    {
        if (pendingShrineOptions == null || index < 0 || index >= pendingShrineOptions.Length) return false;

        Card card = pendingShrineOptions[index].card;
        Player.deck.AddCard(card);
        Debug.Log($"[DungeonManager] 성소에서 카드 제작: {card.cardName}");

        MarkRoomDone();
        pendingShrineOptions = null;
        SaveRun();
        TransitionTo(GameState.DungeonMap);
        return true;
    }

    // 아무것도 안 사고 나가면 상점을 소모하지 않는다 (나중에 다시 들러서 살 수 있음)
    public void LeaveShop()
    {
        if (shopPurchasedThisVisit) MarkRoomDone();
        SaveRun();
        TransitionTo(GameState.DungeonMap);
    }

    public BattleReward GetPendingReward() => pendingReward;

    private void TransitionTo(GameState newState)
    {
        CurrentState = newState;
        Debug.Log($"[DungeonManager] → {newState}");
        // 런이 끝나면 세이브를 지운다 - 버튼을 누르지 않고 창을 닫아도 죽은 판이 이어하기로 살아나지 않게
        if (newState == GameState.GameOver || newState == GameState.Victory) SaveSystem.Delete();
        UIManager.Instance?.ShowPanel(newState);
    }
}
