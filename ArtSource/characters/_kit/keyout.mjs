// node keyout.mjs <framesDir> <outStrip.png> [portrait.png]
// Frames recorded with ?keyout=1 (magenta paper, no contact shadow): key the paper to alpha, crop every frame to the
// union box of the figure over the clip (+1 px), and write one horizontal strip (frame i at x = i * w) for Unity's
// Sprite Editor (Grid By Cell Size, w x h). With a third path, frame 0 is also written alone (the select portrait).
import fs from 'node:fs';
import path from 'node:path';
import { decodePNG, encodePNG } from 'file:///C:/Users/user/.claude/skills/pixelcore/scripts/lib/png.mjs';

const [dir, outStrip, outOne] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.png')).sort();
if (!files.length) { console.error('no frames in', dir); process.exit(1); }
const imgs = files.map((f) => decodePNG(fs.readFileSync(path.join(dir, f))));
const isKey = (r, g, b) => r > 40 && Math.abs(r - b) < 40 && g < 0.55 * Math.min(r, b);
let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
for (const im of imgs) {
  const { width: W, height: H, data: d } = im;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (isKey(d[i], d[i + 1], d[i + 2])) { d[i + 3] = 0; continue; }
    if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
  }
}
const W0 = imgs[0].width, H0 = imgs[0].height;
x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W0 - 1, x1 + 1); y1 = Math.min(H0 - 1, y1 + 1);
const w = x1 - x0 + 1, h = y1 - y0 + 1, n = imgs.length;
const strip = { width: w * n, height: h, data: new Uint8Array(w * n * h * 4) };
imgs.forEach((im, k) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((y + y0) * im.width + (x + x0)) * 4, t = (y * w * n + k * w + x) * 4;
    for (let c = 0; c < 4; c++) strip.data[t + c] = im.data[s + c];
    if (strip.data[t + 3] === 0) strip.data[t] = strip.data[t + 1] = strip.data[t + 2] = 0;
  }
});
fs.writeFileSync(outStrip, encodePNG(strip, { alpha: true }));
if (outOne) {
  const one = { width: w, height: h, data: new Uint8Array(w * h * 4) };
  for (let y = 0; y < h; y++) one.data.set(strip.data.subarray(y * w * n * 4, y * w * n * 4 + w * 4), y * w * 4);
  fs.writeFileSync(outOne, encodePNG(one, { alpha: true }));
}
// a leftover magenta-ish px inside the figure would mean the key missed: count near-key px that stayed opaque
let near = 0;
for (let i = 0; i < strip.data.length; i += 4) { const r = strip.data[i], g = strip.data[i + 1], b = strip.data[i + 2]; if (strip.data[i + 3] && r > 120 && b > 120 && g < 90) near++; }
console.log(`keyout: ${n} frames of ${w}x${h} (box ${x0},${y0} in a ${W0}x${H0} frame) -> ${outStrip}${outOne ? ' + ' + outOne : ''}; near-magenta px left: ${near}`);
