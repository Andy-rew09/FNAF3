# FNAF 3 radar hook — findings from FiveNights3-94.mfa

Source: Ralph's NebulaFD decompile of the Steam exe,
`FiveNights3-94.mfa`, 124,215,323 bytes, header `MFU2`.
Inspected 2026-11-29 by plain-text string extraction only
(`inspect_mfa.py`, `pair_objects.py` in this folder). Nothing was run
or executed.

Original build path in the file:
`C:\Users\Scott\Desktop\sdk\tools\ContentBuilder\content\windows_content\FiveNightsatFreddys3.exe`
(same Scott build machine as FNAF 4).

## Method (same as FNAF 4, re-verified here)

- Object names are UTF-16LE, NOT ASCII. ASCII scan: `Springtrap` /
  `Phantom` / `cam` / `vent` = 0 real hits (only binary noise).
  UTF-16LE scan: `Springtrap` 2, `Phantom *` 5, `cam NN` / `vent NN`
  dozens, all clustered at offset ~123,650,000–124,215,323 — the
  frame / event section at the end of the file.
- The 4-byte field **12 bytes before each name is the Fusion object
  type**: 2 = Active/Sprite, 7 = Counter. Confirmed by the
  name-length byte just before each name (e.g. `0c 00 00 80` = 12 for
  `move counter`, `04 00 00 80` = 4 for `turn`, `02 00 00 80` = 2 for
  `AI`) and independently corroborated by the event block, where every
  name is followed by its Fusion type label (`Sprite` / `Counter` /
  `Text`) — same cross-check as FNAF 4.
- Every night-frame name has exactly **two copies**: the object
  definition (offsets 123,688,390–123,751,361) and the event-parameter
  copy (~123,895,000–123,907,500). The bridge pokes objects the game's
  own events read/write, not orphans.
- Full inventory: `mfa-inspection/object-name-movement-pairs.txt`
  (686 pairs across all frames); night-frame slice with types:
  `mfa-inspection/night-frame-objects-with-types.txt` (222 objects).

## Night-frame object inventory (offsets 123,688,390–123,751,361)

The night frame (222 objects). Frames around it: menu/custom-night
(~123,650,000–123,668,000, `custom night`, `star 1`–`4`, `6th night`,
cheat toggles), a second custom-night copy (~123,908,710+, `freddy AI`,
`bonie AI` [sic], `chica AI`, `foxy AI`, `doing custom`,
`all are 20`), minigame frames (~123,948,922+, `rat spawn`, `rat`,
`stage`, `take apart`, `arcade`), extras/jumpscare-viewer frame
(~124,185,000–124,215,086, `select`, `scream3`, `Springtrap`,
`Phantom *`, `goodend`, `beat6`, `cheats`–`cheats 5`).

### Springtrap's movement counters (all Counter, type 7)

These five counters ARE Springtrap's AI, and they match the
community-documented movement model exactly (FNAF: Coop Wiki,
"Springtrap" behavior):

| Counter | Offset | What it does (community model) |
|---|---|---|
| `AI` | 123733691 | AI level for the night (N1 0, N2 2, N3 3, N4 4, N5 5, N6 7) |
| `move counter` | 123733922 | Ticks up 1/s (1–2/s in aggressive). Move allowed when it exceeds `10 - AI + [1..15] - Total Turns` |
| `total turns` | 123734655 | +1 when he rolls "stay"; makes him faster. Reset to 0 on a successful move |
| `action selected` | 123734904 | The 1–4 roll: 1 stay, 2 back to previous cam, 3 forward to next cam, 4 enter a vent (if the cam has one) |
| `aggresive?` | 123734408 | Aggressive mode flag (misspelled in-game). Set by ventilation error, 10 s idle in office, or 4 AM; lowers the move target and allows vent rolls |
| `turn` | 123734173 | Second turn counter — role unproven (see "Zone variable" below) |

Supporting counters: `random` (123735607), `random 2` (123735846),
`pic random` (123736089), `scare cooldown` (123717871),
`time limit` (123708403), `got you` (123708162),
`hallucinating` (123721121), `viewing` (123720880, player view
state), `viewing little cam` (123708650), `viewing a screen`
(123708913), `load cam` (123746621, cam being loaded/displayed),
`hour` (123748942), `night number` (123748109),
`time of night` (123748416), `play counter` (123749855).

### Springtrap has NO object named "Springtrap" on the night frame

`Springtrap` occurs exactly twice in the whole .mfa, both at
124200792 / 124200960 — in the **extras/jumpscare-viewer frame's**
event block, next to `select` ×7, `Phantom Foxy/BB/Chica/Freddy/
Puppet`, `scream3`, `freddy3`, `goodend`, `beat6`. Those are the
jumpscare-viewer selector entries, not a night-frame object. There is
no `spring` / `trap` anywhere else in the file.

His night-frame representation is therefore one (or more) of these
sprites (all Sprite, type 2):

| Sprite | Offset | Likely role |
|---|---|---|
| `inwindow` | 123696589 | Springtrap at the office window — the office-phase sprite. The only animatronic-shaped sprite with no other owner. **Prime bridge handle for Springtrap's office position.** |
| `camera screen` | 123700417 | The camera feed display. On cams, Springtrap is drawn as part of the feed image (animation frame chosen by the game from his zone) — there is no separate per-cam Springtrap sprite object. |
| `monitor` | 123700196 | The monitor/tablet object. |
| `attack stage 1`–`4` | 123737898–123738603 | Springtrap's office approach stages (stage 1 → 4, then `GOT YOU`). |
| `GOT YOU` / `GOT YOU 2` | 123738838 / 123739059 | Jumpscare trigger sprites. |
| `nearby` / `nearby 2` | 123737482 / 123737688 | "Springtrap nearby" indicator sprites. |
| `00 anchor`, `00 anchor 2`, `00 anchor 4`, `00 anchor 5` | 123709172 / 123716136 / 123722561 / 123751026 | Position anchors. (There is NO `00 anchor 1` or `00 anchor 3`.) |
| `map` | 123723246 | The camera map object. |
| `hide` | 123694892 | Sprite (hide/retreat action?). |
| `lure` | 123695406 | Audio-lure sprite. `play voice 1`–`6` (Counters, 123716365–123717871) are the lure sounds. |
| `fwalk` | 123696812 | Movement #5 (path movement). `run past` (123694595, Movement #5) is the other #5 mover. |
| `office illusion` | 123709397 | Counter — office hallucination state. |
| `blackout` | 123709654 (Counter) / 123749645 (Sprite) | Two objects, same name, different types. `blackout 2` is a Counter (123709901). |

### THE ZONE VARIABLE — hunt result: not one counter, but a force-move pair

FNAF 4 never found a zone variable; FNAF 3 is better — but the zone
itself is still not a single provable counter. What string inspection
CAN prove:

| Counter | Offset | Evidence |
|---|---|---|
| `force move` | 123749177 | Counter, type 7 (both copies). The trigger flag. |
| `force to` | 123719696 | Counter, type 7 (both copies). The destination value. |

`force move` + `force to` are the game's own force-teleport pair —
the FNAF 3 equivalent of FNAF 4's `force Bonnie` / `force Chica`,
but parameterized: set `force to` = N (cam number) and
`force move` = 1 and the game's own events move Springtrap to cam N.
Because the move goes through the game's own event path (the same
path the 1–4 roll uses), his AI continues from the new room — this
is the RELOCATE mechanism Ralph asked for, not a position pin. The
exact value domain of `force to` (cam 1–10? 1–15 including vents?
0–14?) is **unproven from strings** — verify live: set `force to`
to a cam, set `force move` = 1, watch where he appears.

Zone-holder candidates that strings CANNOT decide between (needs a
live probe — read all of these while Springtrap sits on a known cam):
- `turn` (123734173) — could be his position index along the cam
  path, or a turn/opportunity counter. The model formula uses
  `total turns`, not `turn`, so `turn` is free to be the position.
- An alterable value (AV) on `inwindow` / `camera screen` — invisible
  to string inspection (same limitation as FNAF 4's AV5; there the
  solver's event dump named the slot — no FNAF 3 solver dump was
  found in this pass).
- Derived from which cam-feed animation `camera screen` is showing.

**Do NOT guess the zone counter from names alone.** The live probe
in the FNAF 3 port (`probe()` over every counter above + `force to`)
while Springtrap is on a known cam is the decider — same approach as
FNAF 4's probe run.

### Phantoms — counters + sprites + force-spawn flags

Each phantom has a state **Counter** (type 7), a **Sprite** (type 2),
and a `forced X` spawn flag (Counter, type 7). The `forced X`
counters are the game's own force-spawn triggers (community notes:
Mangle and Chica force-spawn at 5 AM, Puppet at 5 AM).

| Phantom | State counter | Sprite(s) | Force-spawn flag |
|---|---|---|---|
| Phantom Freddy | `golden freddy` @123695621 | `phantom head` @123698587, `shadow freddy` @123710134 | `forced Golden Freddy` @123718883 |
| Phantom Chica | `chica` @123696352 | `chica 2` @123699017 | `forced chica` @123718371 |
| Phantom Foxy | — (no `foxy` counter; `foxy` @123699809 is a Sprite) | `foxy` @123699809, `fscare` @123697259 | — (no `forced Foxy` object) |
| Phantom Mangle | `mangle` @123695874 | `mangle 2` @123697558 (Movement #5) | `forced Mangle` @123719150 |
| Phantom Puppet | `puppet` @123696113 | `puppet double` @123722328 | `forced Marionette` @123718622 |
| Phantom BB | `BB` @123736336 | `BB scare` @123699418, `BBpeek` @123702674, `bb double` @123751255 | `forced BB` @123718126 |
| **Phantom Bonnie** | **NONE** | **NONE** | **NONE** |

**Phantom Bonnie has zero night-frame presence** — no object, no
counter, no `forced` flag. `bonnie` occurs only outside the night
frame (minigame frames 123955885 / 123958400; later frames
123970567 / 124009862 / 124010328 / 124013082). Like Nightmare
Freddy in FNAF 4, he is event-only: his jumpscare is triggered purely
by event logic (probably tied to the office appearance / `shadow
freddy` / `phantom head` path). A Phantom Bonnie radar tile has no
live object to poke or track — route it as a no-op or through the
office-appearance objects, to be decided by a live probe. (The
custom-night frame DOES have `bonie AI` [sic] @123914191 — menu only.)

Other phantom/jumpscare sprites: `jumpscare` @123697813,
`jumpscare 2` @123698198, `big scare` @123704650,
`smallstatic` @123702893, `cupcake 1`–`4` @123703338–123704013 +
`cupcake small` @123709901 (hidden-cupcake easter egg),
`paperpal1` / `paperpal2` @123710592 / 123710367.

### Cameras — the map

FNAF 3's cameras are NOT named rooms (unlike FNAF 1/2). Per the
game's own layout (FNAF wiki / Fazbear's Fright): all ten are
hallways — `Hall (CAM 01)` … `Hall (CAM 10)` — plus 5 vent cameras,
15 cameras total. **No room-name strings exist anywhere in the .mfa**
(the names are baked into the camera images), so this map is from
the game's documented layout, not from the file — verify live by
viewing each cam in the port.

| Cam | .mfa object(s) | Room (documented layout) |
|---|---|---|
| Cam 01 | button `01` @123726173; label `CAM 01 text` @123731238 | Hall — the exit, right by the office. Springtrap here = closest to the office. The only cam NOT connected to a vent (with 03, 04, 06, 08). |
| Cam 02 | button `02` @123727178; label `cam 02 text` @123731467 | Hall — Bonnie suit at the end, 4 doorways. Monitor defaults to CAM 02 at night start. |
| Cam 03 | button `03` @123726508; label `cam 03 text` @123731696 | Hall. No vent. |
| Cam 04 | button `04` @123726843; NO text object | Hall — Foxy's head. Phantom Mangle appears here. No vent. |
| Cam 05 | button `05` @123727513; NO text object | Hall — arcade machines at the end. |
| Cam 06 | button `06` @123727848; NO text object | Hall — arcade room. No vent. |
| Cam 07 | button `07` @123728183; NO text object | Hall — arcade room. Phantom Chica appears here. |
| Cam 08 | button `08` @123728518; NO text object | Hall. Phantom Puppet appears here. No vent. |
| Cam 09 | button `09` @123728853; NO text object | Hall — dark hallway. |
| Cam 10 | button `10` @123729188; label `cam 10 text` @123733221 | Hall — the location's entrance/exit. |
| Vent cams | feeds `cam 11`–`cam 15` @123729523–123730895; segments `vent 11`–`vent 15` @123736792–123724281; labels `cam 12 text` @123743283, `cam 13 text` @123743512 | 5 vent camera views. Springtrap entering a vent (roll 4) emerges at CAM 01 if not sealed in time. |
| Office | (no cam — the player is here) | `mon in` (Counter @123747621) = monster in office; `you in` (Counter @123747382) = player in office. |

Notes: only Cam 01, 02, 03, 10, 12, 13 have `cam NN text` label
objects — Cam 04–09 and 11/14/15 have none (labels baked into
images or shared). `cam 11`–`15` and `vent 11`–`15` are two
different object sets for the same 5 vents (feeds vs. vent-map
segments). Vent controls: `seal vent button` @123722089,
`seal vent text` @123744169, `sealing progress` @123742813,
`what vent is closed` (Counter @123746864),
`going to seal` (Counter @123747129).

### Systems (audio / camera / ventilation)

Error sprites: `audio error` @123740885, `camera error` @123741118,
`ventilation error` @123741353, `ventilation error 2` @123742072.
Text sprites: `audio text` @123739284, `camera text` @123739511,
`ventilation text` @123739740, `reboot all text` @123739979,
`exit text` @123740216. `rebooting` (Counter @123742321),
`progress bar` @123742566, `audio message` @123741598,
`video message` @123741835. Ventilation error attracts Springtrap
and can trigger aggressive mode.

### Cheats (extras frame — built-in, NOT the radar hack)

Toggle sprites in the night frame: `fast nights on?` @123713093,
`ventproof on?` @123713330, `hyper on?` @123713563,
`no cams on?` @123713788 (all Sprite, type 2). Extras menu:
`cheats`–`cheats 5` @124187837–124188725, `option 1` / `option 2`
(Counters), `reset` (Counter), `extras game?` (Counter),
`create scare` (Sprite), `hide buttons` (Counter).
**No `radar` string exists anywhere in the .mfa** — the built-in
Radar cheat (reported in the community after beating Night 6: a red
dot on the map showing Springtrap) is not named "Radar" in the game
data; which cheat toggle / counter drives it is unproven. Open lead:
if the built-in radar's flag can be found live, it would hand us
Springtrap's position for the tracker for free.

## What is still unknown

1. **The zone counter** — `turn` vs. an AV vs. derived-from-feed.
   Decider: live probe in the FNAF 3 port reading `turn`,
   `move counter`, `total turns`, `action selected`, `force to`,
   `viewing`, `load cam` while Springtrap is on a known cam.
2. **`force to` value domain** — cam 1–10? 1–15 (vents included)?
   0-based? Verify live: set `force to` = N, `force move` = 1,
   watch where he appears. Also verify `force move` is consumed /
   cleared by the game (like FNAF 4's `force turn`) or stays latched.
3. **Phantom Bonnie's trigger** — no object at all; find what event
   fires him (live probe: watch office-appearance objects when he
   jumpscares).
4. **Built-in Radar cheat flag** — no `radar` string; find which
   object/counter the cheats menu toggles for it.
5. **Cam 04–09 / 11 / 14 / 15 labels** — no text objects; room
   identity comes from the live feed, not the file.
6. **Vent entry/exit mapping** — which vent (11–15) connects to
   which cam, and which `force to` value (if any) addresses a vent.
   Community model says a vent entry emerges at CAM 01.
7. **Phantom Foxy's counter** — `foxy` is a Sprite only, with no
   state counter and no `forced Foxy` flag, unlike the other five
   phantoms. His trigger may ride on `fscare` / `got you` / events.

## Next steps (for the bridge)

1. Port check: FNAF 3's `src/Runtime.js` (same Fusion HTML5 exporter
   family as FNAF 4's Build 291.2?) — re-verify the field paths
   (`app.G.H`, `Oc.nk().Qv`, `u`/`o`, `S.Sa[N]`, counter `pa`) against
   the FNAF 3 port's own runtime before writing the bridge.
2. Live probe: run a FNAF 3 `probe()` on a night frame listing every
   counter above with live values + `inwindow` / `camera screen` /
   anchor positions; correlate with the cam Springtrap is visibly on.
3. Relocate test: set `force to` = 5, `force move` = 1; confirm he
   appears on Cam 05 and his AI then continues from there (move
   counter keeps ticking, next roll moves him onward) — the RELOCATE
   proof. If `force to` works, the same mechanism replaces FNAF 4's
   position pin.
4. Phantom tiles: wire `forced X` = 1 to force-spawn each phantom;
   Phantom Bonnie stays a no-op until (3) finds his trigger.
