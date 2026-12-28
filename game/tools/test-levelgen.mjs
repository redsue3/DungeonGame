// 맵 생성기 자동 검증: 계층·층마다 여러 시드로 만들어 보고
// (1) 모두 만들어지는가 (2) 입구→출구 겹치지 않는 동선이 2개 이상인가 (3) 모든 바닥이 입구에서 닿는가 를 센다.
// 사용: node tools/test-levelgen.mjs [시드 수] [--print]
import { generateLevel, T, PASSABLE } from '../src/game/levelgen.js';
import { CFG } from '../src/game/config.js';

const N = +(process.argv[2] || 60); const PRINT = process.argv.includes('--print');
let ok = 0, fail = 0, totalAttempts = 0, minRoutes = 99, routeHist = {}, unreachable = 0; const t0 = Date.now();
const shapes = {};
for (let tier = 1; tier <= CFG.TIER_COUNT; tier++) for (let f = 1; f <= CFG.FLOORS_PER_TIER; f++) for (let s = 0; s < N; s++) {
  try {
    const L = generateLevel(`test${s}`, tier, f);
    ok++; totalAttempts += L.attempts; minRoutes = Math.min(minRoutes, L.routes.count); routeHist[L.routes.count] = (routeHist[L.routes.count] || 0) + 1;
    for (const r of L.rooms) shapes[r.shape] = (shapes[r.shape] || 0) + 1;
    // 도달성
    const { W, H, tiles } = L; const ent = L.rooms.find(r => r.type === 'entrance').center; const seen = new Uint8Array(W * H); const q = [ent]; seen[ent[1] * W + ent[0]] = 1;
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy, i = ny * W + nx; if (!seen[i] && PASSABLE.has(tiles[i])) { seen[i] = 1; q.push([nx, ny]); } } }
    for (let i = 0; i < W * H; i++) if (PASSABLE.has(tiles[i]) && !seen[i]) { unreachable++; break; }
    if (PRINT && s === 0 && f === 1) dump(L);
  } catch (e) { fail++; console.log('실패', tier, f, s, e.message); }
}
console.log(`성공 ${ok} / 실패 ${fail}, 평균 시도 ${(totalAttempts / ok).toFixed(2)}, 최소 동선 ${minRoutes}, 동선 분포 ${JSON.stringify(routeHist)}, 닿지 않는 바닥이 있는 맵 ${unreachable}, ${((Date.now() - t0) / ok).toFixed(1)}ms/맵`);
console.log('방 모양 분포', JSON.stringify(shapes));

function dump(L) {
  const ch = { [T.VOID]: ' ', [T.WALL]: '#', [T.FLOOR]: '.', [T.DOOR]: '+', [T.WATER]: '~', [T.GRASS]: '"', [T.ENTRANCE]: '<', [T.EXIT]: '>', [T.PILLAR]: 'O', [T.ARCH]: "'", [T.CARPET]: '_' };
  const onPath = new Map(); L.routes.tilePaths.forEach((p, k) => p.forEach(([x, y]) => onPath.set(y * L.W + x, k)));
  console.log(`\n계층 ${L.tier}-${L.floorInTier} ${L.W}x${L.H} 동선 ${L.routes.count}개 (방 경로: ${L.routes.roomRoutes.map(p => p.filter(n => n[0] === 'R').join('→')).join(' | ')})`);
  for (let y = 0; y < L.H; y++) { let s = ''; for (let x = 0; x < L.W; x++) { const i = y * L.W + x; const t = L.tiles[i]; s += (onPath.has(i) && t !== T.ENTRANCE && t !== T.EXIT) ? String(onPath.get(i) + 1) : ch[t]; } console.log(s); }
}
