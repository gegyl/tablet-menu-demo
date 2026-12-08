import { CATEGORIES, MENU, STRINGS } from './data.js';
import { MockPOS } from './mockPos.js';
import {
  addLine, setQty, totals, reconcile, unitPrice, validateSelections, formatMoney,
} from './cart.js';

const SYNC_INTERVAL_MS = 8000;
const DONE_SCREEN_RESET_MS = 60000;

const pos = new MockPOS(MENU, { latencyMs: 350 });
const params = new URLSearchParams(location.search);

const storage = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode etc. */ }
  },
};

const state = {
  lang: storage.get('menu.lang', 'en'),
  table: params.get('table') || '12',
  menu: new Map(),
  version: 0,
  category: CATEGORIES[0].id,
  cart: storage.get('menu.cart', []),
  modal: null, // { itemId, selections, note, qty, showErrors }
  sync: 'syncing',
  lastSync: null,
  outbox: [],
  screen: 'menu',
  orderNumber: null,
  queuedNotice: false,
  sending: false,
  staffOpen: false,
};

const root = document.getElementById('app');
const t = (key) => STRINGS[state.lang][key];
const L = (obj) => obj[state.lang] ?? obj.en;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

function saveCart() { storage.set('menu.cart', state.cart); }

// ---------------- Rendering ----------------

function render() {
  root.innerHTML = state.screen === 'done' ? doneScreen() : menuScreen();
  renderModal();
  renderStaff();
  renderStatus();
}

function header() {
  return `
  <header class="topbar">
    <div class="brand"><span class="logo">竹</span><div><strong>Bamboo Bowl</strong><small>${t('table')} ${esc(state.table)}</small></div></div>
    <div class="topbar-right">
      <span id="sync-status" class="pill"></span>
      <div class="lang" role="group" aria-label="Language">
        <button data-action="lang" data-lang="en" class="${state.lang === 'en' ? 'on' : ''}">EN</button>
        <button data-action="lang" data-lang="zh" class="${state.lang === 'zh' ? 'on' : ''}">中文</button>
      </div>
      <button class="ghost" data-action="staff">${t('staff')}</button>
    </div>
  </header>`;
}

function menuScreen() {
  const items = [...state.menu.values()].filter((i) => i.category === state.category);
  return `
  ${header()}
  <div class="layout">
    <nav class="cats">
      ${CATEGORIES.map((c) => `<button data-action="cat" data-id="${c.id}" class="${c.id === state.category ? 'on' : ''}">${esc(L(c.name))}</button>`).join('')}
    </nav>
    <main class="grid">
      ${items.map(itemCard).join('')}
    </main>
    ${cartPanel()}
  </div>`;
}

function itemCard(item) {
  return `
  <button class="card ${item.soldOut ? 'sold' : ''}" data-action="open" data-id="${item.id}" ${item.soldOut ? 'aria-disabled="true"' : ''}>
    <div class="art" style="--h:${item.hue}"><span>${item.emoji}</span>
      ${item.soldOut ? `<em class="badge sold">${t('soldOut')}</em>` : item.popular ? `<em class="badge">${t('popular')}</em>` : ''}
    </div>
    <div class="card-body">
      <h3>${esc(L(item.name))}</h3>
      <p>${esc(L(item.desc))}</p>
      <strong>${formatMoney(item.price)}</strong>
    </div>
  </button>`;
}

function describeSelections(item, selections) {
  if (!item) return '';
  const parts = [];
  for (const g of item.options || []) {
    for (const id of [].concat(selections[g.id] ?? [])) {
      const c = g.choices.find((x) => x.id === id);
      if (c) parts.push(L(c.name));
    }
  }
  return parts.join(' · ');
}

function cartPanel() {
  const sum = totals(state.cart);
  const lines = state.cart.map((l) => {
    const item = state.menu.get(l.itemId);
    if (!item) return '';
    return `
    <li>
      <div class="line-main">
        <strong>${esc(L(item.name))}</strong>
        <small>${esc(describeSelections(item, l.selections))}${l.note ? ` · “${esc(l.note)}”` : ''}</small>
      </div>
      <div class="stepper">
        <button data-action="qty" data-key="${esc(l.key)}" data-delta="-1" aria-label="-">−</button>
        <span>${l.qty}</span>
        <button data-action="qty" data-key="${esc(l.key)}" data-delta="1" aria-label="+">+</button>
      </div>
      <span class="line-price">${formatMoney(l.unitPrice * l.qty)}</span>
    </li>`;
  }).join('');
  return `
  <aside class="cart">
    <h2>${t('yourOrder')} ${sum.count ? `<span class="count">${sum.count}</span>` : ''}</h2>
    ${state.cart.length ? `<ul>${lines}</ul>` : `<p class="empty">${t('empty')}</p>`}
    <dl>
      <div><dt>${t('subtotal')}</dt><dd>${formatMoney(sum.subtotal)}</dd></div>
      <div><dt>${t('tax')}</dt><dd>${formatMoney(sum.tax)}</dd></div>
      <div class="grand"><dt>${t('total')}</dt><dd>${formatMoney(sum.total)}</dd></div>
    </dl>
    <button class="primary" data-action="send" ${!state.cart.length || state.sending ? 'disabled' : ''}>${state.sending ? t('sending') : t('send')}</button>
  </aside>`;
}

function doneScreen() {
  return `
  ${header()}
  <section class="done">
    <div class="check">${state.queuedNotice ? '⏳' : '✓'}</div>
    <h1>${state.queuedNotice ? t('queued') : t('orderSent')}</h1>
    ${state.orderNumber ? `<p class="order-no">${t('orderNumber')}${state.orderNumber}</p>` : ''}
    ${state.queuedNotice ? '' : `<p>${t('orderSentBody')}</p>`}
    <button class="primary" data-action="new">${t('newOrder')}</button>
  </section>`;
}

function renderModal() {
  let el = document.getElementById('modal');
  if (!state.modal) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'modal';
    el.className = 'overlay';
    document.body.appendChild(el);
  }
  const m = state.modal;
  const item = state.menu.get(m.itemId);
  const errors = m.showErrors ? validateSelections(item, m.selections) : [];
  const price = unitPrice(item, m.selections) * m.qty;
  el.innerHTML = `
  <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(L(item.name))}">
    <div class="art big" style="--h:${item.hue}"><span>${item.emoji}</span></div>
    <div class="sheet-body">
      <h2>${esc(L(item.name))}</h2>
      <p class="muted">${esc(L(item.desc))}</p>
      ${(item.options || []).map((g) => {
        const chosen = [].concat(m.selections[g.id] ?? []);
        return `
        <fieldset class="${errors.includes(g.id) ? 'err' : ''}">
          <legend>${esc(L(g.name))} <small>${g.required ? t('required') : `${t('upTo')} ${g.max}`}</small></legend>
          <div class="chips">
          ${g.choices.map((c) => `
            <button data-action="choose" data-group="${g.id}" data-choice="${c.id}" class="chip ${chosen.includes(c.id) ? 'on' : ''}">
              ${esc(L(c.name))}${c.price ? ` <small>+${formatMoney(c.price)}</small>` : ''}
            </button>`).join('')}
          </div>
        </fieldset>`;
      }).join('')}
      <label class="note">${t('note')}
        <textarea id="note" maxlength="120" placeholder="${t('notePlaceholder')}">${esc(m.note)}</textarea>
      </label>
      ${errors.length ? `<p class="error">${t('chooseRequired')}</p>` : ''}
    </div>
    <footer class="sheet-foot">
      <button class="ghost" data-action="close">${t('cancel')}</button>
      <div class="stepper big">
        <button data-action="mqty" data-delta="-1" aria-label="-">−</button><span>${m.qty}</span><button data-action="mqty" data-delta="1" aria-label="+">+</button>
      </div>
      <button class="primary" data-action="add">${t('add')} · ${formatMoney(price)}</button>
    </footer>
  </div>`;
}

function renderStaff() {
  let el = document.getElementById('staff');
  if (!state.staffOpen) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'staff';
    el.className = 'overlay right';
    document.body.appendChild(el);
  }
  el.innerHTML = `
  <div class="drawer" role="dialog" aria-label="${t('staffTitle')}">
    <header><h2>${t('staffTitle')}</h2><button class="ghost" data-action="staff">${t('close')}</button></header>
    <p class="muted">${t('staffHint')}</p>
    <div class="staff-tools">
      <button class="secondary" data-action="sync">${t('syncNow')}</button>
      <label class="toggle"><input type="checkbox" data-action="offline" ${pos.offline ? 'checked' : ''}> ${t('simulateOffline')}</label>
      <span class="muted">${t('queue')}: ${state.outbox.length} · POS v${pos.version} · Tablet v${state.version}</span>
    </div>
    <table>
      <thead><tr><th></th><th>${t('available')}</th><th>${t('price')}</th></tr></thead>
      <tbody>
      ${[...pos.items.values()].map((i) => `
        <tr>
          <td>${i.emoji} ${esc(L(i.name))}</td>
          <td><input type="checkbox" data-action="avail" data-id="${i.id}" ${i.soldOut ? '' : 'checked'}></td>
          <td><input type="number" step="0.01" min="0.5" data-action="price" data-id="${i.id}" value="${(i.price / 100).toFixed(2)}"></td>
        </tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function renderStatus() {
  const el = document.getElementById('sync-status');
  if (!el) return;
  const map = { ok: ['ok', t('synced')], syncing: ['busy', t('syncing')], offline: ['bad', t('offline')] };
  const [cls, label] = map[state.sync];
  const time = state.lastSync && state.sync === 'ok'
    ? ` · ${new Date(state.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : '';
  el.className = `pill ${cls}`;
  el.textContent = label + time;
}

function toast(message, kind = '') {
  const box = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2800);
  setTimeout(() => el.remove(), 3300);
}

// ---------------- Data flow ----------------

function applyReconcile() {
  const result = reconcile(state.cart, state.menu);
  state.cart = result.cart;
  for (const l of result.removed) {
    const item = state.menu.get(l.itemId);
    toast(`${item ? L(item.name) : l.itemId} ${t('removedSoldOut')}`, 'warn');
  }
  for (const r of result.repriced) {
    const item = state.menu.get(r.line.itemId);
    toast(`${L(item.name)}: ${t('priceChanged')} ${formatMoney(r.from)} → ${formatMoney(r.to)}`, 'warn');
  }
  if (state.modal && state.menu.get(state.modal.itemId)?.soldOut) {
    toast(`${L(state.menu.get(state.modal.itemId).name)} ${t('removedSoldOut')}`, 'warn');
    state.modal = null;
  }
  saveCart();
}

async function initialLoad() {
  try {
    const { version, items } = await pos.getMenu();
    state.menu = new Map(items.map((i) => [i.id, i]));
    state.version = version;
    state.sync = 'ok';
    state.lastSync = Date.now();
    applyReconcile();
  } catch {
    state.sync = 'offline';
  }
  render();
}

async function syncChanges() {
  if (!state.menu.size) return initialLoad();
  state.sync = 'syncing';
  renderStatus();
  try {
    const { version, changes } = await pos.getChangesSince(state.version);
    for (const c of changes) {
      const item = state.menu.get(c.id);
      if (item) item[c.field] = c.value;
    }
    state.version = version;
    state.sync = 'ok';
    state.lastSync = Date.now();
    if (changes.length) {
      applyReconcile();
      render();
    }
  } catch {
    state.sync = 'offline';
  }
  renderStatus();
  if (state.staffOpen) renderStaffMeta();
}

function renderStaffMeta() {
  // Refresh only the counters, so a half-typed price is not wiped out.
  const meta = document.querySelector('#staff .staff-tools .muted');
  if (meta) meta.textContent = `${t('queue')}: ${state.outbox.length} · POS v${pos.version} · Tablet v${state.version}`;
}

function buildOrder() {
  return {
    clientOrderId: newId(),
    table: state.table,
    createdAt: Date.now(),
    lines: state.cart.map((l) => ({
      itemId: l.itemId, qty: l.qty, selections: l.selections, note: l.note,
      unitPrice: l.unitPrice, basePrice: state.menu.get(l.itemId).price,
    })),
    totals: totals(state.cart),
  };
}

async function sendOrder() {
  if (!state.cart.length || state.sending) return;
  const order = buildOrder();
  state.sending = true;
  render();
  try {
    const { orderNumber } = await pos.submitOrder(order);
    finishOrder(orderNumber, false);
  } catch (e) {
    if (e.code === 'NETWORK') {
      state.outbox.push(order); // keep it and retry in the background
      finishOrder(null, true);
    } else if (e.code === 'REJECTED') {
      state.sending = false;
      toast(t('rejected'), 'warn');
      await syncChanges();
      render();
    } else {
      state.sending = false;
      render();
      throw e;
    }
  }
}

function finishOrder(orderNumber, queued) {
  state.cart = [];
  saveCart();
  state.sending = false;
  state.orderNumber = orderNumber;
  state.queuedNotice = queued;
  state.screen = 'done';
  render();
  clearTimeout(finishOrder.timer);
  finishOrder.timer = setTimeout(resetToMenu, DONE_SCREEN_RESET_MS);
}

function resetToMenu() {
  state.screen = 'menu';
  state.orderNumber = null;
  state.queuedNotice = false;
  render();
}

async function flushOutbox() {
  for (const order of [...state.outbox]) {
    try {
      const { orderNumber } = await pos.submitOrder(order);
      state.outbox = state.outbox.filter((o) => o !== order);
      toast(`${t('orderSent')} ${t('orderNumber')}${orderNumber}`, 'ok');
      if (state.screen === 'done' && state.queuedNotice) {
        state.orderNumber = orderNumber;
        state.queuedNotice = false;
        render();
      }
    } catch (e) {
      if (e.code === 'NETWORK') return; // still offline, try next round
      state.outbox = state.outbox.filter((o) => o !== order);
      toast(t('rejected'), 'warn');
    }
  }
  if (state.staffOpen) renderStaffMeta();
}

// ---------------- Events ----------------

function openItem(id) {
  const item = state.menu.get(id);
  if (!item || item.soldOut) return;
  const selections = {};
  for (const g of item.options || []) {
    if (g.required && g.max === 1) selections[g.id] = g.choices[0].id; // sensible default
  }
  state.modal = { itemId: id, selections, note: '', qty: 1, showErrors: false };
  renderModal();
}

function choose(groupId, choiceId) {
  const m = state.modal;
  const group = state.menu.get(m.itemId).options.find((g) => g.id === groupId);
  if (group.max === 1) {
    m.selections[groupId] = choiceId;
  } else {
    const cur = [].concat(m.selections[groupId] ?? []);
    if (cur.includes(choiceId)) m.selections[groupId] = cur.filter((x) => x !== choiceId);
    else if (cur.length < group.max) m.selections[groupId] = [...cur, choiceId];
  }
  renderModal();
}

function addFromModal() {
  const m = state.modal;
  const item = state.menu.get(m.itemId);
  if (validateSelections(item, m.selections).length) {
    m.showErrors = true;
    renderModal();
    return;
  }
  state.cart = addLine(state.cart, { item, selections: m.selections, note: m.note, qty: m.qty });
  saveCart();
  state.modal = null;
  toast(`${t('added')}: ${L(item.name)}`, 'ok');
  render();
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) {
    if (e.target.classList?.contains('overlay')) {
      state.modal = null;
      state.staffOpen = false;
      renderModal();
      renderStaff();
    }
    return;
  }
  const { action } = btn.dataset;
  switch (action) {
    case 'lang': state.lang = btn.dataset.lang; storage.set('menu.lang', state.lang); document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en'; render(); break;
    case 'cat': state.category = btn.dataset.id; render(); break;
    case 'open': openItem(btn.dataset.id); break;
    case 'choose': choose(btn.dataset.group, btn.dataset.choice); break;
    case 'mqty': state.modal.qty = Math.max(1, Math.min(20, state.modal.qty + Number(btn.dataset.delta))); renderModal(); break;
    case 'close': state.modal = null; renderModal(); break;
    case 'add': addFromModal(); break;
    case 'qty': {
      const line = state.cart.find((l) => l.key === btn.dataset.key);
      if (line) { state.cart = setQty(state.cart, line.key, line.qty + Number(btn.dataset.delta)); saveCart(); render(); }
      break;
    }
    case 'send': sendOrder(); break;
    case 'new': clearTimeout(finishOrder.timer); resetToMenu(); break;
    case 'staff': state.staffOpen = !state.staffOpen; renderStaff(); break;
    case 'sync': syncChanges().then(flushOutbox); break;
    default: break;
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'note' && state.modal) state.modal.note = e.target.value;
});

document.addEventListener('change', (e) => {
  const { action, id } = e.target.dataset;
  if (action === 'avail') pos.setSoldOut(id, !e.target.checked);
  if (action === 'price') pos.setPrice(id, Math.round(parseFloat(e.target.value) * 100));
  if (action === 'offline') pos.offline = e.target.checked;
  if (action) renderStaffMeta();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { state.modal = null; state.staffOpen = false; renderModal(); renderStaff(); }
});

document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
render();
initialLoad();
setInterval(() => { syncChanges().then(flushOutbox); }, SYNC_INTERVAL_MS);
