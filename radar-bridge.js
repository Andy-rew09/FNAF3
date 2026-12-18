// radar-bridge.js — FNAF 3 radar: direct runtime poke (v1.19)
// STATUS 2026-12-18: v1.19 ASYNC FAST RELAY: v1.18's synchronous
// step-relay worked but slowly (Ralph play-test: 'he moves there but
// it's not instant, just a strong suggestion') — the event program
// only processes `force move` once per game tick, so a tight JS loop
// lands ~1 step and natural AI rolls interfere between steps. Now
// drag starts a 50ms interval that re-asserts `action selected`
// toward the target and pulses `force move` every tick until
// `mon in` == target (timeout 5s/40 pulses; new drag cancels).
// v1.18 STEP-RELAY (Kimi design): preset roll direction + pulse
// `force move`, game's own move event steps him room by room
// (relocate, not lure/pin).
// v1.17. OFFICE DETECTION: Ralph saw Springtrap
// outside the office window while the tracker said "unviewed" (turn 0,
// load cam 0) — the tracker had no office state. Now the office
// sprites are checked FIRST: if `inwindow` or any attack/nearby sprite
// is shown (ta=true), Springtrap is AT THE OFFICE and the label goes
// there. Otherwise `mon in` (1-15 = his real room; 0 = office), then
// load cam, else unviewed. v1.17: INFINITE LURES PIN=7 (5 was below threshold). v1.16: INFINITE LURES PIN=5 (99 overflowed). v1.15: TRACK-ONLY (drag just views the cam; no lure/force). v1.14: drag FORCE via `D` + `force move`
// (Night 2 proof: D=5 + force move=1 sent him to Cam 5; `D` is his
// destination, `force to` does not exist in the export). v1.11: live
// radar follows `mon in` (Night 2 proof: 0 at office, 8 on Cam 8;
// `turn` is NOT his room). v1.10: office detection. v1.9: live radar
// follows `turn`. v1.8: Play Audio recharge (PLAY_READY_AT = 5). v1.7:
// force Play Audio visible. v1.6: big buttons + text via Aa.Nd. v1.5:
// cam labels via Aa.Nd.
// v1.7 forced Play Audio visible on the camera map unconditionally,
// so it stayed up while the audio was recharging (Ralph: "doesnt go
// away once its recharging"). The game tracks the recharge with the
// `play counter` Counter: it counts UP over time and RESETS to ~0 when
// audio is played (observed 4 -> 5, then 7, then 1 after a press).
// Audio was playable at counter 7, so the ready threshold is <= 7;
// PLAY_READY_AT = 5 (tune if the button comes back too early/late).
// Now: on the camera map the button shows only when the counter is at
// or above the threshold (ready), and hides while it is below it
// (recharging). v1.7: force Play Audio visible (ta=false port bug).
// v1.6: big buttons + text via Aa.Nd. v1.5: cam labels via Aa.Nd + pin.
// Play Audio button + text are ta=false (hidden by the game) on the
// camera map, where they should be visible — Ralph sees only "a couple
// dots" and the button flashes up for a second when pressed, then
// vanishes (the game re-hides it). Its picture is FINE (img 426 is
// 98% solid, 7888/8004 px; play text img 366 has content) — the game
// is hiding the objects, not failing to load them. Fix: force the
// right pair visible for the map that's showing (room labels ta=true
// = camera map, vent labels ta=true = vent map), so Play Audio never
// leaks onto the vent map and Seal Vent never leaks onto the camera
// map. Re-applied every 500 ms. v1.6: big buttons + text via Aa.Nd.
// v1.5: cam labels via Aa.Nd + pin. v1.4: createObject/ensureForceTo.
// big monitor buttons — Play Audio ("play noise") and the vent-map
// toggle ("vent cam button"). Same disease as the cam labels: their
// text labels (play text / toggle text) sit left of big solid buttons
// (img 426, 116x69) and are drawn UNDER them, so the text doesn't
// show / looks shifted; the vent toggle itself wasn't showing either.
// Fix is the same: bring the buttons AND their text to the front of
// their draw-list container (runtime's own Aa.Nd) and pin the text at
// its designed offset from its button. Seal Vent text is included
// proactively (game hides it by state until a vent cam is viewed —
// when it does show, it will now be on top). Re-applied every 500 ms.
// v1.5: cam labels via Aa.Nd + pin (button -23, -14). v1.4:
// createObject/ensureForceTo (force to created on demand).
// the room cam-number labels (CAM 01 text, cam 02 text, ... and the
// gibberish-named ones asdg/fdg/rteyer/fdg 2/asdfg/fdhg/dfgh/sdh/fdhg
// — those ARE the labels for cams 04-09, 11, 14, 15, positioned
// exactly 23 left / 14 up from their buttons) are drawn UNDER their
// room buttons (solid 60x40 boxes, img 81), so 02/03/04/08/09/10
// read as blank grey boxes. The labels exist, are shown (ta=true),
// and their pictures have content (~200 visible px each) — they're
// just buried. Hiding the map / camera screen / monitor / a button
// one at a time proved the BUTTON is what covers them (hiding button
// 02 made CAM 02 appear). Fix: move each room label to the END of its
// draw-list container with the runtime's own Aa.Nd (move child to
// index) — that only touches the DRAW list, not the object registry
// (H/Tb/linked list), so it can't break the game's lookups — and pin
// it at its designed spot (23 left, 14 up from its button).
// Re-applied every 500 ms because the game re-asserts the original
// order/positions when the monitor is toggled (a one-off console move
// "shifts back BEHIND the boxes" after a couple of runs). Vent labels
// (11-15) already draw on top of their vent buttons, so they're left
// alone. v1.4: createObject/ensureForceTo (force to created on demand).
// not pin — FNAF 4's pin (re-asserting position every 100 ms) froze the
// AI, and Ralph's spec for FNAF 3 is: drag to a room, the animatronic
// moves there AND its AI continues from the new room. The .mfa gives us
// the game's own mechanism for that (see HOOK3.md):
//   - `force to` (Counter) + `force move` (Counter): the game's own
//     parameterized force-teleport. Set `force to` = N (cam number),
//     `force move` = 1, and the game's own events move Springtrap to
//     cam N through the same path its 1-4 AI roll uses — so the AI
//     continues from the new room. No position pin needed.
//   - Phantoms: each has a `forced X` Counter (forced Golden Freddy /
//     forced chica / forced Mangle / forced Marionette / forced BB).
//     Set it = 1 to force-spawn that phantom (the game force-spawns
//     Mangle/Chica/Puppet at 5 AM through these same flags).
//   - Phantom Bonnie has NO night-frame object/counter/flag (like
//     Nightmare Freddy in FNAF 4) — his tile is a no-op until a live
//     probe finds his trigger.
//
// FIELD PATHS — verified by static analysis of THIS port's own
// src/Runtime.js (325,125 B, Clickteam Fusion HTML5 Exporter
// Build 291.2), same exporter family as FNAF 4 but a different
// minified build, so the short names differ. Proof points:
//   - Live objects: the current frame is `app.G` (app.G = new h(this)
//     on frame load); its object list is `G.H` (array, nulls possible;
//     `G.xb` = live count). Creation fills `H[m] = k`.
//   - App: `new Runtime()` does NOT hold the app — `Wd(a,b)` does
//     `ma.Qc = new l(a,c,b)` where `ma` is the Runtime instance, so
//     the app is `__fnaf3Runtime.Qc` (FNAF 4's equivalent is `Pc` —
//     v1.0 used `rt.Pc` and that is why probe() failed with
//     'no-frame' even in a night: on the Runtime, `Pc` is undefined;
//     `Pc` is a property of the APP, the object controller, see
//     below). The frame is `Qc.G`, names are at `Qc.Pc.qk(Ue).Pv`
//     (see below). Fall back to rt itself so stubbed harnesses keep
//     working.
//   - Names: `Cf` is the OI index ONLY on the frame's object
//     DESCRIPTOR (`ya.load: this.Cf = a.s()`), NOT on live
//     instances — v1.0-v1.2 used `obj.Cf` and probe() found nothing
//     (2026-11-29: ok:true, 200 live, found:{}). Live instances
//     carry `Ue` (OI index), stamped by the frame at registration
//     (`ru(): k.Ue = b`, FNAF 4's parallel is `k.Se = b`; the base
//     class F inits `this.Ue = 0`). The name is
//     `app.Pc.qk(obj.Ue).Pv` — `app.Pc` is the object controller
//     (FNAF 4's `app.Oc`), `qk` is its index->definition lookup
//     (FNAF 4's `nk`), and `Pv` is the editor name string, set from
//     chunk 17477 (`this.wc[b].Pv = a.Mb()`, FNAF 4's `Qv`/`Lb()`).
//     v1.3: objectName() reads `obj.Ue` first, falls back to the
//     sprite's own `obj.ae.Pv` (`fa` stores its definition as `ae`),
//     then to `qk(obj.Cf)` for descriptor-shaped objects.
//   - Position: `obj.u` = X, `obj.o` = Y (expression evaluators
//     `Vc` reads `b.u`, `Uc` reads `b.o`). Dirty flags `obj.b.L` /
//     `obj.b.Pa`; moved-flag `obj.A.P` (64 hits, same as FNAF 4).
//   - Alterable values: `obj.S` holds them; values live in
//     `obj.S.Ta[N]` (FNAF 4's `S.Sa`; evaluators `Jc`/`Ec` read
//     `b.S.Ta` / `b.S.Cq(slot)`, strings `b.S.gA(slot)`).
//     v1 does not write AVs — the relocate path is counters only.
//   - Counters (`force to`, `force move`, `forced X`, `AI`, ...):
//     value is `obj.oa` (FNAF 4's `pa`). Proven by the counter
//     expression (`Tc` evaluates `b.oa`) and the save/load code
//     (`a.oa = f.value, a.nb = f.nb, a.Lc = f.Lc`). Min `obj.nb`,
//     max `obj.Lc` (FNAF 4's `Kc`). The game's own setter also calls
//     `fb()` on change — setCounter() calls it when present, so the
//     write is byte-equivalent to the game's own Set-Counter action.
// What is STILL untested (needs a live play-test): that `G.H` holds
// these names on the night frame, the value domain of `force to`
// (cam 1-10? 1-15 with vents? 0-based?), whether `force move` is
// consumed/cleared by the game, and which counter (if any) holds
// Springtrap's current cam (`turn` is the prime candidate). Run
// `__fnaf3RadarBridge.probe()` in the console on a night and paste
// the report. Then drag Springtrap to a cam.
//
// Setup (index.html): the Runtime instance must be kept:
//   window.__fnaf3Runtime = new Runtime("MMFCanvas", runtimecanvas);
// and this file loaded after Runtime.js. radar.js fires the
// `fnaf3-radar-move` CustomEvent on drop; this file listens for it.
//
// Play-test: open the port, reach a night, open the console and run:
//   __fnaf3RadarBridge.probe()
// Paste the report back. Then drag Springtrap to Cam 05.
(function () {
    'use strict';

    // Springtrap's AI counters (all Counter, type 7 — HOOK3.md).
    var COUNTERS = {
        'force move': 'force move', 'force to': 'force to',
        'AI': 'AI', 'move counter': 'move counter',
        'total turns': 'total turns', 'action selected': 'action selected',
        'aggresive?': 'aggresive?', 'turn': 'turn',
        'load cam': 'load cam', 'viewing': 'viewing',
        'hour': 'hour', 'night number': 'night number',
        'mon in': 'mon in', 'you in': 'you in',
        'scare cooldown': 'scare cooldown', 'hallucinating': 'hallucinating',
        'viewing little cam': 'viewing little cam',
        'viewing a screen': 'viewing a screen',
        // Phantom state counters.
        'golden freddy': 'golden freddy', 'chica': 'chica',
        'mangle': 'mangle', 'puppet': 'puppet', 'BB': 'BB',
        // Phantom force-spawn flags.
        'forced Golden Freddy': 'forced Golden Freddy',
        'forced chica': 'forced chica',
        'forced Mangle': 'forced Mangle',
        'forced Marionette': 'forced Marionette',
        'forced BB': 'forced BB'
    };

    // Sprites worth probing (positions / office state).
    var SPRITES = [
        'inwindow', 'camera screen', 'monitor', 'map',
        'attack stage 1', 'attack stage 2', 'attack stage 3', 'attack stage 4',
        'GOT YOU', 'GOT YOU 2', 'nearby', 'nearby 2',
        '00 anchor', '00 anchor 2', '00 anchor 4', '00 anchor 5',
        'lure', 'hide', 'fwalk', 'run past',
        'phantom head', 'shadow freddy', 'chica 2', 'foxy', 'fscare',
        'mangle 2', 'puppet double', 'BB scare', 'BBpeek', 'bb double'
    ];

    // Phantom short key -> { state counter, force-spawn flag }.
    // Dragging a phantom tile anywhere force-spawns it (phantoms appear
    // in the office, not on cams). Phantom Bonnie: no object at all.
    var PHANTOMS = {
        freddy:  { state: 'golden freddy', flag: 'forced Golden Freddy' },
        chica:   { state: 'chica', flag: 'forced chica' },
        foxy:    { state: null, flag: null },   // sprite only, no counter/flag
        mangle:  { state: 'mangle', flag: 'forced Mangle' },
        puppet:  { state: 'puppet', flag: 'forced Marionette' },
        bb:      { state: 'BB', flag: 'forced BB' },
        bonnie:  { state: null, flag: null }    // no night-frame presence
    };

    // radar.js fires drops with display names ('Springtrap',
    // 'Phantom Freddy', ...); the bridge uses short keys.
    var NAME_ALIASES = {
        'springtrap': 'springtrap',
        'phantom freddy': 'freddy', 'phantom chica': 'chica',
        'phantom foxy': 'foxy', 'phantom mangle': 'mangle',
        'phantom puppet': 'puppet', 'phantom bb': 'bb',
        'phantom balloon boy': 'bb', 'phantom bonnie': 'bonnie',
        'freddy': 'freddy', 'chica': 'chica', 'foxy': 'foxy',
        'mangle': 'mangle', 'puppet': 'puppet', 'bb': 'bb',
        'bonnie': 'bonnie'
    };
    function normalizeName(name) {
        var n = (name || '').toLowerCase().replace(/\s+/g, ' ').trim();
        return NAME_ALIASES[n] || n;
    }

    function log() {
        var args = ['[radar-bridge]'].concat(Array.prototype.slice.call(arguments));
        if (window.console && console.log) console.log.apply(console, args);
    }

    function runtime() { return window.__fnaf3Runtime || null; }
    // The app is NOT the Runtime instance — it is rt.Qc
    // (Wd(): ma.Qc = new l(...), ma === the Runtime instance).
    // v1.0 used rt.Pc — wrong: Pc is the APP's object controller,
    // not the Runtime's app holder. That is why probe() said
    // 'no-frame' even on a running night.
    // The frame is app.G, names are app.Pc.qk(Cf).Pv.
    function app() {
        var rt = runtime();
        return rt ? (rt.Qc || rt) : null;
    }
    function frame() {
        var a = app();
        return a && a.G ? a.G : null;
    }

    // Editor name of a live object: app.Pc.qk(obj.Ue).Pv (see header).
    // Sprites also carry their definition as obj.ae (fa stores it),
    // so obj.ae.Pv is a fallback; qk(obj.Cf) is a last resort for
    // descriptor-shaped objects. Falls back to null (never throws).
    function objectName(rt, obj) {
        try {
            if (obj.ae && typeof obj.ae.Pv === 'string') return obj.ae.Pv;
            var a = app();
            if (!a || !a.Pc || typeof a.Pc.qk !== 'function') return null;
            if (typeof obj.Ue === 'number') {
                var def = a.Pc.qk(obj.Ue);
                if (def && typeof def.Pv === 'string') return def.Pv;
            }
            if (typeof obj.Cf === 'number') {
                var def2 = a.Pc.qk(obj.Cf);
                return def2 && typeof def2.Pv === 'string' ? def2.Pv : null;
            }
            return null;
        } catch (e) { return null; }
    }

    function liveObjects() {
        var rt = runtime(), fr = frame();
        var map = {};
        if (!fr || !fr.H) return map;
        for (var i = 0; i < fr.H.length; i++) {
            var o = fr.H[i];
            if (!o) continue;
            var name = objectName(rt, o);
            if (name) (map[name] = map[name] || []).push(o);
        }
        return map;
    }

    function liveRecord(name) {
        var map = liveObjects();
        var list = map[name];
        if (!list || !list.length) { log('not found in current frame: ' + name); return null; }
        if (list.length > 1) log('note: ' + list.length + ' live objects named ' + name + ' — using the first');
        return list[0];
    }

    // --- probe ---------------------------------------------------------------
    function probe() {
        var rt = runtime();
        if (!rt) {
            log('PROBE FAILED: window.__fnaf3Runtime is not set. ' +
                'index.html must store the instance (see header comment).');
            return { ok: false, reason: 'no-runtime' };
        }
        var fr = frame();
        if (!fr || !fr.H) {
            log('PROBE FAILED: no current frame (app.G.H missing). ' +
                'Start a night first, then run probe() again.');
            return { ok: false, reason: 'no-frame' };
        }
        var names = Object.keys(COUNTERS).concat(SPRITES);
        var map = liveObjects();
        var report = {
            ok: true, version: 'v1.14-2026-11-29',
            frameObjects: fr.H.length, liveCount: fr.xb,
            found: {}, missing: []
        };
        names.forEach(function (name) {
            var list = map[name];
            if (!list || !list.length) { report.missing.push(name); return; }
            var o = list[0];
            var info = {
                count: list.length, Ue: o.Ue, type: o.Da,
                x: o.u, y: o.o,
                hasAV: !!(o.S && o.S.Ta),
                avLength: o.S && o.S.Ta ? o.S.Ta.length : null,
                counter: typeof o.oa === 'number' ? { oa: o.oa, min: o.nb, max: o.Lc } : null,
                hasMovement: !!o.b
            };
            report.found[name] = info;
        });
        log('PROBE REPORT (copy this): ' + JSON.stringify(report, null, 1));
        return report;
    }

    // --- live writes ---------------------------------------------------------
    // A "counter" object's value is its .oa field (see header). Direct
    // write mirrors the game's own save/load restore; calling fb() (when
    // present) mirrors the game's own setter, which fires fb() on change.
    function setCounter(name, value) {
        var rec = liveRecord(name);
        if (!rec) return false;
        if (typeof rec.oa !== 'number') {
            log('no .oa counter field on ' + name);
            return false;
        }
        rec.oa = value;
        if (rec.b) { rec.b.L = true; }
        try { if (typeof rec.fb === 'function') rec.fb(); } catch (e) { /* best-effort */ }
        log('set counter: ' + name + ' .oa = ' + value +
            (typeof rec.Lc === 'number' ? ' (min ' + rec.nb + ', max ' + rec.Lc + ')' : ''));
        return true;
    }

    function getCounter(name) {
        var rec = liveRecord(name);
        if (!rec || typeof rec.oa !== 'number') return null;
        return rec.oa;
    }

    function setPosition(name, x, y) {
        var rec = liveRecord(name);
        if (!rec) return false;
        if (typeof rec.u !== 'number' || typeof rec.o !== 'number') {
            log('position fields not numeric .u/.o on ' + name);
            return false;
        }
        rec.u = x; rec.o = y;
        if (rec.b) { rec.b.L = true; rec.b.Pa = true; }
        if (rec.A) rec.A.P = true;
        log('set position: ' + name + ' -> (' + x + ', ' + y + ') via .u/.o');
        return true;
    }

    // --- cam label fix (v1.5) ------------------------------------------------
    // Room cam-number labels, [label name, button name]. The gibberish
    // names are the real labels for those cams (proven live: each sits
    // exactly 23 left / 14 up from its button, and its picture id is in
    // the same sequence as the named labels, 83-92 for rooms 01-10).
    var CAM_LABELS = [
        ['CAM 01 text', '01'], ['cam 02 text', '02'], ['cam 03 text', '03'],
        ['asdg', '04'], ['fdg', '05'], ['rteyer', '06'],
        ['fdg 2', '07'], ['asdfg', '08'], ['fdgh', '09'],
        ['cam 10 text', '10']
    ];
    // The two big monitor buttons (v1.6): Play Audio ("play noise")
    // and the vent-map toggle ("vent cam button"). Their text labels
    // sit left of the big solid buttons (img 426, 116x69) and are
    // drawn under them, same as the cam labels. [text, button, dx, dy]
    // from the live positions (play text 1461,555 vs button 1507,578;
    // toggle text 1458,635 vs button 1508,659; seal vent text 1812,815
    // vs button 1860,838). Seal Vent is ta=false by game state until
    // a vent cam is viewed — included so it is on top when it shows.
    var UI_TEXT = [
        ['play text', 'play button', -46, -23],
        ['toggle text', 'toggle button', -50, -24],
        ['seal vent text', 'seal vent button', -48, -23]
    ];
    // The big buttons themselves: bring to front too (no position pin
    // — their spots belong to the game). Processed BEFORE their text
    // so the text ends up on top of the button.
    var UI_BUTTONS = ['play button', 'toggle button', 'seal vent button'];
    // Which draw-list container actually holds this object? Sprites are
    // added to their layer's Qa (Kt: this.wa.Qa.ge(this)); zl() can move
    // one to Kb instead, and ka caches the current container. Check
    // whichever list really contains the object — never guess.
    function labelContainer(label) {
        var cands = [];
        if (label.ka) cands.push(label.ka);
        if (label.wa) {
            if (label.wa.Qa) cands.push(label.wa.Qa);
            if (label.wa.Kb) cands.push(label.wa.Kb);
        }
        for (var i = 0; i < cands.length; i++) {
            var c = cands[i];
            if (c && c.children && c.children.indexOf(label) !== -1) return c;
        }
        return null;
    }
    // Draw every room cam label ABOVE its button and pin it at its
    // designed spot (23 left, 14 up from the button). Safe: Nd only
    // reorders the DRAW list (children array); it never touches the
    // object registry (H/Tb/OI linked list). No-op when nothing needs
    // moving, so it is cheap to run on the tracker tick.
    // v1.6: also covers the two big buttons + their text (see UI_TEXT /
    // UI_BUTTONS above) — buttons first so their text ends up on top.
    function bringToFront(obj) {
        var cont = labelContainer(obj);
        if (!cont || typeof cont.Nd !== 'function') return;
        var idx = cont.children.indexOf(obj);
        if (idx !== -1 && idx !== cont.children.length - 1) {
            cont.Nd(obj, cont.children.length);
        }
    }
    // --- monitor button visibility (v1.7, recharge-aware in v1.8) --------
    // The Play Audio button + text are ta=false (hidden by the game) on
    // the camera map, where they should be visible — Ralph sees only "a
    // couple dots" and the button flashes up for a second when pressed,
    // then vanishes (the game re-hides it). Its picture is FINE (img 426
    // is 98% solid; play text img 366 has content) — the game is hiding
    // the objects, not failing to load them. v1.8: the button must still
    // hide while the audio is recharging. The game tracks the recharge
    // with the `play counter` Counter (counts up, resets to ~0 on play;
    // audio was playable at 7, so the ready threshold is <= 7).
    // PLAY_READY_AT = 5: show the button only when the counter is at
    // or above it (ready); hide it while below it (recharging). Tune
    // this number if the button comes back too early or too late.
    // Map detection: room labels ta=true = camera map, vent labels
    // ta=true = vent map. Only forces the pair for the active map, so
    // Play Audio never leaks onto the vent map (and Seal Vent never
    // leaks onto the camera map). When neither map is up (monitor
    // closed), forces nothing.
    var PLAY_READY_AT = 7;
    function fixMonitorButtons() {
        var map = liveObjects();
        var roomLabel = map['CAM 01 text'] && map['CAM 01 text'][0];
        var ventLabel = map['cam 12 text'] && map['cam 12 text'][0];
        var onCamMap = !!(roomLabel && roomLabel.ta);
        var onVentMap = !!(ventLabel && ventLabel.ta);
        if (onCamMap) {
            var pc = map['play counter'] && map['play counter'][0];
            var ready = !pc || (typeof pc.oa === 'number' && pc.oa >= PLAY_READY_AT);
            ['play button', 'play text'].forEach(function (name) {
                var o = map[name] && map[name][0];
                if (!o) return;
                if (ready) { if (!o.ta) o.ta = true; bringToFront(o); }
                else if (o.ta) { o.ta = false; }
            });
        }
        if (onVentMap) {
            ['seal vent button', 'seal vent text'].forEach(function (name) {
                var o = map[name] && map[name][0];
                if (o) { if (!o.ta) o.ta = true; bringToFront(o); }
            });
        }
    }

    function fixCamLabels() {
        var map = liveObjects();
        CAM_LABELS.forEach(function (pair) {
            var label = map[pair[0]] && map[pair[0]][0];
            if (!label) return;
            var btn = map[pair[1]] && map[pair[1]][0];
            if (btn && typeof btn.u === 'number' && typeof btn.o === 'number') {
                var tx = btn.u - 23, ty = btn.o - 14;
                if (label.u !== tx || label.o !== ty) {
                    label.u = tx; label.o = ty;
                    if (label.b) { label.b.L = true; label.b.Pa = true; }
                }
            }
            bringToFront(label);
        });
        UI_BUTTONS.forEach(function (name) {
            var b = map[name] && map[name][0];
            if (b) bringToFront(b);
        });
        UI_TEXT.forEach(function (spec) {
            var label = map[spec[0]] && map[spec[0]][0];
            if (!label) return;
            var btn = map[spec[1]] && map[spec[1]][0];
            if (btn && typeof btn.u === 'number' && typeof btn.o === 'number') {
                var tx = btn.u + spec[2], ty = btn.o + spec[3];
                if (label.u !== tx || label.o !== ty) {
                    label.u = tx; label.o = ty;
                    if (label.b) { label.b.L = true; label.b.Pa = true; }
                }
            }
            bringToFront(label);
        });
    }

    // Destination id -> `D` value (Springtrap's destination cam). Cam 01-10 are the room cams;
    // vent cams 11-15 are PROVISIONAL (force-to domain unproven — the
    // live test decides whether vents take 11-15, 0-based, or are
    // unreachable this way). Office is provisional too: Cam 01 is the
    // hall right by the office, so force-to-1 is the closest the game
    // gets to "send him to the office" until the probe says otherwise.
    function forceToValue(destination) {
        var m = /^cam-(\d+)$/.exec(destination || '');
        if (m) return parseInt(m[1], 10);
        m = /^vent-(\d+)$/.exec(destination || '');
        if (m) return parseInt(m[1], 10);
        if (destination === 'office') return 1;
        return null;
    }

    // --- live tracker --------------------------------------------------------
    // Springtrap's exact cam while unviewed is the open question (the
    // `turn` counter is the prime candidate — the probe decides). What
    // v1 CAN show honestly: the cam being viewed (`load cam`), his AI
    // counters, and each phantom's state counter. Phantom Bonnie: no
    // object, so "no object" until his trigger is found live.
    var TRACK_LABELS = { unviewed: 'Unviewed', noobject: 'No object' };

    function getLocations() {
        var out = {};
        var map = liveObjects();
        // Springtrap — LIVE RADAR (v1.14: `mon in` is his real room).
        // Night 2 proof (Ralph, 2026-11-29 ~18:20 EST): `mon in` = 0
        // while he was at the office window, and `mon in` = 8 while
        // he was visibly on Cam 8. `turn` stayed 0 in both — it is
        // NOT his room (setting turn=8 earlier also did not move him).
        // `move counter` / `you in` just tick up (timers). So `mon in`
        // is the room: 0 = office, 1-15 = that cam. It is READ-ONLY
        // for tracking — setting `mon in`=5 did NOT move him to Cam 5,
        // so drag-to-relocate is still blocked; the game writes it,
        // we only read it. Office-approach sprites are still checked
        // FIRST (he is AT THE OFFICE when inwindow/attack is shown),
        // then `mon in`, then load cam (viewed cam), else unviewed.
        // Detail shows `mon in` + turn + view for live comparison.
        var loadCam = map['load cam'] && map['load cam'][0];
        var lc = (loadCam && typeof loadCam.oa === 'number') ? loadCam.oa : null;
        var ai = map['AI'] && map['AI'][0];
        var mc = map['move counter'] && map['move counter'][0];
        var turn = map['turn'] && map['turn'][0];
        var tv = (turn && typeof turn.oa === 'number') ? turn.oa : null;
        var monIn = map['mon in'] && map['mon in'][0];
        var mv = (monIn && typeof monIn.oa === 'number') ? monIn.oa : null;
        var detail = [];
        if (ai && typeof ai.oa === 'number') detail.push('AI ' + ai.oa);
        if (mc && typeof mc.oa === 'number') detail.push('move ' + mc.oa);
        if (mv !== null) detail.push('mon in ' + mv);
        if (tv !== null) detail.push('turn ' + tv);
        if (lc !== null) detail.push('view ' + lc);
        var atOffice = false;
        ['inwindow', 'attack stage 1', 'attack stage 2', 'attack stage 3', 'attack stage 4', 'GOT YOU', 'GOT YOU 2', 'nearby', 'nearby 2'].forEach(function (name) {
            var o = map[name] && map[name][0];
            if (o && o.ta) atOffice = true;
        });
        var cam = null;
        if (atOffice || mv === 0) {
            out.springtrap = {
                location: 'office',
                label: 'Office — at the window!',
                detail: detail.length ? detail.join(' · ') : null
            };
        } else {
            if (mv !== null && mv >= 1 && mv <= 15) cam = mv;
            else if (lc !== null && lc >= 1 && lc <= 15) cam = lc;
            out.springtrap = {
                location: cam ? ('cam-' + (cam < 10 ? '0' + cam : cam)) : 'unviewed',
                label: cam ? ('Cam ' + (cam < 10 ? '0' + cam : cam)) : TRACK_LABELS.unviewed,
                detail: detail.length ? detail.join(' · ') : null
            };
        }
        // Phantoms.
        Object.keys(PHANTOMS).forEach(function (key) {
            var spec = PHANTOMS[key];
            if (!spec.state) {
                out[key] = { location: 'noobject', label: TRACK_LABELS.noobject, detail: null };
                return;
            }
            var c = map[spec.state] && map[spec.state][0];
            var val = (c && typeof c.oa === 'number') ? c.oa : null;
            out[key] = {
                location: val ? 'active' : 'idle',
                label: val ? ('Active (' + val + ')') : 'Idle',
                detail: null
            };
        });
        return out;
    }

    function broadcastLocations() {
        if (typeof window.dispatchEvent !== 'function' || typeof CustomEvent !== 'function') return;
        try {
            window.dispatchEvent(new CustomEvent('fnaf3-radar-locations', { detail: getLocations() }));
        } catch (e) { /* tracker is best-effort */ }
    }

    // Tracker tick only (no pins — relocate goes through the game's own
    // force-teleport, so nothing needs re-asserting). Guarded so stubbed
    // harnesses without setInterval keep working.
    // v1.5: the cam-label fix rides the same tick — the game re-asserts
    // the original draw order/positions when the monitor is toggled, so
    // fixCamLabels() re-applies (it no-ops when nothing needs moving).
    if (typeof window.setInterval === 'function') {
        window.setInterval(broadcastLocations, 500);
        window.setInterval(fixCamLabels, 500);
        window.setInterval(fixMonitorButtons, 500);
        window.setInterval(tickInfiniteLures, 500);
    }

    // --- the move ------------------------------------------------------------
    // springtrap: set `force to` = cam, then `force move` = 1. The
    // game's own events do the move, so his AI continues from the new
    // room — RELOCATE, not pin.
    // phantom: set its `forced X` flag = 1 (force-spawn). Destination
    // is ignored — phantoms appear in the office, not on cams.
    //
    // v1.2: viewCam() — click a cam room on the minimap to VIEW that
    // camera in-game: writes the `load cam` counter (the same counter
    // the game's own cam buttons set when clicked). Open the monitor
    // in-game first; the poke switches the feed. Unproven live — if
    // the feed doesn't switch, the monitor-open flag (`viewing`) is
    // the next thing to find.
    // v1.4: `force to` is NOT created on the night at frame start
    // (probe v1.3: live, but `force to` missing — it is a real
    // Counter in the .mfa, grouped with DEMO?/test counters, so the
    // game creates it on demand). Two fixes: (a) move() no longer
    // ABORTS when `force to` is missing — it fires `force move`
    // anyway (v1.3 aborted, so the drag did nothing at all); (b)
    // createObject() creates a missing object at runtime through
    // the frame's own create function `ru()`, called EXACTLY the way
    // the frame's own loader calls it:
    //   ru(desc.Si, desc.Cf, 2147483648, 2147483648, -1, 0, -1, -1)
    // (a=descriptor Si, b=OI index, c/d=position-or-default sentinel,
    // e=-1, f=0 flags, g=-1 -> descriptor's own slot, m=-1 first free
    // slot). The descriptor is found by iterating frame.w.vd via
    // vq()/$n() and matching qk(e.Cf).Pv to the name.
    function findDescriptor(name) {
        try {
            var fr = frame(), a = app();
            if (!fr || !fr.w || !fr.w.vd || typeof fr.w.vd.vq !== 'function') return null;
            if (!a || !a.Pc || typeof a.Pc.qk !== 'function') return null;
            var e = fr.w.vd.vq(), guard = 0;
            while (e && guard++ < 5000) {
                try {
                    if (typeof e.Cf === 'number') {
                        var def = a.Pc.qk(e.Cf);
                        if (def && def.Pv === name) return { Si: e.Si, Cf: e.Cf };
                    }
                } catch (err) { /* next */ }
                e = fr.w.vd.$n();
            }
        } catch (err) { /* fall through */ }
        return null;
    }
    function createObject(name) {
        var fr = frame();
        if (!fr || typeof fr.ru !== 'function') {
            log('createObject: frame.ru not available'); return -1;
        }
        if (liveRecord(name)) { log('createObject: ' + name + ' already live'); return -2; }
        var desc = findDescriptor(name);
        if (!desc) { log('createObject: no descriptor found for ' + name); return -1; }
        var slot = -1;
        try {
            slot = fr.ru(desc.Si, desc.Cf, 2147483648, 2147483648, -1, 0, -1, -1);
        } catch (err) {
            log('createObject: ru() threw: ' + (err && err.message));
            return -1;
        }
        var live = !!liveRecord(name);
        log('createObject: ' + name + ' -> slot ' + slot + (live ? ' (now live)' : ' (STILL NOT LIVE)'));
        return live ? slot : -1;
    }
    function ensureForceTo() {
        if (liveRecord('force to')) return true;
        log('force to is not live — creating it through the frame loader');
        return createObject('force to') >= 0;
    }
    function viewCam(camNum) {
        var n = parseInt(camNum, 10);
        if (!(n >= 1 && n <= 15)) { log('viewCam: bad cam ' + camNum); return false; }
        var ok = setCounter('load cam', n);
        log('view cam ' + (n < 10 ? '0' + n : n) + ': ' + (ok ? 'load cam set' : 'FAILED'));
        return ok;
    }
    // v1.15: INSTANT REBOOT. Ralph wants a button that reboots his
    // systems (audio / camera / ventilation) WITHOUT waiting for the
    // reboot timer. The game tracks reboot progress in the `rebooting`
    // Counter and shows the error sprites (`audio error`, `camera
    // error`, `ventilation error`, `ventilation error 2`). Setting
    // `rebooting` to its max completes any in-progress reboot
    // instantly; hiding the error sprites clears the error UI. Only
    // does anything when a reboot is in progress or an error is shown
    // (so it can't start a spurious reboot when all systems are fine).
    var REBOOT_ERRORS = ['audio error', 'camera error', 'ventilation error', 'ventilation error 2'];
    function rebootSystems() {
        var map = liveObjects();
        var reb = map['rebooting'] && map['rebooting'][0];
        var active = false;
        REBOOT_ERRORS.forEach(function (name) {
            var o = map[name] && map[name][0];
            if (o && o.ta) active = true;
        });
        if (reb && typeof reb.oa === 'number' && reb.oa > 0) active = true;
        if (!active) { log('rebootSystems: no error / no reboot in progress — nothing to do'); return false; }
        var ok = false;
        if (reb) {
            var max = (typeof reb.Lc === 'number') ? reb.Lc : 999;
            ok = setCounter('rebooting', max);
        }
        REBOOT_ERRORS.forEach(function (name) {
            var o = map[name] && map[name][0];
            if (o && o.ta) { o.ta = false; }
        });
        log('rebootSystems: reboot completed instantly (rebooting set to max, error sprites hidden)');
        return ok;
    }
    // v1.15: INFINITE LURES. The audio lure has a recharge: `play
    // counter` counts UP and the Play Audio button is only ready when
    // it is >= PLAY_READY_AT (5). When infinite lures is ON, the
    // 500 ms tick pins `play counter` at ready so the lure is always
    // available — no waiting for the recharge. Toggle from the radar
    // panel ("Infinite lures" checkbox).
    var infiniteLures = false;
    function setInfiniteLures(on) {
        infiniteLures = !!on;
        log('infinite lures ' + (infiniteLures ? 'ON — play counter pinned at ready' : 'OFF — normal recharge'));
        return infiniteLures;
    }
    function tickInfiniteLures() {
        if (!infiniteLures) return;
        var pc = liveRecord('play counter');
        // v1.17 fix: pin to 7, NOT 5. 5 was still recharging — the
        // game's real ready threshold is higher (audio was observed
        // playable at counter 7, so 7 is a known-ready value).
        // 99 overflowed; 5 was below threshold. Pin to 7 every tick.
        if (pc && typeof pc.oa === 'number' && pc.oa !== 7) {
            setCounter('play counter', 7);
        }
    }
    // --- async fast relay (v1.19) -------------------------------------------
    // No JS-writable field sets Springtrap's room directly (mon in is a
    // readout). Instead: preset the AI roll direction (`action selected`
    // 2 = back one cam, 3 = forward one cam) and pulse `force move` so
    // the game's own move event performs each one-room step. v1.18 did
    // this in a synchronous loop, but the event program processes
    // `force move` once per game tick, so only ~1 step landed per drag
    // and natural rolls wandered him between steps. v1.19 pulses on a
    // 50ms interval, re-asserting direction every tick, until arrival.
    var relay = null;   // {target,destination,timer,pulses,startedAt,lastCur,stuck,flipped}
    function cancelRelay(reason) {
        if (!relay) return false;
        clearInterval(relay.timer);
        log('step-relay cancelled (' + (reason || 'manual') + ') at mon in=' +
            getCounter('mon in') + ' target=' + relay.target);
        relay = null;
        return true;
    }
    function relayState() {
        if (!relay) return null;
        return { target: relay.target, destination: relay.destination,
                 pulses: relay.pulses, lastCur: relay.lastCur,
                 elapsedMs: Date.now() - relay.startedAt };
    }
    function startRelay(target, destination) {   // target 1..15
        cancelRelay('superseded by new drag');
        var cur0 = getCounter('mon in');
        if (cur0 === null) { log('step-relay refused: mon in unreadable'); return false; }
        if (cur0 === target) { log('step-relay: already at cam ' + target); return true; }
        relay = { target: target, destination: destination || ('cam ' + target),
                  timer: null, pulses: 0, startedAt: Date.now(),
                  lastCur: cur0, stuck: 0, flipped: false };
        relay.timer = setInterval(function () {
            if (!relay) return;
            var cur = getCounter('mon in');
            var elapsed = Date.now() - relay.startedAt;
            if (cur === relay.target) {
                log('step-relay Springtrap -> ' + relay.destination +
                    ': relocated in ' + elapsed + 'ms (' + relay.pulses + ' pulses)');
                clearInterval(relay.timer); relay = null; return;
            }
            if (cur === null || elapsed > 5000 || relay.pulses >= 40) {
                log('step-relay Springtrap -> ' + relay.destination +
                    ': refused/timeout after ' + elapsed + 'ms, ' + relay.pulses +
                    ' pulses, final mon in=' + cur);
                clearInterval(relay.timer); relay = null; return;
            }
            if (cur === relay.lastCur) { relay.stuck++; }
            else { relay.lastCur = cur; relay.stuck = 0; }
            // Cams 01-10 corridor (01 by office, 10 far end); 11-15 vents.
            var dir = relay.target > cur ? 3 : 2;
            if (relay.stuck >= 8) {           // direction meaning may be flipped
                relay.flipped = !relay.flipped; relay.stuck = 0;
                log('step-relay: no movement, flipping direction (flipped=' +
                    relay.flipped + ') at mon in=' + cur);
            }
            if (relay.flipped) dir = dir === 3 ? 2 : 3;
            setCounter('action selected', dir);
            setCounter('force move', 1);
            setCounter('force move', 0);
            relay.pulses++;
        }, 50);
        log('step-relay started: mon in=' + cur0 + ' -> cam ' + target +
            ' (50ms pulses, 5s/40-pulse timeout)');
        return true;
    }
    var stepTo = startRelay;   // console/back-compat alias

    function move(animatronic, destination) {
        animatronic = normalizeName(animatronic);
        destination = (destination || '').toLowerCase();
        log('move request: ' + animatronic + ' -> ' + destination);
        if (!runtime()) { log('move aborted: no runtime instance'); return false; }
        if (!frame()) { log('move aborted: no current frame — start a night first'); return false; }
        if (animatronic === 'springtrap') {
            var target = forceToValue(destination);
            if (target === null) { log('unknown destination: ' + destination); return false; }
            // v1.19 ASYNC RELAY: interval pulses `force move` with
            // direction re-asserted every 50ms until arrival/timeout
            // (see startRelay; completion logs asynchronously).
            // Radar label still follows his REAL room via `mon in`.
            var okForce = destination !== 'office' && startRelay(target, destination);
            if (destination === 'office') cancelRelay('office drag');
            var okView = viewCam(target);
            log('step-relay Springtrap -> ' + destination + ': ' +
                (okForce ? 'relay started' : 'refused') + ' (view cam ' + target + ')');
            return okForce || okView;
        }
        if (PHANTOMS[animatronic]) {
            var spec = PHANTOMS[animatronic];
            if (!spec.flag) {
                log('move no-op: ' + animatronic + ' has no force-spawn flag on the night frame');
                return false;
            }
            var ok = setCounter(spec.flag, 1);
            log('force-spawn ' + animatronic + ': ' + (ok ? 'flag set' : 'FLAG FAILED'));
            return ok;
        }
        log('move no-op: unknown animatronic ' + animatronic);
        return false;
    }

    // --- wire to the radar overlay -------------------------------------------
    function onRadarMove(ev) {
        var d = (ev && ev.detail) || window.__fnaf3RadarMove || {};
        if (d.animatronic && d.location) move(d.animatronic, d.location);
    }
    window.addEventListener('fnaf3-radar-move', onRadarMove);

    window.__fnaf3RadarBridge = {
        probe: probe, move: move, stepTo: stepTo, startRelay: startRelay,
        cancelRelay: cancelRelay, relayState: relayState,
        viewCam: viewCam, liveRecord: liveRecord,
        liveObjects: liveObjects, getCounter: getCounter,
        setPosition: setPosition, setCounter: setCounter,
        getLocations: getLocations, broadcastLocations: broadcastLocations,
        createObject: createObject, findDescriptor: findDescriptor,
        fixCamLabels: fixCamLabels,
        fixMonitorButtons: fixMonitorButtons,
        rebootSystems: rebootSystems,
        setInfiniteLures: setInfiniteLures,
        version: 'v1.19-2026-12-18'
    };
    log('radar-bridge loaded (v1.19). Run __fnaf3RadarBridge.probe() on a night, then drag a tile.');
})();
