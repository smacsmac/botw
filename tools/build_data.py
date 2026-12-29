#!/usr/bin/env python3
"""Assemble www/data/data.json from the cached sources + tools/data_src.py.

Inputs (tools/cache, fetched once and committed so builds are reproducible):
  zw_armor.json, zw_armorlevels.json      Zelda Wiki Cargo tables (CC BY-SA)
  zw_nomenclature_fr.json                 Zelda Wiki official French names (BotW)
  zw_nomenclature_totk_loc_fr.json        idem, TotK locations (same world map)
  objmap_names.json, objmap_towers.json   game actor names + tower positions (objmap.zeldamods.org)
  objmap_extras.json                      shrines, stables, shops, Korok seeds... (extract_objmap_extras.py)
  material_spawns.json                    where the game puts each material's sources (fetch_material_spawns.py)
Region polygons are derived from the Zelda Dungeon map's Korok seed markers (regions.py).

Run: python3 tools/build_data.py
"""
import hashlib, json, os, re, sys, datetime
from shapely.geometry import Point
from shapely.ops import polylabel

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import data_src as D  # noqa: E402
from regions import build as build_regions  # noqa: E402

ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, 'cache')
WWW = os.path.join(ROOT, 'www')
OUT = os.path.join(WWW, 'data', 'data.json')

def load(name):
    return json.load(open(os.path.join(CACHE, name), encoding='utf-8'))

def slug(s):
    s = s.lower().replace('\u2019', '').replace("'", '')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

warnings = []
def warn(*a):
    warnings.append(' '.join(str(x) for x in a))

# ---------------------------------------------------------------- french names
def french_index():
    fr = {}
    def add(rows, game):
        for r in rows:
            key = r['subject']
            rank = (0 if game == 'BotW' else 2) + (0 if r['lang'] == 'frF' else 1)
            if key not in fr or rank < fr[key][0]:
                fr[key] = (rank, r['translation'])
    add(load('zw_nomenclature_fr.json'), 'BotW')
    add(load('zw_nomenclature_totk_loc_fr.json'), 'TotK')
    return {k: v[1] for k, v in fr.items()}

FR = french_index()

def fr_name(en_wiki):
    if en_wiki in D.FR_NAME_FIX:
        return D.FR_NAME_FIX[en_wiki]
    v = FR.get(en_wiki)
    if not v:
        warn('no french name for', en_wiki)
        return D.EN_NAME_FIX.get(en_wiki, en_wiki)
    return re.sub(r'<[^>]+>', '', v).strip()

# ---------------------------------------------------------------- regions
REGION_CACHE = 'zd_regions.json'


def region_polygons():
    """{label: [Polygon]} computed from the Zelda Dungeon seeds when the checkout is
    available (and cached in tools/cache), otherwise read from the cache."""
    from shapely.geometry import Polygon
    try:
        polys, _, _ = build_regions()
    except FileNotFoundError:
        cached = load(REGION_CACHE)
        return {label: [Polygon(c) for c in parts] for label, parts in cached.items()}
    with open(os.path.join(CACHE, REGION_CACHE), 'w') as f:
        json.dump({label: [[[x, y] for x, y in p.exterior.coords] for p in parts]
                   for label, parts in sorted(polys.items())}, f, separators=(',', ':'))
    return {label: [Polygon(p.exterior.coords) for p in parts] for label, parts in polys.items()}


def regions_and_locator():
    polys = region_polygons()
    towers = {t['name']: t['pos'] for t in load('objmap_towers.json')}
    out, shapes = [], []
    for label in sorted(polys):
        parts = polys[label]
        main = max(parts, key=lambda p: p.area)
        lab = polylabel(main, tolerance=10)
        rid = slug(label)
        reg = {
            'id': rid,
            'name': {'en': D.REGION_EN.get(label, label), 'fr': D.REGION_FR[label]},
            'label': [round(lab.x), round(lab.y)],
            'polys': [[[round(x), round(y)] for x, y in p.exterior.coords] for p in parts],
        }
        t = towers.get(label + ' Tower')
        if t:
            reg['tower'] = t
        out.append(reg)
        for p in parts:
            shapes.append((rid, p))

    def locate(pos):
        pt = Point(pos[0], pos[2])
        for rid, p in shapes:
            if p.contains(pt):
                return rid
        return min(shapes, key=lambda s: s[1].distance(pt))[0]
    return out, locate

# ---------------------------------------------------------------- map extras
# French tower names: the two official ones in the nomenclature, otherwise
# "Tour" + the region's French name (descriptive, not necessarily official).
TOWER_FR = {
    'akkala': 'Tour d’Akkala', 'central': 'Tour du centre d’Hyrule', 'dueling-peaks': 'Tour des monts Géminés',
    'eldin': 'Tour d’Ordinn', 'faron': 'Tour de Firone', 'gerudo': 'Tour des hauteurs Gerudos',
    'great-plateau': 'Tour du Prélude', 'hateno': 'Tour d’Elimith', 'hebra': 'Tour d’Hébra', 'lake': 'Tour du lac Hylia',
    'lanayru': 'Tour de Lanelle', 'ridgeland': 'Tour des collines d’Hyrule', 'tabantha': 'Tour de Tabanta',
    'wasteland': 'Tour du désert Gerudo', 'woodland': 'Tour de la grande forêt d’Hyrule',
}
SHOP_KINDS = {  # objmap icon -> (key, EN, FR); armor shops are already on the armor layer
    'ShopYorozu': ('store', 'General store', 'Magasin'),
    'ShopYadoya': ('inn', 'Inn', 'Auberge'),
    'ShopJewel': ('jewel', 'Jewelry shop', 'Bijouterie'),
    'ShopColor': ('dye', 'Dye shop', 'Teinturerie'),
}
PLACE_FIX = {'Serenne Stable': 'Relais de Delass'}
VOWELS = 'AEIOUÂÉÈÊÎÔ'


def shrine_fr(en):
    full = FR.get(en)
    if full and full.startswith('Sanctuaire'):
        return full
    monk = en[:-len(' Shrine')]
    v = FR.get(monk)
    if not v:
        warn('no french monk name for', en)
        v = monk
    v = re.sub(r'<[^>]+>', '', v).strip()
    return ("Sanctuaire d'" if v[0].upper() in VOWELS else 'Sanctuaire de ') + v


def build_extras(regions, locate):
    src = load('objmap_extras.json')
    tower_region = {}
    for r in regions:
        if r.get('tower'):
            tower_region[tuple(r['tower'][::2])] = r
    towers_en = {tuple(t['pos'][::2]): t['name'] for t in load('objmap_towers.json')}
    places_en = {p['id']: p['name'] for p in src['places']}
    places_en['Oasis'] = 'Kara Kara Bazaar'   # a checkpoint in the marker file, not a village

    def item(id_, en, fr, pos, **kw):
        return {'id': id_, 'name': {'en': en, 'fr': fr}, 'pos': pos, 'region': locate(pos), **kw}

    shrines = []
    for e in src['shrines']:
        x = item(e['id'], e['name'], shrine_fr(e['name']), e['pos'])
        if e.get('trial'):
            x['trial'] = e['trial'].rstrip('+')
        if int(e['id'][7:]) >= 120:   # Dungeon120-135: The Champions' Ballad
            x['dlc'] = True
        shrines.append(x)

    towers = []
    for e in src['towers']:
        key = (e['pos'][0], e['pos'][2])
        near = min(towers_en, key=lambda k: abs(k[0] - key[0]) + abs(k[1] - key[1]))
        en = towers_en[near]
        reg = min(regions, key=lambda r: (abs(r['tower'][0] - key[0]) + abs(r['tower'][2] - key[1])) if r.get('tower') else 1e9)
        towers.append(item(e['id'], en, TOWER_FR[reg['id']], e['pos']))

    stables, villages = [], []
    for e in src['places']:
        if e['kind'] == 'Castle':
            continue
        fr = PLACE_FIX.get(e['name']) or fr_name(e['name'])
        (stables if e['kind'] == 'Hatago' else villages).append(item(e['id'], e['name'], fr, e['pos']))

    shops, seen = [], {}
    for e in src['shops']:
        if e['kind'] not in SHOP_KINDS:
            continue
        key, en, fr = SHOP_KINDS[e['kind']]
        town_en = places_en.get(e['town'], e['town'])
        town_fr = PLACE_FIX.get(town_en) or fr_name(town_en)
        n = seen[(e['town'], key)] = seen.get((e['town'], key), 0) + 1
        shops.append(item(f"{slug(e['town'])}-{key}-{n}", f'{en}, {town_en}', f'{fr}, {town_fr}', e['pos'], kind=key))

    labs = [item(e['id'], e['name'], fr_name(e['name']), e['pos']) for e in src['labs']]
    koroks = [[e['id'], *e['pos'], locate(e['pos'])] for e in src['koroks']]
    return {'shrine': shrines, 'tower': towers, 'stable': stables, 'village': villages,
            'shop': shops, 'lab': labs, 'korok': koroks}


# ---------------------------------------------------------------- where materials are
# An area's own spawns weigh density x km² of the area in the region: about the
# scale of a count of placed objects, so the two simply add up.
MIN_SHARE = 0.01     # below 1 % of its sources, a region does not count as having it


def material_regions(materials, locate):
    """m['regions'] = {regionId: per-mille of the material's sources in it};
    m['anywhere'] = True for what is found anywhere (data_src.MAT_ANYWHERE)."""
    from collections import Counter
    sp = load('material_spawns.json')
    shrine_region = {e['id']: locate(e['pos']) for e in load('objmap_extras.json')['shrines']}
    placed, eco, cache = sp['placements'], {}, {}
    for a in sp['areas'].values():
        for actor, num in a['spawns'].items():
            for rid, share in a['regions'].items():
                eco.setdefault(actor, Counter())[rid] += num * a['km2'] * share

    def where_placed(actor):
        if actor not in cache:
            cache[actor] = Counter(locate([x, 0, z]) for x, z in placed.get(actor, []))
        return cache[actor]

    def norm(c):
        t = sum(c.values())
        return {k: v / t for k, v in c.items()} if t else {}

    names = {m['name']['en']: mid for mid, m in materials.items()}
    for en, mid in names.items():
        m = materials[mid]
        if en in D.MAT_ANYWHERE:
            m['anywhere'] = True
        if en in D.MAT_REGIONS_FIXED:
            share = norm(Counter(D.MAT_REGIONS_FIXED[en]))
        else:
            pats = D.MAT_SOURCES.get(en)
            if not pats:
                if en not in D.MAT_ANYWHERE:
                    warn('no source actors for material', en)
                continue
            fixed, spawned = Counter(), Counter()
            for pat in pats:
                if pat == 'scouts':   # Guardian Scouts in the shrines (not the tutorial ones)
                    for shrine, cnt in sp['shrines'].items():
                        n = sum(v for k, v in cnt.items() if re.match(r'Enemy_Guardian_Mini_(Junior|Middle|Senior)', k))
                        if n and shrine in shrine_region:
                            fixed[shrine_region[shrine]] += n
                    continue
                rx = re.compile(pat)
                for actor in placed:
                    if rx.match(actor):
                        fixed.update(where_placed(actor))
                for actor, c in eco.items():
                    if rx.match(actor):
                        spawned.update(c)
            share = norm(fixed + spawned)
            if not share:
                warn('no spawn found for material', en); continue
        share = {k: v for k, v in share.items() if v >= MIN_SHARE}
        t = sum(share.values())
        m['regions'] = {k: round(v / t * 1000) for k, v in sorted(share.items(), key=lambda kv: -kv[1])}


# ---------------------------------------------------------------- main build
def main():
    armor = {a['armor']: a for a in load('zw_armor.json')}
    levels = {}
    for r in load('zw_armorlevels.json'):
        levels.setdefault(r['armor'], {})[len(r['level'])] = r
    names = load('objmap_names.json')
    armor_icons = set(f[:-4] for f in os.listdir(os.path.join(WWW, 'img', 'armor')))
    mat_icons = set(f[:-4] for f in os.listdir(os.path.join(WWW, 'img', 'mat')))
    actor_by_name = {}
    for actor, n in names.items():
        actor_by_name.setdefault(n, []).append(actor)

    regions, locate = regions_and_locator()

    # places
    places = {}
    for pid, (en, fr, pos, kind, approx) in D.PLACES.items():
        places[pid] = {'name': {'en': en, 'fr': fr}, 'pos': pos, 'kind': kind, 'region': locate(pos)}
        if approx:
            places[pid]['approx'] = True

    materials = {}
    def mat_id(name):
        mid = slug(name)
        if mid not in materials:
            if name not in D.MAT_WHERE:
                warn('material without description:', name)
            cat, wen, wfr = D.MAT_WHERE.get(name, ('monster', '', ''))
            icon = D.MAT_ICON_FIX.get(name)
            if not icon:
                cands = [a for a in actor_by_name.get(name, []) if a in mat_icons]
                icon = cands[0] if cands else None
            if not icon or icon not in mat_icons:
                warn('no icon for material', name)
            materials[mid] = {'name': {'en': name, 'fr': fr_name(name)}, 'icon': icon, 'cat': cat,
                              'where': {'en': wen, 'fr': wfr}}
        return mid

    dlc_of = {}
    for k, lst in D.DLC.items():
        for n in lst:
            dlc_of[n] = k

    pieces, sets = {}, []
    slot_of = {'Head': 'head', 'Chest': 'body', 'Legs': 'legs'}
    seen = set()
    for sid, en, fr, cat, bonus, bonus_lvl, plist in D.SETS:
        ids = []
        for wname in plist:
            if wname in seen:
                warn('piece in two sets', wname)
            seen.add(wname)
            a = armor.get(wname)
            if not a:
                warn('unknown piece', wname); continue
            en_name = D.EN_NAME_FIX.get(wname, wname)
            pid = slug(en_name)
            lv = levels.get(wname, {})
            icon = [x for x in actor_by_name.get(en_name, []) if x in armor_icons]
            if not icon:
                warn('no icon for', wname)
            p = {
                'name': {'en': en_name, 'fr': fr_name(wname)},
                'set': sid,
                'slot': slot_of[a['bodyPart']],
                'icon': icon[0] if icon else '',
            }
            ups = [lv[i] for i in range(1, 5) if i in lv]
            p['def'] = [int(lv[0]['defense'])] + [int(r['defense']) for r in ups]
            if ups:
                tiers = []
                for r in ups:
                    tier = []
                    for part in r['materials'].split(','):
                        m = re.match(r'(\d+)\s+(.*)', part.strip())
                        tier.append([mat_id(m.group(2).strip()), int(m.group(1))])
                    tiers.append(tier)
                p['up'] = tiers
            if wname in D.EFFECT_OVERRIDES:
                eff = D.EFFECT_OVERRIDES[wname]
            else:
                eff = [D.EFFECT_FROM_WIKI[e.strip()] for e in a['effects'].split(',') if e.strip()]
            for e in eff:
                if e not in D.EFFECTS:
                    warn('unknown effect', e, 'for', wname)
            if eff:
                p['effects'] = eff
            desc = (lv.get(0) or {}).get('description')
            if desc:
                p['desc'] = {'en': desc}
            if lv.get(0, {}).get('sellable') == '1' and lv[0].get('sellPrice'):
                p['sell'] = int(lv[0]['sellPrice'])
            src = []
            for s in D.SRC.get(wname, []):
                s = json.loads(json.dumps(s))
                if s.get('place') and s['place'] not in places:
                    warn('unknown place', s['place'], 'for', wname)
                if 'mats' in s:
                    s['mats'] = [[mat_id(n), q] for n, q in s['mats']]
                src.append(s)
            if not src:
                warn('no source for', wname)
            p['src'] = src
            if wname in dlc_of:
                p['dlc'] = dlc_of[wname]
            if any(s['how'] == 'amiibo' for s in src):
                p['amiibo'] = True
            # primary location = first source with a place
            for s in src:
                if s.get('place'):
                    p['place'] = s['place']
                    break
            pieces[pid] = p
            ids.append(pid)
        st = {'id': sid, 'name': {'en': en, 'fr': fr}, 'cat': cat, 'pieces': ids}
        if bonus:
            st['bonus'] = bonus
            st['bonusLevel'] = 2 if bonus_lvl else 0
        if sid in D.SET_NOTES:
            nen, nfr = D.SET_NOTES[sid]
            st['note'] = {'en': nen, 'fr': nfr}
        sets.append(st)

    missing = set(armor) - seen
    if missing:
        warn('pieces not in any set:', sorted(missing))

    # material ordering: category order, then game actor order
    def mat_sort_key(item):
        mid, m = item
        return (m['icon'] or 'zzz', m['name']['en'])
    for i, (mid, m) in enumerate(sorted(materials.items(), key=mat_sort_key)):
        m['order'] = i
    material_regions(materials, locate)

    effects = {k: {'name': {'en': en, 'fr': fr}, 'icon': ic, **({'cls': cls} if cls else {})}
               for k, (en, fr, ic, cls) in D.EFFECTS.items()}
    fairies = [{'id': fid, 'name': {'en': en, 'fr': fr}, 'pos': pos, 'where': {'en': wen, 'fr': wfr}, 'region': locate(pos)}
               for fid, en, fr, pos, wen, wfr in D.FAIRIES]

    credits = [
        {'name': 'Nintendo', 'what': {'en': 'The Legend of Zelda: Breath of the Wild \u2014 game, names, icons and map art \u00a9 Nintendo. This is an unofficial, non-commercial fan app.',
                                      'fr': 'The Legend of Zelda: Breath of the Wild \u2014 jeu, noms, icônes et carte \u00a9 Nintendo. Application de fan non officielle et non commerciale.'}},
        {'name': 'Zelda Wiki', 'url': 'https://zeldawiki.wiki', 'what': {'en': 'Defense values, upgrade recipes, shop prices and official French names (CC BY-SA).', 'fr': 'Défense, recettes d\u2019amélioration, prix et noms français officiels (CC BY-SA).'}},
        {'name': 'Zelda Wiki (Fandom)', 'url': 'https://zelda.fandom.com', 'what': {'en': 'Cross-checking of locations, set bonuses and upgrades (CC BY-SA).', 'fr': 'Vérification des lieux, bonus de tenue et améliorations (CC BY-SA).'}},
        {'name': 'Zelda Dungeon', 'url': 'https://www.zeldadungeon.net', 'what': {'en': 'Map tiles and treasure markers of the interactive map.', 'fr': 'Tuiles et marqueurs de trésors de la carte interactive.'}},
        {'name': 'Zelda Mods \u2014 Object Map', 'url': 'https://objmap.zeldamods.org', 'what': {'en': 'Shrine, tower, stable, shop, lab and Korok seed coordinates, and where each material grows or is dropped (placements and area spawn tables), from the game data.', 'fr': 'Coordonnées des sanctuaires, tours, relais, boutiques, laboratoires et noix korogu, et où pousse ou tombe chaque matériau (objets placés et apparitions par zone), issues des données du jeu.'}},
        {'name': 'marcrobledo \u2014 savegame editors', 'url': 'https://github.com/marcrobledo/savegame-editors', 'what': {'en': 'Inventory icon sheets (originally from The Spriters Resource).', 'fr': 'Planches d\u2019icônes d\u2019inventaire (issues de The Spriters Resource).'}},
        {'name': 'Leaflet', 'url': 'https://leafletjs.com', 'what': {'en': 'Interactive map library (BSD-2).', 'fr': 'Bibliothèque de carte interactive (BSD-2).'}},
        {'name': 'Cinzel & Nunito Sans', 'url': 'https://fonts.google.com', 'what': {'en': 'Fonts (SIL Open Font License).', 'fr': 'Polices (SIL Open Font License).'}},
    ]

    data = {
        'effects': effects, 'regions': regions, 'places': places, 'materials': materials,
        'sets': sets, 'pieces': pieces, 'fairies': fairies, 'credits': credits,
        'extras': build_extras(regions, locate),
    }
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    data['version'] = datetime.date.today().isoformat() + '-' + hashlib.sha1(body.encode()).hexdigest()[:8]
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')
    print(len(sets), 'sets,', len(pieces), 'pieces,', len(materials), 'materials,', len(places), 'places,', len(regions), 'regions')
    for w in warnings:
        print('WARN', w)

if __name__ == '__main__':
    main()
