using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using UnityEngine.UI;
using TMPro;

public partial class RoomUI : MonoBehaviour
{
    private static readonly Color ColorFloor = new Color(0.2f, 0.18f, 0.23f, 0f);   // 바닥은 배경 그림이 보이게 투명 (클릭만 받는다)
    private static readonly Color ColorRockIn = new Color(0.29f, 0.27f, 0.33f);
    private static readonly Color ColorRockOut = new Color(0.23f, 0.21f, 0.26f);
    private static readonly Color ColorPit = new Color(0.04f, 0.04f, 0.06f, 0.95f);

    private static readonly Color ColorRest = new Color(0.85f, 0.51f, 0.17f);
    private static readonly Color ColorShop = new Color(0.88f, 0.70f, 0.23f);
    private static readonly Color ColorShrine = new Color(0.54f, 0.36f, 0.78f);
    private static readonly Color ColorBoss = new Color(0.75f, 0.22f, 0.22f);
    private static readonly Color ColorElite = new Color(0.42f, 0.25f, 0.63f);
    private static readonly Color ColorNormal = new Color(0.48f, 0.35f, 0.23f);

    private GameObject panelObject;
    private RectTransform panelRect;

    private readonly GameObject[,] cellObjects = new GameObject[RoomRules.Width, RoomRules.Height];
    private readonly Image[,] cellImages = new Image[RoomRules.Width, RoomRules.Height];
    private readonly Button[,] cellButtons = new Button[RoomRules.Width, RoomRules.Height];
    private readonly RoomCell[,] lastCellTypes = new RoomCell[RoomRules.Width, RoomRules.Height];
    private RoomNode cachedRoom;

    private readonly RectTransform[] doorCovers = new RectTransform[4];
    private readonly Image[] doorImages = new Image[4];
    private readonly TextMeshProUGUI[] doorTexts = new TextMeshProUGUI[4];

    private RectTransform markersContainer;
    private readonly List<GameObject> activeItemMarkers = new List<GameObject>();
    private GameObject roomEventMarker;
    private TextMeshProUGUI roomEventText;
    private readonly List<GameObject> rangeHighlightObjects = new List<GameObject>();

    private RectTransform entitiesContainer;
    private RectTransform heroTransform;
    private Image heroImage;
    private Vector2 heroWorldPos;
    private Vector2 heroTargetPos;
    private int heroFacing = 1;
    private int heroAnimFrame;
    private float heroAnimTimer;
    private int lastHeroHp;
    private int lastPlayerBlock;

    private readonly Dictionary<RoomEnemy, EntityView> enemyViews = new Dictionary<RoomEnemy, EntityView>();
    private readonly List<EntityView> enemyViewPool = new List<EntityView>();

    private RectTransform hudContainer;
    private TextMeshProUGUI hudMainText;
    private TextMeshProUGUI hudCombatText;
    private readonly List<GameObject> energyPips = new List<GameObject>();
    private readonly GameObject[,] minimapCells = new GameObject[7, 7];
    private readonly Image[,] minimapImages = new Image[7, 7];

    private RectTransform handContainer;
    private readonly List<HandCardView> handCardViews = new List<HandCardView>();
    private string lastHandKey = "";
    private TextMeshProUGUI deckCountText;
    private Button waitButton;

    private readonly RectTransform[] foodButtonRoots = new RectTransform[6];
    private readonly Button[] foodButtons = new Button[6];
    private readonly TextMeshProUGUI[] foodButtonTexts = new TextMeshProUGUI[6];

    private RectTransform logContainer;
    private readonly List<LogLine> logLines = new List<LogLine>();
    private readonly List<string> recentLogs = new List<string>();

    private RectTransform fadeOverlay;
    private Image fadeOverlayImage;
    private float fadeTimer;
    private float fadeDuration;

    private int armedCardIndex = -1;
    private float moveKeyRepeatTimer;
    private bool isAutoWalking;
    private readonly List<(int x, int y)> autoWalkPath = new List<(int, int)>();
    private float autoWalkTimer;

    private class EntityView
    {
        public GameObject root;
        public RectTransform rect;
        public Image image;
        public TextMeshProUGUI badgeText;
        public GameObject badgeBg;
        public TextMeshProUGUI hpText;
        public RectTransform hpFillRect;
        public GameObject hpRoot;
        public RoomEnemy boundEnemy;
        public Vector2 worldPos;
        public Vector2 targetPos;
        public int lastHp;
        public bool isBossOrElite;
        public TextMeshProUGUI letterText;   // 그림이 없는 적: 이름 첫 글자
    }

    private class HandCardView
    {
        public GameObject root;
        public RectTransform rect;
        public Image bgImage;
        public TextMeshProUGUI costText;
        public TextMeshProUGUI hotkeyText;
        public TextMeshProUGUI nameText;
        public TextMeshProUGUI descText;
        public Outline outline;
        public Button button;
        public int index;
    }

    private class LogLine
    {
        public TextMeshProUGUI text;
        public float timeRemaining;
    }

    private class FloatingNumber
    {
        public GameObject root;
        public TextMeshProUGUI text;
        public float elapsed;
        public float duration;
        public Vector2 startPos;
    }

    private readonly List<FloatingNumber> floatingNumbers = new List<FloatingNumber>();

    public static RoomUI Create(Transform canvasRoot)
    {
        GameObject go = new GameObject("RoomPanel", typeof(RectTransform));
        RectTransform rt = go.GetComponent<RectTransform>();
        rt.SetParent(canvasRoot, false);
        rt.anchorMin = Vector2.zero;
        rt.anchorMax = Vector2.one;
        rt.offsetMin = Vector2.zero;
        rt.offsetMax = Vector2.zero;

        RoomUI ui = go.AddComponent<RoomUI>();
        ui.panelObject = go;
        ui.panelRect = rt;
        ui.BuildUI();
        go.SetActive(false);
        return ui;
    }

    private void BuildUI()
    {
        // 1. Cells container
        for (int x = 0; x < RoomRules.Width; x++)
        {
            for (int y = 0; y < RoomRules.Height; y++)
            {
                GameObject cObj = new GameObject($"Cell_{x}_{y}", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image), typeof(Button));
                RectTransform crt = cObj.GetComponent<RectTransform>();
                crt.SetParent(panelRect, false);
                crt.anchorMin = new Vector2(0, 1);
                crt.anchorMax = new Vector2(0, 1);
                crt.pivot = new Vector2(0, 1);
                crt.anchoredPosition = new Vector2(180 + x * 120, -(216 + y * 120));
                crt.sizeDelta = new Vector2(120, 120);

                Image img = cObj.GetComponent<Image>();
                img.raycastTarget = true;
                cellImages[x, y] = img;

                Button btn = cObj.GetComponent<Button>();
                btn.transition = Selectable.Transition.None;
                int capturedX = x;
                int capturedY = y;
                btn.onClick.AddListener(() => OnCellClicked(capturedX, capturedY));
                cellButtons[x, y] = btn;
                cellObjects[x, y] = cObj;
            }
        }

        // 2. Door covers
        // Up x 883..1037 y 65..227 -> size 154 x 162
        doorCovers[(int)Dir.Up] = CreateDoorCover(new Vector2(883, -65), new Vector2(154, 162), (int)Dir.Up);
        // Left x 0..58 y 508..713 -> size 58 x 205
        doorCovers[(int)Dir.Left] = CreateDoorCover(new Vector2(0, -508), new Vector2(58, 205), (int)Dir.Left);
        // Right x 1862..1920 y 508..713 -> size 58 x 205
        doorCovers[(int)Dir.Right] = CreateDoorCover(new Vector2(1862, -508), new Vector2(58, 205), (int)Dir.Right);
        // Down x 874..1046 y 1037..1080 -> size 172 x 43
        doorCovers[(int)Dir.Down] = CreateDoorCover(new Vector2(874, -1037), new Vector2(172, 43), (int)Dir.Down);

        // 3. Markers
        markersContainer = new GameObject("Markers", typeof(RectTransform)).GetComponent<RectTransform>();
        markersContainer.SetParent(panelRect, false);
        // 크기 0인 점을 화면 왼쪽 위에 둔다: 자식의 앵커가 모두 그 한 점으로 모여 (x, -y) 좌표가 그대로 맞는다
        markersContainer.anchorMin = new Vector2(0, 1);
        markersContainer.anchorMax = new Vector2(0, 1);
        markersContainer.pivot = new Vector2(0, 1);
        markersContainer.anchoredPosition = Vector2.zero;
        markersContainer.sizeDelta = Vector2.zero;

        roomEventMarker = new GameObject("RoomEventMarker", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image)).gameObject;
        roomEventMarker.transform.SetParent(markersContainer, false);
        RectTransform rEvRt = roomEventMarker.GetComponent<RectTransform>();
        rEvRt.sizeDelta = new Vector2(96, 96);
        rEvRt.anchoredPosition = new Vector2(180 + DungeonManager.RoomCenter.x * 120 + 60, -(216 + DungeonManager.RoomCenter.y * 120 + 60));
        
        GameObject rEvTextObj = new GameObject("Text", typeof(RectTransform), typeof(TextMeshProUGUI));
        rEvTextObj.transform.SetParent(roomEventMarker.transform, false);
        RectTransform rEvTxtRt = rEvTextObj.GetComponent<RectTransform>();
        rEvTxtRt.anchorMin = Vector2.zero;
        rEvTxtRt.anchorMax = Vector2.one;
        rEvTxtRt.offsetMin = Vector2.zero;
        rEvTxtRt.offsetMax = Vector2.zero;
        roomEventText = rEvTextObj.GetComponent<TextMeshProUGUI>();
        roomEventText.fontSize = 26;
        roomEventText.alignment = TextAlignmentOptions.Center;
        roomEventText.color = Color.white;
        roomEventMarker.SetActive(false);

        // 4. Entities container
        entitiesContainer = new GameObject("Entities", typeof(RectTransform)).GetComponent<RectTransform>();
        entitiesContainer.SetParent(panelRect, false);
        // 크기 0인 점을 화면 왼쪽 위에 둔다: 자식의 앵커가 모두 그 한 점으로 모여 (x, -y) 좌표가 그대로 맞는다
        entitiesContainer.anchorMin = new Vector2(0, 1);
        entitiesContainer.anchorMax = new Vector2(0, 1);
        entitiesContainer.pivot = new Vector2(0, 1);
        entitiesContainer.anchoredPosition = Vector2.zero;
        entitiesContainer.sizeDelta = Vector2.zero;

        GameObject heroObj = new GameObject("Hero", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
        heroObj.transform.SetParent(entitiesContainer, false);
        heroTransform = heroObj.GetComponent<RectTransform>();
        heroImage = heroObj.GetComponent<Image>();
        heroImage.preserveAspect = true;
        heroTransform.pivot = new Vector2(0.5f, 0f);
        heroTransform.sizeDelta = new Vector2(100, 110);
        BuildHeroHpBar();

        // 6. HUD
        GameObject hudBg = new GameObject("HudBg", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
        hudBg.transform.SetParent(panelRect, false);
        RectTransform hudBgRt = hudBg.GetComponent<RectTransform>();
        hudBgRt.anchorMin = new Vector2(0, 1);
        hudBgRt.anchorMax = new Vector2(0, 1);
        hudBgRt.pivot = new Vector2(0, 1);
        hudBgRt.anchoredPosition = new Vector2(0, 0);
        hudBgRt.sizeDelta = new Vector2(1920, 60);
        Image hudBgImg = hudBg.GetComponent<Image>();
        hudBgImg.color = new Color(0.05f, 0.047f, 0.07f, 0.55f);
        hudBgImg.raycastTarget = false;

        GameObject hudTextObj = new GameObject("HudText", typeof(RectTransform), typeof(TextMeshProUGUI));
        hudTextObj.transform.SetParent(hudBg.transform, false);
        RectTransform hudTxtRt = hudTextObj.GetComponent<RectTransform>();
        hudTxtRt.anchorMin = new Vector2(0, 0);
        hudTxtRt.anchorMax = new Vector2(1, 1);
        hudTxtRt.offsetMin = new Vector2(24, 0);
        hudTxtRt.offsetMax = new Vector2(-24, 0);
        hudMainText = hudTextObj.GetComponent<TextMeshProUGUI>();
        hudMainText.fontSize = 26;
        hudMainText.alignment = TextAlignmentOptions.Left;
        hudMainText.color = Color.white;
        hudMainText.raycastTarget = false;

        GameObject combatTextObj = new GameObject("CombatText", typeof(RectTransform), typeof(TextMeshProUGUI));
        combatTextObj.transform.SetParent(panelRect, false);
        RectTransform cTxtRt = combatTextObj.GetComponent<RectTransform>();
        cTxtRt.anchorMin = new Vector2(0, 1);
        cTxtRt.anchorMax = new Vector2(0, 1);
        cTxtRt.pivot = new Vector2(0, 1);
        cTxtRt.anchoredPosition = new Vector2(24, -92);
        cTxtRt.sizeDelta = new Vector2(600, 30);
        hudCombatText = combatTextObj.GetComponent<TextMeshProUGUI>();
        hudCombatText.fontSize = 22;
        hudCombatText.color = new Color(0.9f, 0.3f, 0.3f);
        hudCombatText.raycastTarget = false;

        // Minimap background / cells
        for (int mx = 0; mx < 7; mx++)
        {
            for (int my = 0; my < 7; my++)
            {
                GameObject mmObj = new GameObject($"MM_{mx}_{my}", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
                RectTransform mmRt = mmObj.GetComponent<RectTransform>();
                mmRt.SetParent(panelRect, false);
                mmRt.anchorMin = new Vector2(1, 1);
                mmRt.anchorMax = new Vector2(1, 1);
                mmRt.pivot = new Vector2(0, 1);
                // 1920 - 24 - 7*26 = 1920 - 24 - 182 = 1714 starting X
                mmRt.anchoredPosition = new Vector2(- (1920 - (1714 + mx * 26)), -(70 + my * 26));
                mmRt.sizeDelta = new Vector2(22, 22);
                Image mmImg = mmObj.GetComponent<Image>();
                mmImg.raycastTarget = false;
                minimapImages[mx, my] = mmImg;
                minimapCells[mx, my] = mmObj;
            }
        }

        // 7. Hand & bottom controls
        handContainer = new GameObject("HandContainer", typeof(RectTransform)).GetComponent<RectTransform>();
        handContainer.SetParent(panelRect, false);
        handContainer.anchorMin = new Vector2(0.5f, 0);
        handContainer.anchorMax = new Vector2(0.5f, 0);
        handContainer.pivot = new Vector2(0.5f, 0);
        handContainer.anchoredPosition = new Vector2(0, 0);
        handContainer.sizeDelta = new Vector2(1920, 300);

        GameObject deckInfoObj = new GameObject("DeckInfo", typeof(RectTransform), typeof(TextMeshProUGUI));
        deckInfoObj.transform.SetParent(panelRect, false);
        RectTransform dInfRt = deckInfoObj.GetComponent<RectTransform>();
        dInfRt.anchorMin = new Vector2(0, 0);
        dInfRt.anchorMax = new Vector2(0, 0);
        dInfRt.pivot = new Vector2(0, 0);
        dInfRt.anchoredPosition = new Vector2(24, 40);
        dInfRt.sizeDelta = new Vector2(300, 40);
        deckCountText = deckInfoObj.GetComponent<TextMeshProUGUI>();
        deckCountText.fontSize = 22;
        deckCountText.color = Color.white;

        GameObject waitBtnObj = new GameObject("WaitButton", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image), typeof(Button));
        waitBtnObj.transform.SetParent(panelRect, false);
        RectTransform wBtnRt = waitBtnObj.GetComponent<RectTransform>();
        wBtnRt.anchorMin = new Vector2(0, 1);
        wBtnRt.anchorMax = new Vector2(0, 1);
        wBtnRt.pivot = new Vector2(0, 1);
        // using top-left absolute coordinates: y=880 from top -> anchored Y = -880
        wBtnRt.anchoredPosition = new Vector2(1736, -880);
        wBtnRt.sizeDelta = new Vector2(170, 60);
        waitButton = waitBtnObj.GetComponent<Button>();
        waitButton.transition = Selectable.Transition.None;
        waitButton.image.color = new Color(0.17f, 0.15f, 0.19f);
        waitButton.onClick.AddListener(DoWait);

        GameObject waitTxtObj = new GameObject("Text", typeof(RectTransform), typeof(TextMeshProUGUI));
        waitTxtObj.transform.SetParent(waitBtnObj.transform, false);
        RectTransform wTxtRt = waitTxtObj.GetComponent<RectTransform>();
        wTxtRt.anchorMin = Vector2.zero;
        wTxtRt.anchorMax = Vector2.one;
        wTxtRt.offsetMin = Vector2.zero;
        wTxtRt.offsetMax = Vector2.zero;
        TextMeshProUGUI wTxt = waitTxtObj.GetComponent<TextMeshProUGUI>();
        wTxt.text = "대기 (Space)";
        wTxt.fontSize = 24;
        wTxt.alignment = TextAlignmentOptions.Center;
        wTxt.color = Color.white;

        // Food buttons
        for (int i = 0; i < 6; i++)
        {
            GameObject fObj = new GameObject($"FoodBtn_{i}", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image), typeof(Button));
            RectTransform fRt = fObj.GetComponent<RectTransform>();
            fRt.SetParent(panelRect, false);
            fRt.anchorMin = new Vector2(0, 1);
            fRt.anchorMax = new Vector2(0, 1);
            fRt.pivot = new Vector2(0, 1);
            fRt.anchoredPosition = new Vector2(10, -(300 + 56 * i));
            fRt.sizeDelta = new Vector2(160, 48);

            Image fImg = fObj.GetComponent<Image>();
            fImg.color = new Color(0.2f, 0.18f, 0.23f);

            Button fBtn = fObj.GetComponent<Button>();
            fBtn.transition = Selectable.Transition.None;
            int capturedI = i;
            fBtn.onClick.AddListener(() => OnFoodButtonClicked(capturedI));
            foodButtons[i] = fBtn;
            foodButtonRoots[i] = fRt;

            GameObject fTxtObj = new GameObject("Text", typeof(RectTransform), typeof(TextMeshProUGUI));
            fTxtObj.transform.SetParent(fObj.transform, false);
            RectTransform fTxtRt = fTxtObj.GetComponent<RectTransform>();
            fTxtRt.anchorMin = Vector2.zero;
            fTxtRt.anchorMax = Vector2.one;
            fTxtRt.offsetMin = Vector2.zero;
            fTxtRt.offsetMax = Vector2.zero;
            TextMeshProUGUI fTxt = fTxtObj.GetComponent<TextMeshProUGUI>();
            fTxt.fontSize = 18;
            fTxt.alignment = TextAlignmentOptions.Center;
            fTxt.color = Color.white;
            foodButtonTexts[i] = fTxt;

            fObj.SetActive(false);
        }

        // 8. Log container
        logContainer = new GameObject("LogContainer", typeof(RectTransform)).GetComponent<RectTransform>();
        logContainer.SetParent(panelRect, false);
        logContainer.anchorMin = new Vector2(0, 1);
        logContainer.anchorMax = new Vector2(0, 1);
        logContainer.pivot = new Vector2(0, 1);
        logContainer.anchoredPosition = new Vector2(24, -120);
        logContainer.sizeDelta = new Vector2(800, 90);

        for (int i = 0; i < 3; i++)
        {
            GameObject lObj = new GameObject($"LogLine_{i}", typeof(RectTransform), typeof(TextMeshProUGUI));
            lObj.transform.SetParent(logContainer, false);
            RectTransform lRt = lObj.GetComponent<RectTransform>();
            lRt.anchorMin = new Vector2(0, 1);
            lRt.anchorMax = new Vector2(0, 1);
            lRt.pivot = new Vector2(0, 1);
            lRt.anchoredPosition = new Vector2(0, -30 * i);
            lRt.sizeDelta = new Vector2(800, 26);
            TextMeshProUGUI lTxt = lObj.GetComponent<TextMeshProUGUI>();
            lTxt.fontSize = 20;
            lTxt.color = new Color(0.91f, 0.89f, 0.94f);
            lTxt.raycastTarget = false;
            logLines.Add(new LogLine { text = lTxt, timeRemaining = 0f });
        }

        // Fade Overlay
        fadeOverlay = new GameObject("FadeOverlay", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image)).GetComponent<RectTransform>();
        fadeOverlay.SetParent(panelRect, false);
        fadeOverlay.anchorMin = Vector2.zero;
        fadeOverlay.anchorMax = Vector2.one;
        fadeOverlay.offsetMin = Vector2.zero;
        fadeOverlay.offsetMax = Vector2.zero;
        fadeOverlayImage = fadeOverlay.GetComponent<Image>();
        fadeOverlayImage.color = Color.black;
        fadeOverlayImage.raycastTarget = false;
        fadeOverlay.gameObject.SetActive(false);
    }

    private RectTransform CreateDoorCover(Vector2 pos, Vector2 size, int dirIndex)
    {
        GameObject go = new GameObject($"DoorCover_{dirIndex}", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
        go.transform.SetParent(panelRect, false);
        RectTransform rt = go.GetComponent<RectTransform>();
        rt.anchorMin = new Vector2(0, 1);
        rt.anchorMax = new Vector2(0, 1);
        rt.pivot = new Vector2(0, 1);
        rt.anchoredPosition = pos;
        rt.sizeDelta = size;

        Image img = go.GetComponent<Image>();
        img.color = new Color(0.17f, 0.15f, 0.19f);
        doorImages[dirIndex] = img;

        GameObject txtObj = new GameObject("Text", typeof(RectTransform), typeof(TextMeshProUGUI));
        txtObj.transform.SetParent(go.transform, false);
        RectTransform txtRt = txtObj.GetComponent<RectTransform>();
        txtRt.anchorMin = Vector2.zero;
        txtRt.anchorMax = Vector2.one;
        txtRt.offsetMin = Vector2.zero;
        txtRt.offsetMax = Vector2.zero;
        TextMeshProUGUI tmp = txtObj.GetComponent<TextMeshProUGUI>();
        tmp.fontSize = 20;
        tmp.alignment = TextAlignmentOptions.Center;
        tmp.color = Color.white;
        doorTexts[dirIndex] = tmp;

        go.SetActive(false);
        return rt;
    }

    private void OnEnable()
    {
        if (DungeonManager.Instance != null)
        {
            DungeonManager.Instance.GameLog += OnGameLog;
            DungeonManager.Instance.RoomStateChanged += OnRoomStateChanged;
        }
        Refresh();
    }

    private void OnDisable()
    {
        if (DungeonManager.Instance != null)
        {
            DungeonManager.Instance.GameLog -= OnGameLog;
            DungeonManager.Instance.RoomStateChanged -= OnRoomStateChanged;
        }
    }

    private void OnGameLog(string line)
    {
        recentLogs.Add(line);
        if (recentLogs.Count > 3) recentLogs.RemoveAt(0);
        for (int i = 0; i < logLines.Count; i++)
        {
            int idx = recentLogs.Count - logLines.Count + i;
            if (idx >= 0 && idx < recentLogs.Count)
            {
                logLines[i].text.text = recentLogs[idx];
                logLines[i].text.color = new Color(0.91f, 0.89f, 0.94f, 1f);
                logLines[i].timeRemaining = 4f;
            }
            else
            {
                logLines[i].text.text = "";
                logLines[i].timeRemaining = 0f;
            }
        }
    }

    private void OnRoomStateChanged() => Refresh();

    private void AddLocalLog(string msg)
    {
        OnGameLog(msg);
    }

    private void Update()
    {
        if (!panelObject.activeInHierarchy) return;
        var dm = DungeonManager.Instance;
        if (dm == null || dm.CurrentState != GameState.DungeonMap || dm.Rooms == null || dm.Turns == null) return;
        if (PauseMenu.IsOpen) return;   // Esc 메뉴가 열려 있으면 키 입력은 메뉴 몫

        UpdateCardLift();
        AnimateMarkers(dm);

        // Log timer fade
        for (int i = 0; i < logLines.Count; i++)
        {
            if (logLines[i].timeRemaining > 0f)
            {
                logLines[i].timeRemaining -= Time.deltaTime;
                if (logLines[i].timeRemaining <= 1f)
                {
                    float alpha = Math.Max(0f, logLines[i].timeRemaining);
                    Color c = logLines[i].text.color;
                    logLines[i].text.color = new Color(c.r, c.g, c.b, alpha);
                }
            }
        }

        // Fade overlay
        if (fadeTimer > 0f)
        {
            fadeTimer -= Time.deltaTime;
            float p = Mathf.Clamp01(fadeTimer / fadeDuration);
            fadeOverlayImage.color = new Color(0, 0, 0, p);
            if (fadeTimer <= 0f) fadeOverlay.gameObject.SetActive(false);
        }

        // Tween hero position
        if (Vector2.Distance(heroWorldPos, heroTargetPos) > 0.01f)
        {
            heroWorldPos = Vector2.MoveTowards(heroWorldPos, heroTargetPos, Vector2.Distance(heroWorldPos, heroTargetPos) / 0.12f * Time.deltaTime);
            heroTransform.anchoredPosition = heroWorldPos;
        }

        // Hero walk animation
        if (heroAnimTimer > 0f)
        {
            heroAnimTimer -= Time.deltaTime;
            var frames = SpriteBook.Frames(dm.Player.characterClass.ToString().ToLower() + "_walk_12f");
            if (frames != null && frames.Length > 0)
            {
                int fIdx = Mathf.FloorToInt((0.25f - heroAnimTimer) / 0.25f * frames.Length) % frames.Length;
                heroImage.sprite = frames[fIdx];
            }
        }
        else
        {
            var frames = SpriteBook.Frames(dm.Player.characterClass.ToString().ToLower() + "_walk_12f");
            if (frames != null && frames.Length > 0) heroImage.sprite = frames[0];
        }

        // Tween enemies & update float numbers
        foreach (var kv in enemyViews)
        {
            var ev = kv.Value;
            if (Vector2.Distance(ev.worldPos, ev.targetPos) > 0.01f)
            {
                ev.worldPos = Vector2.MoveTowards(ev.worldPos, ev.targetPos, Vector2.Distance(ev.worldPos, ev.targetPos) / 0.12f * Time.deltaTime);
                ev.rect.anchoredPosition = ev.worldPos;
            }
            if (ev.boundEnemy != null)
            {
                int curHp = ev.boundEnemy.enemy.currentHp;
                if (curHp < ev.lastHp)
                {
                    int diff = ev.lastHp - curHp;
                    SpawnFloatingNumber(ev.worldPos + new Vector2(0, 50), $"-{diff}", new Color(0.9f, 0.2f, 0.2f));
                    FlashImageColor(ev.image, Color.red, 0.15f);
                    ev.lastHp = curHp;
                }
                else if (curHp > ev.lastHp)
                {
                    int diff = curHp - ev.lastHp;
                    SpawnFloatingNumber(ev.worldPos + new Vector2(0, 50), $"+{diff}", new Color(0.2f, 0.9f, 0.2f));
                    ev.lastHp = curHp;
                }
            }
        }

        // Player HP / block check for feedback
        if (dm.Player.currentHp < lastHeroHp)
        {
            int diff = lastHeroHp - dm.Player.currentHp;
            SpawnFloatingNumber(heroWorldPos + new Vector2(0, 50), $"-{diff}", new Color(0.9f, 0.2f, 0.2f));
            FlashImageColor(heroImage, Color.red, 0.15f);
            lastHeroHp = dm.Player.currentHp;
        }
        else if (dm.Player.currentHp > lastHeroHp)
        {
            int diff = dm.Player.currentHp - lastHeroHp;
            SpawnFloatingNumber(heroWorldPos + new Vector2(0, 50), $"+{diff}", new Color(0.2f, 0.9f, 0.2f));
            lastHeroHp = dm.Player.currentHp;
        }

        // Update floating numbers
        for (int i = floatingNumbers.Count - 1; i >= 0; i--)
        {
            var fn = floatingNumbers[i];
            fn.elapsed += Time.deltaTime;
            float p = fn.elapsed / fn.duration;
            if (p >= 1f)
            {
                Destroy(fn.root);
                floatingNumbers.RemoveAt(i);
            }
            else
            {
                fn.text.rectTransform.anchoredPosition = fn.startPos + new Vector2(0, 40 * p);
                Color c = fn.text.color;
                fn.text.color = new Color(c.r, c.g, c.b, 1f - p);
            }
        }

        // Auto walk handling
        if (isAutoWalking)
        {
            autoWalkTimer -= Time.deltaTime;
            if (autoWalkTimer <= 0f)
            {
                if (autoWalkPath.Count > 0)
                {
                    var next = autoWalkPath[0];
                    autoWalkPath.RemoveAt(0);
                    int dx = next.x - dm.Rooms.playerX;
                    int dy = next.y - dm.Rooms.playerY;
                    var res = dm.RoomMove(dx, dy);
                    Refresh();
                    if (res != TurnResult.Moved || dm.Turns.InCombat)
                    {
                        isAutoWalking = false;
                    }
                    else
                    {
                        autoWalkTimer = 0.14f;
                    }
                }
                else
                {
                    isAutoWalking = false;
                }
            }
        }

        // Input processing if tweening is past 70% (assume default 0.12s tween -> practically done every frame)
        if (HandleExploreInput(dm)) return;   // 지도(M)·제단 창, F 상호작용 (RoomUI.Explore.cs)
        if (HandleOverlayInput()) return;   // 가방·덱·도감 창이 열려 있으면 이동·카드 입력 없음
        ProcessInput(dm);
    }

    // 마우스로 누른 버튼이 선택된 채 남으면 Space(Submit)·방향키(내비게이션)가 그 버튼에도 들어가서
    // 한 번 누른 키가 두 번 행동한다. 방 화면에서는 선택을 매 프레임 비운다.
    private void LateUpdate()
    {
        if (!panelObject.activeInHierarchy) return;
        var es = UnityEngine.EventSystems.EventSystem.current;
        if (es != null && es.currentSelectedGameObject != null) es.SetSelectedGameObject(null);
    }

    private void ProcessInput(DungeonManager dm)
    {
        // Move repeat timer
        if (moveKeyRepeatTimer > 0f) moveKeyRepeatTimer -= Time.deltaTime;

        int dx = 0, dy = 0;
        bool movePressed = false;

        if (Input.GetKey(KeyCode.W) || Input.GetKey(KeyCode.UpArrow))
        {
            dy = -1; movePressed = true;
        }
        else if (Input.GetKey(KeyCode.S) || Input.GetKey(KeyCode.DownArrow))
        {
            dy = 1; movePressed = true;
        }
        else if (Input.GetKey(KeyCode.A) || Input.GetKey(KeyCode.LeftArrow))
        {
            dx = -1; movePressed = true;
        }
        else if (Input.GetKey(KeyCode.D) || Input.GetKey(KeyCode.RightArrow))
        {
            dx = 1; movePressed = true;
        }

        if (movePressed)
        {
            if (moveKeyRepeatTimer <= 0f)
            {
                armedCardIndex = -1;
                isAutoWalking = false;
                var res = dm.RoomMove(dx, dy);
                HandleMoveResult(res);
                moveKeyRepeatTimer = 0.16f;
            }
        }
        else
        {
            moveKeyRepeatTimer = 0f;
        }

        // Disarm card
        if (Input.GetKeyDown(KeyCode.Escape) || Input.GetMouseButtonDown(1))
        {
            if (armedCardIndex != -1)
            {
                if (Input.GetKeyDown(KeyCode.Escape)) PauseMenu.ConsumeEscape();   // 선택 취소에 쓴 Esc로 메뉴가 열리지 않게
                armedCardIndex = -1;
                Refresh();
            }
        }

        // Wait input
        if (Input.GetKeyDown(KeyCode.Space) || Input.GetKeyDown(KeyCode.Z) || Input.GetKeyDown(KeyCode.KeypadPeriod))
        {
            DoWait();
        }

        // Alpha card keys 1..9
        for (int i = 0; i < 9; i++)
        {
            KeyCode kc = KeyCode.Alpha1 + i;
            KeyCode kcKp = KeyCode.Keypad1 + i;
            if (Input.GetKeyDown(kc) || Input.GetKeyDown(kcKp))
            {
                OnCardClicked(i);
            }
        }
    }

    private void HandleMoveResult(TurnResult res)
    {
        Refresh();
        if (res == TurnResult.Blocked) AddLocalLog("이동할 수 없습니다.");
        else if (res == TurnResult.OutOfRange) AddLocalLog("사거리 밖이다");
        else if (res == TurnResult.NoTarget) AddLocalLog("사거리 안에 적이 없다");
        else if (res == TurnResult.NotEnoughEnergy) AddLocalLog("에너지가 부족하다");
    }

    private void DoWait()
    {
        var dm = DungeonManager.Instance;
        if (dm == null) return;
        armedCardIndex = -1;
        isAutoWalking = false;
        var res = dm.RoomWait();
        Refresh();
        if (res == TurnResult.PlayerDead) AddLocalLog("플레이어가 사망했습니다.");
    }

    private void OnCardClicked(int i)
    {
        var dm = DungeonManager.Instance;
        if (dm == null || dm.Turns == null) return;
        var hand = dm.Player.deck.GetHand();
        if (i < 0 || i >= hand.Count) return;

        Card card = hand[i];
        if (card.cost > dm.Player.currentCost)
        {
            AddLocalLog("에너지가 부족하다");
            return;
        }

        if (!card.IsOffense || card.isAoe)
        {
            armedCardIndex = -1;
            var res = dm.RoomPlayCard(i, null);
            Refresh();
            HandleCardResult(res);
            return;
        }

        // 한 대상 공격: 카드를 고르면 사거리가 칠해지고 공격할 적을 클릭한다.
        // 같은 카드를 한 번 더 누르면(숫자 키 포함) 사거리 안에서 가장 가까운 적에게 쓴다.
        var room = dm.Rooms.current;
        var inRangeEnemies = room.enemies.Where(e => e.IsAlive && TurnSystem.Chebyshev(dm.Rooms.playerX, dm.Rooms.playerY, e.x, e.y) <= card.attackRange).ToList();

        if (inRangeEnemies.Count == 0)
        {
            armedCardIndex = -1;
            Refresh();
            AddLocalLog($"사거리 {card.attackRange} 안에 적이 없다");
            return;
        }

        if (armedCardIndex == i)
        {
            var nearest = inRangeEnemies.OrderBy(e => TurnSystem.Chebyshev(dm.Rooms.playerX, dm.Rooms.playerY, e.x, e.y)).First();
            armedCardIndex = -1;
            var res = dm.RoomPlayCard(i, nearest.enemy);
            Refresh();
            HandleCardResult(res);
        }
        else
        {
            armedCardIndex = i;
            Refresh();
            AddLocalLog("공격할 적을 클릭하세요 (같은 카드를 다시 누르면 가장 가까운 적)");
        }
    }

    private void HandleCardResult(TurnResult res)
    {
        if (res == TurnResult.OutOfRange) AddLocalLog("사거리 밖이다");
        else if (res == TurnResult.NoTarget) AddLocalLog("사거리 안에 적이 없다");
        else if (res == TurnResult.NotEnoughEnergy) AddLocalLog("에너지가 부족하다");
    }

    private void OnCellClicked(int x, int y)
    {
        var dm = DungeonManager.Instance;
        if (dm == null || dm.Rooms == null) return;
        var room = dm.Rooms.current;
        if (room == null) return;

        // 1. Armed card targeting enemy
        if (armedCardIndex != -1)
        {
            var re = room.EnemyAt(x, y);
            if (re != null && re.IsAlive)
            {
                var armedHand = dm.Player.deck.GetHand();
                if (armedCardIndex < armedHand.Count &&
                    TurnSystem.Chebyshev(dm.Rooms.playerX, dm.Rooms.playerY, x, y) > armedHand[armedCardIndex].attackRange)
                {
                    AddLocalLog("사거리 밖이다");   // 카드는 고른 채로 두고 다른 적을 고르게 한다
                    return;
                }
                int cardIdx = armedCardIndex;
                armedCardIndex = -1;
                var res = dm.RoomPlayCard(cardIdx, re.enemy);
                Refresh();
                HandleCardResult(res);
                return;
            }
        }

        // 2. 4-adjacent move
        if (Math.Abs(x - dm.Rooms.playerX) + Math.Abs(y - dm.Rooms.playerY) == 1)
        {
            armedCardIndex = -1;
            isAutoWalking = false;
            var res = dm.RoomMove(x - dm.Rooms.playerX, y - dm.Rooms.playerY);
            HandleMoveResult(res);
            return;
        }

        // 3. Click on door cell
        foreach (var dir in RoomRules.AllDirs)
        {
            Vector2Int doorCell = RoomRules.DoorCell(dir);
            if (dm.Rooms.playerX == doorCell.x && dm.Rooms.playerY == doorCell.y && x == doorCell.x && y == doorCell.y)
            {
                if (room.doors[(int)dir])
                {
                    Vector2Int off = RoomRules.Offset(dir);
                    armedCardIndex = -1;
                    isAutoWalking = false;
                    var res = dm.RoomMove(off.x, off.y);
                    HandleMoveResult(res);
                    return;
                }
            }
        }

        // 4. Auto walk if not in combat and floor
        if (!dm.Turns.InCombat && room.IsFloor(x, y) && room.EnemyAt(x, y) == null)
        {
            var path = BfsPath(room, dm.Rooms.playerX, dm.Rooms.playerY, x, y, room.enemies);
            if (path != null && path.Count > 1)
            {
                armedCardIndex = -1;
                autoWalkPath.Clear();
                for (int p = 1; p < path.Count; p++) autoWalkPath.Add(path[p]);
                isAutoWalking = true;
                autoWalkTimer = 0f;
            }
        }
    }

    private List<(int x, int y)> BfsPath(RoomNode room, int sx, int sy, int tx, int ty, List<RoomEnemy> allEnemies)
    {
        var start = (x: sx, y: sy);
        var goal = (x: tx, y: ty);
        var queue = new Queue<(int x, int y)>();
        var parent = new Dictionary<(int x, int y), (int x, int y)>();
        queue.Enqueue(start);
        parent[start] = start;

        int[] ddx = { 0, 0, 1, -1 };
        int[] ddy = { 1, -1, 0, 0 };

        while (queue.Count > 0)
        {
            var cur = queue.Dequeue();
            if (cur == goal) break;

            for (int i = 0; i < 4; i++)
            {
                var next = (x: cur.x + ddx[i], y: cur.y + ddy[i]);
                if (!room.IsFloor(next.x, next.y)) continue;
                if (parent.ContainsKey(next)) continue;
                if (next != goal && allEnemies.Any(e => e.IsAlive && e.x == next.x && e.y == next.y)) continue;

                parent[next] = cur;
                queue.Enqueue(next);
            }
        }

        if (!parent.ContainsKey(goal)) return null;

        var path = new List<(int x, int y)>();
        for (var node = goal; node != start; node = parent[node]) path.Add(node);
        path.Add(start);
        path.Reverse();
        return path;
    }

    public void Refresh()
    {
        var dm = DungeonManager.Instance;
        if (dm == null || dm.Rooms == null || dm.Rooms.current == null || dm.Turns == null || dm.Player == null) return;

        RoomNode room = dm.Rooms.current;

        // 1. Cells
        bool roomChanged = room != cachedRoom;
        if (roomChanged)
        {
            cachedRoom = room;
            for (int x = 0; x < RoomRules.Width; x++)
            {
                for (int y = 0; y < RoomRules.Height; y++)
                {
                    lastCellTypes[x, y] = (RoomCell)(-1);
                }
            }
            // Trigger room entry fade
            fadeOverlay.gameObject.SetActive(true);
            fadeOverlayImage.color = Color.black;
            fadeTimer = 0.18f;
            fadeDuration = 0.18f;
        }

        // Range highlight clear
        foreach (var obj in rangeHighlightObjects) Destroy(obj);
        rangeHighlightObjects.Clear();

        Card armedCard = null;
        if (armedCardIndex != -1)
        {
            var armedHand = dm.Player.deck.GetHand();
            if (armedCardIndex < armedHand.Count) armedCard = armedHand[armedCardIndex];
            else armedCardIndex = -1;
        }

        for (int x = 0; x < RoomRules.Width; x++)
        {
            for (int y = 0; y < RoomRules.Height; y++)
            {
                RoomCell cellType = room.template != null ? room.template.cells[x, y] : RoomCell.Rock;
                if (roomChanged || cellType != lastCellTypes[x, y])
                {
                    lastCellTypes[x, y] = cellType;
                    ApplyCellArt(cellImages[x, y], room, x, y, cellType, dm.Rooms.Layer);
                }

                // Hover / Range highlight
                bool inRange = false;
                bool targetable = false;   // 사거리 안의 살아 있는 적: 클릭하면 공격
                if (armedCard != null)
                {
                    if (TurnSystem.Chebyshev(dm.Rooms.playerX, dm.Rooms.playerY, x, y) <= armedCard.attackRange && room.IsFloor(x, y))
                    {
                        inRange = true;
                        var occupant = room.EnemyAt(x, y);
                        targetable = occupant != null && occupant.IsAlive;
                    }
                }

                if (inRange)
                {
                    GameObject hl = new GameObject("RangeHighlight", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
                    hl.transform.SetParent(cellObjects[x, y].transform, false);
                    RectTransform hlr = hl.GetComponent<RectTransform>();
                    hlr.anchorMin = Vector2.zero;
                    hlr.anchorMax = Vector2.one;
                    hlr.offsetMin = Vector2.zero;
                    hlr.offsetMax = Vector2.zero;
                    Image hli = hl.GetComponent<Image>();
                    hli.color = targetable ? new Color(1f, 0.25f, 0.2f, 0.45f) : new Color(1f, 0.83f, 0.3f, 0.18f);
                    hli.raycastTarget = false;
                    rangeHighlightObjects.Add(hl);
                }
            }
        }

        // 2. Door covers
        for (int i = 0; i < 4; i++)
        {
            Dir d = (Dir)i;
            bool hasDoor = room.doors[i];
            if (!hasDoor)
            {
                doorCovers[i].gameObject.SetActive(true);
                doorImages[i].color = new Color(0.17f, 0.15f, 0.19f);
                doorTexts[i].text = "";
            }
            else if (TurnRules.LockDoorsWhileEnemies && dm.Turns.InCombat)
            {
                doorCovers[i].gameObject.SetActive(true);
                doorImages[i].color = new Color(0.35f, 0.12f, 0.12f, 0.6f);
                doorTexts[i].text = "잠김";
            }
            else
            {
                doorCovers[i].gameObject.SetActive(false);
            }
        }

        // 3. Markers
        foreach (var am in activeItemMarkers) Destroy(am);
        activeItemMarkers.Clear();

        foreach (var ip in room.items)
        {
            GameObject im = new GameObject("ItemMarker", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
            im.transform.SetParent(markersContainer, false);
            RectTransform imRt = im.GetComponent<RectTransform>();
            imRt.sizeDelta = new Vector2(36, 36);
            imRt.anchoredPosition = new Vector2(180 + ip.x * 120 + 60, -(216 + ip.y * 120 + 60));
            Image imImg = im.GetComponent<Image>();
            ApplyLootMarker(imImg);
            imImg.raycastTarget = false;
            activeItemMarkers.Add(im);
        }

        if (!room.cleared && (room.kind == RoomKind.Rest || room.kind == RoomKind.Shop || room.kind == RoomKind.Shrine))
        {
            roomEventMarker.SetActive(true);
            ApplyEventMarker(room.kind);
        }
        else
        {
            roomEventMarker.SetActive(false);
        }

        // 4. Entities: Hero
        Vector2 targetHeroPos = new Vector2(180 + dm.Rooms.playerX * 120 + 60, -(216 + (dm.Rooms.playerY + 1) * 120));
        if (roomChanged)
        {
            heroWorldPos = targetHeroPos;
            heroTransform.anchoredPosition = heroWorldPos;
        }
        heroTargetPos = targetHeroPos;
        if (roomChanged) lastHeroHp = dm.Player.currentHp;   // 그 밖에는 Update가 차이를 보고 -N/+N을 띄운 뒤 맞춘다
        lastPlayerBlock = dm.Player.block;
        UpdateHeroHpBar(dm);

        // Entities: Enemies
        var activeEnemies = room.enemies.Where(e => e.IsAlive).ToList();
        var toRemove = new List<RoomEnemy>();
        foreach (var kv in enemyViews)
        {
            if (!activeEnemies.Contains(kv.Key) || !kv.Key.IsAlive)
            {
                toRemove.Add(kv.Key);
            }
        }
        foreach (var rem in toRemove)
        {
            EntityView dead = enemyViews[rem];
            if (!roomChanged && dead.lastHp > 0)   // 마지막 일격의 피해 숫자는 그림을 지우기 전에 띄운다
                SpawnFloatingNumber(dead.worldPos + new Vector2(0, 50), $"-{dead.lastHp}", new Color(0.9f, 0.2f, 0.2f));
            Destroy(dead.root);
            enemyViews.Remove(rem);
        }

        foreach (var re in activeEnemies)
        {
            EntityView ev;
            if (!enemyViews.TryGetValue(re, out ev))
            {
                ev = CreateEntityView();
                enemyViews[re] = ev;
                ev.boundEnemy = re;
                ev.lastHp = re.enemy.currentHp;
                ev.isBossOrElite = re.enemy.isBoss || re.enemy.isElite;
                ApplyEnemyLook(ev, re);
                Vector2 pos = new Vector2(180 + re.x * 120 + 60, -(216 + (re.y + 1) * 120));
                ev.worldPos = pos;
                ev.targetPos = pos;
                ev.rect.anchoredPosition = pos;
            }

            Vector2 newTargetPos = new Vector2(180 + re.x * 120 + 60, -(216 + (re.y + 1) * 120));
            if (roomChanged)
            {
                ev.worldPos = newTargetPos;
                ev.rect.anchoredPosition = newTargetPos;
            }
            ev.targetPos = newTargetPos;

            // Update badge & hp bar
            var action = re.enemy.PeekNextAction();
            string intentStr = action.intent switch
            {
                EnemyIntent.Attack => $"공격 {action.value}",
                EnemyIntent.Defend => $"방어 {action.value}",
                EnemyIntent.Buff => "강화",
                EnemyIntent.Poison => $"독 {action.value}",
                EnemyIntent.Burn => $"화상 {action.value}",
                _ => ""
            };
            if (re.ticksUntilAction == 1)
            {
                ev.badgeText.text = intentStr + " !";
                ev.badgeText.color = new Color(1f, 0.83f, 0.3f);
            }
            else
            {
                ev.badgeText.text = intentStr;
                ev.badgeText.color = new Color(0.79f, 0.76f, 0.82f);
            }

            float hpRatio = (float)re.enemy.currentHp / re.enemy.maxHp;
            ev.hpFillRect.anchorMax = new Vector2(Mathf.Clamp01(hpRatio), 1f);
            string hpStr = $"{re.enemy.currentHp}/{re.enemy.maxHp}";
            if (re.enemy.block > 0) hpStr += $" 방어 {re.enemy.block}";
            ev.hpText.text = hpStr;
        }

        // 6. HUD
        var p = dm.Player;
        string hudStr = $"{p.characterName}  HP {p.currentHp}/{p.maxHp}";
        if (p.block > 0) hudStr += $"  방어 {p.block}";
        hudStr += $"  에너지 {p.currentCost}/{p.maxCost}  배고픔 {p.hunger}/{p.maxHunger}  골드 {p.gold}  {dm.CurrentLayer}층  턴 {dm.Turns.TurnCount}";
        if (p.poisonStack > 0) hudStr += $"  독 {p.poisonStack}";
        if (p.burnStack > 0) hudStr += $"  화상 {p.burnStack}";
        if (p.strengthStack > 0) hudStr += $"  힘 {p.strengthStack}";
        hudMainText.text = hudStr;

        if (dm.Turns.InCombat) hudCombatText.text = "전투 중 - 문이 잠겼다";
        else hudCombatText.text = "";

        // Minimap update
        var grid = dm.Rooms.grid;
        for (int mx = 0; mx < 7; mx++)
        {
            for (int my = 0; my < 7; my++)
            {
                RoomNode rn = grid[mx, my];
                Image mmImg = minimapImages[mx, my];
                if (rn == null)
                {
                    mmImg.gameObject.SetActive(false);
                    continue;
                }

                bool visited = rn.visited;
                bool isNeighbor = false;
                foreach (var dir in RoomRules.AllDirs)
                {
                    var n = dm.Rooms.Neighbor(rn, dir);
                    if (n != null && n.visited) { isNeighbor = true; break; }
                }

                if (!visited && !isNeighbor)
                {
                    mmImg.gameObject.SetActive(false);
                    continue;
                }

                mmImg.gameObject.SetActive(true);
                if (rn == room)
                {
                    mmImg.color = Color.white;
                }
                else if (!visited)
                {
                    mmImg.color = new Color(0.23f, 0.20f, 0.25f);
                }
                else
                {
                    Color baseCol = rn.kind switch
                    {
                        RoomKind.Boss => ColorBoss,
                        RoomKind.Shop => ColorShop,
                        RoomKind.Rest => ColorRest,
                        RoomKind.Shrine => ColorShrine,
                        _ => rn.HasLivingEnemies ? new Color(0.63f, 0.25f, 0.25f) : new Color(0.54f, 0.52f, 0.58f)
                    };
                    mmImg.color = baseCol;
                }
            }
        }

        // 7. Hand cards
        var hand = p.deck.GetHand();
        string handKey = string.Join(",", hand.Select(c => c.id + c.damage));
        if (handKey != lastHandKey)
        {
            lastHandKey = handKey;
            foreach (var hcv in handCardViews) Destroy(hcv.root);
            handCardViews.Clear();

            for (int i = 0; i < hand.Count; i++)
            {
                var card = hand[i];
                GameObject cObj = new GameObject($"Card_{i}", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image), typeof(Button), typeof(Outline));
                cObj.transform.SetParent(handContainer, false);
                RectTransform crt = cObj.GetComponent<RectTransform>();
                crt.anchorMin = new Vector2(0.5f, 0);
                crt.anchorMax = new Vector2(0.5f, 0);
                crt.pivot = new Vector2(0.5f, 0);
                // 180 px apart, centered on 960
                float posX = (i - (hand.Count - 1) / 2.0f) * 180f;
                crt.anchoredPosition = new Vector2(posX, 0);
                crt.sizeDelta = new Vector2(170, 240);

                Image bgImg = cObj.GetComponent<Image>();
                bgImg.color = card.cardType switch
                {
                    CardType.Attack => new Color(0.48f, 0.18f, 0.18f),
                    CardType.Defense => new Color(0.18f, 0.29f, 0.48f),
                    _ => new Color(0.24f, 0.42f, 0.24f)
                };

                Button btn = cObj.GetComponent<Button>();
                btn.transition = Selectable.Transition.None;
                int capturedIndex = i;
                btn.onClick.AddListener(() => OnCardClicked(capturedIndex));

                Outline outline = cObj.GetComponent<Outline>();
                outline.effectColor = new Color(1f, 0.83f, 0.3f);
                outline.effectDistance = new Vector2(4, 4);
                outline.enabled = false;

                // Card inner elements
                GameObject costObj = new GameObject("Cost", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
                costObj.transform.SetParent(cObj.transform, false);
                RectTransform costRt = costObj.GetComponent<RectTransform>();
                costRt.anchorMin = new Vector2(0, 1);
                costRt.anchorMax = new Vector2(0, 1);
                costRt.pivot = new Vector2(0, 1);
                costRt.anchoredPosition = new Vector2(4, -4);
                costRt.sizeDelta = new Vector2(40, 40);
                costObj.GetComponent<Image>().color = new Color(0.1f, 0.09f, 0.12f);
                // Image와 글자는 한 오브젝트에 같이 못 붙는다 (Graphic 하나만 허용): 글자는 자식으로
                GameObject costTxtObj = new GameObject("Text", typeof(RectTransform), typeof(TextMeshProUGUI));
                costTxtObj.transform.SetParent(costObj.transform, false);
                RectTransform costTxtRt = costTxtObj.GetComponent<RectTransform>();
                costTxtRt.anchorMin = Vector2.zero;
                costTxtRt.anchorMax = Vector2.one;
                costTxtRt.offsetMin = Vector2.zero;
                costTxtRt.offsetMax = Vector2.zero;
                TextMeshProUGUI costTxt = costTxtObj.GetComponent<TextMeshProUGUI>();
                costTxt.text = card.cost.ToString();
                costTxt.fontSize = 26;
                costTxt.fontStyle = FontStyles.Bold;
                costTxt.alignment = TextAlignmentOptions.Center;
                costTxt.color = Color.white;

                GameObject hkObj = new GameObject("Hotkey", typeof(RectTransform), typeof(TextMeshProUGUI));
                hkObj.transform.SetParent(cObj.transform, false);
                RectTransform hkRt = hkObj.GetComponent<RectTransform>();
                hkRt.anchorMin = new Vector2(1, 1);
                hkRt.anchorMax = new Vector2(1, 1);
                hkRt.pivot = new Vector2(1, 1);
                hkRt.anchoredPosition = new Vector2(-4, -4);
                hkRt.sizeDelta = new Vector2(30, 30);
                TextMeshProUGUI hkTxt = hkObj.GetComponent<TextMeshProUGUI>();
                hkTxt.text = (i < 9) ? (i + 1).ToString() : "";
                hkTxt.fontSize = 18;
                hkTxt.alignment = TextAlignmentOptions.TopRight;
                hkTxt.color = new Color(0.79f, 0.76f, 0.82f);

                GameObject nameObj = new GameObject("Name", typeof(RectTransform), typeof(TextMeshProUGUI));
                nameObj.transform.SetParent(cObj.transform, false);
                RectTransform nameRt = nameObj.GetComponent<RectTransform>();
                nameRt.anchorMin = new Vector2(0, 1);
                nameRt.anchorMax = new Vector2(1, 1);
                nameRt.pivot = new Vector2(0.5f, 1);
                nameRt.anchoredPosition = new Vector2(0, -46);
                nameRt.sizeDelta = new Vector2(-12, 30);
                TextMeshProUGUI nameTxt = nameObj.GetComponent<TextMeshProUGUI>();
                nameTxt.text = card.cardName;
                nameTxt.fontSize = 22;
                nameTxt.fontStyle = FontStyles.Bold;
                nameTxt.alignment = TextAlignmentOptions.Center;
                nameTxt.color = Color.white;

                GameObject descObj = new GameObject("Desc", typeof(RectTransform), typeof(TextMeshProUGUI));
                descObj.transform.SetParent(cObj.transform, false);
                RectTransform descRt = descObj.GetComponent<RectTransform>();
                descRt.anchorMin = new Vector2(0, 0);
                descRt.anchorMax = new Vector2(1, 1);
                descRt.offsetMin = new Vector2(8, 8);
                descRt.offsetMax = new Vector2(-8, -80);
                TextMeshProUGUI descTxt = descObj.GetComponent<TextMeshProUGUI>();
                descTxt.text = card.description;
                descTxt.fontSize = 17;
                descTxt.enableAutoSizing = true;
                descTxt.fontSizeMin = 12;
                descTxt.fontSizeMax = 17;
                descTxt.alignment = TextAlignmentOptions.TopLeft;
                descTxt.color = Color.white;

                handCardViews.Add(new HandCardView
                {
                    root = cObj,
                    rect = crt,
                    bgImage = bgImg,
                    costText = costTxt,
                    hotkeyText = hkTxt,
                    nameText = nameTxt,
                    descText = descTxt,
                    outline = outline,
                    button = btn,
                    index = i
                });
            }
        }

        // Update card hover / alpha / outline positions
        Vector2 mousePos = Input.mousePosition;
        for (int i = 0; i < handCardViews.Count; i++)
        {
            var hcv = handCardViews[i];
            var card = hand[i];
            bool notEnough = card.cost > p.currentCost;
            Color baseCol = card.cardType switch
            {
                CardType.Attack => new Color(0.48f, 0.18f, 0.18f),
                CardType.Defense => new Color(0.18f, 0.29f, 0.48f),
                _ => new Color(0.24f, 0.42f, 0.24f)
            };
            if (notEnough) baseCol.a = 0.45f;
            hcv.bgImage.color = baseCol;

        }
        UpdateCardLift();

        // Deck info
        deckCountText.text = $"덱 {p.deck.DrawCount}  버림 {p.deck.DiscardCount}";

        // Food buttons update
        var allFood = p.inventory.GetAll();
        for (int i = 0; i < 6; i++)
        {
            if (i < allFood.Count)
            {
                var food = allFood[i];
                foodButtonRoots[i].gameObject.SetActive(true);
                var fData = FoodDatabase.Get(food.id);
                string fName = fData?.displayName ?? food.id;
                foodButtonTexts[i].text = $"{fName} x{food.count}";
            }
            else
            {
                foodButtonRoots[i].gameObject.SetActive(false);
            }
        }

        RefreshExplore(dm);   // 현재 위치 점·F 안내·비밀방 (RoomUI.Explore.cs)
    }

    // 카드 높이: 평소엔 윗부분 80px(비용·이름)만 보이고, 마우스가 그 카드 자리(아래 250px) 안이면 다 보이고, 고른 카드는 더 높이.
    // 올라간 카드 밖으로 마우스가 빠져 깜빡이지 않게, 판정은 카드 자리(가로 170px × 아래 250px)로 한다.
    // 쉬는 손패는 방의 영웅·적보다 뒤에 둬서 맨 아랫줄을 가리지 않고, 카드를 보거나 고를 때만 맨 앞으로 낸다.
    private const float CardRestY = -160f, CardHoverY = 10f, CardArmedY = -90f;   // 고른 카드는 조금만 올려서 아래 두 줄의 적을 가리지 않게 (클릭해야 하므로)
    private bool handInFront = true;

    private void UpdateCardLift()
    {
        if (handContainer == null) return;
        bool inside = RectTransformUtility.ScreenPointToLocalPointInRectangle(handContainer, Input.mousePosition, null, out Vector2 local);
        bool anyRaised = false;
        for (int i = 0; i < handCardViews.Count; i++)
        {
            var hcv = handCardViews[i];
            if (hcv == null || hcv.rect == null) continue;
            float x = hcv.rect.anchoredPosition.x;
            bool isArmed = armedCardIndex == i;
            bool isHovered = inside && Mathf.Abs(local.x - x) <= 85f && local.y >= 0f && local.y <= 250f;
            float y = isArmed ? CardArmedY : isHovered ? CardHoverY : CardRestY;
            hcv.rect.anchoredPosition = new Vector2(x, y);
            if (hcv.outline != null) hcv.outline.enabled = isArmed;
            if (isHovered || isArmed) { hcv.rect.SetAsLastSibling(); anyRaised = true; }
        }

        if (anyRaised != handInFront && entitiesContainer != null && fadeOverlay != null)
        {
            handInFront = anyRaised;
            if (anyRaised) handContainer.SetSiblingIndex(fadeOverlay.GetSiblingIndex() - 1);      // 뒤에서 앞으로: 빠진 자리만큼 -1 → 페이드 바로 아래
            else           handContainer.SetSiblingIndex(entitiesContainer.GetSiblingIndex());    // 영웅·적 바로 뒤
        }
    }

    // 칸 그림: 바닥은 투명(배경 그림이 보임), 바위·구덩이는 RoomTileArt의 픽셀 그림
    private static void ApplyCellArt(Image img, RoomNode room, int x, int y, RoomCell cell, int layer)
    {
        if (cell == RoomCell.Floor)
        {
            img.sprite = null;
            img.color = ColorFloor;
            return;
        }
        img.color = Color.white;
        if (cell == RoomCell.Rock)
        {
            img.sprite = RoomTileArt.Rock(layer, x * 7 + y * 13 + room.gx * 3 + room.gy * 5);
            return;
        }
        bool Pit(int px, int py) => room.InBounds(px, py) && room.template != null && room.template.cells[px, py] == RoomCell.Pit;
        int mask = (Pit(x, y - 1) ? 1 : 0) | (Pit(x, y + 1) ? 2 : 0) | (Pit(x - 1, y) ? 4 : 0) | (Pit(x + 1, y) ? 8 : 0);   // y = 0 이 위
        img.sprite = RoomTileArt.Pit(layer, mask);
    }

    private EntityView CreateEntityView()
    {
        GameObject root = new GameObject("EntityView", typeof(RectTransform), typeof(CanvasRenderer));
        root.transform.SetParent(entitiesContainer, false);
        RectTransform rt = root.GetComponent<RectTransform>();
        rt.pivot = new Vector2(0.5f, 0f);
        rt.sizeDelta = new Vector2(110, 110);

        GameObject imgObj = new GameObject("Sprite", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
        imgObj.transform.SetParent(root.transform, false);
        RectTransform imgRt = imgObj.GetComponent<RectTransform>();
        imgRt.anchorMin = Vector2.zero;
        imgRt.anchorMax = Vector2.one;
        imgRt.offsetMin = Vector2.zero;
        imgRt.offsetMax = Vector2.zero;
        Image img = imgObj.GetComponent<Image>();
        img.preserveAspect = true;
        img.raycastTarget = false;   // 적 그림이 클릭을 먹으면 그 밑 칸 버튼(대상 선택)에 안 닿는다

        // Badge
        GameObject badgeBg = new GameObject("BadgeBg", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
        badgeBg.transform.SetParent(root.transform, false);
        RectTransform bBgRt = badgeBg.GetComponent<RectTransform>();
        bBgRt.anchorMin = new Vector2(0.5f, 1);
        bBgRt.anchorMax = new Vector2(0.5f, 1);
        bBgRt.pivot = new Vector2(0.5f, 0);
        bBgRt.anchoredPosition = new Vector2(0, 15);
        bBgRt.sizeDelta = new Vector2(120, 28);
        Image bBgImg = badgeBg.GetComponent<Image>();
        bBgImg.color = new Color(0.11f, 0.09f, 0.13f, 0.85f);
        bBgImg.raycastTarget = false;

        GameObject bTxtObj = new GameObject("BadgeText", typeof(RectTransform), typeof(TextMeshProUGUI));
        bTxtObj.transform.SetParent(badgeBg.transform, false);
        RectTransform bTxtRt = bTxtObj.GetComponent<RectTransform>();
        bTxtRt.anchorMin = Vector2.zero;
        bTxtRt.anchorMax = Vector2.one;
        bTxtRt.offsetMin = Vector2.zero;
        bTxtRt.offsetMax = Vector2.zero;
        TextMeshProUGUI bTxt = bTxtObj.GetComponent<TextMeshProUGUI>();
        bTxt.fontSize = 22;
        bTxt.alignment = TextAlignmentOptions.Center;
        bTxt.color = new Color(0.79f, 0.76f, 0.82f);
        bTxt.raycastTarget = false;

        // HP bar under enemy
        GameObject hpRoot = new GameObject("HpBar", typeof(RectTransform));
        hpRoot.transform.SetParent(root.transform, false);
        RectTransform hpRootRt = hpRoot.GetComponent<RectTransform>();
        hpRootRt.anchorMin = new Vector2(0.5f, 0);
        hpRootRt.anchorMax = new Vector2(0.5f, 0);
        hpRootRt.pivot = new Vector2(0.5f, 1);
        hpRootRt.anchoredPosition = new Vector2(0, -2);
        hpRootRt.sizeDelta = new Vector2(100, 10);

        GameObject hpBgObj = new GameObject("Bg", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
        hpBgObj.transform.SetParent(hpRoot.transform, false);
        RectTransform hpBgRt = hpBgObj.GetComponent<RectTransform>();
        hpBgRt.anchorMin = Vector2.zero;
        hpBgRt.anchorMax = Vector2.one;
        hpBgRt.offsetMin = Vector2.zero;
        hpBgRt.offsetMax = Vector2.zero;
        hpBgObj.GetComponent<Image>().color = new Color(0.16f, 0.16f, 0.16f);
        hpBgObj.GetComponent<Image>().raycastTarget = false;

        GameObject hpFillObj = new GameObject("Fill", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
        hpFillObj.transform.SetParent(hpRoot.transform, false);
        RectTransform hpFillRt = hpFillObj.GetComponent<RectTransform>();
        hpFillRt.anchorMin = Vector2.zero;
        hpFillRt.anchorMax = new Vector2(1, 1);
        hpFillRt.offsetMin = Vector2.zero;
        hpFillRt.offsetMax = Vector2.zero;
        hpFillObj.GetComponent<Image>().color = new Color(0.75f, 0.22f, 0.17f);
        hpFillObj.GetComponent<Image>().raycastTarget = false;

        GameObject hpTxtObj = new GameObject("HpText", typeof(RectTransform), typeof(TextMeshProUGUI));
        hpTxtObj.transform.SetParent(root.transform, false);
        RectTransform hpTxtRt = hpTxtObj.GetComponent<RectTransform>();
        hpTxtRt.anchorMin = new Vector2(0.5f, 0);
        hpTxtRt.anchorMax = new Vector2(0.5f, 0);
        hpTxtRt.pivot = new Vector2(0.5f, 1);
        hpTxtRt.anchoredPosition = new Vector2(0, -14);
        hpTxtRt.sizeDelta = new Vector2(140, 20);
        TextMeshProUGUI hpTxt = hpTxtObj.GetComponent<TextMeshProUGUI>();
        hpTxt.fontSize = 18;
        hpTxt.alignment = TextAlignmentOptions.Center;
        hpTxt.color = Color.white;
        hpTxt.raycastTarget = false;

        return new EntityView
        {
            root = root,
            rect = rt,
            image = img,
            badgeText = bTxt,
            badgeBg = badgeBg,
            hpText = hpTxt,
            hpFillRect = hpFillRt,
            hpRoot = hpRoot
        };
    }

    private void OnFoodButtonClicked(int i)
    {
        var dm = DungeonManager.Instance;
        if (dm == null) return;
        var allFood = dm.Player.inventory.GetAll();
        if (i < allFood.Count)
        {
            dm.UseFoodItem(allFood[i].id);
            Refresh();
        }
    }

    private void SpawnFloatingNumber(Vector2 pos, string text, Color color)
    {
        GameObject go = new GameObject("FloatingNumber", typeof(RectTransform), typeof(CanvasRenderer), typeof(TextMeshProUGUI));
        go.transform.SetParent(panelRect, false);
        RectTransform rt = go.GetComponent<RectTransform>();
        rt.anchorMin = new Vector2(0, 1);
        rt.anchorMax = new Vector2(0, 1);
        rt.pivot = new Vector2(0.5f, 0.5f);
        rt.anchoredPosition = pos;
        rt.sizeDelta = new Vector2(100, 40);

        TextMeshProUGUI tmp = go.GetComponent<TextMeshProUGUI>();
        tmp.text = text;
        tmp.fontSize = 30;
        tmp.fontStyle = FontStyles.Bold;
        tmp.alignment = TextAlignmentOptions.Center;
        tmp.color = color;
        tmp.raycastTarget = false;

        floatingNumbers.Add(new FloatingNumber
        {
            root = go,
            text = tmp,
            elapsed = 0f,
            duration = 0.6f,
            startPos = pos
        });
    }

    // 적 모습: SpriteBook 그림, 없으면 종류별 색 사각형 + 이름 첫 글자 (96×96)
    private void ApplyEnemyLook(EntityView ev, RoomEnemy re)
    {
        Sprite spr = SpriteBook.First(re.enemyId);
        if (ev.letterText == null)
        {
            var go = new GameObject("Letter", typeof(RectTransform), typeof(TextMeshProUGUI));
            go.transform.SetParent(ev.image.transform, false);
            var lrt = go.GetComponent<RectTransform>();
            lrt.anchorMin = Vector2.zero;
            lrt.anchorMax = Vector2.one;
            lrt.offsetMin = Vector2.zero;
            lrt.offsetMax = Vector2.zero;
            ev.letterText = go.GetComponent<TextMeshProUGUI>();
            ev.letterText.fontSize = 48;
            ev.letterText.alignment = TextAlignmentOptions.Center;
            ev.letterText.color = Color.white;
            ev.letterText.raycastTarget = false;
        }

        var irt = ev.image.rectTransform;
        if (spr != null)
        {
            ev.image.sprite = spr;
            ev.image.color = Color.white;
            irt.offsetMin = Vector2.zero;
            irt.offsetMax = Vector2.zero;
            ev.letterText.text = "";
        }
        else
        {
            ev.image.sprite = null;
            ev.image.color = re.enemy.isBoss ? new Color(0.62f, 0.17f, 0.17f)
                           : re.enemy.isElite ? new Color(0.42f, 0.25f, 0.63f)
                           : new Color(0.48f, 0.35f, 0.23f);
            irt.offsetMin = new Vector2(7, 0);     // 110 상자 안 96×96, 바닥 맞춤
            irt.offsetMax = new Vector2(-7, -14);
            string name = re.enemy.characterName;
            ev.letterText.text = string.IsNullOrEmpty(name) ? "?" : name.Substring(0, 1);
        }
        flashBaseColors[ev.image] = ev.image.color;
    }

    // 피격 깜빡임: 잠깐 flashColor로 칠했다가 원래 색으로 되돌린다
    private readonly Dictionary<Image, Color> flashBaseColors = new Dictionary<Image, Color>();

    private void FlashImageColor(Image img, Color flashColor, float duration)
    {
        if (img == null || !isActiveAndEnabled) return;
        if (!flashBaseColors.ContainsKey(img)) flashBaseColors[img] = img.color;
        StartCoroutine(FlashRoutine(img, flashColor, duration));
    }

    private System.Collections.IEnumerator FlashRoutine(Image img, Color flashColor, float duration)
    {
        img.color = flashColor;
        yield return new WaitForSeconds(duration);
        if (img != null && flashBaseColors.TryGetValue(img, out Color baseColor)) img.color = baseColor;
    }
}
