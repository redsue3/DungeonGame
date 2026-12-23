using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

public static class TurnRules {
    public const int EnergyPerTurn = 1, DrawPerTurn = 1, WaitBonusEnergy = 1, EnemyTicksPerAction = 2;
    public const bool LockDoorsWhileEnemies = true;
}

public enum TurnResult { Blocked, Moved, ChangedRoom, PlayedCard, Waited, NotEnoughEnergy, OutOfRange, NoTarget, PlayerDead }

public class TurnSystem {
    private RoomFloor floor;
    private PlayerCharacter player;

    public RoomFloor Floor => floor;
    public PlayerCharacter Player => player;
    public int TurnCount { get; private set; }
    public bool InCombat => floor != null && floor.current != null && floor.current.HasLivingEnemies;

    public event Action<RoomNode> RoomEntered;
    public event Action<RoomNode, List<Enemy>> RoomCleared;
    public event Action PlayerDied;
    public event Action<string> Log;
    public event Action RoundStarted;        // 라운드 경계 (방어도 초기화·독/화상 진행 직후): 유물 OnTurnStart 연결용
    public event Action<Enemy> EnemyDied;    // 적이 죽은 순간: 유물 OnKill 연결용

    public TurnSystem(RoomFloor floor, PlayerCharacter player) {
        this.floor = floor;
        this.player = player;
    }

    public void Begin() {
        if (floor == null || floor.current == null) return;
        EnterRoom(floor.current);
    }

    public static int Chebyshev(int x0, int y0, int x1, int y1) {
        return Math.Max(Math.Abs(x0 - x1), Math.Abs(y0 - y1));
    }

    public TurnResult TryMove(int dx, int dy) {
        if (!player.IsAlive) return TurnResult.PlayerDead;
        if (Math.Abs(dx) + Math.Abs(dy) != 1) return TurnResult.Blocked;

        var room = floor.current;
        if (room == null) return TurnResult.Blocked;

        int targetX = floor.playerX + dx;
        int targetY = floor.playerY + dy;

        foreach (var dir in RoomRules.AllDirs) {
            Vector2Int doorCell = RoomRules.DoorCell(dir);
            if (floor.playerX == doorCell.x && floor.playerY == doorCell.y) {
                Vector2Int offset = RoomRules.Offset(dir);
                if (dx == offset.x && dy == offset.y) {
                    if (!room.doors[(int)dir] && room == floor.secretHost && dir == floor.secretDir && floor.secret != null && !InCombat) {
                        // 문이 없어 보이는 벽으로 걸어 들어가면 숨은 통로가 열린다
                        if (!floor.secretFound) Log?.Invoke("벽 너머로 숨겨진 통로를 찾았다!");
                        floor.secretFound = true;
                        Vector2Int inwardS = RoomRules.InwardCell(RoomRules.Opposite(dir));
                        floor.current = floor.secret;
                        floor.playerX = inwardS.x;
                        floor.playerY = inwardS.y;
                        EnterRoom(floor.secret);
                        EndAction();
                        return TurnResult.ChangedRoom;
                    }
                    if (room.doors[(int)dir]) {
                        if (TurnRules.LockDoorsWhileEnemies && InCombat) {
                            Log?.Invoke("적이 있어 문을 통과할 수 없습니다.");
                            return TurnResult.Blocked;
                        }
                        var nextRoom = floor.Neighbor(room, dir);
                        if (nextRoom == null) return TurnResult.Blocked;

                        Dir oppDir = RoomRules.Opposite(dir);
                        Vector2Int inward = RoomRules.InwardCell(oppDir);
                        floor.current = nextRoom;
                        floor.playerX = inward.x;
                        floor.playerY = inward.y;

                        EnterRoom(nextRoom);
                        EndAction();
                        Log?.Invoke($"방에 입장했습니다: {nextRoom.kind}");
                        return TurnResult.ChangedRoom;
                    }
                }
            }
        }

        if (room.IsFloor(targetX, targetY) && room.EnemyAt(targetX, targetY) == null) {
            floor.playerX = targetX;
            floor.playerY = targetY;
            EndAction();
            return TurnResult.Moved;
        }

        return TurnResult.Blocked;
    }

    private void EnterRoom(RoomNode room) {
        room.visited = true;
        if (room.HasLivingEnemies) {
            player.deck.ResetForBattle();
            int drawCount = Math.Max(0, player.startHandSize - player.deck.GetHand().Count);
            if (drawCount > 0) {
                player.deck.DrawCards(drawCount);
            }
            player.currentCost = player.maxCost;
            foreach (var re in room.enemies) {
                if (re.IsAlive) {
                    re.ticksUntilAction = TurnRules.EnemyTicksPerAction;
                }
            }
            Log?.Invoke("전투가 시작되었습니다!");
        }
        RoomEntered?.Invoke(room);
    }

    public TurnResult TryPlayCard(int handIndex, Enemy target = null) {
        if (!player.IsAlive) return TurnResult.PlayerDead;
        var hand = player.deck.GetHand();
        if (handIndex < 0 || handIndex >= hand.Count) return TurnResult.Blocked;

        Card card = hand[handIndex];
        if (card.cost > player.currentCost) {
            return TurnResult.NotEnoughEnergy;
        }

        bool hasOffense = card.damage > 0 || card.poisonApply > 0 || card.burnApply > 0;
        List<Character> targets = new List<Character>();
        var room = floor.current;

        if (hasOffense) {
            var livingEnemies = room.enemies.Where(e => e.IsAlive).ToList();
            if (livingEnemies.Count == 0) return TurnResult.NoTarget;

            if (card.isAoe) {
                foreach (var re in livingEnemies) {
                    if (Chebyshev(floor.playerX, floor.playerY, re.x, re.y) <= card.attackRange) targets.Add(re.enemy);
                }
                if (targets.Count == 0) return TurnResult.OutOfRange;
            } else {
                Enemy resolvedEnemy = null;
                if (target != null && target.IsAlive) {
                    resolvedEnemy = target;
                } else {
                    var foundRe = livingEnemies.FirstOrDefault(e => e.enemy == target) ?? livingEnemies[0];
                    resolvedEnemy = foundRe.enemy;
                }

                var reMatch = room.enemies.FirstOrDefault(e => e.enemy == resolvedEnemy && e.IsAlive);
                if (reMatch == null) return TurnResult.NoTarget;

                if (Chebyshev(floor.playerX, floor.playerY, reMatch.x, reMatch.y) > card.attackRange) {
                    return TurnResult.OutOfRange;
                }
                targets.Add(resolvedEnemy);
            }
        }

        bool had = InCombat;
        var aliveBefore = room.enemies.Where(e => e.IsAlive).Select(e => e.enemy).ToList();
        player.currentCost -= card.cost;
        player.deck.PlayCard(handIndex, targets, player, player.GetFinalAttackBonus());
        foreach (var e in aliveBefore) if (!e.IsAlive) EnemyDied?.Invoke(e);

        Log?.Invoke($"카드를 사용했습니다: {card.cardName}");

        CheckRoomClear(had);
        EndAction();
        return TurnResult.PlayedCard;
    }

    // 지도에서 고른, 전에 가 본 방으로 바로 간다. 적이 남은 방은 지나가지 못하고, 지나간 방 수만큼 턴(배고픔)이 흐른다.
    public TurnResult TravelTo(RoomNode target) {
        if (!player.IsAlive) return TurnResult.PlayerDead;
        var from = floor.current;
        if (from == null || target == null || target == from || !target.visited || InCombat) return TurnResult.Blocked;

        var path = RoomPath(from, target);
        if (path == null) return TurnResult.Blocked;

        for (int i = 1; i < path.Count; i++) {
            EndAction();
            if (!player.IsAlive) return TurnResult.PlayerDead;
        }

        // 마지막 방에 들어온 방향의 문 안쪽 칸에 선다
        RoomNode prev = path[path.Count - 2];
        Dir enteredFrom = Dir.Up;
        foreach (var d in RoomRules.AllDirs)
            if (floor.Neighbor(target, d) == prev) enteredFrom = d;
        if (prev == floor.secret) enteredFrom = floor.secretDir;   // 비밀방은 격자에 없어서 Neighbor로 안 찾아진다
        Vector2Int inward = RoomRules.InwardCell(enteredFrom);
        floor.current = target;
        floor.playerX = inward.x;
        floor.playerY = inward.y;
        EnterRoom(target);
        return TurnResult.ChangedRoom;
    }

    // 방 사이 최단 경로 (문으로 이어진 방, 가 본 방만, 목적지 말고는 적이 남은 방을 지나지 않는다)
    public List<RoomNode> RoomPath(RoomNode from, RoomNode target) {
        var parent = new Dictionary<RoomNode, RoomNode> { [from] = from };
        var q = new Queue<RoomNode>();
        q.Enqueue(from);
        while (q.Count > 0) {
            var cur = q.Dequeue();
            if (cur == target) break;
            foreach (var d in RoomRules.AllDirs) {
                if (!cur.doors[(int)d]) continue;
                var nb = floor.Neighbor(cur, d);
                if (nb == null || parent.ContainsKey(nb) || !nb.visited) continue;
                if (nb != target && nb.HasLivingEnemies) continue;
                parent[nb] = cur;
                q.Enqueue(nb);
            }
        }
        if (!parent.ContainsKey(target)) return null;
        var path = new List<RoomNode>();
        for (var n = target; n != from; n = parent[n]) path.Add(n);
        path.Add(from);
        path.Reverse();
        return path;
    }

    public TurnResult Wait() {
        if (!player.IsAlive) return TurnResult.PlayerDead;
        player.currentCost = Math.Min(player.maxCost, player.currentCost + TurnRules.WaitBonusEnergy);
        EndAction();
        Log?.Invoke("대기했습니다.");
        return TurnResult.Waited;
    }

    // 층이 바뀌어 이 TurnSystem이 더 쓰이지 않으면 DungeonManager가 부른다
    private bool detached;
    public void Detach() => detached = true;

    private void EndAction() {
        TurnCount++;
        HungerSystem.OnPlayerMove(player);

        bool had = InCombat;
        bool enemiesActed = false;
        var room = floor.current;

        if (room != null && room.HasLivingEnemies) {
            var enemyCopy = new List<RoomEnemy>(room.enemies);
            foreach (var re in enemyCopy) {
                if (!re.IsAlive) continue;
                re.ticksUntilAction--;
                if (re.ticksUntilAction > 0) continue;

                re.ticksUntilAction = TurnRules.EnemyTicksPerAction;
                enemiesActed = true;
                re.enemy.OnTurnStart();
                re.enemy.ResetBlock();

                if (!re.IsAlive) { EnemyDied?.Invoke(re.enemy); continue; }   // 독·화상으로 사망

                EnemyAction next = re.enemy.PeekNextAction();
                bool targetsPlayer = next.intent == EnemyIntent.Attack || next.intent == EnemyIntent.Poison || next.intent == EnemyIntent.Burn;
                bool adjacent = Chebyshev(re.x, re.y, floor.playerX, floor.playerY) <= 1;

                if (targetsPlayer && !adjacent) {
                    StepEnemyToward(room, re, room.enemies);
                    Log?.Invoke($"{re.enemy.characterName}이(가) 접근합니다.");
                } else {
                    EnemyAction action = re.enemy.GetNextAction();
                    re.enemy.ExecuteAction(action, player);
                    Log?.Invoke($"{re.enemy.characterName}의 행동: {action.description}");
                }

                if (!player.IsAlive) {
                    PlayerDied?.Invoke();
                    Log?.Invoke("플레이어가 사망했습니다.");
                    return;
                }
            }
        }

        CheckRoomClear(had);
        if (detached) return;   // 보스 방 클리어로 다음 층이 만들어졌다 - 남은 턴 처리는 새 층의 몫이 아니다

        if (!player.IsAlive) {
            PlayerDied?.Invoke();
            return;
        }

        // 라운드 경계: 적이 행동한 턴(전투 밖에서는 EnemyTicksPerAction 턴마다)에 방어도가 사라지고 독·화상이 진행된다.
        // 방어 카드는 다음 적 행동 한 번을 막고 사라진다 (슬더슬의 한 턴과 같은 길이).
        // 턴마다 에너지 회복은 최대치까지만, 그 뒤 유물(RoundStarted)로 얻는 에너지는 최대치를 넘을 수 있다
        player.currentCost = Math.Max(player.currentCost, Math.Min(player.maxCost, player.currentCost + TurnRules.EnergyPerTurn));

        if (enemiesActed || (!had && TurnCount % TurnRules.EnemyTicksPerAction == 0)) {
            player.OnTurnStart();
            RoundStarted?.Invoke();
            if (!player.IsAlive) {
                PlayerDied?.Invoke();
                return;
            }
        }

        if (player.deck.GetHand().Count < player.startHandSize) {
            int drawAmt = Math.Min(TurnRules.DrawPerTurn, player.startHandSize - player.deck.GetHand().Count);
            if (drawAmt > 0) {
                player.deck.DrawCards(drawAmt);
            }
        }
    }

    private void StepEnemyToward(RoomNode room, RoomEnemy enemy, List<RoomEnemy> allEnemies) {
        var path = BfsPath(room, enemy.x, enemy.y, floor.playerX, floor.playerY, allEnemies);
        if (path != null && path.Count >= 2) {
            var next = path[1];
            enemy.x = next.x;
            enemy.y = next.y;
            enemy.enemy.x = next.x;
            enemy.enemy.y = next.y;
        }
    }

    private List<(int x, int y)> BfsPath(RoomNode room, int sx, int sy, int tx, int ty, List<RoomEnemy> allEnemies) {
        var start = (x: sx, y: sy);
        var goal = (x: tx, y: ty);

        var queue = new Queue<(int x, int y)>();
        var parent = new Dictionary<(int x, int y), (int x, int y)>();
        queue.Enqueue(start);
        parent[start] = start;

        int[] ddx = { 0, 0, 1, -1, 1, 1, -1, -1 };
        int[] ddy = { 1, -1, 0, 0, 1, -1, 1, -1 };

        bool IsWalkable(int cx, int cy, int dx, int dy) {
            int nx = cx + dx, ny = cy + dy;
            if (!room.IsFloor(nx, ny)) return false;
            if (dx != 0 && dy != 0) {
                return room.IsFloor(cx + dx, cy) && room.IsFloor(cx, cy + dy);
            }
            return true;
        }

        while (queue.Count > 0) {
            var cur = queue.Dequeue();
            if (cur == goal) break;

            for (int i = 0; i < ddx.Length; i++) {
                int dx = ddx[i];
                int dy = ddy[i];
                var next = (x: cur.x + dx, y: cur.y + dy);

                if (!IsWalkable(cur.x, cur.y, dx, dy)) continue;
                if (parent.ContainsKey(next)) continue;
                if (next != goal && allEnemies.Any(e => e.IsAlive && e.x == next.x && e.y == next.y)) continue;
                if (next.x == floor.playerX && next.y == floor.playerY && next != goal) continue;

                parent[next] = cur;
                queue.Enqueue(next);
            }
        }

        if (!parent.ContainsKey(goal)) return null;

        var path = new List<(int x, int y)>();
        for (var node = goal; node != start; node = parent[node]) path.Add(node);
        path.Add(start);
        path.Reverse();
        return path;
    }

    private void CheckRoomClear(bool had) {
        var room = floor.current;
        if (room == null) return;
        if (had && !room.HasLivingEnemies && !room.cleared) {
            room.cleared = true;
            var enemiesList = room.enemies.Select(e => e.enemy).ToList();
            RoomCleared?.Invoke(room, enemiesList);
            Log?.Invoke("방의 적을 모두 처치했습니다!");
        }
    }
}
