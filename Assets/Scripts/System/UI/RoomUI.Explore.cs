using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

// 탐험 화면 추가분: 미니맵의 현재 위치 점, 큰 지도(M)에서 가 본 방으로 이동, F 상호작용 안내, 비밀방(금 간 벽·제단·층 고르기)
public partial class RoomUI
{
    private static readonly Color ColorSecret = new Color(0.35f, 0.85f, 0.95f);
    private static readonly Color ColorCrackedWall = new Color(0.22f, 0.20f, 0.25f);   // 문 없는 벽(0.17,0.15,0.19)보다 살짝 밝다

    private bool exploreBuilt;
    private RectTransform miniHeroDot;
    private TextMeshProUGUI miniHereLabel;
    private TextMeshProUGUI interactPrompt;
    private TextMeshProUGUI growthText;

    private GameObject mapOverlay, altarOverlay;
    private RectTransform mapGrid, altarList;
    private TextMeshProUGUI mapTitle, mapNote, altarTitle;

    private const int MapCellW = 150, MapCellH = 82, MapGap = 16;
    private const float MapLeft = (1920 - (RoomRules.GridSize * MapCellW + (RoomRules.GridSize - 1) * MapGap)) / 2f;
    private const float MapTop = 170;

    private bool ExploreOverlayOpen =>
        (mapOverlay != null && mapOverlay.activeSelf) || (altarOverlay != null && altarOverlay.activeSelf);

    private void BuildExplore()
    {
        if (exploreBuilt) return;
        exploreBuilt = true;

        // 미니맵 위 현재 위치 점 (깜빡임) + 아래 글자
        miniHeroDot = OvRect("MiniHeroDot", panelRect, Vector2.zero, new Vector2(8, 8));
        miniHeroDot.pivot = new Vector2(0.5f, 0.5f);
        var dotImg = miniHeroDot.gameObject.AddComponent<Image>();
        dotImg.color = new Color(1f, 0.85f, 0.2f);
        dotImg.raycastTarget = false;

        RectTransform hereRt = OvRect("MiniHere", panelRect, new Vector2(1714, -(70 + 7 * 26 + 2)), new Vector2(182, 52));
        miniHereLabel = OvText(hereRt, "", 16, TextAlignmentOptions.TopLeft);
        miniHereLabel.color = new Color(0.85f, 0.82f, 0.9f);

        RectTransform growthRt = OvRect("Growth", panelRect, new Vector2(1500, -(70 + 7 * 26 + 2)), new Vector2(206, 52));
        growthText = OvText(growthRt, "", 16, TextAlignmentOptions.TopRight);
        growthText.color = new Color(0.85f, 0.82f, 0.9f);

        // 방 가운데 표시 위: "F 상점 열기"
        Vector2 c = new Vector2(180 + DungeonManager.RoomCenter.x * 120 + 60, 216 + DungeonManager.RoomCenter.y * 120 + 60);
        RectTransform promptRt = OvRect("InteractPrompt", panelRect, new Vector2(c.x - 150, -(c.y - 112)), new Vector2(300, 40));
        var promptBg = promptRt.gameObject.AddComponent<Image>();
        promptBg.color = new Color(0f, 0f, 0f, 0.6f);
        promptBg.raycastTarget = false;
        interactPrompt = OvText(promptRt, "", 22, TextAlignmentOptions.Center);
        interactPrompt.fontStyle = FontStyles.Bold;
        promptRt.gameObject.SetActive(false);

        BuildMapOverlay();
        BuildAltarOverlay();
    }

    // Refresh 끝에서 부른다
    private void RefreshExplore(DungeonManager dm)
    {
        BuildExplore();
        RoomFloor f = dm.Rooms;
        RoomNode room = f.current;
        bool inSecret = room == f.secret && f.secret != null;

        // 비밀방: 가운데 제단
        if (inSecret)
        {
            roomEventMarker.SetActive(true);
            ApplyEventMarker(RoomKind.Shrine);
            eventImage.color = ColorSecret;
            roomEventText.text = "층 이동 제단";
            roomEventText.color = ColorSecret;
        }

        // 숨은 통로가 있는 방: 아직 못 찾았으면 살짝 밝은 금 간 벽, 찾았으면 열린 통로
        if (room == f.secretHost && f.secret != null && !dm.Turns.InCombat)
        {
            int i = (int)f.secretDir;
            if (f.secretFound) doorCovers[i].gameObject.SetActive(false);
            else
            {
                doorCovers[i].gameObject.SetActive(true);
                doorImages[i].color = ColorCrackedWall;
                doorTexts[i].text = "";
            }
        }

        // F 안내
        RoomKind? kind = dm.InteractableHere();
        interactPrompt.transform.parent.gameObject.SetActive(kind != null);
        if (kind != null)
            interactPrompt.text = kind.Value switch
            {
                RoomKind.Rest   => "F  모닥불에서 쉬기",
                RoomKind.Shop   => "F  상점 열기",
                RoomKind.Shrine => "F  성소 살펴보기",
                RoomKind.Secret => "F  제단 쓰기 (층 이동)",
                _ => "F",
            };

        // 미니맵의 현재 위치 점: 방 안에서의 칸 위치까지 보여 준다. 비밀방이면 그 방이 붙은 벽 쪽 바깥에
        RoomNode cell = inSecret ? f.secretHost : room;
        Vector2 cellTopLeft = new Vector2(1714 + cell.gx * 26, -(70 + cell.gy * 26));
        Vector2 inCell = new Vector2((f.playerX + 0.5f) / RoomRules.Width * 22f, -(f.playerY + 0.5f) / RoomRules.Height * 22f);
        if (inSecret)
        {
            Vector2Int off = RoomRules.Offset(f.secretDir);
            inCell = new Vector2(11 + off.x * 15, -11 - off.y * 15);
        }
        miniHeroDot.anchoredPosition = cellTopLeft + inCell;
        miniHereLabel.text = inSecret ? $"{dm.CurrentLayer}층 · 숨겨진 방\nM 지도" : $"{dm.CurrentLayer}층 · {RoomName(room)}\nM 지도";

        int L = dm.CurrentLayer;
        growthText.text = $"이 층에서 얻은 카드\n{dm.CardsGainedOn(L)} / {dm.CardCapFor(L)}";
        growthText.color = dm.CardCapReached(L) ? new Color(1f, 0.75f, 0.35f) : new Color(0.85f, 0.82f, 0.9f);

        if (mapOverlay.activeSelf) DrawMap(dm);
    }

    // Update에서 이동·카드 입력보다 먼저. 지도·제단 창이 열려 있으면 true
    private bool HandleExploreInput(DungeonManager dm)
    {
        BuildExplore();
        if (miniHeroDot != null)
            miniHeroDot.gameObject.SetActive(Mathf.Repeat(Time.unscaledTime, 0.9f) < 0.6f);

        if (ExploreOverlayOpen)
        {
            if (Input.GetKeyDown(KeyCode.Escape)) { CloseExplore(); PauseMenu.ConsumeEscape(); }
            else if (Input.GetKeyDown(KeyCode.M) && mapOverlay.activeSelf) CloseExplore();
            return true;
        }
        if (AnyOverlayOpen) return false;   // 가방·덱·도감은 RoomUI.Overlays가 맡는다

        if (Input.GetKeyDown(KeyCode.M))
        {
            OpenMap(dm);
            return true;
        }
        if (Input.GetKeyDown(KeyCode.F))
        {
            RoomKind? kind = dm.InteractableHere();
            if (kind == RoomKind.Secret) OpenAltar(dm);
            else if (kind != null) dm.RoomInteract();
            else AddLocalLog("가까이에 쓸 수 있는 것이 없다");
            return true;
        }
        return false;
    }

    private void CloseExplore()
    {
        mapOverlay.SetActive(false);
        altarOverlay.SetActive(false);
        Refresh();
    }

    private static string RoomName(RoomNode r) => r.kind switch
    {
        RoomKind.Start  => "시작 방",
        RoomKind.Boss   => "보스 방",
        RoomKind.Elite  => "정예 방",
        RoomKind.Shop   => "상점",
        RoomKind.Rest   => "휴식",
        RoomKind.Shrine => "성소",
        RoomKind.Secret => "숨겨진 방",
        _               => "전투 방",
    };

    // ── 큰 지도 (M) ──
    private void BuildMapOverlay()
    {
        RectTransform root = OvRect("MapOverlay", panelRect, Vector2.zero, new Vector2(1920, 1080));
        root.gameObject.AddComponent<Image>().color = new Color(0f, 0f, 0f, 0.86f);
        mapOverlay = root.gameObject;

        mapTitle = OvText(OvRect("Title", root, new Vector2(0, -50), new Vector2(1920, 50)), "", 34, TextAlignmentOptions.Center);
        mapTitle.fontStyle = FontStyles.Bold;
        mapNote = OvText(OvRect("Note", root, new Vector2(0, -102), new Vector2(1920, 36)), "", 22, TextAlignmentOptions.Center);
        mapNote.color = new Color(0.85f, 0.82f, 0.9f);

        mapGrid = OvRect("Grid", root, Vector2.zero, Vector2.zero);

        RectTransform legend = OvRect("Legend", root, new Vector2(0, -(MapTop + RoomRules.GridSize * (MapCellH + MapGap) + 10)), new Vector2(1920, 34));
        OvText(legend, "<color=#ffd633>●</color> 지금 있는 곳    <color=#ffffff>흰 테두리</color> 지금 방    밝은 방은 클릭해서 바로 이동 (지나가는 방 수만큼 턴이 흐른다)    <color=#a14040>붉은 방</color> 적이 남은 방",
               20, TextAlignmentOptions.Center).color = new Color(0.8f, 0.78f, 0.85f);

        RectTransform close = OvRect("Close", root, new Vector2(860, -990), new Vector2(200, 56));
        close.gameObject.AddComponent<Image>().color = new Color(0.48f, 0.18f, 0.18f);
        close.gameObject.AddComponent<Button>().onClick.AddListener(CloseExplore);
        OvText(close, "닫기 (M · Esc)", 22, TextAlignmentOptions.Center);

        mapOverlay.SetActive(false);
    }

    private void OpenMap(DungeonManager dm)
    {
        armedCardIndex = -1;
        isAutoWalking = false;
        mapNote.text = dm.Turns.InCombat ? "전투 중에는 지도로 이동할 수 없다" : "가 본 방을 누르면 그 방으로 간다";
        mapOverlay.SetActive(true);
        mapOverlay.transform.SetAsLastSibling();
        DrawMap(dm);
    }

    private static Vector2 MapCellPos(int gx, int gy) =>
        new Vector2(MapLeft + gx * (MapCellW + MapGap), -(MapTop + gy * (MapCellH + MapGap)));

    private void DrawMap(DungeonManager dm)
    {
        for (int i = mapGrid.childCount - 1; i >= 0; i--) Destroy(mapGrid.GetChild(i).gameObject);

        RoomFloor f = dm.Rooms;
        bool inSecret = f.current == f.secret && f.secret != null;
        RoomNode here = inSecret ? f.secretHost : f.current;
        mapTitle.text = $"{dm.CurrentLayer}층 지도";

        // 문 이음 (두 방 중 하나라도 가 봤으면)
        foreach (RoomNode r in f.rooms)
        {
            foreach (Dir d in new[] { Dir.Right, Dir.Down })
            {
                if (!r.doors[(int)d]) continue;
                RoomNode nb = f.Neighbor(r, d);
                if (nb == null || (!r.visited && !nb.visited)) continue;
                Vector2 p = MapCellPos(r.gx, r.gy);
                RectTransform link = d == Dir.Right
                    ? OvRect("Link", mapGrid, p + new Vector2(MapCellW, -(MapCellH / 2f - 5)), new Vector2(MapGap, 10))
                    : OvRect("Link", mapGrid, p + new Vector2(MapCellW / 2f - 5, -MapCellH), new Vector2(10, MapGap));
                var li = link.gameObject.AddComponent<Image>();
                li.color = new Color(0.45f, 0.42f, 0.5f);
                li.raycastTarget = false;
            }
        }

        foreach (RoomNode r in f.rooms)
        {
            bool seenNeighbor = false;
            foreach (Dir d in RoomRules.AllDirs)
            {
                RoomNode nb = r.doors[(int)d] ? f.Neighbor(r, d) : null;
                if (nb != null && nb.visited) { seenNeighbor = true; break; }
            }
            if (!r.visited && !seenNeighbor) continue;

            RectTransform cellRt = OvRect("Room", mapGrid, MapCellPos(r.gx, r.gy), new Vector2(MapCellW, MapCellH));
            var img = cellRt.gameObject.AddComponent<Image>();

            if (!r.visited)
            {
                img.color = new Color(0.2f, 0.18f, 0.23f);
                OvText(cellRt, "?", 26, TextAlignmentOptions.Center).color = new Color(0.6f, 0.58f, 0.65f);
                continue;
            }

            Color col = r.kind switch
            {
                RoomKind.Boss   => ColorBoss,
                RoomKind.Shop   => ColorShop,
                RoomKind.Rest   => ColorRest,
                RoomKind.Shrine => ColorShrine,
                _ => r.HasLivingEnemies ? new Color(0.63f, 0.25f, 0.25f) : new Color(0.42f, 0.40f, 0.47f),
            };
            img.color = col;
            var label = OvText(cellRt, RoomName(r) + (r.cleared && (r.kind == RoomKind.Shop || r.kind == RoomKind.Rest || r.kind == RoomKind.Shrine) ? " (씀)" : ""), 20, TextAlignmentOptions.Center);
            label.fontStyle = FontStyles.Bold;

            if (r == here)
            {
                var outline = cellRt.gameObject.AddComponent<Outline>();
                outline.effectColor = Color.white;
                outline.effectDistance = new Vector2(4, -4);
            }
            else if (!dm.Turns.InCombat)
            {
                RoomNode target = r;
                var btn = cellRt.gameObject.AddComponent<Button>();
                btn.onClick.AddListener(() => TravelOnMap(target));
            }
        }

        // 지금 있는 곳 (방 안의 칸 위치). 비밀방이면 붙은 방의 그쪽 가장자리 밖에
        Vector2 hp = MapCellPos(here.gx, here.gy);
        Vector2 inCell = new Vector2((f.playerX + 0.5f) / RoomRules.Width * MapCellW, -(f.playerY + 0.5f) / RoomRules.Height * MapCellH);
        if (inSecret)
        {
            Vector2Int off = RoomRules.Offset(f.secretDir);
            inCell = new Vector2(MapCellW / 2f + off.x * (MapCellW / 2f + MapGap / 2f), -MapCellH / 2f - off.y * (MapCellH / 2f + MapGap / 2f));
        }
        RectTransform dot = OvRect("Here", mapGrid, hp + inCell, new Vector2(18, 18));
        dot.pivot = new Vector2(0.5f, 0.5f);
        var di = dot.gameObject.AddComponent<Image>();
        di.color = new Color(1f, 0.85f, 0.2f);
        di.raycastTarget = false;
    }

    private void TravelOnMap(RoomNode target)
    {
        var dm = DungeonManager.Instance;
        if (dm == null) return;
        TurnResult r = dm.RoomTravel(target);
        if (r == TurnResult.ChangedRoom || r == TurnResult.PlayerDead)
        {
            mapOverlay.SetActive(false);
            Refresh();
            return;
        }
        mapNote.text = dm.Turns.InCombat ? "전투 중에는 지도로 이동할 수 없다" : "그 방까지 가는 길에 적이 남은 방이 있다";
    }

    // ── 비밀방 제단: 층 고르기 ──
    private void BuildAltarOverlay()
    {
        RectTransform root = OvRect("AltarOverlay", panelRect, Vector2.zero, new Vector2(1920, 1080));
        root.gameObject.AddComponent<Image>().color = new Color(0f, 0f, 0f, 0.86f);
        altarOverlay = root.gameObject;

        altarTitle = OvText(OvRect("Title", root, new Vector2(0, -180), new Vector2(1920, 110)), "", 30, TextAlignmentOptions.Center);
        altarTitle.color = ColorSecret;
        altarList = OvRect("List", root, Vector2.zero, Vector2.zero);

        RectTransform close = OvRect("Close", root, new Vector2(860, -900), new Vector2(200, 56));
        close.gameObject.AddComponent<Image>().color = new Color(0.48f, 0.18f, 0.18f);
        close.gameObject.AddComponent<Button>().onClick.AddListener(CloseExplore);
        OvText(close, "닫기 (Esc)", 22, TextAlignmentOptions.Center);

        altarOverlay.SetActive(false);
    }

    private void OpenAltar(DungeonManager dm)
    {
        for (int i = altarList.childCount - 1; i >= 0; i--) Destroy(altarList.GetChild(i).gameObject);

        altarTitle.text = "층 이동 제단\n<size=22><color=#d8d4e0>가 본 층으로 간다. 도착한 층의 일반·정예 방에 적이 다시 나타난다 (보스는 그대로)</color></size>";

        int top = Mathf.Min(dm.MaxReachedLayer, GameVersion.FinalLayer);
        for (int layer = 1; layer <= top; layer++)
        {
            int l = layer;
            bool here = layer == dm.CurrentLayer;
            RectTransform b = OvRect("Layer" + layer, altarList, new Vector2(660, -(340 + (layer - 1) * 90)), new Vector2(600, 72));
            b.gameObject.AddComponent<Image>().color = here ? new Color(0.20f, 0.38f, 0.45f) : new Color(0.17f, 0.30f, 0.36f);
            b.gameObject.AddComponent<Button>().onClick.AddListener(() =>
            {
                if (DungeonManager.Instance.TravelToLayer(l)) { altarOverlay.SetActive(false); Refresh(); }
            });
            string cards = $"카드 {dm.CardsGainedOn(layer)}/{dm.CardCapFor(layer)}";
            OvText(b, here ? $"{layer}층 다시 돌기   <size=18>({cards})</size>" : $"{layer}층으로   <size=18>({cards})</size>", 26, TextAlignmentOptions.Center);
        }

        altarOverlay.SetActive(true);
        altarOverlay.transform.SetAsLastSibling();
    }
}
