// FNAF 3 radar hack — minimap overlay, written from scratch.
// v2 (2026-11-29): MINIMAP — Ralph's call. Instead of a tile list +
// a separate room list, the right side is now an actual mini map of
// Fazbear's Fright: the office at the bottom, Cam 01-10 running up the
// halls, Vent 11-15 in a side column. Each animatronic is an ICON on
// the map, shown where the tracker says it is, and you FREELY DRAG an
// icon onto any room to move it there (drop = nearest room, with
// slop, so it always lands). Click fallback still works: click an
// icon to arm it, then click a room.
// The panel is collapsible (the ◀ tab) — FNAF 3's own monitor buttons
// (cam names, Play Audio, Seal Vent) live on the right side of the
// screen, and the old wide panel covered them.
// On drop it sets window.__fnaf3RadarMove and fires a
// 'fnaf3-radar-move' event. Live tracker: the bridge fires
// 'fnaf3-radar-locations' every ~500 ms; icons glide to their
// tracked rooms.
(function () {
  var ANIMATRONICS = [
    { key: 'springtrap', name: 'Springtrap', icon: 'S' },
    { key: 'freddy', name: 'Phantom Freddy', icon: 'F' },
    { key: 'chica', name: 'Phantom Chica', icon: 'C' },
    { key: 'foxy', name: 'Phantom Foxy', icon: 'X' },
    { key: 'mangle', name: 'Phantom Mangle', icon: 'M' },
    { key: 'puppet', name: 'Phantom Puppet', icon: 'P' },
    { key: 'bb', name: 'Phantom BB', icon: 'B' },
    { key: 'bonnie', name: 'Phantom Bonnie', icon: 'N' }
  ];
  var DISPLAY = {
    'springtrap': 'Springtrap',
    'freddy': 'Phantom Freddy', 'chica': 'Phantom Chica',
    'foxy': 'Phantom Foxy', 'mangle': 'Phantom Mangle',
    'puppet': 'Phantom Puppet', 'bb': 'Phantom BB',
    'bonnie': 'Phantom Bonnie'
  };
  // Schematic map layout (top -> bottom). Fazbear's Fright is one long
  // hall chain; Cam 01 is the exit hall right by the office.
  var ROOMS = [
    { id: 'cam-10', label: 'Cam 10', kind: 'cam' },
    { id: 'cam-09', label: 'Cam 09', kind: 'cam' },
    { id: 'cam-08', label: 'Cam 08', kind: 'cam' },
    { id: 'cam-07', label: 'Cam 07', kind: 'cam' },
    { id: 'cam-06', label: 'Cam 06', kind: 'cam' },
    { id: 'cam-05', label: 'Cam 05', kind: 'cam' },
    { id: 'cam-04', label: 'Cam 04', kind: 'cam' },
    { id: 'cam-03', label: 'Cam 03', kind: 'cam' },
    { id: 'cam-02', label: 'Cam 02', kind: 'cam' },
    { id: 'cam-01', label: 'Cam 01', kind: 'cam' },
    { id: 'office', label: 'Office (you)', kind: 'office' }
  ];
  var VENTS = [
    { id: 'vent-11', label: 'Vent 11' }, { id: 'vent-12', label: 'Vent 12' },
    { id: 'vent-13', label: 'Vent 13' }, { id: 'vent-14', label: 'Vent 14' },
    { id: 'vent-15', label: 'Vent 15' }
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

  function buildRadar() {
    var panel = document.getElementById('fnaf3-radar');
    if (panel) panel.remove();
    panel = document.createElement('div');
    panel.id = 'fnaf3-radar';
    panel.innerHTML =
      '<div class="collapse" title="Hide radar">◀</div>' +
      '<h2>RADAR</h2>' +
      '<div class="minimap"><div class="cams"></div><div class="vents"></div></div>' +
      '<div id="fnaf3-radar-last">Drag an icon onto a room</div>';
    document.body.appendChild(panel);
    var mapEl = panel.querySelector('.minimap');
    var camsEl = panel.querySelector('.cams');
    var ventsEl = panel.querySelector('.vents');
    var collapseBtn = panel.querySelector('.collapse');
    collapseBtn.addEventListener('click', function () {
      panel.classList.toggle('collapsed');
      collapseBtn.textContent = panel.classList.contains('collapsed') ? '▶' : '◀';
    });

    // Rooms (drop zones).
    var rooms = {};
    ROOMS.forEach(function (r) {
      var d = document.createElement('div');
      d.className = 'room ' + r.kind;
      d.textContent = r.label;
      d.dataset.location = r.id;
      camsEl.appendChild(d);
      rooms[r.id] = d;
    });
    VENTS.forEach(function (v) {
      var d = document.createElement('div');
      d.className = 'room vent';
      d.textContent = v.label;
      d.dataset.location = v.id;
      ventsEl.appendChild(d);
      rooms[v.id] = d;
    });

    // Icons, one per animatronic. They live in the map layer, positioned
    // over their tracked room; dragging moves them freely.
    var icons = {};
    var dragIcon = null, dragKey = null, dragDX = 0, dragDY = 0, dragMoved = false;
    var armedKey = null;

    function roomCenter(id) {
      var room = rooms[id];
      if (!room) return null;
      var mr = mapEl.getBoundingClientRect();
      var r = room.getBoundingClientRect();
      return {
        x: r.left - mr.left + r.width / 2,
        y: r.top - mr.top + r.height / 2
      };
    }
    function placeIcon(key, roomId) {
      var icon = icons[key];
      if (!icon) return;
      var c = roomCenter(roomId);
      if (!c) return;
      // Stack icons in the same room side by side so they don't hide
      // each other: offset by how many icons already sit in this room.
      var sibs = 0;
      Object.keys(icons).forEach(function (k) {
        if (k !== key && icons[k]._room === roomId) sibs++;
      });
      icon._room = roomId;
      icon.style.left = (c.x - 13 + (sibs % 3) * 14 - 14) + 'px';
      icon.style.top = (c.y - 13) + 'px';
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
      if (last) last.textContent = 'Drag an icon onto a room';
    }

    function onMove(e) {
      if (!dragIcon) return;
      e.preventDefault();
      var mr = mapEl.getBoundingClientRect();
      var x = e.clientX - mr.left - dragDX;
      var y = e.clientY - mr.top - dragDY;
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
        // Plain click: arm the icon; next click on a room drops it.
        if (armedKey === key) { clearArmed(); return; }
        clearArmed();
        armedKey = key;
        icons[key].classList.add('armed');
        var last = document.getElementById('fnaf3-radar-last');
        if (last) last.textContent = (DISPLAY[key] || key) + ' armed — click a room';
      } else if (key) {
        // Drag ended with no room under the pointer: snap back home.
        placeIcon(key, icons[key]._room || 'office');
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
      if (key) placeIcon(key, icons[key]._room || 'office');
    }

    ANIMATRONICS.forEach(function (a) {
      var ic = document.createElement('div');
      ic.className = 'icon' + (a.key === 'springtrap' ? ' springtrap' : ' phantom');
      ic.textContent = a.icon;
      ic.title = a.name;
      ic.dataset.animatronic = a.key;
      ic._room = 'office';
      ic.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        clearArmed();
        dragKey = a.key;
        dragIcon = ic;
        dragMoved = false;
        var r = ic.getBoundingClientRect();
        var mr = mapEl.getBoundingClientRect();
        dragDX = e.clientX - r.left;
        dragDY = e.clientY - r.top;
        ic._sx = e.clientX; ic._sy = e.clientY;
        ic.classList.add('dragging');
        ic.style.left = (r.left - mr.left) + 'px';
        ic.style.top = (r.top - mr.top) + 'px';
        document.addEventListener('pointermove', onMove, true);
        document.addEventListener('pointerup', onUp, true);
        document.addEventListener('pointercancel', onCancel, true);
      });
      mapEl.appendChild(ic);
      icons[a.key] = ic;
    });

    // Clicking a room drops an armed icon there.
    Object.keys(rooms).forEach(function (id) {
      rooms[id].addEventListener('click', function () {
        if (armedKey) {
          moveAnimatronic(armedKey, id);
          placeIcon(armedKey, id);
          clearArmed();
        }
      });
    });

    // Park all icons in the office until the tracker reports.
    Object.keys(icons).forEach(function (k) { placeIcon(k, 'office'); });

    // Live tracker: bridge fires 'fnaf3-radar-locations' every ~500 ms.
    // Move each icon to its tracked room (never while it's being dragged).
    window.addEventListener('fnaf3-radar-locations', function (ev) {
      var locs = (ev && ev.detail) || {};
      Object.keys(icons).forEach(function (key) {
        if (dragKey === key) return;
        var info = locs[key];
        if (!info) return;
        var roomId = null;
        if (key === 'springtrap') {
          if (info.location && info.location.indexOf('cam-') === 0) roomId = info.location;
          else if (info.location === 'unviewed') roomId = null; // stay put
        } else {
          if (info.location === 'active') roomId = 'office';
          else if (info.location === 'idle') roomId = null;
        }
        if (roomId) placeIcon(key, roomId);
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
    moveAnimatronic: moveAnimatronic, buildRadar: buildRadar
  };
})();
