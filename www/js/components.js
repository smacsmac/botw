// Reusable view fragments.
import { html, icon, stars } from './ui.js';
import { t, L } from './i18n.js';
import { DB, piecesOf, setProgress, isFound, isTracked, levelOf, material, effectsOf } from './data.js';
import { state } from './state.js';

export const armorImg = (p, cls = '') => html`<img class="${cls}" src="img/armor/${p.icon}.png" alt="" loading="lazy" decoding="async">`;
export const matImg = (m) => html`<img src="img/mat/${m.icon}.png" alt="" loading="lazy" decoding="async">`;

export function slot(p, size = 64, extra = '') {
  const found = isFound(p);
  return html`<div class="slot ${found ? 'found' : ''} ${extra}" style="--s:${size}px">${armorImg(p)}${found ? html`<span class="check">${icon('check')}</span>` : ''}</div>`;
}

export function setArt(set) {
  const ps = piecesOf(set);
  const shown = ps.slice(0, 7);
  return html`<div class="set-art n${shown.length}">${shown.map((p) => armorImg(p))}</div>`;
}

export function effectInfo(key) {
  if (!key) return null;
  return DB.effects?.[key] || { name: { en: key, fr: key }, icon: 'sparkle' };
}

export function effectChip(key, bonus = false) {
  const e = effectInfo(key);
  if (!e) return '';
  return html`<span class="eff-chip ${bonus ? 'bonus' : ''} ${e.cls || ''}">${icon(bonus ? 'star' : (e.icon || 'sparkle'))}${L(e.name)}</span>`;
}

/** The one effect shared by the set's pieces (e.g. Stealth Up), or null when they differ. */
export function setEffectKey(set) {
  const keys = [...new Set(piecesOf(set).flatMap(effectsOf))];
  return keys.length === 1 ? keys[0] : null;
}

export function effectChips(p) {
  const keys = effectsOf(p);
  return keys.length ? keys.map((k) => effectChip(k)) : html`<span class="eff-chip" style="opacity:.7">${t('no_effect')}</span>`;
}

export function bonusHint(set) {
  return t(set.bonusLevel ? 'set_bonus_hint' : 'set_bonus_hint_0');
}

export function catBadges(set) {
  return html`${set.cat === 'dlc' ? html`<span class="badge dlc">DLC</span>` : ''}${set.cat === 'amiibo' ? html`<span class="badge amiibo">amiibo</span>` : ''}`;
}

export function setCard(set) {
  const prog = setProgress(set);
  const ps = piecesOf(set);
  const tracked = ps.some(isTracked);
  const hidden = !!state.hiddenSets[set.id];
  const eff = setEffectKey(set);
  const effLabel = eff ? L(effectInfo(eff).name) : (set.bonus ? L(effectInfo(set.bonus).name) : t(ps.length === 1 ? 'n_piece' : 'n_pieces', { n: ps.length }));
  const pct = Math.round((prog.found / prog.total) * 100);
  return html`<div class="set-cell">
    <a class="card set-card ${prog.complete ? 'complete' : ''} ${hidden ? 'is-hidden' : ''}" href="#/set/${set.id}">
      ${setArt(set)}
      <div class="badges">${catBadges(set)}${tracked ? html`<span class="badge track">${t('tracked')}</span>` : ''}</div>
      <div class="set-body">
        <div class="set-name">${L(set.name)}</div>
        <div class="set-meta"><span class="eff">${effLabel}</span></div>
        <div class="set-foot">
          <div class="progress ${prog.complete ? 'done' : ''}"><i style="width:${pct}%"></i></div>
          <span class="count">${prog.found}/${prog.total}</span>
        </div>
      </div>
    </a>
  </div>`;
}

/** One set on one line (the list view of the Sets tab). */
export function setRow(set) {
  const prog = setProgress(set);
  const ps = piecesOf(set);
  const tracked = ps.some(isTracked);
  const hidden = !!state.hiddenSets[set.id];
  const eff = setEffectKey(set);
  const effLabel = eff ? L(effectInfo(eff).name) : (set.bonus ? L(effectInfo(set.bonus).name) : t(ps.length === 1 ? 'n_piece' : 'n_pieces', { n: ps.length }));
  const pct = Math.round((prog.found / prog.total) * 100);
  return html`<div class="card set-row ${prog.complete ? 'complete' : ''} ${hidden ? 'is-hidden' : ''}">
    <a class="set-row-main" href="#/set/${set.id}">
      <div class="set-name">${L(set.name)}</div>
      <div class="set-meta">${catBadges(set)}${tracked ? html`<span class="badge track">${t('tracked')}</span>` : ''}<span class="eff">${effLabel}</span></div>
      <div class="set-foot">
        <div class="progress ${prog.complete ? 'done' : ''}"><i style="width:${pct}%"></i></div>
        <span class="count">${prog.found}/${prog.total}</span>
      </div>
    </a>
    <div class="set-row-pieces">${ps.map((p) => quickSlot(p))}</div>
  </div>`;
}

/** A piece of the list view: tap it to mark it found or set its level, without leaving the list. */
function quickSlot(p) {
  const lvl = levelOf(p);
  return html`<button class="quick-slot" data-act="quickPiece" data-id="${p.id}" aria-haspopup="dialog" aria-label="${L(p.name)}${lvl ? ` ★${lvl}` : ''}">${slot(p, 42)}${lvl ? html`<span class="lv">${lvl}★</span>` : ''}</button>`;
}

/** The small box a quick slot opens: found, level, and the way to the piece's page. */
export function quickPieceBox(p) {
  const found = isFound(p);
  return html`<div class="qp-head">
      ${slot(p, 46)}
      <div class="qp-txt"><b>${L(p.name)}</b><span class="small muted">${L(DB.setById[p.set].name)} · ${slotLabel(p)}</span></div>
      <a class="mini-btn" href="#/piece/${p.id}" aria-label="${t('open_piece')}" title="${t('open_piece')}">${icon('chev')}</a>
    </div>
    <button class="btn block ${found ? 'green' : 'ghost'}" data-act="toggleFound" data-id="${p.id}" aria-pressed="${found}">${icon('check')}${found ? t('found') : t('mark_found')}</button>
    ${(p.up || []).length ? html`<div class="small muted qp-lbl">${t('my_level')}</div>
    <div class="level-picker">
      <button class="zero ${levelOf(p) === 0 ? 'on' : ''}" data-act="setLevel" data-id="${p.id}" data-level="0">${t('level_zero')}</button>
      ${p.up.map((_, i) => html`<button class="${levelOf(p) >= i + 1 ? 'on' : ''}" data-act="setLevel" data-id="${p.id}" data-level="${i + 1}" aria-label="★${i + 1}">★</button>`)}
    </div>` : ''}`;
}

export function slotLabel(p) { return t('slot_' + p.slot); }

export function defRange(p) {
  const d = p.def || [];
  if (!d.length) return '';
  return d.length > 1 ? `${d[0]} → ${d[d.length - 1]}` : String(d[0]);
}

/**
 * The piece's upgrade level as stars to tap: ★3 sets level 3; tapping the
 * star of the current level takes it down one (★1 again: not upgraded).
 */
export function levelStars(p) {
  const up = p.up || [];
  if (!up.length) return '';
  const lvl = levelOf(p);
  return html`<div class="lvl-stars" role="group" aria-label="${t('my_level')}">${up.map((_, i) => html`<button class="${lvl >= i + 1 ? 'on' : ''}" data-act="setLevel" data-id="${p.id}" data-level="${lvl === i + 1 ? i : i + 1}" aria-label="★${i + 1}" aria-pressed="${lvl >= i + 1}">★</button>`)}</div>`;
}

export function pieceRow(p, { showSet = false } = {}) {
  const found = isFound(p);
  const sub = [slotLabel(p)];
  if (p.def && p.def.length) sub.push(html`<span class="def">${icon('shield')}${defRange(p)}</span>`);
  if (showSet) sub.push(L(DB.setById[p.set].name));
  return html`<div class="piece-row">
    <a href="#/piece/${p.id}" class="pr-slot">${slot(p, 58)}</a>
    <div class="txt">
      <a href="#/piece/${p.id}" class="pr-name">
        <div class="name">${L(p.name)}</div>
        <div class="sub">${sub.map((s, i) => html`${i ? ' · ' : ''}${s}`)}</div>
      </a>
      ${levelStars(p)}
    </div>
    <button class="check-btn ${found ? 'on' : ''}" data-act="toggleFound" data-id="${p.id}" aria-pressed="${found}" aria-label="${found ? t('found') : t('mark_found')}">${icon('check')}</button>
  </div>`;
}

export function matPill(mid, qty) {
  const m = material(mid);
  if (!m) return html`<span class="mat-pill"><b>×${qty}</b> ${mid}</span>`;
  return html`<a class="mat-pill" href="#/material/${mid}"><span class="slot">${matImg(m)}</span><span><b>×${qty}</b> ${L(m.name)}</span></a>`;
}

export function matPills(entries) {
  return html`<div class="mats">${entries.map(([mid, qty]) => matPill(mid, qty))}</div>`;
}

export function emptyState(title, text, actionHtml = '') {
  return html`<div class="card empty"><div class="glyph"></div><h2>${title}</h2><p>${text}</p>${actionHtml}</div>`;
}
