/**
 * admin.js  –  Admin Panel Logic (Firebase-backed)
 * Auth    : admin / campus2024  (sessionStorage)
 * Storage : Firestore (primary) + localStorage (fallback/cache)
 *
 * Works whether or not firebase.js has finished loading yet,
 * by waiting for the "firebaseReady" event before syncing.
 */

(function () {

  /* ── Credentials ──────────────────────────────────────────────────────── */
  const ADMIN_USER = 'admin';
  const ADMIN_PASS = 'campus2024';
  const LS_KEY     = 'campusAdminData';

  /* ── Local cache ──────────────────────────────────────────────────────── */
  let adminData = JSON.parse(localStorage.getItem(LS_KEY) || 'null') || {
    departments: window.CampusData.DEPARTMENTS.map(d => ({ ...d })),
    facilities:  window.CampusData.FACILITIES.map(f => ({ ...f })),
    customRooms: [],
  };

  let FB = null; // will be set to window.FirebaseDB once ready

  /* ── Persist to localStorage ──────────────────────────────────────────── */
  function saveLocal() {
    localStorage.setItem(LS_KEY, JSON.stringify(adminData));
  }

  /* ── Firebase helpers (safe wrappers, silently skip if FB not ready) ──── */
  async function fbSaveDept(d) {
    if (!FB) return;
    try { await FB.save(FB.COLS.departments, d.id, d); } catch (e) { console.warn('Firestore write failed:', e); }
  }
  async function fbDeleteDept(id) {
    if (!FB) return;
    try { await FB.remove(FB.COLS.departments, id); } catch (e) { console.warn('Firestore delete failed:', e); }
  }
  async function fbSaveFacility(f) {
    if (!FB) return;
    try { await FB.save(FB.COLS.facilities, f.id, f); } catch (e) { console.warn('Firestore write failed:', e); }
  }
  async function fbDeleteFacility(id) {
    if (!FB) return;
    try { await FB.remove(FB.COLS.facilities, id); } catch (e) { console.warn('Firestore delete failed:', e); }
  }
  async function fbAddRoom(room) {
    if (!FB) return null;
    try { return await FB.add(FB.COLS.rooms, room); } catch (e) { console.warn('Firestore write failed:', e); return null; }
  }
  async function fbDeleteRoom(firestoreId) {
    if (!FB) return;
    try { await FB.remove(FB.COLS.rooms, firestoreId); } catch (e) { console.warn('Firestore delete failed:', e); }
  }

  /* ── Pull data FROM Firestore into local cache ────────────────────────── */
  async function syncFromFirestore() {
    if (!FB) return;
    try {
      const [depts, facs, rooms] = await Promise.all([
        FB.getAll(FB.COLS.departments),
        FB.getAll(FB.COLS.facilities),
        FB.getAll(FB.COLS.rooms),
      ]);
      if (depts.length)  adminData.departments = depts.map(({ _id, updatedAt, createdAt, ...rest }) => rest);
      if (facs.length)   adminData.facilities  = facs.map(({ _id, updatedAt, createdAt, ...rest }) => rest);
      if (rooms.length)  adminData.customRooms = rooms.map(r => ({ ...r }));
      saveLocal();
      console.log('✅ Synced from Firestore.');
    } catch (e) {
      console.warn('Firestore read failed, using localStorage:', e);
    }
  }

  /* ── Seed Firestore if first time ────────────────────────────────────────*/
  async function seedFirestore() {
    if (!FB) return;
    try {
      await FB.seedIfEmpty(FB.COLS.departments, window.CampusData.DEPARTMENTS.map(d => ({ id: d.id, ...d })));
      await FB.seedIfEmpty(FB.COLS.facilities,  window.CampusData.FACILITIES.map(f => ({ id: f.id, ...f })));
    } catch (e) {
      console.warn('Firestore seed error:', e);
    }
  }

  /* ── Firebase ready callback ─────────────────────────────────────────── */
  async function onFirebaseReady() {
    FB = window.FirebaseDB;
    updateFirebaseStatus(true);
    await seedFirestore();
    await syncFromFirestore();
    if (checkLogin()) loadDashboard(); // re-render with fresh Firestore data
  }

  window.addEventListener('firebaseReady', onFirebaseReady, { once: true });
  // Also try immediately in case firebase.js already ran
  if (window.FirebaseDB) onFirebaseReady();

  /* ── Firebase status indicator ───────────────────────────────────────── */
  function updateFirebaseStatus(connected) {
    const el = document.getElementById('firebase-status');
    if (!el) return;
    el.textContent   = connected ? '🟢 Firebase Connected' : '🔴 Firebase Offline (localStorage)';
    el.style.color   = connected ? 'var(--success)'        : 'var(--danger)';
  }

  /* ═══════════════════════════════════════════════════════════════════════
     AUTH
  ═══════════════════════════════════════════════════════════════════════ */
  function checkLogin() { return sessionStorage.getItem('adminLoggedIn') === '1'; }

  function showLogin() {
    document.getElementById('login-section').style.display = 'flex';
    document.getElementById('dashboard-section').style.display = 'none';
  }
  function showDashboard() {
    document.getElementById('login-section').style.display = 'none';
    document.getElementById('dashboard-section').style.display = 'block';
    loadDashboard();
  }

  document.getElementById('login-btn').addEventListener('click', () => {
    const u = document.getElementById('admin-user').value.trim();
    const p = document.getElementById('admin-pass').value;
    if (u === ADMIN_USER && p === ADMIN_PASS) {
      sessionStorage.setItem('adminLoggedIn', '1');
      showDashboard();
      toast('✅ Welcome, Administrator!', 'success');
    } else {
      toast('❌ Invalid credentials. Try admin / campus2024', 'error');
      document.getElementById('admin-pass').value = '';
    }
  });
  document.getElementById('admin-pass').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('login-btn').click();
  });

  document.getElementById('logout-btn').addEventListener('click', () => {
    sessionStorage.removeItem('adminLoggedIn');
    showLogin();
    toast('👋 Logged out.', 'info');
  });

  /* ═══════════════════════════════════════════════════════════════════════
     TABS
  ═══════════════════════════════════════════════════════════════════════ */
  document.querySelectorAll('.admin-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  /* ═══════════════════════════════════════════════════════════════════════
     DASHBOARD
  ═══════════════════════════════════════════════════════════════════════ */
  function loadDashboard() {
    renderDeptTable();
    renderFacilitiesTable();
    renderCustomRoomsTable();
    populateDeptDropdown();
    updateStats();
  }

  function updateStats() {
    document.getElementById('stat-depts').textContent       = adminData.departments.length;
    document.getElementById('stat-facilities').textContent  = adminData.facilities.length;
    document.getElementById('stat-rooms').textContent       = adminData.customRooms.length;
  }

  /* ═══════════════════════════════════════════════════════════════════════
     DEPARTMENTS TAB
  ═══════════════════════════════════════════════════════════════════════ */
  function renderDeptTable() {
    const tbody = document.querySelector('#dept-table tbody');
    tbody.innerHTML = '';
    adminData.departments.forEach((d, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${d.icon || '🏫'}</td>
        <td><strong>${d.name}</strong></td>
        <td>${d.fullName}</td>
        <td><span class="color-dot" style="background:${d.color}"></span> ${d.color}</td>
        <td>
          <button class="btn btn-sm btn-ghost" onclick="editDept(${i})">Edit</button>
          <button class="btn btn-sm btn-danger" onclick="deleteDept(${i})">Delete</button>
        </td>`;
      tbody.appendChild(tr);
    });
  }

  window.editDept = async function (i) {
    const d       = adminData.departments[i];
    const name     = prompt('Department Short Name:', d.name);     if (!name)     return;
    const fullName = prompt('Full Name:', d.fullName);             if (!fullName) return;
    const color    = prompt('Color (hex):', d.color);
    adminData.departments[i] = { ...d, name: name.trim(), fullName: fullName.trim(), color: color || d.color };
    saveLocal();
    await fbSaveDept(adminData.departments[i]);
    renderDeptTable(); updateStats();
    toast('✅ Department updated & synced to Firebase.', 'success');
  };

  window.deleteDept = async function (i) {
    if (!confirm('Delete this department?')) return;
    const d = adminData.departments[i];
    adminData.departments.splice(i, 1);
    saveLocal();
    await fbDeleteDept(d.id);
    renderDeptTable(); updateStats();
    toast('🗑️ Department removed.', 'info');
  };

  document.getElementById('add-dept-btn').addEventListener('click', async () => {
    const name     = prompt('Short Name (e.g. MBA):');    if (!name)     return;
    const fullName = prompt('Full Name:');                 if (!fullName) return;
    const color    = prompt('Color hex (e.g. #ff6b6b):', '#60a5fa');
    const icon     = prompt('Emoji icon:', '🏫');
    const newDept  = { id: name.toLowerCase().replace(/\s+/g,'-'), name: name.trim(), fullName: fullName.trim(), color: color || '#60a5fa', icon: icon || '🏫' };
    adminData.departments.push(newDept);
    saveLocal();
    await fbSaveDept(newDept);
    renderDeptTable(); updateStats(); populateDeptDropdown();
    toast('✅ Department added & saved to Firebase!', 'success');
  });

  /* ═══════════════════════════════════════════════════════════════════════
     FACILITIES TAB
  ═══════════════════════════════════════════════════════════════════════ */
  function renderFacilitiesTable() {
    const tbody = document.querySelector('#facility-table tbody');
    tbody.innerHTML = '';
    adminData.facilities.forEach((f, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${f.icon || '🏛️'}</td>
        <td>${f.name}</td>
        <td>${f.type}</td>
        <td>
          <button class="btn btn-sm btn-ghost" onclick="editFacility(${i})">Edit</button>
          <button class="btn btn-sm btn-danger" onclick="deleteFacility(${i})">Delete</button>
        </td>`;
      tbody.appendChild(tr);
    });
  }

  window.editFacility = async function (i) {
    const f    = adminData.facilities[i];
    const name = prompt('Facility Name:', f.name);   if (!name) return;
    const type = prompt('Type:', f.type);
    const icon = prompt('Emoji:', f.icon);
    adminData.facilities[i] = { ...f, name: name.trim(), type: type || f.type, icon: icon || f.icon };
    saveLocal();
    await fbSaveFacility(adminData.facilities[i]);
    renderFacilitiesTable();
    toast('✅ Facility updated & synced to Firebase.', 'success');
  };

  window.deleteFacility = async function (i) {
    if (!confirm('Delete this facility?')) return;
    const f = adminData.facilities[i];
    adminData.facilities.splice(i, 1);
    saveLocal();
    await fbDeleteFacility(f.id);
    renderFacilitiesTable(); updateStats();
    toast('🗑️ Facility removed.', 'info');
  };

  document.getElementById('add-facility-btn').addEventListener('click', async () => {
    const name = prompt('Facility Name:');  if (!name) return;
    const type = prompt('Type:', 'utility');
    const icon = prompt('Emoji:', '🏛️');
    const newFac = { id: name.toLowerCase().replace(/\s+/g,'-'), name: name.trim(), type: type || 'utility', icon: icon || '🏛️' };
    adminData.facilities.push(newFac);
    saveLocal();
    await fbSaveFacility(newFac);
    renderFacilitiesTable(); updateStats();
    toast('✅ Facility added & saved to Firebase!', 'success');
  });

  /* ═══════════════════════════════════════════════════════════════════════
     CUSTOM ROOMS TAB
  ═══════════════════════════════════════════════════════════════════════ */
  function renderCustomRoomsTable() {
    const tbody = document.querySelector('#rooms-table tbody');
    tbody.innerHTML = '';
    adminData.customRooms.forEach((r, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${(r.deptId || '').toUpperCase()}</td>
        <td>${r.name}</td>
        <td>${r.type}</td>
        <td>Floor ${r.floor}</td>
        <td><button class="btn btn-sm btn-danger" onclick="deleteRoom(${i})">Delete</button></td>`;
      tbody.appendChild(tr);
    });
  }

  function populateDeptDropdown() {
    const sel = document.getElementById('room-dept-sel');
    if (!sel) return;
    sel.innerHTML = '<option value="">— Choose Department —</option>';
    adminData.departments.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.id; opt.textContent = d.name;
      sel.appendChild(opt);
    });
  }

  document.getElementById('add-room-btn').addEventListener('click', async () => {
    const deptId = document.getElementById('room-dept-sel').value;
    const name   = document.getElementById('room-name-inp').value.trim();
    const type   = document.getElementById('room-type-sel').value;
    const floor  = parseInt(document.getElementById('room-floor-sel').value);
    if (!deptId || !name) { toast('⚠️ Fill all required fields.', 'error'); return; }

    const newRoom = { deptId, name, type, floor };
    const firestoreId = await fbAddRoom(newRoom);
    if (firestoreId) newRoom._firestoreId = firestoreId;
    adminData.customRooms.push(newRoom);
    saveLocal();
    renderCustomRoomsTable(); updateStats();
    document.getElementById('room-name-inp').value = '';
    toast('✅ Room added & saved to Firebase!', 'success');
  });

  window.deleteRoom = async function (i) {
    if (!confirm('Delete this room?')) return;
    const r = adminData.customRooms[i];
    adminData.customRooms.splice(i, 1);
    saveLocal();
    if (r._firestoreId) await fbDeleteRoom(r._firestoreId);
    renderCustomRoomsTable(); updateStats();
    toast('🗑️ Room removed.', 'info');
  };

  /* ═══════════════════════════════════════════════════════════════════════
     TOAST
  ═══════════════════════════════════════════════════════════════════════ */
  function toast(msg, type = 'info') {
    const container = document.getElementById('admin-toast');
    if (!container) return;
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    container.appendChild(t);
    setTimeout(() => { t.style.animation = 'fadeOut .3s ease forwards'; setTimeout(() => t.remove(), 300); }, 3200);
  }

  /* ═══════════════════════════════════════════════════════════════════════
     INIT
  ═══════════════════════════════════════════════════════════════════════ */
  if (checkLogin()) showDashboard(); else showLogin();

})();
