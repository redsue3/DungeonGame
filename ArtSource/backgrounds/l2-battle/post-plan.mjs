// After `refkit.mjs plan --brief brief.json --out plan.json`: copy into the plan what the brief carries but the
// plan step drops, for main.js to read.
//   shapes[i].wear      → that shape's material.wear (0..1)
//   shapes[i].pin       → its motion row's pin ('top' for a thing that hangs)
//   light.lamps[i]      → intensity and fx (flicker group, pulse period, min, paletteOnly), by index
//   ambience, loop      → as they are
import fs from 'node:fs';
const brief = JSON.parse(fs.readFileSync('brief.json', 'utf8')), plan = JSON.parse(fs.readFileSync('plan.json', 'utf8'));
let wear = 0, pins = 0;
for (const s of brief.shapes) {
  const p = plan.shapes.find((q) => q.id === s.id);
  if (s.wear != null && p?.material) { p.material.wear = s.wear; wear++; }
  if (s.pin) for (const m of plan.motion ?? []) if (m.shape === s.id) { m.pin = s.pin; pins++; }
}
const bl = brief.light?.lamps ?? [], pl = plan.light?.lamps ?? [];
if (bl.length !== pl.length) throw new Error(`brief has ${bl.length} lamps, the plan ${pl.length}`);
bl.forEach((l, i) => { if (l.intensity != null) pl[i].intensity = l.intensity; if (l.fx) pl[i].fx = l.fx; });
if (brief.ambience) plan.ambience = brief.ambience;
if (brief.loop) plan.loop = brief.loop;
for (const [name, d] of Object.entries(brief.planeDepth ?? {})) { const pl = plan.planes.find((q) => q.name === name); if (pl) pl.depth = d; }
fs.writeFileSync('plan.json', JSON.stringify(plan, null, 1));
console.log(`post-plan: wear on ${wear} shape(s), ${pins} pin(s), ${bl.filter((l) => l.fx || l.intensity != null).length} lamp(s) with fx, ${(brief.ambience ?? []).length} ambience row(s)`);
