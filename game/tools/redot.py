# 일러스트 시안 → 도트로 다시 찍기 (시안을 그대로 줄이지 않고, 규칙으로 다시 찍는다)
# 1) 목표 크기로 줄일 때 색을 섞지 않고 칸마다 가장 많이 쓰인 색을 고른다(대표색)
# 2) 캐릭터마다 적은 색 수(팔레트)로 묶고, 전체를 게임 공통 톤(채도 낮춤)에 맞춘다
# 3) 외곽선은 검정 대신 바로 안쪽 색의 가장 어두운 단계로(셀렉티브 아웃라인)
# 4) 혼자 떨어진 점(1px 잡티)을 지운다
# 사용: python redot.py 입력.png 출력.png 높이px [색수]
import sys
import numpy as np
from PIL import Image

def load(p):
    im = Image.open(p).convert('RGBA'); a = np.array(im)
    ys, xs = np.where(a[:, :, 3] > 40); return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def majority_down(a, H):
    h, w = a.shape[:2]; W = max(1, round(w * H / h)); out = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            blk = a[int(y * h / H):max(int(y * h / H) + 1, int((y + 1) * h / H)), int(x * w / W):max(int(x * w / W) + 1, int((x + 1) * w / W))].reshape(-1, 4)
            op = blk[blk[:, 3] > 128]
            if len(op) < len(blk) * 0.45: continue
            q = (op[:, :3] // 24).astype(np.int32); key = q[:, 0] * 10000 + q[:, 1] * 100 + q[:, 2]
            vals, cnt = np.unique(key, return_counts=True); best = vals[cnt.argmax()]
            out[y, x, :3] = op[key == best][:, :3].mean(0); out[y, x, 3] = 255
    return out

def kmeans(px, k, it=20, seed=1):
    rng = np.random.default_rng(seed); c = px[rng.choice(len(px), k, replace=False)].astype(float)
    for _ in range(it):
        d = ((px[:, None, :] - c[None]) ** 2).sum(-1); l = d.argmin(1)
        for i in range(k):
            if (l == i).any(): c[i] = px[l == i].mean(0)
    return c, l

def mute(rgb, sat=0.82, lift=0.0):
    g = rgb.mean(-1, keepdims=True); return np.clip(g + (rgb - g) * sat + lift, 0, 255)

def redot(src, dst, H, k=14):
    a = majority_down(load(src), H); m = a[:, :, 3] > 0
    px = a[m][:, :3].astype(float); c, l = kmeans(px, min(k, len(px)))
    c = mute(c); rgb = np.zeros_like(a[:, :, :3], float); rgb[m] = c[l]
    # 잡티: 같은 색 이웃이 하나도 없고 위아래좌우 모두 다른 색이면 가장 많은 이웃 색으로
    h, w = m.shape; idx = -np.ones((h, w), int); idx[m] = l
    for y in range(h):
        for x in range(w):
            if idx[y, x] < 0: continue
            nb = [idx[yy, xx] for yy, xx in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)) if 0 <= yy < h and 0 <= xx < w and idx[yy, xx] >= 0]
            if nb and idx[y, x] not in nb and len(nb) >= 3:
                v, n = np.unique(nb, return_counts=True); idx[y, x] = v[n.argmax()]; rgb[y, x] = c[idx[y, x]]
    # 셀렉티브 아웃라인: 바깥과 닿은 픽셀을 자기 색의 어두운 단계로
    out = np.zeros((h + 2, w + 2, 4), np.uint8); out[1:-1, 1:-1, :3] = rgb; out[1:-1, 1:-1, 3] = m * 255
    al = out[:, :, 3] > 0; edge = al & ~(np.roll(al, 1, 0) & np.roll(al, -1, 0) & np.roll(al, 1, 1) & np.roll(al, -1, 1))
    o = out[:, :, :3].astype(float); o[edge] = o[edge] * 0.42 + np.array([18, 12, 26]) * 0.58
    out[:, :, :3] = o.astype(np.uint8)
    Image.fromarray(out).save(dst); return out

if __name__ == '__main__':
    redot(sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]) if len(sys.argv) > 4 else 14)

# ── 얼굴 깎기: 자동으로 줄이면 눈이 뭉개지므로, 얼굴 영역을 찾아 눈·입을 손으로 찍는다 ──
def carve_face(path, eye, line=(40, 24, 34), skin_fill=None):
    a = np.array(Image.open(path).convert('RGBA')).astype(int); h, w = a.shape[:2]
    rgb = a[:, :, :3]; mx = rgb.max(-1); mn = rgb.min(-1); light = (mx + mn) / 2; sat = (mx - mn) / np.maximum(1, mx)
    skin = (a[:, :, 3] > 0) & (light > 185) & (sat < 0.35); skin[int(h * 0.5):] = False
    ys, xs = np.where(skin)
    if len(ys) == 0: return
    # 가장 큰 덩어리의 중심 주변만
    cy, cx = int(np.median(ys)), int(np.median(xs)); sel = (abs(ys - cy) <= 5) & (abs(xs - cx) <= 6); ys, xs = ys[sel], xs[sel]
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); fw = x1 - x0 + 1
    base = np.median(rgb[ys, xs], 0).astype(int)
    shade = (base * 0.86).astype(int)
    for y, x in zip(ys, xs): a[y, x, :3] = base   # 얼굴을 한 색으로 정리
    ey = y0 + max(1, (y1 - y0) // 2 - 1); gap = max(2, fw // 3)
    lx = x0 + max(0, fw // 2 - gap // 2 - 2); rx = x0 + fw // 2 + gap // 2
    ir = np.array(eye); ir2 = np.clip(ir * 1.25 + 20, 0, 255).astype(int)
    for ex in (lx, rx):
        for dx in range(2):
            a[ey, ex + dx, :3] = line; a[ey + 1, ex + dx, :3] = ir; a[ey + 2, ex + dx, :3] = ir2 if dx == 0 else ir
        a[ey + 1, ex + 1, :3] = (250, 248, 240)   # 눈 반짝임 1px
    my = ey + 3; mxp = (lx + rx + 2) // 2
    if my <= y1 + 1: a[my, mxp, :3] = (178, 96, 96)
    a[ey + 2, lx - 1, :3] = np.clip(base * [1.0, 0.82, 0.82], 0, 255) if lx - 1 >= x0 else a[ey + 2, lx - 1, :3]   # 볼 홍조
    a[ey + 2, rx + 2, :3] = np.clip(base * [1.0, 0.82, 0.82], 0, 255) if rx + 2 <= x1 else a[ey + 2, rx + 2, :3]
    Image.fromarray(a.astype(np.uint8)).save(path)
