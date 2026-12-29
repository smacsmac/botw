// Game data: loading, indexes and derived helpers.
import { state } from './state.js';
import { L } from './i18n.js';
import { norm } from './ui.js';

export const DB = {
  sets: [], setById: {}, pieces: {}, materials: {}, regions: [], regionById: {},
  places: {}, fairies: [], effects: {}, credits: [], version: '', pieceList: [],
  extras: {}, extraById: {},
};

/** Map extras that can be ticked off (the rest are just landmarks). */
export const DONE_KINDS = ['shrine', 'tower', 'korok'];
export const EXTRA_KINDS = ['shrine', 'tower', 'korok', 'stable', 'village', 'shop', 'lab'];
const KOROK_NAME = { en: 'Korok Seed', fr: 'Noix korogu' };

export async function loadData() {
  const res = await fetch('data/data.json', { cache: 'no-cache' });
  const d = await res.json();
  DB.version = d.version;
  DB.sets = d.sets;
  DB.pieces = d.pieces;
  DB.materials = d.materials;
  DB.regions = d.regions;
  DB.places = d.places || {};
  DB.fairies = d.fairies || [];
  DB.effects = d.effects || {};
  DB.credits = d.credits || [];
  const ex = d.extras || {};
  DB.extras = {};
  DB.extraById = {};
  for (const kind of EXTRA_KINDS) {
    let list = ex[kind] || [];
    if (kind === 'korok') list = list.map(([id, x, y, z, region]) => ({ id, name: KOROK_NAME, pos: [x, y, z], region }));
    for (const e of list) e.kind = kind;
    DB.extras[kind] = list;
    DB.extraById[kind] = Object.fromEntries(list.map((e) => [e.id, e]));
  }
  DB.setById = Object.fromEntries(d.sets.map((s) => [s.id, s]));
  DB.regionById = Object.fromEntries(d.regions.map((r) => [r.id, r]));
  for (const [id, p] of Object.entries(DB.pieces)) p.id = id;
  for (const [id, m] of Object.entries(DB.materials)) m.id = id;
  DB.pieceList = DB.sets.flatMap((s) => s.pieces.map((pid) => DB.pieces[pid]));
  // reverse index: material -> pieces that use it
  for (const p of DB.pieceList) {
    (p.up || []).forEach((tier, i) => tier.forEach(([mid, q]) => {
      const m = DB.materials[mid];
      if (!m) { console.warn('unknown material', mid, 'in', p.id); return; }
      (m.usedBy ||= []).push({ piece: p.id, tier: i + 1, qty: q });
    }));
  }
  return DB;
}

// ---------------------------------------------------------------- lookups
export const piece = (id) => DB.pieces[id];
export const setOf = (p) => DB.setById[p.set];
export const piecesOf = (set) => set.pieces.map((id) => DB.pieces[id]);
export const material = (id) => DB.materials[id];

export function setVisibleByPrefs(set) {
  if (set.cat === 'dlc' && !state.prefs.showDLC) return false;
  if (set.cat === 'amiibo' && !state.prefs.showAmiibo) return false;
  return true;
}

export function pieceVisibleByPrefs(p) {
  const s = setOf(p);
  if (s && !setVisibleByPrefs(s)) return false;
  if (p.dlc && !state.prefs.showDLC) return false;
  if (p.amiibo && !state.prefs.showAmiibo) return false;
  return true;
}

export const isFound = (p) => !!state.found[p.id];
export const doneKey = (e) => e.kind + ':' + e.id;
export const isDone = (e) => !!state.done[doneKey(e)];
/** Extras of a kind the player can see (Champions' Ballad shrines follow the DLC setting). */
export const extrasOf = (kind) => (DB.extras[kind] || []).filter((e) => !e.dlc || state.prefs.showDLC);
export const isTracked = (p) => !!state.tracked[p.id];
export const levelOf = (p) => Math.min(state.level[p.id] || 0, (p.up || []).length);

export function setProgress(set) {
  const ps = piecesOf(set);
  const found = ps.filter(isFound).length;
  return { found, total: ps.length, complete: found === ps.length };
}

/**
 * Places where a piece can be obtained, as [{ place, pos, src }], without
 * Granté's resale (it would put every unique piece in Tarrey Town).
 */
export function spotsOf(p) {
  if (p._spots) return p._spots;
  const out = [];
  const seen = new Set();
  for (const s of p.src || []) {
    if (s.how === 'resell') continue;
    const pl = s.place ? DB.places[s.place] : null;
    const pos = s.pos || (pl && pl.pos);
    if (!pos) continue;
    const key = s.place || pos.join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ key, place: pl, placeId: s.place || null, pos, src: s });
  }
  p._spots = out;
  return out;
}

export function placeOf(p) { return spotsOf(p)[0]?.place || null; }

/** World position [x, y|null, z] of a piece's main location, or null. */
export function posOf(p) { return spotsOf(p)[0]?.pos || null; }

export function regionOf(p) {
  const rid = spotsOf(p)[0]?.place?.region;
  return rid ? DB.regionById[rid] : null;
}

/** Every region where the piece can be obtained. */
export function regionIdsOf(p) {
  return [...new Set(spotsOf(p).map((s) => s.place?.region).filter(Boolean))];
}

export const effectsOf = (p) => p.effects || [];

export function pieceName(p) { return L(p.name); }

export function searchMatch(p, q) {
  if (!q) return true;
  const nq = norm(q);
  return norm(p.name.en).includes(nq) || norm(p.name.fr).includes(nq);
}

// ---------------------------------------------------------------- materials maths
/**
 * Sum the materials still needed for the given pieces, from their current level
 * (or from 0 when `fromZero`) up to ★★★★.
 * Returns Map(materialId -> { qty, parts: [{piece, qty, tiers:[n..]}] }).
 */
export function materialTotals(pieces, { fromZero = false } = {}) {
  const out = new Map();
  for (const p of pieces) {
    const up = p.up || [];
    const start = fromZero ? 0 : levelOf(p);
    for (let i = start; i < up.length; i++) {
      for (const [mid, q] of up[i]) {
        let e = out.get(mid);
        if (!e) { e = { qty: 0, parts: [] }; out.set(mid, e); }
        e.qty += q;
        let part = e.parts.find((x) => x.piece === p.id);
        if (!part) { part = { piece: p.id, qty: 0, tiers: [] }; e.parts.push(part); }
        part.qty += q;
        part.tiers.push(i + 1);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- where materials are
// m.regions = { regionId: n }: how many of its sources the game places in each
// region (the plants, insects, fish or ore to pick, the monsters that drop
// it). m.anywhere: found all over Hyrule whatever the region (star fragments).
// A material's homes are the few regions that hold most of it: leave them
// without it and it is a long way back.
const HOME_SHARE = 0.8;   // the homes hold this share of its sources…
const HOME_MAX = 4;       // …in this many regions at most; else it is everywhere
const homesCache = new Map();
export function materialHomes(mid) {
  if (homesCache.has(mid)) return homesCache.get(mid);
  const m = DB.materials[mid] || {};
  const list = Object.entries(m.regions || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const total = list.reduce((a, [, n]) => a + n, 0);
  let homes = [];
  if (!m.anywhere && total) {
    let acc = 0;
    for (const [r, n] of list) { homes.push(r); acc += n; if (acc >= HOME_SHARE * total) break; }
    if (homes.length > HOME_MAX) homes = [];
  }
  const out = { homes, regions: list.map(([r]) => r), counts: Object.fromEntries(list), total, anywhere: !!m.anywhere };
  homesCache.set(mid, out);
  return out;
}

/**
 * Is the material found in the region? 'only': this region is its one home;
 * 'few': one of its two or three homes; 'also': found here and elsewhere too;
 * null: not here.
 */
export function materialIn(mid, rid) {
  const h = materialHomes(mid);
  if (h.homes.includes(rid)) return h.homes.length === 1 ? 'only' : 'few';
  return h.anywhere || h.counts[rid] ? 'also' : null;
}

export const MAT_CAT_ORDER = ['monster', 'ancient', 'dragon', 'mineral', 'insect', 'plant', 'fish', 'food'];

export function sortMaterialEntries(entries, mode) {
  const name = (id) => norm(L(DB.materials[id]?.name));
  const cat = (id) => MAT_CAT_ORDER.indexOf(DB.materials[id]?.cat ?? 'food');
  return entries.sort((a, b) => {
    if (mode === 'qty') return b[1].qty - a[1].qty || name(a[0]).localeCompare(name(b[0]));
    if (mode === 'name') return name(a[0]).localeCompare(name(b[0]));
    return cat(a[0]) - cat(b[0]) || (DB.materials[a[0]].order ?? 0) - (DB.materials[b[0]].order ?? 0) || name(a[0]).localeCompare(name(b[0]));
  });
}
