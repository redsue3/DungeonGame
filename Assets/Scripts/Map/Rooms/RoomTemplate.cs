using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

public enum RoomKind { Start, Normal, Elite, Boss, Shop, Rest, Shrine, Secret }   // Secret: 지도에 안 나오는 숨은 방 (층 이동 제단)
public enum RoomCell { Floor, Rock, Pit }
public enum Dir { Up, Down, Left, Right }

public static class RoomRules {
    public const int Width = 13, Height = 7, GridSize = 7;
    public static readonly int[] RoomsPerLayer = { 10, 11, 12 };
    public const int EliteRoomsMin = 1, EliteRoomsMax = 2;

    public static int RoomCountFor(int layer) {
        int idx = Mathf.Clamp(layer - 1, 0, RoomsPerLayer.Length - 1);
        return RoomsPerLayer[idx];
    }

    public static Vector2Int DoorCell(Dir d) {
        return d switch {
            Dir.Up => new Vector2Int(6, 0),
            Dir.Down => new Vector2Int(6, 6),
            Dir.Left => new Vector2Int(0, 3),
            Dir.Right => new Vector2Int(12, 3),
            _ => Vector2Int.zero
        };
    }

    public static Vector2Int InwardCell(Dir d) {
        return d switch {
            Dir.Up => new Vector2Int(6, 1),
            Dir.Down => new Vector2Int(6, 5),
            Dir.Left => new Vector2Int(1, 3),
            Dir.Right => new Vector2Int(11, 3),
            _ => Vector2Int.zero
        };
    }

    public static Dir Opposite(Dir d) {
        return d switch {
            Dir.Up => Dir.Down,
            Dir.Down => Dir.Up,
            Dir.Left => Dir.Right,
            Dir.Right => Dir.Left,
            _ => d
        };
    }

    public static Vector2Int Offset(Dir d) {
        return d switch {
            Dir.Up => new Vector2Int(0, -1),
            Dir.Down => new Vector2Int(0, 1),
            Dir.Left => new Vector2Int(-1, 0),
            Dir.Right => new Vector2Int(1, 0),
            _ => Vector2Int.zero
        };
    }

    public static readonly Dir[] AllDirs = { Dir.Up, Dir.Down, Dir.Left, Dir.Right };
}

public class RoomTemplate {
    public string name;
    public HashSet<RoomKind> kinds = new();
    public HashSet<int> layers = new();
    public int weight = 1;
    public RoomCell[,] cells = new RoomCell[RoomRules.Width, RoomRules.Height];
    public List<Vector2Int> enemySpots = new(), optionalEnemySpots = new(), bossSpots = new(), itemSpots = new();

    public RoomTemplate Flipped(bool flipX, bool flipY) {
        RoomTemplate clone = new RoomTemplate();
        clone.name = name;
        if (flipX) clone.name += "_fx";
        if (flipY) clone.name += "_fy";

        clone.kinds = new HashSet<RoomKind>(kinds);
        clone.layers = new HashSet<int>(layers);
        clone.weight = weight;

        for (int x = 0; x < RoomRules.Width; x++) {
            for (int y = 0; y < RoomRules.Height; y++) {
                int nx = flipX ? RoomRules.Width - 1 - x : x;
                int ny = flipY ? RoomRules.Height - 1 - y : y;
                clone.cells[nx, ny] = cells[x, y];
            }
        }

        Vector2Int TransformPos(Vector2Int p) {
            int nx = flipX ? RoomRules.Width - 1 - p.x : p.x;
            int ny = flipY ? RoomRules.Height - 1 - p.y : p.y;
            return new Vector2Int(nx, ny);
        }

        clone.enemySpots = enemySpots.Select(TransformPos).ToList();
        clone.optionalEnemySpots = optionalEnemySpots.Select(TransformPos).ToList();
        clone.bossSpots = bossSpots.Select(TransformPos).ToList();
        clone.itemSpots = itemSpots.Select(TransformPos).ToList();

        return clone;
    }
}

public static class RoomTemplateLibrary {
    private static List<RoomTemplate> cachedTemplates = null;

    public static List<RoomTemplate> Parse(string text, List<string> errors) {
        List<RoomTemplate> templates = new List<RoomTemplate>();
        if (string.IsNullOrEmpty(text)) return templates;

        string[] lines = text.Replace("\r", "").Split('\n');
        RoomTemplate current = null;
        List<string> currentRows = new List<string>();

        void FinalizeCurrent() {
            if (current != null) {
                if (currentRows.Count != RoomRules.Height) {
                    errors?.Add($"방 틀 '{current.name}': 행 개수가 {RoomRules.Height}개가 아님 (현재 {currentRows.Count}개)");
                } else {
                    bool rowError = false;
                    for (int y = 0; y < RoomRules.Height; y++) {
                        string rowStr = currentRows[y];
                        if (rowStr.Length != RoomRules.Width) {
                            errors?.Add($"방 틀 '{current.name}': {y}번째 줄의 너비가 {RoomRules.Width}가 아님 (현재 {rowStr.Length})");
                            rowError = true;
                            break;
                        }
                    }

                    if (!rowError) {
                        for (int y = 0; y < RoomRules.Height; y++) {
                            string rowStr = currentRows[y];
                            for (int x = 0; x < RoomRules.Width; x++) {
                                char c = rowStr[x];
                                switch (c) {
                                    case '.':
                                        current.cells[x, y] = RoomCell.Floor;
                                        break;
                                    case '#':
                                        current.cells[x, y] = RoomCell.Rock;
                                        break;
                                    case '~':
                                        current.cells[x, y] = RoomCell.Pit;
                                        break;
                                    case 'E':
                                        current.cells[x, y] = RoomCell.Floor;
                                        current.enemySpots.Add(new Vector2Int(x, y));
                                        break;
                                    case 'e':
                                        current.cells[x, y] = RoomCell.Floor;
                                        current.optionalEnemySpots.Add(new Vector2Int(x, y));
                                        break;
                                    case 'B':
                                        current.cells[x, y] = RoomCell.Floor;
                                        current.bossSpots.Add(new Vector2Int(x, y));
                                        break;
                                    case '*':
                                        current.cells[x, y] = RoomCell.Floor;
                                        current.itemSpots.Add(new Vector2Int(x, y));
                                        break;
                                    default:
                                        errors?.Add($"방 틀 '{current.name}': 알 수 없는 문자 '{c}' ({x}, {y})");
                                        break;
                                }
                            }
                        }
                        templates.Add(current);
                    }
                }
                current = null;
                currentRows.Clear();
            }
        }

        foreach (var rawLine in lines) {
            string line = rawLine.Trim();
            if (string.IsNullOrEmpty(line) || line.StartsWith("#")) continue;

            if (line.StartsWith("@")) {
                FinalizeCurrent();
                current = new RoomTemplate();
                string header = line.Substring(1).Trim();
                string[] tokens = header.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries);

                foreach (var token in tokens) {
                    string[] kv = token.Split('=');
                    if (kv.Length != 2) continue;
                    string key = kv[0].Trim().ToLower();
                    string val = kv[1].Trim();

                    if (key == "name") {
                        current.name = val;
                    } else if (key == "types") {
                        foreach (var tStr in val.Split(',')) {
                            if (Enum.TryParse<RoomKind>(tStr.Trim(), true, out var kind)) {
                                current.kinds.Add(kind);
                            }
                        }
                    } else if (key == "layers") {
                        foreach (var lStr in val.Split(',')) {
                            if (int.TryParse(lStr.Trim(), out var l)) {
                                current.layers.Add(l);
                            }
                        }
                    } else if (key == "weight") {
                        if (int.TryParse(val, out var w)) {
                            current.weight = w;
                        }
                    }
                }
            } else {
                if (current != null) {
                    currentRows.Add(rawLine);
                }
            }
        }
        FinalizeCurrent();

        return templates;
    }

    public static bool Validate(RoomTemplate t, List<string> errors) {
        bool valid = true;
        string prefix = $"방 틀 검증 실패 ('{t.name}'): ";

        if (t.kinds.Count == 0) {
            errors?.Add(prefix + "종류(kinds)가 지정되지 않았습니다.");
            valid = false;
        }
        if (t.layers.Count == 0) {
            errors?.Add(prefix + "층(layers)이 지정되지 않았습니다.");
            valid = false;
        }
        if (t.weight < 1) {
            errors?.Add(prefix + "가중치(weight)는 1 이상이어야 합니다.");
            valid = false;
        }

        HashSet<Vector2Int> allSpots = new HashSet<Vector2Int>();
        foreach (var p in t.enemySpots) allSpots.Add(p);
        foreach (var p in t.optionalEnemySpots) allSpots.Add(p);
        foreach (var p in t.bossSpots) allSpots.Add(p);
        foreach (var p in t.itemSpots) allSpots.Add(p);

        foreach (var dir in RoomRules.AllDirs) {
            Vector2Int door = RoomRules.DoorCell(dir);
            Vector2Int inward = RoomRules.InwardCell(dir);

            if (t.cells[door.x, door.y] != RoomCell.Floor) {
                errors?.Add(prefix + $"문 칸 {dir} {door}이(가) 바닥('.')이 아닙니다.");
                valid = false;
            }
            if (t.cells[inward.x, inward.y] != RoomCell.Floor) {
                errors?.Add(prefix + $"안쪽 칸 {dir} {inward}이(가) 바닥('.')이 아닙니다.");
                valid = false;
            }
            if (allSpots.Contains(door) || allSpots.Contains(inward)) {
                errors?.Add(prefix + $"문 또는 안쪽 칸 {dir}에 적/아이템 스폿이 겹칩니다.");
                valid = false;
            }
        }

        Vector2Int startBfs = RoomRules.DoorCell(Dir.Up);
        if (t.cells[startBfs.x, startBfs.y] == RoomCell.Floor) {
            HashSet<Vector2Int> visited = new HashSet<Vector2Int>();
            Queue<Vector2Int> queue = new Queue<Vector2Int>();
            queue.Enqueue(startBfs);
            visited.Add(startBfs);

            while (queue.Count > 0) {
                var cur = queue.Dequeue();
                foreach (var dir in RoomRules.AllDirs) {
                    var next = cur + RoomRules.Offset(dir);
                    if (next.x >= 0 && next.x < RoomRules.Width && next.y >= 0 && next.y < RoomRules.Height) {
                        if (t.cells[next.x, next.y] == RoomCell.Floor && !visited.Contains(next)) {
                            visited.Add(next);
                            queue.Enqueue(next);
                        }
                    }
                }
            }

            for (int x = 0; x < RoomRules.Width; x++) {
                for (int y = 0; y < RoomRules.Height; y++) {
                    if (t.cells[x, y] == RoomCell.Floor) {
                        Vector2Int p = new Vector2Int(x, y);
                        if (!visited.Contains(p)) {
                            errors?.Add(prefix + $"모든 바닥이 이어져 있지 않습니다. 고립된 바닥: {p}");
                            valid = false;
                            break;
                        }
                    }
                }
                if (!valid) break;
            }
        }

        if (t.kinds.Contains(RoomKind.Boss) && t.bossSpots.Count == 0) {
            errors?.Add(prefix + "보스 방인데 bossSpot('B')이 없습니다.");
            valid = false;
        }

        if ((t.kinds.Contains(RoomKind.Normal) || t.kinds.Contains(RoomKind.Elite)) && t.enemySpots.Count == 0 && t.optionalEnemySpots.Count == 0) {
            errors?.Add(prefix + "전투 방인데 enemySpot('E' 또는 'e')이 없습니다.");
            valid = false;
        }

        return valid;
    }

    public static List<RoomTemplate> LoadDefault(List<string> errors = null) {
        if (cachedTemplates != null) return cachedTemplates;

        if (errors == null) errors = new List<string>();
        cachedTemplates = new List<RoomTemplate>();

        TextAsset ta = Resources.Load<TextAsset>("RoomTemplates/rooms");
        if (ta == null) {
            Debug.LogWarning("RoomTemplateLibrary: Resources/RoomTemplates/rooms.txt 파일을 찾을 수 없습니다.");
            errors.Add("Resources/RoomTemplates/rooms.txt 파일을 찾을 수 없습니다.");
            return cachedTemplates;
        }

        var parsed = Parse(ta.text, errors);
        foreach (var t in parsed) {
            if (Validate(t, errors)) {
                cachedTemplates.Add(t);
            }
        }

        foreach (var err in errors) {
            Debug.LogWarning(err);
        }

        return cachedTemplates;
    }

    public static RoomTemplate Pick(List<RoomTemplate> all, RoomKind kind, int layer, System.Random rng) {
        if (all == null || all.Count == 0) return null;

        var candidates = all.Where(t => t.kinds.Contains(kind) && t.layers.Contains(layer)).ToList();
        if (candidates.Count == 0) return null;

        int totalWeight = candidates.Sum(t => t.weight);
        int roll = rng.Next(totalWeight);
        int currentWeightSum = 0;

        RoomTemplate chosen = candidates[0];
        foreach (var t in candidates) {
            currentWeightSum += t.weight;
            if (roll < currentWeightSum) {
                chosen = t;
                break;
            }
        }

        bool flipX = rng.Next(2) == 1;
        bool flipY = rng.Next(2) == 1;

        return chosen.Flipped(flipX, flipY);
    }
}
