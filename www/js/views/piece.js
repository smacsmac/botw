// One armor piece: stats, every way to get it, locations + coordinates, upgrade tiers.
import { html, icon, stars, copyText, fmt } from '../ui.js';
import { t, L, lang } from '../i18n.js';
import { DB, setOf, piecesOf, isFound, isTracked, levelOf, spotsOf, materialTotals, sortMaterialEntries } from '../data.js';
import { state, save, setFlag } from '../state.js';
import { slot, effectChip, effectChips, bonusHint, slotLabel, matPill, matPills, emptyState } from '../components.js';
import { loadLeaflet, createMap, ll, fmtCoord } from '../mapcore.js';

const HOW_ICON = { shop: 'shop', chest: 'chest', shrine: 'shrine', quest: 'quest', amiibo: 'amiibo', start: 'sparkle', gift: 'heart', resell: 'coin' };

export function title([id]) { const p = DB.pieces[id]; return p ? L(p.name) : ''; }

function priceLabel(s) {
  if (!s.price) return '';
  return html` · <b class="price">${fmt(s.price)} ${t(s.currency === 'mon' ? 'mon' : 'rupees')}</b>`;
}

function sourceLine(s) {
  const pl = s.place ? DB.places[s.place] : null;
  const reg = pl && pl.region ? DB.regionById[pl.region] : null;
  const onMap = pl && s.how !== 'resell';
  return html`<div class="info-line src-${s.how}">
    <div class="ico">${icon(HOW_ICON[s.how] || 'info')}</div>
    <div style="flex:1;min-width:0">
      <div class="lbl">${t('how_' + s.how)}${priceLabel(s)}</div>
      ${s.mats ? html`<div class="mats" style="margin:6px 0 4px">${s.mats.map(([mid, q]) => matPill(mid, q))}</div>` : ''}
      <div class="val">${L(s.text)}</div>
      ${pl ? html`<div class="src-place">${icon('pin')}${onMap ? html`<a href="#/map/place/${s.place}">${L(pl.name)}</a>` : html`<span>${L(pl.name)}</span>`}${reg ? html` · <a href="#/region/${reg.id}">${L(reg.name)}</a>` : ''}</div>` : ''}
    </div>
  </div>`;
}

const coordText = (pos) => (pos[1] != null
  ? `${fmtCoord(pos[0])}, ${fmtCoord(pos[1])}, ${fmtCoord(pos[2])}`
  : `${fmtCoord(pos[0])}, ${fmtCoord(pos[2])}`);

function spotBlock(p, s, i, many) {
  return html`<div class="spot">
    ${many ? html`<div class="spot-name">${icon('pin')}${s.place ? L(s.place.name) : L(p.name)}</div>` : ''}
    <div class="row wrap" style="justify-content:space-between;gap:8px">
      <div class="coords">
        <span class="coord"><i>X</i>${fmtCoord(s.pos[0])}</span>
        ${s.pos[1] != null ? html`<span class="coord"><i>Y</i>${fmtCoord(s.pos[1])}</span>` : ''}
        <span class="coord"><i>Z</i>${fmtCoord(s.pos[2])}</span>
      </div>
      <button class="btn ghost sm" data-act="copyCoords" data-id="${p.id}" data-i="${i}">${icon('copy')}${t('copy')}</button>
    </div>
    ${s.place && s.place.approx ? html`<div class="dim small" style="margin-top:4px">≈ ${t('coords_approx')}</div>` : ''}
  </div>`;
}

export function render([id]) {
  const p = DB.pieces[id];
  if (!p) return emptyState('404', '');
  const set = setOf(p);
  const found = isFound(p);
  const tracked = isTracked(p);
  const lvl = levelOf(p);
  const up = p.up || [];
  const spots = spotsOf(p);
  const otherName = lang() === 'fr' ? p.name.en : p.name.fr;
  const def = p.def || [];
  const remaining = sortMaterialEntries([...materialTotals([p])], 'cat').map(([m, e]) => [m, e.qty]);
  const totalAll = sortMaterialEntries([...materialTotals([p], { fromZero: true })], 'cat').map(([m, e]) => [m, e.qty]);
  const siblings = set ? piecesOf(set) : [];
  const anyY = spots.some((s) => s.pos[1] != null);
  const desc = lang() === 'en' && p.desc ? p.desc.en : '';

  return html`
    <div class="card detail-hero">
      ${slot(p, 132, 'big')}
      <div>
        <h1>${L(p.name)}</h1>
        ${otherName && otherName !== L(p.name) ? html`<div class="dim small" style="margin-top:2px">${otherName}</div>` : ''}
      </div>
      <div class="sub">${slotLabel(p)}${set && siblings.length > 1 ? html` · <a href="#/set/${set.id}">${L(set.name)}</a>` : ''}</div>
      <div class="chips">
        ${effectChips(p)}
        ${set && set.bonus ? effectChip(set.bonus, true) : ''}
      </div>
      ${p.dlc || p.amiibo ? html`<div class="badges static">
        ${p.dlc ? html`<span class="badge dlc">${t(p.dlc === 'pass' ? 'dlcpass' : 'dlc' + p.dlc)}</span>` : ''}
        ${p.amiibo ? html`<span class="badge amiibo">amiibo</span>` : ''}
      </div>` : ''}
      <div class="btn-row" style="width:100%;margin-top:4px">
        <button class="btn ${found ? 'green' : 'ghost'}" data-act="toggleFound" data-id="${p.id}">${icon('check')}${found ? t('found') : t('mark_found')}</button>
        ${up.length ? html`<button class="btn ${tracked ? 'gold' : 'ghost'}" data-act="toggleTracked" data-id="${p.id}">${icon(tracked ? 'bookmarkOn' : 'bookmark')}${tracked ? t('tracked') : t('track_piece')}</button>` : ''}
      </div>
    </div>

    ${def.length ? html`<div class="card pad" style="margin-top:12px">
      <div class="row">
        <div style="flex:1"><div class="dim small">${t('base_defense')}</div><div class="qty">${icon('shield')} ${def[0]}</div></div>
        ${def.length > 1 ? html`<div style="flex:1;text-align:right"><div class="dim small">${t('max_defense')} ★★★★</div><div class="qty">${def[def.length - 1]}</div></div>` : ''}
      </div>
      ${set && set.bonus ? html`<div class="dim small" style="margin-top:8px">${t('set_bonus')} : ${bonusHint(set)}</div>` : ''}
      ${p.sell ? html`<div class="dim small" style="margin-top:4px">${t('sell_value', { n: fmt(p.sell) })}</div>` : ''}
    </div>` : ''}

    ${desc ? html`<blockquote class="card pad flavor">${desc}</blockquote>` : ''}

    <div class="section-title">${t('how_to_get')}</div>
    <div class="card pad">${(p.src || []).map(sourceLine)}</div>

    ${spots.length ? html`
      <div class="section-title">${t('coordinates')}</div>
      <div class="card pad stack">
        <div class="minimap" id="minimap" data-id="${p.id}"><div class="minimap-tap" data-act="openMap" data-id="${p.id}"></div></div>
        ${spots.map((s, i) => spotBlock(p, s, i, spots.length > 1))}
        <div class="dim small">${anyY ? t('coords_hint') : t('coords_hint_2d')}</div>
        <a class="btn block" href="#/map/piece/${p.id}">${icon('map')}${t('view_on_map')}</a>
      </div>` : (p.amiibo ? '' : html`<div class="dim small" style="margin:10px 4px">${t('no_location')}</div>`)}

    <div class="section-title">${t('upgrades')}</div>
    ${up.length ? html`
      <div class="card pad">
        <div class="lbl dim small" style="margin-bottom:8px">${t('my_level')}</div>
        <div class="level-picker">
          <button class="zero ${lvl === 0 ? 'on' : ''}" data-act="setLevel" data-id="${p.id}" data-level="0">${t('level_zero')}</button>
          ${up.map((_, i) => html`<button class="${lvl >= i + 1 ? 'on' : ''}" data-act="setLevel" data-id="${p.id}" data-level="${i + 1}" aria-label="★${i + 1}">★</button>`)}
        </div>
      </div>
      <div class="card pad tiers" style="margin-top:10px">
        ${up.map((tier, i) => html`<div class="tier ${lvl >= i + 1 ? 'done' : ''}">
          <div class="t-head">
            ${stars(i + 1)}
            ${def[i + 1] != null ? html`<span class="t-def">${icon('shield')}${def[i + 1]}</span>` : ''}
            ${lvl >= i + 1 ? html`<span class="small" style="color:var(--green)">✓ ${t('tier_done')}</span>` : ''}
          </div>
          <div class="mats">${tier.map(([mid, q]) => matPill(mid, q))}</div>
        </div>`)}
      </div>
      <div class="card pad stack" style="margin-top:10px">
        <div class="small muted">${lvl > 0 ? t('remaining_from_level') : t('total_piece')}</div>
        ${(lvl > 0 ? remaining : totalAll).length ? matPills(lvl > 0 ? remaining : totalAll) : html`<div class="small" style="color:var(--green)">${t('all_done')}</div>`}
        <div class="dim small">${t('fairy_note')}</div>
      </div>
    ` : html`<div class="card pad muted">${t('not_upgradable')}</div>`}

    ${siblings.length > 1 ? html`
      <div class="section-title">${t('in_set')} ${L(set.name)}</div>
      <div class="card sib-strip">
        ${siblings.map((s) => html`<a href="#/piece/${s.id}" class="${s.id === p.id ? 'current' : ''}">
          ${slot(s, 64)}
          <div class="small">${L(s.name)}</div>
        </a>`)}
      </div>` : ''}
  `;
}

export async function mount(root) {
  const el = root.querySelector('#minimap');
  if (!el || el._map) return;
  const p = DB.pieces[el.dataset.id];
  const spots = p ? spotsOf(p) : [];
  if (!spots.length) return;
  const Lf = await loadLeaflet();
  if (!el.isConnected || el._map) return;
  const map = createMap(el, Lf, {
    zoomControl: false, attribution: false, minZoom: -1,
    leaflet: { dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, zoomAnimation: false },
  });
  el._map = map;
  if (spots.length === 1) map.setView(ll(spots[0].pos), 2.75);
  else map.fitBounds(Lf.latLngBounds(spots.map((s) => ll(s.pos))), { padding: [36, 36], maxZoom: 2.75 });
  for (const s of spots) {
    Lf.marker(ll(s.pos), {
      icon: Lf.divIcon({ className: '', html: `<div class="pin target"><img src="img/armor/${p.icon}.png" alt=""></div>`, iconSize: [40, 40], iconAnchor: [20, 20] }),
      interactive: false,
    }).addTo(map);
  }
}

export const actions = {
  setLevel(el, { haptic }) {
    const id = el.dataset.id;
    const lvl = Number(el.dataset.level);
    if (lvl) state.level[id] = lvl; else delete state.level[id];
    if (lvl > 0) setFlag('found', id, true); // owning an upgraded piece means you found it
    haptic();
    save();
  },
  copyCoords(el, { toast }) {
    const s = spotsOf(DB.pieces[el.dataset.id])[Number(el.dataset.i) || 0];
    if (!s) return;
    const txt = coordText(s.pos);
    copyText(txt).then(() => toast(`${t('copied')} : ${txt}`));
  },
  openMap(el) { location.hash = `#/map/piece/${el.dataset.id}`; },
};
