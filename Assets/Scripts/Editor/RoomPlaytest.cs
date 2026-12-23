using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

// 방 격자 화면 자동 점검: Play 모드에서 런을 시작하고, 전투 방으로 옮겨 몇 턴 진행하며 1920×1080 스크린샷을 남긴다.
//   Unity.exe -batchmode -projectPath . -executeMethod RoomPlaytest.Run -logFile room-playtest.log
// 결과: Logs/room-shots/*.png, 로그의 [RoomPlaytest] 줄. 오류(예외)가 있으면 종료 코드 1.
// Play 모드에 들어가면 스크립트가 다시 로드돼 static 콜백(delayCall 등)이 사라진다.
// 그래서 "점검 대기" 표시는 SessionState에 두고, 로드될 때마다 InitializeOnLoad가 playModeStateChanged를 다시 건다.
[InitializeOnLoad]
public static class RoomPlaytest
{
    private const string PendingKey = "RoomPlaytest.Pending";

    static RoomPlaytest() => EditorApplication.playModeStateChanged += OnPlayModeChanged;

    [MenuItem("DungeonGame/방 화면 자동 점검 (스크린샷)")]
    public static void Run()
    {
        SessionState.SetBool(PendingKey, true);
        EditorSceneManager.OpenScene("Assets/Scenes/GameScene.unity");
        EditorApplication.EnterPlaymode();
    }

    private static void OnPlayModeChanged(PlayModeStateChange change)
    {
        if (change != PlayModeStateChange.EnteredPlayMode || !SessionState.GetBool(PendingKey, false)) return;
        SessionState.EraseBool(PendingKey);
        new GameObject("__RoomPlaytest").AddComponent<RoomPlaytestDriver>();
    }
}

public class RoomPlaytestDriver : MonoBehaviour
{
    private readonly List<string> errors = new List<string>();
    private string outDir;

    void Awake()
    {
        Application.logMessageReceived += (msg, stack, type) =>
        {
            if (type == LogType.Exception || type == LogType.Error) errors.Add(msg + " @ " + stack.Split('\n').FirstOrDefault());
        };
        outDir = Path.GetFullPath(Path.Combine(Application.dataPath, "..", "Logs", "room-shots"));
        Directory.CreateDirectory(outDir);
    }

    private float startedAt;
    private bool finished;

    // 워치독: 90초 안에 못 끝나면 그대로 실패로 끝낸다 (배치 모드가 매달리지 않게)
    void Update()
    {
        if (!finished && Time.realtimeSinceStartup - startedAt > 90f) Finish("90초 시간 초과");
    }

    IEnumerator Start()
    {
        startedAt = Time.realtimeSinceStartup;
        Log("Play 모드 진입, 점검 시작");
        yield return new WaitForSeconds(1f);
        DungeonManager dm = DungeonManager.Instance;
        if (dm == null) { Finish("DungeonManager 없음"); yield break; }

        dm.StartRun(CharacterClass.Warrior);
        yield return new WaitForSeconds(0.6f);
        RoomUI ui = FindAnyObjectByType<RoomUI>();
        Log($"시작: 상태 {dm.CurrentState}, 방 {dm.Rooms.rooms.Count}개, RoomUI {(ui != null ? "있음" : "없음")}");
        yield return Shot("1-start");

        // 오른쪽으로 두 칸 걸어 본다 (타일 이동 + 화면 갱신)
        dm.RoomMove(1, 0);
        dm.RoomMove(1, 0);
        ui?.Refresh();
        yield return new WaitForSeconds(0.4f);
        yield return Shot("2-walk");

        // 적이 있는 일반 방으로 바로 옮긴다 (문 안쪽 칸에 서서 전투 시작)
        // 구덩이 그림도 보이게 구덩이가 있는 전투 방을 먼저 고른다
        RoomNode fight = dm.Rooms.rooms.FirstOrDefault(r => r.kind == RoomKind.Normal && r.HasLivingEnemies && HasPit(r))
                      ?? dm.Rooms.rooms.FirstOrDefault(r => r.kind == RoomKind.Normal && r.HasLivingEnemies && r.enemies.Count >= 2)
                      ?? dm.Rooms.rooms.FirstOrDefault(r => r.kind == RoomKind.Normal && r.HasLivingEnemies);
        if (fight == null) { Finish("전투 방 없음"); yield break; }
        Dir door = RoomRules.AllDirs.First(d => fight.doors[(int)d]);
        Vector2Int p = RoomRules.InwardCell(door);
        dm.Rooms.current = fight;
        dm.Rooms.playerX = p.x;
        dm.Rooms.playerY = p.y;
        dm.Turns.Begin();
        ui?.Refresh();
        yield return new WaitForSeconds(0.5f);
        Log($"전투 방: 틀 {fight.template?.name}, 적 {string.Join(",", fight.enemies.Select(e => e.enemyId))}, 전투 중 {dm.Turns.InCombat}");
        yield return Shot("3-fight");

        // 두 턴 대기 → 적이 한 번 움직인다
        dm.RoomWait();
        dm.RoomWait();
        ui?.Refresh();
        yield return new WaitForSeconds(0.5f);
        yield return Shot("4-enemies-moved");

        // 방어 카드 한 장
        List<Card> hand = dm.Player.deck.GetHand();
        int def = hand.FindIndex(c => c.block > 0 && c.cost <= dm.Player.currentCost);
        if (def >= 0)
        {
            string cardName = hand[def].cardName;   // 낸 뒤엔 손패 목록이 바뀐다
            TurnResult r = dm.RoomPlayCard(def);
            Log($"방어 카드 {cardName}: {r}, 방어 {dm.Player.block}");
        }
        ui?.Refresh();
        yield return new WaitForSeconds(0.5f);
        yield return Shot("5-card");

        // 공격 카드를 고른 상태 (사거리 표시 + 손패가 앞으로) 와 덱 보기 창 - 비공개 멤버라 리플렉션으로
        var bf = BindingFlags.NonPublic | BindingFlags.Instance;
        int atk = dm.Player.deck.GetHand().FindIndex(c => c.damage > 0 && !c.isAoe);
        if (ui != null && atk >= 0)
        {
            typeof(RoomUI).GetField("armedCardIndex", bf).SetValue(ui, atk);
            ui.Refresh();
            yield return new WaitForSeconds(0.3f);
            yield return Shot("6-armed");
            typeof(RoomUI).GetField("armedCardIndex", bf).SetValue(ui, -1);
        }
        if (ui != null)
        {
            typeof(RoomUI).GetMethod("OpenDeck", bf).Invoke(ui, null);
            yield return new WaitForSeconds(0.3f);
            yield return Shot("7-deck");
            typeof(RoomUI).GetMethod("CloseOverlays", bf).Invoke(ui, null);
        }

        // 휴식·상점·성소 방 (가운데 표시 그림, 바위, 영웅 HP 막대)
        foreach (RoomKind kind in new[] { RoomKind.Rest, RoomKind.Shop, RoomKind.Shrine })
        {
            RoomNode rest = dm.Rooms.rooms.FirstOrDefault(r => r.kind == kind);
            if (rest == null) continue;
            Dir rd = RoomRules.AllDirs.First(d => rest.doors[(int)d]);
            Vector2Int rp = RoomRules.InwardCell(rd);
            dm.Rooms.current = rest;
            dm.Rooms.playerX = rp.x;
            dm.Rooms.playerY = rp.y;
            dm.Turns.Begin();
            ui?.Refresh();
            yield return new WaitForSeconds(0.4f);
            yield return Shot("8-" + kind.ToString().ToLowerInvariant());
        }

        Finish(null);
    }

    // 모든 루트 캔버스를 임시 카메라로 돌려 1920×1080 RenderTexture에 그린다 (배치 모드엔 게임 뷰가 없으므로)
    private IEnumerator Shot(string name)
    {
        var cam = new GameObject("__ShotCam").AddComponent<Camera>();
        cam.clearFlags = CameraClearFlags.SolidColor;
        cam.backgroundColor = Color.black;
        cam.orthographic = true;
        var rt = new RenderTexture(1920, 1080, 24);
        cam.targetTexture = rt;

        var canvases = FindObjectsByType<Canvas>(FindObjectsInactive.Exclude, FindObjectsSortMode.None).Where(c => c.isRootCanvas).ToList();
        var saved = canvases.Select(c => (c, c.renderMode, c.worldCamera, c.planeDistance)).ToList();
        foreach (Canvas c in canvases)
        {
            c.renderMode = RenderMode.ScreenSpaceCamera;
            c.worldCamera = cam;
            c.planeDistance = c.sortingOrder < 0 ? 90 : 10;   // 배경 영상 캔버스는 뒤로
        }
        yield return null;
        yield return null;   // 배치 모드에선 WaitForEndOfFrame 이 오지 않을 수 있어 프레임 두 번으로 레이아웃만 기다린다

        cam.Render();
        RenderTexture.active = rt;
        var tex = new Texture2D(1920, 1080, TextureFormat.RGB24, false);
        tex.ReadPixels(new Rect(0, 0, 1920, 1080), 0, 0);
        tex.Apply();
        RenderTexture.active = null;
        string path = Path.Combine(outDir, name + ".png");
        File.WriteAllBytes(path, tex.EncodeToPNG());
        Log($"스크린샷 {path}");

        foreach (var (c, mode, wc, pd) in saved) { c.renderMode = mode; c.worldCamera = wc; c.planeDistance = pd; }
        cam.targetTexture = null;
        Destroy(rt);
        Destroy(tex);
        Destroy(cam.gameObject);
    }

    private static bool HasPit(RoomNode r)
    {
        if (r.template == null) return false;
        foreach (RoomCell c in r.template.cells) if (c == RoomCell.Pit) return true;
        return false;
    }

    private void Log(string s) => Debug.Log("[RoomPlaytest] " + s);

    private void Finish(string fatal)
    {
        if (finished) return;
        finished = true;
        if (fatal != null) errors.Add(fatal);
        foreach (string e in errors.Distinct().Take(15)) Debug.Log("[RoomPlaytest] 오류: " + e);
        Log($"끝: 오류 {errors.Count}개");
        if (Application.isBatchMode) EditorApplication.Exit(errors.Count == 0 ? 0 : 1);
        else EditorApplication.ExitPlaymode();
    }
}
