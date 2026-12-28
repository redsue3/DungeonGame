// 절차적 픽셀아트 화가.
// 그림 파일 대신 코드로 "형태 + 재질 + 빛"을 정하면, 픽셀마다 법선을 계산해 색 단계(램프)로 양자화하고
// 경계는 베이어 디더링으로 섞는다. 마지막에 색이 있는 외곽선(selout)을 두른다.
// 덕분에 해상도를 올려도(타일 52px, 캐릭터 80px) 그림을 손으로 다시 찍을 필요가 없고, 프레임도 자세 값만 바꿔 뽑는다.
import { hash2 } from './rng.js';

export const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
export const toHex = ([r, g, b]) => (r << 16) | (g << 8) | b;
export function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round); }

function rgb2hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  return [h, s, l];
}
function hsl2rgb([h, s, l]) {
  h = ((h % 1) + 1) % 1; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  if (s === 0) return [l, l, l].map(v => Math.round(v * 255));
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255));
}

// 색 단계(램프): 어두운 쪽은 푸른/보랏빛으로, 밝은 쪽은 노란빛으로 색상을 돌린다(hue shifting).
// 픽셀아트에서 명암을 검정·흰색으로만 섞을 때 생기는 탁한 색을 피하는 기본기.
export function ramp(base, n = 6, { spread = 0.62, hueShift = 0.35, satShift = 0.15 } = {}) {
  const [h, s, l] = rgb2hsl(typeof base === 'number' ? hex(base) : base); const out = [];
  const towards = (a, b, k) => { let d = ((b - a + 1.5) % 1) - 0.5; return a + d * k; };
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5; // -0.5(그늘) .. 0.5(빛)
    const hh = towards(h, t > 0 ? 0.13 : 0.72, Math.abs(t) * 2 * hueShift * (s < 0.08 ? 0.3 : 1));
    const ss = s + satShift * (0.5 - Math.abs(t) * 2) * 0.6 + (s < 0.08 ? 0.06 : 0);
    out.push(hsl2rgb([hh, ss, Math.max(0.03, Math.min(0.96, l + t * spread))]));
  }
  return out;
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER4[(y & 3) * 4 + (x & 3)];

const L = (() => { const v = [-0.55, -0.7, 0.72]; const m = Math.hypot(...v); return v.map(c => c / m); })();

// 값 노이즈 (재질 질감)
export function vnoise(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash2(xi, yi, seed), b = hash2(xi + 1, yi, seed), c = hash2(xi, yi + 1, seed), d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
}
export function fbm(x, y, seed = 0, oct = 3) { let v = 0, a = 0.5, f = 1; for (let i = 0; i < oct; i++) { v += vnoise(x * f, y * f, seed + i * 17) * a; f *= 2; a *= 0.5; } return v / (1 - Math.pow(0.5, oct)); }

export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.mat = new Uint8Array(w * h); }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  _px(x, y, c, a = 255) {
    x |= 0; y |= 0; if (!this.inb(x, y)) return; const i = (y * this.w + x) * 4;
    if (a >= 255) { this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255; return; }
    const t = a / 255, ia = this.d[i + 3] / 255, oa = t + ia * (1 - t);
    if (oa <= 0) return;
    for (let k = 0; k < 3; k++) this.d[i + k] = (c[k] * t + this.d[i + k] * ia * (1 - t)) / oa;
    this.d[i + 3] = oa * 255;
  }
  get(x, y) { if (!this.inb(x, y)) return null; const i = (y * this.w + x) * 4; return this.d[i + 3] ? [this.d[i], this.d[i + 1], this.d[i + 2], this.d[i + 3]] : null; }
  alpha(x, y) { return this.inb(x, y) ? this.d[(y * this.w + x) * 4 + 3] : 0; }
  clearPx(x, y) { if (this.inb(x, y)) this.d[(y * this.w + x) * 4 + 3] = 0; }

  // 램프에서 밝기 v(0..1)를 디더링으로 고른다
  shadeAt(x, y, rp, v) {
    v = Math.max(0, Math.min(0.999, v));
    // 셀 셰이딩(애니풍): 그늘·기본·빛 세 단계로 딱 끊고 디더링하지 않는다
    if (this.cel) { const i = v < 0.4 ? 1 : v < 0.74 ? 3 : 4; return rp[Math.min(rp.length - 1, i + (v > 0.97 ? 1 : 0))]; }
    const f = v * (rp.length - 1); let i = Math.floor(f); const fr = f - i;
    // 경계 근처(30~70%)만 디더링: 판 전체가 체크무늬가 되지 않게
    if (fr > 0.7 || (fr > 0.3 && (fr - 0.3) / 0.4 > bayer(x, y))) i++; return rp[Math.min(rp.length - 1, i)];
  }
  // 법선(nx,ny,nz)과 빛으로 밝기 계산
  lit(nx, ny, nz, o) {
    const d = nx * L[0] + ny * L[1] + nz * L[2];
    return (o.amb ?? 0.18) + Math.max(0, d) * (o.diff ?? 0.95) + (o.bias ?? 0);
  }

  // 타원(구 모양으로 볼록). o: {rot, bulge, amb, bias, tex(질감 세기), texScale, rim, flat}
  _ellipse(cx, cy, rx, ry, rp, o = {}) {
    const rot = o.rot || 0, cs = Math.cos(rot), sn = Math.sin(rot); const R = Math.max(rx, ry) + 1;
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const px = x + 0.5 - cx, py = y + 0.5 - cy; const lx = (px * cs + py * sn) / rx, ly = (-px * sn + py * cs) / ry;
      const d2 = lx * lx + ly * ly; if (d2 > 1) continue;
      if (o.clip && !o.clip(x, y)) continue;
      let nz = Math.sqrt(1 - d2) * (o.bulge ?? 1);
      let nx = lx * cs - ly * sn, ny = lx * sn + ly * cs; const m = Math.hypot(nx, ny, nz) || 1;
      let v = o.flat != null ? o.flat : this.lit(nx / m, ny / m, nz / m, o);
      if (o.tex) v += (fbm(x / (o.texScale || 4), y / (o.texScale || 4), o.seed || 3) - 0.5) * o.tex;
      if (o.rim && d2 > 0.78 && nx / m > 0.2) v += o.rim; // 뒤에서 오는 테두리 빛
      this._px(x, y, this.shadeAt(x, y, rp, v)); this.mat[y * this.w + x] = o.mat || 1;
    }
    return this;
  }

  // 캡슐(팔·다리·꼬리): 두 끝 반지름이 다를 수 있다
  _capsule(x0, y0, x1, y1, r0, r1, rp, o = {}) {
    const minx = Math.floor(Math.min(x0 - r0, x1 - r1)) - 1, maxx = Math.ceil(Math.max(x0 + r0, x1 + r1)) + 1;
    const miny = Math.floor(Math.min(y0 - r0, y1 - r1)) - 1, maxy = Math.ceil(Math.max(y0 + r0, y1 + r1)) + 1;
    const vx = x1 - x0, vy = y1 - y0, len2 = vx * vx + vy * vy || 1;
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      const px = x + 0.5, py = y + 0.5; let t = ((px - x0) * vx + (py - y0) * vy) / len2; t = Math.max(0, Math.min(1, t));
      const qx = x0 + vx * t, qy = y0 + vy * t, r = r0 + (r1 - r0) * t; const dx = px - qx, dy = py - qy; const d = Math.hypot(dx, dy);
      if (d > r) continue; if (o.clip && !o.clip(x, y)) continue;
      const k = d / r, nz = Math.sqrt(Math.max(0, 1 - k * k)); const nx = (dx / (d || 1)) * k, ny = (dy / (d || 1)) * k;
      let v = o.flat != null ? o.flat : this.lit(nx, ny, nz, o);
      if (o.tex) v += (fbm(x / (o.texScale || 4), y / (o.texScale || 4), o.seed || 5) - 0.5) * o.tex;
      this._px(x, y, this.shadeAt(x, y, rp, v)); this.mat[y * this.w + x] = o.mat || 1;
    }
    return this;
  }

  // 다각형: 평면 면. o.v = 기본 밝기, o.grad = 세로 그라데이션 세기, o.bevel = 모서리 밝기 차이
  _poly(pts, rp, o = {}) {
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9; for (const [x, y] of pts) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
    const inside = (px, py) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) c = !c; } return c; };
    for (let y = Math.floor(miny); y <= maxy; y++) for (let x = Math.floor(minx); x <= maxx; x++) {
      if (!inside(x + 0.5, y + 0.5)) continue; if (o.clip && !o.clip(x, y)) continue;
      let v = o.v ?? 0.55; if (o.grad) v += ((y - miny) / (maxy - miny + 1) - 0.5) * -o.grad;
      if (o.gradX) v += ((x - minx) / (maxx - minx + 1) - 0.5) * -o.gradX;
      if (o.bevel) { const up = inside(x + 0.5, y - 0.5) && inside(x - 0.5, y + 0.5); const dn = inside(x + 0.5, y + 1.5) && inside(x + 1.5, y + 0.5); if (!up) v += o.bevel; else if (!dn) v -= o.bevel; }
      if (o.tex) v += (fbm(x / (o.texScale || 4), y / (o.texScale || 4), o.seed || 7) - 0.5) * o.tex;
      this._px(x, y, this.shadeAt(x, y, rp, v)); this.mat[y * this.w + x] = o.mat || 1;
    }
    return this;
  }
  rect(x, y, w, h, rp, o = {}) { return this.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], rp, o); }
  _fill(x, y, w, h, c, a = 255) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this._px(i, j, c, a); return this; }
  _line(x0, y0, x1, y1, c, a = 255) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy;
    while (true) { this._px(x0, y0, c, a); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
    return this;
  }
  // 빛나는 점(마법, 눈, 횃불): 가산 혼합에 가까운 부드러운 원
  _glow(cx, cy, r, c, a = 0.8) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; if (d > 1) continue;
      let k = (1 - d) * (1 - d) * a; k = Math.round(k * 4) / 4; if (k <= 0) continue; // 단계로 끊어 픽셀아트답게
      const cur = this.get(x, y); if (!cur) { this._px(x, y, c, k * 200); continue; }
      this._px(x, y, mix(cur, c, k).map(v => Math.min(255, v)), 255);
    }
    return this;
  }
  // 색 있는 외곽선: 바깥 1px를 이웃 색의 가장 어두운 톤으로. outlineColor를 주면 그 색으로.
  outline(col = null, { inner = true, skipBottom = false } = {}) {
    const w = this.w, h = this.h, src = this.d.slice(); const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : src[(y * w + x) * 4 + 3];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (A(x, y)) continue;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => A(x + dx, y + dy) > 100);
      if (!nb) continue; if (skipBottom && nb[1] === -1 && y === h - 1) continue;
      const i = ((y + nb[1]) * w + x + nb[0]) * 4;
      const c = col || [src[i] * 0.22, src[i + 1] * 0.2, src[i + 2] * 0.28 + 8].map(Math.round);
      this._px(x, y, c);
    }
    if (inner) { // 안쪽 아래 가장자리를 살짝 어둡게 (덩어리감)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (A(x, y) < 100 || A(x, y + 1) > 0) continue; const c = this.get(x, y); if (c) this._px(x, y, mix(c, [10, 8, 20], 0.35));
      }
    }
    return this;
  }
  // 가로 뒤집기·복사
  clone() { const p = new Pix(this.w, this.h); p.d.set(this.d); p.mat.set(this.mat); return p; }
  draw(src, ox, oy) { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const c = src.get(x, y); if (c) this._px(x + ox, y + oy, c, c[3]); } return this; }

  // ── 해상도 배수(k): 그림 코드는 논리 좌표로 그리고, 실제 픽셀은 k배 촘촘하게 찍힌다 ──
  get lw() { return this.w / (this.k || 1); }
  get lh() { return this.h / (this.k || 1); }
  _so(o) { const k = this.k; return { ...o, clip: o.clip ? (x, y) => o.clip((x + 0.5) / k, (y + 0.5) / k) : undefined, texScale: (o.texScale || 4) * k }; }
  px(x, y, c, a = 255) { const k = this.k || 1; if (k === 1) return this._px(x, y, c, a); const x0 = Math.floor(x) * k, y0 = Math.floor(y) * k; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) this._px(x0 + i, y0 + j, c, a); }
  // 논리 좌표에 실제 픽셀 하나 (얼굴처럼 고운 디테일용)
  dot(x, y, c, a = 255) { const k = this.k || 1; this._px(Math.floor(x * k), Math.floor(y * k), c, a); return this; }
  // 논리 좌표 (x,y)에서 시작해 실제 픽셀 w×h 칸
  dfill(x, y, w, h, c, a = 255) { const k = this.k || 1; const x0 = Math.floor(x * k), y0 = Math.floor(y * k); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this._px(x0 + i, y0 + j, c, a); return this; }
  ellipse(cx, cy, rx, ry, rp, o = {}) { const k = this.k || 1; return k === 1 ? this._ellipse(cx, cy, rx, ry, rp, o) : this._ellipse(cx * k, cy * k, rx * k, ry * k, rp, this._so(o)); }
  capsule(x0, y0, x1, y1, r0, r1, rp, o = {}) { const k = this.k || 1; return k === 1 ? this._capsule(x0, y0, x1, y1, r0, r1, rp, o) : this._capsule(x0 * k, y0 * k, x1 * k, y1 * k, r0 * k, r1 * k, rp, this._so(o)); }
  poly(pts, rp, o = {}) { const k = this.k || 1; return k === 1 ? this._poly(pts, rp, o) : this._poly(pts.map(([x, y]) => [x * k, y * k]), rp, this._so(o)); }
  fill(x, y, w, h, c, a = 255) { const k = this.k || 1; if (k === 1) return this._fill(x, y, w, h, c, a); return this._fill(Math.round(x * k), Math.round(y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), c, a); }
  line(x0, y0, x1, y1, c, a = 255) { const k = this.k || 1; if (k === 1) return this._line(x0, y0, x1, y1, c, a); const s = this; const save = this._px; this._px = function (x, y, cc, aa) { for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) save.call(s, x + i, y + j, cc, aa); }; this._line(x0 * k, y0 * k, x1 * k, y1 * k, c, a); this._px = save; return this; }
  // 고운 선: 실제 픽셀 1칸 두께
  thin(x0, y0, x1, y1, c, a = 255) { const k = this.k || 1; return this._line(x0 * k, y0 * k, x1 * k, y1 * k, c, a); }
  glow(cx, cy, r, c, a = 0.8) { const k = this.k || 1; return this._glow(cx * k, cy * k, r * k, c, a); }
  // 캔버스로 굽기
  toCanvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c;
  }
}
