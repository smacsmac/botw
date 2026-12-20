// One material: where to find it and which armor upgrades use it.
import { html, icon } from '../ui.js';
import { t, L, lang } from '../i18n.js';
import { DB, isTracked, materialTotals } from '../data.js';
import { state, save } from '../state.js';
import { matImg, emptyState } from '../components.js';
import { verdictBlock } from './materials.js';

export function render([id]) {
  const m = DB.materials[id];
  if (!m) return emptyState('404', '');
  const other = lang() === 'fr' ? m.name.en : m.name.fr;
  const tracked = DB.pieceList.filter((p) => isTracked(p) && (p.up || []).length);
  const need = materialTotals(tracked).get(id);
  const have = state.have[id] || 0;
  // group usages by piece
  const byPiece = new Map();
  for (const u of m.usedBy || []) {
    if (!byPiece.has(u.piece)) byPiece.set(u.piece, []);
    byPiece.get(u.piece).push(u);
  }
  const totalAll = (m.usedBy || []).reduce((s, u) => s + u.qty, 0);

  return html`
    <div class="card detail-hero">
      <div class="slot big"><img src="img/mat/${m.icon}.png" alt=""></div>
      <div>
        <h1>${L(m.name)}</h1>
        ${other && other !== L(m.name) ? html`<div class="dim small">${other}</div>` : ''}
      </div>
      <div class="sub">${t('mcat_' + m.cat)}</div>
      ${verdictBlock(id)}
    </div>

    ${need ? html`<div class="card pad glow" style="margin-top:12px">
      <div class="row">
        <div style="flex:1">
          <div class="small muted">${t('tracked_items')}</div>
          <div class="qty ${have >= need.qty ? 'ok' : ''}">${have >= need.qty ? t('all_done') : t('left_n', { n: need.qty - have })}</div>
          <div class="dim small">${t('need_n', { n: need.qty })}</div>
        </div>
        <div style="text-align:right">
          <div class="small muted" style="margin-bottom:4px">${t('have')}</div>
          <div class="stepper">
            <button data-act="haveDec" data-id="${id}">−</button>
            <input type="number" inputmode="numeric" min="0" value="${have}" data-have="${id}">
            <button data-act="haveInc" data-id="${id}">+</button>
          </div>
        </div>
      </div>
    </div>` : ''}

    <div class="section-title">${t('where_to_find')}</div>
    <div class="card pad"><p style="margin:0">${L(m.where)}</p></div>

    <div class="section-title">${t('used_by')}</div>
    ${byPiece.size ? html`<div class="card">
      ${[...byPiece.entries()].map(([pid, uses]) => {
        const p = DB.pieces[pid];
        return html`<a class="list-row" href="#/piece/${pid}">
          <div class="slot" style="--s:46px"><img src="img/armor/${p.icon}.png" alt=""></div>
          <div class="txt"><div class="t1">${L(p.name)}</div><div class="t2">${uses.map((u) => `★${u.tier} ×${u.qty}`).join(' · ')}</div></div>
          ${icon('chev', 'chev')}
        </a>`;
      })}
      <div class="list-row"><div class="txt dim small">${t('total_all_armor')}</div><div class="qty">×${totalAll}</div></div>
    </div>` : html`<div class="card pad muted">${t('not_used')}</div>`}
  `;
}

export function mount(root) {
  const inp = root.querySelector('input[data-have]');
  if (inp && !inp._bound) {
    inp._bound = true;
    inp.addEventListener('change', () => {
      const v = Math.max(0, Math.min(9999, parseInt(inp.value, 10) || 0));
      if (v) state.have[inp.dataset.have] = v; else delete state.have[inp.dataset.have];
      save();
    });
    inp.addEventListener('focus', () => inp.select());
  }
}
