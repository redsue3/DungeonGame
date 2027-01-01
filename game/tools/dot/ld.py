# 캐릭터 선택 화면용 LD(사람 비율, 약 6등신) 큰 도트 주인공. 64×128 캔버스, 발끝 y=127.
# 던전 안 SD 도트(heroes.py)와 같은 색·표지(깃털·포니테일·베레모·경단 머리)를 쓴다.
# 메시 리그용 뼈 자리(rig.json)도 함께 내보낸다: 좌표는 그림 크기 대비 0~1.
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from sprite import Canvas, ramp as R
from heroes import H as SD, SKIN, GOLD, STEEL, WOOD
import numpy as np
from PIL import Image

W, HH = 64, 128
EYE_LINE = '#2e1c2a'

def body(c, d, k):
    P = {n: c.add(n, d[n]) for n in ('top', 'scarf', 'skirt', 'legs', 'boot', 'belt', 'arm')}
    sk = c.add('skin', SKIN); P['skin'] = sk
    return P

def draw(k):
    d = SD[k]; c = Canvas(W, HH); hair = c.add('hair', d['hair']); hb = c.add('hairback', d['hair'])
    sk = c.add('skin', SKIN); top = c.add('top', d['top']); scarf = c.add('scarf', d['scarf']); skirt = c.add('skirt', d['skirt'])
    legs = c.add('legs', d['legs']); boot = c.add('boot', d['boot']); belt = c.add('belt', d['belt']); arm = c.add('arm', d['arm'])
    gold = c.add('gold', GOLD); steel = c.add('steel', STEEL); wood = c.add('wood', WOOD)
    st = d['style']
    # ── 뒷머리 ──
    c.ellipse(hb, 32, 19, 12.5, 13)
    if st == 'long': c.poly(hb, [(19, 20), (45, 20), (48, 66), (40, 70), (32, 62), (24, 70), (16, 66)])
    if st == 'ponytail': c.ellipse(hb, 45, 9, 4, 3.5); c.poly(hb, [(44, 10), (49, 11), (52, 30), (48, 34), (46, 22)])
    if st == 'buns': c.ellipse(hb, 21, 7, 5, 5); c.ellipse(hb, 43, 7, 5, 5); c.poly(hb, [(20, 20), (44, 20), (46, 46), (18, 46)])
    if st == 'sidebraid': c.poly(hb, [(21, 20), (43, 20), (44, 40), (20, 40)])
    # 로브·망토 뒤판
    if k == 'mage': c.poly(c.add('cape', R('#3a2050', '#241432', '#52306e')), [(20, 35), (44, 35), (48, 80), (16, 80)])
    # ── 다리·신발 ──
    c.rect(legs, 25, 84, 30, 112); c.rect(legs, 34, 84, 39, 112)
    c.rect(boot, 24, 110, 30, 124); c.rect(boot, 34, 110, 40, 124); c.rect(boot, 23, 124, 30, 127); c.rect(boot, 34, 124, 41, 127)
    if k == 'warrior':
        for x in (25, 34): c.rect(steel, x, 96, x + 5, 112); c.ellipse(steel, x + 2.5, 97, 3.5, 2.5)
    # ── 치마·로브 ──
    if d.get('robe'): c.poly(skirt, [(24, 60), (40, 60), (47, 118), (17, 118)]); c.rect(gold, 17, 116, 47, 117)
    elif k == 'paladin': c.poly(skirt, [(24, 62), (40, 62), (45, 106), (19, 106)])
    elif k == 'rogue': c.poly(skirt, [(24, 62), (40, 62), (42, 80), (22, 80)])
    else:
        c.poly(skirt, [(24, 62), (40, 62), (46, 86), (18, 86)])
        for x in (23, 28, 33, 38): c.line(c.add('pleat%d' % x, R(d['skirt'][1])), x + 1, 66, x, 85)
    # ── 몸통 ──
    c.poly(top, [(21, 35), (43, 35), (41, 50), (39, 62), (25, 62), (23, 50)])
    c.rect(belt, 24, 60, 40, 62)
    if k == 'warrior':
        c.poly(steel, [(23, 38), (41, 38), (39, 54), (32, 58), (25, 54)]); c.line(c.add('ridge', R('#e8eef4')), 32, 39, 32, 56)
    if k == 'rogue':
        c.poly(c.add('jacket', R('#2a4a48', '#1a3230', '#3e6a66')), [(21, 35), (43, 35), (42, 64), (36, 66), (32, 50), (28, 66), (22, 64)])
        c.rect(c.add('pouch', R('#6a4a2a', '#42301a', '#8a6a44')), 36, 60, 39, 64)
    if k == 'paladin':
        c.poly(c.add('tabard', R('#f0f2f4', '#c0c6d0', '#ffffff')), [(26, 38), (38, 38), (38, 96), (32, 100), (26, 96)])
        c.rect(gold, 30, 46, 33, 49); c.dot(31, 47, '#4ed08a'); c.dot(32, 48, '#2ea06a')
    if k == 'mage': c.rect(gold, 31, 38, 32, 58); c.rect(gold, 24, 60, 40, 60)
    # ── 팔 (몸에서 조금 떨어지게: 메시로 움직이기 좋게) ──
    for sgn in (-1, 1):
        sx = 32 + sgn * 11
        c.poly(arm, [(sx - 3, 36), (sx + 3, 36), (sx + sgn * 4 + 2, 60), (sx + sgn * 4 - 2, 60)])
        c.poly(arm if k != 'warrior' else steel, [(sx + sgn * 4 - 2, 60), (sx + sgn * 4 + 2, 60), (sx + sgn * 6 + 2, 76), (sx + sgn * 6 - 2, 76)])
        c.ellipse(sk, sx + sgn * 6, 78, 2.6, 3)
    if k in ('warrior', 'paladin'):
        for sgn in (-1, 1): c.ellipse(steel, 32 + sgn * 11, 38, 5, 3.6)
    # ── 목·얼굴 ──
    c.rect(sk, 29, 29, 35, 35)
    c.poly(sk, [(23, 14), (41, 14), (41, 24), (37, 30), (32, 32), (27, 30), (23, 24)])
    # 스카프
    if k == 'warrior': c.poly(scarf, [(25, 32), (39, 32), (40, 37), (24, 37)]); c.poly(scarf, [(38, 35), (44, 36), (46, 50), (42, 50)])
    if k == 'rogue': c.poly(scarf, [(24, 31), (40, 31), (41, 37), (23, 37)]); c.poly(scarf, [(23, 35), (28, 36), (22, 56), (18, 54)])
    if k == 'mage': c.poly(scarf, [(27, 33), (37, 33), (32, 38)])
    if k == 'paladin': c.rect(scarf, 26, 33, 38, 36)
    # ── 앞머리 ──
    bangs = {
        'sidebraid': ['....##########....', '..##############..', '.################.', '##################', '##################', '######.###########', '####.#.###.##.####', '###...#.#...#..###', '##.............###', '#...............##', '#................#', '#................#'],
        'ponytail':  ['....##########....', '..##############..', '.################.', '##################', '#######.##########', '###.###..##.#.####', '##...#....#...#.##', '#................#', '#................#'],
        'long':      ['....##########....', '..##############..', '.################.', '##################', '##################', '#####.####.######.', '###.#..#...#..####', '##...........#..##', '#................#', '#................#', '#................#', '#................#'],
        'buns':      ['....##########....', '..##############..', '.################.', '##################', '####.###.###.#####', '##...#...#...#..##', '#...............##', '#................#', '#................#'],
    }[st]
    c.rows(hair, 23, 5, bangs)
    if st == 'sidebraid':
        for i in range(26): c.rect(hair, 19 + (i // 3) % 2, 18 + i, 21 + (i // 3) % 2, 18 + i)
        c.rect(gold, 19, 44, 22, 45)
    if st == 'long': c.rect(hair, 21, 14, 23, 48); c.rect(hair, 41, 14, 43, 48)
    # ── 눈·입 (LD 라 작게, 손으로 찍기) ──
    ir, il = d['eye']
    for x in (26, 35):
        for dx in range(3): c.dot(x + dx, 18, EYE_LINE)
        c.dot(x, 19, ir); c.dot(x + 1, 19, '#fbf8f0'); c.dot(x + 2, 19, ir)
        c.dot(x, 20, il); c.dot(x + 1, 20, ir); c.dot(x + 2, 20, il)
    c.dot(25, 16, d['hair'][1]); c.dot(26, 15, d['hair'][1]); c.dot(37, 15, d['hair'][1]); c.dot(38, 16, d['hair'][1])   # 눈썹
    c.dot(32, 23, '#d8a090'); c.dot(31, 26, '#a04e56'); c.dot(32, 26, '#a04e56')
    c.dot(25, 23, '#f0a49a'); c.dot(39, 23, '#f0a49a')
    for x in range(27, 33): c.dot(x, 8, d['hair'][3])
    # ── 액세서리 ──
    if k == 'warrior':
        fe = c.add('feather', R('#f2f0ea', '#bcc2ca', '#ffffff')); c.rows(fe, 41, 0, ['....#', '...##', '..##.', '.##..', '##...', '#....']); c.rect(gold, 40, 6, 42, 7)
    if k == 'rogue': c.dot(41, 24, '#e8c04a'); c.dot(41, 25, '#b08a2a')
    if k == 'mage':
        be = c.add('beret', d['top']); c.ellipse(be, 31, 6, 13, 4.5); c.rect(be, 20, 7, 42, 10)
        for x, y in ((38, 5), (39, 4), (39, 6), (40, 5)): c.dot(x, y, '#f4d67a')
    if k == 'paladin':
        c.rect(gold, 23, 12, 41, 12); c.dot(32, 12, '#4ed08a'); c.dot(31, 12, '#2ea06a')
    # ── 무기 (오른손 = 화면 왼쪽, 손은 (15,78)) ──
    if k == 'warrior':
        c.line(steel, 15, 80, 12, 110); c.line(steel, 16, 80, 13, 110); c.rect(gold, 12, 78, 19, 79); c.rect(wood, 15, 74, 16, 77)
    if k == 'rogue':
        c.line(steel, 14, 80, 12, 92); c.rect(wood, 14, 78, 16, 80); c.line(steel, 50, 80, 52, 92); c.rect(wood, 48, 78, 50, 80)
    if k == 'mage':
        c.line(wood, 14, 30, 15, 122); c.line(wood, 15, 30, 16, 122); gem = c.add('gem', R('#5ab8f0', '#2a78b8', '#c8f0ff')); c.ellipse(gem, 15, 26, 3, 3.5)
        c.dot(14, 25, '#ffffff')
    if k == 'paladin':
        c.line(wood, 15, 74, 13, 104); c.rect(steel, 9, 100, 18, 106)
        sh = c.add('shield', R('#e4e8ee', '#9aa2b2', '#ffffff')); c.poly(sh, [(44, 62), (58, 62), (58, 80), (51, 90), (44, 80)])
        c.rect(gold, 50, 66, 52, 82); c.rect(gold, 46, 71, 56, 73); c.dot(51, 72, '#4ed08a')
    return c.render(band=2)

# 메시 뼈: 0~1 좌표. rects = 그 뼈가 움직이는 곳, pivot = 도는 중심
def rig(k):
    y = lambda v: v / HH; x = lambda v: v / W
    arm_r = [[x(4), y(20 if k == 'mage' else 36), x(24), y(80)], [x(4), y(80), x(15), y(125)]]; arm_l = [[x(40), y(36), x(60), y(100)]]
    return {
        'head': {'pivot': [x(32), y(32)], 'rects': [[x(18), y(0), x(46), y(31)]], 'soft': 0.05},
        'chest': {'pivot': [x(32), y(62)], 'rects': [[x(20), y(33), x(44), y(58)]], 'soft': 0.06, 'weight': 0.9},
        'hair': {'pivot': [x(32), y(14)], 'rects': ({'long': [[x(14), y(24), x(50), y(72)]], 'ponytail': [[x(44), y(4), x(54), y(36)]], 'sidebraid': [[x(16), y(24), x(24), y(48)]], 'buns': [[x(16), y(24), x(48), y(48)]]}[SD[k]['style']]), 'soft': 0.05, 'falloff': 0.35},
        'skirt': {'pivot': [x(32), y(62)], 'rects': [[x(16), y(66), x(48), y(120 if SD[k].get('robe') or k == 'paladin' else 88)]], 'soft': 0.05},
        'arm': {'pivot': [x(21), y(37)], 'rects': arm_r, 'soft': 0.04},
        'arm2': {'pivot': [x(43), y(37)], 'rects': arm_l, 'soft': 0.04},
    }

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); R_ = {}
    for k in SD:
        a = draw(k); Image.fromarray(a).save(f'{out}/{k}.png'); R_[k] = rig(k)
        Image.fromarray(a).resize((a.shape[1] * 4, a.shape[0] * 4), Image.NEAREST).save(f'{out}/{k}_x4.png')
    json.dump(R_, open(f'{out}/rig.json', 'w'), indent=0)
