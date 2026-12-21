window.FAB3D = window.FAB3D || {};

// 7 Chapters x 1 Double-Page Spread each (14 chapter pages + Cover, Sommaire, Avant-propos, 2 Videos, Credits, Back Cover = 22 pages / 11 leaves)
// Every single primary image (lImg/rImg) and every reserve fallback (lFb/rFb) is 100% unique across the entire edition.
window.FAB3D.CHAPTERS = [
  {
    num: 1,
    short: "Résumé & Hybridation",
    title: "Fabrication additive & hybridation",
    kicker: "Chapitre 01",
    subtitle: "Ajout successif de matière",
    lead: "La fabrication additive construit par ajout successif plutôt que par enlèvement. Elle renouvelle la conception, la matérialité et la liberté géométrique.",
    points: [
      ["Approche hybride", "Compléter les filières traditionnelles sans les remplacer."],
      ["Champs clés", "Maquettes, enveloppes paramétriques, nœuds optimisés, mobilier sur mesure."]
    ],
    spec: [
      ["Principe", "Dépôt couche par couche"],
      ["Enjeu", "Matières biosourcées & recyclées"]
    ],
    lImg: "https://mamou-mani.com/wp-content/uploads/2023/06/Altostrata-thumbnail-scaled.jpg",
    lFb: "https://www.3dwasp.com/wp-content/uploads/2019/04/WASP_Andrea-Salvatori_3D-printed-clay_art_photo3.jpg",
    lCap: "Altostrata — Pavillon paramétrique en PLA biosourcé",
    rImg: "https://media.materialdistrict.com/wp-content/uploads/2019/07/3d-printed-concrete-columns-materialdistrict-1.jpg",
    rFb: "https://cobod.com/wp-content/uploads/2024/02/instagram-post-2174-1461x1080.jpg?width=0",
    rCap: "Colonnes en béton nervuré imprimées en 3D"
  },
  {
    num: 2,
    short: "Chaîne numérique",
    title: "Principes & chaîne numérique",
    kicker: "Chapitre 02",
    subtitle: "De la CAO à la pièce finie",
    lead: "Du modèle paramétrique au post-traitement, chaque étape conditionne la précision géométrique et la tenue mécanique finale.",
    points: [
      ["CAO / BIM", "Rhino, Grasshopper, Revit ou AutoCAD : épaisseurs et tolérances dès l’amont."],
      ["Slicing & G-code", "Export STL / 3MF / OBJ, découpage en tranches et trajectoires robotiques."],
      ["Anisotropie", "L’adhérence inter-couches dicte l’orientation d’impression comme variable de calcul."]
    ],
    spec: [
      ["Post-traitement", "Retrait supports, UV, frittage, ponçage"],
      ["Vigilance", "Adhérence entre strates"]
    ],
    lImg: "https://paacademy.com/storage/media/grasshopper3d-data-structures-design-automation-aditya-jain-work-33.webp",
    lFb: "https://tacit-knowledge-architecture.com/wp-content/uploads/2023/05/IMG_7951-1024x683.jpg",
    lCap: "Conception algorithmique — Grasshopper 3D",
    rImg: "https://help.prusa3d.com/wp-content/uploads/2021/01/gcode_viewer-1536x1011.jpg",
    rFb: "https://abc3d.ca/wp-content/uploads/2025/11/3d-printing-conductive-filament-layers-mac.webp",
    rCap: "Découpage en strates et trajectoires G-code"
  },
  {
    num: 3,
    short: "Technologies ISO/ASTM",
    title: "Technologies & procédés",
    kicker: "Chapitre 03",
    subtitle: "Familles machines & matériaux",
    lead: "Les grandes familles ISO/ASTM et le 3DCP couvrent du prototype résine au grand format robotisé.",
    isoMatrix: [
      ["Extrusion (FDM / LFAM)", "Filaments & granulés PLA, PETG, composites. Stries visibles."],
      ["Cuve UV (SLA / DLP)", "Résines liquides UV haute finesse. Lavage & post-cure."],
      ["Lit de poudre (SLS / DMLS)", "PA12, titane, inox. Auto-portant, coût machine élevé."],
      ["Liant & WAAM / 3DCP", "Sable/céramique, soudage robot 6 axes, extrusion béton & terre."]
    ],
    spec: [
      ["Grand format", "Bras LFAM, WAAM & portiques 3DCP"],
      ["Précision", "SLA, PolyJet & frittage laser"]
    ],
    lImg: "https://additiveplus.com/wp-content/uploads/caracol-heron-am-robot-hero.webp",
    lFb: "https://ceadgroup.com/wp-content/uploads/2025/09/Copy-of-RFL_Robot_2-scaled.jpg",
    lCap: "Extrusion grand format robotisée LFAM",
    rImg: "https://www.beamler.com/wp-content/uploads/2019/03/DMLS-process-40-0972-lr-1024x683.jpg",
    rFb: "https://www.3dnatives.com/en/wp-content/uploads/sites/2/LPBF_cover-1280x720.jpg",
    rCap: "Fusion sélective laser sur lit de poudre métal"
  },
  {
    num: 4,
    short: "Matériaux innovants",
    title: "Matériaux & critères de sélection",
    kicker: "Chapitre 04",
    subtitle: "Filaments, bio-matériaux & minéraux",
    lead: "Le choix matière croise rhéologie, tenue thermique, empreinte carbone et recyclabilité en fin de vie.",
    points: [
      ["Filaments biosourcés & recyclés", "PLA chanvre, PHA, PETG : maquettes et pièces non porteuses (tenue feu à vérifier)."],
      ["Composites fibres", "Carbone, verre ou bois : rigidité accrue, buses renforcées requises."],
      ["Terre crue, bétons & métaux", "Inertie carbone (TECLA), green strength en 3DCP, contrôle CND pour les métaux."]
    ],
    spec: [
      ["Filaments", "PLA chanvre, composites, recyclés"],
      ["Minéraux", "Argile fibrée, géopolymères, 3DCP"]
    ],
    lImg: "https://www.filamentive.com/wp-content/uploads/2025/06/Hemp-PLA.jpg",
    lFb: "https://media.materialdistrict.com/wp-content/uploads/2023/08/sustainable-structures-made-of-3d-printed-wood-materialdistrict-3.jpeg",
    lCap: "Filament biocomposite PLA chargé fibres de chanvre",
    rImg: "https://archello.s3.eu-central-1.amazonaws.com/images/2023/10/20/5-TECLA---Iago-Corazza-externalday-view-low.1697797009.8237.jpg",
    rFb: "https://paacademy.com/storage/media/ICON-3d-printed-wall.webp",
    rCap: "Habitat TECLA imprimé en terre crue locale, Italie"
  },
  {
    num: 5,
    short: "Architecture & Structure",
    title: "Enveloppes, structure & territoire",
    kicker: "Chapitre 05",
    subtitle: "Usages à l’échelle du bâtiment",
    lead: "L’impression 3D libère la géométrie des façades et concentre la matière exactement le long des lignes d’effort.",
    points: [
      ["Maquettes & façades", "Brise-soleil paramétriques (ombrage, acoustique) avec calculs vent et dilatation."],
      ["Nœuds optimisés", "Optimisation topologique pour treillis et connecteurs bois-métal."],
      ["Préfabrication", "Coffrages perdus complexes et ouvrages pionniers comme le pont MX3D."]
    ],
    spec: [
      ["Référence métal", "Passerelle WAAM MX3D, Amsterdam"],
      ["Enveloppe", "Reliefs béton & ancrages certifiés"]
    ],
    lImg: "https://www.arup.com/globalassets/images/projects/m/mx3d-bridge/mx3d-bridge-header.jpg?width=1840&height=1035&quality=80",
    lFb: "https://archipreneur.com/wp-content/uploads/2019/12/Fluid-Morphology-1.jpg",
    lCap: "Pont en acier imprimé par robot MX3D, Amsterdam",
    rImg: "https://cdn.prod.website-files.com/663de072aed25872de06c783/6798fa21339ebad652d04625_3d-concrete-printed-facade.webp",
    rFb: "https://michael-hansmeyer.com/images/digital-grotesque-II/digital-grotesque-II-22-m.jpg",
    rCap: "Façade architecturale en béton imprimé à reliefs"
  },
  {
    num: 6,
    short: "Design d’intérieur",
    title: "Design d’intérieur & agencement",
    kicker: "Chapitre 06",
    subtitle: "Échelle 1:1 · Matière & lumière",
    lead: "En agencement intérieur, la fabrication additive autorise la pièce unique ergonomique et les surfaces sensorielles.",
    points: [
      ["Mobilier continu", "Assises, banques d’accueil et consoles imprimées en polymères recyclés."],
      ["Cloisons & filtres", "Moucharabiehs et panneaux acoustiques combinant porosité et rythme."],
      ["Lumière & parois", "Diffuseurs à épaisseur variable et dalles céramiques révélées en lumière rasante."]
    ],
    spec: [
      ["Mobilier", "Polymères recyclés grand format"],
      ["Surfaces", "Acoustique, diffusion & reliefs"]
    ],
    lImg: "https://urbannext.net/wp-content/uploads/2017/11/4_Print-Your-City_The-New-Raw.jpg",
    lFb: "https://aridditive.com/wp-content/uploads/2025/09/banc-formart-aridditive.webp",
    lCap: "Mobilier ergonomique imprimé en plastique recyclé",
    rImg: "https://www.3dwasp.com/wp-content/uploads/2025/05/ceramic-3d-printed-facades.jpg",
    rFb: "https://images.adsttc.com/media/images/599f/2604/b22e/3830/7d00/0086/medium_jpg/170817_CCP_09.jpg?1503602168",
    rCap: "Revêtements muraux et reliefs en céramique imprimée"
  },
  {
    num: 7,
    short: "Limites, normes & ACV",
    title: "Limites, normes, ACV & hybridation",
    kicker: "Chapitre 07",
    subtitle: "Analyse critique & stratégie projet",
    lead: "La pertinence d’un procédé additif s’évalue par la certification, le cycle de vie et l’économie d’échelle.",
    points: [
      ["Cadre normatif", "Essais de charge et traçabilité indispensables pour les éléments porteurs."],
      ["Bilan ACV", "Dépend de l’énergie de fusion/séchage, de la durabilité et de la démontabilité."],
      ["Stratégie hybride", "Associer géométrie imprimée 3D et composants standards (armatures, vitrages)."]
    ],
    spec: [
      ["Compétitif", "Pièce unique & série courte complexe"],
      ["Recommandé", "Assemblage hybride sécurisé"]
    ],
    lImg: "https://www.voxelmatters.com/wp-content/uploads/2019/12/Connector_FullAssembly_MX3D.jpg",
    lFb: "https://www.bft-international.com/imgs/1/6/4/5/3/1/6/d557b933021b223e.jpeg",
    lCap: "Connecteur métallique imprimé 3D assemblé sur bois",
    rImg: "https://www.knippershelbig.com/xml-import-b/current/P603_projectsPictures/bin/151588-picture.jpg",
    rFb: "https://urbannext.net/wp-content/uploads/2018/04/02_Robotic_Collaboration.jpg",
    rCap: "Nœud structural acier imprimé pour façade vitrée"
  }
];
