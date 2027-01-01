# 계층별 바닥·벽·문·계단·횃불 도트 (한 칸 26×26). 영상에서 배운 대로
# 바닥은 캐릭터보다 어둡고 대비가 낮게, 계층마다 강조색은 하나만.
import sys, os, random
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from sprite import hx

T = 26
PAL = {  # 줄눈, 그늘, 기본, 밝음, 강조, 벽면, 벽 위
 'sewer':  dict(m='#1e2628', s='#2c383a', b='#36444a', l='#44545a', acc='#4d6a3e', acc2='#5f8048', face='#3a4650', top='#15191c'),
 'camp':   dict(m='#2a1f18', s='#3e2e22', b='#4a3828', l='#5a4632', acc='#6e5a3a', acc2='#8a7048', face='#5a3e28', top='#1a130e'),
 'crypt':  dict(m='#24262e', s='#34363f', b='#40434c', l='#4e525c', acc='#a8a08a', acc2='#c8c0a8', face='#464a56', top='#17181d'),
 'cursed': dict(m='#1c1522', s='#2a2032', b='#33283c', l='#40344a', acc='#9a3ab8', acc2='#d070f0', face='#3a2c46', top='#120c16'),
 'vault':  dict(m='#3a2c1c', s='#5a4428', b='#6a5232', l='#7e643e', acc='#d8ae48', acc2='#f4d67a', face='#6e5434', top='#22180e'),
}

def C(c): return np.array(hx(c), float)

def floor(p, seed):
    r = random.Random(seed); a = np.zeros((T, T, 3)); a[:] = C(p['b'])
    # 큰 돌판 2~3장으로 나누기(칸마다 다른 줄눈)
    if p is PAL['camp']:
        # 진지: 흙바닥 + 가끔 나무판
        for y in range(T):
            for x in range(T):
                n = r.random(); a[y, x] = C(p['b']) if n > 0.18 else C(p['s']) if n > 0.06 else C(p['l'])
        if seed == 0:
            for y in range(6, 20):
                a[y, 3:23] = C(p['acc']); a[y, 3] = C(p['m']); a[y, 22] = C(p['m'])
            for y in (6, 13, 19): a[y, 3:23] = C(p['m'])
            a[7, 4:22] = C(p['acc2'])
        return clusters(a, r, p)
    cuts_y = sorted(r.sample(range(8, 19), 1)); cuts_x = [r.choice(range(7, 20)), r.choice(range(7, 20))]
    for y in range(T):
        for x in range(T):
            edge = x == 0 or y == 0
            cy = y in cuts_y; cx = (x == cuts_x[0] and y < cuts_y[0]) or (x == cuts_x[1] and y > cuts_y[0])
            if edge or cy or cx: a[y, x] = C(p['m'])
            elif x == 1 or y == 1 or (y == cuts_y[0] + 1) or (x == cuts_x[0] + 1 and y < cuts_y[0]) or (x == cuts_x[1] + 1 and y > cuts_y[0]): a[y, x] = C(p['l'])
            elif x == T - 1 or y == T - 1 or y == cuts_y[0] - 1: a[y, x] = C(p['s'])
    return clusters(a, r, p)

def clusters(a, r, p):
    # 잡티 대신 2~3칸 덩어리: 얼룩, 금, 이끼
    for _ in range(r.randint(2, 4)):
        x, y = r.randint(2, T - 4), r.randint(2, T - 4)
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1))[:r.randint(2, 4)]: a[y + dy, x + dx] = C(p['s'])
    if r.random() < 0.45:
        x, y = r.randint(2, T - 6), r.randint(2, T - 4); n = r.randint(3, 6)
        for i in range(n):
            a[y, x] = C(p['acc']);
            if r.random() < 0.5: a[y - 1 if y > 1 else y, x] = C(p['acc2'])
            x += 1; y += r.choice((-1, 0, 0, 1)); y = max(1, min(T - 2, y)); x = min(T - 2, x)
    return a

def wall_face(p, seed):
    r = random.Random(seed); a = np.zeros((T, T, 3)); base = C(p['face'])
    rows = [0, 7, 14, 20]; a[:] = base
    for i, y0 in enumerate(rows):
        y1 = rows[i + 1] if i + 1 < len(rows) else T
        a[y0] = C(p['m']) if y0 else a[y0]
        off = (i % 2) * 6 + r.randint(0, 3)
        for x in range(off % 12, T, 12): a[y0:y1, x] = C(p['m'])
        if y0 + 1 < T: a[y0 + 1, :] = np.minimum(255, base * 1.14 + 6)
    a[:2] = C(p['l']) * 0.9          # 벽 윗면과 만나는 곳
    for y in range(T - 4, T): a[y] = a[y] * (0.88 - (y - T + 4) * 0.06)   # 바닥 쪽 그늘
    if p is PAL['sewer'] and r.random() < 0.5:
        x = r.randint(3, T - 4)
        for y in range(8, T - 3): a[y, x] = C(p['acc']) if y % 3 else C(p['acc2'])
    if p is PAL['cursed'] and r.random() < 0.4:
        x, y = r.randint(4, T - 6), r.randint(8, 18)
        for i in range(4): a[y + i // 2, x + i] = C(p['acc2'])
    return a

def wall_top(p, seed):
    r = random.Random(seed); a = np.zeros((T, T, 3)); a[:] = C(p['top'])
    for _ in range(3):
        x, y = r.randint(1, T - 3), r.randint(1, T - 3); a[y:y + 2, x:x + 2] = C(p['top']) * 1.35
    return a

def save(arrs, path):
    im = np.concatenate([np.clip(x, 0, 255).astype(np.uint8) for x in arrs], 1); Image.fromarray(im).save(path)

if __name__ == '__main__':
    out = sys.argv[1]
    for k, p in PAL.items():
        row = [floor(p, i) for i in range(8)] + [wall_face(p, 10 + i) for i in range(4)] + [wall_top(p, 20 + i) for i in range(2)]
        save(row, f'{out}/{k}.png')
