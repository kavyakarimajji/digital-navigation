/**
 * map.js – SVG Campus Map Renderer
 * Draws the campus layout and animates navigation routes
 */

window.CampusMap = (function () {

  const SVG_W = 900, SVG_H = 620;
  const NS = 'http://www.w3.org/2000/svg';
  let svgEl = null;
  let routeLayer = null;

  // ── Building/Facility visual definitions ─────────────────────────────────
  const BUILDINGS_VIZ = [
    // Departments
    { id: 'ece',  x:  60, y: 175, w: 120, h: 80, color: '#f472b6', label: 'ECE', icon: '📡' },
    { id: 'cse',  x: 210, y: 145, w: 120, h: 80, color: '#60a5fa', label: 'CSE', icon: '💻' },
    { id: 'eee',  x: 210, y: 255, w: 120, h: 80, color: '#fbbf24', label: 'EEE', icon: '⚡' },
    { id: 'mech', x: 345, y: 165, w: 120, h: 80, color: '#a78bfa', label: 'Mech', icon: '⚙️' },
    { id: 'civil',x: 480, y: 185, w: 120, h: 80, color: '#34d399', label: 'Civil', icon: '🏗️' },
    { id: 'it',   x: 480, y: 285, w: 120, h: 70, color: '#2dd4bf', label: 'IT', icon: '🖥️' },
    // Facilities
    { id: 'library',     x:  60, y: 310, w: 110, h: 60, color: '#f97316', label: 'Library', icon: '📚' },
    { id: 'canteen',     x: 345, y: 310, w: 110, h: 60, color: '#10b981', label: 'Canteen', icon: '🍽️' },
    { id: 'admin-block', x: 325, y: 420, w: 140, h: 60, color: '#6366f1', label: 'Admin', icon: '🏢' },
    { id: 'auditorium',  x: 490, y: 415, w: 130, h: 65, color: '#ec4899', label: 'Auditorium', icon: '🎭' },
    { id: 'parking',     x:  60, y: 450, w: 110, h: 60, color: '#78716c', label: 'Parking', icon: '🅿️' },
    { id: 'sports',      x: 640, y: 290, w: 120, h: 60, color: '#22d3ee', label: 'Sports\nComplex', icon: '🏟️' },
    { id: 'cricket',     x: 670, y: 165, w: 130, h: 70, color: '#84cc16', label: 'Cricket', icon: '🏏' },
    { id: 'basketball',  x: 540, y: 130, w: 120, h: 60, color: '#f59e0b', label: 'Basketball', icon: '🏀' },
    { id: 'volleyball',  x: 680, y: 375, w: 110, h: 55, color: '#fb923c', label: 'Volleyball', icon: '🏐' },
    { id: 'main-gate',   x: 370, y: 540, w: 120, h: 50, color: '#94a3b8', label: 'Main Gate', icon: '🏛️' },
  ];

  // ── Road network (visual paths on map) ───────────────────────────────────
  const ROADS = [
    // Main vertical road
    'M 430 540 L 430 100',
    // Horizontal east-west
    'M 100 380 L 780 380',
    // Upper east-west
    'M 100 260 L 650 260',
    // South junction laterals
    'M 430 480 L 200 480 L 200 380',
    'M 430 480 L 640 480 L 640 380',
    // Library spur
    'M 200 380 L 200 260',
    'M 200 260 L 120 260',
    // NW junction
    'M 275 260 L 430 260',
    // NE area
    'M 540 260 L 700 260',
    // Sports area
    'M 640 380 L 700 380 L 700 250',
  ];

  // ── Node → visual position (for route drawing) ──────────────────────────
  const NODE_POS = {};
  (function buildNodePos() {
    // Map graph nodes to SVG coordinates
    const G = window.CampusGraph.NODES;
    Object.entries(G).forEach(([id, n]) => {
      // Scale from graph coord space to SVG
      NODE_POS[id] = { x: n.x, y: n.y };
    });
  });

  function init() {
    svgEl = document.getElementById('campus-svg');
    if (!svgEl) return;
    // Coordinate system
    svgEl.setAttribute('viewBox', `0 0 ${SVG_W} ${SVG_H}`);

    const G = window.CampusGraph.NODES;
    Object.entries(G).forEach(([id, n]) => { NODE_POS[id] = { x: n.x, y: n.y }; });

    drawBackground();
    drawRoads();
    drawBuildings();
    routeLayer = document.createElementNS(NS, 'g');
    routeLayer.setAttribute('id', 'route-layer');
    svgEl.appendChild(routeLayer);
    drawNodeDots();
  }

  function el(tag, attrs = {}) {
    const e = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  }

  function drawBackground() {
    // Grass
    svgEl.appendChild(el('rect', { x: 0, y: 0, width: SVG_W, height: SVG_H, fill: '#0f1f14', rx: 0 }));
    // Grass patches
    [[60,130,860,400]].forEach(([x,y,w,h]) =>
      svgEl.appendChild(el('rect', { x, y, width: w, height: h, fill: '#0d2010', rx: 8, opacity: .6 }))
    );
  }

  function drawRoads() {
    const rg = document.createElementNS(NS, 'g');
    rg.setAttribute('id', 'roads');
    ROADS.forEach(d => {
      // Road shadow
      const shadow = el('path', { d, stroke: '#1a1a1a', 'stroke-width': 24, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      rg.appendChild(shadow);
      // Road fill
      const road = el('path', { d, stroke: '#2a2a35', 'stroke-width': 18, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      rg.appendChild(road);
      // Center line
      const line = el('path', { d, stroke: '#3a3a50', 'stroke-width': 1.5, fill: 'none', 'stroke-dasharray': '8 8', 'stroke-linecap': 'round' });
      rg.appendChild(line);
    });
    svgEl.appendChild(rg);
  }

  function drawBuildings() {
    const bg = document.createElementNS(NS, 'g');
    bg.setAttribute('id', 'buildings');
    BUILDINGS_VIZ.forEach(b => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('id', `bldg-${b.id}`);
      g.style.cursor = 'pointer';

      // Shadow
      const shadow = el('rect', { x: b.x + 4, y: b.y + 4, width: b.w, height: b.h, rx: 8, fill: 'rgba(0,0,0,.5)' });
      g.appendChild(shadow);
      // Body
      const rect = el('rect', {
        x: b.x, y: b.y, width: b.w, height: b.h, rx: 8,
        fill: hexToRgba(b.color, 0.18),
        stroke: b.color,
        'stroke-width': 1.8,
      });
      g.appendChild(rect);
      // Icon
      const fo = document.createElementNS(NS, 'foreignObject');
      fo.setAttribute('x', b.x + b.w / 2 - 14);
      fo.setAttribute('y', b.y + 8);
      fo.setAttribute('width', 28); fo.setAttribute('height', 28);
      fo.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml" style="font-size:20px;text-align:center;line-height:28px;">${b.icon}</div>`;
      g.appendChild(fo);
      // Label
      const labelLines = b.label.split('\n');
      labelLines.forEach((line, i) => {
        const t = el('text', {
          x: b.x + b.w / 2,
          y: b.y + b.h - (labelLines.length - i) * 14 - 4,
          'text-anchor': 'middle',
          fill: b.color,
          'font-size': '11',
          'font-weight': '700',
          'font-family': 'Inter, sans-serif',
        });
        t.textContent = line;
        g.appendChild(t);
      });

      // Click handler
      g.addEventListener('click', () => onBuildingClick(b.id));
      g.addEventListener('mouseenter', () => rect.setAttribute('fill', hexToRgba(b.color, 0.35)));
      g.addEventListener('mouseleave', () => rect.setAttribute('fill', hexToRgba(b.color, 0.18)));

      bg.appendChild(g);
    });
    svgEl.appendChild(bg);
  }

  function drawNodeDots() {
    const ng = document.createElementNS(NS, 'g');
    ng.setAttribute('id', 'node-dots');
    const G = window.CampusGraph.NODES;
    Object.entries(G).forEach(([id, n]) => {
      if (id.includes('junction') || id.includes('-f')) {
        const c = el('circle', { cx: n.x, cy: n.y, r: id.includes('junction') ? 4 : 3,
          fill: id.includes('junction') ? '#3d4451' : 'none', opacity: .7 });
        ng.appendChild(c);
      }
    });
    svgEl.appendChild(ng);
  }

  // ── Route Highlighting ────────────────────────────────────────────────────
  function clearRoute() {
    if (!routeLayer) return;
    while (routeLayer.firstChild) routeLayer.removeChild(routeLayer.firstChild);
    // Reset building highlights
    document.querySelectorAll('[id^="bldg-"]').forEach(g => {
      const rect = g.querySelector('rect:nth-child(2)');
      if (rect) {
        const bviz = BUILDINGS_VIZ.find(b => `bldg-${b.id}` === g.id);
        if (bviz) rect.setAttribute('fill', hexToRgba(bviz.color, 0.18));
      }
    });
  }

  function drawRoute(path) {
    clearRoute();
    if (!path || path.length < 2) return;

    // Build coordinate list
    const pts = path.map(nodeId => NODE_POS[nodeId] || { x: 0, y: 0 }).filter(p => p.x || p.y);
    if (pts.length < 2) return;

    // Glow shadow
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const glow = el('path', { d, stroke: '#2dd4bf', 'stroke-width': 10, fill: 'none', opacity: .15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    routeLayer.appendChild(glow);

    // Main animated route
    const route = el('path', {
      d, stroke: '#2dd4bf', 'stroke-width': 4, fill: 'none',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      class: 'route-path',
    });
    routeLayer.appendChild(route);

    // Start marker
    const sp = pts[0];
    const startCircle = el('circle', { cx: sp.x, cy: sp.y, r: 8, fill: '#60a5fa', stroke: '#fff', 'stroke-width': 2 });
    const startText   = el('text', { x: sp.x, y: sp.y - 14, 'text-anchor': 'middle', fill: '#60a5fa', 'font-size': '10', 'font-weight': '700', 'font-family': 'Inter,sans-serif' });
    startText.textContent = 'FROM';
    routeLayer.appendChild(startCircle); routeLayer.appendChild(startText);

    // End marker
    const ep = pts[pts.length - 1];
    const endCircle = el('circle', { cx: ep.x, cy: ep.y, r: 8, fill: '#4ade80', stroke: '#fff', 'stroke-width': 2 });
    const endText   = el('text', { x: ep.x, y: ep.y - 14, 'text-anchor': 'middle', fill: '#4ade80', 'font-size': '10', 'font-weight': '700', 'font-family': 'Inter,sans-serif' });
    endText.textContent = 'DEST';
    routeLayer.appendChild(endCircle); routeLayer.appendChild(endText);

    // Highlight destination building
    const destNodeId = path[path.length - 1];
    const deptId = destNodeId.replace(/-entrance$/, '').replace(/-f\d$/, '');
    const bldgEl = document.getElementById(`bldg-${deptId}`);
    if (bldgEl) {
      const bviz = BUILDINGS_VIZ.find(b => b.id === deptId);
      if (bviz) {
        const rect = bldgEl.querySelector('rect:nth-child(2)');
        if (rect) rect.setAttribute('fill', hexToRgba(bviz.color, 0.55));
      }
    }
  }

  function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function onBuildingClick(id) {
    // Let global UI handle this
    if (window.CampusUI) window.CampusUI.onMapBuildingClick(id);
  }

  return { init, drawRoute, clearRoute, BUILDINGS_VIZ };
})();
