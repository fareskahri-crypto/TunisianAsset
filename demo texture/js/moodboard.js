/* ============================================================================
   TUNISIAN ASSET — MOODBOARD · module (fichier unique)
   Mur 3D vertical et studio d'export, repris de la page
   « Studio 3D & Moodboard Mural » : mêmes fenêtres, mêmes réglages, mêmes
   gestes, mêmes planches. Branché sur la bibliothèque PBR du site (vraies
   cartes de matière) et sur three.js r159 embarqué par la page.
   ========================================================================== */
(function () {
'use strict';

/* --------------------------------------------------------------------------
   0. outils
   -------------------------------------------------------------------------- */
const byId = id => document.getElementById(id);
const $$ = (s, c) => Array.prototype.slice.call((c || document).querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uid = () => 'it-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o && o[k] !== undefined ? o[k] : m));
const rnd = (a, b) => a + Math.random() * (b - a);
const LANG = () => { const l = document.documentElement.lang; return (l === 'fr' || l === 'de') ? l : 'en'; };
const L = (fr, en, de) => { const l = LANG(); return l === 'fr' ? fr : (l === 'de' && de !== undefined ? de : en); };

const TA = window.__TA || {};
const FX = TA.FX;                    /* interface du site : messages (toast) */
const T = window.THREE;              /* three.js embarqué par la page (r159) */
const PI = Math.PI, DEG = PI / 180;
const showToast = msg => { if (FX && FX.toast) FX.toast(msg); };

/* textes des fenêtres et de l'éditeur (attributs data-mb : texte, data-mbt : info-bulle) */
const I18N = {
  fr: {
    back: 'Retour au Studio', t_rotl: 'Pivoter -15°', t_rotr: 'Pivoter +15°', t_dup: 'Dupliquer', t_del: 'Supprimer', t_wall: 'Couleur personnalisée',
    wall_badge: 'MUR 3D VERTICAL', add: '+ Matériau', export: 'Export PNG',
    hud_l: 'CLIC GAUCHE', hud1: 'Sélectionner / Déplacer sur le mur', hud_r: 'FOND / CLIC DROIT', hud2: 'Orbiter',
    hud_s: 'SHIFT+GLISSER', hud3: 'Pan', hud_w: 'MOLETTE', hud4: 'Zoom ∞ (illimité)',
    finish: 'Finition du Mur', wall_plaster: 'Enduit Chaud', wall_white: 'Blanc Mat', wall_slate: 'Ardoise', wall_travertine: 'Travertin',
    scene: 'Scène & Éclairage', grid: 'Grille murale', light_ang: 'Angle lumière', light_int: 'Intensité',
    sel: 'Élément Sélectionné', shape: 'Forme 3D', rot: 'Rotation (Z)', scale: 'Échelle', dup2: 'Dupliquer', del2: 'Suppr.',
    depth: 'Distance du mur', depth_hint: 'Éloigner l\'élément du mur pour l\'empiler sans intersection',
    sh_card: 'Swatch Card (Échantillon)', sh_card_s: 'Swatch Card', sh_box: 'Box (Bloc Bois)', sh_pillow: 'Pillow (Coussin)',
    sh_curtain: 'Curtain (Rideau)', sh_tile: 'Tile (4 Carreaux 2×2)', sh_plank: 'Plank (4 Lames)', sh_sphere: 'Sphere (Sphère)',
    empty: 'Cliquez sur un matériau du mur 3D pour ajuster sa forme, son échelle ou sa rotation.',
    boards_h: 'Mes Moodboards 3D', open: 'Ouvrir', confirm: 'Confirmer ?', n_mats: '{n} matériaux · Mur 3D', n_mat: '{n} matériau · Mur 3D',
    new_ph: 'Nom du nouveau moodboard...', create: 'Créer',
    add_h: 'Ajouter au Moodboard 3D', add_mat: 'Matériau :', add_board: 'Moodboard cible', add_shape: 'Forme 3D sur le mur',
    cancel: 'Annuler', add_open: 'Ajouter & Ouvrir',
    pick_h: 'Ajouter un Matériau au Mur 3D', all: 'Tous',
    exp_h: "Studio d'Export — PNG · PDF (A4 · A3 — 300 · 600 DPI)", exp_style: "Style d'export",
    exp_opt1: '01 · Flat-Lay Tactile', exp_opt1s: 'Collage architectural organique sur enduit mat avec ombres portées et textures PBR.',
    exp_opt2: '02 · Planche Éditoriale', exp_opt2s: 'Fiche suisse minimaliste avec rendu 3D encadré, échantillons numérotés et palette HEX.',
    exp_opt3: '03 · Planche Concept', exp_opt3s: "Présentation d'intérieur signée : rendu 3D vitrine, mots-clés, palette matière et signature de studio.",
    exp_opt4: '04 · Sélections', exp_opt4s: 'Liste de sélections client numérotée : échantillon, matière, dimensions physiques et fournisseur.',
    exp_opt5: '05 · Shopping List', exp_opt5s: "Grille d'achats sur fond brun profond avec tableau quantitatif : nom, dimensions, quantité, fournisseur.",
    exp_opt6: '06 · Palette Card', exp_opt6s: 'Carte palette minimale : bandes matière verticales et pastilles couleurs avec codes HEX.',
  exp_opt7: '07 · Simulation Matière', exp_opt7s: 'Studio papier chaleureux : curseur de distance au mur, strates découpées et panneau bois — l’atelier de réglage des matières.',
  exp_opt8: '08 · Dashboard REAGLE', exp_opt8s: 'Fenêtre applicative monochrome façon outil de gestion : rail d’icônes, compteurs d’exécution et grille des matières.',
    exp_ratio: 'Format / Ratio', exp_land: 'Paysage', exp_port: 'Portrait', exp_sq: 'Carré',
    exp_dpi: 'Définition (DPI)', exp_bg: 'Fond (PNG)', exp_bgsub: 'décocher : transparent',
    exp_title: 'Titre de la planche', exp_dl: 'Télécharger PNG', exp_pdf: 'Télécharger PDF', close: 'Fermer'
  },
  en: {
    back: 'Back to Studio', t_rotl: 'Rotate -15°', t_rotr: 'Rotate +15°', t_dup: 'Duplicate', t_del: 'Delete', t_wall: 'Custom colour',
    wall_badge: '3D VERTICAL WALL', add: '+ Material', export: 'Export PNG',
    hud_l: 'LEFT CLICK', hud1: 'Select / Move on the wall', hud_r: 'BACKGROUND / RIGHT CLICK', hud2: 'Orbit',
    hud_s: 'SHIFT+DRAG', hud3: 'Pan', hud_w: 'WHEEL', hud4: 'Zoom ∞ (unlimited)',
    finish: 'Wall Finish', wall_plaster: 'Warm Plaster', wall_white: 'Matte White', wall_slate: 'Slate', wall_travertine: 'Travertine',
    scene: 'Scene & Lighting', grid: 'Wall grid', light_ang: 'Light angle', light_int: 'Intensity',
    sel: 'Selected Element', shape: '3D Shape', rot: 'Rotation (Z)', scale: 'Scale', dup2: 'Duplicate', del2: 'Delete',
    depth: 'Distance from wall', depth_hint: 'Push the item away from the wall to stack without intersection',
    sh_card: 'Swatch Card (Sample)', sh_card_s: 'Swatch Card', sh_box: 'Box (Wood Block)', sh_pillow: 'Pillow (Cushion)',
    sh_curtain: 'Curtain', sh_tile: 'Tile (4 Tiles 2×2)', sh_plank: 'Plank (4 Boards)', sh_sphere: 'Sphere',
    empty: 'Click a material on the 3D wall to adjust its shape, scale or rotation.',
    boards_h: 'My 3D Moodboards', open: 'Open', confirm: 'Confirm?', n_mats: '{n} materials · 3D Wall', n_mat: '{n} material · 3D Wall',
    new_ph: 'New moodboard name...', create: 'Create',
    add_h: 'Add to 3D Moodboard', add_mat: 'Material:', add_board: 'Target moodboard', add_shape: '3D shape on the wall',
    cancel: 'Cancel', add_open: 'Add & Open',
    pick_h: 'Add a Material to the 3D Wall', all: 'All',
    exp_h: 'Export Studio — PNG · PDF (A4 · A3 — 300 · 600 DPI)', exp_style: 'Export Style',
    exp_opt1: '01 · Tactile Flat-Lay', exp_opt1s: 'Organic architectural sample collage on matte plaster with studio shadows & PBR textures.',
    exp_opt2: '02 · Editorial Spec Sheet', exp_opt2s: 'Minimalist Swiss spec sheet with framed 3D render, numbered swatches & HEX palette.',
    exp_opt3: '03 · Concept Board', exp_opt3s: 'Signed interior-design presentation: showcase 3D render, keywords, material palette & studio signature.',
    exp_opt4: '04 · Selections', exp_opt4s: 'Numbered client selections list: swatch, material, physical dimensions & supplier.',
    exp_opt5: '05 · Shopping List', exp_opt5s: 'Deep-brown buying grid with quantitative table: name, dimensions, quantity, supplier.',
    exp_opt6: '06 · Palette Card', exp_opt6s: 'Minimal palette card: vertical material strips and colour chips with HEX codes.',
  exp_opt7: '07 · Material Simulation', exp_opt7s: 'Warm paper studio: wall-distance slider, cut-out strata and a wood side panel — the material tuning bench.',
  exp_opt8: '08 · REAGLE Dashboard', exp_opt8s: 'Monochrome app window like a management tool: icon rail, execution counters and the material grid.',
    exp_ratio: 'Aspect Ratio', exp_land: 'Landscape', exp_port: 'Portrait', exp_sq: 'Square',
    exp_dpi: 'Resolution (DPI)', exp_bg: 'Background (PNG)', exp_bgsub: 'unchecked: transparent',
    exp_title: 'Board Title', exp_dl: 'Download PNG', exp_pdf: 'Download PDF', close: 'Close'
  },
  de: {
    back: 'Zurück zum Studio', t_rotl: '−15° drehen', t_rotr: '+15° drehen', t_dup: 'Duplizieren', t_del: 'Löschen', t_wall: 'Eigene Farbe',
    wall_badge: 'VERTIKALE 3D-WAND', add: '+ Material', export: 'PNG-Export',
    hud_l: 'LINKSKLICK', hud1: 'Auswählen / auf der Wand bewegen', hud_r: 'HINTERGRUND / RECHTSKLICK', hud2: 'Orbitieren',
    hud_s: 'SHIFT+ZIEHEN', hud3: 'Pan', hud_w: 'MAUSRAD', hud4: 'Zoom ∞ (unbegrenzt)',
    finish: 'Wandfinish', wall_plaster: 'Warmer Putz', wall_white: 'Mattweiß', wall_slate: 'Schiefer', wall_travertine: 'Travertin',
    scene: 'Szene & Licht', grid: 'Wandraster', light_ang: 'Lichtwinkel', light_int: 'Intensität',
    sel: 'Ausgewähltes Element', shape: '3D-Form', rot: 'Rotation (Z)', scale: 'Skalierung', dup2: 'Duplizieren', del2: 'Lösch.',
    depth: 'Wandabstand', depth_hint: 'Element von der Wand entfernen, um ohne Überschneidung zu stapeln',
    sh_card: 'Swatch Card (Muster)', sh_card_s: 'Swatch Card', sh_box: 'Box (Holzblock)', sh_pillow: 'Pillow (Kissen)',
    sh_curtain: 'Curtain (Vorhang)', sh_tile: 'Tile (4 Kacheln 2×2)', sh_plank: 'Plank (4 Bretter)', sh_sphere: 'Sphere (Kugel)',
    empty: 'Klicken Sie auf ein Material der 3D-Wand, um Form, Skalierung oder Rotation anzupassen.',
    boards_h: 'Meine 3D-Moodboards', open: 'Öffnen', confirm: 'Bestätigen?', n_mats: '{n} Materialien · 3D-Wand', n_mat: '{n} Material · 3D-Wand',
    new_ph: 'Name des neuen Moodboards…', create: 'Erstellen',
    add_h: 'Zum 3D-Moodboard hinzufügen', add_mat: 'Material:', add_board: 'Ziel-Moodboard', add_shape: '3D-Form auf der Wand',
    cancel: 'Abbrechen', add_open: 'Hinzufügen & öffnen',
    pick_h: 'Material zur 3D-Wand hinzufügen', all: 'Alle',
    exp_h: 'Export-Studio — PNG · PDF (A4 · A3 — 300 · 600 DPI)', exp_style: 'Export-Stil',
    exp_opt1: '01 · Taktiler Flat-Lay', exp_opt1s: 'Organische Architektur-Collage auf mattem Putz mit Studioschatten & PBR-Texturen.',
    exp_opt2: '02 · Editorial Datenblatt', exp_opt2s: 'Minimalistisches Schweizer Datenblatt mit gerahmtem 3D-Render, nummerierten Mustern & HEX-Palette.',
    exp_opt3: '03 · Concept Board', exp_opt3s: 'Signierte Interior-Design-Präsentation: 3D-Schaufenster-Render, Schlüsselwörter, Materialpalette & Studiosignatur.',
    exp_opt4: '04 · Auswahl', exp_opt4s: 'Nummerierte Kundenauswahlliste: Muster, Material, physische Maße & Lieferant.',
    exp_opt5: '05 · Einkaufsliste', exp_opt5s: 'Kaufraster auf tiefem Braun mit quantitativer Tabelle: Name, Maße, Menge, Lieferant.',
    exp_opt6: '06 · Palette Card', exp_opt6s: 'Minimale Palettenkarte: vertikale Materialstreifen und Farbchips mit HEX-Codes.',
  exp_opt7: '07 · Material-Simulation', exp_opt7s: 'Warmes Papierstudio: Wandabstand-Regler, ausgeschnittene Schichten und ein Holzfurnier — die Materialwerkbank.',
  exp_opt8: '08 · REAGLE Dashboard', exp_opt8s: 'Monochromes App-Fenster wie ein Verwaltungswerkzeug: Icon-Leiste, Ausführungszähler und das Materialraster.',
    exp_ratio: 'Format / Ratio', exp_land: 'Querformat', exp_port: 'Hochformat', exp_sq: 'Quadrat',
    exp_dpi: 'Auflösung (DPI)', exp_bg: 'Hintergrund (PNG)', exp_bgsub: 'abgewählt: transparent',
    exp_title: 'Boardtitel', exp_dl: 'PNG herunterladen', exp_pdf: 'PDF herunterladen', close: 'Schließen'
  }
};
function applyMbLang() {
  const d = Object.assign({}, I18N.en, I18N[LANG()]);   /* repli EN si une clé manque */
  $$('[data-mb]').forEach(el => { const k = el.getAttribute('data-mb'); if (d[k] !== undefined) el.textContent = d[k]; });
  $$('[data-mbt]').forEach(el => { const k = el.getAttribute('data-mbt'); if (d[k] !== undefined) el.title = d[k]; });
  const ph = byId('newBoardName'); if (ph) ph.placeholder = d.new_ph;
}

/* --------------------------------------------------------------------------
   1. la bibliothèque du site : catégories et matières
   -------------------------------------------------------------------------- */
const cats = () => ((TA.app && TA.app.cats) || []);
function allMaterials() {
  const out = [];
  cats().forEach(c => (c.entries || []).forEach(e => out.push({ id: c.id + ':' + e.id, cat: c, entry: e })));
  return out;
}
const matById = id => allMaterials().find(m => m.id === id) || null;
const matName = m => (m ? (TA.entName ? TA.entName(m.entry) : m.entry.name) : '—');
const catName = c => (TA.catName ? TA.catName(c) : c.id);
const CATEGORY_DEFAULT_SHAPE = { wood: 'box', stone: 'tile', metal: 'sphere', fabric: 'pillow' };
const defShape = m => CATEGORY_DEFAULT_SHAPE[m.cat.id] || 'box';
/* forme de l'aperçu du studio → forme du mur (l'aperçu du site a 9 formes) */
const STUDIO_SHAPE = ['sphere', 'box', 'tile', 'pillow', 'curtain'];
const studioShape = () => { const b = byId('shapeBtn'); return (b && STUDIO_SHAPE[+b.dataset.s]) || 'box'; };
/* le rideau n'existe que pour la matière textile */
function setCurtainOption(sel, catId) {
  if (!sel) return;
  const o = sel.querySelector('option[value="curtain"]');
  if (catId === 'fabric') {
    if (!o && sel._curtainOpt) { const p = sel.querySelector('option[value="pillow"]'); sel.insertBefore(sel._curtainOpt, p ? p.nextSibling : sel.firstChild); }
  } else {
    if (o) { sel._curtainOpt = o; o.remove(); }
    if (sel.value === 'curtain') sel.value = 'pillow';
  }
}

/* --------------------------------------------------------------------------
   2. les planches (gardées dans le navigateur)
   -------------------------------------------------------------------------- */
const KEY = 'ta-moodboards-v1';
const state = { activeBoardId: null, boards: [] };
const OLD_SHAPE = { card: 'card', cube: 'box', pillow: 'pillow', curtain: 'curtain', slab: 'tile', plank: 'plank', sphere: 'sphere' };
/* empreinte (largeur × hauteur) d'une forme sur le mur, pour ne pas poser un échantillon sur un autre */
const FOOT = { card: [1.5, 1.85], box: [1.65, 1.65], pillow: [1.75, 1.75], curtain: [1.95, 2.45], tile: [1.92, 1.92], plank: [2.15, 1.78], sphere: [2.1, 2.1] };

function migrate(b) {                   /* les planches de l'ancienne « table » 2.5D passent sur le mur */
  if (Array.isArray(b.items)) return b;
  if (!Array.isArray(b.objects)) return null;
  const list = [];
  b.objects.forEach(o => {
    if (!o || o.type !== 'sample' || !o.texId) return;
    list.push({ uid: o.id || uid(), matId: o.texId, shape: OLD_SHAPE[o.shape] || 'card',
      x: (o.x || 0) * 0.024, y: -(o.y || 0) * 0.024, rot: +o.rot || 0, scale: clamp(o.scale || 1, 0.4, 2) });
  });
  const placed = [];
  list.forEach(it => {
    const p = clearSpot(it.x, it.y, it, placed, 0.2); it.x = +p.x.toFixed(2); it.y = +p.y.toFixed(2);
    placed.push([it.x - FOOT[it.shape][0] / 2 - 0.1, it.x + FOOT[it.shape][0] / 2 + 0.1, it.y - FOOT[it.shape][1] / 2 - 0.1, it.y + FOOT[it.shape][1] / 2 + 0.1]);
  });
  const col = (b.bg && b.bg.mode === 'color' && b.bg.value) ? String(b.bg.value).toLowerCase() : '';
  const preset = Object.keys(WALL_PRESETS).find(k => WALL_PRESETS[k].col.toLowerCase() === col);
  return { id: b.id || uid(), name: b.name || L('Planche', 'Board', 'Board'), wall: col ? (preset || 'custom') : 'plaster', wallColor: col || null, items: list };
}
function seedBoard() {                 /* la planche d'exemple, aux mêmes places */
  const at = (c, e, shape, x, y, scale) => ({ uid: uid(), matId: c + ':' + e, shape, x, y, rot: 0, scale });
  return { id: 'board-' + Date.now(), name: L('Villa Carthage — Matériaux', 'Villa Carthage — Materials', 'Villa Carthage — Materialien'), wall: 'plaster', wallColor: '#EDE4D8', items: [
    at('wood', '005', 'box', -3.1, 1.35, 0.95),
    at('fabric', '001', 'pillow', -0.6, 1.35, 0.95),
    at('fabric', '004', 'curtain', 2.35, 0.2, 1.05),
    at('stone', '009', 'tile', -3.1, -1.35, 0.92),
    at('wood', '004', 'box', -0.45, -1.35, 0.92)
  ] };
}
let storageRead = false, storageEmpty = false;
function loadBoards() {
  if (!storageRead) {
    storageRead = true;
    let list = [];
    try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    state.boards = list.filter(b => b && typeof b === 'object').map(migrate).filter(Boolean);
    storageEmpty = !state.boards.length;
  }
  if (!state.boards.length && storageEmpty && allMaterials().length) { state.boards = [seedBoard()]; saveBoards(); }   /* rien de gardé : la planche d'exemple */
  if (!state.boards.some(b => b.id === state.activeBoardId)) state.activeBoardId = state.boards.length ? state.boards[0].id : null;
}
function saveBoards() { try { localStorage.setItem(KEY, JSON.stringify(state.boards)); } catch (e) { /* stockage refusé */ } }
let saveTimer = 0;
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveBoards, 500); };
const getActiveBoard = () => state.boards.find(b => b.id === state.activeBoardId) || state.boards[0];

/* position au hasard sur le mur, comme la page de référence, sans chevaucher ce qui y est déjà */
function clearSpot(x, y, it, boxes, gap) {
  const f = FOOT[it.shape] || [1.8, 1.8], hw = f[0] * it.scale / 2 + gap / 2, hh = f[1] * it.scale / 2 + gap / 2;
  const mx = Math.max(0, 5.8 - hw), my = Math.max(0, 3.2 - hh);
  const ok = (px, py) => !boxes.some(b => px + hw > b[0] && px - hw < b[1] && py + hh > b[2] && py - hh < b[3]);
  x = clamp(x, -mx, mx); y = clamp(y, -my, my);
  if (ok(x, y)) return { x: x, y: y };
  for (let d = 0.1; d < 12; d += 0.1)
    for (let a = 0; a < 16; a++) {
      const px = clamp(x + Math.cos(a * PI / 8) * d, -mx, mx), py = clamp(y + Math.sin(a * PI / 8) * d, -my, my);
      if (ok(px, py)) return { x: px, y: py };
    }
  return { x: x, y: y };
}
function randomSpot(board, shape, rx, ry) {
  const it = { shape: shape, scale: 0.95 };
  const boxes = (board.items || []).map(o => { const f = FOOT[o.shape] || [1.8, 1.8]; return [o.x - f[0] * o.scale / 2 - 0.15, o.x + f[0] * o.scale / 2 + 0.15, o.y - f[1] * o.scale / 2 - 0.15, o.y + f[1] * o.scale / 2 + 0.15]; });
  let p = null;
  for (let i = 0; i < 24; i++) { p = clearSpot(rnd(-rx, rx), rnd(-ry, ry), it, boxes, 0.3); if (okSpot(p, it, boxes)) break; }
  return { x: +p.x.toFixed(2), y: +p.y.toFixed(2) };
}
function okSpot(p, it, boxes) {
  const f = FOOT[it.shape] || [1.8, 1.8], hw = f[0] * it.scale / 2 + 0.15, hh = f[1] * it.scale / 2 + 0.15;
  return !boxes.some(b => p.x + hw > b[0] && p.x - hw < b[1] && p.y + hh > b[2] && p.y - hh < b[3]);
}

/* --------------------------------------------------------------------------
   3. matières et formes (three.js r159, vraies cartes PBR de la bibliothèque)
   -------------------------------------------------------------------------- */
const matCache = new Map(), texCache = new Map();
/* cartes PBR : [r, g, b, sRGB] — les neutres servent quand l'URL manque */
const CH = { basecolor: [201, 186, 160, 1], normal: [128, 128, 255, 0], roughness: [128, 128, 128, 0], metalness: [0, 0, 0, 0], height: [128, 128, 128, 0], opacity: [255, 255, 255, 0], ao: [255, 255, 255, 0], emissive: [0, 0, 0, 1] };
function solidTex(r, g, b, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const x = c.getContext('2d'); x.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')'; x.fillRect(0, 0, 1, 1);
  const t = new T.CanvasTexture(c); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; return t;
}
/* une carte arrive sur une texture neutre déjà en place, puis prend sa place quand elle est lue */
function tex3(url, ch, m, slot) {
  const c4 = CH[ch];
  if (!url || String(url).indexOf('__blank__') === 0) return solidTex(c4[0], c4[1], c4[2], !!c4[3]);
  let e = texCache.get(url);
  if (!e) {
    e = { b: solidTex(c4[0], c4[1], c4[2], !!c4[3]), t: null, cbs: [] }; texCache.set(url, e);
    new T.TextureLoader().load(url, t => {
      t.colorSpace = c4[3] ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
      if (ch === 'ao' && 'channel' in t) t.channel = 0;   /* l'AO partage les uv de la carte de base */
      if (MB) t.anisotropy = Math.min(8, MB.renderer.capabilities.getMaxAnisotropy());
      e.t = t; e.cbs.splice(0).forEach(f => f(t)); if (MB) MB.dirty = true;
    }, undefined, () => console.warn('[moodboard] carte illisible :', String(url).slice(0, 48)));
  }
  if (e.t) return e.t;
  e.cbs.push(t => { if (m && m[slot] === e.b) { m[slot] = t; m.needsUpdate = true; } });
  return e.b;
}
function createThreeMaterial(m, doubleSided) {
  const key = m.id + (doubleSided ? '|' : '');
  let mat = matCache.get(key); if (mat) return mat;
  if (!m) return matCache.get(key) || matCache.set(key, new T.MeshStandardMaterial({ color: 0xc9b8a2 })).get(key);
  const e = m.entry || {}, c = m.cat || {}, maps = e.maps || {};
  const P = TA.matParams ? TA.matParams(e, c) : { displacement: .012, clearcoat: 0, sheen: 0, env: 1, normal: 1 };   /* réglages de l'aperçu du studio */
  mat = new T.MeshPhysicalMaterial({ roughness: 1, metalness: 1, side: doubleSided ? T.DoubleSide : T.FrontSide });
  mat.map = tex3(maps.basecolor, 'basecolor', mat, 'map');
  mat.normalMap = tex3(maps.normal, 'normal', mat, 'normalMap');
  mat.roughnessMap = tex3(maps.roughness, 'roughness', mat, 'roughnessMap');
  mat.metalnessMap = tex3(maps.metalness, 'metalness', mat, 'metalnessMap');
  mat.displacementMap = tex3(maps.height, 'height', mat, 'displacementMap');
  /* cartes étendues — seulement si l'URL existe dans le JSON */
  if (maps.opacity) { mat.alphaMap = tex3(maps.opacity, 'opacity', mat, 'alphaMap'); mat.transparent = true; mat.alphaTest = 0.02; }
  if (maps.ao) { mat.aoMap = tex3(maps.ao, 'ao', mat, 'aoMap'); mat.aoMapIntensity = 1; }
  if (maps.emissive) { mat.emissiveMap = tex3(maps.emissive, 'emissive', mat, 'emissiveMap'); mat.emissive.setRGB(1, 1, 1); mat.emissiveIntensity = 1; }
  mat.displacementScale = P.displacement; mat.displacementBias = -0.5 * P.displacement;
  mat.normalScale.set(P.normal, P.normal);
  mat.sheen = Math.max(0.02, P.sheen); mat.sheenRoughness = 0.5; mat.sheenColor.setRGB(1, 1, 1);
  mat.clearcoat = Math.max(0.001, P.clearcoat); mat.clearcoatRoughness = 0.12;
  mat.envMapIntensity = P.env;
  matCache.set(key, mat); return mat;
}

/* les formes de la page de référence, montées face au spectateur */
function buildShapeMesh(shapeType, m) {
  const group = new T.Group();
  const isFabricShape = (shapeType === 'curtain');
  const pbrMat = createThreeMaterial(m || allMaterials()[0], isFabricShape);

  if (shapeType === 'sphere') {
    const geo = new T.SphereGeometry(1.05, 64, 64);
    const mesh = new T.Mesh(geo, pbrMat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    group.userData.backZ = -1.05;
  } else if (shapeType === 'box') {
    const geo = new T.BoxGeometry(1.65, 1.65, 0.42, 16, 16, 6);
    const mesh = new T.Mesh(geo, pbrMat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    group.userData.backZ = -0.21;
  } else if (shapeType === 'card') {
    const geo = new T.BoxGeometry(1.5, 1.85, 0.08, 4, 4, 2);
    const mesh = new T.Mesh(geo, pbrMat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    group.userData.backZ = -0.04;
  } else if (shapeType === 'pillow') {
    // Custom plump 3D pillow/cushion geometry with puffed center & pinched seams
    const geo = new T.BoxGeometry(1.75, 1.75, 0.55, 36, 36, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const nx = x / 0.875;
      const ny = y / 0.875;
      const r2 = Math.min(1, nx * nx + ny * ny);
      const puff = Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.5);
      // Taper seams at edges and puff center
      const zScale = 0.25 + 1.35 * Math.pow(Math.max(0, puff), 0.72);
      z *= zScale;
      // Softly round the silhouette
      const edgePull = 1.0 - 0.06 * r2;
      pos.setXYZ(i, x * edgePull, y * edgePull, z);
    }
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, pbrMat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    group.userData.backZ = -0.36;
  } else if (shapeType === 'curtain') {
    // Custom draped 3D curtain geometry with vertical sinusoidal folds & top rod
    const geo = new T.PlaneGeometry(1.75, 2.25, 64, 40);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const ny = (y + 1.125) / 2.25; // 0 bottom, 1 top
      const foldFreq = 5.5;
      const amp = 0.14 * (0.45 + 0.55 * (1 - ny)); // tighter at top header, fuller below
      const z = Math.sin(x * foldFreq + 0.4) * amp + Math.sin(x * foldFreq * 2.1) * 0.025;
      const gatherX = x * (0.92 + 0.08 * (1 - ny));
      pos.setXYZ(i, gatherX, y, z + 0.15);
    }
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, pbrMat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);

    // Subtle architectural curtain rod at top
    const rodGeo = new T.CylinderGeometry(0.032, 0.032, 1.95, 16);
    rodGeo.rotateZ(Math.PI / 2);
    const rod = new T.Mesh(rodGeo, MB.rodMat);
    rod.position.set(0, 1.15, 0.15);
    rod.castShadow = true;
    group.add(rod);
    group.userData.backZ = -0.02;
  } else if (shapeType === 'tile') {
    // 4-part Square Tile Slab (2x2 grid with recessed grout seams)
    const backGeo = new T.BoxGeometry(1.92, 1.92, 0.12);
    const back = new T.Mesh(backGeo, MB.groutMat);
    back.castShadow = true; back.receiveShadow = true;
    group.add(back);

    const tileSize = 0.88;
    const gap = 0.055;
    const offset = tileSize / 2 + gap / 2;
    const coords = [[-offset, offset], [offset, offset], [-offset, -offset], [offset, -offset]];
    const tileGeo = new T.BoxGeometry(tileSize, tileSize, 0.14);
    coords.forEach(([cx, cy]) => {
      const tMesh = new T.Mesh(tileGeo, pbrMat);
      tMesh.position.set(cx, cy, 0.07);
      tMesh.castShadow = true; tMesh.receiveShadow = true;
      group.add(tMesh);
    });
    group.userData.backZ = -0.06;
  } else if (shapeType === 'plank') {
    // 4-part Rectangular Plank Slab (4 horizontal elongated planks with recessed seams)
    const backGeo = new T.BoxGeometry(2.15, 1.78, 0.10);
    const back = new T.Mesh(backGeo, MB.groutMat);
    back.castShadow = true; back.receiveShadow = true;
    group.add(back);

    const plankW = 2.08;
    const plankH = 0.39;
    const gap = 0.045;
    const plankGeo = new T.BoxGeometry(plankW, plankH, 0.14);
    for (let i = 0; i < 4; i++) {
      const py = (1.5 - i) * (plankH + gap);
      const pMesh = new T.Mesh(plankGeo, pbrMat);
      pMesh.position.set(0, py, 0.065);
      pMesh.castShadow = true; pMesh.receiveShadow = true;
      group.add(pMesh);
    }
    group.userData.backZ = -0.05;
  }

  return group;
}

/* --------------------------------------------------------------------------
   4. MODALS HELPER & MOODBOARD MANAGER / ADD / PICK
   -------------------------------------------------------------------------- */
const MODALS = ['mbBoards', 'mbAdd', 'mbPick', 'mbExportModal'];
function openModal(id) { document.getElementById(id).classList.add('open'); syncBody(); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); syncBody(); }
/* le site garde ses raccourcis clavier pour lui pendant que le moodboard est ouvert, et sa 3D se met en pause */
function syncBody() {
  const ed = byId('mbEditor').classList.contains('open');
  const on = ed || MODALS.some(id => byId(id).classList.contains('open'));
  document.body.classList.toggle('mb-open', on);
  document.body.classList.toggle('locked', ed);
  if (TA.app && TA.app.sHero) TA.app.sHero.active = !ed && !TA.app.idxOpen;
}

function renderBoardsModal() {
  const d = Object.assign({}, I18N.en, I18N[LANG()]), list = byId('boardsList');
  list.innerHTML = state.boards.map(b => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border:1px solid var(--hair);background:var(--paper);">
        <div>
          <div style="font-weight:700;font-size:12.5px;text-transform:uppercase;">${esc(b.name)}</div>
          <div style="font-family:var(--font-mono);font-size:10px;color:var(--mut);">${fmt(b.items.length === 1 ? d.n_mat : d.n_mats, { n: b.items.length })}</div>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn-outline" data-open-b="${esc(b.id)}" style="padding:6px 10px;">${d.open}</button>
          ${state.boards.length > 1 ? `<button class="mbe-mini-btn danger" data-del-b="${esc(b.id)}" title="${d.t_del}">✕</button>` : ''}
        </div>
      </div>
    `).join('');
  list.querySelectorAll('[data-open-b]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal('mbBoards');
      openMoodboardEditor(btn.dataset.openB);
    });
  });
  list.querySelectorAll('[data-del-b]').forEach(btn => {
    btn.addEventListener('click', () => {          /* deux clics : une planche ne se rattrape pas */
      if (btn.dataset.arm !== '1') { btn.dataset.arm = '1'; btn.textContent = d.confirm; setTimeout(() => { btn.dataset.arm = ''; btn.textContent = '✕'; }, 2600); return; }
      state.boards = state.boards.filter(x => x.id !== btn.dataset.delB);
      if (state.activeBoardId === btn.dataset.delB) state.activeBoardId = state.boards.length ? state.boards[0].id : null;
      saveBoards(); renderBoardsModal();
    });
  });
}

function openBoards() { loadBoards(); renderBoardsModal(); openModal('mbBoards'); }

/* Add to Moodboard from Studio */
function openAddModal() {
  loadBoards();
  const app = TA.app, cat = app && app.cat, entry = app && app.entry;
  if (!cat || !entry) { showToast(L('Choisissez d\u2019abord une matière dans la bibliothèque.', 'Pick a material in the library first.', 'Wählen Sie zuerst ein Material aus der Bibliothek.')); return; }
  const m = matById(cat.id + ':' + entry.id);
  if (!state.boards.length) { state.boards = [seedBoard()]; saveBoards(); }
  byId('addMatName').textContent = matName(m);
  byId('addBoardSelect').innerHTML = state.boards.map(b => `<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('');
  if (state.boards.some(b => b.id === state.activeBoardId)) byId('addBoardSelect').value = state.activeBoardId;
  byId('addShapeSelect').value = studioShape();
  setCurtainOption(byId('addShapeSelect'), m && m.cat && m.cat.id);
  openModal('mbAdd');
}
function confirmAdd() {
  const bId = byId('addBoardSelect').value;
  const sh = byId('addShapeSelect').value;
  const board = state.boards.find(b => b.id === bId);
  const app = TA.app, m = app && app.cat && app.entry ? matById(app.cat.id + ':' + app.entry.id) : null;
  if (board && m) {
    board.items.push(Object.assign({ uid: uid(), matId: m.id, shape: sh, rot: 0, scale: 0.95 }, randomSpot(board, sh, 2.25, 1.2)));
    saveSoon();
  }
  closeModal('mbAdd');
  if (board) openMoodboardEditor(bId);
  if (m) showToast(L(`${matName(m)} ajouté au mur 3D`, `${matName(m)} added to the 3D wall`, `${matName(m)} zur 3D-Wand hinzugefügt`));
}

/* --------------------------------------------------------------------------
   5. 3D VERTICAL WALL MOODBOARD ENGINE (#cv-mb)
   -------------------------------------------------------------------------- */
const WALL_PRESETS = {
  plaster: { col: '#EDE4D8', rough: 0.88 },
  white: { col: '#F8F8F6', rough: 0.92 },
  slate: { col: '#2A2D30', rough: 0.78 },
  travertine: { col: '#DDD0BC', rough: 0.74 }
};
let MB = null;                            /* moteur, créé à la première ouverture de l'éditeur */
let mbSelectedUid = null;                 // Selection outline ring

function initEngine() {
  const canvas = byId('cv-mb');
  if (!T || !canvas) return null;
  let mbRenderer;
  try { mbRenderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, preserveDrawingBuffer: true }); }
  catch (e) { console.warn('[moodboard] WebGL indisponible :', e.message || e); return null; }
  mbRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mbRenderer.shadowMap.enabled = true;
  mbRenderer.shadowMap.type = T.PCFSoftShadowMap;
  mbRenderer.outputColorSpace = T.SRGBColorSpace;          /* three.js r159 */
  mbRenderer.toneMapping = T.ACESFilmicToneMapping;
  mbRenderer.toneMappingExposure = 0.68;   /* réglé sur le rendu réel : les finitions du mur restent lisibles */

  const mbScene = new T.Scene();
  mbScene.background = new T.Color('#E5E0D8');
  if (TA.envFor) { try { const env = TA.envFor(mbRenderer); if (env) mbScene.environment = env; } catch (e) { /* décor d'éclairage indisponible */ } }

  const mbCamera = new T.PerspectiveCamera(40, 1, 0.1, 100);

  // Vertical Wall at Z = 0 facing +Z
  const wallGeo = new T.PlaneGeometry(14, 8.5);
  const wallMat = new T.MeshStandardMaterial({ color: 0xEDE4D8, roughness: 0.88, metalness: 0.0 });
  const wallMesh = new T.Mesh(wallGeo, wallMat);
  wallMesh.receiveShadow = true;
  wallMesh.position.set(0, 0, 0);
  mbScene.add(wallMesh);

  // Subtle architectural wall frame/border
  const wallBorder = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(14, 8.5, 0.02)),
    new T.LineBasicMaterial({ color: 0x0A0A0A, transparent: true, opacity: 0.14 })
  );
  mbScene.add(wallBorder);

  // Vertical Grid Overlay on Z = 0.005
  const wallGrid = new T.GridHelper(14, 28, 0x0A0A0A, 0x0A0A0A);
  wallGrid.rotation.x = Math.PI / 2;
  wallGrid.position.z = 0.006;
  wallGrid.material.transparent = true;
  wallGrid.material.opacity = 0.07;
  mbScene.add(wallGrid);

  // Lighting for Vertical Wall (three.js r155+ compte les lumières en unités physiques : × π)
  const mbAmb = new T.HemisphereLight(0xffffff, 0xd8cec0, 0.72 * PI);
  mbScene.add(mbAmb);

  const mbDirLight = new T.DirectionalLight(0xfff9f0, 1.25 * PI);
  mbDirLight.position.set(4.5, 4.5, 7.5);
  mbDirLight.castShadow = true;
  mbDirLight.shadow.mapSize.width = 2048;
  mbDirLight.shadow.mapSize.height = 2048;
  mbDirLight.shadow.camera.left = -8;
  mbDirLight.shadow.camera.right = 8;
  mbDirLight.shadow.camera.top = 5.5;
  mbDirLight.shadow.camera.bottom = -5.5;
  mbDirLight.shadow.bias = -0.0005;
  mbScene.add(mbDirLight);

  const mbItemsGroup = new T.Group();
  mbScene.add(mbItemsGroup);

  const groutMat = new T.MeshStandardMaterial({ color: 0xd6cfc5, roughness: 0.92, metalness: 0.0 });
  const rodMat = new T.MeshStandardMaterial({ color: 0x222222, roughness: 0.35, metalness: 0.85 });

  return MB = {
    renderer: mbRenderer, scene: mbScene, camera: mbCamera, canvas: canvas, itemsGroup: mbItemsGroup,
    wallMat: wallMat, wallGrid: wallGrid, dirLight: mbDirLight, groutMat: groutMat, rodMat: rodMat,
    // Selection outline ring
    meshes: new Map(),                  // uid -> Group
    dirty: true,                        /* le rendu se fait quand la vue bouge ou change */
    // SketchUp-style Camera Orbit/Pan/Zoom State
    cam: {
      azimuth: 0, polar: Math.PI / 2, dist: 10.5,
      targetX: 0, targetY: 0,
      goalAz: 0, goalPol: Math.PI / 2, goalDist: 10.5, goalTX: 0, goalTY: 0
    }
  };
}
const engine = () => MB || initEngine();

function updateMbCamera(instant = false) {
  const k = instant ? 1 : 0.14;
  const c = MB.cam;
  c.azimuth += (c.goalAz - c.azimuth) * k;
  c.polar += (c.goalPol - c.polar) * k;
  c.dist += (c.goalDist - c.dist) * k;
  c.targetX += (c.goalTX - c.targetX) * k;
  c.targetY += (c.goalTY - c.targetY) * k;

  const x = c.targetX + c.dist * Math.sin(c.polar) * Math.sin(c.azimuth);
  const y = c.targetY + c.dist * Math.cos(c.polar);
  const z = c.dist * Math.sin(c.polar) * Math.cos(c.azimuth);
  MB.camera.position.set(x, y, z);
  MB.camera.lookAt(c.targetX, c.targetY, 0);
  /* zoom illimité : les plans proche / lointain suivent la distance, la scène reste
     nette de la loupe (dist 0,05) à l'orbite (dist 10 000 000) sans z-fighting ni brouillard */
  const near = Math.max(0.001, c.dist * 0.01);
  const far = c.dist * 40 + 300;
  if (near !== MB.camera.near || far !== MB.camera.far) {
    MB.camera.near = near;
    MB.camera.far = far;
    MB.camera.updateProjectionMatrix();
  }
  return Math.abs(c.goalAz - c.azimuth) + Math.abs(c.goalPol - c.polar) + Math.abs(c.goalDist - c.dist) + Math.abs(c.goalTX - c.targetX) + Math.abs(c.goalTY - c.targetY) > 1e-4;
}

function resetMbView() {
  const c = MB.cam;
  c.goalAz = 0;
  c.goalPol = Math.PI / 2;
  c.goalDist = 10.5;
  c.goalTX = 0;
  c.goalTY = 0;
}

function resizeMb() {
  if (!MB) return;
  const rect = MB.canvas.parentElement.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  MB.renderer.setSize(rect.width, rect.height, false);
  MB.camera.aspect = rect.width / rect.height;
  MB.camera.updateProjectionMatrix();
  MB.dirty = true;
}

let rafId = 0;
function animateMb() {                   /* rendu à la demande : seulement quand la vue bouge ou change */
  if (!MB || !byId('mbEditor').classList.contains('open')) return;
  rafId = requestAnimationFrame(animateMb);
  const moving = updateMbCamera(false);
  if (moving || MB.dirty) {
    positionDepthPop();                /* le curseur de distance suit son élément */
    MB.renderer.render(MB.scene, MB.camera); MB.dirty = false;
  }
}

function applyWallFinish(wallType, customHex) {
  if (!MB) return;
  const p = WALL_PRESETS[wallType];
  const hex = customHex || (p ? p.col : '#EDE4D8');
  MB.wallMat.color.set(hex);
  MB.wallMat.roughness = p ? p.rough : 0.85;
  MB.dirty = true;
  byId('wallCustomColor').value = hex;
  document.querySelectorAll('#wallSwatches .wall-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.wall === wallType);
  });
}

/* Distance d'un élément au mur : le curseur va de 0 (posé sur le mur) à
   100 (loin devant). Deux éléments superposés à des distances différentes ne
   s'intersectent jamais — c'est l'empilement propre. */
const DEPTH_UNIT = 0.015;              /* 100 × 0,015 = 1,50 m de portée */
const depthZ = it => clamp(+it.depth || 0, 0, 100) * DEPTH_UNIT;
const depthMeters = it => (depthZ(it)).toFixed(2);

function rebuildMbScene() {
  if (!MB) { syncInspectorUI(); return; }
  removeDepthGuide();
  MB.itemsGroup.children.slice().forEach(grp => {
    MB.itemsGroup.remove(grp);
    grp.traverse(o => { if (o.isMesh) o.geometry.dispose(); });     /* les matières sont partagées */
  });
  MB.meshes.clear();
  const board = getActiveBoard();
  byId('mbTitleInput').value = board.name;
  applyWallFinish(board.wall, board.wallColor);

  board.items.forEach(item => {
    const mat = matById(item.matId) || allMaterials()[0];
    const grp = buildShapeMesh(item.shape, mat);
    grp.userData.uid = item.uid;
    grp.scale.setScalar(item.scale);
    grp.rotation.z = item.rot * DEG;
    // Keep mounted upright; the depth slider pushes it away from the Z=0 wall
    const zFlush = Math.abs(grp.userData.backZ || 0.2) * item.scale + 0.02;
    grp.userData.zFlush = zFlush;
    grp.position.set(item.x, item.y, zFlush + depthZ(item));

    // Tag all child meshes for raycasting
    grp.traverse(obj => { if (obj.isMesh) obj.userData.uid = item.uid; });
    MB.itemsGroup.add(grp);
    MB.meshes.set(item.uid, grp);
  });
  MB.dirty = true;

  syncInspectorUI();
}

function syncInspectorUI() {
  const board = getActiveBoard();
  const item = board ? board.items.find(i => i.uid === mbSelectedUid) : null;
  const flt = byId('mbeFloat');
  const side = byId('sideInspector');
  const empty = byId('sideEmptyHint');
  const stage = document.querySelector('#mbEditor .mbe-stage');
  if (stage) stage.classList.toggle('has-sel', !!item);   /* l'aide en bas à gauche s'efface devant la barre de l'élément */

  if (!item) {
    flt.classList.remove('show');
    side.style.display = 'none';
    empty.style.display = 'block';
    hideDepthPop();
    return;
  }

  const mat = matById(item.matId) || allMaterials()[0];
  const name = matName(mat);
  const rotStr = `${item.rot}°`;
  const scStr = `${item.scale.toFixed(1)}×`;

  byId('fltName').textContent = name;
  byId('fltShape').textContent = item.shape.toUpperCase();
  byId('fltRotVal').textContent = rotStr;
  byId('fltScaleVal').textContent = scStr;
  flt.classList.add('show');

  byId('sideMatName').textContent = name;
  byId('sideShapeBadge').textContent = item.shape.toUpperCase();
  byId('sideShapeSelect').value = item.shape;
  setCurtainOption(byId('sideShapeSelect'), mat.cat && mat.cat.id);
  byId('sideRotVal').textContent = rotStr;
  byId('sideScaleVal').textContent = scStr;
  side.style.display = 'block';
  empty.style.display = 'none';
  showDepthPop(item);                     /* le petit curseur de distance, à côté de l'élément */
}

/* ── petit curseur « Distance du mur » ──────────────────────────────────
   Chaque clic sur un élément fait apparaître ce curseur à côté de lui :
   il règle sa distance au mur (0 = posé, 100 = loin devant). Une ligne
   pointillée bleue relie l'élément au mur — l'empilement reste lisible. */
let depthGuide = null;                            /* ligne pointillée 3D mur → élément */
function removeDepthGuide() {
  if (depthGuide && MB) {
    MB.scene.remove(depthGuide);
    depthGuide.geometry.dispose(); depthGuide.material.dispose();
    depthGuide = null;
  }
}
function updateDepthGuide(item) {
  if (!MB) return;
  const grp = MB.meshes.get(item.uid);
  if (!grp) { removeDepthGuide(); return; }
  if (!depthGuide) {
    depthGuide = new T.Line(new T.BufferGeometry(),
      new T.LineDashedMaterial({ color: 0x2C63B8, dashSize: 0.085, gapSize: 0.055, transparent: true, opacity: 0.95 }));
    depthGuide.frustumCulled = false;
    MB.scene.add(depthGuide);
  }
  depthGuide.geometry.setFromPoints([
    new T.Vector3(item.x, item.y, 0.012),
    new T.Vector3(item.x, item.y, grp.position.z)
  ]);
  depthGuide.computeLineDistances();
}
function showDepthPop(item) {
  const pop = byId('mbeDepthPop');
  if (!pop) return;
  pop.hidden = false;
  byId('mdpRange').value = clamp(+item.depth || 0, 0, 100);
  syncDepthVal(item);
  positionDepthPop();
  updateDepthGuide(item);
}
function hideDepthPop() {
  const pop = byId('mbeDepthPop');
  if (pop && !pop.hidden) { pop.hidden = true; pop.style.left = ''; pop.style.top = ''; }
  removeDepthGuide();
}
function syncDepthVal(item) {
  const v = byId('mdpVal');
  if (v) v.textContent = depthMeters(item) + ' m';
}
function positionDepthPop() {
  const pop = byId('mbeDepthPop');
  if (!pop || pop.hidden || !MB || !mbSelectedUid) return;
  const grp = MB.meshes.get(mbSelectedUid);
  const stage = document.querySelector('#mbEditor .mbe-stage');
  if (!grp || !stage) return;
  const v = grp.position.clone().project(MB.camera);
  const r = MB.canvas.getBoundingClientRect(), rs = stage.getBoundingClientRect();
  const sx = r.left - rs.left + (v.x * 0.5 + 0.5) * r.width;
  const sy = r.top - rs.top + (-v.y * 0.5 + 0.5) * r.height;
  const pw = pop.offsetWidth || 230, ph = pop.offsetHeight || 42;
  let x = sx + 28, y = sy - ph / 2;                /* juste à droite de l'élément */
  if (x + pw > rs.width - 12) x = Math.max(12, sx - pw - 28);   /* à gauche si ça déborde */
  y = clamp(y, 12, Math.max(12, rs.height - ph - 12));
  pop.style.left = Math.round(x) + 'px';
  pop.style.top = Math.round(y) + 'px';
}
function bindDepthPop() {
  const range = byId('mdpRange');
  if (!range) return;
  range.addEventListener('input', () => {
    const board = getActiveBoard();
    const item = board && board.items.find(i => i.uid === mbSelectedUid);
    if (!item || !MB) return;
    item.depth = clamp(+range.value || 0, 0, 100);
    const grp = MB.meshes.get(item.uid);
    if (grp) grp.position.z = (grp.userData.zFlush || 0) + depthZ(item);
    syncDepthVal(item);
    updateDepthGuide(item);
    MB.dirty = true;
    saveSoon();
  });
}

function modifySelected(fn) {
  const board = getActiveBoard();
  if (!board) return;
  const item = board.items.find(i => i.uid === mbSelectedUid);
  if (!item) return;
  fn(item, board);
  rebuildMbScene();
  saveSoon();
}

// Inspector Actions (Floating bar + Right panel synced)
function bindAct(id, fn) { byId(id).addEventListener('click', () => modifySelected(fn)); }
function bindInspector() {
  bindAct('fltRotL', it => { it.rot = (it.rot - 15) % 360; });
  bindAct('fltRotR', it => { it.rot = (it.rot + 15) % 360; });
  bindAct('sideRotL', it => { it.rot = (it.rot - 15) % 360; });
  bindAct('sideRotR', it => { it.rot = (it.rot + 15) % 360; });
  bindAct('fltScaleDown', it => { it.scale = Math.max(0.4, +(it.scale - 0.1).toFixed(1)); });
  bindAct('fltScaleUp', it => { it.scale = Math.min(2.0, +(it.scale + 0.1).toFixed(1)); });
  bindAct('sideScaleDown', it => { it.scale = Math.max(0.4, +(it.scale - 0.1).toFixed(1)); });
  bindAct('sideScaleUp', it => { it.scale = Math.min(2.0, +(it.scale + 0.1).toFixed(1)); });

  byId('fltDup').addEventListener('click', dupSelected);
  byId('sideDupBtn').addEventListener('click', dupSelected);
  byId('fltDel').addEventListener('click', delSelected);
  byId('sideDelBtn').addEventListener('click', delSelected);

  byId('sideShapeSelect').addEventListener('change', e => {
    modifySelected(it => { it.shape = e.target.value; });
  });

  bindDepthPop();                       /* le petit curseur de distance au mur */

  // Wall Finish & Lighting Controls
  byId('wallSwatches').addEventListener('click', e => {
    const btn = e.target.closest('.wall-btn'), b = getActiveBoard();
    if (!btn || !b) return;
    b.wall = btn.dataset.wall;
    b.wallColor = null;
    applyWallFinish(b.wall, null);
    saveSoon();
  });
  byId('wallCustomColor').addEventListener('input', e => {
    const b = getActiveBoard(); if (!b) return;
    b.wall = 'custom';
    b.wallColor = e.target.value;
    applyWallFinish('custom', e.target.value);
    saveSoon();
  });
  byId('mbGridToggle').addEventListener('click', e => {
    if (!MB) return;
    MB.wallGrid.visible = !MB.wallGrid.visible;
    e.target.textContent = MB.wallGrid.visible ? 'ON' : 'OFF';
    MB.dirty = true;
  });
  byId('mbLightAngle').addEventListener('input', e => {
    if (!MB) return;
    const rad = parseFloat(e.target.value) * DEG;
    MB.dirLight.position.x = Math.sin(rad) * 8.5;
    MB.dirLight.position.z = Math.cos(rad) * 8.5;
    MB.dirty = true;
  });
  byId('mbLightInt').addEventListener('input', e => {
    if (!MB) return;
    MB.dirLight.intensity = parseFloat(e.target.value) * PI;
    MB.dirty = true;
  });
  byId('mbTitleInput').addEventListener('input', e => {
    const b = getActiveBoard(); if (!b) return;
    b.name = e.target.value;
    saveSoon();
  });
}
function dupSelected() {
  modifySelected((it, board) => {
    const copy = { ...it, uid: uid(), x: it.x + 0.5, y: it.y - 0.4 };
    board.items.push(copy);
    mbSelectedUid = copy.uid;
  });
}
function delSelected() {
  modifySelected((it, board) => {
    board.items = board.items.filter(x => x.uid !== it.uid);
    mbSelectedUid = null;
  });
}

// 3D Raycasting & SketchUp-Style Pointer Interaction on Vertical Wall
function bindWall() {
  const mbCanvas = byId('cv-mb');
  const raycaster = new T.Raycaster();
  const wallPlane = new T.Plane(new T.Vector3(0, 0, 1), 0);
  const pointerNDC = new T.Vector2();
  const dragOffset = new T.Vector3();
  let mbMode = 'none'; // 'dragItem' | 'orbit' | 'pan'
  let mbPrevX = 0, mbPrevY = 0;

  function getPointerNDC(e) {
    const rect = mbCanvas.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  mbCanvas.addEventListener('contextmenu', e => e.preventDefault());
  mbCanvas.addEventListener('pointerdown', e => {
    if (!MB) return;
    getPointerNDC(e);
    mbPrevX = e.clientX; mbPrevY = e.clientY;
    try { mbCanvas.setPointerCapture(e.pointerId); } catch (err) { /* capture refusée */ }

    if (e.shiftKey) {
      mbMode = 'pan'; mbCanvas.classList.add('dragging'); return;
    }
    if (e.button === 1 || e.button === 2) {
      mbMode = 'orbit'; mbCanvas.classList.add('dragging'); return;
    }

    // Left click: check if hitting an item
    raycaster.setFromCamera(pointerNDC, MB.camera);
    const hits = raycaster.intersectObjects(MB.itemsGroup.children, true);
    if (hits.length > 0) {
      const uid = hits[0].object.userData.uid;
      mbSelectedUid = uid;
      syncInspectorUI();
      const hitPt = new T.Vector3();
      raycaster.ray.intersectPlane(wallPlane, hitPt);
      const grp = MB.meshes.get(uid);
      dragOffset.set(grp.position.x - hitPt.x, grp.position.y - hitPt.y, 0);
      mbMode = 'dragItem';
      mbCanvas.classList.add('dragging');
    } else {
      mbSelectedUid = null;
      syncInspectorUI();
      mbMode = 'orbit';
      mbCanvas.classList.add('dragging');
    }
  });

  mbCanvas.addEventListener('pointermove', e => {
    if (mbMode === 'none' || !MB) return;
    const dx = e.clientX - mbPrevX;
    const dy = e.clientY - mbPrevY;
    mbPrevX = e.clientX; mbPrevY = e.clientY;

    if (mbMode === 'dragItem' && mbSelectedUid) {
      getPointerNDC(e);
      raycaster.setFromCamera(pointerNDC, MB.camera);
      const hitPt = new T.Vector3();
      if (raycaster.ray.intersectPlane(wallPlane, hitPt)) {
        const nx = Math.max(-5.8, Math.min(5.8, hitPt.x + dragOffset.x));
        const ny = Math.max(-3.2, Math.min(3.2, hitPt.y + dragOffset.y));
        const grp = MB.meshes.get(mbSelectedUid);
        if (grp) { grp.position.x = nx; grp.position.y = ny; }
        const item = getActiveBoard().items.find(i => i.uid === mbSelectedUid);
        if (item) { item.x = +nx.toFixed(3); item.y = +ny.toFixed(3); }
        MB.dirty = true;
      }
    } else if (mbMode === 'orbit') {
      const c = MB.cam;
      c.goalAz = Math.max(-0.85, Math.min(0.85, c.goalAz - dx * 0.005));
      c.goalPol = Math.max(0.85, Math.min(2.25, c.goalPol - dy * 0.005));
      MB.dirty = true;
    } else if (mbMode === 'pan') {
      const c = MB.cam, factor = c.dist * 0.0014;
      /* les limites du pan suivent le zoom : on peut voyager loin quand on est loin */
      const limX = Math.max(4.5, c.goalDist * 0.75), limY = Math.max(2.5, c.goalDist * 0.55);
      c.goalTX = Math.max(-limX, Math.min(limX, c.goalTX - dx * factor));
      c.goalTY = Math.max(-limY, Math.min(limY, c.goalTY + dy * factor));
      MB.dirty = true;
    }
  });

  mbCanvas.addEventListener('pointerup', () => {
    if (mbMode === 'none') return;
    mbMode = 'none';
    mbCanvas.classList.remove('dragging');
    saveSoon();
  });
  mbCanvas.addEventListener('pointercancel', () => { mbMode = 'none'; mbCanvas.classList.remove('dragging'); });

  /* molette : zoom avant / arrière SANS LIMITE (zoom exponentiel) — le point du mur
     sous le curseur reste immobile à l'écran, comme dans SketchUp : on plonge dans
     un échantillon ou on recule à l'infini, la caméra suit sans jamais buter. */
  mbCanvas.addEventListener('wheel', e => {
    if (!MB) return;
    e.preventDefault();
    const c = MB.cam;
    const step = clamp(e.deltaY, -320, 320) * 0.0016;      /* ΔY borné (trackpad) mais la distance ne l'est pas */
    const prevDist = c.goalDist;
    c.goalDist = Math.max(0.05, prevDist * Math.exp(step)); /* de la loupe (5 cm) à l'orbite (10 000 km) */
    /* zoom vers le curseur : la cible glisse pour garder le point visé fixe à l'écran */
    getPointerNDC(e);
    raycaster.setFromCamera(pointerNDC, MB.camera);
    const hitPt = new T.Vector3();
    if (raycaster.ray.intersectPlane(wallPlane, hitPt)) {
      const k = c.goalDist / prevDist;
      const limX = Math.max(4.5, c.goalDist * 0.75), limY = Math.max(2.5, c.goalDist * 0.55);
      c.goalTX = clamp(hitPt.x - (hitPt.x - c.goalTX) * k, -limX, limX);
      c.goalTY = clamp(hitPt.y - (hitPt.y - c.goalTY) * k, -limY, limY);
    }
    MB.dirty = true;
  }, { passive: false });
}

// Open / Close Moodboard Editor
function openMoodboardEditor(boardId) {
  loadBoards();
  if (!state.boards.length) return;
  if (!state.boards.some(b => b.id === boardId)) boardId = state.boards[0].id;
  state.activeBoardId = boardId;
  mbSelectedUid = null;
  byId('mbEditor').classList.add('open');
  syncBody();
  if (!engine()) { showToast(L('La 3D n\u2019est pas disponible sur cet appareil (WebGL).', '3D is not available on this device (WebGL).', '3D ist auf diesem Gerät nicht verfügbar (WebGL).'));
  syncInspectorUI(); return; }
  resetMbView();
  updateMbCamera(true);
  resizeMb();
  rebuildMbScene();
  cancelAnimationFrame(rafId);
  animateMb();
}
function closeMoodboardEditor() {
  byId('mbEditor').classList.remove('open');
  cancelAnimationFrame(rafId);
  hideDepthPop();
  syncBody();
  saveSoon();
}

// Texture Picker (#mbPick) inside Moodboard
function renderPicker(filterCat = 'all') {
  pickCat = filterCat;
  const d = Object.assign({}, I18N.en, I18N[LANG()]), tabs = byId('pickTabs');
  const list = allMaterials();
  tabs.innerHTML = [{ id: 'all', name: d.all }].concat(cats().map(c => ({ id: c.id, name: catName(c) })))
    .map(c => `<button class="tab-btn ${c.id === filterCat ? 'active' : ''}" data-c="${esc(c.id)}">${esc(c.name)}</button>`).join('');
  tabs.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => renderPicker(b.dataset.c)));

  const grid = byId('pickGrid');
  const items = list.filter(m => filterCat === 'all' || m.cat.id === filterCat);
  grid.innerHTML = items.map(m => `
        <div class="idx-card" data-mid="${esc(m.id)}">
          <img class="idx-thumb" src="${m.entry.maps.basecolor}" alt="${esc(matName(m))}" />
          <div class="idx-info">
            <div class="idx-cat">${esc(catName(m.cat))} · ${defShape(m).toUpperCase()}</div>
            <div class="idx-name">${esc(matName(m))}</div>
          </div>
        </div>
      `).join('');
  grid.querySelectorAll('.idx-card').forEach(el => {
    el.addEventListener('click', () => {
      const mat = matById(el.dataset.mid), board = getActiveBoard();
      if (!mat || !board) return;
      const newUid = uid();
      const shape = defShape(mat);
      board.items.push(Object.assign({ uid: newUid, matId: mat.id, shape, rot: 0, scale: 0.95 }, randomSpot(board, shape, 2.1, 1.0)));
      mbSelectedUid = newUid;
      closeModal('mbPick');
      rebuildMbScene();
      saveSoon();
      showToast(L(`${matName(mat)} ajouté sur le mur`, `${matName(mat)} added to the wall`, `${matName(mat)} zur Wand hinzugefügt`));
    });
  });
}

/* --------------------------------------------------------------------------
   5B. EXPORT STUDIO (#mbExportModal) — 6 styles, formats 4:3 · 3:4 · 1:1 · A4 · A3,
   définition 300 ou 600 DPI, fond PNG inclus ou transparent.
   -------------------------------------------------------------------------- */
const exportState = {
  style: 'flatlay', // 'flatlay' | 'editorial' | 'concept' | 'selections' | 'shopping' | 'palette'
  ratio: '4:3',     // '4:3' | '3:4' | '1:1' | 'a4l' | 'a4p' | 'a3l' | 'a3p'
  dpi: 300,         // 300 | 600
  bg: true,         // PNG : fond dessiné (décoché : transparent)
  title: ''
};
const EXPORT_DIMS = { '4:3': [2400, 1800], '3:4': [2400, 3200], '1:1': [2400, 2400], 'a4l': [3508, 2480], 'a4p': [2480, 3508], 'a3l': [4961, 3508], 'a3p': [3508, 4961] };
const EXPORT_PAGE = { 'a4l': [842, 595], 'a4p': [595, 842], 'a3l': [1191, 842], 'a3p': [842, 1191] };      /* page PDF : A4 · A3 en points */
const isA4 = ratio => ratio === 'a4l' || ratio === 'a4p';
const isA3 = ratio => ratio === 'a3l' || ratio === 'a3p';
const isPaper = ratio => isA4(ratio) || isA3(ratio);

function getExportDims(ratio, dpi, preview) {
  const d = EXPORT_DIMS[ratio] || EXPORT_DIMS['4:3'];   /* A4 : 210 × 297 mm à 300 dpi — A3 : 297 × 420 */
  const k = (dpi || exportState.dpi || 300) / 300;
  let W = Math.round(d[0] * k), H = Math.round(d[1] * k);
  if (preview) { const s = Math.min(1, 1400 / Math.max(W, H)); W = Math.round(W * s); H = Math.round(H * s); }
  return { W, H };
}

/* ce qu'il faut savoir d'une matière pour dessiner la planche : teinte (image), couleur dominante, rugosité, métal, fournisseur */
const infoCache = new Map();
function loadImage(src) { return new Promise(res => { if (!src || String(src).indexOf('__blank__') === 0) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }
function average(im, pick) {            /* moyenne d'une image réduite à 8 × 8 pixels */
  const c = document.createElement('canvas'); c.width = c.height = 8;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, 8, 8);
  const d = x.getImageData(0, 0, 8, 8).data, acc = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) { acc[0] += d[i]; acc[1] += d[i + 1]; acc[2] += d[i + 2]; }
  return pick(acc.map(v => v / 64));
}
const toHex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
const solid = hex => { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.fillStyle = hex; x.fillRect(0, 0, 2, 2); return c; };
function matInfo(m) {
  if (!m) return null;
  let e = infoCache.get(m.id);
  if (!e) {
    e = { m: m, c1: '#B9AE9E', albedo: null, rough: 0.8, metal: 0,
      get line1() { return matName(this.m); }, get line2() { return ''; }, get cat() { return catName(this.m.cat); }, get catId() { return this.m.cat.id; },
      supplier: (m.entry.provider || '').toUpperCase() };
    const maps = m.entry.maps || {};
    e.ready = Promise.all([loadImage(maps.basecolor), loadImage(maps.roughness), loadImage(maps.metalness)]).then(r => {
      if (r[0]) { e.albedo = r[0]; e.c1 = toHex(average(r[0], v => v)); }
      if (r[1]) e.rough = clamp(average(r[1], v => v[1]) / 255, 0, 1);
      if (r[2]) e.metal = clamp(average(r[2], v => v[2]) / 255, 0, 1);
      return e;
    });
    infoCache.set(m.id, e);
  }
  return e;
}
const infoOf = id => matInfo(matById(id) || allMaterials()[0]);

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function fillTiledTexture(ctx, texCanvas, x, y, w, h, tileScale = 1) {
  const pat = ctx.createPattern(texCanvas, 'repeat');
  if (!pat) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(tileScale, tileScale);
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w / tileScale, h / tileScale);
  ctx.restore();
}

// OPTION 1: Flat-Lay Architectural Collage ("Flat-Lay Tactile")
function renderFlatLayExport(canvas, W, H, board, titleText, opts) {
  const BG = !opts || opts.bg !== false;              /* PNG transparent : le fond ne se peint pas */
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Base Studio Matte Stone / Plaster Surface
  const wallPresets = { plaster: '#EFEAE2', white: '#F5F4F0', slate: '#2A2D30', travertine: '#E2D8C8' };
  const bgHex = board.wallColor || wallPresets[board.wall] || '#EFEAE2';
  const isDarkBg = (board.wall === 'slate');
  if (BG) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle directional studio daylight gradient across the backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, isDarkBg ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.38)');
  bgGrad.addColorStop(0.55, 'rgba(0,0,0,0)');
  bgGrad.addColorStop(1, 'rgba(0,0,0,0.09)');
  if (BG) {
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
  }

  // Subtle technical architectural elevation & grid linework peeking beneath samples
  ctx.save();
  ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.07)' : 'rgba(10,10,10,0.065)';
  ctx.lineWidth = 1.5;
  const gridStep = 120;
  for (let gx = 120; gx < W; gx += gridStep) {
    ctx.beginPath(); ctx.moveTo(gx, 90); ctx.lineTo(gx, H - 150); ctx.stroke();
  }
  for (let gy = 120; gy < H - 140; gy += gridStep) {
    ctx.beginPath(); ctx.moveTo(90, gy); ctx.lineTo(W - 90, gy); ctx.stroke();
  }
  // Fine architectural crosshairs & outer frame ticks
  ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.14)' : 'rgba(10,10,10,0.14)';
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.restore();

  // Gather materials from active 3D moodboard
  const app = TA.app;
  const boardItems = board.items.length
    ? board.items
    : (app && app.cat && app.entry ? [{ matId: app.cat.id + ':' + app.entry.id, shape: studioShape() }] : []);
  const samples = boardItems.map(it => ({ item: it, mat: infoOf(it.matId) })).filter(s => s.mat);

  // Organic tightly composed overlapping layout slots (normalized to composition area)
  const cx = W * 0.5;
  const cy = H * 0.47;
  const spanX = W * 0.34;
  const spanY = (H - 220) * 0.30;

  const layoutSlots = [
    { dx: -0.58, dy: -0.22, rot: -0.025, z: 1 },
    { dx: 0.16,  dy: -0.28, rot: 0.018,  z: 2 },
    { dx: 0.62,  dy: 0.16,  rot: -0.015, z: 3 },
    { dx: -0.44, dy: 0.42,  rot: 0.022,  z: 4 },
    { dx: 0.08,  dy: 0.30,  rot: -0.02,  z: 5 },
    { dx: -0.10, dy: -0.04, rot: 0.03,   z: 6 },
    { dx: 0.45,  dy: -0.42, rot: -0.025, z: 7 },
    { dx: -0.62, dy: 0.12,  rot: 0.015,  z: 8 }
  ];

  samples.forEach((entry, idx) => {
    const { item, mat } = entry;
    const slot = layoutSlots[idx % layoutSlots.length];
    const ringOffset = Math.floor(idx / layoutSlots.length) * 0.12;
    const px = cx + (slot.dx + ringOffset) * spanX;
    const py = cy + (slot.dy + ringOffset) * spanY;
    const angle = slot.rot + (item.rot || 0) * DEG * 0.15;

    const isWood = (mat.catId === 'wood' || item.shape === 'plank' || item.shape === 'box');
    const isTile = (item.shape === 'tile');
    const isFabric = (mat.catId === 'fabric' || item.shape === 'pillow' || item.shape === 'curtain');
    const isMetal = (mat.catId === 'metal' || item.shape === 'sphere');
    const tex = mat.albedo || solid(mat.c1);

    const unit = Math.min(W, H) * 0.28 * (item.scale ? Math.min(1.15, Math.max(0.8, item.scale)) : 1);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle);

    // Multi-layered soft directional studio daylight drop shadows
    function drawShadowedShape(drawPathFn) {
      ctx.save();
      ctx.shadowColor = 'rgba(15, 12, 8, 0.24)';
      ctx.shadowBlur = 52;
      ctx.shadowOffsetX = 24;
      ctx.shadowOffsetY = 34;
      ctx.fillStyle = mat.c1;
      drawPathFn();
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.shadowColor = 'rgba(15, 12, 8, 0.18)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetX = 8;
      ctx.shadowOffsetY = 12;
      ctx.fillStyle = mat.c1;
      drawPathFn();
      ctx.fill();
      ctx.restore();
    }

    if (isMetal && !isTile) {
      // Circular brushed metal / enduit medallion
      const rad = unit * 0.62;
      const circlePath = () => { ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.closePath(); };
      drawShadowedShape(circlePath);

      ctx.save();
      circlePath();
      ctx.clip();
      fillTiledTexture(ctx, tex, -rad, -rad, rad * 2, rad * 2, 1.8);
      // Directional metallic specular sheen
      const sheen = ctx.createLinearGradient(-rad, -rad, rad, rad);
      sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0.02)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = sheen;
      ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
      ctx.restore();

      // Crisp 1px specular bevel rim
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      circlePath();
      ctx.stroke();
    } else if (isTile) {
      // 2x2 glazed/ceramic tile cluster with crisp grout lines
      const sz = unit * 1.18;
      const half = sz / 2;
      const rectPath = () => drawRoundedRectPath(ctx, -half, -half, sz, sz, 6);
      drawShadowedShape(rectPath);

      // Grout backing
      ctx.fillStyle = '#D9D3C9';
      rectPath();
      ctx.fill();

      const gap = 14;
      const cell = (sz - gap * 3) / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const tx = -half + gap + c * (cell + gap);
          const ty = -half + gap + r * (cell + gap);
          ctx.save();
          drawRoundedRectPath(ctx, tx, ty, cell, cell, 3);
          ctx.clip();
          fillTiledTexture(ctx, tex, tx - r * 35, ty - c * 40, cell + 80, cell + 80, 1.5);
          const glaze = ctx.createLinearGradient(tx, ty, tx + cell, ty + cell);
          glaze.addColorStop(0, 'rgba(255,255,255,0.24)');
          glaze.addColorStop(0.5, 'rgba(255,255,255,0)');
          glaze.addColorStop(1, 'rgba(0,0,0,0.12)');
          ctx.fillStyle = glaze;
          ctx.fillRect(tx, ty, cell, cell);
          ctx.restore();

          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 1.5;
          drawRoundedRectPath(ctx, tx, ty, cell, cell, 3);
          ctx.stroke();
        }
      }
    } else if (isWood) {
      // Elongated vertical architectural wood plank with bevel highlights
      const pw = unit * 0.72;
      const ph = unit * 1.85;
      const plankPath = () => drawRoundedRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 4);
      drawShadowedShape(plankPath);

      ctx.save();
      plankPath();
      ctx.clip();
      fillTiledTexture(ctx, tex, -pw / 2, -ph / 2, pw, ph, 2.1);
      const woodLight = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0);
      woodLight.addColorStop(0, 'rgba(255,255,255,0.16)');
      woodLight.addColorStop(0.85, 'rgba(0,0,0,0.03)');
      woodLight.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = woodLight;
      ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
      ctx.restore();

      // Crisp bevel highlight
      ctx.strokeStyle = 'rgba(255,255,255,0.38)';
      ctx.lineWidth = 1.8;
      plankPath();
      ctx.stroke();
    } else if (isFabric) {
      // Soft woven fabric swatch with subtle folded/stitched edge texture
      const fw = unit * 1.18;
      const fh = unit * 1.28;
      const fabPath = () => drawRoundedRectPath(ctx, -fw / 2, -fh / 2, fw, fh, 18);
      drawShadowedShape(fabPath);

      ctx.save();
      fabPath();
      ctx.clip();
      fillTiledTexture(ctx, tex, -fw / 2, -fh / 2, fw, fh, 1.35);
      // Subtle soft drape fold shading
      const fold = ctx.createLinearGradient(-fw / 2, -fh / 2, fw / 2, fh / 2);
      fold.addColorStop(0, 'rgba(255,255,255,0.15)');
      fold.addColorStop(0.35, 'rgba(0,0,0,0.06)');
      fold.addColorStop(0.65, 'rgba(255,255,255,0.10)');
      fold.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = fold;
      ctx.fillRect(-fw / 2, -fh / 2, fw, fh);
      ctx.restore();

      // Fine dashed stitched hem around fabric swatch
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.6;
      drawRoundedRectPath(ctx, -fw / 2 + 14, -fh / 2 + 14, fw - 28, fh - 28, 10);
      ctx.stroke();
      ctx.restore();
    } else {
      // Large architectural stone / plaster slab
      const sw = unit * 1.35;
      const sh = unit * 1.45;
      const slabPath = () => drawRoundedRectPath(ctx, -sw / 2, -sh / 2, sw, sh, 4);
      drawShadowedShape(slabPath);

      ctx.save();
      slabPath();
      ctx.clip();
      fillTiledTexture(ctx, tex, -sw / 2, -sh / 2, sw, sh, 2.2);
      const stoneGrad = ctx.createLinearGradient(-sw / 2, -sh / 2, sw / 2, sh / 2);
      stoneGrad.addColorStop(0, 'rgba(255,255,255,0.18)');
      stoneGrad.addColorStop(1, 'rgba(0,0,0,0.14)');
      ctx.fillStyle = stoneGrad;
      ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
      ctx.restore();

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.8;
      slabPath();
      ctx.stroke();
    }

    ctx.restore();
  });

  // Discreet Editorial Micro-Stamp in Bottom Margin
  const inkCol = isDarkBg ? '#F7F2EA' : '#0A0A0A';
  const mutCol = isDarkBg ? 'rgba(247,242,234,0.65)' : '#6E6E6E';
  const footY = H - 104;

  ctx.fillStyle = inkCol;
  ctx.font = '800 32px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText((titleText || board.name).toUpperCase(), 108, footY);

  ctx.fillStyle = mutCol;
  ctx.font = '500 20px "SFMono-Regular", monospace';
  ctx.fillText(`TUNISIAN ASSET — STUDIO FLAT-LAY  ·  ${samples.length} ${L('MATÉRIAUX', 'MATERIALS', 'MATERIALIEN')}`, 108, footY + 34);

  // Extracted circular color palette dots on bottom right
  const uniqueMats = [...new Map(samples.map(s => [s.mat.m.id, s.mat])).values()].slice(0, 6);
  const dotR = 20;
  const dotGap = 54;
  const startDotX = W - 108 - (uniqueMats.length - 1) * dotGap;
  uniqueMats.forEach((m, i) => {
    const dx = startDotX + i * dotGap;
    const dy = footY + 6;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.16)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.beginPath();
    ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
    ctx.fillStyle = m.c1;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = isDarkBg ? 'rgba(255,255,255,0.35)' : 'rgba(10,10,10,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
    ctx.stroke();
  });
}

// OPTION 2: Minimalist Editorial Spec Sheet ("Planche Éditoriale")
function renderEditorialSpecExport(canvas, W, H, board, titleText, opts) {
  const BG = !opts || opts.bg !== false;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Crisp gallery off-white background
  if (BG) {
    ctx.fillStyle = '#FAF8F5';
    ctx.fillRect(0, 0, W, H);
  }

  const pad = 88;
  // Outer architectural hairline border
  ctx.strokeStyle = 'rgba(10,10,10,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(pad * 0.55, pad * 0.55, W - pad * 1.1, H - pad * 1.1);

  // Top Header
  const headY = pad + 26;
  ctx.fillStyle = '#6E6E6E';
  ctx.font = '600 20px "SFMono-Regular", monospace';
  ctx.fillText(L('TUNISIAN ASSET — BIBLIOTHÈQUE PBR', 'TUNISIAN ASSET — PBR TEXTURE LIBRARY', 'TUNISIAN ASSET — PBR-BIBLIOTHEK'), pad, headY);

  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  ctx.textAlign = 'right';
  ctx.fillStyle = '#E64D01';
  ctx.fillText(`ED. ${dateStr} · N 36.8065° E 10.1815°`, W - pad, headY);
  ctx.textAlign = 'left';

  // Bold Uppercase Board Title + Outlined Secondary Tag
  const mainTitle = (titleText || board.name || 'MOODBOARD 3D').toUpperCase();
  ctx.fillStyle = '#0A0A0A';
  ctx.font = '800 62px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.fillText(mainTitle, pad, headY + 74);

  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 2;
  ctx.font = '800 34px "Helvetica Neue", Helvetica, Arial, sans-serif';
  ctx.strokeText(L('SPÉCIFICATION MATÉRIAUX', 'MATERIAL SPECIFICATION', 'MATERIALSPEZIFIKATION'), pad, headY + 118);

  // 1px Header Rule
  const ruleY = headY + 144;
  ctx.strokeStyle = '#0A0A0A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, ruleY);
  ctx.lineTo(W - pad, ruleY);
  ctx.stroke();

  // Capture live 3D Vertical Wall Moodboard cleanly
  if (MB) MB.renderer.render(MB.scene, MB.camera);

  const uniqueItems = [];
  const seen = new Set();
  board.items.forEach(it => {
    if (!seen.has(it.matId)) {
      seen.add(it.matId);
      const mi = infoOf(it.matId);
      if (mi) uniqueItems.push({ item: it, mat: mi });
    }
  });
  if (!uniqueItems.length && MB) {
    const app = TA.app;
    if (app && app.cat && app.entry) uniqueItems.push({ item: { shape: studioShape() }, mat: infoOf(app.cat.id + ':' + app.entry.id) });
  }
  const displayList = uniqueItems.slice(0, 6);

  const isPortrait = H > W;
  const footerH = 260;
  const contentTop = ruleY + 44;
  const contentH = H - contentTop - footerH;

  const src = MB ? MB.canvas : null;
  if (isPortrait) {
    // Portrait: Framed 3D Render on top, Numbered Swatch Gallery below
    const renderH = Math.round(contentH * 0.48);
    const renderW = W - pad * 2;
    if (src) drawFramed3DCapture(ctx, src, pad, contentTop, renderW, renderH);

    const galTop = contentTop + renderH + 54;
    const galH = contentH - renderH - 54;
    drawNumberedSwatchGallery(ctx, displayList, pad, galTop, renderW, galH, 3);
  } else {
    // Landscape / Square: Left Framed 3D Render (54%), Right Numbered Swatch Gallery (42%)
    const totalW = W - pad * 2;
    const leftW = Math.round(totalW * 0.54);
    const gap = 52;
    const rightW = totalW - leftW - gap;

    if (src) drawFramed3DCapture(ctx, src, pad, contentTop, leftW, contentH);
    drawNumberedSwatchGallery(ctx, displayList, pad + leftW + gap, contentTop, rightW, contentH, 2);
  }

  // Bottom Specification Strip: Extracted Palette Chips with Exact HEX Codes
  const stripY = H - footerH + 34;
  ctx.strokeStyle = 'rgba(10,10,10,0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, stripY);
  ctx.lineTo(W - pad, stripY);
  ctx.stroke();

  ctx.fillStyle = '#6E6E6E';
  ctx.font = '600 18px "SFMono-Regular", monospace';
  ctx.fillText(L('PALETTE ARCHITECTURALE EXTRAITE (HEX)', 'EXTRACTED ARCHITECTURAL PALETTE (HEX)', 'EXTRAHIERTE ARCHITEKTURPALETTE (HEX)'), pad, stripY + 34);

  const chipW = 190;
  const chipH = 66;
  const chipGap = 24;
  displayList.forEach(({ mat }, idx) => {
    const cx = pad + idx * (chipW + chipGap);
    const cy = stripY + 52;
    if (cx + chipW > W - pad) return;

    ctx.save();
    ctx.shadowColor = 'rgba(10,10,10,0.08)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = mat.c1;
    drawRoundedRectPath(ctx, cx, cy, chipW, chipH, 8);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(10,10,10,0.16)';
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, cx, cy, chipW, chipH, 8);
    ctx.stroke();

    ctx.fillStyle = '#0A0A0A';
    ctx.font = '700 19px "SFMono-Regular", monospace';
    ctx.fillText(mat.c1.toUpperCase(), cx, cy + chipH + 28);
  });

  // Editorial Footer Metadata
  ctx.fillStyle = '#6E6E6E';
  ctx.font = '500 17px "SFMono-Regular", monospace';
  ctx.fillText(L(`ÉCHELLE 1:10  ·  ${board.items.length} ÉLÉMENTS SUR MUR 3D  ·  TUNISIAN ASSET®`,
                 `SCALE 1:10  ·  ${board.items.length} ELEMENTS ON 3D WALL  ·  TUNISIAN ASSET®`,
                 `MASSSTAB 1:10  ·  ${board.items.length} ELEMENTE AUF DER 3D-WAND  ·  TUNISIAN ASSET®`), pad, H - pad * 0.78);
}

function drawFramed3DCapture(ctx, srcCanvas, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,10,10,0.10)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Aspect-fit cover draw of WebGL canvas
  const srcRatio = srcCanvas.width / Math.max(1, srcCanvas.height);
  const dstRatio = w / Math.max(1, h);
  let sx = 0, sy = 0, sw = srcCanvas.width, sh = srcCanvas.height;
  if (srcRatio > dstRatio) {
    sw = srcCanvas.height * dstRatio;
    sx = (srcCanvas.width - sw) / 2;
  } else {
    sh = srcCanvas.width / dstRatio;
    sy = (srcCanvas.height - sh) / 2;
  }
  ctx.drawImage(srcCanvas, sx, sy, sw, sh, x, y, w, h);

  ctx.strokeStyle = 'rgba(10,10,10,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawNumberedSwatchGallery(ctx, list, x, y, w, h, cols) {
  const rows = Math.max(1, Math.ceil(list.length / cols));
  const gapX = 28;
  const gapY = 28;
  const cardW = (w - gapX * (cols - 1)) / cols;
  const cardH = Math.min((h - gapY * (rows - 1)) / rows, 360);

  list.forEach(({ item, mat }, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = x + col * (cardW + gapX);
    const cy = y + row * (cardH + gapY);

    // Clean gallery card elevation
    ctx.save();
    ctx.shadowColor = 'rgba(10,10,10,0.08)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx, cy, cardW, cardH);
    ctx.restore();

    ctx.strokeStyle = 'rgba(10,10,10,0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, cy, cardW, cardH);

    // Texture Swatch Area
    const padIn = 16;
    const imgH = cardH - 110;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx + padIn, cy + padIn, cardW - padIn * 2, imgH);
    ctx.clip();
    fillTiledTexture(ctx, mat.albedo || solid(mat.c1), cx + padIn, cy + padIn, cardW - padIn * 2, imgH, 1.3);
    ctx.restore();

    // Index Badge (01, 02...)
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(cx + padIn, cy + padIn, 44, 32);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 17px "SFMono-Regular", monospace';
    ctx.fillText(String(idx + 1).padStart(2, '0'), cx + padIn + 11, cy + padIn + 22);

    // Technical Micro-Captions
    const textY = cy + padIn + imgH + 28;
    ctx.fillStyle = '#0A0A0A';
    ctx.font = '800 20px "Helvetica Neue", Helvetica, Arial, sans-serif';
    ctx.fillText(`${mat.line1} ${mat.line2}`.trim(), cx + padIn, textY, cardW - padIn * 2);

    ctx.fillStyle = '#E64D01';
    ctx.font = '600 14px "SFMono-Regular", monospace';
    ctx.fillText(`${mat.cat.toUpperCase()} · ${(item.shape || 'BOX').toUpperCase()}`, cx + padIn, textY + 24, cardW - padIn * 2);

    ctx.fillStyle = '#6E6E6E';
    ctx.font = '500 13px "SFMono-Regular", monospace';
    ctx.fillText(`R: ${mat.rough.toFixed(2)}  M: ${mat.metal.toFixed(2)}  ${mat.supplier}`, cx + padIn, textY + 46, cardW - padIn * 2);
  });
}

/* --------------------------------------------------------------------------
   5B+. QUATRE STYLES « INTERIOR DESIGN » pour le studio d'export, d'après
   les planches de référence : Concept Board, Selections (liste client),
   Shopping List (grille + tableau), Palette Card (bandes + HEX).
   Adaptés à la bibliothèque PBR : dimensions physiques (tiling), quantités
   réelles du mur, fournisseurs, codes HEX extraits des cartes base color.
   -------------------------------------------------------------------------- */

/* matériaux uniques de la planche, avec leur quantité réelle sur le mur */
function boardSamples(board) {
  const app = TA.app;
  const items = board.items.length
    ? board.items
    : (app && app.cat && app.entry ? [{ matId: app.cat.id + ':' + app.entry.id, shape: studioShape() }] : []);
  const seen = new Map(), out = [];
  items.forEach(it => {
    const mi = infoOf(it.matId);
    if (!mi) return;
    let row = seen.get(mi.m.id);
    if (!row) { row = { item: it, mat: mi, qty: 0 }; seen.set(mi.m.id, row); out.push(row); }
    row.qty++;
  });
  return out;
}
const entTiling = s => ((s.mat.m.entry && s.mat.m.entry.tiling) ? s.mat.m.entry.tiling : '—');
const num2 = i => String(i + 1).padStart(2, '0');
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const MONO = '"SFMono-Regular", SFMono, ui-monospace, Menlo, Consolas, monospace';

/* échantillon de texture aux coins arrondis, lumière douce, liseré fin */
function drawTileThumb(ctx, mat, x, y, w, h, r, ts, border) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.clip();
  fillTiledTexture(ctx, mat.albedo || solid(mat.c1), x, y, w, h, ts || 1);
  const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.12)');
  g.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.10)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = border || 'rgba(20,16,10,0.20)';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.stroke();
}

/* capture du mur 3D, cadrée « cover », coins arrondis */
function drawRoundedRender(ctx, src, x, y, w, h, r) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.clip();
  const sr = src.width / Math.max(1, src.height), dr = w / Math.max(1, h);
  let sx = 0, sy = 0, sw = src.width, sh = src.height;
  if (sr > dr) { sw = src.height * dr; sx = (src.width - sw) / 2; }
  else { sh = src.width / dr; sy = (src.height - sh) / 2; }
  ctx.drawImage(src, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,16,10,0.16)';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.stroke();
}

/* découpe un texte en lignes selon la largeur mesurée */
function wrapLines(ctx, text, maxW) {
  const words = String(text).split(/\s+/), lines = [];
  let cur = '';
  words.forEach(w => {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = t;
  });
  if (cur) lines.push(cur);
  return lines;
}

function emptyBoardNote(ctx, W, H, color) {
  ctx.save();
  ctx.fillStyle = color || '#6E6E6E';
  ctx.font = `500 ${Math.round(W * 0.014)}px ${MONO}`;
  ctx.textAlign = 'center';
  ctx.fillText(L('Ajoutez des matériaux au mur 3D pour remplir la planche.', 'Add materials to the 3D wall to fill the board.', 'Fügen Sie Materialien zur 3D-Wand hinzu, um das Board zu füllen.'), W / 2, H / 2);
  ctx.restore();
}

/* OPTION 3 : « Planche Concept » — présentation d'intérieur signée : grand
   titre serif, mots-clés des familles, vitrine 3D arrondie, carte palette à
   bandes verticales, échantillons nommés, devise de studio.
   (Planches de référence : « Dining Room Project », « Maison Lumière ».) */
function renderConceptExport(canvas, W, H, board, titleText, opts) {
  const BG = !opts || opts.bg !== false;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const samples = boardSamples(board);
  const pad = Math.round(W * 0.055);
  const ink = '#171310', mut = '#6F6455', accent = '#E64D01';
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.');

  /* papier chaud + lumière douce */
  if (BG) {
    ctx.fillStyle = '#F4EFE5';
    ctx.fillRect(0, 0, W, H);
    const bgGrad = ctx.createRadialGradient(W / 2, H * 0.40, W * 0.15, W / 2, H * 0.40, W * 1.05);
    bgGrad.addColorStop(0, 'rgba(255,255,255,0.55)');
    bgGrad.addColorStop(1, 'rgba(112,86,54,0.15)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);
  }

  /* étiquette du studio + date, centrées */
  ctx.textAlign = 'center';
  ctx.fillStyle = mut;
  ctx.font = `600 ${Math.round(W * 0.0115)}px ${MONO}`;
  ctx.fillText(L('TUNISIAN ASSET — BIBLIOTHÈQUE PBR · TUNIS', 'TUNISIAN ASSET — PBR TEXTURE LIBRARY · TUNIS', 'TUNISIAN ASSET — PBR-BIBLIOTHEK · TUNIS') + '   ·   ' + dateStr, W / 2, pad);

  /* grand titre serif, deux lignes au besoin */
  const titleSize = Math.round(W * 0.048);
  ctx.font = `700 ${titleSize}px ${SERIF}`;
  ctx.fillStyle = ink;
  const tLines = wrapLines(ctx, (titleText || board.name || 'Moodboard').toUpperCase(), W - pad * 2).slice(0, 2);
  let ty = pad + titleSize * 1.32;
  tLines.forEach(ln => { ctx.fillText(ln, W / 2, ty); ty += titleSize * 1.1; });

  /* mots-clés : les familles réellement présentes sur le mur */
  const kw = [...new Set(samples.map(s => s.mat.cat))].join('  ·  ').toUpperCase();
  if (kw) {
    ctx.font = `600 ${Math.round(W * 0.0125)}px ${MONO}`;
    ctx.fillStyle = accent;
    ctx.fillText(kw, W / 2, ty + 8);
  }
  ctx.textAlign = 'left';

  const contentTop = Math.round(ty + (kw ? 46 : 18));
  const footerH = Math.round(pad * 1.5);
  const heroH = Math.round(Math.min((H - contentTop - footerH) * 0.56, W * 0.52));
  const heroW = W - pad * 2;

  /* vitrine 3D : capture live du mur, passe-partout blanc, coins arrondis */
  if (MB) {
    MB.renderer.render(MB.scene, MB.camera);
    ctx.save();
    ctx.shadowColor = 'rgba(23,19,16,0.20)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(ctx, pad - 10, contentTop - 10, heroW + 20, heroH + 20, 34);
    ctx.fill();
    ctx.restore();
    drawRoundedRender(ctx, MB.canvas, pad, contentTop, heroW, heroH, 26);
  }

  /* sous la vitrine : carte palette (bandes verticales + HEX) et échantillons nommés */
  const belowTop = contentTop + heroH + Math.round(pad * 0.55);
  const belowH = H - belowTop - footerH;
  if (samples.length && belowH > 120) {
    const cardW = Math.round(W * 0.34);
    const cardH = Math.min(belowH, Math.round(W * 0.40));
    const cardY = belowTop + Math.max(0, (belowH - cardH) / 2);

    ctx.save();
    ctx.shadowColor = 'rgba(23,19,16,0.12)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(ctx, pad, cardY, cardW, cardH, 22);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(23,19,16,0.14)';
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, pad, cardY, cardW, cardH, 22);
    ctx.stroke();

    ctx.fillStyle = mut;
    ctx.font = `700 ${Math.round(W * 0.0118)}px ${MONO}`;
    ctx.fillText(L('PALETTE MATIÈRE', 'MATERIAL PALETTE', 'MATERIALPALETTE'), pad + 28, cardY + 46);

    const pal = samples.slice(0, 6);
    const inset = 28, gapP = 14;
    const stripW = (cardW - inset * 2 - gapP * (pal.length - 1)) / pal.length;
    const stripH = Math.round(Math.max(120, cardH - 185));
    pal.forEach((s, i) => {
      const sx = pad + inset + i * (stripW + gapP);
      const sy = cardY + 76;
      ctx.fillStyle = s.mat.c1;
      drawRoundedRectPath(ctx, sx, sy, stripW, stripH, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(23,19,16,0.14)';
      ctx.lineWidth = 1;
      drawRoundedRectPath(ctx, sx, sy, stripW, stripH, 10);
      ctx.stroke();
      ctx.save();
      ctx.fillStyle = ink;
      ctx.font = `600 ${Math.max(12, Math.round(W * 0.0085))}px ${MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(s.mat.c1, sx + stripW / 2, sy + stripH + Math.round(W * 0.018));
      ctx.restore();
    });
    ctx.fillStyle = mut;
    ctx.font = `500 ${Math.round(W * 0.0085)}px ${MONO}`;
    ctx.fillText(L('COULEURS DOMINANTES EXTRAITES DES CARTES PBR', 'DOMINANT COLOURS EXTRACTED FROM PBR MAPS', 'DOMINANTE FARBEN AUS DEN PBR-MAPS'), pad + 28, cardY + cardH - 24);

    /* échantillons nommés : tuile texture + matière + dimensions physiques */
    const tilesX = pad + cardW + Math.round(pad * 0.6);
    const tilesW = W - pad - tilesX;
    const tileN = Math.min(samples.length, 3);
    const tGap = Math.round(tilesW * 0.035);
    const tW = Math.round((tilesW - tGap * (tileN - 1)) / tileN);
    const tH = Math.min(tW, cardH - 90);
    const tileY = cardY + Math.max(0, Math.round((cardH - tH - Math.round(W * 0.052)) / 2));
    samples.slice(0, tileN).forEach((s, i) => {
      const tx = tilesX + i * (tW + tGap);
      drawTileThumb(ctx, s.mat, tx, tileY, tW, tH, 16, tW / 640);
      ctx.fillStyle = ink;
      ctx.font = `800 ${Math.round(W * 0.0105)}px ${SANS}`;
      ctx.fillText(matName(s.mat.m).toUpperCase(), tx, tileY + tH + Math.round(W * 0.020), tW);
      ctx.fillStyle = mut;
      ctx.font = `500 ${Math.round(W * 0.0092)}px ${MONO}`;
      ctx.fillText(entTiling(s) + '  ·  ' + s.mat.cat.toUpperCase(), tx, tileY + tH + Math.round(W * 0.038), tW);
    });
  }

  /* signature : filet, devise, studio */
  const footY = H - Math.round(pad * 0.75);
  ctx.strokeStyle = 'rgba(23,19,16,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, footY - Math.round(W * 0.022));
  ctx.lineTo(W - pad, footY - Math.round(W * 0.022));
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.font = `italic 600 ${Math.round(W * 0.016)}px ${SERIF}`;
  ctx.fillText(L('Matériaux choisis, espaces inspirés.', 'Curated materials, meaningful spaces.', 'Kuratierte Materialien, inspirierende Räume.'), W / 2, footY + Math.round(W * 0.010));
  ctx.fillStyle = mut;
  ctx.font = `600 ${Math.round(W * 0.0092)}px ${MONO}`;
  ctx.fillText('TUNISIAN ASSET® — STUDIO 3D · TUNIS', W / 2, footY + Math.round(W * 0.031));
  ctx.textAlign = 'left';

  if (!samples.length) emptyBoardNote(ctx, W, H);
}

/* OPTION 4 : « Sélections » — la liste client numérotée : échantillon, matière,
   dimensions physiques, fournisseur, quantité. (Référence : les listes
   « Selections » et « Client Selections » des planches d'intérieur.) */
function renderSelectionsExport(canvas, W, H, board, titleText, opts) {
  const BG = !opts || opts.bg !== false;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const samples = boardSamples(board);
  const pad = Math.round(W * 0.055);
  const ink = '#171310', mut = '#5E564B', accent = '#E64D01';
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.');

  if (BG) {
    ctx.fillStyle = '#FBF8F2';
    ctx.fillRect(0, 0, W, H);
  }

  /* en-tête : étiquette, grand titre serif italique, projet à droite */
  ctx.fillStyle = mut;
  ctx.font = `600 ${Math.round(W * 0.011)}px ${MONO}`;
  ctx.fillText(L('TUNISIAN ASSET — SÉLECTIONS CLIENT', 'TUNISIAN ASSET — CLIENT SELECTIONS', 'TUNISIAN ASSET — KUNDENAUSWAHL'), pad, pad);
  ctx.textAlign = 'right';
  ctx.fillText(dateStr + '   ·   ' + (titleText || board.name).toUpperCase(), W - pad, pad);
  ctx.textAlign = 'left';

  ctx.fillStyle = ink;
  ctx.font = `italic 700 ${Math.round(W * 0.046)}px ${SERIF}`;
  ctx.fillText(L('Sélections', 'Selections', 'Auswahl'), pad, pad + Math.round(W * 0.052));

  const ruleY = pad + Math.round(W * 0.072);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pad, ruleY);
  ctx.lineTo(W - pad, ruleY);
  ctx.stroke();

  const listTop = ruleY + Math.round(W * 0.030);
  const footH = Math.round(pad * 1.35);
  const avail = H - listTop - footH;
  const shown = samples.length ? Math.min(samples.length, Math.max(1, Math.floor(avail / Math.round(W * 0.062)))) : 0;
  const rowH = samples.length ? Math.min(avail / shown, W * 0.135) : 0;

  samples.slice(0, shown).forEach((s, i) => {
    const y = listTop + i * rowH;

    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.round(W * 0.014)}px ${MONO}`;
    ctx.fillText(num2(i), pad, y + rowH * 0.52);

    const sw = Math.round(rowH * 0.66);
    const swX = pad + Math.round(W * 0.026);
    drawTileThumb(ctx, s.mat, swX, y + (rowH - sw) / 2, sw, sw, sw * 0.12, sw / 620);

    const tx = swX + sw + Math.round(W * 0.018);
    ctx.fillStyle = ink;
    ctx.font = `800 ${Math.round(W * 0.0145)}px ${SANS}`;
    ctx.fillText(matName(s.mat.m).toUpperCase(), tx, y + rowH * 0.44, W - pad - tx - W * 0.24);

    const parts = [s.mat.cat, (s.item.shape || 'box').toUpperCase(), s.mat.supplier].filter(Boolean);
    ctx.fillStyle = mut;
    ctx.font = `500 ${Math.round(W * 0.0092)}px ${MONO}`;
    ctx.fillText(parts.join('  ·  '), tx, y + rowH * 0.70);

    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.font = `600 ${Math.round(W * 0.011)}px ${MONO}`;
    ctx.fillText(entTiling(s), W - pad, y + rowH * 0.44);
    if (s.qty > 1) {
      ctx.fillStyle = mut;
      ctx.font = `500 ${Math.round(W * 0.0092)}px ${MONO}`;
      ctx.fillText(L('QTÉ', 'QTY', 'ANZ') + ' × ' + s.qty, W - pad, y + rowH * 0.70);
    }
    ctx.textAlign = 'left';

    if (i < shown - 1) {
      ctx.strokeStyle = 'rgba(23,19,16,0.10)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pad, y + rowH);
      ctx.lineTo(W - pad, y + rowH);
      ctx.stroke();
    }
  });

  /* pied de page : filet, devise, studio */
  const footTop = H - footH + 18;
  ctx.strokeStyle = 'rgba(23,19,16,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, footTop);
  ctx.lineTo(W - pad, footTop);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.font = `italic 600 ${Math.round(W * 0.015)}px ${SERIF}`;
  ctx.fillText(L('Sélection rigoureuse, détails soignés.', 'Curated details, inspired work.', 'Sorgfältige Auswahl, durchdachte Details.'), W / 2, footTop + 44);
  ctx.fillStyle = mut;
  ctx.font = `600 ${Math.round(W * 0.0090)}px ${MONO}`;
  const footInfo = 'TUNISIAN ASSET® — STUDIO 3D · TUNIS' + (samples.length > shown ? '   ·   + ' + (samples.length - shown) : '');
  ctx.fillText(footInfo, W / 2, footTop + 92);
  ctx.textAlign = 'left';

  if (!samples.length) emptyBoardNote(ctx, W, H);
}

/* OPTION 5 : « Shopping List » — fond brun profond, grille d'échantillons
   numérotés puis tableau quantitatif (matière, dimensions, quantité,
   fournisseur). (Référence : planche « Furniture Selection / Shopping List ».) */
function renderShoppingListExport(canvas, W, H, board, titleText, opts) {
  const BG = !opts || opts.bg !== false;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const samples = boardSamples(board);
  const pad = Math.round(W * 0.055);
  const cream = '#EDE0CC', soft = 'rgba(237,224,204,0.60)', accent = '#E08A4E';
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.');

  /* brun profond + vignette */
  if (BG) {
    ctx.fillStyle = '#261D16';
    ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W / 2, H * 0.30, W * 0.1, W / 2, H * 0.55, W * 1.1);
    vg.addColorStop(0, 'rgba(255,235,205,0.05)');
    vg.addColorStop(1, 'rgba(0,0,0,0.38)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  /* coins : projet / studio */
  ctx.fillStyle = soft;
  ctx.font = `600 ${Math.round(W * 0.0098)}px ${MONO}`;
  ctx.fillText('PROJECT — ' + (titleText || board.name).toUpperCase(), pad, pad);
  ctx.textAlign = 'right';
  ctx.fillText('STUDIO — TUNISIAN ASSET', W - pad, pad);
  ctx.textAlign = 'left';

  /* titre serif italique + soulignement court */
  ctx.textAlign = 'center';
  ctx.fillStyle = cream;
  ctx.font = `italic 700 ${Math.round(W * 0.045)}px ${SERIF}`;
  ctx.fillText(L('Liste d\u2019achats', 'Shopping List', 'Einkaufsliste'), W / 2, pad + Math.round(W * 0.048));
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - W * 0.09, pad + Math.round(W * 0.062));
  ctx.lineTo(W / 2 + W * 0.09, pad + Math.round(W * 0.062));
  ctx.stroke();
  ctx.textAlign = 'left';

  /* grille d'échantillons numérotés */
  const gridTop = pad + Math.round(W * 0.085);
  const cols = Math.min(4, Math.max(1, samples.length));
  const gridN = Math.min(samples.length, 8);
  const rows = Math.max(1, Math.ceil(gridN / cols));
  const gap = Math.round(W * 0.018);
  const capH = Math.round(W * 0.024);
  const gridH = samples.length ? Math.round(Math.min(H * (rows > 1 ? 0.27 : 0.17), rows * (W * 0.17))) : 0;
  const tileW = Math.round((W - pad * 2 - gap * (cols - 1)) / cols);
  const tileH = samples.length ? Math.round(Math.max(120, (gridH - capH * rows - gap * (rows - 1)) / rows)) : 0;
  if (samples.length) {
    samples.slice(0, gridN).forEach((s, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const tx = pad + c * (tileW + gap);
      const ty = gridTop + r * (tileH + capH + gap);
      drawTileThumb(ctx, s.mat, tx, ty, tileW, tileH, 10, tileW / 700, 'rgba(237,224,204,0.28)');
      ctx.fillStyle = cream;
      drawRoundedRectPath(ctx, tx, ty, Math.round(W * 0.032), Math.round(W * 0.026), 4);
      ctx.fill();
      ctx.fillStyle = '#261D16';
      ctx.font = `700 ${Math.round(W * 0.0125)}px ${MONO}`;
      ctx.fillText(num2(i), tx + Math.round(W * 0.009), ty + Math.round(W * 0.019));
      ctx.fillStyle = cream;
      ctx.font = `700 ${Math.round(W * 0.0092)}px ${SANS}`;
      ctx.fillText(matName(s.mat.m).toUpperCase(), tx, ty + tileH + Math.round(W * 0.016), tileW);
    });
  }

  /* tableau quantitatif */
  const tabTop = gridTop + gridH + Math.round(W * 0.05);
  if (samples.length) {
    const tabW = W - pad * 2;
    const colN = [0, 0.05, 0.34, 0.58, 0.66, 1];
    const headH = Math.round(W * 0.030);
    const rowsN = Math.min(samples.length, 14);
    const rowH = Math.min(Math.round((H - tabTop - pad - headH) / rowsN), Math.round(W * 0.052));

    ctx.fillStyle = 'rgba(237,224,204,0.78)';
    ctx.font = `700 ${Math.round(W * 0.0105)}px ${MONO}`;
    ['N°', L('MATÉRIAU', 'ITEM', 'MATERIAL'), L('DIMENSIONS', 'DIMENSIONS', 'MAßE'), L('QTÉ', 'QTY', 'ANZ'), L('FOURNISSEUR', 'SUPPLIER', 'LIEFERANT')].forEach((h, i) => {
      ctx.textAlign = i >= 3 ? 'right' : 'left';
      ctx.fillText(h, i >= 3 ? pad + tabW * colN[i + 1] : pad + tabW * colN[i], tabTop + headH * 0.7);
    });
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(237,224,204,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, tabTop + headH);
    ctx.lineTo(W - pad, tabTop + headH);
    ctx.stroke();

    samples.slice(0, rowsN).forEach((s, i) => {
      const y = tabTop + headH + i * rowH;
      const base = y + rowH * 0.62;
      ctx.fillStyle = accent;
      ctx.font = `700 ${Math.round(W * 0.011)}px ${MONO}`;
      ctx.fillText(num2(i), pad + tabW * colN[0], base);
      ctx.fillStyle = cream;
      ctx.font = `800 ${Math.round(W * 0.0125)}px ${SANS}`;
      ctx.fillText(matName(s.mat.m).toUpperCase(), pad + tabW * colN[1], base, tabW * 0.21);
      ctx.fillStyle = 'rgba(237,224,204,0.74)';
      ctx.font = `500 ${Math.round(W * 0.0105)}px ${MONO}`;
      ctx.fillText(entTiling(s), pad + tabW * colN[2], base);
      ctx.textAlign = 'right';
      ctx.fillText(String(s.qty), pad + tabW * colN[4], base);
      ctx.fillText(s.mat.supplier || '—', pad + tabW * colN[5], base, tabW * 0.30);
      ctx.textAlign = 'left';
      if (i < rowsN - 1) {
        ctx.strokeStyle = 'rgba(237,224,204,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad, y + rowH);
        ctx.lineTo(W - pad, y + rowH);
        ctx.stroke();
      }
    });
  }

  /* pied : studio, coordonnées, date */
  ctx.fillStyle = soft;
  ctx.font = `500 ${Math.round(W * 0.0088)}px ${MONO}`;
  ctx.fillText('TUNISIAN ASSET® — STUDIO 3D · TUNIS', pad, H - Math.round(pad * 0.6));
  ctx.textAlign = 'right';
  ctx.fillText('N 36.8065° E 10.1815°   ·   ' + dateStr, W - pad, H - Math.round(pad * 0.6));
  ctx.textAlign = 'left';

  if (!samples.length) emptyBoardNote(ctx, W, H, 'rgba(237,224,204,0.55)');
}

/* OPTION 6 : « Palette Card » — la carte minimale : bandes matière verticales
   aux coins arrondis, pastilles couleurs et codes HEX dessous.
   (Référence : la carte palette à cinq bandes et cinq pastilles HEX.) */
function renderPaletteCardExport(canvas, W, H, board, titleText, opts) {
  const BG = !opts || opts.bg !== false;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const samples = boardSamples(board);
  const ink = '#26221D', mut = '#8A857C';

  if (BG) {
    ctx.fillStyle = '#EBE9E4';
    ctx.fillRect(0, 0, W, H);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = mut;
  ctx.font = `600 ${Math.round(W * 0.011)}px ${MONO}`;
  ctx.fillText(L('PALETTE MATIÈRE', 'MATERIAL PALETTE', 'MATERIALPALETTE') + '  —  ' + (titleText || board.name).toUpperCase(), W / 2, Math.round(H * 0.105));
  ctx.textAlign = 'left';

  const n = Math.max(1, Math.min(6, samples.length));
  const gap = Math.round(W * 0.016);
  const totalW = Math.round(W * 0.86);
  const stripW = Math.round((totalW - gap * (n - 1)) / n);
  const stripH = Math.round(H * 0.56);
  const startX = Math.round((W - (stripW * n + gap * (n - 1))) / 2);
  const chipS = Math.round(Math.min(stripW * 0.50, W * 0.085));
  const gapChips = Math.round(H * 0.042);
  const hexOff = Math.round(H * 0.028);
  const nameOff = Math.round(W * 0.016);
  const blockH = stripH + gapChips + chipS + hexOff + nameOff;
  const titleY = Math.round(H * 0.105);
  const footY = H - Math.round(H * 0.045);
  const startY = Math.round(Math.max(H * 0.15, titleY + 30 + (footY - titleY - 30 - blockH) * 0.42));

  for (let i = 0; i < n; i++) {
    const s = samples[i];
    if (!s) break;
    const x = startX + i * (stripW + gap);

    ctx.save();
    ctx.shadowColor = 'rgba(30,26,20,0.20)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRectPath(ctx, x, startY, stripW, stripH, Math.round(stripW * 0.08));
    ctx.fill();
    ctx.restore();
    drawTileThumb(ctx, s.mat, x, startY, stripW, stripH, Math.round(stripW * 0.08), stripW / 820, 'rgba(30,26,20,0.22)');

    const chipY = startY + stripH + gapChips;
    const chipX = x + (stripW - chipS) / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(30,26,20,0.14)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = s.mat.c1;
    drawRoundedRectPath(ctx, chipX, chipY, chipS, chipS, Math.round(chipS * 0.12));
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(30,26,20,0.20)';
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, chipX, chipY, chipS, chipS, Math.round(chipS * 0.12));
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    ctx.font = `700 ${Math.round(W * 0.0105)}px ${MONO}`;
    ctx.fillText(s.mat.c1.toUpperCase(), x + stripW / 2, chipY + chipS + hexOff);
    ctx.fillStyle = mut;
    ctx.font = `500 ${Math.round(W * 0.0082)}px ${MONO}`;
    ctx.fillText(matName(s.mat.m).toUpperCase(), x + stripW / 2, chipY + chipS + hexOff + nameOff, stripW * 0.96);
    ctx.textAlign = 'left';
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = mut;
  ctx.font = `500 ${Math.round(W * 0.0088)}px ${MONO}`;
  ctx.fillText('TUNISIAN ASSET® — STUDIO 3D · TUNIS', W / 2, H - Math.round(H * 0.045));
  ctx.textAlign = 'left';

  if (!samples.length) emptyBoardNote(ctx, W, H);
}

/* OPTION 7 — « Planche Simulation » : la vigueur visuelle de la référence
   technique (trajectoire pointillée bleue, guides de mesure, règle de
   distance) appliquée à la planche matière. Les échantillons gardent leur
   place sur le mur ; leur distance au mur (curseur) est affichée. */
function renderSimulationExport(canvas, W, H, board, titleText, opts) {
  const BG = !opts || opts.bg !== false;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const u = Math.min(W, H);                       /* unité */
  const INK = '#131210', BLUE = '#2C63B8', GREEN = '#2F7D4F', BROWN = '#6B4226';

  const app = TA.app;
  const boardItems = board.items.length
    ? board.items
    : (app && app.cat && app.entry ? [{ matId: app.cat.id + ':' + app.entry.id, shape: studioShape(), x: 0, y: 0, rot: 0, scale: 0.95, depth: 0 }] : []);
  const samples = boardItems.map(it => ({ item: it, mat: infoOf(it.matId) })).filter(s => s.mat);

  if (BG) {
    ctx.fillStyle = '#EAE1CD';                     /* papier beige chaud */
    ctx.fillRect(0, 0, W, H);
    /* bande supérieure plus pâle, frontière en dents de scie (strates) */
    ctx.fillStyle = '#E2D6BD';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, u * 0.155);
    const saw = 18, step = W / saw;
    for (let i = 0; i <= saw; i++) ctx.lineTo(W - i * step, u * 0.155 + (i % 2 ? u * 0.022 : 0));
    ctx.closePath(); ctx.fill();
    /* panneau bois vertical, à droite */
    ctx.fillStyle = BROWN;
    ctx.fillRect(W * 0.845, 0, W * 0.155, H);
    ctx.strokeStyle = 'rgba(20,10,4,.28)'; ctx.lineWidth = Math.max(1.5, u * 0.0022);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(W * 0.845 + i * (W * 0.155 / 4), 0); ctx.lineTo(W * 0.845 + i * (W * 0.155 / 4), H); ctx.stroke();
    }
    /* grisaille : le canal du bas, à gauche */
    ctx.fillStyle = '#CFCBC2';
    drawRoundedRectPath(ctx, W * 0.055, H * 0.70, W * 0.30, u * 0.085, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(19,18,16,.5)'; ctx.lineWidth = Math.max(1.5, u * 0.002); ctx.stroke();
  }

  /* trajectoire pointillée bleue : du haut jusqu'à la bille du canal */
  const ballX = W * 0.135, ballY = H * 0.742, ballR = u * 0.042;
  ctx.save();
  ctx.strokeStyle = BLUE; ctx.lineWidth = Math.max(2, u * 0.0035);
  ctx.setLineDash([u * 0.022, u * 0.016]);
  ctx.beginPath(); ctx.moveTo(W * 0.47, H * 0.115); ctx.lineTo(ballX, ballY - ballR); ctx.stroke();
  ctx.restore();

  /* guide vertical vert, à gauche */
  ctx.strokeStyle = GREEN; ctx.lineWidth = Math.max(2.5, u * 0.004);
  ctx.beginPath(); ctx.moveTo(W * 0.06, H * 0.185); ctx.lineTo(W * 0.06, H * 0.655); ctx.stroke();

  /* la bille : la première matière rendue comme corps */
  const ballMat = samples.length ? samples[0].mat : null;
  ctx.save();
  ctx.shadowColor = 'rgba(19,18,16,.3)'; ctx.shadowBlur = u * 0.03; ctx.shadowOffsetY = u * 0.012;
  ctx.beginPath(); ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2);
  ctx.fillStyle = ballMat ? ballMat.c1 : '#FFFFFF'; ctx.fill();
  ctx.restore();
  if (ballMat && ballMat.albedo) {
    ctx.save();
    ctx.beginPath(); ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2); ctx.clip();
    fillTiledTexture(ctx, ballMat.albedo, ballX - ballR, ballY - ballR, ballR * 2, ballR * 2, 1.2);
    const sheen = ctx.createRadialGradient(ballX - ballR * 0.4, ballY - ballR * 0.45, ballR * 0.1, ballX, ballY, ballR);
    sheen.addColorStop(0, 'rgba(255,255,255,.55)'); sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(0,0,0,.22)');
    ctx.fillStyle = sheen; ctx.fillRect(ballX - ballR, ballY - ballR, ballR * 2, ballR * 2);
    ctx.restore();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, u * 0.003);
  ctx.beginPath(); ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2); ctx.stroke();

  /* titres */
  ctx.fillStyle = INK;
  ctx.font = '600 ' + Math.round(u * 0.017) + 'px ' + MONO;
  ctx.fillText(L('TUNISIAN ASSET® — SIMULATION Nº 07 · N 36.8065° E 10.1815°', 'TUNISIAN ASSET® — SIMULATION Nº 07 · N 36.8065° E 10.1815°', 'TUNISIAN ASSET® — SIMULATION Nº 07 · N 36.8065° E 10.1815°'), W * 0.055, H * 0.075);
  const title = (titleText || board.name || 'MOODBOARD 3D').toUpperCase();
  ctx.font = '800 ' + Math.round(u * 0.058) + 'px ' + SANS;
  ctx.fillText(sxWrapLike(ctx, title, W * 0.72), W * 0.055, H * 0.135);
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, u * 0.0022);
  ctx.font = '800 ' + Math.round(u * 0.026) + 'px ' + SANS;
  ctx.strokeText(L('ÉTUDE DE PROFONDEUR — MATIÈRES', 'DEPTH STUDY — MATERIALS', 'TIEFENSTUDIE — MATERIALIEN'), W * 0.055, H * 0.185);

  /* échantillons : posés comme sur le mur (x,y normalisés) */
  const areaX0 = W * 0.235, areaX1 = W * 0.79;
  const areaY0 = H * 0.27, areaY1 = H * 0.655;
  const px = it => areaX0 + (clamp(it.x, -5.8, 5.8) + 5.8) / 11.6 * (areaX1 - areaX0);
  const py = it => areaY0 + (1 - (clamp(it.y, -3.2, 3.2) + 3.2) / 6.4) * (areaY1 - areaY0);

  samples.forEach((s, idx) => {
    const it = s.item, mat = s.mat;
    const x = px(it), y = py(it);
    const unit = u * 0.155 * (it.scale ? clamp(it.scale, 0.6, 1.4) : 1) * (1 + depthZ(it) * 0.18);
    const tex = mat.albedo || solid(mat.c1);
    const angle = (it.rot || 0) * DEG * 0.35;
    const d = depthZ(it);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = 'rgba(19,18,16,.28)';
    ctx.shadowBlur = u * 0.012 + d * u * 0.05;
    ctx.shadowOffsetX = u * 0.006 + d * u * 0.035;
    ctx.shadowOffsetY = u * 0.008 + d * u * 0.04;
    ctx.fillStyle = mat.c1;
    drawRoundedRectPath(ctx, -unit * 0.69, -unit * 0.62, unit * 1.38, unit * 1.24, unit * 0.03);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    drawRoundedRectPath(ctx, -unit * 0.69, -unit * 0.62, unit * 1.38, unit * 1.24, unit * 0.03);
    ctx.clip();
    fillTiledTexture(ctx, tex, -unit * 0.69, -unit * 0.62, unit * 1.38, unit * 1.24, 1.6);
    const tone = ctx.createLinearGradient(-unit * 0.69, 0, unit * 0.69, 0);
    tone.addColorStop(0, 'rgba(255,255,255,.14)'); tone.addColorStop(0.8, 'rgba(0,0,0,0)'); tone.addColorStop(1, 'rgba(0,0,0,.16)');
    ctx.fillStyle = tone; ctx.fillRect(-unit * 0.69, -unit * 0.62, unit * 1.38, unit * 1.24);
    ctx.restore();

    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, u * 0.0028);
    drawRoundedRectPath(ctx, -unit * 0.69, -unit * 0.62, unit * 1.38, unit * 1.24, unit * 0.03);
    ctx.stroke();
    /* guide vert court sur le flanc gauche */
    ctx.strokeStyle = GREEN; ctx.lineWidth = Math.max(2, u * 0.003);
    ctx.beginPath(); ctx.moveTo(-unit * 0.69 - u * 0.02, -unit * 0.3); ctx.lineTo(-unit * 0.69 - u * 0.02, unit * 0.3); ctx.stroke();
    ctx.restore();

    /* trait de rappel pointillé vers la trajectoire + légende mono */
    ctx.save();
    ctx.strokeStyle = 'rgba(44,99,184,.55)'; ctx.lineWidth = Math.max(1.2, u * 0.0016);
    ctx.setLineDash([u * 0.008, u * 0.008]);
    ctx.beginPath(); ctx.moveTo(x - unit * 0.72, y + unit * 0.68); ctx.lineTo(ballX + ballR + (x - ballX) * 0.25, ballY); ctx.stroke();
    ctx.restore();

    ctx.fillStyle = INK; ctx.textAlign = 'center';
    ctx.font = '600 ' + Math.round(u * 0.0135) + 'px ' + MONO;
    ctx.fillText('Nº ' + padN(idx + 1), x, y + unit * 0.62 + u * 0.036);
    ctx.font = '500 ' + Math.round(u * 0.0125) + 'px ' + MONO;
    ctx.fillText((mat.line1 || '').toUpperCase().slice(0, 26), x, y + unit * 0.62 + u * 0.058);
    ctx.fillStyle = d > 0 ? BLUE : 'rgba(19,18,16,.55)';
    ctx.fillText('Z +' + depthMeters(it) + ' M', x, y + unit * 0.62 + u * 0.078);
    ctx.textAlign = 'left';
  });

  /* règle de distance au mur (0 → 1,5 m), le point de chaque échantillon */
  const rx0 = W * 0.055, rx1 = W * 0.38, ry = H * 0.865;
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, u * 0.0028);
  ctx.beginPath(); ctx.moveTo(rx0, ry); ctx.lineTo(rx1, ry); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = '600 ' + Math.round(u * 0.0135) + 'px ' + MONO;
  ctx.fillText(L('DISTANCE DU MUR', 'DISTANCE FROM WALL', 'WANDABSTAND'), rx0, ry - u * 0.035);
  ctx.font = '500 ' + Math.round(u * 0.012) + 'px ' + MONO;
  for (let i = 0; i <= 3; i++) {
    const t = i / 3, tx = rx0 + t * (rx1 - rx0);
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.5, u * 0.0022);
    ctx.beginPath(); ctx.moveTo(tx, ry - u * 0.014); ctx.lineTo(tx, ry + u * 0.014); ctx.stroke();
    ctx.textAlign = i === 0 ? 'left' : (i === 3 ? 'right' : 'center');
    ctx.fillText((i * 0.5).toFixed(1) + ' M', i === 0 ? tx + u * 0.006 : (i === 3 ? tx - u * 0.006 : tx), ry + u * 0.038);
  }
  ctx.textAlign = 'left';
  samples.forEach((s, idx) => {
    const t = clamp(depthZ(s.item) / 1.5, 0, 1);
    const tx = rx0 + t * (rx1 - rx0);
    ctx.fillStyle = BLUE;
    ctx.beginPath(); ctx.arc(tx, ry - u * 0.026, Math.max(3, u * 0.007), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.font = '600 ' + Math.round(u * 0.0115) + 'px ' + MONO;
    ctx.fillText(padN(idx + 1), tx + u * 0.011, ry - u * 0.022);
  });

  /* signature verticale, sur le panneau bois */
  ctx.save();
  ctx.translate(W * 0.925, H * 0.52); ctx.rotate(Math.PI / 2);
  ctx.fillStyle = 'rgba(247,240,226,.92)'; ctx.textAlign = 'center';
  ctx.font = '600 ' + Math.round(u * 0.016) + 'px ' + MONO;
  ctx.fillText('TUNISIAN ASSET® — STUDIO 3D · TUNIS', 0, 0);
  ctx.restore();

  ctx.fillStyle = 'rgba(19,18,16,.6)';
  ctx.font = '500 ' + Math.round(u * 0.0125) + 'px ' + MONO;
  ctx.fillText(new Date().toISOString().slice(0, 10).replace(/-/g, '.') + ' · ' + fmt(L('{n} matériaux · mur 3D vertical', '{n} materials · 3D vertical wall', '{n} Materialien · vertikale 3D-Wand'), { n: samples.length }), W * 0.055, H * 0.935);

  if (!samples.length) emptyBoardNote(ctx, W, H);
}

/* OPTION 8 — « Tableau de Bord » : la grisaille console de la référence
   (rail d’icônes sombre, pastilles macOS, cartes blanches, badge vert,
   onglets, recherche). La grille reprend les matériaux de la planche,
   leur distance au mur affichée par carte. */
function renderDashboardExport(canvas, W, H, board, titleText, opts) {
  const BG = !opts || opts.bg !== false;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const u = Math.min(W, H);
  const INK = '#17171A', MUT = '#6E6E6E', LINE = '#E4E4E1', CARD = '#FFFFFF', GREEN = '#16A34A', RAIL = '#1D1D20';

  const app = TA.app;
  const boardItems = board.items.length
    ? board.items
    : (app && app.cat && app.entry ? [{ matId: app.cat.id + ':' + app.entry.id, shape: studioShape(), depth: 0 }] : []);
  const samples = boardItems.map(it => ({ item: it, mat: infoOf(it.matId) })).filter(s => s.mat);

  if (BG) { ctx.fillStyle = '#F1F1EF'; ctx.fillRect(0, 0, W, H); }

  /* fenêtre */
  const winX = W * 0.022, winY = H * 0.026, winW = W * 0.956, winH = H * 0.948, bar = u * 0.052;
  ctx.save();
  ctx.shadowColor = 'rgba(23,23,26,.16)'; ctx.shadowBlur = u * 0.035; ctx.shadowOffsetY = u * 0.012;
  ctx.fillStyle = CARD;
  drawRoundedRectPath(ctx, winX, winY, winW, winH, u * 0.014); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#D8D8D5'; ctx.lineWidth = Math.max(1.5, u * 0.0018);
  drawRoundedRectPath(ctx, winX, winY, winW, winH, u * 0.014); ctx.stroke();
  /* barre supérieure */
  ctx.save();
  drawRoundedRectPath(ctx, winX, winY, winW, winH, u * 0.014); ctx.clip();
  ctx.fillStyle = '#FBFBFA'; ctx.fillRect(winX, winY, winW, bar);
  ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(winX, winY + bar); ctx.lineTo(winX + winW, winY + bar); ctx.stroke();
  ctx.restore();
  /* pastilles macOS */
  [['#FF5F57', 0], ['#FEBC2E', 1], ['#28C840', 2]].forEach(p => {
    ctx.beginPath(); ctx.arc(winX + u * 0.024 + p[1] * u * 0.021, winY + bar / 2, u * 0.0062, 0, Math.PI * 2);
    ctx.fillStyle = p[0]; ctx.fill();
  });
  ctx.fillStyle = MUT; ctx.font = '500 ' + Math.round(u * 0.014) + 'px ' + MONO; ctx.textAlign = 'center';
  ctx.fillText('tunisian-asset — dashboard — ' + (board.name || 'moodboard').toLowerCase().replace(/\s+/g, '-'), winX + winW / 2, winY + bar / 2 + u * 0.005);
  ctx.textAlign = 'left';

  /* rail d’icônes sombre */
  const railX = winX, railW = u * 0.075, railY = winY + bar;
  ctx.save();
  drawRoundedRectPath(ctx, winX, winY, winW, winH, u * 0.014); ctx.clip();
  ctx.fillStyle = RAIL; ctx.fillRect(railX, railY, railW, winH - bar);
  ctx.restore();
  const icons = [drawIcoHome, drawIcoGlobe, drawIcoStar, drawIcoShare, drawIcoServer, drawIcoCube];
  icons.forEach((fn, i) => {
    const s = u * 0.036, gap = u * 0.016;
    const iy = railY + u * 0.035 + i * (s + gap);
    const active = i === 0;
    if (active) { ctx.fillStyle = '#33333A'; drawRoundedRectPath(ctx, railX + (railW - s) / 2 - u * 0.006, iy - u * 0.006, s + u * 0.012, s + u * 0.012, u * 0.008); ctx.fill(); }
    ctx.strokeStyle = active ? '#F2F2F0' : '#8A8A90';
    ctx.lineWidth = Math.max(1.6, u * 0.0022);
    fn(ctx, railX + railW / 2, iy + s / 2, s * 0.62);
  });
  drawIcoGear(ctx, railX + railW / 2, railY + winH - bar - u * 0.045, u * 0.02);
  /* signature du rail */
  ctx.save(); ctx.translate(railX + railW / 2, railY + u * 0.016); ctx.textAlign = 'center';
  ctx.fillStyle = '#5A5A60'; ctx.font = '700 ' + Math.round(u * 0.011) + 'px ' + MONO;
  ctx.fillText('TA', 0, 0); ctx.restore();

  /* en-tête */
  const hx = railX + railW + u * 0.045, hy = railY + u * 0.055;
  ctx.fillStyle = INK; ctx.font = '800 ' + Math.round(u * 0.062) + 'px ' + SANS;
  ctx.fillText('DASHBOARD', hx, hy + u * 0.045);
  ctx.fillStyle = MUT; ctx.font = '600 ' + Math.round(u * 0.0155) + 'px ' + MONO;
  ctx.fillText(L('TOUS VOS MATÉRIAUX ET PLANCHES — ', 'ALL YOUR MATERIALS AND BOARDS — ', 'ALLE MATERIALIEN UND PLANEN — ') + (titleText || board.name).toUpperCase(), hx, hy + u * 0.075);
  /* utilisateur */
  const ux = winX + winW - u * 0.055, uy = hy + u * 0.02;
  ctx.fillStyle = '#17171A';
  ctx.beginPath(); ctx.arc(ux - u * 0.085, uy + u * 0.012, u * 0.021, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.font = '700 ' + Math.round(u * 0.014) + 'px ' + SANS; ctx.textAlign = 'center';
  ctx.fillText('TA', ux - u * 0.085, uy + u * 0.017); ctx.textAlign = 'left';
  ctx.fillStyle = INK; ctx.font = '700 ' + Math.round(u * 0.016) + 'px ' + SANS;
  ctx.fillText('TUNISIAN ASSET', ux - u * 0.055, uy + u * 0.004);
  ctx.fillStyle = MUT; ctx.font = '500 ' + Math.round(u * 0.012) + 'px ' + MONO;
  ctx.fillText('studio3d@tunisian-asset.tn', ux - u * 0.055, uy + u * 0.024);

  /* cartes de statistiques */
  const catCount = new Set(samples.map(s => s.mat.catId)).size || 1;
  const mapsCount = samples.reduce((a, s) => a + 5 + (s.item && s.item.depth > 0 ? 0 : 0), 0);
  const stats = [
    { n: String(samples.length), lab: L('MATÉRIAUX', 'MATERIALS', 'MATERIALIEN'), badge: '↑ +' + samples.length, link: 'SEE REPORT →' },
    { n: String(catCount), lab: L('CATÉGORIES', 'CATEGORIES', 'KATEGORIEN'), badge: L('ACTIF', 'ACTIVE', 'AKTIV'), link: 'SEE REPORT →' },
    { n: String(samples.length * 5), lab: L('CARTES PBR', 'PBR MAPS', 'PBR-MAPS'), badge: '300 DPI', link: 'SEE REPORT →' }
  ];
  const sw = (winW - railW - u * 0.11) / 3 - u * 0.012, sh = u * 0.14, sy0 = hy + u * 0.105;
  stats.forEach((st, i) => {
    const sx = hx + i * (sw + u * 0.018);
    ctx.save();
    ctx.shadowColor = 'rgba(23,23,26,.08)'; ctx.shadowBlur = u * 0.014; ctx.shadowOffsetY = u * 0.005;
    ctx.fillStyle = CARD; drawRoundedRectPath(ctx, sx, sy0, sw, sh, u * 0.01); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1; drawRoundedRectPath(ctx, sx, sy0, sw, sh, u * 0.01); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '800 ' + Math.round(u * 0.055) + 'px ' + SANS;
    ctx.fillText(st.n, sx + u * 0.022, sy0 + sh * 0.52);
    ctx.fillStyle = GREEN; ctx.font = '700 ' + Math.round(u * 0.013) + 'px ' + MONO;
    ctx.fillText(st.badge, sx + u * 0.022 + String(st.n).length * u * 0.031 + u * 0.012, sy0 + sh * 0.5);
    ctx.fillStyle = MUT; ctx.font = '600 ' + Math.round(u * 0.013) + 'px ' + MONO;
    ctx.fillText(st.lab, sx + u * 0.022, sy0 + sh * 0.78);
    ctx.fillStyle = '#9A9AA0'; ctx.font = '500 ' + Math.round(u * 0.012) + 'px ' + MONO;
    ctx.fillText(st.link, sx + u * 0.022, sy0 + sh * 0.95);
  });

  /* module « MATERIALS » : onglets, recherche, grille */
  const mx = hx, mw = winW - railW - u * 0.09, my = sy0 + sh + u * 0.03, mh = winY + winH - my - u * 0.075;
  ctx.save();
  ctx.shadowColor = 'rgba(23,23,26,.08)'; ctx.shadowBlur = u * 0.014; ctx.shadowOffsetY = u * 0.005;
  ctx.fillStyle = CARD; drawRoundedRectPath(ctx, mx, my, mw, mh, u * 0.012); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = LINE; ctx.lineWidth = 1; drawRoundedRectPath(ctx, mx, my, mw, mh, u * 0.012); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = '800 ' + Math.round(u * 0.021) + 'px ' + SANS;
  ctx.fillText(L('MATÉRIAUX', 'MATERIALS', 'MATERIALIEN'), mx + u * 0.03, my + u * 0.038);
  /* onglets des catégories */
  const tabs = ['ALL'].concat(Array.from(new Set(samples.map(s => s.mat.catId))).slice(0, 3).map(c => c.toUpperCase()));
  let txp = mx + u * 0.03;
  tabs.forEach((tb, i) => {
    const tw = u * 0.012 + tb.length * u * 0.0105;
    if (i === 0) { ctx.fillStyle = '#F1F1EF'; drawRoundedRectPath(ctx, txp, my + u * 0.055, tw, u * 0.032, u * 0.008); ctx.fill(); }
    ctx.fillStyle = i === 0 ? INK : MUT; ctx.font = '700 ' + Math.round(u * 0.0125) + 'px ' + MONO;
    ctx.fillText(tb, txp + u * 0.006, my + u * 0.076);
    txp += tw + u * 0.012;
  });
  /* recherche factice */
  const qx = mx + mw - u * 0.32, qw = u * 0.29;
  ctx.fillStyle = '#F4F4F2'; drawRoundedRectPath(ctx, qx, my + u * 0.052, qw, u * 0.036, qw / 2); ctx.fill();
  ctx.strokeStyle = LINE; ctx.lineWidth = 1; drawRoundedRectPath(ctx, qx, my + u * 0.052, qw, u * 0.036, qw / 2); ctx.stroke();
  ctx.strokeStyle = MUT; ctx.lineWidth = Math.max(1.5, u * 0.002);
  ctx.beginPath(); ctx.arc(qx + u * 0.022, my + u * 0.070, u * 0.008, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(qx + u * 0.028, my + u * 0.076); ctx.lineTo(qx + u * 0.034, my + u * 0.082); ctx.stroke();
  ctx.fillStyle = '#9A9AA0'; ctx.font = '500 ' + Math.round(u * 0.0125) + 'px ' + MONO;
  ctx.fillText(L('Rechercher des matériaux…', 'Search materials…', 'Materialien suchen…'), qx + u * 0.042, my + u * 0.076);

  /* grille des matériaux */
  const cols = mw > u * 1.2 ? 4 : 3;
  const gap = u * 0.022, gx0 = mx + u * 0.03, gy0 = my + u * 0.115;
  const cw = (mw - u * 0.06 - gap * (cols - 1)) / cols;
  const ch = Math.min(u * 0.21, (mh - u * 0.15 - gap) / 2);
  samples.slice(0, cols * 2).forEach((s, i) => {
    const cx = gx0 + (i % cols) * (cw + gap), cy = gy0 + Math.floor(i / cols) * (ch + gap);
    const d = depthZ(s.item);
    ctx.save();
    ctx.shadowColor = 'rgba(23,23,26,' + (0.10 + d * 0.06).toFixed(2) + ')';
    ctx.shadowBlur = u * 0.012 + d * u * 0.05; ctx.shadowOffsetY = u * 0.004 + d * u * 0.03;
    ctx.fillStyle = CARD; drawRoundedRectPath(ctx, cx, cy, cw, ch, u * 0.01); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1; drawRoundedRectPath(ctx, cx, cy, cw, ch, u * 0.01); ctx.stroke();
    /* vignette */
    const th = ch * 0.56;
    ctx.save();
    drawRoundedRectPath(ctx, cx + 1, cy + 1, cw - 2, th, u * 0.01); ctx.clip();
    const tex = s.mat.albedo || solid(s.mat.c1);
    fillTiledTexture(ctx, tex, cx, cy, cw, th, Math.max(1.2, cw / (th * 1.4)));
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(cx, cy, cw, th);
    ctx.restore();
    /* pastille de distance */
    const zlab = 'Z ' + depthMeters(s.item) + ' M';
    ctx.font = '700 ' + Math.round(u * 0.0115) + 'px ' + MONO;
    const zw = ctx.measureText(zlab).width + u * 0.016;
    ctx.fillStyle = d > 0 ? GREEN : '#EDEDEB';
    drawRoundedRectPath(ctx, cx + cw - zw - u * 0.012, cy + th - u * 0.03, zw, u * 0.026, u * 0.013); ctx.fill();
    ctx.fillStyle = d > 0 ? '#FFFFFF' : MUT; ctx.textAlign = 'center';
    ctx.fillText(zlab, cx + cw - zw / 2 - u * 0.012, cy + th - u * 0.012);
    ctx.textAlign = 'left';
    /* textes */
    ctx.fillStyle = INK; ctx.font = '700 ' + Math.round(u * 0.0165) + 'px ' + SANS;
    ctx.fillText((s.mat.line1 || '').toUpperCase().slice(0, 22), cx + u * 0.016, cy + th + u * 0.03);
    ctx.fillStyle = MUT; ctx.font = '600 ' + Math.round(u * 0.0115) + 'px ' + MONO;
    ctx.fillText((s.mat.cat || '').toUpperCase() + ' · ★ ' + (s.mat.m.rating ? s.mat.m.entry.rating.toFixed(1) : '—'), cx + u * 0.016, cy + th + u * 0.052);
    ctx.fillStyle = '#9A9AA0';
    ctx.fillText((s.mat.supplier || '—').slice(0, 24), cx + u * 0.016, cy + th + u * 0.07);
  });

  /* pied */
  ctx.fillStyle = MUT; ctx.font = '500 ' + Math.round(u * 0.0115) + 'px ' + MONO;
  ctx.fillText('TUNISIAN ASSET® — STUDIO 3D · TUNIS · ' + new Date().toISOString().slice(0, 10).replace(/-/g, '.') + ' · N 36.8065° E 10.1815°', hx, winY + winH - u * 0.03);

  if (!samples.length) emptyBoardNote(ctx, W, H);
}

/* petites icônes du rail (tracés simples, grisaille) */
function drawIcoHome(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.55); ctx.lineTo(x + s * 0.62, y - s * 0.05);
  ctx.lineTo(x + s * 0.62, y + s * 0.55); ctx.lineTo(x - s * 0.62, y + s * 0.55);
  ctx.lineTo(x - s * 0.62, y - s * 0.05); ctx.closePath(); ctx.stroke();
}
function drawIcoGlobe(ctx, x, y, s) {
  ctx.beginPath(); ctx.arc(x, y, s * 0.55, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.24, s * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - s * 0.55, y); ctx.lineTo(x + s * 0.55, y); ctx.stroke();
}
function drawIcoStar(ctx, x, y, s) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? s * 0.26 : s * 0.6, a = -Math.PI / 2 + i * Math.PI / 5;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.stroke();
}
function drawIcoShare(ctx, x, y, s) {
  [[0, -s * 0.45], [s * 0.52, s * 0.32], [-s * 0.52, s * 0.32]].forEach(p => {
    ctx.beginPath(); ctx.arc(x + p[0], y + p[1], s * 0.2, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.beginPath(); ctx.moveTo(x + s * 0.18, y - s * 0.3); ctx.lineTo(x + s * 0.4, y + s * 0.2); ctx.moveTo(x - s * 0.18, y - s * 0.3); ctx.lineTo(x - s * 0.4, y + s * 0.2); ctx.stroke();
}
function drawIcoServer(ctx, x, y, s) {
  [-s * 0.32, 0, s * 0.32].forEach(dy => {
    ctx.strokeRect(x - s * 0.55, y + dy - s * 0.14, s * 1.1, s * 0.28);
  });
}
function drawIcoCube(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.6); ctx.lineTo(x + s * 0.55, y - s * 0.25); ctx.lineTo(x + s * 0.55, y + s * 0.3);
  ctx.lineTo(x, y + s * 0.62); ctx.lineTo(x - s * 0.55, y + s * 0.3); ctx.lineTo(x - s * 0.55, y - s * 0.25);
  ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - s * 0.55, y - s * 0.25); ctx.lineTo(x, y + s * 0.08); ctx.lineTo(x + s * 0.55, y - s * 0.25);
  ctx.moveTo(x, y + s * 0.08); ctx.lineTo(x, y + s * 0.62); ctx.stroke();
}
function drawIcoGear(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85);
    ctx.lineTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15);
    ctx.stroke();
  }
}
function padN(n) { return (n < 10 ? '0' : '') + n; }
function sxWrapLike(ctx, text, maxW) {             /* une ligne, coupée proprement si trop longue */
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 4 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return s + '…';
}

/* les huit styles du studio : nom de fichier + fonction de rendu */
const EXPORT_STYLES = {
  flatlay: { file: 'flatlay', draw: renderFlatLayExport },
  editorial: { file: 'editorial', draw: renderEditorialSpecExport },
  concept: { file: 'concept-board', draw: renderConceptExport },
  selections: { file: 'selections', draw: renderSelectionsExport },
  shopping: { file: 'shopping-list', draw: renderShoppingListExport },
  palette: { file: 'palette-card', draw: renderPaletteCardExport },
  simulation: { file: 'simulation', draw: renderSimulationExport },
  dashboard: { file: 'dashboard', draw: renderDashboardExport }
};

let exportToken = 0;
function updateExportPreview() {        /* les images des matières arrivent quand elles sont lues : la dernière demande gagne */
  const board = getActiveBoard(), my = ++exportToken;
  if (!board) return Promise.resolve();
  const need = [];
  board.items.forEach(it => { const m = matById(it.matId) || allMaterials()[0]; if (m && need.indexOf(m.id) < 0) need.push(m.id); });
  return Promise.all(need.map(id => matInfo(matById(id) || allMaterials()[0]).ready)).then(() => {
    if (my !== exportToken || !byId('mbExportModal').classList.contains('open')) return;
    const full = getExportDims(exportState.ratio, exportState.dpi);        /* taille réelle du fichier */
    const { W, H } = getExportDims(exportState.ratio, exportState.dpi, true);   /* aperçu plafonné */
    const previewCanvas = byId('exportPreviewCanvas');
    const titleText = exportState.title.trim() || board.name;

    previewCanvas.classList.toggle('no-bg', !exportState.bg);
    (EXPORT_STYLES[exportState.style] || EXPORT_STYLES.flatlay).draw(previewCanvas, W, H, board, titleText, { bg: exportState.bg });
    byId('expResBadge').textContent = `${full.W} × ${full.H} PX · ${exportState.dpi} DPI` + (isA4(exportState.ratio) ? ' · A4' : isA3(exportState.ratio) ? ' · A3' : '');
  });
}
/* rendu plein format sur un canvas hors écran (l'aperçu, lui, est plafonné) */
function renderFullExport(board) {
  const { W, H } = getExportDims(exportState.ratio, exportState.dpi);
  const cv = document.createElement('canvas');
  const titleText = exportState.title.trim() || board.name;
  (EXPORT_STYLES[exportState.style] || EXPORT_STYLES.flatlay).draw(cv, W, H, board, titleText, { bg: exportState.bg });
  return cv;
}

// Open Export Studio Modal
function bindExportStudio() {
  byId('mbExportOpenBtn').addEventListener('click', () => {
    const board = getActiveBoard();
    if (!board) return;
    if (!MB) { showToast(L('La 3D n\u2019est pas disponible sur cet appareil (WebGL).', '3D is not available on this device (WebGL).', '3D ist auf diesem Gerät nicht verfügbar (WebGL).')); return; }
    exportState.title = board.name;
    byId('expTitleInput').value = board.name;
    openModal('mbExportModal');
    updateExportPreview();
  });

  // Switch Export Style (6 styles)
  byId('expStyleCards').addEventListener('click', e => {
    const btn = e.target.closest('.exp-style-btn');
    if (!btn) return;
    exportState.style = btn.dataset.style;
    document.querySelectorAll('#expStyleCards .exp-style-btn').forEach(b => b.classList.toggle('active', b === btn));
    updateExportPreview();
  });

  // Switch Aspect Ratio (4:3, 3:4, 1:1, A4, A3)
  byId('expRatioRow').addEventListener('click', e => {
    const btn = e.target.closest('.exp-ratio-btn');
    if (!btn) return;
    exportState.ratio = btn.dataset.ratio;
    document.querySelectorAll('#expRatioRow .exp-ratio-btn').forEach(b => b.classList.toggle('active', b === btn));
    updateExportPreview();
  });

  // Switch Resolution (300 · 600 DPI)
  byId('expDpiRow').addEventListener('click', e => {
    const btn = e.target.closest('.exp-ratio-btn[data-dpi]');
    if (!btn) return;
    exportState.dpi = +btn.dataset.dpi || 300;
    document.querySelectorAll('#expDpiRow .exp-ratio-btn').forEach(b => b.classList.toggle('active', b === btn));
    updateExportPreview();
  });

  // PNG background on / off (transparent when unchecked)
  byId('expBgCheck').addEventListener('change', e => {
    exportState.bg = e.target.checked;
    updateExportPreview();
  });

  // Live Title Update
  byId('expTitleInput').addEventListener('input', e => {
    exportState.title = e.target.value;
    updateExportPreview();
  });

  // Direct High-DPI PNG Download (full size, background per the toggle)
  byId('expDownloadBtn').addEventListener('click', () => {
    const board = getActiveBoard();
    if (!board) return;
    showToast(L('Rendu en cours…', 'Rendering…', 'Rendern läuft…'));
    setTimeout(() => {
      try {
        const cv = renderFullExport(board);
        const filename = 'tunisian-asset-' + (EXPORT_STYLES[exportState.style] || EXPORT_STYLES.flatlay).file +
          (isPaper(exportState.ratio) ? '-' + exportState.ratio.slice(0, 2) : '') + '-' + exportState.dpi + 'dpi.png';
        cv.toBlob(b => {
          if (!b) return;
          downloadBlob(b, filename);
          showToast(L(`Téléchargé : ${filename}`, `Downloaded ${filename}`, `Heruntergeladen: ${filename}`));
        }, 'image/png');
      } catch (err) { console.warn('[moodboard] export PNG :', err); showToast(String(err.message || err)); }
    }, 60);
  });

  // A4 / A3 (or any ratio) as a one-page PDF — always with its background
  byId('expDownloadPdfBtn').addEventListener('click', () => {
    const board = getActiveBoard();
    if (!board) return;
    showToast(L('Rendu en cours…', 'Rendering…', 'Rendern läuft…'));
    setTimeout(() => {
      try {
        const wasBg = exportState.bg;
        exportState.bg = true;                                   /* le PDF garde son fond */
        const cv = renderFullExport(board);
        exportState.bg = wasBg;
        const { W, H } = getExportDims(exportState.ratio, exportState.dpi);
        const page = EXPORT_PAGE[exportState.ratio] || [Math.round(W * 72 / exportState.dpi), Math.round(H * 72 / exportState.dpi)];
        const filename = 'tunisian-asset-' + (EXPORT_STYLES[exportState.style] || EXPORT_STYLES.flatlay).file +
          (isPaper(exportState.ratio) ? '-' + exportState.ratio.slice(0, 2) : '') + '-' + exportState.dpi + 'dpi.pdf';
        downloadBlob(buildPDF(cv.toDataURL('image/jpeg', .92), W, H, page[0], page[1]), filename);
        showToast(L(`Téléchargé : ${filename}`, `Downloaded ${filename}`, `Heruntergeladen: ${filename}`));
      } catch (err) { console.warn('[moodboard] export PDF :', err); showToast(String(err.message || err)); }
    }, 60);
  });
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* PDF minimal (une image JPEG, une page) */
function dataURLtoU8(dataURL) {
  const b64 = String(dataURL).split(',')[1];
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}
function buildPDF(dataURL, w, h, PW, PH) {
  const W = PW || 842, H = PH || 595, M = 18;
  const s = Math.min((W - 2 * M) / w, (H - 2 * M) / h);
  const dw = Math.round(w * s), dh = Math.round(h * s);
  const dx = (W - dw) / 2, dy = (H - dh) / 2;
  const u8 = dataURLtoU8(dataURL);
  const enc = new TextEncoder();
  const parts = [], offs = [];
  let off = 0;
  const push = b => { const u = (b instanceof Uint8Array) ? b : enc.encode(b); parts.push(u); const o = off; off += u.length; return o; };
  push('%PDF-1.4\n');
  offs[1] = push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  offs[2] = push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  offs[3] = push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n');
  const content = 'q 1 1 1 rg 0 0 ' + W + ' ' + H + ' re f Q\nq ' + dw + ' 0 0 ' + dh + ' ' + (dx.toFixed(2)) + ' ' + (dy.toFixed(2)) + ' cm /Im1 Do Q\n';
  offs[4] = push('4 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\nendobj\n');
  offs[5] = push('5 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + u8.length + ' >>\nstream\n');
  push(u8);
  push('\nendstream\nendobj\n');
  const xref = off;
  let x = 'xref\n0 6\n0000000000 65535 f\r\n';
  for (let i = 1; i <= 5; i++) x += ('0000000000' + offs[i]).slice(-10) + ' 00000 n\r\n';
  push(x + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  let total = 0; parts.forEach(p => total += p.length);
  const out = new Uint8Array(total); let pos = 0;
  parts.forEach(p => { out.set(p, pos); pos += p.length; });
  return new Blob([out], { type: 'application/pdf' });
}

/* --------------------------------------------------------------------------
   6. clavier, langue, démarrage
   -------------------------------------------------------------------------- */
function bindKeys() {
  /* Échap ferme la fenêtre du moodboard ouverte, sinon l'éditeur — avant les raccourcis du site */
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !document.body.classList.contains('mb-open')) return;
    const open = MODALS.filter(id => byId(id).classList.contains('open'));
    if (open.length) { e.stopPropagation(); closeModal(open[open.length - 1]); return; }
    if (byId('mbEditor').classList.contains('open')) { e.stopPropagation(); closeMoodboardEditor(); }
  }, true);
  /* le site change de langue sans recharger : les fenêtres ouvertes suivent */
  new MutationObserver(() => {
    applyMbLang();
    if (byId('mbBoards').classList.contains('open')) renderBoardsModal();
    if (byId('mbPick').classList.contains('open')) renderPicker(pickCat);
    if (byId('mbExportModal').classList.contains('open')) updateExportPreview();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  window.addEventListener('resize', () => { if (byId('mbEditor').classList.contains('open')) resizeMb(); });
}
let pickCat = 'all';

function init() {
  applyMbLang();
  loadBoards();
  MODALS.forEach(id => $$('[data-close]', byId(id)).forEach(btn => { btn.addEventListener('click', () => closeModal(btn.dataset.close)); }));

  // Moodboards Manager
  byId('createBoardBtn').addEventListener('click', () => {
    const inp = byId('newBoardName');
    const name = inp.value.trim() || `Moodboard ${state.boards.length + 1}`;
    const nb = { id: 'board-' + Date.now(), name, wall: 'plaster', wallColor: '#EDE4D8', items: [] };
    state.boards.push(nb);
    inp.value = '';
    saveBoards();
    renderBoardsModal();
    showToast(L(`Moodboard « ${name} » créé`, `Moodboard “${name}” created`, `Moodboard „${name}“ erstellt`));
  });

  byId('confirmAddMbBtn').addEventListener('click', confirmAdd);

  bindInspector();
  bindWall();

  byId('closeMbEditorBtn').addEventListener('click', closeMoodboardEditor);
  byId('mbResetViewBtn').addEventListener('click', () => { if (MB) { resetMbView(); MB.dirty = true; } });

  byId('mbPickOpenBtn').addEventListener('click', () => {
    renderPicker();
    openModal('mbPick');
  });

  bindExportStudio();

  /* les entrées du site : boutons du panneau détail et lien du menu */
  const save = byId('mbSaveBtn'); if (save) save.addEventListener('click', openAddModal);
  const open = byId('mbOpenBtn'); if (open) open.addEventListener('click', openBoards);
  $$('.m-link[data-act="mood"]').forEach(b => b.addEventListener('click', () => setTimeout(openBoards, 330)));

  bindKeys();

  if (window.__TA) window.__TA.moodboards = {
    state: state, openBoards: openBoards, openMoodboardEditor: openMoodboardEditor, closeModal: closeModal,
    renderPicker: renderPicker, engine: () => MB, exportState: exportState, updateExportPreview: updateExportPreview,
    getExportDims: getExportDims
  };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
