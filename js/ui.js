/**
 * ui.js – Navigation Controls, Search, Directions UI
 * window.CampusUI
 */

window.CampusUI = (function () {

  let allLocations = [];
  let fromId = '', toId = '';

  // ── Initialise ────────────────────────────────────────────────────────────
  function init() {
    allLocations = window.CampusData.getAllLocations();
    populateDropdowns();
    bindEvents();
    renderDeptCards();
  }

  // ── Populate From / To dropdowns ─────────────────────────────────────────
  function populateDropdowns(filterFn) {
    const locs = filterFn ? allLocations.filter(filterFn) : allLocations;
    const fromSel = document.getElementById('from-select');
    const toSel   = document.getElementById('to-select');
    [fromSel, toSel].forEach((sel, idx) => {
      if (!sel) return;
      const cur = sel.value;
      sel.innerHTML = `<option value="">— Select ${idx === 0 ? 'Starting Location' : 'Destination'} —</option>`;
      const groups = {};
      locs.forEach(l => {
        if (!groups[l.group]) groups[l.group] = [];
        groups[l.group].push(l);
      });
      Object.entries(groups).forEach(([grp, items]) => {
        const og = document.createElement('optgroup');
        og.label = grp;
        items.forEach(l => {
          const opt = document.createElement('option');
          opt.value = l.id;
          opt.textContent = `${l.icon} ${l.label}`;
          og.appendChild(opt);
        });
        sel.appendChild(og);
      });
      if (cur) sel.value = cur;
    });
  }

  // ── Bind events ───────────────────────────────────────────────────────────
  function bindEvents() {
    const findBtn  = document.getElementById('find-path-btn');
    const clearBtn = document.getElementById('clear-btn');
    const fromSel  = document.getElementById('from-select');
    const toSel    = document.getElementById('to-select');

    if (fromSel) fromSel.addEventListener('change', e => { fromId = e.target.value; });
    if (toSel)   toSel.addEventListener('change',   e => { toId   = e.target.value; });
    if (findBtn) findBtn.addEventListener('click', findPath);
    if (clearBtn)clearBtn.addEventListener('click', clearAll);

    // Keyboard: Enter on search
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', onSearchInput);
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') selectNextSuggestion(1);
        if (e.key === 'ArrowUp')   selectNextSuggestion(-1);
        if (e.key === 'Enter')     acceptTopSuggestion();
        if (e.key === 'Escape')    closeSuggestions();
      });
      document.addEventListener('click', e => {
        if (!e.target.closest('.search-wrapper')) closeSuggestions();
      });
    }
  }

  // ── Find Path ─────────────────────────────────────────────────────────────
  function findPath() {
    const fSel = document.getElementById('from-select');
    const tSel = document.getElementById('to-select');
    fromId = fSel ? fSel.value : fromId;
    toId   = tSel ? tSel.value : toId;

    if (!fromId || !toId) {
      showToast('⚠️ Please select both a starting location and a destination.', 'error');
      return;
    }
    if (fromId === toId) {
      showToast('ℹ️ You are already there!', 'info');
      return;
    }

    const result = window.CampusGraph.findPath(fromId, toId);
    if (!result) {
      showToast('❌ No path found between these locations.', 'error');
      return;
    }

    // Draw route on map
    window.CampusMap.drawRoute(result.path);

    // Render directions
    renderDirections(result);

    // If destination is inside a building, show floor viewer
    const destLoc = allLocations.find(l => l.id === toId);
    if (destLoc && destLoc.deptId !== undefined) {
      showFloorViewer(destLoc.deptId, destLoc.floor || 0, destLoc.id);
    }

    showToast(`✅ Route found! ~${result.distance}m walking distance.`, 'success');
  }

  // ── Render step-by-step directions ────────────────────────────────────────
  function renderDirections(result) {
    const panel = document.getElementById('directions-panel');
    const list  = document.getElementById('direction-steps');
    const distBadge = document.getElementById('dist-badge');
    if (!panel || !list) return;

    list.innerHTML = '';
    result.steps.forEach((step, i) => {
      const li = document.createElement('li');
      li.className = 'direction-step';
      const isLast = i === result.steps.length - 1;
      const numEl = document.createElement('span');
      numEl.className = `step-num${isLast ? ' last' : ''}`;
      numEl.textContent = isLast ? '✓' : i + 1;
      const txt = document.createElement('span');
      txt.className = 'step-text';
      txt.textContent = step.text;
      li.appendChild(numEl); li.appendChild(txt);
      list.appendChild(li);
    });

    if (distBadge) distBadge.textContent = `~${result.distance}m`;
    panel.classList.add('visible');
    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ── Floor viewer ─────────────────────────────────────────────────────────
  function showFloorViewer(deptId, floor, roomId) {
    const viewer = document.getElementById('floor-viewer');
    if (!viewer) return;
    viewer.classList.add('visible');
    updateFloorTitle(deptId);
    setActiveFloorTab(floor);
    window.CampusFloor.renderFloor(deptId, floor, roomId);
    viewer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function updateFloorTitle(deptId) {
    const building = window.CampusData.getBuildingById(deptId);
    const titleEl = document.getElementById('floor-viewer-title');
    if (titleEl && building) titleEl.textContent = `${building.icon} ${building.fullName} – Floor Plan`;
    // Rebuild floor tabs
    const tabsEl = document.getElementById('floor-tabs');
    if (!tabsEl || !building) return;
    tabsEl.innerHTML = '';
    building.floors.forEach(fl => {
      const btn = document.createElement('button');
      btn.className = 'floor-tab';
      btn.textContent = fl.label;
      btn.dataset.floor  = fl.floor;
      btn.dataset.deptId = deptId;
      btn.addEventListener('click', () => {
        document.querySelectorAll('.floor-tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        window.CampusFloor.renderFloor(deptId, fl.floor);
      });
      tabsEl.appendChild(btn);
    });
  }

  function setActiveFloorTab(floor) {
    document.querySelectorAll('.floor-tab').forEach(b => {
      b.classList.toggle('active', parseInt(b.dataset.floor) === floor);
    });
  }

  // ── Search ────────────────────────────────────────────────────────────────
  let suggestionIndex = -1;

  function onSearchInput(e) {
    const q = e.target.value.trim().toLowerCase();
    const box = document.getElementById('search-suggestions');
    if (!box) return;
    if (!q) { closeSuggestions(); return; }

    const matches = allLocations.filter(l => l.label.toLowerCase().includes(q) || l.group.toLowerCase().includes(q)).slice(0, 10);
    if (!matches.length) { closeSuggestions(); return; }

    box.innerHTML = '';
    matches.forEach(loc => {
      const div = document.createElement('div');
      div.className = 'suggestion-item';
      div.dataset.locId = loc.id;
      div.innerHTML = `<span class="sug-icon">${loc.icon}</span><span class="sug-label">${loc.label}</span><span class="sug-sub">${loc.group.split('–')[0].trim()}</span>`;
      div.addEventListener('click', () => selectSuggestion(loc));
      box.appendChild(div);
    });
    box.classList.add('open');
    suggestionIndex = -1;
  }

  function selectNextSuggestion(dir) {
    const items = document.querySelectorAll('.suggestion-item');
    if (!items.length) return;
    items.forEach(i => i.classList.remove('active-suggestion'));
    suggestionIndex = Math.max(0, Math.min(items.length - 1, suggestionIndex + dir));
    items[suggestionIndex].classList.add('active-suggestion');
  }

  function acceptTopSuggestion() {
    const items = document.querySelectorAll('.suggestion-item');
    const idx = suggestionIndex >= 0 ? suggestionIndex : 0;
    if (items[idx]) items[idx].click();
  }

  function selectSuggestion(loc) {
    document.getElementById('search-input').value = loc.label;
    closeSuggestions();
    // Pre-fill the destination dropdown
    const toSel = document.getElementById('to-select');
    if (toSel) { toSel.value = loc.id; toId = loc.id; }
    showToast(`📍 Destination set to: ${loc.label}`, 'info');
  }

  function closeSuggestions() {
    const box = document.getElementById('search-suggestions');
    if (box) box.classList.remove('open');
    suggestionIndex = -1;
  }

  // ── Dept quick cards ─────────────────────────────────────────────────────
  function renderDeptCards() {
    const grid = document.getElementById('dept-quick-grid');
    if (!grid) return;
    grid.innerHTML = '';
    window.CampusData.DEPARTMENTS.forEach(d => {
      const card = document.createElement('div');
      card.className = 'dept-card';
      card.innerHTML = `<span class="dept-icon">${d.icon}</span>${d.name}`;
      card.title = d.fullName;
      card.addEventListener('click', () => {
        const toSel = document.getElementById('to-select');
        if (toSel) { toSel.value = `${d.id}-entrance`; toId = `${d.id}-entrance`; }
        showFloorViewer(d.id, 0);
        showToast(`🏗️ Showing ${d.fullName}`, 'info');
      });
      grid.appendChild(card);
    });
  }

  // ── Map building click ────────────────────────────────────────────────────
  function onMapBuildingClick(buildingId) {
    const dept = window.CampusData.getBuildingById(buildingId);
    if (dept) {
      showFloorViewer(buildingId, 0);
      const toSel = document.getElementById('to-select');
      if (toSel) { toSel.value = `${buildingId}-entrance`; toId = `${buildingId}-entrance`; }
    }
    const fac = window.CampusData.getFacilityById(buildingId);
    if (fac) {
      const toSel = document.getElementById('to-select');
      if (toSel) { toSel.value = buildingId; toId = buildingId; }
      showToast(`📍 Destination set to: ${fac.name}`, 'info');
    }
  }

  // ── Clear All ─────────────────────────────────────────────────────────────
  function clearAll() {
    document.getElementById('from-select').value = '';
    document.getElementById('to-select').value = '';
    document.getElementById('search-input').value = '';
    const panel = document.getElementById('directions-panel');
    if (panel) panel.classList.remove('visible');
    const viewer = document.getElementById('floor-viewer');
    if (viewer) viewer.classList.remove('visible');
    window.CampusMap.clearRoute();
    fromId = ''; toId = '';
    showToast('🗑️ Cleared.', 'info');
  }

  // ── Toast Notification ────────────────────────────────────────────────────
  function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = 'fadeOut .3s ease forwards';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  return { init, findPath, showFloorViewer, onMapBuildingClick, showToast, populateDropdowns };
})();
