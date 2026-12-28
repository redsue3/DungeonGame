// 길찾기 모음: A*(이동·자동 걷기), 다익스트라 거리 지도(적 AI·통로 파기), 최대 유량(동선 2개 검증).

export const DIRS8 = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
export const DIRS4 = [[1,0],[-1,0],[0,1],[0,-1]];

// 작은 이진 힙
class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v; const top = v[0]; const lk = k.pop(), lv = v.pop();
    if (k.length) {
      let i = 0; const n = k.length;
      while (true) {
        let c = 2 * i + 1; if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c]; v[i] = v[c]; i = c;
      }
      k[i] = lk; v[i] = lv;
    }
    return top;
  }
}

// 대각선 이동은 벽 모서리를 깎지 못한다(양옆 두 칸 중 하나라도 막히면 불가) — 픽셀 던전과 같은 규칙.
export function canStep(passable, x, y, dx, dy) {
  if (!passable(x + dx, y + dy)) return false;
  if (dx !== 0 && dy !== 0) return passable(x + dx, y) && passable(x, y + dy);
  return true;
}

// A*: passable(x,y) → bool, cost(x,y) → 추가 비용(선택). 결과: [[x,y],...] (출발점 제외) 또는 null
export function astar(w, h, sx, sy, tx, ty, passable, opts = {}) {
  const { diag = true, cost = null, maxNodes = 20000, adjacentOk = false } = opts;
  if (sx === tx && sy === ty) return [];
  const N = w * h, g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N); const heap = new Heap();
  const hfn = (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return diag ? Math.max(dx, dy) + 0.41 * Math.min(dx, dy) : dx + dy; };
  const s = sy * w + sx; g[s] = 0; heap.push(hfn(sx, sy), s);
  const dirs = diag ? DIRS8 : DIRS4; let n = 0;
  const goal = (x, y) => (x === tx && y === ty) || (adjacentOk && Math.max(Math.abs(x - tx), Math.abs(y - ty)) === 1);
  const pass = (x, y) => (x === tx && y === ty) ? true : (x >= 0 && y >= 0 && x < w && y < h && passable(x, y));
  while (heap.size) {
    const cur = heap.pop(); if (closed[cur]) continue; closed[cur] = 1;
    const cx = cur % w, cy = (cur / w) | 0;
    if (goal(cx, cy)) {
      const out = []; let c = cur; while (c !== s) { out.push([c % w, (c / w) | 0]); c = from[c]; }
      return out.reverse();
    }
    if (++n > maxNodes) return null;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (!canStep(pass, cx, cy, dx, dy)) continue;
      const ni = ny * w + nx; if (closed[ni]) continue;
      const step = (dx && dy ? 1.001 : 1) + (cost ? cost(nx, ny) : 0);
      const ng = g[cur] + step;
      if (ng < g[ni]) { g[ni] = ng; from[ni] = cur; heap.push(ng + hfn(nx, ny), ni); }
    }
  }
  return null;
}

// 다익스트라 거리 지도: 여러 출발점에서 모든 칸까지의 거리. AI 추적·도망(거리 지도 뒤집기)에 쓴다.
export function distanceMap(w, h, sources, passable, opts = {}) {
  const { diag = true, cost = null, maxDist = Infinity } = opts;
  const d = new Float32Array(w * h).fill(Infinity); const heap = new Heap();
  for (const [x, y, v = 0] of sources) { const i = y * w + x; d[i] = v; heap.push(v, i); }
  const dirs = diag ? DIRS8 : DIRS4;
  const pass = (x, y) => x >= 0 && y >= 0 && x < w && y < h && passable(x, y);
  while (heap.size) {
    const cur = heap.pop(); const cx = cur % w, cy = (cur / w) | 0; const cd = d[cur];
    if (cd > maxDist) continue;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy; if (!canStep(pass, cx, cy, dx, dy)) continue;
      const ni = ny * w + nx; const nd = cd + 1 + (cost ? cost(nx, ny) : 0);
      if (nd < d[ni]) { d[ni] = nd; heap.push(nd, ni); }
    }
  }
  return d;
}

// 정점이 겹치지 않는 경로 개수 (Edmonds–Karp, 정점 분할). 방 그래프에서 입구→출구 동선이 몇 갈래인지 센다.
// adj: Map<node, node[]> (무방향). 반환: { count, paths: [[node,...], ...] }
export function disjointPaths(nodes, adj, s, t, limit = 4) {
  const idx = new Map(nodes.map((n, i) => [n, i])); const n = nodes.length;
  // 정점 i → in = 2i, out = 2i+1, 용량 1 (s, t는 무한)
  const cap = new Map(); const key = (a, b) => a * 4 * n + b; const G = Array.from({ length: 2 * n }, () => []);
  const add = (a, b, c) => { if (!cap.has(key(a, b))) { G[a].push(b); G[b].push(a); cap.set(key(b, a), cap.get(key(b, a)) || 0); } cap.set(key(a, b), (cap.get(key(a, b)) || 0) + c); };
  for (let i = 0; i < n; i++) { const big = (nodes[i] === s || nodes[i] === t) ? 99 : 1; add(2 * i, 2 * i + 1, big); }
  for (const [a, list] of adj) for (const b of list) add(2 * idx.get(a) + 1, 2 * idx.get(b), 1);
  const S = 2 * idx.get(s) + 1, T = 2 * idx.get(t); let flow = 0;
  while (flow < limit) {
    const prev = new Int32Array(2 * n).fill(-1); prev[S] = S; const q = [S];
    while (q.length && prev[T] === -1) { const u = q.shift(); for (const v of G[u]) if (prev[v] === -1 && (cap.get(key(u, v)) || 0) > 0) { prev[v] = u; q.push(v); } }
    if (prev[T] === -1) break;
    for (let v = T; v !== S; v = prev[v]) { const u = prev[v]; cap.set(key(u, v), cap.get(key(u, v)) - 1); cap.set(key(v, u), (cap.get(key(v, u)) || 0) + 1); }
    flow++;
  }
  // 경로 복원: 원래 간선 중 유량이 흐른 것(역방향 잔여 용량 > 0) 따라가기
  const used = new Set();
  for (const [a, list] of adj) for (const b of list) {
    const u = 2 * idx.get(a) + 1, v = 2 * idx.get(b);
    if ((cap.get(key(v, u)) || 0) > 0 && (cap.get(key(u, v)) || 0) === 0) used.add(`${a}>${b}`);
  }
  const paths = [];
  for (let k = 0; k < flow; k++) {
    const p = [s]; let cur = s; let guard = 0;
    while (cur !== t && guard++ < n + 2) {
      const nx = (adj.get(cur) || []).find(b => used.has(`${cur}>${b}`));
      if (nx === undefined) break; used.delete(`${cur}>${nx}`); p.push(nx); cur = nx;
    }
    paths.push(p);
  }
  return { count: flow, paths };
}

export function cheb(ax, ay, bx, by) { return Math.max(Math.abs(ax - bx), Math.abs(ay - by)); }

// 브레즌햄 직선 (발사체·시선)
export function line(x0, y0, x1, y1) {
  const out = []; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy, x = x0, y = y0;
  while (true) { out.push([x, y]); if (x === x1 && y === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } }
  return out;
}
