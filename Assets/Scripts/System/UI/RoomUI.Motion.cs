using UnityEngine;
using UnityEngine.UI;

// 방 화면 캐릭터 움직임: 칸 사이를 통통 뛰어 건너는 걸음, 걷기 프레임, 숨쉬기,
// 공격할 때 앞으로 내딛기, 맞을 때 흔들림. 위치 계산(칸 좌표)은 RoomUI.cs 가 정하고 여기서는 보이는 것만 움직인다.
public partial class RoomUI
{
    private const float StepTime   = 0.14f;   // 한 칸 건너는 시간 (자동 걷기 간격과 같게)
    private const float HopHeight  = 9f;      // 걸음마다 뜨는 높이 (px)
    private const float LungeTime  = 0.2f;    // 공격할 때 앞으로 내딛었다 돌아오는 시간
    private const float LungeDist  = 22f;
    private const float HitTime    = 0.25f;   // 맞았을 때 흔들리는 시간
    private const float SnapDist   = 300f;    // 이보다 멀리 바뀌면 (방 이동 등) 걷지 않고 바로 옮긴다

    private RectTransform heroBody;           // 영웅 그림 (HP 막대는 뒤집히지 않게 부모에 남는다)
    private Vector2 heroStepFrom, heroStepTo;
    private float heroStepT = 1f;
    private float heroWalkPhase;              // 걸은 칸 수 (걷기 프레임 고르기)
    private float heroLungeT = 1f, heroHitT = 1f;
    private Vector2 heroLungeDir;
    private int lastHandCount = -1;

    private static float EaseInOut(float t) => t * t * (3f - 2f * t);

    // 0→1 동안 앞으로 나갔다 돌아오는 거리 (빠르게 나가고 천천히 돌아온다)
    private static float LungeCurve(float t) => t < 0.35f ? t / 0.35f : 1f - (t - 0.35f) / 0.65f;

    private static Vector2 Shake(float t) => t >= 1f ? Vector2.zero : new Vector2(Mathf.Sin(t * 45f) * 5f * (1f - t), 0f);

    // 영웅 그림을 자식으로 옮긴다: 뒤집기·찌그러뜨리기를 그림에만 걸기 위해
    private void BuildHeroBody(GameObject heroObj)
    {
        GameObject body = new GameObject("Body", typeof(RectTransform), typeof(CanvasRenderer), typeof(Image));
        body.transform.SetParent(heroObj.transform, false);
        heroBody = body.GetComponent<RectTransform>();
        heroBody.anchorMin = heroBody.anchorMax = new Vector2(0.5f, 0f);
        heroBody.pivot = new Vector2(0.5f, 0f);
        heroBody.sizeDelta = new Vector2(100, 110);
        heroImage = body.GetComponent<Image>();
        heroImage.preserveAspect = true;
        heroImage.raycastTarget = false;
    }

    // 방이 바뀌었을 때: 걷지 않고 그 자리에 선다
    private void SnapHero(Vector2 pos)
    {
        heroWorldPos = heroStepFrom = heroStepTo = pos;
        heroStepT = 1f;
        heroTransform.anchoredPosition = pos;
    }

    private void AnimateHero(DungeonManager dm)
    {
        if ((heroTargetPos - heroStepTo).sqrMagnitude > 0.01f)
        {
            if ((heroTargetPos - heroWorldPos).magnitude > SnapDist) SnapHero(heroTargetPos);
            else
            {
                heroStepFrom = heroWorldPos;
                heroStepTo = heroTargetPos;
                heroStepT = 0f;
                float dx = heroStepTo.x - heroStepFrom.x;
                if (Mathf.Abs(dx) > 1f) heroFacing = dx > 0 ? 1 : -1;
            }
        }

        float air = 0f;
        if (heroStepT < 1f)
        {
            float dt = Time.deltaTime / StepTime;
            heroStepT = Mathf.Min(1f, heroStepT + dt);
            heroWalkPhase += dt;
            heroWorldPos = Vector2.Lerp(heroStepFrom, heroStepTo, EaseInOut(heroStepT));
            air = Mathf.Sin(heroStepT * Mathf.PI);
        }

        Vector2 offset = Vector2.zero;
        if (heroLungeT < 1f)
        {
            heroLungeT = Mathf.Min(1f, heroLungeT + Time.deltaTime / LungeTime);
            offset += heroLungeDir * LungeDist * LungeCurve(heroLungeT);
        }
        if (heroHitT < 1f)
        {
            heroHitT = Mathf.Min(1f, heroHitT + Time.deltaTime / HitTime);
            offset += Shake(heroHitT);
        }
        heroTransform.anchoredPosition = heroWorldPos + offset;

        // 뜬 동안 위로 늘어나고, 서 있을 때는 천천히 숨쉰다
        float breathe = air > 0f ? 0f : Mathf.Sin(Time.time * 2.6f) * 0.025f;
        heroBody.anchoredPosition = new Vector2(0f, air * HopHeight);
        heroBody.localScale = new Vector3(heroFacing * (1f - air * 0.05f - breathe * 0.5f), 1f + air * 0.07f + breathe, 1f);

        // 걷기 프레임: 걷는 동안 한 칸에 프레임 절반씩 넘기고, 서면 첫 프레임
        Sprite[] frames = SpriteBook.Frames(dm.Player.characterClass.ToString().ToLower() + "_walk_12f");
        if (frames != null && frames.Length > 0)
        {
            int idx = heroStepT < 1f ? Mathf.FloorToInt(heroWalkPhase * frames.Length * 0.5f) % frames.Length : 0;
            heroImage.sprite = frames[idx];
        }
    }

    // 적 하나의 걸음·숨쉬기·공격·흔들림. phase 는 적마다 숨쉬는 박자를 엇갈리게 한다
    private void AnimateEnemy(EntityView ev)
    {
        if ((ev.targetPos - ev.stepTo).sqrMagnitude > 0.01f)
        {
            ev.stepFrom = ev.worldPos;
            ev.stepTo = ev.targetPos;
            ev.stepT = (ev.targetPos - ev.worldPos).magnitude > SnapDist ? 1f : 0f;
            float dx = ev.stepTo.x - ev.stepFrom.x;
            if (Mathf.Abs(dx) > 1f) ev.facing = dx > 0 ? -1 : 1;   // 적 그림은 왼쪽(영웅 쪽)을 보고 그려져 있다
        }

        float air = 0f;
        if (ev.stepT < 1f)
        {
            ev.stepT = Mathf.Min(1f, ev.stepT + Time.deltaTime / StepTime);
            ev.worldPos = Vector2.Lerp(ev.stepFrom, ev.stepTo, EaseInOut(ev.stepT));
            air = Mathf.Sin(ev.stepT * Mathf.PI);
        }
        else ev.worldPos = ev.stepTo;

        Vector2 offset = Vector2.zero;
        if (ev.lungeT < 1f)
        {
            ev.lungeT = Mathf.Min(1f, ev.lungeT + Time.deltaTime / LungeTime);
            offset += ev.lungeDir * LungeDist * LungeCurve(ev.lungeT);
        }
        if (ev.hitT < 1f)
        {
            ev.hitT = Mathf.Min(1f, ev.hitT + Time.deltaTime / HitTime);
            offset += Shake(ev.hitT);
        }
        ev.rect.anchoredPosition = ev.worldPos + offset;

        float breathe = air > 0f ? 0f : Mathf.Sin(Time.time * 2.2f + ev.phase) * 0.03f;
        RectTransform img = ev.image.rectTransform;
        img.anchoredPosition = new Vector2(0f, air * HopHeight);
        img.localScale = new Vector3(ev.facing * (1f - air * 0.05f - breathe * 0.5f), 1f + air * 0.07f + breathe, 1f);
    }

    // 방이 바뀌었을 때 적도 걷지 않고 그 자리에
    private static void SnapEnemy(EntityView ev, Vector2 pos)
    {
        ev.worldPos = ev.targetPos = ev.stepFrom = ev.stepTo = pos;
        ev.stepT = 1f;
        ev.rect.anchoredPosition = pos;
    }

    // 이번 프레임에 손패가 줄었다 = 영웅이 카드를 썼다. 그때 맞은 적 쪽으로 영웅이 내딛는다
    private bool HeroJustPlayedCard(DungeonManager dm)
    {
        int count = dm.Player.deck.GetHand().Count;
        bool played = lastHandCount >= 0 && count < lastHandCount;
        lastHandCount = count;
        return played;
    }

    private void OnEnemyHit(EntityView ev, bool heroAttacked)
    {
        ev.hitT = 0f;
        if (!heroAttacked) return;
        Vector2 d = ev.worldPos - heroWorldPos;
        if (d.sqrMagnitude < 1f) return;
        heroLungeDir = d.normalized;
        heroLungeT = 0f;
        if (Mathf.Abs(d.x) > 1f) heroFacing = d.x > 0 ? 1 : -1;
    }

    // 영웅이 맞으면 가장 가까운 적이 영웅 쪽으로 내딛는다 (누가 때렸는지는 화면용 짐작)
    private void OnHeroHit()
    {
        heroHitT = 0f;
        EntityView nearest = null;
        float best = float.MaxValue;
        foreach (var kv in enemyViews)
        {
            float d = (kv.Value.worldPos - heroWorldPos).sqrMagnitude;
            if (d < best) { best = d; nearest = kv.Value; }
        }
        if (nearest == null || best < 1f) return;
        nearest.lungeDir = (heroWorldPos - nearest.worldPos).normalized;
        nearest.lungeT = 0f;
    }
}
