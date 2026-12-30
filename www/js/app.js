// Hyrule Armory — app shell: routing, rendering, global actions.
import { html, icon, toast, haptic, fsActive, fsPossible, toggleFullscreen } from './ui.js';
import { t, L, detectLang, profileName } from './i18n.js';
import { state, save, onChange, setFlag, profiles, activeProfile, profileSlot, applyTheme, switchProfile, addProfile,
  updateProfile, deleteProfile, THEMES, MAX_PROFILES } from './state.js';
import { loadData, DB } from './data.js';
import { initSync, syncAvailable } from './sync.js';
import { quickPieceBox } from './components.js';
import * as setsView from './views/sets.js';
import * as setView from './views/set.js';
import * as pieceView from './views/piece.js';
import * as mapView from './views/map.js';
import * as regionView from './views/region.js';
import * as materialsView from './views/materials.js';
import * as materialView from './views/material.js';
import * as settingsView from './views/settings.js';
import * as shopView from './views/shop.js';

const ROUTES = [
  { re: /^\/sets$/, view: setsView, tab: 'sets' },
  { re: /^\/set\/([\w-]+)$/, view: setView, tab: 'sets', parent: '#/sets' },
  { re: /^\/piece\/([\w-]+)$/, view: pieceView, tab: 'sets', parent: '#/sets' },
  { re: /^\/map$/, view: mapView, tab: 'map' },
  { re: /^\/map\/(piece|region|place)\/([\w-]+)$/, view: mapView, tab: 'map', parent: '#/map' },
  { re: /^\/region\/([\w-]+)$/, view: regionView, tab: 'map', parent: '#/map' },
  { re: /^\/materials$/, view: materialsView, tab: 'materials' },
  { re: /^\/material\/([\w-]+)$/, view: materialView, tab: 'materials', parent: '#/materials' },
  { re: /^\/settings$/, view: settingsView, tab: null, parent: '#/sets' },
  { re: /^\/magasin$/, view: shopView, tab: null, parent: '#/sets' },
];

const viewEl = document.getElementById('view');
let current = null;        // { route, params, hash, parts }
const stack = [];          // hashes visited in this session (to know back vs forward)
let lastNavWasBack = false;
const scrollMem = new Map();

function match(hash) {
  const path = hash.replace(/^#/, '') || '/sets';
  for (const r of ROUTES) {
    const m = path.match(r.re);
    if (m) return { route: r, params: m.slice(1).filter((x) => x !== undefined) };
  }
  return null;
}

/** Replace only the top-level blocks whose markup changed, so maps, inputs and scroll survive re-renders. */
function morph(container, markup, prevParts) {
  const tpl = document.createElement('template');
  tpl.innerHTML = markup;
  const nodes = [...tpl.content.childNodes].filter((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()));
  const parts = nodes.map((n) => (n.nodeType === 1 ? n.outerHTML : n.textContent));
  const live = [...container.childNodes];
  if (!prevParts || live.length !== prevParts.length) {
    container.replaceChildren(...nodes);
    return parts;
  }
  // Keep every block whose markup is unchanged at the same position; replace,
  // append or drop the others (e.g. the map's bottom sheet comes and goes).
  const n = Math.max(parts.length, live.length);
  for (let i = 0; i < n; i++) {
    if (i >= parts.length) live[i].remove();
    else if (i >= live.length) container.appendChild(nodes[i]);
    else if (parts[i] !== prevParts[i]) live[i].replaceWith(nodes[i]);
  }
  return parts;
}

function render({ keepFocus, caret } = {}) {
  const hash = location.hash || '#/sets';
  const m = match(hash);
  if (!m) { location.replace('#/sets'); return; }
  const same = current && current.hash === hash;
  if (!same) {
    if (current) {
      scrollMem.set(current.hash, window.scrollY);
      current.route.view.unmount?.();
    }
  }
  const { route, params } = m;
  const view = route.view;
  viewEl.classList.toggle('full', !!view.fullBleed);
  viewEl.classList.toggle('wide', !!view.wide);
  document.body.classList.toggle('map-mode', !!view.fullBleed);
  const markup = String(view.render(params));
  const parts = morph(viewEl, markup, same ? current.parts : null);
  current = { route, params, hash, parts };
  if (!same) {
    viewEl.classList.remove('view-enter');
    void viewEl.offsetWidth;
    viewEl.classList.add('view-enter');
    const y = lastNavWasBack ? scrollMem.get(hash) : 0;
    window.scrollTo(0, y || 0);
  }
  view.mount?.(viewEl, params);
  if (!same) qp.id = null;
  renderQuick();
  if (keepFocus) {
    const el = viewEl.querySelector(keepFocus);
    if (el && document.activeElement !== el) { el.focus(); if (caret != null) el.setSelectionRange(caret, caret); }
  }
  updateChrome(route);
}

// ---------------------------------------------------------------- quick piece box
// In the list of sets, a piece opens a small box under it: found, upgrade
// level, link to its page. It follows the piece when the page scrolls and is
// redrawn with the view, so a tap inside shows its effect at once.
const qp = { id: null };
function setQuick(id) { qp.id = id; renderQuick(); }
function renderQuick() {
  const box = document.getElementById('quickPiece');
  const p = qp.id && DB.pieces[qp.id];
  const anchor = p && viewEl.querySelector(`[data-act="quickPiece"][data-id="${qp.id}"]`);
  viewEl.querySelectorAll('.quick-slot.open').forEach((b) => b.classList.remove('open'));
  if (!anchor) { qp.id = null; box.hidden = true; box.replaceChildren(); return; }
  anchor.classList.add('open');
  const fresh = box.hidden;
  box.innerHTML = String(quickPieceBox(p));
  box.hidden = false;
  if (fresh) { box.classList.remove('anim'); void box.offsetWidth; box.classList.add('anim'); }
  placeQuick();
}
function placeQuick() {
  const box = document.getElementById('quickPiece');
  const anchor = qp.id && viewEl.querySelector(`[data-act="quickPiece"][data-id="${qp.id}"]`);
  if (!anchor || box.hidden) return;
  const a = anchor.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
  const top0 = (document.getElementById('topbar')?.getBoundingClientRect().bottom || 0) + 6;
  const below = a.bottom + 8 + h <= innerHeight - 8 || a.top - 8 - h < top0;
  box.style.left = Math.round(Math.min(Math.max(8, a.left + a.width / 2 - w / 2), innerWidth - w - 8)) + 'px';
  box.style.top = Math.round(below ? a.bottom + 8 : a.top - 8 - h) + 'px';
  box.classList.toggle('up', !below);
}
document.addEventListener('click', (e) => {
  if (!qp.id || e.target.closest('#quickPiece, [data-act="quickPiece"]')) return;
  setQuick(null);
  e.preventDefault(); e.stopPropagation();   // a tap beside the box only closes it
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && qp.id) setQuick(null); });
window.addEventListener('scroll', placeQuick, { passive: true });
window.addEventListener('resize', placeQuick);

function updateChrome(route) {
  document.querySelectorAll('#tabs .tab').forEach((a) => a.classList.toggle('active', a.dataset.tab === route.tab));
  const back = document.getElementById('backBtn');
  back.hidden = !route.parent;
  document.getElementById('settingsBtn').classList.toggle('active', route.view === settingsView);
  const shop = document.getElementById('shopBtn');
  shop.hidden = !state.prefs.shop;                 // turned on per user, in Settings
  shop.classList.toggle('active', route.view === shopView);
  paintFs();
  const n = materialsView.remainingCount();
  const badge = document.getElementById('matBadge');
  badge.hidden = !n;
  badge.textContent = n > 99 ? '99+' : n;
}

function translateChrome() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelector('.brand-text').textContent = t('app_name');
  document.title = t('app_name');
  document.getElementById('backBtn').setAttribute('aria-label', t('back'));
  document.getElementById('settingsBtn').setAttribute('aria-label', t('settings'));
  const shop = document.getElementById('shopBtn');
  shop.setAttribute('aria-label', shopView.SHOP_NAME);
  shop.title = shopView.SHOP_NAME;
  paintFs();
  applyTheme();
  renderProfileChrome();
}

// ---------------------------------------------------------------- users (profiles)
// The button left of the settings shows who is playing; its box switches,
// adds (up to four), renames, recolors and deletes. Everything else follows
// the active profile (state.js).
const pm = { open: false, edit: null, del: false };
const initial = (p) => (p.name ? [...p.name][0].toUpperCase() : String(profileSlot(p)));
const hexOf = (p) => (THEMES[p.color] || THEMES.sheikah).hex;

function renderProfileChrome() {
  const btn = document.getElementById('profileBtn');
  const p = activeProfile();
  btn.innerHTML = String(html`<span class="pav" style="--pc:${hexOf(p)}">${initial(p)}</span>`);
  btn.setAttribute('aria-label', t('profile_btn', { name: profileName(p) }));
  btn.title = profileName(p);
  btn.setAttribute('aria-expanded', String(pm.open));
  btn.classList.toggle('active', pm.open);
  const menu = document.getElementById('profileMenu');
  menu.hidden = !pm.open;
  if (!pm.open) { menu.replaceChildren(); return; }
  if (menu.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;   // typing a name
  menu.innerHTML = String(profileMenu());
  menu.setAttribute('aria-label', t('profiles_title'));
  const inp = menu.querySelector('#pmName');
  if (inp) {
    inp.addEventListener('input', () => { updateProfile(pm.edit, { name: inp.value }, { silent: true }); paintNames(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); finishEdit(); } });
  }
}

/** While a name is typed: the button and the row follow, the box is not redrawn (the field keeps the focus). */
function paintNames() {
  const p = activeProfile();
  document.querySelector('#profileBtn .pav').textContent = initial(p);
  for (const x of profiles.list) {
    const row = document.querySelector(`#profileMenu [data-row="${x.id}"]`);
    if (row) { row.querySelector('.pm-name').textContent = profileName(x); row.querySelector('.pav').textContent = initial(x); }
  }
}

function profileMenu() {
  const list = profiles.list;
  return html`
    <div class="pm-head"><b>${t('profiles_title')}</b><span class="dim small">${list.length}/${MAX_PROFILES}</span></div>
    ${list.map((p) => {
      const on = p.id === profiles.active;
      const editing = pm.edit === p.id;
      return html`<div class="pm-row ${on ? 'on' : ''} ${editing ? 'editing' : ''}" data-row="${p.id}">
        <button class="pm-pick" data-act="profilePick" data-id="${p.id}" aria-pressed="${on}">
          <span class="pav" style="--pc:${hexOf(p)}">${initial(p)}</span><span class="pm-name">${profileName(p)}</span>${on ? icon('check', 'pm-on') : ''}
        </button>
        <button class="icon-btn pm-edit-btn ${editing ? 'active' : ''}" data-act="profileEdit" data-id="${p.id}" aria-label="${t('profile_edit', { name: profileName(p) })}" aria-expanded="${editing}">${icon('pencil')}</button>
      </div>
      ${editing ? html`<div class="pm-form">
        <label class="pm-label" for="pmName">${t('profile_name')}</label>
        <input id="pmName" class="pm-input" type="text" value="${p.name}" placeholder="${t('profile_n', { n: profileSlot(p) })}" maxlength="24" autocomplete="off" enterkeyhint="done">
        <div class="pm-label">${t('profile_color')}</div>
        <div class="pm-colors">${Object.entries(THEMES).map(([c, th]) => html`<button class="pm-sw ${p.color === c ? 'on' : ''}" style="--pc:${th.hex}" data-act="profileColor" data-id="${c}" aria-label="${L(th.name)}" title="${L(th.name)}" aria-pressed="${p.color === c}">${p.color === c ? icon('check') : ''}</button>`)}</div>
        <div class="pm-actions">
          ${list.length > 1 ? (pm.del
            ? html`<button class="btn danger sm" data-act="profileDelete" data-id="${p.id}">${icon('trash')}${t('profile_delete_sure', { name: profileName(p) })}</button>`
            : html`<button class="btn ghost sm" data-act="profileDeleteAsk">${icon('trash')}${t('profile_delete')}</button>`) : html`<span></span>`}
          <button class="btn sm" data-act="profileDone">${icon('check')}${t('profile_done')}</button>
        </div>
      </div>` : ''}`;
    })}
    ${list.length < MAX_PROFILES
      ? html`<button class="btn ghost block pm-add" data-act="profileAdd">${icon('plus')}${t('profile_add')}</button>`
      : html`<p class="dim small pm-note">${t('profile_max')}</p>`}
    <p class="dim small pm-note">${t('profile_hint')}${syncAvailable() ? ' ' + t('profile_hint_sync') : ''}</p>`;
}

function setMenu(open) {
  const wasEditing = !!pm.edit;
  pm.open = open; pm.edit = null; pm.del = false;
  renderProfileChrome();
  if (wasEditing) save();          // a renamed profile: let the sync know
}
function focusName() { const i = document.getElementById('pmName'); if (i) { i.focus(); i.select(); } }
function finishEdit() {
  pm.edit = null; pm.del = false;
  if (document.activeElement) document.activeElement.blur();
  save();                          // a renamed profile: redraw and let the sync know
}

document.addEventListener('click', (e) => {
  if (pm.open && !e.target.closest('#profileMenu, #profileBtn')) setMenu(false);
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pm.open) setMenu(false); });

function injectIcons() {
  document.querySelectorAll('[data-ico]').forEach((el) => { el.innerHTML = String(icon(el.dataset.ico)); });
  document.getElementById('backBtn').innerHTML = String(icon('back'));
  document.getElementById('settingsBtn').innerHTML = String(icon('gear'));
  document.getElementById('shopBtn').innerHTML = String(icon('shop'));
}

// The full-screen button: turned on per user in Settings, like the shop's.
function paintFs() {
  const b = document.getElementById('fsBtn');
  b.hidden = !(state.prefs.fsBtn && fsPossible());
  const on = fsActive();
  if (b.dataset.on !== String(on) || !b.firstChild) { b.dataset.on = String(on); b.innerHTML = String(icon(on ? 'shrink' : 'expand')); }
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', t(on ? 'fs_exit' : 'fs_enter'));
  b.title = t(on ? 'fs_exit' : 'fs_enter');
}
document.addEventListener('fullscreenchange', paintFs);
document.addEventListener('webkitfullscreenchange', paintFs);

function measureHeader() {
  const h = document.getElementById('topbar').offsetHeight;
  document.documentElement.style.setProperty('--header-h', h + 'px');
}

// ---------------------------------------------------------------- actions
const ctx = { toast, haptic };
const common = {
  back() { goBack(); },
  fullscreen() { toggleFullscreen(); },
  setLevel(el) {
    const id = el.dataset.id;
    const lvl = Number(el.dataset.level);
    if (lvl) state.level[id] = lvl; else delete state.level[id];
    if (lvl > 0) setFlag('found', id, true); // owning an upgraded piece means you found it
    haptic();
    save();
  },
  quickPiece(el) { setQuick(qp.id === el.dataset.id ? null : el.dataset.id); },
  haveInc(el) { const id = el.dataset.id; state.have[id] = (state.have[id] || 0) + 1; save(); },
  haveDec(el) { const id = el.dataset.id; const v = Math.max(0, (state.have[id] || 0) - 1); if (v) state.have[id] = v; else delete state.have[id]; save(); },
  toggleFound(el) {
    const id = el.dataset.id;
    const on = !state.found[id];
    setFlag('found', id, on);
    if (!on) delete state.level[id];
    haptic(on ? 25 : 10);
    if (on) toast(t('found_toast'));
    save();
  },
  toggleTracked(el) {
    const id = el.dataset.id;
    const on = !state.tracked[id];
    setFlag('tracked', id, on);
    haptic();
    toast(on ? t('tracked_toast') : t('untracked_toast'));
    save();
  },
  hideSet(el) {
    setFlag('hiddenSets', el.dataset.id, true);
    haptic();
    toast(t('set_hidden_toast'));
    save();
  },
  unhideSet(el) {
    setFlag('hiddenSets', el.dataset.id, false);
    haptic();
    toast(t('set_unhidden_toast'));
    save();
  },
  profileMenu() { setMenu(!pm.open); },
  profilePick(el) {
    const id = el.dataset.id;
    if (id === profiles.active) { setMenu(false); return; }
    pm.open = false; pm.edit = null; pm.del = false;
    switchProfile(id);
    haptic();
    toast(t('profile_hello', { name: profileName(activeProfile()) }));
  },
  profileEdit(el) {
    const id = el.dataset.id;
    pm.edit = pm.edit === id ? null : id; pm.del = false;
    renderProfileChrome();
    if (pm.edit) focusName();
  },
  profileColor(el) {
    const inp = document.getElementById('pmName');
    if (inp) inp.blur();
    updateProfile(pm.edit, { color: el.dataset.id, ...(inp ? { name: inp.value } : {}) });
  },
  profileAdd() {
    const id = addProfile();
    if (!id) return;
    pm.edit = id; pm.del = false;
    haptic();
    renderProfileChrome();
    focusName();
  },
  profileDeleteAsk() { pm.del = true; renderProfileChrome(); },
  profileDelete(el) {
    const p = profiles.list.find((x) => x.id === el.dataset.id);
    if (!p) return;
    const name = profileName(p);
    pm.edit = null; pm.del = false;
    deleteProfile(p.id);
    toast(t('profile_deleted', { name }));
  },
  profileDone() { finishEdit(); },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const fn = current?.route.view.actions?.[act] || common[act];
  if (!fn) return;
  e.preventDefault();
  e.stopPropagation();
  fn(el, ctx, e);
});

function goBack() {
  if (stack.length > 1) history.back();
  else if (current?.route.parent) location.replace(current.route.parent);
}

function trackNav() {
  const h = location.hash || '#/sets';
  lastNavWasBack = stack.length >= 2 && stack[stack.length - 2] === h;
  if (lastNavWasBack) stack.pop();
  else if (stack[stack.length - 1] !== h) stack.push(h);
}

window.addEventListener('hashchange', () => { trackNav(); render(); });
// "I have N" fields (Materials, a material, a region): typed numbers
document.addEventListener('change', (e) => {
  const inp = e.target.closest?.('input[data-have]');
  if (!inp) return;
  const v = Math.max(0, Math.min(9999, parseInt(inp.value, 10) || 0));
  if (v) state.have[inp.dataset.have] = v; else delete state.have[inp.dataset.have];
  save();
});
document.addEventListener('focusin', (e) => { if (e.target.matches?.('input[data-have]')) e.target.select(); });
window.addEventListener('resize', measureHeader);

window.__rerender = (opts) => render(opts);
// after a sync brought changes from the PC: the language, the profiles and their colors may have changed too
window.__refresh = () => { translateChrome(); render(); };
window.__toast = toast;

// ---------------------------------------------------------------- native shell (Capacitor APK)
function setupNative() {
  const cap = window.Capacitor;
  if (!cap || !cap.Plugins) return;
  const { App, StatusBar } = cap.Plugins;
  try { StatusBar?.setOverlaysWebView?.({ overlay: false }); StatusBar?.setBackgroundColor?.({ color: '#0a1418' }); StatusBar?.setStyle?.({ style: 'DARK' }); } catch (e) { /* plugin missing */ }
  App?.addListener?.('backButton', () => {
    if (stack.length > 1) history.back();
    else if (current?.route.parent) location.replace(current.route.parent);
    else if (current && current.route.view !== setsView) location.replace('#/sets');
    else App.exitApp();
  });
}

// ---------------------------------------------------------------- boot
async function boot() {
  if (!state.lang) { state.lang = detectLang(); save({ silent: true }); }
  document.documentElement.lang = state.lang;
  applyTheme();
  injectIcons();
  translateChrome();
  measureHeader();
  try {
    await loadData();
  } catch (e) {
    viewEl.innerHTML = String(html`<div class="card pad empty"><h2>Oops</h2><p>${String(e)}</p></div>`);
    document.getElementById('splash').classList.add('gone');
    return;
  }
  onChange(() => { translateChrome(); render(); });
  trackNav();
  render();
  initSync();
  setupNative();
  setTimeout(() => document.getElementById('splash').classList.add('gone'), 250);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.Capacitor) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot();
