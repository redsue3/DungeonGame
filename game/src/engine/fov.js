// 시야: 재귀 그림자 투사(recursive shadowcasting). opaque(x,y)가 true인 칸이 시야를 막는다.
// 결과는 visible[y*w+x] = 1. 벽 자체는 보이지만 그 너머는 안 보인다.
const MULT = [
  [1, 0, 0, -1, -1, 0, 0, 1],
  [0, 1, -1, 0, 0, -1, 1, 0],
  [0, 1, 1, 0, 0, -1, -1, 0],
  [1, 0, 0, 1, -1, 0, 0, -1],
];

export function computeFov(w, h, ox, oy, radius, opaque, out) {
  out.fill(0);
  const set = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) out[y * w + x] = 1; };
  set(ox, oy);
  const r2 = radius * radius + radius;
  function cast(row, start, end, xx, xy, yx, yy) {
    if (start < end) return;
    let newStart = 0;
    for (let j = row; j <= radius; j++) {
      let dx = -j - 1, dy = -j, blocked = false;
      while (dx <= 0) {
        dx++;
        const X = ox + dx * xx + dy * xy, Y = oy + dx * yx + dy * yy;
        const lSlope = (dx - 0.5) / (dy + 0.5), rSlope = (dx + 0.5) / (dy - 0.5);
        if (start < rSlope) continue; else if (end > lSlope) break;
        if (dx * dx + dy * dy < r2) set(X, Y);
        const op = X < 0 || Y < 0 || X >= w || Y >= h || opaque(X, Y);
        if (blocked) {
          if (op) { newStart = rSlope; continue; }
          blocked = false; start = newStart;
        } else if (op && j < radius) {
          blocked = true; cast(j + 1, start, lSlope, xx, xy, yx, yy); newStart = rSlope;
        }
      }
      if (blocked) break;
    }
  }
  for (let o = 0; o < 8; o++) cast(1, 1, 0, MULT[0][o], MULT[1][o], MULT[2][o], MULT[3][o]);
  return out;
}

// 두 칸 사이 시선이 뚫려 있는지 (적의 원거리 공격·카드 사거리용). 양 끝은 검사하지 않는다.
export function hasLos(x0, y0, x1, y1, opaque) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy, x = x0, y = y0;
  while (!(x === x1 && y === y1)) {
    const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; }
    if (x === x1 && y === y1) return true;
    if (opaque(x, y)) return false;
  }
  return true;
}
