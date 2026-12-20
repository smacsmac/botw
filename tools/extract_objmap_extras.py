#!/usr/bin/env python3
"""Extract the map "extras" (shrines, towers, stables, villages, shops, labs,
Korok seeds) from the objmap game data into tools/cache/objmap_extras.json.

Input: a folder holding objmap's static.json, Dungeon.json and
LocationMarker.json (from github.com/zeldamods/objmap, src/data/botw and the
message files). Pass it as the first argument or set OBJMAP_DIR.

The output is committed, so build_data.py never needs the objmap checkout.
Run: python3 -I tools/extract_objmap_extras.py /path/to/objmap-data
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'cache', 'objmap_extras.json')


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('OBJMAP_DIR')
    if not src:
        sys.exit('usage: extract_objmap_extras.py OBJMAP_DIR')
    load = lambda n: json.load(open(os.path.join(src, n), encoding='utf-8'))
    markers = load('static.json')['markers']
    dungeon = load('Dungeon.json')
    loc = load('LocationMarker.json')

    def pos(m, y=True):
        t = m['Translate']
        return [round(t['X']), round(t['Y']) if y else None, round(t['Z'])]

    out = {'shrines': [], 'towers': [], 'places': [], 'shops': [], 'labs': [], 'koroks': []}
    for m in markers['Dungeon']:
        mid = m['MessageID']
        out['shrines'].append({'id': mid, 'name': dungeon[mid], 'monk': dungeon.get(mid + '_master'),
                               'trial': dungeon.get(mid + '_sub'), 'pos': pos(m)})
    for m in markers['Tower']:
        out['towers'].append({'id': m['MessageID'], 'pos': pos(m)})
    for m in markers['Place']:
        if m['Icon'] in ('Hatago', 'Village', 'Castle'):
            out['places'].append({'id': m['MessageID'], 'kind': m['Icon'], 'name': loc.get(m['MessageID']), 'pos': pos(m)})
    for m in markers['Labo']:
        out['labs'].append({'id': m['MessageID'], 'name': loc.get(m['MessageID']), 'pos': pos(m)})
    for m in markers['Shop']:
        town = m['SaveFlag'].replace('Location_', '')
        for suffix in ('ShopBougu', 'ShopJewel', 'ShopYadoya', 'ShopYorozu'):
            town = town.replace(suffix, '')
        # shop heights in the marker file are unreliable: keep X/Z only
        out['shops'].append({'kind': m['Icon'], 'town': town, 'pos': pos(m, y=False)})
    for m in markers['Korok']:
        out['koroks'].append({'id': m['id'], 'pos': pos(m)})
    for k in out:
        out[k].sort(key=lambda e: (e.get('id') or e.get('town'), e['pos'][0], e['pos'][2]))
    with open(OUT, 'w', encoding='utf-8') as f:  # one entry per line: readable diffs
        f.write('{\n' + ',\n'.join(
            json.dumps(k) + ':[\n' + ',\n'.join(json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in v) + '\n]'
            for k, v in out.items()) + '\n}\n')
    print('wrote', OUT, {k: len(v) for k, v in out.items()})


if __name__ == '__main__':
    main()
