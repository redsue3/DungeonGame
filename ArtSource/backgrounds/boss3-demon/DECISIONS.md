# Decisions — 3계층 보스방 (마왕의 셈판)

- **Deliverable:** loop — 8 s seamless loop, 480×270, shipped as a ×4 MP4 (1920×1080) for the Unity battle panel (final boss) + GIF preview.
- **Budget:** 25 min (the user's choice per background).
- **Frame:** 480×270 (×4 = 1920×1080); smallest thing that must read: a bead row on the board, 9 px tall. Camera locked, front view.
- **Input:** words + the user's game (UI covers the top and bottom 14 %, a room grid left, enemy panels right, the card hand across the middle). Subject: the demon lord's hall at the heart of the vault, where the rule is kept: the whole back wall is a giant counting board (셈판) whose glowing gold rods carry gold beads (what the vault took) and red beads (what is owed); a horned obsidian throne with a red gem before it on a dais; two obsidian pillars crowned with red hellfire; a polished obsidian floor split by glowing red cracks, coins on it; spikes in the corners, chains above.
- **Planes:** fore (obsidian spikes, chains; 18–46) · play (obsidian tile floor, red cracks, coins) · mid (pillars, cups and flames, dais, throne, seat, gem) · far (obsidian wall in panels, the counting board: boards, 5 rods, gold and red bead rows; haze 25–60 %) · sky (dark crimson void).
- **Forms:** wall a cylinder of 12 bands with step ridges; board a plane ridged per rod; bead rows cylinders in scales (beads); pillars and throne cylinders fluted; dais a stepped plane; floor a plane to a horizon.
- **Materials:** obsidian panels 10 % with gloss .5, board planks 4 %, beads 2.2 %, floor tiles 11 %, rods and cracks emissive 92–96, flames 120, gem 100.
- **Light:** key dim violet-rose from the upper left, 1.2; fill .16/.16; two hellfire lamps on mid (flicker groups 0 and 1); the board's gold glow on far and on the throne (mid); the cracks' red light on the floor (pulse 4 s), palette-only copies on play and fore. Haze dark crimson.
- **Motion:** T = 8 s. flames warp 2 s; flicker in 6-tick holds over 8 s; floor glow pulse 4 s; chains warp 4 s; sparks off the flames; embers rising out of the cracks.
- **Palette:** violet-black obsidian, old gold, blood red, hellfire red-orange (accents < 3 %).
- **Anchor:** none
- **Regions to check:** obsidian, board, throne, pillarL, floor.
- **Out of scope:** figures (the demon lord is the game's sprite), text, sound.
