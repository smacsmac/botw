"""Hand-written part of the dataset: set grouping, how/where to get each piece,
places with coordinates, material descriptions, effect names (EN/FR).

Facts were cross-checked against Zelda Wiki (zeldawiki.wiki, CC BY-SA) and the
Zelda fandom wiki (zelda.fandom.com, CC BY-SA). Numeric data (defense, upgrade
recipes, French item names, shop prices) is pulled from Zelda Wiki's Cargo
tables by build_data.py; coordinates come from the game's map data (via
objmap.zeldamods.org) and from the Zelda Dungeon interactive map markers.
"""

# ---------------------------------------------------------------- effects
# key: (english, french, icon, css class)
EFFECTS = {
    'stealth':      ('Stealth Up', 'Discrétion +', 'moon', 'stealth'),
    'climb':        ('Climb Speed Up', 'Escalade rapide', 'climb', ''),
    'swim':         ('Swim Speed Up', 'Nage rapide', 'wave', 'water'),
    'spin':         ('Underwater spin attack', 'Attaque tournoyante aquatique', 'wave', 'water'),
    'cold':         ('Cold Resistance', 'Résistance au froid', 'snow', 'cold'),
    'heat':         ('Heat Resistance', 'Résistance à la chaleur', 'sun', 'heat'),
    'flame':        ('Flame Guard', 'Protection contre les flammes', 'flame', 'fire'),
    'shock':        ('Shock Resistance', 'Résistance à l\u2019électricité', 'bolt', 'shock'),
    'attack':       ('Attack Up', 'Attaque +', 'sword', 'attack'),
    'guardian':     ('Guardian Resist Up', 'Résistance aux Gardiens', 'gear2', 'ancient'),
    'enemyhp':      ('See enemy HP', 'Affiche les PV ennemis', 'heart', ''),
    'stal':         ('Stal Lure', 'Attire les Stal', 'skull', ''),
    'sandspeed':    ('Sand Speed Up', 'Vitesse sur le sable', 'dash', 'heat'),
    'snowspeed':    ('Snow Speed Up', 'Vitesse sur la neige', 'dash', 'cold'),
    'lightning':    ('Lightning Proof', 'Insensible à la foudre', 'bolt', 'shock'),
    'unfreezable':  ('Unfreezable', 'Insensible au gel', 'snow', 'cold'),
    'disg_boko':    ('Bokoblin disguise', 'Déguisement de Bokoblin', 'mask', ''),
    'disg_moblin':  ('Moblin disguise', 'Déguisement de Moblin', 'mask', ''),
    'disg_lizal':   ('Lizalfos disguise', 'Déguisement de Lézalfos', 'mask', ''),
    'disg_lynel':   ('Lynel disguise (brief)', 'Déguisement de Lynel (bref)', 'mask', ''),
    'disg_all':     ('Disguise (most monsters)', 'Déguisement (la plupart des monstres)', 'mask', ''),
    'korok':        ('Shakes near hidden Koroks', 'Tremble près des Korogus cachés', 'feather', ''),
    'gerudo':       ('Enter Gerudo Town', 'Entrer dans la cité Gerudo', 'mask', ''),
    'fear':         ('Scares villagers', 'Effraie les villageois', 'skull', ''),
    # set bonuses
    'b_night':      ('Night Speed Up', 'Vitesse nocturne +', 'moon', 'stealth'),
    'b_climbjump':  ('Climbing Jump Stamina Up', 'Saut d\u2019escalade économe', 'climb', ''),
    'b_unfreeze':   ('Unfreezable', 'Insensible au gel', 'snow', 'cold'),
    'b_shockres':   ('Shock Resistance', 'Résistance à l\u2019électricité', 'bolt', 'shock'),
    'b_fireproof':  ('Fireproof', 'Ininflammable', 'flame', 'fire'),
    'b_unshock':    ('Unshockable', 'Insensible à l\u2019électricité', 'bolt', 'shock'),
    'b_swimdash':   ('Swim Dash Stamina Up', 'Sprint aquatique économe', 'wave', 'water'),
    'b_charge':     ('Charge Atk. Stamina Up', 'Attaque chargée économe', 'sword', 'attack'),
    'b_bone':       ('Disguise + Bone Atk. Up', 'Déguisement + Attaque des armes en os', 'skull', ''),
    'b_ancient':    ('Ancient Proficiency', 'Maîtrise antique', 'gear2', 'ancient'),
    'b_beam':       ('Master Sword Beam Up', 'Rayon de l\u2019Épée de légende +', 'sword', 'attack'),
    'b_heat':       ('Heat Resistance', 'Résistance à la chaleur', 'sun', 'heat'),
}

# piece effects (English piece name -> list of effect keys); default comes from
# Zelda Wiki's "effects" text through EFFECT_FROM_WIKI.
EFFECT_FROM_WIKI = {
    'Stealth Up': 'stealth', 'Climb Speed Up': 'climb', 'Swim Speed Up': 'swim',
    'Spin Attack (Added Effect)': 'spin', 'Cold Resistance': 'cold', 'Heat Resistance': 'heat',
    'Flame Guard': 'flame', 'Shock Resistance': 'shock', 'Attack Up': 'attack',
    'Guardian Resist Up': 'guardian', 'See Enemy HP': 'enemyhp', 'Stal Lure': 'stal',
    'Sand Speed Up': 'sandspeed', 'Snow Speed Up': 'snowspeed', 'Lightning Proof': 'lightning',
    'Unfreezable': 'unfreezable', 'Bokoblin Disguise': 'disg_boko', 'Moblin Disguise': 'disg_moblin',
    'Lizalfos Disguise': 'disg_lizal', 'Lynel Disguise': 'disg_lynel',
}
EFFECT_OVERRIDES = {
    "Majora's Mask (Item)": ['disg_all'],
    'Korok Mask': ['korok'],
    'Vah Medoh Divine Helm': ['cold', 'guardian', 'enemyhp'],
    'Vah Naboris Divine Helm': ['shock', 'guardian', 'enemyhp'],
    'Vah Rudania Divine Helm': ['flame', 'guardian', 'enemyhp'],
    'Vah Ruta Divine Helm': ['swim', 'guardian', 'enemyhp'],
}

# ---------------------------------------------------------------- name fixes
# Zelda Wiki page names that differ from the in-game English name
EN_NAME_FIX = {"Majora's Mask (Item)": "Majora's Mask"}
# French names missing or mistyped in the source tables
FR_NAME_FIX = {
    "Sheik's Mask": 'Masque de Sheik',
    'Stealthfin Trout': 'Truite silencio',
    'Sunset Firefly': 'Luciole silencio',
    'Keese Eyeball': 'Œil de Chauve-souris',
}

# ---------------------------------------------------------------- places
# id: (english, french, [x, y|None, z], kind, approx?)
# y is only given where it comes from the game's own marker data.
PLACES = {
    # villages & shops
    'enchanted':   ('Enchanted (armor shop), Kakariko Village', 'Boutique d\u2019armures, village de Cocorico', [1855, None, 981], 'shop', False),
    'ventest':     ('Ventest Clothing Boutique, Hateno Village', 'Boutique de vêtements, village d\u2019Elimith', [3357, None, 2128], 'shop', False),
    'brazenbeak':  ('The Brazen Beak, Rito Village', 'Boutique d\u2019armures, village Piaf', [-3631, None, -1787], 'shop', False),
    'ripped':      ('Ripped and Shredded, Goron City', 'Boutique d\u2019armures, village Goron', [1643, None, -2409], 'shop', False),
    'fashion':     ('Fashion Passion, Gerudo Town', 'Boutique de vêtements, cité Gerudo', [-3806, None, 2906], 'shop', False),
    'secretclub':  ('Gerudo Secret Club, Gerudo Town', 'Club secret, cité Gerudo', [-3784, None, 2938], 'shop', True),
    'starlight':   ('Starlight Memories (jewelry), Gerudo Town', 'Bijouterie, cité Gerudo', [-3837, None, 2877], 'shop', False),
    'rhondson':    ('Rhondson Armor Boutique, Tarrey Town', 'Boutique d\u2019armures, village d\u2019Euzero', [3959, None, -1636], 'shop', False),
    'grante':      ('Granté\u2019s shop, Tarrey Town', 'Boutique de Nad, village d\u2019Euzero', [3964, None, -1615], 'shop', True),
    'kilton':      ('Fang and Bone (Kilton), Skull Lake', 'Boutique de Kilton, étang du Crâne', [3316, None, -3492], 'shop', True),
    'akkalalab':   ('Akkala Ancient Tech Lab (Ancient Oven)', 'Laboratoire antique d\u2019Akkala (four antique)', [4515, 452, -3164], 'shop', False),
    'karakara':    ('Kara Kara Bazaar (Vilia)', 'Bazar Assek (Vivian)', [-3237, None, 2558], 'npc', False),
    'gerudotown':  ('Gerudo Town (Bozai)', 'Cité Gerudo (Tuska)', [-3738, None, 2945], 'npc', True),
    'impa':        ('Impa\u2019s house, Kakariko Village', 'Maison d\u2019Impa, village de Cocorico', [1775, None, 984], 'npc', True),
    'zoradomain':  ('Zora\u2019s Domain', 'Domaine Zora', [3271, None, -401], 'npc', True),
    'laflat':      ('Zora\u2019s Domain (Laflat)', 'Domaine Zora (Mébol)', [3350, None, -512], 'npc', True),
    'lakeside':    ('Lakeside Stable', 'Relais du lac', [1538, None, 3537], 'npc', True),
    'southernmine': ('Southern Mine (Kima)', 'Mine du sud (Mark)', [1654, None, -1956], 'npc', True),
    # chests & shrines
    'resurrection': ('Shrine of Resurrection', 'Sanctuaire de la Renaissance', [-1112, None, 1892], 'chest', False),
    'oldmancabin': ('Old man\u2019s cabin, Great Plateau', 'Cabane du vieil homme, plateau du Prélude', [-786, None, 2256], 'chest', False),
    'templetime':  ('Ruins near the Temple of Time', 'Ruines près du temple du Temps', [-736, None, 1866], 'chest', False),
    'totolake':    ('Toto Lake (east of Zora\u2019s Domain)', 'Lac Toto (à l\u2019est du domaine Zora)', [3466, None, -889], 'chest', False),
    'lomeiisland': ('Lomei Labyrinth Island (underground chamber)', 'Île d\u2019Edal (salle souterraine)', [4655, None, -3640], 'chest', False),
    'yigahideout': ('Yiga Clan Hideout', 'Repaire des Yigas', [-3451, None, 1332], 'chest', False),
    'forgotten':   ('Forgotten Temple (goddess statue)', 'Temple oublié (statue de la déesse)', [-1069, None, -2684], 'chest', False),
    'reedahee':    ('Ree Dahee Shrine (Dueling Peaks)', 'Sanctuaire Ree Dahee (monts Géminés)', [1272, 150, 1843], 'shrine', False),
    'tahnooah':    ('Tahno O\u2019ah Shrine (Mount Lanayru foothills)', 'Sanctuaire Tahno O\u2019ah (pied de la montagne de Lanelle)', [4182, 301, 1686], 'shrine', False),
    'chaasqeta':   ('Chaas Qeta Shrine (Tenoko Island)', 'Sanctuaire Chaas Qeta (île Toute-seule)', [4011, 120, 2989], 'shrine', False),
    'tukaloh':     ('Tu Ka\u2019loh Shrine (Lomei Labyrinth Island)', 'Sanctuaire Tu Ka\u2019loh (île d\u2019Edal)', [4655, 250, -3709], 'shrine', False),
    'dilamaag':    ('Dila Maag Shrine (South Lomei Labyrinth)', 'Sanctuaire Dila Maag (ancien château d\u2019Edal - Sud)', [-1795, 177, 3464], 'shrine', False),
    'qazatokki':   ('Qaza Tokki Shrine (North Lomei Labyrinth)', 'Sanctuaire Qaza Tokki (ancien château d\u2019Edal - Nord)', [-821, 354, -3535], 'shrine', False),
    'tohyahsa':    ('Toh Yahsa Shrine (Thundra Plateau)', 'Sanctuaire Toh Yahsa (plateau du Tonnerre)', [-2269, 225, -901], 'shrine', False),
    'qukahnata':   ('Qukah Nata Shrine (Calora Lake)', 'Sanctuaire Qukah Nata (lac Coraï)', [2007, 314, 3284], 'shrine', False),
    # free update: Xenoblade Chronicles 2 collaboration
    'salv_head':   ('South shore of Lake Hylia', 'Rive sud du lac Hylia', [126, None, 2711], 'chest', False),
    'salv_legs':   ('Plateau south of Hebra East Summit', 'Plateau au sud du pic est d\u2019Hébra', [-2605, None, -2652], 'chest', False),
    'salv_body':   ('Akkala Wilds', 'Alpages d\u2019Akkala', [3636, None, -3520], 'chest', False),
    # DLC chests
    'easternabbey': ('Eastern Abbey, Great Plateau', 'Ruines du temple de l\u2019est, plateau du Prélude', [-468, None, 2008], 'chest', False),
    'coliseum':    ('Coliseum Ruins', 'Ruines de l\u2019amphithéâtre', [-1200, None, 1229], 'chest', False),
    'garrison':    ('Hyrule Garrison Ruins', 'Ruines du camp militaire', [-508, None, 610], 'chest', False),
    'sacredground': ('Sacred Ground Ruins', 'Ruines du sanctuaire sacré', [-246, None, -86], 'chest', False),
    'kolomo':      ('Kolomo Garrison Ruins', 'Ancienne garnison de Comolo', [-448, None, 1282], 'chest', False),
    'sagetemple':  ('Sage Temple Ruins', 'Ruines du temple des Sages', [-1402, None, 220], 'chest', False),
    'exchange':    ('Exchange Ruins', 'Vieille place des commerces', [-744, None, 890], 'chest', False),
    'mabe':        ('Mabe Village Ruins', 'Ancienne cité des Mouettes', [-31, None, 212], 'chest', False),
    'prison':      ('Castle Town Prison', 'Ruines de la prison', [-681, None, -813], 'chest', False),
    'lostwoods':   ('Lost Woods (entrance)', 'Bois Perdus (entrée)', [722, None, -1848], 'chest', False),
    'coralake':    ('Cora Lake (mouth of the Menoat River)', 'Lac Ori (embouchure de la Menoat)', [-164, None, 3079], 'chest', False),
    'springcourage': ('Spring of Courage', 'Source du Courage', [830, None, 2438], 'chest', False),
    'tobio':       ('Tobio\u2019s Hollow', 'Val du Pli', [1288, None, 2452], 'chest', False),
    'castle_hall': ('Hyrule Castle \u2014 Champions\u2019 Hall (2F)', 'Château d\u2019Hyrule \u2014 salle des Prodiges (1er étage)', [-254, None, -1080], 'chest', False),
    'castle_dining': ('Hyrule Castle \u2014 Dining Hall', 'Château d\u2019Hyrule \u2014 grand-salle', [-360, None, -856], 'chest', False),
    'castle_corridor': ('Hyrule Castle \u2014 corridor near the Dining Hall', 'Château d\u2019Hyrule \u2014 couloir près de la grand-salle', [-175, None, -890], 'chest', False),
    'corta':       ('Waterfalls south of Corta Lake', 'Cascades au sud du lac de Lute', [1669, None, 3163], 'chest', False),
    'ebara':       ('Ebara Forest (broken bird statue)', 'Forêt d\u2019Escara (statue d\u2019oiseau brisée)', [1833, None, 3356], 'chest', False),
    'sarjon':      ('Under Sarjon Bridge (Floria River)', 'Sous le pont de Churigen (Faroria)', [1026, None, 3240], 'chest', False),
}

# ---------------------------------------------------------------- sources
# how: shop | chest | shrine | quest | gift | start | amiibo | resell
def S(how, place=None, en='', fr='', price=None, cur='rupee', mats=None, pos=None):
    d = {'how': how, 'text': {'en': en, 'fr': fr}}
    if place: d['place'] = place
    if price: d['price'] = price
    if cur != 'rupee': d['currency'] = cur
    if mats: d['mats'] = mats
    if pos: d['pos'] = pos
    return d

def GRANTE(price=4000, en_after='finding it', fr_after='l\u2019avoir trouvé'):
    return S('resell', 'grante', f'Granté in Tarrey Town sells it after {en_after} (only if you sold yours or want a spare).',
             f'Nad (village d\u2019Euzero) le vend après {fr_after} (utile si vous l\u2019avez vendu).', price)

def AMIIBO(fig_en, fig_fr):
    return S('amiibo', None, f'Scan the {fig_en} amiibo with the amiibo rune: a chest falls from the sky with a small chance to contain this piece (one scan per figure per day).',
             f'Scannez l\u2019amiibo {fig_fr} avec la rune amiibo : un coffre tombe du ciel, avec une petite chance de contenir cette pièce (un scan par figurine et par jour).')

KILTON_EN = 'Sold by Kilton at the Fang and Bone. His first shop is on the left eye of Skull Lake (Deep Akkala); afterwards he sets up near most villages at night (9 PM\u20135 AM). Paid in Mon (sell him monster parts).'
KILTON_FR = 'Vendu par Kilton à sa boutique de monstres. Sa première boutique se trouve sur l\u2019œil gauche de l\u2019étang du Crâne (profondeurs d\u2019Akkala) ; ensuite il s\u2019installe la nuit (21 h\u20135 h) près de la plupart des villages. Payé en Streums (vendez-lui des pièces de monstres).'

MISKO1_EN = 'DLC side quest from Misko\u2019s EX Journal (Outpost Ruins, south of the Great Plateau). '
MISKO1_FR = 'Quête annexe du DLC lancée par le Carnet EX de Lambda (ruines de l\u2019étape d\u2019Hyrule, au sud du plateau du Prélude). '
MISKO2_EN = 'DLC side quest from Misko\u2019s EX Journal 2 (Deya Village Ruins, near Lake Hylia). '
MISKO2_FR = 'Quête annexe du DLC lancée par le Carnet EX2 de Lambda (ruines du village d\u2019Adeya, près du lac Hylia). '
MAGNESIS_EN = 'The metal chest is buried or submerged: pull it out with Magnesis.'
MAGNESIS_FR = 'Le coffre en métal est enterré ou immergé : sortez-le avec Polaris.'
GRANTE_DLC = dict(price=50, en_after='you open its chest', fr_after='avoir ouvert son coffre')

SRC = {
    # ---- Hylian
    'Hylian Hood': [
        S('shop', 'enchanted', 'Sold at Enchanted, the armor shop of Kakariko Village.', 'Vendue à la boutique d\u2019armures du village de Cocorico.', 60),
        S('shop', 'ventest', 'Also sold at the Ventest Clothing Boutique in Hateno Village.', 'Aussi vendue à la boutique de vêtements du village d\u2019Elimith.', 60)],
    'Hylian Tunic': [
        S('shop', 'enchanted', 'Sold at Enchanted, the armor shop of Kakariko Village.', 'Vendue à la boutique d\u2019armures du village de Cocorico.', 120),
        S('shop', 'ventest', 'Also sold at the Ventest Clothing Boutique in Hateno Village.', 'Aussi vendue à la boutique de vêtements du village d\u2019Elimith.', 120)],
    'Hylian Trousers': [
        S('chest', 'templetime', 'Free: in a chest inside the ruined building just in front of the Temple of Time, on the Great Plateau.', 'Gratuit : dans un coffre du bâtiment en ruine juste devant le temple du Temps, sur le plateau du Prélude.'),
        S('shop', 'enchanted', 'Sold at Enchanted (Kakariko Village).', 'Vendu à la boutique d\u2019armures de Cocorico.', 90),
        S('shop', 'ventest', 'Sold at the Ventest Clothing Boutique (Hateno Village).', 'Vendu à la boutique de vêtements d\u2019Elimith.', 90)],
    # ---- Soldier's
    "Soldier's Helm": [S('shop', 'ventest', 'Sold at the Ventest Clothing Boutique in Hateno Village.', 'Vendu à la boutique de vêtements du village d\u2019Elimith.', 180)],
    "Soldier's Armor": [S('shop', 'ventest', 'Sold at the Ventest Clothing Boutique in Hateno Village.', 'Vendue à la boutique de vêtements du village d\u2019Elimith.', 250)],
    "Soldier's Greaves": [S('shop', 'ventest', 'Sold at the Ventest Clothing Boutique in Hateno Village.', 'Vendues à la boutique de vêtements du village d\u2019Elimith.', 200)],
    # ---- Stealth
    'Stealth Mask': [S('shop', 'enchanted', 'Sold at Enchanted, the armor shop of Kakariko Village.', 'Vendu à la boutique d\u2019armures du village de Cocorico.', 500)],
    'Stealth Chest Guard': [S('shop', 'enchanted', 'Sold at Enchanted, the armor shop of Kakariko Village.', 'Vendue à la boutique d\u2019armures du village de Cocorico.', 700)],
    'Stealth Tights': [S('shop', 'enchanted', 'Sold at Enchanted, the armor shop of Kakariko Village.', 'Vendues à la boutique d\u2019armures du village de Cocorico.', 600)],
    # ---- Climbing
    "Climber's Bandanna": [S('shrine', 'reedahee', 'Treasure chest inside Ree Dahee Shrine, between the Dueling Peaks.', 'Coffre à l\u2019intérieur du sanctuaire Ree Dahee, entre les monts Géminés.'), GRANTE()],
    'Climbing Gear': [S('shrine', 'chaasqeta', 'Treasure chest inside Chaas Qeta Shrine on Tenoko Island (Hateno Bay). Arriving on the island starts the trial: all your gear is taken away.', 'Coffre dans le sanctuaire Chaas Qeta, sur l\u2019île Toute-seule (baie d\u2019Elimith). L\u2019épreuve de l\u2019île vous retire tout votre équipement.'), GRANTE()],
    'Climbing Boots': [S('shrine', 'tahnooah', 'Treasure chest inside Tahno O\u2019ah Shrine, northeast of Hateno Village on the way up Mount Lanayru.', 'Coffre dans le sanctuaire Tahno O\u2019ah, au nord-est du village d\u2019Elimith, sur le chemin de la montagne de Lanelle.'), GRANTE()],
    # ---- Snowquill
    'Snowquill Headdress': [S('shop', 'brazenbeak', 'Sold at the Brazen Beak in Rito Village.', 'Vendu à la boutique d\u2019armures du village Piaf.', 1000)],
    'Snowquill Tunic': [S('shop', 'brazenbeak', 'Sold at the Brazen Beak in Rito Village.', 'Vendue à la boutique d\u2019armures du village Piaf.', 600)],
    'Snowquill Trousers': [S('shop', 'brazenbeak', 'Sold at the Brazen Beak in Rito Village.', 'Vendu à la boutique d\u2019armures du village Piaf.', 550)],
    # ---- Desert Voe
    'Desert Voe Headband': [
        S('shop', 'secretclub', 'Gerudo Secret Club in Gerudo Town, after the side quest \u201cThe Secret Club\u2019s Secret\u201d (password: GSC).', 'Club secret de la cité Gerudo, après la quête \u00ab Le secret du club secret \u00bb (mot de passe : GSC).', 450),
        S('shop', 'rhondson', 'Also sold at the Rhondson Armor Boutique in Tarrey Town once the town is finished (\u201cFrom the Ground Up\u201d).', 'Aussi vendu à la boutique d\u2019armures du village d\u2019Euzero une fois le village terminé.', 450)],
    'Desert Voe Spaulder': [
        S('shop', 'secretclub', 'Gerudo Secret Club in Gerudo Town, after the side quest \u201cThe Secret Club\u2019s Secret\u201d (password: GSC).', 'Club secret de la cité Gerudo, après la quête \u00ab Le secret du club secret \u00bb (mot de passe : GSC).', 1300),
        S('shop', 'rhondson', 'Also sold at the Rhondson Armor Boutique in Tarrey Town once the town is finished (\u201cFrom the Ground Up\u201d).', 'Aussi vendue à la boutique d\u2019armures du village d\u2019Euzero une fois le village terminé.', 1300)],
    'Desert Voe Trousers': [
        S('shop', 'secretclub', 'Gerudo Secret Club in Gerudo Town, after the side quest \u201cThe Secret Club\u2019s Secret\u201d (password: GSC).', 'Club secret de la cité Gerudo, après la quête \u00ab Le secret du club secret \u00bb (mot de passe : GSC).', 650),
        S('shop', 'rhondson', 'Also sold at the Rhondson Armor Boutique in Tarrey Town once the town is finished (\u201cFrom the Ground Up\u201d).', 'Aussi vendu à la boutique d\u2019armures du village d\u2019Euzero une fois le village terminé.', 650)],
    # ---- Gerudo
    'Gerudo Veil': [
        S('shop', 'karakara', 'Vilia sells the whole outfit at Kara Kara Bazaar (600 rupees for the 3 pieces) \u2014 it lets you enter Gerudo Town.', 'Vivian vend la tenue complète au bazar Assek (600 rubis les 3 pièces) \u2014 elle permet d\u2019entrer dans la cité Gerudo.', 200),
        S('shop', 'fashion', 'Then sold separately at Fashion Passion in Gerudo Town.', 'Ensuite vendu à l\u2019unité à la boutique de vêtements de la cité Gerudo.', 180)],
    'Gerudo Top': [
        S('shop', 'karakara', 'Vilia sells the whole outfit at Kara Kara Bazaar (600 rupees for the 3 pieces) \u2014 it lets you enter Gerudo Town.', 'Vivian vend la tenue complète au bazar Assek (600 rubis les 3 pièces) \u2014 elle permet d\u2019entrer dans la cité Gerudo.', 200),
        S('shop', 'fashion', 'Then sold separately at Fashion Passion in Gerudo Town.', 'Ensuite vendu à l\u2019unité à la boutique de vêtements de la cité Gerudo.', 180)],
    'Gerudo Sirwal': [
        S('shop', 'karakara', 'Vilia sells the whole outfit at Kara Kara Bazaar (600 rupees for the 3 pieces) \u2014 it lets you enter Gerudo Town.', 'Vivian vend la tenue complète au bazar Assek (600 rubis les 3 pièces) \u2014 elle permet d\u2019entrer dans la cité Gerudo.', 200),
        S('shop', 'fashion', 'Then sold separately at Fashion Passion in Gerudo Town.', 'Ensuite vendu à l\u2019unité à la boutique de vêtements de la cité Gerudo.', 180)],
    # ---- Flamebreaker
    'Flamebreaker Helm': [S('shop', 'ripped', 'Sold at Ripped and Shredded in Goron City.', 'Vendu à la boutique d\u2019armures du village Goron.', 2000)],
    'Flamebreaker Armor': [
        S('quest', 'southernmine', 'Reward from Kima for the side quest \u201cFireproof Lizard Roundup\u201d at the Southern Mine (catch him 10 Fireproof Lizards).', 'Récompense de Mark pour la quête \u00ab Sus aux lézards ignifus \u00bb à la mine du sud (apportez-lui 10 lézards ignifus).'),
        S('shop', 'ripped', 'Also sold at Ripped and Shredded in Goron City.', 'Aussi vendue à la boutique d\u2019armures du village Goron.', 600)],
    'Flamebreaker Boots': [S('shop', 'ripped', 'Sold at Ripped and Shredded in Goron City.', 'Vendues à la boutique d\u2019armures du village Goron.', 700)],
    # ---- Rubber
    'Rubber Helm': [S('quest', 'lakeside', 'Reward from Cima for the side quest \u201cThunder Magnet\u201d at Lakeside Stable (Faron): lightning keeps striking the stable \u2014 remove the metal axe stuck on its roof.', 'Récompense de la quête \u00ab Peur panique de la foudre \u00bb au relais du lac (Firone) : la foudre tombe sans cesse sur le relais \u2014 retirez la hache en métal plantée sur son toit.'), GRANTE()],
    'Rubber Armor': [S('shrine', 'tohyahsa', 'Treasure chest inside Toh Yahsa Shrine, after the shrine quest \u201cTrial of Thunder\u201d on the Thundra Plateau.', 'Coffre dans le sanctuaire Toh Yahsa, après la quête de sanctuaire \u00ab L\u2019épreuve du tonnerre \u00bb sur le plateau du Tonnerre.'), GRANTE()],
    'Rubber Tights': [S('shrine', 'qukahnata', 'Treasure chest inside Qukah Nata Shrine, after the shrine quest \u201cA Song of Storms\u201d at Calora Lake (Faron).', 'Coffre dans le sanctuaire Qukah Nata, après la quête de sanctuaire \u00ab L\u2019épreuve de la foudre \u00bb au lac Coraï (Firone).'), GRANTE()],
    # ---- Zora
    'Zora Helm': [S('chest', 'totolake', 'Treasure chest on the small island in the middle of Toto Lake, east of Zora\u2019s Domain.', 'Coffre sur le petit îlot au milieu du lac Toto, à l\u2019est du domaine Zora.')],
    'Zora Armor': [S('gift', 'zoradomain', 'Given by King Dorephan when you first reach Zora\u2019s Domain (main quest \u201cDivine Beast Vah Ruta\u201d). It cannot be sold.', 'Offerte par le roi Dorefah à votre arrivée au domaine Zora (quête principale de Vah\u2019Ruta). Elle ne peut pas être vendue.')],
    'Zora Greaves': [S('quest', 'laflat', 'Reward from Laflat in Zora\u2019s Domain for the side quest \u201cLynel Safari\u201d: photograph the Lynel on Ploymus Mountain.', 'Récompense de Mébol au domaine Zora pour la quête \u00ab Reportage animalier \u00bb : photographiez le Lynel du mont de la Foudre.')],
    # ---- Radiant
    'Radiant Mask': [S('shop', 'secretclub', 'Gerudo Secret Club in Gerudo Town, after \u201cThe Secret Club\u2019s Secret\u201d (password: GSC).', 'Club secret de la cité Gerudo, après \u00ab Le secret du club secret \u00bb (mot de passe : GSC).', 800, mats=[['Luminous Stone', 3]])],
    'Radiant Shirt': [S('shop', 'secretclub', 'Gerudo Secret Club in Gerudo Town, after \u201cThe Secret Club\u2019s Secret\u201d (password: GSC).', 'Club secret de la cité Gerudo, après \u00ab Le secret du club secret \u00bb (mot de passe : GSC).', 800, mats=[['Luminous Stone', 3]])],
    'Radiant Tights': [S('shop', 'secretclub', 'Gerudo Secret Club in Gerudo Town, after \u201cThe Secret Club\u2019s Secret\u201d (password: GSC).', 'Club secret de la cité Gerudo, après \u00ab Le secret du club secret \u00bb (mot de passe : GSC).', 800, mats=[['Luminous Stone', 3]])],
    # ---- Barbarian
    'Barbarian Helm': [S('shrine', 'tukaloh', 'Treasure chest inside Tu Ka\u2019loh Shrine, at the top of the Lomei Labyrinth Island maze (Akkala).', 'Coffre dans le sanctuaire Tu Ka\u2019loh, au sommet du labyrinthe de l\u2019île d\u2019Edal (Akkala).'), GRANTE()],
    'Barbarian Armor': [S('shrine', 'dilamaag', 'Treasure chest inside Dila Maag Shrine, at the top of the South Lomei Labyrinth (Gerudo Desert).', 'Coffre dans le sanctuaire Dila Maag, au sommet du labyrinthe d\u2019Edal Sud (désert Gerudo).'), GRANTE()],
    'Barbarian Leg Wraps': [S('shrine', 'qazatokki', 'Treasure chest inside Qaza Tokki Shrine, in the middle of the North Lomei Labyrinth (Hebra).', 'Coffre dans le sanctuaire Qaza Tokki, au centre du labyrinthe d\u2019Edal Nord (Hébra).'), GRANTE()],
    # ---- Ancient
    'Ancient Helm': [S('shop', 'akkalalab', 'Crafted by Robbie\u2019s Ancient Oven (Cherry) at the Akkala Ancient Tech Lab, after helping him (side quest \u201cRobbie\u2019s Research\u201d).', 'Fabriqué par le four antique Cherry du laboratoire antique d\u2019Akkala, après la quête \u00ab L\u2019autre scientifique \u00bb (aidez Faras).', 2000, mats=[['Ancient Gear', 20], ['Ancient Shaft', 5], ['Ancient Core', 3]])],
    'Ancient Cuirass': [S('shop', 'akkalalab', 'Crafted by Robbie\u2019s Ancient Oven (Cherry) at the Akkala Ancient Tech Lab.', 'Fabriqué par le four antique (Cherry) du laboratoire antique d\u2019Akkala.', 2000, mats=[['Ancient Gear', 20], ['Ancient Screw', 5], ['Ancient Core', 3]])],
    'Ancient Greaves': [S('shop', 'akkalalab', 'Crafted by Robbie\u2019s Ancient Oven (Cherry) at the Akkala Ancient Tech Lab.', 'Fabriquées par le four antique (Cherry) du laboratoire antique d\u2019Akkala.', 2000, mats=[['Ancient Gear', 20], ['Ancient Spring', 5], ['Ancient Core', 3]])],
    # ---- Wild
    'Cap of the Wild': [S('quest', 'forgotten', 'Side quest \u201cA Gift from the Monks\u201d: complete all 120 shrines of the base game, then open the middle chest in front of the goddess statue at the back of the Forgotten Temple.', 'Quête \u00ab La récompense des guides \u00bb : terminez les 120 sanctuaires du jeu de base, puis ouvrez le coffre du milieu devant la statue de la déesse au fond du temple oublié.')],
    'Tunic of the Wild': [S('quest', 'forgotten', 'Side quest \u201cA Gift from the Monks\u201d: complete all 120 shrines of the base game, then open the left chest in front of the goddess statue in the Forgotten Temple.', 'Quête \u00ab La récompense des guides \u00bb : terminez les 120 sanctuaires du jeu de base, puis ouvrez le coffre de gauche devant la statue de la déesse du temple oublié.')],
    'Trousers of the Wild': [S('quest', 'forgotten', 'Side quest \u201cA Gift from the Monks\u201d: complete all 120 shrines of the base game, then open the right chest in front of the goddess statue in the Forgotten Temple.', 'Quête \u00ab La récompense des guides \u00bb : terminez les 120 sanctuaires du jeu de base, puis ouvrez le coffre de droite devant la statue de la déesse du temple oublié.')],
    # ---- Dark (Kilton)
    'Dark Hood': [S('shop', 'kilton', 'After freeing all four Divine Beasts. ' + KILTON_EN, 'Après avoir libéré les quatre créatures divines. ' + KILTON_FR, 1999, cur='mon')],
    'Dark Tunic': [S('shop', 'kilton', 'After freeing all four Divine Beasts. ' + KILTON_EN, 'Après avoir libéré les quatre créatures divines. ' + KILTON_FR, 999, cur='mon')],
    'Dark Trousers': [S('shop', 'kilton', 'After freeing all four Divine Beasts. ' + KILTON_EN, 'Après avoir libéré les quatre créatures divines. ' + KILTON_FR, 999, cur='mon')],
    # ---- Salvager (free update)
    'Salvager Headwear': [S('quest', 'salv_head', 'Free-update side quest \u201c[Xenoblade Chronicles 2]\u201d: at night, look at the southern sky from the middle of the Bridge of Hylia; a chest crashes on the south shore of Lake Hylia.', 'Quête de la mise à jour gratuite \u00ab [Xenoblade Chronicles 2] \u00bb : la nuit, regardez le ciel au sud depuis le milieu du viaduc d\u2019Hylia ; un coffre s\u2019écrase sur la rive sud du lac Hylia.'), GRANTE(**GRANTE_DLC)],
    'Salvager Vest': [S('quest', 'salv_body', 'Free-update side quest \u201c[Xenoblade Chronicles 2]\u201d: at night, look at the eastern sky from the left eye of Skull Lake; a chest crashes in the Akkala Wilds.', 'Quête de la mise à jour gratuite \u00ab [Xenoblade Chronicles 2] \u00bb : la nuit, regardez le ciel à l\u2019est depuis l\u2019œil gauche de l\u2019étang du Crâne ; un coffre s\u2019écrase dans les alpages d\u2019Akkala.'), GRANTE(**GRANTE_DLC)],
    'Salvager Trousers': [S('quest', 'salv_legs', 'Free-update side quest \u201c[Xenoblade Chronicles 2]\u201d: at night, look at the southeastern sky from Hebra Peak; a chest crashes on a plateau south of Hebra East Summit.', 'Quête de la mise à jour gratuite \u00ab [Xenoblade Chronicles 2] \u00bb : la nuit, regardez le ciel au sud-est depuis le point culminant d\u2019Hébra ; un coffre s\u2019écrase sur un plateau au sud du pic est d\u2019Hébra.'), GRANTE(**GRANTE_DLC)],
    # ---- Collections
    "Champion's Tunic": [S('gift', 'impa', 'Given by Impa in Kakariko Village once you have recovered at least one of Link\u2019s memories (main quest \u201cCaptured Memories\u201d).', 'Offerte par Impa au village de Cocorico dès que vous avez retrouvé au moins un souvenir (quête principale \u00ab Des photos, des souvenirs \u00bb).')],
    'Thunder Helm': [S('quest', 'yigahideout', 'Main quest \u201cDivine Beast Vah Naboris\u201d: recovered from Master Kohga\u2019s chest at the end of the Yiga Clan Hideout. Riju lends it back after Vah Naboris is freed. Counts as Gerudo headwear.', 'Quête principale \u00ab La créature divine Vah\u2019Naboris \u00bb : récupéré dans le coffre du grand Kohga au fond du repaire des Yigas. Riju vous le confie après la libération de Vah\u2019Naboris. Compte comme couvre-chef gerudo.')],
    'Old Shirt': [S('start', 'resurrection', 'Stone chest in the Shrine of Resurrection, where the game begins.', 'Coffre de pierre dans le sanctuaire de la Renaissance, au tout début du jeu.'), GRANTE(50, 'the town is finished', 'la fin du village')],
    'Well-Worn Trousers': [S('start', 'resurrection', 'Stone chest in the Shrine of Resurrection, where the game begins.', 'Coffre de pierre dans le sanctuaire de la Renaissance, au tout début du jeu.'), GRANTE(50, 'the town is finished', 'la fin du village')],
    'Warm Doublet': [
        S('gift', 'oldmancabin', 'Given by the Old Man on the Great Plateau (bring him Spicy Meat and Seafood Fry, or meet him on top of Mount Hylia). Otherwise left in a chest in his cabin.', 'Offert par le vieil homme du plateau du Prélude (cuisinez-lui le plat épicé de viande et de poisson qu\u2019il demande, ou rejoignez-le au sommet du mont Hylia). Sinon il le laisse dans un coffre de sa cabane.'),
        S('shop', 'ventest', 'Also sold at the Ventest Clothing Boutique (Hateno Village).', 'Aussi vendu à la boutique de vêtements d\u2019Elimith.', 80)],
    'Sand Boots': [S('quest', 'gerudotown', 'Side quest \u201cThe Eighth Heroine\u201d (talk to Bozai near Gerudo Town while dressed as a vai): photograph the Statue of the Eighth Heroine in the Gerudo Highlands.', 'Quête \u00ab La huitième héroïne \u00bb (parlez à Tuska près de la cité Gerudo, déguisé en vai) : photographiez la statue de la huitième héroïne dans les hauteurs Gerudos.'), GRANTE(800)],
    'Snow Boots': [S('quest', 'gerudotown', 'Side quest \u201cThe Forgotten Sword\u201d from Bozai (after \u201cThe Eighth Heroine\u201d): find the Eighth Heroine\u2019s lost sword in the Gerudo Highlands and bring him a picture of it.', 'Quête \u00ab L\u2019épée oubliée \u00bb de Tuska (après \u00ab La huitième héroïne \u00bb) : retrouvez l\u2019épée perdue de la huitième héroïne dans les hauteurs Gerudos et rapportez-lui une photo.'), GRANTE(800)],
    'Bokoblin Mask': [S('shop', 'kilton', KILTON_EN, KILTON_FR, 99, cur='mon')],
    'Moblin Mask': [S('shop', 'kilton', 'After freeing one Divine Beast. ' + KILTON_EN, 'Après avoir libéré une créature divine. ' + KILTON_FR, 199, cur='mon')],
    'Lizalfos Mask': [S('shop', 'kilton', 'After freeing two Divine Beasts. ' + KILTON_EN, 'Après avoir libéré deux créatures divines. ' + KILTON_FR, 299, cur='mon')],
    'Lynel Mask': [S('shop', 'kilton', 'After freeing three Divine Beasts. ' + KILTON_EN, 'Après avoir libéré trois créatures divines. ' + KILTON_FR, 999, cur='mon')],
    'Amber Earrings': [S('shop', 'starlight', 'Sold at Starlight Memories, the jewelry shop of Gerudo Town.', 'Vendues à la bijouterie de la cité Gerudo.', 100, mats=[['Amber', 10]])],
    'Opal Earrings': [S('shop', 'starlight', 'Sold at Starlight Memories, the jewelry shop of Gerudo Town.', 'Vendues à la bijouterie de la cité Gerudo.', 200, mats=[['Opal', 8]])],
    'Topaz Earrings': [S('shop', 'starlight', 'Sold at Starlight Memories, the jewelry shop of Gerudo Town.', 'Vendues à la bijouterie de la cité Gerudo.', 500, mats=[['Topaz', 5]])],
    'Ruby Circlet': [S('shop', 'starlight', 'Sold at Starlight Memories, the jewelry shop of Gerudo Town.', 'Vendu à la bijouterie de la cité Gerudo.', 500, mats=[['Ruby', 3]])],
    'Sapphire Circlet': [S('shop', 'starlight', 'Sold at Starlight Memories, the jewelry shop of Gerudo Town.', 'Vendu à la bijouterie de la cité Gerudo.', 800, mats=[['Sapphire', 3]])],
    'Diamond Circlet': [
        S('chest', 'lomeiisland', 'Free: chest in the underground chamber of Lomei Labyrinth Island \u2014 opening it wakes up the decayed Guardians around you!', 'Gratuit : coffre dans la salle souterraine de l\u2019île d\u2019Edal \u2014 l\u2019ouvrir réveille les Gardiens alentour !'),
        S('shop', 'starlight', 'Sold at Starlight Memories, the jewelry shop of Gerudo Town.', 'Vendu à la bijouterie de la cité Gerudo.', 1500, mats=[['Diamond', 3]])],
    # ---- DLC 1 (The Master Trials)
    'Phantom Helmet': [S('chest', 'coliseum', MISKO1_EN + '\u201cEX Treasure: Phantasma\u201d \u2014 the chest is buried by a wall on the ground floor of the Coliseum Ruins. ' + MAGNESIS_EN, MISKO1_FR + '\u00ab EX Le trésor spectral \u00bb \u2014 le coffre est enterré contre un mur au rez-de-chaussée des ruines de l\u2019amphithéâtre. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    'Phantom Armor': [S('chest', 'sacredground', MISKO1_EN + '\u201cEX Treasure: Phantasma\u201d \u2014 the chest is buried in the southeast of the Sacred Ground Ruins. ' + MAGNESIS_EN, MISKO1_FR + '\u00ab EX Le trésor spectral \u00bb \u2014 le coffre est enterré au sud-est des ruines du sanctuaire sacré. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    'Phantom Greaves': [S('chest', 'garrison', MISKO1_EN + '\u201cEX Treasure: Phantasma\u201d \u2014 the chest is buried in the southeast of the Hyrule Garrison Ruins, near a broken Guardian. ' + MAGNESIS_EN, MISKO1_FR + '\u00ab EX Le trésor spectral \u00bb \u2014 le coffre est enterré au sud-est des ruines du camp militaire, près d\u2019un Gardien en ruine. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    "Tingle's Hood": [S('chest', 'exchange', MISKO1_EN + '\u201cEX Treasure: Fairy Clothes\u201d \u2014 the chest is stuck in the ground of the Exchange Ruins. ' + MAGNESIS_EN, MISKO1_FR + '\u00ab EX Le vert trésor des fées \u00bb \u2014 le coffre est planté dans le sol de la vieille place des commerces. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    "Tingle's Shirt": [S('chest', 'prison', MISKO1_EN + '\u201cEX Treasure: Fairy Clothes\u201d \u2014 the chest is buried in the Castle Town Prison ruins. ' + MAGNESIS_EN, MISKO1_FR + '\u00ab EX Le vert trésor des fées \u00bb \u2014 le coffre est enterré dans les ruines de la prison. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    "Tingle's Tights": [S('chest', 'mabe', MISKO1_EN + '\u201cEX Treasure: Fairy Clothes\u201d \u2014 the chest is buried in the Mabe Village Ruins. ' + MAGNESIS_EN, MISKO1_FR + '\u00ab EX Le vert trésor des fées \u00bb \u2014 le coffre est enterré dans l\u2019ancienne cité des Mouettes. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    "Majora's Mask (Item)": [S('chest', 'kolomo', MISKO1_EN + '\u201cEX Treasure: Ancient Mask\u201d \u2014 the chest is hidden in the Kolomo Garrison Ruins.', MISKO1_FR + '\u00ab EX Le masque ancien \u00bb \u2014 le coffre est caché dans l\u2019ancienne garnison de Comolo.'), GRANTE(**GRANTE_DLC)],
    "Midna's Helmet": [S('chest', 'sagetemple', MISKO1_EN + '\u201cEX Treasure: Twilight Relic\u201d \u2014 the chest is buried in the Sage Temple Ruins. ' + MAGNESIS_EN, MISKO1_FR + '\u00ab EX Trésor du Crépuscule \u00bb \u2014 le coffre est enterré dans les ruines du temple des Sages. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    'Korok Mask': [S('chest', 'lostwoods', 'DLC side quest \u201cEX Strange Mask Rumors\u201d (read the Super Rumor Mill V1 at Woodland Stable): chest hidden in the mouth of a hollow tree, south of the two torches at the Lost Woods entrance.', 'Quête du DLC \u00ab EX Un drôle de masque \u00bb (lisez \u00ab Bourgette sait tout \u00bb spécial n\u00b01 au relais de la forêt) : coffre caché dans la bouche d\u2019un arbre creux, au sud des deux torches à l\u2019entrée des Bois Perdus.'), GRANTE(**GRANTE_DLC)],
    'Nintendo Switch Shirt': [S('chest', 'easternabbey', 'Expansion Pass bonus: chest on top of a wall of the Eastern Abbey, on the Great Plateau.', 'Bonus du Pass d\u2019extension : coffre au sommet d\u2019un mur des ruines du temple de l\u2019est, sur le plateau du Prélude.'), GRANTE(**GRANTE_DLC)],
    # ---- DLC 2 (The Champions' Ballad)
    'Royal Guard Cap': [S('chest', 'castle_hall', 'DLC side quest \u201cEX Royal Guard Rumors\u201d (read the Super Rumor Mill V4 at Riverside Stable): chest in the Champions\u2019 Hall, second floor of Hyrule Castle\u2019s sanctum.', 'Quête du DLC \u00ab EX L\u2019uniforme de la garde \u00bb (lisez \u00ab Bourgette sait tout \u00bb spécial n\u00b04 au relais de la rivière) : coffre dans la salle des Prodiges, au 1er étage des quartiers principaux du château d\u2019Hyrule.'), GRANTE(**GRANTE_DLC)],
    'Royal Guard Uniform': [S('chest', 'castle_corridor', 'DLC side quest \u201cEX Royal Guard Rumors\u201d: chest behind a bombable wall in the castle corridors, near the Dining Hall of Hyrule Castle.', 'Quête du DLC \u00ab EX L\u2019uniforme de la garde \u00bb : coffre derrière un mur fissuré (à faire exploser) dans les couloirs, près de la grand-salle du château.'), GRANTE(**GRANTE_DLC)],
    'Royal Guard Boots': [S('chest', 'castle_dining', 'DLC side quest \u201cEX Royal Guard Rumors\u201d: chest in the Dining Hall of Hyrule Castle.', 'Quête du DLC \u00ab EX L\u2019uniforme de la garde \u00bb : coffre dans la grand-salle du château d\u2019Hyrule.'), GRANTE(**GRANTE_DLC)],
    'Phantom Ganon Skull': [S('chest', 'corta', MISKO2_EN + '\u201cEX Treasure: Dark Armor\u201d \u2014 the chest is submerged under the highest of the three waterfalls flowing from Corta Lake to Lake Floria. ' + MAGNESIS_EN, MISKO2_FR + '\u00ab EX L\u2019armure de l\u2019au-delà \u00bb \u2014 le coffre est immergé sous la plus haute des trois cascades entre le lac de Lute et le lac Faroria. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    'Phantom Ganon Armor': [S('chest', 'sarjon', MISKO2_EN + '\u201cEX Treasure: Dark Armor\u201d \u2014 the chest is submerged in the Floria River under Sarjon Bridge. ' + MAGNESIS_EN, MISKO2_FR + '\u00ab EX L\u2019armure de l\u2019au-delà \u00bb \u2014 le coffre est immergé dans la Faroria sous le pont de Churigen. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    'Phantom Ganon Greaves': [S('chest', 'ebara', MISKO2_EN + '\u201cEX Treasure: Dark Armor\u201d \u2014 the chest is buried near the broken bird statue of Ebara Forest. ' + MAGNESIS_EN, MISKO2_FR + '\u00ab EX L\u2019armure de l\u2019au-delà \u00bb \u2014 le coffre est enterré près de la statue d\u2019oiseau brisée de la forêt d\u2019Escara. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    "Ravio's Hood": [S('chest', 'springcourage', MISKO2_EN + '\u201cEX Treasure: Merchant Hood\u201d \u2014 the chest is buried under the right hand of the dragon statue at the Spring of Courage. ' + MAGNESIS_EN, MISKO2_FR + '\u00ab EX La capuche mercantile \u00bb \u2014 le coffre est enterré sous la main droite de la statue du dragon à la source du Courage. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    "Zant's Helmet": [S('chest', 'tobio', MISKO2_EN + '\u201cEX Treasure: Usurper King\u201d \u2014 the chest is buried between two dead trees in the bog of Tobio\u2019s Hollow. ' + MAGNESIS_EN, MISKO2_FR + '\u00ab EX Casque de l\u2019Usurpateur \u00bb \u2014 le coffre est enterré entre deux arbres morts, dans le marais du val du Pli. ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    'Island Lobster Shirt': [S('chest', 'coralake', MISKO2_EN + '\u201cEX Treasure: Garb of Winds\u201d \u2014 the chest lies in the water beneath the alcove at Cora Lake (mouth of the Menoat River). ' + MAGNESIS_EN, MISKO2_FR + '\u00ab EX L\u2019habit bleu du vent \u00bb \u2014 le coffre est dans l\u2019eau sous l\u2019alcôve du lac Ori (embouchure de la Menoat). ' + MAGNESIS_FR), GRANTE(**GRANTE_DLC)],
    # ---- amiibo
    'Cap of Time': [AMIIBO('Link (Ocarina of Time)', 'Link (Ocarina of Time)')],
    'Tunic of Time': [AMIIBO('Link (Ocarina of Time)', 'Link (Ocarina of Time)')],
    'Trousers of Time': [AMIIBO('Link (Ocarina of Time)', 'Link (Ocarina of Time)')],
    'Cap of the Wind': [AMIIBO('Toon Link (The Wind Waker)', 'Link cartoon (The Wind Waker)')],
    'Tunic of the Wind': [AMIIBO('Toon Link (The Wind Waker)', 'Link cartoon (The Wind Waker)')],
    'Trousers of the Wind': [AMIIBO('Toon Link (The Wind Waker)', 'Link cartoon (The Wind Waker)')],
    'Cap of Twilight': [AMIIBO('Link (Twilight Princess) or Super Smash Bros. Link', 'Link (Twilight Princess) ou Link Super Smash Bros.')],
    'Tunic of Twilight': [AMIIBO('Link (Twilight Princess) or Super Smash Bros. Link', 'Link (Twilight Princess) ou Link Super Smash Bros.')],
    'Trousers of Twilight': [AMIIBO('Link (Twilight Princess) or Super Smash Bros. Link', 'Link (Twilight Princess) ou Link Super Smash Bros.')],
    'Cap of the Sky': [AMIIBO('Link (Skyward Sword)', 'Link (Skyward Sword)')],
    'Tunic of the Sky': [AMIIBO('Link (Skyward Sword)', 'Link (Skyward Sword)')],
    'Trousers of the Sky': [AMIIBO('Link (Skyward Sword)', 'Link (Skyward Sword)')],
    'Cap of the Hero': [AMIIBO('8-bit Link (The Legend of Zelda)', 'Link 8-bit (The Legend of Zelda)')],
    'Tunic of the Hero': [AMIIBO('8-bit Link (The Legend of Zelda)', 'Link 8-bit (The Legend of Zelda)')],
    'Trousers of the Hero': [AMIIBO('8-bit Link (The Legend of Zelda)', 'Link 8-bit (The Legend of Zelda)')],
    'Fierce Deity Mask': [AMIIBO('Link (Majora\u2019s Mask)', 'Link (Majora\u2019s Mask)')],
    'Fierce Deity Armor': [AMIIBO('Link (Majora\u2019s Mask)', 'Link (Majora\u2019s Mask)')],
    'Fierce Deity Boots': [AMIIBO('Link (Majora\u2019s Mask)', 'Link (Majora\u2019s Mask)')],
    "Sheik's Mask": [AMIIBO('Sheik (Super Smash Bros.)', 'Sheik (Super Smash Bros.)')],
    'Vah Ruta Divine Helm': [AMIIBO('Mipha (Champions)', 'Mipha (Prodiges)')],
    'Vah Medoh Divine Helm': [AMIIBO('Revali (Champions)', 'Revali (Prodiges)')],
    'Vah Rudania Divine Helm': [AMIIBO('Daruk (Champions)', 'Daruk (Prodiges)')],
    'Vah Naboris Divine Helm': [AMIIBO('Urbosa (Champions)', 'Urbosa (Prodiges)')],
}

# DLC membership (1 = The Master Trials, 2 = The Champions' Ballad, 'pass' = Expansion Pass bonus)
DLC = {
    1: ['Phantom Helmet', 'Phantom Armor', 'Phantom Greaves', "Tingle's Hood", "Tingle's Shirt", "Tingle's Tights",
        "Majora's Mask (Item)", "Midna's Helmet", 'Korok Mask'],
    2: ['Royal Guard Cap', 'Royal Guard Uniform', 'Royal Guard Boots', 'Phantom Ganon Skull', 'Phantom Ganon Armor',
        'Phantom Ganon Greaves', "Ravio's Hood", "Zant's Helmet", 'Island Lobster Shirt'],
    'pass': ['Nintendo Switch Shirt'],
}

# ---------------------------------------------------------------- sets
# (id, english, french, category, bonus key|None, bonus needs ★★ on each piece?, pieces [head, body, legs])
SETS = [
    ('hylian', 'Hylian Set', 'Tenue hylienne', 'base', None, False, ['Hylian Hood', 'Hylian Tunic', 'Hylian Trousers']),
    ('soldier', "Soldier's Set", 'Tenue de soldat', 'base', None, False, ["Soldier's Helm", "Soldier's Armor", "Soldier's Greaves"]),
    ('stealth', 'Stealth Set', 'Tenue furtive', 'base', 'b_night', True, ['Stealth Mask', 'Stealth Chest Guard', 'Stealth Tights']),
    ('climbing', 'Climbing Set', 'Tenue d\u2019escalade', 'base', 'b_climbjump', True, ["Climber's Bandanna", 'Climbing Gear', 'Climbing Boots']),
    ('snowquill', 'Snowquill Set', 'Tenue duveteuse piaf', 'base', 'b_unfreeze', True, ['Snowquill Headdress', 'Snowquill Tunic', 'Snowquill Trousers']),
    ('desertvoe', 'Desert Voe Set', 'Tenue des sablons', 'base', 'b_shockres', True, ['Desert Voe Headband', 'Desert Voe Spaulder', 'Desert Voe Trousers']),
    ('gerudo', 'Gerudo Set', 'Tenue de damoiselle', 'base', 'b_heat', False, ['Gerudo Veil', 'Gerudo Top', 'Gerudo Sirwal']),
    ('flamebreaker', 'Flamebreaker Set', 'Tenue de pierre', 'base', 'b_fireproof', True, ['Flamebreaker Helm', 'Flamebreaker Armor', 'Flamebreaker Boots']),
    ('rubber', 'Rubber Set', 'Tenue isolante', 'base', 'b_unshock', True, ['Rubber Helm', 'Rubber Armor', 'Rubber Tights']),
    ('zora', 'Zora Set', 'Tenue zora', 'base', 'b_swimdash', True, ['Zora Helm', 'Zora Armor', 'Zora Greaves']),
    ('radiant', 'Radiant Set', 'Tenue nox', 'base', 'b_bone', True, ['Radiant Mask', 'Radiant Shirt', 'Radiant Tights']),
    ('barbarian', 'Barbarian Set', 'Tenue barbare', 'base', 'b_charge', True, ['Barbarian Helm', 'Barbarian Armor', 'Barbarian Leg Wraps']),
    ('ancient', 'Ancient Set', 'Tenue archéonique', 'base', 'b_ancient', True, ['Ancient Helm', 'Ancient Cuirass', 'Ancient Greaves']),
    ('wild', 'Set of the Wild', 'Tenue des landes', 'base', 'b_beam', True, ['Cap of the Wild', 'Tunic of the Wild', 'Trousers of the Wild']),
    ('dark', 'Dark Set', 'Tenue noire', 'base', 'b_night', False, ['Dark Hood', 'Dark Tunic', 'Dark Trousers']),
    ('salvager', 'Salvager Set', 'Tenue de récupérateur', 'base', None, False, ['Salvager Headwear', 'Salvager Vest', 'Salvager Trousers']),
    # collections
    ('champion', "Champion's Tunic", 'Tunique de Prodige', 'collection', None, False, ["Champion's Tunic"]),
    ('thunder', 'Thunder Helm', 'Masque du tonnerre', 'collection', None, False, ['Thunder Helm']),
    ('jewelry', 'Gerudo Jewelry', 'Bijoux gerudos', 'collection', None, False, ['Amber Earrings', 'Opal Earrings', 'Topaz Earrings', 'Ruby Circlet', 'Sapphire Circlet', 'Diamond Circlet']),
    ('boots', 'Sand & Snow Boots', 'Bottes des sables et de neige', 'collection', None, False, ['Sand Boots', 'Snow Boots']),
    ('masks', 'Monster Masks', 'Masques de monstres', 'collection', None, False, ['Bokoblin Mask', 'Moblin Mask', 'Lizalfos Mask', 'Lynel Mask']),
    ('starter', 'Starter Clothes', 'Vêtements de départ', 'collection', None, False, ['Old Shirt', 'Well-Worn Trousers', 'Warm Doublet']),
    # DLC
    ('phantom', 'Phantom Set', 'Tenue de Spectre', 'dlc', None, False, ['Phantom Helmet', 'Phantom Armor', 'Phantom Greaves']),
    ('tingle', "Tingle's Set", 'Tenue de Tingle', 'dlc', 'b_night', False, ["Tingle's Hood", "Tingle's Shirt", "Tingle's Tights"]),
    ('trialsrelics', 'Master Trials Relics', 'Reliques des Épreuves légendaires', 'dlc', None, False, ["Majora's Mask (Item)", "Midna's Helmet", 'Korok Mask', 'Nintendo Switch Shirt']),
    ('royalguard', 'Royal Guard Set', 'Tenue de garde royal', 'dlc', 'b_charge', False, ['Royal Guard Cap', 'Royal Guard Uniform', 'Royal Guard Boots']),
    ('phantomganon', 'Phantom Ganon Set', 'Tenue spectrale', 'dlc', 'b_bone', False, ['Phantom Ganon Skull', 'Phantom Ganon Armor', 'Phantom Ganon Greaves']),
    ('balladrelics', "Champions' Ballad Relics", 'Reliques de l\u2019Ode aux Prodiges', 'dlc', None, False, ["Ravio's Hood", "Zant's Helmet", 'Island Lobster Shirt']),
    # amiibo
    ('time', 'Hero of Time Set', 'Tenue du héros du temps', 'amiibo', 'b_beam', True, ['Cap of Time', 'Tunic of Time', 'Trousers of Time']),
    ('wind', 'Hero of Winds Set', 'Tenue du héros du vent', 'amiibo', 'b_beam', True, ['Cap of the Wind', 'Tunic of the Wind', 'Trousers of the Wind']),
    ('twilight', 'Hero of Twilight Set', 'Tenue du héros du crépuscule', 'amiibo', 'b_beam', True, ['Cap of Twilight', 'Tunic of Twilight', 'Trousers of Twilight']),
    ('sky', 'Hero of the Sky Set', 'Tenue du héros du ciel', 'amiibo', 'b_beam', True, ['Cap of the Sky', 'Tunic of the Sky', 'Trousers of the Sky']),
    ('hero', 'Hero Set', 'Tenue du Prélude', 'amiibo', 'b_beam', True, ['Cap of the Hero', 'Tunic of the Hero', 'Trousers of the Hero']),
    ('fiercedeity', 'Fierce Deity Set', 'Tenue du Dieu démon', 'amiibo', 'b_charge', True, ['Fierce Deity Mask', 'Fierce Deity Armor', 'Fierce Deity Boots']),
    ('divine', 'Divine Helms', 'Heaumes divins', 'amiibo', None, False, ['Vah Ruta Divine Helm', 'Vah Medoh Divine Helm', 'Vah Rudania Divine Helm', 'Vah Naboris Divine Helm']),
    ('sheik', "Sheik's Mask", 'Masque de Sheik', 'amiibo', None, False, ["Sheik's Mask"]),
]

# short notes shown on some set pages
SET_NOTES = {
    'gerudo': ('Wear it (or any vai disguise) to enter Gerudo Town. Cannot be upgraded.',
               'Portez-la (ou tout déguisement de vai) pour entrer dans la cité Gerudo. Non améliorable.'),
    'ancient': ('Any Divine Helm (amiibo) can replace the Ancient Helm to complete the set bonus.',
                'N\u2019importe quel heaume divin (amiibo) peut remplacer le casque archéonique pour le bonus de tenue.'),
    'stealth': ('Sheik\u2019s Mask (amiibo) also counts as the head piece of this set.',
                'Le masque de Sheik (amiibo) compte aussi comme pièce de tête de cette tenue.'),
    'divine': ('Each helm counts as the head piece of the Ancient Set.',
               'Chaque heaume compte comme pièce de tête de la tenue archéonique.'),
    'sheik': ('Counts as the head piece of the Stealth Set.', 'Compte comme pièce de tête de la tenue furtive.'),
    'wild': ('Reward for completing every shrine \u2014 the strongest armor of the base game.',
             'Récompense pour avoir terminé tous les sanctuaires \u2014 la meilleure armure du jeu de base.'),
    'dark': ('Not upgradable. People get scared when they see you wearing it.',
             'Non améliorable. Les villageois ont peur en vous voyant la porter.'),
    'tingle': ('Not upgradable. People get scared when they see you wearing it.',
               'Non améliorable. Les villageois ont peur en vous voyant la porter.'),
    'phantomganon': ('Not upgradable. Stal monsters will not attack you; villagers get scared.',
                     'Non améliorable. Les monstres Stal ne vous attaquent pas ; les villageois ont peur.'),
    'masks': ('Each mask makes one kind of monster ignore you \u2014 until another monster spots you.',
              'Chaque masque fait qu\u2019un type de monstre vous ignore \u2014 jusqu\u2019à ce qu\u2019un autre monstre vous repère.'),
    'boots': ('Count as Gerudo footwear: wear them with the Gerudo Veil/Top to enter Gerudo Town.',
              'Comptent comme chaussures gerudos : avec le voile ou le corsage, elles permettent d\u2019entrer dans la cité.'),
    'salvager': ('Free update (Xenoblade Chronicles 2 collaboration). Not upgradable.',
                 'Mise à jour gratuite (collaboration Xenoblade Chronicles 2). Non améliorable.'),
    'royalguard': ('Not upgradable, but the full set immediately gives its bonus.',
                   'Non améliorable, mais la tenue complète donne son bonus tout de suite.'),
}

# ---------------------------------------------------------------- materials
# name: (category, english where, french where)
MAT_WHERE = {
    # monster parts
    'Bokoblin Horn': ('monster', 'Dropped by Bokoblins, the most common monsters of Hyrule (Hyrule Field, Great Plateau, everywhere).', 'Laissée par les Bokoblins, les monstres les plus courants d\u2019Hyrule (plaine d\u2019Hyrule, plateau du Prélude, partout).'),
    'Bokoblin Fang': ('monster', 'Dropped by Bokoblins all over Hyrule; blue, black and silver ones drop it more often.', 'Laissé par les Bokoblins dans tout Hyrule ; plus souvent par les bleus, noirs et d\u2019argent.'),
    'Bokoblin Guts': ('monster', 'Rarer drop from Bokoblins, mostly black and silver ones.', 'Butin plus rare des Bokoblins, surtout des noirs et d\u2019argent.'),
    'Moblin Horn': ('monster', 'Dropped by Moblins (big spear-wielding monsters), common in Hyrule Field, Lanayru and Akkala.', 'Laissée par les Moblins (grands monstres à lance), fréquents dans la plaine d\u2019Hyrule, à Lanelle et à Akkala.'),
    'Moblin Fang': ('monster', 'Dropped by Moblins; blue, black and silver Moblins drop it more often.', 'Laissé par les Moblins ; plus souvent par les bleus, noirs et d\u2019argent.'),
    'Moblin Guts': ('monster', 'Rarer drop from Moblins, mostly black and silver ones.', 'Butin plus rare des Moblins, surtout des noirs et d\u2019argent.'),
    'Lizalfos Horn': ('monster', 'Dropped by Lizalfos, common near water: Lanayru Wetlands, Faron, around Zora\u2019s Domain.', 'Laissée par les Lézalfos, fréquents près de l\u2019eau : marécages de Lanelle, Firone, autour du domaine Zora.'),
    'Lizalfos Talon': ('monster', 'Dropped by Lizalfos (Lanayru, Faron, Necluda).', 'Laissée par les Lézalfos (Lanelle, Firone, Necluda).'),
    'Lizalfos Tail': ('monster', 'Dropped by Lizalfos (Lanayru, Faron, Necluda); stronger ones drop it more often.', 'Laissée par les Lézalfos (Lanelle, Firone, Necluda) ; plus souvent par les plus forts.'),
    'Red Lizalfos Tail': ('monster', 'Dropped by Fire-Breath Lizalfos in Eldin, around Death Mountain.', 'Laissée par les Lézalfos de feu d\u2019Ordinn, autour de la Montagne de la Mort.'),
    'Icy Lizalfos Tail': ('monster', 'Dropped by Ice-Breath Lizalfos in Hebra, Tabantha and the Gerudo Highlands.', 'Laissée par les Lézalfos de glace d\u2019Hébra, de Tabanta et des hauteurs Gerudos.'),
    'Yellow Lizalfos Tail': ('monster', 'Dropped by Electric Lizalfos (Gerudo Desert, Akkala, Faron).', 'Laissée par les Lézalfos électriques (désert Gerudo, Akkala, Firone).'),
    'Lynel Horn': ('monster', 'Dropped by Lynels, the toughest wild monsters \u2014 e.g. on Ploymus Mountain (Lanayru) or in the Coliseum Ruins.', 'Laissée par les Lynels, les monstres les plus redoutables \u2014 par exemple au mont de la Foudre (Lanelle) ou dans les ruines de l\u2019amphithéâtre.'),
    'Lynel Hoof': ('monster', 'Dropped by Lynels (Ploymus Mountain, Coliseum Ruins, Hebra, Gerudo Highlands, Akkala...).', 'Laissé par les Lynels (mont de la Foudre, ruines de l\u2019amphithéâtre, Hébra, hauteurs Gerudos, Akkala...).'),
    'Lynel Guts': ('monster', 'Rare drop from Lynels; white-maned and silver Lynels drop it more often. The most demanded monster part!', 'Butin rare des Lynels ; plus fréquent chez les Lynels blancs et d\u2019argent. La pièce de monstre la plus demandée !'),
    'Hinox Toenail': ('monster', 'Dropped by Hinoxes, the one-eyed giants sleeping in the wild (about 40 in Hyrule).', 'Laissé par les Hinox, ces cyclopes géants qui dorment dans la nature (une quarantaine en Hyrule).'),
    'Hinox Tooth': ('monster', 'Dropped by Hinoxes (about 40 across Hyrule).', 'Laissée par les Hinox (une quarantaine en Hyrule).'),
    'Hinox Guts': ('monster', 'Dropped by Hinoxes; black Hinoxes and Stalnoxes drop more.', 'Laissé par les Hinox ; les Hinox noirs et les Stalhinox en donnent davantage.'),
    'Molduga Fin': ('monster', 'Dropped by Moldugas, the sand whales of the Gerudo Desert (4 of them).', 'Laissé par les Moldarquors, les baleines des sables du désert Gerudo (il y en a 4).'),
    'Molduga Guts': ('monster', 'Dropped by Moldugas in the Gerudo Desert.', 'Laissé par les Moldarquors du désert Gerudo.'),
    'Keese Wing': ('monster', 'Dropped by Keese (bats) \u2014 at night and in caves everywhere.', 'Laissée par les chauves-souris (Keese) \u2014 la nuit et dans les grottes, partout.'),
    'Keese Eyeball': ('monster', 'Dropped by Keese (bats), most often at night.', 'Laissé par les chauves-souris (Keese), surtout la nuit.'),
    'Fire Keese Wing': ('monster', 'Dropped by Fire Keese in Eldin (Death Mountain), mostly at night.', 'Laissée par les chauves-souris de feu d\u2019Ordinn (Montagne de la Mort), surtout la nuit.'),
    'Ice Keese Wing': ('monster', 'Dropped by Ice Keese in Hebra and the snowy mountains, mostly at night.', 'Laissée par les chauves-souris de glace d\u2019Hébra et des montagnes enneigées, surtout la nuit.'),
    'Electric Keese Wing': ('monster', 'Dropped by Electric Keese in the Gerudo Desert and Highlands, mostly at night.', 'Laissée par les chauves-souris électriques du désert et des hauteurs Gerudos, surtout la nuit.'),
    'Chuchu Jelly': ('monster', 'Dropped by Chuchus (slimes) everywhere \u2014 they hide in the grass.', 'Laissée par les Chuchus, cachés dans l\u2019herbe un peu partout.'),
    'Red Chuchu Jelly': ('monster', 'Dropped by Fire Chuchus (Eldin) \u2014 or burn some normal Chuchu Jelly.', 'Laissée par les Chuchus de feu (Ordinn) \u2014 ou faites brûler de la gelée chuchu normale.'),
    'White Chuchu Jelly': ('monster', 'Dropped by Ice Chuchus (Hebra, Tabantha) \u2014 or freeze some normal Chuchu Jelly.', 'Laissée par les Chuchus de glace (Hébra, Tabanta) \u2014 ou gelez de la gelée chuchu normale.'),
    'Yellow Chuchu Jelly': ('monster', 'Dropped by Electric Chuchus (Gerudo, Faron, Akkala) \u2014 or shock some normal Chuchu Jelly.', 'Laissée par les Chuchus électriques (Gerudo, Firone, Akkala) \u2014 ou électrisez de la gelée chuchu normale.'),
    'Octorok Tentacle': ('monster', 'Dropped by Octoroks in lakes, rivers, forests and rocky areas.', 'Laissé par les Octoroks des lacs, rivières, forêts et zones rocheuses.'),
    'Octorok Eyeball': ('monster', 'Dropped by Octoroks (all kinds).', 'Laissé par les Octoroks (toutes espèces).'),
    'Octo Balloon': ('monster', 'Dropped by Octoroks (all kinds).', 'Laissée par les Octoroks (toutes espèces).'),
    # ancient
    'Ancient Screw': ('ancient', 'Dropped by Guardians: Guardian Scouts in shrines, Stalkers and Skywatchers outside.', 'Laissée par les Gardiens : Nano Gardiens des sanctuaires, Gardiens à pied et Gardiens volants.'),
    'Ancient Spring': ('ancient', 'Dropped by Guardians (shrine Scouts, Stalkers, Skywatchers).', 'Laissé par les Gardiens (Nano Gardiens des sanctuaires, Gardiens à pied, Gardiens volants).'),
    'Ancient Gear': ('ancient', 'Dropped by Guardians (shrine Scouts, Stalkers, Skywatchers).', 'Laissé par les Gardiens (Nano Gardiens des sanctuaires, Gardiens à pied, Gardiens volants).'),
    'Ancient Shaft': ('ancient', 'Dropped by Guardians, more often by the stronger ones.', 'Laissé par les Gardiens, plus souvent par les plus forts.'),
    'Ancient Core': ('ancient', 'Dropped by Guardian Stalkers and Skywatchers and by the strongest shrine Scouts; also in some chests.', 'Laissé par les Gardiens à pied et volants et par les Nano Gardiens les plus forts ; aussi dans certains coffres.'),
    'Giant Ancient Core': ('ancient', 'Rare drop from Guardian Stalkers and Skywatchers; a few are hidden in chests.', 'Butin rare des Gardiens à pied et volants ; quelques-uns sont cachés dans des coffres.'),
    # dragons
    "Dinraal's Scale": ('dragon', 'Shoot an arrow at Dinraal, the fire dragon flying over Eldin and Akkala.', 'Tirez une flèche sur Ordrac, le dragon de feu qui survole Ordinn et Akkala.'),
    "Dinraal's Claw": ('dragon', 'Shoot Dinraal\u2019s claws with an arrow (fire dragon, Eldin and Akkala).', 'Tirez sur les griffes d\u2019Ordrac (dragon de feu, Ordinn et Akkala).'),
    "Shard of Dinraal's Fang": ('dragon', 'Shoot Dinraal\u2019s mouth with an arrow (fire dragon, Eldin and Akkala).', 'Tirez dans la gueule d\u2019Ordrac (dragon de feu, Ordinn et Akkala).'),
    "Shard of Dinraal's Horn": ('dragon', 'Shoot Dinraal\u2019s horns with an arrow (fire dragon, Eldin and Akkala).', 'Tirez sur les cornes d\u2019Ordrac (dragon de feu, Ordinn et Akkala).'),
    "Naydra's Scale": ('dragon', 'Shoot an arrow at Naydra, the ice dragon of Mount Lanayru (free her from Malice first).', 'Tirez une flèche sur Nedrac, la dragonne de glace de la montagne de Lanelle (libérez-la d\u2019abord du Rancœur).'),
    "Naydra's Claw": ('dragon', 'Shoot Naydra\u2019s claws with an arrow (ice dragon, Mount Lanayru).', 'Tirez sur les griffes de Nedrac (dragonne de glace, montagne de Lanelle).'),
    "Shard of Naydra's Fang": ('dragon', 'Shoot Naydra\u2019s mouth with an arrow (ice dragon, Mount Lanayru).', 'Tirez dans la gueule de Nedrac (dragonne de glace, montagne de Lanelle).'),
    "Shard of Naydra's Horn": ('dragon', 'Shoot Naydra\u2019s horns with an arrow (ice dragon, Mount Lanayru).', 'Tirez sur les cornes de Nedrac (dragonne de glace, montagne de Lanelle).'),
    "Farosh's Scale": ('dragon', 'Shoot an arrow at Farosh, the electric dragon flying over Faron and the Gerudo Highlands.', 'Tirez une flèche sur Rordrac, le dragon électrique qui survole Firone et les hauteurs Gerudos.'),
    "Farosh's Claw": ('dragon', 'Shoot Farosh\u2019s claws with an arrow (electric dragon, Faron and Gerudo).', 'Tirez sur les griffes de Rordrac (dragon électrique, Firone et Gerudo).'),
    "Shard of Farosh's Fang": ('dragon', 'Shoot Farosh\u2019s mouth with an arrow (electric dragon, Faron and Gerudo).', 'Tirez dans la gueule de Rordrac (dragon électrique, Firone et Gerudo).'),
    "Shard of Farosh's Horn": ('dragon', 'Shoot Farosh\u2019s horns with an arrow (electric dragon, Faron and Gerudo).', 'Tirez sur les cornes de Rordrac (dragon électrique, Firone et Gerudo).'),
    # minerals
    'Flint': ('mineral', 'The most common mineral: break any ore deposit.', 'Le minerai le plus courant : cassez n\u2019importe quel gisement.'),
    'Amber': ('mineral', 'Common from ore deposits all over Hyrule.', 'Fréquent dans les gisements de tout Hyrule.'),
    'Opal': ('mineral', 'From ore deposits all over Hyrule (rare ore deposits give more).', 'Dans les gisements de tout Hyrule (les gisements précieux en donnent plus).'),
    'Topaz': ('mineral', 'From ore deposits, especially rare ore deposits.', 'Dans les gisements, surtout les gisements précieux.'),
    'Ruby': ('mineral', 'From ore deposits, especially rare ore deposits (plenty in Eldin).', 'Dans les gisements, surtout les gisements précieux (nombreux à Ordinn).'),
    'Sapphire': ('mineral', 'From ore deposits, especially rare ore deposits (snowy regions).', 'Dans les gisements, surtout les gisements précieux (régions enneigées).'),
    'Diamond': ('mineral', 'Rare: from rare ore deposits, or as a treasure from some Talus and chests.', 'Rare : dans les gisements précieux, sur certains Lithoroks ou dans des coffres.'),
    'Luminous Stone': ('mineral', 'Break the glowing white Luminous Stone deposits \u2014 easy to spot at night.', 'Cassez les gisements nox, blancs et lumineux \u2014 faciles à repérer la nuit.'),
    'Star Fragment': ('mineral', 'Shooting stars fall at night: watch the sky, note where the glowing fragment lands and grab it before dawn.', 'Des étoiles filantes tombent la nuit : surveillez le ciel, repérez où tombe le fragment lumineux et ramassez-le avant l\u2019aube.'),
    # insects & critters
    'Hot-Footed Frog': ('insect', 'Near water and in wet grass (Lanayru Wetlands, Faron), more common when it rains.', 'Près de l\u2019eau et dans l\u2019herbe humide (marécages de Lanelle, Firone), plus fréquente sous la pluie.'),
    'Hightail Lizard': ('insect', 'Runs in the grass of Hyrule Field, Necluda and Faron.', 'Court dans l\u2019herbe de la plaine d\u2019Hyrule, de Necluda et de Firone.'),
    'Fireproof Lizard': ('insect', 'Lives on the hot rocks of Eldin, around Death Mountain.', 'Vit sur les rochers brûlants d\u2019Ordinn, autour de la Montagne de la Mort.'),
    'Smotherwing Butterfly': ('insect', 'Flutters around Eldin (Death Mountain, Goron City area).', 'Volette autour d\u2019Ordinn (Montagne de la Mort, environs du village Goron).'),
    'Energetic Rhino Beetle': ('insect', 'Rare beetle that clings to tree trunks in forests.', 'Scarabée rare accroché aux troncs d\u2019arbres, en forêt.'),
    'Sunset Firefly': ('insect', 'Swarms around Kakariko Village at night.', 'En nuée autour du village de Cocorico la nuit.'),
    # plants & food
    'Warm Safflina': ('plant', 'Grows in the Gerudo Desert and Gerudo Highlands.', 'Pousse dans le désert et les hauteurs Gerudos.'),
    'Silent Princess': ('plant', 'Rare protected flower that grows in a few quiet spots (Lanayru, Central Hyrule, the Great Plateau...).', 'Fleur rare et protégée qui pousse dans quelques coins tranquilles (Lanelle, centre d\u2019Hyrule, plateau du Prélude...).'),
    'Blue Nightshade': ('plant', 'Glowing blue flower, common in Lanayru and around Kakariko \u2014 easy to spot at night.', 'Fleur bleue lumineuse, fréquente à Lanelle et autour de Cocorico \u2014 facile à repérer la nuit.'),
    'Swift Violet': ('plant', 'Grows on cliffs and rock faces: climb to pick it.', 'Pousse sur les falaises et parois rocheuses : grimpez pour la cueillir.'),
    'Swift Carrot': ('plant', 'Grows in Kakariko Village\u2019s gardens and is sold at its general store.', 'Pousse dans les potagers du village de Cocorico et se vend à son épicerie.'),
    'Sunshroom': ('plant', 'Mushroom of cold forests (Hebra, Tabantha).', 'Champignon des forêts froides (Hébra, Tabanta).'),
    'Zapshroom': ('plant', 'Mushroom growing near rocks and cliffs in the mountains.', 'Champignon qui pousse près des rochers et falaises en montagne.'),
    'Rushroom': ('plant', 'Grows on cliffs and rock faces, like Swift Violets.', 'Pousse sur les falaises et parois rocheuses, comme les violettes tempo.'),
    'Silent Shroom': ('plant', 'Glowing mushroom of forests, easier to spot at night (Lost Woods, Faron...).', 'Champignon lumineux des forêts, plus visible la nuit (Bois Perdus, Firone...).'),
    'Voltfruit': ('plant', 'Fruit of the Gerudo Desert cacti \u2014 cut the cactus to get it.', 'Fruit des cactus du désert Gerudo \u2014 coupez le cactus pour l\u2019obtenir.'),
    'Acorn': ('plant', 'Falls from trees when you hit or cut them (forests everywhere).', 'Tombe des arbres quand on les frappe ou les coupe (forêts de partout).'),
    'Courser Bee Honey': ('food', 'Knock down a beehive hanging from a tree (arrow or bomb) \u2014 then run from the bees!', 'Faites tomber une ruche accrochée à un arbre (flèche ou bombe) \u2014 puis fuyez les abeilles !'),
    # fish
    'Hyrule Bass': ('fish', 'Common in rivers and lakes all over Hyrule.', 'Commune dans les rivières et lacs de tout Hyrule.'),
    'Hearty Bass': ('fish', 'Bigger, rarer bass found in lakes and rivers of Necluda and Hyrule Field.', 'Perche plus grosse et plus rare, dans les lacs et rivières de Necluda et de la plaine d\u2019Hyrule.'),
    'Sneaky River Snail': ('fish', 'In rivers and lakes; it glows faintly at night.', 'Dans les rivières et les lacs ; il luit faiblement la nuit.'),
    'Stealthfin Trout': ('fish', 'Glowing trout, easier to spot at night in rivers and ponds.', 'Truite lumineuse, plus facile à repérer la nuit dans les rivières et les étangs.'),
}

# ---------------------------------------------------------------- where materials are
# Which game actors give each material (regexes on the actor name). build_data.py
# counts them per region from tools/cache/material_spawns.json: the objects
# placed on the map, and what each area spawns by itself (weighted by density
# and by how much of the area lies in the region). 'scouts' adds the Guardian
# Scouts of the shrines, counted in the shrine's region.
_BOKO, _MOBLIN = r'Enemy_Bokoblin_(?!Bone)', r'Enemy_Moriblin_(?!Bone)'
_LIZ_ALL, _LIZ = r'Enemy_Lizalfos_(?!Bone)', r'Enemy_Lizalfos_(?!Bone|Fire|Ice|Electric)'
_CHU = r'Enemy_Chuchu_(Junior|Middle|Senior)$'
_GUARD = [r'Enemy_Guardian_(?!Mini)', 'scouts']
MAT_SOURCES = {
    'Bokoblin Horn': [_BOKO], 'Bokoblin Fang': [_BOKO], 'Bokoblin Guts': [_BOKO],
    'Moblin Horn': [_MOBLIN], 'Moblin Fang': [_MOBLIN], 'Moblin Guts': [_MOBLIN],
    'Lizalfos Horn': [_LIZ_ALL], 'Lizalfos Talon': [_LIZ], 'Lizalfos Tail': [_LIZ],
    'Red Lizalfos Tail': [r'Enemy_Lizalfos_Fire'], 'Icy Lizalfos Tail': [r'Enemy_Lizalfos_Ice'],
    'Yellow Lizalfos Tail': [r'Enemy_Lizalfos_Electric'],
    'Lynel Horn': [r'Enemy_Lynel'], 'Lynel Hoof': [r'Enemy_Lynel'], 'Lynel Guts': [r'Enemy_Lynel'],
    'Hinox Toenail': [r'Enemy_Giant'], 'Hinox Tooth': [r'Enemy_Giant'], 'Hinox Guts': [r'Enemy_Giant'],
    'Molduga Fin': [r'Enemy_Sandworm'], 'Molduga Guts': [r'Enemy_Sandworm'],
    'Keese Wing': [r'Enemy_Keese(_AllDay|_Swarm\w*)?$'], 'Keese Eyeball': [r'Enemy_Keese'],
    'Fire Keese Wing': [r'Enemy_Keese_Fire'], 'Ice Keese Wing': [r'Enemy_Keese_Ice'],
    'Electric Keese Wing': [r'Enemy_Keese_Electric'],
    'Chuchu Jelly': [_CHU], 'Red Chuchu Jelly': [r'Enemy_Chuchu_Fire'],
    'White Chuchu Jelly': [r'Enemy_Chuchu_Ice'], 'Yellow Chuchu Jelly': [r'Enemy_Chuchu_Electric'],
    'Octorok Tentacle': [r'Enemy_Octarock'], 'Octorok Eyeball': [r'Enemy_Octarock'], 'Octo Balloon': [r'Enemy_Octarock'],
    'Ancient Screw': _GUARD, 'Ancient Spring': _GUARD, 'Ancient Gear': _GUARD, 'Ancient Shaft': _GUARD,
    'Ancient Core': _GUARD, 'Giant Ancient Core': [r'Enemy_Guardian_(?!Mini)'],
    'Flint': [r'Obj_Mineral_[AB]_'], 'Amber': [r'Obj_Mineral_[AB]_'], 'Opal': [r'Obj_Mineral_[AB]_'],
    'Topaz': [r'Obj_Mineral_B_'], 'Ruby': [r'Obj_Mineral_B_'], 'Sapphire': [r'Obj_Mineral_B_'],
    'Diamond': [r'Obj_Mineral_B_'], 'Luminous Stone': [r'Obj_Mineral_C_'],
    'Hot-Footed Frog': [r'Animal_Insect_A$'], 'Hightail Lizard': [r'Animal_Insect_S$'],
    'Fireproof Lizard': [r'Animal_Insect_X$'], 'Smotherwing Butterfly': [r'Animal_Insect_AB$'],
    'Energetic Rhino Beetle': [r'Animal_Insect_AA$'], 'Sunset Firefly': [r'Animal_Insect_E$'],
    'Warm Safflina': [r'Item_Plant_F$'], 'Silent Princess': [r'Item_Plant_J$'], 'Blue Nightshade': [r'Item_Plant_I$'],
    'Swift Violet': [r'Item_Plant_O$'], 'Swift Carrot': [r'Item_Plant_M$'],
    'Sunshroom': [r'Item_Mushroom_C$'], 'Zapshroom': [r'Item_Mushroom_H$'], 'Rushroom': [r'Item_Mushroom_D$'],
    'Silent Shroom': [r'Item_Mushroom_J$'], 'Voltfruit': [r'Item_Fruit_C$'], 'Acorn': [r'Item_Fruit_K$'],
    'Courser Bee Honey': [r'BeeHome$'],
    'Hyrule Bass': [r'Animal_Fish_A$'], 'Hearty Bass': [r'Animal_Fish_B$'],
    'Sneaky River Snail': [r'Animal_Fish_M$'], 'Stealthfin Trout': [r'Animal_Fish_X$'],
}
# The dragons fly by script, not placement: the regions they roam (Zelda Wiki,
# zelda.fandom.com: Dinraal, Farosh's schedule, Naydra once freed).
_DRAGON = {'Dinraal': ['eldin', 'woodland', 'akkala', 'hebra'],
           'Naydra': ['lanayru', 'hateno'],
           'Farosh': ['faron', 'gerudo', 'lake']}
MAT_REGIONS_FIXED = {f"{part.format(d)}": {r: 1 for r in regs}
                     for d, regs in _DRAGON.items()
                     for part in ["{}'s Scale", "{}'s Claw", "Shard of {}'s Fang", "Shard of {}'s Horn"]}
# Found anywhere whatever the region: shooting stars, any ore deposit, any
# tree, and elemental jelly made from plain Chuchu Jelly (burn, freeze, shock).
MAT_ANYWHERE = {'Star Fragment', 'Flint', 'Amber', 'Opal', 'Acorn',
                'Red Chuchu Jelly', 'White Chuchu Jelly', 'Yellow Chuchu Jelly'}

MAT_ICON_FIX = {
    'Energetic Rhino Beetle': 'Item_InsectGet_AA', 'Fireproof Lizard': 'Item_InsectGet_X',
    'Hightail Lizard': 'Item_InsectGet_S', 'Hot-Footed Frog': 'Item_InsectGet_A',
    'Smotherwing Butterfly': 'Item_InsectGet_AB', 'Sunset Firefly': 'Item_InsectGet_E',
    'Silent Shroom': 'Item_MushroomGet_J', 'Sunshroom': 'Item_MushroomGet_C', 'Zapshroom': 'Item_MushroomGet_H',
    'Courser Bee Honey': 'BeeHome', 'Octo Balloon': 'Item_Enemy_57', 'Acorn': 'Item_Fruit_K',
    'Blue Nightshade': 'Item_PlantGet_I', 'Silent Princess': 'Item_PlantGet_J', 'Rushroom': 'Item_MushroomGet_D',
    'Swift Carrot': 'Item_PlantGet_M', 'Swift Violet': 'Item_PlantGet_O', 'Voltfruit': 'Item_Fruit_C',
    'Warm Safflina': 'Item_PlantGet_F',
}

# ---------------------------------------------------------------- regions
REGION_FR = {
    'Akkala': 'Akkala', 'Central': 'Centre d\u2019Hyrule', 'Dueling Peaks': 'Monts Géminés', 'Eldin': 'Ordinn',
    'Faron': 'Firone', 'Gerudo': 'Hauteurs Gerudos', 'Great Plateau': 'Plateau du Prélude', 'Hateno': 'Elimith',
    'Hebra': 'Hébra', 'Hyrule Castle': 'Château d\u2019Hyrule', 'Lake': 'Lac Hylia', 'Lanayru': 'Lanelle',
    'Ridgeland': 'Collines d\u2019Hyrule', 'Tabantha': 'Tabanta', 'Wasteland': 'Désert Gerudo', 'Woodland': 'Grande forêt d\u2019Hyrule',
}
REGION_EN = {'Central': 'Central Hyrule', 'Lake': 'Lake Hylia', 'Wasteland': 'Gerudo Desert', 'Gerudo': 'Gerudo Highlands', 'Woodland': 'Woodland'}

# Great Fairy Fountains (upgrade armor)
FAIRIES = [
    ('cotera', 'Great Fairy Cotera', 'Grande fée Cotura', [1976, None, 846], 'Just east of Kakariko Village.', 'Juste à l\u2019est du village de Cocorico.'),
    ('kaysa', 'Great Fairy Kaysa', 'Grande fée Caesa', [-3538, None, -746], 'Tabantha, south of Rito Village.', 'Tabanta, au sud du village Piaf.'),
    ('mija', 'Great Fairy Mija', 'Grande fée Mijah', [4111, None, -1378], 'Akkala, near Tarrey Town.', 'Akkala, près du village d\u2019Euzero.'),
    ('tera', 'Great Fairy Tera', 'Grande fée Tera', [-4871, None, 3826], 'Far southwest of the Gerudo Desert.', 'À l\u2019extrême sud-ouest du désert Gerudo.'),
]
