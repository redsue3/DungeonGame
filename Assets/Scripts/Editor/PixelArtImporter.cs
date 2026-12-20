using System.Text.RegularExpressions;
using UnityEditor;
using UnityEditor.U2D.Sprites;
using UnityEngine;

public class PixelArtImporter : AssetPostprocessor
{
    private void OnPreprocessTexture()
    {
        if (!assetPath.StartsWith("Assets/Sprites/Characters/Heroes/")) return;

        var ti = (TextureImporter)assetImporter;
        ti.textureType = TextureImporterType.Sprite;
        ti.filterMode = FilterMode.Point;
        ti.textureCompression = TextureImporterCompression.Uncompressed;
        ti.mipmapEnabled = false;
        ti.alphaIsTransparency = true;
        ti.spritePixelsPerUnit = 32;
        ti.wrapMode = TextureWrapMode.Clamp;

        var settings = new TextureImporterSettings();
        ti.ReadTextureSettings(settings);
        settings.npotScale = TextureImporterNPOTScale.None;
        settings.spriteMeshType = SpriteMeshType.FullRect;
        settings.spriteAlignment = (int)SpriteAlignment.BottomCenter;
        ti.SetTextureSettings(settings);

        string fileName = System.IO.Path.GetFileNameWithoutExtension(assetPath);
        var match = Regex.Match(fileName, @"_(\d+)f$");

        if (match.Success && int.TryParse(match.Groups[1].Value, out int frameCount) && frameCount > 0)
        {
            ti.spriteImportMode = SpriteImportMode.Multiple;
            ti.GetSourceTextureWidthAndHeight(out int width, out int height);

            if (width % frameCount != 0)
            {
                Debug.LogWarning($"[PixelArtImporter] 가로 크기가 프레임 수로 나누어 떨어지지 않습니다: {assetPath}");
                return;
            }

            int cellWidth = width / frameCount;

            var factory = new SpriteDataProviderFactories();
            factory.Init();
            var dataProvider = factory.GetSpriteEditorDataProviderFromObject(ti);
            if (dataProvider == null) return;

            dataProvider.InitSpriteEditorDataProvider();
            var existingRects = dataProvider.GetSpriteRects();

            var newRects = new SpriteRect[frameCount];
            for (int i = 0; i < frameCount; i++)
            {
                string spriteName = $"{fileName}_{i:00}";
                var spriteId = (existingRects != null && existingRects.Length == frameCount) 
                    ? existingRects[i].spriteID 
                    : GUID.Generate();

                newRects[i] = new SpriteRect
                {
                    name = spriteName,
                    rect = new Rect(i * cellWidth, 0, cellWidth, height),
                    alignment = SpriteAlignment.BottomCenter,
                    pivot = new Vector2(0.5f, 0f),
                    spriteID = spriteId
                };
            }

            dataProvider.SetSpriteRects(newRects);

            var nameFileIdProvider = dataProvider.GetDataProvider<ISpriteNameFileIdDataProvider>();
            if (nameFileIdProvider != null)
            {
                var pairs = new System.Collections.Generic.List<SpriteNameFileIdPair>();
                foreach (var rect in newRects)
                {
                    pairs.Add(new SpriteNameFileIdPair(rect.name, rect.spriteID));
                }
                nameFileIdProvider.SetNameFileIdPairs(pairs);
            }

            dataProvider.Apply();
        }
        else
        {
            ti.spriteImportMode = SpriteImportMode.Single;
        }
    }
}
