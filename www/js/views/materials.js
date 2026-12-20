// Materials needed for everything the user is looking for.
import { html, icon } from '../ui.js';
import { t, L } from '../i18n.js';
import { DB, isTracked, materialTotals, sortMaterialEntries, piecesOf, levelOf, pieceVisibleByPrefs } from '../data.js';
import { state, save, setFlag } from '../state.js';
import { matImg, emptyState } from '../components.js';

export function trackedPieces() {
  return DB.pieceList.filter((p) => isTracked(p) && (p.up || []).length);
}

export function remainingCount() {
  const totals = materialTotals(trackedPieces());
  let n = 0;
  for (const [mid, e] of totals) if ((state.have[mid] || 0) < e.qty) n++;
  return n;
}

function trackedSummary(pieces) {
  // Show whole sets as one chip when every upgradable piece of the set is tracked.
  const chips = [];
  const done = new Set();
  for (const set of DB.sets) {
    const ups = piecesOf(set).filter((p) => (p.up || []).length);
    if (ups.length > 1 && ups.every(isTracked)) {
      chips.push({ href: `#/set/${set.id}`, label: L(set.name), icon: ups[0].icon, untrack: ups.map((p) => p.id).join(',') });
      ups.forEach((p) => done.add(p.id));
    }
  }
  for (const p of pieces) if (!done.has(p.id)) chips.push({ href: `#/piece/${p.id}`, label: L(p.name), icon: p.icon, untrack: p.id });
  return chips;
}

export function render() {
  const pieces = trackedPieces();
  if (!pieces.length) {
    return emptyState(t('materials_empty_title'), t('materials_empty_text'), html`<a class="btn" href="#/sets">${icon('armor')}${t('browse_sets')}</a>`);
  }
  const sortMode = state.prefs.matSort;
  const entries = sortMaterialEntries([...materialTotals(pieces)], sortMode);
  const doneCount = entries.filter(([mid, e]) => (state.have[mid] || 0) >= e.qty).length;
  const visible = state.prefs.matHideDone ? entries.filter(([mid, e]) => (state.have[mid] || 0) < e.qty) : entries;
  const chips = trackedSummary(pieces);
  const pct = entries.length ? Math.round((doneCount / entries.length) * 100) : 100;

  let lastCat = null;
  const rows = visible.map(([mid, e]) => {
    const m = DB.materials[mid];
    const have = state.have[mid] || 0;
    const left = Math.max(0, e.qty - have);
    const head = sortMode === 'cat' && m.cat !== lastCat ? html`<div class="section-title left" style="margin:14px 4px 6px">${t('mcat_' + m.cat)}</div>` : '';
    lastCat = m.cat;
    const breakdown = e.parts.map((pt) => {
      const p = DB.pieces[pt.piece];
      const tiers = pt.tiers.length > 1 ? `★${pt.tiers[0]}–${pt.tiers[pt.tiers.length - 1]}` : `★${pt.tiers[0]}`;
      return `${L(p.name)} ${tiers} ×${pt.qty}`;
    }).join(' · ');
    return html`${head}<div class="card mat-row ${left === 0 ? 'complete' : ''}" style="margin-bottom:8px">
      <a href="#/material/${mid}" class="slot" style="--s:50px">${matImg(m)}</a>
      <a href="#/material/${mid}" class="txt">
        <div class="t1">${L(m.name)}</div>
        <div class="t2">${breakdown}</div>
      </a>
      <div class="right">
        <div class="qty ${left === 0 ? 'ok' : ''}">${left === 0 ? '✓' : '×' + left}</div>
        <div class="stepper" data-mid="${mid}">
          <button data-act="haveDec" data-id="${mid}" aria-label="-">−</button>
          <input type="number" inputmode="numeric" min="0" value="${have}" data-have="${mid}" aria-label="${t('have')}">
          <button data-act="haveInc" data-id="${mid}" aria-label="+">+</button>
        </div>
      </div>
    </div>`;
  });

  const sortChip = (id, label) => html`<button class="chip ${sortMode === id ? 'on' : ''}" data-act="matSort" data-id="${id}">${label}</button>`;
  return html`
    <div class="card pad">
      <h1>${t('materials_title')}</h1>
      <p class="muted small" style="margin:6px 0 10px">${t('materials_sub')}</p>
      <div class="row"><div class="progress ${doneCount === entries.length ? 'done' : ''}" style="flex:1"><i style="width:${pct}%"></i></div><span class="small muted">${t('mat_progress', { n: doneCount, t: entries.length })}</span></div>
    </div>
    <div class="section-title">${t('tracked_items')}</div>
    <div class="chips" style="flex-wrap:wrap;overflow:visible">
      ${chips.map((c) => html`<span class="chip" style="padding-left:4px;padding-right:4px">
        <a href="${c.href}" style="display:inline-flex;align-items:center;gap:6px;color:var(--text)"><img src="img/armor/${c.icon}.png" alt="" style="width:26px;height:26px">${c.label}</a>
        <button class="mini-btn" style="width:26px;height:26px" data-act="untrack" data-id="${c.untrack}" aria-label="remove">${icon('close')}</button>
      </span>`)}
    </div>
    <div class="row wrap" style="margin:14px 0 6px;gap:6px">
      <div class="chips" style="flex:1">${sortChip('cat', t('sort_cat'))}${sortChip('qty', t('sort_qty'))}${sortChip('name', t('sort_name'))}</div>
      <button class="chip ${state.prefs.matHideDone ? 'on' : ''}" data-act="matHideDone">${icon('eyeOff')}${t('hide_complete')}</button>
    </div>
    ${rows.length ? rows : html`<div class="card pad" style="text-align:center;color:var(--green)">${t('all_done')}</div>`}
    <div style="text-align:center;margin-top:16px"><button class="btn ghost sm" data-act="clearTracking">${icon('trash')}${t('clear_tracking')}</button></div>
  `;
}

export function mount(root) {
  root.querySelectorAll('input[data-have]').forEach((inp) => {
    if (inp._bound) return;
    inp._bound = true;
    inp.addEventListener('change', () => {
      const v = Math.max(0, Math.min(9999, parseInt(inp.value, 10) || 0));
      if (v) state.have[inp.dataset.have] = v; else delete state.have[inp.dataset.have];
      save();
    });
    inp.addEventListener('focus', () => inp.select());
  });
}

export const actions = {
  haveInc(el) { const id = el.dataset.id; state.have[id] = (state.have[id] || 0) + 1; save(); },
  haveDec(el) { const id = el.dataset.id; const v = Math.max(0, (state.have[id] || 0) - 1); if (v) state.have[id] = v; else delete state.have[id]; save(); },
  matSort(el) { state.prefs.matSort = el.dataset.id; save(); },
  matHideDone() { state.prefs.matHideDone = !state.prefs.matHideDone; save(); },
  untrack(el, { toast }) { el.dataset.id.split(',').forEach((id) => setFlag('tracked', id, false)); toast(t('untracked_toast')); save(); },
  clearTracking() { if (confirm(t('clear_tracking_confirm'))) { state.tracked = {}; save(); } },
};
