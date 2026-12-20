"""Copy/extract the third-party assets the app needs into www/.

Sources (cloned read-only into ../sources, see README.md):
  - Zelda Dungeon interactive map (github.com/zeldadungeon/maps): map tiles
  - marcrobledo savegame editors (github.com/marcrobledo/savegame-editors):
    64x64 inventory icons (originally from The Spriters Resource)
  - Leaflet (npm) for the zoomable map
  - Google Fonts: Cinzel + Nunito Sans (OFL)

Run:  python3 tools/build_assets.py
"""
import os, shutil, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from icon_index import load_index, crop  # noqa: E402

ROOT = os.path.dirname(HERE)
WWW = os.path.join(ROOT, 'www')
# Source checkouts live in ../sources by default (override with the env vars below).
SOURCES = os.environ.get('BOTW_SOURCES', os.path.join(os.path.dirname(ROOT), 'sources'))
ZD = os.path.join(os.environ.get('ZD_MAPS', os.path.join(SOURCES, 'zeldadungeon-maps')), 'public', 'botw')
SAVE_ED = os.path.join(os.environ.get('SAVEGAME_EDITORS', os.path.join(SOURCES, 'savegame-editors')), 'zelda-botw')
LEAFLET = os.environ.get('LEAFLET_DIST', os.path.join(SOURCES, 'node_modules', 'leaflet'))
FONTS = os.environ.get('FONTS_DIR', os.path.join(SOURCES, 'fonts'))

MAX_TILE_ZOOM = 4  # zoom 4 = 12000 px across = 1 px per game unit


def copy_tiles():
    dst_root = os.path.join(WWW, 'tiles')
    n = 0
    for z in range(MAX_TILE_ZOOM + 1):
        src = os.path.join(ZD, 'tiles', str(z))
        dst = os.path.join(dst_root, str(z))
        os.makedirs(dst, exist_ok=True)
        for f in os.listdir(src):
            shutil.copyfile(os.path.join(src, f), os.path.join(dst, f))
            n += 1
    print('tiles:', n)


def extract_icons():
    sheets, rep1, rep2 = load_index(os.path.join(SAVE_ED, 'zelda-botw.icons.js'))
    out_armor = os.path.join(WWW, 'img', 'armor')
    out_mat = os.path.join(WWW, 'img', 'mat')
    os.makedirs(out_armor, exist_ok=True)
    os.makedirs(out_mat, exist_ok=True)
    count = 0
    for sheet, ids in sheets.items():
        img = Image.open(os.path.join(SAVE_ED, 'assets', sheet + '.png')).convert('RGBA')
        for i, icon_id in enumerate(ids):
            if 'Dye' in icon_id:
                continue
            if sheet.startswith('Armor_'):
                slot = sheet.split('_')[1]
                name = 'Armor_%s_%s.png' % (icon_id, slot)
                out = out_armor
            elif sheet.startswith('Item_') and sheet not in ('Item_Cook', 'Item_Roast', 'Item_RoastFish',
                                                               'Item_Chilled', 'Item_ChilledFish', 'Item_Meat'):
                name = '%s_%s.png' % (sheet, icon_id)
                out = out_mat
            elif sheet == 'Other' and icon_id in ('BeeHome', 'Obj_FireWoodBundle'):
                name = icon_id + '.png'
                out = out_mat
            else:
                continue
            crop(img, i).save(os.path.join(out, name), optimize=True)
            count += 1
    print('icons:', count)


def copy_vendor():
    dst = os.path.join(WWW, 'vendor', 'leaflet')
    os.makedirs(dst, exist_ok=True)
    for f in ('leaflet.js', 'leaflet.css'):
        shutil.copyfile(os.path.join(LEAFLET, 'dist', f), os.path.join(dst, f))
    shutil.copyfile(os.path.join(LEAFLET, 'LICENSE'), os.path.join(dst, 'LICENSE'))
    print('leaflet copied')


def copy_fonts():
    dst = os.path.join(WWW, 'fonts')
    os.makedirs(dst, exist_ok=True)
    shutil.copyfile(os.path.join(FONTS, 'Cinzel-latin.woff2'), os.path.join(dst, 'Cinzel.woff2'))
    shutil.copyfile(os.path.join(FONTS, 'NunitoSans-latin.woff2'), os.path.join(dst, 'NunitoSans.woff2'))
    print('fonts copied')


if __name__ == '__main__':
    what = sys.argv[1:] or ['tiles', 'icons', 'vendor', 'fonts']
    if 'tiles' in what:
        copy_tiles()
    if 'icons' in what:
        extract_icons()
    if 'vendor' in what:
        copy_vendor()
    if 'fonts' in what:
        copy_fonts()
