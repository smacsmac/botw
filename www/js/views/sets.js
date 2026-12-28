// Home: the big list of armor sets.
import { html, icon } from '../ui.js';
import { t, L } from '../i18n.js';
import { DB, piecesOf, setProgress, setVisibleByPrefs, isFound, isTracked, searchMatch, pieceVisibleByPrefs } from '../data.js';
import { state, save } from '../state.js';
import { setCard, setRow, emptyState } from '../components.js';

const GROUPS = [
  ['base', 'cat_base'],
  ['collection', 'cat_collection'],
  ['dlc', 'cat_dlc'],
  ['amiibo', 'cat_amiibo'],
];

let query = '';

function filterSet(set) {
  const f = state.prefs.setFilter;
  const ps = piecesOf(set);
  const prog = setProgress(set);
  if (f === 'todo' && prog.complete) return false;
  if (f === 'found' && !prog.complete) return false;
  if (f === 'tracked' && !ps.some(isTracked)) return false;
  if (query) {
    const q = query;
    if (!(searchMatch({ name: set.name }, q) || ps.some((p) => searchMatch(p, q)))) return false;
  }
  return true;
}

export function render() {
  const visibleSets = DB.sets.filter(setVisibleByPrefs);
  const hiddenCount = visibleSets.filter((s) => state.hiddenSets[s.id]).length;
  const showHidden = state.prefs.showHidden;
  // The collection counts only what the player collects: hidden sets are left out.
  const collected = visibleSets.filter((s) => !state.hiddenSets[s.id]);
  const allPieces = collected.flatMap(piecesOf).filter(pieceVisibleByPrefs);
  const found = allPieces.filter(isFound).length;
  const pct = allPieces.length ? Math.floor((found / allPieces.length) * 100) : 0;
  const complete = collected.filter((s) => setProgress(s).complete).length;

  const f = state.prefs.setFilter;
  const asList = state.prefs.setView === 'list';
  const chip = (id, label) => html`<button class="chip ${f === id ? 'on' : ''}" data-act="setFilter" data-id="${id}">${label}</button>`;

  const groups = GROUPS.map(([cat, label]) => {
    const sets = visibleSets.filter((s) => s.cat === cat && (showHidden || !state.hiddenSets[s.id]) && filterSet(s));
    if (!sets.length) return '';
    return html`<div class="group-head"><h2>${t(label)}</h2><span class="dim">${sets.length}</span></div>
      ${asList ? html`<div class="set-list">${sets.map(setRow)}</div>` : html`<div class="set-grid">${sets.map(setCard)}</div>`}`;
  });
  const anything = groups.some((g) => g !== '');

  return html`
    <div class="card hero-progress">
      <div class="ring" style="--p:${pct}"><span>${pct}%</span></div>
      <div style="flex:1;min-width:0">
        <div class="big-num">${t('progress_title')}</div>
        <div class="muted small">${t('pieces_found', { n: found, t: allPieces.length })}</div>
        <div class="muted small">${t('sets_complete_of', { n: complete, t: collected.length })}</div>
        ${hiddenCount ? html`<div class="dim small">${t('hidden_excluded', { n: hiddenCount })}</div>` : ''}
      </div>
    </div>
    <div class="toolbar">
      <div class="toolbar-row">
        <label class="search">${icon('search')}<input id="setSearch" type="search" placeholder="${t('search_placeholder')}" value="${query}" autocomplete="off" enterkeyhint="search"></label>
        <div class="seg view-seg" role="group" aria-label="${t('view_mode')}">
          <button class="${asList ? '' : 'on'}" data-act="setView" data-id="grid" aria-pressed="${!asList}" aria-label="${t('view_grid')}" title="${t('view_grid')}">${icon('grid')}</button>
          <button class="${asList ? 'on' : ''}" data-act="setView" data-id="list" aria-pressed="${asList}" aria-label="${t('view_list')}" title="${t('view_list')}">${icon('list')}</button>
        </div>
      </div>
      <div class="chips">
        ${chip('all', t('filter_all'))}${chip('todo', t('filter_todo'))}${chip('found', t('filter_found'))}${chip('tracked', t('filter_tracked'))}
      </div>
    </div>
    ${anything ? groups : emptyState(t('no_results'), '')}
    ${hiddenCount ? html`<div style="margin-top:18px;text-align:center">
      <button class="btn ghost" data-act="toggleShowHidden">${icon(showHidden ? 'eyeOff' : 'eye')}${showHidden ? t('hide_hidden') : t('show_hidden', { n: hiddenCount })}</button>
    </div>` : ''}
  `;
}

export function mount(root) {
  const input = root.querySelector('#setSearch');
  if (!input) return;
  input.addEventListener('input', () => {
    query = input.value.trim();
    const pos = input.selectionStart;
    window.__rerender?.({ keepFocus: '#setSearch', caret: pos });
  });
}

export const actions = {
  setFilter(el) { state.prefs.setFilter = el.dataset.id; save(); },
  toggleShowHidden() { state.prefs.showHidden = !state.prefs.showHidden; save(); },
  setView(el) { state.prefs.setView = el.dataset.id === 'list' ? 'list' : 'grid'; save(); },
};

export const wide = true;   // the grid may use the whole width of a large screen
