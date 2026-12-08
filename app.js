/* CampusFound — Firebase-connected campus lost-and-found application. */
import * as FirebaseClient from './firebase-client.js';

(function () {
  'use strict';

  const CATEGORIES = ['Electronics', 'Accessories', 'Books & stationery', 'ID & cards', 'Other'];
  const CHARACTERISTICS = [
    { key: 'colour', label: 'Colour', placeholder: 'e.g. Navy blue' },
    { key: 'brand', label: 'Brand', placeholder: 'e.g. Samsung, Nike, Classmate' },
    { key: 'model', label: 'Model / product type', placeholder: 'e.g. Galaxy Buds FE, spiral notebook' },
    { key: 'material', label: 'Material', placeholder: 'e.g. Silicone, leather, steel' },
    { key: 'size', label: 'Size / dimensions', placeholder: 'e.g. Small,  bottle 750 ml' },
    { key: 'distinctive', label: 'Distinctive visible feature', placeholder: 'e.g. White star sticker on the lid' },
    { key: 'accessories', label: 'Included accessory / contents', placeholder: 'e.g. Blue carrying pouch' }
  ];
  const MATCH_THRESHOLD = 4;
  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
    folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z"/><path d="M3.5 9h17"/>',
    'map-pin': '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    'hand-heart': '<path d="M7 11.5 4.5 9 2 11.5 7.5 17a4 4 0 0 0 2.8 1.2H15"/><path d="M17 13.5c1.4-1.5 4-3.2 4-5.3a2.7 2.7 0 0 0-4.8-1.7 2.7 2.7 0 0 0-4.8 1.7c0 .8.4 1.5 1 2.2"/><path d="m10 14 3-2 3 2-3.5 4"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12.2 2.5 2.5L16.5 9"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.7 9a2.4 2.4 0 1 1 4.3 1.5c-.9 1.1-2 1.3-2 3"/><path d="M12 17.5h.01"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    upload: '<path d="M12 16V4m-4 4 4-4 4 4"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    pin: '<path d="M12 21s7-5.4 7-12a7 7 0 1 0-14 0c0 6.6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.3"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>'
  };

  const svgIcon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const makeId = () => `CF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  let items = [];
  let notifications = [];
  let currentUser = null;
  let currentProfile = { fullName: 'Campus member' };
  let unsubscribeReports = null;
  let unsubscribeNotifications = null;
  let authMode = 'login';
  let firebaseReady = false;
  let notificationSnapshotInitialised = false;
  let activeView = 'dashboard';
  let activeTypeFilter = 'all';
  let activeCategoryFilter = 'all';
  let searchTerm = '';
  let sortMode = 'newest';
  let previousFocus = null;

  const el = (id) => document.getElementById(id);
  const isOpen = (item) => item.status !== 'returned';
  const categoryClass = (category) => ({ 'Electronics': 'art-electronics', 'Accessories': 'art-accessories', 'Books & stationery': 'art-books', 'ID & cards': 'art-id', 'Other': 'art-other' }[category] || 'art-other');
  const categoryEmoji = (category) => ({ 'Electronics': '🎧', 'Accessories': '🎒', 'Books & stationery': '📓', 'ID & cards': '🪪', 'Other': '🧴' }[category] || '📦');
  const formattedDate = (date) => {
    if (!date) return 'Date not provided';
    const parsed = new Date(`${date}T12:00:00`);
    return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const relativeDate = (date) => {
    if (!date) return '';
    const days = Math.floor((new Date(`${todayISO()}T12:00:00`) - new Date(`${date}T12:00:00`)) / 86400000);
    if (days <= 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return formattedDate(date);
  };
  const statusLabel = (item) => item.status === 'returned' ? 'Returned' : item.status === 'pending' ? 'Claim pending' : item.type === 'found' ? 'Found' : 'Lost';
  const statusClass = (item) => item.status === 'returned' ? 'returned' : item.status === 'pending' ? 'pending' : item.type;


  function renderItemVisual(item, compact = false) {
    if (item.image) return `<div class="item-image${compact ? ' compact' : ''}"><img src="${escapeHtml(item.image)}" alt="Photo of ${escapeHtml(item.title)}" loading="lazy"><span class="item-status ${statusClass(item)}">${escapeHtml(statusLabel(item))}</span><span class="item-date">${escapeHtml(relativeDate(item.date))}</span></div>`;
    return `<div class="item-image${compact ? ' compact' : ''}"><div class="item-art ${categoryClass(item.category)}"><span class="art-emoji" aria-hidden="true">${categoryEmoji(item.category)}</span></div><span class="item-status ${statusClass(item)}">${escapeHtml(statusLabel(item))}</span><span class="item-date">${escapeHtml(relativeDate(item.date))}</span></div>`;
  }

  function renderCard(item) {
    return `<article class="item-card" data-item-id="${escapeHtml(item.id)}" tabindex="0" role="button" aria-label="View details for ${escapeHtml(item.title)}">
      ${renderItemVisual(item)}
      <div class="item-body"><div class="item-category">${escapeHtml(item.category)}</div><h3>${escapeHtml(item.title)}</h3>
      <div class="item-meta">${svgIcon('map-pin')}<span>${escapeHtml(item.location)}</span></div>
      <div class="item-meta">${svgIcon('calendar')}<span>${escapeHtml(formattedDate(item.date))}</span></div>
      <div class="item-card-footer"><span class="item-reporter"><span class="mini-avatar">${escapeHtml(item.initials || 'ST')}</span>${escapeHtml(item.reporter || 'Student')}</span><button class="card-action" data-open-item="${escapeHtml(item.id)}" type="button">View details →</button></div></div></article>`;
  }

  function renderStats() {
    const openItems = items.filter(isOpen);
    el('stat-open').textContent = openItems.length;
    el('stat-lost').textContent = openItems.filter((item) => item.type === 'lost').length;
    el('stat-found').textContent = openItems.filter((item) => item.type === 'found').length;
    el('stat-returned').textContent = items.filter((item) => item.status === 'returned').length;
    el('nav-open-count').textContent = openItems.length;
    el('filter-all-count').textContent = openItems.length;
  }

  function renderHotspots() {
    const counts = new Map();
    items.filter(isOpen).forEach((item) => {
      const location = (item.location || 'Other campus area').split(/[·,]/)[0].trim();
      counts.set(location, (counts.get(location) || 0) + 1);
    });
    const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const max = Math.max(1, ...entries.map((entry) => entry[1]));
    el('hotspot-list').innerHTML = entries.length ? entries.map(([name, count]) => `<div class="hotspot-item"><span class="hotspot-label">${escapeHtml(name)}</span><span class="hotspot-value">${count} ${count === 1 ? 'report' : 'reports'}</span><div class="hotspot-track"><span style="width:${Math.round(count / max * 100)}%"></span></div></div>`).join('') : '<p class="field-hint">No location data yet.</p>';
  }

  function renderDashboard() {
    renderStats();
    const recent = [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).filter(isOpen).slice(0, 3);
    el('recent-items').innerHTML = recent.map(renderCard).join('') || '<div class="empty-state"><h3>No reports yet</h3><p>Be the first to add a listing.</p></div>';
    renderHotspots();
  }

  function getFilteredItems() {
    let result = items.filter(isOpen);
    if (activeTypeFilter !== 'all') result = result.filter((item) => item.type === activeTypeFilter);
    if (activeCategoryFilter !== 'all') result = result.filter((item) => item.category === activeCategoryFilter);
    if (searchTerm.trim()) {
      const needle = searchTerm.trim().toLowerCase();
      result = result.filter((item) => [item.title, item.category, item.description, item.location, item.color, item.brand].join(' ').toLowerCase().includes(needle));
    }
    if (sortMode === 'oldest') result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else if (sortMode === 'az') result.sort((a, b) => a.title.localeCompare(b.title));
    else result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return result;
  }

  function renderBrowse() {
    const result = getFilteredItems();
    el('browse-items').innerHTML = result.map(renderCard).join('');
    el('browse-empty').classList.toggle('hidden', result.length > 0);
    el('browse-items').classList.toggle('hidden', result.length === 0);
    el('results-count').textContent = `Showing ${result.length} ${result.length === 1 ? 'listing' : 'listings'}`;
    document.querySelectorAll('[data-filter]').forEach((button) => button.classList.toggle('is-selected', button.dataset.filter === activeTypeFilter));
    document.querySelectorAll('[data-category]').forEach((button) => button.classList.toggle('is-selected', button.dataset.category === activeCategoryFilter));
  }

  function renderMyReports() {
    const mine = items.filter((item) => item.ownerId === currentUser?.uid).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const open = mine.filter(isOpen).length;
    const returned = mine.filter((item) => item.status === 'returned').length;
    el('my-report-summary').innerHTML = `<div class="report-summary-card"><span>TOTAL REPORTS</span><strong>${mine.length}</strong></div><div class="report-summary-card"><span>STILL ACTIVE</span><strong>${open}</strong></div><div class="report-summary-card"><span>RETURNED</span><strong>${returned}</strong></div>`;
    el('my-reports-list').innerHTML = mine.map((item) => `<article class="report-row"><div class="report-thumb ${categoryClass(item.category)}">${item.image ? `<img src="${escapeHtml(item.image)}" alt="" style="width:100%;height:100%;object-fit:cover">` : categoryEmoji(item.category)}</div><div class="report-row-copy"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.type === 'lost' ? 'Lost item' : 'Found item')} · ${escapeHtml(item.location)}</small></div><span class="report-row-date">${escapeHtml(formattedDate(item.date))}</span><span class="status-badge ${statusClass(item)}">${escapeHtml(statusLabel(item))}</span><button class="icon-button" data-open-item="${escapeHtml(item.id)}" type="button" aria-label="Open ${escapeHtml(item.title)}">${svgIcon('arrow')}</button></article>`).join('');
    el('my-reports-list').classList.toggle('hidden', mine.length === 0);
    el('reports-empty').classList.toggle('hidden', mine.length > 0);
  }

  function setView(view) {
    if (!['dashboard', 'browse', 'my-reports'].includes(view)) view = 'dashboard';
    activeView = view;
    document.querySelectorAll('.view').forEach((node) => node.classList.toggle('is-visible', node.id === `view-${view}`));
    document.querySelectorAll('.nav-link').forEach((node) => node.classList.toggle('is-active', node.dataset.view === view));
    const labels = { dashboard: 'Overview', browse: 'Browse items', 'my-reports': 'My reports' };
    el('breadcrumb-current').textContent = labels[view];
    el('sidebar').classList.remove('is-open');
    if (view === 'dashboard') renderDashboard();
    if (view === 'browse') renderBrowse();
    if (view === 'my-reports') renderMyReports();
    window.location.hash = view;
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.textContent = message;
    el('toast-region').appendChild(toast);
    window.setTimeout(() => toast.remove(), 3800);
  }

  function sendDesktopMatchAlert(lostItem, foundItem, matchCount) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      new Notification('CampusFound: possible item match', {
        body: `${foundItem.title} was reported by ${foundItem.reporter}. ${matchCount} characteristics match the lost report for ${lostItem.title}.`,
        tag: `campusfound-${lostItem.id}-${foundItem.id}`
      });
    } catch (error) {
      console.warn('Desktop notification could not be displayed.', error);
    }
  }

  function renderNotificationCount() {
    const badge = el('notification-count');
    if (!badge) return;
    const unread = notifications.filter((notification) => !notification.read && notification.targetOwnerId === currentUser?.uid).length;
    badge.textContent = unread > 9 ? '9+' : String(unread);
    badge.classList.toggle('hidden', unread === 0);
    el('notification-toggle')?.setAttribute('aria-label', unread ? `Open notifications, ${unread} unread` : 'Open notifications');
  }

  async function openNotifications() {
    const mine = [...notifications];
    const unread = mine.filter((notification) => !notification.read);
    notifications = mine.map((notification) => ({ ...notification, read: true }));
    renderNotificationCount();
    await Promise.all(unread.map((notification) =>
      FirebaseClient.markNotificationRead(notification.id).catch((error) => console.warn('Could not mark notification as read:', error))
    ));

    const content = mine.length ? `<div class="notification-list">${mine.map((notification) => {
      const foundItem = items.find((item) => item.id === notification.foundItemId);
      const foundDate = (notification.createdAt || '').slice(0, 10);
      return `<article class="notification-card">
        <div class="notification-card-top"><span class="notification-status">POSSIBLE MATCH</span><small>${escapeHtml(formattedDate(foundDate))}</small></div>
        <h3>${escapeHtml(notification.lostItemTitle)}</h3>
        <p>A found report for <strong>${escapeHtml(notification.foundItemTitle)}</strong> has ${Number(notification.matchCount) || MATCH_THRESHOLD} matching characteristics.</p>
        <div class="notification-finder"><span class="mini-avatar">${escapeHtml((notification.finderName || 'CM').split(/\s+/).slice(0,2).map((part) => part[0]).join('').toUpperCase())}</span><span>Found report uploaded by <strong>${escapeHtml(notification.finderName)}</strong><small>${escapeHtml(notification.foundLocation || 'Campus location not provided')}</small></span></div>
        ${foundItem ? `<button class="button button-primary" data-notification-open-item="${escapeHtml(notification.foundItemId)}" type="button">View found report <span>→</span></button>` : '<p class="field-hint">The matching report is no longer available.</p>'}
      </article>`;
    }).join('')}</div>` : '<div class="empty-state"><span class="empty-icon">🔔</span><h3>No match notifications yet</h3><p>When 4 or more characteristics match between a lost and found report, the possible match will appear here.</p></div>';
    const desktopAction = ('Notification' in window && Notification.permission !== 'granted')
      ? '<button class="button button-secondary" data-enable-notifications type="button">Enable desktop alerts</button>'
      : '';
    openModal('Match notifications', 'Possible matches are synced to your account through Firebase.', `${content}<div class="form-actions">${desktopAction}<button class="button button-primary" data-close-modal type="button">Done</button></div>`, 'YOUR MATCH UPDATES');
  }

  async function enableDesktopNotifications() {
    if (!('Notification' in window)) {
      showToast('This browser does not support desktop notifications.', 'error');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') showToast('Desktop alerts enabled for new matches.');
      else showToast('Desktop alerts were not enabled. In-app notifications will still work.', 'error');
      openNotifications();
    } catch (error) {
      showToast('Could not enable desktop alerts in this browser.', 'error');
    }
  }

  function openModal(title, subtitle, content, eyebrow = 'CAMPUS COMMUNITY') {
    previousFocus = document.activeElement;
    el('modal-title').textContent = title;
    el('modal-subtitle').textContent = subtitle;
    el('modal-eyebrow').textContent = eyebrow;
    el('modal-content').innerHTML = content;
    el('modal-backdrop').classList.remove('hidden');
    el('modal-backdrop').setAttribute('aria-hidden', 'false');
    el('modal').classList.toggle('wide', Boolean(el('modal-content').querySelector('.item-detail')));
    document.body.style.overflow = 'hidden';
    el('modal').focus();
  }

  function closeModal() {
    el('modal-backdrop').classList.add('hidden');
    el('modal-backdrop').setAttribute('aria-hidden', 'true');
    el('modal-content').innerHTML = '';
    document.body.style.overflow = '';
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
  }

  function openReport(type = 'lost', prefill = {}) {
    const isLost = type === 'lost';
    const title = isLost ? 'Report a lost item' : 'Report a found item';
    const subtitle = isLost ? 'Tell the campus community what went missing.' : 'Share identifying details so the system can look for the rightful owner.';
    const categoryOptions = CATEGORIES.map((category) => `<option value="${escapeHtml(category)}" ${prefill.category === category ? 'selected' : ''}>${escapeHtml(category)}</option>`).join('');
    const characteristicFields = CHARACTERISTICS.map((characteristic, index) => `
      <div class="field">
        <label for="char-${characteristic.key}">${index + 1}. ${escapeHtml(characteristic.label)} <span class="optional">(optional)</span></label>
        <input id="char-${characteristic.key}" name="char_${characteristic.key}" maxlength="60" placeholder="${escapeHtml(characteristic.placeholder)}" value="${escapeHtml(prefill.characteristics?.[characteristic.key] || '')}" />
      </div>`).join('');
    const content = `<form id="report-form" novalidate>
      <div class="form-grid">
        <div class="field full"><label for="item-title">Item name <span aria-hidden="true">*</span></label><input id="item-title" name="title" required maxlength="70" placeholder="e.g. Wireless earbuds case" value="${escapeHtml(prefill.title || '')}" /></div>
        <div class="field"><label for="item-category">Category <span aria-hidden="true">*</span></label><select id="item-category" name="category" required><option value="">Choose a category</option>${categoryOptions}</select></div>
        <div class="field"><label for="item-location">Where ${isLost ? 'was it last seen' : 'was it found'}? <span aria-hidden="true">*</span></label><input id="item-location" name="location" required maxlength="90" placeholder="e.g. Library, first-floor reading area" value="${escapeHtml(prefill.location || '')}" /></div>
        <div class="field"><label for="item-date">Date ${isLost ? 'last seen' : 'found'} <span aria-hidden="true">*</span></label><input id="item-date" name="date" type="date" required max="${todayISO()}" value="${escapeHtml(todayISO())}" /></div>
        <div class="field full"><label for="item-description">Short description <span aria-hidden="true">*</span></label><textarea id="item-description" name="description" required maxlength="500" placeholder="Add a general description. Keep private proof and sensitive identifiers out of the public description."></textarea></div>
        <div class="form-divider"></div>
        <div class="field full"><label>Item characteristics <span aria-hidden="true">*</span></label><p class="field-hint characteristic-hint">Fill in at least 5 and up to all 7 characteristics. The system flags a possible match when 4 or more values match exactly and the category is the same. Use consistent wording for the details you can identify.</p></div>
        ${characteristicFields}
        <div class="form-note characteristic-note">At least 5 fields are required. Only matching counts are shown in notifications; the characteristic values are not displayed in public listing cards. Do not enter serial numbers, passwords, private ID numbers or sensitive personal information.</div>
        <div class="form-divider"></div>
        <div class="form-note">This report will be published under your signed-in student profile: <strong>${escapeHtml(currentProfile?.fullName || 'Campus member')}</strong>. Your email and student ID are not displayed in public listings.</div>
      </div>
      <div class="form-actions"><button class="button button-secondary" type="button" data-close-modal>Cancel</button><button class="button button-primary" type="submit">Publish ${isLost ? 'lost' : 'found'} report <span>→</span></button></div>
    </form>`;
    openModal(title, subtitle, content, isLost ? 'MISSING SOMETHING?' : 'HELP IT FIND ITS OWNER');
    el('report-form').dataset.type = type;
    el('item-title').focus();
    el('report-form').addEventListener('submit', submitReport);
  }

  async function submitReport(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const required = ['title', 'category', 'location', 'date', 'description'];
    for (const key of required) {
      if (!String(data.get(key) || '').trim()) {
        const field = form.querySelector(`[name="${key}"]`);
        field?.focus();
        field?.setAttribute('aria-invalid', 'true');
        showToast('Please complete all required fields.', 'error');
        return;
      }
    }

    const characteristics = {};
    CHARACTERISTICS.forEach(({ key }) => {
      const value = String(data.get(`char_${key}`) || '').trim().replace(/\s+/g, ' ');
      characteristics[key] = value;
    });
    const characteristicCount = Object.values(characteristics).filter(Boolean).length;
    if (characteristicCount < 5 || characteristicCount > 7) {
      const firstEmpty = CHARACTERISTICS.find(({ key }) => !characteristics[key]);
      const focusField = firstEmpty ? el(`char-${firstEmpty.key}`) : el('item-title');
      focusField?.focus();
      showToast(`Add at least 5 characteristics. You have entered ${characteristicCount} of 7.`, 'error');
      return;
    }

    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Publishing…';
    const reporter = currentProfile.fullName;
    const item = {
      title: String(data.get('title')).trim(), type: form.dataset.type,
      category: String(data.get('category')), description: String(data.get('description')).trim(),
      location: String(data.get('location')).trim(), date: String(data.get('date')),
      characteristics,
      characteristicCount,
      reporter, initials: reporter.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
      id: makeId(), ownerId: currentUser.uid, status: 'open', createdAt: new Date().toISOString()
    };
    try {
      await FirebaseClient.createReport(item);
      items = [item, ...items.filter((entry) => entry.id !== item.id)];
      closeModal();
      showToast('Your report is live. CampusFound is checking it for possible matches.');
      renderAll();
      setView('my-reports');
    } catch (error) {
      console.error('Report publish failed:', error);
      showToast(error.message || 'Could not publish your report. Check your Firebase setup and Firestore rules.', 'error');
      submit.disabled = false;
      submit.innerHTML = `Publish ${form.dataset.type} report <span>→</span>`;
    }
  }

  function openItemDetails(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const owner = item.ownerId === currentUser?.uid;
    const canClaim = !owner && item.status !== 'returned';
    const description = item.description || 'No additional description was provided.';
    const imageBlock = item.image ? `<img src="${escapeHtml(item.image)}" alt="Photo of ${escapeHtml(item.title)}">` : `<div class="item-art ${categoryClass(item.category)}"><span class="art-emoji">${categoryEmoji(item.category)}</span></div>`;
    const action = owner ? `<button class="button button-secondary" data-view-claims="${escapeHtml(item.id)}" type="button">Review claim requests</button>${item.status !== 'returned' ? `<button class="button button-primary" data-mark-returned="${escapeHtml(item.id)}" type="button">${svgIcon('check-circle')} Mark as returned</button>` : '<span class="status-badge returned">Successfully returned</span>'}` : canClaim ? `<button class="button button-primary" data-claim-item="${escapeHtml(item.id)}" type="button">${item.type === 'found' ? 'This belongs to me' : 'I found a possible match'} <span>→</span></button>` : '';
    const content = `<div class="item-detail"><div class="detail-visual">${imageBlock}</div><div class="detail-main"><span class="item-status ${statusClass(item)}">${escapeHtml(statusLabel(item))}</span><h3>${escapeHtml(item.title)}</h3><div class="item-category">${escapeHtml(item.category)}</div><p class="detail-description">${escapeHtml(description)}</p><div class="detail-meta"><div class="item-meta">${svgIcon('map-pin')}<span>${escapeHtml(item.location)}</span></div><div class="item-meta">${svgIcon('calendar')}<span>${escapeHtml(formattedDate(item.date))}</span></div><div class="item-meta">${svgIcon('clock')}<span>Reported by ${escapeHtml(item.reporter || 'Campus member')}</span></div><div class="item-meta"><span>${Number(item.characteristicCount || Object.keys(item.characteristics || {}).length) || 0} identifying characteristics submitted</span></div></div></div></div>
      <div class="detail-owner-note">${svgIcon('shield')} For everyone's safety, public listings never display phone numbers, personal email addresses, student ID numbers or private ownership clues. Arrange handover through the campus-approved process.</div>
      <div class="detail-actions">${action}<button class="button button-secondary" data-close-modal type="button">Close</button></div>`;
    openModal('Item details', 'Check the details carefully before taking the next step.', content, `LISTING · ${item.id}`);
  }

  function openClaimForm(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const headline = item.type === 'found' ? 'Request to claim this item' : 'Report a possible match';
    const content = `<div class="claim-callout">Please do not include passwords, full ID numbers or other sensitive information. Describe a detail that only the rightful owner or finder is likely to know. Your request is shared only with the person who posted this report.</div><form id="claim-form" data-item-id="${escapeHtml(item.id)}"><div class="form-grid"><div class="field full"><label for="claim-name">Your name</label><input id="claim-name" name="name" readonly value="${escapeHtml(currentProfile.fullName)}" /></div><div class="field full"><label for="claim-proof">How can you verify the match? <span aria-hidden="true">*</span></label><textarea id="claim-proof" name="proof" required maxlength="350" placeholder="Describe a private identifying detail, or explain where you last had the item."></textarea></div></div><div class="form-actions"><button class="button button-secondary" type="button" data-close-modal>Cancel</button><button class="button button-primary" type="submit">Send request <span>→</span></button></div></form>`;
    openModal(headline, 'Your request will be sent to the account that published this report.', content, 'VERIFY BEFORE HANDOVER');
    el('claim-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const proof = el('claim-proof').value.trim();
      if (!proof) { showToast('Please explain how the item can be verified.', 'error'); return; }
      const button = event.currentTarget.querySelector('button[type="submit"]');
      button.disabled = true; button.textContent = 'Sending…';
      try {
        const target = items.find((entry) => entry.id === id);
        if (!target) throw new Error('This listing is no longer available.');
        await FirebaseClient.createClaim({
          id: makeId(), reportId: target.id, reportOwnerId: target.ownerId,
          claimantId: currentUser.uid, claimantName: currentProfile.fullName,
          proof, status: 'pending', createdAt: new Date().toISOString()
        });
        closeModal();
        showToast('Claim request sent to the report owner.');
      } catch (error) {
        console.error('Claim request failed:', error);
        showToast(error.message || 'Could not send the claim request. Please try again.', 'error');
        button.disabled = false; button.innerHTML = 'Send request <span>→</span>';
      }
    });
  }

  async function openClaims(reportId) {
    try {
      const requests = await FirebaseClient.readClaims(reportId);
      const content = requests.length ? `<div class="claim-requests">${requests.map((request) => `<article class="claim-request"><div class="claim-request-head"><strong>${escapeHtml(request.claimantName || 'Campus member')}</strong><span class="status-badge ${request.status === 'approved' ? 'found' : request.status === 'rejected' ? 'returned' : 'pending'}">${escapeHtml(request.status || 'pending')}</span></div><p>${escapeHtml(request.proof || '')}</p><small>${escapeHtml(formattedDate((request.createdAt || '').slice(0,10)))}</small>${request.status === 'pending' ? `<div class="detail-actions"><button class="button button-primary" data-review-claim="${escapeHtml(request.id)}" data-review-status="approved" data-report-id="${escapeHtml(reportId)}" type="button">Approve</button><button class="button button-secondary" data-review-claim="${escapeHtml(request.id)}" data-review-status="rejected" data-report-id="${escapeHtml(reportId)}" type="button">Decline</button></div>` : ''}</article>`).join('')}</div>` : '<div class="empty-state"><h3>No claim requests yet</h3><p>Requests for this report will appear here.</p></div>';
      openModal('Claim requests', 'Review requests submitted by other signed-in campus users.', content, 'CAMPUS ACCOUNT');
    } catch (error) {
      console.error('Could not load claims:', error);
      showToast(error.message || 'Could not load claim requests. Check the Firestore rules.', 'error');
    }
  }

  async function handleClaimReview(claimId, reportId, status) {
    try {
      await FirebaseClient.updateClaimStatus(claimId, status);
      showToast(status === 'approved' ? 'Claim request approved.' : 'Claim request declined.');
      await openClaims(reportId);
    } catch (error) {
      console.error('Claim review failed:', error);
      showToast(error.message || 'Could not update the claim request.', 'error');
    }
  }

  async function markReturned(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item || item.ownerId !== currentUser?.uid) return;
    try {
      await FirebaseClient.updateReport(id, { status: 'returned', returnedAt: new Date().toISOString() });
      item.status = 'returned';
      renderAll();
      closeModal();
      showToast('Marked as returned. Thank you for closing the loop.');
    } catch (error) {
      console.error('Could not update report:', error);
      showToast(error.message || 'Could not update the report. Check Firestore rules.', 'error');
    }
  }

  function renderAll() {
    renderStats();
    if (activeView === 'dashboard') renderDashboard();
    if (activeView === 'browse') renderBrowse();
    if (activeView === 'my-reports') renderMyReports();
  }

  function showHowItWorks() {
    const content = `<div class="how-list"><div class="claim-callout"><strong>1. Sign in and complete your profile.</strong><br>Create an account using email and password, then add your name, division, roll number and student ID. Academic identifiers are kept in your private account profile.</div><div class="claim-callout"><strong>2. Report clearly.</strong><br>Both the person who lost an item and the person who found it enter 5 to 7 characteristics using the same fields.</div><div class="claim-callout"><strong>3. Automatic matching.</strong><br>The secure matching function compares reports in the same category. Four or more matching characteristic values create a private notification for the owner of the Lost report.</div><div class="claim-callout"><strong>4. Check the finder and verify ownership.</strong><br>The notification shows the found item, campus location and name of the person who uploaded the Found report. A match is only a suggestion, not proof of ownership.</div><div class="claim-callout"><strong>5. Close the report.</strong><br>When an item is returned, update its status so it no longer appears among open reports.</div><p class="field-hint">Live listing and in-app notification updates require your Firebase project to be configured, Firestore rules deployed and the matching Cloud Function deployed. In-app notifications arrive while the account is signed in and the website is open. Push notifications while the site is closed are not configured in this release.</p></div><div class="form-actions"><button class="button button-primary" data-close-modal type="button">Got it</button></div>`;
    openModal('How CampusFound works', 'Four simple steps to help belongings find their way back.', content, 'A BETTER CAMPUS HABIT');
  }

  document.addEventListener('click', (event) => {
    const viewLink = event.target.closest('[data-view-link]');
    if (viewLink) { setView(viewLink.dataset.viewLink); return; }
    const navLink = event.target.closest('[data-view]');
    if (navLink) { event.preventDefault(); setView(navLink.dataset.view); return; }
    const reportButton = event.target.closest('[data-open-report]');
    if (reportButton) { openReport(reportButton.dataset.openReport); return; }
    const openItem = event.target.closest('[data-open-item]');
    if (openItem) { openItemDetails(openItem.dataset.openItem); return; }
    const itemCard = event.target.closest('.item-card');
    if (itemCard && !event.target.closest('button, a')) { openItemDetails(itemCard.dataset.itemId); return; }
    const claim = event.target.closest('[data-claim-item]');
    if (claim) { openClaimForm(claim.dataset.claimItem); return; }
    const returned = event.target.closest('[data-mark-returned]');
    if (returned) { markReturned(returned.dataset.markReturned); return; }
    const claims = event.target.closest('[data-view-claims]');
    if (claims) { openClaims(claims.dataset.viewClaims); return; }
    const claimReview = event.target.closest('[data-review-claim]');
    if (claimReview) { handleClaimReview(claimReview.dataset.reviewClaim, claimReview.dataset.reportId, claimReview.dataset.reviewStatus); return; }
    const notificationItem = event.target.closest('[data-notification-open-item]');
    if (notificationItem) { const itemId = notificationItem.dataset.notificationOpenItem; closeModal(); openItemDetails(itemId); return; }
    if (event.target.closest('[data-enable-notifications]')) { enableDesktopNotifications(); return; }
    if (event.target.closest('[data-close-modal]')) { closeModal(); return; }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !el('modal-backdrop').classList.contains('hidden')) closeModal();
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      setView('browse');
      el('search-input').focus();
    }
    if (event.key === 'Enter' && event.target.matches('.item-card')) openItemDetails(event.target.dataset.itemId);
  });

  el('modal-close').addEventListener('click', closeModal);
  el('modal-backdrop').addEventListener('click', (event) => { if (event.target === el('modal-backdrop')) closeModal(); });
  el('how-it-works').addEventListener('click', showHowItWorks);
  el('notification-toggle').addEventListener('click', openNotifications);
  el('menu-toggle').addEventListener('click', () => el('sidebar').classList.toggle('is-open'));
  el('search-input').addEventListener('input', (event) => { searchTerm = event.target.value; renderBrowse(); });
  el('sort-select').addEventListener('change', (event) => { sortMode = event.target.value; renderBrowse(); });
  document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => { activeTypeFilter = button.dataset.filter; renderBrowse(); }));
  document.querySelectorAll('[data-category]').forEach((button) => button.addEventListener('click', () => { activeCategoryFilter = button.dataset.category; renderBrowse(); }));
  el('clear-filters').addEventListener('click', clearFilters);
  el('empty-reset').addEventListener('click', clearFilters);

  function clearFilters() {
    activeTypeFilter = 'all'; activeCategoryFilter = 'all'; searchTerm = ''; sortMode = 'newest';
    el('search-input').value = ''; el('sort-select').value = 'newest'; renderBrowse();
  }

  function showAuthMessage(message, type = 'error') {
    const node = el('auth-message');
    if (!node) return;
    node.textContent = message || '';
    node.classList.toggle('is-error', type === 'error' && Boolean(message));
    node.classList.toggle('is-success', type === 'success' && Boolean(message));
  }

  function setAuthMode(mode) {
    authMode = mode;
    el('auth-title').textContent = mode === 'login' ? 'Welcome back.' : 'Join your campus.';
    el('auth-intro').textContent = mode === 'login'
      ? 'Sign in with your campus account to browse reports and receive possible-match updates.'
      : 'Create an account to publish reports and receive live match notifications.';
    el('auth-submit').innerHTML = mode === 'login' ? 'Sign in <span>→</span>' : 'Create account <span>→</span>';
    el('auth-toggle').textContent = mode === 'login' ? 'Create an account' : 'I already have an account';
    el('password-reset').classList.toggle('hidden', mode !== 'login');
    el('auth-password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    showAuthMessage('');
  }

  function showAuthGate() {
    el('app-shell').classList.add('hidden');
    el('auth-gate').classList.remove('hidden');
    el('auth-panel').classList.remove('hidden');
    el('profile-panel').classList.add('hidden');
    document.body.classList.add('auth-locked');
  }

  function showProfileSetup() {
    el('auth-panel').classList.add('hidden');
    el('profile-panel').classList.remove('hidden');
    el('auth-gate').classList.remove('hidden');
    el('profile-message').textContent = '';
  }

  function renderProfile() {
    const name = currentProfile.fullName || 'Campus member';
    el('sidebar-student-name').textContent = name;
    el('sidebar-avatar').textContent = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
    el('sidebar-student-meta').textContent = `Division ${currentProfile.division || '—'} · Roll ${currentProfile.rollNumber || '—'}`;
  }

  function showWorkspace() {
    el('auth-gate').classList.add('hidden');
    el('app-shell').classList.remove('hidden');
    document.body.classList.remove('auth-locked');
    el('connection-pill').innerHTML = '<span></span> FIREBASE LIVE';
    renderProfile();
    const initialView = window.location.hash.replace('#', '');
    setView(['dashboard', 'browse', 'my-reports'].includes(initialView) ? initialView : 'dashboard');
    renderAll();
  }

  function stopDataListeners() {
    if (unsubscribeReports) unsubscribeReports();
    if (unsubscribeNotifications) unsubscribeNotifications();
    unsubscribeReports = null;
    unsubscribeNotifications = null;
  }

  function startDataListeners() {
    stopDataListeners();
    unsubscribeReports = FirebaseClient.watchReports((records) => {
      items = records;
      renderAll();
    }, (error) => {
      console.error('Report subscription error:', error);
      showToast('Could not load live reports. Check Firestore rules.', 'error');
    });
    notificationSnapshotInitialised = false;
    unsubscribeNotifications = FirebaseClient.watchNotifications(currentUser.uid, (records) => {
      const oldIds = new Set(notifications.map((entry) => entry.id));
      notifications = records;
      renderNotificationCount();
      if (notificationSnapshotInitialised) {
        const newlyAdded = records.filter((entry) => !oldIds.has(entry.id));
        newlyAdded.forEach((notification) => {
          if (!notification.read) {
            showToast(`Possible match: ${notification.foundItemTitle}, reported by ${notification.finderName}.`);
            sendDesktopMatchAlert(
              { title: notification.lostItemTitle, id: notification.lostItemId },
              { title: notification.foundItemTitle, reporter: notification.finderName, id: notification.foundItemId },
              notification.matchCount
            );
          }
        });
      } else {
        notificationSnapshotInitialised = true;
      }
      if (activeView === 'dashboard') renderDashboard();
    }, (error) => {
      console.error('Notification subscription error:', error);
      showToast('Could not load live notifications. Check Firestore rules.', 'error');
    });
  }

  async function handleAuthenticatedUser(user) {
    currentUser = user;
    try {
      const profile = await FirebaseClient.readProfile(user.uid);
      if (!profile || !profile.fullName || !profile.division || !profile.rollNumber || !profile.studentId) {
        showProfileSetup();
        return;
      }
      currentProfile = profile;
      firebaseReady = true;
      showWorkspace();
      startDataListeners();
    } catch (error) {
      console.error('Profile load failed:', error);
      showAuthGate();
      showAuthMessage('Your account is signed in, but its private student profile could not be loaded. Check the Firestore rules and try again.');
    }
  }

  function firebaseErrorMessage(error) {
    const messages = {
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/user-not-found': 'No account was found for this email. Create an account first.',
      'auth/wrong-password': 'The password is incorrect. Try again or reset it.',
      'auth/invalid-credential': 'Email or password is incorrect.',
      'auth/email-already-in-use': 'This email already has an account. Sign in instead.',
      'auth/weak-password': 'Choose a password with at least 6 characters.',
      'auth/too-many-requests': 'Too many attempts. Please try again later.',
      'auth/operation-not-allowed': 'Email/Password sign-in is not enabled in Firebase Authentication.',
      'auth/network-request-failed': 'Could not reach Firebase. Check your internet connection and try again.',
      'auth/unauthorized-domain': 'This website domain is not authorized in Firebase Authentication settings.',
      'permission-denied': 'Firebase denied this action. Check that the latest Firestore rules are deployed.'
    };
    return messages[error.code] || error.message || 'Something went wrong. Please try again.';
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    if (!firebaseReady && !FirebaseClient.firebaseIsConfigured()) {
      showAuthMessage('First add your Firebase web app configuration in js/firebase-config.js.');
      return;
    }
    const email = el('auth-email').value.trim();
    const password = el('auth-password').value;
    const button = el('auth-submit');
    button.disabled = true;
    button.textContent = authMode === 'login' ? 'Signing in…' : 'Creating account…';
    showAuthMessage('');
    try {
      if (authMode === 'login') await FirebaseClient.login(email, password);
      else await FirebaseClient.createAccount(email, password);
      showAuthMessage('Account verified. Loading your profile…', 'success');
    } catch (error) {
      showAuthMessage(firebaseErrorMessage(error));
    } finally {
      button.disabled = false;
      button.innerHTML = authMode === 'login' ? 'Sign in <span>→</span>' : 'Create account <span>→</span>';
    }
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const profile = {
      fullName: String(data.get('fullName') || '').trim().replace(/\s+/g, ' '),
      division: String(data.get('division') || '').trim(),
      rollNumber: String(data.get('rollNumber') || '').trim(),
      studentId: String(data.get('studentId') || '').trim(),
      email: currentUser.email || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (!profile.fullName || !profile.division || !profile.rollNumber || !profile.studentId) {
      el('profile-message').textContent = 'Complete all four student profile fields to continue.';
      return;
    }
    const button = el('profile-submit');
    button.disabled = true;
    button.textContent = 'Saving profile…';
    try {
      await FirebaseClient.writeProfile(currentUser.uid, profile);
      currentProfile = profile;
      showWorkspace();
      startDataListeners();
    } catch (error) {
      console.error('Profile save failed:', error);
      el('profile-message').textContent = error.message || 'Could not save your profile. Check the users collection rules.';
    } finally {
      button.disabled = false;
      button.innerHTML = 'Save profile and continue <span>→</span>';
    }
  }

  async function startApplication() {
    document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = svgIcon(node.dataset.icon); });
    el('auth-form').addEventListener('submit', handleAuthSubmit);
    el('profile-form').addEventListener('submit', handleProfileSubmit);
    el('auth-toggle').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'signup' : 'login'));
    el('password-reset').addEventListener('click', async () => {
      const email = el('auth-email').value.trim();
      if (!email) { showAuthMessage('Enter your email address first, then select Forgot password.'); return; }
      try {
        await FirebaseClient.sendPasswordReset(email);
        showAuthMessage('Password reset email sent. Check your inbox.', 'success');
      } catch (error) {
        showAuthMessage(firebaseErrorMessage(error));
      }
    });
    el('sign-out-button').addEventListener('click', async () => {
      stopDataListeners();
      try { await FirebaseClient.logout(); } catch (error) { showToast(firebaseErrorMessage(error), 'error'); }
    });

    setAuthMode('login');
    showAuthGate();
    if (!FirebaseClient.firebaseIsConfigured()) {
      el('firebase-config-note').classList.add('is-warning');
      el('firebase-config-note').innerHTML = 'Firebase setup is required before sign-in can work. Open <code>js/firebase-config.js</code> and replace the placeholder values with your web app configuration. Then enable Email/Password Authentication, create Firestore, and publish <code>firestore.rules</code>. See <code>SETUP-FIREBASE.md</code>.';
      return;
    }
    el('firebase-config-note').classList.add('hidden');
    try {
      await FirebaseClient.initializeFirebase();
      firebaseReady = true;
      FirebaseClient.observeAuth((user) => {
        if (user) handleAuthenticatedUser(user);
        else {
          stopDataListeners();
          currentUser = null;
          currentProfile = { fullName: 'Campus member' };
          items = [];
          notifications = [];
          notificationSnapshotInitialised = false;
          showAuthGate();
        }
      });
    } catch (error) {
      console.error('Firebase initialisation failed:', error);
      el('firebase-config-note').classList.remove('hidden');
      el('firebase-config-note').classList.add('is-warning');
      el('firebase-config-note').textContent = `Firebase could not initialise: ${error.message}`;
    }
  }

  el('modal-close').addEventListener('click', closeModal);
  el('modal-backdrop').addEventListener('click', (event) => { if (event.target === el('modal-backdrop')) closeModal(); });
  el('how-it-works').addEventListener('click', showHowItWorks);
  el('notification-toggle').addEventListener('click', openNotifications);
  el('menu-toggle').addEventListener('click', () => el('sidebar').classList.toggle('is-open'));
  el('search-input').addEventListener('input', (event) => { searchTerm = event.target.value; renderBrowse(); });
  el('sort-select').addEventListener('change', (event) => { sortMode = event.target.value; renderBrowse(); });
  document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => { activeTypeFilter = button.dataset.filter; renderBrowse(); }));
  document.querySelectorAll('[data-category]').forEach((button) => button.addEventListener('click', () => { activeCategoryFilter = button.dataset.category; renderBrowse(); }));
  el('clear-filters').addEventListener('click', clearFilters);
  el('empty-reset').addEventListener('click', clearFilters);

  startApplication();
})();
