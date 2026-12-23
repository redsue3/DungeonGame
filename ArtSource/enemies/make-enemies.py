"""Enemy pixel art for DungeonGame. 48x48 logical canvas, saved 2x as 96x96 RGBA.
Each primitive paints a part (base colour); afterwards every part gets a top-left
highlight and bottom-right shadow, then a dark outline is added around the silhouette."""
import math, sys, os
from PIL import Image

N = 48

def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def shade(c, f):
    if f >= 1: return tuple(min(255, int(v + (255 - v) * (f - 1))) for v in c)
    return tuple(int(v * f) for v in c)

class Canvas:
    def __init__(self):
        self.col = [[None] * N for _ in range(N)]
        self.part = [[0] * N for _ in range(N)]
        self.flat = [[False] * N for _ in range(N)]   # pixels that skip shading (eyes, glints)
        self.pid = 0

    def _new(self, part):
        if part is None:
            self.pid += 1; return self.pid
        return part

    def px(self, x, y, c, part=None, flat=True):
        x, y = int(x), int(y)
        if 0 <= x < N and 0 <= y < N:
            self.col[y][x] = hexc(c) if isinstance(c, str) else c
            self.part[y][x] = part if part is not None else -1
            self.flat[y][x] = flat

    def fill(self, test, c, part=None, flat=False):
        p = self._new(part)
        cc = hexc(c) if isinstance(c, str) else c
        for y in range(N):
            for x in range(N):
                if test(x + 0.5, y + 0.5):
                    self.col[y][x] = cc; self.part[y][x] = p; self.flat[y][x] = flat
        return p

    def ell(self, cx, cy, rx, ry, c, **k):
        return self.fill(lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, c, **k)

    def rect(self, x0, y0, x1, y1, c, **k):   # inclusive pixel coords
        return self.fill(lambda x, y: x0 <= x - 0.5 <= x1 and y0 <= y - 0.5 <= y1, c, **k)

    def poly(self, pts, c, **k):
        def inside(x, y):
            n = len(pts); ins = False
            for i in range(n):
                x1, y1 = pts[i]; x2, y2 = pts[(i + 1) % n]
                if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                    ins = not ins
            return ins
        return self.fill(inside, c, **k)

    def line(self, x0, y0, x1, y1, c, w=1, **k):
        def d(x, y):
            vx, vy = x1 - x0, y1 - y0
            L = vx * vx + vy * vy or 1
            t = max(0, min(1, ((x - x0) * vx + (y - y0) * vy) / L))
            return math.hypot(x - (x0 + t * vx), y - (y0 + t * vy)) <= w / 2
        return self.fill(lambda x, y: d(x - 0.0, y - 0.0), c, **k)

    def erase(self, test):
        for y in range(N):
            for x in range(N):
                if test(x + 0.5, y + 0.5): self.col[y][x] = None

    def render(self, outline='#120c18'):
        out = [[None] * N for _ in range(N)]
        for y in range(N):
            for x in range(N):
                c = self.col[y][x]
                if c is None: continue
                if self.flat[y][x]: out[y][x] = c; continue
                p = self.part[y][x]
                def same(dx, dy):
                    xx, yy = x + dx, y + dy
                    return 0 <= xx < N and 0 <= yy < N and self.col[yy][xx] is not None and self.part[yy][xx] == p
                f = 1.0
                if not same(0, -1) or not same(-1, 0): f = 1.22
                if not same(0, 1) or not same(1, 0): f = 0.72
                if not same(0, -1) and not same(-1, 0): f = 1.32
                elif not same(0, 1) and not same(1, 0): f = 0.62
                out[y][x] = shade(c, f)
        img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
        oc = hexc(outline)
        for y in range(N):
            for x in range(N):
                if out[y][x] is not None:
                    img.putpixel((x, y), out[y][x] + (255,))
                elif any(0 <= x + dx < N and 0 <= y + dy < N and out[y + dy][x + dx] is not None
                         for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    img.putpixel((x, y), oc + (255,))
        # ground shadow under the feet
        return img

def eyes(c, pts, col='#ffe14d', pupil=None):
    for (x, y) in pts:
        c.px(x, y, col)
        if pupil: c.px(x, y + 1, pupil)

def ground(c, cx, w, y=46):
    pass

# ---------------------------------------------------------------- monsters
def slime(c, big=False):
    if big:
        c.ell(24, 33, 21, 14, '#4fae3c')
        c.rect(4, 33, 44, 44, '#4fae3c', part=c.pid)
        c.ell(24, 44, 20, 3, '#3d8f2e')
        c.ell(15, 25, 4, 3, '#a6e88a', flat=True)
        eyes(c, [(16, 32), (17, 32), (30, 32), (31, 32)], '#fff6c0')
        for x, y in [(16, 33), (17, 33), (30, 33), (31, 33)]: c.px(x, y, '#1a1a1a')
        c.rect(20, 38, 27, 38, '#1e3d17', flat=True)
        c.px(19, 37, '#1e3d17'); c.px(28, 37, '#1e3d17')
        # crown
        c.poly([(15, 21), (15, 12), (19, 16), (24, 9), (29, 16), (33, 12), (33, 21)], '#f2c230')
        c.px(24, 14, '#d0303a'); c.px(19, 18, '#3a7bd5'); c.px(29, 18, '#3a7bd5')
        # drips
        c.ell(9, 44, 2, 2, '#3d8f2e'); c.ell(40, 45, 2, 1.5, '#3d8f2e')
    else:
        c.ell(24, 36, 13, 10, '#5cc246')
        c.rect(11, 36, 37, 44, '#5cc246', part=c.pid)
        c.ell(18, 31, 3, 2, '#b4f29a', flat=True)
        for x, y in [(19, 37), (28, 37)]:
            c.px(x, y, '#ffffff'); c.px(x, y + 1, '#16220f')
        c.px(22, 41, '#1e3d17'); c.px(23, 42, '#1e3d17'); c.px(24, 42, '#1e3d17'); c.px(25, 41, '#1e3d17')

def thief(c):
    c.poly([(14, 46), (17, 24), (31, 24), (34, 46)], '#2d3142')              # cloak
    c.rect(19, 30, 29, 44, '#4a4f63')                                       # tunic
    c.rect(19, 36, 29, 37, '#6b4a2b')                                       # belt
    c.px(24, 36, '#d9b44a'); c.px(24, 37, '#d9b44a')
    c.ell(24, 20, 7, 8, '#2d3142')                                          # hood
    c.poly([(24, 9), (20, 14), (28, 14)], '#2d3142', part=c.pid)
    c.ell(24, 22, 4.5, 4, '#1a1c26', flat=True)                             # face shadow
    eyes(c, [(22, 22), (26, 22)], '#f0e6c8')
    c.rect(19, 26, 29, 28, '#a3322e')                                       # scarf
    c.rect(26, 28, 27, 32, '#a3322e', part=c.pid)
    c.rect(32, 33, 33, 35, '#c9a27a')                                       # hand
    c.line(33, 33, 40, 26, '#c8ccd6', w=1.6)                                # dagger
    c.rect(31, 33, 34, 33, '#6b4a2b')
    c.rect(19, 45, 22, 46, '#1d1f29'); c.rect(26, 45, 29, 46, '#1d1f29')

def bat(c, x, y, s=1.0):
    p = c.poly([(x, y), (x - 9 * s, y - 5 * s), (x - 8 * s, y + 1 * s), (x - 11 * s, y + 3 * s), (x - 5 * s, y + 3 * s), (x - 3 * s, y + 5 * s)], '#5a3a6e')
    c.poly([(x, y), (x + 9 * s, y - 5 * s), (x + 8 * s, y + 1 * s), (x + 11 * s, y + 3 * s), (x + 5 * s, y + 3 * s), (x + 3 * s, y + 5 * s)], '#5a3a6e', part=p)
    c.ell(x, y + 1 * s, 3 * s, 3.5 * s, '#3e2850')
    c.px(x - 2 * s, y - 3 * s, '#3e2850', part=c.pid, flat=False); c.px(x + 2 * s, y - 3 * s, '#3e2850', part=c.pid, flat=False)
    c.px(x - 1, y, '#ff4d4d'); c.px(x + 1, y, '#ff4d4d')
    c.px(x - 1, y + 3 * s, '#ffffff')

def bat_swarm(c):
    bat(c, 14, 18, 0.9)
    bat(c, 34, 15, 0.8)
    bat(c, 24, 32, 1.25)
    bat(c, 37, 36, 0.7)

def goblin(c, elite=False):
    skin = '#6fae3a' if not elite else '#4f8f2c'
    if elite:
        c.rect(15, 28, 33, 42, '#6b4a2b')                                   # leather armour
        c.rect(15, 28, 33, 30, '#8a8f99')                                   # pauldron line
        c.rect(17, 43, 21, 46, '#3c2a1c'); c.rect(27, 43, 31, 46, '#3c2a1c')
        c.ell(24, 20, 9, 8, skin)
        c.poly([(15, 18), (5, 12), (14, 22)], skin, part=c.pid)
        c.poly([(33, 18), (43, 12), (34, 22)], skin, part=c.pid)
        c.ell(24, 13, 9, 5, '#8a8f99')                                      # helm
        c.rect(15, 13, 33, 15, '#8a8f99', part=c.pid)
        c.poly([(16, 12), (12, 3), (19, 10)], '#e8dcc0'); c.poly([(32, 12), (36, 3), (29, 10)], '#e8dcc0')
        eyes(c, [(20, 20), (21, 20), (27, 20), (28, 20)], '#ff3b30')
        c.rect(21, 25, 27, 25, '#2a1a10', flat=True); c.px(22, 24, '#ffffff'); c.px(26, 24, '#ffffff')
        c.rect(10, 30, 14, 38, skin)                                        # arm
        c.line(9, 40, 9, 14, '#6b4a2b', w=2)                                # axe handle
        c.poly([(9, 14), (1, 11), (1, 23), (9, 20)], '#b8bec9')
        c.rect(34, 30, 38, 38, skin)
    else:
        c.rect(18, 31, 30, 41, '#7a5a35')                                   # tunic
        c.rect(18, 37, 30, 38, '#4a3320')
        c.rect(19, 42, 21, 46, skin); c.rect(27, 42, 29, 46, skin)
        c.ell(24, 24, 7, 6.5, skin)
        c.poly([(17, 22), (8, 17), (17, 27)], skin, part=c.pid)
        c.poly([(31, 22), (40, 17), (31, 27)], skin, part=c.pid)
        c.ell(24, 19, 7, 3.5, '#7a5a35')                                    # leather cap
        eyes(c, [(21, 24), (27, 24)], '#ffe14d', '#1a1a1a')
        c.rect(22, 28, 26, 28, '#2a1a10', flat=True)
        c.rect(14, 32, 17, 37, skin); c.rect(31, 32, 34, 37, skin)
        c.line(36, 44, 36, 14, '#8a6a42', w=1.4)                            # spear
        c.poly([(36, 9), (34, 15), (38, 15)], '#c8ccd6')

def skeleton(c, knight=False):
    bone = '#e6dfc8'
    if knight:
        c.poly([(13, 46), (16, 25), (32, 25), (35, 46)], '#6e2a2a')         # cape
        c.rect(16, 25, 32, 40, '#7d8796')                                   # breastplate
        c.rect(16, 33, 32, 34, '#59616e')
        c.rect(18, 41, 21, 46, '#59616e'); c.rect(27, 41, 30, 46, '#59616e')
        c.ell(24, 16, 8, 8, bone)                                           # skull
        c.rect(19, 21, 29, 24, bone, part=c.pid)
        c.ell(24, 12, 9, 6, '#7d8796')                                      # helm
        c.rect(15, 11, 33, 14, '#7d8796', part=c.pid)
        c.rect(23, 4, 25, 8, '#c23b3b')                                     # plume
        c.ell(21, 17, 2, 2, '#1a1414', flat=True); c.ell(27, 17, 2, 2, '#1a1414', flat=True)
        c.px(21, 17, '#5ad8ff'); c.px(27, 17, '#5ad8ff')
        c.rect(21, 23, 27, 23, '#8a8270', flat=True)
        c.rect(36, 26, 39, 36, '#7d8796')
        c.line(38, 30, 45, 6, '#c8ccd6', w=2.2)                             # greatsword
        c.rect(34, 30, 42, 31, '#d9b44a')
        c.poly([(4, 24), (14, 24), (14, 36), (9, 40), (4, 36)], '#59616e')  # shield
        c.rect(8, 27, 10, 35, '#d9b44a'); c.rect(6, 29, 12, 31, '#d9b44a')
    else:
        c.rect(23, 26, 25, 38, bone)                                        # spine
        for y in (28, 31, 34): c.rect(19, y, 29, y, bone)                   # ribs
        c.rect(19, 38, 29, 40, bone)                                        # pelvis
        c.rect(20, 41, 21, 46, bone); c.rect(27, 41, 28, 46, bone)
        c.rect(16, 27, 17, 36, bone); c.rect(31, 27, 32, 36, bone)
        c.ell(24, 19, 7, 7, bone)
        c.rect(20, 23, 28, 26, bone, part=c.pid)
        c.ell(21, 19, 2, 2, '#1a1414', flat=True); c.ell(27, 19, 2, 2, '#1a1414', flat=True)
        c.px(21, 19, '#ff6a3d'); c.px(27, 19, '#ff6a3d')
        c.rect(21, 25, 27, 25, '#8a8270', flat=True)
        c.line(33, 37, 40, 18, '#9a8a6a', w=1.8)                            # rusty sword
        c.rect(31, 35, 35, 36, '#6b4a2b')
        c.ell(13, 33, 6, 6, '#7a5130')                                      # round shield
        c.ell(13, 33, 2, 2, '#b8bec9')

def orc(c, kind='warrior'):
    skin = {'warrior': '#5f8a4a', 'grunt': '#7a9a55', 'chief': '#4d7a3c'}[kind]
    if kind == 'chief':
        c.poly([(8, 46), (11, 24), (37, 24), (40, 46)], '#6b4a2b')          # fur cloak
        c.rect(13, 26, 35, 42, '#8a6a42')
        c.ell(10, 24, 6, 5, '#9a7a52'); c.ell(38, 24, 6, 5, '#9a7a52')     # fur shoulders
        c.rect(13, 33, 35, 35, '#3c2a1c')
        c.rect(22, 33, 26, 35, '#d9b44a')
        c.rect(15, 43, 21, 46, '#3c2a1c'); c.rect(27, 43, 33, 46, '#3c2a1c')
        c.ell(24, 16, 9, 9, skin)
        c.rect(15, 16, 33, 22, skin, part=c.pid)
        c.ell(24, 9, 9, 4, '#59616e')
        c.poly([(16, 9), (8, 0), (11, 0), (19, 7)], '#e8dcc0'); c.poly([(32, 9), (40, 0), (37, 0), (29, 7)], '#e8dcc0')
        eyes(c, [(20, 15), (21, 15), (27, 15), (28, 15)], '#ff3b30')
        c.rect(19, 21, 29, 21, '#1a2a14', flat=True)
        c.rect(19, 18, 20, 20, '#f2ead2', flat=True); c.rect(28, 18, 29, 20, '#f2ead2', flat=True)
        c.rect(3, 28, 8, 38, skin); c.rect(40, 28, 45, 38, skin)
        c.line(43, 40, 43, 6, '#4a3320', w=2.2)
        c.poly([(43, 6), (35, 2), (33, 10), (35, 18), (43, 14)], '#b8bec9')
        c.poly([(43, 6), (47, 4), (47, 16), (43, 14)], '#b8bec9')
        c.px(38, 9, '#e9eef5')
    elif kind == 'warrior':
        c.rect(14, 27, 34, 41, '#6b4a2b')
        c.rect(14, 27, 34, 29, '#8a6a42')
        c.rect(14, 34, 34, 35, '#3c2a1c')
        c.rect(16, 42, 21, 46, '#3c2a1c'); c.rect(27, 42, 32, 46, '#3c2a1c')
        c.ell(24, 18, 8, 8, skin)
        c.rect(16, 18, 32, 24, skin, part=c.pid)
        c.rect(17, 12, 31, 13, '#2e2a26', flat=True)                         # brow / hair
        eyes(c, [(20, 17), (28, 17)], '#ffe14d', '#1a1a1a')
        c.rect(20, 23, 28, 23, '#1a2a14', flat=True)
        c.rect(20, 20, 21, 22, '#f2ead2', flat=True); c.rect(27, 20, 28, 22, '#f2ead2', flat=True)
        c.rect(9, 28, 13, 38, skin); c.rect(35, 28, 39, 38, skin)
        c.line(38, 40, 44, 14, '#7a5130', w=2.6)                             # club
        c.ell(44, 15, 3, 5, '#7a5130', part=c.pid)
        c.px(42, 13, '#c8ccd6'); c.px(45, 18, '#c8ccd6')
    else:  # grunt
        c.rect(17, 29, 31, 41, '#8a6a42')
        c.rect(17, 35, 31, 36, '#3c2a1c')
        c.rect(18, 42, 22, 46, '#3c2a1c'); c.rect(26, 42, 30, 46, '#3c2a1c')
        c.ell(24, 21, 7, 7, skin)
        c.rect(17, 21, 31, 26, skin, part=c.pid)
        c.ell(24, 16, 8, 4, '#7d8796')                                       # pot helmet
        c.rect(15, 17, 33, 18, '#7d8796', part=c.pid)
        eyes(c, [(21, 21), (27, 21)], '#ffe14d', '#1a1a1a')
        c.rect(21, 25, 27, 25, '#1a2a14', flat=True)
        c.px(21, 24, '#f2ead2'); c.px(27, 24, '#f2ead2')
        c.rect(13, 30, 16, 38, skin); c.rect(32, 30, 35, 38, skin)
        c.line(34, 45, 34, 8, '#7a5130', w=1.6)
        c.poly([(34, 2), (31, 10), (37, 10)], '#c8ccd6')

def spider(c):
    leg = '#3a2648'
    for s in (-1, 1):
        for i, (kx, ky, fx, fy) in enumerate([(13, 22, 5, 33), (12, 28, 3, 40), (13, 33, 6, 45), (16, 36, 12, 46)]):
            x0 = 24 + s * 5; kx = 24 + s * (24 - kx); fx = 24 + s * (24 - fx)
            c.line(x0, 31, kx, ky, leg, w=1.6, part=900 + i)
            c.line(kx, ky, fx, fy, leg, w=1.4, part=900 + i)
    c.ell(24, 26, 11, 9, '#5d3a78')                                         # abdomen
    c.poly([(24, 19), (20, 25), (24, 30), (28, 25)], '#5fe04a', flat=True)  # mark
    c.ell(24, 35, 6, 5, '#4a2d60')                                          # head
    eyes(c, [(22, 34), (26, 34), (23, 36), (25, 36)], '#7dff6a')
    c.px(22, 40, '#e6dfc8'); c.px(26, 40, '#e6dfc8')
    c.px(22, 41, '#5fe04a'); c.px(26, 41, '#5fe04a')

def viper(c):
    body = '#5a8a3a'
    c.ell(24, 41, 15, 5, body)                                              # coil base
    c.ell(24, 36, 11, 4.5, '#6a9a48')
    c.ell(24, 31, 7, 4, body)
    c.line(26, 30, 30, 20, '#6a9a48', w=5)                                  # neck
    c.ell(27, 16, 7, 5, body)                                               # head
    c.poly([(21, 15), (16, 17), (21, 19)], body, part=c.pid)
    for x in (12, 18, 24, 30, 36): c.px(x, 41, '#c9b24a'); c.px(x + 1, 40, '#c9b24a')
    for x in (18, 24, 30): c.px(x, 36, '#c9b24a')
    c.px(24, 15, '#ffe14d'); c.px(29, 15, '#ffe14d')
    c.px(24, 16, '#1a1a1a'); c.px(29, 16, '#1a1a1a')
    c.line(16, 18, 13, 18, '#d03a4a', w=1); c.px(12, 17, '#d03a4a'); c.px(12, 19, '#d03a4a')
    c.rect(29, 26, 31, 33, '#d8cf9a')                                       # belly

def bandit(c):
    c.rect(17, 28, 31, 41, '#7a3a2a')                                       # vest
    c.rect(21, 28, 27, 41, '#c9b48a')                                       # shirt
    c.rect(17, 36, 31, 37, '#3c2a1c'); c.px(24, 36, '#d9b44a')
    c.rect(18, 42, 22, 46, '#3a3f52'); c.rect(26, 42, 30, 46, '#3a3f52')
    c.ell(24, 20, 7, 7.5, '#c9946a')                                        # face
    c.ell(24, 15, 8, 4, '#a3322e')                                          # bandana
    c.poly([(31, 15), (37, 19), (34, 21), (31, 18)], '#a3322e', part=c.pid)
    c.rect(17, 21, 31, 25, '#2d3142')                                       # mask
    eyes(c, [(21, 19), (27, 19)], '#1a1a1a')
    c.rect(13, 29, 16, 37, '#c9946a'); c.rect(32, 29, 35, 37, '#c9946a')
    pts = [(34 + 10 * math.sin(t / 10), 36 - t) for t in range(0, 24)]
    for (x, y) in pts: c.px(x, y, '#c8ccd6', part=777, flat=False); c.px(x + 1, y, '#c8ccd6', part=777, flat=False)
    c.rect(32, 36, 37, 37, '#6b4a2b')

def mage(c, witch=False):
    robe = '#3d2a6b' if not witch else '#2a1f33'
    c.poly([(12, 46), (18, 24), (30, 24), (36, 46)], robe)
    c.rect(22, 26, 26, 46, shade(hexc(robe), 1.25))
    c.rect(16, 34, 32, 35, '#d9b44a' if not witch else '#7d3a8f')
    if witch:
        c.ell(24, 22, 6, 6, '#a8c0a0')                                      # pale green face
        c.poly([(13, 17), (35, 17), (31, 14), (26, 1), (22, 5), (17, 14)], '#1f1726')   # hat
        c.rect(19, 14, 29, 15, '#7d3a8f', part=None)
        eyes(c, [(22, 22), (26, 22)], '#e06cff')
        c.rect(22, 25, 26, 25, '#3a2a3a', flat=True)
        for i in range(6): c.px(17 - (i % 2), 23 + i, '#3a3240'); c.px(31 + (i % 2), 23 + i, '#3a3240')   # hair
        c.rect(34, 28, 37, 31, '#a8c0a0')
        c.ell(40, 24, 4, 4, '#b04ce0', flat=True)                           # cursed orb in hand
        c.ell(40, 24, 2, 2, '#f0b0ff', flat=True)
        c.rect(10, 28, 13, 31, '#a8c0a0')
        c.line(8, 30, 4, 26, '#5a4a60'); c.px(3, 25, '#e06cff')
    else:
        c.ell(24, 18, 8, 8, robe)                                           # hood
        c.poly([(24, 5), (18, 13), (30, 13)], robe, part=c.pid)
        c.ell(24, 20, 5, 4.5, '#120c18', flat=True)
        eyes(c, [(22, 20), (26, 20)], '#ff4dff')
        c.rect(32, 28, 35, 31, '#8a76b0')
        c.line(36, 46, 36, 10, '#4a3320', w=1.8)                            # staff
        c.ell(36, 8, 4, 4, '#9b3cff', flat=True); c.ell(35, 7, 1.5, 1.5, '#e7c8ff', flat=True)
        c.rect(13, 28, 16, 31, '#8a76b0')
        for (x, y) in [(8, 14), (42, 18), (6, 30), (41, 4)]: c.px(x, y, '#c48cff')

def cursed_warrior(c):
    arm = '#4a3d5c'
    c.rect(15, 25, 33, 41, arm)
    c.rect(15, 32, 33, 33, '#2a2233')
    c.line(19, 27, 24, 38, '#9b3cff', w=1, flat=True)                       # glowing cracks
    c.line(29, 28, 26, 36, '#9b3cff', w=1, flat=True)
    c.rect(17, 42, 21, 46, '#2a2233'); c.rect(27, 42, 31, 46, '#2a2233')
    c.ell(11, 26, 5, 4, arm); c.ell(37, 26, 5, 4, arm)
    c.ell(24, 16, 8, 8, arm)                                                # helm
    c.rect(16, 16, 32, 23, arm, part=c.pid)
    c.rect(18, 16, 30, 18, '#120c18', flat=True)                            # visor
    eyes(c, [(21, 17), (27, 17)], '#c86cff')
    c.rect(8, 29, 11, 37, arm)
    c.line(8, 39, 6, 10, '#6e6a7a', w=2.4)                                  # chipped blade
    c.rect(4, 37, 12, 38, '#3a3046')
    c.rect(37, 29, 40, 37, arm)
    for (x, y) in [(10, 8), (40, 12), (36, 4), (14, 3)]: c.px(x, y, '#9b3cff')

def bone_golem(c):
    bone = '#d8cfb4'
    c.ell(24, 30, 15, 12, '#3a3046')                                        # dark core
    for i, y in enumerate((22, 26, 30, 34)):                                # big ribs
        c.line(12 + i, y, 36 - i, y, bone, w=2.2, part=500)
    c.rect(22, 20, 26, 40, bone, part=500)
    c.ell(24, 30, 3, 3, '#5ad8a0', flat=True)                               # soul
    c.ell(7, 24, 6, 5, bone); c.ell(41, 24, 6, 5, bone)                     # shoulders
    c.line(5, 26, 4, 40, bone, w=4); c.line(43, 26, 44, 40, bone, w=4)      # arms
    c.ell(4, 42, 4, 3.5, bone); c.ell(44, 42, 4, 3.5, bone)                 # fists
    c.rect(15, 40, 20, 46, bone); c.rect(28, 40, 33, 46, bone)              # legs
    c.ell(24, 12, 7, 6.5, bone)                                             # skull
    c.rect(20, 15, 28, 19, bone, part=c.pid)
    c.ell(21, 12, 2, 2, '#120c18', flat=True); c.ell(27, 12, 2, 2, '#120c18', flat=True)
    c.px(21, 12, '#5ad8a0'); c.px(27, 12, '#5ad8a0')
    c.poly([(18, 8), (13, 2), (20, 6)], bone); c.poly([(30, 8), (35, 2), (28, 6)], bone)

def wraith(c):
    body = '#3a5a78'
    c.poly([(24, 6), (34, 14), (37, 30), (40, 42), (35, 38), (31, 44), (27, 39), (23, 45), (19, 39), (15, 44), (12, 38), (8, 42), (11, 30), (14, 14)], body)
    c.ell(24, 16, 7, 7, '#1f3346')
    c.ell(24, 18, 5, 5, '#0c141e', flat=True)
    eyes(c, [(22, 18), (26, 18)], '#8ef6ff')
    c.px(22, 19, '#4ac8e0'); c.px(26, 19, '#4ac8e0')
    c.poly([(11, 26), (2, 34), (4, 36), (12, 31)], body)                    # arms reaching
    c.poly([(37, 26), (46, 34), (44, 36), (36, 31)], body, part=c.pid)
    for (x, y) in [(2, 35), (3, 37), (46, 35), (45, 37)]: c.px(x, y, '#a8e8f0')
    for (x, y) in [(6, 10), (41, 8), (44, 22), (4, 20)]: c.px(x, y, '#8ef6ff')

def knight(c, death=False):
    arm = '#3a3d4a' if not death else '#1f1a24'
    trim = '#8a7a52' if not death else '#a3222e'
    if death:
        c.poly([(8, 46), (13, 22), (35, 22), (40, 46)], '#5a1018')          # cape
    c.rect(14, 24, 34, 40, arm)
    c.rect(14, 24, 34, 25, trim)
    c.rect(23, 26, 25, 39, trim)
    c.rect(16, 41, 21, 46, arm); c.rect(27, 41, 32, 46, arm)
    c.ell(10, 25, 6, 4.5, arm); c.ell(38, 25, 6, 4.5, arm)
    if death:
        c.poly([(5, 24), (2, 16), (9, 22)], '#1f1a24'); c.poly([(43, 24), (46, 16), (39, 22)], '#1f1a24')
    c.ell(24, 14, 8, 8, arm)
    c.rect(16, 14, 32, 21, arm, part=c.pid)
    c.rect(18, 15, 30, 16, '#0c0a10', flat=True)
    if death:
        eyes(c, [(21, 15), (22, 15), (26, 15), (27, 15)], '#ff2a2a')
        c.poly([(17, 10), (12, 0), (20, 7)], '#1f1a24'); c.poly([(31, 10), (36, 0), (28, 7)], '#1f1a24')
        c.rect(6, 28, 10, 38, arm)
        c.line(42, 44, 42, 2, '#5a5f6e', w=3.2)                             # huge blade
        c.line(42, 40, 42, 6, '#a3222e', w=0.8, flat=True)
        c.rect(37, 38, 47, 39, '#a3222e')
        c.rect(38, 28, 41, 37, arm)
    else:
        eyes(c, [(21, 15), (27, 15)], '#ffb14d')
        c.line(24, 6, 27, 1, '#5a3a3a', w=1.6)                              # broken plume
        c.rect(23, 5, 25, 7, '#5a3a3a')
        c.rect(38, 28, 41, 36, arm)
        c.line(40, 36, 46, 15, '#8a8f99', w=2)                              # broken sword
        c.poly([(46, 15), (45, 12), (47, 13)], '#8a8f99', part=c.pid)
        c.rect(37, 35, 43, 36, trim)
        c.poly([(3, 26), (12, 26), (12, 37), (8, 41), (3, 37)], '#4a4d5a')  # dented shield
        c.line(4, 29, 10, 36, '#2a2c36', w=1, flat=True)

def demon_lord(c):
    red = '#a82828'
    c.poly([(24, 24), (2, 6), (6, 18), (1, 22), (8, 26), (4, 34), (14, 32)], '#4a1420')   # wings
    c.poly([(24, 24), (46, 6), (42, 18), (47, 22), (40, 26), (44, 34), (34, 32)], '#4a1420', part=c.pid)
    c.rect(14, 24, 34, 40, red)
    c.rect(14, 24, 34, 27, '#2a1a1e')                                       # dark collar
    c.rect(20, 29, 22, 33, '#7a1818'); c.rect(26, 29, 28, 33, '#7a1818')     # abs
    c.rect(14, 36, 34, 38, '#2a1a1e'); c.rect(22, 36, 26, 38, '#f2c230')
    c.rect(15, 41, 21, 46, '#2a1a1e'); c.rect(27, 41, 33, 46, '#2a1a1e')
    c.ell(24, 16, 8, 8, red)
    c.rect(17, 16, 31, 22, red, part=c.pid)
    c.poly([(17, 11), (10, 3), (9, 9), (16, 15)], '#e8dcc0')                # horns
    c.poly([(31, 11), (38, 3), (39, 9), (32, 15)], '#e8dcc0')
    eyes(c, [(20, 16), (21, 16), (27, 16), (28, 16)], '#ffe14d')
    c.rect(20, 20, 28, 20, '#2a0a0a', flat=True)
    c.px(21, 21, '#ffffff'); c.px(27, 21, '#ffffff')
    c.rect(9, 27, 13, 37, red); c.rect(35, 27, 39, 37, red)
    c.ell(10, 39, 3, 3, '#ff7a2a', flat=True); c.ell(10, 39, 1.5, 1.5, '#ffe14d', flat=True)   # hellfire
    c.ell(38, 39, 3, 3, '#ff7a2a', flat=True); c.ell(38, 39, 1.5, 1.5, '#ffe14d', flat=True)
    c.poly([(19, 9), (24, 4), (29, 9), (27, 10), (24, 7), (21, 10)], '#f2c230')   # crown

MONSTERS = {
    'slime': lambda c: slime(c),
    'thief': thief,
    'bat_swarm': bat_swarm,
    'goblin_scout': lambda c: goblin(c),
    'skeleton_soldier': lambda c: skeleton(c),
    'goblin_elite': lambda c: goblin(c, True),
    'skeleton_elite': lambda c: skeleton(c, True),
    'giant_slime_boss': lambda c: slime(c, True),
    'orc': lambda c: orc(c, 'warrior'),
    'poison_spider': spider,
    'orc_grunt': lambda c: orc(c, 'grunt'),
    'swamp_viper': viper,
    'bandit_raider': bandit,
    'dark_mage_elite': lambda c: mage(c),
    'orc_warchief_boss': lambda c: orc(c, 'chief'),
    'cursed_warrior': cursed_warrior,
    'shadow_witch': lambda c: mage(c, True),
    'bone_golem': bone_golem,
    'wraith': wraith,
    'fallen_knight': lambda c: knight(c),
    'death_knight_elite': lambda c: knight(c, True),
    'demon_lord_boss': demon_lord,
}

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for name, fn in MONSTERS.items():
        c = Canvas(); fn(c)
        c.render().resize((96, 96), Image.NEAREST).save(os.path.join(out, name + '.png'))
    print(len(MONSTERS))
