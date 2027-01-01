# 계층별 바닥·벽·문·계단·횃불 도트 (한 칸 26×26). 영상에서 배운 대로
# 바닥은 캐릭터보다 어둡고 대비가 낮게, 계층마다 강조색은 하나만.
import sys, os, random
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from sprite import hx, Canvas, ramp as R

T = 26
PAL = {  # 줄눈, 그늘, 기본, 밝음, 강조, 벽면, 벽 위
 'sewer':  dict(m='#1e2628', s='#2c383a', b='#36444a', l='#44545a', acc='#4d6a3e', acc2='#5f8048', face='#3a4650', top='#15191c'),
 'camp':   dict(m='#2a1f18', s='#3e2e22', b='#4a3828', l='#5a4632', acc='#6e5a3a', acc2='#8a7048', face='#5a3e28', top='#1a130e'),
 'crypt':  dict(m='#24262e', s='#34363f', b='#40434c', l='#4e525c', acc='#a8a08a', acc2='#c8c0a8', face='#464a56', top='#17181d'),
 'cursed': dict(m='#1c1522', s='#2a2032', b='#33283c', l='#40344a', acc='#9a3ab8', acc2='#d070f0', face='#3a2c46', top='#120c16'),
 'vault':  dict(m='#231c16', s='#342a20', b='#3e3226', l='#4c3e2e', acc='#b08a3a', acc2='#e0c060', face='#4a3a2a', top='#16110c'),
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
        if False:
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

# ── 방 이야기 소품 (계층마다 5종, 26×26): 레벨의 장식 번호 1~5 에 맞춤 ──
GOLD = R('#d8ae48', '#9a7426', '#f4d67a'); BONE = R('#d8d0b8', '#9a927a', '#f0ead8'); IRON = R('#5a5e66', '#3a3e46', '#7a7e86'); WOOD = R('#6a4a30', '#46301e', '#8a6644')
PAPER = R('#c8b48a', '#9a865e', '#e0d0a8'); ASH = R('#4a4440', '#34302c', '#5e5854')
def P(fn):
    c = Canvas(24, 24); fn(c); a = c.render(); out = np.zeros((26, 26, 4), np.uint8); out[:a.shape[0], :a.shape[1]] = a; return out
def coins(c, pts, g=GOLD):
    q = c.add('coin', g)
    for x, y in pts: c.ellipse(q, x, y, 1.8, 1.1)
def pr_grate(c):
    i = c.add('i', IRON); c.rect(i, 5, 8, 18, 17)
    for x in (7, 10, 13, 16): c.rect(c.add('h%d' % x, R('#101214'), True), x, 10, x + 1, 15)
def pr_pipe(c):
    i = c.add('i', R('#6a5a4a', '#46382c', '#8a7a64')); c.rect(i, 0, 6, 10, 10); c.ellipse(i, 11, 8, 2, 3)
    w = c.add('w', R('#5a7a6a', '#3a5a4a', '#8ab0a0')); c.ellipse(w, 12, 18, 5, 2); c.dot(12, 12, (140, 180, 170)); c.dot(12, 14, (140, 180, 170))
def pr_bones(c):
    b = c.add('b', BONE); c.ellipse(b, 9, 14, 3.5, 3); c.dot(8, 14, (40, 30, 30)); c.dot(10, 14, (40, 30, 30)); c.line(b, 13, 17, 20, 14); c.line(b, 12, 19, 18, 20)
def pr_washcoins(c):
    coins(c, [(7, 12), (11, 15), (15, 11), (17, 16), (9, 18)]); pa = c.add('p', PAPER); c.poly(pa, [(12, 4), (19, 5), (18, 9), (11, 8)])
def pr_pages(c):
    pa = c.add('p', PAPER); c.poly(pa, [(4, 10), (11, 8), (12, 14), (5, 15)]); c.poly(c.add('q', PAPER), [(13, 14), (20, 13), (20, 19), (14, 20)])
    for y in (10, 12): c.line(c.add('l%d' % y, R('#5a4630')), 6, y, 10, y - 1)
def pr_bedroll(c):
    r = c.add('r', R('#7a4a3a', '#52302a', '#9a6450')); c.ellipse(r, 12, 13, 9, 4); c.ellipse(c.add('s', R('#b8a888', '#8a7a5e', '#d0c4a4')), 5, 12, 3, 2.6)
def pr_campfire(c):
    a = c.add('a', ASH); c.ellipse(a, 12, 15, 7, 3.5); w = c.add('w', WOOD); c.line(w, 6, 12, 17, 17); c.line(w, 17, 12, 6, 17)
    c.dot(12, 14, (230, 120, 50)); c.dot(11, 15, (180, 80, 40))
def pr_spear(c):
    w = c.add('w', WOOD); c.line(w, 8, 20, 16, 2); s = c.add('s', IRON); c.poly(s, [(15, 4), (18, 0), (17, 5)]); c.ellipse(c.add('g', ASH), 8, 20, 3, 1.4)
def pr_lootchest(c):
    w = c.add('w', WOOD); c.rect(w, 5, 11, 19, 19); c.rect(c.add('in', R('#1e140e'), True), 6, 11, 18, 13); c.rect(w, 5, 5, 19, 9)
    c.rect(c.add('g', GOLD), 11, 14, 13, 16); coins(c, [(22, 20), (3, 21)])
def pr_sack(c):
    s = c.add('s', R('#9a8260', '#6a5640', '#b8a07c')); c.ellipse(s, 12, 14, 6, 6); c.rect(s, 10, 6, 14, 9); c.rect(c.add('t', R('#5a3a24')), 9, 9, 15, 9)
    coins(c, [(18, 19), (20, 17)])
def pr_candles(c):
    for x, h in ((8, 8), (12, 11), (16, 6)):
        k = c.add('k%d' % x, R('#e8e0c8', '#b8ae94', '#fbf6e8')); c.rect(k, x, 20 - h, x + 1, 20); c.dot(x, 18 - h, (255, 210, 100)); c.dot(x, 17 - h, (255, 240, 180))
    c.ellipse(c.add('wax', R('#d8d0b8', '#a8a088')), 12, 21, 7, 1.5)
def pr_skulls(c):
    for x, y in ((8, 16), (15, 16), (11, 11)):
        b = c.add('b%d' % x, BONE); c.ellipse(b, x, y, 3.4, 3); c.dot(x - 1, y, (40, 30, 30)); c.dot(x + 1, y, (40, 30, 30))
def pr_urn(c):
    u = c.add('u', R('#8a6a5a', '#5e463a', '#a88676')); c.ellipse(u, 11, 14, 5, 6); c.rect(u, 9, 6, 13, 8); c.poly(c.add('sh', R('#8a6a5a', '#5e463a')), [(17, 18), (21, 16), (22, 20)])
    c.ellipse(c.add('d', ASH), 14, 21, 6, 1.5)
def pr_lid(c):
    st = c.add('s', R('#6a6a72', '#4a4a52', '#8a8a92')); c.poly(st, [(4, 8), (18, 5), (21, 14), (7, 18)]); c.line(c.add('x', R('#3a3a42')), 9, 10, 16, 13)
def pr_lectern(c):
    w = c.add('w', WOOD); c.rect(w, 10, 10, 13, 21); c.poly(w, [(4, 6), (19, 6), (18, 11), (5, 11)])
    c.rect(c.add('b', PAPER), 6, 4, 17, 8); c.rect(c.add('sp', R('#5a4630')), 11, 4, 11, 8)
def pr_crystal(c):
    q = c.add('q', R('#8a4ab8', '#5a2a80', '#c890f0')); c.poly(q, [(9, 20), (11, 6), (14, 20)]); c.poly(c.add('q2', R('#7a3aa8', '#4a1a70', '#b880e0')), [(13, 20), (17, 11), (18, 20)])
def pr_hand(c):
    h = c.add('h', R('#8a7a9a', '#5e5070', '#aa9abc')); c.rect(h, 10, 12, 14, 20)
    for x in (9, 11, 13, 15): c.rect(h, x, 7 + (x % 3), x, 12)
    c.ellipse(c.add('g', R('#2a1a34')), 12, 21, 6, 1.6)
def pr_curscoins(c):
    coins(c, [(8, 12), (12, 16), (16, 12), (10, 19), (17, 18)], R('#9a6ab8', '#6a3a88', '#d0a0f0'))
def pr_scales(c):
    b = c.add('b', GOLD); c.rect(b, 11, 6, 12, 20); c.line(b, 4, 10, 20, 6); c.ellipse(b, 11.5, 21, 4, 1.2)
    c.ellipse(c.add('l', GOLD), 5, 14, 3, 1.2); c.ellipse(c.add('r', GOLD), 19, 10, 3, 1.2); c.line(c.add('c', IRON), 4, 10, 5, 13); c.line(c.add('d', IRON), 20, 6, 19, 9)
def pr_heap(c):
    g = c.add('g', GOLD); c.ellipse(g, 12, 16, 9, 5); c.ellipse(g, 12, 12, 5, 3)
    for x, y in ((8, 14), (14, 11), (16, 16), (10, 18)): c.dot(x, y, (255, 240, 170))
def pr_bars(c):
    g = c.add('g', GOLD)
    for x, y in ((5, 16), (12, 16), (8, 12)): c.poly(g, [(x, y), (x + 7, y), (x + 6, y + 3), (x + 1, y + 3)])
def pr_strongbox(c):
    i = c.add('i', R('#4a4e58', '#2e323a', '#6a6e78')); c.rect(i, 5, 8, 19, 19); c.rect(c.add('g', GOLD), 5, 12, 19, 13); c.rect(c.add('l', GOLD), 11, 14, 13, 17)
def pr_ledgers(c):
    for i, (y, col) in enumerate(((16, '#6a3a3a'), (12, '#3a4a6a'), (8, '#5a3a5a'))):
        b = c.add('b%d' % i, R(col)); c.rect(b, 5 + i, y, 18 + i, y + 3); c.rect(c.add('p%d' % i, PAPER), 17 + i, y, 18 + i, y + 3)
    c.ellipse(c.add('seal', R('#b83a34', '#7a2420', '#e05a50')), 13, 7, 2, 1.6)
PROPS = {'sewer': [pr_grate, pr_pipe, pr_bones, pr_washcoins, pr_pages], 'camp': [pr_bedroll, pr_campfire, pr_spear, pr_lootchest, pr_sack],
         'crypt': [pr_candles, pr_skulls, pr_urn, pr_lid, pr_lectern], 'cursed': [pr_crystal, pr_hand, pr_curscoins, pr_scales, pr_bones],
         'vault': [pr_heap, pr_bars, pr_scales, pr_strongbox, pr_ledgers]}

def save(arrs, path):
    im = np.concatenate([np.clip(x, 0, 255).astype(np.uint8) for x in arrs], 1); Image.fromarray(im).save(path)

if __name__ == '__main__':
    out = sys.argv[1]
    for k, p in PAL.items():
        row = [floor(p, i) for i in range(8)] + [wall_face(p, 10 + i) for i in range(4)] + [wall_top(p, 20 + i) for i in range(2)]
        save(row, f'{out}/{k}.png')
        Image.fromarray(np.concatenate([P(fn) for fn in PROPS[k]], 1)).save(f'{out}/{k}_props.png')
