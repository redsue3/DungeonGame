using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using UnityEditor;
using UnityEngine;

// Assets/Sprites 의 적·영웅 그림을 Resources/SpriteBook.asset 에 모은다 (런타임에 이름으로 찾기 위해)
public static class SpriteBookBuilder
{
    private const string AssetPath = "Assets/Resources/SpriteBook.asset";
    private static readonly string[] Folders = { "Assets/Sprites/Enemies", "Assets/Sprites/Characters/Heroes" };

    [MenuItem("Tools/Sprite Book 다시 만들기")]
    public static void Build()
    {
        if (!AssetDatabase.IsValidFolder("Assets/Resources")) AssetDatabase.CreateFolder("Assets", "Resources");

        SpriteBook book = AssetDatabase.LoadAssetAtPath<SpriteBook>(AssetPath);
        if (book == null)
        {
            book = ScriptableObject.CreateInstance<SpriteBook>();
            AssetDatabase.CreateAsset(book, AssetPath);
        }
        book.entries.Clear();

        foreach (string folder in Folders)
        {
            if (!AssetDatabase.IsValidFolder(folder)) continue;
            foreach (string guid in AssetDatabase.FindAssets("t:Texture2D", new[] { folder }))
            {
                string path = AssetDatabase.GUIDToAssetPath(guid);
                if (Path.GetDirectoryName(path).Replace('\\', '/') != folder) continue;   // 하위 폴더 제외
                Sprite[] frames = AssetDatabase.LoadAllAssetsAtPath(path).OfType<Sprite>()
                    .OrderBy(s => FrameNumber(s.name)).ThenBy(s => s.name).ToArray();
                if (frames.Length == 0) continue;
                book.entries.Add(new SpriteBook.Entry { id = Path.GetFileNameWithoutExtension(path), frames = frames });
            }
        }

        EditorUtility.SetDirty(book);
        AssetDatabase.SaveAssets();
        Debug.Log($"[SpriteBook] {book.entries.Count}개 등록 → {AssetPath}");
    }

    // "warrior_walk_12f_3" → 3 (번호 없으면 0)
    private static int FrameNumber(string spriteName)
    {
        Match m = Regex.Match(spriteName, @"_(\d+)$");
        return m.Success ? int.Parse(m.Groups[1].Value) : 0;
    }
}
