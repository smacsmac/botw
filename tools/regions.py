"""Approximate BotW tower regions from labelled Korok seed positions.

Korok seeds in the Zelda Dungeon map data are grouped by Sheikah Tower region.
A Voronoi diagram of those ~900 labelled points, merged per region and
smoothed, gives a good approximation of the in-game tower regions.

Game coordinates: X (west -6000 .. east 6000), Z (north -5000 .. south 5000).
Zelda Dungeon marker coords are [lat, lng] with lat = -2*Z and lng = 2*X.
"""
import json, sys
import numpy as np
from scipy.spatial import Voronoi
from shapely.geometry import Polygon, MultiPolygon, box, Point
from shapely.ops import unary_union
from shapely.ops import polylabel

import os
SOURCES = os.environ.get('BOTW_SOURCES', os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'sources'))
ZD = os.path.join(os.environ.get('ZD_MAPS', os.path.join(SOURCES, 'zeldadungeon-maps')), 'public', 'botw', 'markers') + os.sep
BOUNDS = box(-6000, -5000, 6000, 5000)

def zd_to_game(c):
    return (c[1] / 2.0, -c[0] / 2.0)

def load_seeds():
    pts, labels = [], []
    for cat in json.load(open(ZD + 'seeds.json')):
        for layer in cat['layers']:
            for m in layer['markers']:
                c = m['coords']
                c = c[0] if isinstance(c[0], list) else c
                pts.append(zd_to_game(c))
                labels.append(cat['name'])
    return np.array(pts), labels

def voronoi_cells(points):
    # mirror points far outside to bound all cells
    far = [(-60000, -60000), (60000, -60000), (60000, 60000), (-60000, 60000)]
    vor = Voronoi(np.vstack([points, far]))
    cells = []
    for i in range(len(points)):
        reg = vor.regions[vor.point_region[i]]
        if -1 in reg or not reg:
            cells.append(None); continue
        cells.append(Polygon([vor.vertices[v] for v in reg]).intersection(BOUNDS))
    return cells

def build():
    pts, labels = load_seeds()
    cells = voronoi_cells(pts)
    by_region = {}
    for cell, lab in zip(cells, labels):
        if cell is not None and not cell.is_empty:
            by_region.setdefault(lab, []).append(cell)
    regions = {}
    for lab, polys in by_region.items():
        geom = unary_union(polys)
        geom = geom.buffer(60, join_style=1).buffer(-120, join_style=1).buffer(60, join_style=1)
        if isinstance(geom, MultiPolygon):
            parts = sorted(geom.geoms, key=lambda g: g.area, reverse=True)
            # keep the main body and sizeable islands only
            parts = [p for p in parts if p.area > 0.02 * parts[0].area]
        else:
            parts = [geom]
        parts = [Polygon(p.exterior).simplify(25, preserve_topology=True) for p in parts]
        regions[lab] = parts
    return regions, pts, labels

if __name__ == '__main__':
    regions, pts, labels = build()
    for k, v in sorted(regions.items()):
        print(k, len(v), [len(p.exterior.coords) for p in v], round(sum(p.area for p in v) / 1e6, 2), 'Mu²')
