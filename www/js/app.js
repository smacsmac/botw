// Hyrule Armory — app shell: routing, rendering, global actions.
import { html, icon, toast, haptic } from './ui.js';
import { t, detectLang } from './i18n.js';
import { state, save, onChange, setFlag } from './state.js';
import { loadData, DB } from './data.js';
import { initSync } from './sync.js';
import * as setsView from './views/sets.js';
import * as setView from './views/set.js';
import * as pieceView from './views/piece.js';
import * as mapView from './views/map.js';
import * as regionView from './views/region.js';
import * as materialsView from './views/materials.js';
import * as materialView from './views/material.js';
import * as settingsView from './views/settings.js';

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
  if (keepFocus) {
    const el = viewEl.querySelector(keepFocus);
    if (el && document.activeElement !== el) { el.focus(); if (caret != null) el.setSelectionRange(caret, caret); }
  }
  updateChrome(route);
}

function updateChrome(route) {
  document.querySelectorAll('#tabs .tab').forEach((a) => a.classList.toggle('active', a.dataset.tab === route.tab));
  const back = document.getElementById('backBtn');
  back.hidden = !route.parent;
  document.getElementById('settingsBtn').classList.toggle('active', route.view === settingsView);
  const n = materialsView.remainingCount();
  const badge = document.getElementById('matBadge');
  badge.hidden = !n;
  badge.textContent = n > 99 ? '99+' : n;
}

function translateChrome() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelector('.brand-text').textContent = t('app_name');
  document.title = t('app_name');
  document.getElementById('backBtn').setAttribute('aria-label', t('back'));
  document.getElementById('settingsBtn').setAttribute('aria-label', t('settings'));
}

function injectIcons() {
  document.querySelectorAll('[data-ico]').forEach((el) => { el.innerHTML = String(icon(el.dataset.ico)); });
  document.getElementById('backBtn').innerHTML = String(icon('back'));
  document.getElementById('settingsBtn').innerHTML = String(icon('gear'));
}

function measureHeader() {
  const h = document.getElementById('topbar').offsetHeight;
  document.documentElement.style.setProperty('--header-h', h + 'px');
}

// ---------------------------------------------------------------- actions
const ctx = { toast, haptic };
const common = {
  back() { goBack(); },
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
window.addEventListener('resize', measureHeader);

window.__rerender = (opts) => render(opts);
// after a sync brought changes from the PC: the language may have changed too
window.__refresh = () => { document.documentElement.lang = state.lang; translateChrome(); render(); };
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
