// A region of Hyrule: every armor piece obtainable there, grouped by place.
import { html, icon } from '../ui.js';
import { t, L } from '../i18n.js';
import { DB, isFound, spotsOf, regionIdsOf, pieceVisibleByPrefs, DONE_KINDS, extrasOf, isDone, materialTotals, materialIn, materialHomes, sortMaterialEntries } from '../data.js';
import { state, save } from '../state.js';
import { XICON } from './map.js';
import { pieceRow, emptyState, matImg, matPill } from '../components.js';
import { trackedPieces } from './materials.js';

export function regionPieces(rid) {
  return DB.pieceList.filter((p) => pieceVisibleByPrefs(p) && !state.hiddenSets[p.set] && regionIdsOf(p).includes(rid));
}

/** Shrines, towers and Korok seeds of the region: what's left before moving on. */
function extrasCard(rid) {
  const xs = DONE_KINDS.map((k) => {
    const l = extrasOf(k).filter((e) => e.region === rid);
    return { k, n: l.filter(isDone).length, t: l.length };
  }).filter((x) => x.t);
  if (!xs.length) return '';
  return html`<div class="card pad region-extras">
    <div class="small muted" style="margin-bottom:8px">${t('before_leaving')}</div>
    <div class="x-counts" style="padding:0">${xs.map((x) => html`<button class="xc ${x.n === x.t ? 'done' : ''}" data-act="regionExtra" data-id="${x.k}" data-region="${rid}">
      <span class="xdot x-${x.k}">${icon(XICON[x.k])}</span>${t('x_' + x.k)} · ${x.n}/${x.t}</button>`)}</div>
  </div>`;
}

/**
 * What the tracked armor still needs that this region has, the materials
 * hard to find elsewhere first. { key: [[mid, {qty, left, where}]], also, any }
 */
export function regionNeeds(rid) {
  const tracked = trackedPieces();
  const key = [], also = [];
  for (const [mid, e] of sortMaterialEntries([...materialTotals(tracked)], 'cat')) {
    const left = e.qty - (state.have[mid] || 0);
    if (left <= 0) continue;
    const where = materialIn(mid, rid);
    if (where === 'only' || where === 'few') key.push([mid, { ...e, left, where }]);
    else if (where === 'also') also.push([mid, { ...e, left, where }]);
  }
  key.sort((a, b) => (a[1].where === 'only' ? 0 : 1) - (b[1].where === 'only' ? 0 : 1));
  return { key, also, any: tracked.length > 0 };
}

let showAlso = false;   // the long "also elsewhere" list, folded until asked

function needsCard(rid) {
  const { key, also, any } = regionNeeds(rid);
  if (!any) return html`<div class="card pad region-mats empty">
    <div class="rm-title">${icon('bag')}${t('rm_title')}</div>
    <p class="small muted" style="margin:6px 0 0">${t('rm_none_tracked')}</p>
  </div>`;
  const others = (mid) => materialHomes(mid).homes.filter((r) => r !== rid).map((r) => L(DB.regionById[r].name)).join(', ');
  return html`<div class="card region-mats ${key.length ? 'warn' : ''}">
    <div class="rm-head">
      <div class="rm-title">${icon('bag')}${t('rm_title')}</div>
      <div class="small muted">${key.length ? t(key.length === 1 ? 'rm_sub_key_1' : 'rm_sub_key', { n: key.length }) : also.length ? t('rm_sub_also') : t('rm_sub_done')}</div>
    </div>
    ${key.map(([mid, e]) => {
      const m = DB.materials[mid];
      const have = state.have[mid] || 0;
      return html`<div class="mat-row rm-row">
        <a href="#/material/${mid}" class="slot" style="--s:46px">${matImg(m)}</a>
        <a href="#/material/${mid}" class="txt">
          <div class="t1">${L(m.name)}</div>
          <div class="t2"><span class="rm-tag ${e.where}">${t('rm_' + e.where)}</span>${e.where === 'few' ? html` ${t('rm_also_in', { r: others(mid) })}` : ''}</div>
        </a>
        <div class="right">
          <div class="qty">×${e.left}</div>
          <div class="stepper">
            <button data-act="haveDec" data-id="${mid}" aria-label="-">−</button>
            <input type="number" inputmode="numeric" min="0" value="${have}" data-have="${mid}" aria-label="${t('have')}">
            <button data-act="haveInc" data-id="${mid}" aria-label="+">+</button>
          </div>
        </div>
      </div>`;
    })}
    ${also.length ? html`<div class="rm-also">
      <button class="rm-also-btn" data-act="regionAlso" aria-expanded="${showAlso}">${icon('chev')}<span>${t(also.length === 1 ? 'rm_also_show_1' : 'rm_also_show', { n: also.length })}</span></button>
      ${showAlso ? html`<div class="mats">${also.map(([mid, e]) => matPill(mid, e.left))}</div>` : ''}
    </div>` : ''}
  </div>`;
}

export const actions = {
  regionAlso() { showAlso = !showAlso; window.__rerender?.(); },
  regionExtra(el) {
    const mp = state.prefs.map;
    mp.extra = { ...(mp.extra || {}), [el.dataset.id]: true };
    save({ silent: true });
    location.hash = '#/map/region/' + el.dataset.region;
  },
};

export function render([id]) {
  const r = DB.regionById[id];
  if (!r) return emptyState('404', '');
  const ps = regionPieces(id);
  const found = ps.filter(isFound).length;
  const byPlace = new Map();
  for (const p of ps) {
    for (const s of spotsOf(p)) {
      if (s.place?.region !== id) continue;
      if (!byPlace.has(s.key)) byPlace.set(s.key, { spot: s, pieces: [] });
      const g = byPlace.get(s.key);
      if (!g.pieces.includes(p)) g.pieces.push(p);
    }
  }
  const groups = [...byPlace.values()].sort((a, b) => b.pieces.length - a.pieces.length);
  const pct = ps.length ? Math.round((found / ps.length) * 100) : 0;

  return html`
    <div class="card region-hero">
      <div class="r-ico">${icon('layers')}</div>
      <div style="flex:1;min-width:0">
        <h1>${L(r.name)}</h1>
        <div class="muted small">${ps.length ? t('region_found', { n: found, t: ps.length }) : t('region_empty')}</div>
        ${ps.length ? html`<div class="progress ${found === ps.length ? 'done' : ''}" style="margin-top:6px"><i style="width:${pct}%"></i></div>` : ''}
      </div>
    </div>
    <div style="margin:12px 0"><a class="btn block ghost" href="#/map/region/${r.id}">${icon('map')}${t('view_on_map')}</a></div>
    ${needsCard(r.id)}
    ${extrasCard(r.id)}
    ${groups.map(({ spot, pieces }) => html`
      <div class="card place-card">
        <div class="place-head">
          <span class="p-ico">${icon('pin')}</span>
          <span class="p-name">${spot.place ? L(spot.place.name) : L(pieces[0].name)}</span>
          <a class="mini-btn" href="${spot.placeId ? `#/map/place/${spot.placeId}` : `#/map/piece/${pieces[0].id}`}" aria-label="${t('view_on_map')}">${icon('map')}</a>
        </div>
        ${pieces.map((p) => pieceRow(p, { showSet: true }))}
      </div>`)}
    ${!ps.length ? emptyState(t('region_empty'), '') : ''}
  `;
}
