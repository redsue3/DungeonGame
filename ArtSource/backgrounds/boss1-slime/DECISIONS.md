# Decisions — 1계층 보스방 (거대 슬라임의 웅덩이)

- **Deliverable:** loop — 8 s seamless loop, 480×270, shipped as a ×4 MP4 (1920×1080) for the Unity battle panel (boss fight) + GIF preview.
- **Budget:** 25 min (the user's choice per background).
- **Frame:** 480×270 (×4 = 1920×1080); smallest thing that must read: a sword hilt in the pool, 8 px. Camera locked, front view.
- **Input:** words + the user's game (UI covers the top and bottom 14 %, a room grid left, enemy panels right, the card hand across the middle). Subject: the first layer's boss room, where the vault's leftover life-force drains out of old pipes and pools into the giant slime: a round chamber, two drain pipes pouring glowing slime, slime trails down the wall, a sunken pool of slime with a lost sword and coins, slime dripping from the vault above.
- **Planes:** fore (slime drips hanging from the top, rubble in the bottom corners; 24–42) · play (floor tiles, the pool rim, the pool with mirror at 72 %, hilt and coins) · mid (drain pipes and their pours, two broken pillars) · far (round chamber wall in courses, slime trails, a round grate; haze 25–60 %) · sky (dark vault above).
- **Forms:** round wall a cylinder of 12 bands with step courses; pipes planes ridged along their length; pillars cylinders; pool a pitched plane with ripple ridges; rim and floor planes to a horizon.
- **Materials:** stone courses 8 %, floor tiles 12 %, slime emissive 30 (pool) and 100 (pours), pool reflect .4, wear .4–.6.
- **Light:** key cold grey-blue from the upper left, 1.1; fill .2/.2; the pool's green light on the play plane (pulse 4 s, min .75), its spill on the far wall, a lamp at each pour on the mid; a palette-only pool lamp on the fore. Haze dark green.
- **Motion:** T = 8 s. pours warp 2 s pinned top; pool flow 4 s; pool glow pulse 4 s; drips warp 4 s pinned top; bubbles rising off the pool; splashes at the pours; spores drifting over the far wall.
- **Palette:** green-grey stone, slime greens (accent, about 8 %, the room's subject), old gold (rare).
- **Anchor:** none
- **Regions to check:** roundwall, pool, pipeL, pillarR, floor.
- **Out of scope:** figures (the boss is the game's sprite), text, sound.
