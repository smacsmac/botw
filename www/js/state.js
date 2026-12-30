// Persistent user state (localStorage), one per profile, with a tiny change-notification system.
//
// Up to four people share the app (on one PC, each on a phone): every profile
// has its own progress, settings and color. `state` is always the active
// profile's; switching swaps its contents in place, so every module that
// imported it sees the new one. Which profile is active is this device's
// choice: it is never synced.
const LEGACY = 'hyrule-armory:v1';              // the single-profile state of earlier versions
const keyOf = (id) => LEGACY + ':' + id;        // a profile's state
const REG = 'hyrule-armory:profiles';           // the list of profiles and the active one
export const MAX_PROFILES = 4;
export const PROFILE_IDS = ['p1', 'p2', 'p3', 'p4'];   // fixed slots: two devices never make two "first" profiles

// Profile colors. app.css holds the matching palettes (:root[data-theme]).
export const THEMES = {
  sheikah: { hex: '#43d6ef', name: { en: 'Sheikah blue', fr: 'Bleu sheikah' } },
  purple: { hex: '#b48cff', name: { en: 'Purple', fr: 'Violet' } },
  pink: { hex: '#ff8fd8', name: { en: 'Pink', fr: 'Rose' } },
  red: { hex: '#ff6f61', name: { en: 'Red', fr: 'Rouge' } },
  green: { hex: '#7fdc6a', name: { en: 'Green', fr: 'Vert' } },
  gold: { hex: '#f2c45a', name: { en: 'Gold', fr: 'Or' } },
};

function defaults() {
  return {
    v: 1,
    lang: null,          // 'en' | 'fr'
    found: {},           // pieceId -> true
    level: {},           // pieceId -> 0..4 current upgrade level
    tracked: {},         // pieceId -> true  ("I'm looking for this")
    hiddenSets: {},      // setId -> true
    have: {},            // materialId -> count in inventory
    done: {},            // 'shrine:Dungeon000' | 'tower:Tower01' | 'korok:A01' -> true
    prefs: {
      showDLC: true,
      showAmiibo: true,
      showHidden: false,
      setFilter: 'all',
      setView: 'grid',     // 'grid' | 'list' (one set per line)
      shop: false,         // this user sees the "Mon magasin" button in the top bar
      shopUrl: '',         // its address; empty: the one beside this copy (shop.js)
      fsBtn: false,        // this user sees the full-screen button in the top bar
      setCats: { base: true, dlc: true, amiibo: true },
      matSort: 'cat',
      matHideDone: false,
      map: { regions: true, armor: true, fairies: true, hideFound: false,
        extra: { shrine: false, tower: false, korok: false, stable: false, village: false, shop: false, lab: false } },
    },
  };
}

function merge(base, extra) {
  for (const k in extra) {
    if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && base[k] && typeof base[k] === 'object') {
      merge(base[k], extra[k]);
    } else if (extra[k] !== undefined) {
      base[k] = extra[k];
    }
  }
  return base;
}

const cleanProfile = (p) => ({ id: p.id, name: String(p.name || '').trim().slice(0, 24), color: THEMES[p.color] ? p.color : 'sheikah' });

function loadRegistry() {
  let reg = null;
  try { reg = JSON.parse(localStorage.getItem(REG) || 'null'); } catch (e) { /* corrupted: start fresh */ }
  const list = reg && Array.isArray(reg.list) ? reg.list.filter((p) => p && PROFILE_IDS.includes(p.id)).map(cleanProfile) : [];
  if (!list.length) {
    list.push({ id: 'p1', name: '', color: 'sheikah' });
    // the progress of the single-profile versions becomes the first profile's
    try {
      const old = localStorage.getItem(LEGACY);
      if (old != null && localStorage.getItem(keyOf('p1')) == null) localStorage.setItem(keyOf('p1'), old);
      localStorage.removeItem(LEGACY);
    } catch (e) { /* storage disabled */ }
  }
  list.sort((a, b) => a.id.localeCompare(b.id));
  const active = reg && list.some((p) => p.id === reg.active) ? reg.active : list[0].id;
  return { active, list };
}

export const profiles = loadRegistry();
function saveRegistry() {
  try { localStorage.setItem(REG, JSON.stringify(profiles)); } catch (e) { /* storage full or disabled */ }
}
saveRegistry();

/** A profile's state, as stored (the active one: use `state`). */
export function readProfileState(id) {
  try {
    const raw = localStorage.getItem(keyOf(id));
    if (raw) return merge(defaults(), JSON.parse(raw));
  } catch (e) { /* corrupted: start fresh */ }
  return defaults();
}
export function writeProfileState(id, s) {
  try { localStorage.setItem(keyOf(id), JSON.stringify(s)); } catch (e) { /* storage full or disabled */ }
}
export const profileState = (id) => (id === profiles.active ? state : readProfileState(id));

export const state = readProfileState(profiles.active);
const listeners = new Set();

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const notify = () => listeners.forEach((fn) => fn());

let saveTimer = 0;
function flush() {
  clearTimeout(saveTimer);
  writeProfileState(profiles.active, state);
}
export function save(opts = {}) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 80);
  if (!opts.silent) notify();
}
window.addEventListener('pagehide', flush);

function replaceState(fresh) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, fresh);
}

export function setFlag(map, id, on) {
  if (on) state[map][id] = true; else delete state[map][id];
}

// ---------------------------------------------------------------- profiles
export const activeProfile = () => profiles.list.find((p) => p.id === profiles.active) || profiles.list[0];
export const profileSlot = (p) => PROFILE_IDS.indexOf(p.id) + 1;

/** Show the active profile's color everywhere (app.css: :root[data-theme]). */
export function applyTheme() {
  const c = activeProfile().color;
  if (c === 'sheikah') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = c;
}

export function switchProfile(id) {
  if (id === profiles.active || !profiles.list.some((p) => p.id === id)) return;
  const lang = state.lang;
  flush();
  profiles.active = id;
  saveRegistry();
  replaceState(readProfileState(id));
  if (!state.lang) state.lang = lang;
  flush();
  applyTheme();
  notify();
}

/** A new profile in the first free slot, in the first color nobody uses; it becomes the active one. */
export function addProfile() {
  const id = PROFILE_IDS.find((x) => !profiles.list.some((p) => p.id === x));
  if (!id) return null;
  const color = Object.keys(THEMES).find((c) => !profiles.list.some((p) => p.color === c)) || 'sheikah';
  const fresh = defaults();
  fresh.lang = state.lang;
  writeProfileState(id, fresh);
  profiles.list.push({ id, name: '', color });
  profiles.list.sort((a, b) => a.id.localeCompare(b.id));
  saveRegistry();
  switchProfile(id);
  return id;
}

export function updateProfile(id, changes, opts = {}) {
  const p = profiles.list.find((x) => x.id === id);
  if (!p) return;
  Object.assign(p, cleanProfile({ ...p, ...changes }));
  saveRegistry();
  if (id === profiles.active) applyTheme();
  if (!opts.silent) notify();
}

/** Delete a profile and its progress (never the last one). */
export function deleteProfile(id) {
  if (profiles.list.length <= 1 || !profiles.list.some((p) => p.id === id)) return;
  if (id === profiles.active) switchProfile(profiles.list.find((p) => p.id !== id).id);
  profiles.list = profiles.list.filter((p) => p.id !== id);
  try { localStorage.removeItem(keyOf(id)); } catch (e) { /* storage disabled */ }
  saveRegistry();
  notify();
}

/** Put what the sync merged in place: the profiles, and the state of each.
 *  `states` holds the profiles' new states (the active one is `state` itself). */
export function setProfiles(list, states) {
  const ids = list.map((p) => p.id);
  for (const p of profiles.list) if (!ids.includes(p.id)) { try { localStorage.removeItem(keyOf(p.id)); } catch (e) { /* storage disabled */ } }
  profiles.list = list.map(cleanProfile).sort((a, b) => a.id.localeCompare(b.id));
  for (const [id, s] of Object.entries(states)) if (id !== profiles.active) writeProfileState(id, s);
  if (!ids.includes(profiles.active)) {
    const lang = state.lang;
    profiles.active = profiles.list[0].id;
    replaceState(readProfileState(profiles.active));
    if (!state.lang) state.lang = lang;
  }
  flush();
  saveRegistry();
  applyTheme();
}

// ---------------------------------------------------------------- backup (the active profile)
export function exportState() {
  return JSON.stringify({ app: 'hyrule-armory', exported: new Date().toISOString(), state }, null, 1);
}

export function importState(text) {
  const obj = JSON.parse(text);
  const incoming = obj && obj.app === 'hyrule-armory' ? obj.state : null;
  if (!incoming || typeof incoming !== 'object' || !incoming.found) throw new Error('invalid');
  replaceState(merge(defaults(), incoming));
  save();
}

export function resetState() {
  const lang = state.lang;
  const fresh = defaults();
  fresh.lang = lang;
  replaceState(fresh);
  save();
}
