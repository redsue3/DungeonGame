# Decisions — 전사 (Warrior)

- **Deliverable:** character — a model sheet (front, three-quarter, side, back; a walk strip of four phases), an idle clip of the three-quarter view for the select screen, and a small side-view walk sprite (H 24 px) for the top-down rooms; PNG frames with the paper keyed out, GIF previews.
- **Budget:** 25 min (the user's choice per piece).
- **Frame:** 480×270 sheet, 4 × 2 cells, the figure about 85 px; row 1 is the in-game sprite at 28 px. Locked camera, plain paper, one soft key from the upper left.
- **Input:** words + the user's game (PlayerDatabase: Warrior; the select-screen banner: red, a battle-axe). Subject: a broad, armoured vault warrior: steel mail under a red tabard, a domed steel helm, a round wooden shield with an iron boss on the far arm, a straight sword with a gold guard in the near hand.
- **Palette:** skin, steel (metal), gold (metal), wood, leather, brown hair, red tabard; paper greys. About 60 colours.
- **Sound:** none.
- **Anchor:** none
- **Views:** front (both eyes, both legs and feet), three-quarter, side (facing right), back (no face).
- **Cells:** 4 columns × 2 rows; row 0 the views standing, row 1 the in-game walk sprite (H 28) at four phases.
- **Parts:** createBiped H 85, head .3, build 1.1, hem .3; tabard over [.66, .22]; helm on the head layer, sword and guard in front, shield and boss at the back.
- **Loops:** walk T 4 s, two strides; idle: breath and a blink in a 2 s loop; the sprite walk: one stride per second, recorded at 12 fps.
- **Out of scope:** text, effects, any copy of an existing game's hero.
