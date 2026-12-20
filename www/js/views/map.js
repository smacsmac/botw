// World map: regions, armor locations, Great Fairy fountains and optional extras
// (shrines, towers, Korok seeds, stables, villages, shops, labs).
import { html, icon, esc, copyText } from '../ui.js';
import { t, L, lang } from '../i18n.js';
import { DB, isFound, spotsOf, regionIdsOf, pieceVisibleByPrefs, EXTRA_KINDS, DONE_KINDS, extrasOf, isDone, doneKey } from '../data.js';
import { state, save } from '../state.js';
import { loadLeaflet, createMap, ll, fmtCoord, MAX_BOUNDS } from '../mapcore.js';
import { slot } from '../components.js';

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
  return html`<div class="more-panel">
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
  return html`<div class="map-sheet">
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
    return html`<div class="map-sheet">
      <div class="sheet-head"><h2>${L(r.name)}</h2>${close}</div>
      <div class="sheet-body">
        <div class="muted small" style="padding:0 8px 6px">${st.total ? t('region_found', { n: st.found, t: st.total }) : t('region_empty')}</div>
        ${(() => { const xs = regionExtraCounts(r.id); return xs.length ? html`<div class="x-counts">${xs.map((x) => html`<span class="xc ${x.n === x.t ? 'done' : ''}" title="${t('x_' + x.k)}"><span class="xdot x-${x.k}">${icon(XICON[x.k])}</span>${x.n}/${x.t}</span>`)}</div>` : ''; })()}
        ${st.total ? html`<div class="sheet-strip">${st.pieces.map((p) => html`<a href="#/piece/${p.id}" aria-label="${L(p.name)}">${slot(p, 52)}</a>`)}</div>` : ''}
        <div style="padding:8px"><a class="btn block" href="#/region/${r.id}">${icon('layers')}${t('open_region')}</a></div>
      </div></div>`;
  }
  if (sel.type === 'group') {
    const g = groups().get(sel.id);
    if (!g) return '';
    const title = g.place ? L(g.place.name) : L(g.pieces[0].name);
    return html`<div class="map-sheet">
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
    return html`<div class="map-sheet">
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
  const mp = state.prefs.map;

  if (mp.regions) {
    const g = Lf.layerGroup();
    for (const r of DB.regions) {
      const selected = sel && sel.type === 'region' && sel.id === r.id;
      for (const poly of r.polys) {
        const pg = Lf.polygon(poly.map(([x, z]) => [z, x]), {
          color: selected ? '#e8cd85' : '#43d6ef', weight: selected ? 2.5 : 1.2, opacity: selected ? 0.95 : 0.55,
          dashArray: selected ? null : '5 6', fillColor: selected ? '#e8cd85' : '#43d6ef', fillOpacity: selected ? 0.16 : 0.03,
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
      m.bindTooltip(esc(L(e.name)), { className: 'pin-tip', direction: 'top', offset: [0, kind === 'korok' ? -6 : -13] });
      m.on('click', (ev) => { Lf.DomEvent.stopPropagation(ev); select({ type: 'extra', kind, id: e.id }); });
      g.addLayer(m);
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
    }
    g.addTo(map); layers.push(g);
  }
}

function select(s) {
  sel = s;
  if (s && s.type === 'region') {
    const r = DB.regionById[s.id];
    const b = Lf.latLngBounds(r.polys.flat().map(([x, z]) => [z, x]));
    map.flyToBounds(b, { ...sheetPadding(16, 0.34), maxZoom: 2.5, duration: 0.6 });
  }
  buildLayers();
  rerender();
}

function updateCoords() {
  const el = document.getElementById('mapCoords');
  if (!el || !map) return;
  const c = map.getCenter();
  el.textContent = `X ${fmtCoord(c.lng)} · Z ${fmtCoord(c.lat)}`;
}

/** Landscape screens show the sheet as a side panel on the right (see app.css). */
const wideMap = () => { const s = map.getSize(); return s.x >= 700 && s.x > s.y; };
const sidePanel = () => Math.round(Math.min(380, window.innerWidth * 0.42)) + 24;
/** With the side panel, places in the east must be able to sit left of it: room to pan east. */
function fitMaxBounds() {
  if (!map) return;
  map.setMaxBounds(wideMap() ? [MAX_BOUNDS[0], [MAX_BOUNDS[1][0], 18000]] : MAX_BOUNDS);
}

/** Padding that keeps fitted bounds clear of the filter chips and the sheet. */
function sheetPadding(side = 16, sheet = 0.46) {
  if (wideMap()) return { paddingTopLeft: [side + 8, 64], paddingBottomRight: [side + sidePanel(), side + 8] };
  return { paddingTopLeft: [side, 64], paddingBottomRight: [side, Math.round(map.getSize().y * sheet)] };
}

/** Center on a point but keep it clear of the sheet (above it, or left of the side panel). */
function focusOn(latlng, zoom) {
  map.setView(latlng, zoom, { animate: false });
  if (wideMap()) map.panBy([Math.round(sidePanel() / 2), 0], { animate: false });
  else map.panBy([0, Math.round(map.getSize().y * 0.2)], { animate: false });
}

function applyFocus() {
  if (!pendingFocus || !map) return;
  const f = pendingFocus;
  pendingFocus = null;
  if (f.type === 'piece') {
    const p = DB.pieces[f.id];
    const spots = p ? spotsOf(p) : [];
    if (!spots.length) return;
    forced = p.id;
    sel = { type: 'group', id: keyOf(spots[0]), piece: p.id };
    if (spots.length === 1) focusOn(ll(spots[0].pos), 3);
    else map.fitBounds(Lf.latLngBounds(spots.map((s) => ll(s.pos))), { ...sheetPadding(40), maxZoom: 3 });
  } else if (f.type === 'place' && DB.places[f.id]) {
    sel = { type: 'group', id: 'pl:' + f.id };
    focusOn(ll(DB.places[f.id].pos), 3);
  } else if (f.type === 'region' && DB.regionById[f.id]) {
    sel = { type: 'region', id: f.id };
    const r = DB.regionById[f.id];
    map.fitBounds(Lf.latLngBounds(r.polys.flat().map(([x, z]) => [z, x])), { ...sheetPadding(16, 0.34), maxZoom: 2.5 });
  }
  buildLayers();
  rerender();
}

export async function mount(root) {
  const el = root.querySelector('#map');
  if (!el) return;
  if (map && map.getContainer() === el) { buildLayers(); applyFocus(); return; }
  Lf = await loadLeaflet();
  if (!el.isConnected) return;
  if (map) { map.remove(); map = null; }
  map = createMap(el, Lf);
  canvas = Lf.canvas({ padding: 0.3, tolerance: 6 });
  fitMaxBounds();
  map.on('resize', fitMaxBounds);
  if (lastView) map.setView(lastView.center, lastView.zoom);
  else map.fitBounds([[-5000, -6000], [5000, 6000]]);
  map.on('moveend', () => { lastView = { center: map.getCenter(), zoom: map.getZoom() }; updateCoords(); });
  let pinState = map.getZoom() >= PIN_ZOOM;
  const setFar = () => el.classList.toggle('far', map.getZoom() < FAR_ZOOM);
  setFar();
  map.on('zoomend', () => { setFar(); const now = map.getZoom() >= PIN_ZOOM; if (now !== pinState) { pinState = now; buildLayers(); } });
  map.on('click', () => {
    if (sel || moreOpen) { sel = null; moreOpen = false; buildLayers(); rerender(); }
  });
  updateCoords();
  buildLayers();
  applyFocus();
}

export function unmount() {
  if (map) { lastView = { center: map.getCenter(), zoom: map.getZoom() }; map.remove(); map = null; layers = null; canvas = null; }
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
  mapMore() { moreOpen = !moreOpen; rerender(); },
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

