# Decisions — 위에서 본 방 · 3층 (저주받은 가장 깊은 층)

- **Deliverable:** loop — 8 s seamless loop, 480×270, a ×4 MP4 (1920×1080) usable as a single top-down room behind walking sprites + GIF preview.
- **Budget:** 25 min (the user's choice per background).
- **Frame:** 480×270 (×4 = 1920×1080); smallest thing that must read: a coin, 5 px. Camera locked, top-down with the top wall's face showing.
- **Input:** words + the user's game (DungeonMapUI's layer-3 floor colour: cursed purple; the room grid). The genre (a single-screen top-down dungeon room with a door on each side) is taken, drawn new in the vault's world. Subject: the vault's deepest, cursed layer seen from above: purple-black flagstones split by red glowing veins, a violet rune ring with eight glyphs in the middle of the floor, a curse-fire brazier in each corner, two piles of crossed bones with a skull, chains hanging on the top wall's face, a few coins; the face with its arch and two violet torches, side torches low on the left and right walls.
- **Planes:** fore (wall tops round the room, 2–3 dark tones, chipped edges; 21–37) · play (floor, torches, props) · mid (the top wall's face, arch, cobwebs) · sky (nothing shows).
- **Forms:** wall tops cylinders with round ridges; face a smooth cylinder in courses; floor flat, tiled; rubble angular cylinders; props spheres and cylinders.
- **Materials:** floor tiles 6.5 %, face courses 3.5 %, wall-top courses 4 %, coins glossy .8; flames emissive 120, veins and runes unlit 94–100.
- **Light:** pale violet key from the upper left (azimuth 135, elevation 55), .85; fill .08/.06; torch lamps on the face (flicker groups 0, 1) and their pools on the floor (pulse 4 s), palette copies on play and fore. No haze in the room (80–95 %).
- **Motion:** T = 8 s. flames warp 2 s, flicker in held steps; the rune ring pulses 8 s; braziers flicker in four groups; chains sway 4 s; violet motes rise from the ring; sparks off a torch; dust in the air.
- **Palette:** cursed purples, near-black wall tops, vein red, curse-fire violet, gold coins (< 2 %).
- **Anchor:** none
- **Regions to check:** floor, face, rimL.
- **Out of scope:** figures (the game's sprites walk here), text, sound; any copy of an existing game's rooms or tiles.
