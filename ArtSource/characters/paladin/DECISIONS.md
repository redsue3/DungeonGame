# Decisions — 성기사 (Paladin)

- **Deliverable:** character — a model sheet (front, three-quarter, side, back; a walk strip of four phases), an idle clip of the three-quarter view for the select screen, and a small side-view walk sprite (H 24 px) for the top-down rooms; PNG frames with the paper keyed out, GIF previews.
- **Budget:** 25 min (the user's choice per piece).
- **Frame:** 480×270 sheet, 4 × 2 cells, the figure about 85 px; row 1 is the in-game sprite at 28 px. Locked camera, plain paper, one soft key from the upper left.
- **Input:** words + the user's game (PlayerDatabase: Paladin; the select-screen banner: ivory and gold, a sun). Subject: a holy knight: steel plate under an ivory tabard, a blue cape, a domed helm with a gold crest, a kite shield with a gold sun boss, a steel mace.
- **Palette:** skin, steel, ivory tabard, blue cape, gold crest and sun, wood haft; paper greys. About 60 colours.
- **Sound:** none.
- **Anchor:** none
- **Views:** front (both eyes, both legs and feet), three-quarter, side (facing right), back (no face).
- **Cells:** 4 columns × 2 rows; row 0 the views standing, row 1 the in-game walk sprite (H 28) at four phases.
- **Parts:** createBiped H 85, build 1.1, hem .32; tabard over [.68, .2]; helm and crest on the head layer; kite shield and sun at the back; cape behind, over the body from behind; mace in front.
- **Loops:** walk T 4 s, two strides; idle: breath and a blink in a 2 s loop; the sprite walk: one stride per second, recorded at 12 fps.
- **Out of scope:** text, effects, any copy of an existing game's hero.
