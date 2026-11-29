// FNAF 3 radar hack — clean overlay, written from scratch.
// Right-side constant radar. Hold a tile, drag to a camera, release.
// Works with mouse and touch (pointer events), not just HTML5 drag.
// On drop it sets window.__fnaf3RadarMove and fires a 'fnaf3-radar-move'
// event, and shows the move in the panel.
// v1 (2026-11-29): SEAMLESS DRAG — FNAF 4's drag "was no hitting
// whatsoever". Fixes vs FNAF 4 v3: drop spots are full-width rows
// (taller, easier to land on); the drop resolves to the NEAREST spot
// within 28 px even if the pointer is slightly off it; and there is a
// click fallback — click a tile to arm it, then click a spot to drop,
// so a drag that never lands still works. The ghost has
// pointer-events:none so elementFromPoint always sees the spot.
// LIVE TRACKER — each tile shows a small label with where that
// animatronic actually is right now, from the bridge's getLocations()
// (fired as 'fnaf3-radar-locations' every ~500 ms). Springtrap's label
// is the cam being viewed (his exact cam while unviewed is still an
// open question — see radar-bridge.js); phantoms show Idle/Active.
(function () {
  var ANIMATRONICS = [
    'Springtrap',
    'Phantom Freddy', 'Phantom Chica', 'Phantom Foxy', 'Phantom Mangle',
    'Phantom Puppet', 'Phantom BB', 'Phantom Bonnie'
  ];
  var SHORT_KEY = {
    'Springtrap': 'springtrap',
    'Phantom Freddy': 'freddy', 'Phantom Chica': 'chica',
    'Phantom Foxy': 'foxy', 'Phantom Mangle': 'mangle',
    'Phantom Puppet': 'puppet', 'Phantom BB': 'bb',
    'Phantom Bonnie': 'bonnie'
  };
  var LOCATIONS = [
    { id: 'cam-01', label: 'Cam 01' }, { id: 'cam-02', label: 'Cam 02' },
    { id: 'cam-03', label: 'Cam 03' }, { id: 'cam-04', label: 'Cam 04' },
    { id: 'cam-05', label: 'Cam 05' }, { id: 'cam-06', label: 'Cam 06' },
    { id: 'cam-07', label: 'Cam 07' }, { id: 'cam-08', label: 'Cam 08' },
    { id: 'cam-09', label: 'Cam 09' }, { id: 'cam-10', label: 'Cam 10' },
    { id: 'vent-11', label: 'Vent 11' }, { id: 'vent-12', label: 'Vent 12' },
    { id: 'vent-13', label: 'Vent 13' }, { id: 'vent-14', label: 'Vent 14' },
    { id: 'vent-15', label: 'Vent 15' },
    { id: 'office', label: 'Office (you)' }
  ];
  // Drop slop: if the pointer is within this many px of a spot's box,
  // the drop still counts for that spot.
  var DROP_SLOP = 28;

  function moveAnimatronic(animatronic, location) {
    var move = { animatronic: animatronic, location: location, time: Date.now() };
    window.__fnaf3RadarMove = move;
    try {
      window.__fnaf3RadarMoves = window.__fnaf3RadarMoves || [];
      window.__fnaf3RadarMoves.push(move);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('fnaf3-radar-move', { detail: move }));
    var last = document.getElementById('fnaf3-radar-last');
    if (last) last.textContent = animatronic + ' -> ' + location;
    console.log('[FNAF3 Radar]', animatronic, '->', location);
    return move;
  }

  function buildRadar() {
    var panel = document.getElementById('fnaf3-radar');
    if (panel) panel.remove();
    panel = document.createElement('div');
    panel.id = 'fnaf3-radar';
    panel.innerHTML =
      '<h2>RADAR</h2>' +
      '<div class="tiles"></div>' +
      '<div class="map"></div>' +
      '<div id="fnaf3-radar-last">Hold a tile, drag it to a cam</div>';
    document.body.appendChild(panel);
    var tiles = panel.querySelector('.tiles');
    var map = panel.querySelector('.map');
    var ghost = null, dragName = null, overSpot = null;
    var armedName = null; // click-to-arm fallback: tile clicked, waiting for a spot click

    function clearOver() {
      if (overSpot) overSpot.classList.remove('over');
      overSpot = null;
    }
    function spotAt(x, y) {
      var el = document.elementFromPoint(x, y);
      if (el && el.closest) {
        var s = el.closest('.spot');
        if (s) return s;
      }
      // Slop: nearest spot whose box is within DROP_SLOP px of the pointer.
      var spots = map.querySelectorAll('.spot');
      var best = null, bestD = DROP_SLOP;
      for (var i = 0; i < spots.length; i++) {
        var r = spots[i].getBoundingClientRect();
        var dx = Math.max(r.left - x, 0, x - r.right);
        var dy = Math.max(r.top - y, 0, y - r.bottom);
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < bestD) { bestD = d; best = spots[i]; }
      }
      return best;
    }
    function clearArmed() {
      if (!armedName) return;
      armedName = null;
      var ts = tiles.querySelectorAll('.tile');
      for (var i = 0; i < ts.length; i++) ts[i].classList.remove('armed');
      var last = document.getElementById('fnaf3-radar-last');
      if (last) last.textContent = 'Hold a tile, drag it to a cam';
    }
    function endDrag(x, y, cancelled) {
      if (ghost) { ghost.remove(); ghost = null; }
      var spot = (!cancelled && x != null) ? spotAt(x, y) : null;
      if (spot && dragName) moveAnimatronic(dragName, spot.dataset.location);
      clearOver();
      dragName = null;
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerup', onUp, true);
      document.removeEventListener('pointercancel', onCancel, true);
    }
    function onMove(e) {
      if (!ghost) return;
      e.preventDefault();
      ghost.style.left = (e.clientX + 12) + 'px';
      ghost.style.top = (e.clientY - 14) + 'px';
      var spot = spotAt(e.clientX, e.clientY);
      if (spot !== overSpot) { clearOver(); overSpot = spot; if (spot) spot.classList.add('over'); }
    }
    function onUp(e) { endDrag(e.clientX, e.clientY, false); }
    function onCancel() { endDrag(null, null, true); }

    ANIMATRONICS.forEach(function (name) {
      var t = document.createElement('div');
      t.className = 'tile';
      t.dataset.animatronic = name;
      var nm = document.createElement('div');
      nm.className = 'name';
      nm.textContent = name;
      t.appendChild(nm);
      var loc = document.createElement('div');
      loc.className = 'loc';
      loc.textContent = '—';
      t.appendChild(loc);
      t.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        clearArmed();
        dragName = name;
        ghost = document.createElement('div');
        ghost.className = 'ghost';
        ghost.textContent = name;
        ghost.style.left = (e.clientX + 12) + 'px';
        ghost.style.top = (e.clientY - 14) + 'px';
        document.body.appendChild(ghost);
        document.addEventListener('pointermove', onMove, true);
        document.addEventListener('pointerup', onUp, true);
        document.addEventListener('pointercancel', onCancel, true);
      });
      // Click fallback: a plain click (no drag) arms the tile; the next
      // click on a spot drops it. If the pointer never moved, pointerup
      // fires without a drag having started — arm instead of dropping.
      t.addEventListener('click', function () {
        if (dragName) return; // a drag just ended; ignore the click
        if (armedName === name) { clearArmed(); return; }
        clearArmed();
        armedName = name;
        t.classList.add('armed');
        var last = document.getElementById('fnaf3-radar-last');
        if (last) last.textContent = name + ' armed — click a cam';
      });
      tiles.appendChild(t);
    });
    LOCATIONS.forEach(function (loc) {
      var d = document.createElement('div');
      d.className = 'spot';
      d.textContent = loc.label;
      d.dataset.location = loc.id;
      d.addEventListener('click', function () {
        if (armedName) {
          moveAnimatronic(armedName, loc.id);
          clearArmed();
        }
      });
      map.appendChild(d);
    });
    return panel;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildRadar);
  } else {
    buildRadar();
  }

  // Live tracker: bridge fires 'fnaf3-radar-locations' every ~500 ms with
  // { shortKey: { location, label, detail } }. Update the small label
  // under each tile; leave tiles alone if the bridge hasn't reported yet.
  window.addEventListener('fnaf3-radar-locations', function (ev) {
    var locs = (ev && ev.detail) || {};
    var tiles = document.querySelectorAll('#fnaf3-radar .tile');
    for (var i = 0; i < tiles.length; i++) {
      var tile = tiles[i];
      var key = SHORT_KEY[tile.dataset.animatronic];
      var info = key && locs[key];
      if (!info) continue;
      var el = tile.querySelector('.loc');
      if (!el) continue;
      var text = info.label || '—';
      if (info.detail) text += ' · ' + info.detail;
      if (el.textContent !== text) el.textContent = text;
    }
  });

  window.FNAF3Radar = { ANIMATRONICS: ANIMATRONICS, LOCATIONS: LOCATIONS, moveAnimatronic: moveAnimatronic, buildRadar: buildRadar };
})();
