# FNAF 3 radar — play-test

## Setup (local)
Serve the repo clone on http://localhost:8000:
```
cd C:\Users\andre\Documents\GitHub\FNAF3
py -m http.server 8000
```
Open http://localhost:8000, start a night, open the console (F12).

## 1. Probe — run first, paste the whole report back
```
__fnaf3RadarBridge.probe()
```
Expect `ok: true`, `frameObjects` in the hundreds, `missing: []` for
`force move`, `force to`, `AI`, `move counter`, `turn`, `load cam`,
`inwindow`, `camera screen`. The report also shows every phantom
state counter / `forced X` flag and the live values of `turn`,
`move counter`, `load cam` — note which cam Springtrap is visibly on
when you run it (that decides the zone-counter question).

## 2. Relocate test — the big one
```
__fnaf3RadarBridge.move('springtrap', 'cam-05')
```
Then watch the monitor: Springtrap should appear on Cam 05, and his
AI should keep going from there (he wanders off on his own next roll
— no pin, no stuck sprite). Also try `cam-01` (closest to the office)
and a vent, e.g. `vent-12` (vent domain is unproven — report what
happens).

## 3. Phantom test
Drag a Phantom tile to any spot (phantoms spawn in the office, so the
destination doesn't matter — the drop sets its `forced X` flag):
```
__fnaf3RadarBridge.move('mangle', 'office')
```
Phantom Bonnie has no night-frame object — his tile is a no-op for now.

## 4. Tracker
Each tile shows a live label (Springtrap: cam being viewed + AI/move/
turn counters; phantoms: Idle/Active). Drag test: hold a tile, drag to
a cam, release — spots are full-width rows now, and if a drag ever
misses, click the tile to arm it, then click the cam.

## What to report back
- probe() report (whole thing)
- relocate: did he show up on the dragged cam? did the AI continue?
- `force to` domain: do vents (11-15) work? does Office work?
- anything in `missing[]`
