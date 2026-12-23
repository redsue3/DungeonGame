# Decisions — 1계층 전투 배경 (황금 곳간 입구의 석조 홀)

- **Deliverable:** loop — 8 s seamless loop, 480×270, PNG frame sequence + GIF preview for the Unity battle panel (shown at ×4 on a 1920×1080 canvas, Point filter).
- **Budget:** 25 min (user's choice for each of the 10 backgrounds).
- **Frame:** 480×270 because 1920×1080 ÷ 4 = whole-number scale; smallest thing that must read: a torch bracket, 10 px (4 % of the short side). Camera locked, front view at eye level.
- **Input:** words only + the user's game. The game sets: 1920×1080 UI that covers the top 14 % and bottom 14 % bars, a room grid at left (3–58 % × 15–48 % from top), enemy panels at right, the card hand across the middle. So the background is DARK and CALM in the centre (UI must read over it), with its detail and light at the edges and in the gaps. Subject: the first hall of the Golden Vault, where the vault first tests intruders: worn stone, leftover life-force seeping as green slime, gold scattered as bait, goblin torches on the pillars.
- **Planes:** fore (ceiling rib, two rubble heaps, two hanging chains; darkest, 10–33) · play (flagstone floor, coins, slime pool; 33–80, holds the lightest light: the slime and the coins' glints) · mid (two round pillars with torches, 38–90 in the torch pools) · far (back wall in courses, a tall arch with stairs down into darkness; 5–48, haze 40 %) · sky (the void behind the arch, 8–24).
- **Shapes:** ceiling 0–11 % top; pillars at x 7–18 % and 81–92 %, 6–74 % tall; back wall full width 8–72 %; arch x 40–60 %, 21–72 %; stairs inside it; floor 70–100 %; coin heap x 66–81 % on the floor; slime ellipse x 20–36 %; rubble in the two bottom corners; chains at the far left and right.
- **Forms:** pillars round cylinder; ceiling round cylinderX; back wall relief; floor plane pitch 62 to a horizon; stairs plane + ridged steps; coins and rubble relief.
- **Materials:** stone courses (7 % of the short side) on wall, pillars, ceiling; flagstone tiles (9 %) on the floor; coins in clumps (1.2 %), glossy; slime glossy and emissive 70; chain marks.
- **Light:** key behind the scene from above, cold violet, 0.5 (the dark of the vault); fill near .30 / far .38; two warm torch lamps (#ff9a40, radius 45 % of the short side) on the pillars that light pillar, wall and floor; one green lamp at the slime pool. Haze violet-dark 25–65 %.
- **Motion:** T = 8 s. torches → flicker (held steps of 6 ticks, seeded table, period 2 s divides 8) → light intensity and flame body; slime → slow pulse 4 s; chains → warp in the shared wind, 4 s, pinned top. Every period divides 8 s.
- **Palette:** cold violet-grey stone ramps, warm torch-lit stone mixed ramps, gold ramp (accent, < 2 % of the frame), slime green (accent, < 2 %). ≤ 64 colours.
- **Anchor:** none
- **Regions to check:** backwall (stone courses, lit warm near the torches), pillarL (round, lit side toward its torch), floor (flagstones receding), coins (gold, glints), arch (dark opening, the stairs just visible).
- **Out of scope:** figures/monsters (the game draws them), any text, sound.
