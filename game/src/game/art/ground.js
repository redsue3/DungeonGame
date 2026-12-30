// 바닥 위 덧칠 (procedural noise)
// 타일 그림은 몇 가지 변형을 돌려 쓰기 때문에 같은 무늬가 반복되어 보인다.
// 여기서는 칸이 아닌 "맵 전체 좌표"로 노이즈를 계산해, 이끼·흙·얼룩·금·벽 밑 그늘·수풀이
// 칸 경계를 넘어 자연스럽게 이어지도록 덧칠한다. 8×8칸 단위로 구워 두고 필요할 때만 만든다.
import { fbm, vnoise, bayer } from '../../engine/pixel.js';
import { hash2 } from '../../engine/rng.js';
import { T } from '../levelgen.js';
import { CFG } from '../config.js';

const S = CFG.TILE, C = 8, CP = C * S, R = 2; // R: 노이즈 계산 단위(2px 덩어리 = 픽셀아트 느낌)
const FLOORISH = new Set([T.FLOOR, T.PILLAR, T.GRASS, T.DOOR, T.ARCH]);

// 도메인 워프 fbm: 노이즈 좌표를 다른 노이즈로 비틀어 물 흐른 자국 같은 유기적인 모양을 만든다
function warp(x, y, s) { const qx = fbm(x, y, s, 3), qy = fbm(x + 5.2, y + 1.3, s + 7, 3); return fbm(x + qx * 2.2, y + qy * 2.2, s + 13, 4); }
// 셀(보로노이) 노이즈 F2-F1: 값이 작은 곳이 셀 경계 = 돌 금
function cells(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y); let f1 = 9, f2 = 9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const cx = ix + dx, cy = iy + dy; const px = cx + hash2(cx, cy, s), py = cy + hash2(cx, cy, s + 1);
    const d = Math.hypot(px - x, py - y); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return f2 - f1;
}
// 2026-12-30: SD 픽셀 캐릭터에 맞춰 바닥을 깔끔하게. 이끼·흙 얼룩은 끄고 벽 밑 그늘과 옅은 얼룩, 드문 금만 남긴다
const LOOK = {
  sewer:  { moss: 0, dirt: 0, wet: 0.2, crack: 0.2, grass: 0 },
  camp:   { moss: 0, dirt: 0, wet: 0.1, crack: 0.15, grass: 0 },
  crypt:  { moss: 0, dirt: 0, wet: 0.12, crack: 0.25, grass: 0 },
  cursed: { moss: 0, dirt: 0, wet: 0.2, crack: 0.25, grass: 0 },
  vault:  { moss: 0, dirt: 0, wet: 0, crack: 0.1, grass: 0 },
};

export class Ground {
  constructor() { this.chunks = new Map(); this.key = null; }
  reset() { this.chunks.clear(); }
  // 보이는 칸마다 덧칠 조각을 그린다. 아직 안 구운 덩어리는 한 프레임에 2개까지만 굽는다.
  draw(ctx, g, pal, x0, y0, x1, y1, seen) {
    const L = g.level; if (L !== this.key) { this.key = L; this.reset(); }
    let budget = 1;
    for (let cy = Math.floor(y0 / C); cy <= Math.floor(y1 / C); cy++) for (let cx = Math.floor(x0 / C); cx <= Math.floor(x1 / C); cx++) {
      const sig = this.sig(g, cx, cy); let ch = this.chunks.get(cx + ',' + cy);
      if (!ch || ch.sig !== sig) { if (budget-- <= 0) continue; ch = { sig, cv: this.bake(g, pal, cx, cy) }; this.chunks.set(cx + ',' + cy, ch); }
      for (let ty = cy * C; ty < cy * C + C; ty++) for (let tx = cx * C; tx < cx * C + C; tx++) {
        if (tx < x0 || tx > x1 || ty < y0 || ty > y1 || tx >= L.W || ty >= L.H || !seen(tx, ty)) continue;
        ctx.drawImage(ch.cv, (tx - cx * C) * S, (ty - cy * C) * S, S, S, tx * S, ty * S, S, S);
      }
    }
  }
  // 밟힌 풀이 바뀌면 그 덩어리만 다시 굽는다
  sig(g, cx, cy) { const L = g.level; let s = 0; for (let y = cy * C; y < cy * C + C && y < L.H; y++) for (let x = cx * C; x < cx * C + C && x < L.W; x++) if (g.trampled[y * L.W + x]) s = (s * 31 + y * L.W + x) | 0; return s; }

  bake(g, pal, cx, cy) {
    const L = g.level; const cv = document.createElement('canvas'); cv.width = cv.height = CP; const c2 = cv.getContext('2d');
    const img = c2.createImageData(CP, CP); const D = img.data; const lk = LOOK[pal.name] || LOOK.sewer; const seed = (Number(g.seed) || 7) % 9973 + (g.depth || 1) * 101;
    const tile = (x, y) => (x < 0 || y < 0 || x >= L.W || y >= L.H) ? T.VOID : L.tiles[y * L.W + x];
    const solid = (x, y) => { const t = tile(x, y); return t === T.WALL || t === T.VOID; };
    const grassAt = (x, y) => tile(x, y) === T.GRASS;
    const put = (px, py, rgb, a) => { if (px < 0 || py < 0 || px >= CP || py >= CP) return; const i = (py * CP + px) * 4; const A = D[i + 3] / 255; const na = a + A * (1 - a); if (na <= 0) return;
      for (let k = 0; k < 3; k++) D[i + k] = Math.round((rgb[k] * a + D[i + k] * A * (1 - a)) / na); D[i + 3] = Math.round(na * 255); };
    const moss = pal.moss, dirt = pal.mortar, gr = pal.grass, dark = [0, 0, 0];
    const blades = [];
    for (let py = 0; py < CP; py += R) for (let px = 0; px < CP; px += R) {
      const tx = cx * C + Math.floor(px / S), ty = cy * C + Math.floor(py / S); const t = tile(tx, ty); if (!FLOORISH.has(t)) continue;
      const lx = px % S, ly = py % S; const wx = (cx * CP + px) / S, wy = (cy * CP + py) / S;
      // 1) 벽 밑·모서리 그늘 (벽에 가까울수록 어둡고 지저분)
      let d = 99; if (solid(tx, ty - 1)) d = Math.min(d, ly); if (solid(tx, ty + 1)) d = Math.min(d, S - ly); if (solid(tx - 1, ty)) d = Math.min(d, lx); if (solid(tx + 1, ty)) d = Math.min(d, S - lx);
      if (solid(tx - 1, ty - 1)) d = Math.min(d, Math.hypot(lx, ly)); if (solid(tx + 1, ty - 1)) d = Math.min(d, Math.hypot(S - lx, ly));
      const edge = Math.max(0, 1 - d / 16) + (fbm(wx * 3, wy * 3, seed + 3, 2) - 0.5) * 0.4;
      let a = 0, col = null;
      if (edge > 0.25) { col = dark; a = Math.min(0.42, (edge - 0.25) * 0.6); }
      // 2) 넓게 번진 얼룩(물기·그을음): 방 전체 색을 조금씩 다르게
      const w = warp(wx * 0.22, wy * 0.22, seed); if (w > 0.56 && lk.wet) { const k = Math.min(1, (w - 0.56) * 6); const ca = k * 0.16 * lk.wet * 2; if (ca > a) { col = dark; a = ca; } }
      // 3) 이끼·흙 덩어리: 도메인 워프로 칸을 넘어 흘러간다. 경계는 4×4 디더로 픽셀아트답게
      const m = warp(wx * 0.45 + 11, wy * 0.45, seed + 29) + edge * 0.1; const th = 0.7 - lk.moss * 0.1;
      if (lk.moss && m > th - 0.03 * (bayer(px >> 1, py >> 1) - 0.5) * 2) { const k = Math.min(1, (m - th) * 8); const sp = fbm(wx * 7, wy * 7, seed + 31, 2); col = moss[sp > 0.62 ? 3 : sp < 0.4 ? 0 : k > 0.5 ? 2 : 1]; a = 0.4 + k * 0.3; }
      else { const dd = warp(wx * 0.6 - 7, wy * 0.6, seed + 41); if (lk.dirt && dd > 0.68 - lk.dirt * 0.08 && fbm(wx * 9, wy * 9, seed + 43, 2) < 0.3 + (dd - 0.66) * 4) { col = dirt[3]; a = 0.35; } }
      // 4) 금: 셀 노이즈 경계 중 일부만 (큰 노이즈가 높은 곳)
      if (lk.crack && fbm(wx * 0.7, wy * 0.7, seed + 57, 2) > 0.64 - lk.crack * 0.04 && cells(wx * 1.3, wy * 1.3, seed + 61) < 0.035) { col = dirt[0]; a = 0.55; }
      // 5) 자갈
      if (hash2(cx * CP + px, cy * CP + py, seed + 71) > 0.9975) { col = dirt[4]; a = 0.9; }
      if (col) for (let yy = 0; yy < R; yy++) for (let xx = 0; xx < R; xx++) put(px + xx, py + yy, col, a);
      // 6) 수풀 밀도: 풀 칸 가운데는 빽빽하고, 경계는 노이즈로 들쭉날쭉하게 이웃 칸까지 번진다
      if (t === T.FLOOR || t === T.GRASS || t === T.PILLAR) {
        let gd = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!grassAt(tx + dx, ty + dy)) continue;
          const ex = Math.max(0, dx < 0 ? -lx : dx > 0 ? lx - S : 0, (dx === 0 ? 0 : 0)), ey = Math.max(0, dy < 0 ? -ly : dy > 0 ? ly - S : 0);
          const ddx = dx === 0 ? 0 : dx < 0 ? lx : S - lx, ddy = dy === 0 ? 0 : dy < 0 ? ly : S - ly; void ex; void ey;
          const dist = Math.hypot(ddx, ddy); gd = Math.max(gd, 1 - dist / 22); }
        gd += (fbm(wx * 1.7, wy * 1.7, seed + 83, 3) - 0.5) * 0.9;
        if (gd > 0.35 && hash2(cx * CP + px, cy * CP + py, seed + 89) < 0.09 * lk.grass * Math.min(1, gd)) blades.push([px + (hash2(px, py, 3) * R | 0), py, gd, wx, wy, g.trampled[ty * L.W + tx]]);
      }
    }
    // 풀잎은 아래쪽(가까운) 것을 나중에 그려 겹침이 자연스럽게
    blades.sort((a, b) => a[1] - b[1]);
    for (const [bx, by, gd, wx, wy, tr] of blades) {
      const h = tr ? 3 + (hash2(bx, by, 5) * 4 | 0) : Math.round(8 + Math.min(1, gd) * 14 + vnoise(wx * 3, wy * 3, seed + 97) * 8);
      const lean = (fbm(wx * 0.5, wy * 0.5, seed + 101, 2) - 0.5) * (tr ? 14 : 9) + (hash2(bx, by, 7) - 0.5) * 3;
      const hue = vnoise(wx * 0.9, wy * 0.9, seed + 103); // 군락마다 색조가 조금씩 다르다
      for (let i = 0; i < h; i++) { const k = i / h; const xx = Math.round(bx + lean * k * k), yy = by - i; let tone = Math.min(5, 1 + Math.floor(k * 4) + (hue > 0.6 ? 1 : 0)); if (i === 0) tone = 0;
        put(xx, yy, gr[tone], 1); if (i < h * 0.35 && !tr) put(xx + 1, yy, gr[Math.max(0, tone - 1)], 1); }
      if (!tr && gd > 0.9 && hash2(bx, by, 9) > 0.985) { const fx = Math.round(bx + lean), fy = by - h; put(fx, fy, pal.accent[5], 1); put(fx + 1, fy, pal.accent[4], 1); put(fx, fy + 1, pal.accent[3], 1); }
    }
    c2.putImageData(img, 0, 0); return cv;
  }
}
