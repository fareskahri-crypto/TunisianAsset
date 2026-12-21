"use strict";
/* ============================================================================
   1. DONNÉES ÉDITORIALES — FAB 3D N° 03 (images 100 % locales & uniques)
   ============================================================================ */
const TEAM = [
  "Fares Kahri",
  "Eya Benzaied",
  "Islem Ben Bettaieb"
];
const GROUP = "3ème · Groupe 2";
const MADE_WITH = "Fares Kahri, Islem Ben Bettaieb and Eya Benzaied";
const BARCODE_BARS = [2,1,1,3,1,2,1,1,2,3,1,1,2,1,3,1,2,1,1,2,2,1,3,1,1,2,1,2];

const IMG = "assets/img/";
const COVER_IMG = IMG + "cover.jpg";
const AVANT_IMG = IMG + "avant.webp";

const VIDEOS = [
  {
    num: "01",
    id: "fOgLIU-Y9j8",
    url: "https://www.youtube.com/shorts/fOgLIU-Y9j8",
    title: "Building A Modern Home With 3D Concrete Printing",
    channel: "NEXORA FUTURE",
    duration: "0:11",
    tag: "3DCP CHANTIER"
  },
  {
    num: "02",
    id: "wjA6-MNeWO0",
    url: "https://www.youtube.com/shorts/wjA6-MNeWO0",
    title: "Elevate your architectural 3D models with Co Print!",
    channel: "Co Print 3D",
    duration: "0:24",
    tag: "MAQUETTE 3D COULEUR"
  }
];

/* 7 chapitres × 2 couples de pages. Chaque image n'apparaît qu'UNE seule fois
   dans tout l'ouvrage (les planches doublées ont été supprimées). */
const CHAPTERS = [
  {
    num: 1, short: "Résumé", title: "Résumé & Introduction", kicker: "Chapitre 01",
    spreads: [
      {
        layout: "opening", subtitle: "Ajout de matière",
        text: "La fabrication additive (impression 3D) constitue l’un des axes majeurs du module Nouveaux matériaux et technologies : elle construit un objet par ajout successif de matière, plutôt que par enlèvement.",
        lImg: IMG + "ch1-a.jpg",
        lCap: "Altostrata — Pavillon imprimé en 3D",
        rImg: IMG + "ch1-b.webp",
        rCap: "Canopée paramétrique en bois"
      },
      {
        layout: "case", subtitle: "Principe d’hybridation",
        text: "Son intérêt réel ne réside pas dans le remplacement des filières traditionnelles, mais dans l’hybridation : maquettes de précision, enveloppes paramétriques, nœuds structuraux optimisés, mobilier sur mesure.",
        spec: [["Principe", "Ajout couche par couche"], ["Approche", "Complémentarité industrielle"]],
        lImg: IMG + "ch1-c.jpg",
        lCap: "Pavillon Deciduous, Dubaï",
        rImg: IMG + "ch1-d.webp",
        rCap: "Studio d’architecture contemporain"
      }
    ]
  },
  {
    num: 2, short: "Chaîne numérique", title: "Principes & chaîne numérique", kicker: "Chapitre 02",
    spreads: [
      {
        layout: "opening", subtitle: "Modélisation CAO / BIM",
        text: "Élaboration du volume sur AutoCAD, Rhino/Grasshopper, SketchUp, Revit ou 3ds Max, en intégrant dès l’amont l’épaisseur de paroi, les tolérances et les assemblages.",
        lImg: IMG + "ch2-a.webp",
        lCap: "Définition paramétrique Grasshopper",
        rImg: IMG + "ch2-b.jpg",
        rCap: "Aperçu des trajectoires G-code"
      },
      {
        layout: "process", subtitle: "Slicing, G-code & post-traitement",
        text: "Export STL, 3MF ou OBJ, découpage en tranches horizontales, génération du G-code, puis retrait des supports, lavage, polymérisation UV, frittage secondaire ou ponçage. L’orientation d’impression reste une variable de calcul : l’adhérence inter-couches crée souvent une résistance inférieure à celle du plan de la couche.",
        lImg: IMG + "ch2-c.webp",
        lCap: "Macro — strates de dépôt filament",
        rImg: IMG + "ch2-d.png",
        lCap2: "Chambre de polymérisation UV",
        rCap: "Chambre de polymérisation UV"
      }
    ]
  },
  {
    num: 3, short: "Classification ISO/ASTM", title: "Technologies & matériaux associés", kicker: "Chapitre 03",
    spreads: [
      {
        layout: "opening", subtitle: "Extrusion & cuve UV",
        text: "FDM / FFF et bras LFAM extrudent des thermoplastiques (PLA, PETG, ABS, composites fibres) ; SLA, DLP et MSLA réticulent des résines liquides photosensibles aux UV.",
        lImg: IMG + "ch3-a.webp",
        lCap: "Extrusion grand format LFAM",
        rImg: IMG + "ch3-b.jpg",
        rCap: "Cuve UV — stéréolithographie SLA"
      },
      {
        layout: "case", subtitle: "Lit de poudre & PolyJet",
        text: "SLS (PA11, PA12, TPU), DMLS / SLM et EBM (titane, aluminium, inox) fondent localement une poudre qui se soutient elle-même ; le PolyJet dépose des gouttelettes durcies aux UV, le 3DCP extrude mortiers et bétons fibrés.",
        spec: [["PBF", "SLS · DMLS · EBM"], ["3DCP", "Béton · terre crue"]],
        lImg: IMG + "ch3-c.jpg",
        lCap: "Lit de poudre polymère SLS",
        rImg: IMG + "ch3-d.jpg",
        rCap: "Multi-matière PolyJet"
      }
    ]
  },
  {
    num: 4, short: "Matériaux innovants", title: "Critères de sélection en ingénierie", kicker: "Chapitre 04",
    spreads: [
      {
        layout: "opening", subtitle: "Biosourcés & recyclés",
        text: "Polymères biosourcés et recyclés adaptés aux maquettes et éléments non porteurs : la tenue thermique et le comportement au feu doivent être vérifiés avant tout usage intérieur.",
        lImg: IMG + "ch4-a.jpg",
        lCap: "Filament PLA biosourcé au chanvre",
        rImg: IMG + "ch4-b.jpg",
        rCap: "Composite bois imprimé en 3D"
      },
      {
        layout: "detail", subtitle: "Terre crue, bétons 3DCP & métaux",
        text: "Terre crue et argile offrent inertie thermique et sobriété carbone, à condition de maîtriser le retrait au séchage. Les bétons d’impression exigent un compromis entre pompabilité et adhérence des cordons ; les métaux additifs restent réservés au fort ratio résistance/masse.",
        spec: [["Atout", "Faible empreinte carbone"], ["Vigilance", "Retrait & protection eau"]],
        lImg: IMG + "ch4-c.webp",
        lCap: "Intérieur terre crue — projet TECLA",
        rImg: IMG + "ch4-d.jpg",
        rCap: "Enveloppe argile locale, Italie"
      }
    ]
  },
  {
    num: 5, short: "Architecture & Intérieur", title: "Apports & usages spatiaux", kicker: "Chapitre 05",
    spreads: [
      {
        layout: "opening", subtitle: "Enveloppes & façades",
        text: "Panneaux ajourés ou nervurés optimisés pour l’ombrage et l’acoustique : leur mise en œuvre impose des calculs de charges au vent, de dilatation thermique et d’ancrages certifiés, à l’image du pont métallique MX3D à Amsterdam.",
        lImg: IMG + "ch5-a.webp",
        lCap: "Façade béton imprimée à reliefs",
        rImg: IMG + "ch5-b.jpg",
        rCap: "Pont béton non armé Striatus"
      },
      {
        layout: "case", subtitle: "Mobilier & agencement",
        text: "Mobilier sur mesure à géométrie continue, cloisons, moucharabiehs et panneaux acoustiques combinant porosité et rythme ; luminaires sculptant la lumière par épaisseur variable des parois.",
        spec: [["Mobilier", "Polymères recyclés"], ["Cloisons", "Acoustique & filtration"]],
        lImg: IMG + "ch5-c.webp",
        lCap: "Chaise robotisée Mawj (MEAN*)",
        rImg: IMG + "ch5-d.jpg",
        rCap: "Paroi céramique robotisée"
      }
    ]
  },
  {
    num: 6, short: "Limites, normes & ACV", title: "Analyse critique & hybridation", kicker: "Chapitre 06",
    spreads: [
      {
        layout: "opening", subtitle: "Cadre normatif & chantier",
        text: "La certification des éléments porteurs imprimés reste plus lente que celle des bétons coffrés : essais de charge et traçabilité des lots sont déterminants.",
        lImg: IMG + "ch6-a.jpg",
        lCap: "Contrôle structurel sur chantier 3DCP",
        rImg: IMG + "ch6-b.jpg",
        rCap: "Armature robotisée Mesh Mould"
      },
      {
        layout: "detail", subtitle: "ACV & économie d’échelle",
        text: "L’impact environnemental dépend de l’énergie de fusion, du transport et de la séparation des matériaux au démontage. Très compétitive pour la pièce unique et la série courte, l’impression l’est moins que l’injection pour les grandes séries homogènes.",
        spec: [["Gagnant", "Unique / série courte"], ["Limite", "Grande série standard"]],
        lImg: IMG + "ch6-c.jpg",
        lCap: "Dalle allégée par coffrage sable",
        rImg: IMG + "ch6-d.jpg",
        rCap: "Escalier béton Cadenza (ETH Zurich)"
      }
    ]
  },
  {
    num: 7, short: "Structure d’exposé", title: "Méthodologie académique", kicker: "Chapitre 07",
    spreads: [
      {
        layout: "opening", subtitle: "Étapes 01 → 06",
        text: "Introduction et chaîne numérique, cartographie des familles ISO/ASTM, couples machines / matériaux, apports en architecture et en design d’intérieur, puis limites, ACV et conclusion : les étapes de l’exposé suivent la progression de l’ouvrage.",
        lImg: IMG + "ch7-a.jpg",
        lCap: "Table d’atelier & maquettes d’exposé",
        rImg: IMG + "ch7-b.webp",
        rCap: "Moule sable par Binder Jetting"
      },
      {
        layout: "case", subtitle: "Hybridation & conclusion",
        text: "Associer impression 3D (géométrie fonctionnelle, enveloppe) et filières conventionnelles (armatures, cadres, vitrages, quincaillerie) afin de garantir sécurité, coût maîtrisé et maintenabilité : la voie recommandée en projet réel.",
        spec: [["Nœud", "Optimisation topologique"], ["Hybride", "Bois / métal 3D"]],
        lImg: IMG + "ch7-c.jpg",
        lCap: "Pont métallique MX3D, Amsterdam",
        rImg: IMG + "ch7-d.jpg",
        rCap: "Nœud acier imprimé pour façade"
      }
    ]
  }
];

/* Structure du livre — 36 pages / 18 feuillets :
   0: couverture · 1: sommaire · 2: avant-propos · 3-30: 7 chap. × 2 couples
   31-32: vidéos côte à côte · 33: équipe · 34: colophon · 35: 4e de couverture */
const PAGE_DEFS = [];
const GALLERY_ITEMS = [];

PAGE_DEFS.push({
  type: "cover", label: "Couverture",
  img: COVER_IMG, cap: "TECLA — Habitat terre crue imprimé en 3D", code: "COUVERTURE"
});
GALLERY_ITEMS.push({ src: COVER_IMG, code: "COUVERTURE", cap: "Habitat terre crue imprimé — TECLA", pg: 0 });

PAGE_DEFS.push({ type: "sommaire", label: "Sommaire" });
PAGE_DEFS.push({
  type: "avant", label: "Avant-propos",
  img: AVANT_IMG, cap: "Structure contemporaine et lumière zénithale", code: "OUVERTURE"
});

CHAPTERS.forEach((ch, ci) => {
  ch.spreads.forEach((sp, si) => {
    const pLeft = 4 + ci * 4 + si * 2 + 1;
    const pRight = pLeft + 1;
    const pLS = String(pLeft).padStart(2, "0");
    const pRS = String(pRight).padStart(2, "0");
    const cNum = String(ch.num).padStart(2, "0");

    PAGE_DEFS.push({
      type: "ch_left", label: `Ch. ${cNum} · ${si + 1}/2 · V`,
      ch, ci, sp, si, pNum: pLS, side: "left",
      img: sp.lImg, cap: sp.lCap, code: `CH.${cNum} · ${si + 1}/2`
    });
    PAGE_DEFS.push({
      type: "ch_right", label: `Ch. ${cNum} · ${si + 1}/2 · R`,
      ch, ci, sp, si, pNum: pRS, side: "right",
      img: sp.rImg, cap: sp.rCap, code: `PL. ${pRS}`
    });

    const leftIdx = PAGE_DEFS.length - 2;
    const rightIdx = PAGE_DEFS.length - 1;
    GALLERY_ITEMS.push({ src: sp.lImg, code: `CH.${cNum} · FIG. ${pLS}`, cap: sp.lCap, pg: leftIdx });
    GALLERY_ITEMS.push({ src: sp.rImg, code: `CH.${cNum} · FIG. ${pRS}`, cap: sp.rCap, pg: rightIdx });
  });
});

/* Couple final : Vidéo 01 (gauche) + Vidéo 02 (droite) côte à côte */
VIDEOS.forEach((v, i) => {
  PAGE_DEFS.push({
    type: "video", label: `Vidéo ${v.num}`, v, vIdx: i, pNum: 31 + i,
    img: IMG + `video${i + 1}.jpg`,
    cap: v.title, code: `VIDÉO ${v.num}`
  });
});
GALLERY_ITEMS.push({ src: IMG + "video1.jpg", code: "VIDÉO 01", cap: VIDEOS[0].title, pg: 31 });
GALLERY_ITEMS.push({ src: IMG + "video2.jpg", code: "VIDÉO 02", cap: VIDEOS[1].title, pg: 32 });
PAGE_DEFS.push({ type: "credits", label: "Équipe & Crédits" });
PAGE_DEFS.push({ type: "closing", label: "Colophon" });
PAGE_DEFS.push({ type: "back_cover", label: "4e de couverture" });

const TOTAL_PAGES = PAGE_DEFS.length;   // 36
const TOTAL_LEAVES = TOTAL_PAGES / 2;    // 18
