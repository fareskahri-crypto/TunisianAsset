# FAB 3D — N° 03 · Impression 3D en Architecture

Monographie 3D interactive : un livre volumique feuilletable (WebGL / Three.js)
consacré à la **fabrication additive en architecture et design d'intérieur**.

> Édition 2026 · 7 chapitres · 28 planches photographiques · 2 vidéos · Équipe : Fares Kahri · Eya Benzaied · Islem Ben Bettaieb (3ème · Groupe 2)

## Structure de l'ouvrage (36 pages / 18 feuillets)

| Couple | Pages | Contenu |
| --- | --- | --- |
| 0 | P. 01 | Couverture (carton épais) |
| 1 | P. 02–03 | Sommaire + Avant-propos |
| 2–15 | P. 04–30 | 7 chapitres × 2 couples de pages |
| 16 | P. 31–32 | **Vidéos** (2 posters YouTube Shorts, côte à côte) |
| 17 | P. 33–34 | Équipe & Crédits + Colophon |
| 18 | P. 35 | 4e de couverture (carton épais) |

Chaque planche est une image **unique** (aucune photo n'apparaît deux fois),
auto-hébergée : plus aucune image vide ou lien mort.

## Architecture des fichiers (statique, sans build)

```
index.html          page unique — ouvre le livre
css/fonts.css       polices locales (Cormorant, Inter, JetBrains Mono)
css/style.css       styles de l'interface
js/data.js         données éditoriales : chapitres, textes, images, vidéos
js/textures.js     textures PBR procédurales (chêne, cuir, papier, laiton)
js/compositor.js   mise en page 2D de chaque page (canvas)
js/scene.js        scène 3D : bureau, candèles, ciel, poussière
js/book.js         rig du livre + physique de roulement des feuillets
js/interaction.js  pointeur, glisser-rouler, zoom, clic vidéo
js/ui.js           sommaire, galerie HD, lecteur vidéo, contrôles
js/main.js         boucle d'animation
js/vendor/three.min.js  Three.js r128 (local)
assets/img/        32 images optimisées
assets/fonts/     23 fichiers woff2
```

Aucune dépendance externe : les images, polices et Three.js sont servies depuis
le dépôt. Seule exception : le lecteur YouTube (iframe officielle) pour les 2 vidéos.

## Publication sur GitHub (GitHub Pages)

1. Créer un dépôt (par ex. `fab3d-book`) et y pousser ce dossier **tel quel**.
2. Réglages → Pages → Source : `main` / racine.
3. L'ouvrage est servi en HTTPS — la lecture intégrée des vidéos fonctionne alors
   directement dans le navigateur (pas de sortie vers YouTube).

En local : `python3 -m http.server 8765` puis <http://localhost:8765>
(ouvrir `index.html` en `file://` fonctionne aussi, mais YouTube bloque alors
son lecteur intégré — les vidéos s'ouvrent alors dans un onglet).

## Commandes

- Glisser une page (ou ← / →) pour tourner les feuillets
- Molette : zoom vers le curseur · Double-clic : reset
- Index : sommaire cliquable · Galerie HD : toutes les planches en grand
- ▶ Vidéos : couple vidéo — cliquer une planche pour la lecture intégrée
- Auto · Pages : la lumière traverse minuit → aube → heure dorée → coucher
