using TMPro;
using UnityEngine;
using UnityEngine.UI;

// 방 표시(휴식·상점·성소·바닥 보물)의 픽셀 그림과 영웅 발밑 HP 막대
public partial class RoomUI
{
    private const float MarkerFrameTime = 0.22f;   // 모닥불·성소 프레임 간격 (초)
    private Sprite[] eventFrames;
    private Image eventImage;
    private RectTransform heroHpFill;
    private TextMeshProUGUI heroHpText;
    private int shownHeroHp = -1, shownHeroMaxHp = -1, shownHeroBlock = -1;

    // 방 가운데 표시: 그림 + 아래 이름표
    private void ApplyEventMarker(RoomKind kind)
    {
        if (eventImage == null)
        {
            eventImage = roomEventMarker.GetComponent<Image>();
            eventImage.preserveAspect = true;
            eventImage.raycastTarget = false;
            roomEventMarker.GetComponent<RectTransform>().sizeDelta = new Vector2(112, 112);   // 28px × 4

            RectTransform t = roomEventText.rectTransform;
            t.anchorMin = t.anchorMax = new Vector2(0.5f, 0f);
            t.pivot = new Vector2(0.5f, 1f);
            t.anchoredPosition = new Vector2(0, 6);
            t.sizeDelta = new Vector2(160, 28);
            roomEventText.fontSize = 22;
            roomEventText.fontStyle = FontStyles.Bold;
        }

        eventFrames = RoomMarkerArt.Event(kind);
        eventImage.sprite = eventFrames != null && eventFrames.Length > 0 ? eventFrames[0] : null;
        eventImage.color = Color.white;
        roomEventText.text = kind == RoomKind.Rest ? "휴식" : kind == RoomKind.Shop ? "상점" : "성소";
        roomEventText.color = kind == RoomKind.Rest ? ColorRest : kind == RoomKind.Shop ? ColorShop : new Color(0.78f, 0.66f, 1f);
    }

    private static void ApplyLootMarker(Image img)
    {
        img.sprite = RoomMarkerArt.Loot();
        img.color = Color.white;
        img.preserveAspect = true;
        img.rectTransform.sizeDelta = new Vector2(56, 56);   // 14px × 4
    }

    // 매 프레임: 표시 그림 넘기기, HP가 바뀌었으면 막대 갱신
    private void AnimateMarkers(DungeonManager dm)
    {
        if (eventImage != null && eventFrames != null && eventFrames.Length > 1 && roomEventMarker.activeSelf)
            eventImage.sprite = eventFrames[(int)(Time.time / MarkerFrameTime) % eventFrames.Length];
        UpdateHeroHpBar(dm);
    }

    // 영웅 발밑: 적과 같은 모양 (막대 + 숫자), 색만 초록
    private void BuildHeroHpBar()
    {
        RectTransform bar = new GameObject("HeroHpBar", typeof(RectTransform)).GetComponent<RectTransform>();
        bar.SetParent(heroTransform, false);
        bar.anchorMin = bar.anchorMax = new Vector2(0.5f, 0f);
        bar.pivot = new Vector2(0.5f, 1f);
        bar.anchoredPosition = new Vector2(0, -2);
        bar.sizeDelta = new Vector2(100, 10);

        Image bg = new GameObject("Bg", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image)).GetComponent<Image>();
        bg.rectTransform.SetParent(bar, false);
        bg.rectTransform.anchorMin = Vector2.zero;
        bg.rectTransform.anchorMax = Vector2.one;
        bg.rectTransform.offsetMin = bg.rectTransform.offsetMax = Vector2.zero;
        bg.color = new Color(0.16f, 0.16f, 0.16f);
        bg.raycastTarget = false;

        Image fill = new GameObject("Fill", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image)).GetComponent<Image>();
        fill.rectTransform.SetParent(bar, false);
        fill.rectTransform.anchorMin = Vector2.zero;
        fill.rectTransform.anchorMax = Vector2.one;
        fill.rectTransform.offsetMin = fill.rectTransform.offsetMax = Vector2.zero;
        fill.color = new Color(0.33f, 0.68f, 0.29f);
        fill.raycastTarget = false;
        heroHpFill = fill.rectTransform;

        heroHpText = new GameObject("HeroHpText", typeof(RectTransform), typeof(TextMeshProUGUI)).GetComponent<TextMeshProUGUI>();
        RectTransform tr = heroHpText.rectTransform;
        tr.SetParent(heroTransform, false);
        tr.anchorMin = tr.anchorMax = new Vector2(0.5f, 0f);
        tr.pivot = new Vector2(0.5f, 1f);
        tr.anchoredPosition = new Vector2(0, -14);
        tr.sizeDelta = new Vector2(160, 20);
        heroHpText.fontSize = 18;
        heroHpText.alignment = TextAlignmentOptions.Center;
        heroHpText.color = Color.white;
        heroHpText.raycastTarget = false;
    }

    private void UpdateHeroHpBar(DungeonManager dm)
    {
        if (heroHpFill == null || dm == null || dm.Player == null) return;
        Character p = dm.Player;
        if (p.currentHp == shownHeroHp && p.maxHp == shownHeroMaxHp && p.block == shownHeroBlock) return;
        shownHeroHp = p.currentHp;
        shownHeroMaxHp = p.maxHp;
        shownHeroBlock = p.block;

        heroHpFill.anchorMax = new Vector2(p.maxHp > 0 ? Mathf.Clamp01((float)p.currentHp / p.maxHp) : 0f, 1f);
        heroHpText.text = p.block > 0 ? $"{p.currentHp}/{p.maxHp}  <color=#8fb8ff>방어 {p.block}</color>" : $"{p.currentHp}/{p.maxHp}";
    }
}
