// 일러스트 그래픽 실험판 (?art=illust): 그림 생성 도구로 만든 캐릭터 그림 한 장을 쓰고,
// 동작은 그 한 장을 기울이고 늘이고 움직여서 만든다. 그래서 동작마다 얼굴·옷이 달라지지 않는다.
// 기본은 일러스트. 주소에 ?art=pixel 을 붙이면 예전 픽셀 그래픽으로 돌아간다.
// 일러스트는 ?art=illust 일 때만 (기본은 새 도트, ?art=pixel 은 예전 픽셀)
export const ILLUST_ON = typeof location !== 'undefined' && new URLSearchParams(location.search).get('art') === 'illust';

// 그림 파일이 있는 캐릭터·적 (assets/illust/<id>.png)
const HAVE = new Set(['warrior', 'rogue', 'mage', 'paladin', 'rat', 'slime', 'golden_slime', 'giant_slime', 'bat_swarm', 'swamp_viper', 'thief',
  'goblin_scout', 'goblin_slinger', 'orc_grunt', 'orc', 'bandit_raider', 'goblin_chief', 'orc_warchief', 'skeleton', 'wraith', 'poison_spider', 'ghoul',
  'skeleton_knight', 'necromancer', 'cursed_warrior', 'shadow_witch', 'fallen_knight', 'bone_golem', 'death_knight', 'witch_queen', 'gold_golem', 'mimic',
  'vault_warden', 'ash_wraith', 'vault_hoarder', 'demon_lord']);
const IDS = new Proxy({}, { get: (_, k) => HAVE.has(k) ? k : undefined });
// 그림마다 발끝 기준 높이 배율(그 적의 칸 크기 대비)
const HEIGHT = { warrior: 1.25, rogue: 1.25, mage: 1.25, paladin: 1.25, rat: 0.6, slime: 0.55, golden_slime: 0.6, bat_swarm: 0.8, swamp_viper: 0.8, poison_spider: 0.8, mimic: 0.85, vault_hoarder: 0.9 };
const cache = {};

export function illustImg(id) {
  const f = IDS[id]; if (!ILLUST_ON || !f) return null;
  let c = cache[f];
  if (!c) { c = cache[f] = new Image(); c.src = new URL(`../../../assets/illust/${f}.png`, import.meta.url).href; }
  return c.complete && c.naturalWidth ? c : null;
}

// motion: { name, u (0~1 진행), t (초), dir (공격·피격 방향 -1/1), flip }
// 아플 때 표정만 바꾼 그림(같은 그림에서 표정만 다시 그림: 얼굴·옷이 그대로 유지됨)
const HURT_FACE = new Set(['warrior', 'rogue', 'mage', 'paladin']);
const hurtCache = {};
function hurtImg(id) {
  if (!HURT_FACE.has(id)) return null; let c = hurtCache[id];
  if (!c) { c = hurtCache[id] = new Image(); c.src = new URL(`../../../assets/illust/${id}_hurt.png`, import.meta.url).href; }
  return c.complete && c.naturalWidth ? c : null;
}

export function drawIllust(ctx, id, img, bx, by, unit, m) {
  if ((m.name || '').startsWith('hurt') || m.name === 'death') img = hurtImg(id) || img;
  const H = unit * (HEIGHT[IDS[id]] || 1.0); const W = H * img.width / img.height;
  let ox = 0, oy = 0, rot = 0, sx = 1, sy = 1, flash = 0, alpha = 1;
  const n = m.name, u = Math.max(0, Math.min(1, m.u || 0)), t = m.t || 0, d = m.dir || 1;
  const ease = x => x * x * (3 - 2 * x);
  if (n === 'death') {
    const k = ease(Math.min(1, u * 1.4)); rot = -d * k * 1.35; oy = k * H * 0.08; sx = 1 + k * 0.04; alpha = 1 - Math.max(0, (u - 0.7) / 0.3);
    flash = Math.max(0, 0.6 - u * 3);
  } else if (n.startsWith('hurt')) {
    const big = n === 'hurt_heavy', light = n === 'hurt_light'; const b = Math.sin(u * Math.PI);
    ox = -d * b * (big ? 0.16 : light ? 0.04 : 0.09) * H; rot = -d * b * (big ? 0.22 : light ? 0.04 : 0.1);
    sx = 1 - b * 0.05; sy = 1 + b * 0.04; flash = (1 - u) * (big ? 1 : light ? 0.45 : 0.7);
    if (light) ox += Math.sin(t * 90) * 0.01 * H;
  } else if (n.startsWith('atk') || n === 'cast' || n === 'atk_throw') {
    // 예비 동작(뒤로 움츠림) → 앞으로 덮침 → 복귀
    let k;
    if (u < 0.35) { const w = ease(u / 0.35); k = -0.35 * w; sx = 1 + 0.06 * w; sy = 1 - 0.06 * w; }
    else if (u < 0.55) { const w = ease((u - 0.35) / 0.2); k = -0.35 + 1.35 * w; sx = 1.06 - 0.12 * w; sy = 0.94 + 0.12 * w; }
    else { const w = ease((u - 0.55) / 0.45); k = 1 - w; sx = 0.94 + 0.06 * w; sy = 1.06 - 0.06 * w; }
    ox = d * k * 0.22 * H; rot = d * k * 0.2;
  } else if (n.startsWith('walk')) {
    const p = t * 7.5; const step = Math.abs(Math.sin(p));
    oy = -step * 0.035 * H; rot = Math.sin(p) * 0.05; sy = 1 + (step - 0.5) * 0.03; sx = 1 - (step - 0.5) * 0.02;
  } else {
    const p = t * (n === 'ready' ? 3.2 : 2.1); const br = Math.sin(p);
    sy = 1 + br * 0.018; sx = 1 - br * 0.01; if (n === 'ready') rot = 0.04 * d;
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(bx + ox, by + oy); ctx.rotate(rot); ctx.scale(sx * (m.flip ? -1 : 1), sy);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (flash > 0.02) ctx.filter = `brightness(${1 + flash * 1.4}) saturate(${1 - flash * 0.5})`;
  ctx.drawImage(img, -W / 2, -H, W, H);
  ctx.filter = 'none'; ctx.restore();
}

// ── 배경: 계층마다 이음매 없는 바닥·벽 그림 한 장을 맵 좌표로 잘라 칸마다 붙인다(같은 무늬 반복이 안 보이게) ──
import { TileArt } from './tiles.js';
const TEX_PX = 80;            // 그림에서 한 칸이 차지하는 크기(px)
const texImg = {}, tileMemo = new Map();
function tex(pal, kind) {
  const k = pal + '_' + kind; let im = texImg[k];
  if (!im) { im = texImg[k] = new Image(); im.src = new URL(`../../../assets/illust/tex/${k}.jpg`, import.meta.url).href; }
  return im.complete && im.naturalWidth ? im : null;
}
function slice(pal, kind, x, y, shade) {
  const im = tex(pal, kind); if (!im) return null;
  const nx = Math.round(im.naturalWidth / TEX_PX), ny = Math.round(im.naturalHeight / TEX_PX);
  const cx = ((x % nx) + nx) % nx, cy = ((y % ny) + ny) % ny; const key = `${pal}:${kind}:${cx}:${cy}:${shade}`;
  let c = tileMemo.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = TEX_PX; const g = c.getContext('2d');
    g.drawImage(im, cx * TEX_PX, cy * TEX_PX, TEX_PX, TEX_PX, 0, 0, TEX_PX, TEX_PX);
    if (shade === 'face') { const gr = g.createLinearGradient(0, 0, 0, TEX_PX); gr.addColorStop(0, 'rgba(255,240,210,0.10)'); gr.addColorStop(0.85, 'rgba(0,0,0,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, TEX_PX, TEX_PX); }
    if (shade === 'top') { g.fillStyle = 'rgba(6,6,12,0.74)'; g.fillRect(0, 0, TEX_PX, TEX_PX); }
    tileMemo.set(key, c);
  }
  return c;
}
if (ILLUST_ON) {
  const base = { ...TileArt };
  TileArt.floor = (pal, x, y) => slice(pal, 'floor', x, y, '') || base.floor(pal, x, y);
  TileArt.wallFace = (pal, x, y) => slice(pal, 'wall', x, y, 'face') || base.wallFace(pal, x, y);
  TileArt.wallTop = (pal, m, x, y) => {
    const c = slice(pal, 'wall', x + 3, y + 1, 'top'); if (!c) return base.wallTop(pal, m, x, y);
    const key = `wt:${pal}:${m}:${x & 7}:${y & 3}`; let o = tileMemo.get(key); if (o) return o;
    o = document.createElement('canvas'); o.width = o.height = TEX_PX; const g = o.getContext('2d'); g.drawImage(c, 0, 0);
    // 바닥과 닿은 쪽에 밝은 테두리
    g.fillStyle = 'rgba(255,235,200,0.22)'; const e = 5;
    if (m & 1) g.fillRect(0, 0, TEX_PX, e); if (m & 2) g.fillRect(TEX_PX - e, 0, e, TEX_PX); if (m & 4) g.fillRect(0, TEX_PX - e, TEX_PX, e); if (m & 8) g.fillRect(0, 0, e, TEX_PX);
    tileMemo.set(key, o); return o;
  };
}

// ── 계단·문·횃불: 일러스트 소품 그림을 칸 크기 캔버스에 맞춰 넣는다 ──
import { PropArt } from './props.js';
const propImg = {};
function prop(name) {
  let im = propImg[name];
  if (!im) { im = propImg[name] = new Image(); im.src = new URL(`../../../assets/illust/props/${name}.png`, import.meta.url).href; }
  return im.complete && im.naturalWidth ? im : null;
}
function propTile(name, fill, key, post) {
  const im = prop(name); if (!im) return null; key = 'prop:' + (key || name);
  let c = tileMemo.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = TEX_PX; const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  const s = Math.min(TEX_PX * fill / im.width, TEX_PX * fill / im.height); const w = im.width * s, h = im.height * s;
  g.drawImage(im, (TEX_PX - w) / 2, TEX_PX - h - (TEX_PX - TEX_PX * fill) / 2, w, h);
  if (post) post(g); tileMemo.set(key, c); return c;
}
if (ILLUST_ON) {
  const baseT = { door: TileArt.door, stairs: TileArt.stairs }, baseP = { torch: PropArt.torch };
  TileArt.door = (pal, open, arch) => propTile(open || arch ? 'door_open' : 'door_closed', 1) || baseT.door(pal, open, arch);
  TileArt.stairs = (pal, down) => propTile(down ? 'stairs_down' : 'stairs_up', 1) || baseT.stairs(pal, down);
  PropArt.torch = (frame) => propTile('torch', 0.78, 'torch' + frame, g => {
    // 불꽃 깜빡임: 프레임마다 위쪽에 따뜻한 빛을 조금씩 다르게 더한다
    const a = [0.10, 0.18, 0.26, 0.16][frame]; g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(TEX_PX / 2, TEX_PX * 0.3, 2, TEX_PX / 2, TEX_PX * 0.3, TEX_PX * 0.4);
    gr.addColorStop(0, `rgba(255,190,90,${a})`); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, TEX_PX, TEX_PX);
  }) || baseP.torch(frame);
}
