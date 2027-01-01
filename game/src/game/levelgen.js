// 맵 생성기. 픽셀 던전의 "방을 먼저 놓고 잇는다"는 방식을 따르되 코드는 직접 짰다.
//  1) 방 모양을 고른다: 사각, 타원, 팔각, 십자, ㄱ자, T자, 고리(가운데 기둥), 동굴(세포 자동자), 마름모, 기둥 홀
//  2) 입구와 출구를 고리(loop)의 양 끝에 두고, 위쪽 호와 아래쪽 호에 방을 나눠 놓는다 → 처음부터 동선이 두 갈래
//  3) 가지 방(보물·제단)과 가로지르는 방(8자 모양)을 더한다
//  4) 겹친 방을 밀어내 풀고(분리), 통로는 다익스트라/A*로 판다. 통로끼리는 서로 닿지 못하게 해서 동선이 몰래 합쳐지지 않게 한다
//  5) 방·통로를 노드로 하는 그래프에서 최대 유량으로 입구→출구 "겹치지 않는 동선" 수를 센다. 2개 미만이면 다시 만든다
import { RNG } from '../engine/rng.js';
import { astar, disjointPaths, DIRS4, DIRS8 } from '../engine/path.js';
import { CFG } from './config.js';
import { TIERS } from './data/enemies.js';

export const T = { VOID: 0, WALL: 1, FLOOR: 2, DOOR: 3, WATER: 4, GRASS: 5, ENTRANCE: 6, EXIT: 7, PILLAR: 8, ARCH: 9, CARPET: 10, BRIDGE: 11 };
export const PASSABLE = new Set([T.FLOOR, T.DOOR, T.WATER, T.GRASS, T.ENTRANCE, T.EXIT, T.ARCH, T.CARPET]);

// ───────────── 방 모양 ─────────────
function mask(w, h, fn) { const m = []; for (let y = 0; y < h; y++) { m.push([]); for (let x = 0; x < w; x++) m[y].push(!!fn(x, y)); } return m; }
const SHAPES = {
  rect: (w, h) => mask(w, h, () => true),
  ellipse: (w, h) => mask(w, h, (x, y) => { const dx = (x + 0.5 - w / 2) / (w / 2), dy = (y + 0.5 - h / 2) / (h / 2); return dx * dx + dy * dy <= 1.08; }),
  octagon: (w, h) => { const c = Math.max(1, Math.floor(Math.min(w, h) / 3)); return mask(w, h, (x, y) => { const ex = Math.min(x, w - 1 - x), ey = Math.min(y, h - 1 - y); return ex + ey >= c; }); },
  cross: (w, h) => { const tw = Math.max(3, Math.floor(w / 3)), th = Math.max(3, Math.floor(h / 3)); const x0 = Math.floor((w - tw) / 2), y0 = Math.floor((h - th) / 2); return mask(w, h, (x, y) => (x >= x0 && x < x0 + tw) || (y >= y0 && y < y0 + th)); },
  ell: (w, h, r) => { const cx = Math.floor(w * 0.5), cy = Math.floor(h * 0.5); const q = r.int(0, 3); return mask(w, h, (x, y) => !((q & 1 ? x >= cx : x < w - cx) && (q & 2 ? y >= cy : y < h - cy))); },
  tee: (w, h, r) => { const th = Math.max(2, Math.floor(h / 2.5)), tw = Math.max(3, Math.floor(w / 3)); const x0 = Math.floor((w - tw) / 2); const flip = r.chance(0.5); return mask(w, h, (x, y) => { const yy = flip ? h - 1 - y : y; return yy < th || (x >= x0 && x < x0 + tw); }); },
  ring: (w, h) => { const ix = Math.max(1, Math.floor(w / 3)), iy = Math.max(1, Math.floor(h / 3)); return mask(w, h, (x, y) => !(x >= ix && x < w - ix && y >= iy && y < h - iy)); },
  diamond: (w, h) => mask(w, h, (x, y) => Math.abs(x + 0.5 - w / 2) / (w / 2) + Math.abs(y + 0.5 - h / 2) / (h / 2) <= 1.15),
  cave: (w, h, r) => {
    let m = mask(w, h, (x, y) => { const dx = (x + 0.5 - w / 2) / (w / 2), dy = (y + 0.5 - h / 2) / (h / 2); return r.float() < 0.82 - (dx * dx + dy * dy) * 0.45; });
    for (let it = 0; it < 4; it++) m = mask(w, h, (x, y) => { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const xx = x + i, yy = y + j; if (xx >= 0 && yy >= 0 && xx < w && yy < h && m[yy][xx]) n++; } return m[y][x] ? n >= 4 : n >= 5; });
    return m;
  },
};
const SHAPE_WEIGHTS = [['rect', 3], ['ellipse', 2], ['octagon', 2], ['cross', 1.2], ['ell', 1.2], ['tee', 1], ['ring', 1], ['diamond', 0.8], ['cave', 1.6], ['pillars', 1]];

function largestComponent(m) {
  const h = m.length, w = m[0].length; const seen = mask(w, h, () => false); let best = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!m[y][x] || seen[y][x]) continue; const comp = []; const q = [[x, y]]; seen[y][x] = true;
    while (q.length) { const [cx, cy] = q.pop(); comp.push([cx, cy]); for (const [dx, dy] of DIRS4) { const nx = cx + dx, ny = cy + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h && m[ny][nx] && !seen[ny][nx]) { seen[ny][nx] = true; q.push([nx, ny]); } } }
    if (!best || comp.length > best.length) best = comp;
  }
  const out = mask(w, h, () => false); for (const [x, y] of best || []) out[y][x] = true; return out;
}

function makeRoom(r, type, opts = {}) {
  let shape = opts.shape || r.weighted(SHAPE_WEIGHTS);
  let w = opts.w || r.int(5, 10), h = opts.h || r.int(5, 8);
  if (shape === 'cave') { w = opts.w || r.int(8, 13); h = opts.h || r.int(7, 10); }
  if (shape === 'ring' || shape === 'cross' || shape === 'pillars') { w = Math.max(w, 7); h = Math.max(h, 7); }
  const pillars = [];
  let m;
  if (shape === 'pillars') { m = SHAPES.rect(w, h); for (let y = 2; y < h - 2; y += 2) for (let x = 2; x < w - 2; x += 3) pillars.push([x, y]); }
  else m = SHAPES[shape](w, h, r);
  m = largestComponent(m);
  let cnt = 0; for (const row of m) for (const v of row) if (v) cnt++;
  if (cnt < 12) { shape = 'rect'; m = SHAPES.rect(w, h); }
  return { type, shape, w, h, mask: m, pillars, x: 0, y: 0, links: [], doors: [] };
}

// ───────────── 배치 ─────────────
function separate(rooms, pinned, gap, iters = 400) {
  for (let it = 0; it < iters; it++) {
    let moved = false;
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
      const a = rooms[i], b = rooms[j];
      const ox = Math.min(a.x + a.w + 1 + gap, b.x + b.w + 1 + gap) - Math.max(a.x - 1, b.x - 1);
      const oy = Math.min(a.y + a.h + 1 + gap, b.y + b.h + 1 + gap) - Math.max(a.y - 1, b.y - 1);
      // 겹침: 두 방(벽 포함)의 상자 사이 간격이 gap보다 작음
      const sepX = Math.max(a.x - 1, b.x - 1) - Math.min(a.x + a.w + 1, b.x + b.w + 1);
      const sepY = Math.max(a.y - 1, b.y - 1) - Math.min(a.y + a.h + 1, b.y + b.h + 1);
      if (sepX >= gap || sepY >= gap) continue;
      moved = true;
      const pa = pinned.has(a) ? 0.15 : 1, pb = pinned.has(b) ? 0.15 : 1; const tot = pa + pb;
      if (gap - sepX < gap - sepY) {
        const push = gap - sepX; const dir = (a.x + a.w / 2) < (b.x + b.w / 2) ? -1 : 1;
        a.x += Math.round(dir * push * pa / tot) || dir * (pa >= pb ? 1 : 0); b.x -= Math.round(dir * push * pb / tot) || dir * (pb > pa ? 1 : 0);
      } else {
        const push = gap - sepY; const dir = (a.y + a.h / 2) < (b.y + b.h / 2) ? -1 : 1;
        a.y += Math.round(dir * push * pa / tot) || dir * (pa >= pb ? 1 : 0); b.y -= Math.round(dir * push * pb / tot) || dir * (pb > pa ? 1 : 0);
      }
      void ox; void oy;
    }
    if (!moved) return true;
  }
  return false;
}

// ───────────── 생성 본체 ─────────────
export function generateLevel(seed, tier, floorInTier, opts = {}) {
  const isBoss = floorInTier === CFG.FLOORS_PER_TIER;
  for (let attempt = 0; attempt < 60; attempt++) {
    const r = new RNG(`${seed}:${tier}:${floorInTier}:${attempt}`);
    const lvl = tryBuild(r, tier, floorInTier, isBoss, opts);
    if (lvl) { lvl.attempts = attempt + 1; lvl.seed = seed; return lvl; }
  }
  throw new Error('맵 생성 실패');
}

function tryBuild(r, tier, floorInTier, isBoss, opts) {
  const depth = (tier - 1) * CFG.FLOORS_PER_TIER + floorInTier;
  const loopN = isBoss ? r.int(4, 5) : r.int(6, 8) + Math.min(2, Math.floor(depth / 5));
  const rooms = [];
  const entrance = makeRoom(r, 'entrance', { shape: r.pick(['rect', 'octagon', 'ellipse', 'cave']), w: r.int(5, 7), h: r.int(5, 6) });
  const exit = isBoss ? makeRoom(r, 'boss', { shape: r.pick(['octagon', 'ellipse', 'pillars', 'rect']), w: 13, h: 11 })
                      : makeRoom(r, 'exit', { shape: r.pick(['rect', 'octagon', 'ellipse', 'cave', 'diamond']), w: r.int(5, 8), h: r.int(5, 7) });
  // 고리: 입구(왼쪽, 각도 π) → 위쪽 호 → 출구(오른쪽, 0) → 아래쪽 호 → 입구
  const upper = Math.ceil(loopN / 2), lower = loopN - upper;
  const loop = [entrance];
  const Rx = 13 + loopN * 1.6, Ry = 9 + loopN * 1.0;
  const place = (room, ang, rad = 1) => { room.x = Math.round(Math.cos(ang) * Rx * rad - room.w / 2); room.y = Math.round(Math.sin(ang) * Ry * rad - room.h / 2); room.ang = ang; };
  place(entrance, Math.PI);
  for (let i = 0; i < upper; i++) { const rm = makeRoom(r, 'normal'); place(rm, Math.PI + (Math.PI * (i + 1)) / (upper + 1) + r.float() * 0.2 - 0.1, 0.9 + r.float() * 0.25); loop.push(rm); }
  loop.push(exit); place(exit, 0);
  for (let i = 0; i < lower; i++) { const rm = makeRoom(r, 'normal'); place(rm, (Math.PI * (i + 1)) / (lower + 1) + r.float() * 0.2 - 0.1, 0.9 + r.float() * 0.25); loop.push(rm); }
  rooms.push(...loop);
  const edges = [];
  for (let i = 0; i < loop.length; i++) edges.push([loop[i], loop[(i + 1) % loop.length]]);

  // 8자 가로지르기: 위 호와 아래 호를 가운데 방으로 잇기 (동선이 3갈래 이상이 됨)
  if (!isBoss && r.chance(0.6)) {
    const mid = makeRoom(r, 'normal', { shape: r.pick(['ring', 'cross', 'pillars', 'cave', 'octagon']) }); mid.x = Math.round(-mid.w / 2 + r.int(-3, 3)); mid.y = Math.round(-mid.h / 2); rooms.push(mid);
    edges.push([mid, loop[1 + r.int(0, upper - 1)]]); edges.push([mid, loop[upper + 2 + r.int(0, Math.max(0, lower - 1))] || loop[loop.length - 1]]);
  }
  // 가지 방: 보물, 제단, 희귀 몹 굴, 그냥 막다른 방
  // 제단(유물방)은 보스층에만 꼭 있고, 다른 층은 35% 확률 → 계층마다 1~2개
  const branchTypes = isBoss ? ['shrine'] : ['treasure', ...(r.chance(0.15) ? ['shrine'] : []), ...(r.chance(0.45) ? ['shop'] : []), ...(r.chance(0.5) ? ['normal'] : []), ...(r.chance(0.35) ? ['treasure'] : [])];
  for (const bt of branchTypes) {
    const host = r.pick(loop.filter(x => x !== exit && x !== entrance));
    const br = makeRoom(r, bt, bt === 'treasure' ? { w: r.int(4, 6), h: r.int(4, 5), shape: r.pick(['rect', 'octagon', 'ellipse']) } : (bt === 'shrine' || bt === 'shop') ? { w: r.int(5, 7), h: r.int(5, 7), shape: r.pick(['octagon', 'cross', 'ellipse', 'diamond']) } : {});
    const ang = host.ang + r.float() * 0.6 - 0.3; br.x = Math.round(host.x + host.w / 2 + Math.cos(ang) * 10 - br.w / 2); br.y = Math.round(host.y + host.h / 2 + Math.sin(ang) * 8 - br.h / 2); br.ang = ang;
    rooms.push(br); edges.push([host, br]);
  }
  const pinned = new Set([entrance, exit]);
  if (!separate(rooms, pinned, 3)) return null;

  // 좌표 정리 → 맵 크기
  let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
  for (const rm of rooms) { minx = Math.min(minx, rm.x); miny = Math.min(miny, rm.y); maxx = Math.max(maxx, rm.x + rm.w); maxy = Math.max(maxy, rm.y + rm.h); }
  const PAD = 4; for (const rm of rooms) { rm.x += PAD - minx; rm.y += PAD - miny; }
  const W = maxx - minx + PAD * 2, H = maxy - miny + PAD * 2;
  const tiles = new Uint8Array(W * H); const roomAt = new Int16Array(W * H).fill(-1); const corridor = new Int16Array(W * H).fill(-1);
  const I = (x, y) => y * W + x;
  rooms.forEach((rm, k) => {
    rm.id = k;
    for (let y = 0; y < rm.h; y++) for (let x = 0; x < rm.w; x++) if (rm.mask[y][x]) { tiles[I(rm.x + x, rm.y + y)] = T.FLOOR; roomAt[I(rm.x + x, rm.y + y)] = k; }
  });
  // 벽 고리
  const isInterior = (x, y) => x >= 0 && y >= 0 && x < W && y < H && roomAt[I(x, y)] >= 0;
  const ring = new Int16Array(W * H).fill(-1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!isInterior(x, y)) for (const [dx, dy] of DIRS8) if (isInterior(x + dx, y + dy)) { ring[I(x, y)] = roomAt[I(x + dx, y + dy)]; tiles[I(x, y)] = T.WALL; break; }

  // ── 통로 파기 ──
  const corridorBlock = new Uint8Array(W * H); // 다른 통로 둘레: 통로끼리 닿지 않게
  const usedDoor = new Uint8Array(W * H);
  const doorCandidates = (rm) => {
    const out = [];
    for (let y = rm.y - 1; y <= rm.y + rm.h; y++) for (let x = rm.x - 1; x <= rm.x + rm.w; x++) {
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || ring[I(x, y)] !== rm.id) continue;
      // 정확히 한 방향(상하좌우)으로만 방 안과 닿고, 그 반대쪽이 바깥(빈 곳)인 벽
      const ins = DIRS4.filter(([dx, dy]) => roomAt[I(x + dx, y + dy)] === rm.id);
      if (ins.length !== 1) continue; const [dx, dy] = ins[0]; const ox = x - dx, oy = y - dy;
      if (tiles[I(ox, oy)] !== T.VOID) continue;
      // 옆 벽도 이 방의 벽이어야(모서리 문 방지)
      if (ring[I(x + dy, y + dx)] < 0 && roomAt[I(x + dy, y + dx)] < 0) continue;
      let near = false; for (const [ex, ey] of DIRS8) if (usedDoor[I(x + ex, y + ey)]) near = true; for (const [ex, ey] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (usedDoor[I(x + ex, y + ey)] ) near = true;
      if (near || usedDoor[I(x, y)]) continue;
      out.push({ x, y, ox, oy });
    }
    return out;
  };
  const center = (rm) => [rm.x + rm.w / 2, rm.y + rm.h / 2];
  const corridors = [];
  for (let ei = 0; ei < edges.length; ei++) {
    const [A, B] = edges[ei];
    const [bx, by] = center(B), [ax, ay] = center(A);
    const ca = doorCandidates(A).sort((p, q) => Math.hypot(p.x - bx, p.y - by) - Math.hypot(q.x - bx, q.y - by)).slice(0, 4);
    const cb = doorCandidates(B).sort((p, q) => Math.hypot(p.x - ax, p.y - ay) - Math.hypot(q.x - ax, q.y - ay)).slice(0, 4);
    let done = false;
    for (const da of ca) { for (const db of cb) {
      const passable = (x, y) => {
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return false;
        const i = I(x, y); if (tiles[i] !== T.VOID || corridorBlock[i]) return false;
        return true;
      };
      // 비용: 구불구불하지 않게 직선을 선호하되, 다른 방 벽 바로 옆은 조금 비싸게
      const cost = (x, y) => { let c = 0; for (const [dx, dy] of DIRS4) if (ring[I(x + dx, y + dy)] >= 0) c += 0.4; return c + r.float() * 0.05; };
      const path = (da.ox === db.ox && da.oy === db.oy) ? [] : astar(W, H, da.ox, da.oy, db.ox, db.oy, passable, { diag: false, cost, maxNodes: 40000 });
      if (!path) continue;
      const cells = [[da.ox, da.oy], ...path];
      // 통로가 이 간선과 무관한 방의 문 후보 칸을 지나가면 안 됨: 위 passable이 VOID만 허용하므로 OK
      for (const [x, y] of cells) { tiles[I(x, y)] = T.FLOOR; corridor[I(x, y)] = ei; }
      const doorT = (rm) => (rm.type === 'treasure' || r.chance(0.55)) ? T.DOOR : T.ARCH;
      tiles[I(da.x, da.y)] = doorT(A); tiles[I(db.x, db.y)] = doorT(B); corridor[I(da.x, da.y)] = ei; corridor[I(db.x, db.y)] = ei;
      usedDoor[I(da.x, da.y)] = 1; usedDoor[I(db.x, db.y)] = 1;
      A.doors.push([da.x, da.y]); B.doors.push([db.x, db.y]); A.links.push(B.id); B.links.push(A.id);
      for (const [x, y] of cells) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) corridorBlock[I(x + i, y + j)] = 1;
      corridors.push({ id: ei, a: A.id, b: B.id, cells });
      done = true; break; } if (done) break; }
    if (!done) return null;
  }
  // 통로 벽
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (tiles[I(x, y)] === T.VOID) for (const [dx, dy] of DIRS8) { const t = tiles[I(x + dx, y + dy)]; if (t !== T.VOID && t !== T.WALL) { tiles[I(x, y)] = T.WALL; break; } }

  const lvl = { W, H, tiles, roomAt, corridor, rooms, corridors, tier, floorInTier, isBoss, depth };
  // 방 안 장식(기둥 포함) → 그 다음 검증
  paint(lvl, r);
  const v = verifyRoutes(lvl);
  if (v.count < 2) return null;
  lvl.routes = v;
  return lvl;
}

// ───────────── 칠하기: 물, 풀, 기둥, 계단, 카펫 ─────────────
function paint(lvl, r) {
  const { W, tiles, rooms } = lvl; const I = (x, y) => y * W + x; const tier = TIERS[lvl.tier];
  const deco = new Uint8Array(lvl.W * lvl.H); lvl.deco = deco;
  for (const rm of rooms) {
    const cells = []; for (let y = 0; y < rm.h; y++) for (let x = 0; x < rm.w; x++) if (rm.mask[y][x]) cells.push([rm.x + x, rm.y + y]);
    rm.cells = cells;
    let sx = 0, sy = 0; for (const [x, y] of cells) { sx += x; sy += y; }
    // 방 중심에 가장 가까운 칸
    const c = cells.reduce((best, p) => (Math.hypot(p[0] - sx / cells.length, p[1] - sy / cells.length) < Math.hypot(best[0] - sx / cells.length, best[1] - sy / cells.length) ? p : best), cells[0]);
    rm.center = c;
    const nearDoor = (x, y) => rm.doors.some(([dx, dy]) => Math.abs(dx - x) + Math.abs(dy - y) <= 2);
    if (rm.type === 'entrance') { tiles[I(c[0], c[1])] = T.ENTRANCE; continue; }
    if (rm.type === 'exit') { tiles[I(c[0], c[1])] = T.EXIT; }
    if (rm.type === 'boss') { rm.exitCell = c; }
    if (rm.type === 'shrine' || rm.type === 'shop') { for (const [x, y] of cells) tiles[I(x, y)] = T.CARPET; rm.shrine = c; continue; }
    if (rm.type === 'treasure') { rm.chest = c; continue; }
    // 기둥 홀의 기둥
    for (const [px, py] of rm.pillars) { const x = rm.x + px, y = rm.y + py; if (!nearDoor(x, y)) tiles[I(x, y)] = T.PILLAR; }
    // 물웅덩이·풀숲: 노이즈 덩어리로
    const seed = r.int(0, 1e6);
    if (r.chance(tier.water)) { const ox = r.float() * 50, oy = r.float() * 50; for (const [x, y] of cells) if (tiles[I(x, y)] === T.FLOOR && noise(x * 0.35 + ox, y * 0.35 + oy, seed) > 0.56) tiles[I(x, y)] = T.WATER; }
    // 수풀은 없앴다 (2026-12-30): 시야를 가리는 칸 없이 그냥 걸어 다니는 바닥만 남긴다
    if (false && r.chance(tier.grass)) { const ox = r.float() * 50, oy = r.float() * 50; for (const [x, y] of cells) if (tiles[I(x, y)] === T.FLOOR && noise(x * 0.4 + ox, y * 0.4 + oy, seed + 7) > 0.55) tiles[I(x, y)] = T.GRASS; }
    // 장식(지나갈 수 있음): 1 뼈, 2 잔해, 3 촛대/수정, 4 금화 더미, 5 이끼
    // 소품은 한 방에 한두 종류를 모아 '무슨 일이 있었는지' 보이게 (흩뿌리지 않음)
    const kinds = [r.int(1, 5), r.int(1, 5)];
    for (const [x, y] of cells) if (tiles[I(x, y)] === T.FLOOR && !nearDoor(x, y) && r.chance(0.06)) {
      const k = kinds[r.int(0, 1)]; deco[I(x, y)] = k;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0]]) { const nx = x + dx, ny = y + dy; if (r.chance(0.35) && tiles[I(nx, ny)] === T.FLOOR && !deco[I(nx, ny)]) deco[I(nx, ny)] = k; }
    }
  }
  // 통로에도 가끔 물과 이끼
  for (const cor of lvl.corridors) for (const [x, y] of cor.cells) if (r.chance(tier.water * 0.15) && tiles[I(x, y)] === T.FLOOR) tiles[I(x, y)] = T.WATER;
  void DIRS8;
}
function noise(x, y, s) { // 작은 값 노이즈
  const h = (i, j) => { let n = (i * 374761393 + j * 668265263 + s * 1442695041) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const sm = (t) => t * t * (3 - 2 * t);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * sm(xf) + (c - a) * sm(yf) + (a - b - c + d) * sm(xf) * sm(yf);
}

// ───────────── 검증: 입구→출구 겹치지 않는 동선 수 ─────────────
// 노드 = 방, 통로. 문으로 이어진다. 각 노드는 한 동선만 지날 수 있다(정점 용량 1) → 최대 유량 = 서로 완전히 다른 동선 수.
// 그리고 실제 타일 위에서 각 동선을 A*로 걸어 보아 정말 걸어갈 수 있는지(기둥·물 때문에 막히지 않았는지)까지 확인한다.
export function verifyRoutes(lvl) {
  const { W, H, tiles, rooms, corridors } = lvl; const I = (x, y) => y * W + x;
  const nodes = [...rooms.map(r => `R${r.id}`), ...corridors.map(c => `C${c.id}`)];
  const adj = new Map(nodes.map(n => [n, []]));
  for (const c of corridors) { adj.get(`C${c.id}`).push(`R${c.a}`, `R${c.b}`); adj.get(`R${c.a}`).push(`C${c.id}`); adj.get(`R${c.b}`).push(`C${c.id}`); }
  const ent = rooms.find(r => r.type === 'entrance'), ex = rooms.find(r => r.type === 'exit' || r.type === 'boss');
  const res = disjointPaths(nodes, adj, `R${ent.id}`, `R${ex.id}`, 4);
  // 타일 단위 확인: 각 동선에 속한 칸만 지나서 입구 계단 → 출구 칸까지 갈 수 있는가
  const goal = ex.type === 'boss' ? ex.center : ex.center; const start = ent.center;
  let walkable = 0; const tilePaths = [];
  for (const p of res.paths) {
    const allowedRooms = new Set(p.filter(n => n[0] === 'R').map(n => +n.slice(1)));
    const allowedCor = new Set(p.filter(n => n[0] === 'C').map(n => +n.slice(1)));
    const pass = (x, y) => { const i = I(x, y); const t = tiles[i]; if (t === T.WALL || t === T.VOID || t === T.PILLAR) return false; if (lvl.roomAt[i] >= 0) return allowedRooms.has(lvl.roomAt[i]); if (lvl.corridor[i] >= 0) return allowedCor.has(lvl.corridor[i]); return false; };
    const path = astar(W, H, start[0], start[1], goal[0], goal[1], pass, { diag: true, maxNodes: 60000 });
    if (path) { walkable++; tilePaths.push(path); }
  }
  return { count: Math.min(res.count, walkable), roomRoutes: res.paths, tilePaths };
}
