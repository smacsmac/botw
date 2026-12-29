#!/usr/bin/env python3
"""Fetch where the game puts the sources of the upgrade materials into
tools/cache/material_spawns.json, so build_data.py can say which regions
have each material (and which only a few regions have).

Two kinds of sources, both from objmap.zeldamods.org's game data
(Switch 1.6.0 + DLC):
  placements  objects placed by hand on the map: plants, mushrooms, fruit,
              insects, fish, ore deposits, beehives, monsters
              (radar.zeldamods.org, the server behind objmap); only the actor
              name and X/Z are kept. Guardian Scouts inside shrines are
              counted per shrine.
  areas       what the game spawns by itself in each of its 94 "field map
              areas" (Ecosystem/AreaData: insects, fish, plants, monsters...,
              each with a density), and how much of each area lies in each of
              the 16 tower regions (tools/cache/zd_regions.json).

The output is committed, so build_data.py never needs the network.
Run: python3 -I tools/fetch_material_spawns.py
"""
import json, os, re, sys, time, urllib.parse, urllib.request
from shapely.geometry import Polygon, shape
from shapely.ops import unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'cache', 'material_spawns.json')
REGIONS = os.path.join(HERE, 'cache', 'zd_regions.json')
RADAR = 'https://radar.zeldamods.org/objs/{}/'
GAME_FILES = 'https://objmap.zeldamods.org/game_files/'
UA = {'User-Agent': 'botw-armor-companion-data/1.0'}

# actor families placed on the overworld (prefix searches)
FIELD = ['Enemy_Bokoblin', 'Enemy_Moriblin', 'Enemy_Lizalfos', 'Enemy_Keese', 'Enemy_Chuchu',
         'Enemy_Octarock', 'Enemy_Lynel', 'Enemy_Giant', 'Enemy_Sandworm', 'Enemy_Guardian',
         'Item_Plant', 'Item_Mushroom', 'Item_Fruit', 'Animal_Insect', 'Animal_Fish',
         'BeeHome', 'Obj_Mineral_']
# inside the shrines (one small map each): the Guardian Scouts
DUNGEON = ['Enemy_Guardian_Mini']
# the lists of an area that spawn something a material comes from
AREA_LISTS = ['Enemy', 'Insect', 'Fish', 'Fruit', 'Mushroom', 'Plant', 'Mineral',
              'AutoPlacementMaterial', 'AutoCliffMaterial', 'RainBonusMaterial']


def fetch(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=180) as r:
                return json.load(r)
        except Exception as e:  # network hiccup: retry with backoff
            if attempt == 3:
                raise
            print('  retry', url, e, file=sys.stderr)
            time.sleep(2 ** attempt * 2)


def radar(map_type, prefix):
    q = urllib.parse.urlencode({'q': f'actor:^"{prefix}"', 'withMapNames': 'false', 'limit': '-1'})
    return fetch(RADAR.format(map_type) + '?' + q)


def slug(s):
    s = s.lower().replace('\u2019', '').replace("'", '')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def placements():
    field, shrines = {}, {}
    for prefix in FIELD:
        objs = radar('MainField', prefix)
        for o in objs:
            name, pos = o.get('name'), o.get('pos')
            if isinstance(name, str) and name.startswith(prefix) and pos:
                field.setdefault(name, []).append([round(pos[0]), round(pos[2])])
        print(f'{prefix}: {len(objs)}')
    for prefix in DUNGEON:
        objs = radar('CDungeon', prefix)
        for o in objs:
            name, shrine = o.get('name'), o.get('map_name')
            if isinstance(name, str) and name.startswith(prefix) and isinstance(shrine, str):
                d = shrines.setdefault(shrine, {})
                d[name] = d.get(name, 0) + 1
        print(f'{prefix} (shrines): {len(objs)}')
    for v in field.values():
        v.sort()
    return dict(sorted(field.items())), dict(sorted(shrines.items()))


def areas():
    data = fetch(GAME_FILES + 'area_data.json')
    shapes = fetch(GAME_FILES + 'ecosystem/FieldMapArea.json')
    regions = {slug(label): unary_union([Polygon(p) for p in parts]).buffer(0)
               for label, parts in json.load(open(REGIONS)).items()}
    out = {}
    for a in data:
        num = a.get('AreaNumber')
        geo = shapes.get(str(num))
        if num is None or not geo:
            continue
        poly = unary_union([shape(g).buffer(0) for g in geo]).buffer(0)
        if poly.is_empty:
            continue
        share = {rid: round(poly.intersection(r).area / poly.area, 4) for rid, r in regions.items()}
        spawns = {}
        for key in AREA_LISTS:
            for e in a.get(key) or []:
                if isinstance(e, dict) and isinstance(e.get('name'), str) and isinstance(e.get('num'), (int, float)) and e['num'] > 0:
                    spawns[e['name']] = spawns.get(e['name'], 0) + e['num']
        out[str(num)] = {'name': a.get('Area'), 'km2': round(poly.area / 1e6, 3),
                         'regions': {k: v for k, v in sorted(share.items()) if v >= 0.001},
                         'spawns': dict(sorted(spawns.items()))}
        print(f'area {num} {a.get("Area")}: {len(spawns)} spawns, {round(poly.area / 1e6, 1)} km²')
    return dict(sorted(out.items(), key=lambda kv: int(kv[0])))


def main():
    field, shrines = placements()
    data = {'source': 'objmap.zeldamods.org game data (radar placements, Ecosystem AreaData, FieldMapArea)',
            'placements': field, 'shrines': shrines, 'areas': areas()}
    with open(OUT, 'w') as f:
        json.dump(data, f, separators=(',', ':'), sort_keys=True)
    print('->', OUT, sum(len(v) for v in field.values()), 'placements,', len(data['areas']), 'areas')


if __name__ == '__main__':
    main()
