# 카드 그림 도트: 56×26 장면 30종. 카드는 종류·효과에 따라 장면 하나를 고른다(src/game/art/dot.js cardScene).
import sys, os, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from sprite import Canvas, ramp as R

W, H = 56, 26
STEEL = R('#c8d2de', '#8a94a4', '#f4f8fc', '#3a4250'); WOOD = R('#8a5a34', '#5a3a20', '#aa7a4a'); GOLD = R('#e0b44a', '#a07a26', '#fadc80')
FIRE = R('#f08a3a', '#c04a1e', '#ffd070', '#6a1a0e'); ICE = R('#8ad0f0', '#4a94c8', '#e0f8ff', '#1e3a5a'); POIS = R('#8ae04a', '#4e9a2a', '#c8f880', '#1e3a10')
HOLY = R('#f8e07a', '#d0a83a', '#fffbe0', '#6a5020'); BLOOD = R('#d8404a', '#9a2430', '#f07a7a', '#3a0a10'); VOID = R('#7a4aa8', '#4e2a74', '#a87ad0', '#1e0e2e')
BONE = R('#e4ddc8', '#a8a088', '#fbf8ee', '#4a4438'); SKIN = R('#e8c0a0', '#b88a6a', '#f8dcc4'); ROCK = R('#7a7068', '#524a44', '#9a9088', '#221e1a')
VINE = R('#5a9a4a', '#3a6a30', '#86c46a', '#16280e'); SPARK = '#fffbe8'

def scene(fn):
    c = Canvas(W, H); fn(c); return c.render()

def sparkle(c, x, y, col=SPARK):
    c.dot(x, y, col); c.dot(x - 1, y, col); c.dot(x + 1, y, col); c.dot(x, y - 1, col); c.dot(x, y + 1, col)

def s_slash(c):
    s = c.add('s', STEEL); w = c.add('w', WOOD); g = c.add('g', GOLD)
    c.line(s, 14, 20, 34, 4); c.line(s, 15, 20, 35, 4); c.rect(g, 11, 19, 16, 20); c.line(w, 11, 23, 13, 21)
    for i, t in enumerate(np.linspace(-1.2, 1.2, 22)):
        x = 30 + 14 * math.cos(t); y = 13 + 11 * math.sin(t); a = 255 - int(abs(t) * 90)
        c.dot(int(x), int(y), (255, 252, 236, a)); c.dot(int(x) - 1, int(y), (255, 220, 140, a)); c.dot(int(x) - 2, int(y), (240, 170, 90, a // 2))
def s_pierce(c):
    s = c.add('s', STEEL); w = c.add('w', WOOD)
    c.line(w, 4, 14, 36, 13); c.line(w, 4, 15, 36, 14); c.poly(s, [(36, 10), (48, 13), (36, 17)])
    for x in range(40, 54, 3): c.dot(x + 2, 13, SPARK)
    for y in (8, 19): c.line(c.add('wl', R('#f4ecd8', '#c8bca4')), 20, y, 30, y + (1 if y < 12 else -1))
def s_shield(c):
    s = c.add('s', STEEL); g = c.add('g', GOLD)
    c.poly(s, [(19, 3), (37, 3), (37, 14), (28, 23), (19, 14)]); c.rect(g, 27, 5, 29, 17); c.rect(g, 22, 9, 34, 10)
    for x, y in ((12, 8), (44, 8), (10, 16), (46, 16)): c.dot(x, y, '#9ad0ff'); c.dot(x, y + 1, '#5a9ae0')
def s_dash(c):
    b = c.add('b', R('#c8c0d0', '#8a8498', '#eae4f0')); s = c.add('s', STEEL)
    c.ellipse(b, 36, 9, 4, 4); c.poly(b, [(32, 12), (41, 12), (43, 20), (30, 20)]); c.line(b, 33, 20, 29, 24); c.line(b, 39, 20, 44, 24); c.line(s, 42, 14, 52, 11)
    for i, y in enumerate((7, 11, 15, 19)): c.line(c.add('l%d' % i, R('#f4ecd8', '#c8bca4')), 6 + i * 2, y, 24 - i, y)
def s_slam(c):
    r = c.add('r', ROCK); s = c.add('s', STEEL); w = c.add('w', WOOD)
    c.rect(r, 0, 21, 55, 25); c.line(w, 28, 2, 28, 14); c.rect(s, 22, 12, 34, 18)
    for x0, d in ((20, -1), (36, 1)):
        x = x0
        for y in range(21, 26): c.dot(x, y, '#1a1410'); x += d * (1 + (y % 2))
    for x, y in ((12, 17), (44, 16), (8, 19), (48, 19)): c.rect(r, x, y, x + 1, y + 1)
def s_fire(c):
    f = c.add('f', FIRE); core = c.add('c', R('#ffe08a', '#f8b84a', '#fffbe0'))
    c.ellipse(f, 34, 13, 8, 7); c.poly(f, [(27, 9), (8, 12), (14, 14), (6, 16), (28, 18)]); c.ellipse(core, 35, 13, 4, 3.5)
    for x, y in ((46, 6), (48, 19), (20, 5)): c.dot(x, y, '#ffd070')
def s_frost(c):
    i = c.add('i', ICE)
    c.poly(i, [(8, 13), (36, 9), (46, 13), (36, 17)]); c.line(c.add('h', R('#f0fcff', '#c0e8f8')), 14, 12, 40, 12)
    for x, y in ((48, 5), (50, 20), (20, 4), (26, 22)): sparkle(c, x, y, '#e0f8ff')
def s_bolt(c):
    l = c.add('l', R('#f8f08a', '#d0b83a', '#ffffe0', '#4a3a10'))
    c.poly(l, [(30, 0), (22, 12), (29, 12), (24, 25), (36, 9), (29, 9), (35, 0)])
    for x, y in ((14, 6), (44, 18), (42, 4)): sparkle(c, x, y, '#fffbd0')
def s_poison(c):
    gl = c.add('g', R('#8aa8b8', '#5a7888', '#c8e0ec')); p = c.add('p', POIS); ck = c.add('k', WOOD)
    c.ellipse(gl, 24, 16, 7, 7); c.rect(gl, 22, 4, 26, 10); c.rect(ck, 21, 2, 27, 4); c.ellipse(p, 24, 17, 5.5, 5)
    for x, y, r in ((38, 10, 2.5), (44, 16, 2), (36, 20, 1.5)): c.ellipse(c.add('b%d' % x, POIS), x, y, r, r)
    c.dot(22, 15, '#f0fff0'); c.dot(23, 14, '#f0fff0')
def s_trap(c):
    r = c.add('r', ROCK); s = c.add('s', STEEL)
    c.rect(r, 4, 20, 51, 25)
    for x in range(8, 50, 7): c.poly(s, [(x - 3, 21), (x + 3, 21), (x, 9 + (x % 3) * 2)])
    c.dot(29, 7, '#f04a4a'); c.dot(29, 8, '#9a2430')
def s_holy(c):
    h = c.add('h', HOLY)
    c.rect(h, 22, 0, 33, 25); c.rect(c.add('c', R('#fffbe0', '#fff0a0', '#ffffff')), 25, 0, 30, 25)
    for x, y in ((12, 8), (42, 6), (10, 19), (46, 18)): sparkle(c, x, y, '#fff6c0')
def s_heal(c):
    hr = c.add('h', R('#f0707a', '#c04050', '#ffa8b0'))
    c.ellipse(hr, 23, 10, 5, 5); c.ellipse(hr, 33, 10, 5, 5); c.poly(hr, [(18, 11), (38, 11), (28, 23)])
    c.dot(21, 8, '#fff0f0'); c.dot(22, 7, '#fff0f0')
    for x, y in ((10, 6), (46, 8), (44, 20), (12, 18)): c.rect(c.add('p%d' % x, POIS), x, y - 1, x, y + 1); c.rect(c.add('q%d' % x, POIS), x - 1, y, x + 1, y)
def s_str(c):
    k = c.add('k', SKIN); b = c.add('b', R('#c84a3a', '#8a2a20', '#f06a5a'))
    c.ellipse(k, 28, 12, 8, 6.5); c.rect(k, 21, 14, 35, 20); c.rect(b, 20, 20, 36, 25)
    for x in (23, 27, 31): c.dot(x, 9, '#b88a6a'); c.dot(x, 10, '#b88a6a')
    for x, y in ((12, 6), (44, 6), (10, 14), (46, 14)): c.line(c.add('r%d' % x, R('#f8e07a', '#d0a83a')), x, y, x + (2 if x < 28 else -2), y + 2)
def s_knives(c):
    s = c.add('s', STEEL); w = c.add('w', WOOD)
    for i, (x, y) in enumerate(((8, 6), (14, 13), (6, 20))):
        c.line(s, x + 12, y, x + 24, y); c.rect(w, x + 8, y, x + 11, y)
        for k in range(3): c.dot(x + 1 + k * 2, y, (230, 225, 210, 160 - k * 40))
def s_arrows(c):
    w = c.add('w', WOOD); s = c.add('s', STEEL); fe = c.add('f', R('#e8e0d0', '#b0a890', '#ffffff'))
    for x, y in ((10, 4), (20, 10), (8, 16), (26, 20)):
        c.line(w, x, y, x + 18, y + 4); c.poly(s, [(x + 18, y + 2), (x + 22, y + 5), (x + 17, y + 6)]); c.rect(fe, x - 1, y - 1, x + 1, y)
def s_bomb(c):
    b = c.add('b', R('#3a3a44', '#22222a', '#5a5a66', '#0e0e12')); f = c.add('f', FIRE)
    c.ellipse(b, 26, 15, 8, 8); c.rect(b, 24, 5, 28, 7); c.line(c.add('r', WOOD), 28, 5, 32, 2)
    sparkle(c, 33, 1, '#ffd070'); c.dot(22, 11, '#8a8a96'); c.dot(23, 10, '#8a8a96')
def s_root(c):
    v = c.add('v', VINE)
    for x0 in (14, 28, 42):
        pts = [(x0 + int(3 * math.sin(y * 0.7 + x0)), y) for y in range(25, 3, -1)]
        for (x1, y1), (x2, y2) in zip(pts, pts[1:]): c.line(v, x1, y1, x2, y2); c.line(v, x1 + 1, y1, x2 + 1, y2)
        c.ellipse(c.add('l%d' % x0, R('#86c46a', '#5a9a4a', '#b0e890')), x0 + 3, 10 + x0 % 5, 2.2, 1.4)
def s_eye(c):
    bk = c.add('b', R('#6a4a8a', '#4a2e66', '#8a6aaa')); pg = c.add('p', R('#f0e6cc', '#c8bca0', '#fffaf0'))
    c.rect(bk, 14, 6, 42, 23); c.rect(pg, 16, 7, 27, 21); c.rect(pg, 29, 7, 40, 21); c.rect(c.add('sp', R('#4a2e66')), 28, 6, 28, 23)
    for y in (10, 13, 16): c.line(c.add('t%d' % y, R('#8a7a60')), 18, y, 25, y); c.line(c.add('u%d' % y, R('#8a7a60')), 31, y, 38, y)
    sparkle(c, 48, 5, '#c8b0ff')
def s_blink(c):
    v = c.add('v', VOID)
    for r in (10, 7, 4):
        for a in np.linspace(0, 2 * math.pi, 40):
            x = 28 + r * 1.4 * math.cos(a + r); y = 13 + r * math.sin(a + r)
            if (a * 3 + r) % 2 < 1.2: c.set(v, int(x), int(y))
    c.ellipse(c.add('c', R('#e0c8ff', '#a87ad0', '#ffffff')), 28, 13, 2.5, 2)
def s_curse(c):
    sk = c.add('s', R('#8a6a9a', '#5a406a', '#b090c0', '#1e0e2e'))
    c.ellipse(sk, 28, 11, 8, 7); c.rect(sk, 23, 15, 33, 20)
    c.rect(c.add('e', R('#140a1a'), True), 23, 9, 26, 12); c.rect(c.add('f', R('#140a1a'), True), 30, 9, 33, 12)
    c.dot(24, 10, '#c04af0'); c.dot(31, 10, '#c04af0')
    for x in (25, 28, 31): c.dot(x, 19, '#1e0e2e')
def s_gold(c):
    g = c.add('g', GOLD)
    for x, y in ((18, 18), (28, 20), (38, 18), (23, 13), (33, 13), (28, 7)): c.ellipse(g, x, y, 4.5, 2.6)
    for x, y in ((12, 6), (44, 8)): sparkle(c, x, y, '#fff6c0')
def s_whirl(c):
    w = c.add('w', R('#c8d8e0', '#8aa0ac', '#f0fafc'))
    for y in range(3, 24, 3):
        r = 4 + (24 - y) * 0.7; ph = y * 0.9
        c.line(w, int(28 - r + math.sin(ph) * 2), y, int(28 + r + math.sin(ph) * 2), y)
    c.line(c.add('s', STEEL), 8, 6, 14, 10); c.line(c.add('t', STEEL), 48, 18, 42, 14)
def s_soul(c):
    s = c.add('s', R('#6ac0d8', '#3a8aa8', '#c0f0fc'))
    c.ellipse(s, 30, 10, 6, 6); c.poly(s, [(24, 11), (36, 11), (30, 22), (26, 19), (22, 24)])
    c.dot(28, 9, '#10202a'); c.dot(32, 9, '#10202a')
    for x, y in ((12, 8), (46, 16), (16, 20)): c.dot(x, y, '#a0e8f8')
def s_blood(c):
    d = c.add('d', BLOOD)
    c.ellipse(d, 28, 16, 7, 7); c.poly(d, [(22, 14), (34, 14), (28, 2)]); c.dot(25, 14, '#ffd0d0'); c.dot(25, 13, '#ffd0d0')
    for x, y in ((14, 20), (42, 20), (46, 12)): c.ellipse(c.add('s%d' % x, BLOOD), x, y, 1.6, 1.6)
def s_time(c):
    g = c.add('g', GOLD); gl = c.add('l', R('#a8c8d8', '#7898a8', '#e0f0f8')); sd = c.add('s', R('#e8c87a', '#b8984a'))
    c.rect(g, 19, 1, 37, 3); c.rect(g, 19, 22, 37, 24); c.poly(gl, [(21, 4), (35, 4), (29, 12), (29, 13), (35, 21), (21, 21), (27, 13), (27, 12)])
    c.poly(sd, [(23, 6), (33, 6), (28, 11)]); c.poly(sd, [(24, 21), (32, 21), (28, 17)])
def s_stun(c):
    for i, (x, y) in enumerate(((16, 10), (28, 6), (40, 10), (22, 18), (36, 18))):
        st = c.add('st%d' % i, R('#f8e07a', '#d0a83a', '#fffbe0')); c.rect(st, x - 1, y - 2, x + 1, y + 2); c.rect(st, x - 2, y - 1, x + 2, y + 1)
def s_thorns(c):
    v = c.add('v', R('#6a5a3a', '#463a24', '#8a7a52'))
    for y in (8, 17):
        c.line(v, 4, y, 52, y + 2); c.line(v, 4, y + 1, 52, y + 3)
        for x in range(8, 52, 6): c.dot(x, y - 1, '#d8c8a0'); c.dot(x + 3, y + 3, '#d8c8a0')
def s_shout(c):
    m = c.add('m', R('#e8c0a0', '#b88a6a', '#f8dcc4'))
    c.ellipse(m, 14, 13, 6, 7); c.rect(c.add('o', R('#3a1010'), True), 17, 11, 20, 16)
    for r in (6, 11, 16):
        for a in np.linspace(-0.7, 0.7, 12): c.dot(int(22 + r * math.cos(a) * 1.4), int(13 + r * math.sin(a)), '#fff0c8')
def s_bone(c):
    b = c.add('b', BONE)
    for y in (6, 12, 18): c.rect(b, 16, y, 40, y + 2); c.ellipse(b, 16, y + 1, 2.2, 2.2); c.ellipse(b, 40, y + 1, 2.2, 2.2)
    c.rect(b, 27, 4, 29, 22)
def s_crown(c):
    g = c.add('g', GOLD); c.rect(g, 16, 14, 40, 21)
    for x in (16, 22, 28, 34, 40): c.poly(g, [(x - 3, 15), (x + 3, 15), (x, 5)])
    c.dot(28, 17, '#e04a5a'); c.dot(21, 18, '#4ad08a'); c.dot(35, 18, '#4a9ae0')
def s_feather(c):
    f = c.add('f', FIRE); c.poly(f, [(12, 22), (40, 3), (46, 5), (20, 22)]); c.line(c.add('q', R('#ffe08a')), 14, 21, 42, 4)
    for x, y in ((30, 18), (44, 14), (22, 8)): c.dot(x, y, '#ffd070')
def s_scythe(c):
    w = c.add('w', WOOD); s = c.add('s', STEEL)
    c.line(w, 14, 24, 36, 2); c.line(w, 15, 24, 37, 2); c.poly(s, [(36, 2), (16, 4), (22, 8), (36, 5)])
    for x, y in ((44, 14), (40, 20)): c.dot(x, y, '#a0e8f8')
def s_key(c):
    g = c.add('g', GOLD); c.ellipse(g, 16, 13, 6, 6); c.rect(g, 20, 12, 44, 14); c.rect(g, 38, 14, 40, 18); c.rect(g, 43, 14, 44, 17)
    c.ellipse(c.add('h', R('#2a1e10'), True), 16, 13, 2.5, 2.5)
def s_slime(c):
    s = c.add('s', R('#5ab88a', '#3a8a62', '#8ae0b0')); c.ellipse(s, 28, 16, 10, 8); c.rect(s, 18, 20, 38, 23)
    c.ellipse(c.add('c', R('#f0d060', '#c0a030', '#fff0a0')), 28, 15, 3.5, 3.5); c.dot(22, 12, '#f0fff0'); c.dot(23, 11, '#f0fff0')

SCENES = ['slash', 'pierce', 'shield', 'dash', 'slam', 'fire', 'frost', 'bolt', 'poison', 'trap', 'holy', 'heal', 'str', 'knives', 'arrows',
          'bomb', 'root', 'eye', 'blink', 'curse', 'gold', 'whirl', 'soul', 'blood', 'time', 'stun', 'thorns', 'shout', 'bone', 'crown',
          'feather', 'scythe', 'key', 'slime']

if __name__ == '__main__':
    arrs = [scene(globals()['s_' + n]) for n in SCENES]   # 렌더는 테두리 1칸씩 붙어 58×28
    Image.fromarray(np.concatenate(arrs, 1)).save(sys.argv[1])
    print(arrs[0].shape, len(arrs))
