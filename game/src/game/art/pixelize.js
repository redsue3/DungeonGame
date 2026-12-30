// 매끈한 그림(벡터)을 진짜 픽셀아트로 바꾼다.
// 큰 해상도로 그린 그림을 n×n 칸마다 '가장 많이 쓴 색'으로 줄이고(테두리가 번지지 않게), 바깥에 같은 색 계열의 어두운 외곽선을 1픽셀 두른다.
// 어두운 색(선)은 칸 안에 조금만 있어도 살아남게 가중치를 더 준다.

const lum = (r, g, b) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;

export function pixelize(src, n, { outline = [26, 14, 34], lineBias = 2.2, alphaCut = 0.45, rim = null } = {}) {
  const W = Math.floor(src.width / n), H = Math.floor(src.height / n);
  const sd = src.getContext('2d').getImageData(0, 0, src.width, src.height).data;
  const out = new Uint8ClampedArray(W * H * 4);
  const cnt = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    cnt.clear(); let aSum = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = ((y * n + j) * src.width + (x * n + i)) * 4; const a = sd[k + 3]; aSum += a;
      if (a < 128) continue;
      // 반투명 섞임 색은 거의 같은 색끼리 묶이도록 4단위로 반올림
      const r = sd[k] & 0xfc, g = sd[k + 1] & 0xfc, b = sd[k + 2] & 0xfc; const key = (r << 16) | (g << 8) | b;
      const w = 1 + (1 - lum(r, g, b)) ** 2 * lineBias;
      cnt.set(key, (cnt.get(key) || 0) + w);
    }
    if (aSum / (n * n * 255) < alphaCut || !cnt.size) continue;
    let best = 0, bw = -1; for (const [key, w] of cnt) if (w > bw) { bw = w; best = key; }
    const o = (y * W + x) * 4; out[o] = best >> 16; out[o + 1] = (best >> 8) & 255; out[o + 2] = best & 255; out[o + 3] = 255;
  }
  // 외곽선: 비어 있는 칸 중 4방향에 그림이 닿은 칸을 이웃 색을 아주 어둡게 한 색으로
  const res = new Uint8ClampedArray(out);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4; if (out[o + 3]) continue;
    let nb = -1; for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const p = (yy * W + xx) * 4; if (out[p + 3]) { nb = p; break; } }
    if (nb < 0) continue;
    res[o] = out[nb] * 0.22 + outline[0] * 0.78; res[o + 1] = out[nb + 1] * 0.18 + outline[1] * 0.82; res[o + 2] = out[nb + 2] * 0.25 + outline[2] * 0.75; res[o + 3] = 255;
  }
  // 윗면 빛: 위가 비어 있는 그림 칸을 조금 밝게 (머리·어깨에 빛이 앉은 느낌)
  if (rim) for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, u = ((y - 1) * W + x) * 4; if (!out[o + 3] || out[u + 3]) continue;
    for (let c = 0; c < 3; c++) res[o + c] = Math.min(255, res[o + c] + (255 - res[o + c]) * rim);
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  cv.getContext('2d').putImageData(new ImageData(res, W, H), 0, 0); return cv;
}
