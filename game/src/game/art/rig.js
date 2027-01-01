// 큰 도트 그림에 관절 메시를 입혀 움직이는 작은 리그 (Live2D·Spine 식 2D 메시 변형).
// 그림 위에 격자 메시를 깔고, 꼭짓점마다 뼈(머리·가슴·머리카락·치마·팔) 가중치를 준 뒤
// 뼈를 돌리거나 옮겨 꼭짓점을 움직인다. 변형은 도트 해상도의 작은 캔버스에 그리고
// 정수 배율로 키워서 도트 칸이 흐려지지 않게 한다. 시간은 12fps 로 끊어 도트 애니메이션처럼.

let GX = 10, GY = 22;   // 격자 칸 수 (Rig 마다 바꿀 수 있음)

// rig 정의(그림 좌표를 0~1 로): pivots 와 영역(rect: [x0,y0,x1,y1]) — 영역 가장자리는 soft 만큼 부드럽게
function soft(x, y, r, s) {
  const dx = Math.max(r[0] - x, 0, x - r[2]), dy = Math.max(r[1] - y, 0, y - r[3]);
  const d = Math.hypot(dx, dy); return d >= s ? 0 : 1 - d / s;
}

export class Rig {
  // opt.pixel: 도트 그림이면 true (반투명 가장자리를 자르고 부드럽게 하지 않음). 일러스트면 false.
  constructor(img, def, opt = {}) {
    this.img = img; this.def = def; this.w = img.naturalWidth; this.h = img.naturalHeight; this.pixel = opt.pixel ?? true;
    this.gx = opt.grid?.[0] ?? 10; this.gy = opt.grid?.[1] ?? 22; GX = this.gx; GY = this.gy;
    this.pad = this.pixel ? 8 : Math.round(this.w * 0.15);
    this.cv = document.createElement('canvas'); this.cv.width = this.w + this.pad * 2; this.cv.height = this.h + this.pad;
    this.g = this.cv.getContext('2d'); this.g.imageSmoothingEnabled = !this.pixel;
    // 꼭짓점과 가중치
    const V = [];
    for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) {
      const u = i / GX, v = j / GY; const wt = {};
      for (const [name, b] of Object.entries(def.bones)) { const k = Math.max(...b.rects.map(r => soft(u, v, r, b.soft ?? 0.06))); if (k > 0) wt[name] = k * (b.weight ?? 1); }
      V.push({ u, v, x: u * this.w, y: v * this.h, wt });
    }
    this.V = V; this.last = -1;
  }
  // pose: { bone: {rot(도), dx, dy, sy(세로 배율), shear} }
  apply(pose) {
    const P = this.def.bones, out = [];
    for (const p of this.V) {
      let x = p.x, y = p.y; let tw = 0; let ax = 0, ay = 0;
      for (const [name, k] of Object.entries(p.wt)) {
        const b = P[name], q = pose[name]; if (!q) continue;
        const px = b.pivot[0] * this.w, py = b.pivot[1] * this.h;
        let rx = p.x - px, ry = p.y - py;
        if (q.sy) ry *= q.sy;
        if (q.shear) rx += q.shear * Math.max(0, ry) / this.h;   // 아래로 갈수록 더 밀림(치마·머리 끝)
        const a = (q.rot || 0) * Math.PI / 180 * (b.falloff ? Math.min(1, Math.hypot(rx, ry) / (b.falloff * this.h)) : 1);
        const c = Math.cos(a), s = Math.sin(a);
        const nx = px + rx * c - ry * s + (q.dx || 0), ny = py + rx * s + ry * c + (q.dy || 0);
        ax += (nx - p.x) * k; ay += (ny - p.y) * k; tw += k;
      }
      if (tw > 1) { ax /= tw; ay /= tw; }
      out.push([x + ax, y + ay]);
    }
    return out;
  }
  render(pose) {
    GX = this.gx; GY = this.gy;
    const g = this.g, pad = this.pad, W = this.w, H = this.h, img = this.img; const Q = this.apply(pose);
    g.clearRect(0, 0, this.cv.width, this.cv.height);
    const tri = (a, b, c) => {
      const [x0, y0] = Q[a], [x1, y1] = Q[b], [x2, y2] = Q[c];
      const u0 = this.V[a].x, v0 = this.V[a].y, u1 = this.V[b].x, v1 = this.V[b].y, u2 = this.V[c].x, v2 = this.V[c].y;
      const den = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0); if (!den) return;
      const m11 = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / den, m12 = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / den;
      const m21 = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / den, m22 = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / den;
      const dx = x0 - m11 * u0 - m21 * v0, dy = y0 - m12 * u0 - m22 * v0;
      // 삼각형을 조금 부풀려 틈이 안 보이게
      const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3; const grow = (x, y) => { const l = Math.hypot(x - cx, y - cy) || 1; const gw = this.pixel ? 0.6 : 0.8; return [x + (x - cx) / l * gw, y + (y - cy) / l * gw]; };
      const [a0, b0] = grow(x0, y0), [a1, b1] = grow(x1, y1), [a2, b2] = grow(x2, y2);
      g.save(); g.beginPath(); g.moveTo(a0 + pad, b0 + pad); g.lineTo(a1 + pad, b1 + pad); g.lineTo(a2 + pad, b2 + pad); g.closePath(); g.clip();
      g.setTransform(m11, m12, m21, m22, dx + pad, dy + pad); g.drawImage(img, 0, 0); g.restore();
    };
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const a = j * (GX + 1) + i, b = a + 1, c = a + GX + 1, d = c + 1; tri(a, b, c); tri(b, d, c);
    }
    // 도트 정리: 반투명 가장자리는 잘라 칸이 또렷하게
    if (this.pixel) { const id = g.getImageData(0, 0, this.cv.width, this.cv.height), D = id.data;
      for (let i = 3; i < D.length; i += 4) D[i] = D[i] < 110 ? 0 : 255;
      g.putImageData(id, 0, 0); }
    return this.cv;
  }
}

// 포즈: 숨쉬기(가슴), 머리 살짝, 머리카락·치마가 늦게 따라 흔들림. sel 이면 무기 든 팔을 들고 몸을 살짝 세움
export function idlePose(t, sel, lift = 0) {
  const T = Math.floor(t * 12) / 12;   // 12fps 로 끊기
  const br = Math.sin(T * 2.2), sw = Math.sin(T * 2.2 - 0.9), sw2 = Math.sin(T * 2.2 - 1.6);
  return {
    chest: { sy: 1 + br * 0.012, dy: -br * 0.5 },
    head: { rot: Math.sin(T * 1.1) * 1.6, dy: -br * 0.8 - lift * 1 },
    hair: { rot: sw * 2.6, shear: sw2 * 3 },
    skirt: { shear: sw * 2.4 },
    arm: { rot: -lift * 16 + Math.sin(T * 2.2 - 0.4) * 1.5, dy: -br * 0.4 },
    arm2: { rot: Math.sin(T * 2.2 - 0.6) * 1.5, dy: -br * 0.4 },
  };
}
