using System.Collections.Generic;
using UnityEngine;

// 방 칸 그림 (바위·구덩이): 30×30 픽셀을 코드로 그려 120px 칸에 4배로 보인다 = 배경 그림과 같은 픽셀 크기.
// 층마다 바닥 색조에 맞춘 4단 색, 빛은 왼쪽 위에서. 같은 입력이면 늘 같은 그림 (캐시).
public static class RoomTileArt
{
    private const int N = 30;
    private static readonly Dictionary<(int, int), Sprite> rocks = new Dictionary<(int, int), Sprite>();
    private static readonly Dictionary<(int, int), Sprite> pits  = new Dictionary<(int, int), Sprite>();

    // 어두움 → 밝음 (1층 청회색 돌, 2층 흙빛, 3층 자줏빛)
    private static Color32[] Ramp(int layer)
    {
        switch (layer)
        {
            case 2:  return new[] { Hex(0x22190f), Hex(0x463523), Hex(0x6a5236), Hex(0x8f744f) };
            case 3:  return new[] { Hex(0x1e1220), Hex(0x3b263d), Hex(0x5a3c5b), Hex(0x7d5a7b) };
            default: return new[] { Hex(0x1a1f2a), Hex(0x333b4d), Hex(0x4d5871), Hex(0x6f7c98) };
        }
    }

    // 바위: 울퉁불퉁한 타원 하나, 왼쪽 위 빛으로 4단 명암, 짧은 금 1~2개, 오른쪽 아래로 그림자
    public static Sprite Rock(int layer, int variant)
    {
        variant = Mathf.Abs(variant) % 4;
        if (rocks.TryGetValue((layer, variant), out Sprite s)) return s;

        Color32[] ramp = Ramp(layer);
        var rng = new System.Random(layer * 977 + variant * 131 + 7);
        float cx = 14.5f + (float)rng.NextDouble() - 0.5f, cy = 15.5f;     // 텍스처 좌표 (y 위쪽)
        float rx = 11.5f + (float)rng.NextDouble() * 1.5f, ry = 9.5f + (float)rng.NextDouble() * 1.5f;
        float p1 = (float)rng.NextDouble() * 6.28f, p2 = (float)rng.NextDouble() * 6.28f;

        bool Inside(int x, int y)
        {
            float dx = (x + 0.5f - cx) / rx, dy = (y + 0.5f - cy) / ry;
            float a = Mathf.Atan2(dy, dx);
            float r = 1f + 0.10f * Mathf.Sin(3 * a + p1) + 0.06f * Mathf.Sin(5 * a + p2);
            return dx * dx + dy * dy <= r * r;
        }

        var px = new Color32[N * N];
        var L = new Vector3(-0.55f, 0.6f, 0.58f).normalized;
        for (int y = 0; y < N; y++)
            for (int x = 0; x < N; x++)
            {
                int i = y * N + x;
                if (Inside(x, y))
                {
                    bool edge = !Inside(x - 1, y) || !Inside(x + 1, y) || !Inside(x, y - 1) || !Inside(x, y + 1);
                    float dx = (x + 0.5f - cx) / rx, dy = (y + 0.5f - cy) / ry;
                    float h = Mathf.Sqrt(Mathf.Max(0f, 1f - dx * dx - dy * dy));
                    float lit = Vector3.Dot(new Vector3(dx, dy, h).normalized, L);
                    int k = lit < 0.05f ? 0 : lit < 0.45f ? 1 : lit < 0.8f ? 2 : 3;
                    if (edge) k = Mathf.Min(k, dy < 0 ? 0 : 1);   // 아래쪽 가장자리는 가장 어둡게 (바닥에 닿는 쪽)
                    px[i] = ramp[k];
                }
                else if (Inside(x - 2, y + 2))
                {
                    px[i] = new Color32(0, 0, 0, 90);                 // 오른쪽 아래 그림자
                }
                else px[i] = new Color32(0, 0, 0, 0);
            }

        // 금: 밝은 면 안에서 시작하는 2~4칸 대각선 (가장 어두운 색)
        int cracks = 1 + rng.Next(2);
        for (int c = 0; c < cracks; c++)
        {
            int x = (int)cx + rng.Next(-5, 4), y = (int)cy + rng.Next(-2, 5);
            int sx = rng.Next(2) == 0 ? 1 : -1, len = 2 + rng.Next(3);
            for (int j = 0; j < len; j++, x += sx, y -= (j % 2))
                if (x > 0 && x < N - 1 && y > 0 && y < N - 1 && Inside(x, y)) px[y * N + x] = ramp[0];
        }

        s = MakeSprite(px, "rock_" + layer + "_" + variant);
        rocks[(layer, variant)] = s;
        return s;
    }

    // 구덩이: mask 비트 = 그 방향 이웃도 구덩이 (1 위, 2 아래, 4 왼쪽, 8 오른쪽).
    // 이웃이 바닥인 위쪽 변엔 안으로 꺼지는 벽면(위에서 보이는 쪽), 나머지 변엔 1px 테두리, 안은 깊이에 따라 어두워진다.
    public static Sprite Pit(int layer, int mask)
    {
        mask &= 15;
        if (pits.TryGetValue((layer, mask), out Sprite s)) return s;

        Color32[] ramp = Ramp(layer);
        bool openUp = (mask & 1) != 0, openDown = (mask & 2) != 0, openLeft = (mask & 4) != 0, openRight = (mask & 8) != 0;
        Color32 deep = Hex(0x050409), mid = Hex(0x0b0a12), shallow = Hex(0x141220);

        var px = new Color32[N * N];
        for (int y = 0; y < N; y++)
            for (int x = 0; x < N; x++)
            {
                int fromTop = N - 1 - y;
                Color32 c;
                if (!openUp && fromTop < 6)
                    c = fromTop == 0 ? ramp[3] : fromTop < 3 ? ramp[1] : fromTop < 5 ? ramp[0] : shallow;   // 꺼지는 벽면
                else
                {
                    int depth = openUp ? 12 + fromTop / 3 : fromTop;                                       // 위가 이어지면 이미 깊다
                    c = depth < 10 ? shallow : depth < 18 ? mid : deep;
                }
                if (!openDown && y == 0) c = ramp[1];
                if (!openLeft && x == 0 && (openUp || fromTop > 0)) c = ramp[0];
                if (!openRight && x == N - 1 && (openUp || fromTop > 0)) c = ramp[0];
                px[y * N + x] = c;
            }

        s = MakeSprite(px, "pit_" + layer + "_" + mask);
        pits[(layer, mask)] = s;
        return s;
    }

    private static Sprite MakeSprite(Color32[] px, string name)
    {
        var tex = new Texture2D(N, N, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp, name = name };
        tex.SetPixels32(px);
        tex.Apply(false, true);
        Sprite s = Sprite.Create(tex, new Rect(0, 0, N, N), new Vector2(0.5f, 0.5f), 100f);
        s.name = name;
        return s;
    }

    private static Color32 Hex(int rgb) => new Color32((byte)(rgb >> 16), (byte)(rgb >> 8 & 0xff), (byte)(rgb & 0xff), 255);
}
