// FNAF 3 radar hack — FNAF 2-style minimap overlay, written from scratch.
// v4.3 (2026-11-29): TRACK-ONLY + REBOOT BUTTON + INFINITE LURES TOGGLE. Ralph: phantoms (Mangle,
// BB) were "stuck in my office" — drag one to a room and the tracker
// snapped it straight back to the office on the next 500 ms tick,
// because an "active" phantom always maps to the office. Fix: the
// tracker now only moves a label when its TRACKED location actually
// CHANGES. A label you drag stays where you put it until the game
// itself moves that animatronic (Springtrap changes room, a phantom
// goes idle). The drag still fires the relocate (bridge move()).
// v4: FNAF 2 retrofit — real room layout, coloured name labels,
// rooms + vents, wider panel.
// The old v3 minimap was a schematic vertical list in a narrow panel.
// v4 is a real 2D map like the FNAF 2 screenshots: room boxes laid out
// in the building's actual shape, cam numbers on each room, and a
// COLOURED NAME LABEL per animatronic sitting on its room (not a
// single letter). Rooms AND vents are both on the map. Drag a label
// onto a room/vent to move it there; click a room to view that cam.
// Room positions are the REAL in-game map layout: each room's spot is
// its monitor button's position relative to the map image (map centre
// 1770,560, 430x400 on the 1920x1080 screen; buttons 01-10 from the
// live diagnostic). Vents use their own relative layout (vent buttons
// 11-15). The panel is wider now (360px) so the map is actually
// readable — it stays always visible on the right, collapsible (◀).
// On drop it sets window.__fnaf3RadarMove and fires a
// 'fnaf3-radar-move' event. Live tracker: the bridge fires
// 'fnaf3-radar-locations' every ~500 ms; labels glide to their
// tracked rooms. Tracker still uses `load cam` for Springtrap until
// `turn` is proven live as his real cam (see GOAL.md).
(function () {
  var ANIMATRONICS = [
    { key: 'springtrap', name: 'Springtrap', short: 'Springtrap', color: '#7a8c2e' },
    { key: 'freddy', name: 'Phantom Freddy', short: 'P. Freddy', color: '#d4a017' },
    { key: 'chica', name: 'Phantom Chica', short: 'P. Chica', color: '#f2d600' },
    { key: 'foxy', name: 'Phantom Foxy', short: 'P. Foxy', color: '#d43a2a' },
    { key: 'mangle', name: 'Phantom Mangle', short: 'P. Mangle', color: '#e87ea1' },
    { key: 'puppet', name: 'Phantom Puppet', short: 'Puppet', color: '#9b7ed9' },
    { key: 'bb', name: 'Phantom BB', short: 'P. BB', color: '#2ec4d4' },
    { key: 'bonnie', name: 'Phantom Bonnie', short: 'P. Bonnie', color: '#3a6fd4' }
  ];
  var DISPLAY = {};
  ANIMATRONICS.forEach(function (a) { DISPLAY[a.key] = a.name; });
  var DOCK_INDEX = {};
  ANIMATRONICS.forEach(function (a, i) { DOCK_INDEX[a.key] = i; });
  // Real map layout (fractions of the map area). Rooms: normalised from
  // the live monitor-button positions (map 1555-1985 x, 360-760 y).
  // Office sits at the bottom, under Cam 01 (the exit hall by the office).
  var ROOMS = [
    { id: 'cam-10', label: 'CAM 10', kind: 'cam', x: 0.840, y: 0.275 },
    { id: 'cam-09', label: 'CAM 09', kind: 'cam', x: 0.588, y: 0.185 },
    { id: 'cam-08', label: 'CAM 08', kind: 'cam', x: 0.435, y: 0.2925 },
    { id: 'cam-07', label: 'CAM 07', kind: 'cam', x: 0.191, y: 0.3475 },
    { id: 'cam-06', label: 'CAM 06', kind: 'cam', x: 0.191, y: 0.5125 },
    { id: 'cam-05', label: 'CAM 05', kind: 'cam', x: 0.514, y: 0.4925 },
    { id: 'cam-04', label: 'CAM 04', kind: 'cam', x: 0.895, y: 0.4525 },
    { id: 'cam-03', label: 'CAM 03', kind: 'cam', x: 0.895, y: 0.615 },
    { id: 'cam-02', label: 'CAM 02', kind: 'cam', x: 0.707, y: 0.720 },
    { id: 'cam-01', label: 'CAM 01', kind: 'cam', x: 0.207, y: 0.790 },
    { id: 'office', label: 'YOU', kind: 'office', x: 0.500, y: 0.930 }
  ];
  // Vents: normalised from the vent-button relative layout, inset so the
  // boxes stay inside the vent strip (11 top-left -> 15 bottom-right).
  var VENTS = [
    { id: 'vent-11', label: 'VENT 11', x: 0.12, y: 0.15 },
    { id: 'vent-12', label: 'VENT 12', x: 0.303, y: 0.497 },
    { id: 'vent-13', label: 'VENT 13', x: 0.555, y: 0.674 },
    { id: 'vent-14', label: 'VENT 14', x: 0.806, y: 0.438 },
    { id: 'vent-15', label: 'VENT 15', x: 0.88, y: 0.85 }
  ];
  var DROP_SLOP = 30;

  function moveAnimatronic(animatronic, location) {
    var move = { animatronic: animatronic, location: location, time: Date.now() };
    window.__fnaf3RadarMove = move;
    try {
      window.__fnaf3RadarMoves = window.__fnaf3RadarMoves || [];
      window.__fnaf3RadarMoves.push(move);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('fnaf3-radar-move', { detail: move }));
    var last = document.getElementById('fnaf3-radar-last');
    if (last) last.textContent = (DISPLAY[animatronic] || animatronic) + ' -> ' + location;
    console.log('[FNAF3 Radar]', animatronic, '->', location);
    return move;
  }

  function viewCam(roomId) {
    var m = /^(?:cam|vent)-(\d+)$/.exec(roomId || '');
    if (!m) return false;
    var n = parseInt(m[1], 10);
    var bridge = window.__fnaf3RadarBridge;
    if (bridge && typeof bridge.viewCam === 'function') {
      bridge.viewCam(n);
      var last = document.getElementById('fnaf3-radar-last');
      if (last) last.textContent = 'Viewing Cam ' + (n < 10 ? '0' + n : n);
      return true;
    }
    return false;
  }

  function buildRadar() {
    var panel = document.getElementById('fnaf3-radar');
    if (panel) panel.remove();
    panel = document.createElement('div');
    panel.id = 'fnaf3-radar';
    panel.innerHTML =
      '<div class="collapse" title="Hide radar">◀</div>' +
      '<h2>MAP</h2>' +
      '<div class="minimap"><div class="map-area"></div>' +
      '<div class="vent-area"><div class="vent-title">VENTS</div></div>' +
      '<div class="dock"><div class="dock-label">Roster — drag a label onto a room or vent · click a room to view it</div></div></div>' +
      '<div id="fnaf3-radar-last">Drag a label onto a room</div>' +
      '<div class="radar-controls">' +
      '<button id="fnaf3-reboot-btn" title="Reboot audio / camera / ventilation instantly, no waiting">Reboot Systems</button>' +
      '<label title="Keep the audio lure always ready — no recharge wait"><input type="checkbox" id="fnaf3-lures-toggle"> Infinite lures</label>' +
      '</div>';
    document.body.appendChild(panel);
    var mapEl = panel.querySelector('.minimap');
    var mapArea = panel.querySelector('.map-area');
    var ventArea = panel.querySelector('.vent-area');
    var dockEl = panel.querySelector('.dock');
    var collapseBtn = panel.querySelector('.collapse');
    collapseBtn.addEventListener('click', function () {
      panel.classList.toggle('collapsed');
      collapseBtn.textContent = panel.classList.contains('collapsed') ? '▶' : '◀';
    });
    // v4.3 controls: Reboot Systems button + Infinite lures toggle.
    var rebootBtn = panel.querySelector('#fnaf3-reboot-btn');
    if (rebootBtn) rebootBtn.addEventListener('click', function () {
      var b = window.__fnaf3RadarBridge;
      if (b && b.rebootSystems) {
        var ok = b.rebootSystems();
        var last = document.getElementById('fnaf3-radar-last');
        if (last) last.textContent = ok ? 'Systems rebooted instantly' : 'No system error to reboot';
      }
    });
    var luresToggle = panel.querySelector('#fnaf3-lures-toggle');
    if (luresToggle) luresToggle.addEventListener('change', function () {
      var b = window.__fnaf3RadarBridge;
      if (b && b.setInfiniteLures) b.setInfiniteLures(luresToggle.checked);
    });

    // Rooms (drop zones), positioned on the real map layout.
    var rooms = {};
    ROOMS.forEach(function (r) {
      var d = document.createElement('div');
      d.className = 'room ' + r.kind;
      d.textContent = r.label;
      d.dataset.location = r.id;
      d.style.left = (r.x * 100) + '%';
      d.style.top = (r.y * 100) + '%';
      mapArea.appendChild(d);
      rooms[r.id] = d;
    });
    VENTS.forEach(function (v) {
      var d = document.createElement('div');
      d.className = 'room vent';
      d.textContent = v.label;
      d.dataset.location = v.id;
      d.style.left = (v.x * 100) + '%';
      d.style.top = (v.y * 100) + '%';
      ventArea.appendChild(d);
      rooms[v.id] = d;
    });

    // Labels, one per animatronic (FNAF 2 style: a coloured name tag
    // sitting on its room). They live in the map layer, positioned over
    // their tracked room (or their dock slot); dragging moves them.
    var icons = {};
    var dragIcon = null, dragKey = null, dragDX = 0, dragDY = 0, dragMoved = false;
    var armedKey = null;

    function roomCenter(id) {
      var room = rooms[id];
      if (!room) return null;
      var parent = room.parentElement;
      var pr = parent.getBoundingClientRect();
      var r = room.getBoundingClientRect();
      return {
        parent: parent,
        x: r.left - pr.left + r.width / 2,
        y: r.top - pr.top + r.height / 2
      };
    }
    function dockSlot(key) {
      var idx = DOCK_INDEX[key] || 0;
      var dr = dockEl.getBoundingClientRect();
      var col = idx % 4, row = Math.floor(idx / 4);
      return {
        parent: dockEl,
        x: 12 + col * 82,
        y: 20 + row * 26
      };
    }
    function placeIcon(key, roomId) {
      var icon = icons[key];
      if (!icon) return;
      var spot;
      if (roomId === 'dock') {
        spot = dockSlot(key);
      } else {
        var c = roomCenter(roomId);
        if (!c) return;
        // Stack labels in the same room so they don't hide each other.
        var sibs = 0;
        Object.keys(icons).forEach(function (k) {
          if (k !== key && icons[k]._room === roomId) sibs++;
        });
        spot = { parent: c.parent, x: c.x, y: c.y + sibs * 20 };
      }
      // Re-parent the label into the room's own layer (map, vent or dock).
      if (icon.parentElement !== spot.parent) spot.parent.appendChild(icon);
      icon._room = roomId;
      icon.style.left = spot.x + 'px';
      icon.style.top = spot.y + 'px';
    }
    function roomAt(x, y) {
      // Nearest room to the point (client coords), with slop.
      var best = null, bestD = DROP_SLOP;
      Object.keys(rooms).forEach(function (id) {
        var r = rooms[id].getBoundingClientRect();
        var dx = Math.max(r.left - x, 0, x - r.right);
        var dy = Math.max(r.top - y, 0, y - r.bottom);
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < bestD) { bestD = d; best = rooms[id]; }
      });
      return best;
    }
    function clearOver() {
      var overs = panel.querySelectorAll('.room.over');
      for (var i = 0; i < overs.length; i++) overs[i].classList.remove('over');
    }
    function clearArmed() {
      if (!armedKey) return;
      armedKey = null;
      Object.keys(icons).forEach(function (k) { icons[k].classList.remove('armed'); });
      var last = document.getElementById('fnaf3-radar-last');
      if (last) last.textContent = 'Drag a label onto a room';
    }

    function onMove(e) {
      if (!dragIcon) return;
      e.preventDefault();
      // Keep the label under the pointer (it lives in whichever layer
      // the pointer is over; position is relative to that layer).
      var layer = dragIcon.parentElement;
      var lr = layer.getBoundingClientRect();
      var x = e.clientX - lr.left - dragDX;
      var y = e.clientY - lr.top - dragDY;
      dragIcon.style.left = x + 'px';
      dragIcon.style.top = y + 'px';
      if (Math.abs(e.clientX - dragIcon._sx) + Math.abs(e.clientY - dragIcon._sy) > 6) dragMoved = true;
      var room = roomAt(e.clientX, e.clientY);
      clearOver();
      if (room) room.classList.add('over');
    }
    function onUp(e) {
      var room = roomAt(e.clientX, e.clientY);
      var key = dragKey;
      var wasDrag = dragMoved;
      if (dragIcon) { dragIcon.classList.remove('dragging'); }
      dragIcon = null; dragKey = null; dragMoved = false;
      clearOver();
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerup', onUp, true);
      document.removeEventListener('pointercancel', onCancel, true);
      if (room && key && wasDrag) {
        moveAnimatronic(key, room.dataset.location);
        placeIcon(key, room.dataset.location);
      } else if (key && !wasDrag) {
        // Plain click: arm the label; next click on a room drops it.
        if (armedKey === key) { clearArmed(); return; }
        clearArmed();
        armedKey = key;
        icons[key].classList.add('armed');
        var last = document.getElementById('fnaf3-radar-last');
        if (last) last.textContent = (DISPLAY[key] || key) + ' armed — click a room';
      } else if (key) {
        // Drag ended with no room under the pointer: snap back home.
        placeIcon(key, icons[key]._room || 'dock');
      }
    }
    function onCancel() {
      if (dragIcon) dragIcon.classList.remove('dragging');
      var key = dragKey;
      dragIcon = null; dragKey = null; dragMoved = false;
      clearOver();
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerup', onUp, true);
      document.removeEventListener('pointercancel', onCancel, true);
      if (key) placeIcon(key, icons[key]._room || 'dock');
    }

    ANIMATRONICS.forEach(function (a) {
      var ic = document.createElement('div');
      ic.className = 'icon' + (a.key === 'springtrap' ? ' springtrap' : ' phantom');
      ic.textContent = a.short;
      ic.title = a.name;
      ic.dataset.animatronic = a.key;
      ic.style.background = a.color;
      ic._room = 'dock';
      ic.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        clearArmed();
        dragKey = a.key;
        dragIcon = ic;
        dragMoved = false;
        var r = ic.getBoundingClientRect();
        dragDX = e.clientX - r.left;
        dragDY = e.clientY - r.top;
        ic._sx = e.clientX; ic._sy = e.clientY;
        ic.classList.add('dragging');
        // Position relative to its current layer while dragging.
        var lr = ic.parentElement.getBoundingClientRect();
        ic.style.left = (r.left - lr.left) + 'px';
        ic.style.top = (r.top - lr.top) + 'px';
        document.addEventListener('pointermove', onMove, true);
        document.addEventListener('pointerup', onUp, true);
        document.addEventListener('pointercancel', onCancel, true);
      });
      dockEl.appendChild(ic);
      icons[a.key] = ic;
    });

    // Clicking a room: armed label -> move it there; no label armed ->
    // view that camera in-game.
    Object.keys(rooms).forEach(function (id) {
      rooms[id].addEventListener('click', function () {
        if (armedKey) {
          moveAnimatronic(armedKey, id);
          placeIcon(armedKey, id);
          clearArmed();
        } else if (id !== 'office') {
          viewCam(id);
        }
      });
    });

    // Park all labels in the dock until the tracker reports.
    Object.keys(icons).forEach(function (k) { placeIcon(k, 'dock'); });

    // Live tracker: bridge fires 'fnaf3-radar-locations' every ~500 ms.
    // v4.1: only move a label when its TRACKED location actually
    // CHANGES. A label you drag stays where you put it — the tracker
    // no longer snaps it back every tick just because the underlying
    // state (e.g. an "active" phantom) still maps to the office. It
    // moves again only when the game itself moves that animatronic
    // (Springtrap changes room, a phantom goes idle).
    // v4.2: SPRINGTRAP always follows the tracker. `mon in` is his
    // REAL room (not a vague state like a phantom's "active"), so a
    // dragged Springtrap label must NOT stick — the drag is a MOVE
    // command, not a placement. If the label stuck on the drag target,
    // it lied (showed Cam 9 while he was on Cam 2). Phantoms keep the
    // sticky v4.1 behaviour.
    var lastTrackedRoom = {};
    window.addEventListener('fnaf3-radar-locations', function (ev) {
      var locs = (ev && ev.detail) || {};
      Object.keys(icons).forEach(function (key) {
        if (dragKey === key) return;
        var info = locs[key];
        if (!info) return;
        var roomId = 'dock';
        if (key === 'springtrap') {
          if (info.location && info.location.indexOf('cam-') === 0) roomId = info.location;
          else if (info.location === 'office') roomId = 'office';
          else roomId = 'dock'; // unviewed: back to the dock, not the office
        } else {
          if (info.location === 'active') roomId = 'office';
          else if (info.location === 'idle') roomId = 'dock';
          else roomId = 'dock'; // no object (Bonnie): dock
        }
        if (key === 'springtrap' || lastTrackedRoom[key] !== roomId) {
          lastTrackedRoom[key] = roomId;
          placeIcon(key, roomId);
        }
        // Tooltip + status line show the tracker's label/detail.
        icons[key].title = (DISPLAY[key] || key) + ' — ' + (info.label || '');
        if (info.detail) icons[key].title += ' · ' + info.detail;
      });
      var s = locs.springtrap;
      var last = document.getElementById('fnaf3-radar-last');
      if (last && s) {
        var text = 'Springtrap: ' + (s.label || '—');
        if (s.detail) text += ' · ' + s.detail;
        if (!armedKey && !dragKey) last.textContent = text;
      }
    });

    return panel;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildRadar);
  } else {
    buildRadar();
  }

  window.FNAF3Radar = {
    ANIMATRONICS: ANIMATRONICS, ROOMS: ROOMS, VENTS: VENTS,
    moveAnimatronic: moveAnimatronic, viewCam: viewCam, buildRadar: buildRadar
  };
})();
