// 모션 데이터: 모션 에디터(editor/motion.html)가 저장한 assets/anim/motions.json 을 읽어 쓴다.
// 코드에 움직임을 적지 않는다. 뼈 자리(bones)와 동작(clips)은 모두 에디터에서 고친다.
//
// motions.json = { version: 1, chars: { <직업>: {
//   img: 'assets/anim/<직업>.png',          // 게임 루트 기준 그림 경로
//   grid: [GX, GY],                          // 메시 격자 칸 수
//   bones: { <뼈>: { pivot: [u, v], rects: [[u0, v0, u1, v1], ...], soft, weight, falloff } },   // 0~1 좌표
//   clips: { <동작>: { dur: 초, loop: true, keys: { <뼈>: [ { t, rot, dx, dy, sy, shear }, ... ] } } }
// } } }
// 키 사이는 부드럽게(코사인) 잇는다. loop 이면 마지막 키에서 첫 키로 돌아간다.
import { Rig } from './rig.js';

export const PROPS = ['rot', 'dx', 'dy', 'sy', 'shear'];
export const DEFAULT = { rot: 0, dx: 0, dy: 0, sy: 1, shear: 0 };

// 한 뼈의 키 목록에서 t 초의 값
export function sampleTrack(keys, t, dur, loop = true) {
  if (!keys || !keys.length) return null;
  const ks = [...keys].sort((a, b) => a.t - b.t);
  if (ks.length === 1) return { ...DEFAULT, ...ks[0] };
  if (loop) t = ((t % dur) + dur) % dur; else t = Math.max(0, Math.min(dur, t));
  let i = ks.findIndex(k => k.t > t);
  let a, b, span, u;
  if (i === -1) { a = ks[ks.length - 1]; b = loop ? ks[0] : a; span = loop ? dur - a.t + ks[0].t : 1; u = span ? (t - a.t) / span : 0; }
  else if (i === 0) { a = loop ? ks[ks.length - 1] : ks[0]; b = ks[0]; span = loop ? dur - a.t + b.t : 1; u = loop && span ? (t + dur - a.t) / span : 0; }
  else { a = ks[i - 1]; b = ks[i]; span = b.t - a.t; u = span ? (t - a.t) / span : 0; }
  const e = (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, u)))) / 2; const o = {};
  for (const p of PROPS) { const va = a[p] ?? DEFAULT[p], vb = b[p] ?? DEFAULT[p]; o[p] = va + (vb - va) * e; }
  return o;
}
export function samplePose(clip, t) {
  const pose = {}; if (!clip) return pose;
  for (const [bone, keys] of Object.entries(clip.keys || {})) { const v = sampleTrack(keys, t, clip.dur || 1, clip.loop !== false); if (v) pose[bone] = v; }
  return pose;
}

// ── 게임 쪽: 불러오기와 그리기 ──
const ROOT = new URL('../../../', import.meta.url);
let data = null, loading = false; const rigs = {}; const imgs = {};
export function motionData() {
  if (!data && !loading) { loading = true; fetch(new URL('assets/anim/motions.json', ROOT), { cache: 'no-store' }).then(r => r.json()).then(j => { data = j; }).catch(() => { data = { chars: {} }; }); }
  return data;
}
export function motionRig(cls) {
  const d = motionData(); const c = d?.chars?.[cls]; if (!c) return null;
  if (rigs[cls]) return rigs[cls];
  let im = imgs[cls]; if (!im) { im = imgs[cls] = new Image(); im.src = new URL(c.img, ROOT).href; }
  if (!im.complete || !im.naturalWidth) return null;
  rigs[cls] = new Rig(im, { bones: c.bones }, { pixel: false, grid: c.grid }); return rigs[cls];
}
// 발 가운데 (x, y) 에 키 h 로 그린다. clip 이 없으면 idle.
export function drawMotion(ctx, cls, clipName, t, x, y, h) {
  const r = motionRig(cls); if (!r) return false; const c = data.chars[cls];
  const clip = c.clips?.[clipName] || c.clips?.idle; const cv = r.render(samplePose(clip, t));
  const sc = h / r.h; ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cv, x - (r.w / 2 + r.pad) * sc, y - (r.h + r.pad) * sc, cv.width * sc, cv.height * sc); ctx.restore(); return true;
}
