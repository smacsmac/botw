"""Parse the icon index of marcrobledo's BotW save editor (zelda-botw.icons.js).

Returns {sheet_name: [ids...]} where the position of an id in its list is its
index in the sprite sheet (16 columns of 64x64 icons).
"""
import re, sys

def load_index(path):
    src = open(path, encoding='utf-8').read()
    block = src[src.index('var ICONS={'):src.index('var REPEAT_ARMOR_ICONS_1')]
    sheets = {}
    for m in re.finditer(r'(\w+):\[(.*?)\]', block, re.S):
        ids = re.findall(r"'([^']*)'", m.group(2))
        sheets[m.group(1)] = ids
    rep1 = re.findall(r"'([^']*)'", re.search(r'REPEAT_ARMOR_ICONS_1=\[(.*?)\]', src, re.S).group(1))
    rep2 = re.findall(r"'([^']*)'", re.search(r'REPEAT_ARMOR_ICONS_2=\[(.*?)\]', src, re.S).group(1))
    return sheets, rep1, rep2

def crop(sheet_img, index, size=64, cols=16):
    x, y = (index % cols) * size, (index // cols) * size
    return sheet_img.crop((x, y, x + size, y + size))

if __name__ == '__main__':
    sheets, r1, r2 = load_index(sys.argv[1])
    for k, v in sheets.items():
        print(k, len(v))
