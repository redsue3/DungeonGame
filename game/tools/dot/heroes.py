# 주인공 4명 도트 (32×36, 발끝 y=35). 부위마다 칠하고 세부는 한 칸씩 찍는다.
# 동작: idle 2장, walk 4장, atk 3장(들기·베기·돌아오기), hurt 1장, dead 1장 — 적은 장수로 끊어지게
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from sprite import Canvas, ramp, hx, save_sheet, save_cells
import numpy as np

SKIN = ramp('#f4d4bf', '#dcab94', '#fff0e4', '#7a4a44')
EYE_LINE = '#2e1c2a'

H = {
 'warrior': dict(hair=ramp('#8e3b46', '#5e2431', '#b65a67'), eye=('#d08a2a', '#f4c862'), style='sidebraid',
                 top=ramp('#a9b4c2', '#6f7a8a', '#e2e8ef'), scarf=ramp('#3f8f88', '#2a625e', '#62b3aa'),
                 skirt=ramp('#3a6f72', '#264c50', '#4f8f90'), legs=ramp('#a9b4c2', '#6f7a8a', '#e2e8ef'),
                 boot=ramp('#6a4630', '#45291b', '#8a6244'), belt=ramp('#7a5234', '#4e3320'), arm=ramp('#7a5234', '#4e3320', '#9a6e4a'),
                 weapon='sword'),
 'rogue': dict(hair=ramp('#9a98a6', '#6a6878', '#c4c2cc'), eye=('#3fae8a', '#8ee6c4'), style='ponytail',
               top=ramp('#35605c', '#22403e', '#4d807a'), scarf=ramp('#e07a52', '#a8522f', '#f4a07a'),
               skirt=ramp('#2c2a34', '#1a1820', '#44414e'), legs=ramp('#3a3644', '#24212c', '#54505e'),
               boot=ramp('#5a4030', '#38261a', '#7a5a44'), belt=ramp('#7a5234', '#4e3320'), arm=ramp('#35605c', '#22403e', '#4d807a'),
               weapon='daggers'),
 'mage': dict(hair=ramp('#a9b4e8', '#7a80c0', '#d4dafa'), eye=('#d85f92', '#f7a0c2'), style='long',
              top=ramp('#5a3470', '#3a2050', '#7a4c92'), scarf=ramp('#d4aa4a', '#9a7a2a', '#f0d27a'),
              skirt=ramp('#5a3470', '#3a2050', '#7a4c92'), legs=ramp('#3a2a44', '#241a2c', '#4e3c5a'),
              boot=ramp('#6a4630', '#45291b', '#8a6244'), belt=ramp('#d4aa4a', '#9a7a2a'), arm=ramp('#5a3470', '#3a2050', '#7a4c92'),
              weapon='staff', robe=True),
 'paladin': dict(hair=ramp('#e8c888', '#b8935a', '#fbe8b8'), eye=('#3a9ac8', '#8ad2f0'), style='buns',
                 top=ramp('#c4ccd8', '#8a94a6', '#f0f4f8'), scarf=ramp('#f4f4f0', '#c8ccd4', '#ffffff'),
                 skirt=ramp('#8fb7d9', '#5f88ae', '#bcd8f0'), legs=ramp('#e8e8ee', '#b0b4c0', '#ffffff'),
                 boot=ramp('#e8e8ee', '#a0a4b4', '#ffffff'), belt=ramp('#d4aa4a', '#9a7a2a'), arm=ramp('#c4ccd8', '#8a94a6', '#f0f4f8'),
                 weapon='hammer', shield=True),
}
GOLD = ramp('#d8ae48', '#9a7426', '#f4d67a')
STEEL = ramp('#cfd8e2', '#8b96a6', '#ffffff', '#3c4452')
WOOD = ramp('#7a5030', '#4e321c', '#9a6a44')

def draw(k, f):
    """f: dict(bob, legs(0~3), atk(None|0|1|2), hurt, blink)"""
    d = H[k]; c = Canvas(32, 36); b = f.get('bob', 0); hurt = f.get('hurt', False); atk = f.get('atk')
    lean = {None: 0, 0: -1, 1: 1, 2: 0}[atk] + (-1 if hurt else 0)
    hy = b + (1 if hurt else 0); hx_ = lean   # 머리·몸 위치
    P = {n: c.add(n, d[n]) for n in ('hair', 'top', 'scarf', 'skirt', 'legs', 'boot', 'belt', 'arm')}
    hb = c.add('hairback', d['hair']); sk = c.add('skin', SKIN); gold = c.add('gold', GOLD); steel = c.add('steel', STEEL); wood = c.add('wood', WOOD)
    # ── 뒷머리 ──
    st = d['style']
    c.ellipse(hb, 15.5 + hx_, 10.5 + hy, 9, 8.6)
    if st == 'long': c.rect(hb, 7 + hx_, 12 + hy, 24 + hx_, 27 + hy); c.ellipse(hb, 8 + hx_, 26 + hy, 2, 2.5); c.ellipse(hb, 23 + hx_, 26 + hy, 2, 2.5)
    if st == 'ponytail': c.ellipse(hb, 24 + hx_, 5 + hy, 2.6, 2.2); c.ellipse(hb, 26 + hx_, 8 + hy, 1.8, 2.6)
    if st == 'buns': c.ellipse(hb, 8.5 + hx_, 4.5 + hy, 3, 3); c.ellipse(hb, 22.5 + hx_, 4.5 + hy, 3, 3); c.rect(hb, 7 + hx_, 12 + hy, 24 + hx_, 22 + hy)
    # ── 다리·신발 (걷기: 한쪽 발을 1칸 들기) ──
    lg = f.get('legs', 0); upL = 1 if lg == 1 else 0; upR = 1 if lg == 3 else 0
    if f.get('dead'): upL = upR = 0
    c.rect(P['legs'], 12, 29, 14, 32 - upL); c.rect(P['legs'], 17, 29, 19, 32 - upR)
    c.rect(P['boot'], 11 - upL, 32 - upL, 14 - upL, 35 - upL); c.rect(P['boot'], 17 + upR, 32 - upR, 20 + upR, 35 - upR)
    # ── 치마/로브 ──
    oy = b
    if d.get('robe'):
        c.poly(P['skirt'], [(11 + hx_, 22 + oy), (20 + hx_, 22 + oy), (23 + hx_, 32), (8 + hx_, 32)])
    else:
        c.poly(P['skirt'], [(11 + hx_, 24 + oy), (20 + hx_, 24 + oy), (22 + hx_, 30 + oy), (9 + hx_, 30 + oy)])
    # ── 몸통 ──
    c.rect(P['top'], 11 + hx_, 18 + oy, 20 + hx_, 22 + oy); c.rect(P['top'], 12 + hx_, 23 + oy, 19 + hx_, 25 + oy)
    c.rect(P['belt'], 11 + hx_, 25 + oy, 20 + hx_, 25 + oy)
    # ── 팔 (공격 중엔 무기 든 팔이 올라감) ──
    ax = hx_; swL = {1: -1, 3: 1}.get(lg, 0); swR = -swL   # 걸을 때 팔을 발과 반대로
    c.rect(P['arm'], 9 + ax, 19 + oy, 10 + ax, 23 + oy + swL); c.rect(P['arm'], 21 + ax, 19 + oy, 22 + ax, 23 + oy + swR)
    c.rect(sk, 9 + ax, 24 + oy + swL, 10 + ax, 25 + oy + swL); c.rect(sk, 21 + ax, 24 + oy + swR, 22 + ax, 25 + oy + swR)
    if k == 'warrior':
        c.ellipse(steel, 9.5 + ax, 19.5 + oy, 1.8, 1.4); c.ellipse(steel, 22.5 + ax, 19.5 + oy, 1.8, 1.4)
    # ── 얼굴 ──
    fx, fy = hx_, hy
    c.rect(sk, 10 + fx, 9 + fy, 21 + fx, 16 + fy); c.rect(sk, 11 + fx, 17 + fy, 20 + fx, 17 + fy); c.rect(sk, 14 + fx, 18 + fy, 17 + fx, 18 + fy)
    # ── 스카프/목 장식 ──
    c.rect(P['scarf'], 11 + hx_, 18 + oy, 20 + hx_, 19 + oy)
    if k == 'warrior': c.rows(P['scarf'], 20 + hx_, 19 + oy, ['##.', '.##', '.##', '..#', '..#'])
    if k == 'rogue': c.rows(P['scarf'], 8 + hx_, 19 + oy, ['###', '##.', '#..', '#..'])
    if k == 'mage': c.rect(P['scarf'], 15 + hx_, 20 + oy, 16 + hx_, 21 + oy)
    if k == 'paladin': c.rect(P['scarf'], 13 + hx_, 20 + oy, 18 + hx_, 27 + oy); c.rect(gold, 15 + hx_, 22 + oy, 16 + hx_, 23 + oy)
    # ── 앞머리 ──
    X = 9 + fx; Y = 5 + fy
    bangs = {
      'sidebraid': ['..##########..', '.############.', '##############', '##############', '####.#########', '##.#..##.#.###', '#.........#..#', '#............#', '#............#'],
      'ponytail':  ['..##########..', '.############.', '##############', '##############', '##############', '#.##.###.##.##', '#..#..#...#..#', '#............#', '..............'],
      'long':      ['..##########..', '.############.', '##############', '##############', '##############', '###.###.####.#', '#.#..#...#...#', '#............#', '#............#', '#............#', '#............#'],
      'buns':      ['..##########..', '.############.', '##############', '##############', '##.##########.', '#...#.##.#...#', '#.........#..#', '#............#', '#............#'],
    }[st]
    c.rows(P['hair'], X, Y, bangs)
    if st == 'sidebraid':   # 왼쪽 어깨로 내려오는 땋은 머리
        for i in range(9): c.set(P['hair'], 8 + fx + (i % 2), 14 + fy + i); c.set(P['hair'], 9 + fx - (i % 2), 14 + fy + i)
        c.rect(gold, 8 + fx, 23 + fy, 9 + fx, 23 + fy)
    if st == 'long':
        c.rect(P['hair'], 8 + fx, 12 + fy, 9 + fx, 24 + fy); c.rect(P['hair'], 22 + fx, 12 + fy, 23 + fx, 24 + fy)
    # ── 눈·입 (손으로 찍기) ──
    ir, il = d['eye']; ey = 12 + fy
    def eyes(x):
        if hurt or f.get('blink') or f.get('dead'):
            c.dot(x, ey + 1, EYE_LINE); c.dot(x + 1, ey + 1, EYE_LINE); return
        c.dot(x, ey, EYE_LINE); c.dot(x + 1, ey, EYE_LINE)
        c.dot(x, ey + 1, ir); c.dot(x + 1, ey + 1, '#fbf8f0'); c.dot(x, ey + 2, il); c.dot(x + 1, ey + 2, ir)
    eyes(12 + fx); eyes(18 + fx)
    c.dot(11 + fx, ey + 3, '#f0a49a'); c.dot(21 + fx, ey + 3, '#f0a49a')
    c.dot(15 + fx, ey + 4, '#a04e56') if not hurt else (c.dot(15 + fx, ey + 4, '#a04e56'), c.dot(16 + fx, ey + 4, '#a04e56'))
    # 머리 윤기
    for x in (12, 13, 14): c.dot(x + fx, 7 + fy, d['hair'][3])
    c.dot(15 + fx, 6 + fy, d['hair'][3])
    # ── 액세서리 ──
    if k == 'warrior':
        fe = c.add('feather', ramp('#f2f0ea', '#bcc2ca', '#ffffff'))
        c.rows(fe, 21 + fx, 1 + fy, ['..#', '.##', '##.', '#..']); c.rect(gold, 20 + fx, 5 + fy, 21 + fx, 5 + fy)
    if k == 'rogue': c.dot(23 + fx, 15 + fy, '#e8c04a')
    if k == 'mage':
        be = c.add('beret', d['top']); c.ellipse(be, 15 + fx, 4 + fy, 8.5, 2.6); c.rect(be, 9 + fx, 5 + fy, 21 + fx, 6 + fy)
        c.dot(19 + fx, 4 + fy, '#f4d67a'); c.dot(20 + fx, 3 + fy, '#f4d67a'); c.dot(20 + fx, 5 + fy, '#f4d67a')
    if k == 'paladin':
        c.rect(gold, 10 + fx, 8 + fy, 21 + fx, 8 + fy); c.dot(15 + fx, 8 + fy, '#4ed08a'); c.dot(16 + fx, 8 + fy, '#2ea06a')
    # ── 무기 ──
    w = d['weapon']; hxp, hyp = 9 + ax, 25 + oy   # 오른손(화면 왼쪽)
    if atk == 0: hxp, hyp = 8 + ax, 19 + oy
    if atk == 1: hxp, hyp = 24 + ax, 22 + oy
    if w == 'sword':
        if atk == 0: c.line(steel, hxp, hyp - 1, hxp + 2, hyp - 10); c.rect(gold, hxp - 1, hyp, hxp + 1, hyp)
        elif atk == 1: c.line(steel, hxp + 1, hyp, hxp + 8, hyp - 1); c.line(steel, hxp + 1, hyp + 1, hxp + 7, hyp); c.rect(gold, hxp, hyp - 1, hxp, hyp + 1)
        else: c.line(steel, hxp - 1, hyp + 1, hxp - 4, hyp + 9); c.rect(gold, hxp - 2, hyp, hxp, hyp)
    if w == 'daggers':
        if atk == 1: c.line(steel, hxp, hyp, hxp + 4, hyp)
        else: c.line(steel, hxp - 1, hyp + 1, hxp - 2, hyp + 4)
        c.line(steel, 23 + ax, 26 + oy, 24 + ax, 29 + oy)
    if w == 'staff':
        sx = 24 + ax if atk != 1 else 25 + ax
        c.line(wood, sx, 8 + oy - (2 if atk == 0 else 0), sx, 33 + oy); gem = c.add('gem', ramp('#5ab8f0', '#2a78b8', '#c8f0ff'))
        c.ellipse(gem, sx + 0.5, 6.5 + oy - (2 if atk == 0 else 0), 1.6, 1.8)
    if w == 'hammer':
        if atk == 0: c.line(wood, hxp, hyp, hxp + 2, hyp - 8); c.rect(steel, hxp, hyp - 11, hxp + 4, hyp - 8)
        elif atk == 1: c.line(wood, hxp - 2, hyp, hxp + 4, hyp); c.rect(steel, hxp + 4, hyp - 2, hxp + 7, hyp + 2)
        else: c.line(wood, hxp, hyp, hxp - 2, hyp + 7); c.rect(steel, hxp - 4, hyp + 7, hxp, hyp + 9)
    if d.get('shield'):
        sh = c.add('shield', ramp('#e4e8ee', '#9aa2b2', '#ffffff')); c.poly(sh, [(21 + ax, 18 + oy), (28 + ax, 18 + oy), (28 + ax, 25 + oy), (24 + ax, 30 + oy), (21 + ax, 25 + oy)])
        c.dot(24 + ax, 22 + oy, '#4ed08a'); c.dot(25 + ax, 22 + oy, '#2ea06a'); c.dot(24 + ax, 23 + oy, '#2ea06a')
    img = c.render()
    # 베기 궤적(칼날 잔상): 흰 초승달
    if atk == 1 and w in ('sword', 'hammer', 'daggers'):
        arc = [(25, 12), (27, 13), (28, 15), (29, 17), (30, 19), (30, 21), (30, 23), (29, 25), (28, 27), (26, 28)]
        for i, (x, y) in enumerate(arc):
            a = 255 - abs(i - 5) * 22
            img[y + 1, x + 1] = (255, 252, 236, a); img[y + 1, x] = (255, 226, 150, int(a * 0.7))
    return img

FRAMES = [('idle0', {}), ('idle1', {'bob': 1}), ('walk0', {'legs': 0}), ('walk1', {'legs': 1, 'bob': -1}), ('walk2', {'legs': 2}),
          ('walk3', {'legs': 3, 'bob': -1}), ('atk0', {'atk': 0}), ('atk1', {'atk': 1}), ('atk2', {'atk': 2}), ('hurt', {'hurt': True}), ('blink', {'blink': True})]

def build(k):
    fr = [draw(k, f) for _, f in FRAMES]
    dead = np.rot90(draw(k, {'dead': True}), 1)   # 옆으로 쓰러짐: 도트를 그대로 90도 돌려 칸이 안 깨짐
    fr.append(dead)
    return fr

if __name__ == '__main__':
    out = sys.argv[1]; ks = sys.argv[2:] or list(H)
    for k in ks:
        fr = build(k); save_cells(fr, f'{out}/{k}.png'); save_sheet(fr, f'{out}/{k}_x6.png', 6)
