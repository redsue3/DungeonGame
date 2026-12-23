using UnityEngine;
using UnityEngine.UI;
using TMPro;

// 게임을 켜면(그리고 Esc 메뉴의 타이틀로) 먼저 나오는 타이틀 화면 - 배경 영상 title(황금 곳간의 문) 위에 로고와 메뉴.
// 씬(SceneSetup)을 다시 만들지 않아도 되도록 씬이 열릴 때마다 코드로 만들어진다 (BackgroundVideo와 같은 방식).
// 열려 있는 동안 캐릭터 선택 패널은 숨기고, BackgroundVideo는 IsOpen을 보고 title 영상을 튼다.
public class TitleScreen : MonoBehaviour
{
    public static bool IsOpen { get; private set; }

    private static readonly Color Gold     = new Color(1f, 0.82f, 0.38f);
    private static readonly Color TextDim  = new Color(0.85f, 0.85f, 0.90f, 0.75f);
    private static readonly Color BtnGold  = new Color(0.62f, 0.45f, 0.16f, 0.92f);
    private static readonly Color BtnGray  = new Color(0.22f, 0.22f, 0.30f, 0.88f);
    private static readonly Color BtnRed   = new Color(0.55f, 0.22f, 0.22f, 0.88f);

    private GameObject root;

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    private static void HookSceneLoaded()
    {
        UnityEngine.SceneManagement.SceneManager.sceneLoaded -= OnSceneLoaded;
        UnityEngine.SceneManagement.SceneManager.sceneLoaded += OnSceneLoaded;
        AutoCreate();
    }

    private static void OnSceneLoaded(UnityEngine.SceneManagement.Scene scene, UnityEngine.SceneManagement.LoadSceneMode mode) => AutoCreate();

    private static void AutoCreate()
    {
        if (FindAnyObjectByType<TitleScreen>() != null) return;
        // 런이 이미 진행 중이면(테스트에서 바로 방으로 들어간 경우 등) 띄우지 않는다
        if (DungeonManager.Instance != null && DungeonManager.Instance.CurrentState != GameState.CharacterSelect) return;
        IsOpen = true;   // BackgroundVideo.Start가 첫 영상을 고르기 전에 켜 둔다
        new GameObject("TitleScreen").AddComponent<TitleScreen>();
    }

    void Awake() => BuildUI();

    void Update()
    {
        // 런이 다른 길로 시작됐으면(자동 점검이 StartRun을 바로 부르는 경우 등) 타이틀은 그냥 닫는다
        if (DungeonManager.Instance != null && DungeonManager.Instance.CurrentState != GameState.CharacterSelect)
        {
            Close();
            return;
        }

        // 씬에서 켜진 채 시작하는 캐릭터 선택 패널이 타이틀 위로 올라오지 않게
        GameObject panel = SelectPanel;
        if (panel != null && panel.activeSelf) panel.SetActive(false);

        if (!PauseMenu.IsOpen && (Input.GetKeyDown(KeyCode.Return) || Input.GetKeyDown(KeyCode.KeypadEnter)))
            OnNewGame();
    }

    void OnDestroy() => IsOpen = false;

    private static GameObject SelectPanel => UIManager.Instance != null ? UIManager.Instance.characterSelectPanel : null;

    private void Close()
    {
        IsOpen = false;
        Destroy(gameObject);
    }

    private void OnNewGame()
    {
        Close();
        GameObject panel = SelectPanel;
        if (panel != null) panel.SetActive(true);
        BackgroundVideo.Show(GameState.CharacterSelect, panel);
    }

    private void OnContinue()
    {
        Close();
        if (DungeonManager.Instance == null || !DungeonManager.Instance.LoadRun())
            OnNewGame();
    }

    private void OnQuit()
    {
#if UNITY_EDITOR
        UnityEditor.EditorApplication.isPlaying = false;
#else
        Application.Quit();
#endif
    }

    // ─────────────────────────────────────────
    // 화면 구성: 로고는 위 가운데(영상의 밤하늘), 메뉴는 아래 가운데(계단 앞) - title/DECISIONS.md
    // ─────────────────────────────────────────
    private void BuildUI()
    {
        root = new GameObject("TitleCanvas");
        root.transform.SetParent(transform, false);
        var canvas = root.AddComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        canvas.sortingOrder = 50;   // 게임 Canvas 위, Esc 메뉴(100) 아래
        var scaler = root.AddComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        scaler.referenceResolution = new Vector2(1920, 1080);
        root.AddComponent<GraphicRaycaster>();

        TextMeshProUGUI logo = NewText(root.transform, "Logo", GameVersion.GameTitle, 132, Gold, new Vector2(0.5f, 0.80f), new Vector2(1400, 180));
        logo.fontStyle = FontStyles.Bold;
        logo.outlineWidth = 0.18f;
        logo.outlineColor = new Color32(40, 22, 8, 255);
        NewText(root.transform, "Subtitle", GameVersion.GameSubtitle, 36, TextDim, new Vector2(0.5f, 0.69f), new Vector2(1000, 60));

        var menu = new GameObject("Menu", typeof(RectTransform));
        menu.transform.SetParent(root.transform, false);
        var mrt = (RectTransform)menu.transform;
        mrt.anchorMin = mrt.anchorMax = new Vector2(0.5f, 0.24f);
        mrt.sizeDelta = new Vector2(440, 300);
        var layout = menu.AddComponent<VerticalLayoutGroup>();
        layout.spacing = 16;
        layout.childAlignment = TextAnchor.MiddleCenter;
        layout.childControlWidth = layout.childControlHeight = true;
        layout.childForceExpandWidth = true;
        layout.childForceExpandHeight = false;

        AddButton(menu.transform, "NewGame", "새 게임 (Enter)", BtnGold, OnNewGame);
        if (SaveSystem.HasSave()) AddButton(menu.transform, "Continue", "이어하기", BtnGray, OnContinue);
        AddButton(menu.transform, "Quit", "게임 종료", BtnRed, OnQuit);

        TextMeshProUGUI version = NewText(root.transform, "Version", GameVersion.Label, 22, TextDim, new Vector2(1f, 0f), new Vector2(600, 40));
        version.alignment = TextAlignmentOptions.BottomRight;
        version.rectTransform.pivot = new Vector2(1f, 0f);
        version.rectTransform.anchoredPosition = new Vector2(-24f, 16f);
    }

    private static TextMeshProUGUI NewText(Transform parent, string name, string text, float size, Color color, Vector2 anchor, Vector2 box)
    {
        var go = new GameObject(name, typeof(RectTransform));
        go.transform.SetParent(parent, false);
        var rt = (RectTransform)go.transform;
        rt.anchorMin = rt.anchorMax = anchor;
        rt.sizeDelta = box;
        var tmp = go.AddComponent<TextMeshProUGUI>();
        tmp.text = text;
        tmp.fontSize = size;
        tmp.color = color;
        tmp.alignment = TextAlignmentOptions.Center;
        tmp.raycastTarget = false;
        return tmp;
    }

    private static void AddButton(Transform parent, string name, string label, Color color, UnityEngine.Events.UnityAction onClick)
    {
        var go = new GameObject(name, typeof(RectTransform));
        go.transform.SetParent(parent, false);
        var img = go.AddComponent<Image>();
        img.color = color;
        go.AddComponent<LayoutElement>().preferredHeight = 76;
        var btn = go.AddComponent<Button>();
        btn.targetGraphic = img;
        var colors = btn.colors;
        colors.highlightedColor = Color.Lerp(color, Color.white, 0.25f);
        colors.pressedColor     = Color.Lerp(color, Color.black, 0.2f);
        btn.colors = colors;
        btn.onClick.AddListener(onClick);

        var labelGo = new GameObject("Label", typeof(RectTransform));
        labelGo.transform.SetParent(go.transform, false);
        var tmp = labelGo.AddComponent<TextMeshProUGUI>();
        tmp.text = label;
        tmp.fontSize = 30;
        tmp.color = Color.white;
        tmp.alignment = TextAlignmentOptions.Center;
        tmp.raycastTarget = false;
        var rt = tmp.rectTransform;
        rt.anchorMin = Vector2.zero;
        rt.anchorMax = Vector2.one;
        rt.offsetMin = rt.offsetMax = Vector2.zero;
    }
}
