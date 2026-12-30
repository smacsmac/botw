// "Mon magasin": jazz, the family's shop game, shown inside the app.
//
// On the Fire tablet, the Amazon Kids browser opens the Armurerie (port 8798)
// but not jazz, on the same address with another port. In a frame, the page
// the browser checks stays the Armurerie's. The button that leads here is
// turned on per user in Settings (state.prefs.shop, synced with the PC).
import { html, icon } from '../ui.js';
import { t } from '../i18n.js';
import { state } from '../state.js';
import { syncAvailable } from '../sync.js';

export const SHOP_NAME = 'Mon magasin';
const PORTS = { 'http:': 8802, 'https:': 8803 };   // jazz-sync.mjs, beside botw-sync.mjs on the PC
const PAGES = 'https://smacsmac.github.io/jazz/';

/** jazz beside this copy: the PC's when the PC serves the app, else the GitHub copy. */
export function autoShopUrl() {
  if (syncAvailable() && PORTS[location.protocol]) return `${location.protocol}//${location.hostname}:${PORTS[location.protocol]}/`;
  return PAGES;
}
/** The address typed in Settings, else the automatic one. */
export const shopUrl = () => state.prefs.shopUrl || autoShopUrl();

/** What was typed, as an address: "192.168.50.184:8802" becomes "http://192.168.50.184:8802/"; '' if it isn't one. */
export function cleanShopUrl(v) {
  v = String(v || '').trim();
  if (!v) return '';
  if (!/^https?:\/\//i.test(v)) v = 'http://' + v;
  try {
    const u = new URL(v);   // Chromium takes "pas une adresse" as a host, encoded: the name is checked too
    return /^https?:$/.test(u.protocol) && /^([\w-]+\.)*[\w-]+$|^\[[\da-f:.]+\]$/i.test(u.hostname) ? u.href : '';
  } catch { return ''; }
}

// A frame cannot tell that its page failed, so the address is tried first:
// an unreachable server gets a sentence, not a blank box. A page that
// answers stays in the frame (an opaque answer is enough).
const probe = { url: null, st: 'wait' };   // 'wait' | 'ok' | 'down'
async function check(url) {
  probe.url = url; probe.st = 'wait';
  const ac = new AbortController();
  const to = setTimeout(() => ac.abort(), 8000);
  let st = 'ok';
  try { await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ac.signal }); } catch { st = 'down'; } finally { clearTimeout(to); }
  if (probe.url !== url) return;
  probe.st = st;
  if (st === 'down') window.__rerender?.();
}

export const fullBleed = true;

export function render() {
  const url = shopUrl();
  const down = probe.url === url && probe.st === 'down';
  return html`<div class="shop-wrap">${down
    ? html`<div class="card pad stack shop-down">
        <div class="shop-down-title">${icon('shop')} ${t('shop_down', { name: SHOP_NAME })}</div>
        <div class="small">${t('shop_down_hint', { url })}</div>
        <div class="btn-row">
          <button class="btn" data-act="shopRetry">${t('shop_retry')}</button>
          <a class="btn ghost" href="${url}" rel="noopener">${t('shop_direct')}</a>
        </div>
      </div>`
    : html`<iframe class="shop-frame" src="${url}" title="${SHOP_NAME}" allow="camera; microphone; clipboard-read; clipboard-write; fullscreen" allowfullscreen></iframe>`}</div>`;
}

export function mount() {
  const url = shopUrl();
  if (probe.url !== url) check(url);
}

export function unmount() { probe.url = null; probe.st = 'wait'; }

export const actions = {
  shopRetry() { probe.url = null; probe.st = 'wait'; window.__rerender?.(); },
};
