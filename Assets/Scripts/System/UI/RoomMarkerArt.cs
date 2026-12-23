using System.Collections.Generic;
using UnityEngine;

// 방 표시 그림: 휴식(모닥불)·상점(금화 얹은 상자)·성소(받침돌 위에 뜬 수정)·바닥 보물(주머니).
// 24×24 픽셀을 코드로 그리고 4배로 보인다 (바위·구덩이와 같은 픽셀 크기). 배경이 복잡해도 읽히게 1px 어두운 테두리 + 오른쪽 아래 그림자.
public static class RoomMarkerArt
{
    private const int Margin = 2;                  // 테두리·그림자 자리
    private static readonly Dictionary<RoomKind, Sprite[]> events = new Dictionary<RoomKind, Sprite[]>();
    private static Sprite loot;

    // 프레임 여러 장 (모닥불 3장, 성소 2장, 상점 1장). 없는 종류는 null
    public static Sprite[] Event(RoomKind kind)
    {
        if (events.TryGetValue(kind, out Sprite[] s)) return s;
        switch (kind)
        {
            case RoomKind.Rest:   s = new[] { Campfire(0), Campfire(1), Campfire(2) }; break;
            case RoomKind.Shop:   s = new[] { Chest() }; break;
            case RoomKind.Shrine: s = new[] { Shrine(0), Shrine(1) }; break;
            default: s = null; break;
        }
        events[kind] = s;
        return s;
    }

    public static Sprite Loot()
    {
        if (loot != null) return loot;
        var c = new Canvas(10, 10);
        // 주머니 몸통: 왼쪽 위가 밝고 오른쪽 아래가 어둡다
        for (int y = 0; y < 7; y++)
            for (int x = 0; x < 10; x++)
            {
                float dx = (x + 0.5f - 4.5f) / 3.9f, dy = (y + 0.5f - 3.2f) / 3.1f;
                if (dx * dx + dy * dy > 1f) continue;
                float lit = -dx * 0.6f + dy * 0.8f;
                c.Set(x, y, lit > 0.35f ? 0xa87848 : lit > -0.45f ? 0x7a5230 : 0x4a3020);
            }
        c.Rect(3, 6, 5, 6, 0x3a2416);                  // 묶은 끈
        c.Rect(2, 7, 6, 7, 0x7a5230);                  // 주둥이
        c.Rect(3, 8, 5, 8, 0xa87848);
        c.Rect(7, 0, 8, 1, 0xe0a830);                  // 삐져나온 금화
        c.Set(8, 1, 0xfff0a0);
        loot = c.ToSprite("loot");
        return loot;
    }

    // 모닥불: 돌 둘레, 엇갈린 통나무 둘, 3겹 불꽃 (프레임마다 높이·흔들림이 다르다)
    private static Sprite Campfire(int f)
    {
        var c = new Canvas(24, 24);

        // 통나무 (뒤 → 앞): 아래 어둡고 위 밝은 3px 두께, 양 끝은 나이테 색
        Log(c, 4, 7, 19, 2);
        Log(c, 4, 2, 19, 7);

        // 돌 둘레 (앞쪽)
        int[] stones = { 1, 5, 9, 13, 17, 20 };
        foreach (int sx in stones)
        {
            c.Rect(sx, 0, sx + 2, 0, 0x3c3a44);
            c.Rect(sx, 1, sx + 2, 1, 0x6e6a7a);
        }

        // 불꽃
        int baseY = 6, h = f == 1 ? 15 : f == 2 ? 13 : 14;
        for (int yy = 0; yy <= h; yy++)
        {
            float t = yy / (float)h;
            float w = 5.6f * Mathf.Pow(1f - t, 0.75f) * (t < 0.2f ? 0.8f + t : 1f);
            float cx = 12f + Mathf.Sin(t * 3.2f + f * 2.1f) * 1.3f * t;
            for (int x = 0; x < 24; x++)
            {
                float d = Mathf.Abs(x + 0.5f - cx);
                if (d > w) continue;
                int col = 0xd9461c;
                if (d <= w * 0.62f && t < 0.8f) col = 0xf28c28;
                if (d <= w * 0.32f && t < 0.55f) col = 0xffd866;
                if (d <= w * 0.32f && yy < 3) col = 0xfff2b0;
                c.Set(x, baseY + yy, col);
            }
        }
        // 튀는 불티 (2px)
        int sparkX = f == 0 ? 8 : f == 1 ? 15 : 10, sparkY = baseY + h + (f == 2 ? 3 : 2);
        c.Rect(sparkX, sparkY, sparkX, sparkY + 1, 0xf28c28);
        // 불씨
        c.Rect(9, 5, 10, 5, 0xff7a2a);
        c.Rect(14, 5, 15, 5, 0xff7a2a);

        return c.ToSprite("marker_rest_" + f);
    }

    private static void Log(Canvas c, int x0, int y0, int x1, int y1)
    {
        for (int x = x0; x <= x1; x++)
        {
            int y = Mathf.RoundToInt(Mathf.Lerp(y0, y1, (x - x0) / (float)(x1 - x0)));
            bool end = x == x0 || x == x1;
            c.Set(x, y - 1, end ? 0x8a6a42 : 0x3a2416);
            c.Set(x, y,     end ? 0xc89a62 : 0x6b4226);
            c.Set(x, y + 1, end ? 0xc89a62 : 0x94623a);
        }
    }

    // 상점: 쇠띠 두른 나무 상자, 위에 금화 더미, 앞에 자물쇠
    private static Sprite Chest()
    {
        var c = new Canvas(24, 24);
        // 몸통 (널빤지 줄무늬)
        for (int y = 1; y <= 10; y++)
            for (int x = 2; x <= 21; x++)
            {
                int col = y == 1 ? 0x3a2416 : y == 10 ? 0x9a6234 : (x - 2) % 5 == 4 ? 0x5a3418 : 0x7a4a26;
                c.Set(x, y, col);
            }
        // 뚜껑 (둥근 윗면)
        c.Rect(2, 11, 21, 11, 0x5a3418);
        c.Rect(2, 12, 21, 12, 0x8a5530);
        c.Rect(3, 13, 20, 13, 0x9a6234);
        c.Rect(5, 14, 18, 14, 0xb07440);
        // 쇠띠
        foreach (int bx in new[] { 4, 19 })
        {
            c.Rect(bx, 1, bx, 13, 0x8a8a96);
            c.Set(bx, 10, 0xc8c8d4);
            c.Set(bx, 12, 0xc8c8d4);
        }
        // 자물쇠
        c.Rect(11, 7, 12, 10, 0xe0b040);
        c.Rect(11, 8, 12, 8, 0x5a3a10);
        c.Set(11, 10, 0xfff0a0);
        // 금화 더미 (뚜껑 위)
        for (int y = 15; y <= 19; y++)
            for (int x = 3; x <= 20; x++)
            {
                float dx = (x + 0.5f - 12f) / 7.2f, dy = (y + 0.5f - 14.5f) / 4.6f;
                if (dx * dx + dy * dy > 1f || y < 15) continue;
                int col = y >= 18 ? 0xf0c040 : (x + y) % 3 == 0 ? 0xc8901e : 0xe0a830;
                c.Set(x, y, col);
            }
        c.Rect(9, 19, 10, 19, 0xfff0a0);
        c.Rect(15, 18, 16, 18, 0xfff0a0);
        // 세워진 동전 하나
        c.Rect(16, 19, 17, 22, 0xe0a830);
        c.Rect(16, 21, 16, 22, 0xfff0a0);
        c.Rect(17, 19, 17, 20, 0xc8901e);
        return c.ToSprite("marker_shop");
    }

    // 성소: 3단 받침돌 위에 떠 있는 보랏빛 수정 (프레임마다 1px 오르내림)
    private static Sprite Shrine(int f)
    {
        var c = new Canvas(24, 24);
        // 바닥판
        c.Rect(3, 0, 20, 0, 0x2e2c3a);
        c.Rect(3, 1, 20, 1, 0x4a4860);
        c.Rect(4, 2, 19, 2, 0x6a6884);
        // 기둥: 왼쪽 밝고 오른쪽 어둡게, 가운데 새긴 줄
        for (int y = 3; y <= 8; y++)
            for (int x = 7; x <= 16; x++)
                c.Set(x, y, y == 5 ? 0x3a384c : x <= 8 ? 0x6a6884 : x >= 15 ? 0x2e2c3a : 0x4a4860);
        // 윗판
        c.Rect(5, 9, 18, 9, 0x4a4860);
        c.Rect(5, 10, 18, 10, 0x8a87a3);

        // 수정 (마름모, 왼쪽 면 밝고 오른쪽 면 어둡게)
        float cy = 17.5f + f;
        for (int y = 12; y < 24; y++)
            for (int x = 6; x < 18; x++)
            {
                float dx = (x + 0.5f - 12f) / 3.6f, dy = (y + 0.5f - cy) / 5.2f;
                if (Mathf.Abs(dx) + Mathf.Abs(dy) > 1f) continue;
                int col = dx < 0 ? 0xb890f0 : 0x6a3cb0;
                if (dy < -0.55f) col = 0x4a2a80;
                if (dx < 0 && dy > 0.1f && dx > -0.6f) col = 0xe8d8ff;
                c.Set(x, y, col);
            }
        // 반짝임 (2px)
        if (f == 0) { c.Rect(4, 17, 5, 17, 0xd8c0ff); c.Rect(19, 20, 19, 21, 0xd8c0ff); }
        else        { c.Rect(18, 15, 19, 15, 0xd8c0ff); c.Rect(5, 20, 5, 21, 0xd8c0ff); }
        return c.ToSprite("marker_shrine_" + f);
    }

    // 그리는 판: (0,0)은 왼쪽 아래, Margin만큼 안쪽에 그린다
    private sealed class Canvas
    {
        private readonly int w, h;
        private readonly Color32[] px;

        public Canvas(int contentW, int contentH)
        {
            w = contentW + Margin * 2;
            h = contentH + Margin * 2;
            px = new Color32[w * h];
        }

        public void Set(int x, int y, int rgb)
        {
            x += Margin; y += Margin;
            if (x < 0 || y < 0 || x >= w || y >= h) return;
            px[y * w + x] = new Color32((byte)(rgb >> 16), (byte)(rgb >> 8 & 0xff), (byte)(rgb & 0xff), 255);
        }

        public void Rect(int x0, int y0, int x1, int y1, int rgb)
        {
            for (int y = y0; y <= y1; y++)
                for (int x = x0; x <= x1; x++) Set(x, y, rgb);
        }

        private bool Solid(Color32[] p, int x, int y) => x >= 0 && y >= 0 && x < w && y < h && p[y * w + x].a == 255;

        public Sprite ToSprite(string name)
        {
            // 1px 테두리 → 그 다음 오른쪽 아래 그림자
            var outlined = (Color32[])px.Clone();
            var ink = new Color32(13, 11, 18, 255);
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                    if (px[y * w + x].a == 0 && (Solid(px, x - 1, y) || Solid(px, x + 1, y) || Solid(px, x, y - 1) || Solid(px, x, y + 1)))
                        outlined[y * w + x] = ink;
            var final = (Color32[])outlined.Clone();
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                    if (outlined[y * w + x].a == 0 && Solid(outlined, x - 1, y + 1))
                        final[y * w + x] = new Color32(0, 0, 0, 90);

            var tex = new Texture2D(w, h, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp, name = name };
            tex.SetPixels32(final);
            tex.Apply(false, true);
            Sprite s = Sprite.Create(tex, new Rect(0, 0, w, h), new Vector2(0.5f, 0.5f), 100f);
            s.name = name;
            return s;
        }
    }
}
