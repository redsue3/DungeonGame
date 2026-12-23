# 캐릭터별 선택 배경: charselect.mp4(원정대 무기고)에서 고른 직업의 자리(깃발 + 장비)를 비춘다.
#   1) 그 자리를 가운데 두고 1.25배로 당김 (원본 4px 픽셀 → 5px, nearest라 선이 뭉개지지 않음)
#   2) 그 자리만 밝고 나머지는 어둡게 가리는 계단식 스포트라이트 (픽셀아트처럼 5px 격자, 4단계)
#   3) 가린 부분은 직업 색으로 살짝 물듦 (전사 빨강 · 도적 초록 · 마법사 보라 · 성기사 상아금, 깃발 색과 같음)
# 출력: Assets/StreamingAssets/Backgrounds/charselect-{warrior,rogue,mage,paladin}.mp4 (1920x1080, 8초 반복 그대로)
# 실행: 저장소 루트에서  python3 ArtSource/backgrounds/charselect/mk-class-variants.py   (ffmpeg, Pillow 필요)
import os, subprocess, tempfile
from PIL import Image

DIR = 'Assets/StreamingAssets/Backgrounds'
SRC = f'{DIR}/charselect.mp4'
W, H, Z = 1920, 1080, 1.25
CW, CH = int(W / Z), int(H / Z)            # 1536 x 864 잘라서 1920 x 1080으로
CLASSES = [  # 이름, 자리 가운데 x (원본 비율, mk-brief.mjs의 st[].c), 직업 색
    ('warrior', 0.17, (168, 58, 48)),
    ('rogue',   0.39, (47, 106, 70)),
    ('mage',    0.61, (94, 70, 160)),
    ('paladin', 0.83, (200, 188, 152)),
]
CY, RX, RY = 0.40, 0.17, 0.62               # 비출 곳 (출력 화면 비율): 깃발 위부터 장비 아래까지
STEP, LEVELS, DARK = 5, 4, 0.68             # 격자, 단계 수, 가장 어두운 곳 덮는 정도

def mask(cx_out, col):
    img = Image.new('RGBA', (W, H))
    px = img.load()
    for by in range(0, H, STEP):
        for bx in range(0, W, STEP):
            dx, dy = (bx + STEP / 2) / W - cx_out, (by + STEP / 2) / H - CY
            d = ((dx / RX) ** 2 + (dy / RY) ** 2) ** 0.5
            t = min(max((d - 0.75) / 0.9, 0), 1)
            lvl = round(t * LEVELS) / LEVELS
            a = int(255 * DARK * lvl)
            c = tuple(int(v * 0.25 * lvl) for v in col) + (a,)
            for y in range(by, min(by + STEP, H)):
                for x in range(bx, min(bx + STEP, W)):
                    px[x, y] = c
    return img

with tempfile.TemporaryDirectory() as tmp:
    for name, c, col in CLASSES:
        x0 = min(max(int(c * W - CW / 2), 0), W - CW)
        cx_out = (c * W - x0) * Z / W
        m = os.path.join(tmp, name + '.png')
        mask(cx_out, col).save(m)
        out = f'{DIR}/charselect-{name}.mp4'
        subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', SRC, '-i', m, '-an', '-filter_complex',
                        f'[0]crop={CW}:{CH}:{x0}:0,scale={W}:{H}:flags=neighbor[v];[v][1]overlay=format=auto',
                        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-r', '20',
                        '-movflags', '+faststart', out], check=True)
        print('made', out)
