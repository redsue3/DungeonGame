// After `refkit.mjs plan --brief brief.json --out plan.json`: copy what the brief carries but the plan step drops.
// Today: `wear` (0..1) on a brief shape goes into that shape's material.
import fs from 'node:fs';
const brief = JSON.parse(fs.readFileSync('brief.json', 'utf8')), plan = JSON.parse(fs.readFileSync('plan.json', 'utf8'));
let n = 0;
for (const s of brief.shapes) if (s.wear != null) { const p = plan.shapes.find((q) => q.id === s.id); if (p?.material) { p.material.wear = s.wear; n++; } }
fs.writeFileSync('plan.json', JSON.stringify(plan, null, 1));
console.log(`post-plan: wear on ${n} shape(s)`);
