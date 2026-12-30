// Small UI helpers: safe HTML templating, SVG icons, toasts, formatting.

class Raw {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
export const raw = (s) => new Raw(String(s));

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

function renderVal(v) {
  if (v == null || v === false || v === true) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(renderVal).join('');
  return esc(v);
}

/** Tagged template: interpolations are escaped unless wrapped with raw() or produced by html``. */
export function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) out += renderVal(vals[i]) + strings[i + 1];
  return new Raw(out);
}

// ---------------------------------------------------------------- icons
// Simple original line icons (24x24, stroke = currentColor).
const P = {
  armor: '<path d="M8 3h8l1 3 3 1-1.5 6H17v8H7v-8H5.5L4 7l3-1z"/><path d="M9.5 3.2c.6 1.4 1.4 2.1 2.5 2.1s1.9-.7 2.5-2.1"/>',
  map: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
  bag: '<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chev: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M4.5 12.5l4.5 4.5L19.5 6.5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.7A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.1 3.9M6.6 6.7C4 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  bookmark: '<path d="M6.5 3.5h11v17L12 16l-5.5 4.5z"/>',
  bookmarkOn: '<path d="M6.5 3.5h11v17L12 16l-5.5 4.5z" fill="currentColor"/>',
  pin: '<path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 5.5v-.5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h.5"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.8z"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  coin: '<ellipse cx="12" cy="12" rx="5.5" ry="8.5"/><path d="M12 6.5v11"/>',
  chest: '<rect x="3.5" y="9" width="17" height="10.5" rx="1.5"/><path d="M3.5 9a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4M3.5 13h17"/><rect x="10.3" y="11.5" width="3.4" height="3.6" rx=".8"/>',
  shop: '<path d="M4 9.5L5.5 4h13L20 9.5"/><path d="M4 9.5c0 1.5 1.2 2.5 2.7 2.5S9.3 11 9.3 9.5c0 1.5 1.2 2.5 2.7 2.5s2.7-1 2.7-2.5c0 1.5 1.1 2.5 2.6 2.5S20 11 20 9.5"/><path d="M5.5 12v8h13v-8M10 20v-4.5h4V20"/>',
  quest: '<path d="M6.5 3.5h11v17h-11z"/><path d="M9.5 8h5M9.5 11.5h5M9.5 15h3"/>',
  amiibo: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12a3.5 3.5 0 0 1 7 0M6 12a6 6 0 0 1 12 0"/>',
  shrine: '<path d="M12 3l8 6v11.5H4V9z"/><path d="M9 20.5v-6a3 3 0 0 1 6 0v6"/>',
  fairy: '<path d="M12 6.5a2 2 0 1 0 0-.01"/><path d="M12 9v7M9.5 21l2.5-5 2.5 5"/><path d="M11.5 11C9 7 4.5 6.5 4 9.5S8 14 11.5 12.5M12.5 11c2.5-4 7-4.5 7.5-1.5S16 14 12.5 12.5"/>',
  layers: '<path d="M12 3.5l8.5 4.5L12 12.5 3.5 8z"/><path d="M3.5 12L12 16.5 20.5 12M3.5 16L12 20.5 20.5 16"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.6 3.8 5.4 3.8 8.5s-1.2 5.9-3.8 8.5c-2.6-2.6-3.8-5.4-3.8-8.5S9.4 6.1 12 3.5z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
  upload: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19.5h14"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  expand: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  shrink: '<path d="M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5"/>',
  tower: '<path d="M9 21l1.2-12h3.6L15 21"/><path d="M8 9h8l-1-3H9z"/><path d="M12 6V3M10.7 13.5h2.6M10.4 17h3.2"/>',
  stable: '<path d="M6.5 20.5V11a5.5 5.5 0 0 1 11 0v9.5"/><path d="M4.5 20.5h4M15.5 20.5h4M6.5 14h2M15.5 14h2M6.5 17.5h2M15.5 17.5h2"/>',
  house: '<path d="M2.5 12.5L8 8l5.5 4.5M4 11.5v8.5h8v-8.5"/><path d="M12 9.5L16.5 6l5 4M19.5 8.5V20H12M7 20v-3.5h2V20"/>',
  leaf: '<path d="M5 19c0-8 5-13.5 14-14 0 9-5.5 14-14 14z"/><path d="M5 19l8-8"/>',
  flask: '<path d="M9.5 3.5h5M10.5 3.5v5.5L5 18.5a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L13.5 9V3.5"/><path d="M7.5 14.5h9"/>',
  more: '<circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  list: '<rect x="4" y="4.5" width="16" height="4.5" rx="1.5"/><rect x="4" y="9.75" width="16" height="4.5" rx="1.5"/><rect x="4" y="15" width="16" height="4.5" rx="1.5"/>',
  pencil: '<path d="M4.5 19.5l1-4.3L15.7 5a2.1 2.1 0 0 1 3 3L8.5 18.4z"/><path d="M13.6 7.1l3 3"/>',
  target: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  filter: '<path d="M4 5.5h16l-6.2 7.3V19l-3.6 1.5v-7.7z"/>',
  mask: '<path d="M4 6c3 1.5 13 1.5 16 0 0 7-3 12.5-8 12.5S4 13 4 6z"/><path d="M8 10.5c1 .9 2 .9 3 0M13 10.5c1 .9 2 .9 3 0"/>',
  sword: '<path d="M14.5 4.5H19.5V9.5L9 20l-1.5-1.5-2 2-2-2 2-2L4 15z"/><path d="M6 13l5 5"/>',
  bolt: '<path d="M13 3L5.5 13.5H11L10 21l8-11h-5.5z"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5L12 6.5l2.5-2M9.5 19.5L12 17.5l2.5 2"/>',
  flame: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.9 3.4-5.8 4.5-10.3 2.5 1.8 3.7 4 3.5 6.6 1-.6 1.7-1.6 2-2.9 1.9 1.7 3 3.9 3 6.6C18.5 18.4 15.9 21 12 21z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  wave: '<path d="M3 9c2.3 0 2.3-2 4.5-2S9.8 9 12 9s2.3-2 4.5-2S18.8 9 21 9M3 14c2.3 0 2.3-2 4.5-2s2.3 2 4.5 2 2.3-2 4.5-2 2.3 2 4.5 2M3 19c2.3 0 2.3-2 4.5-2s2.3 2 4.5 2 2.3-2 4.5-2 2.3 2 4.5 2"/>',
  climb: '<path d="M5 20l4-6 3 2 3-6 4 0"/><circle cx="16" cy="5.5" r="2"/><path d="M8 4l2 3"/>',
  moon: '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>',
  skull: '<path d="M12 3.5c-4.4 0-7.5 3-7.5 7 0 2.5 1.2 4.2 3 5.2V19h9v-3.3c1.8-1 3-2.7 3-5.2 0-4-3.1-7-7.5-7z"/><circle cx="9" cy="11" r="1.7"/><circle cx="15" cy="11" r="1.7"/><path d="M10.5 19v-2M13.5 19v-2"/>',
  gear2: '<circle cx="12" cy="12" r="4"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M6 18l2.1-2.1M15.9 8.1L18 6"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z"/>',
  feather: '<path d="M20 4c-8 0-13 5-13 13v3"/><path d="M7 17c6 0 11-4 13-13M10 14h5"/>',
  dash: '<path d="M4 8h9M2.5 12h12M4 16h9"/><path d="M15.5 6.5L21 12l-5.5 5.5"/>',
};

export function icon(name, cls = '') {
  const body = P[name] || P.info;
  return raw(`<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`);
}

// ---------------------------------------------------------------- full screen
// Hides the browser's bars, where it allows it (like jazz's "Plein écran").
// Useless in the installed app, which has none.
const fsRoot = document.documentElement;
export const fsActive = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
// In full screen the page reports display-mode: fullscreen, so only the
// installed app's "standalone" counts, and full screen can always be left.
export const fsPossible = () => fsActive() || (!!(document.fullscreenEnabled || document.webkitFullscreenEnabled)
  && !matchMedia('(display-mode: standalone)').matches);
export function toggleFullscreen() {
  const p = fsActive()
    ? (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen())
    : (fsRoot.requestFullscreen ? fsRoot.requestFullscreen({ navigationUI: 'hide' }) : fsRoot.webkitRequestFullscreen());
  return Promise.resolve(p).catch(() => {});
}

// ---------------------------------------------------------------- misc
export function stars(n, max = 4) {
  let s = '';
  for (let i = 1; i <= max; i++) s += i <= n ? '★' : '<span class="off">★</span>';
  return raw(`<span class="stars" aria-label="${n}/${max}">${s}</span>`);
}

let toastTimer = 0;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

export function haptic(ms = 12) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ }
}

export const fmt = (n) => new Intl.NumberFormat().format(n);

export function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } finally { ta.remove(); }
  return Promise.resolve();
}

export function norm(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
