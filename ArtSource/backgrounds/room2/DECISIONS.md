# Decisions — 위에서 본 방 · 2층 (물에 잠긴 오크 점령지)

- **Deliverable:** loop — 8 s seamless loop, 480×270, a ×4 MP4 (1920×1080) usable as a single top-down room behind walking sprites + GIF preview.
- **Budget:** 25 min (the user's choice per background).
- **Frame:** 480×270 (×4 = 1920×1080); smallest thing that must read: a coin, 5 px. Camera locked, top-down with the top wall's face showing.
- **Input:** words + the user's game (DungeonMapUI's layer-2 floor colour: earth brown; the room grid). The genre (a single-screen top-down dungeon room with a door on each side) is taken, drawn new in the vault's world. Subject: the half-flooded second layer held by the orc tribe, seen from above: earth-brown broken flagstones, a murky green water channel running from the left doorway to the right one with a plank bridge, reeds at its banks, a tribal totem (pole, skull, red rag) in the top-left corner, a campfire in a ring of stones with crossed logs at the lower left, bandit crates at the lower right, rubble, bones, spilled coins; the top wall face with its arch and two torches.
- **Planes:** fore (wall tops round the room, 2–3 dark tones, chipped edges; 21–37) · play (floor, torches, props) · mid (the top wall's face, arch, cobwebs) · sky (nothing shows).
- **Forms:** wall tops cylinders with round ridges; face a smooth cylinder in courses; floor flat, tiled; rubble angular cylinders; props spheres and cylinders.
- **Materials:** floor tiles 6.5 %, face courses 3.5 %, wall-top courses 4 %, the channel glossy .85, coins glossy .8; flames emissive 120.
- **Light:** cool key from the upper left (azimuth 135, elevation 55), 1.0; fill .08/.06; torch lamps on the face (flicker groups 0, 1) and their pools on the floor (pulse 4 s), palette copies on play and fore. No haze in the room (80–95 %).
- **Motion:** T = 8 s. flames warp 2 s, flicker in held steps; the channel ripples 4 s; reeds and the rag sway 4 s; the campfire warps 2 s and flickers, sparks rise from it; sparks off a torch; dust in the air.
- **Palette:** earth browns, near-black wall tops, murky green water, reed green, rag red, torch orange, gold coins (< 2 %).
- **Anchor:** none
- **Regions to check:** floor, face, rimL.
- **Out of scope:** figures (the game's sprites walk here), text, sound; any copy of an existing game's rooms or tiles.
