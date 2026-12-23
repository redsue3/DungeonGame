using System.Collections.Generic;
using System.IO;
using System.Linq;
using TMPro;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

// 출시용 Windows 빌드를 한 번에 만든다.
//   에디터:   메뉴 DungeonGame > Windows 빌드  → Builds/Windows/DungeonGame.exe
//   배치모드: Unity.exe -batchmode -quit -projectPath <DungeonGame 폴더> -executeMethod BuildScript.BuildWindowsBatch [-buildOutput <exe 경로>]
//             성공하면 종료 코드 0, 실패하면 1.
// 빌드 전에 (1) GameScene을 빌드 씬 목록 0번에 넣고 (2) 코드에 새 한글이 생겼으면 한글 폰트를 다시 굽는다.
// 정적 폰트에 없는 글자는 빌드된 게임에서 □로 보이기 때문에, 굽기에 실패하면 빌드하지 않는다.
public static class BuildScript
{
    private const string ScenePath     = "Assets/Scenes/GameScene.unity";
    private const string DefaultOutput = "Builds/Windows/DungeonGame.exe";
    private const string StaticFontPath = "Assets/Fonts/NotoSansKR SDF Static.asset";

    [MenuItem("DungeonGame/Windows 빌드")]
    public static void BuildWindowsMenu()
    {
        if (BuildWindows(DefaultOutput))
            EditorUtility.RevealInFinder(DefaultOutput);
    }

    public static void BuildWindowsBatch()
    {
        string output = GetArg("-buildOutput") ?? DefaultOutput;
        EditorApplication.Exit(BuildWindows(output) ? 0 : 1);
    }

    public static bool BuildWindows(string outputPath)
    {
        if (!File.Exists(ScenePath))
        {
            Debug.LogError($"[BuildScript] 씬이 없음: {ScenePath} - 메뉴 DungeonGame > 씬 자동 세팅을 먼저 실행");
            return false;
        }

        EnsureSceneInBuildSettings();
        if (!EnsureKoreanFontUpToDate()) return false;

        var options = new BuildPlayerOptions
        {
            scenes           = new[] { ScenePath },
            locationPathName = outputPath,
            target           = BuildTarget.StandaloneWindows64,
            options          = BuildOptions.None,
        };

        BuildReport report = BuildPipeline.BuildPlayer(options);
        BuildSummary summary = report.summary;
        if (summary.result != BuildResult.Succeeded)
        {
            Debug.LogError($"[BuildScript] 빌드 실패: {summary.result}, 에러 {summary.totalErrors}개");
            return false;
        }

        Debug.Log($"[BuildScript] 빌드 완료: {outputPath} ({summary.totalSize / (1024 * 1024)}MB, {summary.totalTime.TotalSeconds:0}초)");
        return true;
    }

    // 게임오버·승리 화면의 타이틀 버튼이 SceneManager.LoadScene(0)을 부르므로 GameScene이 0번이어야 한다
    private static void EnsureSceneInBuildSettings()
    {
        EditorBuildSettingsScene[] current = EditorBuildSettings.scenes;
        if (current.Length > 0 && current[0].path == ScenePath && current[0].enabled) return;

        var scenes = new List<EditorBuildSettingsScene> { new EditorBuildSettingsScene(ScenePath, true) };
        scenes.AddRange(current.Where(s => s.path != ScenePath));
        EditorBuildSettings.scenes = scenes.ToArray();
        Debug.Log($"[BuildScript] 빌드 씬 목록 0번에 {ScenePath} 등록");
    }

    private static bool EnsureKoreanFontUpToDate()
    {
        string needed = KoreanFontBaker.CollectKoreanCharacters();
        var font = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>(StaticFontPath);
        List<char> missing = null;
        if (font != null && font.HasCharacters(needed, out missing))
            return true;

        Debug.Log($"[BuildScript] 정적 한글 폰트에 없는 글자가 있어 다시 굽는다: {CharsToString(missing)}");
        if (!KoreanFontBaker.TryBake()) return false;

        // 원본 폰트(NotoSansKR)에 아예 없는 글자는 다시 구워도 못 넣으니 경고만 남기고 빌드는 계속한다
        font = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>(StaticFontPath);
        if (font == null)
        {
            Debug.LogError($"[BuildScript] 다시 구운 폰트를 못 찾음: {StaticFontPath}");
            return false;
        }
        if (!font.HasCharacters(needed, out missing))
            Debug.LogWarning($"[BuildScript] 원본 폰트에도 없어서 □로 보일 글자: {CharsToString(missing)}");
        return true;
    }

    private static string CharsToString(List<char> chars) => chars == null ? "(폰트 없음)" : new string(chars.ToArray());

    private static string GetArg(string name)
    {
        string[] args = System.Environment.GetCommandLineArgs();
        for (int i = 0; i < args.Length - 1; i++)
            if (args[i] == name) return args[i + 1];
        return null;
    }
}
