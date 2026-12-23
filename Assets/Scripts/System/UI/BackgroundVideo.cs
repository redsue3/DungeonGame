using System.Collections.Generic;
using System.IO;
using UnityEngine;
using UnityEngine.UI;
using UnityEngine.Video;

public class BackgroundVideo : MonoBehaviour
{
    public static BackgroundVideo Instance;

    [System.Serializable]
    public class StateKey
    {
        public GameState state;
        public string key;
    }

    [Header("상태별 비디오 키 오버라이드 (키가 비어있으면 재생 안 함)")]
    [SerializeField] private List<StateKey> overrides = new List<StateKey>();

    [Header("패널 반투명도 설정")]
    [SerializeField, Range(0f, 1f)] private float panelAlpha = 0.35f;

    private VideoPlayer videoPlayer;
    private RawImage rawImage;
    private RenderTexture renderTexture;

    private string currentKey = null;
    private readonly HashSet<string> missingWarnedKeys = new HashSet<string>();
    private readonly Dictionary<Image, float> originalAlphas = new Dictionary<Image, float>();

    // 씬을 다시 불러오면(타이틀로) 이 오브젝트도 같이 사라지므로 씬이 열릴 때마다 새로 만든다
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
        if (FindAnyObjectByType<BackgroundVideo>() == null)
        {
            GameObject go = new GameObject("BackgroundVideo");
            go.AddComponent<BackgroundVideo>();
        }
    }

    private void Awake()
    {
        if (Instance != null && Instance != this)
        {
            Destroy(gameObject);
            return;
        }
        Instance = this;

        SetupRuntimeHierarchy();
    }

    // 런타임에 배경 렌더링용 Canvas, RawImage, VideoPlayer 및 RenderTexture 생성
    private void SetupRuntimeHierarchy()
    {
        // 캔버스 생성 (UI 뒤에 그려지도록 sortingOrder = -100)
        GameObject canvasObj = new GameObject("BackgroundCanvas");
        canvasObj.transform.SetParent(transform, false);
        Canvas canvas = canvasObj.AddComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        canvas.sortingOrder = -100;

        // RawImage 생성 (화면 전체 채움 + 16:9 비율 유지 Envelope)
        GameObject rawImageObj = new GameObject("BackgroundRawImage");
        rawImageObj.transform.SetParent(canvasObj.transform, false);

        rawImage = rawImageObj.AddComponent<RawImage>();
        rawImage.raycastTarget = false;
        rawImage.color = Color.white;
        rawImage.enabled = false;

        RectTransform rect = rawImage.rectTransform;
        rect.anchorMin = Vector2.zero;
        rect.anchorMax = Vector2.one;
        rect.offsetMin = Vector2.zero;
        rect.offsetMax = Vector2.zero;

        AspectRatioFitter fitter = rawImageObj.AddComponent<AspectRatioFitter>();
        fitter.aspectMode = AspectRatioFitter.AspectMode.EnvelopeParent;
        fitter.aspectRatio = 16f / 9f;

        // VideoPlayer 컴포넌트 설정
        videoPlayer = gameObject.AddComponent<VideoPlayer>();
        videoPlayer.playOnAwake = false;
        videoPlayer.isLooping = true;
        videoPlayer.source = VideoSource.Url;
        videoPlayer.renderMode = VideoRenderMode.RenderTexture;
        videoPlayer.audioOutputMode = VideoAudioOutputMode.None;
        videoPlayer.skipOnDrop = true;
        videoPlayer.waitForFirstFrame = true;

        // 1920x1080 렌더텍스처 생성 및 연결 (Point 필터로 픽셀아트 업스케일링 선명도 유지)
        renderTexture = new RenderTexture(1920, 1080, 0, RenderTextureFormat.ARGB32)
        {
            filterMode = FilterMode.Point,
            useMipMap = false
        };
        renderTexture.Create();

        videoPlayer.targetTexture = renderTexture;
        rawImage.texture = renderTexture;

        videoPlayer.prepareCompleted += OnPrepareCompleted;
        videoPlayer.errorReceived += OnErrorReceived;
    }

    private void Start()
    {
        // 첫 화면(캐릭터 선택)은 ShowPanel 없이 켜져 있으므로 여기서 한 번 맞춘다
        if (DungeonManager.Instance == null || DungeonManager.Instance.CurrentState == GameState.CharacterSelect)
            ShowInternal(GameState.CharacterSelect, UIManager.Instance != null ? UIManager.Instance.characterSelectPanel : null);
    }

    private void OnDestroy()
    {
        if (videoPlayer != null)
        {
            videoPlayer.prepareCompleted -= OnPrepareCompleted;
            videoPlayer.errorReceived -= OnErrorReceived;
        }

        if (renderTexture != null)
        {
            renderTexture.Release();
            Destroy(renderTexture);
            renderTexture = null;
        }

        if (Instance == this)
            Instance = null;
    }

    private void OnPrepareCompleted(VideoPlayer source)
    {
        source.Play();
        if (rawImage != null)
            rawImage.enabled = true;
    }

    private void OnErrorReceived(VideoPlayer source, string message)
    {
        Debug.LogWarning($"[BackgroundVideo] 비디오 재생 실패: {message}");
        if (rawImage != null)
            rawImage.enabled = false;
    }

    // 캐릭터 선택 화면에서 고른 직업의 배경 (charselect-warrior 등). 파일이 없으면 공용 charselect를 쓴다
    private static string classSelectKey;

    public static void ShowCharacterSelect(CharacterClass cls)
    {
        classSelectKey = "charselect-" + cls.ToString().ToLowerInvariant();
        if (Instance == null || TitleScreen.IsOpen) return;
        if (DungeonManager.Instance != null && DungeonManager.Instance.CurrentState != GameState.CharacterSelect) return;
        Instance.ShowInternal(GameState.CharacterSelect, UIManager.Instance != null ? UIManager.Instance.characterSelectPanel : null);
    }

    private static bool VideoExists(string key)
    {
        if (Application.platform == RuntimePlatform.Android || Application.platform == RuntimePlatform.WebGLPlayer) return true;
        return File.Exists(Path.Combine(Application.streamingAssetsPath, "Backgrounds", key + ".mp4"));
    }

    // 상태 전환 시 UI 패널과 함께 호출되는 진입점
    public static void Show(GameState state, GameObject panel)
    {
        if (Instance != null)
            Instance.ShowInternal(state, panel);
    }

    private void ShowInternal(GameState state, GameObject panel)
    {
        // Reward 상태는 현재 재생 중인 배경 비디오 유지
        if (state == GameState.Reward)
        {
            if (!string.IsNullOrEmpty(currentKey) && rawImage != null && rawImage.enabled)
                ApplyPanelAlpha(panel);
            else
                RestorePanelAlpha(panel);
            return;
        }

        // 인스펙터 오버라이드 확인
        StateKey matchedOverride = overrides.Find(o => o.state == state);
        string key;

        if (matchedOverride != null)
        {
            if (string.IsNullOrEmpty(matchedOverride.key))
            {
                StopCurrentVideo(panel);
                return;
            }
            key = matchedOverride.key;
        }
        else
        {
            key = ResolveDefaultKey(state);
        }

        if (string.IsNullOrEmpty(key))
        {
            StopCurrentVideo(panel);
            return;
        }

        PlayVideoKey(key, panel);
    }

    // 기본 규칙에 따라 GameState에 매핑되는 비디오 키 반환
    private string ResolveDefaultKey(GameState state)
    {
        int layer = 1;
        if (DungeonManager.Instance != null)
            layer = Mathf.Clamp(DungeonManager.Instance.CurrentLayer, 1, 3);

        switch (state)
        {
            case GameState.CharacterSelect:
                if (TitleScreen.IsOpen) return "title";   // 게임을 켜면 먼저 나오는 타이틀 화면
                return classSelectKey != null && VideoExists(classSelectKey) ? classSelectKey : "charselect";

            case GameState.DungeonMap:
                return "room" + layer;

            case GameState.Battle:
                bool isBoss = false;
                if (DungeonManager.Instance != null && DungeonManager.Instance.CurrentFloor != null)
                {
                    DungeonFloor floor = DungeonManager.Instance.CurrentFloor;
                    RoomInfo room = floor.RoomAt(floor.PlayerX, floor.PlayerY);
                    if (room != null && room.roomType == TileType.Boss)
                        isBoss = true;
                }

                if (isBoss)
                    return layer == 1 ? "boss1-slime" : layer == 2 ? "boss2-orc" : "boss3-demon";
                else
                    return "l" + layer + "-battle";

            case GameState.Rest:
                return "rest-camp";

            case GameState.Shop:
                return "shop";

            case GameState.Shrine:
                return "shrine";

            case GameState.GameOver:
            case GameState.Victory:
                return "title";

            default:
                return null;
        }
    }

    // 비디오 재생 준비 및 파일 유효성 검사
    private void PlayVideoKey(string key, GameObject panel)
    {
        string filePath = Path.Combine(Application.streamingAssetsPath, "Backgrounds", key + ".mp4");

        // Android / WebGL 이외 플랫폼에서는 파일 존재 여부 선검증
        if (Application.platform != RuntimePlatform.Android && Application.platform != RuntimePlatform.WebGLPlayer)
        {
            if (!File.Exists(filePath))
            {
                if (missingWarnedKeys.Add(key))
                    Debug.LogWarning($"[BackgroundVideo] 비디오 파일 누락: {filePath}");

                StopCurrentVideo(panel);
                return;
            }
        }

        ApplyPanelAlpha(panel);

        // 이미 같은 비디오가 로드되어 있는 경우 추가 로딩 생략
        if (currentKey == key)
        {
            if (rawImage != null)
                rawImage.enabled = true;
            if (videoPlayer != null && !videoPlayer.isPlaying)
                videoPlayer.Play();
            return;
        }

        currentKey = key;

        if (videoPlayer != null)
        {
            videoPlayer.Stop();
            videoPlayer.url = filePath;
            videoPlayer.Prepare();
        }
    }

    private void StopCurrentVideo(GameObject panel)
    {
        currentKey = null;

        if (videoPlayer != null && videoPlayer.isPlaying)
            videoPlayer.Stop();

        if (rawImage != null)
            rawImage.enabled = false;

        RestorePanelAlpha(panel);
    }

    // 비디오가 보일 때 패널 루트 이미지를 반투명하게 전환
    private void ApplyPanelAlpha(GameObject panel)
    {
        if (panel == null) return;
        Image img = panel.GetComponent<Image>();
        if (img == null) return;

        if (!originalAlphas.ContainsKey(img))
            originalAlphas[img] = img.color.a;

        Color c = img.color;
        c.a = panelAlpha;
        img.color = c;
    }

    // 비디오가 없을 때 패널의 원래 알파값으로 복원
    private void RestorePanelAlpha(GameObject panel)
    {
        if (panel == null) return;
        Image img = panel.GetComponent<Image>();
        if (img == null) return;

        if (originalAlphas.TryGetValue(img, out float origAlpha))
        {
            Color c = img.color;
            c.a = origAlpha;
            img.color = c;
        }
    }
}
