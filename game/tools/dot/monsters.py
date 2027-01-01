# 적 32종 도트. 몸 틀(사람형·물컹이·네발·날개·뱀·거미·유령·골렘·상자)에 부위 색과 소품을 얹어 한 칸씩 찍는다.
# 프레임 7장: idle0 idle1 atk0(예비) atk1(덮침) atk2(돌아옴) hurt dead — 시트 한 칸 = 캔버스 크기
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from sprite import Canvas, ramp, save_sheet

R = ramp
FR = ['idle0', 'idle1', 'atk0', 'atk1', 'atk2', 'hurt', 'dead']
SIZE = {'s': (28, 26), 'm': (34, 38), 'l': (42, 46), 'b': (52, 56)}
K = {'s': 0.75, 'm': 1.0, 'l': 1.2, 'b': 1.45}

class B:   # 32×36 기준 좌표를 크기에 맞게 늘려 찍는 붓
    def __init__(s, c, k, W, H): s.c, s.k = c, k; s.ox = W / 2 - 16 * k; s.oy = H - 36 * k
    def X(s, x): return int(round(s.ox + x * s.k))
    def Y(s, y): return int(round(s.oy + y * s.k))
    def rect(s, p, x0, y0, x1, y1): s.c.rect(p, s.X(x0), s.Y(y0), max(s.X(x0), s.X(x1 + 1) - 1), max(s.Y(y0), s.Y(y1 + 1) - 1))
    def ell(s, p, cx, cy, rx, ry): s.c.ellipse(p, s.ox + cx * s.k, s.oy + cy * s.k, max(0.8, rx * s.k), max(0.8, ry * s.k))
    def poly(s, p, pts): s.c.poly(p, [(s.X(x), s.Y(y)) for x, y in pts])
    def line(s, p, x0, y0, x1, y1, w=1):
        s.c.line(p, s.X(x0), s.Y(y0), s.X(x1), s.Y(y1))
        if w > 1 or s.k >= 1.35: s.c.line(p, s.X(x0) + 1, s.Y(y0), s.X(x1) + 1, s.Y(y1))
    def dot(s, x, y, col, n=None):
        n = n or max(1, int(round(s.k)))
        for dy in range(n):
            for dx in range(n): s.c.dot(s.X(x) + dx, s.Y(y) + dy, col)

STEEL = R('#b8c2ce', '#7a8494', '#e8eef4', '#343c4a'); WOOD = R('#7a5030', '#4e321c', '#9a6a44'); GOLD = R('#d8ae48', '#9a7426', '#f4d67a')
BONE = R('#e4ddc8', '#a8a088', '#fbf8ee', '#4a4438'); DARKM = R('#4a4a58', '#2e2e3a', '#66667a', '#16161e')

# ── 사람형 ──
def humanoid(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); bob = f.get('bob', 0)
    L = {None: 0, 0: -1, 1: 2, 2: 0}[a] + (-1 if hurt else 0); y0 = bob + (1 if hurt else 0)
    skin = b.c.add('skin', P['skin']); body = b.c.add('body', P['body']); legs = b.c.add('legs', P.get('legs', P['body']))
    boot = b.c.add('boot', P.get('boot', R('#4a3424', '#2e2016', '#62462e'))); arm = b.c.add('arm', P.get('arm', P['body']))
    cape = b.c.add('cape', P['cape']) if P.get('cape') else None
    hd = P['head']; wide = P.get('wide', 0)
    if cape is not None: b.poly(cape, [(10 + L, 17 + y0), (22 + L, 17 + y0), (24 + L, 33), (8 + L, 33)])
    # 다리
    b.rect(legs, 12, 28, 14, 32); b.rect(legs, 17, 28, 19, 32); b.rect(boot, 11, 33, 14, 35); b.rect(boot, 17, 33, 20, 35)
    # 몸
    if P.get('robe'): b.poly(body, [(11 + L, 18 + y0), (21 + L, 18 + y0), (24 + L, 35), (8 + L, 35)])
    else: b.rect(body, 10 - wide + L, 18 + y0, 21 + wide + L, 28 + y0)
    if P.get('belt'): bl = b.c.add('belt', P['belt']); b.rect(bl, 10 - wide + L, 26 + y0, 21 + wide + L, 26 + y0)
    if P.get('ribs'):
        for yy in (20, 22, 24): b.rect(skin, 13 + L, yy + y0, 18 + L, yy + y0)
    # 팔
    b.rect(arm, 8 - wide + L, 19 + y0, 9 - wide + L, 25 + y0); b.rect(arm, 22 + wide + L, 19 + y0, 23 + wide + L, 25 + y0)
    b.rect(skin if not P.get('glove') else arm, 8 - wide + L, 26 + y0, 9 - wide + L, 27 + y0)
    if P.get('pads'): pd = b.c.add('pads', P['pads']); b.ell(pd, 8.5 - wide + L, 19.5 + y0, 2.2, 1.6); b.ell(pd, 23.5 + wide + L, 19.5 + y0, 2.2, 1.6)
    # 머리
    hx, hy = L, y0; ey = P.get('eye', '#f4e04a'); eye2 = P.get('eye2', ey)
    def eyes(xl, xr, yy, w=2):
        for x in (xl, xr):
            if hurt: b.dot(x, yy + 1, '#1a1018'); b.dot(x + 1, yy + 1, '#1a1018'); continue
            b.dot(x, yy, ey); b.dot(x + 1, yy, eye2) if w == 2 else None
    if hd == 'goblin':
        b.ell(skin, 16 + hx, 11 + hy, 7, 6.5); b.poly(skin, [(9 + hx, 9 + hy), (2 + hx, 6 + hy), (9 + hx, 13 + hy)]); b.poly(skin, [(23 + hx, 9 + hy), (30 + hx, 6 + hy), (23 + hx, 13 + hy)])
        if not hurt: b.dot(12 + hx, 10 + hy, '#1a1018'); b.dot(19 + hx, 10 + hy, '#1a1018')
        eyes(12 + hx, 19 + hx, 11 + hy); b.rect(b.c.add('m', R('#5a2a24')), 14 + hx, 15 + hy, 18 + hx, 15 + hy); b.dot(15 + hx, 16 + hy, '#f4f0e0'); b.dot(17 + hx, 16 + hy, '#f4f0e0')
    elif hd == 'orc':
        b.ell(skin, 16 + hx, 11 + hy, 8, 7); b.rect(skin, 10 + hx, 13 + hy, 22 + hx, 18 + hy)
        b.rect(b.c.add('brow', R(P['skin'][1])), 10 + hx, 9 + hy, 22 + hx, 9 + hy)
        eyes(12 + hx, 19 + hx, 10 + hy); b.dot(12 + hx, 15 + hy, '#f4f0e0'); b.dot(12 + hx, 14 + hy, '#f4f0e0'); b.dot(20 + hx, 15 + hy, '#f4f0e0'); b.dot(20 + hx, 14 + hy, '#f4f0e0')
    elif hd == 'hood':
        hood = b.c.add('hood', P['hood']); b.ell(hood, 16 + hx, 11 + hy, 8, 8); b.rect(hood, 9 + hx, 12 + hy, 23 + hx, 18 + hy)
        sh = b.c.add('shadow', R('#221a22', '#161016', '#2e242e'), True); b.ell(sh, 16 + hx, 13 + hy, 5, 4)
        if P.get('mask'): b.rect(b.c.add('mask', P['mask']), 11 + hx, 14 + hy, 21 + hx, 17 + hy)
        eyes(13 + hx, 18 + hx, 12 + hy)
    elif hd == 'skull':
        b.ell(skin, 16 + hx, 10 + hy, 7, 6.5); b.rect(skin, 12 + hx, 14 + hy, 20 + hx, 17 + hy)
        so = b.c.add('sock', R('#201822', '#140e16', '#2a2030'), True); b.rect(so, 12 + hx, 10 + hy, 14 + hx, 12 + hy); b.rect(so, 18 + hx, 10 + hy, 20 + hx, 12 + hy)
        for x in (13, 15, 17, 19): b.dot(x + hx, 16 + hy, '#3a3028', 1)
        if not hurt: b.dot(13 + hx, 11 + hy, ey); b.dot(19 + hx, 11 + hy, ey)
    elif hd == 'helm':
        hm = b.c.add('helm', P['helm']); b.ell(hm, 16 + hx, 11 + hy, 7.5, 7.5); b.rect(hm, 9 + hx, 11 + hy, 23 + hx, 18 + hy)
        vs = b.c.add('visor', R('#140e16', '#0a060c', '#1e1620'), True); b.rect(vs, 11 + hx, 12 + hy, 21 + hx, 13 + hy); b.rect(vs, 15 + hx, 14 + hy, 17 + hx, 17 + hy)
        if not hurt: b.dot(12 + hx, 12 + hy, ey); b.dot(13 + hx, 12 + hy, eye2); b.dot(19 + hx, 12 + hy, eye2); b.dot(20 + hx, 12 + hy, ey)
    elif hd == 'witch':
        hr = b.c.add('hair', P['hair']); b.ell(hr, 16 + hx, 12 + hy, 8, 7.5); b.rect(hr, 8 + hx, 12 + hy, 24 + hx, 24 + hy)
        b.rect(skin, 11 + hx, 10 + hy, 21 + hx, 17 + hy)
        for x in (12 + hx, 18 + hx):
            if hurt: b.dot(x, 13 + hy, '#2e1c2a'); b.dot(x + 1, 13 + hy, '#2e1c2a'); continue
            b.dot(x, 12 + hy, '#2e1c2a'); b.dot(x + 1, 12 + hy, '#2e1c2a'); b.dot(x, 13 + hy, ey); b.dot(x + 1, 13 + hy, '#fbf8f0'); b.dot(x, 14 + hy, ey); b.dot(x + 1, 14 + hy, ey)
        b.dot(16 + hx, 16 + hy, '#8a2a4a'); b.rect(hr, 11 + hx, 9 + hy, 21 + hx, 10 + hy)
    elif hd == 'demon':
        b.ell(skin, 16 + hx, 11 + hy, 7.5, 7); b.rect(skin, 11 + hx, 14 + hy, 21 + hx, 17 + hy)
        eyes(12 + hx, 18 + hx, 11 + hy); b.rect(b.c.add('m', R('#2a0e12')), 13 + hx, 15 + hy, 19 + hx, 15 + hy)
    # 머리 장식
    for ex in P.get('extra', []): EXTRA[ex](b, hx, hy, P, f)
    # 무기 (오른쪽이 앞)
    w = P.get('weapon')
    if w: WEAPON[w](b, a, L, y0, P)

def hat_band(b, hx, hy, P, f):
    bd = b.c.add('band', P.get('band', R('#b83a34', '#7a2420', '#e05a50'))); b.rect(bd, 9 + hx, 7 + hy, 23 + hx, 8 + hy); b.rect(bd, 23 + hx, 8 + hy, 25 + hx, 10 + hy)
def horns(b, hx, hy, P, f):
    hn = b.c.add('horn', P.get('horn', BONE)); b.poly(hn, [(9 + hx, 8 + hy), (4 + hx, 1 + hy), (6 + hx, 0 + hy), (12 + hx, 6 + hy)]); b.poly(hn, [(23 + hx, 8 + hy), (28 + hx, 1 + hy), (26 + hx, 0 + hy), (20 + hx, 6 + hy)])
def crown(b, hx, hy, P, f):
    g = b.c.add('crown', GOLD); b.rect(g, 10 + hx, 3 + hy, 22 + hx, 5 + hy)
    for x in (10, 14, 18, 22): b.rect(g, x + hx, 1 + hy, x + hx, 2 + hy)
    b.dot(16 + hx, 4 + hy, '#e04a5a')
def witch_hat(b, hx, hy, P, f):
    h = b.c.add('hat', P.get('hatc', R('#4a2a6a', '#2e1846', '#6a448e'))); b.rect(h, 5 + hx, 6 + hy, 27 + hx, 7 + hy); b.poly(h, [(10 + hx, 6 + hy), (22 + hx, 6 + hy), (19 + hx, -3 + hy), (25 + hx, -6 + hy)])
    b.rect(b.c.add('hb', R('#c84a9a', '#8a2a6a')), 10 + hx, 5 + hy, 21 + hx, 5 + hy)
def crest(b, hx, hy, P, f):
    cr = b.c.add('crest', P.get('crestc', R('#b83a34', '#7a2420', '#e05a50'))); b.poly(cr, [(14 + hx, 4 + hy), (18 + hx, 4 + hy), (20 + hx, -2 + hy), (12 + hx, -1 + hy)])
def spikes(b, hx, hy, P, f):
    sp = b.c.add('spk', P['helm']);
    for x in (10, 16, 22): b.poly(sp, [(x - 2 + hx, 5 + hy), (x + 2 + hx, 5 + hy), (x + hx, -1 + hy)])
def fur(b, hx, hy, P, f):
    fr = b.c.add('fur', R('#8a8478', '#5e5a50', '#aaa498')); b.ell(fr, 9 + hx, 19 + hy, 4, 3); b.ell(fr, 23 + hx, 19 + hy, 4, 3)
def smoke(b, hx, hy, P, f):
    fl = b.c.add('flame', R('#f0803a', '#c04a1e', '#ffd070'))
    t = f.get('bob', 0); b.poly(fl, [(10 + hx, 6 + hy), (22 + hx, 6 + hy), (19 + hx, -1 + hy - t), (16 + hx, 2 + hy), (13 + hx, -2 + hy + t)])
EXTRA = {'band': hat_band, 'horns': horns, 'crown': crown, 'witch_hat': witch_hat, 'crest': crest, 'spikes': spikes, 'fur': fur, 'flame': smoke}

def hand(a, L, y0): return {None: (24 + L, 26 + y0), 0: (22 + L, 19 + y0), 1: (27 + L, 22 + y0), 2: (24 + L, 26 + y0)}[a]
def w_dagger(b, a, L, y0, P):
    s = b.c.add('st', STEEL); x, y = hand(a, L, y0)
    if a == 1: b.line(s, x, y, x + 4, y)
    else: b.line(s, x, y, x + 1, y - 4)
def w_sword(b, a, L, y0, P, n=8):
    s = b.c.add('st', P.get('blade', STEEL)); g = b.c.add('g', GOLD); x, y = hand(a, L, y0)
    if a == 0: b.line(s, x, y, x - 2, y - n)
    elif a == 1: b.line(s, x, y, x + n, y + 1)
    else: b.line(s, x, y, x + 3, y - n + 1)
    b.dot(x, y, GOLD[2])
def w_great(b, a, L, y0, P): w_sword(b, a, L, y0, P, 13)
def w_club(b, a, L, y0, P):
    wd = b.c.add('wd', WOOD); x, y = hand(a, L, y0)
    if a == 1: b.line(wd, x, y, x + 6, y + 1, 2); b.ell(wd, x + 7, y + 1, 2.2, 2.2)
    elif a == 0: b.line(wd, x, y, x - 2, y - 7, 2); b.ell(wd, x - 2, y - 8, 2.2, 2.2)
    else: b.line(wd, x, y, x + 2, y - 6, 2); b.ell(wd, x + 2, y - 7, 2.2, 2.2)
def w_axe(b, a, L, y0, P):
    wd = b.c.add('wd', WOOD); s = b.c.add('st', STEEL); x, y = hand(a, L, y0)
    if a == 1: b.line(wd, x, y, x + 7, y); b.poly(s, [(x + 5, y - 4), (x + 9, y - 3), (x + 9, y + 3), (x + 5, y + 4)])
    else:
        tx, ty = (x - 2, y - 9) if a == 0 else (x + 2, y - 8); b.line(wd, x, y + 2, tx, ty); b.poly(s, [(tx - 1, ty), (tx + 4, ty - 2), (tx + 5, ty + 3), (tx, ty + 4)])
def w_staff(b, a, L, y0, P):
    wd = b.c.add('wd', P.get('staffc', WOOD)); gm = b.c.add('gem', P.get('gem', R('#5af08a', '#2aa058', '#c8ffd8'))); x = 25 + L + (1 if a == 1 else 0); top = 7 + y0 - (2 if a == 0 else 0)
    b.line(wd, x, top, x, 34); b.ell(gm, x + 0.5, top - 1.5, 1.8, 2)
def w_scythe(b, a, L, y0, P):
    wd = b.c.add('wd', R('#3a2e3a', '#221a22', '#52445a')); s = b.c.add('st', P.get('blade', STEEL)); x = 25 + L + (2 if a == 1 else 0); top = 4 + y0 - (2 if a == 0 else 0)
    b.line(wd, x, top, x - 1, 34); b.poly(s, [(x, top), (x - 11, top + 2), (x - 8, top), (x, top - 2)])
def w_sling(b, a, L, y0, P):
    st = b.c.add('rock', R('#8a8478', '#5e5a50', '#aaa498')); x, y = hand(a, L, y0)
    b.ell(st, x + (3 if a == 1 else 0), y - (4 if a == 0 else 0), 1.6, 1.6)
def w_trident(b, a, L, y0, P):
    g = b.c.add('tr', GOLD); x = 25 + L + (2 if a == 1 else 0); top = 5 + y0 - (2 if a == 0 else 0)
    b.line(g, x, top, x, 34); b.rect(g, x - 2, top, x + 2, top); b.line(g, x - 2, top, x - 2, top - 3); b.line(g, x + 2, top, x + 2, top - 3); b.line(g, x, top, x, top - 4)
WEAPON = {'dagger': w_dagger, 'sword': w_sword, 'great': w_great, 'club': w_club, 'axe': w_axe, 'staff': w_staff, 'scythe': w_scythe, 'sling': w_sling, 'trident': w_trident}

# ── 물컹이 ──
def blob(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); sq = {None: f.get('bob', 0), 0: 2, 1: -2, 2: 0}[a]
    L = {None: 0, 0: -1, 1: 2, 2: 0}[a]
    bd = b.c.add('body', P['body']); rx = 12 + sq * 0.6; ry = 9 - sq * 0.8
    b.ell(bd, 16 + L, 35 - ry, rx, ry); b.rect(bd, 16 + L - rx + 1, 33, 16 + L + rx - 1, 35)
    cy = 35 - ry
    if P.get('skullmark'): sk = b.c.add('sm', BONE); b.ell(sk, 16 + L, cy - 1, 3.5, 3); b.dot(14 + L, cy - 2, '#2a3a2a'); b.dot(17 + L, cy - 2, '#2a3a2a')
    for x in ([12, 19] if not P.get('skullmark') else [9, 22]):
        if hurt: b.dot(x + L, cy, '#1a1018'); b.dot(x + 1 + L, cy, '#1a1018'); continue
        b.dot(x + L, cy - 1, '#1a1a22'); b.dot(x + 1 + L, cy - 1, '#1a1a22'); b.dot(x + L, cy, P.get('eye', '#1a1a22')); b.dot(x + 1 + L, cy, '#fbfbf4')
    b.dot(16 + L, cy + 3, '#1a1a22') if not hurt else None
    hl = P['body'][3]; b.dot(9 + L, cy - 5, hl); b.dot(10 + L, cy - 6, hl); b.dot(11 + L, cy - 6, hl)
    for ex in P.get('extra', []): EXTRA[ex](b, L, int(cy - 14), P, f)

# ── 네발 (쥐, 구울) ──
def quad(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); bob = f.get('bob', 0); L = {None: 0, 0: -2, 1: 3, 2: 0}[a] - (1 if hurt else 0)
    bd = b.c.add('body', P['body']); sk = b.c.add('skin', P.get('skin', P['body'])); lg = b.c.add('leg', P.get('leg', P['body']))
    b.ell(bd, 14 + L, 26 + bob, 10, 6.5)
    for x in (7, 11, 17, 21): b.rect(lg, x + L, 30, x + 1 + L, 35)
    hx = 24 + L; b.ell(bd, hx, 23 + bob, 6, 5); b.poly(sk, [(hx + 4, 21 + bob), (hx + 9, 24 + bob), (hx + 4, 27 + bob)])
    if P.get('ears'): b.ell(sk, hx - 2, 18 + bob, 2, 2.4); b.ell(sk, hx + 2, 18 + bob, 2, 2.4)
    if P.get('tail'): b.line(sk, 4 + L, 26 + bob, -1 + L, 22 + bob); b.line(sk, -1 + L, 22 + bob, -2 + L, 18 + bob)
    if P.get('spine'):
        for x in range(8, 22, 3): b.dot(x + L, 19 + bob, P['spine'])
    if not hurt: b.dot(hx + 1, 22 + bob, P.get('eye', '#e03a3a')); b.dot(hx + 2, 22 + bob, P.get('eye', '#e03a3a'))
    else: b.dot(hx + 1, 22 + bob, '#1a1018')
    if a == 1: b.dot(hx + 6, 25 + bob, '#f4f0e0'); b.dot(hx + 8, 25 + bob, '#f4f0e0')

def bats(b, P, f):
    bd = b.c.add('body', P['body']); wg = b.c.add('wing', P['wing']); a = f.get('a'); hurt = f.get('hurt')
    up = f.get('bob', 0) == 0
    for i, (cx, cy) in enumerate([(9, 13), (23, 9), (16, 24)]):
        if a == 1: cx += 4
        if a == 0: cx -= 2
        flap = up if i != 1 else not up
        b.ell(bd, cx, cy, 3.6, 3.4); b.poly(bd, [(cx - 3, cy - 2), (cx - 2, cy - 6), (cx, cy - 3)]); b.poly(bd, [(cx + 3, cy - 2), (cx + 2, cy - 6), (cx, cy - 3)])
        if flap: b.poly(wg, [(cx - 3, cy), (cx - 11, cy - 7), (cx - 9, cy + 2)]); b.poly(wg, [(cx + 3, cy), (cx + 11, cy - 7), (cx + 9, cy + 2)])
        else: b.poly(wg, [(cx - 3, cy), (cx - 11, cy + 5), (cx - 6, cy + 3)]); b.poly(wg, [(cx + 3, cy), (cx + 11, cy + 5), (cx + 6, cy + 3)])
        if not hurt: b.dot(cx - 2, cy - 1, '#f04a4a', 1); b.dot(cx + 1, cy - 1, '#f04a4a', 1)

def snake(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); bob = f.get('bob', 0)
    bd = b.c.add('body', P['body']); bl = b.c.add('belly', P['belly'])
    b.ell(bd, 14, 31, 11, 4.5); b.ell(bd, 12, 27, 7, 3.6)
    hx, hy = {None: (19, 14 + bob), 0: (15, 12), 1: (25, 18), 2: (19, 15)}[a]
    b.poly(bd, [(10, 27), (14, 27), (hx + 1, hy + 4), (hx - 2, hy + 3)])
    b.ell(bl, (10 + hx) / 2 + 1, (27 + hy) / 2 + 2, 1.4, 3)
    b.ell(bd, hx + 1, hy, 4.5, 3.2)
    if not hurt: b.dot(hx + 2, hy - 1, '#f4d04a'); b.dot(hx + 3, hy - 1, '#1a1018', 1)
    if a == 1 or a == 0: b.dot(hx + 6, hy + 1, '#e04a5a'); b.dot(hx + 7, hy + 2, '#e04a5a')

def spider(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); bob = f.get('bob', 0); L = {None: 0, 0: -2, 1: 3, 2: 0}[a]
    bd = b.c.add('body', P['body']); lg = b.c.add('leg', P['leg']); mk = b.c.add('mk', P['mark'])
    for i, s in enumerate((-1, 1)):
        for j, x in enumerate((8, 12, 20, 24)):
            kx = x + L; b.line(lg, kx, 27 + bob, kx + (x - 16) * 0.45, 22 + bob - (j % 2)); b.line(lg, kx + (x - 16) * 0.45, 22 + bob - (j % 2), kx + (x - 16) * 0.8, 35)
    b.ell(bd, 12 + L, 26 + bob, 7, 5.5); b.ell(bd, 21 + L, 27 + bob, 4.5, 4)
    b.poly(mk, [(10 + L, 24 + bob), (14 + L, 24 + bob), (12 + L, 28 + bob)])
    if not hurt:
        for x, y in ((21, 26), (23, 26), (22, 25), (24, 27)): b.dot(x + L, y + bob, '#f04a6a', 1)

def ghost(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); bob = f.get('bob', 0); L = {None: 0, 0: -2, 1: 3, 2: 0}[a] - (1 if hurt else 0)
    cl = b.c.add('cloak', P['cloak']); sh = b.c.add('in', R('#0e0a12', '#08060a', '#16121c'), True)
    y = -1 + bob
    b.ell(cl, 16 + L, 12 + y, 8, 8); b.poly(cl, [(8 + L, 12 + y), (24 + L, 12 + y), (25 + L, 26 + y), (20 + L, 31 + y), (16 + L, 28 + y), (12 + L, 32 + y), (7 + L, 26 + y)])
    b.ell(sh, 16 + L, 14 + y, 5, 4.5)
    arm = (27 + L, 18 + y) if a == 1 else (24 + L, 20 + y); b.poly(cl, [(22 + L, 16 + y), (arm[0], arm[1] - 2), (arm[0] + 1, arm[1] + 1), (21 + L, 21 + y)])
    if not hurt: b.dot(13 + L, 13 + y, P['eye']); b.dot(14 + L, 13 + y, P['eye']); b.dot(18 + L, 13 + y, P['eye']); b.dot(19 + L, 13 + y, P['eye'])
    for ex in P.get('extra', []): EXTRA[ex](b, L, y, P, f)
    if P.get('wisp'): wp = b.c.add('wisp', P['wisp']); b.ell(wp, 28 + L, 10 + y - bob, 1.8, 2.6)

def golem(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); bob = f.get('bob', 0); L = {None: 0, 0: -1, 1: 2, 2: 0}[a] - (1 if hurt else 0)
    bd = b.c.add('body', P['body']); dk = b.c.add('dk', P.get('joint', DARKM)); cr = b.c.add('core', P['core'])
    y = bob
    b.rect(bd, 11, 29, 14, 35); b.rect(bd, 18, 29, 21, 35)
    b.ell(bd, 16 + L, 21 + y, 10, 7.5); b.rect(bd, 9 + L, 24 + y, 23 + L, 28 + y); b.rect(dk, 10 + L, 27 + y, 22 + L, 28 + y)
    b.ell(bd, 16 + L, 10 + y, 4.8, 4.2); b.rect(dk, 13 + L, 13 + y, 19 + L, 14 + y)
    ax = 29 + L + (3 if a == 1 else 0); ay = 26 + y - (6 if a == 0 else 0)
    b.ell(bd, 5 + L, 17 + y, 3.6, 3.2); b.rect(bd, 3 + L, 19 + y, 6 + L, 27 + y); b.ell(bd, 4.5 + L, 29 + y, 2.6, 2.2)
    b.ell(bd, 27 + L, 17 + y, 3.6, 3.2); b.line(bd, 27 + L, 19 + y, ax - 2, ay - 1, 2); b.ell(bd, ax - 2, ay, 3, 2.8)
    b.ell(cr, 16 + L, 20 + y, 2.6, 2.6)
    if not hurt: b.dot(14 + L, 9 + y, P['eye']); b.dot(18 + L, 9 + y, P['eye'])
    if P.get('ribs'):
        for yy in (17, 23): b.rect(dk, 9 + L, yy + y, 12 + L, yy + y); b.rect(dk, 20 + L, yy + y, 23 + L, yy + y)
    if P.get('coins'):
        for x, yy in ((9, 16), (22, 25), (24, 17), (10, 24)): b.dot(x + L, yy + y, GOLD[3])

def mimic(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); bob = f.get('bob', 0)
    wd = b.c.add('wood', R('#7a4a2a', '#4e2e1a', '#9a643a')); g = b.c.add('g', GOLD); inn = b.c.add('in', R('#3a0e14', '#22080c', '#5a1a22'), True)
    open_ = {None: 3 + bob * 2, 0: 2, 1: 9, 2: 5}[a]; L = 2 if a == 1 else 0
    b.rect(wd, 5 + L, 24, 27 + L, 35); b.rect(g, 5 + L, 24, 27 + L, 25); b.rect(g, 15 + L, 27, 17 + L, 30)
    top = 24 - open_; b.rect(inn, 6 + L, top, 26 + L, 24)
    b.rect(wd, 5 + L, top - 6, 27 + L, top - 1); b.rect(g, 5 + L, top - 1, 27 + L, top - 1)
    for x in range(7, 26, 3): b.dot(x + L, top, '#f4f0e0'); b.dot(x + 1 + L, 23, '#f4f0e0')
    if not hurt: b.dot(11 + L, top + 2, '#f4d04a'); b.dot(21 + L, top + 2, '#f4d04a')
    if a == 1: tg = b.c.add('tg', R('#d85a7a', '#a03a5a', '#f08aa0')); b.rect(tg, 20 + L, 22, 30 + L, 23)

def hoarder(b, P, f):
    a = f.get('a'); hurt = f.get('hurt'); bob = f.get('bob', 0); g = b.c.add('g', GOLD)
    b.ell(g, 16, 33, 13, 4)
    for x, y in ((8, 30), (22, 29), (14, 29)): b.ell(g, x, y, 2.5, 1.6)
    P2 = dict(P); P2['weapon'] = None
    sk = b.c.add('skin', P['skin']); L = {None: 0, 0: -1, 1: 2, 2: 0}[a]; y = 10 + bob
    b.ell(sk, 16 + L, 22 + y - 4, 6, 6); b.ell(sk, 16 + L, 12 + y - 4, 5, 5)
    hn = b.c.add('hn', R('#3a1a1a', '#220e0e', '#5a2a2a')); b.poly(hn, [(12 + L, 9 + y - 4), (10 + L, 3 + y - 4), (14 + L, 8 + y - 4)]); b.poly(hn, [(20 + L, 9 + y - 4), (22 + L, 3 + y - 4), (18 + L, 8 + y - 4)])
    if not hurt: b.dot(14 + L, 11 + y - 4, '#f4e04a'); b.dot(18 + L, 11 + y - 4, '#f4e04a')
    b.rect(g, 21 + L + (2 if a == 1 else 0), 19 + y - 4, 23 + L + (2 if a == 1 else 0), 21 + y - 4)

GREEN = R('#7aa04a', '#4e7030', '#a0c46a', '#24301a'); ORC = R('#5a8a4a', '#3a5e30', '#7aae62', '#1a2a16')
M = {
 'rat': ('s', quad, dict(body=R('#8a7a78', '#5e504e', '#aa9a98'), skin=R('#d89a9a', '#a86a6a', '#f0baba'), ears=1, tail=1, eye='#e03a3a')),
 'slime': ('s', blob, dict(body=R('#5ab88a', '#3a8a62', '#8ae0b0'))),
 'golden_slime': ('s', blob, dict(body=R('#d8ae48', '#a07a26', '#f8da7a'), extra=['crown'])),
 'giant_slime': ('l', blob, dict(body=R('#4aa89a', '#2e786e', '#7ad4c4'), skullmark=1)),
 'bat_swarm': ('m', bats, dict(body=R('#4a3a5a', '#2e2238', '#6a5a7a'), wing=R('#5a3a6a', '#3a2248', '#7a5a8a'))),
 'swamp_viper': ('m', snake, dict(body=R('#4a7a4a', '#2e5030', '#6a9a62'), belly=R('#c8b870', '#988a48', '#e8d890'))),
 'thief': ('m', humanoid, dict(head='hood', hood=R('#3a5a3a', '#243a24', '#4e764e'), skin=R('#e0b89a', '#b08a6e', '#f4d4ba'), body=R('#3a4a34', '#242e20', '#4e5e46'), eye='#f4e04a', weapon='dagger', belt=R('#6a4a2a', '#42301a'))),
 'goblin_scout': ('m', humanoid, dict(head='goblin', skin=GREEN, body=R('#6a5a3a', '#463a24', '#86764e'), eye='#f4e04a', weapon='dagger', extra=['band'], band=R('#8a6a3a', '#5e4624', '#aa8a5a'))),
 'goblin_slinger': ('m', humanoid, dict(head='goblin', skin=GREEN, body=R('#8a5a3a', '#5e3a24', '#aa7a52'), eye='#f4e04a', weapon='sling', extra=['band'])),
 'orc_grunt': ('m', humanoid, dict(head='orc', skin=ORC, body=R('#6a4a34', '#462e20', '#866046'), eye='#f4e04a', weapon='club', wide=1, belt=R('#3a2a1a', '#221810'))),
 'orc': ('l', humanoid, dict(head='orc', skin=ORC, body=R('#5a5a64', '#3a3a44', '#76767e'), eye='#f04a3a', weapon='axe', wide=1, extra=['horns'], pads=STEEL)),
 'bandit_raider': ('m', humanoid, dict(head='hood', hood=R('#5a2a2a', '#3a1818', '#7a3e3e'), mask=R('#2a2a30', '#18181e', '#3a3a42'), skin=R('#e0b89a', '#b08a6e', '#f4d4ba'), body=R('#4a3a3a', '#2e2424', '#665050'), eye='#e0e0e0', weapon='scythe', belt=R('#6a4a2a', '#42301a'))),
 'goblin_chief': ('l', humanoid, dict(head='goblin', skin=GREEN, body=R('#c8a040', '#8a6a24', '#ecca6a'), cape=R('#a83030', '#6e1c1c', '#d04a4a'), eye='#f4e04a', weapon='sword', extra=['crown'])),
 'orc_warchief': ('b', humanoid, dict(head='orc', skin=ORC, body=R('#4a4a54', '#2e2e36', '#66666e'), cape=R('#5a4a3a', '#3a2e22', '#766650'), eye='#f04a3a', weapon='axe', wide=2, extra=['horns', 'fur'], pads=STEEL)),
 'skeleton': ('m', humanoid, dict(head='skull', skin=BONE, body=R('#2a2630', '#18161c', '#3a3642'), legs=BONE, arm=BONE, ribs=1, eye='#5ad0f0', weapon='sword')),
 'wraith': ('m', ghost, dict(cloak=R('#2e3a52', '#1c2436', '#44567a'), eye='#6ae0f0', wisp=R('#5ad0c0', '#2a9a8a', '#aaf8ea'))),
 'poison_spider': ('m', spider, dict(body=R('#3a2a4a', '#22182e', '#52406a'), leg=R('#2a1e34', '#1a1220', '#3e2e4e'), mark=R('#8ae04a', '#5aa02a', '#c0f880'))),
 'ghoul': ('l', quad, dict(body=R('#9aa49a', '#6a746a', '#bcc6bc'), skin=R('#aab4a8', '#7a847a', '#cad4c8'), spine='#4a544a', eye='#c0f04a')),
 'skeleton_knight': ('l', humanoid, dict(head='skull', skin=BONE, body=R('#5a6070', '#3a3e4a', '#7a8090'), legs=R('#5a6070', '#3a3e4a', '#7a8090'), arm=BONE, eye='#5ad0f0', weapon='great', pads=R('#5a6070', '#3a3e4a', '#7a8090'), cape=R('#2a3040', '#1a1e28', '#3a4256'))),
 'necromancer': ('m', humanoid, dict(head='hood', hood=R('#3a2a4a', '#221830', '#52406a'), skin=R('#c8c8d0', '#9898a4', '#e4e4ea'), body=R('#2e2238', '#1c1424', '#44345a'), robe=1, eye='#6af0a0', weapon='staff', belt=R('#5af08a', '#2aa058'))),
 'cursed_warrior': ('l', humanoid, dict(head='helm', helm=R('#3a3a4a', '#22222e', '#545468'), skin=R('#3a3a4a', '#22222e', '#545468'), body=R('#3a3a4a', '#22222e', '#545468'), eye='#d04af0', eye2='#8a2ab0', weapon='great', blade=R('#8a4ab0', '#5a2a7a', '#c88af0'), glove=1, pads=R('#5a3a6a', '#3a2248', '#7a5a8a'))),
 'shadow_witch': ('m', humanoid, dict(head='witch', hair=R('#3a2a5a', '#221838', '#524078'), skin=R('#e8dcec', '#b8a8c0', '#fbf4fc'), body=R('#4a2a6a', '#2e1846', '#6a448e'), robe=1, eye='#d84ab0', weapon='staff', gem=R('#d84ab0', '#a02a80', '#f8a0e0'), extra=['witch_hat'])),
 'fallen_knight': ('l', humanoid, dict(head='helm', helm=R('#8a909c', '#5a606c', '#b0b6c0'), skin=R('#8a909c', '#5a606c', '#b0b6c0'), body=R('#7a808c', '#4e545e', '#9aa0aa'), eye='#f04a3a', weapon='sword', glove=1, pads=R('#8a909c', '#5a606c', '#b0b6c0'), cape=R('#5a1e24', '#3a1216', '#7a2a32'), extra=['spikes'])),
 'bone_golem': ('b', golem, dict(body=BONE, joint=R('#6a6250', '#4a4436', '#8a8268'), core=R('#8ae04a', '#5aa02a', '#c0f880'), eye='#8ae04a', ribs=1)),
 'death_knight': ('b', humanoid, dict(head='helm', helm=R('#2a2a34', '#18181e', '#3e3e4a'), skin=R('#2a2a34', '#18181e', '#3e3e4a'), body=R('#2a2a34', '#18181e', '#3e3e4a'), eye='#f04a3a', weapon='great', blade=R('#5a5a6a', '#3a3a46', '#8a8a9a'), glove=1, pads=R('#3a3a46', '#22222c', '#52525e'), cape=R('#3a0e14', '#22080c', '#5a1a22'), extra=['horns'], horn=R('#3a3a46', '#22222c', '#52525e'))),
 'witch_queen': ('b', humanoid, dict(head='witch', hair=R('#8a7aa8', '#5e507a', '#b0a4cc'), skin=R('#ece2f0', '#bcaec4', '#fbf6fc'), body=R('#3a1e52', '#221232', '#563072'), robe=1, cape=R('#5a2a7a', '#3a1a52', '#7a4a9a'), eye='#f04ab0', weapon='staff', gem=R('#f04ab0', '#a02a80', '#f8a0e0'), extra=['crown'])),
 'gold_golem': ('b', golem, dict(body=R('#c89a3a', '#8a6420', '#ecc460'), joint=R('#6a4a1e', '#4a3214', '#8a6428'), core=R('#f4f0a0', '#d8c050', '#ffffff'), eye='#ff7a3a', coins=1)),
 'mimic': ('m', mimic, {}),
 'vault_warden': ('l', humanoid, dict(head='helm', helm=GOLD, skin=GOLD, body=R('#c89a3a', '#8a6420', '#ecc460'), legs=GOLD, eye='#f4f4f0', weapon='trident', glove=1, pads=GOLD, extra=['crest'])),
 'ash_wraith': ('m', ghost, dict(cloak=R('#4a4a52', '#2e2e34', '#66666e'), eye='#ffa03a', extra=['flame'])),
 'vault_hoarder': ('m', hoarder, dict(skin=R('#d04a3a', '#9a2e24', '#f0705a'))),
 'demon_lord': ('b', humanoid, dict(head='demon', skin=R('#b83a34', '#7a2420', '#e05a50'), body=R('#2a1e24', '#18121a', '#3e2e36'), cape=R('#4a0e14', '#2e080c', '#6a1a22'), eye='#f4e04a', weapon='great', blade=R('#d85a3a', '#9a3a22', '#ff9a6a'), extra=['horns'], horn=R('#2a2226', '#18141a', '#3e3438'), pads=R('#3a2a32', '#221a1e', '#52404a'), wide=1)),
}

def draw(k, f):
    sz, fn, P = M[k]; W, H = SIZE[sz]; c = Canvas(W, H); fn(B(c, K[sz], W, H), P, f); return c.render()

FRAMES = [{}, {'bob': 1}, {'a': 0}, {'a': 1}, {'a': 2}, {'hurt': True}]
def build(k):
    fr = [draw(k, f) for f in FRAMES]
    if M[k][1] is not humanoid:   # 사람형이 아니면 납작하게 주저앉음(한 줄씩 건너 뽑아 칸이 안 깨짐)
        hu = fr[5]; sq = hu[1::2]; pad = np.zeros_like(hu); pad[hu.shape[0] - sq.shape[0]:] = sq; fr.append(pad); return fr
    d = np.rot90(draw(k, {'hurt': True}), 1)
    # 쓰러짐: 90도 눕혀 칸 아래에 붙임(칸 크기는 같게 자름)
    h, w = fr[0].shape[:2]; pad = np.zeros_like(fr[0]); dh, dw = d.shape[:2]
    cw = min(w, dw); chh = min(h, dh); pad[h - chh:, (w - cw) // 2:(w - cw) // 2 + cw] = d[dh - chh:, (dw - cw) // 2:(dw - cw) // 2 + cw]
    fr.append(pad); return fr

if __name__ == '__main__':
    out = sys.argv[1]; ks = sys.argv[2:] or list(M); os.makedirs(out, exist_ok=True)
    for k in ks:
        fr = build(k); sh = np.concatenate(fr, 1)
        from PIL import Image
        Image.fromarray(sh).save(f'{out}/{k}.png')
