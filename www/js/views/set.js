// One armor set: its pieces, bonus, and total upgrade materials.
import { html, icon } from '../ui.js';
import { t, L } from '../i18n.js';
import { DB, piecesOf, setProgress, isTracked, isFound, materialTotals, sortMaterialEntries, levelOf } from '../data.js';
import { state, save, setFlag } from '../state.js';
import { setArt, effectChip, setEffectKey, bonusHint, catBadges, pieceRow, matPills, emptyState } from '../components.js';

export function title(params) { const s = DB.setById[params[0]]; return s ? L(s.name) : ''; }

export function render([id]) {
  const set = DB.setById[id];
  if (!set) return emptyState('404', '');
  const ps = piecesOf(set);
  const prog = setProgress(set);
  const allTracked = ps.every(isTracked);
  const eff = setEffectKey(set);
  const upgradable = ps.some((p) => (p.up || []).length);
  const totals = sortMaterialEntries([...materialTotals(ps, { fromZero: true })], 'cat').map(([mid, e]) => [mid, e.qty]);
  const anyLevel = ps.some((p) => levelOf(p) > 0);
  const remaining = anyLevel ? sortMaterialEntries([...materialTotals(ps)], 'cat').map(([mid, e]) => [mid, e.qty]) : null;
  const hidden = !!state.hiddenSets[set.id];

  return html`
    <div class="card set-hero">
      ${setArt(set)}
      <div class="badges" style="top:22px;left:22px">${catBadges(set)}</div>
      <h1 style="text-align:center">${L(set.name)}</h1>
      <div class="chips" style="justify-content:center;flex-wrap:wrap;margin-top:10px;overflow:visible">
        ${eff ? effectChip(eff) : ''}
        ${set.bonus ? effectChip(set.bonus, true) : ''}
      </div>
      ${set.bonus ? html`<p class="dim small" style="text-align:center;margin:8px 0 0">${t('set_bonus')} : ${bonusHint(set)}</p>` : ''}
      ${set.note ? html`<p class="set-note small">${icon('info')}<span>${L(set.note)}</span></p>` : ''}
      <div class="btn-row" style="margin-top:14px">
        <button class="btn ${allTracked ? 'gold' : 'ghost'}" data-act="trackSet" data-id="${set.id}">${icon(allTracked ? 'bookmarkOn' : 'bookmark')}${allTracked ? t('tracked') : t('track_set')}</button>
        <button class="btn ${prog.complete ? 'green' : 'ghost'}" data-act="foundSet" data-id="${set.id}">${icon('check')}${prog.complete ? `${prog.found}/${prog.total}` : t('mark_all_found')}</button>
        <button class="btn ${hidden ? 'gold' : 'ghost'} square" data-act="${hidden ? 'unhideSet' : 'hideSet'}" data-id="${set.id}" aria-pressed="${hidden}" aria-label="${hidden ? t('unhide_set') : t('hide_set')}" title="${hidden ? t('unhide_set') : t('hide_set')}">${icon(hidden ? 'eyeOff' : 'eye')}</button>
      </div>
      ${hidden ? html`<p class="dim small" style="text-align:center;margin:8px 0 0">${t('set_is_hidden')}</p>` : ''}
    </div>

    <div class="section-title">${t('n_pieces', { n: ps.length })} · ${prog.found}/${prog.total}</div>
    <div class="card">${ps.map((p) => pieceRow(p))}</div>

    ${upgradable ? html`
      <div class="section-title">${t('upgrades')}</div>
      <div class="card pad stack">
        <div class="small muted">${t('total_set')}</div>
        ${matPills(totals)}
        ${remaining ? html`<div class="small muted" style="margin-top:6px">${t('remaining_from_level')}</div>${remaining.length ? matPills(remaining) : html`<div class="small" style="color:var(--green)">${t('all_done')}</div>`}` : ''}
        <div class="dim small">${t('fairy_note')}</div>
      </div>` : ''}

  `;
}

export const actions = {
  trackSet(el, { toast, haptic }) {
    const set = DB.setById[el.dataset.id];
    const ps = piecesOf(set);
    const on = !ps.every(isTracked);
    ps.forEach((p) => setFlag('tracked', p.id, on));
    haptic(); toast(on ? t('tracked_toast') : t('untracked_toast'));
    save();
  },
  foundSet(el, { haptic }) {
    const set = DB.setById[el.dataset.id];
    const ps = piecesOf(set);
    const on = !ps.every(isFound);
    ps.forEach((p) => setFlag('found', p.id, on));
    haptic(on ? 25 : 10);
    save();
  },
};
