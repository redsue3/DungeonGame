using System;
using System.Collections.Generic;
using UnityEngine;

// 런타임에 이름으로 스프라이트를 찾는 목록 (Resources/SpriteBook.asset).
// 에디터 메뉴 Tools/Sprite Book 다시 만들기 가 Assets/Sprites 의 적·영웅 그림으로 채운다 (SpriteBookBuilder).
[CreateAssetMenu(fileName = "SpriteBook", menuName = "Dungeon/Sprite Book")]
public class SpriteBook : ScriptableObject
{
    [Serializable]
    public class Entry
    {
        public string   id;       // 파일 이름 (확장자 없음): "slime", "warrior_walk_12f"
        public Sprite[] frames;   // 한 장이면 1개, 띠 그림이면 프레임 순서대로
    }

    public List<Entry> entries = new List<Entry>();

    private static SpriteBook cached;
    private static bool triedLoad;
    private Dictionary<string, Sprite[]> index;

    public static SpriteBook Instance
    {
        get
        {
            if (!triedLoad)
            {
                triedLoad = true;
                cached = Resources.Load<SpriteBook>("SpriteBook");
                if (cached == null) Debug.LogWarning("[SpriteBook] Resources/SpriteBook.asset 없음 - Tools/Sprite Book 다시 만들기 를 실행하세요");
            }
            return cached;
        }
    }

    // 없으면 null
    public static Sprite[] Frames(string id)
    {
        SpriteBook book = Instance;
        if (book == null || string.IsNullOrEmpty(id)) return null;
        if (book.index == null)
        {
            book.index = new Dictionary<string, Sprite[]>();
            foreach (Entry e in book.entries)
                if (e != null && !string.IsNullOrEmpty(e.id) && e.frames != null && e.frames.Length > 0)
                    book.index[e.id] = e.frames;
        }
        return book.index.TryGetValue(id, out Sprite[] f) ? f : null;
    }

    public static Sprite First(string id)
    {
        Sprite[] f = Frames(id);
        return f != null ? f[0] : null;
    }
}
