# Decisions — 위에서 본 방 · 1층 (곳간 첫 번째 홀)

- **Deliverable:** loop — 8 s seamless loop, 480×270, a ×4 MP4 (1920×1080) usable as a single top-down room behind walking sprites + GIF preview.
- **Budget:** 25 min (the user's choice per background).
- **Frame:** 480×270 (×4 = 1920×1080); smallest thing that must read: a coin, 5 px. Camera locked, top-down with the top wall's face showing.
- **Input:** words + the user's game (DungeonMapUI's layer-1 floor colour: blue-grey stone; the room grid). The genre (a single-screen top-down dungeon room with a door on each side) is taken, drawn new in the vault's world. Subject: the vault's first hall seen from above: a blue-grey flagstone floor, the top wall's coursed face with an arched door and two torches, dark wall tops round the edge with doorways cut left, right and below, moss in the corners, two puddles, rubble, a skull, a drain grate in the middle, a few spilled coins, cobwebs in the top corners.
- **Planes:** fore (wall tops round the room, 2–3 dark tones, chipped edges; 21–37) · play (floor, torches, props) · mid (the top wall's face, arch, cobwebs) · sky (nothing shows).
- **Forms:** wall tops cylinders with round ridges; face a smooth cylinder in courses; floor flat, tiled; rubble angular cylinders; props spheres and cylinders.
- **Materials:** floor tiles 6.5 %, face courses 3.5 %, wall-top courses 4 %, puddles glossy .85, coins glossy .8; flames emissive 120.
- **Light:** cool key from the upper left (azimuth 135, elevation 55), 1.0; fill .08/.06; torch lamps on the face (flicker groups 0, 1) and their pools on the floor (pulse 4 s), palette copies on play and fore. No haze in the room (80–95 %).
- **Motion:** T = 8 s. flames warp 2 s, flicker in held steps; puddles ripple 4 s; cobwebs sway 4 s; sparks off a torch; dust in the air.
- **Palette:** blue-grey stone, near-black wall tops, moss green, torch orange, gold coins (< 2 %).
- **Anchor:** none
- **Regions to check:** floor, face, rimL.
- **Out of scope:** figures (the game's sprites walk here), text, sound; any copy of an existing game's rooms or tiles.
