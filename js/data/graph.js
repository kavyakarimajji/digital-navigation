/**
 * graph.js – Campus navigation graph + BFS/Dijkstra pathfinder
 * Exposed as window.CampusGraph
 */

window.CampusGraph = (function () {

  /*  Node IDs map to visual positions on the SVG campus map.
      Edges store walking distance in metres.                      */

  const NODES = {
    // Facilities
    'main-gate':     { label: 'Main Gate',            x: 400, y: 560 },
    'parking':       { label: 'Parking Area',          x: 180, y: 520 },
    'admin-block':   { label: 'Administrative Block',  x: 400, y: 460 },
    'auditorium':    { label: 'Auditorium',            x: 620, y: 460 },
    'canteen':       { label: 'Canteen',               x: 400, y: 360 },
    'library':       { label: 'Library',               x: 180, y: 360 },
    'sports':        { label: 'Sports Complex',        x: 660, y: 330 },
    'cricket':       { label: 'Cricket Ground',        x: 720, y: 200 },
    'basketball':    { label: 'Basketball Court',      x: 600, y: 200 },
    'volleyball':    { label: 'Volleyball Court',      x: 740, y: 330 },
    // Department entrances
    'ece-entrance':  { label: 'ECE Dept',             x: 120, y: 240 },
    'cse-entrance':  { label: 'CSE Dept',             x: 260, y: 200 },
    'eee-entrance':  { label: 'EEE Dept',             x: 260, y: 300 },
    'mech-entrance': { label: 'Mech Dept',            x: 400, y: 220 },
    'civil-entrance':{ label: 'Civil Dept',           x: 520, y: 240 },
    'it-entrance':   { label: 'IT Dept',              x: 520, y: 320 },
    // Internal floor nodes (all floors of each dept share entrance node for routing simplicity)
    'ece-f0': { label: 'ECE Ground Floor', x: 120, y: 240 },
    'ece-f1': { label: 'ECE 1st Floor',   x: 120, y: 240 },
    'ece-f2': { label: 'ECE 2nd Floor',   x: 120, y: 240 },
    'cse-f0': { label: 'CSE Ground Floor', x: 260, y: 200 },
    'cse-f1': { label: 'CSE 1st Floor',   x: 260, y: 200 },
    'cse-f2': { label: 'CSE 2nd Floor',   x: 260, y: 200 },
    'eee-f0': { label: 'EEE Ground Floor', x: 260, y: 300 },
    'eee-f1': { label: 'EEE 1st Floor',   x: 260, y: 300 },
    'eee-f2': { label: 'EEE 2nd Floor',   x: 260, y: 300 },
    'mech-f0':{ label: 'Mech Ground Floor',x: 400, y: 220 },
    'mech-f1':{ label: 'Mech 1st Floor',  x: 400, y: 220 },
    'mech-f2':{ label: 'Mech 2nd Floor',  x: 400, y: 220 },
    'civil-f0':{ label:'Civil Ground Floor',x:520, y: 240 },
    'civil-f1':{ label:'Civil 1st Floor', x: 520, y: 240 },
    'civil-f2':{ label:'Civil 2nd Floor', x: 520, y: 240 },
    'it-f0':  { label: 'IT Ground Floor', x: 520, y: 320 },
    'it-f1':  { label: 'IT 1st Floor',    x: 520, y: 320 },
    'it-f2':  { label: 'IT 2nd Floor',    x: 520, y: 320 },
    // Internal road junctions
    'junction-south': { label: 'South Junction',  x: 400, y: 500 },
    'junction-mid':   { label: 'Central Junction', x: 400, y: 400 },
    'junction-north': { label: 'North Junction',   x: 400, y: 290 },
    'junction-west':  { label: 'West Junction',    x: 220, y: 350 },
    'junction-east':  { label: 'East Junction',    x: 580, y: 350 },
    'junction-nw':    { label: 'NW Junction',      x: 220, y: 240 },
    'junction-ne':    { label: 'NE Junction',      x: 580, y: 240 },
  };

  // ─── Edges [nodeA, nodeB, distance(m)] ────────────────────────────────────
  const EDGES = [
    // Main road backbone
    ['main-gate',     'junction-south', 60],
    ['junction-south','admin-block',    50],
    ['junction-south','auditorium',     80],
    ['junction-south','parking',       120],
    ['admin-block',   'junction-mid',   50],
    ['auditorium',    'junction-mid',   60],
    ['junction-mid',  'canteen',        40],
    ['junction-mid',  'library',        80],
    ['junction-mid',  'junction-north', 80],
    ['junction-mid',  'junction-west',  80],
    ['junction-mid',  'junction-east',  80],
    ['library',       'junction-west',  30],
    ['junction-west', 'junction-nw',    60],
    ['junction-east', 'junction-ne',    60],
    ['junction-north','junction-nw',    90],
    ['junction-north','junction-ne',    90],
    ['junction-north','mech-entrance',  10],
    // Dept entrances from junctions
    ['junction-nw',   'ece-entrance',   40],
    ['junction-nw',   'cse-entrance',   30],
    ['junction-west', 'eee-entrance',   40],
    ['junction-ne',   'civil-entrance', 30],
    ['junction-east', 'it-entrance',    30],
    ['junction-ne',   'sports',         50],
    ['sports',        'cricket',        80],
    ['sports',        'basketball',     60],
    ['sports',        'volleyball',     40],
    // Dept entrance → floors (stair climb)
    ...['ece','cse','eee','mech','civil','it'].flatMap(d => [
      [`${d}-entrance`, `${d}-f0`, 0],
      [`${d}-f0`,       `${d}-f1`, 20],   // climb stairs ~20m equivalent
      [`${d}-f1`,       `${d}-f2`, 20],
    ]),
  ];

  // ─── Build adjacency list ─────────────────────────────────────────────────
  const _adj = {};
  Object.keys(NODES).forEach(n => (_adj[n] = []));
  EDGES.forEach(([a, b, w]) => {
    if (!_adj[a]) _adj[a] = [];
    if (!_adj[b]) _adj[b] = [];
    _adj[a].push({ to: b, w });
    _adj[b].push({ to: a, w });
  });

  // ─── Dijkstra ─────────────────────────────────────────────────────────────
  function dijkstra(start, end) {
    const dist = {}, prev = {}, visited = new Set();
    Object.keys(NODES).forEach(n => (dist[n] = Infinity));
    dist[start] = 0;
    // Simple priority queue via sorted array
    const pq = [{ node: start, d: 0 }];
    while (pq.length) {
      pq.sort((a, b) => a.d - b.d);
      const { node } = pq.shift();
      if (visited.has(node)) continue;
      visited.add(node);
      if (node === end) break;
      (_adj[node] || []).forEach(({ to, w }) => {
        const nd = dist[node] + w;
        if (nd < dist[to]) { dist[to] = nd; prev[to] = node; pq.push({ node: to, d: nd }); }
      });
    }
    if (!isFinite(dist[end])) return null;
    const path = [];
    let cur = end;
    while (cur !== undefined) { path.unshift(cur); cur = prev[cur]; }
    return { path, distance: dist[end] };
  }

  // ─── Resolve location id → graph node id ─────────────────────────────────
  function resolveNodeId(locationId) {
    if (NODES[locationId]) return locationId;
    // dept floor nodes
    const floorMatch = locationId.match(/^(\w+)-f(\d)$/);
    if (floorMatch) return locationId;
    // dept entrance
    const entMatch = locationId.match(/^(\w+)-entrance$/);
    if (entMatch) return locationId;
    // facility
    if (window.CampusData.getFacilityById(locationId)) return locationId;
    // room → find location record nodeId
    const locs = window.CampusData.getAllLocations();
    const loc = locs.find(l => l.id === locationId);
    return loc ? loc.nodeId : null;
  }

  // ─── Build human-readable step directions ─────────────────────────────────
  function buildDirections(path) {
    const steps = [];
    const label = id => NODES[id] ? NODES[id].label : id;
    for (let i = 0; i < path.length; i++) {
      const cur = path[i];
      const nxt = path[i + 1];
      if (i === 0) { steps.push({ text: `Start at ${label(cur)}`, type: 'start' }); continue; }
      if (!nxt) { steps.push({ text: `You have arrived at ${label(cur)} 🎉`, type: 'arrive' }); continue; }
      // detect floor change
      const floorUp = cur.includes('-f') && nxt.includes('-f');
      if (floorUp) {
        const cf = parseInt(cur.split('-f')[1]);
        const nf = parseInt(nxt.split('-f')[1]);
        steps.push({ text: `Take the staircase to the ${nf === 0 ? 'Ground' : nf === 1 ? '1st' : '2nd'} Floor`, type: 'stairs' });
        continue;
      }
      steps.push({ text: `Walk towards ${label(nxt)}`, type: 'walk' });
    }
    return steps;
  }

  function findPath(fromId, toId) {
    const fromNode = resolveNodeId(fromId);
    const toNode   = resolveNodeId(toId);
    if (!fromNode || !toNode) return null;
    if (fromNode === toNode) return { path: [fromNode], distance: 0, steps: [{ text: 'You are already there!', type: 'arrive' }] };
    const result = dijkstra(fromNode, toNode);
    if (!result) return null;
    result.steps = buildDirections(result.path);
    return result;
  }

  return { NODES, EDGES, findPath, resolveNodeId };
})();
