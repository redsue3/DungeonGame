using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

public static class EnemyRoster
{
    public static readonly string[] Layer1Normal = { "slime", "thief", "bat_swarm", "goblin_scout", "skeleton_soldier" };
    public static readonly string[] Layer2Normal = { "orc", "poison_spider", "orc_grunt", "swamp_viper", "bandit_raider" };
    public static readonly string[] Layer3Normal = { "cursed_warrior", "shadow_witch", "bone_golem", "wraith", "fallen_knight" };

    public static readonly string[] Layer1Elite = { "goblin_elite", "skeleton_elite" };
    public static readonly string[] Layer2Elite = { "dark_mage_elite" };
    public static readonly string[] Layer3Elite = { "death_knight_elite" };

    public static string[] NormalPool(int layer) =>
        layer <= 1 ? Layer1Normal : layer == 2 ? Layer2Normal : Layer3Normal;

    public static string[] ElitePool(int layer) =>
        layer <= 1 ? Layer1Elite : layer == 2 ? Layer2Elite : Layer3Elite;

    public static string PickNormal(int layer, System.Random rng)
    {
        string[] pool = NormalPool(layer);
        return pool[rng.Next(pool.Length)];
    }

    public static string PickElite(int layer, System.Random rng)
    {
        string[] pool = ElitePool(layer);
        return pool[rng.Next(pool.Length)];
    }

    public static string BossId(int layer) =>
        layer <= 1 ? "giant_slime_boss" : layer == 2 ? "orc_warchief_boss" : "demon_lord_boss";
}

public class RoomEnemy
{
    public string enemyId;
    public Enemy enemy;
    public int x, y;
    public int ticksUntilAction;
    public bool IsAlive => enemy != null && enemy.IsAlive;
}

public class RoomNode
{
    public int gx, gy;
    public RoomKind kind;
    public RoomTemplate template;
    public bool[] doors = new bool[4]; // index (int)Dir
    public bool visited, cleared;
    public int distanceFromStart;
    public List<RoomEnemy> enemies = new();
    public List<Vector2Int> items = new();

    public bool HasLivingEnemies => enemies.Any(e => e.IsAlive);

    public bool InBounds(int x, int y) =>
        x >= 0 && x < RoomRules.Width && y >= 0 && y < RoomRules.Height;

    public bool IsFloor(int x, int y)
    {
        if (!InBounds(x, y) || template == null || template.cells == null) return false;
        return template.cells[x, y] == RoomCell.Floor;
    }

    public bool BlocksSight(int x, int y)
    {
        if (!InBounds(x, y) || template == null || template.cells == null) return true;
        return template.cells[x, y] == RoomCell.Rock;
    }

    public RoomEnemy EnemyAt(int x, int y) =>
        enemies.FirstOrDefault(e => e.IsAlive && e.x == x && e.y == y);
}

public class RoomFloor
{
    public int Layer;
    public RoomNode[,] grid = new RoomNode[RoomRules.GridSize, RoomRules.GridSize];
    public List<RoomNode> rooms = new();
    public RoomNode start, boss, current;
    public int playerX, playerY;

    // 비밀방: 격자(grid)와 rooms 목록에 넣지 않아서 지도·미니맵에 나오지 않는다.
    // secretHost의 secretDir 쪽 문 칸은 문이 없는 벽처럼 보이고, 그쪽으로 걸어 들어가면 비밀방으로 넘어간다 (TurnSystem.TryMove).
    // Neighbor()는 비밀방을 돌려주지 않는다. 비밀방에서 나갈 때는 격자에 있는 secretHost가 그대로 이웃이 된다.
    public RoomNode secret, secretHost;
    public Dir secretDir;
    public bool secretFound;

    public RoomNode Neighbor(RoomNode r, Dir d)
    {
        if (r == null) return null;
        Vector2Int off = RoomRules.Offset(d);
        int nx = r.gx + off.x;
        int ny = r.gy + off.y;
        if (nx < 0 || nx >= RoomRules.GridSize || ny < 0 || ny >= RoomRules.GridSize) return null;
        return grid[nx, ny];
    }
}

public static class RoomFloorGenerator
{
    public static RoomFloor Generate(int layer, System.Random rng, List<RoomTemplate> templates)
    {
        int targetCount = RoomRules.RoomCountFor(layer);
        RoomFloor floor = null;
        int maxLayoutTries = 200;
        List<RoomNode> bestRooms = null;

        for (int attempt = 0; attempt < maxLayoutTries; attempt++)
        {
            var tempFloor = new RoomFloor { Layer = layer };
            var placedRooms = new List<RoomNode>();
            var queue = new Queue<RoomNode>();

            int center = RoomRules.GridSize / 2;
            var startNode = new RoomNode { gx = center, gy = center };
            tempFloor.grid[center, center] = startNode;
            placedRooms.Add(startNode);
            queue.Enqueue(startNode);

            while (queue.Count > 0 && placedRooms.Count < targetCount)
            {
                var current = queue.Dequeue();

                var dirs = new List<Dir>(RoomRules.AllDirs);
                Shuffle(dirs, rng);

                foreach (var d in dirs)
                {
                    if (placedRooms.Count >= targetCount) break;

                    Vector2Int off = RoomRules.Offset(d);
                    int nx = current.gx + off.x;
                    int ny = current.gy + off.y;

                    if (nx < 0 || nx >= RoomRules.GridSize || ny < 0 || ny >= RoomRules.GridSize) continue;
                    if (tempFloor.grid[nx, ny] != null) continue;

                    // 이웃 방 개수 확인 (루프/덩어리 방지: 이미 채워진 이웃이 1개 이하일 때만)
                    int filledNeighbors = 0;
                    foreach (var checkDir in RoomRules.AllDirs)
                    {
                        Vector2Int checkOff = RoomRules.Offset(checkDir);
                        int checkX = nx + checkOff.x;
                        int checkY = ny + checkOff.y;
                        if (checkX >= 0 && checkX < RoomRules.GridSize && checkY >= 0 && checkY < RoomRules.GridSize)
                        {
                            if (tempFloor.grid[checkX, checkY] != null)
                                filledNeighbors++;
                        }
                    }

                    if (filledNeighbors <= 1 && rng.NextDouble() < 0.5)
                    {
                        var neighborNode = new RoomNode { gx = nx, gy = ny };
                        tempFloor.grid[nx, ny] = neighborNode;
                        placedRooms.Add(neighborNode);
                        queue.Enqueue(neighborNode);
                    }
                }
            }

            if (bestRooms == null || placedRooms.Count > bestRooms.Count)
            {
                bestRooms = placedRooms;
                floor = tempFloor;
            }

            if (placedRooms.Count >= targetCount)
            {
                floor = tempFloor;
                break;
            }
        }

        floor.rooms = bestRooms;

        // 2. 문 설정
        foreach (var room in floor.rooms)
        {
            foreach (var d in RoomRules.AllDirs)
            {
                var neighbor = floor.Neighbor(room, d);
                if (neighbor != null)
                {
                    room.doors[(int)d] = true;
                }
            }
        }

        // 3. 거리 계산 (BFS) 및 방 종류 배정
        foreach (var r in floor.rooms) { r.distanceFromStart = -1; r.kind = RoomKind.Normal; }   // 기본값(Start)이 남지 않게 전부 일반 방으로 시작
        var startRoom = floor.rooms.First(r => r.gx == RoomRules.GridSize / 2 && r.gy == RoomRules.GridSize / 2);
        floor.start = startRoom;
        startRoom.distanceFromStart = 0;
        startRoom.kind = RoomKind.Start;

        var bfsQueue = new Queue<RoomNode>();
        bfsQueue.Enqueue(startRoom);

        while (bfsQueue.Count > 0)
        {
            var cur = bfsQueue.Dequeue();
            foreach (var d in RoomRules.AllDirs)
            {
                if (!cur.doors[(int)d]) continue;
                var next = floor.Neighbor(cur, d);
                if (next != null && next.distanceFromStart == -1)
                {
                    next.distanceFromStart = cur.distanceFromStart + 1;
                    bfsQueue.Enqueue(next);
                }
            }
        }

        // 막다른 방 찾기 (시작방 제외, 문이 정확히 1개인 방)
        var deadEnds = floor.rooms.Where(r => r != startRoom && CountDoors(r) == 1).ToList();

        // 보스방 선정
        if (deadEnds.Count > 0)
        {
            floor.boss = deadEnds.OrderByDescending(r => r.distanceFromStart).First();
            deadEnds.Remove(floor.boss);
        }
        else
        {
            floor.boss = floor.rooms.Where(r => r != startRoom).OrderByDescending(r => r.distanceFromStart).First();
        }
        floor.boss.kind = RoomKind.Boss;

        // 남은 특수 방 (Shop, Rest, Shrine) 배정
        var specialTypes = new List<RoomKind> { RoomKind.Shop, RoomKind.Rest, RoomKind.Shrine };
        foreach (var stype in specialTypes)
        {
            RoomNode chosen = null;
            if (deadEnds.Count > 0)
            {
                int idx = rng.Next(deadEnds.Count);
                chosen = deadEnds[idx];
                deadEnds.RemoveAt(idx);
            }
            else
            {
                var avail = floor.rooms.Where(r => r != startRoom && r != floor.boss && r.kind == RoomKind.Normal).ToList();
                if (avail.Count > 0)
                {
                    chosen = avail[rng.Next(avail.Count)];
                }
            }

            if (chosen != null)
            {
                chosen.kind = stype;
            }
        }

        // 정예 방 배정 (거리 >= 2인 남은 Normal 방 중 EliteRoomsMin..EliteRoomsMax 개)
        int eliteCount = rng.Next(RoomRules.EliteRoomsMin, RoomRules.EliteRoomsMax + 1);
        var eligibleForElite = floor.rooms
            .Where(r => r != startRoom && r != floor.boss && r.kind == RoomKind.Normal && r.distanceFromStart >= 2)
            .ToList();
        Shuffle(eligibleForElite, rng);

        int elitesAssigned = 0;
        foreach (var r in eligibleForElite)
        {
            if (elitesAssigned >= eliteCount) break;
            r.kind = RoomKind.Elite;
            elitesAssigned++;
        }

        // 4. 템플릿 배정
        foreach (var room in floor.rooms)
        {
            var template = RoomTemplateLibrary.Pick(templates, room.kind, layer, rng);
            if (template == null)
            {
                throw new InvalidOperationException($"No template found for RoomKind {room.kind} on layer {layer}");
            }
            room.template = template;
        }

        // 5. 적 및 아이템 배치
        foreach (var room in floor.rooms)
        {
            if (room.template.itemSpots != null)
                foreach (var pos in room.template.itemSpots) room.items.Add(pos);
            SpawnEnemies(room, layer, rng);
        }

        // 5-1. 비밀방 (지도에 안 나옴)
        PlaceSecretRoom(floor, layer, rng, templates);

        // 6. 초기화 마무리
        floor.start.visited = true;
        floor.current = floor.start;
        floor.playerX = RoomRules.Width / 2;
        floor.playerY = RoomRules.Height / 2;

        return floor;
    }

    // 전투 방(일반·정예·보스)에 틀의 적 자리대로 적을 세운다. 층을 다시 찾아왔을 때 적을 되살리는 데도 쓴다.
    public static void SpawnEnemies(RoomNode room, int layer, System.Random rng)
    {
        // 적 배치
        if (room.kind == RoomKind.Normal || room.kind == RoomKind.Elite)
        {
            bool isEliteRoom = (room.kind == RoomKind.Elite);
            bool firstSpot = true;

            if (room.template.enemySpots != null)
            {
                foreach (var spot in room.template.enemySpots)
                {
                    string enemyId;
                    if (isEliteRoom && firstSpot)
                    {
                        enemyId = EnemyRoster.PickElite(layer, rng);
                        firstSpot = false;
                    }
                    else
                    {
                        enemyId = EnemyRoster.PickNormal(layer, rng);
                    }

                    var enemy = EnemyFactory.Create(enemyId);
                    if (enemy != null)
                    {
                        enemy.x = spot.x;
                        enemy.y = spot.y;
                        room.enemies.Add(new RoomEnemy
                        {
                            enemyId = enemyId,
                            enemy = enemy,
                            x = spot.x,
                            y = spot.y,
                            ticksUntilAction = TurnRules.EnemyTicksPerAction
                        });
                    }
                }
            }

            if (room.template.optionalEnemySpots != null)
            {
                foreach (var spot in room.template.optionalEnemySpots)
                {
                    if (rng.NextDouble() < 0.5)
                    {
                        string enemyId = EnemyRoster.PickNormal(layer, rng);
                        var enemy = EnemyFactory.Create(enemyId);
                        if (enemy != null)
                        {
                            enemy.x = spot.x;
                            enemy.y = spot.y;
                            room.enemies.Add(new RoomEnemy
                            {
                                enemyId = enemyId,
                                enemy = enemy,
                                x = spot.x,
                                y = spot.y,
                                ticksUntilAction = TurnRules.EnemyTicksPerAction
                            });
                        }
                    }
                }
            }
        }
        else if (room.kind == RoomKind.Boss)
        {
            string bossId = EnemyRoster.BossId(layer);
            if (room.template.bossSpots != null)
            {
                foreach (var spot in room.template.bossSpots)
                {
                    var enemy = EnemyFactory.Create(bossId);
                    if (enemy != null)
                    {
                        enemy.x = spot.x;
                        enemy.y = spot.y;
                        room.enemies.Add(new RoomEnemy
                        {
                            enemyId = bossId,
                            enemy = enemy,
                            x = spot.x,
                            y = spot.y,
                            ticksUntilAction = TurnRules.EnemyTicksPerAction
                        });
                    }
                }
            }
        }
    }

    // 문이 없는 빈 격자 칸 중 하나에 비밀방을 붙인다. 시작 방·보스 방에는 붙이지 않는다.
    private static void PlaceSecretRoom(RoomFloor floor, int layer, System.Random rng, List<RoomTemplate> templates)
    {
        var spots = new List<(RoomNode host, Dir dir, int gx, int gy)>();
        foreach (var room in floor.rooms)
        {
            if (room.kind == RoomKind.Start || room.kind == RoomKind.Boss) continue;
            foreach (var d in RoomRules.AllDirs)
            {
                Vector2Int off = RoomRules.Offset(d);
                int nx = room.gx + off.x, ny = room.gy + off.y;
                if (nx < 0 || nx >= RoomRules.GridSize || ny < 0 || ny >= RoomRules.GridSize) continue;
                if (floor.grid[nx, ny] != null) continue;
                spots.Add((room, d, nx, ny));
            }
        }
        if (spots.Count == 0) return;

        var template = RoomTemplateLibrary.Pick(templates, RoomKind.Secret, layer, rng);
        if (template == null) return;

        var pick = spots[rng.Next(spots.Count)];
        var secret = new RoomNode { gx = pick.gx, gy = pick.gy, kind = RoomKind.Secret, template = template, cleared = false };
        secret.doors[(int)RoomRules.Opposite(pick.dir)] = true;
        if (template.itemSpots != null)
            foreach (var pos in template.itemSpots) secret.items.Add(pos);

        floor.secret = secret;
        floor.secretHost = pick.host;
        floor.secretDir = pick.dir;
    }

    // 층을 다시 찾아왔을 때: 잡아 둔 일반·정예 방에 적을 새로 세운다 (보스는 되살리지 않는다)
    public static void Respawn(RoomFloor floor, System.Random rng)
    {
        foreach (var room in floor.rooms)
        {
            if (room.kind != RoomKind.Normal && room.kind != RoomKind.Elite) continue;
            if (room.HasLivingEnemies) continue;
            room.enemies.Clear();
            room.cleared = false;
            SpawnEnemies(room, floor.Layer, rng);
        }
    }

    private static int CountDoors(RoomNode r)
    {
        int count = 0;
        foreach (bool d in r.doors)
            if (d) count++;
        return count;
    }

    private static void Shuffle<T>(List<T> list, System.Random rng)
    {
        for (int i = list.Count - 1; i > 0; i--)
        {
            int j = rng.Next(i + 1);
            (list[i], list[j]) = (list[j], list[i]);
        }
    }
}
