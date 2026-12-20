# Armurerie d'Hyrule (Hyrule Armory)

Application compagnon non officielle pour **The Legend of Zelda: Breath of the Wild**, pour trouver et améliorer toutes les pièces d'armure. Elle fonctionne en français et en anglais, hors ligne, et s'installe sur Android en plein écran.

## Ce qu'elle fait

- **Sets** : les 36 sets du jeu (107 pièces, DLC et amiibo compris), chacun avec ses images. Recherche, filtres (à trouver, complets, suivis). On peut cacher un set et le réafficher (bouton œil, ou dans Paramètres).
- **Fiche d'une pièce** :
  - défense à chaque niveau, effet et bonus de set ;
  - toutes les façons de l'obtenir : boutique et prix, quête, coffre, amiibo, revente chez Nad ;
  - le lieu sur une mini-carte, avec les **coordonnées X / Y / Z** à copier ;
  - les matériaux de chaque ★ et le total.
- **Carte** : la carte du jeu avec les régions des tours, une épingle par lieu et les Grandes Fées. Touchez une région pour voir ses pièces et ouvrir la page de la région.
- **Collection** : cochez les pièces trouvées et indiquez leur niveau actuel ; la progression s'affiche par set, par région et au total.
- **Matériaux** : marquez « Je cherche cette pièce » (ou un set entier). L'onglet Matériaux additionne alors tout ce qu'il reste à récolter jusqu'à ★★★★, avec un compteur de ce que vous avez déjà. Touchez un matériau pour savoir où le trouver.
- **Paramètres** : langue FR / EN, affichage des armures DLC et amiibo, sets cachés, sauvegarde (export / import) et téléchargement de toute la carte pour l'utiliser hors ligne.

La progression est enregistrée dans le navigateur du téléphone (rien n'est envoyé nulle part).

## Mettre l'app en ligne avec GitHub Pages

L'app est un site statique : tout est dans le dossier `www/`. Elle n'a besoin d'aucun serveur ni d'aucune étape de compilation.

1. Fusionnez cette branche dans `main`.
2. Dans le dépôt GitHub : **Settings → Pages → Build and deployment → Source : « GitHub Actions »**.
3. Le workflow `.github/workflows/pages.yml` publie `www/` à chaque push sur `main`. Vous pouvez aussi le lancer à la main depuis l'onglet **Actions** (« Deploy to GitHub Pages » → « Run workflow »).
4. L'app est alors en ligne à l'adresse `https://<votre-compte>.github.io/<nom-du-dépôt>/`, ici **https://smacsmac.github.io/botw/**.

> GitHub Pages sur un **dépôt privé** demande un abonnement GitHub Pro, Team ou Enterprise. Avec un compte gratuit, il faut rendre le dépôt public (Settings → General → Danger Zone → Change visibility).

## L'installer sur Android (plein écran)

1. Ouvrez l'adresse GitHub Pages dans **Chrome**.
2. Menu **⋮ → « Installer l'application »** (ou « Ajouter à l'écran d'accueil »). Le bouton apparaît aussi dans les Paramètres de l'app quand Chrome le propose.
3. L'app a sa propre icône, s'ouvre en plein écran et fonctionne sans connexion. Pour avoir aussi toute la carte détaillée hors ligne : **Paramètres → Carte hors ligne → Télécharger toute la carte** (environ 13 Mo).

Quand vous publiez une nouvelle version, l'app installée se met à jour toute seule à la prochaine ouverture avec une connexion.

## À propos des coordonnées

- Même système que [objmap.zeldamods.org](https://objmap.zeldamods.org) et les mods de position ou de téléportation : **X** (ouest → est, −6000 à 6000), **Y** (altitude), **Z** (nord → sud, −5000 à 5000).
- **Y** n'est connu que pour les sanctuaires, tours et laboratoires (données du jeu). Pour les coffres, boutiques et PNJ, on ne donne que X et Z, d'après les marqueurs de la carte de Zelda Dungeon.
- Les PNJ qui se déplacent et certaines boutiques ont une position approximative, signalée par « ≈ ».

## Développement

```bash
python3 -m http.server -d www 8000    # puis http://localhost:8000
```

- `www/` : l'application (JavaScript sans framework, modules ES, aucune étape de compilation).
- `tools/build_data.py` génère `www/data/data.json` à partir de :
  - `tools/data_src.py`, le jeu de données vérifié à la main (sources, prix, lieux, quêtes, noms français officiels, effets, bonus) ;
  - `tools/cache/*.json`, les exports de Zelda Wiki, Fandom et objmap.
- `tools/build_sw.py` régénère la liste des fichiers gardés hors ligne (`www/sw-manifest.js`). Le workflow Pages le lance automatiquement ; lancez-le à la main si vous testez l'app installée en local.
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
- **[Object Map de Zelda Mods](https://objmap.zeldamods.org)** : noms et coordonnées des sanctuaires, tours et laboratoires.
- **[marcrobledo/savegame-editors](https://github.com/marcrobledo/savegame-editors)** : icônes d'inventaire (issues de The Spriters Resource).
- **[Leaflet](https://leafletjs.com)** (BSD-2) pour la carte. Polices **Cinzel** et **Nunito Sans** (SIL Open Font License).
