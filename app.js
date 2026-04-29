// ===== CALENDAR PWA - app.js =====
'use strict';

// ── State ──────────────────────────────────────────────────────────────────
let currentYear  = new Date().getFullYear();
let currentMonth = new Date().getMonth(); // 0-based
let events       = loadEvents();
let editingId    = null;
let selectedDay  = null;
let selectedGradient = null;

const TYPE_ICONS = {
  general: '📌', birthday: '🎂', bill: '💸',
  holiday: '🌴', meeting: '🤝', reminder: '⏰'
};

const MONTH_NAMES = [
  'Januari','Februari','Maret','April','Mei','Juni',
  'Juli','Agustus','September','Oktober','November','Desember'
];

// ── Init ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  registerServiceWorker();
  applyBackground();
  renderCalendar();
  renderTodayStrip();
  bindUI();
  checkTodayNotifications();
});

// ── Service Worker ──────────────────────────────────────────────────────────
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

// ── Events Storage ──────────────────────────────────────────────────────────
function loadEvents() {
  try { return JSON.parse(localStorage.getItem('pwa_events') || '[]'); }
  catch { return []; }
}
function saveEvents() {
  localStorage.setItem('pwa_events', JSON.stringify(events));
}
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ── Calendar Render ─────────────────────────────────────────────────────────
function renderCalendar() {
  document.getElementById('month-title').textContent =
    `${MONTH_NAMES[currentMonth]} ${currentYear}`;

  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';

  const firstDay  = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const today = new Date();

  // Fill leading empty cells from previous month
  const prevDays = new Date(currentYear, currentMonth, 0).getDate();
  for (let i = firstDay - 1; i >= 0; i--) {
    const cell = createDayCell(prevDays - i, -1, true);
    grid.appendChild(cell);
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = (d === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear());
    const dow = new Date(currentYear, currentMonth, d).getDay();
    const cell = createDayCell(d, dow, false, isToday);
    grid.appendChild(cell);
  }

  // Trailing days from next month
  const totalCells = grid.children.length;
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  for (let d = 1; d <= remaining; d++) {
    const cell = createDayCell(d, -1, true);
    grid.appendChild(cell);
  }
}

function createDayCell(day, dow, otherMonth, isToday = false) {
  const cell = document.createElement('div');
  cell.className = 'day-cell';
  if (otherMonth) cell.classList.add('other-month');
  if (isToday)    cell.classList.add('today');
  if (dow === 0)  cell.classList.add('sunday');
  if (dow === 6)  cell.classList.add('saturday');

  const numEl = document.createElement('div');
  numEl.className = 'day-num';
  numEl.textContent = day;
  cell.appendChild(numEl);

  if (!otherMonth) {
    const dateStr = formatDate(currentYear, currentMonth, day);
    const dayEvents = getEventsForDate(dateStr);

    if (dayEvents.length > 0) {
      const dotList = document.createElement('div');
      dotList.className = 'event-dot-list';
      const maxShow = 3;
      dayEvents.slice(0, maxShow).forEach(ev => {
        const dot = document.createElement('div');
        dot.className = `event-dot ${ev.type}`;
        dot.textContent = `${TYPE_ICONS[ev.type]} ${ev.title}`;
        dotList.appendChild(dot);
      });
      if (dayEvents.length > maxShow) {
        const more = document.createElement('div');
        more.className = 'more-events';
        more.textContent = `+${dayEvents.length - maxShow} lainnya`;
        dotList.appendChild(more);
      }
      cell.appendChild(dotList);
    }

    cell.addEventListener('click', () => openDayPanel(dateStr, day));
  }

  return cell;
}

// ── Date Utilities ──────────────────────────────────────────────────────────
function formatDate(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
function todayStr() {
  const t = new Date();
  return formatDate(t.getFullYear(), t.getMonth(), t.getDate());
}

function getEventsForDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return events.filter(ev => {
    if (ev.repeat === 'yearly')  return parseInt(ev.date.slice(5, 7)) === m && parseInt(ev.date.slice(8, 10)) === d;
    if (ev.repeat === 'monthly') return parseInt(ev.date.slice(8, 10)) === d;
    return ev.date === dateStr;
  });
}

// ── Today Strip ─────────────────────────────────────────────────────────────
function renderTodayStrip() {
  const ts = todayStr();
  const todayEvs = getEventsForDate(ts);
  const strip = document.getElementById('today-strip');
  const list  = document.getElementById('today-events-list');
  list.innerHTML = '';
  if (todayEvs.length === 0) { strip.classList.add('hidden'); return; }
  strip.classList.remove('hidden');
  todayEvs.forEach(ev => {
    const chip = document.createElement('span');
    chip.className = 'today-chip';
    chip.textContent = `${TYPE_ICONS[ev.type]} ${ev.title}`;
    list.appendChild(chip);
  });
}

// ── Day Panel ───────────────────────────────────────────────────────────────
function openDayPanel(dateStr, day) {
  selectedDay = dateStr;
  const panel = document.getElementById('day-panel');
  const titleEl = document.getElementById('day-panel-title');
  const evList  = document.getElementById('day-panel-events');

  const [y, m, d_] = dateStr.split('-').map(Number);
  titleEl.textContent = `${d_} ${MONTH_NAMES[m - 1]} ${y}`;

  const dayEvs = getEventsForDate(dateStr);
  evList.innerHTML = '';
  if (dayEvs.length === 0) {
    evList.innerHTML = '<div class="day-panel-empty">Tidak ada event hari ini.<br>Klik tombol di bawah untuk menambah.</div>';
  } else {
    dayEvs.forEach(ev => {
      const card = document.createElement('div');
      card.className = `day-event-card ${ev.type}`;
      card.innerHTML = `
        <div class="day-event-title">${TYPE_ICONS[ev.type]} ${ev.title}</div>
        <div class="day-event-meta">${repeatLabel(ev.repeat)}</div>
        ${ev.notes ? `<div class="day-event-notes">${ev.notes}</div>` : ''}
      `;
      card.addEventListener('click', () => openEditModal(ev.id));
      evList.appendChild(card);
    });
  }

  panel.classList.remove('hidden');
}
function closeDayPanel() {
  document.getElementById('day-panel').classList.add('hidden');
  selectedDay = null;
}
function repeatLabel(r) {
  return r === 'yearly' ? '🔁 Setiap Tahun' : r === 'monthly' ? '🔁 Setiap Bulan' : 'Tidak diulang';
}

// ── Event Modal ─────────────────────────────────────────────────────────────
function openAddModal(prefillDate = null) {
  editingId = null;
  document.getElementById('modal-title').textContent = 'Tambah Event';
  document.getElementById('ev-title').value = '';
  document.getElementById('ev-date').value  = prefillDate || todayStr();
  document.getElementById('ev-type').value  = 'general';
  document.getElementById('ev-repeat').value = 'none';
  document.getElementById('ev-notes').value = '';
  document.getElementById('btn-delete').classList.add('hidden');
  document.getElementById('event-modal').classList.remove('hidden');
  setTimeout(() => document.getElementById('ev-title').focus(), 100);
}

function openEditModal(id) {
  const ev = events.find(e => e.id === id);
  if (!ev) return;
  editingId = id;
  document.getElementById('modal-title').textContent = 'Edit Event';
  document.getElementById('ev-title').value  = ev.title;
  document.getElementById('ev-date').value   = ev.date;
  document.getElementById('ev-type').value   = ev.type;
  document.getElementById('ev-repeat').value = ev.repeat;
  document.getElementById('ev-notes').value  = ev.notes || '';
  document.getElementById('btn-delete').classList.remove('hidden');
  document.getElementById('event-modal').classList.remove('hidden');
}

function closeEventModal() {
  document.getElementById('event-modal').classList.add('hidden');
  editingId = null;
}

function saveEvent() {
  const title  = document.getElementById('ev-title').value.trim();
  const date   = document.getElementById('ev-date').value;
  const type   = document.getElementById('ev-type').value;
  const repeat = document.getElementById('ev-repeat').value;
  const notes  = document.getElementById('ev-notes').value.trim();

  if (!title) { alert('Judul event tidak boleh kosong.'); return; }
  if (!date)  { alert('Tanggal harus diisi.'); return; }

  if (editingId) {
    const idx = events.findIndex(e => e.id === editingId);
    if (idx > -1) events[idx] = { ...events[idx], title, date, type, repeat, notes };
  } else {
    events.push({ id: generateId(), title, date, type, repeat, notes });
  }

  saveEvents();
  closeEventModal();
  renderCalendar();
  renderTodayStrip();
  if (selectedDay) openDayPanel(selectedDay, parseInt(selectedDay.slice(8)));
}

function deleteEvent() {
  if (!editingId) return;
  if (!confirm('Hapus event ini?')) return;
  events = events.filter(e => e.id !== editingId);
  saveEvents();
  closeEventModal();
  renderCalendar();
  renderTodayStrip();
  if (selectedDay) openDayPanel(selectedDay, parseInt(selectedDay.slice(8)));
}

// ── Background ──────────────────────────────────────────────────────────────
function applyBackground() {
  const saved = localStorage.getItem('pwa_bg');
  if (!saved) return;
  const bgLayer = document.getElementById('bg-layer');
  try {
    const data = JSON.parse(saved);
    if (data.type === 'gradient') {
      bgLayer.style.background = data.value;
      bgLayer.classList.remove('has-image');
    } else if (data.type === 'image') {
      bgLayer.style.backgroundImage = `url('${data.value}')`;
      bgLayer.classList.add('has-image');
    }
  } catch {}
}

function openBgModal() {
  document.getElementById('bg-url').value = '';
  document.getElementById('bg-file').value = '';
  selectedGradient = null;
  document.querySelectorAll('.gradient-swatch').forEach(s => s.classList.remove('selected'));
  document.getElementById('bg-modal').classList.remove('hidden');
}
function closeBgModal() {
  document.getElementById('bg-modal').classList.add('hidden');
  selectedGradient = null;
}

async function applyBgChanges() {
  const bgLayer = document.getElementById('bg-layer');
  const fileInput = document.getElementById('bg-file');
  const urlInput  = document.getElementById('bg-url').value.trim();

  if (fileInput.files.length > 0) {
    const reader = new FileReader();
    reader.onload = e => {
      const dataUrl = e.target.result;
      bgLayer.style.backgroundImage = `url('${dataUrl}')`;
      bgLayer.classList.add('has-image');
      bgLayer.style.background = '';
      localStorage.setItem('pwa_bg', JSON.stringify({ type: 'image', value: dataUrl }));
    };
    reader.readAsDataURL(fileInput.files[0]);
  } else if (urlInput) {
    bgLayer.style.backgroundImage = `url('${urlInput}')`;
    bgLayer.classList.add('has-image');
    bgLayer.style.background = '';
    localStorage.setItem('pwa_bg', JSON.stringify({ type: 'image', value: urlInput }));
  } else if (selectedGradient) {
    bgLayer.style.background = selectedGradient;
    bgLayer.style.backgroundImage = '';
    bgLayer.classList.remove('has-image');
    localStorage.setItem('pwa_bg', JSON.stringify({ type: 'gradient', value: selectedGradient }));
  }
  closeBgModal();
}

function resetBackground() {
  const bgLayer = document.getElementById('bg-layer');
  bgLayer.style.background = '';
  bgLayer.style.backgroundImage = '';
  bgLayer.classList.remove('has-image');
  localStorage.removeItem('pwa_bg');
  closeBgModal();
}

// ── Notifications ────────────────────────────────────────────────────────────
async function requestNotifPermission() {
  if (!('Notification' in window)) {
    showBanner('Browser ini tidak mendukung notifikasi.'); return;
  }
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    showBanner('✅ Notifikasi diaktifkan! Kamu akan diingatkan untuk event hari ini.');
    checkTodayNotifications();
  } else {
    showBanner('❌ Izin notifikasi ditolak. Ubah di pengaturan browser.');
  }
}

function checkTodayNotifications() {
  if (Notification.permission !== 'granted') return;
  const todayEvs = getEventsForDate(todayStr());
  if (todayEvs.length === 0) return;

  todayEvs.forEach(ev => {
    const notifKey = `notif_sent_${ev.id}_${todayStr()}`;
    if (localStorage.getItem(notifKey)) return;
    new Notification(`📅 ${TYPE_ICONS[ev.type]} ${ev.title}`, {
      body: `Event hari ini: ${ev.notes || ev.type}`,
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-72.png',
    });
    localStorage.setItem(notifKey, '1');
  });
}

// ── Banner ───────────────────────────────────────────────────────────────────
function showBanner(msg) {
  const banner = document.getElementById('notif-banner');
  document.getElementById('notif-text').textContent = msg;
  banner.classList.remove('hidden');
  setTimeout(() => banner.classList.add('hidden'), 5000);
}

// ── UI Bindings ──────────────────────────────────────────────────────────────
function bindUI() {
  // Navigation
  document.getElementById('btn-prev').addEventListener('click', () => {
    currentMonth--;
    if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    renderCalendar();
  });
  document.getElementById('btn-next').addEventListener('click', () => {
    currentMonth++;
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    renderCalendar();
  });
  document.getElementById('btn-today').addEventListener('click', () => {
    const now = new Date();
    currentYear = now.getFullYear(); currentMonth = now.getMonth();
    renderCalendar();
  });

  // Add event button
  document.getElementById('btn-add').addEventListener('click', () => openAddModal());

  // Event modal
  document.getElementById('modal-close').addEventListener('click', closeEventModal);
  document.getElementById('btn-cancel').addEventListener('click', closeEventModal);
  document.getElementById('btn-save').addEventListener('click', saveEvent);
  document.getElementById('btn-delete').addEventListener('click', deleteEvent);
  document.getElementById('event-modal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeEventModal();
  });

  // Background modal
  document.getElementById('btn-bg').addEventListener('click', openBgModal);
  document.getElementById('bg-modal-close').addEventListener('click', closeBgModal);
  document.getElementById('bg-cancel').addEventListener('click', closeBgModal);
  document.getElementById('bg-apply').addEventListener('click', applyBgChanges);
  document.getElementById('bg-reset').addEventListener('click', resetBackground);
  document.getElementById('bg-modal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeBgModal();
  });
  document.querySelectorAll('.gradient-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      document.querySelectorAll('.gradient-swatch').forEach(s => s.classList.remove('selected'));
      swatch.classList.add('selected');
      selectedGradient = swatch.dataset.gradient;
    });
  });

  // Notification
  document.getElementById('btn-notif').addEventListener('click', requestNotifPermission);
  document.getElementById('notif-close').addEventListener('click', () => {
    document.getElementById('notif-banner').classList.add('hidden');
  });

  // Day panel
  document.getElementById('day-panel-close').addEventListener('click', closeDayPanel);
  document.getElementById('day-panel-add').addEventListener('click', () => {
    openAddModal(selectedDay);
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeEventModal(); closeBgModal(); closeDayPanel();
    }
    if (e.key === 'ArrowLeft' && !document.querySelector('.modal-backdrop:not(.hidden)')) {
      document.getElementById('btn-prev').click();
    }
    if (e.key === 'ArrowRight' && !document.querySelector('.modal-backdrop:not(.hidden)')) {
      document.getElementById('btn-next').click();
    }
  });
}
