// Leaflet loading + the BotW world coordinate system.
// World coordinates: X (west -6000 .. east 6000), Z (north -5000 .. south 5000), Y = height.
// Leaflet LatLng = [Z, X]. Tiles: 750 px; zoom 0 covers 12000 units (incl. padding), zoom 4 = 1 px/unit.

let loading = null;

export function loadLeaflet() {
  if (window.L && window.L.map) return Promise.resolve(window.L);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'vendor/leaflet/leaflet.css';
      document.head.appendChild(css);
      const s = document.createElement('script');
      s.src = 'vendor/leaflet/leaflet.js';
      s.onload = () => resolve(window.L);
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return loading;
}

export const ll = (pos) => [pos[2], pos[0]];
// How far the map may be dragged: the world (X ±6000, Z ±5000) and a margin
// the same on every side. A phone's bottom sheet needs more room in the south
// (views/map.js adds it while the sheet is open).
export const MAX_BOUNDS = [[-5600, -6600], [5600, 6600]];
export const SHEET_SOUTH = 8200;

export function createMap(el, Lf, opts = {}) {
  const crs = Lf.extend({}, Lf.CRS.Simple, { transformation: new Lf.Transformation(1 / 16, 375, 1 / 16, 375) });
  const map = Lf.map(el, {
    crs,
    minZoom: opts.minZoom ?? -1,
    maxZoom: 6,
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    attributionControl: opts.attribution ?? true,
    zoomControl: opts.zoomControl ?? true,
    maxBounds: MAX_BOUNDS,
    maxBoundsViscosity: 0.7,
    ...opts.leaflet,
  });
  Lf.tileLayer('tiles/{z}/{x}_{y}.jpg', {
    tileSize: 750,
    minZoom: -2,
    maxZoom: 6,
    minNativeZoom: 0,
    maxNativeZoom: 4,
    noWrap: true,
    bounds: [[-6000, -6000], [6000, 6000]],
    attribution: 'Map tiles © Nintendo, via <a href="https://www.zeldadungeon.net/breath-of-the-wild-interactive-map">Zelda Dungeon</a>',
  }).addTo(map);
  return map;
}

export function fmtCoord(n) {
  return n == null ? '—' : (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });
}
