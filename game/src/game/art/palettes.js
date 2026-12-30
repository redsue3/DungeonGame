import { ramp } from '../../engine/pixel.js';

// 계층별 색. 각 값은 6단계 램프로 펼쳐 쓴다.
const RAW = {
  sewer:  { floor: 0x6c8c86, floor2: 0x7a9482, mortar: 0x262d2e, wall: 0x56625f, wallTop: 0x2b3233, water: 0x2c7c84, grass: 0x4d8a3c, moss: 0x6a9a3c, accent: 0x8fbf6a, light: [255, 196, 120], ambient: 0.36, fog: [14, 20, 22] },
  camp:   { floor: 0xa27c56, floor2: 0x957452, mortar: 0x33241a, wall: 0x7a5636, wallTop: 0x35261c, water: 0x3d6c76, grass: 0x8a8e3c, moss: 0x9a7b3a, accent: 0xb33a2e, light: [255, 180, 100], ambient: 0.40, fog: [24, 16, 12] },
  crypt:  { floor: 0x7076a2, floor2: 0x646a98, mortar: 0x1f2033, wall: 0x4e5270, wallTop: 0x22233a, water: 0x39528a, grass: 0x5b6a52, moss: 0x6c7a8a, accent: 0xb89cff, light: [196, 170, 255], ambient: 0.32, fog: [12, 12, 26] },
  cursed: { floor: 0x704c6c, floor2: 0x7c4c5e, mortar: 0x1c1020, wall: 0x46304a, wallTop: 0x1e1224, water: 0x6a2c52, grass: 0x4a3a52, moss: 0x7a3a6a, accent: 0xe0508a, light: [255, 110, 160], ambient: 0.30, fog: [22, 8, 20] },
  vault:  { floor: 0xd8c08c, floor2: 0xccb07c, mortar: 0x5a4430, wall: 0x9a7a4e, wallTop: 0x4a3622, water: 0xd9a93a, grass: 0xa08a4a, moss: 0xe6c25a, accent: 0xffd86a, light: [255, 224, 150], ambient: 0.38, fog: [26, 20, 10] },
};

const cache = {};
export function palette(name) {
  if (cache[name]) return cache[name];
  const r = RAW[name]; const p = { name, raw: r, light: r.light, ambient: r.ambient, fog: r.fog };
  for (const k of ['floor', 'floor2', 'mortar', 'wall', 'wallTop', 'water', 'grass', 'moss', 'accent']) p[k] = ramp(r[k], 6, { spread: k === 'mortar' || k === 'wallTop' ? 0.25 : 0.55 });
  return (cache[name] = p);
}

// 공용 재질 램프 (캐릭터·아이템)
export const M = {
  skin: ramp(0xe0a47a), skinPale: ramp(0xc9b8a8), skinGreen: ramp(0x6f9a46), skinOrc: ramp(0x5f7d3a),
  steel: ramp(0x9aa3b2, 6, { spread: 0.75 }), darkSteel: ramp(0x4b5263, 6, { spread: 0.6 }), gold: ramp(0xe0b040, 6, { spread: 0.7 }),
  leather: ramp(0x7a4a2c), darkLeather: ramp(0x4a2e22), wood: ramp(0x8a5a32), cloth: ramp(0x9c3a34), clothBlue: ramp(0x3a4fa0), clothGreen: ramp(0x3d7a4a),
  clothPurple: ramp(0x6a3a8a), clothWhite: ramp(0xd8d4c8), clothBlack: ramp(0x2e2a36), bone: ramp(0xd8d0b0, 6, { spread: 0.6 }), slime: ramp(0x5cc46a), slimeGold: ramp(0xf0c040),
  fur: ramp(0x6a5a52), batFur: ramp(0x4a3a4c), scale: ramp(0x4f8a4a), web: ramp(0xd8d8e0), ghost: ramp(0x8ab0d8), ghostRed: ramp(0xd86a6a), fire: ramp(0xff8a2a, 6, { spread: 0.7 }),
  shadow: ramp(0x3a2a4a), ruby: ramp(0xd8304a), emerald: ramp(0x30c070), sapphire: ramp(0x3a6ad8), amethyst: ramp(0x9a4ad8), stone: ramp(0x7a7a80), hair: ramp(0x5a3a22), hairBlond: ramp(0xd8b060), hairWhite: ramp(0xd8d8d8), hairRed: ramp(0xa8402a),
};
