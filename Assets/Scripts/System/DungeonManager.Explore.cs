using System.Collections.Generic;
using UnityEngine;

// 탐험과 성장: F 상호작용, 지도에서 가 본 방으로 이동, 비밀방 제단으로 층 오가기, 층별 카드 획득 상한
public static class GrowthRules
{
    // 층마다 얻을 수 있는 카드 수 (전투 보상 + 상점). 오래 사냥해도 이 이상은 안 늘고 골드·음식만 쌓인다.
    // 인덱스 0 = 1층. 성소에서 만드는 카드는 층마다 한 번뿐이라 세지 않는다.
    public static readonly int[] CardCapPerLayer = { 10, 10, 10 };

    public static int CardCap(int layer) =>
        CardCapPerLayer[Mathf.Clamp(layer - 1, 0, CardCapPerLayer.Length - 1)];
}

public partial class DungeonManager
{
    public const int InteractRange = 1;   // 방 가운데 표시에서 이 칸 수 안이면 F로 쓸 수 있다

    private readonly Dictionary<int, RoomFloor> floors = new Dictionary<int, RoomFloor>();
    private int   maxReachedLayer = 1;
    private int[] cardsGainedPerLayer = new int[GameVersion.FullGameLayers + 1];
    private int   pendingRewardLayer = 1;

    public int MaxReachedLayer => maxReachedLayer;

    private void ResetExploration(int reached, int[] savedCards)
    {
        floors.Clear();
        maxReachedLayer = Mathf.Max(1, reached);
        cardsGainedPerLayer = new int[GameVersion.FullGameLayers + 1];
        if (savedCards != null)
            for (int i = 0; i < savedCards.Length && i < cardsGainedPerLayer.Length; i++)
                cardsGainedPerLayer[i] = savedCards[i];
    }

    private void SaveRun() => SaveSystem.Save(Player, currentLayer, maxReachedLayer, cardsGainedPerLayer);

    // ── 층별 카드 상한 ──
    public int  CardCapFor(int layer)     => GrowthRules.CardCap(layer);
    public int  CardsGainedOn(int layer)  => layer >= 0 && layer < cardsGainedPerLayer.Length ? cardsGainedPerLayer[layer] : 0;
    public bool CardCapReached(int layer) => CardsGainedOn(layer) >= CardCapFor(layer);

    private void CountCardGained(int layer)
    {
        if (layer >= 0 && layer < cardsGainedPerLayer.Length) cardsGainedPerLayer[layer]++;
    }

    // ── F 상호작용 ──
    // 지금 F로 쓸 수 있는 방 가운데 물건 (없으면 null): 휴식·상점·성소, 비밀방 제단
    public RoomKind? InteractableHere()
    {
        if (CurrentState != GameState.DungeonMap || Rooms == null || Turns == null || Turns.InCombat) return null;
        RoomNode room = Rooms.current;
        if (room == null) return null;
        bool usable = room.kind == RoomKind.Secret ||
                      (!room.cleared && (room.kind == RoomKind.Rest || room.kind == RoomKind.Shop || room.kind == RoomKind.Shrine));
        if (!usable) return null;
        if (TurnSystem.Chebyshev(Rooms.playerX, Rooms.playerY, RoomCenter.x, RoomCenter.y) > InteractRange) return null;
        return room.kind;
    }

    // 휴식·상점·성소를 연다. 비밀방 제단은 UI가 층 고르기 창을 띄운 뒤 TravelToLayer를 부른다.
    public bool RoomInteract()
    {
        RoomKind? kind = InteractableHere();
        if (kind == null) return false;
        RoomNode room = Rooms.current;
        switch (kind.Value)
        {
            case RoomKind.Rest:
                OpenRoomEvent(room, GameState.Rest);
                return true;
            case RoomKind.Shop:
                shop.Generate(currentLayer, Player);
                shopCardRemovePurchased = false;
                shopPurchasedThisVisit  = false;
                OpenRoomEvent(room, GameState.Shop);
                return true;
            case RoomKind.Shrine:
                pendingShrineOptions = ShrineSystem.GenerateOptions(Player);
                OpenRoomEvent(room, GameState.Shrine);
                return true;
        }
        return false;
    }

    // ── 지도에서 가 본 방으로 이동 ──
    public TurnResult RoomTravel(RoomNode target)
    {
        if (CurrentState != GameState.DungeonMap || Turns == null) return TurnResult.Blocked;
        TurnResult r = Turns.TravelTo(target);
        if (r == TurnResult.ChangedRoom) AfterAction(stepped: true);
        return r;
    }

    // ── 비밀방 제단: 가 본 층(1 ~ 가장 깊이 간 층)으로 간다 ──
    // 도착하면 그 층의 일반·정예 방에 적이 다시 나타난다 (보스는 그대로). 지금 층을 고르면 이 층을 다시 돈다.
    public bool TravelToLayer(int layer)
    {
        if (InteractableHere() != RoomKind.Secret) return false;
        if (layer < 1 || layer > Mathf.Min(maxReachedLayer, FinalLayer)) return false;

        if (!floors.TryGetValue(layer, out RoomFloor target))
        {
            // 이어하기로 불러온 판은 예전 층 격자가 없다: 새로 만든다
            target = RoomFloorGenerator.Generate(layer, roomRng, RoomTemplateLibrary.LoadDefault());
            floors[layer] = target;
        }
        RoomFloorGenerator.Respawn(target, roomRng);

        currentLayer = layer;
        if (target.secret != null)
        {
            target.secretFound = true;
            target.secret.visited = true;
            target.current = target.secret;
            Vector2Int exit = RoomRules.InwardCell(RoomRules.Opposite(target.secretDir));
            target.playerX = exit.x;
            target.playerY = exit.y;
        }
        else
        {
            target.current = target.start;
            target.playerX = RoomRules.Width / 2;
            target.playerY = RoomRules.Height / 2 + 1;
        }

        AttachFloor(target);
        ForwardLog($"제단의 빛을 따라 {layer}층으로 왔다. 잡았던 적들이 다시 나타났다");
        SaveRun();
        return true;
    }
}
