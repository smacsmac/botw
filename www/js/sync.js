// Sync with the PC.
//
// When the app is served by botw-sync.mjs (on the PC, also shown in the hub),
// every device keeps its own copy and works offline, and the PC keeps one
// file that they all merge with, record by record: a profile (its name and
// color), and for each profile a piece found, an upgrade level, a tracked
// piece, a hidden set, a material count, a shrine done, a shared setting.
// Each record carries the time it last changed and a deletion leaves a dated
// "gone" mark, so what was unticked on one device is not ticked again by
// another. The newest wins; a tie goes to the PC's copy.
//
// Keys: `profil/p2` for a profile, `p2/found/<piece>` for its records. Which
// profile is active stays on each device.
//
// Served from anywhere else (GitHub Pages), this module does nothing: the
// server writes its build into <meta name="botw-build">, the static copy
// keeps the placeholder.
import { state, save, onChange, profiles, profileState, readProfileState, setProfiles, PROFILE_IDS } from './state.js';
import { t } from './i18n.js';
import { toast } from './ui.js';

const KEY = 'hyrule-armory:sync';          // this device's bookkeeping (never synced)
const COLLS = ['found', 'level', 'tracked', 'hiddenSets', 'have', 'done'];
// Shared settings. Map layers, filters and sort orders stay on each device:
// a phone and a PC don't want the same.
const SETTINGS = {
  lang: { get: (s) => s.lang, set: (s, v) => { s.lang = v; }, def: undefined },
  showDLC: { get: (s) => s.prefs.showDLC, set: (s, v) => { s.prefs.showDLC = v; }, def: true },
  showAmiibo: { get: (s) => s.prefs.showAmiibo, set: (s, v) => { s.prefs.showAmiibo = v; }, def: true },
  // The "Mon magasin" button belongs to a user, not to a device: turned on
  // for one user, it shows wherever that user is chosen.
  shop: { get: (s) => s.prefs.shop || undefined, set: (s, v) => { s.prefs.shop = !!v; }, def: false },
  shopUrl: { get: (s) => s.prefs.shopUrl || undefined, set: (s, v) => { s.prefs.shopUrl = String(v || ''); }, def: '' },
  fsBtn: { get: (s) => s.prefs.fsBtn || undefined, set: (s, v) => { s.prefs.fsBtn = !!v; }, def: false },
};
const GONE_DAYS = 90;
const FORMAT = 2;                                          // 1: one profile, keys without a profile
const LEGACY = /^(found|level|tracked|hiddenSets|have|done|settings)\//;

const meta = document.querySelector('meta[name="botw-build"]');
const BUILD = meta && meta.content && meta.content !== '__BUILD__' ? meta.content : '';
export const syncAvailable = () => !!BUILD && /^https?:$/.test(location.protocol);

// ---------------------------------------------------------------- bookkeeping
let st = { h: null, t: {}, gone: {}, dirty: false, etag: null, last: 0, id: '' };
function loadSt() {
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* start fresh */ }
  if (!st.id) st.id = Math.random().toString(36).slice(2, 10);
  // bookkeeping of the single-profile format: start over (a first look, so the PC's copy wins)
  if (st.v !== FORMAT) st = { h: null, t: {}, gone: {}, dirty: false, etag: null, last: st.last || 0, id: st.id, v: FORMAT };
}
function saveSt() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage full */ } }

const device = () => (/Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iOS'
  : /Windows/i.test(navigator.userAgent) ? 'Windows' : 'appareil') + ' ' + st.id;

// ---------------------------------------------------------------- records
const empty = (v) => v === undefined || v === null || v === false || v === 0;
function flatten() {
  const out = new Map();
  for (const p of profiles.list) {
    out.set('profil/' + p.id, { name: p.name || '', color: p.color || 'sheikah' });
    const s = profileState(p.id);
    for (const c of COLLS) for (const [k, v] of Object.entries(s[c] || {})) if (!empty(v)) out.set(`${p.id}/${c}/${k}`, v);
    for (const [k, d] of Object.entries(SETTINGS)) { const v = d.get(s); if (v !== undefined && v !== null) out.set(`${p.id}/settings/${k}`, v); }
  }
  return out;
}

/** The PC's copy in the single-profile format: its records become the first profile's. */
function upgrade(R) {
  const rec = { ...(R.rec || {}) }, t = { ...(R.t || {}) }, gone = { ...(R.gone || {}) };
  let old = false;
  for (const k of Object.keys(rec)) {
    if (!LEGACY.test(k)) continue;
    old = true;
    const nk = 'p1/' + k;
    if (!(nk in rec) && !(nk in gone)) { rec[nk] = rec[k]; t[nk] = t[k]; }
    delete rec[k]; delete t[k];
  }
  for (const k of Object.keys(gone)) if (LEGACY.test(k)) { old = true; delete gone[k]; }
  if (old && !Object.keys(rec).some((k) => k.startsWith('profil/'))) { rec['profil/p1'] = { name: '', color: 'sheikah' }; t['profil/p1'] = 0; }
  return { rec, t, gone };
}

// cyrb53: a short fingerprint of each record, to tell what changed without
// keeping a second copy of everything.
function hash(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const hv = (v) => hash(JSON.stringify(v));

/** Compare the device with what it was at the last look: what changed gets the
 *  time of now, what disappeared gets a "gone" mark. The first look stamps
 *  everything 0, so the PC's copy wins over a fresh device's defaults. */
function scan() {
  const now = Date.now(), cur = flatten(), first = !st.h, h = {};
  let changed = false;
  for (const [k, v] of cur) {
    const x = hv(v); h[k] = x;
    if (first) { if (st.t[k] == null) st.t[k] = 0; delete st.gone[k]; changed = true; }
    else if (st.h[k] !== x) { st.t[k] = Math.max(now, (st.t[k] || 0) + 1); delete st.gone[k]; changed = true; }
  }
  if (!first) for (const k of Object.keys(st.h)) if (!(k in h)) { st.gone[k] = Math.max(now, (st.t[k] || 0) + 1); delete st.t[k]; changed = true; }
  for (const k of Object.keys(st.t)) if (!(k in h)) delete st.t[k];
  st.h = h;
  if (changed) st.dirty = true;
  saveSt();
  return changed;
}

function localDoc() {
  const rec = {};
  for (const [k, v] of flatten()) rec[k] = v;
  return { rec, t: { ...st.t }, gone: { ...st.gone } };
}
const side = (D, k) => (k in D.rec ? { rec: true, at: +D.t[k] || 0, v: D.rec[k] }
  : D.gone && k in D.gone ? { rec: false, at: +D.gone[k] || 0 } : null);

function merge(Lo, R) {
  const M = { rec: {}, t: {}, gone: {} }, old = Date.now() - GONE_DAYS * 864e5;
  const keys = new Set([...Object.keys(Lo.rec), ...Object.keys(Lo.gone), ...Object.keys(R.rec || {}), ...Object.keys(R.gone || {})]);
  for (const k of [...keys].sort()) {
    const l = side(Lo, k), r = side({ rec: R.rec || {}, t: R.t || {}, gone: R.gone || {} }, k);
    const w = !l ? r : !r ? l : l.at > r.at ? l : r;
    if (w.rec) { M.rec[k] = w.v; M.t[k] = w.at; } else if (w.at > old) M.gone[k] = w.at;
  }
  return M;
}
function sig(D) {
  const parts = [];
  for (const k of Object.keys(D.rec || {}).sort()) parts.push(k, JSON.stringify(D.rec[k]), String(D.t && D.t[k]));
  parts.push('~');
  for (const k of Object.keys(D.gone || {}).sort()) parts.push(k, String(D.gone[k]));
  return hash(parts.join('\u0001'));
}

/** Put the merged records into the app. Returns how many records changed. */
function apply(M) {
  const before = flatten();
  let ids = Object.keys(M.rec).filter((k) => k.startsWith('profil/')).map((k) => k.slice(7)).filter((id) => PROFILE_IDS.includes(id)).sort();
  if (!ids.length) {
    // every profile deleted somewhere: keep this device's first one, as new
    const p = profiles.list[0], k = 'profil/' + p.id;
    M.rec[k] = { name: p.name || '', color: p.color || 'sheikah' }; M.t[k] = Date.now(); delete M.gone[k];
    ids = [p.id];
  }
  // what belongs to no profile any more (changed somewhere after the profile was deleted) goes too
  for (const k of Object.keys(M.rec)) {
    const pid = k.split('/')[0];
    if (k.startsWith('profil/') ? !ids.includes(k.slice(7)) : !ids.includes(pid)) { delete M.rec[k]; delete M.t[k]; M.gone[k] = Date.now(); }
  }
  const byProfile = {};
  for (const k of Object.keys(M.rec)) { const i = k.indexOf('/'); (byProfile[k.slice(0, i)] ||= []).push(k); }
  const states = {};
  for (const id of ids) {
    const s = id === profiles.active ? state : readProfileState(id);
    for (const c of COLLS) s[c] = {};
    for (const k of byProfile[id] || []) {
      const [, c, ...rest] = k.split('/');
      if (COLLS.includes(c)) s[c][rest.join('/')] = M.rec[k];
    }
    for (const [k, d] of Object.entries(SETTINGS)) {
      const key = `${id}/settings/${k}`;
      if (key in M.rec) d.set(s, M.rec[key]);
      else if (M.gone[key] != null && d.def !== undefined) d.set(s, d.def);
    }
    states[id] = s;
  }
  setProfiles(ids.map((id) => ({ id, ...M.rec['profil/' + id] })), states);
  const after = flatten();
  let n = 0;
  for (const k of new Set([...before.keys(), ...after.keys()])) {
    if ((before.has(k) ? hv(before.get(k)) : '') !== (after.has(k) ? hv(after.get(k)) : '')) n++;
  }
  st.t = {}; st.gone = { ...M.gone }; st.h = {};
  for (const [k, v] of after) { st.h[k] = hv(v); st.t[k] = M.t[k] != null ? M.t[k] : 0; }
  return n;
}

// ---------------------------------------------------------------- talking to the PC
export const SY = { state: '', msg: '', got: 0, busy: false, again: false, timer: 0, pending: false, pcBuild: '' };
let applying = false;

async function fetchT(url, opt = {}, ms = 8000) {
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { cache: 'no-store', ...opt, signal: ac.signal }); } finally { clearTimeout(to); }
}
const url = (p) => new URL(p, location.origin + '/').href;

async function getDoc(useEtag) {
  const r = await fetchT(url('donnees'), { headers: useEtag && st.etag ? { 'If-None-Match': st.etag } : {} }, 10000);
  if (r.status === 304) return { same: true, etag: st.etag };
  if (r.status === 404) return { doc: null, etag: null };
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const doc = await r.json();
  if (!doc || doc._app !== 'botw' || typeof doc.rec !== 'object') throw new Error(t('sync_bad_reply'));
  return { doc, etag: r.headers.get('ETag') };
}

export async function syncNow(manual = false) {
  if (!syncAvailable()) return;
  if (SY.busy) { SY.again = true; return; }
  SY.busy = true; SY.state = 'busy'; SY.got = 0; paint();
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      scan();
      let g = await getDoc(true);
      if (g.same) {
        if (!st.dirty) break;                 // nothing new on either side
        g = await getDoc(false);              // something to send: merge with the real thing
      }
      const R = g.doc || { rec: {}, t: {}, gone: {} };
      const M = merge(localDoc(), upgrade(R));
      applying = true;
      const n = apply(M);
      applying = false;
      if (n) { SY.got += n; save({ silent: true }); refreshSoon(); }
      if (!g.doc || sig(M) !== sig(R)) {
        const body = JSON.stringify({ _app: 'botw', v: FORMAT, at: Date.now(), by: device(), ...M });
        const p = await fetchT(url('donnees'), { method: 'PUT', headers: { 'Content-Type': 'application/json', 'If-Match': g.etag || '*' }, body }, 20000);
        if (p.status === 412) { st.etag = null; continue; }   // another device wrote first: merge again
        if (!p.ok) { let why = 'HTTP ' + p.status; try { why = (await p.json()).error || why; } catch (e) { /* keep */ } throw new Error(why); }
        st.etag = p.headers.get('ETag') || null;
      } else st.etag = g.etag;
      st.dirty = false;
      break;
    }
    st.last = Date.now(); saveSt();
    SY.state = 'ok'; SY.msg = '';
  } catch (err) {
    applying = false;
    const off = err.name === 'AbortError' || /Failed to fetch|NetworkError|Load failed/i.test(err.message) || !navigator.onLine;
    SY.state = off ? 'off' : 'err'; SY.msg = off ? '' : err.message;
  }
  SY.busy = false; paint();
  if (manual) toast(statusText());
  if (SY.again) { SY.again = false; setTimeout(() => syncNow(false), 0); }
}

function syncSoon(ms = 1500) {
  if (!syncAvailable()) return;
  clearTimeout(SY.timer);
  SY.timer = setTimeout(() => syncNow(false), ms);
}

// The screen is not redrawn under the user's fingers: what came from the PC
// shows right away unless a text field has the focus, then at the next change.
const calm = () => { const a = document.activeElement; return !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
function refreshSoon() {
  if (calm()) { SY.pending = false; window.__refresh?.(); } else SY.pending = true;
}

async function checkBuild() {
  try {
    const r = await fetchT(url('health'), {}, 6000);
    if (r.ok) { const h = await r.json(); if (h && h.app === 'botw') SY.pcBuild = h.build || ''; }
  } catch (e) { /* offline */ }
}
export const newerOnPC = () => !!(SY.pcBuild && BUILD && SY.pcBuild !== BUILD);
export const localBuild = () => BUILD;

// ---------------------------------------------------------------- status text
const hhmm = (ms) => new Date(ms).toLocaleTimeString(state.lang === 'fr' ? 'fr-FR' : undefined, { hour: '2-digit', minute: '2-digit' });
export function statusText() {
  switch (SY.state) {
    case 'busy': return t('sync_busy');
    case 'off': return t('sync_off');
    case 'err': return t('sync_err', { m: SY.msg });
    case 'ok': return t('sync_ok', { h: hhmm(st.last) }) + (SY.got ? ' · ' + t('sync_got', { n: SY.got }) : '');
    default: return st.last ? t('sync_ok', { h: hhmm(st.last) }) : t('sync_never');
  }
}
function paint() {
  const el = document.getElementById('syncStatus');
  if (el) { el.textContent = statusText(); el.dataset.st = SY.state; }
  const dot = document.querySelector('.sync-dot');
  if (dot) dot.dataset.st = SY.state;
  const btn = document.querySelector('[data-act="syncNow"]');
  if (btn) btn.disabled = SY.busy;
}

// ---------------------------------------------------------------- wiring
export function initSync() {
  if (!syncAvailable()) return;
  loadSt();
  scan();
  // every local change: note it now (its time is the time of the change) and send it soon
  onChange(() => { if (!applying && scan()) syncSoon(1500); });
  const leave = () => { clearTimeout(SY.timer); syncNow(false); };
  const back = () => { syncSoon(300); checkBuild(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); else back(); });
  window.addEventListener('pagehide', leave);
  window.addEventListener('online', () => syncSoon(800));
  // The hub says when it shows or puts away its box: a framed page stays
  // "visible" to the browser even when the hub hides it.
  window.addEventListener('message', (e) => {
    if (window.parent === window || e.source !== window.parent) return;
    const d = e.data;
    if (!d || d.type !== 'hub:visibilite') return;
    if (d.visible) back(); else leave();
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (SY.pending && calm()) refreshSoon(); }, 0));
  window.addEventListener('hashchange', () => { SY.pending = false; });
  setInterval(() => syncNow(false), 45000);
  setInterval(checkBuild, 10 * 60000);
  setTimeout(() => { syncNow(false); checkBuild(); }, 1200);
}
