# FAB 3D — N° 03 · Impression 3D en Architecture

Édition interactive 3D à couverture rigide épaisse et pages souples à courbure dynamique (maillage 3D à 12 segments).

## Structure modulaire (optimisée pour GitHub Pages)

```
├── index.html
├── css/
│   ├── tokens.css        # Variables typographiques, proportions 3:4, éclairage
│   ├── studio.css        # Décor d'atelier, barres de navigation et sommaire
│   ├── book-3d.css       # Reliure rigide 6mm, tranche de papier et maillage 12 segments
│   ├── pages.css         # Mises en page éditoriales, tableau ISO/ASTM et lecteur vidéo
│   └── responsive.css    # Mode page simple fluide (mobile / portrait)
└── js/
    ├── config.js         # Métadonnées de l'édition et constantes physiques
    ├── data/
    │   ├── chapters.js   # 7 chapitres synthétiques et 16 visuels uniques vérifiés
    │   └── videos.js     # Lecteur YouTube Shorts natif intégré dans la page
    ├── engine/
    │   ├── textures.js   # Grain de papier couché satiné généré par Canvas
    │   ├── lighting.js   # Éclairage Blinn-Phong et reflets spéculaires par segment
    │   ├── curved-paper.js # Physique de décollement collant + enroulement fluide 3D
    │   ├── book-spread.js  # Moteur double page (bureau / paysage)
    │   └── book-single.js  # Moteur page simple (mobile / portrait)
    ├── ui/
    │   ├── page-builder.js # Assemblage des 22 pages (11 feuillets)
    │   ├── controls.js     # Sommaire, clavier, mode soleil, plein écran
    │   └── preloader.js    # Préchargement prioritaire en parallèle
    └── main.js             # Initialisation et boucle d'animation optimisée
```

## Mise en ligne sur GitHub Pages

1. Décompressez cette archive et importez tous les fichiers à la racine de votre dépôt GitHub (veillez à ce que `index.html`, `css/` et `js/` soient directement à la racine).
2. Ouvrez **Settings → Pages** dans votre dépôt GitHub.
3. Sous **Build and deployment**, choisissez **Deploy from a branch**, sélectionnez `main` et `/ (root)`, puis cliquez sur **Save**.
4. Votre magazine sera en ligne en ~1 minute avec chargement parallèle HTTP/2 et lecture vidéo native dans le navigateur.
