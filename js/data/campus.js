/**
 * campus.js – Complete campus data store
 * All room/facility data. Loaded into window.CampusData
 */

window.CampusData = (function () {
  // ─── Departments ────────────────────────────────────────────────────────────
  const DEPARTMENTS = [
    { id: 'ece', name: 'ECE', fullName: 'Electronics & Communication Engineering', color: '#f472b6', icon: '📡' },
    { id: 'cse', name: 'CSE', fullName: 'Computer Science Engineering',            color: '#60a5fa', icon: '💻' },
    { id: 'eee', name: 'EEE', fullName: 'Electrical & Electronics Engineering',    color: '#fbbf24', icon: '⚡' },
    { id: 'mech',name: 'Mechanical', fullName: 'Mechanical Engineering',           color: '#a78bfa', icon: '⚙️' },
    { id: 'civil',name: 'Civil',  fullName: 'Civil Engineering',                   color: '#34d399', icon: '🏗️' },
    { id: 'it',  name: 'IT',     fullName: 'Information Technology',               color: '#2dd4bf', icon: '🖥️' },
  ];

  // ─── Generate floor data for every department ────────────────────────────────
  function generateFloor(deptId, deptName, floor) {
    const f = floor === 0 ? 'Ground' : `${floor}st/2nd`;
    const rooms = [];
    // Office (only ground)
    if (floor === 0) rooms.push({ id: `${deptId}-office`, name: 'Department Office', type: 'office' });
    // Faculty rooms
    rooms.push({ id: `${deptId}-f${floor}-fr1`, name: `Faculty Room ${floor + 1}A`, type: 'faculty' });
    rooms.push({ id: `${deptId}-f${floor}-fr2`, name: `Faculty Room ${floor + 1}B`, type: 'faculty' });
    // Labs (4 per floor)
    for (let l = 1; l <= 4; l++) {
      rooms.push({ id: `${deptId}-lab${floor * 4 + l}`, name: `${deptName} Lab ${floor * 4 + l}`, type: 'lab' });
    }
    // Classrooms (6 ground, 8 on others)
    const crCount = floor === 0 ? 6 : 8;
    for (let c = 1; c <= crCount; c++) {
      const num = floor * 100 + c + 100;
      rooms.push({ id: `${deptId}-cr${num}`, name: `Classroom ${num}`, type: 'classroom' });
    }
    // Staircase
    rooms.push({ id: `${deptId}-f${floor}-stair`, name: 'Staircase', type: 'staircase' });
    return { floor, label: floor === 0 ? 'Ground Floor' : `${floor === 1 ? '1st' : '2nd'} Floor`, rooms };
  }

  // Build department buildings
  const BUILDINGS = DEPARTMENTS.map(d => ({
    ...d,
    floors: [0, 1, 2].map(f => generateFloor(d.id, d.name, f)),
  }));

  // ─── Campus Facilities ─────────────────────────────────────────────────────
  const FACILITIES = [
    { id: 'main-gate',   name: 'Main Gate',          icon: '🏛️', type: 'gate' },
    { id: 'admin-block', name: 'Administrative Block',icon: '🏢', type: 'admin' },
    { id: 'canteen',     name: 'Canteen',             icon: '🍽️', type: 'food' },
    { id: 'library',     name: 'Library',             icon: '📚', type: 'academic' },
    { id: 'auditorium',  name: 'Auditorium',          icon: '🎭', type: 'event' },
    { id: 'sports',      name: 'Sports Complex',      icon: '🏟️', type: 'sports' },
    { id: 'cricket',     name: 'Cricket Ground',      icon: '🏏', type: 'sports' },
    { id: 'basketball',  name: 'Basketball Court',    icon: '🏀', type: 'sports' },
    { id: 'volleyball',  name: 'Volleyball Court',    icon: '🏐', type: 'sports' },
    { id: 'parking',     name: 'Parking Area',        icon: '🅿️', type: 'utility' },
  ];

  // ─── Flatten all locations (for dropdowns / search) ───────────────────────
  function getAllLocations() {
    const locs = [];
    // Facilities
    FACILITIES.forEach(f => {
      locs.push({ id: f.id, label: f.name, group: 'Facilities', icon: f.icon, type: f.type, nodeId: f.id });
    });
    // Department entrances
    BUILDINGS.forEach(b => {
      locs.push({ id: `${b.id}-entrance`, label: `${b.name} Department`, group: 'Department Entrances', icon: b.icon, type: 'entrance', deptId: b.id, nodeId: `${b.id}-entrance` });
      // Rooms by floor
      b.floors.forEach(fl => {
        fl.rooms.forEach(r => {
          locs.push({
            id: r.id, label: r.name, group: `${b.fullName} – ${fl.label}`,
            icon: r.type === 'lab' ? '🔬' : r.type === 'classroom' ? '📖' : r.type === 'office' ? '🏛️' : r.type === 'faculty' ? '👩‍🏫' : '🪜',
            type: r.type, deptId: b.id, floor: fl.floor,
            nodeId: `${b.id}-f${fl.floor}`,
          });
        });
      });
    });
    return locs;
  }

  function getBuildingById(id) { return BUILDINGS.find(b => b.id === id); }
  function getFacilityById(id) { return FACILITIES.find(f => f.id === id); }

  return { DEPARTMENTS, BUILDINGS, FACILITIES, getAllLocations, getBuildingById, getFacilityById };
})();
