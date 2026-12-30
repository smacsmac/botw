// Settings: language, visibility, hidden sets, backup, install, credits.
import { html, icon, fsPossible } from '../ui.js';
import { t, L, profileName } from '../i18n.js';
import { DB, setVisibleByPrefs } from '../data.js';
import { state, save, exportState, importState, resetState, activeProfile } from '../state.js';
import { setArt } from '../components.js';
import { syncAvailable, syncNow, statusText, SY, newerOnPC, localBuild } from '../sync.js';
import { SHOP_NAME, shopUrl, autoShopUrl, cleanShopUrl } from './shop.js';

let installEvent = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; window.__rerender?.(); });

// ---- offline map: every tile of zooms 0-4 (341 files) into the service worker's tile cache
const TILE_CACHE = 'tiles-v1';
const TILE_URLS = [];
for (let z = 0; z <= 4; z++) for (let x = 0; x < 2 ** z; x++) for (let y = 0; y < 2 ** z; y++) TILE_URLS.push(`tiles/${z}/${x}_${y}.jpg`);
const tiles = { done: null, running: false, failed: 0 };

async function countCachedTiles() {
  if (!('caches' in window)) return;
  const cache = await caches.open(TILE_CACHE);
  const keys = await cache.keys();
  const want = new Set(TILE_URLS.map((u) => new URL(u, location.href).href));
  tiles.done = keys.filter((r) => want.has(r.url)).length;
}

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || !!window.Capacitor;

export function render() {
  const hidden = DB.sets.filter((s) => state.hiddenSets[s.id]);
  const sw = (key, label, hint) => html`<div class="setting">
    <div class="txt"><div class="t1">${label}</div><div class="t2">${hint}</div></div>
    <label class="switch"><input type="checkbox" data-pref="${key}" ${state.prefs[key] ? 'checked' : ''}><span></span></label>
  </div>`;
  return html`
    <h1 style="margin:4px 2px 12px">${t('settings')}</h1>
    <div class="card">
      <div class="setting">
        <div class="txt"><div class="t1">${icon('globe')} ${t('language')}</div><div class="t2">${t('language_hint')}</div></div>
        <div class="seg">
          <button class="${state.lang === 'fr' ? 'on' : ''}" data-act="setLang" data-id="fr">FR</button>
          <button class="${state.lang === 'en' ? 'on' : ''}" data-act="setLang" data-id="en">EN</button>
        </div>
      </div>
    </div>

    <div class="section-title">${t('display')}</div>
    <div class="card">
      ${sw('showDLC', t('show_dlc'), t('show_dlc_hint'))}
      ${sw('showAmiibo', t('show_amiibo'), t('show_amiibo_hint'))}
      ${sw('fsBtn', t('fs_setting', { name: profileName(activeProfile()) }), fsPossible() ? t('fs_hint') : `${t('fs_hint')} ${t('fs_unavailable')}`)}
    </div>

    <div class="section-title">${SHOP_NAME}</div>
    <div class="card">
      ${sw('shop', t('shop_btn_setting', { name: profileName(activeProfile()) }), t('shop_btn_hint', { shop: SHOP_NAME }))}
      <div class="setting">
        <div class="txt">
          <div class="t1">${t('shop_url')}</div><div class="t2">${t('shop_url_hint', { shop: SHOP_NAME })}</div>
          <input class="pm-input shop-input" type="url" inputmode="url" data-shopurl value="${state.prefs.shopUrl || ''}" placeholder="${autoShopUrl()}" spellcheck="false" autocomplete="off" autocapitalize="off">
        </div>
      </div>
      <div class="setting btn-row">
        <a class="btn" href="#/magasin">${icon('shop')}${t('shop_open', { shop: SHOP_NAME })}</a>
        <a class="btn ghost" href="${shopUrl()}" rel="noopener">${t('shop_direct')}</a>
      </div>
    </div>

    <div class="section-title">${t('hidden_sets')}</div>
    <div class="card">
      ${hidden.length ? hidden.map((s) => html`<div class="setting">
        <div class="slot" style="--s:46px">${s.pieces[0] ? html`<img src="img/armor/${DB.pieces[s.pieces[0]].icon}.png" alt="">` : ''}</div>
        <div class="txt"><div class="t1">${L(s.name)}</div>${!setVisibleByPrefs(s) ? html`<div class="t2">${s.cat}</div>` : ''}</div>
        <button class="btn ghost sm" data-act="unhideSet" data-id="${s.id}">${icon('eye')}${t('unhide_set')}</button>
      </div>`) : html`<div class="setting"><div class="txt t2 muted">${t('no_hidden')}</div></div>`}
    </div>

    ${!isStandalone() ? html`<div class="section-title">${t('install')}</div>
    <div class="card pad stack">
      <div class="small">${t('install_hint')}</div>
      ${installEvent ? html`<button class="btn" data-act="install">${icon('download')}${t('install_btn')}</button>` : ''}
    </div>` : ''}

    ${'caches' in window ? html`<div class="section-title">${t('offline')}</div>
    <div class="card pad stack">
      <div class="small">${t('offline_hint')}</div>
      ${tiles.done === TILE_URLS.length
        ? html`<div class="small" style="color:var(--green)">${icon('check')} ${t('offline_done')}</div>`
        : html`<button class="btn ghost block" data-act="downloadTiles" ${tiles.running ? 'disabled' : ''}>${icon('download')}${tiles.running
          ? t('offline_progress', { n: tiles.done || 0, t: TILE_URLS.length })
          : t('offline_btn')}</button>
          ${tiles.failed ? html`<div class="small" style="color:var(--red)">${t('offline_failed', { n: tiles.failed })}</div>` : ''}`}
    </div>` : ''}

    ${syncAvailable() ? html`<div class="section-title">${t('sync_title')}</div>
    <div class="card pad stack">
      <div class="small">${t('sync_hint')}</div>
      <div class="sync-row"><span class="sync-dot" data-st="${SY.state}"></span><span id="syncStatus" class="small" data-st="${SY.state}">${statusText()}</span></div>
      <button class="btn ghost block" data-act="syncNow" ${SY.busy ? 'disabled' : ''}>${icon('globe')}${t('sync_now')}</button>
      <div class="dim small mono">${t('sync_version')} ${localBuild()}</div>
      ${newerOnPC() ? html`<button class="btn block" data-act="reloadApp">${icon('download')}${t('sync_newer')} · ${t('reload')}</button>` : ''}
    </div>` : ''}

    <div class="section-title">${t('progress')} · ${profileName(activeProfile())}</div>
    <div class="card pad stack">
      <button class="btn ghost block" data-act="exportState">${icon('download')}${t('export')}</button>
      <label class="btn ghost block" style="position:relative">${icon('upload')}${t('import')}<input type="file" accept="application/json,.json" data-import style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
      <button class="btn danger block" data-act="resetState">${icon('trash')}${t('reset')}</button>
    </div>

    <div class="section-title">${t('about')}</div>
    <div class="card pad about">
      <p>${t('about_text')}</p>
      <p class="dim small">${t('credits')} :</p>
      <ul class="small credits">${DB.credits.map((c) => html`<li><b>${c.url ? html`<a href="${c.url}" target="_blank" rel="noopener">${c.name}</a>` : c.name}</b> — ${L(c.what)}</li>`)}</ul>
      <p class="dim small" style="margin-top:10px">${t('data_version')} : ${DB.version}</p>
    </div>
  `;
}

export function mount(root) {
  if (tiles.done === null && !tiles.running && 'caches' in window) {
    tiles.done = 0;
    countCachedTiles().then(() => window.__rerender?.()).catch(() => {});
  }
  root.querySelectorAll('input[data-pref]').forEach((inp) => {
    if (inp._bound) return;
    inp._bound = true;
    inp.addEventListener('change', () => { state.prefs[inp.dataset.pref] = inp.checked; save(); });
  });
  const url = root.querySelector('input[data-shopurl]');
  if (url && !url._bound) {
    url._bound = true;
    url.addEventListener('change', () => {
      const v = cleanShopUrl(url.value);
      if (url.value.trim() && !v) { window.__toast?.(t('shop_url_bad')); return; }
      state.prefs.shopUrl = v;
      save();
    });
    url.addEventListener('keydown', (e) => { if (e.key === 'Enter') url.blur(); });
  }
  const file = root.querySelector('input[data-import]');
  if (file && !file._bound) {
    file._bound = true;
    file.addEventListener('change', async () => {
      const f = file.files[0];
      if (!f) return;
      try { importState(await f.text()); window.__toast?.(t('imported')); } catch (e) { window.__toast?.(t('import_error')); }
      file.value = '';
    });
  }
}

export const actions = {
  syncNow() { syncNow(true); },
  reloadApp() { location.reload(); },
  setLang(el) { state.lang = el.dataset.id; document.documentElement.lang = state.lang; save(); },
  exportState() {
    const blob = new Blob([exportState()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hyrule-armory-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  resetState(el, { toast }) { if (confirm(t('reset_confirm', { name: profileName(activeProfile()) }))) { resetState(); toast(t('reset_done')); } },
  async downloadTiles() {
    if (tiles.running) return;
    tiles.running = true; tiles.failed = 0;
    window.__rerender?.();
    try {
      const cache = await caches.open(TILE_CACHE);
      const have = new Set((await cache.keys()).map((r) => r.url));
      const todo = TILE_URLS.filter((u) => !have.has(new URL(u, location.href).href));
      tiles.done = TILE_URLS.length - todo.length;
      for (let i = 0; i < todo.length; i += 8) {
        await Promise.all(todo.slice(i, i + 8).map((u) => cache.add(u).then(() => { tiles.done++; }, () => { tiles.failed++; })));
        window.__rerender?.();
      }
    } finally {
      tiles.running = false;
      window.__rerender?.();
    }
  },
  async install() {
    if (!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice.catch(() => {});
    installEvent = null;
    window.__rerender?.();
  },
};
