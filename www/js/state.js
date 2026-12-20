// Persistent user state (localStorage) with a tiny change-notification system.
const KEY = 'hyrule-armory:v1';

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

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(defaults(), JSON.parse(raw));
  } catch (e) { /* corrupted: start fresh */ }
  return defaults();
}

export const state = load();
const listeners = new Set();

export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

let saveTimer = 0;
export function save(opts = {}) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or disabled */ }
  }, 80);
  if (!opts.silent) listeners.forEach((fn) => fn());
}

export function setFlag(map, id, on) {
  if (on) state[map][id] = true; else delete state[map][id];
}

export function exportState() {
  return JSON.stringify({ app: 'hyrule-armory', exported: new Date().toISOString(), state }, null, 1);
}

export function importState(text) {
  const obj = JSON.parse(text);
  const incoming = obj && obj.app === 'hyrule-armory' ? obj.state : null;
  if (!incoming || typeof incoming !== 'object' || !incoming.found) throw new Error('invalid');
  const fresh = merge(defaults(), incoming);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, fresh);
  save();
}

export function resetState() {
  const lang = state.lang;
  const fresh = defaults();
  fresh.lang = lang;
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, fresh);
  save();
}
