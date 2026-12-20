# Decisions — 캐릭터 선택 (원정대 무기고)

- **Deliverable:** loop — 8 s seamless loop, 480×270, shipped as a ×4 MP4 (1920×1080) behind the Unity character-select screen + GIF preview.
- **Budget:** 25 min (the user's choice per background).
- **Frame:** 480×270 (×4 = 1920×1080); smallest thing that must read: a dagger, 3 px wide. Camera locked, front view.
- **Input:** words + the user's game (PlayerDatabase: Warrior, Rogue, Mage, Paladin). Subject: the expedition armoury before the 황금 곳간: a stone wall with four stations, one per class, each under its own banner (red sword · green crossed daggers · violet diamond · ivory gold sun): a greatsword and round shield, a hooded cloak with two daggers, a staff with a glowing crystal and books, a kite shield and mace; sconces between them; a plank floor with a round rug where the chosen hero stands; columns, a barrel of spears and a chest framing.
- **Planes:** fore (columns, spear barrel, chest; 36–80) · play (plank floor, rug) · mid (banners, gear, sconces, crystal) · far (coursed back wall; haze 35–70 %) · sky (dark vault above).
- **Forms:** wall a smooth cylinder in courses; banners and cloak planes with round folds; gear cylinders, shields sphere and cylinder; floor a pitched plane, plank ridges.
- **Materials:** wall courses 7 %, banner cloth streaks 1 %, plank boards 6 %, metal glossy .7, gold glossy .7; flames emissive 120, crystal 112.
- **Light:** cool key from the upper left (azimuth 150), 1.2; fill .1/.06; three sconce lamps on mid (flicker groups 0–2); the crystal's violet pulse 4 s; a warm pool on the floor (pulse 8 s) with palette copies on play and fore. Haze dusk violet.
- **Motion:** T = 8 s. banners and their emblems, the cloak sway 4 s, pinned top; flames warp 2 s, flicker in held steps; violet motes off the crystal; sparks off two sconces; dust in the air.
- **Palette:** stone violet-greys, plank browns, the four class colours, gold accents (< 4 %).
- **Anchor:** none
- **Regions to check:** backwall, floor, banW, shieldP.
- **Out of scope:** figures (the game draws the heroes), text, sound.
