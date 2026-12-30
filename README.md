# Armurerie d'Hyrule (Hyrule Armory)

Application compagnon non officielle pour **The Legend of Zelda: Breath of the Wild**, pour trouver et améliorer toutes les pièces d'armure. Elle fonctionne en français et en anglais, hors ligne, s'installe sur Android et peut aussi tourner sur le PC (dans le hub), synchronisée avec le téléphone.

## Ce qu'elle fait

- **Sets** : les 36 sets du jeu (107 pièces, DLC et amiibo compris), chacun avec ses images. Recherche, filtres (à trouver, complets, suivis). À droite de la recherche, deux boutons : **grille** ou **un set par ligne** (nom, effet, progression et chaque pièce, cochée si trouvée) ; le choix est retenu. On peut cacher un set (bouton œil à droite de « Suivre ce set », dans sa page) et le réafficher (même bouton, en bas de la liste, ou dans Paramètres). La boîte « Collection » ne compte que les sets affichés : 5 sets suivis, tous trouvés, c'est 100 %.
- **Fiche d'une pièce** :
  - défense à chaque niveau, effet et bonus de set ;
  - toutes les façons de l'obtenir : boutique et prix, quête, coffre, amiibo, revente chez Nad ;
  - le lieu sur une mini-carte, avec les **coordonnées X / Y / Z** à copier ;
  - les matériaux de chaque ★ et le total.
- **Carte** : la carte du jeu avec les régions des tours, une épingle par lieu et les Grandes Fées. Touchez une région pour la centrer, voir ses pièces et ouvrir la page de la région ; un bandeau orange signale les matériaux à récolter là, rares ailleurs.
  - **Avant de quitter une région** : sa page liste en haut les **matériaux à récolter ici** pour ce que vous suivez, ceux qu'on ne trouve **que là** (« Seulement ici ») ou dans deux à quatre régions (« Rare ailleurs », avec les autres régions) en premier, avec le nombre qu'il vous manque et un compteur + / −. Les matériaux faciles à trouver ailleurs sont repliés en dessous. Pensé pour jouer sans voyage rapide : on ne repart pas d'Ordinn sans ses papillons ignifuges. L'onglet Matériaux indique aussi la ou les régions des matériaux rares, et la fiche d'un matériau toutes ses régions.
  - Ces régions viennent des données du jeu : les objets placés sur la carte (plantes, champignons, insectes, poissons, filons, monstres) et ce que chaque zone fait apparaître d'elle-même, comptés par région. Les dragons, qui volent selon un horaire, viennent du Zelda Wiki. En bas, les coordonnées suivent la souris (ou le centre de la carte sur un téléphone).
  - Le bouton **« Plus »** ajoute, à la demande : les 136 sanctuaires (DLC compris), les 15 tours, les 900 noix korogu, les relais, les villages, les boutiques et auberges, les laboratoires. Touchez un repère pour ses coordonnées ; les sanctuaires, tours et noix se **cochent**, et chaque région affiche ce qu'il y reste « avant de la quitter ».
  - Deux repères au même endroit (un sanctuaire et une boutique d'armures, une Grande Fée près d'un relais…) s'**écartent** l'un de l'autre, reliés à leur vrai point par un petit trait : chacun se voit et se touche. Recalculé à chaque zoom ; de très loin, ils restent en place.
  - Sur un écran en paysage (PC, hub, tablette), la fiche passe à droite et la carte s'arrête à elle : ce qui est centré l'est dans ce qu'on voit. La carte se déplace autant dans chaque direction ; seule une région au bord du monde laisse aller un peu plus loin, le temps qu'elle est choisie, pour rester au centre.
- **Collection** : cochez les pièces trouvées et indiquez leur niveau actuel ; la progression s'affiche par set, par région et au total.
  - **Niveau en un geste** : dans la page d'un set (ou d'une région), touchez directement les étoiles sous une pièce : ★3 la met au niveau 3 ; retouchez l'étoile du niveau actuel pour redescendre d'un cran. Dans la vue « un set par ligne », touchez une pièce : une petite boîte permet de la cocher trouvée et de choisir son niveau sans quitter la liste (le niveau s'affiche ensuite sur la pièce, « 2★ »).
- **Matériaux** : touchez « Suivre cette pièce » (ou « Suivre ce set ») — même si vous l'avez déjà, pour continuer à l'améliorer. L'onglet Matériaux additionne alors tout ce qu'il reste à récolter jusqu'à ★★★★, avec un compteur de ce que vous avez déjà. Touchez un matériau pour savoir où le trouver.
  - **Vendre ou garder ?** Tapez le nom d'un objet que vous pensez vendre : l'app dit s'il faut le garder (et combien) pour ce que vous suivez, s'il ne sert qu'à des pièces que vous avez déjà ou pas encore, ou si aucune armure n'en a besoin — alors vendez-le sans souci. Une faute de frappe propose les noms proches.
- **Utilisateurs** : le bouton rond à gauche des paramètres. Jusqu'à **quatre** personnes, chacune avec son nom, **sa couleur** (toute l'app la prend) et sa propre progression : pièces trouvées, niveaux, suivis, matériaux, sets cachés, lieux cochés, réglages. Touchez un nom pour changer d'utilisateur ; le crayon pour le renommer, changer sa couleur ou le supprimer. Chaque appareil retient qui l'utilise.
- **Paramètres** : langue FR / EN, affichage des armures DLC et amiibo, sets cachés, sauvegarde (export / import) et téléchargement de toute la carte pour l'utiliser hors ligne.
- **Mon magasin** : un bouton en haut, à gauche du bouton d'utilisateur, ouvre [jazz](https://github.com/smacsmac/jazz) (le jeu « Mon magasin ») **dans** l'Armurerie. Il ne se montre que pour l'utilisateur qui l'a activé : **Paramètres → Mon magasin → Bouton en haut pour …**, réglé une fois et suivi sur tous les appareils synchronisés avec le PC. L'adresse est trouvée toute seule : servie par le PC, la même machine sur le port 8802 (8803 en https) ; sur GitHub Pages, la copie GitHub de jazz. Le champ **Adresse** permet d'en mettre une autre (`192.168.50.184:8802` suffit). Si rien ne répond, la page le dit, avec « Réessayer » et « Ouvrir directement ».
- **Plein écran** : **Paramètres → Affichage → Bouton plein écran pour …** ajoute en haut, à gauche du bouton Mon magasin, un bouton qui cache les barres du navigateur (et un second appui les rend), comme celui de Mon magasin. Lui aussi n'est montré qu'à l'utilisateur qui l'a activé, sur tous les appareils synchronisés. Il n'apparaît pas dans l'appli installée, qui n'a déjà pas de barre.

La progression est enregistrée dans le navigateur du téléphone. Elle n'est envoyée nulle part, sauf au PC de la maison si l'app est servie par lui (voir « Sur le PC et dans le hub »).

## Mettre l'app en ligne avec GitHub Pages

L'app est un site statique : tout est dans le dossier `www/`. Elle n'a besoin d'aucun serveur ni d'aucune étape de compilation. Il y a deux façons de la publier.

**Option simple (« Deploy from a branch »)**
- Réglage : **Settings → Pages → Source : « Deploy from a branch »**, branche `claude/confident-rubin-tk0z67` (ou `main`), dossier `/ (root)`.
- Le fichier `index.html` à la racine du dépôt renvoie vers l'app. Elle s'ouvre donc depuis **https://smacsmac.github.io/botw/**, qui mène à `…/botw/www/`.
- Chaque push sur cette branche republie l'app automatiquement.

**Option « GitHub Actions »**
- Réglage : **Source : « GitHub Actions »**.
- Le workflow `.github/workflows/pages.yml` publie uniquement `www/` à chaque push sur `main`. On peut aussi le lancer à la main : onglet **Actions → « Deploy to GitHub Pages » → « Run workflow »**.
- L'app est alors directement à la racine du site.

Choisissez une option et gardez-la : une app installée sur le téléphone reste liée à son adresse.

> GitHub Pages sur un **dépôt privé** demande un abonnement GitHub Pro, Team ou Enterprise. Avec un compte gratuit, il faut rendre le dépôt public (Settings → General → Danger Zone → Change visibility).

## L'installer sur Android

1. Ouvrez l'adresse GitHub Pages dans **Chrome**.
2. Menu **⋮ → « Installer l'application »** (ou « Ajouter à l'écran d'accueil »). Le bouton apparaît aussi dans les Paramètres de l'app quand Chrome le propose.
3. L'app a sa propre icône, s'ouvre dans sa fenêtre et fonctionne sans connexion. La barre d'état en haut et les boutons d'Android en bas restent toujours visibles (mode `standalone`). Pour avoir aussi toute la carte détaillée hors ligne : **Paramètres → Carte hors ligne → Télécharger toute la carte** (environ 13 Mo).

Quand vous publiez une nouvelle version, l'app installée se met à jour toute seule à la prochaine ouverture avec une connexion.

> **Déjà installée avant ce changement ?** Android garde le mode d'affichage choisi à l'installation. Pour retrouver la barre d'état et les boutons, désinstallez l'app puis réinstallez-la depuis Chrome (exportez d'abord une sauvegarde dans Paramètres, par prudence).

## Sur le PC et dans le hub

`botw-sync.mjs` est un petit serveur pour le PC (Node 18+, aucune dépendance), sur le modèle de Cogitator :

```bash
node botw-sync.mjs        # http://localhost:8798, et https sur 8799 avec le certificat de noter
```

- Il ne sert que le dossier `www/`, et garde un fichier `botw-donnees.json` (avec 30 copies datées dans `botw-copies/`) que le téléphone et le PC **fusionnent** : les utilisateurs (nom, couleur) et, pour chacun, pièces trouvées, niveaux, pièces suivies, sets cachés, matériaux, lieux cochés, langue, boutons Mon magasin et plein écran. Le plus récent gagne, élément par élément. Un utilisateur ajouté, renommé ou supprimé sur un appareil l'est partout ; qui est actif reste propre à chaque appareil.
- Un fichier de l'ancien format (un seul utilisateur) est repris tel quel comme celui du premier utilisateur.
- La synchro se fait en quittant l'app, en y revenant, après chaque changement, toutes les 45 secondes, et quand le hub montre ou range l'app. **Paramètres → Synchro avec le PC** montre l'état et un bouton « Synchroniser ».
- Sur le téléphone, installez l'app depuis `https://192.168.50.184:8799` (c'est une autre adresse que GitHub Pages : exportez votre sauvegarde de l'ancienne app et importez-la dans la nouvelle). La copie de GitHub Pages, elle, ne cherche jamais de PC.
- Le hub la connaît sous le nom **Armurerie** : voir `fiches/botw.md` dans le dépôt du hub (dossier `C:\Hub\botw`, ports 8798 / 8799).

### Sur une tablette Fire (Amazon)

Une tablette Fire n'a ni Chrome ni Google Play, et son navigateur, Silk, ne sait pas installer l'app avec sa propre icône. On l'ouvre donc comme une page, depuis le PC, pour qu'elle partage la synchro avec le téléphone et le hub :

1. Le PC allumé, avec l'Armurerie lancée (par le hub ou `botw-sync.mjs`), la tablette sur le wifi de la maison.
2. Dans **Silk**, ouvrir **`http://192.168.50.184:8798`** (en `http`, port 8798 : aucun certificat à installer).
3. L'ajouter aux favoris : elle apparaît sur la page d'accueil de Silk.
4. Dans l'app, le bouton rond en haut à droite → **Ajouter un utilisateur** : chacun choisit le sien sur chaque appareil, et la progression de tous passe par le PC.

En `http`, la page vient du PC à chaque ouverture : elle ne marche qu'à la maison et n'a pas de mode hors ligne. Ce que le téléphone coche arrive sur la tablette en quelques secondes, et inversement (vérifié avec deux navigateurs sur l'adresse réseau du serveur, pas sur une vraie tablette Fire).

Sur un profil enfant (Amazon Kids), c'est le navigateur Kids : il faut ajouter l'adresse aux sites autorisés de l'enfant, dans le Tableau de bord parents.

**Mon magasin sur la même tablette.** Le navigateur Kids ouvre l'Armurerie (port 8798) mais pas jazz, sur la même adresse avec un autre port. Le bouton **Mon magasin** (voir plus haut) l'ouvre dans un cadre de l'Armurerie : l'adresse de la page reste celle qui est autorisée. Dans l'app, choisir l'utilisateur de l'enfant, puis **Paramètres → Mon magasin → Bouton en haut pour …** (et, pour voir l'Armurerie sans les barres du navigateur, **Paramètres → Affichage → Bouton plein écran pour …**). Sur le PC, jazz doit tourner (`node jazz-sync.mjs`, port 8802). Vérifié dans Chromium, en `http` sur l'adresse réseau du serveur ; pas sur une vraie tablette Fire, où rien ne garantit que le navigateur Kids laisse passer le cadre.

Pour l'avoir aussi hors de la maison, il faudrait l'adresse `https://192.168.50.184:8799`, donc installer sur la tablette l'autorité de noter (`http://192.168.50.184:8787/ca.crt`, voir `SYNCHRO.md` dans le dépôt de noter). Elle demande un code de verrouillage, et rien ne garantit que Silk fasse confiance à une autorité installée ainsi.

## À propos des coordonnées

- Même système que [objmap.zeldamods.org](https://objmap.zeldamods.org) et les mods de position ou de téléportation : **X** (ouest → est, −6000 à 6000), **Y** (altitude), **Z** (nord → sud, −5000 à 5000).
- **Y** n'est connu que pour les sanctuaires, tours, relais, villages, laboratoires et noix korogu (données du jeu). Pour les coffres, boutiques et PNJ, on ne donne que X et Z, d'après les marqueurs de la carte de Zelda Dungeon.
- Les PNJ qui se déplacent et certaines boutiques ont une position approximative, signalée par « ≈ ».

## Développement

```bash
python3 -m http.server -d www 8000    # puis http://localhost:8000
```

- `www/` : l'application (JavaScript sans framework, modules ES, aucune étape de compilation).
- `tools/build_data.py` génère `www/data/data.json` à partir de :
  - `tools/data_src.py`, le jeu de données vérifié à la main (sources, prix, lieux, quêtes, noms français officiels, effets, bonus) ;
  - `tools/cache/*.json`, les exports de Zelda Wiki, Fandom et objmap (`objmap_extras.json` — sanctuaires, tours, relais, boutiques, noix korogu — vient de `tools/extract_objmap_extras.py` ; `material_spawns.json` — où le jeu place et fait apparaître la source de chaque matériau — vient de `tools/fetch_material_spawns.py`, qui lit radar.zeldamods.org et les fichiers de jeu d'objmap). La table « matériau → objets du jeu » est `MAT_SOURCES` dans `data_src.py`.
- `tools/build_sw.py` régénère la liste des fichiers gardés hors ligne (`www/sw-manifest.js`). Lancez-le avant chaque commit qui modifie `www/`, pour que les apps installées se mettent à jour. Le workflow « GitHub Actions » le fait aussi automatiquement.
- `tools/build_assets.py` (tuiles de carte, icônes, Leaflet, polices) et `tools/render_icons.js` (icônes de l'app) ont besoin des sources dans `../sources/` :
  - `zeldadungeon-maps` (github.com/zeldadungeon/maps) ;
  - `savegame-editors` (github.com/marcrobledo/savegame-editors) ;
  - `node_modules/leaflet` ;
  - `fonts`.

  Les fichiers générés sont déjà dans le dépôt : vous n'en avez besoin que pour les refaire.

## Sources et crédits

- **Nintendo** : *The Legend of Zelda: Breath of the Wild*, ses noms, icônes et sa carte © Nintendo. Ceci est une application de fan, non officielle et non commerciale, sans lien avec Nintendo.
- **[Zelda Wiki](https://zeldawiki.wiki)** (CC BY-SA) : défense, recettes d'amélioration, prix, noms français officiels.
- **[Zelda Wiki Fandom](https://zelda.fandom.com)** (CC BY-SA) : vérification des lieux, bonus de set et améliorations.
- **[Zelda Dungeon](https://www.zeldadungeon.net)** ([carte interactive](https://github.com/zeldadungeon/maps)) : tuiles de la carte et position des coffres.
- **[Object Map de Zelda Mods](https://objmap.zeldamods.org)** : noms et coordonnées des sanctuaires, tours, relais, boutiques, laboratoires et noix korogu. Les noms français des tours (sauf Akkala et Prélude) sont construits sur le nom de la région ; deux sanctuaires (Suma Sahma, Chaas Qeta) gardent leur nom anglais, faute de traduction officielle trouvée.
- **[marcrobledo/savegame-editors](https://github.com/marcrobledo/savegame-editors)** : icônes d'inventaire (issues de The Spriters Resource).
- **[Leaflet](https://leafletjs.com)** (BSD-2) pour la carte. Polices **Cinzel** et **Nunito Sans** (SIL Open Font License).
