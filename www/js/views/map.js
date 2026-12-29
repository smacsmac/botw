// World map: regions, armor locations, Great Fairy fountains and optional extras
// (shrines, towers, Korok seeds, stables, villages, shops, labs).
import { html, icon, esc, copyText } from '../ui.js';
import { t, L, lang } from '../i18n.js';
import { DB, isFound, spotsOf, regionIdsOf, pieceVisibleByPrefs, EXTRA_KINDS, DONE_KINDS, extrasOf, isDone, doneKey } from '../data.js';
import { state, save } from '../state.js';
import { loadLeaflet, createMap, ll, fmtCoord, MAX_BOUNDS, SHEET_SOUTH } from '../mapcore.js';
import { slot } from '../components.js';
import { regionNeeds } from './region.js';

let map = null;
let Lf = null;
let layers = null;
let sel = null;            // { type: 'region'|'group'|'fairy'|'extra', id, piece?, kind? }
let lastView = null;       // { center, zoom }
let pendingFocus = null;   // route-driven focus
let focusKey = null;       // route focus already applied (re-renders must not re-apply it)
let forced = null;         // piece shown even if its set is hidden (opened from its page)
const PIN_ZOOM = 0;        // below this zoom only region labels are drawn (pins would pile up)
const FAR_ZOOM = 1;        // below this zoom extra markers are drawn smaller
let moreOpen = false;      // the "More" panel listing the extra layers
// The More panel and the sheet slide in when they open, not each time they are
// redrawn (a tap on a toggle redraws them: replaying the slide was a flicker).
let animMore = false;
let animSheet = false;
const animOnce = (which) => {
  const a = which === 'more' ? animMore : animSheet;
  if (which === 'more') animMore = false; else animSheet = false;
  return a ? ' anim' : '';
};
let canvas = null;         // canvas renderer for the 900 Korok seed dots
export const XICON = { shrine: 'shrine', tower: 'tower', korok: 'leaf', stable: 'stable', village: 'house', shop: 'shop', lab: 'flask' };
const extraOn = (k) => !!(state.prefs.map.extra || {})[k];

const keyOf = (s) => (s.placeId ? 'pl:' + s.placeId : 'xy:' + s.key);

function visiblePieces() {
  return DB.pieceList.filter((p) => (p.id === forced || (pieceVisibleByPrefs(p) && !state.hiddenSets[p.set])) && spotsOf(p).length);
}

function groups() {
  const out = new Map();
  for (const p of visiblePieces()) {
    for (const s of spotsOf(p)) {
      const k = keyOf(s);
      if (!out.has(k)) out.set(k, { key: k, pos: s.pos, pieces: [], place: s.place, region: s.place?.region ? DB.regionById[s.place.region] : null });
      const g = out.get(k);
      if (!g.pieces.includes(p)) g.pieces.push(p);
    }
  }
  return out;
}

function regionStats(rid) {
  const ps = visiblePieces().filter((p) => regionIdsOf(p).includes(rid));
  return { total: ps.length, found: ps.filter(isFound).length, pieces: ps };
}

const coordLine = (pos) => `X ${fmtCoord(pos[0])}${pos[1] != null ? ` · Y ${fmtCoord(pos[1])}` : ''} · Z ${fmtCoord(pos[2])}`;

export function render(params) {
  const mp = state.prefs.map;
  const key = params && params[0] ? params.join('/') : null;
  if (key && key !== focusKey) { focusKey = key; pendingFocus = { type: params[0], id: params[1] }; }
  const chip = (k, label, ico) => html`<button class="chip ${mp[k] ? 'on' : ''}" data-act="mapToggle" data-id="${k}">${icon(ico)}${label}</button>`;
  return html`
    <div class="map-wrap"><div id="map"></div><div class="map-coords" id="mapCoords"></div></div>
    <div class="map-filters"><div class="map-bar"><div class="chips">
      ${chip('regions', t('map_regions'), 'layers')}
      ${chip('armor', t('map_armor'), 'armor')}
      ${chip('fairies', t('map_fairies'), 'fairy')}
      ${chip('hideFound', t('map_hide_found'), 'eyeOff')}
    </div>${moreChip()}</div>${moreOpen ? morePanel() : ''}</div>
    ${sheet()}
  `;
}

function moreChip() {
  const n = EXTRA_KINDS.filter(extraOn).length;
  return html`<button class="chip ${moreOpen || n ? 'on' : ''}" data-act="mapMore" aria-expanded="${moreOpen}">${icon('more')}${t('map_more')}${n ? html`<span class="chip-n">${n}</span>` : ''}</button>`;
}

function morePanel() {
  return html`<div class="more-panel${animOnce('more')}">
    <div class="more-head"><b>${t('map_more_title')}</b><button class="icon-btn" data-act="mapMore" aria-label="${t('close')}">${icon('close')}</button></div>
    <p class="dim small">${t('map_more_hint')}</p>
    ${EXTRA_KINDS.map((k) => {
      const list = extrasOf(k);
      const on = extraOn(k);
      const cnt = DONE_KINDS.includes(k) ? `${list.filter(isDone).length}/${list.length}` : String(list.length);
      return html`<button class="more-row ${on ? 'on' : ''}" data-act="mapExtra" data-id="${k}" aria-pressed="${on}">
        <span class="xdot x-${k}">${icon(XICON[k])}</span><span class="lbl">${t('x_' + k)}</span><span class="cnt">${cnt}</span><span class="tog" aria-hidden="true"></span>
      </button>`;
    })}
  </div>`;
}

/** Done/total of the tickable extras of a region, for the layers currently shown. */
function regionExtraCounts(rid) {
  return DONE_KINDS.filter(extraOn).map((k) => {
    const l = extrasOf(k).filter((e) => e.region === rid);
    return { k, n: l.filter(isDone).length, t: l.length };
  }).filter((x) => x.t);
}

function extraSheet(close) {
  const e = DB.extraById[sel.kind]?.[sel.id];
  if (!e) return '';
  const r = DB.regionById[e.region];
  const canDone = DONE_KINDS.includes(e.kind);
  const done = canDone && isDone(e);
  return html`<div class="map-sheet${animOnce('sheet')}">
    <div class="sheet-head"><span class="xdot x-${e.kind} ${done ? 'done' : ''}">${icon(done ? 'check' : XICON[e.kind])}</span><h2>${L(e.name)}</h2>${close}</div>
    <div class="sheet-body">
      <div class="sheet-meta"><span>${t('x1_' + e.kind)}${e.dlc ? html` · ${t('x_dlc_shrine')}` : ''}${r ? html` · <a href="#/region/${r.id}">${L(r.name)}</a>` : ''}</span></div>
      ${e.trial && lang() === 'en' ? html`<div class="sheet-meta"><span>${t('x_trial')} : <i>${e.trial}</i></span></div>` : ''}
      ${e.kind === 'korok' ? html`<div class="sheet-meta"><span>${t('x_korok_id', { id: e.id })}</span></div>` : ''}
      <div class="sheet-meta">
        <span class="mono">${coordLine(e.pos)}</span>
        <button class="mini-btn" data-act="mapCopy" data-pos="${e.pos.join(',')}" aria-label="${t('copy')}">${icon('copy')}</button>
      </div>
      ${canDone ? html`<div style="padding:4px 8px 6px"><button class="btn block ${done ? 'gold' : ''}" data-act="toggleDone" data-id="${doneKey(e)}" aria-pressed="${done}">${icon('check')}${done ? t('x_done_' + e.kind) : t('x_mark_' + e.kind)}</button></div>` : ''}
    </div></div>`;
}

function pieceLine(p) {
  const found = isFound(p);
  const focus = sel && sel.piece === p.id;
  return html`<div class="piece-row ${focus ? 'focus' : ''}" style="padding:8px 6px">
    <a href="#/piece/${p.id}" style="display:contents;color:inherit">
      <div class="slot ${found ? 'found' : ''}" style="--s:46px"><img src="img/armor/${p.icon}.png" alt="">${found ? html`<span class="check">${icon('check')}</span>` : ''}</div>
      <div class="txt"><div class="name" style="font-size:.92rem">${L(p.name)}</div><div class="sub">${L(DB.setById[p.set].name)}</div></div>
    </a>
    <button class="check-btn ${found ? 'on' : ''}" data-act="toggleFound" data-id="${p.id}" aria-pressed="${found}" aria-label="${found ? t('found') : t('mark_found')}">${icon('check')}</button>
  </div>`;
}

function sheet() {
  if (!sel) return '';
  const close = html`<button class="icon-btn" data-act="mapDeselect" aria-label="${t('close')}">${icon('close')}</button>`;
  if (sel.type === 'region') {
    const r = DB.regionById[sel.id];
    if (!r) return '';
    const st = regionStats(r.id);
    return html`<div class="map-sheet${animOnce('sheet')}">
      <div class="sheet-head"><h2>${L(r.name)}</h2>${close}</div>
      <div class="sheet-body">
        <div class="muted small" style="padding:0 8px 6px">${st.total ? t('region_found', { n: st.found, t: st.total }) : t('region_empty')}</div>
        ${(() => { const k = regionNeeds(r.id).key.length; return k ? html`<a class="sheet-warn" href="#/region/${r.id}">${icon('bag')}${t(k === 1 ? 'rm_sheet_1' : 'rm_sheet', { n: k })}</a>` : ''; })()}
        ${(() => { const xs = regionExtraCounts(r.id); return xs.length ? html`<div class="x-counts">${xs.map((x) => html`<span class="xc ${x.n === x.t ? 'done' : ''}" title="${t('x_' + x.k)}"><span class="xdot x-${x.k}">${icon(XICON[x.k])}</span>${x.n}/${x.t}</span>`)}</div>` : ''; })()}
        ${st.total ? html`<div class="sheet-strip">${st.pieces.map((p) => html`<a href="#/piece/${p.id}" aria-label="${L(p.name)}">${slot(p, 52)}</a>`)}</div>` : ''}
        <div style="padding:8px"><a class="btn block" href="#/region/${r.id}">${icon('layers')}${t('open_region')}</a></div>
      </div></div>`;
  }
  if (sel.type === 'group') {
    const g = groups().get(sel.id);
    if (!g) return '';
    const title = g.place ? L(g.place.name) : L(g.pieces[0].name);
    return html`<div class="map-sheet${animOnce('sheet')}">
      <div class="sheet-head"><h2>${title}</h2>${close}</div>
      <div class="sheet-body">
        <div class="sheet-meta">
          <span>${g.region ? html`<a href="#/region/${g.region.id}">${L(g.region.name)}</a> · ` : ''}<span class="mono">${coordLine(g.pos)}</span></span>
          <button class="mini-btn" data-act="mapCopy" data-id="${g.key}" aria-label="${t('copy')}">${icon('copy')}</button>
        </div>
        ${g.place && g.place.approx ? html`<div class="dim small" style="padding:0 8px 6px">≈ ${t('coords_approx')}</div>` : ''}
        ${g.pieces.map(pieceLine)}
      </div></div>`;
  }
  if (sel.type === 'extra') return extraSheet(close);
  if (sel.type === 'fairy') {
    const f = DB.fairies.find((x) => x.id === sel.id);
    if (!f) return '';
    return html`<div class="map-sheet${animOnce('sheet')}">
      <div class="sheet-head"><h2>${L(f.name)}</h2>${close}</div>
      <div class="sheet-body" style="padding:0 14px 14px">
        <p class="muted small" style="margin:0 0 8px">${L(f.where)}</p>
        <p class="small" style="margin:0 0 8px">${t('fairy_costs')}</p>
        <p class="dim small mono" style="margin:0">${coordLine(f.pos)}</p>
      </div></div>`;
  }
  return '';
}

function rerender() { window.__rerender?.(); }

function isTarget(grp) {
  if (!sel || sel.type !== 'group') return false;
  return sel.id === grp.key || (!!sel.piece && grp.pieces.some((p) => p.id === sel.piece));
}

function buildLayers() {
  if (!map) return;
  if (layers) layers.forEach((l) => l.remove());
  layers = [];
  points = [];
  const mp = state.prefs.map;

  if (mp.regions) {
    const g = Lf.layerGroup();
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--sheikah').trim() || '#43d6ef';   // the user's color
    for (const r of DB.regions) {
      const selected = sel && sel.type === 'region' && sel.id === r.id;
      for (const poly of r.polys) {
        const pg = Lf.polygon(poly.map(([x, z]) => [z, x]), {
          color: selected ? '#e8cd85' : acc, weight: selected ? 2.5 : 1.2, opacity: selected ? 0.95 : 0.55,
          dashArray: selected ? null : '5 6', fillColor: selected ? '#e8cd85' : acc, fillOpacity: selected ? 0.16 : 0.03,
          smoothFactor: 1.5,
        });
        pg.on('click', (e) => { Lf.DomEvent.stopPropagation(e); select({ type: 'region', id: r.id }); });
        g.addLayer(pg);
      }
      const st = regionStats(r.id);
      const left = st.total - st.found;
      const label = Lf.marker([r.label[1], r.label[0]], {
        icon: Lf.divIcon({ className: 'region-label', html: `${esc(L(r.name))}${st.total ? `<span class="rc ${left ? '' : 'done'}">${left || '✓'}</span>` : ''}`, iconSize: null }),
        keyboard: false,
      });
      label.on('click', (e) => { Lf.DomEvent.stopPropagation(e); select({ type: 'region', id: r.id }); });
      g.addLayer(label);
    }
    g.addTo(map); layers.push(g);
  }

  if (mp.fairies) {
    const g = Lf.layerGroup();
    for (const f of DB.fairies) {
      const m = Lf.marker(ll(f.pos), { icon: Lf.divIcon({ className: '', html: `<div class="fairy-pin">${icon('fairy')}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }) });
      m.bindTooltip(esc(L(f.name)), { className: 'pin-tip', direction: 'top', offset: [0, -14] });
      m.on('click', (e) => { Lf.DomEvent.stopPropagation(e); select({ type: 'fairy', id: f.id }); });
      g.addLayer(m);
      points.push({ m, ll: m.getLatLng(), size: 30, tip: -14 });
    }
    g.addTo(map); layers.push(g);
  }

  for (const kind of EXTRA_KINDS) {
    if (!extraOn(kind) && !(sel && sel.type === 'extra' && sel.kind === kind)) continue;
    const g = Lf.layerGroup();
    for (const e of extrasOf(kind)) {
      const target = !!sel && sel.type === 'extra' && sel.kind === kind && sel.id === e.id;
      if (!extraOn(kind) && !target) continue;
      const done = isDone(e);
      if (mp.hideFound && done && !target) continue;
      let m;
      if (kind === 'korok' && !target) {
        m = Lf.circleMarker(ll(e.pos), {
          renderer: canvas, radius: 5, weight: 1.5, color: done ? '#1d3b12' : '#3a2a05',
          fillColor: done ? '#8be06a' : '#f4cf47', fillOpacity: done ? 0.75 : 0.95,
        });
      } else {
        m = Lf.marker(ll(e.pos), {
          icon: Lf.divIcon({ className: '', html: `<div class="xpin x-${kind} ${done ? 'done' : ''} ${target ? 'target' : ''}">${icon(done ? 'check' : XICON[kind])}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }),
          zIndexOffset: target ? 1000 : (kind === 'shrine' || kind === 'tower' ? 200 : 0),
          keyboard: false,
        });
      }
      const dot = kind === 'korok' && !target;   // the 900 seed dots stay where they are
      m.bindTooltip(esc(L(e.name)), { className: 'pin-tip', direction: 'top', offset: [0, dot ? -6 : -13] });
      m.on('click', (ev) => { Lf.DomEvent.stopPropagation(ev); select({ type: 'extra', kind, id: e.id }); });
      g.addLayer(m);
      if (!dot) points.push({ m, ll: m.getLatLng(), size: 26, tip: -13 });
    }
    g.addTo(map); layers.push(g);
  }

  const pinsOn = mp.armor && (map.getZoom() >= PIN_ZOOM || !mp.regions);
  if (pinsOn || (sel && sel.type === 'group')) {
    const g = Lf.layerGroup();
    for (const grp of groups().values()) {
      const target = isTarget(grp);
      if (!pinsOn && !target) continue;
      const remaining = grp.pieces.filter((p) => !isFound(p));
      if (mp.hideFound && !remaining.length && !target) continue;
      const focusP = sel && sel.piece ? grp.pieces.find((p) => p.id === sel.piece) : null;
      const showP = focusP || remaining[0] || grp.pieces[0];
      const allFound = !remaining.length;
      const n = grp.pieces.length;
      const m = Lf.marker(ll(grp.pos), {
        icon: Lf.divIcon({
          className: '',
          html: `<div class="pin ${allFound ? 'found' : ''} ${target ? 'target' : ''}"><img src="img/armor/${showP.icon}.png" alt="">${n > 1 ? `<span class="n">${n}</span>` : ''}</div>`,
          iconSize: [40, 40], iconAnchor: [20, 20],
        }),
        zIndexOffset: target ? 1000 : 0,
      });
      m.bindTooltip(esc(grp.place ? L(grp.place.name) : L(showP.name)), { className: 'pin-tip', direction: 'top', offset: [0, -20] });
      m.on('click', (e) => { Lf.DomEvent.stopPropagation(e); select({ type: 'group', id: grp.key }); });
      g.addLayer(m);
      points.push({ m, ll: m.getLatLng(), size: 40, tip: -20 });
    }
    g.addTo(map); layers.push(g);
  }
  spread();
}

// ---------------------------------------------------------------- markers on the same spot
// A shrine and an armor shop in the same village, a Great Fairy beside a
// stable: markers that cover each other move apart so each can be seen and
// tapped, joined to their real spot by a short line and a dot. A few on one
// spot open out like a flower around it; in a crowded town, those still
// touching are then pushed apart, never further than REACH from their spot.
// Worked out again at every zoom (what overlaps depends on it); from far away
// (below FAR_ZOOM) they are left as they are.
let points = [];           // every round marker: { m, ll, size (px), tip (tooltip offset) }
let legs = null;           // the lines from a moved marker to its spot
const FLOWER_MAX = 8;      // up to this many on one spot: a flower
const REACH = 70;          // px: the furthest a marker moves
const GAP = 0.82;          // two discs may overlap by 18 %

function place(o, dx, dy) {
  const el = o.m.getElement()?.firstElementChild;
  if (el) el.style.translate = dx || dy ? `${dx}px ${dy}px` : '';
  const tt = o.m.getTooltip();
  if (tt) tt.options.offset = Lf.point(dx, dy + o.tip);
}

/** Pairs of markers closer than they may be, through a grid (no pair is looked at twice). */
function closePairs(pos, sizes, f) {
  const CELL = 44, cells = new Map(), key = (x, y) => x + ',' + y;
  pos.forEach((q, i) => { const k = key(Math.floor(q.x / CELL), Math.floor(q.y / CELL)); (cells.get(k) || cells.set(k, []).get(k)).push(i); });
  pos.forEach((q, i) => {
    const cx = Math.floor(q.x / CELL), cy = Math.floor(q.y / CELL);
    for (let ax = cx - 1; ax <= cx + 1; ax++) for (let ay = cy - 1; ay <= cy + 1; ay++) {
      for (const j of cells.get(key(ax, ay)) || []) {
        if (j <= i) continue;
        const want = (sizes[i] + sizes[j]) / 2 * GAP, d = q.distanceTo(pos[j]);
        if (d < want) f(i, j, d, want);
      }
    }
  });
}

function spread() {
  if (!map) return;
  if (legs) { legs.remove(); legs = null; }
  const z = map.getZoom();
  const home = points.map((o) => map.project(o.ll, z));
  if (z < FAR_ZOOM) { points.forEach((o) => place(o, 0, 0)); return; }
  const sizes = points.map((o) => o.size);
  const pos = home.map((q) => q.clone());

  // 1. heaps: markers that overlap, chained (a spot with three things)
  const up = points.map((_, i) => i);
  const root = (i) => (up[i] === i ? i : (up[i] = root(up[i])));
  closePairs(home, sizes, (i, j) => { up[root(i)] = root(j); });
  const heaps = new Map();
  points.forEach((_, i) => { const r = root(i); (heaps.get(r) || heaps.set(r, []).get(r)).push(i); });

  // 2. a small heap opens out like a flower; each keeps its side of the middle
  for (const h of heaps.values()) {
    if (h.length < 2 || h.length > FLOWER_MAX) continue;
    const c = h.reduce((a, i) => a.add(home[i]), Lf.point(0, 0)).divideBy(h.length);
    const ang = (i) => (home[i].distanceTo(c) < 0.5 ? null : Math.atan2(home[i].y - c.y, home[i].x - c.x));
    h.sort((a, b) => (ang(a) ?? 9) - (ang(b) ?? 9) || a - b);
    const big = Math.max(...h.map((i) => sizes[i]));
    const r = h.length === 2 ? big * 0.5 : (big * 0.5) / Math.sin(Math.PI / h.length);
    const a0 = ang(h[0]) ?? (h.length === 2 ? Math.PI : -Math.PI / 2);
    h.forEach((i, k) => { const a = a0 + (2 * Math.PI * k) / h.length; pos[i] = c.add(Lf.point(Math.cos(a) * r, Math.sin(a) * r)); });
  }

  // 3. what still touches (a crowded town, a flower against its neighbor) is pushed apart
  for (let it = 0; it < 24; it++) {
    let any = false;
    closePairs(pos, sizes, (i, j, d, want) => {
      any = true;
      const dir = d > 0.01 ? pos[j].subtract(pos[i]).divideBy(d) : Lf.point(Math.cos(i + j), Math.sin(i + j));
      const push = dir.multiplyBy((want - d) / 2 + 0.5);
      pos[i] = pos[i].subtract(push); pos[j] = pos[j].add(push);
    });
    pos.forEach((q, i) => { const off = q.subtract(home[i]), d = off.distanceTo(Lf.point(0, 0)); if (d > REACH) pos[i] = home[i].add(off.multiplyBy(REACH / d)); });
    if (!any) break;
  }

  const lines = [];
  points.forEach((o, i) => {
    const dx = Math.round(pos[i].x - home[i].x), dy = Math.round(pos[i].y - home[i].y);
    if (Math.abs(dx) + Math.abs(dy) < 3) { place(o, 0, 0); return; }
    place(o, dx, dy);
    lines.push([map.unproject(home[i], z), map.unproject(pos[i], z)]);
  });
  if (!lines.length) return;
  legs = Lf.layerGroup([
    ...lines.map((l) => Lf.polyline(l, { color: '#fff', weight: 1.5, opacity: 0.6, interactive: false })),
    ...lines.map((l) => Lf.circleMarker(l[0], { radius: 2.5, weight: 0, fillColor: '#fff', fillOpacity: 0.85, interactive: false })),
  ]).addTo(map);
}

const regionBounds = (r) => Lf.latLngBounds(r.polys.flat().map(([x, z]) => [z, x]));

function select(s) {
  if (s && !(sel && sel.type === s.type && sel.id === s.id)) animSheet = true;
  sel = s;
  buildLayers();
  rerender();               // draws the sheet first: beside the map, the map gets narrower
  if (!s) return;
  if (s.type === 'region') fitTo(regionBounds(DB.regionById[s.id]), { ...sheetPadding(0.34), maxZoom: 2.5 }, true);
  else keepClear(selLatLng());
}

/** Where the selected marker is. */
function selLatLng() {
  if (!sel) return null;
  if (sel.type === 'group') { const g = groups().get(sel.id); return g ? ll(g.pos) : null; }
  if (sel.type === 'extra') { const e = DB.extraById[sel.kind]?.[sel.id]; return e ? ll(e.pos) : null; }
  if (sel.type === 'fairy') { const f = DB.fairies.find((x) => x.id === sel.id); return f ? ll(f.pos) : null; }
  return null;
}

// ---------------------------------------------------------------- coordinates
// Under the mouse: the point under the cursor, live. Otherwise (a phone, or
// the mouse outside the map): the center, live while the map moves.
let hover = null;
function updateCoords() {
  const el = document.getElementById('mapCoords');
  if (!el || !map) return;
  const c = hover || map.getCenter();
  const inside = Math.abs(c.lng) <= 6000 && Math.abs(c.lat) <= 5000;
  el.textContent = inside ? `X ${Math.round(c.lng)} · Z ${Math.round(c.lat)}` : '—';
  el.classList.toggle('live', !!hover);
}

// ---------------------------------------------------------------- layout
// Landscape screens (the PC, the hub's box, a phone on its side) show the
// sheet as a panel to the right of the map, and the map itself stops at the
// panel: what is centered is centered in what can be seen, and the map drags
// the same way in every direction. Portrait screens keep a bottom sheet over
// the map. Keep the query in step with app.css.
const SIDE_MQ = window.matchMedia('(min-width: 700px) and (orientation: landscape)');
const wideMap = () => SIDE_MQ.matches;
const sheetShown = () => !!document.querySelector('#view .map-sheet');

/** Put the map beside the panel (or give it back the whole width). True if its size changed. */
function syncSide() {
  if (!map) return false;
  const wrap = map.getContainer().parentElement;
  const on = wideMap() && sheetShown();
  if (wrap.classList.contains('side') === on) return false;
  wrap.classList.toggle('side', on);
  // keep what is on the left where it is: the map only gains or loses its right side
  map.invalidateSize({ pan: false });
  return true;
}

/** How far the map drags: the world and the same margin on every side. Two
 *  exceptions, both only while something is selected: a phone's bottom sheet
 *  adds room in the south (to bring southern places above it), and a region
 *  or place at the edge of the world may be shown centered — the view that
 *  centers it is allowed (`reach`), and nothing beyond. */
let reach = null;
let boundsKey = '';
function fitMaxBounds(quiet = false) {
  if (!map) return;
  if (!sel) reach = null;
  const b = Lf.latLngBounds(!wideMap() && sheetShown() ? [MAX_BOUNDS[0], [SHEET_SOUTH, MAX_BOUNDS[1][1]]] : MAX_BOUNDS);
  if (reach) b.extend(reach);
  const key = b.toBBoxString();
  if (!quiet) {
    if (key !== boundsKey) map.setMaxBounds(b);   // pulls the view back inside, smoothly
    boundsKey = key;
    return;
  }
  // Before a move of our own: new limits, and no pull-back still under way.
  // Leaflet pulls the view inside its limits after every move, with an
  // animation; one still running when a flight starts fights it, and the
  // flight lands off-center. (_enforcingBounds is Leaflet's own guard.)
  boundsKey = key;
  map.options.maxBounds = b;
  map._enforcingBounds = true;
  map.stop();
  map._enforcingBounds = false;
}
SIDE_MQ.addEventListener?.('change', () => { if (map) { syncSide(); fitMaxBounds(); } });

/** What the map shows when centered there, at that zoom. */
function viewAt(center, zoom) {
  const c = map.project(center, zoom), half = map.getSize().divideBy(2);
  return Lf.latLngBounds(map.unproject(c.subtract(half), zoom), map.unproject(c.add(half), zoom)).pad(0.01);
}
/** Go there, centered, even at the edge of the world. */
function goTo(center, zoom, animate) {
  reach = viewAt(center, zoom);
  fitMaxBounds(true);
  if (animate) map.flyTo(center, zoom, { duration: 0.6 });
  else map.setView(center, zoom, { animate: false });
}
/** Fit bounds (with their padding), centered, even at the edge of the world. */
function fitTo(bounds, opts, animate) {
  const { center, zoom } = map._getBoundsCenterZoom(bounds, opts);
  goTo(center, zoom, animate);
}

/** Padding for fitted bounds: clear of the filter chips, and of the bottom sheet on a phone. */
function sheetPadding(sheet = 0.46) {
  if (wideMap()) return { paddingTopLeft: [24, 60], paddingBottomRight: [24, 36] };
  return { paddingTopLeft: [16, 64], paddingBottomRight: [16, Math.round(map.getSize().y * sheet)] };
}

/** Center on a point; on a phone, a little higher, above the sheet. */
function focusOn(latlng, zoom) {
  const lift = wideMap() ? 0 : Math.round(map.getSize().y * 0.2);
  goTo(map.unproject(map.project(latlng, zoom).add([0, lift]), zoom), zoom, false);
}

/** Bring a clicked marker back into view if the sheet (or the narrower map) hides it. */
function keepClear(latlng) {
  if (!latlng || !map) return;
  const p = map.latLngToContainerPoint(latlng), size = map.getSize(), pad = 44;
  const bottom = wideMap() ? size.y - pad : size.y * 0.54 - pad;
  let dx = 0, dy = 0;
  if (p.x < pad) dx = p.x - pad; else if (p.x > size.x - pad) dx = p.x - (size.x - pad);
  if (p.y < 70) dy = p.y - 70; else if (p.y > bottom) dy = p.y - bottom;
  if (!dx && !dy) return;
  const z = map.getZoom();
  reach = viewAt(map.unproject(map.project(map.getCenter(), z).add([dx, dy]), z), z);
  fitMaxBounds(true);
  map.panBy([Math.round(dx), Math.round(dy)]);
}

function applyFocus() {
  if (!pendingFocus || !map) return;
  const f = pendingFocus;
  pendingFocus = null;
  let fit = null;
  if (f.type === 'piece') {
    const p = DB.pieces[f.id];
    const spots = p ? spotsOf(p) : [];
    if (!spots.length) return;
    forced = p.id;
    sel = { type: 'group', id: keyOf(spots[0]), piece: p.id };
    fit = spots.length === 1 ? () => focusOn(ll(spots[0].pos), 3)
      : () => fitTo(Lf.latLngBounds(spots.map((s) => ll(s.pos))), { ...sheetPadding(), maxZoom: 3 }, false);
  } else if (f.type === 'place' && DB.places[f.id]) {
    sel = { type: 'group', id: 'pl:' + f.id };
    fit = () => focusOn(ll(DB.places[f.id].pos), 3);
  } else if (f.type === 'region' && DB.regionById[f.id]) {
    sel = { type: 'region', id: f.id };
    fit = () => fitTo(regionBounds(DB.regionById[f.id]), { ...sheetPadding(0.34), maxZoom: 2.5 }, false);
  }
  animSheet = !!sel;
  buildLayers();
  rerender();               // the sheet first, so the fit uses the map's final size
  syncSide(); fitMaxBounds();
  fit?.();
}

/** A redrawn panel keeps its scroll (ticking a piece low in a long list must not jump to the top). */
const scrolls = { more: 0, sheet: 0 };
function keepScroll(root) {
  for (const [k, q] of [['more', '.more-panel'], ['sheet', '.map-sheet']]) {
    const p = root.querySelector(q);
    if (!p) { scrolls[k] = 0; continue; }
    if (p.dataset.kept) continue;
    p.dataset.kept = '1';
    if (!p.classList.contains('anim')) p.scrollTop = scrolls[k];
    else scrolls[k] = 0;
    p.addEventListener('scroll', () => { scrolls[k] = p.scrollTop; }, { passive: true });
  }
}

export async function mount(root) {
  const el = root.querySelector('#map');
  if (!el) return;
  keepScroll(root);
  if (map && map.getContainer() === el) { syncSide(); fitMaxBounds(); buildLayers(); applyFocus(); return; }
  Lf = await loadLeaflet();
  if (!el.isConnected) return;
  if (map) { map.remove(); map = null; }
  map = createMap(el, Lf);
  canvas = Lf.canvas({ padding: 0.3, tolerance: 6 });
  boundsKey = '';
  reach = null;
  syncSide();
  fitMaxBounds();
  if (lastView) map.setView(lastView.center, lastView.zoom);
  else map.fitBounds([[-5000, -6000], [5000, 6000]]);
  map.on('moveend', () => { lastView = { center: map.getCenter(), zoom: map.getZoom() }; updateCoords(); });
  map.on('move', updateCoords);
  map.on('mousemove', (e) => { hover = e.latlng; updateCoords(); });
  map.on('mouseout', () => { hover = null; updateCoords(); });
  let pinState = map.getZoom() >= PIN_ZOOM;
  const setFar = () => el.classList.toggle('far', map.getZoom() < FAR_ZOOM);
  setFar();
  map.on('zoomend', () => { setFar(); const now = map.getZoom() >= PIN_ZOOM; if (now !== pinState) { pinState = now; buildLayers(); } else spread(); });
  map.on('click', () => {
    if (sel || moreOpen) { sel = null; moreOpen = false; buildLayers(); rerender(); }
  });
  updateCoords();
  buildLayers();
  applyFocus();
}

export function unmount() {
  hover = null;
  if (map) { lastView = { center: map.getCenter(), zoom: map.getZoom() }; map.remove(); map = null; layers = null; canvas = null; legs = null; points = []; }
  moreOpen = false;
  sel = null;
  forced = null;
  focusKey = null;
}

export const fullBleed = true;

export const actions = {
  mapToggle(el) {
    const k = el.dataset.id;
    state.prefs.map[k] = !state.prefs.map[k];
    save();
  },
  mapDeselect() { sel = null; buildLayers(); rerender(); },
  mapMore() { moreOpen = !moreOpen; animMore = moreOpen; rerender(); },
  mapExtra(el) {
    const k = el.dataset.id;
    const mp = state.prefs.map;
    mp.extra = { ...(mp.extra || {}), [k]: !extraOn(k) };
    if (!mp.extra[k] && sel && sel.type === 'extra' && sel.kind === k) sel = null;
    save();
  },
  toggleDone(el) {
    const k = el.dataset.id;
    if (state.done[k]) delete state.done[k]; else state.done[k] = true;
    save();
  },
  mapCopy(el, { toast }) {
    const g = el.dataset.pos ? null : groups().get(el.dataset.id);
    const pos = el.dataset.pos ? el.dataset.pos.split(',').map((v) => (v === '' ? null : Number(v))) : g?.pos;
    if (!pos) return;
    const txt = pos[1] != null ? `${fmtCoord(pos[0])}, ${fmtCoord(pos[1])}, ${fmtCoord(pos[2])}` : `${fmtCoord(pos[0])}, ${fmtCoord(pos[2])}`;
    copyText(txt).then(() => toast(`${t('copied')} : ${txt}`));
  },
};

