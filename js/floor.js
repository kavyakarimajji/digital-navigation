/**
 * floor.js – Department Floor Layout Viewer
 * Renders SVG floor plans for each department (3 floors)
 */

window.CampusFloor = (function () {

  const NS = 'http://www.w3.org/2000/svg';
  const FW = 820, FH = 360;

  const TYPE_COLORS = {
    office:    { fill: 'rgba(99,102,241,.3)',  stroke: '#6366f1', label: '#a5b4fc' },
    lab:       { fill: 'rgba(45,212,191,.2)',  stroke: '#2dd4bf', label: '#5eead4' },
    classroom: { fill: 'rgba(96,165,250,.15)', stroke: '#60a5fa', label: '#93c5fd' },
    faculty:   { fill: 'rgba(251,191,36,.15)', stroke: '#fbbf24', label: '#fcd34d' },
    staircase: { fill: 'rgba(148,163,184,.1)', stroke: '#64748b', label: '#94a3b8' },
  };

  let activeDept = null;
  let activeFloor = 0;
  let highlightRoomId = null;

  function el(tag, attrs = {}) {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  }

  function renderFloor(deptId, floor, highlightRoom) {
    activeDept = deptId; activeFloor = floor; highlightRoomId = highlightRoom || null;
    const building = window.CampusData.getBuildingById(deptId);
    if (!building) return;
    const floorData = building.floors.find(f => f.floor === floor);
    if (!floorData) return;

    const wrapper = document.getElementById('floor-svg-wrapper');
    wrapper.innerHTML = '';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('id', 'floor-svg');
    svg.setAttribute('viewBox', `0 0 ${FW} ${FH}`);
    svg.setAttribute('width', FW); svg.setAttribute('height', FH);
    wrapper.appendChild(svg);

    // Background
    svg.appendChild(el('rect', { x: 0, y: 0, width: FW, height: FH, fill: '#080d11', rx: 12 }));

    // Corridor strip (horizontal)
    svg.appendChild(el('rect', { x: 20, y: 155, width: FW - 40, height: 50, fill: 'rgba(255,255,255,.04)', rx: 4 }));
    const corridorLabel = el('text', { x: FW / 2, y: 183, 'text-anchor': 'middle', fill: '#3d4451', 'font-size': '10', 'font-family': 'Inter,sans-serif', 'letter-spacing': '3' });
    corridorLabel.textContent = '─── CORRIDOR ───';
    svg.appendChild(corridorLabel);

    // Floor title
    const title = el('text', { x: FW / 2, y: 24, 'text-anchor': 'middle', fill: building.color, 'font-size': '13', 'font-weight': '700', 'font-family': 'Inter,sans-serif' });
    title.textContent = `${building.fullName} – ${floorData.label}`;
    svg.appendChild(title);

    // Partition rooms into top row (above corridor) and bottom row
    const topRooms    = floorData.rooms.filter((_, i) => i % 2 === 0);
    const bottomRooms = floorData.rooms.filter((_, i) => i % 2 === 1);

    layoutRoomRow(svg, topRooms, 35, 110, building.color, highlightRoom);     // top row
    layoutRoomRow(svg, bottomRooms, 215, 110, building.color, highlightRoom); // bottom row
  }

  function layoutRoomRow(svg, rooms, startY, rowH, deptColor, highlightRoom) {
    const roomW = Math.min(130, Math.floor((FW - 40) / Math.max(rooms.length, 1)) - 6);
    const totalW = rooms.length * (roomW + 6) - 6;
    let startX = (FW - totalW) / 2;

    rooms.forEach((room, i) => {
      const x = startX + i * (roomW + 6);
      const c = TYPE_COLORS[room.type] || TYPE_COLORS.classroom;
      const isHighlighted = room.id === highlightRoom;

      const g = document.createElementNS(NS, 'g');

      // Shadow
      g.appendChild(el('rect', { x: x + 3, y: startY + 3, width: roomW, height: rowH, rx: 6, fill: 'rgba(0,0,0,.4)' }));
      // Room body
      g.appendChild(el('rect', {
        x, y: startY, width: roomW, height: rowH, rx: 6,
        fill: isHighlighted ? hexToRgba(deptColor, .45) : c.fill,
        stroke: isHighlighted ? deptColor : c.stroke,
        'stroke-width': isHighlighted ? '2.5' : '1.2',
      }));

      // Type icon
      const icons = { office: '🏛️', lab: '🔬', classroom: '📖', faculty: '👩‍🏫', staircase: '🪜' };
      const fo = document.createElementNS(NS, 'foreignObject');
      fo.setAttribute('x', x + roomW / 2 - 12); fo.setAttribute('y', startY + 12);
      fo.setAttribute('width', 24); fo.setAttribute('height', 24);
      fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" style="font-size:16px;text-align:center;">${icons[room.type] || '🚪'}</div>`;
      g.appendChild(fo);

      // Room name
      const nameLines = wrapText(room.name, 14);
      nameLines.forEach((line, li) => {
        const t = el('text', {
          x: x + roomW / 2, y: startY + 50 + li * 14,
          'text-anchor': 'middle',
          fill: isHighlighted ? '#fff' : c.label,
          'font-size': '9', 'font-weight': isHighlighted ? '700' : '500',
          'font-family': 'Inter,sans-serif',
        });
        t.textContent = line;
        g.appendChild(t);
      });

      // Type badge
      const badge = el('text', { x: x + roomW / 2, y: startY + rowH - 8, 'text-anchor': 'middle', fill: c.stroke, 'font-size': '7.5', 'font-family': 'Inter,sans-serif', 'letter-spacing': '0.5' });
      badge.textContent = room.type.toUpperCase();
      g.appendChild(badge);

      svg.appendChild(g);
    });
  }

  function wrapText(text, maxLen) {
    if (text.length <= maxLen) return [text];
    const words = text.split(' ');
    const lines = []; let cur = '';
    words.forEach(w => {
      if ((cur + ' ' + w).trim().length <= maxLen) cur = (cur + ' ' + w).trim();
      else { if (cur) lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  return { renderFloor };
})();
