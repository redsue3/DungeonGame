# 도트 한 칸씩 찍는 도구: 부위(part)마다 색 단계(ramp)를 주고 칠하면
# - 부위의 아래·오른쪽 가장자리는 어둡게, 위·왼쪽 가장자리는 밝게 (빛은 왼쪽 위에서)
# - 바깥 테두리는 검정 대신 그 부위의 가장 어두운 색으로 (셀렉티브 아웃라인)
# 을 자동으로 처리한다. 눈·입 같은 세부는 마지막에 손으로 찍는다(detail).
import numpy as np
from PIL import Image

def hx(c):
    if not isinstance(c, str): return tuple(int(v) for v in c[:3])
    c = c.lstrip('#'); return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16))

def ramp(base, shade=None, light=None, line=None):
    b = np.array(hx(base), float)
    s = np.array(hx(shade), float) if shade else b * [0.72, 0.68, 0.78]
    l = np.array(hx(light), float) if light else np.minimum(255, b * 1.18 + 14)
    o = np.array(hx(line), float) if line else s * 0.5 + np.array([20, 12, 28]) * 0.5
    return [tuple(int(v) for v in x) for x in (o, s, b, l)]   # 0 테두리 1 그늘 2 기본 3 밝음

class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h; self.part = -np.ones((h, w), int); self.parts = []; self.detail = {}; self.flat = set()
    def add(self, name, r, flat=False):
        self.parts.append((name, r)); i = len(self.parts) - 1
        if flat: self.flat.add(i)
        return i
    def set(self, p, x, y):
        if 0 <= x < self.w and 0 <= y < self.h: self.part[y, x] = p
    def rect(self, p, x0, y0, x1, y1):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): self.set(p, x, y)
    def ellipse(self, p, cx, cy, rx, ry):
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1: self.set(p, x, y)
    def rows(self, p, x0, y0, rows, ch='#'):
        # 문자 그림으로 칠하기: ch 가 있는 칸만
        for dy, r in enumerate(rows):
            for dx, c in enumerate(r):
                if c == ch: self.set(p, x0 + dx, y0 + dy)
    def poly(self, p, pts):
        xs = [a for a, _ in pts]; ys = [b for _, b in pts]
        for y in range(min(ys), max(ys) + 1):
            for x in range(min(xs), max(xs) + 1):
                if inside(pts, x + 0.5, y + 0.5): self.set(p, x, y)
    def line(self, p, x0, y0, x1, y1):
        n = max(abs(x1 - x0), abs(y1 - y0)) or 1
        for t in range(n + 1): self.set(p, round(x0 + (x1 - x0) * t / n), round(y0 + (y1 - y0) * t / n))
    def dot(self, x, y, c):
        if not (0 <= x < self.w and 0 <= y < self.h): return
        self.detail[(x, y)] = hx(c) if isinstance(c, str) else c
    def clear(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h: self.part[y, x] = -1
        self.detail.pop((x, y), None)

    def render(self, outline=True, band=1):
        h, w = self.h, self.w; out = np.zeros((h + 2, w + 2, 4), np.uint8); P = -np.ones((h + 2, w + 2), int); P[1:-1, 1:-1] = self.part
        for y in range(1, h + 1):
            for x in range(1, w + 1):
                p = P[y, x]
                if p < 0: continue
                r = self.parts[p][1]; k = 2
                if p not in self.flat:
                    dn, rt, up, lf = P[y + 1, x], P[y, x + 1], P[y - 1, x], P[y, x - 1]
                    if dn != p or rt != p: k = 1
                    elif (up != p or lf != p): k = 3
                    elif band > 1 and any(P[min(h + 1, y + d), x] != p or P[y, min(w + 1, x + d)] != p for d in range(2, band + 1)): k = 1
                out[y, x, :3] = r[k]; out[y, x, 3] = 255
        if outline:
            al = P >= 0
            for y in range(h + 2):
                for x in range(w + 2):
                    if al[y, x]: continue
                    nb = [P[yy, xx] for yy, xx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)) if 0 <= yy < h + 2 and 0 <= xx < w + 2 and P[yy, xx] >= 0]
                    if nb:
                        cs = [self.parts[q][1][0] for q in nb]; c = min(cs, key=lambda v: sum(v))
                        out[y, x, :3] = c; out[y, x, 3] = 255
        for (x, y), c in self.detail.items():
            out[y + 1, x + 1, :3] = c[:3]; out[y + 1, x + 1, 3] = 255 if len(c) == 3 else c[3]
        return out

def inside(pts, x, y):
    c = False; n = len(pts)
    for i in range(n):
        x1, y1 = pts[i]; x2, y2 = pts[(i + 1) % n]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c

def save_sheet(frames, path, scale=1):
    fw = max(f.shape[1] for f in frames); fh = max(f.shape[0] for f in frames)
    sh = np.zeros((fh, fw * len(frames), 4), np.uint8)
    for i, f in enumerate(frames): sh[fh - f.shape[0]:, i * fw + (fw - f.shape[1]) // 2:i * fw + (fw - f.shape[1]) // 2 + f.shape[1]] = f
    im = Image.fromarray(sh)
    if scale > 1: im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    im.save(path); return im

def save_cells(frames, path, cw=40, ch=40):
    # 칸 크기를 고정(발끝 = 칸 아래에서 2칸 위, 가운데 정렬)해서 게임이 번호로 잘라 쓰게 한다
    sh = np.zeros((ch, cw * len(frames), 4), np.uint8)
    for i, f in enumerate(frames):
        h, w = f.shape[:2]; x0 = i * cw + (cw - w) // 2; y0 = ch - 1 - h
        sh[max(0, y0):y0 + h, max(i * cw, x0):x0 + w] = f[max(0, -y0):, max(0, i * cw - x0):]
    Image.fromarray(sh).save(path)
