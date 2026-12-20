# Decisions — 마법사 (Mage)

- **Deliverable:** character — a model sheet (front, three-quarter, side, back; a walk strip of four phases), an idle clip of the three-quarter view for the select screen, and a small side-view walk sprite (H 24 px) for the top-down rooms; PNG frames with the paper keyed out, GIF previews.
- **Budget:** 25 min (the user's choice per piece).
- **Frame:** 480×270 sheet, 4 × 2 cells, the figure about 85 px; row 1 is the in-game sprite at 28 px. Locked camera, plain paper, one soft key from the upper left.
- **Input:** words + the user's game (PlayerDatabase: Mage; the select-screen banner: violet, a crystal). Subject: an old vault mage: a long violet robe, a pointed violet hat with a gold band, a white beard and hair, an oak staff topped with a violet crystal.
- **Palette:** skin, violet robe and hat, gold band, white beard, oak staff, violet crystal (gloss); paper greys. About 60 colours.
- **Sound:** none.
- **Anchor:** none
- **Views:** front (both eyes, both legs and feet), three-quarter, side (facing right), back (no face).
- **Cells:** 4 columns × 2 rows; row 0 the views standing, row 1 the in-game walk sprite (H 28) at four phases.
- **Parts:** createBiped H 85, build .95, hem .05 (a robe); hat cone and band on the head layer; beard on the front half; staff and crystal in front.
- **Loops:** walk T 4 s, two strides; idle: breath and a blink in a 2 s loop; the sprite walk: one stride per second, recorded at 12 fps.
- **Out of scope:** text, effects, any copy of an existing game's hero.
