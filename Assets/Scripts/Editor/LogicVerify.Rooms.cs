using System.Collections.Generic;
using System.Linq;
using UnityEngine;

// 방 격자 + 단일 시간 흐름 검증 (docs/design/room-turn-combat.md)
//   6. 방 틀: rooms.txt 가 오류 없이 읽히고, 모든 방 종류 × 층에 틀이 있는가
//   7. 층 생성: 방 수·종류 개수·문 대칭·연결·보스 막다른 방·적 위치 (층마다 40번)
//   8. 턴: 방 이동, 전투 중 문 잠김, 사거리 밖 카드는 턴을 안 씀(광역 포함), 적은 2턴에 한 번 접근, 대기 에너지, 방 클리어 이벤트
//   9. 카드표: 1코스트 순수 드로우는 2장(자해 카드 빼고), 공격 카드는 사거리 1 이상
public static partial class LogicVerify
{
    private static void CheckRooms()
    {
        CheckRoomTemplates();
        CheckRoomFloors();
        CheckTurnFlow();
        CheckCardTable();
    }

    // ── 9. 카드표 (CardDatabase 위 밸런스 기준) ──
    private static void CheckCardTable()
    {
        var oddDraw = new List<string>();
        var noRange = new List<string>();
        foreach (string id in CardDatabase.AllIds)
        {
            Card c = CardDatabase.Create(id);
            bool pureDraw = c.drawCount > 0 && !c.IsOffense && c.block == 0 && c.healAmount == 0 && c.strengthGain == 0 && c.selfDamage == 0;
            if (pureDraw && c.cost == 1 && c.drawCount != 2) oddDraw.Add($"{c.cardName} {c.drawCount}장");
            if (c.IsOffense && c.attackRange < 1) noRange.Add(c.cardName);
        }
        Check(oddDraw.Count == 0, $"카드표: 1코스트 순수 드로우는 모두 2장 (어긋남: {string.Join(", ", oddDraw)})");
        Check(noRange.Count == 0, $"카드표: 공격 카드는 모두 사거리 1 이상 (없음: {string.Join(", ", noRange)})");
    }

    // ── 6. 방 틀 ──
    private static void CheckRoomTemplates()
    {
        var errors = new List<string>();
        List<RoomTemplate> all = RoomTemplateLibrary.LoadDefault(errors);
        Check(errors.Count == 0 && all.Count > 0, $"방 틀: rooms.txt 오류 없음 ({all.Count}개, 오류 {errors.Count}: {string.Join(" / ", errors.Take(3))})");

        var missing = new List<string>();
        var rng = new System.Random(1);
        foreach (RoomKind kind in System.Enum.GetValues(typeof(RoomKind)))
            for (int layer = 1; layer <= 3; layer++)
                if (RoomTemplateLibrary.Pick(all, kind, layer, rng) == null) missing.Add($"{kind}@{layer}");
        Check(missing.Count == 0, $"방 틀: 모든 종류×층에 틀이 있음 (빠짐: {string.Join(", ", missing)})");
    }

    // ── 7. 층 생성 ──
    private static void CheckRoomFloors()
    {
        List<RoomTemplate> templates = RoomTemplateLibrary.LoadDefault();
        var problems = new List<string>();

        for (int layer = 1; layer <= 3; layer++)
        {
            for (int seed = 0; seed < 40; seed++)
            {
                RoomFloor f = RoomFloorGenerator.Generate(layer, new System.Random(seed * 31 + layer), templates);
                string tag = $"L{layer}#{seed}";

                if (f.rooms.Count != RoomRules.RoomCountFor(layer)) problems.Add($"{tag} 방 {f.rooms.Count}개");
                foreach (RoomKind k in new[] { RoomKind.Start, RoomKind.Boss, RoomKind.Shop, RoomKind.Rest, RoomKind.Shrine })
                {
                    int n = f.rooms.Count(r => r.kind == k);
                    if (n != 1) problems.Add($"{tag} {k} {n}개");
                }
                int elites = f.rooms.Count(r => r.kind == RoomKind.Elite);
                if (elites > RoomRules.EliteRoomsMax) problems.Add($"{tag} 정예 {elites}개");

                // 문 대칭 + 이웃 존재
                foreach (RoomNode r in f.rooms)
                    foreach (Dir d in RoomRules.AllDirs)
                    {
                        RoomNode nb = f.Neighbor(r, d);
                        bool should = nb != null;
                        if (r.doors[(int)d] != should) problems.Add($"{tag} 문 불일치 ({r.gx},{r.gy}) {d}");
                        else if (should && !nb.doors[(int)RoomRules.Opposite(d)]) problems.Add($"{tag} 문 비대칭 ({r.gx},{r.gy}) {d}");
                    }

                // 시작 방에서 모든 방에 닿는가
                var seen = new HashSet<RoomNode> { f.start };
                var q = new Queue<RoomNode>(); q.Enqueue(f.start);
                while (q.Count > 0)
                {
                    RoomNode r = q.Dequeue();
                    foreach (Dir d in RoomRules.AllDirs)
                    {
                        RoomNode nb = r.doors[(int)d] ? f.Neighbor(r, d) : null;
                        if (nb != null && seen.Add(nb)) q.Enqueue(nb);
                    }
                }
                if (seen.Count != f.rooms.Count) problems.Add($"{tag} 닿지 않는 방 {f.rooms.Count - seen.Count}개");

                if (f.boss == null || f.boss.doors.Count(x => x) != 1) problems.Add($"{tag} 보스 방이 막다른 방이 아님");
                if (f.boss != null && f.boss.enemies.Count(e => e.enemy != null && e.enemy.isBoss) != 1) problems.Add($"{tag} 보스 수 이상");

                foreach (RoomNode r in f.rooms)
                {
                    if (r.template == null) { problems.Add($"{tag} 틀 없음"); continue; }
                    bool fightRoom = r.kind == RoomKind.Normal || r.kind == RoomKind.Elite || r.kind == RoomKind.Boss;
                    if (fightRoom != r.HasLivingEnemies) problems.Add($"{tag} {r.kind} 방 적 유무 이상");
                    foreach (RoomEnemy e in r.enemies)
                    {
                        if (!r.IsFloor(e.x, e.y)) problems.Add($"{tag} 적이 바닥 밖 ({e.x},{e.y})");
                        if (e.enemy == null || e.enemy.x != e.x || e.enemy.y != e.y) problems.Add($"{tag} 적 좌표 불일치");
                        foreach (Dir d in RoomRules.AllDirs)
                            if (RoomRules.DoorCell(d) == new Vector2Int(e.x, e.y) || RoomRules.InwardCell(d) == new Vector2Int(e.x, e.y))
                                problems.Add($"{tag} 적이 문 앞에 있음");
                    }
                    if (r.enemies.Select(e => (e.x, e.y)).Distinct().Count() != r.enemies.Count) problems.Add($"{tag} 적 겹침");
                }
            }
        }

        Check(problems.Count == 0, $"층 생성 120회: 방 수·종류·문·연결·적 위치 (문제 {problems.Count}: {string.Join(" / ", problems.Distinct().Take(4))})");
    }

    // ── 8. 턴 흐름 ── 시작 방(빈 방) 오른쪽에 슬라임 한 마리가 있는 전투 방을 붙여서 한 판 돌려 본다
    private static void CheckTurnFlow()
    {
        const string fightRoom =
            "@ name=t types=Normal layers=1 weight=1\n" +
            ".............\n" +
            ".............\n" +
            "..........E..\n" +
            ".....#.......\n" +
            ".............\n" +
            ".............\n" +
            ".............\n";
        const string emptyRoom =
            "@ name=s types=Start layers=1 weight=1\n" +
            ".............\n.............\n.............\n.............\n.............\n.............\n.............\n";

        var errors = new List<string>();
        RoomTemplate tFight = RoomTemplateLibrary.Parse(fightRoom, errors).FirstOrDefault();
        RoomTemplate tEmpty = RoomTemplateLibrary.Parse(emptyRoom, errors).FirstOrDefault();
        if (tFight == null || tEmpty == null) { Check(false, $"턴: 시험용 방 틀 파싱 ({string.Join(" / ", errors)})"); return; }

        var floor = new RoomFloor { Layer = 1 };
        var a = new RoomNode { gx = 3, gy = 3, kind = RoomKind.Start, template = tEmpty };
        var b = new RoomNode { gx = 4, gy = 3, kind = RoomKind.Normal, template = tFight };
        a.doors[(int)Dir.Right] = true;
        b.doors[(int)Dir.Left]  = true;
        floor.grid[3, 3] = a; floor.grid[4, 3] = b;
        floor.rooms.Add(a); floor.rooms.Add(b);
        floor.start = a; floor.current = a; floor.boss = b;
        foreach (Vector2Int s in tFight.enemySpots)
        {
            Enemy e = EnemyFactory.Create("slime");
            e.x = s.x; e.y = s.y;
            b.enemies.Add(new RoomEnemy { enemyId = "slime", enemy = e, x = s.x, y = s.y, ticksUntilAction = TurnRules.EnemyTicksPerAction });
        }
        floor.playerX = 6; floor.playerY = 3;

        PlayerCharacter player = PlayerFactory.Create(CharacterClass.Warrior);
        var ts = new TurnSystem(floor, player);
        int cleared = 0, defeatedCount = 0;
        ts.RoomCleared += (room, list) => { cleared++; defeatedCount = list.Count; };
        ts.Begin();

        // 시작 방 → 오른쪽 문 칸(12,3)까지 6칸, 한 칸 더 가면 옆 방
        bool walked = true;
        for (int i = 0; i < 6; i++) walked &= ts.TryMove(1, 0) == TurnResult.Moved;
        TurnResult enter = ts.TryMove(1, 0);
        Vector2Int inward = RoomRules.InwardCell(Dir.Left);
        Check(walked && enter == TurnResult.ChangedRoom && floor.current == b && floor.playerX == inward.x && floor.playerY == inward.y,
              $"턴: 문 칸에서 바깥쪽으로 가면 옆 방 맞은편 문 안쪽 칸 (결과 {enter}, 위치 {floor.playerX},{floor.playerY})");
        Check(ts.InCombat && player.currentCost == player.maxCost && player.deck.GetHand().Count == player.startHandSize,
              $"턴: 적 방에 들어가면 전투 시작 (에너지 {player.currentCost}/{player.maxCost}, 손패 {player.deck.GetHand().Count}/{player.startHandSize})");

        // 문 칸(0,3)으로 한 칸, 다시 바깥쪽 → 잠김 (턴 안 씀)
        ts.TryMove(-1, 0);
        int turnsBefore = ts.TurnCount;
        TurnResult locked = ts.TryMove(-1, 0);
        Check(locked == TurnResult.Blocked && ts.TurnCount == turnsBefore && floor.current == b,
              $"턴: 전투 중에는 문이 잠기고 턴을 쓰지 않음 (결과 {locked})");

        // 사거리 1 공격 카드를 멀리 있는 적에게 → OutOfRange, 턴 안 씀
        RoomEnemy slime = b.enemies[0];
        List<Card> hand = player.deck.GetHand();
        int atk = hand.FindIndex(c => c.damage > 0 && !c.isAoe && c.attackRange <= 1);
        if (atk >= 0)
        {
            turnsBefore = ts.TurnCount;
            int costBefore = player.currentCost;
            TurnResult far = ts.TryPlayCard(atk, slime.enemy);
            Check(far == TurnResult.OutOfRange && ts.TurnCount == turnsBefore && player.currentCost == costBefore,
                  $"턴: 사거리 밖 카드는 쓰이지 않고 턴도 안 지남 (결과 {far})");
        }
        else Check(false, "턴: 전사 손패에 사거리 1 공격 카드가 없음 (시험 전제 깨짐)");

        // 광역도 사거리가 있다: 붙어 있는 적만 때리는 회오리 베기를 멀리 있는 적에게 → OutOfRange, 턴 안 씀
        {
            hand.Add(CardDatabase.Create("whirlwind"));
            player.currentCost = player.maxCost;
            turnsBefore = ts.TurnCount;
            bool far = TurnSystem.Chebyshev(floor.playerX, floor.playerY, slime.x, slime.y) > 1;
            TurnResult aoe = ts.TryPlayCard(hand.Count - 1);
            Check(far && aoe == TurnResult.OutOfRange && ts.TurnCount == turnsBefore && player.currentCost == player.maxCost,
                  $"턴: 사거리 밖 광역 카드는 쓰이지 않음 (결과 {aoe})");
            hand.RemoveAt(hand.Count - 1);
        }

        // 적은 2턴에 한 번: 대기 1번에는 그대로, 2번째에 공격 의도면 한 칸 다가옴
        player.currentCost = 0;
        int d0 = TurnSystem.Chebyshev(floor.playerX, floor.playerY, slime.x, slime.y);
        ts.Wait();
        int d1 = TurnSystem.Chebyshev(floor.playerX, floor.playerY, slime.x, slime.y);
        Check(player.currentCost == Mathf.Min(player.maxCost, TurnRules.WaitBonusEnergy + TurnRules.EnergyPerTurn),
              $"턴: 대기하면 에너지 +{TurnRules.WaitBonusEnergy}+{TurnRules.EnergyPerTurn} (지금 {player.currentCost})");
        EnemyIntent intent = slime.enemy.PeekNextAction().intent;
        bool targets = intent == EnemyIntent.Attack || intent == EnemyIntent.Poison || intent == EnemyIntent.Burn;
        ts.Wait();
        int d2 = TurnSystem.Chebyshev(floor.playerX, floor.playerY, slime.x, slime.y);
        Check(d1 == d0 && (targets ? d2 == d1 - 1 : d2 == d1),
              $"턴: 적은 {TurnRules.EnemyTicksPerAction}턴에 한 번 행동 (거리 {d0}→{d1}→{d2}, 의도 {intent})");

        // 마지막 적이 (적 차례의 독으로) 죽으면 방 클리어 이벤트 한 번, 문이 열림
        slime.enemy.currentHp = 1;
        slime.enemy.block = 0;
        slime.enemy.poisonStack = 3;
        ts.Wait();
        ts.Wait();
        Check(cleared == 1 && defeatedCount == 1 && b.cleared && !ts.InCombat,
              $"턴: 방 클리어 이벤트 1번 (횟수 {cleared}, 처치 {defeatedCount})");
        TurnResult leave = ts.TryMove(-1, 0);
        Check(leave == TurnResult.ChangedRoom && floor.current == a, $"턴: 클리어 후 문으로 나갈 수 있음 (결과 {leave})");
    }
}
