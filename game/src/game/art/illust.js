// 일러스트 그래픽 실험판 (?art=illust): 그림 생성 도구로 만든 캐릭터 그림 한 장을 쓰고,
// 동작은 그 한 장을 기울이고 늘이고 움직여서 만든다. 그래서 동작마다 얼굴·옷이 달라지지 않는다.
export const ILLUST_ON = typeof location !== 'undefined' && new URLSearchParams(location.search).get('art') === 'illust';

const IDS = { warrior: 'warrior', goblin_scout: 'goblin_scout', goblin_slinger: 'goblin_scout' };
// 그림마다 발끝 기준 높이 배율(타일 크기 대비)
const HEIGHT = { warrior: 1.25, goblin_scout: 0.95 };
const cache = {};

export function illustImg(id) {
  const f = IDS[id]; if (!ILLUST_ON || !f) return null;
  let c = cache[f];
  if (!c) { c = cache[f] = new Image(); c.src = new URL(`../../../assets/illust/${f}.png`, import.meta.url).href; }
  return c.complete && c.naturalWidth ? c : null;
}

// motion: { name, u (0~1 진행), t (초), dir (공격·피격 방향 -1/1), flip }
export function drawIllust(ctx, id, img, bx, by, unit, m) {
  const H = unit * (HEIGHT[IDS[id]] || 1.1); const W = H * img.width / img.height;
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
