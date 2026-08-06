// ===== STATE =====
let currentDate = new Date();
let events = [];
let currentEventId = null;
let editingDate = null;

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

// ===== DOM REFS =====
const grid = document.getElementById('calendar-grid');
const monthTitle = document.getElementById('month-title');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnToday = document.getElementById('btn-today');
const btnAdd = document.getElementById('btn-add');
const btnNotif = document.getElementById('btn-notif');
const btnBg = document.getElementById('btn-bg');
const todayStrip = document.getElementById('today-strip');
const todayEventsList = document.getElementById('today-events-list');

// Modal refs
const eventModal = document.getElementById('event-modal');
const modalTitle = document.getElementById('modal-title');
const evTitle = document.getElementById('ev-title');
const evDate = document.getElementById('ev-date');
const evType = document.getElementById('ev-type');
const evRepeat = document.getElementById('ev-repeat');
const evNotes = document.getElementById('ev-notes');
const btnSave = document.getElementById('btn-save');
const btnCancel = document.getElementById('btn-cancel');
const btnDelete = document.getElementById('btn-delete');
const modalClose = document.getElementById('modal-close');

// BG modal refs
const bgModal = document.getElementById('bg-modal');
const bgFile = document.getElementById('bg-file');
const bgUrl = document.getElementById('bg-url');
const bgApply = document.getElementById('bg-apply');
const bgCancel = document.getElementById('bg-cancel');
const bgReset = document.getElementById('bg-reset');
const bgModalClose = document.getElementById('bg-modal-close');
const gradientSwatches = document.querySelectorAll('.gradient-swatch');

// Day panel
const dayPanel = document.getElementById('day-panel');
const dayPanelTitle = document.getElementById('day-panel-title');
const dayPanelEvents = document.getElementById('day-panel-events');
const dayPanelClose = document.getElementById('day-panel-close');
const dayPanelAdd = document.getElementById('day-panel-add');

// Notif banner
const notifBanner = document.getElementById('notif-banner');
const notifText = document.getElementById('notif-text');
const notifClose = document.getElementById('notif-close');

// ===== EVENTS STORAGE =====
function loadEvents() {
  try {
    const data = localStorage.getItem('events');
    events = data ? JSON.parse(data) : [];
  } catch { events = []; }
}
function saveEvents() {
  localStorage.setItem('events', JSON.stringify(events));
}

// ===== BACKGROUND STORAGE =====
function loadBackground() {
  try {
    const bg = localStorage.getItem('background');
    if (bg) {
      const layer = document.getElementById('bg-layer');
      if (bg.startsWith('linear-gradient') || bg.startsWith('url')) {
        layer.style.background = bg;
        layer.classList.add('has-image');
      } else if (bg.startsWith('http')) {
        layer.style.backgroundImage = `url(${bg})`;
        layer.classList.add('has-image');
      }
    }
  } catch {}
}
function saveBackground(value) {
  localStorage.setItem('background', value);
  const layer = document.getElementById('bg-layer');
  if (value.startsWith('linear-gradient')) {
    layer.style.background = value;
    layer.classList.add('has-image');
  } else if (value.startsWith('http')) {
    layer.style.backgroundImage = `url(${value})`;
    layer.classList.add('has-image');
  }
}

// ===== RENDER CALENDAR =====
function renderCalendar() {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = new Date();
  today.setHours(0,0,0,0);

  monthTitle.textContent = `${MONTHS[month]} ${year}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  grid.innerHTML = '';

  // Previous month days
  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  for (let i = firstDay - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const dateObj = new Date(prevYear, prevMonth, day);
    grid.appendChild(createDayCell(day, dateObj, true));
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month, day);
    const isToday = dateObj.getTime() === today.getTime();
    grid.appendChild(createDayCell(day, dateObj, false, isToday));
  }

  // Next month days
  const totalCells = firstDay + daysInMonth;
  const remaining = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
  const nextMonth = month === 11 ? 0 : month + 1;
  const nextYear = month === 11 ? year + 1 : year;
  for (let day = 1; day <= remaining; day++) {
    const dateObj = new Date(nextYear, nextMonth, day);
    grid.appendChild(createDayCell(day, dateObj, true));
  }

  updateTodayStrip();
}

function createDayCell(dayNum, dateObj, isOtherMonth, isToday = false) {
  const cell = document.createElement('div');
  cell.className = 'day-cell';
  if (isOtherMonth) cell.classList.add('other-month');
  if (isToday) cell.classList.add('today');

  // Sunday & Saturday styling
  const dayOfWeek = dateObj.getDay();
  if (dayOfWeek === 0) cell.classList.add('sunday');
  if (dayOfWeek === 6) cell.classList.add('saturday');

  const daySpan = document.createElement('span');
  daySpan.className = 'day-num';
  daySpan.textContent = dayNum;
  cell.appendChild(daySpan);

  const dateStr = dateObj.toISOString().split('T')[0];
  const dayEvents = events.filter(e => e.date === dateStr);
  const shown = dayEvents.slice(0, 3);

  if (dayEvents.length > 0) {
    const dotList = document.createElement('div');
    dotList.className = 'event-dot-list';

    shown.forEach(ev => {
      const dot = document.createElement('div');
      dot.className = `event-dot ${ev.type || 'general'}`;
      dot.textContent = ev.title;
      dotList.appendChild(dot);
    });

    if (dayEvents.length > 3) {
      const more = document.createElement('div');
      more.className = 'more-events';
      more.textContent = `+${dayEvents.length - 3} lagi`;
      dotList.appendChild(more);
    }

    cell.appendChild(dotList);
  }

  cell.dataset.date = dateStr;

  // Click handler with touch support
  const handleClick = (e) => {
    e.stopPropagation();
    openDayPanel(dateStr);
  };
  cell.addEventListener('click', handleClick);
  cell.addEventListener('touchend', (e) => {
    e.preventDefault();
    handleClick(e);
  });

  return cell;
}

// ===== TODAY STRIP =====
function updateTodayStrip() {
  const today = new Date();
  today.setHours(0,0,0,0);
  const dateStr = today.toISOString().split('T')[0];
  const dayEvents = events.filter(e => e.date === dateStr);

  if (dayEvents.length === 0) {
    todayStrip.classList.add('hidden');
    return;
  }

  todayStrip.classList.remove('hidden');
  todayEventsList.innerHTML = '';
  dayEvents.forEach(ev => {
    const chip = document.createElement('span');
    chip.className = `today-chip ${ev.type || 'general'}`;
    chip.textContent = ev.title;
    todayEventsList.appendChild(chip);
  });
}

// ===== DAY PANEL =====
function openDayPanel(dateStr) {
  const date = new Date(dateStr);
  const dayName = DAYS[date.getDay()];
  const day = date.getDate();
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  dayPanelTitle.textContent = `${dayName}, ${day} ${month} ${year}`;

  const dayEvents = events.filter(e => e.date === dateStr);
  dayPanelEvents.innerHTML = '';

  if (dayEvents.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'day-panel-empty';
    empty.textContent = 'Tidak ada event hari ini ✨';
    dayPanelEvents.appendChild(empty);
  } else {
    dayEvents.forEach(ev => {
      const card = document.createElement('div');
      card.className = `day-event-card ${ev.type || 'general'}`;

      const title = document.createElement('div');
      title.className = 'day-event-title';
      title.textContent = ev.title;
      card.appendChild(title);

      const meta = document.createElement('div');
      meta.className = 'day-event-meta';
      const repeatText = ev.repeat && ev.repeat !== 'none' ? `🔄 ${ev.repeat}` : '';
      meta.textContent = `📌 ${ev.type || 'general'} ${repeatText}`;
      card.appendChild(meta);

      if (ev.notes) {
        const notes = document.createElement('div');
        notes.className = 'day-event-notes';
        notes.textContent = ev.notes;
        card.appendChild(notes);
      }

      card.addEventListener('click', () => {
        editEvent(ev.id);
      });
      card.addEventListener('touchend', (e) => {
        e.preventDefault();
        editEvent(ev.id);
      });

      dayPanelEvents.appendChild(card);
    });
  }

  dayPanel.dataset.date = dateStr;
  dayPanel.classList.remove('hidden');
}

// ===== MODAL: ADD/EDIT =====
function openModal(dateStr = null) {
  eventModal.classList.remove('hidden');
  if (dateStr) {
    evDate.value = dateStr;
    editingDate = dateStr;
  } else {
    const today = new Date().toISOString().split('T')[0];
    evDate.value = today;
    editingDate = today;
  }
  evTitle.focus();
}

function closeModal() {
  eventModal.classList.add('hidden');
  currentEventId = null;
  editingDate = null;
  evTitle.value = '';
  evType.value = 'general';
  evRepeat.value = 'none';
  evNotes.value = '';
  btnDelete.classList.add('hidden');
  modalTitle.textContent = 'Tambah Event';
}

function editEvent(id) {
  const ev = events.find(e => e.id === id);
  if (!ev) return;
  currentEventId = id;
  evTitle.value = ev.title;
  evDate.value = ev.date;
  evType.value = ev.type || 'general';
  evRepeat.value = ev.repeat || 'none';
  evNotes.value = ev.notes || '';
  modalTitle.textContent = 'Edit Event';
  btnDelete.classList.remove('hidden');
  editingDate = ev.date;
  eventModal.classList.remove('hidden');
  evTitle.focus();
}

function saveEvent() {
  const title = evTitle.value.trim();
  if (!title) {
    showNotification('Masukkan judul event!', 'error');
    evTitle.focus();
    return;
  }

  const date = evDate.value;
  if (!date) {
    showNotification('Pilih tanggal!', 'error');
    return;
  }

  const type = evType.value;
  const repeat = evRepeat.value;
  const notes = evNotes.value.trim();

  if (currentEventId) {
    // Edit existing
    const idx = events.findIndex(e => e.id === currentEventId);
    if (idx !== -1) {
      events[idx] = { ...events[idx], title, date, type, repeat, notes };
    }
  } else {
    // New event
    const newEvent = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      title,
      date,
      type,
      repeat,
      notes
    };
    events.push(newEvent);
  }

  saveEvents();
  closeModal();
  renderCalendar();

  // Check if event is today
  const today = new Date().toISOString().split('T')[0];
  if (date === today) {
    updateTodayStrip();
  }

  showNotification('Event tersimpan! ✅');
}

function deleteEvent() {
  if (!currentEventId) return;
  if (!confirm('Yakin ingin menghapus event ini?')) return;
  events = events.filter(e => e.id !== currentEventId);
  saveEvents();
  closeModal();
  renderCalendar();
  updateTodayStrip();
  showNotification('Event dihapus 🗑️');
}

// ===== NOTIFICATION =====
function showNotification(msg, type = 'info') {
  notifText.textContent = msg;
  notifBanner.classList.remove('hidden');
  if (type === 'error') {
    notifBanner.style.background = '#e87a7a';
    notifBanner.style.color = '#1a0a0a';
  } else {
    notifBanner.style.background = 'var(--accent)';
    notifBanner.style.color = '#1a1400';
  }
  setTimeout(() => {
    notifBanner.classList.add('hidden');
  }, 4000);
}

// ===== NOTIFICATION PERMISSION =====
async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    showNotification('Notifikasi tidak didukung di browser ini');
    return;
  }
  if (Notification.permission === 'granted') {
    showNotification('Notifikasi sudah diizinkan ✅');
    return;
  }
  if (Notification.permission === 'denied') {
    showNotification('Notifikasi diblokir. Izinkan di pengaturan browser.');
    return;
  }
  const result = await Notification.requestPermission();
  if (result === 'granted') {
    showNotification('Notifikasi diaktifkan! 🔔');
    // Check for today's events
    checkTodayEvents();
  } else {
    showNotification('Notifikasi ditolak 😔');
  }
}

function checkTodayEvents() {
  const today = new Date().toISOString().split('T')[0];
  const dayEvents = events.filter(e => e.date === today);
  if (dayEvents.length > 0 && Notification.permission === 'granted') {
    navigator.serviceWorker.ready.then(reg => {
      reg.showNotification('📅 Event Hari Ini!', {
        body: `${dayEvents.length} event: ${dayEvents.map(e => e.title).join(', ')}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-72.png',
        vibrate: [200, 100, 200],
      });
    });
  }
}

// ===== BACKGROUND =====
function openBgModal() {
  bgModal.classList.remove('hidden');
  bgFile.value = '';
  bgUrl.value = '';
  gradientSwatches.forEach(s => s.classList.remove('selected'));
}

function closeBgModal() {
  bgModal.classList.add('hidden');
}

function applyBackground() {
  const file = bgFile.files[0];
  const url = bgUrl.value.trim();
  const selectedGradient = document.querySelector('.gradient-swatch.selected');

  let value = null;

  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      value = e.target.result;
      saveBackground(value);
      closeBgModal();
      showNotification('Background diperbarui! 🖼️');
    };
    reader.readAsDataURL(file);
    return;
  }

  if (url) {
    value = url;
  } else if (selectedGradient) {
    value = selectedGradient.dataset.gradient;
  } else {
    showNotification('Pilih gambar, URL, atau gradien!', 'error');
    return;
  }

  saveBackground(value);
  closeBgModal();
  showNotification('Background diperbarui! 🖼️');
}

function resetBackground() {
  localStorage.removeItem('background');
  const layer = document.getElementById('bg-layer');
  layer.style.background = '';
  layer.style.backgroundImage = '';
  layer.classList.remove('has-image');
  closeBgModal();
  showNotification('Background direset 🔄');
}

// ===== NAVIGATION =====
function goToPrevMonth() {
  currentDate.setMonth(currentDate.getMonth() - 1);
  renderCalendar();
}

function goToNextMonth() {
  currentDate.setMonth(currentDate.getMonth() + 1);
  renderCalendar();
}

function goToToday() {
  currentDate = new Date();
  renderCalendar();
}

// ===== INIT =====
function init() {
  loadEvents();
  loadBackground();
  renderCalendar();

  // Check for today's events on load
  setTimeout(checkTodayEvents, 1000);

  // Navigation
  btnPrev.addEventListener('click', goToPrevMonth);
  btnNext.addEventListener('click', goToNextMonth);
  btnToday.addEventListener('click', goToToday);

  // Add event
  btnAdd.addEventListener('click', () => openModal(null));

  // Notification
  btnNotif.addEventListener('click', requestNotificationPermission);

  // Background
  btnBg.addEventListener('click', openBgModal);
  bgCancel.addEventListener('click', closeBgModal);
  bgModalClose.addEventListener('click', closeBgModal);
  bgApply.addEventListener('click', applyBackground);
  bgReset.addEventListener('click', resetBackground);

  // Gradient swatches
  gradientSwatches.forEach(swatch => {
    swatch.addEventListener('click', () => {
      gradientSwatches.forEach(s => s.classList.remove('selected'));
      swatch.classList.add('selected');
    });
  });

  // Modal events
  btnCancel.addEventListener('click', closeModal);
  modalClose.addEventListener('click', closeModal);
  btnSave.addEventListener('click', saveEvent);
  btnDelete.addEventListener('click', deleteEvent);

  // Close modal on backdrop click
  eventModal.addEventListener('click', (e) => {
    if (e.target === eventModal) closeModal();
  });
  bgModal.addEventListener('click', (e) => {
    if (e.target === bgModal) closeBgModal();
  });

  // Close day panel
  dayPanelClose.addEventListener('click', () => {
    dayPanel.classList.add('hidden');
  });
  dayPanelAdd.addEventListener('click', () => {
    const date = dayPanel.dataset.date;
    dayPanel.classList.add('hidden');
    openModal(date);
  });

  // Notif close
  notifClose.addEventListener('click', () => {
    notifBanner.classList.add('hidden');
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!eventModal.classList.contains('hidden')) closeModal();
      if (!bgModal.classList.contains('hidden')) closeBgModal();
      if (!dayPanel.classList.contains('hidden')) dayPanel.classList.add('hidden');
    }
    if (e.key === 'ArrowLeft') goToPrevMonth();
    if (e.key === 'ArrowRight') goToNextMonth();
  });
}

// ===== SERVICE WORKER REGISTRATION =====
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js')
    .then(() => console.log('✅ SW registered'))
    .catch(() => console.log('⚠️ SW registration failed'));
}

// Start app
document.addEventListener('DOMContentLoaded', init);