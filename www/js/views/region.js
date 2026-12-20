// A region of Hyrule: every armor piece obtainable there, grouped by place.
import { html, icon } from '../ui.js';
import { t, L } from '../i18n.js';
import { DB, isFound, spotsOf, regionIdsOf, pieceVisibleByPrefs } from '../data.js';
import { state } from '../state.js';
import { pieceRow, emptyState } from '../components.js';

export function regionPieces(rid) {
  return DB.pieceList.filter((p) => pieceVisibleByPrefs(p) && !state.hiddenSets[p.set] && regionIdsOf(p).includes(rid));
}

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
