using System;
using System.IO;
using UnityEditor;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

// Built-In 렌더 파이프라인(Unity 6.5부터 지원 종료 예정) 대신 URP 2D 렌더러를 쓰도록 설정한다.
// 이미 설정돼 있으면 아무것도 바꾸지 않는다.
//   Unity.exe -batchmode -projectPath . -executeMethod UrpSetup.RunBatch -logFile urp-setup.log
public static class UrpSetup
{
    private const string Dir = "Assets/Settings/Rendering";
    private const string RendererPath = Dir + "/Renderer2D.asset";
    private const string PipelinePath = Dir + "/URP-2D.asset";

    [MenuItem("DungeonGame/URP 렌더 설정 적용")]
    public static void Run()
    {
        Directory.CreateDirectory(Dir);
        AssetDatabase.Refresh();

        var pipeline = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(PipelinePath);
        if (pipeline == null)
        {
            var renderer = AssetDatabase.LoadAssetAtPath<Renderer2DData>(RendererPath);
            if (renderer == null)
            {
                renderer = ScriptableObject.CreateInstance<Renderer2DData>();
                AssetDatabase.CreateAsset(renderer, RendererPath);
            }
            pipeline = UniversalRenderPipelineAsset.Create(renderer);
            AssetDatabase.CreateAsset(pipeline, PipelinePath);
        }

        GraphicsSettings.defaultRenderPipeline = pipeline;

        // 품질 단계마다 따로 지정된 파이프라인이 있으면 비워서 위의 기본값을 쓰게 한다.
        int current = QualitySettings.GetQualityLevel();
        for (int i = 0; i < QualitySettings.names.Length; i++)
        {
            QualitySettings.SetQualityLevel(i, false);
            QualitySettings.renderPipeline = null;
        }
        QualitySettings.SetQualityLevel(current, false);

        AssetDatabase.SaveAssets();
        Debug.Log($"[UrpSetup] 기본 렌더 파이프라인: {AssetDatabase.GetAssetPath(GraphicsSettings.defaultRenderPipeline)}");
    }

    public static void RunBatch()
    {
        try
        {
            Run();
            EditorApplication.Exit(0);
        }
        catch (Exception e)
        {
            Debug.LogException(e);
            EditorApplication.Exit(1);
        }
    }
}
