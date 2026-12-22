using UnityEngine;
using UnityEngine.UI;
using UnityEngine.SceneManagement;
using TMPro;

// Esc 일시정지 메뉴 - 계속하기 / 전체화면 전환 / 타이틀로 / 게임 종료.
// 씬(SceneSetup)을 다시 만들지 않아도 되도록 게임이 시작될 때 코드로 스스로 만들어지고, 씬을 다시 불러와도 남아 있다.
// 열려 있는 동안 Time.timeScale = 0 으로 연출을 멈추고, 방 화면의 키 입력은 IsOpen을 보고 무시한다.
// 방 화면이 Esc를 다른 일(창 닫기·카드 선택 취소)에 쓴 프레임에는 열리지 않는다 (LateUpdate에서 확인).
public class PauseMenu : MonoBehaviour
{
    public static bool IsOpen { get; private set; }

    // 다른 화면이 이번 프레임의 Esc를 이미 썼으면 그 화면에서 부른다
    public static void ConsumeEscape() => escConsumedFrame = Time.frameCount;
    private static int escConsumedFrame = -1;

    private static readonly Color Dim      = new Color(0f, 0f, 0f, 0.7f);
    private static readonly Color PanelBg  = new Color(0.08f, 0.08f, 0.11f);
    private static readonly Color BtnBlue  = new Color(0.25f, 0.45f, 0.80f);
    private static readonly Color BtnGray  = new Color(0.35f, 0.35f, 0.42f);
    private static readonly Color BtnRed   = new Color(0.75f, 0.30f, 0.30f);
    private static readonly Color TextDim  = new Color(0.75f, 0.75f, 0.80f);

    private GameObject      root;
    private Button          titleBtn;
    private TextMeshProUGUI fullscreenLabel;
    private TextMeshProUGUI noteText;

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
    private static void CreateOnStart()
    {
        var go = new GameObject("PauseMenu");
        DontDestroyOnLoad(go);
        go.AddComponent<PauseMenu>();
    }

    void Awake()
    {
        BuildUI();
        SetOpen(false);
    }

    void LateUpdate()
    {
        if (!Input.GetKeyDown(KeyCode.Escape)) return;
        if (!IsOpen && escConsumedFrame == Time.frameCount) return;
        SetOpen(!IsOpen);
    }

    void OnDestroy()
    {
        IsOpen = false;
        Time.timeScale = 1f;
    }

    private void SetOpen(bool open)
    {
        IsOpen = open;
        Time.timeScale = open ? 0f : 1f;
        root.SetActive(open);
        if (!open) return;

        // 캐릭터 선택 화면(=타이틀)에서는 타이틀로 버튼이 필요 없다
        bool inRun = DungeonManager.Instance != null && DungeonManager.Instance.CurrentState != GameState.CharacterSelect;
        titleBtn.gameObject.SetActive(inRun);
        bool inCombat = inRun && DungeonManager.Instance.Turns != null && DungeonManager.Instance.Turns.InCombat;
        titleBtn.interactable = !inCombat;   // 전투 중 타이틀 → 이어하기로 지는 전투를 빠져나가지 못하게
        noteText.text = inCombat ? "전투 중에는 타이틀로 갈 수 없습니다 (게임 종료는 됩니다)"
            : inRun && SaveSystem.HasSave()
            ? "타이틀로 가도 마지막 저장(보상·휴식·상점·성소·음식) 때의 영웅으로 이어하기 할 수 있습니다\n(층은 새로 만들어집니다)"
            : inRun ? "아직 저장된 진행이 없어 타이틀로 가면 이번 판은 사라집니다" : "";
        RefreshFullscreenLabel();
    }

    private void OnResume() => SetOpen(false);

    private void OnToggleFullscreen()
    {
        // Screen.fullScreen은 다음 프레임에야 바뀔 수 있으므로 글자는 바꿀 값으로 맞춘다
        bool fullscreen = !Screen.fullScreen;
        Screen.fullScreen = fullscreen;
        fullscreenLabel.text = fullscreen ? "창 모드로" : "전체화면 켜기";
    }

    private void RefreshFullscreenLabel() =>
        fullscreenLabel.text = Screen.fullScreen ? "창 모드로" : "전체화면 켜기";

    private void OnTitle()
    {
        SetOpen(false);
        SceneManager.LoadScene(0);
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
    // 화면 구성 (SceneSetup과 같은 색·크기 규칙)
    // ─────────────────────────────────────────
    private void BuildUI()
    {
        root = new GameObject("PauseCanvas");
        root.transform.SetParent(transform, false);
        var canvas = root.AddComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        canvas.sortingOrder = 100; // 게임 Canvas·도감 오버레이보다 위
        var scaler = root.AddComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        scaler.referenceResolution = new Vector2(1920, 1080);
        root.AddComponent<GraphicRaycaster>();

        // 화면 전체를 덮어서 뒤쪽 버튼이 눌리지 않게 한다
        Image dim = NewImage(root.transform, "Dim", Dim);
        Stretch(dim.rectTransform);

        Image panel = NewImage(root.transform, "Panel", PanelBg);
        RectTransform prt = panel.rectTransform;
        prt.anchorMin = prt.anchorMax = new Vector2(0.5f, 0.5f);
        prt.sizeDelta = new Vector2(640, 720);

        var layout = panel.gameObject.AddComponent<VerticalLayoutGroup>();
        layout.padding = new RectOffset(48, 48, 40, 40);
        layout.spacing = 18;
        layout.childAlignment = TextAnchor.UpperCenter;
        layout.childControlWidth = layout.childControlHeight = true;
        layout.childForceExpandWidth = true;
        layout.childForceExpandHeight = false;

        NewText(panel.transform, "Title", "일시정지", 44, Color.white, 70);
        NewText(panel.transform, "Version", GameVersion.Label, 20, TextDim, 30);
        AddButton(panel.transform, "Resume", "계속하기 (Esc)", BtnBlue, OnResume);
        fullscreenLabel = AddButton(panel.transform, "Fullscreen", "", BtnGray, OnToggleFullscreen).GetComponentInChildren<TextMeshProUGUI>();
        titleBtn = AddButton(panel.transform, "Title", "타이틀로", BtnGray, OnTitle);
        AddButton(panel.transform, "Quit", "게임 종료", BtnRed, OnQuit);
        noteText = NewText(panel.transform, "Note", "", 20, TextDim, 60);
        NewText(panel.transform, "Controls",
            "이동: WASD·방향키·칸 클릭   카드: 1~9   대기: Space\n가방: I   덱: Tab   도감: B   메뉴: Esc", 20, TextDim, 90);
    }

    private static Image NewImage(Transform parent, string name, Color color)
    {
        var go = new GameObject(name, typeof(RectTransform));
        go.transform.SetParent(parent, false);
        var img = go.AddComponent<Image>();
        img.color = color;
        return img;
    }

    private static TextMeshProUGUI NewText(Transform parent, string name, string text, float size, Color color, float height)
    {
        var go = new GameObject(name, typeof(RectTransform));
        go.transform.SetParent(parent, false);
        var tmp = go.AddComponent<TextMeshProUGUI>();
        tmp.text = text;
        tmp.fontSize = size;
        tmp.color = color;
        tmp.alignment = TextAlignmentOptions.Center;
        tmp.raycastTarget = false;
        go.AddComponent<LayoutElement>().preferredHeight = height;
        return tmp;
    }

    private static Button AddButton(Transform parent, string name, string label, Color color, UnityEngine.Events.UnityAction onClick)
    {
        Image img = NewImage(parent, name, color);
        img.gameObject.AddComponent<LayoutElement>().preferredHeight = 72;
        var btn = img.gameObject.AddComponent<Button>();
        btn.targetGraphic = img;
        var colors = btn.colors;
        colors.highlightedColor = Color.Lerp(color, Color.white, 0.2f);
        colors.pressedColor     = Color.Lerp(color, Color.black, 0.2f);
        btn.colors = colors;
        btn.onClick.AddListener(onClick);

        var labelGo = new GameObject("Label", typeof(RectTransform));
        labelGo.transform.SetParent(img.transform, false);
        var tmp = labelGo.AddComponent<TextMeshProUGUI>();
        tmp.text = label;
        tmp.fontSize = 28;
        tmp.color = Color.white;
        tmp.alignment = TextAlignmentOptions.Center;
        tmp.raycastTarget = false;
        Stretch(tmp.rectTransform);
        return btn;
    }

    private static void Stretch(RectTransform rt)
    {
        rt.anchorMin = Vector2.zero;
        rt.anchorMax = Vector2.one;
        rt.offsetMin = rt.offsetMax = Vector2.zero;
    }
}
