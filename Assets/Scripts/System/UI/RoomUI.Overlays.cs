using System.Collections.Generic;
using System.Linq;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

// 방 화면 위의 창: 가방(InventoryUI)·도감(BestiaryUI)은 옛 맵 패널에서 옮겨 오고, 덱 보기는 여기서 만든다.
// 창이 열려 있으면 이동·카드 입력을 막는다 (I 가방 · Tab 덱 · B 도감 · Esc 닫기).
public partial class RoomUI
{
    private InventoryUI inventoryUI;
    private BestiaryUI  bestiaryUI;
    private GameObject  inventoryOverlay, bestiaryOverlay, deckOverlay;
    private RectTransform deckGrid;
    private TextMeshProUGUI deckTitle;
    private bool overlayWasOpen;

    private bool AnyOverlayOpen =>
        (inventoryOverlay != null && inventoryOverlay.activeSelf) ||
        (bestiaryOverlay  != null && bestiaryOverlay.activeSelf)  ||
        (deckOverlay      != null && deckOverlay.activeSelf);

    // UIManager가 방 화면을 만든 직후 부른다 (옛 맵 패널을 숨기기 전에)
    public void AdoptOverlays(GameObject oldMapPanel)
    {
        BuildOverlayButtons();

        if (oldMapPanel != null)
        {
            inventoryUI = oldMapPanel.GetComponentInChildren<InventoryUI>(true);
            bestiaryUI  = oldMapPanel.GetComponentInChildren<BestiaryUI>(true);
        }
        // 두 창 모두 화면 전체를 덮는 오버레이라 부모만 바꾸면 그대로 맞는다
        if (inventoryUI != null) { inventoryOverlay = inventoryUI.gameObject; inventoryOverlay.transform.SetParent(panelRect, false); inventoryOverlay.transform.SetAsLastSibling(); }
        if (bestiaryUI  != null) { bestiaryOverlay  = bestiaryUI.gameObject;  bestiaryOverlay.transform.SetParent(panelRect, false);  bestiaryOverlay.transform.SetAsLastSibling(); }

        BuildDeckOverlay();
    }

    // 매 프레임 Update에서: 창이 열려 있으면 true (이동·카드 입력은 건너뛴다)
    private bool HandleOverlayInput()
    {
        if (Input.GetKeyDown(KeyCode.Escape) && AnyOverlayOpen) { CloseOverlays(); PauseMenu.ConsumeEscape(); }
        else if (Input.GetKeyDown(KeyCode.I)) Toggle(inventoryOverlay, () => inventoryUI.Open());
        else if (Input.GetKeyDown(KeyCode.Tab)) Toggle(deckOverlay, OpenDeck);
        else if (Input.GetKeyDown(KeyCode.B)) Toggle(bestiaryOverlay, () => bestiaryUI.Open());

        bool open = AnyOverlayOpen;
        if (overlayWasOpen && !open) Refresh();   // 가방에서 음식을 먹었을 수 있다
        overlayWasOpen = open;
        return open;
    }

    private void Toggle(GameObject overlay, System.Action open)
    {
        if (overlay == null) return;
        bool wasOpen = overlay.activeSelf;
        CloseOverlays();
        if (wasOpen) return;
        armedCardIndex = -1;
        isAutoWalking = false;
        open();
    }

    private void CloseOverlays()
    {
        if (inventoryOverlay != null) inventoryOverlay.SetActive(false);
        if (bestiaryOverlay  != null) bestiaryOverlay.SetActive(false);
        if (deckOverlay      != null) deckOverlay.SetActive(false);
    }

    // HUD 줄 오른쪽 버튼 3개 (미니맵 왼쪽)
    private void BuildOverlayButtons()
    {
        var defs = new (string label, System.Action click)[]
        {
            ("가방 (I)",   () => Toggle(inventoryOverlay, () => inventoryUI.Open())),
            ("덱 (Tab)",   () => Toggle(deckOverlay, OpenDeck)),
            ("도감 (B)",   () => Toggle(bestiaryOverlay, () => bestiaryUI.Open())),
        };
        for (int i = 0; i < defs.Length; i++)
        {
            var (label, click) = defs[i];
            RectTransform rt = OvRect("OverlayBtn_" + i, panelRect, new Vector2(1330 + i * 124, -8), new Vector2(116, 44));
            Image img = rt.gameObject.AddComponent<Image>();
            img.color = new Color(0.17f, 0.15f, 0.19f, 0.92f);
            Button btn = rt.gameObject.AddComponent<Button>();
            btn.onClick.AddListener(() => click());
            OvText(rt, label, 20, TextAlignmentOptions.Center);
        }
    }

    private void BuildDeckOverlay()
    {
        RectTransform root = OvRect("DeckOverlay", panelRect, Vector2.zero, new Vector2(1920, 1080));
        root.gameObject.AddComponent<Image>().color = new Color(0f, 0f, 0f, 0.82f);
        deckOverlay = root.gameObject;

        RectTransform title = OvRect("Title", root, new Vector2(0, -60), new Vector2(1920, 50));
        deckTitle = OvText(title, "", 32, TextAlignmentOptions.Center);

        deckGrid = OvRect("Grid", root, Vector2.zero, Vector2.zero);

        RectTransform close = OvRect("Close", root, new Vector2(860, -990), new Vector2(200, 56));
        close.gameObject.AddComponent<Image>().color = new Color(0.48f, 0.18f, 0.18f);
        close.gameObject.AddComponent<Button>().onClick.AddListener(CloseOverlays);
        OvText(close, "닫기 (Esc)", 24, TextAlignmentOptions.Center);

        deckOverlay.SetActive(false);
    }

    // 덱 전체를 같은 카드끼리 묶어 종류·비용·이름 순으로 (7열)
    private void OpenDeck()
    {
        var dm = DungeonManager.Instance;
        if (dm == null || dm.Player == null) return;
        Deck deck = dm.Player.deck;

        for (int i = deckGrid.childCount - 1; i >= 0; i--) Destroy(deckGrid.GetChild(i).gameObject);

        List<Card> all = deck.GetAllCards();
        deckTitle.text = $"덱 {all.Count}장  ·  뽑을 더미 {deck.DrawCount}  ·  손패 {deck.GetHand().Count}  ·  버린 더미 {deck.DiscardCount}";

        var groups = all.GroupBy(c => c.id + "|" + c.cardName + "|" + c.cost + "|" + c.description)
                        .Select(g => (card: g.First(), count: g.Count()))
                        .OrderBy(g => g.card.cardType).ThenBy(g => g.card.cost).ThenBy(g => g.card.cardName)
                        .ToList();

        const int cols = 7, w = 230, h = 128, gapX = 14, gapY = 14;
        float left = (1920 - (cols * w + (cols - 1) * gapX)) / 2f;
        for (int i = 0; i < groups.Count; i++)
        {
            var (card, count) = groups[i];
            int col = i % cols, row = i / cols;
            RectTransform tile = OvRect("Card", deckGrid, new Vector2(left + col * (w + gapX), -(130 + row * (h + gapY))), new Vector2(w, h));
            tile.gameObject.AddComponent<Image>().color = CardColor(card);

            RectTransform cost = OvRect("Cost", tile, new Vector2(6, -6), new Vector2(34, 34));
            cost.gameObject.AddComponent<Image>().color = new Color(0.1f, 0.09f, 0.12f);
            OvText(cost, card.cost.ToString(), 22, TextAlignmentOptions.Center).fontStyle = FontStyles.Bold;

            RectTransform name = OvRect("Name", tile, new Vector2(44, -6), new Vector2(w - 50, 34));
            OvText(name, count > 1 ? $"{card.cardName}  ×{count}" : card.cardName, 20, TextAlignmentOptions.Left).fontStyle = FontStyles.Bold;

            RectTransform desc = OvRect("Desc", tile, new Vector2(8, -44), new Vector2(w - 16, h - 50));
            TextMeshProUGUI d = OvText(desc, card.description, 16, TextAlignmentOptions.TopLeft);
            d.enableAutoSizing = true;
            d.fontSizeMin = 11;
            d.fontSizeMax = 16;
            d.color = new Color(0.9f, 0.88f, 0.94f);
        }

        deckOverlay.SetActive(true);
        deckOverlay.transform.SetAsLastSibling();
    }

    private static Color CardColor(Card card) =>
        card.cardType == CardType.Attack  ? new Color(0.48f, 0.18f, 0.18f) :
        card.cardType == CardType.Defense ? new Color(0.18f, 0.29f, 0.48f) :
                                            new Color(0.24f, 0.42f, 0.24f);

    // 왼쪽 위 기준 (x, -y) 사각형
    private static RectTransform OvRect(string name, Transform parent, Vector2 topLeft, Vector2 size)
    {
        var go = new GameObject(name, typeof(RectTransform));
        var rt = go.GetComponent<RectTransform>();
        rt.SetParent(parent, false);
        rt.anchorMin = rt.anchorMax = rt.pivot = new Vector2(0, 1);
        rt.anchoredPosition = topLeft;
        rt.sizeDelta = size;
        return rt;
    }

    // 부모를 꽉 채우는 글자 (Image와 같은 오브젝트에 못 붙으므로 늘 자식으로)
    private static TextMeshProUGUI OvText(RectTransform parent, string text, float size, TextAlignmentOptions align)
    {
        var go = new GameObject("Text", typeof(RectTransform), typeof(TextMeshProUGUI));
        var rt = go.GetComponent<RectTransform>();
        rt.SetParent(parent, false);
        rt.anchorMin = Vector2.zero;
        rt.anchorMax = Vector2.one;
        rt.offsetMin = new Vector2(4, 0);
        rt.offsetMax = new Vector2(-4, 0);
        var t = go.GetComponent<TextMeshProUGUI>();
        t.text = text;
        t.fontSize = size;
        t.alignment = align;
        t.color = Color.white;
        t.raycastTarget = false;
        return t;
    }
}
