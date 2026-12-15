/* ============================================================================
   TUNISIAN ASSET — TEXTURE LIBRARY · js/app.js
   Page « Texture » d'après la référence « Planetate » (sphère / séparateur /
   panneau détail), habillage suisse Tunisian Asset.

   La bibliothèque vit dans data/ (JSON, modifiable à la main) :
     data/manifest.json      { categories: [ { id, file, name:{fr,en}, … } ] }
     data/<catégorie>.json   { id, name, materials: [ … ] }
       chaque matériau : id, name/description {fr,en}, rating, popularity,
       tiling, provider, provider_url, material (réglages), et maps — l'URL
       de chaque carte PBR (basecolor, normal, roughness, metalness, height,
       opacity, ao, emissive, autres). Seules les cartes dont l'URL existe
       sont lues et chargées.
   La page lit ces fichiers avec fetch() : elle doit être servie par un
   site web (GitHub Pages ou tout hébergement statique), pas ouverte
   directement depuis le disque — voir README.

   Les cartes ne sont pas montrées : elles sont appliquées à la sphère 3D et
   livrées par le bouton Télécharger. On change de texture avec les flèches
   ← → (même catégorie) ou avec la barre de recherche.

   Bibliothèques libres, servies depuis js/vendor/ : three.js r159 (MIT)
   pour la 3D, GSAP 3 pour les interpolations. Aucune requête externe.

   Plan :
     0. outils               5. scène héros (la sphère)
     1. textes FR / EN / DE  6. scène index
     2. couche données JSON  7. animations 2D (CSS / GSAP / WAAPI)
     3. cartes (textures)    8. application
     4. moteur WebGL
   ========================================================================== */
(function () {
'use strict';

/* ─────────────────────────────────────────────────────── 0. outils */
const $  = (s, c) => (c || document).querySelector(s);
const $$ = (s, c) => Array.prototype.slice.call((c || document).querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp  = (a, b, t) => a + (b - a) * t;
const pad2  = n => (n < 10 ? '0' : '') + n;
const esc   = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* Mode « Apaisées » (menu) : versions courtes des animations, boucles décoratives
   à l'arrêt. Par défaut toutes les animations sont jouées quel que soit le
   réglage du système. */
let REDUCED = false;
const FINE    = matchMedia('(pointer: fine)').matches;
const isMobile = () => innerWidth < 1024;
const HAS3D = typeof THREE !== 'undefined';
const DPR  = Math.min(window.devicePixelRatio || 1, 2);

/* Si GSAP manquait, la page doit rester utilisable : on pose les états finaux. */
if (typeof gsap === 'undefined') {
  const put = (t, v) => {
    if (!t) return;
    for (const k in v) {
      if (typeof v[k] === 'function' || k === 'duration' || k === 'delay' || k === 'ease' || k === 'stagger' || k === 'overwrite') continue;
      if (t[k] !== undefined && typeof t[k] === 'object' && t[k] !== null && 'value' in t[k]) t[k].value = v[k];
      else if (t.style && k in t.style) t.style[k] = v[k];
      else t[k] = v[k];
    }
    v.onComplete && v.onComplete();
  };
  const dummy = () => ({ kill(){}, progress(){}, then(f){ f && f(); return this; }, eventCallback(){}, pause(){}, play(){ return this; } });
  const api = { to: (t, v) => (Array.isArray(t) ? t : [t]).forEach(o => put(o, v)) || dummy(), set: (t, v) => (Array.isArray(t) ? t : [t]).forEach(o => put(o, v)) || dummy(),
    fromTo: (t, a, b) => (Array.isArray(t) ? t : [t]).forEach(o => put(o, b)) || dummy(),
    timeline: () => ({ add(){ return this; }, to(){ return this; }, fromTo(){ return this; }, set(){ return this; }, call(f){ f && f(); return this; }, kill(){}, then(f){ f && f(); return this; }, eventCallback(){}, progress(){ return 1; } }),
    ticker: { add(){}, remove(){} }, registerPlugin(){}, killTweensOf(){}, delayedCall(f){ f && f(); } };
  window.gsap = api;
}

/* Erreurs reportées dans la console de contrôle (window.__TA.errors). */
const ERRS = [];
window.addEventListener('error', e => { ERRS.push(String(e.message || e.error || e)); });
window.addEventListener('unhandledrejection', e => { ERRS.push('rejet : ' + String(e.reason && e.reason.message || e.reason)); });

/* ─────────────────────────────────────────────────── 1. textes FR / EN */
const I18N = {
fr: {
  fr_lib:'Bibliothèque de textures', brand_sub:'STUDIO 3D — TUNIS',
  mode_material:'Matériau', mode_maps:'Cartes',
  map_basecolor:'Albedo', map_normal:'Normal', map_roughness:'Rugosité', map_metalness:'Métal', map_height:'Relief', map_opacity:'Opacité', map_ao:'AO (occlusion)', map_emissive:'Émission',
  f_cat:'Catégorie', f_res:'Résolution', f_maps:'Cartes', f_tiling:'Tuilage', f_rating:'Note', f_pop:'Popularité',
  maps_note:'Cartes PBR en 2D — cliquez une carte pour l\'agrandir', rs_note:'Sortie — 512 → 1080 → 2K → 4K → 8K',
  mb_save:'Moodboard +', mb_open:'Moodboards', m_mood:'Moodboards', toast_res:'Résolution — {r}',
  provider:'Fournisseur', provider_open:'Voir la source', list_col_prov:'Source', src_word:'Source',
  download:'Télécharger', dl_done:'Reçu', dl_title:'Télécharger {name} — {mo} Mo',
  search_ph:'Rechercher une texture — bois, marbre, cuir…', res_one:'{n} résultat', res_n:'{n} résultats', res_hint:'↑ ↓ · Entrée',
  no_result:'Aucune texture pour « {q} »',
  p3_kicker:'Liste', p3_t1:'Toutes les', p3_t2:'textures',
  p3_lead:'Chaque texture est une sphère, par catégorie. Choisissez-en une pour l\'afficher en détail.',
  st_tex:'Textures sans couture', st_cat:'Catégories', st_maps:'Cartes PBR par matériau',
  m_detail:'Détail', m_index:'Liste', m_search:'Rechercher', m_lang:'Langue', m_home:'Studio',
  m_anim:'Animations', anim_full:'Complètes', anim_calm:'Apaisées',
  l_index:'Lecture de data/manifest.json', l_file:'Ouverture du fichier', l_maps:'Chargement des textures', l_start:'Prêt', l_err:'Erreur :',
  serve_hint:'file:// — publiez le site (GitHub Pages) ou ouvrez-le via un serveur web (voir README)',
  pop_high:'Élevée', pop_medium:'Moyenne', pop_low:'Faible',
  shapes:['Sphère','Cube','Carreau','Oreiller','Rideau'], hud_on:'WEBGL', hud_off:'STATIQUE',
  src:'SOURCE', src_tail:'fichiers · {e} entrées · {m} cartes',
  menu_src:'LUS — data/manifest.json → <b>{n}</b> fichiers<br><b>{e}</b> entrées · <b>{m}</b> cartes',
  toast_lang:'Langue — Français',
  toast_nomap:'Carte manquante — valeur neutre utilisée', toast_err:'Fichier illisible : {f}',
  toast_map_err:'Carte introuvable ou bloquée (CORS) — voir la console', toast_none:'Aucune 3D — aperçu statique',
  toast_dl:'Téléchargement — {name}', toast_dl_none:'Archive indisponible pour cette entrée',
  toast_empty:'Bibliothèque vide — ajoutez vos textures dans data/ (voir README)',
  dflt_desc:'Matière sans description.',
  empty_1:'Bibliothèque', empty_2:'en préparation', empty_desc:'Les premières textures arrivent bientôt.',
  rk:'Détail matière', tex_unit:'textures',
  toast_keys:'← → textures · ↑ ↓ catégories · / recherche · M menu · L langue · I liste · T tableau · E export · D thème',
  m_list:'Tableau', view_list:'Tableau', list_kicker:'Liste', list_t1:'Toutes les', list_t2:'textures', list_all:'Tout',
  list_count:'{n} entrées', list_s_order:'Ordre', list_s_name:'Nom', list_s_rating:'Note',
  list_col_name:'Texture', list_col_cat:'Catégorie', list_col_maps:'Cartes', list_col_tiling:'Tuilage', list_col_rating:'Note',
  list_lead:'Toutes les textures de la bibliothèque, par catégorie. Cliquez une ligne pour l’ouvrir en détail.', list_empty:'Aucune texture pour l’instant.',
  toast_anim_full:'Animations — complètes', toast_anim_calm:'Animations — apaisées (réduites)',
  view_detail:'Détail', view_index:'Liste', fr_keys:'← → textures · ↑ ↓ catégories · / recherche',
  sx_kicker:'Fiche matière', sx_paper:'Papier', sx_orient:'Orientation', sx_dpi:'Définition',
  sx_port:'Portrait', sx_land:'Paysage', sx_bg:'Fond (PNG)', sx_bgsub:'décocher : PNG transparent',
  sx_note:'Le PDF garde toujours un fond — format d\'impression.',
  sx_note2:'Généré dans le navigateur — aucune requête, rien d\'envoyé.',
  sx_a4mm:'210 × 297 mm', sx_a3mm:'297 × 420 mm',
  toast_theme_dark:'Thème — sombre', toast_theme_light:'Thème — clair',
  toast_sx_dl:'Fiche téléchargée — {f}', toast_sx_busy:'Rendu en cours…',
  sx_t_theme:'Mode sombre / thème clair', sx_t_export:'Export — fiche matière A4 · A3 (PNG · PDF)',
  rt_t:'Lancer de rayons — rendu physique de la matière', rt_t_on:'Lancer de rayons — actif (cliquer pour revenir)', rt_hud:'Lancer de rayons', rt_pass:'passes', rt_done:'terminé', rt_on:'Lancer de rayons — rendu progressif', rt_fail:'Carte illisible : rendu sans texture', rt_nogpu:'GPU indisponible — rendu CPU', rt_samp:'Échantillons'
},
en: {
  fr_lib:'Texture library', brand_sub:'3D STUDIO — TUNIS',
  mode_material:'Material', mode_maps:'Maps',
  map_basecolor:'Albedo', map_normal:'Normal', map_roughness:'Roughness', map_metalness:'Metalness', map_height:'Height', map_opacity:'Opacity', map_ao:'AO (occlusion)', map_emissive:'Emissive',
  f_cat:'Category', f_res:'Resolution', f_maps:'Maps', f_tiling:'Tiling', f_rating:'Rating', f_pop:'Popularity',
  maps_note:'PBR maps in flat 2D — click a map to enlarge', rs_note:'Output — 512 → 1080 → 2K → 4K → 8K',
  mb_save:'Moodboard +', mb_open:'Moodboards', m_mood:'Moodboards', toast_res:'Resolution — {r}',
  provider:'Provider', provider_open:'View Source', list_col_prov:'Source', src_word:'Source',
  download:'Download', dl_done:'Done', dl_title:'Download {name} — {mo} MB',
  search_ph:'Search a texture — wood, marble, leather…', res_one:'{n} result', res_n:'{n} results', res_hint:'↑ ↓ · Enter',
  no_result:'No texture for “{q}”',
  p3_kicker:'List', p3_t1:'All', p3_t2:'textures',
  p3_lead:'Each texture is a sphere, grouped by category. Pick one to view it in detail.',
  st_tex:'Seamless textures', st_cat:'Categories', st_maps:'PBR maps per material',
  m_detail:'Detail', m_index:'List', m_search:'Search', m_lang:'Language', m_home:'Studio',
  m_anim:'Animations', anim_full:'Full', anim_calm:'Calm',
  l_index:'Reading data/manifest.json', l_file:'Opening file', l_maps:'Loading textures', l_start:'Ready', l_err:'Error:',
  serve_hint:'file:// — publish the site (GitHub Pages) or open it through a web server (see README)',
  pop_high:'High', pop_medium:'Medium', pop_low:'Low',
  shapes:['Sphere','Cube','Tile','Pillow','Curtain'], hud_on:'WEBGL', hud_off:'STATIC',
  src:'SOURCE', src_tail:'files · {e} entries · {m} maps',
  menu_src:'READ — data/manifest.json → <b>{n}</b> files<br><b>{e}</b> entries · <b>{m}</b> maps',
  toast_lang:'Language — English',
  toast_nomap:'Map missing — neutral value used', toast_err:'Unreadable file: {f}',
  toast_map_err:'Map not found or blocked (CORS) — see console', toast_none:'No 3D — static preview',
  toast_dl:'Download — {name}', toast_dl_none:'No archive for this entry',
  toast_empty:'Empty library — add your textures in data/ (see README)',
  dflt_desc:'Material without description.',
  empty_1:'Library', empty_2:'coming soon', empty_desc:'The first textures are on their way.',
  rk:'Material detail', tex_unit:'textures',
  toast_keys:'← → textures · ↑ ↓ categories · / search · M menu · L language · I list · T table · E export · D theme',
  m_list:'Table', view_list:'Table', list_kicker:'List', list_t1:'All', list_t2:'textures', list_all:'All',
  list_count:'{n} entries', list_s_order:'Order', list_s_name:'Name', list_s_rating:'Rating',
  list_col_name:'Texture', list_col_cat:'Category', list_col_maps:'Maps', list_col_tiling:'Tiling', list_col_rating:'Rating',
  list_lead:'Every texture in the library, by category. Click a row to open it.', list_empty:'No texture yet.',
  toast_anim_full:'Animations — full', toast_anim_calm:'Animations — calm (reduced)',
  view_detail:'Detail', view_index:'List', fr_keys:'← → textures · ↑ ↓ categories · / search',
  sx_kicker:'Material sheet', sx_paper:'Paper', sx_orient:'Orientation', sx_dpi:'Resolution',
  sx_port:'Portrait', sx_land:'Landscape', sx_bg:'Background (PNG)', sx_bgsub:'unchecked: transparent PNG',
  sx_note:'The PDF always keeps a background — print format.',
  sx_note2:'Rendered in the browser — no request, nothing uploaded.',
  sx_a4mm:'210 × 297 mm', sx_a3mm:'297 × 420 mm',
  toast_theme_dark:'Theme — dark', toast_theme_light:'Theme — light',
  toast_sx_dl:'Sheet downloaded — {f}', toast_sx_busy:'Rendering…',
  sx_t_theme:'Dark mode / light theme', sx_t_export:'Export — material sheet A4 · A3 (PNG · PDF)',
  rt_t:'Ray tracing — physical rendering of the material', rt_t_on:'Ray tracing — on (click to go back)', rt_hud:'Ray tracing', rt_pass:'passes', rt_done:'done', rt_on:'Ray tracing — progressive render', rt_fail:'Map unreadable: rendered without texture', rt_nogpu:'GPU unavailable — CPU rendering', rt_samp:'Samples'
},
de: {
  fr_lib:'Texturbibliothek', brand_sub:'3D-STUDIO — TUNIS',
  mode_material:'Material', mode_maps:'Maps',
  map_basecolor:'Albedo', map_normal:'Normal', map_roughness:'Rauheit', map_metalness:'Metall', map_height:'Höhe', map_opacity:'Opazität', map_ao:'AO (Verdeckung)', map_emissive:'Emission',
  f_cat:'Kategorie', f_res:'Auflösung', f_maps:'Maps', f_tiling:'Kachelung', f_rating:'Bewertung', f_pop:'Beliebtheit',
  maps_note:'PBR-Maps in 2D — klicken Sie eine Map zum Vergrößern', rs_note:'Ausgabe — 512 → 1080 → 2K → 4K → 8K',
  mb_save:'Moodboard +', mb_open:'Moodboards', m_mood:'Moodboards', toast_res:'Auflösung — {r}',
  provider:'Anbieter', provider_open:'Quelle ansehen', list_col_prov:'Quelle', src_word:'Quelle',
  download:'Herunterladen', dl_done:'Fertig', dl_title:'{name} herunterladen — {mo} MB',
  search_ph:'Textur suchen — Holz, Marmor, Leder…', res_one:'{n} Ergebnis', res_n:'{n} Ergebnisse', res_hint:'↑ ↓ · Eingabe',
  no_result:'Keine Textur für „{q}“',
  p3_kicker:'Liste', p3_t1:'Alle', p3_t2:'Texturen',
  p3_lead:'Jede Textur ist eine Kugel, gruppiert nach Kategorie. Wählen Sie eine für die Detailansicht.',
  st_tex:'Nahtlose Texturen', st_cat:'Kategorien', st_maps:'PBR-Maps pro Material',
  m_detail:'Detail', m_index:'Liste', m_search:'Suchen', m_lang:'Sprache', m_home:'Studio',
  m_anim:'Animationen', anim_full:'Voll', anim_calm:'Ruhig',
  l_index:'Lese data/manifest.json', l_file:'Datei wird geöffnet', l_maps:'Texturen werden geladen', l_start:'Bereit', l_err:'Fehler:',
  serve_hint:'file:// — Seite veröffentlichen (GitHub Pages) oder über einen Webserver öffnen (siehe README)',
  pop_high:'Hoch', pop_medium:'Mittel', pop_low:'Niedrig',
  shapes:['Kugel','Würfel','Kachel','Kissen','Vorhang'], hud_on:'WEBGL', hud_off:'STATISCH',
  src:'QUELLE', src_tail:'Dateien · {e} Einträge · {m} Maps',
  menu_src:'GELESEN — data/manifest.json → <b>{n}</b> Dateien<br><b>{e}</b> Einträge · <b>{m}</b> Maps',
  toast_lang:'Sprache — Deutsch',
  toast_nomap:'Map fehlt — neutraler Wert verwendet', toast_err:'Unlesbare Datei: {f}',
  toast_map_err:'Map nicht gefunden oder blockiert (CORS) — siehe Konsole', toast_none:'Keine 3D — statische Vorschau',
  toast_dl:'Download — {name}', toast_dl_none:'Kein Archiv für diesen Eintrag',
  toast_empty:'Leere Bibliothek — fügen Sie Ihre Texturen in data/ hinzu (siehe README)',
  dflt_desc:'Material ohne Beschreibung.',
  empty_1:'Bibliothek', empty_2:'in Vorbereitung', empty_desc:'Die ersten Texturen sind unterwegs.',
  rk:'Materialdetail', tex_unit:'Texturen',
  toast_keys:'← → Texturen · ↑ ↓ Kategorien · / Suche · M Menü · L Sprache · I Liste · T Tabelle · E Export · D Design',
  m_list:'Tabelle', view_list:'Tabelle', list_kicker:'Liste', list_t1:'Alle', list_t2:'Texturen', list_all:'Alle',
  list_count:'{n} Einträge', list_s_order:'Reihenfolge', list_s_name:'Name', list_s_rating:'Bewertung',
  list_col_name:'Textur', list_col_cat:'Kategorie', list_col_maps:'Maps', list_col_tiling:'Kachelung', list_col_rating:'Bewertung',
  list_lead:'Alle Texturen der Bibliothek, nach Kategorie. Klicken Sie auf eine Zeile, um sie zu öffnen.', list_empty:'Noch keine Texturen.',
  toast_anim_full:'Animationen — voll', toast_anim_calm:'Animationen — ruhig (reduziert)',
  view_detail:'Detail', view_index:'Liste', fr_keys:'← → Texturen · ↑ ↓ Kategorien · / Suche',
  sx_kicker:'Materialblatt', sx_paper:'Papier', sx_orient:'Ausrichtung', sx_dpi:'Auflösung',
  sx_port:'Hochformat', sx_land:'Querformat', sx_bg:'Hintergrund (PNG)', sx_bgsub:'abgewählt: transparentes PNG',
  sx_note:'Das PDF behält immer einen Hintergrund — Druckformat.',
  sx_note2:'Im Browser gerendert — keine Anfrage, nichts wird gesendet.',
  sx_a4mm:'210 × 297 mm', sx_a3mm:'297 × 420 mm',
  toast_theme_dark:'Design — dunkel', toast_theme_light:'Design — hell',
  toast_sx_dl:'Blatt heruntergeladen — {f}', toast_sx_busy:'Rendern läuft…',
  sx_t_theme:'Dunkelmodus / helles Design', sx_t_export:'Export — Materialblatt A4 · A3 (PNG · PDF)',
  rt_t:'Raytracing — physikalisches Rendering des Materials', rt_t_on:'Raytracing — aktiv (zum Zurückschalten klicken)', rt_hud:'Raytracing', rt_pass:'Durchläufe', rt_done:'fertig', rt_on:'Raytracing — progressives Rendering', rt_fail:'Karte nicht lesbar: Rendering ohne Textur', rt_nogpu:'GPU nicht verfügbar — CPU-Rendering', rt_samp:'Abtastungen'
}};
let LANG = (function () {
  let s = null; try { s = localStorage.getItem('ta-lang'); } catch (e) { /* stockage refusé */ }
  /* défauts : FR (langue du document) ou EN ; DE disponible au choix — mémorisé */
  return (s === 'en' || s === 'fr' || s === 'de') ? s : (document.documentElement.lang === 'en' ? 'en' : 'fr');
})();
const t = k => (I18N[LANG] && I18N[LANG][k] !== undefined ? I18N[LANG][k] : (I18N.fr[k] !== undefined ? I18N.fr[k] : k));
const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => o && o[k] !== undefined ? o[k] : m);
const tx = o => (o ? (o[LANG] || (LANG === 'de' ? (o.en || o.fr) : (o.fr || o.en)) || '') : '');   /* objet {fr,en} — DE : repli EN (noms anglais des entrées) */
const catName = c => {
  if (LANG === 'fr') return c.fr || c.name_fr || c.id;
  if (LANG === 'de') return c.de || c.name_de || c.en || c.name_en || c.fr || c.id;   /* DE : repli EN puis FR */
  return c.en || c.name_en || c.fr || c.id;
};
const entName = e => {
  if (LANG === 'fr') return e.fr || e.name;
  if (LANG === 'de') return e.de || e.en || e.fr || e.name;
  return e.en || e.name;
};

function applyLang() {
  document.documentElement.lang = LANG;
  $$('[data-i18n]').forEach(el => { el.innerHTML = t(el.getAttribute('data-i18n')); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
  $$('[data-i18n-t]').forEach(el => { el.title = t(el.getAttribute('data-i18n-t')); });
  const lm = $('#langMenu'); if (lm) { lm.dataset.lang = LANG; $$('button', lm).forEach(b => b.classList.toggle('on', b.dataset.lang === LANG)); }
}

/* ─────────────────────────────────────────────────── 2. couche données (JSON) */
/* Le produit final lit sa bibliothèque dans data/ :
     data/manifest.json   { categories: [ { id, file, name:{fr,en}, icon?, image? } ] }
     data/<catégorie>.json  { id, name:{fr,en}, material?, materials: [ … ] }
   Chaque matériau porte TOUTES ses informations : noms et descriptions
   traduits, note, popularité, tuilage, fournisseur + lien, paramètres de
   matière, et l'objet « maps » avec l'URL de chaque carte PBR — basecolor,
   normal, roughness, metalness, height, opacity, ao, emissive, autres.
   Seules les cartes dont l'URL existe sont lues et chargées. */
const CH = ['basecolor', 'normal', 'roughness', 'metalness', 'height'];  /* cartes PBR classiques */
const XCH = ['opacity', 'ao', 'emissive'];                               /* cartes étendues (URL facultative) */
const ALLCH = CH.concat(XCH);
const DATA_DIR = 'data/';
const FILE_PROTO = location.protocol === 'file:';

/* Lit un fichier JSON (le site doit être servi : HTTP/HTTPS, par ex. GitHub Pages). */
function readJSON(path) {
  return fetch(path).then(r => {
    if (!r.ok) throw new Error('HTTP ' + r.status + ' — ' + path);
    return r.json();
  });
}

function slug(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

/* data/manifest.json → catégories exploitables { id, file, fr, en, icon, image } */
function parseIndex(manifest) {
  const out = [];
  (manifest && manifest.categories || []).forEach(c => {
    const id = String(c.id || '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
    if (!id || out.some(x => x.id === id)) return;
    const nm = c.name || {}, label = id.charAt(0).toUpperCase() + id.slice(1);
    out.push({
      id: id,
      file: c.file || (DATA_DIR + id + '.json'),
      fr: nm.fr || label, en: nm.en || nm.fr || label,
      icon: c.icon || '', image: c.image || '',
      desc: c.description || null
    });
  });
  return out;
}

/* Un matériau du JSON devient une entrée exploitable. Toutes les cartes dont
   l'URL existe comptent ; les autres ne sont jamais demandées. */
function buildEntry(cat, m, i) {
  const id = String(m.id != null ? m.id : i + 1).padStart(3, '0');
  const nm = (m.name && typeof m.name === 'object') ? m.name : { fr: String(m.name || id), en: String(m.name || id) };
  const ds = (m.description && typeof m.description === 'object') ? m.description : {};
  const mapsIn = m.maps || {};
  const maps = {}; let present = 0, extra = 0;
  ALLCH.forEach(ch => {
    const u = mapsIn[ch] != null ? mapsIn[ch] : mapsIn[ch + '_url'];
    if (u && typeof u === 'string' && u !== '') {
      maps[ch] = u;
      if (CH.indexOf(ch) >= 0) present++; else extra++;
    }
  });
  let first = null; ALLCH.forEach(ch => { if (!first && maps[ch]) first = maps[ch]; });
  const rating = parseFloat(m.rating);
  return {
    id: id, name: nm.fr || nm.en || id, fr: nm.fr || id, en: nm.en || nm.fr || id,
    cat: cat, index: i, maps: maps, present: present, xcount: extra, url: first,
    tiling: m.tiling || '—',
    rating: clamp(isFinite(rating) ? rating : 0, 0, 5),
    provider: m.provider || '', providerUrl: m.provider_url || m.providerUrl || '',
    pop: String(m.popularity || 'medium').toLowerCase(),
    desc: { fr: ds.fr || '', en: ds.en || ds.fr || '' },
    material: Object.assign({}, m.material || {}, { thumb: mapsIn.thumb || '' })
  };
}

/* Ouvre (et garde) le fichier JSON d'une catégorie : c'est « sélectionner une catégorie ». */
function ensureCategory(c) {
  if (!c) return Promise.resolve(c);
  if (c.loaded) return Promise.resolve(c);
  if (c.loading) return c.loading;
  c.loading = readJSON(c.file || (DATA_DIR + c.id + '.json')).then(json => {
    c.raw = json;
    c.material = (json && json.material) || {};
    c.entries = ((json && json.materials) || []).map((m, i) => buildEntry(c, m, i));
    c.loaded = true; c.error = null;
    return c;
  }).catch(err => {
    c.entries = []; c.loaded = true; c.error = String(err.message || err); c.material = {};
    console.warn('[texture] fichier illisible :', c.file, c.error);
    return c;
  });
  return c.loading;
}

/* Paramètres de matière : entrée > catégorie > défaut. */
function matParams(entry, cat) {
  const pick = (o, k) => {
    if (!o || o[k] === undefined || o[k] === null || String(o[k]).trim() === '') return null;
    const n = parseFloat(o[k]); return isFinite(n) ? n : null;
  };
  const g = (k, d) => { let v = pick(entry && entry.material, k); if (v === null) v = pick(cat && cat.material, k); return v === null ? d : v; };
  return { displacement: clamp(g('displacement', 0.012), 0, 0.05), clearcoat: clamp(g('clearcoat', 0), 0, 1), sheen: clamp(g('sheen', 0), 0, 1), env: clamp(g('env', 1), 0, 3), normal: clamp(g('normal', 1), 0, 3) };
}

/* Chemin de la vignette 192 px d'une entrée ('' si absente). */
const thumbOf = e => { if (!e) return ''; if (e.material && e.material.thumb) return e.material.thumb; return ((e.maps && e.maps.basecolor) || '').replace(/basecolor(\.jpg)$/i, 'thumb$1'); };

/* ─────────────────────────────────────────────────── 3. cartes (textures) */
let ANISO = 8;
const texCache = new Map();          /* url → {t, p} */
const loader = HAS3D ? new THREE.TextureLoader() : null;
if (loader) loader.crossOrigin = FILE_PROTO ? '' : 'anonymous';   /* file:// : pas de requête CORS */

/* Textures neutres (1 × 1) quand une carte manque. */
function solidTex(r, g, b, srgb) {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const x = c.getContext('2d'); x.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')'; x.fillRect(0, 0, 1, 1);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return tx;
}
const BLANK = HAS3D ? {
  basecolor: solidTex(201, 186, 160, true), normal: solidTex(128, 128, 255, false),
  roughness: solidTex(128, 128, 128, false), metalness: solidTex(0, 0, 0, false), height: solidTex(128, 128, 128, false),
  opacity: solidTex(255, 255, 255, false), ao: solidTex(255, 255, 255, false), emissive: solidTex(0, 0, 0, true),
  urls: {}
} : null;

function texOpts(tx, srgb, ch) {
  tx.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = ANISO;
  if (ch === 'ao' && 'channel' in tx) tx.channel = 0;   /* l'AO partage les uv de la carte de base */
  return tx;
}
/* Charge une carte (couleurs en sRGB, données en linéaire) — seulement si l'URL existe. */
let onTexLoad = null;            /* appelé à chaque carte chargée (préchargement) */
function loadTex(url, ch) {
  if (url.indexOf('__blank__') === 0) return Promise.resolve(BLANK[ch]);
  let e = texCache.get(url);
  if (e) return e.p;
  e = { t: null, p: null };
  e.p = new Promise(res => {
    loader.load(url, tx => { e.t = texOpts(tx, ch === 'basecolor' || ch === 'emissive', ch); onTexLoad && onTexLoad(); res(e.t); }, undefined, () => {
      console.warn('[texture] carte introuvable ou bloquée (CORS ?) :', url);
      if (app.entry && app.entry.maps && Object.keys(app.entry.maps).some(k => app.entry.maps[k] === url)) FX.toast(t('toast_map_err'), true);
      onTexLoad && onTexLoad(); res(BLANK[ch]);
    });
  });
  texCache.set(url, e); return e.p;
}

/* Un jeu = toutes les cartes d'une entrée dont l'URL existe. Garde 6 jeux en mémoire (LRU). */
const SET_MAX = 6;
const setCache = new Map();         /* url → {p, set} */
const setOrder = [];
function loadSet(entry) {
  const key = entry.url || entry.id;
  let e = setCache.get(key);
  if (e) { const i = setOrder.indexOf(key); if (i >= 0) { setOrder.splice(i, 1); setOrder.push(key); } return e.p; }
  e = { set: null, p: null };
  e.p = Promise.all(ALLCH.map(ch => loadTex(entry.maps[ch] || ('__blank__' + ch), ch))).then(ts => {
    const set = { urls: {} };
    ALLCH.forEach((ch, i) => { set[ch] = ts[i]; set.urls[ch] = entry.maps[ch] || null; });
    const im = ts[0].image; set.w = (im && im.width) || 1024; set.h = (im && im.height) || 1024;
    e.set = set; return set;
  });
  setCache.set(key, e); setOrder.push(key);
  e.p.then(() => evict(key));
  return e.p;
}
/* Au-delà de SET_MAX jeux, libère les plus anciens — jamais celui affiché. */
function evict() {
  let guard = 0;
  while (setOrder.length > SET_MAX && guard++ < SET_MAX + 2) {
    let idx = -1;
    for (let i = 0; i < setOrder.length; i++) {
      const e = setCache.get(setOrder[i]);
      if (!e || !e.set) continue;                                     /* encore en chargement */
      if (hero && hero.cur && hero.cur.set === e.set) continue;        /* affiché */
      if (hero && hero.pending && hero.pending.set === e.set) continue;
      idx = i; break;
    }
    if (idx < 0) break;
    const k = setOrder.splice(idx, 1)[0], e = setCache.get(k); setCache.delete(k);
    ALLCH.forEach(ch => {
      const tx = e.set[ch]; if (!tx || tx.isCanvasTexture) return;
      const te = texCache.get(e.set.urls[ch]); if (te && te.t === tx) texCache.delete(e.set.urls[ch]);
      tx.dispose();
    });
  }
}
/* Vignette 192 px (canvas) pour les sphères de l'index. */
const smallCache = new Map();
function smallBase(entry) {
  const url = thumbOf(entry); if (!url) return Promise.resolve(BLANK.basecolor);
  let p = smallCache.get(url); if (p) return p;
  p = loadTex(url, 'basecolor').then(tx => {
    const c = document.createElement('canvas'); c.width = c.height = 192;
    c.getContext('2d').drawImage(tx.image, 0, 0, 192, 192);
    const s = new THREE.CanvasTexture(c); s.colorSpace = THREE.SRGBColorSpace; s.anisotropy = 4; return s;
  });
  smallCache.set(url, p); return p;
}
function resLabel(w) { return w >= 1024 ? (Math.round(w / 102.4) / 10) + 'K' : (w ? w + ' px' : '—'); }

/* ─────────────────────────────────────────────────── 4. moteur WebGL */
class Stage {
  constructor(canvas, host, fit) {
    this.cv = canvas; this.ok = false; this.visible = false; this.active = true; this.fit = !!fit; this.w = 0; this.h = 0;
    this.onResize = null; this.onUpdate = null; this.el = host || canvas.parentElement;
    try {
      if (!HAS3D) throw new Error('three.js absent');
      this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      this.r.setPixelRatio(DPR);
      this.r.setClearColor(0x000000, 0);
      this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.06;
      this.r.outputColorSpace = THREE.SRGBColorSpace;
      this.ok = true;
    } catch (e) { canvas.classList.add('dead'); console.warn('[texture] WebGL indisponible :', e.message || e); }
    if (window.ResizeObserver) new ResizeObserver(() => this.resize()).observe(this.el); else addEventListener('resize', () => this.resize());
    /* la vue qui recouvre le panneau est clippée (donc jamais « intersectante »
       pour un observateur) : c'est son drapeau « active » qui décide */
    if (this.fit) this.visible = true;
    else if (window.IntersectionObserver) new IntersectionObserver(es => { this.visible = es[0].isIntersecting; }, { rootMargin: '200px' }).observe(this.el);
    else this.visible = true;
    this.resize();
  }
  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!this.ok || w < 4 || h < 4) return;
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h; this.r.setSize(w, h, false);
    if (this.fit) this.cv.style.height = h + 'px';      /* canvas collé dans une vue qui défile */
    if (this.onResize) this.onResize(w, h);
  }
  tick(now, dt) { if (this.ok && this.visible && this.active && this.w > 3 && this.onUpdate) this.onUpdate(now, dt); }
}
const Engine = {
  stages: [], fps: 60, last: 0, raf: 0,
  add(s) { this.stages.push(s); return s; },
  start() {
    const loop = now => {
      this.raf = requestAnimationFrame(loop);
      /* cadence réelle d'image (non bornée) pour l'affichage FPS ; dt borné pour l'animation */
      const raw = this.last ? (now - this.last) / 1000 : 0;
      const dt = this.last ? clamp(raw, 0, 0.05) : 0.016; this.last = now;
      if (raw > 0.0005) this.fps += (1 / raw - this.fps) * (1 - Math.exp(-raw / 0.5));   /* lissage en temps réel (0,5 s) */
      for (let i = 0; i < this.stages.length; i++) this.stages[i].tick(now / 1000, dt);
    };
    this.raf = requestAnimationFrame(loop);
  }
};

/* ── éclairage « studio » : une pièce sombre, un softbox au-dessus, deux
      bandes latérales et un reflet orange — rendue une fois en PMREM. */
const Env = {
  cache: null,
  room() {                                 /* la pièce : fond sombre, softbox, bandes, liseré, renvoi */
    const sc = new THREE.Scene();
    const room = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: 0x1c1c1c, side: THREE.BackSide }));
    sc.add(room);
    const panel = (col, w, h, pos, look) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col[0], col[1], col[2]), side: THREE.DoubleSide }));
      m.position.set(pos[0], pos[1], pos[2]); m.lookAt(look[0], look[1], look[2]); sc.add(m);
    };
    panel([7.5, 7.5, 7.5], 7, 7, [0, 9.4, 1.5], [0, 0, 0]);          /* softbox zénithal */
    panel([4.2, 3.9, 3.5], 1.6, 9, [9.2, 2, 4], [0, 0, 0]);           /* bande chaude, droite */
    panel([1.5, 1.9, 2.7], 1.4, 9, [-9.2, 3, 2], [0, 0, 0]);          /* bande froide, gauche */
    panel([2.4, 0.7, 0.08], 10, 0.8, [-2, -1.5, -9.3], [0, 0, 0]);    /* liseré orange, derrière */
    panel([1.1, 1.0, 0.9], 12, 12, [0, -9.5, 0], [0, 0, 0]);          /* renvoi du sol */
    return sc;
  },
  bake(r) {                                 /* même décor, cuit pour un moteur de rendu */
    const sc = this.room();
    const pm = new THREE.PMREMGenerator(r);
    const tx = pm.fromScene(sc, 0.035).texture;
    pm.dispose();
    sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return tx;
  },
  studio(r) {
    if (this.cache) return this.cache;
    this.cache = this.bake(r);
    return this.cache;
  }
};

/* Les deux scènes de la page (créées au démarrage). */
let hero = null, indexScene = null;
let hovCell = null;                       /* case de la liste survolée */

/* ── matériaux partagés ─────────────────────────────────────────────── */
/* Bruit multi-octaves périodique : alphaMap de la dissolution. */
let noiseTex = null;
function dissolveNoise() {
  if (noiseTex) return noiseTex;
  const N = 256, d = new Uint8Array(N * N * 4), oct = n => {
    const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = Math.random();
    const o = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x * n / N, fy = y * n / N, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
      o[y * N + x] = lerp(lerp(g[y0 * n + x0], g[y0 * n + x1], tx), lerp(g[y1 * n + x0], g[y1 * n + x1], ty), ty);
    }
    return o;
  };
  const o1 = oct(5), o2 = oct(17), o3 = oct(47);
  for (let i = 0; i < N * N; i++) { const q = Math.round(clamp(0.5 * o1[i] + 0.32 * o2[i] + 0.18 * o3[i], 0, 1) * 255); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q; d[i * 4 + 3] = 255; }
  noiseTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.needsUpdate = true;
  return noiseTex;
}

/* Nuage de points en « pointillé suisse » : sphère de Fibonacci, chaque point
   connaît son uv pour lire la carte de base et prendre la teinte du matériau. */
const PT_VERT = `
attribute vec2 aUv; attribute float aScatter; attribute float aSeed; attribute float aR;
uniform sampler2D uBaseA; uniform sampler2D uBaseB; uniform float uMix;
uniform float uScatter; uniform float uTime; uniform float uJitter; uniform float uSize; uniform float uScale;
uniform vec3 uRipple; uniform float uRippleT;
varying vec3 vColor;
void main(){
  vec3 p = position;
  float s = uScatter;
  vec3 dir = normalize(vec3(sin(aSeed * 61.7), cos(aSeed * 47.3), sin(aSeed * 23.1 + 1.7)));
  p += dir * s * (1.6 + 3.4 * fract(aSeed * 7.31));
  p += s * 0.5 * vec3(sin(uTime * 1.3 + aSeed * 9.0), cos(uTime * 1.1 + aSeed * 5.0), sin(uTime * 0.9 + aSeed * 3.0));
  if (uJitter > 0.5) p += 0.007 * vec3(sin(uTime * 2.4 + aSeed * 40.0), cos(uTime * 2.1 + aSeed * 31.0), sin(uTime * 2.8 + aSeed * 17.0));
  if (uRippleT < 1.0){
    float d = distance(normalize(position), uRipple);
    float ring = 1.0 - smoothstep(0.0, 0.26, abs(d - uRippleT * 3.2));
    p += normalize(position) * ring * 0.17 * (1.0 - uRippleT);
  }
  vec3 base = mix(texture2D(uBaseA, aUv).rgb, texture2D(uBaseB, aUv).rgb, uMix);
  float lum = dot(base, vec3(0.2126, 0.7152, 0.0722));
  vec3 ink = mix(vec3(0.004), vec3(0.36), pow(lum, 0.72));
  vec3 nrm = normalize(normalMatrix * normal);
  float ndl = clamp(dot(nrm, normalize(vec3(0.45, 0.7, 0.75))), 0.0, 1.0);
  vColor = mix(ink, base * (0.42 + 0.62 * ndl), uMix);
  if (uJitter > 0.5) vColor *= 0.78 + 0.22 * sin(uTime * 2.6 + aSeed * 60.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uScale * aR * mix(1.32, 0.6, pow(lum, 0.8)) / -mv.z;
}`;
const PT_FRAG = `
uniform float uAlpha;
varying vec3 vColor;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;
  gl_FragColor = vec4(vColor, uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function fibSphere(n) {
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), sc = new Float32Array(n), sd = new Float32Array(n), rr = new Float32Array(n);
  const GA = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * i + 1) / n, rad = Math.sqrt(Math.max(0, 1 - y * y)), th = GA * i;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    let u = Math.atan2(z, -x) / (2 * Math.PI); if (u < 0) u += 1;      /* convention uv de three.js */
    uv[i * 2] = u; uv[i * 2 + 1] = 1 - Math.acos(clamp(y, -1, 1)) / Math.PI;
    sc[i] = 0; sd[i] = Math.random() * 100; rr[i] = 0.75 + Math.random() * 0.5;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(pos.slice(), 3));
  g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aScatter', new THREE.BufferAttribute(sc, 1));
  g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  g.setAttribute('aR', new THREE.BufferAttribute(rr, 1));
  return g;
}
function stippleMaterial(n) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseA: { value: BLANK.basecolor }, uBaseB: { value: BLANK.basecolor }, uMix: { value: 0 },
      uScatter: { value: 0 }, uAlpha: { value: 0 }, uTime: { value: 0 }, uJitter: { value: 0 },
      uSize: { value: 0.62 / Math.sqrt(n) }, uScale: { value: 1000 },
      uRipple: { value: new THREE.Vector3(0, 1, 0) }, uRippleT: { value: 1 }
    },
    vertexShader: PT_VERT, fragmentShader: PT_FRAG, transparent: true, depthWrite: false
  });
}

/* Poussière : particules qui tournent autour de la matière. */
const DUST_VERT = `
attribute float aSeed;
uniform float uTime; uniform float uSize; uniform float uScale; uniform float uBurst;
varying float vA;
void main(){
  vec3 p = position;
  float a = uTime * (0.06 + 0.05 * fract(aSeed * 3.7)) + aSeed * 6.2831;
  p = vec3(cos(a) * p.x, p.y + sin(uTime * 0.5 + aSeed * 40.0) * 0.12, sin(a) * p.x);
  p += normalize(p) * uBurst * 1.4 * (0.4 + fract(aSeed * 5.3));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uScale * (0.5 + fract(aSeed * 9.1)) / -mv.z;
  vA = 0.25 + 0.75 * (0.5 + 0.5 * sin(uTime * (1.2 + fract(aSeed * 2.3) * 2.0) + aSeed * 50.0));
}`;
const DUST_FRAG = `
uniform float uAlpha; uniform vec3 uColor;
varying float vA;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  if (dot(c, c) > 0.25) discard;
  gl_FragColor = vec4(uColor, uAlpha * vA);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function dustGeometry(n) {
  const pos = new Float32Array(n * 3), sd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = 1.45 + Math.random() * 1.25, th = Math.random() * 6.2831, y = (Math.random() * 2 - 1) * 1.35;
    pos[i * 3] = Math.cos(th) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(th) * r; sd[i] = Math.random() * 100;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  return g;
}
function dustMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSize: { value: 0.0035 }, uScale: { value: 1000 }, uAlpha: { value: 1 }, uBurst: { value: 0 }, uColor: { value: new THREE.Color(0.035, 0.033, 0.03) } },
    vertexShader: DUST_VERT, fragmentShader: DUST_FRAG, transparent: true, depthWrite: false
  });
}

/* ── formes d'aperçu ── */
/* la matière multiplie la texture par la couleur des sommets : blanche partout,
   plus sombre sur les joints et les tranches de la dalle */
function vc(g, col) {
  if (!g.attributes.color) {
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = 1; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  }
  return g;
}
const S = f => () => vc(f());
const SHAPES = [
  S(() => new THREE.SphereGeometry(1, 160, 112)),
  S(() => new THREE.BoxGeometry(1.5, 1.5, 1.5, 40, 40, 40)),
  S(() => new THREE.PlaneGeometry(2.25, 2.25, 80, 80)),
  S(pillowGeo), S(curtainGeo)
];
/* coussin : un bloc pincé aux arêtes, renflé au centre */
function pillowGeo() {
  const g = new THREE.BoxGeometry(1.9, 1.9, 1, 56, 56, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i) / 0.95, ny = p.getY(i) / 0.95, nz = p.getZ(i) / 0.5;
    const puff = Math.pow(1 - Math.pow(Math.abs(nx), 3.2), 0.42) * Math.pow(1 - Math.pow(Math.abs(ny), 3.2), 0.42);
    const k = 1 - 0.07 * (1 - puff);
    p.setX(i, nx * 0.95 * k); p.setY(i, ny * 0.95 * k);
    p.setZ(i, nz * (0.07 + 0.43 * puff));
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}
/* rideau : étoffe plissée, plis qui s'accentuent vers l'ourlet ; la tringle
   est à part (curtainRig) et ne porte pas la texture */
function curtainGeo(w, h) {
  w = w || 1.75; h = h || 2.3;
  const g = new THREE.PlaneGeometry(w, h, 72, 40), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const u = (x + w / 2) / w, v = (h / 2 - y) / h;                 /* v : 0 en haut, 1 en bas */
    const z = Math.sin(u * Math.PI * 10) * (0.055 + 0.06 * v) + Math.cos(u * Math.PI * 5) * 0.018;
    p.setXYZ(i, x * (1 - 0.05 * (1 - v)), y - Math.sin(u * Math.PI * 10) * 0.012 * v, z);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}
function mergeGeos(list) {                  /* fusionne des géométries indexées (position, normale, uv) */
  const pos = [], nor = [], uv = [], idx = []; let base = 0;
  list.forEach(g => {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ix = g.index;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u.getX(i), u.getY(i)); }
    for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + base);
    base += p.count; g.dispose();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/* tringle du rideau : barre, embouts, anneaux — une seule géométrie */
function curtainRig(w, h) {
  w = w || 1.75; h = h || 2.3;
  const list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  const put = (g, x, y, z, rx, ry, rz) => { m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx || 0, ry || 0, rz || 0)), one); g.applyMatrix4(m); list.push(g); };
  put(new THREE.CylinderGeometry(0.028, 0.028, w * 1.16, 16), 0, h / 2 + 0.05, 0, 0, 0, Math.PI / 2);
  [-1, 1].forEach(d => put(new THREE.SphereGeometry(0.05, 16, 12), d * w * 0.58, h / 2 + 0.05, 0));
  for (let k = 0; k < 6; k++) put(new THREE.TorusGeometry(0.04, 0.009, 8, 16), -w * 0.45 + k * w * 0.18, h / 2 + 0.03, 0, 0, Math.PI / 2, 0);
  return mergeGeos(list);
}
/* dalle divisée : cols × rows pièces (2 × 2 carreaux, ou 4 planches) posées
   sur un fond mince ; chaque pièce a ses arêtes chanfreinées à 45°, et la
   texture se prolonge sur le chansfrein puis sur la tranche ; les joints
   (le fond) et les tranches sont assombris par la couleur des sommets */
function slabGeo(cols, rows, W, H, T) {
  W = W || 2.2; H = H || 2.2; T = T || 0.34;
  const gap = (cols === 1 ? 0.026 : 0.042) * W, c = Math.min(0.016 * W, T * 0.3), S7 = Math.SQRT1_2, tb = T * 0.3, zf = T;
  const pw = (W - gap * (cols - 1)) / cols, ph = (H - gap * (rows - 1)) / rows;
  const pos = [], nor = [], uv = [], col = [];
  const F = [1, 1, 1], CH = [.88, .88, .88], TR = [.58, .58, .58], JO = [.3, .3, .3], BD = [.45, .45, .45];
  const C = [[.5, .5], [.5, .5], [.5, .5], [.5, .5]], NT = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const quad = (a, b, d, e, n, us, cl) => {   /* a, b, d, e : dans le sens trigonométrique vu de la face */
    const o = [0, 1, 2, 0, 2, 3];
    for (let i = 0; i < 6; i++) { const p = [a, b, d, e][o[i]], u = us[o[i]]; pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); uv.push(u[0], u[1]); col.push(cl[0], cl[1], cl[2]); }
  };
  /* joint comblé à fleur (pas de fente vu de profil) : son fond porte une normale
     tournée vers l'arrière — ni lumière directe ni reflet du studio : il reste sombre */
  const fill = (x0, x1, y0, y1) => {
    const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const lo = i => [p[i][0], p[i][1], -tb], hi = i => [p[i][0], p[i][1], zf];
    quad(hi(0), hi(1), hi(2), hi(3), [0, 0, -1], C, JO);
    for (let s = 0; s < 4; s++) { const t = (s + 1) % 4, n = NT[s]; quad(lo(s), lo(t), hi(t), hi(s), [n[0], n[1], 0], C, BD); }
  };
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const cx = -W / 2 + pw / 2 + k * (pw + gap), cy = H / 2 - ph / 2 - r * (ph + gap);
    const ox = pw / 2, oy = ph / 2, ix = ox - c, iy = oy - c, zc = T - c;
    const ex = c / (pw - 2 * c), ey = c / (ph - 2 * c);
    const I = [[-ix, -iy], [ix, -iy], [ix, iy], [-ix, iy]].map(p => [p[0] + cx, p[1] + cy, T]);
    const O = [[-ox, -oy], [ox, -oy], [ox, oy], [-ox, oy]].map(p => [p[0] + cx, p[1] + cy]);
    const UI = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const UO = [[-ex, -ey], [1 + ex, -ey], [1 + ex, 1 + ey], [-ex, 1 + ey]];
    quad(I[0], I[1], I[2], I[3], [0, 0, 1], UI, F);                                 /* face */
    for (let s = 0; s < 4; s++) {
      const t = (s + 1) % 4, n = NT[s];
      const Of = [O[s][0], O[s][1], zc], Og = [O[t][0], O[t][1], zc], Ob = [O[s][0], O[s][1], 0], Oh = [O[t][0], O[t][1], 0];
      quad(I[s], Of, Og, I[t], [n[0] * S7, n[1] * S7, S7], [UI[s], UO[s], UO[t], UI[t]], CH);       /* chansfrein */
      quad(Ob, Oh, Og, Of, [n[0], n[1], 0], [[0, .46], [1, .46], [1, .54], [0, .54]], TR);           /* tranche */
    }
    quad([O[3][0], O[3][1], 0], [O[2][0], O[2][1], 0], [O[1][0], O[1][1], 0], [O[0][0], O[0][1], 0], [0, 0, -1], [[0, 1], [1, 1], [1, 0], [0, 0]], F);   /* dos */
  }
  for (let k = 0; k < cols - 1; k++) fill(-W / 2 + (k + 1) * pw + k * gap, -W / 2 + (k + 1) * (pw + gap), -H / 2, H / 2);
  for (let r = 0; r < rows - 1; r++) for (let k = 0; k < cols; k++) {
    const cx = -W / 2 + pw / 2 + k * (pw + gap);
    fill(cx - pw / 2, cx + pw / 2, H / 2 - (r + 1) * (ph + gap), H / 2 - (r + 1) * ph - r * gap);   /* le joint seul, entre deux rangées */
  }
  /* fond du panneau : tranche et dos */
  const bx = W / 2, by = H / 2, B = [[-bx, -by], [bx, -by], [bx, by], [-bx, by]];
  for (let s = 0; s < 4; s++) { const t = (s + 1) % 4, n = NT[s]; quad([B[s][0], B[s][1], -tb], [B[t][0], B[t][1], -tb], [B[t][0], B[t][1], 0], [B[s][0], B[s][1], 0], [n[0], n[1], 0], C, BD); }
  quad([B[3][0], B[3][1], -tb], [B[2][0], B[2][1], -tb], [B[1][0], B[1][1], -tb], [B[0][0], B[0][1], -tb], [0, 0, -1], [[0, 1], [1, 1], [1, 0], [0, 0]], F);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const SHAPE_CUBE = 1, SHAPE_PILLOW = 3, SHAPE_CURTAIN = 4;
/* forme d'aperçu par défaut selon la catégorie */
function catShape(cat) { return cat.id === 'wood' ? SHAPE_CUBE : cat.id === 'fabric' ? SHAPE_PILLOW : 0; }

/* ─────────────────────────────── 5. scène héros (la sphère) */
/* Pose un jeu de 5 cartes sur une matière physique. Toutes les emplacements
   restent occupés (textures neutres au besoin) : aucun recompilage de shader. */
function applyMat(m, set, entry, cat) {
  const P = matParams(entry, cat);
  m.map = set.basecolor; m.normalMap = set.normal; m.roughnessMap = set.roughness;
  m.metalnessMap = set.metalness; m.displacementMap = set.height;
  if (set.ao) { m.aoMap = set.ao; m.aoMapIntensity = 1; }
  if (set.emissive && set.urls.emissive) { m.emissiveMap = set.emissive; m.emissive.setRGB(1, 1, 1); m.emissiveIntensity = 1; }
  m.displacementScale = P.displacement; m.displacementBias = -0.5 * P.displacement;
  m.normalScale.set(P.normal, P.normal);
  m.sheen = Math.max(0.02, P.sheen); m.sheenRoughness = 0.5; m.sheenColor.setRGB(1, 1, 1);
  m.clearcoat = Math.max(0.001, P.clearcoat); m.clearcoatRoughness = 0.12;
  m.envMapIntensity = P.env;
  m.userData.P = P;
  m.needsUpdate = true;
}

class Hero {
  constructor(stage) {
    const r = stage.r; this.stage = stage; this.r = r;
    this.scene = new THREE.Scene(); this.scene.environment = Env.studio(r);
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80); this.cam.position.set(0, 0, 7);
    this.tilt = new THREE.Group(); this.grp = new THREE.Group(); this.tilt.add(this.grp); this.scene.add(this.tilt);
    this.key = new THREE.DirectionalLight(0xffffff, 2.2); this.scene.add(this.key);
    this.rim = new THREE.DirectionalLight(0xdfe9ff, 1.0); this.rim.position.set(-4, 2.5, -3.5); this.scene.add(this.rim);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xb9b4aa, 0.35); this.scene.add(this.hemi);

    /* deux matières superposées : A affiche la texture en cours, B amène la
       suivante — par dissolution (bruit en alphaMap) ou par balayage dans la
       direction de la flèche (← →) */
    const nz = dissolveNoise(); nz.repeat.set(5, 3);
    this.matA = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, alphaMap: nz, vertexColors: true });
    this.matB = new THREE.MeshPhysicalMaterial({ roughness: 1, metalness: 1, alphaMap: nz, vertexColors: true });
    this.uWipeB = { value: 1.1 }; this.uDirB = { value: 0 }; this.uModeB = { value: 0 };
    this.matB.onBeforeCompile = sh => {
      sh.uniforms.uTaWipe = this.uWipeB; sh.uniforms.uTaDir = this.uDirB; sh.uniforms.uTaMode = this.uModeB;
      sh.vertexShader = sh.vertexShader
        .replace(/void\s+main\s*\(\s*\)\s*\{/, 'varying float vTaW;\nvoid main() {')
        .replace('#include <project_vertex>', '#include <project_vertex>\n  vTaW = (mvPosition.x / mvPosition.w) * 0.72 + 0.5;');
      sh.fragmentShader = sh.fragmentShader
        .replace(/void\s+main\s*\(\s*\)\s*\{/, 'uniform float uTaWipe; uniform float uTaDir; uniform float uTaMode; varying float vTaW;\nvoid main() {')
        .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n' +
          '  float taEdge = mix(1.0 - vTaW, vTaW, uTaDir) + (texture2D(alphaMap, vAlphaMapUv).g - 0.5) * 0.2;\n' +
          '  float taWipe = 1.0 - smoothstep(uTaWipe - 0.025, uTaWipe + 0.025, taEdge);\n' +
          '  diffuseColor.a = mix(diffuseColor.a, taWipe, uTaMode);');
    };
    this.matB.customProgramCacheKey = () => 'ta-hero-b';

    this.geo = SHAPES[0]();
    this.meshA = new THREE.Mesh(this.geo, this.matA);
    this.meshB = new THREE.Mesh(this.geo, this.matB); this.meshB.scale.setScalar(1.004); this.meshB.visible = false;
    this.grp.add(this.meshA, this.meshB);
    /* tringle du rideau : métal, sans texture — visible pour la forme « rideau » seulement */
    this.rig = new THREE.Mesh(curtainRig(), new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.34, metalness: 0.82 }));
    this.rig.visible = false; this.grp.add(this.rig);

    /* pointillé */
    const N = this.N = isMobile() ? 9000 : (DPR >= 1.5 ? 22000 : 13000);
    this.ptMat = stippleMaterial(N); this.ptU = this.ptMat.uniforms;
    this.points = new THREE.Points(fibSphere(N), this.ptMat);
    this.points.scale.setScalar(1.003); this.points.visible = false; this.grp.add(this.points);
    /* poussière */
    this.dustMat = dustMaterial(); this.dustU = this.dustMat.uniforms;
    this.dust = new THREE.Points(dustGeometry(isMobile() ? 90 : 180), this.dustMat); this.tilt.add(this.dust);
    this.dustU.uSize.value = 0.0042;

    /* état */
    this.mode = 'material'; this.shape = 0;
    this.autoY = 0.6; this.userY = 0; this.userX = 0; this.userZ = 0; this.velY = 0; this.velX = 0;
    this.kick = 0; this.nudgeRot = 0; this.slide = 0; this.tiltZ = 0;
    this.par = { x: 0, y: 0 }; this.parT = { x: 0, y: 0 };
    this.zoom = 1; this.tZoom = 1; this.dolly = 1; this.introScale = 1; this.sq = 0; this.sheenV = 0;
    this.cur = null; this.pending = null; this.tl = null; this.introTl = null; this._res = null;
    this.dragging = false; this.introDone = false; this.touches = 0; this._hid = false;
    this.baseY = 0.225; this.SIZE = 1.1; this.ns = 1;
    this.keyPhase = 0; this.rimBoost = 0; this.dustSpin = 0; this.dustClock = 0; this.shadowLock = false;
    this.ray = new THREE.Raycaster(); this.ndc = new THREE.Vector2();
    const empty = { material: {} };
    applyMat(this.matA, BLANK, empty, empty); applyMat(this.matB, BLANK, empty, empty);
    this.matA.alphaTest = 1.01; this.matB.alphaTest = 1.01;      /* invisibles jusqu'à l'intro */

    stage.onResize = (w, h) => { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); };
    if (stage.w > 3) stage.onResize(stage.w, stage.h);
    stage.onUpdate = (now, dt) => this.update(now, dt);
    this.bind();
  }
  pxScale() { return this.stage.h * this.r.getPixelRatio() / (2 * Math.tan(this.cam.fov * Math.PI / 360)); }

  update(now, dt) {
    const U = this.ptU;
    if (!this.dragging && !REDUCED && !RT.on) this.autoY += dt * 0.16;
    if (!this.dragging) { this.velY *= 0.93; this.velX *= 0.88; this.userY += this.velY * dt; this.userX += this.velX * dt; }
    this.userX = clamp(this.userX, -1.4, 1.4);
    this.nudgeRot *= 0.97;
    this.par.x = lerp(this.par.x, this.parT.x, 0.07); this.par.y = lerp(this.par.y, this.parT.y, 0.07);
    this.zoom = lerp(this.zoom, this.tZoom, 0.09);
    const bob = REDUCED ? 0 : Math.sin(now * 0.85) * 0.022;
    this.grp.rotation.set(this.userX * 0.9, this.autoY + this.userY + this.kick + this.nudgeRot, this.userZ);
    const sc = this.SIZE * this.introScale, q = this.sq * 0.07;
    this.grp.scale.set(sc * (1 + q), sc * (1 - q * 1.15), sc * (1 + q));
    this.tilt.position.set(this.par.x * 0.07 + this.slide, this.baseY + bob + this.par.y * 0.05, 0);
    this.tilt.rotation.set(this.par.y * 0.09, this.par.x * 0.13, this.tiltZ);
    this.cam.position.z = 7 * this.zoom * this.dolly;
    /* lumières vivantes : la clé orbite, le contre pulse */
    this.key.position.set(Math.cos(now * 0.19 + this.keyPhase) * 4.4 + this.sheenV * 2.8, 3.0 + Math.sin(now * 0.15) * 0.7, 3.8);
    this.rim.intensity = this.rimBoost + 0.85 + 0.35 * Math.sin(now * 0.7);
    this.hemi.intensity = 0.35 + 0.06 * Math.sin(now * 0.5 + 1);
    this.dust.rotation.y = now * 0.05 + this.dustSpin; this.dust.rotation.x = Math.sin(now * 0.1) * 0.1;
    const px = this.pxScale();
    U.uTime.value = now; U.uScale.value = px; U.uJitter.value = this.mode === 'ink' ? 1 : 0;
    this.dustU.uTime.value = now + this.dustClock; this.dustU.uScale.value = px;
    this.dustU.uAlpha.value = REDUCED ? 0.2 : 1;
    this.shadow(now); this.hud();
    this.r.render(this.scene, this.cam);
  }

  /* ombre portée : elle respire avec la sphère et suit la parallaxe */
  shadow(now) {
    const sh = document.getElementById('sshadow'); if (!sh) return;
    if (this.shadowLock) return;                                          /* laissée à une animation ponctuelle */
    const tm = performance.now(); if (tm - (this._sh || 0) < 40) return; this._sh = tm;
    const br = REDUCED ? 1 : 1 + Math.sin(now * 0.85 + 0.6) * 0.035, q = 1 + this.sq * 0.12;
    sh.style.transform = 'translateX(calc(-50% + ' + (this.par.x * 14 + this.slide * 160).toFixed(1) + 'px)) scale(' + (br * q).toFixed(3) + ',' + (br / q).toFixed(3) + ')';
    sh.style.opacity = clamp(1.9 - this.zoom, 0.35, 1).toFixed(3);
  }
  /* HUD : images/s, angle de rotation */
  hud() {
    const tm = performance.now(); if (tm - (this._hd || 0) < 120) return; this._hd = tm;
    const deg = ((this.grp.rotation.y * 180 / Math.PI) % 360 + 360) % 360;
    if (FX.rot) FX.rot.textContent = String(Math.round(deg)).padStart(3, '0') + '°';
    if (FX.fps) FX.fps.textContent = String(Math.round(Engine.fps));
  }

  /* ── interactions ── */
  bind() {
    const hit = document.getElementById('heroHit'), pan = document.getElementById('panelL'); if (!hit) return;
    let px = 0, py = 0, id = null, moved = 0, lastT = 0, pinch = 0;
    hit.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.touches++;
      if (this.touches > 1) { this.dragging = false; return; }
      id = e.pointerId; px = e.clientX; py = e.clientY; moved = 0; lastT = performance.now(); this.velY = 0; this.velX = 0;
      try { hit.setPointerCapture(id); } catch (err) { /* capture refusée : sans conséquence */ }
      this.dragging = true;
    });
    hit.addEventListener('pointermove', e => {
      if (!this.dragging || e.pointerId !== id) return;
      const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      this.userY += dx * 0.0085; this.userX = clamp(this.userX + dy * 0.007, -1.4, 1.4);
      const nt = performance.now(), dts = Math.max(8, nt - lastT) / 1000; lastT = nt;
      this.velY = this.velY * 0.5 + (dx * 0.0085 / dts) * 0.5; this.velX = this.velX * 0.5 + (dy * 0.007 / dts) * 0.5;
    });
    const up = e => {
      this.touches = Math.max(0, this.touches - 1);
      if (e.pointerId !== id) return;
      this.dragging = false; id = null;
      if (moved < 6 && e.type === 'pointerup') { if (this.onTap) this.onTap(e); else this.squash(e); }   /* simple clic */
    };
    hit.addEventListener('pointerup', up); hit.addEventListener('pointercancel', up);
    hit.addEventListener('dblclick', e => { e.preventDefault(); this.reset(); });
    if (FINE && pan) {
      pan.addEventListener('pointermove', e => {
        const b = pan.getBoundingClientRect();
        this.parT.x = ((e.clientX - b.left) / b.width - 0.5) * 2; this.parT.y = -(((e.clientY - b.top) / b.height - 0.5) * 2);
      });
      pan.addEventListener('pointerleave', () => { this.parT.x = 0; this.parT.y = 0; });
    }
    /* molette : zoom avant / arrière (demande du studio — la molette pilote le zoom) ;
       Maj + molette : roulis (rotation « en profondeur », axe face au spectateur) ;
       Ctrl / ⌘ (pincement du trackpad) : zoom, comme la molette.
       Tactile (iPad & tablettes : le défilement à deux doigts émet des événements
       wheel) : on ne capture pas la molette simple — la page doit défiler.
       Seul le pincement explicite (Ctrl / ⌘ ou deux doigts) zoome la sphère. */
    hit.addEventListener('wheel', e => {
      const gest = e.ctrlKey || e.metaKey;                 /* pincement trackpad = wheel + Ctrl */
      if (!FINE && !gest) return;                          /* tactile : laisser défiler la page */
      e.preventDefault();
      if (e.shiftKey && !gest) { this.userZ = clamp(this.userZ - e.deltaY * 0.0042, -2.8, 2.8); return; }
      this.tZoom = clamp(this.tZoom * (1 + Math.sign(e.deltaY) * 0.12), 0.6, 1.55);
    }, { passive: false });
    /* pincement tactile */
    const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    hit.addEventListener('touchstart', e => { if (e.touches.length === 2) { pinch = dist(e); this.dragging = false; } }, { passive: true });
    hit.addEventListener('touchmove', e => { if (e.touches.length === 2 && pinch) { const d = dist(e); this.tZoom = clamp(this.tZoom * (pinch / d), 0.6, 1.55); pinch = d; e.preventDefault(); } }, { passive: false });
  }
  ndcOf(e) {
    const b = this.stage.cv.getBoundingClientRect();
    this.ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  }
  pick(e) {
    this.ndcOf(e); this.ray.setFromCamera(this.ndc, this.cam);
    const h = this.ray.intersectObject(this.meshA, false);
    return h.length ? h[0].point : null;
  }
  pickLocal(e) { const p = this.pick(e); return p ? this.grp.worldToLocal(p.clone()).normalize() : null; }
  squash(e) {                                   /* clic : la sphère s'écrase puis rebondit */
    const d = e ? this.pickLocal(e) : null;
    gsap.fromTo(this, { sq: 1 }, { sq: 0, duration: 0.95, ease: 'elastic.out(1, 0.22)', overwrite: 'auto' });
    if (d) this.ripple(d);
  }
  ripple(dir) {                                 /* onde qui traverse le pointillé */
    const U = this.ptU; U.uRipple.value.copy(dir);
    gsap.killTweensOf(U.uRippleT);
    gsap.fromTo(U.uRippleT, { value: 0 }, { value: 1, duration: 0.95, ease: 'power1.out' });
  }
  reset() {                                     /* double-clic : retour au repos */
    gsap.to(this, { userX: 0, userY: 0, userZ: 0, velX: 0, velY: 0, tZoom: 1, duration: REDUCED ? 0.01 : 0.9, ease: 'power3.inOut', overwrite: 'auto' });
  }
  zoomBy(dir) { this.tZoom = clamp(this.tZoom * (dir > 0 ? 0.84 : 1.19), 0.6, 1.55); }
  nudge(d) { this.nudgeRot += d; }              /* impulsion de rotation (flèche) */
  pulse() {                                     /* retour d'une action : la sphère rebondit, un reflet balaie */
    this.squash(null);
    gsap.fromTo(this, { sheenV: -1.5 }, { sheenV: 1.5, duration: 0.95, ease: 'power2.inOut', overwrite: 'auto', onComplete: () => { this.sheenV = 0; } });
  }

  /* ── modes ── */
  setMode(mode) {
    if (mode === this.mode) return;
    const from = this.mode; this.commit(); this.mode = mode;
    const U = this.ptU;
    if (mode === 'ink') {                       /* la matière se dissout en pointillé */
      if (this.shape !== 0) this.setShape(0, true);
      U.uBaseA.value = this.matA.map; U.uBaseB.value = this.matA.map; U.uMix.value = 0;
      this.points.visible = true;
      gsap.fromTo(U.uAlpha, { value: 0 }, { value: 1, duration: 0.5, ease: 'power1.out', overwrite: 'auto' });
      gsap.to(this.matA, { alphaTest: 1.01, duration: 0.75, ease: 'power2.inOut', delay: 0.1, overwrite: 'auto' });
      gsap.fromTo(U.uScatter, { value: 0.8 }, { value: 0, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    } else if (from === 'ink') {                /* le pointillé redevient matière */
      gsap.fromTo(U.uScatter, { value: 0 }, { value: 1, duration: 0.35, ease: 'power2.in', overwrite: 'auto' });
      gsap.to(U.uAlpha, { value: 0, duration: 0.35, ease: 'power2.in', overwrite: 'auto', onComplete: () => { if (this.mode !== 'ink') { this.points.visible = false; U.uScatter.value = 0; } } });
      gsap.to(this.matA, { alphaTest: 0, duration: 0.8, ease: 'power2.out', delay: 0.25, overwrite: 'auto' });
    }
  }
  setShape(i, instant) {
    if (i === this.shape) return;
    const old = this.shape; this.shape = i;
    $$('g[data-s]').forEach(g => { g.style.opacity = g.dataset.s == i ? '1' : '0'; });
    const btn = document.getElementById('shapeBtn'); if (btn) btn.dataset.s = i;
    this.rig.visible = i === SHAPE_CURTAIN;
    const swap = () => {
      const geo = SHAPES[i](); this.geo.dispose(); this.geo = geo;
      [this.meshA, this.meshB].forEach(m => { m.geometry = geo; });
    };
    [this.matA, this.matB].forEach(m => { m.side = (i === 2 || i === SHAPE_CURTAIN) ? THREE.DoubleSide : THREE.FrontSide; m.needsUpdate = true; });
    if (instant || REDUCED) { swap(); return; }
    gsap.killTweensOf([this, this.tiltZ]);
    gsap.to(this, { tiltZ: (old % 2 ? -1 : 1) * Math.PI / 2, duration: 0.32, ease: 'power2.in', overwrite: 'auto',
      onComplete: () => { swap(); this.tiltZ = -Math.PI / 2; gsap.to(this, { tiltZ: 0, duration: 0.75, ease: 'back.out(1.4)', overwrite: 'auto' }); } });
  }

  /* ── changement de texture ── */
  applyB(set, entry, cat) { applyMat(this.matB, set, entry, cat); }
  /* kind : 'arrow' (flèches ← → : balayage dans le sens de la flèche),
            'quick' (fondu croisé), 'full' (pointillé, dissolution, relief). */
  transition(set, entry, cat, dir, kind) {
    return new Promise(res => {
      this.commit();
      const U = this.ptU; this.pending = { set, entry, cat }; this._res = res;
      this.ns = matParams(entry, cat).normal;
      const done = () => this.commit();
      let tl;
      if (this.mode === 'ink') {               /* le pointillé se disperse, change de teinte, se reforme */
        U.uBaseA.value = this.matA.map; U.uBaseB.value = set.basecolor; U.uMix.value = 0; this.points.visible = true;
        tl = gsap.timeline({ onComplete: done });
        tl.fromTo(this, { kick: -1.0 * dir }, { kick: 0, duration: 1.15, ease: 'power3.out' }, 0)
          .fromTo(U.uScatter, { value: 0 }, { value: 1, duration: 0.42, ease: 'power2.in' }, 0)
          .to(U.uScatter, { value: 0, duration: 0.7, ease: 'power3.out' }, 0.42)
          .to(U.uMix, { value: 1, duration: 0.55, ease: 'power1.inOut' }, 0.12);
      } else if (kind === 'arrow') {            /* la nouvelle matière balaye l'ancienne, côté flèche */
        this.applyB(set, entry, cat);
        this.uDirB.value = dir > 0 ? 0 : 1; this.uModeB.value = 1;
        this.matB.alphaTest = 0.5; this.matB.opacity = 1; this.meshB.visible = true;
        this.points.visible = true;
        tl = gsap.timeline({ onComplete: done });
        tl.fromTo(this.uWipeB, { value: -0.06 }, { value: 1.06, duration: 0.62, ease: 'power3.inOut' }, 0)
          .fromTo(this, { kick: -0.85 * dir, slide: 0.24 * dir }, { kick: 0, slide: 0, duration: 1.05, ease: 'power3.out' }, 0)
          .fromTo(this, { sheenV: -1.4 * dir }, { sheenV: 1.4 * dir, duration: 0.9, ease: 'power2.inOut' }, 0.08)
          .fromTo(U.uScatter, { value: 0 }, { value: 0.5, duration: 0.26, ease: 'power2.out' }, 0)
          .to(U.uScatter, { value: 0, duration: 0.6, ease: 'power3.out' }, 0.26)
          .fromTo(U.uAlpha, { value: 0 }, { value: 0.55, duration: 0.2, ease: 'power1.out' }, 0)
          .to(U.uAlpha, { value: 0, duration: 0.5, ease: 'power2.in' }, 0.3)
          .fromTo(this.r, { toneMappingExposure: 1.06 }, { toneMappingExposure: 1.16, duration: 0.14, ease: 'power2.out' }, 0.3)
          .to(this.r, { toneMappingExposure: 1.06, duration: 0.45, ease: 'power2.in' }, 0.44)
          .fromTo(this.dustU.uBurst, { value: 0 }, { value: 0.55, duration: 0.3, ease: 'power2.out' }, 0)
          .to(this.dustU.uBurst, { value: 0, duration: 0.8, ease: 'power2.inOut' }, 0.3);
      } else if (kind === 'quick' || REDUCED) {  /* parcours rapide : fondu croisé */
        this.applyB(set, entry, cat);
        this.uDirB.value = 1; this.uModeB.value = 1; this.uWipeB.value = 1.1;
        this.matB.transparent = true; this.matB.alphaTest = 0; this.matB.opacity = 0; this.meshB.visible = true;
        tl = gsap.timeline({ onComplete: done });
        tl.fromTo(this, { kick: -0.35 * dir }, { kick: 0, duration: 0.7, ease: 'power3.out' }, 0)
          .fromTo(this.matB, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.inOut' }, 0);
      } else {                                  /* transition complète */
        this.applyB(set, entry, cat);
        this.matB.alphaTest = 1.01; this.matB.opacity = 0; this.matB.displacementScale = 0; this.matB.normalScale.set(0, 0);
        this.meshB.visible = true; this.points.visible = true;
        const P = this.matB.userData.P, ns = this.ns;
        tl = gsap.timeline({ onComplete: done });
        tl.fromTo(this, { kick: -1.0 * dir }, { kick: 0, duration: 1.25, ease: 'power3.out' }, 0)
          .fromTo(U.uScatter, { value: 0 }, { value: 1, duration: 0.42, ease: 'power2.in' }, 0)
          .to(U.uScatter, { value: 0, duration: 0.7, ease: 'power3.out' }, 0.42)
          .to(U.uMix, { value: 1, duration: 0.55, ease: 'power1.inOut' }, 0.1)
          .fromTo(U.uAlpha, { value: 0 }, { value: 0.95, duration: 0.25, ease: 'power1.out' }, 0.04)
          .to(U.uAlpha, { value: 0, duration: 0.45, ease: 'power2.in' }, 0.62)
          .to(this.matB, { alphaTest: 0, duration: 0.6, ease: 'power2.inOut' }, 0.18)
          .to(this.matB, { opacity: 1, duration: 0.5, ease: 'power1.inOut' }, 0.22)
          .to(this.matB, { displacementScale: P.displacement, duration: 1.0, ease: 'elastic.out(1, 0.5)' }, 0.28)
          .to(this.matB.normalScale, { x: ns, y: ns, duration: 0.9, ease: 'elastic.out(1, 0.45)' }, 0.28)
          .fromTo(this, { sheenV: -1.6 * dir }, { sheenV: 1.6 * dir, duration: 1.0, ease: 'power2.inOut' }, 0.1)
          .fromTo(this.r, { toneMappingExposure: 1.06 }, { toneMappingExposure: 1.3, duration: 0.16, ease: 'power2.out' }, 0.2)
          .to(this.r, { toneMappingExposure: 1.06, duration: 0.55, ease: 'power2.in' }, 0.36)
          .fromTo(this.dustU.uBurst, { value: 0 }, { value: 1, duration: 0.35, ease: 'power2.out' }, 0)
          .to(this.dustU.uBurst, { value: 0, duration: 0.95, ease: 'power2.inOut' }, 0.35);
      }
      this.tl = tl;
    });
  }
  /* Termine la transition en cours et fixe l'état final propre au mode. */
  commit() {
    const res = this._res; this._res = null;
    const tl = this.tl; this.tl = null;
    if (tl) { tl.eventCallback('onComplete', null); if (tl.progress() < 1) tl.progress(1); tl.kill(); }
    this.kick = 0; this.sheenV = 0; this.slide = 0; this.r.toneMappingExposure = 1.06; this.dustU.uBurst.value = 0;
    const U = this.ptU;
    if (this.pending) {
      const p = this.pending; this.pending = null; this.cur = p;
      applyMat(this.matA, p.set, p.entry, p.cat);
    }
    this.meshB.visible = false; this.matB.transparent = false; this.matB.opacity = 0; this.matB.alphaTest = 0;
    this.uWipeB.value = 1.1; this.uModeB.value = 0;
    if (this._hid) { this._hid = false; this.meshA.visible = true; }
    U.uMix.value = 0; U.uBaseA.value = this.matA.map; U.uScatter.value = 0; U.uRippleT.value = 1;
    if (this.introTl) { res && res(); return; }         /* l'intro garde la main */
    if (this.mode === 'ink') { this.matA.alphaTest = 1.01; U.uAlpha.value = 1; this.points.visible = true; }
    else { this.matA.alphaTest = 0; U.uAlpha.value = 0; this.points.visible = false; }
    res && res();
  }
  /* Entrée en scène : le pointillé se rassemble, la matière apparaît, caméra avance. */
  intro() {
    if (this.introDone) return; this.introDone = true;
    const U = this.ptU, ink = this.mode === 'ink';
    U.uBaseA.value = this.matA.map; U.uBaseB.value = this.matA.map; U.uMix.value = 0;
    this.points.visible = true; U.uAlpha.value = 0.95; U.uScatter.value = 1;
    this.matA.alphaTest = 1.01; this.introScale = 0.8; this.dolly = 1.45;
    const tl = this.introTl = gsap.timeline({ onComplete: () => { this.introTl = null; if (this.mode !== 'ink') this.points.visible = false; } });
    tl.to(U.uScatter, { value: 0, duration: REDUCED ? 0.01 : 1.5, ease: 'power3.inOut' }, 0.05)
      .to(this, { introScale: 1, duration: 1.3, ease: 'back.out(1.5)' }, 0.1)
      .to(this, { dolly: 1, duration: 1.7, ease: 'power3.out' }, 0)
      .to(this.matA, { alphaTest: ink ? 1.01 : 0, duration: 0.9, ease: 'power2.out' }, REDUCED ? 0 : 1.1)
      .to(U.uAlpha, { value: ink ? 1 : 0, duration: 0.6, ease: 'power2.in' }, REDUCED ? 0 : 1.35);
  }
  /* Pose un jeu sans transition (premier affichage). */
  show(set, entry, cat) { this.commit(); this.pending = { set, entry, cat }; this.commit(); }
  replayIntro() {
    if (!this.cur) return wait(300);
    if (this.introTl) { this.introTl.kill(); this.introTl = null; }
    this.commit(); this.introDone = false; this.matA.alphaTest = 1.01; this.intro();
    return wait(2000);
  }
  /* Rejoue la montée du relief sur la texture en cours. */
  relieve(part) {
    if (!this.cur) return wait(300);
    this.commit(); const p = this.cur;
    this.applyB(p.set, p.entry, p.cat);
    this.matB.alphaTest = 0; this.matB.opacity = 1; this.matB.displacementScale = 0; this.matB.normalScale.set(0, 0); this.meshB.visible = true;
    const P = this.matB.userData.P, ns = this.ns, tl = gsap.timeline({ onComplete: () => this.commit() });
    if (part !== 'normal') tl.to(this.matB, { displacementScale: P.displacement, duration: 1.1, ease: 'elastic.out(1, 0.5)' }, 0.05);
    if (part !== 'height') tl.to(this.matB.normalScale, { x: ns, y: ns, duration: 1.0, ease: 'elastic.out(1, 0.45)' }, 0.05);
    return tl;
  }
  /* Rejoue l'apparition en dissolvant (bruit). */
  dissolveIn() {
    if (!this.cur) return wait(300);
    this.commit(); const p = this.cur;
    this._hid = true; this.meshA.visible = false; this.points.visible = false;
    this.applyB(p.set, p.entry, p.cat); this.matB.alphaTest = 1.01; this.matB.opacity = 1; this.meshB.visible = true;
    return gsap.to(this.matB, { alphaTest: 0, duration: 0.95, ease: 'power2.inOut', onComplete: () => this.commit() });
  }
}

/* ─────────────────────────────── 6. scène index (les sphères) */
const IX_N = 2200;
class Ball {
  constructor(ix, el, metal) {
    this.el = el; this.ix = ix;
    this.grp = new THREE.Group(); ix.scene.add(this.grp);
    this.mat = new THREE.MeshStandardMaterial({ map: BLANK.basecolor, roughness: metal ? 0.36 : 0.8, metalness: metal ? 1 : 0, envMapIntensity: 0.9, alphaMap: dissolveNoise(), alphaTest: 1.01 });
    this.mesh = new THREE.Mesh(ix.sphereGeo, this.mat); this.grp.add(this.mesh);
    this.ptMat = stippleMaterial(IX_N); this.ptU = this.ptMat.uniforms;
    this.pts = new THREE.Points(ix.ptGeo, this.ptMat); this.pts.scale.setScalar(1.012); this.grp.add(this.pts);
    this.pos = new THREE.Vector3(0, -9, 0); this.s = 0; this.rot = Math.random() * 6.28; this.speed = 0.25; this.tgtSpeed = 0.25;
    this.tilt = { x: 0, y: 0 }; this.tiltT = { x: 0, y: 0 }; this.par = 0; this.parT = 0; this.phase = Math.random() * 6.28;
    this.flyz = 0; this.flyT = 0; this.hover = false; this.tex = null; this.w = { x: 0, y: -9, s: 1 };
    this.kind = ''; this.pended = false; this.popped = false; this.bobK = 1; this.clock = 0;
    this.ptU.uJitter.value = 1; this.ptU.uMix.value = 1;      /* pointillé aux couleurs de la texture */
  }
  setTexture(tx) {
    this.tex = tx; this.mat.map = tx; this.mat.needsUpdate = true;
    this.ptU.uBaseA.value = tx; this.ptU.uBaseB.value = tx;
    if (!REDUCED) gsap.fromTo(this.mat.color, { r: 0.15, g: 0.15, b: 0.15 }, { r: 1, g: 1, b: 1, duration: 0.9, ease: 'power2.out', overwrite: 'auto' });   /* la teinte arrive en fondu */
  }
  /* Au repos la sphère montre la matière ; le pointillé sert d'entrée et de survol. */
  materialize(on) {                 /* survol : la sphère s'anime, l'encre perle un instant */
    this.hover = on; this.tgtSpeed = on ? 1.4 : 0.25;
    if (on) this.inkFlash();
  }
  inkFlash() {                      /* le pointillé affleure à la surface, puis s'efface */
    const U = this.ptU, D = REDUCED ? 0.01 : 1;
    gsap.killTweensOf([U.uAlpha, U.uScatter]);
    U.uScatter.value = 0;
    gsap.timeline().fromTo(U.uAlpha, { value: 0 }, { value: 0.85, duration: 0.18 * D, ease: 'power1.out' })
      .to(U.uAlpha, { value: 0, duration: 0.55 * D, ease: 'power2.in' }, 0.24 * D);
  }
  ripple(dir) {                     /* une onde traverse le pointillé */
    const U = this.ptU; U.uRipple.value.copy(dir);
    gsap.killTweensOf([U.uAlpha, U.uRippleT]);
    gsap.fromTo(U.uAlpha, { value: 0.85 }, { value: 0.85, duration: REDUCED ? 0.01 : 1 });
    gsap.fromTo(U.uRippleT, { value: 0 }, { value: 1, duration: 0.95, ease: 'power1.out', onComplete: () => { U.uAlpha.value = 0; } });
  }
  inkIn(delay) {                    /* entrée : le pointillé se rassemble, la matière apparaît dessous */
    const U = this.ptU, D = REDUCED ? 0.01 : 1;
    gsap.killTweensOf([U.uAlpha, U.uScatter, this.mat]);
    this.mat.alphaTest = 1.01; U.uAlpha.value = 0.95; U.uScatter.value = 1;
    gsap.timeline({ delay: delay || 0 })
      .to(U.uScatter, { value: 0, duration: 1.0 * D, ease: 'power3.inOut' }, 0)
      .to(this.mat, { alphaTest: 0, duration: 0.7 * D, ease: 'power2.out' }, 0.55 * D)
      .to(U.uAlpha, { value: 0, duration: 0.45 * D, ease: 'power2.in' }, 0.8 * D);
  }
  tiltTo(x, y) { this.tiltT.x = x; this.tiltT.y = y; }
  fly(on) { this.flyT = on ? 4.6 : 0; }
  pop(delay) {                      /* apparaît par un ressort, en pointillé */
    this.s = 0; this.popped = true; const d = delay || 0;
    gsap.to(this, { s: 1, duration: REDUCED ? 0.01 : 0.9, ease: 'back.out(1.7)', delay: d, overwrite: 'auto' });
    this.inkIn(d + 0.05);
  }
  show(on) { this.grp.visible = on; }
  update(now, dt, ix) {
    this.rot += dt * this.speed; this.speed = lerp(this.speed, this.tgtSpeed, 0.05);
    this.tilt.x = lerp(this.tilt.x, this.tiltT.x, 0.1); this.tilt.y = lerp(this.tilt.y, this.tiltT.y, 0.1);
    this.par = lerp(this.par, this.parT, 0.08); this.parT *= 0.94;
    this.pos.x = lerp(this.pos.x, this.w.x, 0.16); this.pos.y = lerp(this.pos.y, this.w.y, 0.16);
    this.flyz = lerp(this.flyz, this.flyT, 0.09);
    const rad = this.w.s * 0.5 * (1 + this.hover * 0.08) * (1 + this.flyz * 0.42);
    this.grp.position.set(this.pos.x, this.pos.y + Math.sin(now * 1.1 + this.phase) * 0.022 * this.bobK + this.par, this.flyz);
    this.grp.rotation.set(this.tilt.x, this.rot, this.tilt.y);
    this.grp.scale.setScalar(Math.max(0.0001, rad * this.s));
    this.ptU.uTime.value = now + this.clock; this.ptU.uScale.value = ix.pxScale() * Math.max(0.0001, rad * this.s);
  }
}
class IndexScene {
  constructor(stage) {
    const r = stage.r; this.stage = stage; this.r = r;
    this.scene = new THREE.Scene(); this.scene.environment = Env.studio(r);
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80); this.cam.position.set(0, 0, 8);
    this.key = new THREE.DirectionalLight(0xffffff, 2.0); this.key.position.set(3, 4, 5); this.scene.add(this.key);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xb9b4aa, 0.5); this.scene.add(this.hemi);
    this.sphereGeo = new THREE.SphereGeometry(1, 48, 32); this.ptGeo = fibSphere(IX_N);
    this.balls = []; this.dirty = true; this.crect = null;
    stage.onResize = (w, h) => { this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; };   /* sinon les sphères s'étirent */
    if (stage.w > 3) stage.onResize(stage.w, stage.h);
    stage.onUpdate = (now, dt) => this.update(now, dt);
  }
  pxScale() { return this.stage.h * this.r.getPixelRatio() / (2 * Math.tan(this.cam.fov * Math.PI / 360)); }
  add(el, metal) { const b = new Ball(this, el, metal); this.balls.push(b); return b; }
  invalidate() { this.dirty = true; }
  clear() { this.balls.forEach(b => { b.grp.removeFromParent(); b.mat.dispose(); b.ptMat.dispose(); }); this.balls = []; this.dirty = true; }
  popAll(force) { let i = 0; this.balls.forEach(b => { if (force || !b.popped) b.pop(i++ * (force ? 0.025 : 0.035)); }); }
  popPending() { let i = 0; this.balls.forEach(b => { if (!b.popped) b.pop(i++ * 0.05); }); }
  measure() {                       /* place chaque sphère sur son emplacement DOM */
    const cv = this.stage.cv, b = cv.getBoundingClientRect();
    const k = 2 * Math.tan(this.cam.fov * Math.PI / 360) * this.cam.position.z;
    this.balls.forEach(bl => {
      const r = bl.el.getBoundingClientRect();
      bl.w = { x: ((r.left + r.width / 2 - b.left) / b.width - 0.5) * k * (b.width / b.height), y: -((r.top + r.height / 2 - b.top) / b.height - 0.5) * k, s: (r.width / b.height) * k };
    });
    this.dirty = false;
  }
  /* La scène ne tourne que quand l'index est ouvert : on re-mesure à chaque
     image (les cases arrivent en cascade, la vue défile, la fenêtre change). */
  update(now, dt) {
    this.measure();
    for (let i = 0; i < this.balls.length; i++) this.balls[i].update(now, dt, this);
    this.r.render(this.scene, this.cam);
  }
}

/* ─────────────────────── 7. animations 2D (CSS · GSAP · WAAPI) */
const wait = ms => new Promise(r => setTimeout(r, REDUCED ? Math.min(ms, 60) : ms));
const FX = {
  dot: null, ring: null, label: null, rot: null, fps: null, ov: null, magEl: null,
  mx: innerWidth / 2, my: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2,
  init() {
    this.dot = $('#curDot'); this.ring = $('#curRing'); this.label = $('#curLabel');
    this.rot = $('#hudRot'); this.fps = $('#hudFps');
    $$('g[data-s]').forEach(g => { g.style.opacity = g.dataset.s == '0' ? '1' : '0'; });
    /* GSAP prend en main les deux lignes du titre (sinon il lit le translate CSS
       en pixels, et les lignes restent sous leur masque) */
    gsap.set(['#tL1', '#tL2'], { y: 0, yPercent: 112 });
    if (FINE && !REDUCED) {
      /* curseur : point immédiat, anneau en retard, libellé au survol */
      addEventListener('pointermove', e => {
        this.mx = e.clientX; this.my = e.clientY;
        if (this.dot) this.dot.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0) translate(-50%,-50%)';
        const c = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
        const i = !c && e.target && e.target.closest ? e.target.closest('a,button,input,label') : null;
        document.body.classList.toggle('c-hover', !!(c || i));
        if (this.label) this.label.textContent = c ? c.getAttribute('data-cursor') : '';
      }, { passive: true });
      addEventListener('pointerdown', () => document.body.classList.add('c-press'));
      addEventListener('pointerup', () => document.body.classList.remove('c-press'));
      gsap.ticker.add(() => {
        this.rx = lerp(this.rx, this.mx, 0.2); this.ry = lerp(this.ry, this.my, 0.2);
        if (this.ring) this.ring.style.transform = 'translate3d(' + this.rx.toFixed(1) + 'px,' + this.ry.toFixed(1) + 'px,0) translate(-50%,-50%)';
      });
      /* boutons aimantés */
      addEventListener('pointermove', e => {
        const el = e.target && e.target.closest ? e.target.closest('[data-magnet]') : null;
        if (this.magEl && this.magEl !== el) gsap.to(this.magEl, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', overwrite: 'auto' });
        this.magEl = el; if (!el) return;
        const b = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - b.left - b.width / 2) * 0.22, y: (e.clientY - b.top - b.height / 2) * 0.3, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
      }, { passive: true });
    }
  },
  /* préchargement : compteur, barre, statut */
  prog(p, msg) {
    p = clamp(p, 0, 100);
    const b = $('#lbar'), s = $('#lstatus'), o = this._po || (this._po = { v: 0 }), n = $('#lnum');
    if (n) gsap.to(o, { v: p, duration: 0.45, ease: 'power2.out', overwrite: true, onUpdate: () => { n.textContent = pad2(Math.round(o.v)); } });
    if (b) b.style.transform = 'scaleX(' + (p / 100) + ')';
    if (s && msg) s.textContent = msg;
  },
  toast(msg, err) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.toggle('err', !!err); el.classList.add('on');
    clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), 2600);
  },
  /* échange de valeur : l'ancienne remonte, la nouvelle arrive du bas */
  roll(el, text, anim) {
    if (!el) return; text = String(text);
    const box = $('.roll', el); if (!box) return;
    if (anim === false) { box.innerHTML = '<span class="val">' + esc(text) + '</span>'; return; }
    $$('.val', el).forEach(v => { v.classList.remove('inn'); v.classList.add('out'); setTimeout(() => { if (v.parentNode) v.parentNode.removeChild(v); }, 480); });
    const nv = document.createElement('span'); nv.className = 'val inn'; nv.textContent = text;
    box.appendChild(nv);
  },
  /* texte qui se déchiffre caractère par caractère */
  scramble(el, text, dur) {
    if (!el) return; dur = dur || 520; text = String(text);
    if (REDUCED || !text.trim) { el.textContent = text; return; }
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%/<>+=*·'; cancelAnimationFrame(el._sr);
    const start = performance.now(), plain = text.replace(/<[^>]+>/g, '');
    const step = now => {
      const p = clamp((now - start) / dur, 0, 1), n = Math.round(p * plain.length); let out = plain.slice(0, n);
      for (let i = n; i < plain.length; i++) out += plain[i] === ' ' ? ' ' : chars[(Math.random() * chars.length) | 0];
      el.textContent = out;
      if (p < 1) el._sr = requestAnimationFrame(step); else el.innerHTML = text;
    };
    el._sr = requestAnimationFrame(step);
  },
  /* texte tapé au terminal */
  type(el, text, speed) {
    return new Promise(res => {
      if (!el) return res();
      if (REDUCED) { el.textContent = text; return res(); }
      clearInterval(el._tp); el.textContent = ''; let i = 0;
      el._tp = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) { clearInterval(el._tp); res(); } }, speed || 26);
    });
  },
  bignum(n) {                                     /* numéro géant : l'ancien sort par le haut */
    const el = $('#bignumIn'); if (!el || el.textContent === n) return;
    if (REDUCED) { el.textContent = n; return; }
    gsap.to(el, { yPercent: -110, duration: 0.28, ease: 'power2.in', overwrite: true, onComplete: () => {
      el.textContent = n; gsap.fromTo(el, { yPercent: 110 }, { yPercent: 0, duration: 0.65, ease: 'power3.out' });
    } });
  },
  /* chiffre ou mot dans une fenêtre d'une ligne : l'ancien sort par le haut */
  flip(el, text, dOut, dIn) {
    if (!el || el.textContent === text) return;
    if (REDUCED) { el.textContent = text; return; }
    gsap.killTweensOf(el);
    gsap.to(el, { yPercent: -110, duration: dOut || 0.22, ease: 'power2.in', overwrite: true, onComplete: () => {
      el.textContent = text; gsap.fromTo(el, { yPercent: 110 }, { yPercent: 0, duration: dIn || 0.5, ease: 'power3.out' });
    } });
  },
  viewName(txt) { this.flip($('#viewName'), txt, 0.22, 0.5); },
  /* flèches ← → : position dans la catégorie, noms des textures voisines */
  nav(i, n, prev, next, anim) {
    const tot = $('#navTot'); if (tot) tot.textContent = pad2(n);
    if (anim === false) {
      const c = $('#navCur'), p = $('#sPrev .lbl'), x = $('#sNext .lbl');
      if (c) c.textContent = pad2(i + 1); if (p) p.textContent = prev || '—'; if (x) x.textContent = next || '—';
      return;
    }
    this.flip($('#navCur'), pad2(i + 1), 0.24, 0.5);
    this.swapLabel($('#sPrev .lbl'), prev, -1); this.swapLabel($('#sNext .lbl'), next, 1);
  },
  swapLabel(el, text, dir) {                       /* nom voisin : l'un sort, l'autre entre */
    if (!el) return; text = text || '—';
    if (el.textContent === text) return;
    if (!el.animate || REDUCED) { el.textContent = text; return; }
    el.getAnimations().forEach(a => a.cancel());
    el.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(' + (-16 * dir) + 'px)', opacity: 0 }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
      el.textContent = text;
      el.animate([{ transform: 'translateY(' + (16 * dir) + 'px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    };
  },
  provider(e) {                                    /* demo : lien vers le fournisseur de la texture */
    const nm = (e && e.provider) || '', u = (e && e.providerUrl) || '';
    const a = $('#tProv'); if (a) { this.flip(a, nm || '—', 0.22, 0.5); a.href = u || '#'; a.classList.toggle('off', !u); }
    const b = $('#provBtn'); if (b) { b.href = u || '#'; b.classList.toggle('off', !u); }
    const c = $('#provBtn2'); if (c) { c.href = u || '#'; c.classList.toggle('off', !u); }
    const x = $('#prov2Txt'); if (x) x.textContent = nm ? t('src_word') + ' — ' + nm : t('src_word');
  },
  rating(r) {                                      /* cinq barres se remplissent en cascade */
    const bars = $$('#mRating i'), n = Math.round(r);
    bars.forEach((b, i) => b.classList.toggle('on', i < n));
    if (!REDUCED) gsap.fromTo(bars.slice(0, n), { scaleX: 0 }, { scaleX: 1, duration: 0.4, stagger: 0.08, ease: 'power2.out', overwrite: true });
  },
  vind() {                                         /* index orange sous le mode actif */
    const ind = $('#vind'), on = $('.vword.on'); if (!ind || !on) return;
    ind.style.transform = isMobile() ? 'translateX(' + on.offsetLeft + 'px)' : 'translateY(' + on.offsetTop + 'px)';
  },
  hov(sel, ms) {                                   /* rejoue une animation CSS de survol */
    $$(sel).forEach(el => el.classList.add('hov'));
    return wait(ms || 900).then(() => $$(sel).forEach(el => el.classList.remove('hov')));
  },
  count(el, to) {
    if (!el) return; const o = { v: 0 };
    if (REDUCED) { el.textContent = String(to); return; }
    gsap.to(o, { v: to, duration: 1.7, ease: 'power3.out', onUpdate: () => { el.textContent = String(Math.round(o.v)); } });
  },
  title(a, b, anim) {                              /* deux lignes : masque + essuyage du contour */
    const t1 = $('#tL1'), t2 = $('#tL2'); if (!t1 || !t2) return;
    if (!anim || REDUCED) { t1.textContent = a; t2.textContent = b; gsap.set([t1, t2], { y: 0, yPercent: 0, clipPath: 'inset(0 0% 0 0)' }); return; }
    const tl = gsap.timeline();
    tl.to(t1, { yPercent: 112, duration: 0.26, ease: 'power2.in', overwrite: 'auto' })
      .to(t2, { yPercent: 112, duration: 0.26, ease: 'power2.in', overwrite: 'auto' }, 0.05)
      .add(() => { t1.textContent = a; t2.textContent = b; })
      .set(t2, { yPercent: 0, clipPath: 'inset(0 100% 0 0)' })
      .to(t1, { yPercent: 0, duration: 0.85, ease: 'power3.out' }, 0.36)
      .to(t2, { clipPath: 'inset(0 0% 0 0)', duration: 0.95, ease: 'power3.inOut' }, 0.44);
  },
  /* ── volets ── */
  openOv(el, kind) {
    if (!el) return; this.ov = el; el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    document.body.classList.toggle('menu-open', kind === 'menu');
    if (kind === 'menu') {                          /* rideau noir + liens en cascade */
      gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: REDUCED ? 0.01 : 0.9, ease: 'power4.inOut' });
      if (!REDUCED) $$('.m-link', el).forEach((a, i) => gsap.fromTo($('.li', a), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'power3.out', delay: 0.35 + i * 0.07 }));
    } else {
      gsap.fromTo($('.backdrop', el), { opacity: 0 }, { opacity: 1, duration: 0.4 });
      gsap.fromTo($('.sheet', el), { opacity: 0, y: 40, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: REDUCED ? 0.01 : 0.65, ease: 'power3.out' });
    }
  },
  closeOv() {
    const el = this.ov; if (!el) return; this.ov = null;
    const done = () => { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); };
    document.body.classList.remove('menu-open');
    if (el.id === 'menu') gsap.to(el, { clipPath: 'inset(0 0 100% 0)', duration: REDUCED ? 0.01 : 0.6, ease: 'power4.inOut', onComplete: done });
    else { gsap.to($('.sheet', el), { opacity: 0, y: 20, duration: REDUCED ? 0.01 : 0.25, ease: 'power2.in' }); gsap.to($('.backdrop', el), { opacity: 0, duration: 0.3, onComplete: done }); }
  },
  /* entrée en scène de la carte (après le préchargement) */
  intro() {
    if (REDUCED) return;
    gsap.fromTo('#dcard', { y: 70, opacity: 0, scale: 0.985 }, { y: 0, opacity: 1, scale: 1, duration: 1.5, ease: 'power3.out' });
    gsap.fromTo('#sshadow', { opacity: 0 }, { opacity: 1, duration: 1.2, delay: 0.6 });
    this.hairlines(0.45);
    gsap.fromTo(['.brand', '.tools', '.hud', '.navrow'], { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.5, clearProps: 'opacity,transform' });
    gsap.fromTo(['.back', '.vword', '.shape'], { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out', stagger: 0.06, delay: 0.8, clearProps: 'opacity,transform' });
    gsap.fromTo(['.r-top', '.search', '.r-buy'], { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.5, clearProps: 'opacity' });
  },
  /* filets verticaux qui se tracent de haut en bas */
  hairlines(delay) {
    ['.divider', '.panel-r'].forEach((sel, i) => {
      const host = $(sel); if (!host) return;
      const l = document.createElement('i'); l.className = 'vline'; host.appendChild(l);
      gsap.fromTo(l, { scaleY: 0 }, { scaleY: 1, duration: 1.3, ease: 'power3.inOut', delay: (delay || 0) + i * 0.15 });
      setTimeout(() => l.remove(), 2900);
    });
  }
};

/* ═══════════════════════ 7d. lancer de rayons (aperçu) ══════════════════════
   Bouton « lancer de rayons » (barre d'outils). Il trace la forme affichée,
   quelle qu'elle soit (sphère, cube, carreau, coussin, rideau), avec son vrai
   maillage : chaque rayon cherche le triangle touché dans une hiérarchie de
   volumes englobants (BVH). Le point touché lit l'albedo, la normale, la
   rugosité et le métal dans les cartes du jeu affiché ; un sol reçoit l'ombre
   douce et le reflet de la forme ; le décor reflète la softbox.
   Deux moteurs, même algorithme :
     · GPU : shader WebGL2 (accumulation en flottants, une passe par image) ;
     · CPU : JavaScript (rendu par tranches, moins de passes).
   ═══════════════════════════════════════════════════════════════════════════ */
const RT_SIZE = 1.1, RT_CY = 0.225;                       /* échelle et hauteur de la forme (scène WebGL) */
const RT_AREA = [2.2, 3.8, 3.0], RT_AREA_R = 1.1, RT_AREA_E = 3.2;   /* softbox */
const RT_AB = (function () {
  const x = RT_AREA[0], y = RT_AREA[1] - RT_CY, z = RT_AREA[2], l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
})();
const RT_FOV = Math.tan(15 * Math.PI / 180);             /* cadrage identique à la caméra WebGL */
const RT_RIG = [Math.pow(42 / 255, 2.2), Math.pow(38 / 255, 2.2), Math.pow(34 / 255, 2.2)];
const RT_ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const RT_TEX_MAX = 640, RT_TEXW = 2048, RT_LEAF = 4;
const RT_DEF = {                                          /* cartes par défaut (1 × 1) */
  base: [201, 186, 160, 255], nrm: [128, 128, 255, 255], rough: [128, 128, 128, 255], metal: [0, 0, 0, 255]
};
const RT_TEXC = new WeakMap();
const RT_MESH = new Map();
const RT_STK = new Int32Array(64);
const RT_UNI = ['uRes', 'uCamZ', 'uFloorY', 'uBg', 'uFloorAlb', 'uNormalS', 'uEnv', 'uFrame'];
const RT = {
  on: false, eng: 'gpu', glOK: null, glTried: false,
  cv: null, glc: null, cx: null, hud: null, hudTxt: null, btn: null, timer: 0, raf: 0,
  W: 0, H: 0, acc: null, cnt: null, img: null, cur: 0, pass: 0, seed: 1,
  scale: { gpu: 0.8, cpu: 0.4 }, maxN: { gpu: 64, cpu: 24 }, budget: 12,
  maps: null, P: null, R: RT_ID, camZ: 7, bg: [0.8, 0.8, 0.8], bgD: [229, 229, 229],
  floor: [0.5, 0.5, 0.5], floorY: -1.02,
  tris: null, nodes: null, nTri: 0, hT: 0, hU: 0, hV: 0, hTri: -1,
  lo: new Float64Array(3), rw: new Float64Array(3), Lc: new Float64Array(3), Wc: new Float64Array(3),
  sN: new Float64Array(3), sS: new Float64Array(3), sA: new Float64Array(3), sRM: new Float64Array(2),
  gl: null, pT: null, pS: null, uni: null, vao: null, tex: null, accT: null, fbo: null, src: 0, gw: 0, gh: 0
};
const RT_VS = `#version 300 es
void main() {
  float x = float((gl_VertexID << 1) & 2);
  float y = float(gl_VertexID & 2);
  gl_Position = vec4(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);
}`;
const RT_FS_SHOW = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uAccum;
out vec4 fragColor;
void main() {
  vec4 a = texelFetch(uAccum, ivec2(gl_FragCoord.xy), 0);
  vec3 c = a.a > 0.0 ? a.rgb / a.a : vec3(0.0);
  c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
  fragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`;
const RT_FS_TRACE = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D uTri;
uniform sampler2D uNode;
uniform sampler2D uBase;
uniform sampler2D uNrm;
uniform sampler2D uRough;
uniform sampler2D uMetal;
uniform sampler2D uAccum;
uniform vec2 uRes;
uniform float uCamZ;
uniform float uFloorY;
uniform vec3 uBg;
uniform vec3 uFloorAlb;
uniform float uNormalS;
uniform float uEnv;
uniform float uFrame;
out vec4 fragColor;
const float AREA_R = 1.1;
const float AREA_E = 3.2;
const vec3 AREA_C = vec3(2.2, 3.8, 3.0);
const float FOV = 0.2679492;
uint g_s;
uint hash32(uint x) {
  x ^= x >> 16u; x *= 0x7feb352du; x ^= x >> 15u; x *= 0x846ca68bu; x ^= x >> 16u;
  return x;
}
float rnd() {
  g_s = hash32(g_s);
  return float(g_s & 0xffffffu) * (1.0 / 16777216.0);
}
vec4 fetchTri(int i) { return texelFetch(uTri, ivec2(i % 2048, i / 2048), 0); }
vec4 fetchNode(int i) { return texelFetch(uNode, ivec2(i % 2048, i / 2048), 0); }
bool triHit(int t, vec3 o, vec3 d, inout float best, inout int hitTri, inout vec2 hb) {
  int b = t * 8;
  vec3 p0 = fetchTri(b).xyz;
  vec3 e1 = fetchTri(b + 1).xyz - p0;
  vec3 e2 = fetchTri(b + 2).xyz - p0;
  vec3 pv = cross(d, e2);
  float det = dot(e1, pv);
  if (abs(det) < 1e-9) return false;
  float inv = 1.0 / det;
  vec3 tv = o - p0;
  float u = dot(tv, pv) * inv;
  if (u < 0.0 || u > 1.0) return false;
  vec3 qv = cross(tv, e1);
  float v = dot(d, qv) * inv;
  if (v < 0.0 || u + v > 1.0) return false;
  float tt = dot(e2, qv) * inv;
  if (tt > 1e-4 && tt < best) { best = tt; hitTri = t; hb = vec2(u, v); return true; }
  return false;
}
bool bvh(vec3 o, vec3 d, float tmax, bool anyHit, out float tBest, out int hitTri, out vec2 hb) {
  vec3 dd = mix(d, vec3(1e-9), lessThan(abs(d), vec3(1e-9)));
  vec3 inv = 1.0 / dd;
  int stk[32];
  int sp = 0;
  stk[sp] = 0; sp++;
  tBest = tmax; hitTri = -1; hb = vec2(0.0);
  while (sp > 0) {
    sp--;
    int ni = stk[sp];
    vec4 A = fetchNode(ni * 2);
    vec4 B = fetchNode(ni * 2 + 1);
    vec3 t0 = (A.xyz - o) * inv;
    vec3 t1 = (B.xyz - o) * inv;
    vec3 tn = min(t0, t1), tf = max(t0, t1);
    float tNear = max(max(tn.x, tn.y), max(tn.z, 0.0));
    float tFar = min(min(tf.x, tf.y), min(tf.z, tBest));
    if (tNear > tFar) continue;
    int cnt = int(B.w);
    int off = int(A.w);
    if (cnt > 0) {
      for (int k = 0; k < cnt; k++) {
        if (triHit(off + k, o, d, tBest, hitTri, hb) && anyHit) return true;
      }
    } else {
      stk[sp] = off; sp++;
      stk[sp] = ni + 1; sp++;
    }
  }
  return hitTri >= 0;
}
vec4 sampleMap(sampler2D m, vec2 uv) {
  ivec2 sz = textureSize(m, 0);
  float fx = fract(uv.x), fy = fract(uv.y);
  int x = clamp(int(fx * float(sz.x)), 0, sz.x - 1);
  int y = clamp(int((1.0 - fy) * float(sz.y)), 0, sz.y - 1);
  return texelFetch(m, ivec2(x, y), 0);
}
vec3 perp(vec3 n) {
  return abs(n.y) < 0.9 ? normalize(cross(n, vec3(0.0, 1.0, 0.0))) : normalize(cross(n, vec3(1.0, 0.0, 0.0)));
}
vec3 env(vec3 d) {
  float v = 0.10 + 0.20 * clamp((d.y + 0.25) / 1.2, 0.0, 1.0);
  float s = dot(d, normalize(vec3(2.2, 3.575, 3.0)));
  if (s > 0.9) v += 2.8 * min(1.0, (s - 0.9) / 0.07);
  return vec3(v);
}
vec3 shadeDirect(vec3 p, vec3 n, vec3 d, vec3 alb, float rough, float metal, out vec3 rw) {
  float ra = rnd(), rb = rnd();
  float rr = AREA_R * sqrt(ra), th = 6.2831853 * rb;
  vec3 L = vec3(AREA_C.x + rr * cos(th), AREA_C.y, AREA_C.z + rr * sin(th)) - p;
  float dist = length(L);
  L /= dist;
  float lit = max(dot(n, L), 0.0);
  float vis = 1.0;
  if (lit > 0.0) {
    float tb; int ht; vec2 hb;
    if (bvh(p + n * 1e-3, L, dist, true, tb, ht, hb)) vis = 0.0;
  }
  vec3 V = -d;
  vec3 H = normalize(L + V);
  float ndh = max(max(dot(n, H), 0.0), 1e-5);
  float ndv = max(dot(n, V), 0.0);
  float k = max(0.05, rough);
  float sh = min(700.0, 2.0 / (k * k) - 2.0);
  float E = AREA_E * lit * vis;
  float spec = E * pow(ndh, sh) * (sh + 8.0) / 25.13;
  float dif = E * 0.32 + 0.10;
  vec3 f0 = mix(vec3(0.04), alb, metal);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - ndv, 5.0);
  rw = F * (pow(1.0 - rough, 1.5) * uEnv);
  return alb * (1.0 - metal) * dif + (vec3(0.09) * (1.0 - metal) + alb * metal) * spec;
}
vec3 tracePath(vec3 o, vec3 d) {
  vec3 L = vec3(0.0);
  vec3 W = vec3(1.0);
  for (int b = 0; b < 3; b++) {
    float tb = 1e30; int ht = -1; vec2 hb = vec2(0.0);
    bool hitM = bvh(o, d, 1e30, false, tb, ht, hb);
    float tf = -1.0;
    if (d.y < -1e-6) { float tt = (uFloorY - o.y) / d.y; if (tt > 1e-4) tf = tt; }
    if (hitM && (tf < 0.0 || tb < tf)) {
      vec3 P = o + d * tb;
      int base = ht * 8;
      vec4 q0 = fetchTri(base), q1 = fetchTri(base + 1), q2 = fetchTri(base + 2);
      vec4 n0 = fetchTri(base + 3), n1 = fetchTri(base + 4), n2 = fetchTri(base + 5);
      vec4 uA = fetchTri(base + 6), uB = fetchTri(base + 7);
      float w0 = 1.0 - hb.x - hb.y;
      vec3 N = normalize(n0.xyz * w0 + n1.xyz * hb.x + n2.xyz * hb.y);
      if (dot(N, d) > 0.0) N = -N;
      vec2 uv = uA.xy * w0 + uA.zw * hb.x + uB.xy * hb.y;
      vec3 S = N;
      vec3 alb; float rough; float metal;
      if (q0.w > 0.5) {
        alb = pow(vec3(42.0, 38.0, 34.0) / 255.0, vec3(2.2));
        rough = 0.34; metal = 0.82;
      } else {
        alb = pow(sampleMap(uBase, uv).rgb, vec3(2.2));
        rough = clamp(sampleMap(uRough, uv).r, 0.04, 1.0);
        metal = sampleMap(uMetal, uv).r;
        vec3 e1 = q1.xyz - q0.xyz, e2 = q2.xyz - q0.xyz;
        vec2 du1 = uA.zw - uA.xy, du2 = uB.xy - uA.xy;
        float det = du1.x * du2.y - du2.x * du1.y;
        vec3 T = abs(det) > 1e-12 ? (e1 * du2.y - e2 * du1.y) / det : perp(N);
        T = T - N * dot(N, T);
        float tl = length(T);
        T = tl > 1e-8 ? T / tl : perp(N);
        vec3 B = cross(N, T);
        vec3 nm = sampleMap(uNrm, uv).rgb * 2.0 - 1.0;
        S = normalize(N + T * (nm.r * uNormalS) + B * (nm.g * uNormalS));
      }
      vec3 rw;
      vec3 Lo = shadeDirect(P, S, d, alb, rough, metal, rw);
      L += W * Lo;
      W *= rw;
      o = P + N * 1e-3;
      d = reflect(d, S);
    } else if (tf > 0.0) {
      vec3 P = o + d * tf;
      vec3 rw;
      vec3 Lo = shadeDirect(vec3(P.x, uFloorY, P.z), vec3(0.0, 1.0, 0.0), d, uFloorAlb, 0.8, 0.0, rw);
      float f = clamp((tf - 4.5) / 9.5, 0.0, 1.0);
      f = f * f * (3.0 - 2.0 * f);
      L += W * mix(Lo, uBg, f);
      W *= (1.0 - f) * rw;
      o = vec3(P.x, uFloorY + 1e-3, P.z);
      d = reflect(d, vec3(0.0, 1.0, 0.0));
    } else {
      L += W * (b == 0 ? uBg : env(d));
      return L;
    }
  }
  L += W * env(d);
  return L;
}
void main() {
  g_s = hash32(uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(uFrame) * 26699u) | 1u;
  float jx = rnd(), jy = rnd();
  vec2 pix = gl_FragCoord.xy + vec2(jx, jy);
  vec2 ndc = pix / uRes * 2.0 - 1.0;
  vec3 d = normalize(vec3(ndc.x * (uRes.x / uRes.y) * FOV, ndc.y * FOV, -1.0));
  vec3 col = tracePath(vec3(0.0, 0.0, uCamZ), d);
  vec4 prev = texelFetch(uAccum, ivec2(gl_FragCoord.xy), 0);
  fragColor = prev + vec4(col, 1.0);
}`;

/* ── cartes : lues une fois par jeu, texel le plus proche (comme le GPU) ── */
function rtTexData(tex) {
  if (!tex || !tex.image) return null;
  if (RT_TEXC.has(tex)) return RT_TEXC.get(tex);
  const im = tex.image, sw = im.naturalWidth || im.width || 1, sh = im.naturalHeight || im.height || 1;
  const k = Math.min(1, RT_TEX_MAX / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * k)), h = Math.max(1, Math.round(sh * k));
  let out = null;
  try {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, w, h);
    out = { w: w, h: h, d: x.getImageData(0, 0, w, h).data };
  } catch (err) { console.warn('[texture] lancer de rayons : carte illisible', err.message || err); }
  RT_TEXC.set(tex, out);
  return out;
}
function rtMapOr(tex, key) {
  return rtTexData(tex) || { w: 1, h: 1, d: new Uint8ClampedArray(RT_DEF[key]) };
}
function rtMapAt(m, u, v, c) {
  const f = u - Math.floor(u), g = v - Math.floor(v);
  let x = Math.floor(f * m.w), y = Math.floor((1 - g) * m.h);
  if (x < 0) x = 0; else if (x >= m.w) x = m.w - 1;
  if (y < 0) y = 0; else if (y >= m.h) y = m.h - 1;
  return m.d[(y * m.w + x) * 4 + c] / 255;
}
function rtPanelRGB() {                                   /* fond réel du panneau (suit le thème) */
  for (let el = $('#panelL'); el; el = el.parentElement) {
    const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/.exec(getComputedStyle(el).backgroundColor || '');
    if (m && (m[4] === undefined || +m[4] > 0.5)) return [+m[1], +m[2], +m[3]];
  }
  return [229, 229, 229];
}

/* ── tonemapping : ACES (approché), table pour l'écriture CPU ── */
function rtAces(x) { return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); }
function rtInv(target) {                                  /* entrée linéaire qui donne la couleur d'écran voulue */
  const y = Math.pow(Math.min(1, Math.max(0, target)), 2.2);
  let lo = 0, hi = 12;
  for (let k = 0; k < 48; k++) { const m = (lo + hi) / 2; if (rtAces(m) < y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
const RT_LUT = (function () {
  const L = new Uint8ClampedArray(4096);
  for (let i = 0; i < 4096; i++) L[i] = Math.pow(Math.min(1, rtAces(Math.pow(i / 512, 2))), 1 / 2.2) * 255;
  return L;
})();
function rtTone(v) {
  const s = v > 0 ? Math.sqrt(v) * 512 : 0;
  return RT_LUT[s < 4095 ? (s | 0) : 4095];
}

/* ── maillage : triangles de la forme affichée, dans l'espace de l'objet ── */
function rtObjMesh(si) {
  if (RT_MESH.has(si)) return RT_MESH.get(si);
  const parts = [SHAPES[si]()];
  if (si === SHAPE_CURTAIN) parts.push(curtainRig());     /* tringle métal du rideau */
  const P = [], N = [], U = [], M = [];
  parts.forEach((g, gi) => {
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const idx = g.index ? g.index.array : null;
    const n = idx ? idx.length : pos.count;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) {
        const vi = idx ? idx[i + k] : i + k;
        P.push(pos.getX(vi), pos.getY(vi), pos.getZ(vi));
        N.push(nor.getX(vi), nor.getY(vi), nor.getZ(vi));
        U.push(uv.getX(vi), uv.getY(vi));
      }
      M.push(gi === 1 ? 1 : 0);
    }
  });
  const mesh = { P: Float32Array.from(P), N: Float32Array.from(N), U: Float32Array.from(U), M: Uint8Array.from(M), n: M.length };
  RT_MESH.set(si, mesh);
  return mesh;
}
/* Triangles dans le monde (rotation de l'aperçu, échelle, hauteur), puis BVH.
   Format : 8 texels RGBA par triangle — p0, p1, p2 (w de p0 = matière),
   n0, n1, n2, uv0+uv1, uv2 — identique pour le CPU et le GPU. */
function rtBuildScene(si) {
  const mh = rtObjMesh(si), E = RT.R, n = mh.n;
  const T = new Float32Array(n * 32);
  let minY = Infinity;
  for (let t = 0; t < n; t++) {
    const b = t * 32;
    for (let k = 0; k < 3; k++) {
      const vi = t * 3 + k, o = b + k * 4;
      const x = mh.P[vi * 3] * RT_SIZE, y = mh.P[vi * 3 + 1] * RT_SIZE, z = mh.P[vi * 3 + 2] * RT_SIZE;
      const wx = E[0] * x + E[4] * y + E[8] * z, wy = E[1] * x + E[5] * y + E[9] * z + RT_CY, wz = E[2] * x + E[6] * y + E[10] * z;
      T[o] = wx; T[o + 1] = wy; T[o + 2] = wz;
      if (wy < minY) minY = wy;
      const nx = mh.N[vi * 3], ny = mh.N[vi * 3 + 1], nz = mh.N[vi * 3 + 2];
      const no = b + (3 + k) * 4;
      T[no] = E[0] * nx + E[4] * ny + E[8] * nz;
      T[no + 1] = E[1] * nx + E[5] * ny + E[9] * nz;
      T[no + 2] = E[2] * nx + E[6] * ny + E[10] * nz;
      const uo = k === 0 ? b + 24 : k === 1 ? b + 26 : b + 28;
      T[uo] = mh.U[vi * 2]; T[uo + 1] = mh.U[vi * 2 + 1];
    }
    T[b + 3] = mh.M[t];
  }
  const bvh = rtBuildBVH(T, n);
  RT.tris = bvh.tris; RT.nodes = bvh.nodes; RT.nTri = n;
  RT.floorY = minY - 0.14;
}
function rtBuildBVH(T, n) {
  const cen = new Float64Array(n * 3), bmn = new Float64Array(n * 3), bmx = new Float64Array(n * 3);
  for (let t = 0; t < n; t++) {
    const b = t * 32;
    for (let a = 0; a < 3; a++) {
      const v0 = T[b + a], v1 = T[b + 4 + a], v2 = T[b + 8 + a];
      bmn[t * 3 + a] = Math.min(v0, v1, v2); bmx[t * 3 + a] = Math.max(v0, v1, v2);
      cen[t * 3 + a] = (v0 + v1 + v2) / 3;
    }
  }
  const ord = new Uint32Array(n);
  for (let i = 0; i < n; i++) ord[i] = i;
  const maxN = Math.max(1, 2 * n);
  const box = new Float64Array(maxN * 6), off = new Int32Array(maxN), cnt = new Int32Array(maxN);
  let nc = 0;
  const build = (s, e) => {
    const id = nc++;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    let c0x = Infinity, c0y = Infinity, c0z = Infinity, c1x = -Infinity, c1y = -Infinity, c1z = -Infinity;
    for (let i = s; i < e; i++) {
      const t = ord[i];
      x0 = Math.min(x0, bmn[t * 3]); y0 = Math.min(y0, bmn[t * 3 + 1]); z0 = Math.min(z0, bmn[t * 3 + 2]);
      x1 = Math.max(x1, bmx[t * 3]); y1 = Math.max(y1, bmx[t * 3 + 1]); z1 = Math.max(z1, bmx[t * 3 + 2]);
      c0x = Math.min(c0x, cen[t * 3]); c0y = Math.min(c0y, cen[t * 3 + 1]); c0z = Math.min(c0z, cen[t * 3 + 2]);
      c1x = Math.max(c1x, cen[t * 3]); c1y = Math.max(c1y, cen[t * 3 + 1]); c1z = Math.max(c1z, cen[t * 3 + 2]);
    }
    const bo = id * 6;
    box[bo] = x0; box[bo + 1] = y0; box[bo + 2] = z0; box[bo + 3] = x1; box[bo + 4] = y1; box[bo + 5] = z1;
    const c = e - s;
    if (c <= RT_LEAF) { off[id] = s; cnt[id] = c; return id; }
    const ex = c1x - c0x, ey = c1y - c0y, ez = c1z - c0z;
    const ax = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2;
    ord.subarray(s, e).sort((a, b) => cen[a * 3 + ax] - cen[b * 3 + ax]);
    const mid = s + (c >> 1);
    build(s, mid);                                        /* enfant gauche = id + 1 */
    off[id] = build(mid, e);                              /* enfant droit */
    cnt[id] = 0;
    return id;
  };
  build(0, n);
  const nodes = new Float32Array(nc * 8);
  for (let i = 0; i < nc; i++) {
    const o = i * 8, bo = i * 6;
    nodes[o] = box[bo]; nodes[o + 1] = box[bo + 1]; nodes[o + 2] = box[bo + 2]; nodes[o + 3] = off[i];
    nodes[o + 4] = box[bo + 3]; nodes[o + 5] = box[bo + 4]; nodes[o + 6] = box[bo + 5]; nodes[o + 7] = cnt[i];
  }
  const tris = new Float32Array(n * 32);
  for (let i = 0; i < n; i++) tris.set(T.subarray(ord[i] * 32, ord[i] * 32 + 32), i * 32);
  return { tris: tris, nodes: nodes };
}

/* ── intersections (CPU) : même logique que le shader ── */
function rtTriT(t, ox, oy, oz, dx, dy, dz, best) {
  const T = RT.tris, b = t * 32;
  const p0x = T[b], p0y = T[b + 1], p0z = T[b + 2];
  const e1x = T[b + 4] - p0x, e1y = T[b + 5] - p0y, e1z = T[b + 6] - p0z;
  const e2x = T[b + 8] - p0x, e2y = T[b + 9] - p0y, e2z = T[b + 10] - p0z;
  const pvx = dy * e2z - dz * e2y, pvy = dz * e2x - dx * e2z, pvz = dx * e2y - dy * e2x;
  const det = e1x * pvx + e1y * pvy + e1z * pvz;
  if (Math.abs(det) < 1e-9) return -1;
  const inv = 1 / det;
  const tx = ox - p0x, ty = oy - p0y, tz = oz - p0z;
  const u = (tx * pvx + ty * pvy + tz * pvz) * inv;
  if (u < 0 || u > 1) return -1;
  const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
  const v = (dx * qx + dy * qy + dz * qz) * inv;
  if (v < 0 || u + v > 1) return -1;
  const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
  if (tt > 1e-4 && tt < best) { RT.hU = u; RT.hV = v; return tt; }
  return -1;
}
function rtHit(ox, oy, oz, dx, dy, dz, tmax, anyHit) {
  const N = RT.nodes, stk = RT_STK;
  const ddx = Math.abs(dx) < 1e-9 ? 1e-9 : dx, ddy = Math.abs(dy) < 1e-9 ? 1e-9 : dy, ddz = Math.abs(dz) < 1e-9 ? 1e-9 : dz;
  const ix = 1 / ddx, iy = 1 / ddy, iz = 1 / ddz;
  let best = tmax, hit = false, sp = 0;
  stk[sp++] = 0;
  while (sp > 0) {
    const ni = stk[--sp], nb = ni * 8;
    const ax = (N[nb] - ox) * ix, ay = (N[nb + 1] - oy) * iy, az = (N[nb + 2] - oz) * iz;
    const bx = (N[nb + 4] - ox) * ix, by = (N[nb + 5] - oy) * iy, bz = (N[nb + 6] - oz) * iz;
    const tNear = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz), 0);
    const tFar = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz), best);
    if (tNear > tFar) continue;
    const cnt = N[nb + 7], off = N[nb + 3];
    if (cnt > 0) {
      for (let k = 0; k < cnt; k++) {
        const t = rtTriT(off + k, ox, oy, oz, dx, dy, dz, best);
        if (t > 0) { best = t; hit = true; RT.hTri = off + k; RT.hT = t; if (anyHit) return true; }
      }
    } else { stk[sp++] = off; stk[sp++] = ni + 1; }
  }
  return hit;
}

/* ── éclairage et surface (même algorithme que le shader) ── */
function rtEnv(dx, dy, dz) {
  let v = 0.10 + 0.20 * Math.min(1, Math.max(0, (dy + 0.25) / 1.2));
  const s = dx * RT_AB[0] + dy * RT_AB[1] + dz * RT_AB[2];
  if (s > 0.9) v += 2.8 * Math.min(1, (s - 0.9) / 0.07);
  return v;
}
function rtDirect(px, py, pz, nx, ny, nz, dx, dy, dz, ar, ag, ab, rough, metal) {
  const a = Math.random(), b = Math.random();
  const rr = RT_AREA_R * Math.sqrt(a), th = 6.2831853 * b;
  let lx = RT_AREA[0] + rr * Math.cos(th) - px, ly = RT_AREA[1] - py, lz = RT_AREA[2] + rr * Math.sin(th) - pz;
  const dist = Math.sqrt(lx * lx + ly * ly + lz * lz);
  lx /= dist; ly /= dist; lz /= dist;
  const lit = Math.max(nx * lx + ny * ly + nz * lz, 0);
  let vis = 1;
  if (lit > 0 && rtHit(px + nx * 1e-3, py + ny * 1e-3, pz + nz * 1e-3, lx, ly, lz, dist, true)) vis = 0;
  const vx = -dx, vy = -dy, vz = -dz;
  const hx = lx + vx, hy = ly + vy, hz = lz + vz;
  const hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
  const ndh = Math.max(Math.max((nx * hx + ny * hy + nz * hz) / hl, 0), 1e-5);
  const ndv = Math.max(nx * vx + ny * vy + nz * vz, 0);
  const k = Math.max(0.05, rough), sh = Math.min(700, 2 / (k * k) - 2);
  const E = RT_AREA_E * lit * vis;
  const spec = E * Math.pow(ndh, sh) * (sh + 8) / 25.13;
  const dif = E * 0.32 + 0.10;
  const gl = Math.pow(1 - rough, 1.5) * RT.P.env;
  const al = [ar, ag, ab];
  for (let c = 0; c < 3; c++) {
    const alb = al[c];
    const f0 = 0.04 + (alb - 0.04) * metal;
    const F = f0 + (1 - f0) * Math.pow(1 - ndv, 5);
    RT.lo[c] = alb * (1 - metal) * dif + (0.09 * (1 - metal) + alb * metal) * spec;
    RT.rw[c] = F * gl;
  }
}
/* Surface du triangle touché : normale (retournée face au rayon), matière, normale perturbée. */
function rtSurface(t, u, v, dx, dy, dz) {
  const T = RT.tris, b = t * 32, w0 = 1 - u - v, w1 = u, w2 = v;
  let nx = T[b + 12] * w0 + T[b + 16] * w1 + T[b + 20] * w2;
  let ny = T[b + 13] * w0 + T[b + 17] * w1 + T[b + 21] * w2;
  let nz = T[b + 14] * w0 + T[b + 18] * w1 + T[b + 22] * w2;
  const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  nx /= l; ny /= l; nz /= l;
  if (nx * dx + ny * dy + nz * dz > 0) { nx = -nx; ny = -ny; nz = -nz; }
  RT.sN[0] = nx; RT.sN[1] = ny; RT.sN[2] = nz;
  if (T[b + 3] > 0.5) {                                   /* tringle du rideau : métal, sans carte */
    RT.sA[0] = RT_RIG[0]; RT.sA[1] = RT_RIG[1]; RT.sA[2] = RT_RIG[2];
    RT.sRM[0] = 0.34; RT.sRM[1] = 0.82;
    RT.sS[0] = nx; RT.sS[1] = ny; RT.sS[2] = nz;
    return;
  }
  const uu = T[b + 24] * w0 + T[b + 26] * w1 + T[b + 28] * w2;
  const vv = T[b + 25] * w0 + T[b + 27] * w1 + T[b + 29] * w2;
  const M = RT.maps;
  RT.sA[0] = Math.pow(rtMapAt(M.base, uu, vv, 0), 2.2);
  RT.sA[1] = Math.pow(rtMapAt(M.base, uu, vv, 1), 2.2);
  RT.sA[2] = Math.pow(rtMapAt(M.base, uu, vv, 2), 2.2);
  RT.sRM[0] = Math.min(1, Math.max(0.04, rtMapAt(M.rough, uu, vv, 0)));
  RT.sRM[1] = rtMapAt(M.metal, uu, vv, 0);
  /* repère tangent : dP/du des coordonnées de texture, orthogonalisé à la normale */
  const e1x = T[b + 4] - T[b], e1y = T[b + 5] - T[b + 1], e1z = T[b + 6] - T[b + 2];
  const e2x = T[b + 8] - T[b], e2y = T[b + 9] - T[b + 1], e2z = T[b + 10] - T[b + 2];
  const du1x = T[b + 26] - T[b + 24], du1y = T[b + 27] - T[b + 25];
  const du2x = T[b + 28] - T[b + 24], du2y = T[b + 29] - T[b + 25];
  const det = du1x * du2y - du2x * du1y;
  let tx, ty, tz;
  if (Math.abs(det) > 1e-12) {
    const r = 1 / det;
    tx = (e1x * du2y - e2x * du1y) * r; ty = (e1y * du2y - e2y * du1y) * r; tz = (e1z * du2y - e2z * du1y) * r;
  } else { tx = 0; ty = 0; tz = 0; }
  const dt = tx * nx + ty * ny + tz * nz;
  tx -= nx * dt; ty -= ny * dt; tz -= nz * dt;
  let tl = Math.sqrt(tx * tx + ty * ty + tz * tz);
  if (tl < 1e-8) {                                        /* repli : perpendiculaire à la normale */
    if (Math.abs(ny) < 0.9) { tx = -nz; ty = 0; tz = nx; } else { tx = 0; ty = nz; tz = -ny; }
    tl = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
  }
  tx /= tl; ty /= tl; tz /= tl;
  const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
  const s = RT.P.normal;
  const mx = (rtMapAt(M.nrm, uu, vv, 0) * 2 - 1) * s, my = (rtMapAt(M.nrm, uu, vv, 1) * 2 - 1) * s;
  const qx = nx + tx * mx + bx * my, qy = ny + ty * mx + by * my, qz = nz + tz * mx + bz * my;
  const ql = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
  RT.sS[0] = qx / ql; RT.sS[1] = qy / ql; RT.sS[2] = qz / ql;
}
/* Trajet d'un rayon : jusqu'à trois rebonds (forme, sol, décor). */
function rtTracePath(ox, oy, oz, dx, dy, dz) {
  const L = RT.Lc, W = RT.Wc;
  L[0] = L[1] = L[2] = 0; W[0] = W[1] = W[2] = 1;
  for (let b = 0; b < 3; b++) {
    const hit = rtHit(ox, oy, oz, dx, dy, dz, 1e30, false);
    const tm = hit ? RT.hT : 1e30;
    let tf = -1;
    if (dy < -1e-6) { const t = (RT.floorY - oy) / dy; if (t > 1e-4) tf = t; }
    if (hit && (tf < 0 || tm < tf)) {
      const px = ox + dx * tm, py = oy + dy * tm, pz = oz + dz * tm;
      rtSurface(RT.hTri, RT.hU, RT.hV, dx, dy, dz);
      const S = RT.sS, N = RT.sN;
      rtDirect(px, py, pz, S[0], S[1], S[2], dx, dy, dz, RT.sA[0], RT.sA[1], RT.sA[2], RT.sRM[0], RT.sRM[1]);
      for (let c = 0; c < 3; c++) { L[c] += W[c] * RT.lo[c]; W[c] *= RT.rw[c]; }
      ox = px + N[0] * 1e-3; oy = py + N[1] * 1e-3; oz = pz + N[2] * 1e-3;
      const dn = 2 * (dx * S[0] + dy * S[1] + dz * S[2]);
      dx -= dn * S[0]; dy -= dn * S[1]; dz -= dn * S[2];
    } else if (tf > 0) {
      const px = ox + dx * tf, pz = oz + dz * tf;
      rtDirect(px, RT.floorY, pz, 0, 1, 0, dx, dy, dz, RT.floor[0], RT.floor[1], RT.floor[2], 0.8, 0);
      let f = (tf - 4.5) / 9.5; f = f < 0 ? 0 : f > 1 ? 1 : f; f = f * f * (3 - 2 * f);
      for (let c = 0; c < 3; c++) { L[c] += W[c] * (RT.lo[c] * (1 - f) + RT.bg[c] * f); W[c] *= (1 - f) * RT.rw[c]; }
      ox = px; oy = RT.floorY + 1e-3; oz = pz;
      dy = -dy;
    } else {
      const e = b === 0 ? null : rtEnv(dx, dy, dz);
      for (let c = 0; c < 3; c++) L[c] += W[c] * (e === null ? RT.bg[c] : e);
      return L;
    }
  }
  const e = rtEnv(dx, dy, dz);
  for (let c = 0; c < 3; c++) L[c] += W[c] * e;
  return L;
}

/* ── moteur CPU : tranches de pixels, accumulées ── */
function rtPixelCPU(i) {
  const W = RT.W, x = i % W, y = (i - x) / W, asp = W / RT.H;
  let dx = ((x + Math.random()) / W * 2 - 1) * asp * RT_FOV;
  let dy = (1 - (y + Math.random()) / RT.H * 2) * RT_FOV;
  let dz = -1;
  const l = Math.sqrt(dx * dx + dy * dy + 1);
  dx /= l; dy /= l; dz /= l;
  const c = rtTracePath(0, 0, RT.camZ, dx, dy, dz);
  const a = i * 3;
  RT.acc[a] += c[0]; RT.acc[a + 1] += c[1]; RT.acc[a + 2] += c[2];
  RT.cnt[i]++;
}
function rtPut() {
  const d = RT.img.data, N = RT.W * RT.H, acc = RT.acc, cnt = RT.cnt;
  for (let i = 0; i < N; i++) {
    const o = i * 4, c = cnt[i];
    if (c > 0) {
      const k = 1 / c, a = i * 3;
      d[o] = rtTone(acc[a] * k); d[o + 1] = rtTone(acc[a + 1] * k); d[o + 2] = rtTone(acc[a + 2] * k);
    } else { d[o] = RT.bgD[0]; d[o + 1] = RT.bgD[1]; d[o + 2] = RT.bgD[2]; }
    d[o + 3] = 255;
  }
  RT.cx.putImageData(RT.img, 0, 0);
}
function rtCpuStep() {
  const t0 = performance.now(), N = RT.W * RT.H;
  let done = false;
  do {
    const end = Math.min(N, RT.cur + 300);
    for (let i = RT.cur; i < end; i++) rtPixelCPU(i);
    RT.cur = end;
    if (RT.cur >= N) { RT.cur = 0; RT.pass++; if (RT.pass >= RT.maxN.cpu) { done = true; break; } }
  } while (performance.now() - t0 < RT.budget);
  rtPut();
  return done;
}

/* ── moteur GPU : shader WebGL2, accumulation en flottants (deux tampons) ── */
function rtShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[texture] shader : ' + gl.getShaderInfoLog(s)); return null; }
  return s;
}
function rtLink(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('[texture] programme : ' + gl.getProgramInfoLog(p)); return null; }
  return p;
}
function rtTex2D(gl, filter) {
  const tx = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tx;
}
/* Initialisation paresseuse : au premier lancement, puis mémorisée. */
function rtGlInit() {
  if (RT.glTried) return RT.glOK;
  RT.glTried = true;
  RT.glOK = false;
  try {
    const gl = RT.glc && RT.glc.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return false;
    const vs = rtShader(gl, gl.VERTEX_SHADER, RT_VS);
    const fT = rtShader(gl, gl.FRAGMENT_SHADER, RT_FS_TRACE), fS = rtShader(gl, gl.FRAGMENT_SHADER, RT_FS_SHOW);
    if (!vs || !fT || !fS) return false;
    const pT = rtLink(gl, vs, fT), pS = rtLink(gl, vs, fS);
    if (!pT || !pS) return false;
    RT.gl = gl; RT.pT = pT; RT.pS = pS;
    RT.uni = {};
    RT_UNI.forEach(n => { RT.uni[n] = gl.getUniformLocation(pT, n); });
    gl.useProgram(pT);
    [['uTri', 0], ['uNode', 1], ['uBase', 2], ['uNrm', 3], ['uRough', 4], ['uMetal', 5], ['uAccum', 6]]
      .forEach(([n, u]) => gl.uniform1i(gl.getUniformLocation(pT, n), u));
    gl.useProgram(pS); gl.uniform1i(gl.getUniformLocation(pS, 'uAccum'), 6);
    RT.vao = gl.createVertexArray();
    RT.tex = { tri: rtTex2D(gl, gl.NEAREST), node: rtTex2D(gl, gl.NEAREST), base: rtTex2D(gl, gl.NEAREST),
      nrm: rtTex2D(gl, gl.NEAREST), rough: rtTex2D(gl, gl.NEAREST), metal: rtTex2D(gl, gl.NEAREST) };
    RT.accT = [rtTex2D(gl, gl.NEAREST), rtTex2D(gl, gl.NEAREST)];
    RT.fbo = [gl.createFramebuffer(), gl.createFramebuffer()];
    RT.glOK = true;
  } catch (err) { console.warn('[texture] WebGL2 indisponible :', err.message || err); RT.glOK = false; }
  return RT.glOK;
}
function rtGpuResize(W, H) {
  const gl = RT.gl;
  if (W === RT.gw && H === RT.gh) return;
  RT.gw = W; RT.gh = H;
  for (let i = 0; i < 2; i++) {
    gl.bindTexture(gl.TEXTURE_2D, RT.accT[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, H, 0, gl.RGBA, gl.FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, RT.fbo[i]);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, RT.accT[i], 0);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
function rtGpuClear() {
  const gl = RT.gl;
  for (let i = 0; i < 2; i++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, RT.fbo[i]);
    gl.viewport(0, 0, RT.gw, RT.gh);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  RT.src = 0;
}
function rtUpF32(gl, tex, arr) {                          /* texels RGBA32F, 2048 de large */
  const texels = arr.length / 4, rows = Math.max(1, Math.ceil(texels / RT_TEXW));
  const pad = new Float32Array(RT_TEXW * rows * 4); pad.set(arr);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, RT_TEXW, rows, 0, gl.RGBA, gl.FLOAT, pad);
}
function rtUpU8(gl, tex, m) {
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(m.d.buffer, m.d.byteOffset, m.d.length));
}
function rtGpuUpload() {
  const gl = RT.gl, M = RT.maps;
  rtUpF32(gl, RT.tex.tri, RT.tris);
  rtUpF32(gl, RT.tex.node, RT.nodes);
  rtUpU8(gl, RT.tex.base, M.base); rtUpU8(gl, RT.tex.nrm, M.nrm);
  rtUpU8(gl, RT.tex.rough, M.rough); rtUpU8(gl, RT.tex.metal, M.metal);
}
function rtGpuStep() {
  const gl = RT.gl, W = RT.gw, H = RT.gh, dst = 1 - RT.src;
  gl.bindVertexArray(RT.vao);
  gl.bindFramebuffer(gl.FRAMEBUFFER, RT.fbo[dst]);
  gl.viewport(0, 0, W, H);
  gl.useProgram(RT.pT);
  const units = [RT.tex.tri, RT.tex.node, RT.tex.base, RT.tex.nrm, RT.tex.rough, RT.tex.metal, RT.accT[RT.src]];
  units.forEach((tx, u) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, tx); });
  const U = RT.uni, bg = RT.bg, fl = RT.floor;
  gl.uniform2f(U.uRes, W, H);
  gl.uniform1f(U.uCamZ, RT.camZ);
  gl.uniform1f(U.uFloorY, RT.floorY);
  gl.uniform3f(U.uBg, bg[0], bg[1], bg[2]);
  gl.uniform3f(U.uFloorAlb, fl[0], fl[1], fl[2]);
  gl.uniform1f(U.uNormalS, RT.P.normal);
  gl.uniform1f(U.uEnv, RT.P.env);
  gl.uniform1f(U.uFrame, RT.seed + RT.pass);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  RT.src = dst; RT.pass++;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, W, H);
  gl.useProgram(RT.pS);
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, RT.accT[RT.src]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return RT.pass >= RT.maxN.gpu;
}

/* ── pilotage : taille, départ, boucle, HUD, interface ── */
function rtSize() {
  const host = $('#panelL'), k = RT.scale[RT.eng];
  const w = Math.max(96, Math.round(host.clientWidth * k)), h = Math.max(96, Math.round(host.clientHeight * k));
  if (!RT.img || w !== RT.W || h !== RT.H) {
    RT.W = w; RT.H = h;
    RT.acc = new Float32Array(w * h * 3); RT.cnt = new Uint16Array(w * h);
    RT.img = RT.cx.createImageData(w, h);
  } else { RT.acc.fill(0); RT.cnt.fill(0); }
  RT.cv.width = w; RT.cv.height = h;
  RT.glc.width = w; RT.glc.height = h;
  if (RT.gl) { rtGpuResize(w, h); rtGpuClear(); }
  RT.pass = 0; RT.cur = 0;
  const pb = rtPanelRGB();
  RT.bgD = pb;
  RT.bg = [rtInv(pb[0] / 255), rtInv(pb[1] / 255), rtInv(pb[2] / 255)];
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  RT.floor = dark ? [0.012, 0.012, 0.012] : [RT.bg[0] * 0.92, RT.bg[1] * 0.92, RT.bg[2] * 0.92];
}
function rtStart() {
  if (!RT.on || !app.set || !app.entry) return;
  const set = app.set;
  RT.maps = {
    base: rtMapOr(set.basecolor, 'base'), nrm: rtMapOr(set.normal, 'nrm'),
    rough: rtMapOr(set.roughness, 'rough'), metal: rtMapOr(set.metalness, 'metal')
  };
  RT.P = matParams(app.entry, app.cat);
  RT.R = (HAS3D && hero && hero.grp) ? new THREE.Matrix4().makeRotationFromEuler(hero.grp.rotation).elements : RT_ID;
  RT.camZ = 7 * (hero ? hero.zoom : 1);
  RT.seed = Math.floor(Math.random() * 1e6);
  rtBuildScene(hero ? hero.shape : app.shape);
  rtSize();
  if (RT.eng === 'gpu') rtGpuUpload();
  if (!RT.raf) RT.raf = requestAnimationFrame(rtFrame);
}
function rtFrame() {
  RT.raf = 0;
  if (!RT.on) return;
  if (RT.pass >= RT.maxN[RT.eng]) { rtHud(true); return; }   /* déjà au nombre demandé */
  const done = RT.eng === 'gpu' ? rtGpuStep() : rtCpuStep();
  rtHud(done);
  if (!done) RT.raf = requestAnimationFrame(rtFrame);
}
function rtSoon(ms) {
  clearTimeout(RT.timer);
  RT.timer = setTimeout(() => { RT.timer = 0; if (RT.on) rtStart(); }, ms || 120);
}
function rtHud(done) {
  if (!RT.hudTxt) return;
  const mx = RT.maxN[RT.eng], n = done ? mx : Math.min(mx, RT.pass + 1);
  RT.hudTxt.textContent = t('rt_hud') + ' · ' + (RT.eng === 'gpu' ? 'GPU' : 'CPU') + ' — ' + n + ' / ' + mx + ' ' + t('rt_pass') + (done ? ' · ' + t('rt_done') : '');
}
/* Nombre d'échantillons (survol du rendu) : le rendu en cours continue jusqu'au nouveau total. */
function rtSampMax() { return RT.eng === 'gpu' ? 512 : 256; }
function rtSampUi() {
  if (!RT.sampRange) return;
  const mx = rtSampMax(), v = RT.maxN[RT.eng];
  RT.sampRange.max = mx; RT.sampNum.max = mx;
  RT.sampRange.value = v; RT.sampNum.value = v;
}
function rtSetSamples(n) {
  n = Math.max(1, Math.min(rtSampMax(), Math.round(+n) || 1));
  RT.maxN[RT.eng] = n;
  rtSampUi();
  if (RT.on && !RT.raf) RT.raf = requestAnimationFrame(rtFrame);
}
function rtSampShow(on) {
  if (RT.sampBox) RT.sampBox.classList.toggle('show', !!on && RT.on);
}
function rtLabel(on) {
  if (!RT.btn) return;
  RT.btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  RT.btn.title = t(on ? 'rt_t_on' : 'rt_t');
}
function rtShowCanvas() {
  RT.cv.hidden = !(RT.on && RT.eng === 'cpu');
  RT.glc.hidden = !(RT.on && RT.eng === 'gpu');
  RT.hud.hidden = !RT.on;
}
function rtEngUi() {
  RT.engBtns.forEach(b => {
    const e = b.dataset.eng;
    b.setAttribute('aria-pressed', e === RT.eng ? 'true' : 'false');
    if (e === 'gpu') b.disabled = RT.glOK === false;
  });
  rtSampUi();
}
function rtSetEng(e) {
  if (e === 'gpu' && !rtGlInit()) { FX.toast(t('rt_nogpu'), true); e = 'cpu'; }
  if (e !== RT.eng) { RT.eng = e; rtShowCanvas(); if (RT.on) rtStart(); }
  rtEngUi();
}
function rtOn() {
  if (!app.set || !app.entry) { FX.toast(t('toast_empty'), true); return; }
  if (app.mode !== 'material') setMode('material');
  if (RT.eng === 'gpu' && !rtGlInit()) { FX.toast(t('rt_nogpu'), true); RT.eng = 'cpu'; }
  RT.on = true;
  rtEngUi(); rtShowCanvas(); rtLabel(true);
  syncStages();
  FX.toast(t('rt_on'));
  rtStart();
}
function rtOff() {
  if (!RT.on) return;
  RT.on = false;
  cancelAnimationFrame(RT.raf); RT.raf = 0; clearTimeout(RT.timer); RT.timer = 0;
  rtShowCanvas(); rtLabel(false); rtSampShow(false);
  syncStages();
}
function rtToggle() { if (RT.on) rtOff(); else rtOn(); }
function rtBind() {
  RT.cv = $('#rtCanvas'); RT.glc = $('#rtGL'); RT.hud = $('#rtHud'); RT.hudTxt = $('#rtTxt'); RT.btn = $('#rtBtn');
  if (!RT.cv || !RT.glc || !RT.btn) return;
  RT.cx = RT.cv.getContext('2d');
  RT.engBtns = $$('.rt-eng button');
  RT.engBtns.forEach(b => b.addEventListener('click', () => rtSetEng(b.dataset.eng)));
  rtEngUi();
  RT.btn.addEventListener('click', rtToggle);
  ['#zin', '#zout'].forEach(s => { const el = $(s); if (el) el.addEventListener('click', () => rtSoon(420)); });
  const hit = $('#heroHit');
  if (hit) {
    hit.addEventListener('pointerup', () => rtSoon(650));
    hit.addEventListener('wheel', () => rtSoon(500), { passive: true });
  }
  const sb = $('#shapeBtn'); if (sb) sb.addEventListener('click', () => rtSoon(60));
  const tb = $('#themeBtn'); if (tb) tb.addEventListener('click', () => rtSoon(320));
  addEventListener('resize', () => rtSoon(220));
  /* contrôle des échantillons : au survol (souris), ou pendant 2,6 s après un toucher */
  RT.sampBox = $('#rtSamp'); RT.sampRange = $('#rtSampRange'); RT.sampNum = $('#rtSampNum');
  if (RT.sampBox) {
    const pl = $('#panelL');
    pl.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') rtSampShow(true); });
    pl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') rtSampShow(false); });
    pl.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' || !RT.on) return;
      rtSampShow(true); clearTimeout(RT.sampT); RT.sampT = setTimeout(() => rtSampShow(false), 2600);
    });
    RT.sampRange.addEventListener('input', () => rtSetSamples(RT.sampRange.value));
    RT.sampNum.addEventListener('change', () => rtSetSamples(RT.sampNum.value));
    RT.sampNum.addEventListener('keydown', e => { if (e.key === 'Enter') rtSetSamples(RT.sampNum.value); });
    rtSampUi();
  }
}

/* ─────────────────────────────────────────────────── 8. application */
const app = { cats: [], cat: null, entry: null, set: null, mode: 'material', shape: 0, dir: 1,
  started: false, booted: false, seq: 0, auditing: false, nTex: 0, total: 0, maps: 0,
  idxOpen: false, listOpen: false, listAnim: false, listCat: 'all', listSort: 'order', sHero: null, sIdx: null, q: '', hits: [], sel: -1 };
app.catById = id => app.cats.find(c => c.id === id);

/* Les vignettes de l'index se chargent l'une après l'autre. */
const texQueue = []; let texBusy = false;
function queueTex(job) { texQueue.push(job); pumpTex(); }
function pumpTex() {
  if (texBusy || !texQueue.length) return; texBusy = true;
  const done = () => setTimeout(() => { texBusy = false; pumpTex(); }, 70);
  Promise.resolve().then(texQueue.shift()).then(done, done);
}
function toneRGB(s) {                            /* '#F7F2EA' ou 'rgb(229,229,229)' → [r,g,b] */
  s = String(s).trim();
  let m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s);
  if (m) return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
  m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(s);
  return m ? [+m[1], +m[2], +m[3]] : null;
}
function tone(which) {                            /* ton du fond de page — suit le thème.
                                                     GSAP n'anime pas les couleurs posées en variables CSS :
                                                     on interpole ici, en RVB, et on écrit --page à chaque image. */
  const v = (getComputedStyle(document.documentElement).getPropertyValue(which === 'sheet' ? '--tone-sheet' : '--tone-detail') || '').trim() || '#E5E5E5';
  if (REDUCED) { document.documentElement.style.setProperty('--page', v); return; }
  const to = toneRGB(v), from = toneRGB(getComputedStyle(document.body).backgroundColor);
  if (!to || !from) { document.documentElement.style.setProperty('--page', v); return; }
  gsap.killTweensOf(document.documentElement);
  const o = { t: 0 };
  gsap.to(o, { t: 1, duration: 0.8, ease: 'power2.inOut', onUpdate: () => {
    document.documentElement.style.setProperty('--page', 'rgb(' + Math.round(lerp(from[0], to[0], o.t)) + ',' + Math.round(lerp(from[1], to[1], o.t)) + ',' + Math.round(lerp(from[2], to[2], o.t)) + ')');
  } });
}
function kickText() { return (catName(app.cat) + ' — ' + t('rk')).toUpperCase(); }
/* Écrit le sur-titre en coupant une frappe ou un déchiffrage encore en cours
   (sinon l'ancienne langue réapparaît après un changement de langue). */
function setKicker(txt) {
  const el = $('#rkText'); if (!el) return;
  clearInterval(el._tp); cancelAnimationFrame(el._sr);
  el.textContent = txt;
}
function globalIndex(e) {                                /* rang de la texture dans toute la bibliothèque */
  let n = 0;
  for (let i = 0; i < app.cats.length; i++) { const c = app.cats[i]; if (c === e.cat) return n + e.index + 1; n += c.entries ? c.entries.length : 0; }
  return n;
}

/* ── panneau détail ── */
function titleLines(e, c) {
  const name = entName(e), w = name.split(/\s+/);
  return w.length >= 2 ? [w[0], w.slice(1).join(' ')] : [name, catName(c)];
}
/* mode : 'first' (premier affichage, sans animation), 'anim' (changement), 'still' (relève) */
function renderDetail(mode) {
  const e = app.entry, c = app.cat;
  /* bibliothèque vide (catégorie sans entrée) : seul le sur-titre suit la langue */
  if (c && !e) {                                    /* état vide : panneau neutre, aucun compteur trompeur */
    if (mode !== 'anim') setKicker(kickText());
    FX.title(t('empty_1'), t('empty_2'), false);
    $('#tDesc').textContent = t('empty_desc');
    FX.provider(null);
    FX.rating(0);
    $$('#rGrid .roll').forEach(r => { r.innerHTML = '<span class="val">—</span>'; });
    ['#navCur', '#navTot', '#plateNo', '#bignumIn'].forEach(sel => { const el = $(sel); if (el) el.textContent = '00'; });
    updateDownload();
    return;
  }
  if (!e || !c) return;
  const anim = mode === 'anim', name = entName(e), L = titleLines(e, c);
  FX.title(L[0], L[1], anim);
  $('#tDesc').textContent = tx(e.desc) || tx(c.desc) || t('dflt_desc');
  if (anim && !REDUCED) gsap.fromTo('#tDesc', { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', delay: 0.35, clearProps: 'opacity,transform' });
  if (anim) FX.type($('#rkText'), kickText(), 22);
  else if (mode === 'still') setKicker(kickText());
  const F = {}; $$('#rGrid .f').forEach(f => { F[f.dataset.key] = f; });
  FX.roll(F.cat, catName(c), anim);
  FX.roll(F.res, selResLab() + ' — ' + selResPx() + ' px', anim);
  FX.roll(F.maps, (e.present + e.xcount) + ' / ' + (5 + e.xcount), anim);
  FX.roll(F.tiling, e.tiling, anim);
  FX.roll(F.rating, e.rating.toFixed(1), anim);
  FX.roll(F.pop, t('pop_' + e.pop), anim);
  FX.rating(e.rating); FX.provider(e);
  const n = c.entries.length, i = e.index;
  const nb = d => (n > 1 ? entName(c.entries[(i + d + n) % n]) : null);
  FX.nav(i, n, nb(-1), nb(1), anim);
  FX.bignum(pad2(i + 1));
  FX.flip($('#plateNo'), pad2(globalIndex(e)), 0.22, 0.45);
  $$('.tex').forEach(b => b.classList.toggle('on', b.dataset.cat === c.id && b.dataset.entry === e.id));
  if (app.mode === 'maps') buildMapsGrid();
  if (!hero && e.url) { const fb = $('#heroFallback'); if (fb) fb.style.backgroundImage = 'url("' + e.url + '")'; }
  document.title = name + ' — ' + catName(c) + ' — Tunisian Asset';
  try { history.replaceState(null, '', '#' + c.id + '/' + e.id); } catch (err) { /* file:// peut refuser */ }
  updateDownload(); updateCounts(false);
}
function renderRes() {
  const f = $('#rGrid .f[data-key="res"]'); if (f) FX.roll(f, selResLab() + ' — ' + selResPx() + ' px');
}

/* ── téléchargement : l'archive de toutes les cartes présentes ── */
function updateDownload() {
  const a = $('#dlBtn'), e = app.entry; if (!a) return;
  let pack = (e && e.material.pack) || '', mo = (e && e.material.pack_mo) || '';
  if (!pack && e && e.maps && e.maps.basecolor) {              /* ZIP construite au clic */
    pack = 'demo';
    demoZipMo(e).then(v => {
      if (app.entry !== e) return;
      mo = v;
      const s = $('#dlSize'); if (s && !a.classList.contains('done')) s.textContent = mo ? mo + ' Mo' : '';
      a.setAttribute('title', fmt(t('dl_title'), { name: entName(e), mo: mo }));
    });
  }
  a.classList.toggle('off', !pack);
  a.setAttribute('aria-disabled', pack ? 'false' : 'true');
  if (pack === 'demo') { a.setAttribute('href', '#'); a.removeAttribute('download'); }
  else if (pack) { a.setAttribute('href', pack); a.setAttribute('download', pack.split('/').pop()); }
  else { a.removeAttribute('href'); a.removeAttribute('download'); }
  const s = $('#dlSize'); if (s) s.textContent = mo ? mo + ' Mo' : '';
  a.setAttribute('title', pack ? fmt(t('dl_title'), { name: e ? entName(e) : '', mo: mo }) : t('toast_dl_none'));
}
/* Retour du clic : message, bouton « Reçu », la sphère rebondit. */
function dlFeedback() {
  const btn = $('#dlBtn'), e = app.entry; if (!btn || !e || (!e.material.pack && !e.maps.basecolor)) return;
  FX.toast(fmt(t('toast_dl'), { name: entName(e) }));
  if (hero) hero.pulse();
  const lbl = $('span', btn), ic = $('i', btn);
  btn.classList.add('done'); if (lbl) lbl.textContent = t('dl_done'); if (ic) ic.textContent = '✓';
  clearTimeout(app._dl);
  app._dl = setTimeout(() => { btn.classList.remove('done'); if (lbl) lbl.textContent = t('download'); if (ic) ic.textContent = '↓'; }, 1500);
}


/* ── démo : l'archive ZIP est construite dans le navigateur (méthode STORE,
   aucune requête, aucun envoi). Format zip : local header + données, puis
   répertoire central et fin, côté client. ── */
function crc32(u8) {
  let T = crc32.T;
  if (!T) {
    T = crc32.T = new Int32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (-306674912 ^ (c >>> 1)) : (c >>> 1); T[n] = c; }
  }
  let c = -1;
  for (let i = 0; i < u8.length; i++) c = (c >>> 8) ^ T[(c ^ u8[i]) & 255];
  return (c ^ -1) >>> 0;
}
function b64ToU8(b64) {
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}
function zipStore(files) {              /* files : [{name, u8}] → archive */
  const enc = new TextEncoder(), parts = [], cds = [];
  let off = 0;
  files.forEach(f => {
    const nm = enc.encode(f.name), crc = crc32(f.u8), sz = f.u8.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0, true);
    lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true);
    lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), nm, f.u8);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
    ch.setUint16(8, 0, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true);
    ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true);
    ch.setUint16(28, nm.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true);
    ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0x81a4 << 16, true);
    ch.setUint32(42, off, true);
    cds.push(new Uint8Array(ch.buffer), nm);
    off += 30 + nm.length + sz;
  });
  let cdSize = 0; cds.forEach(p => cdSize += p.length);
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true); eocd.setUint16(4, 0, true); eocd.setUint16(6, 0, true);
  eocd.setUint16(8, files.length, true); eocd.setUint16(10, files.length, true);
  eocd.setUint32(12, cdSize, true); eocd.setUint32(16, off, true); eocd.setUint16(20, 0, true);
  const all = [].concat(parts, cds, [new Uint8Array(eocd.buffer)]);
  let total = 0; all.forEach(p => total += p.length);
  const out = new Uint8Array(total); let pos = 0;
  all.forEach(p => { out.set(p, pos); pos += p.length; });
  return out;
}
/* Toutes les cartes de l'entrée dont l'URL existe (vignette exclue). */
function zipMapUrls(e) {
  const out = [];
  ALLCH.forEach(ch => { if (e.maps[ch]) out.push([ch, e.maps[ch]]); });
  Object.keys(e.maps || {}).forEach(k => {
    if (ALLCH.indexOf(k) < 0 && k !== 'thumb' && !out.some(p => p[0] === k)) out.push([k, e.maps[k]]);
  });
  return out;
}
const sizeCache = new Map();            /* url → octets (HEAD, en cache) */
function mapBytes(url) {
  if (!url || String(url).indexOf('__blank__') === 0) return Promise.resolve(0);
  const m = /^data:[^;]*;base64,(.*)$/.exec(url);
  if (m) return Promise.resolve(Math.round(m[1].length * 3 / 4));
  if (sizeCache.has(url)) return Promise.resolve(sizeCache.get(url));
  return fetch(url, { method: 'HEAD' }).then(r => {
    const n = parseInt(r.headers.get('Content-Length') || '0', 10) || 0;
    sizeCache.set(url, n); return n;
  }).catch(() => 0);
}
function demoZipMo(e) {                  /* taille affichée sur le bouton */
  const urls = zipMapUrls(e);
  return Promise.all(urls.map(p => mapBytes(p[1]))).then(ns => (ns.reduce((a, b) => a + b, 0) / 1048576).toFixed(1));
}
async function mapU8(url) {
  const m = /^data:[^;]*;base64,(.*)$/.exec(url);
  if (m) return b64ToU8(m[1]);
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status + ' — ' + url);
  return new Uint8Array(await r.arrayBuffer());
}
async function demoZip(entry, cat) {
  const enc = new TextEncoder(), files = [];
  for (const pair of zipMapUrls(entry)) {
    const ch = pair[0], url = pair[1];
    const ext = (/\.([a-z0-9]{3,4})(?:[?#]|$)/i.exec(url) || [])[1] || 'jpg';
    try { files.push({ name: ch + '.' + ext, u8: await mapU8(url) }); }
    catch (err) { console.warn('[texture] carte absente de l\'archive :', ch, err.message || err); }
  }
  files.push({ name: 'README.txt', u8: enc.encode(
    'Tunisian Asset - PBR texture library\r\n' +
    'Texture: ' + entName(entry) + ' [' + catName(cat) + ' / ' + entry.id + ']\r\n' +
    'Maps: ' + zipMapUrls(entry).map(p => p[0]).join(', ') + '\r\n' +
    'basecolor (sRGB), normal (OpenGL), roughness, metalness, height (linear)\r\n' +
    'Tiling: ' + entry.tiling + ' - seamless\r\n' +
    'Source / provider: ' + (entry.provider || 'n/a') + ' - ' + (entry.providerUrl || '') + '\r\n' +
    'ZIP built locally by the page - nothing was uploaded.\r\n') });
  return zipStore(files);
}
async function demoDownload(entry, cat) {
  try {
    const u8 = await demoZip(entry, cat);
    const url = URL.createObjectURL(new Blob([u8], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url; a.download = cat.id + '__' + entry.id + '.zip';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  } catch (err) { console.warn('[texture] demo zip:', err); FX.toast(String(err.message || err), true); }
}

/* ── navigation ── */
/* ── texture par défaut : Grey Driftwood (« Bois flotté gris »), la première
   à l\'ouverture ; retrouvée par son nom (fr ou en) dans la catégorie, sinon
   la première entrée. S\'applique aussi à #wood sans identifiant et à la
   navigation par catégories (↑ ↓) — le « chez-soi » de la page. ── */
const DEFAULT_TEX = /^(grey driftwood|bois flotté gris)$/i;
function defaultEntry(cat) {
  if (!cat || !cat.entries || !cat.entries.length) return null;
  return cat.entries.find(e => DEFAULT_TEX.test(String(e.en || '')) || DEFAULT_TEX.test(String(e.fr || e.name || ''))) || cat.entries[0];
}
function goTo(cat, entry, opts) {
  opts = opts || {};
  const seq = ++app.seq, first = !app.started;
  return ensureCategory(cat).then(() => {
    if (seq !== app.seq) return;
    if (!entry) entry = defaultEntry(cat);
    if (!entry) {                                /* catégorie sans entrée : la page reste utilisable */
      app.cat = cat;
      renderDetail('still');
      FX.toast(fmt(t('toast_empty'), { f: cat.file || cat.id }), true);
      if (first) { app.started = true; finishBoot(); }
      return;
    }
    const prevCat = app.cat, prev = app.entry;
    if (!first && cat === prevCat && entry === prev) { if (hero) hero.pulse(); return; }
    app.cat = cat; app.entry = entry;
    if (cat !== prevCat || first) {               /* forme par défaut de la catégorie */
      const d = catShape(cat);
      if (app.mode === 'material' && (hero ? hero.shape : app.shape) !== d) applyShape(d);
    }
    app.dir = opts.dir !== undefined ? opts.dir : (globalIndex(entry) >= globalIndex(prev || entry) ? 1 : -1);
    const kind = opts.kind || 'full';
    closeSearch();
    renderDetail(first ? 'first' : 'anim');
    return loadSet(entry).then(set => {
      if (seq !== app.seq) return;
      app.set = set;
      if (hero) { if (first) hero.show(set, entry, cat); else hero.transition(set, entry, cat, app.dir, kind); }
      renderRes();
      if (first) { app.started = true; finishBoot(); }
      prefetch(entry);
      if (RT.on) rtSoon(60);
    });
  });
}
function prefetch(entry) {                     /* voisinage préchargé (debounce) */
  clearTimeout(app._pf);
  app._pf = setTimeout(() => {
    const c = entry.cat, n = c.entries.length;
    [1, -1].forEach(d => { const e = c.entries[(entry.index + d + n) % n]; if (e) loadSet(e).catch(() => {}); });
  }, 420);
}
/* Flèche ← ou → : la texture voisine, dans la même catégorie (en boucle). */
function step(d) {
  const c = app.cat; if (!c || !c.entries.length) return Promise.resolve();
  return goTo(c, c.entries[(app.entry.index + d + c.entries.length) % c.entries.length], { dir: d, kind: 'arrow' });
}
function stepCat(d) {
  const n = app.cats.length; if (!n) return;
  goTo(app.cats[(app.cats.indexOf(app.cat) + d + n) % n], null, { dir: d });
}
function applyShape(i) {
  app.shape = i;
  $$('g[data-s]').forEach(g => { g.style.opacity = g.dataset.s == i ? '1' : '0'; });
  const btn = $('#shapeBtn'); if (btn) btn.dataset.s = i;
  if (hero) hero.setShape(i);
}
function setShape(i) {                          /* les autres formes n'existent qu'en matière */
  if (i === SHAPE_CURTAIN && (!app.cat || app.cat.id !== 'fabric')) return;   /* le rideau : textile seulement */
  if (app.mode !== 'material') setMode('material');
  applyShape(i); FX.toast(t('shapes')[i]);
}
/* bouton forme : passe à la suivante (le rideau n'apparaît que pour le textile) */
function shapeCycle() {
  const L = app.cat && app.cat.id === 'fabric' ? [0, 1, 2, SHAPE_PILLOW, SHAPE_CURTAIN] : [0, 1, 2, SHAPE_PILLOW];
  const k = L.indexOf(app.shape);
  setShape(L[(k + 1) % L.length]);
}
/* Une seule scène tourne à la fois : celle que l'on voit (les deux pendant
   le rideau qui abaisse ou relève l'index). */
function syncStages() {
  const on = app.idxOpen || app.idxAnim;
  if (app.sIdx) app.sIdx.active = on;
  if (app.sHero) app.sHero.active = (!app.idxOpen || app.idxAnim) && (!app.listOpen || app.listAnim) && app.mode !== 'maps' && !RT.on;
}

/* ── mode « Cartes » : les cinq cartes PBR, vues en 2D (aucune 3D) ── */
const RES_OPTS = { 512: '512 × 512', 1080: '1080 × 1080', '2k': '2048 × 2048', '4k': '4096 × 4096', '8k': '8192 × 8192' };
const RES_LAB = { 512: '512', 1080: '1080', '2k': '2K', '4k': '4K', '8k': '8K' };
const RES_W = { 512: 512, 1080: 1080, '2k': 2048, '4k': 4096, '8k': 8192 };
app.res = '2k';
function selResPx() { return RES_OPTS[app.res] || RES_OPTS['2k']; }
function selResLab() { return RES_LAB[app.res] || '2K'; }
function selResW() { return RES_W[app.res] || 2048; }
function setRes(r) {
  if (!RES_OPTS[r] || app.res === r) return;
  app.res = r;
  $$('#resSel button').forEach(b => { b.classList.toggle('on', b.dataset.res === r); b.setAttribute('aria-pressed', b.dataset.res === r ? 'true' : 'false'); });
  const f = $('#rGrid .f[data-key="res"]');
  if (f) FX.roll(f, selResLab() + ' — ' + selResPx() + ' px');
  const mv = $('#mvRes'); if (mv) mv.textContent = selResLab();
  $$('.mv-sub').forEach(s => { s.textContent = String(selResW()); });
  FX.toast(fmt(t('toast_res'), { r: selResLab() }));
}
function buildMapsGrid() {
  const grid = $('#mvGrid'), e = app.entry;
  if (!grid) return;
  const nm = $('#mvName'), rs = $('#mvRes');
  if (nm) nm.textContent = e ? entName(e) : '—';
  if (rs) rs.textContent = selResLab();
  if (!e) { grid.innerHTML = ''; return; }
  let h = '';
  CH.forEach(ch => {
    const u = e.maps[ch];
    h += '<button class="mv-tile' + (u ? '' : ' off') + '" data-ch="' + ch + '" data-cursor="VIEW"' +
      (u ? ' style="background-image:url(' + u + ')"' : '') + '>' +
      '<span class="mv-lab"><b>' + esc(t('map_' + ch)) + '</b><i class="mv-sub">' + selResW() + '</i></span></button>';
  });
  XCH.forEach(ch => {                       /* cartes étendues : affichées seulement quand l'URL existe */
    if (!e.maps[ch]) return;
    h += '<button class="mv-tile" data-ch="' + ch + '" data-cursor="VIEW" style="background-image:url(' + e.maps[ch] + ')">' +
      '<span class="mv-lab"><b>' + esc(t('map_' + ch)) + '</b><i class="mv-sub">' + selResW() + '</i></span></button>';
  });
  grid.innerHTML = h;
}
function enterMaps2D() {
  buildMapsGrid();
  const v = $('#mapsView'); if (!v) return;
  v.setAttribute('aria-hidden', 'false'); v.classList.add('on'); v.style.opacity = '';
  if (app.sHero) app.sHero.active = false;
  if (REDUCED) return;
  gsap.fromTo(v, { opacity: 0 }, { opacity: 1, duration: .4, ease: 'power2.out' });
  gsap.fromTo('#mvGrid .mv-tile', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .06, clearProps: 'opacity,transform' });
}
function exitMaps2D() {
  const v = $('#mapsView'); if (!v) return;
  const done = () => { v.classList.remove('on'); v.setAttribute('aria-hidden', 'true'); v.style.opacity = ''; };
  if (REDUCED) { done(); }
  else { gsap.to(v, { opacity: 0, duration: .25, ease: 'power2.in', overwrite: true }); setTimeout(done, 280); }
  syncStages();
}
function openMapZoom(ch) {
  const e = app.entry, ov = $('#mapZoom');
  if (!e || !ov || !e.maps[ch]) return;
  $('#mzImg').src = e.maps[ch];
  $('#mzName').textContent = entName(e) + ' — ' + t('map_' + ch);
  $('#mzRes').textContent = selResLab() + ' — ' + selResPx();
  mzReset();
  if (FX.ov && FX.ov.id === 'mapZoom') return;
  FX.closeOv(); FX.openOv(ov, 'map');
}
function closeMapZoom() { if (FX.ov && FX.ov.id === 'mapZoom') FX.closeOv(); }
/* agrandissement 2D : molette = zoom vers le curseur, glisser = déplacer,
   double-clic = retour au plein cadre. La transformation suit le point visé. */
(function () {
  const img = $('#mzImg'); if (!img) return;
  let sc = 1, tx = 0, ty = 0, drag = null;
  const clampPan = () => {                              /* l'image agrandie reste dans son cadre */
    const r = img.getBoundingClientRect();           /* rect déjà transformé — on retire l'échelle */
    const mx = r.width * (sc - 1) / (2 * sc), my = r.height * (sc - 1) / (2 * sc);
    tx = clamp(tx, -mx, mx); ty = clamp(ty, -my, my);
  };
  window.mzReset = () => { sc = 1; tx = 0; ty = 0; img.style.transform = ''; img.dataset.zoomed = ''; };
  const apply = () => { clampPan(); img.dataset.zoomed = sc > 1 ? '1' : ''; img.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')'; };
  img.addEventListener('wheel', e => {
    e.preventDefault();
    const r = img.getBoundingClientRect();
    const px = e.clientX - (r.left + r.width / 2), py = e.clientY - (r.top + r.height / 2);  /* curseur / centre visuel */
    const prev = sc;
    sc = clamp(sc * (e.deltaY < 0 ? 1.16 : 1 / 1.16), 1, 10);
    if (sc === prev) return;
    tx = px - sc * ((px - tx) / prev);                  /* le point visé reste sous le curseur */
    ty = py - sc * ((py - ty) / prev);
    apply();
  }, { passive: false });
  img.addEventListener('pointerdown', e => {
    if (sc <= 1) return;
    drag = { x: e.clientX - tx, y: e.clientY - ty };
    img.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  img.addEventListener('pointermove', e => {
    if (!drag) return;
    tx = e.clientX - drag.x; ty = e.clientY - drag.y; apply();
  });
  const drop = () => { drag = null; };
  img.addEventListener('pointerup', drop);
  img.addEventListener('pointercancel', drop);
  img.addEventListener('dblclick', () => { window.mzReset(); });
})();

function setMode(mode) {
  if (app.mode === mode) return;
  if (RT.on && mode !== 'material') rtOff();
  app.mode = mode;
  document.body.dataset.mode = mode;
  $$('.vword').forEach(v => v.classList.toggle('on', v.dataset.mode === mode));
  FX.vind();
  if (mode !== 'material' && app.shape !== 0) applyShape(0);
  if (mode === 'maps') enterMaps2D(); else exitMaps2D();
  if (hero) hero.setMode(mode);
}
function route() {
  if (/^#index/i.test(location.hash)) { openIndex(); return; }
  const m = /^#\/?([a-z0-9_]+)\/?([a-z0-9_]*)/i.exec(location.hash); if (!m) return;
  const cat = app.catById(m[1]); if (!cat) return;
  ensureCategory(cat).then(() => {
    const e = cat.entries.find(x => x.id === m[2]) || (m[2] ? null : defaultEntry(cat));
    if (e && (cat !== app.cat || e !== app.entry || app.idxOpen || app.listOpen)) { closeIndex(); closeList(); goTo(cat, e, {}); }
  });
}

/* ── recherche (toutes les catégories) ── */
const SR_MAX = 8;
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function searchText(e) {                        /* nom, traductions, identifiant, catégorie */
  return norm([e.name, e.fr, e.en, e.id.replace(/_/g, ' '), catName(e.cat), e.cat.fr, e.cat.en].join(' '));
}
/* Tous les termes doivent figurer dans la fiche ; les noms d'abord. */
function searchAll(q) {
  const terms = norm(q).trim().split(/\s+/).filter(Boolean); if (!terms.length) return [];
  const out = [];
  app.cats.forEach(c => (c.entries || []).forEach(e => {
    const hay = e._hay || (e._hay = searchText(e)), nm = norm(entName(e) + ' ' + e.fr + ' ' + e.en);
    let score = 3;
    for (let i = 0; i < terms.length; i++) {
      const tm = terms[i]; if (hay.indexOf(tm) < 0) return;
      score = Math.min(score, nm.indexOf(tm) < 0 ? 2 : (nm.startsWith(tm) ? 0 : 1));
    }
    out.push({ e, c, score });
  }));
  return out.sort((a, b) => a.score - b.score || globalIndex(a.e) - globalIndex(b.e));
}
/* Encadre (en orange) les termes cherchés dans un nom. */
function hilite(text, q) {
  const low = norm(text), terms = norm(q).trim().split(/\s+/).filter(Boolean), marks = [];
  terms.forEach(tm => { let i = 0; while ((i = low.indexOf(tm, i)) >= 0) { marks.push([i, i + tm.length]); i += tm.length; } });
  if (!marks.length) return esc(text);
  marks.sort((a, b) => a[0] - b[0]);
  const merged = []; marks.forEach(m => { const l = merged[merged.length - 1]; if (l && m[0] <= l[1]) l[1] = Math.max(l[1], m[1]); else merged.push(m); });
  let out = '', p = 0;
  merged.forEach(m => { out += esc(text.slice(p, m[0])) + '<mark>' + esc(text.slice(m[0], m[1])) + '</mark>'; p = m[1]; });
  return out + esc(text.slice(p));
}
function renderSearch() {
  const list = $('#results'), box = $('#search'); if (!list || !box) return;
  const q = app.q.trim();
  if (!q) { closeSearch(); return; }
  app.hits = searchAll(q).slice(0, SR_MAX); app.sel = app.hits.length ? 0 : -1;
  let h = '';
  if (app.hits.length) {
    h = '<li class="r-head"><span>' + esc(fmt(t(app.hits.length === 1 ? 'res_one' : 'res_n'), { n: app.hits.length })) + '</span><span>' + esc(t('res_hint')) + '</span></li>';
    app.hits.forEach((r, i) => {
      const th = thumbOf(r.e);
      h += '<li><button type="button" class="res' + (i === 0 ? ' sel' : '') + '" data-i="' + i + '" data-cursor="OPEN">' +
        (th ? '<img src="' + esc(th) + '" alt="" loading="lazy">' : '<span class="r-dot"></span>') +
        '<span class="r-txt"><b>' + hilite(entName(r.e), q) + '</b><small>' + esc(catName(r.c)) + (r.e.provider ? ' — ' + esc(r.e.provider) : '') + '</small></span><i>→</i></button></li>';
    });
  } else h = '<li class="r-none">' + esc(fmt(t('no_result'), { q: q })) + '</li>';
  list.innerHTML = h;
  const was = !list.hidden;
  list.hidden = false; box.classList.add('open');
  if (!was && !REDUCED) gsap.fromTo(list, { opacity: 0, y: -8, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.45, ease: 'power3.out', clearProps: 'opacity,transform,clipPath' });
  if (!REDUCED) gsap.fromTo($$('.res', list), { opacity: 0, x: -8 }, { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out', stagger: 0.035, clearProps: 'opacity,transform' });
}
function closeSearch() {
  const list = $('#results'), box = $('#search'); if (!list) return;
  list.hidden = true; if (box) box.classList.remove('open'); app.hits = []; app.sel = -1;
}
function pickSearch(i) {                        /* Entrée sur un résultat */
  const r = app.hits[i]; if (!r) return;
  const inp = $('#q'); if (inp) { inp.value = ''; inp.blur(); }
  app.q = ''; closeSearch();
  goTo(r.c, r.e, { kind: 'full' });
}
function focusSearch() { const i = $('#q'); if (i) { i.focus(); i.select(); } }
function searchSel(i) {                         /* ↑ ↓ dans la liste */
  const btns = $$('#results .res'); if (!btns.length) return;
  app.sel = (i + btns.length) % btns.length;
  btns.forEach((b, k) => b.classList.toggle('sel', k === app.sel));
  const s = btns[app.sel]; if (s) s.scrollIntoView({ block: 'nearest' });
}

/* ── vue index ── */
function buildIndexCell(cat) {
  const grid = $('#idxGrid');
  if (!grid) { updateCounts(false); return; }          /* la liste est désormais des sphères */
  if (document.getElementById('cat-' + cat.id)) return;
  const art = document.createElement('article'); art.className = 'cat'; art.id = 'cat-' + cat.id;
  const tex = cat.error ? '<p class="c-desc">— ' + esc(cat.error) + '</p>' :
    cat.entries.map(e => '<button class="tex" data-cat="' + cat.id + '" data-entry="' + e.id + '" data-cursor="VIEW"><span class="t-sph"></span><span class="t-name">' + esc(entName(e)) + '</span><span class="t-price">' + esc(e.provider || '—') + '</span></button>').join('');
  art.innerHTML = '<button class="cat-head" data-cursor="OPEN"><span class="c-n">' + pad2(app.cats.indexOf(cat) + 1) + '</span><span class="c-sph"></span>' +
    '<span class="c-name">' + esc(catName(cat)) + '<small></small></span></button><div class="tex-row">' + tex + '</div>';
  grid.appendChild(art);
  const head = $('.cat-head', art), repEl = $('.c-sph', art), texEls = $$('.tex', art);
  head._cat = cat;
  /* la texture affichée est repérée dans l'index, même si sa case arrive après */
  const cur = app.entry;
  texEls.forEach((el, k) => el.classList.toggle('on', cat === app.cat && !!cur && cat.entries[k] === cur));
  if (indexScene) {
    const rep = indexScene.add(repEl, cat.id === 'metal'); rep.kind = 'rep'; cat.ball = rep; head._ball = rep;
    cat.entries.forEach((e, i) => {
      const b = indexScene.add($('.t-sph', texEls[i]), cat.id === 'metal'); b.kind = 'tex'; e.ball = b; texEls[i]._ball = b; texEls[i]._entry = e;
      queueTex(() => smallBase(e).then(txr => b.setTexture(txr)).catch(() => {}));
    });
    if (cat.entries[0]) queueTex(() => smallBase(cat.entries[0]).then(txr => rep.setTexture(txr)).catch(() => {}));
    indexScene.invalidate();
    if (app.idxOpen) indexScene.popPending();
  } else {
    cat.entries.forEach((e, i) => { const th = thumbOf(e); if (th) texEls[i].firstChild.style.backgroundImage = 'url("' + th + '")'; });
    const th = thumbOf(cat.entries[0]); if (th) repEl.style.backgroundImage = 'url("' + th + '")';
  }
  updateCounts(false);
}
function rebuildIndex() {
  const grid = $('#idxGrid'); if (!grid) return;
  $$('.cat', grid).forEach(a => a.remove());
  if (indexScene) indexScene.clear();
  app.cats.filter(c => c.loaded).forEach(c => buildIndexCell(c));
}
/* Les cases de toutes les catégories, l'une après l'autre (la case d'une
   catégorie déjà ouverte n'existait pas encore : buildIndexCell la crée). */
function loadOtherCategories() {          /* lecture parallèle, construction dans l'ordre */
  return Promise.all(app.cats.map(c => ensureCategory(c))).then(() => { app.cats.forEach(c => buildIndexCell(c)); });
}
function updateCounts(anim) {
  const tot = app.cats.reduce((s, c) => s + (c.entries ? c.entries.length : 0), 0);
  const maps = app.cats.reduce((s, c) => s + (c.entries || []).reduce((a, e) => a + e.present, 0), 0);
  const files = app.cats.filter(c => c.loaded).length;
  app.total = tot; app.maps = maps;
  const src = $('#srcLine');
  if (src) src.innerHTML = t('src') + ' — <b>data/manifest.json</b> → ' + (app.cat ? '<b>' + esc((app.cat.file || app.cat.id).split('/').pop()) + '</b> · #' + pad2((app.entry ? app.entry.index : 0) + 1) + ' ' + esc(app.entry ? entName(app.entry) : '') : '…') +
    ' <span>' + fmt(t('src_tail'), { e: tot, m: maps }) + '</span>';
  const ms = $('#menuSrc'); if (ms) ms.innerHTML = fmt(t('menu_src'), { n: files, e: tot, m: maps });
  const st = $$('.stat b'); if (st[0]) st[0].dataset.count = String(tot); if (st[1]) st[1].dataset.count = String(app.cats.length);
  if (anim && st[0] && st[0].textContent !== '0') $$('.stat b').forEach(b => FX.count(b, +b.dataset.count));
  const pt = $('#plateTotal'); if (pt) pt.textContent = pad2(tot);
  $$('.cat').forEach(a => { const c = app.catById(a.id.slice(4)); if (!c) return; const sm = $('.c-name small', a); if (sm) sm.textContent = (c.file || c.id).split('/').pop() + ' — ' + c.entries.length + ' ' + t('tex_unit'); });
}
function countStats() { $$('.stat b').forEach(b => FX.count(b, +b.dataset.count)); }
function openIndex() {
  if (app.idxOpen) return;
  if (app.listOpen) closeList();
  app.idxOpen = true;
  closeSearch(); const inp = $('#q'); if (inp) inp.blur();
  document.body.dataset.view = 'index';
  const v = $('#idx'); v.setAttribute('aria-hidden', 'false'); $('#backBtn').setAttribute('aria-expanded', 'true');
  FX.viewName(t('view_index')); tone('sheet');
  $$('.m-link').forEach(b => b.classList.toggle('on', b.dataset.act === 'index'));
  gsap.killTweensOf(v); gsap.set(v, { clipPath: 'inset(0 0 100% 0)' });
  app.idxAnim = true;
  gsap.to(v, { clipPath: 'inset(0 0 0% 0)', duration: REDUCED ? 0.01 : 0.9, ease: 'power4.inOut', onComplete: () => { app.idxAnim = false; syncStages(); } });   /* la vue descend comme un rideau */
  const d = REDUCED ? 0 : 0.35, rv = $$('.rv', v), sp = $('.split', v);
  rv.forEach((x, i) => { x.classList.remove('in'); gsap.delayedCall(d + i * 0.07, () => x.classList.add('in')); });
  if (sp) { sp.classList.remove('in'); gsap.delayedCall(d, () => sp.classList.add('in')); }
  buildSphereList(d + 0.25);
  if (!REDUCED) gsap.fromTo($$('.sph-group', v), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, delay: d + 0.1, clearProps: 'opacity,transform' });
  v.scrollTop = 0;
  syncStages();
  gsap.delayedCall(d + 0.5, countStats);
}
function closeIndex() {
  if (!app.idxOpen) return; app.idxOpen = false;
  const v = $('#idx'); $('#backBtn').setAttribute('aria-expanded', 'false');
  FX.viewName(t('view_detail')); tone('detail');
  $$('.m-link').forEach(b => b.classList.toggle('on', b.dataset.act === 'detail'));
  gsap.killTweensOf(v);
  app.idxAnim = true;
  gsap.to(v, { clipPath: 'inset(0 0 100% 0)', duration: REDUCED ? 0.01 : 0.75, ease: 'power4.inOut',
    onComplete: () => { app.idxAnim = false; syncStages(); if (!app.idxOpen && !app.listOpen) { document.body.dataset.view = 'detail'; v.setAttribute('aria-hidden', 'true'); } } });
  syncStages();
}
function toggleIndex() { if (app.idxOpen) closeIndex(); else openIndex(); }
/* ── Liste des textures en sphères 3D (vue index, remplace l'index) ── */
function buildSphereList(delay) {
  const box = $('#sphList'); if (!box) return;
  if (indexScene) indexScene.clear();
  hovCell = null;
  const cats = app.cats.filter(c => c.entries && c.entries.length);
  box.innerHTML = cats.map(c =>
    '<section class="sph-group"><h3><i>' + pad2(app.cats.indexOf(c) + 1) + '</i>' + esc(catName(c)) +
    '<em>' + c.entries.length + ' ' + esc(t('tex_unit')) + '</em></h3><div class="sph-grid">' +
    c.entries.map(e => '<button class="sph-cell" data-cat="' + esc(c.id) + '" data-entry="' + esc(e.id) + '" data-cursor="VIEW" aria-label="' + esc(entName(e)) + '">' +
      '<span class="sph-ball"></span><span class="sph-name">' + esc(entName(e)) + '</span><span class="sph-prov">' + esc(e.provider || '—') + '</span></button>').join('') +
    '</div></section>').join('');
  $$('.sph-cell', box).forEach(el => {
    const c = app.catById(el.dataset.cat), e = c && c.entries.find(x => x.id === el.dataset.entry);
    if (!e) return;
    el._cat = c; el._entry = e;
    const sph = $('.sph-ball', el);
    if (indexScene) {
      const b = indexScene.add(sph, c.id === 'metal'); b.kind = 'tex'; el._ball = b;
      smallBase(e).then(tx => { if (b.grp.parent) b.setTexture(tx); }).catch(() => {});   /* vignette 192 px, directe */
    } else {                                                  /* sans WebGL : vignettes en cercle */
      sph.classList.add('fb'); const th = thumbOf(e); if (th) sph.style.backgroundImage = 'url("' + th + '")';
    }
  });
  placeSpheres();
  if (indexScene) indexScene.balls.forEach((b, i) => b.pop((delay || 0) + i * 0.025));   /* ressort 3D, en cascade */
}
/* place chaque sphère sur sa case (seulement si la scène a une taille réelle) */
function placeSpheres() {
  if (!indexScene) return;
  const r = indexScene.stage.cv.getBoundingClientRect();
  if (r.width <= 3 || r.height <= 3) return;
  indexScene.measure();
  indexScene.balls.forEach(b => b.pos.set(b.w.x, b.w.y, 0));
}
function sphereHover(el, on) {                                /* survol : la sphère accélère et s'incline */
  const b = el && el._ball; if (!b) return;
  b.materialize(on); b.tiltTo(on ? 0.55 : 0, on ? -0.45 : 0);
}
function openSphere(cat, e, ball) {                            /* clic : la sphère part, la texture s'ouvre en détail */
  if (ball) { ball.materialize(true); ball.fly(true); }
  setTimeout(() => { closeIndex(); setMode('material'); goTo(cat, e, { kind: 'full' }); }, REDUCED ? 0 : 420);
  setTimeout(() => { ball && ball.fly(false); }, 1700);
}


/* ── vue liste : toutes les textures, filtres et tri ── */
const LIST_SORTS = ['order', 'name', 'rating'];
function allEntries() {
  const out = [];
  app.cats.forEach(c => (c.entries || []).forEach(e => out.push({ c, e })));
  return out;
}
function listRow(x, i) {
  const { c, e } = x, cur = e === app.entry;
  return '<li><button class="lrow' + (cur ? ' on' : '') + '" data-cat="' + esc(c.id) + '" data-entry="' + esc(e.id) + '" data-cursor="VIEW"' +
    (cur ? ' aria-current="true"' : '') + '>' +
    '<span class="l-n">' + pad2(i + 1) + '</span>' +
    '<span class="l-th" data-th="' + esc(thumbOf(e)) + '"></span>' +
    '<span class="l-name"><b>' + esc(entName(e)) + '</b><small>' + esc(tx(e.desc) || '') + '</small></span>' +
    '<span class="l-cat c-hide">' + esc(catName(c)) + '</span>' +
    '<span class="l-maps c-hide">' + e.present + ' / 5</span>' +
    '<span class="l-tile c-hide">' + esc(e.tiling) + '</span>' +
    '<span class="l-prov">' + esc(e.provider || '—') + '</span>' +
    '<span class="l-rat c-hide">' + e.rating.toFixed(1) + '</span></button></li>';
}
function renderList() {
  const chips = $('#listCats'), sorts = $('#listSort'), rows = $('#listRows'), count = $('#listCount'), empty = $('#listEmpty');
  if (!chips || !rows) return;
  const all = allEntries();
  chips.innerHTML = '<button class="lchip" data-cat="all" aria-pressed="' + (app.listCat === 'all') + '">' + esc(t('list_all')) + ' <i>' + all.length + '</i></button>' +
    app.cats.map(c => '<button class="lchip" data-cat="' + esc(c.id) + '" aria-pressed="' + (app.listCat === c.id) + '">' +
      esc(catName(c)) + ' <i>' + (c.entries ? c.entries.length : 0) + '</i></button>').join('');
  sorts.innerHTML = LIST_SORTS.map(k => '<button class="lsort-b" data-sort="' + k + '" aria-pressed="' + (app.listSort === k) + '">' +
    esc(t('list_s_' + k)) + '</button>').join('');
  let items = all.filter(x => app.listCat === 'all' || x.c.id === app.listCat);
  const cmp = {
    name: (a, b) => entName(a.e).localeCompare(entName(b.e), LANG, { sensitivity: 'base' }),
    rating: (a, b) => b.e.rating - a.e.rating,
  }[app.listSort];
  if (cmp) items = items.slice().sort(cmp);
  rows.innerHTML = items.map((x, i) => listRow(x, i)).join('');
  $$('.l-th', rows).forEach(el => { const u = el.dataset.th; if (u) el.style.backgroundImage = 'url("' + u + '")'; });
  if (count) count.textContent = fmt(t('list_count'), { n: items.length });
  if (empty) empty.hidden = items.length > 0;
}
function openList() {
  if (app.listOpen) return;
  if (app.idxOpen) closeIndex();
  closeSearch(); const inp = $('#q'); if (inp) inp.blur();
  app.listOpen = true; renderList();
  document.body.dataset.view = 'list';
  const v = $('#list'); v.setAttribute('aria-hidden', 'false');
  FX.viewName(t('view_list')); tone('sheet');
  $$('.m-link').forEach(b => b.classList.toggle('on', b.dataset.act === 'list'));
  gsap.killTweensOf(v); gsap.set(v, { clipPath: 'inset(0 0 100% 0)' });
  app.listAnim = true;
  gsap.to(v, { clipPath: 'inset(0 0 0% 0)', duration: REDUCED ? 0.01 : 0.9, ease: 'power4.inOut', onComplete: () => { app.listAnim = false; syncStages(); } });
  const d = REDUCED ? 0 : 0.35, rv = $$('.rv', v), sp = $('.split', v);
  rv.forEach((x, i) => { x.classList.remove('in'); gsap.delayedCall(d + i * 0.07, () => x.classList.add('in')); });
  if (sp) { sp.classList.remove('in'); gsap.delayedCall(d, () => sp.classList.add('in')); }
  if (!REDUCED) gsap.fromTo($$('#listRows .lrow', v), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.025, delay: d + 0.2, clearProps: 'opacity,transform' });
  syncStages();
}
function closeList() {
  if (!app.listOpen) return; app.listOpen = false;
  const v = $('#list');
  FX.viewName(t('view_detail')); tone('detail');
  $$('.m-link').forEach(b => b.classList.toggle('on', b.dataset.act === 'detail'));
  gsap.killTweensOf(v);
  app.listAnim = true;
  gsap.to(v, { clipPath: 'inset(0 0 100% 0)', duration: REDUCED ? 0.01 : 0.75, ease: 'power4.inOut',
    onComplete: () => { app.listAnim = false; syncStages(); if (!app.listOpen && !app.idxOpen) { document.body.dataset.view = 'detail'; v.setAttribute('aria-hidden', 'true'); } } });
  syncStages();
}
function toggleList() { if (app.listOpen) closeList(); else openList(); }
function pick(cat, e, ball) {                   /* choisir une texture dans l'index */
  if (!e) return;
  if (ball) { ball.materialize(true); ball.fly(true); }
  setTimeout(() => { closeIndex(); goTo(cat, e, { kind: 'full' }); }, REDUCED ? 0 : 420);
  setTimeout(() => { ball && ball.fly(false); }, 1700);
}
function relabel() {                            /* changement de langue */
  applyLang(); FX.vind();
  renderDetail('still');
  rebuildIndex(); if (app.idxOpen) buildSphereList(0); renderList(); FX.viewName(t(app.listOpen ? 'view_list' : app.idxOpen ? 'view_index' : 'view_detail'));
  if (app.q.trim()) renderSearch();
  if (!REDUCED) gsap.fromTo('[data-i18n]', { opacity: 0.15 }, { opacity: 1, duration: 0.5, stagger: 0.012, overwrite: 'auto', clearProps: 'opacity' });
  FX.toast(t('toast_lang'));
}
function setAnim(mode) {                        /* Complètes / Apaisées */
  REDUCED = mode === 'calm';
  document.body.classList.toggle('calm', REDUCED);
  try { localStorage.setItem('ta-anim', mode); } catch (e) { /* stockage refusé */ }
  const am = $('#animMenu'); if (am) { am.dataset.anim = mode; $$('button', am).forEach(b => b.classList.toggle('on', b.dataset.anim === mode)); }
  FX.toast(REDUCED ? t('toast_anim_calm') : t('toast_anim_full'));
}

/* ═══════════════════════════════════ 7b. thème clair / sombre ═══════════
   Les jetons CSS basculent (html[data-theme]) ; ici : persistance, bouton,
   méta theme-color, et les deux réglages 3D qui suivent (poussière, ton
   de la page). Thème clair par défaut — le sombre est un choix mémorisé. */
function currentTheme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
function setTheme(mode, save, quiet) {
  const dark = mode === 'dark';
  if (dark) document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
  const mt = document.querySelector('meta[name="theme-color"]');
  if (mt) mt.setAttribute('content', dark ? '#101014' : '#E5E5E5');
  const tb = $('#themeBtn'); if (tb) { tb.setAttribute('aria-pressed', dark ? 'true' : 'false'); tb.title = t('sx_t_theme'); }
  if (save !== false) { try { localStorage.setItem('ta-theme', dark ? 'dark' : 'light'); } catch (e) { /* stockage refusé */ } }
  if (hero && hero.dustU) hero.dustU.uColor.value.setRGB(dark ? 0.62 : 0.035, dark ? 0.585 : 0.033, dark ? 0.545 : 0.03);
  if (FX.ov && FX.ov.id === 'sheetExport') sxUpdate();   /* la fiche ouverte suit le thème */
  if (!quiet) {
    tone(app.idxOpen || app.listOpen ? 'sheet' : 'detail');
    FX.toast(dark ? t('toast_theme_dark') : t('toast_theme_light'));
  }
}
function toggleTheme() { setTheme(currentTheme() === 'dark' ? 'light' : 'dark'); }

/* ═══════════════════════════════ 7c. export — fiche matière ═════════════
   La texture affichée, posée comme une planche imprimable : rendu réel de
   la matière (capture du moteur WebGL, repli 2D sans 3D), nom, données,
   cinq cartes PBR. Papier A4 ou A3, portrait ou paysage, 300 ou 600 DPI ;
   PNG avec ou sans fond, ou PDF d'une page (JPEG intégré, écrit à la main
   comme l'archive ZIP — aucune bibliothèque, aucune requête). */
const SX_MM = { a4: [210, 297], a3: [297, 420] };           /* mm, portrait */
const SX_PDF = { a4: [595, 842], a3: [842, 1191] };          /* points */
const sxState = { paper: 'a4', orient: 'p', dpi: 300, bg: true, maps: {}, cap: null, capSize: 0 };
const sxImgCache = new Map();
let sxToken = 0;

function sxDims(preview) {
  const mm = SX_MM[sxState.paper] || SX_MM.a4, K = sxState.dpi / 25.4;
  let W = Math.round(mm[0] * K), H = Math.round(mm[1] * K);
  if (sxState.orient === 'l') { W = Math.round(mm[1] * K); H = Math.round(mm[0] * K); }
  if (preview) { const s = Math.min(1, 1440 / Math.max(W, H)); W = Math.round(W * s); H = Math.round(H * s); }
  return { W, H };
}
function sxLoadImg(src) {
  return new Promise(res => {
    if (!src) return res(null);
    if (sxImgCache.has(src)) return res(sxImgCache.get(src));
    const im = new Image();
    im.onload = () => { sxImgCache.set(src, im); res(im); };
    im.onerror = () => res(null);
    im.src = src;
  });
}
/* Capture du rendu héros : le canvas est redimensionné le temps d'une image,
   rendu, copié dans un canvas 2D, puis rendu à sa taille d'écran — le tout
   dans la même tâche, sans que l'écran ne s'en aperçoive. */
function sxHeroCapture(size) {
  if (!hero || !hero.stage || !hero.stage.ok || !hero.stage.w) return null;
  try {
    const st = hero.stage, r = hero.r, cv = r.domElement;
    const w0 = st.w, h0 = st.h, pr0 = r.getPixelRatio(), a0 = hero.cam.aspect;
    r.setPixelRatio(1);
    r.setSize(size, size, false);
    hero.cam.aspect = 1; hero.cam.updateProjectionMatrix();
    r.render(hero.scene, hero.cam);
    const out = document.createElement('canvas'); out.width = out.height = size;
    out.getContext('2d').drawImage(cv, 0, 0, size, size);
    r.setPixelRatio(pr0); r.setSize(w0, h0, false);
    hero.cam.aspect = a0; hero.cam.updateProjectionMatrix();
    r.render(hero.scene, hero.cam);
    return out;
  } catch (e) { console.warn('[texture] capture héros :', e); return null; }
}
/* Taille de capture utile : la sphère dessinée, en pixels, au pire réglage. */
function sxNeedPx() {
  const K = sxState.dpi / 25.4, dmm = sxState.paper === 'a3' ? 170 : 132;
  return Math.round(Math.min(4096, dmm * K));
}
function sxEnsureCapture() {
  const need = sxNeedPx();
  if (sxState.cap && sxState.capSize >= need) return;
  const out = sxHeroCapture(need);
  if (!out) { sxState.cap = null; sxState.capSize = 0; return; }
  sxState.cap = out; sxState.capSize = need;
}
function sxPalette() {
  const cs = getComputedStyle(document.documentElement);
  const v = n => (cs.getPropertyValue(n) || '').trim() || '#000';
  return { paper: v('--paper'), card: v('--card'), sand: v('--sand'), ink: v('--ink'), ink2: v('--ink2'),
    mut: v('--mut'), dim: v('--dim'), hair: v('--hair'), orange: v('--orange'),
    dark: document.documentElement.getAttribute('data-theme') === 'dark' };
}
const SX_MONO = '"SFMono-Regular",ui-monospace,Menlo,Consolas,monospace';
const SX_SANS = '"Helvetica Neue",Helvetica,Arial,sans-serif';
/* Repli sans WebGL : la matière dessinée à la main — cercle, albedo, ombrage. */
function sx2DSphere(ctx, img, cx, cy, r, P) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
  if (img) {
    const s = Math.max(2 * r / img.width, 2 * r / img.height);
    ctx.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2, img.width * s, img.height * s);
  } else { ctx.fillStyle = P.sand; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  const g = ctx.createRadialGradient(cx - r * 0.42, cy - r * 0.48, r * 0.1, cx, cy, r * 1.06);
  g.addColorStop(0, 'rgba(255,255,255,0.32)');
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(0.78, 'rgba(10,10,10,0.10)');
  g.addColorStop(1, 'rgba(10,10,10,0.40)');
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  ctx.restore();
  ctx.strokeStyle = P.hair; ctx.lineWidth = Math.max(1, r * 0.01);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
}
function sxWrap(ctx, text, maxW, maxLines) {
  const words = String(text).split(/\s+/), lines = []; let cur = '';
  for (let i = 0; i < words.length; i++) {
    const next = cur ? cur + ' ' + words[i] : words[i];
    if (ctx.measureText(next).width <= maxW || !cur) cur = next;
    else { lines.push(cur); cur = words[i]; if (lines.length === maxLines) break; }
  }
  if (lines.length < maxLines && cur) lines.push(cur);
  else if (lines.length === maxLines && cur) lines[maxLines - 1] += '…';
  return lines;
}
/* La planche. mm() dessine en millimètres du papier — A4 et A3 partagent
   la même composition, seule l'échelle change. */
function sxRender(cv, W, H, opts) {
  const e = app.entry, c = app.cat;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  const P = sxPalette();
  const land = sxState.orient === 'l';
  const U = W / (land ? (SX_MM[sxState.paper] || SX_MM.a4)[1] : (SX_MM[sxState.paper] || SX_MM.a4)[0]);
  const mm = v => v * U;
  const setLS = v => { try { ctx.letterSpacing = v + 'px'; } catch (err) { /* non soutenu */ } };
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; setLS(0);

  if (opts.bg) { ctx.fillStyle = P.paper; ctx.fillRect(0, 0, W, H); }

  /* en-tête */
  const M = mm(15), headY = mm(11);
  ctx.fillStyle = P.mut; ctx.font = '500 ' + mm(3.1) + 'px ' + SX_MONO; setLS(mm(0.55));
  ctx.fillText('TUNISIAN ASSET — PBR TEXTURE LIBRARY', M, headY);
  ctx.textAlign = 'right';
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '.');
  ctx.fillText((LANG === 'fr' ? 'FICHE MATIÈRE' : LANG === 'de' ? 'MATERIALBLATT' : 'MATERIAL SHEET') + ' · ' + dateStr, W - M, headY);
  ctx.textAlign = 'left'; setLS(0);
  ctx.fillStyle = P.ink; ctx.fillRect(M, headY + mm(4), W - 2 * M, Math.max(1, mm(0.55)));

  /* pied de page — deux lignes, sans chevauchement */
  const footH = mm(16), footY = H - footH;
  ctx.fillStyle = P.ink; ctx.fillRect(M, footY, W - 2 * M, Math.max(1, mm(0.35)));
  ctx.fillStyle = P.orange; ctx.fillRect(M, footY + mm(4.4), mm(3), mm(3));
  ctx.fillStyle = P.ink2; ctx.font = '500 ' + mm(2.7) + 'px ' + SX_MONO; setLS(mm(0.4));
  ctx.fillText('TUNISIAN ASSET® — STUDIO 3D · TUNIS', M + mm(5.4), footY + mm(6.9));
  ctx.textAlign = 'right';
  ctx.fillText(String(sxState.paper || 'a4').toUpperCase() + ' ' + (land ? (LANG === 'fr' ? 'PAYSAGE' : LANG === 'de' ? 'QUERFORMAT' : 'LANDSCAPE') : (LANG === 'de' ? 'HOCHFORMAT' : 'PORTRAIT')) + ' — ' + sxState.dpi + ' DPI', W - M, footY + mm(6.9));
  ctx.textAlign = 'left'; ctx.fillStyle = P.dim; ctx.font = '500 ' + mm(2.3) + 'px ' + SX_MONO;
  ctx.fillText(LANG === 'fr' ? 'GÉNÉRÉ DANS LE NAVIGATEUR — RIEN N’EST ENVOYÉ' : LANG === 'de' ? 'IM BROWSER GERENDERT — NICHTS WIRD GESENDET' : 'RENDERED IN THE BROWSER — NOTHING UPLOADED', M + mm(5.4), footY + mm(11.4));
  ctx.textAlign = 'right';
  ctx.fillText('N 36.8065° — E 10.1815°', W - M, footY + mm(11.4));
  ctx.textAlign = 'left'; setLS(0);

  const top = headY + mm(8), zoneH = footY - mm(6) - top, zoneW = W - 2 * M;
  if (!e || !c) return;

  const name = entName(e).toUpperCase();
  const gIdx = pad2(globalIndex(e));
  const specPairs = [
    [t('f_cat'), catName(c)],
    [t('f_res'), selResLab() + ' — ' + selResPx()],
    [t('f_maps'), (e.present + e.xcount) + ' / ' + (5 + e.xcount)],
    [t('f_tiling'), e.tiling || '—'],
    [t('f_rating'), e.rating.toFixed(1) + ' / 5'],
    [t('f_pop'), t('pop_' + e.pop)],
    [t('provider'), e.provider || '—']
  ];

  const drawKicker = (x, y) => {
    ctx.fillStyle = P.orange; ctx.fillRect(x, y - mm(2.6), mm(2.6), mm(2.6));
    ctx.fillStyle = P.ink2; ctx.font = '500 ' + mm(2.7) + 'px ' + SX_MONO; setLS(mm(0.5));
    ctx.fillText('( ' + String(catName(c)).toUpperCase() + ' — Nº ' + pad2(e.index + 1) + ' / ' + pad2(c.entries.length) + ' )', x + mm(4.6), y);
    setLS(0);
  };
  const titleFit = maxW => {
    const words = name.split(/\s+/);
    const L1 = words[0] || name, L2 = words.slice(1).join(' ') || String(catName(c)).toUpperCase();
    ctx.font = '800 100px ' + SX_SANS;
    const w1 = ctx.measureText(L1).width, w2 = ctx.measureText(L2).width;
    return { L1, L2, maxW, size: Math.min(mm(13), 100 * (maxW - mm(2)) / Math.max(w1, w2)) };
  };
  const drawTitle = (x, y, fit) => {
    ctx.font = '800 ' + fit.size + 'px ' + SX_SANS; setLS(-fit.size * 0.02);
    ctx.fillStyle = P.ink;
    ctx.fillText(fit.L1, x, y + fit.size * 0.82);
    const w2px = ctx.measureText(fit.L2).width;
    if (w2px <= fit.maxW - mm(2)) { ctx.strokeStyle = P.ink; ctx.lineWidth = Math.max(1, fit.size * 0.026); ctx.strokeText(fit.L2, x, y + fit.size * 1.74); }
    else ctx.fillText(fit.L2, x, y + fit.size * 1.74);
    setLS(0);
    return fit.size * 2.05;
  };
  const drawDesc = (x, y, maxW) => {
    ctx.font = '300 ' + mm(3.3) + 'px ' + SX_SANS; ctx.fillStyle = P.mut;
    const lines = sxWrap(ctx, tx(e.desc) || t('dflt_desc'), maxW, 3);
    lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * mm(4.4)));
    return lines.length * mm(4.4);
  };
  const drawSpecs = (x, y, colsW, cols) => {
    const rows = Math.ceil(specPairs.length / cols), colW = colsW / cols, rowH = mm(9);
    specPairs.forEach((p, i) => {
      const col = i % cols, row = (i / cols) | 0, px = x + col * colW, py = y + row * rowH;
      ctx.fillStyle = P.dim; ctx.font = '500 ' + mm(2.4) + 'px ' + SX_MONO; setLS(mm(0.4));
      ctx.fillText(String(p[0]).toUpperCase(), px, py);
      setLS(0);
      ctx.fillStyle = P.ink; ctx.font = '300 ' + mm(4.2) + 'px ' + SX_SANS;
      ctx.fillText(sxWrap(ctx, String(p[1]), colW - mm(2), 1)[0] || '—', px, py + mm(4.8));
    });
    return rows * rowH;
  };
  const drawMaps = (x, y, w) => {
    const gap = mm(3.4), tile = (w - gap * 4) / 5, lab = mm(2.5);
    CH.forEach((ch, i) => {
      const tx0 = x + i * (tile + gap), im = sxState.maps[ch];
      if (im) ctx.drawImage(im, tx0, y, tile, tile);
      else {
        ctx.fillStyle = P.card; ctx.fillRect(tx0, y, tile, tile);
        ctx.strokeStyle = P.hair; ctx.lineWidth = Math.max(1, mm(0.25)); ctx.strokeRect(tx0, y, tile, tile);
        ctx.fillStyle = P.dim; ctx.font = '500 ' + mm(3) + 'px ' + SX_MONO; ctx.textAlign = 'center';
        ctx.fillText('—', tx0 + tile / 2, y + tile / 2 + mm(1)); ctx.textAlign = 'left';
      }
      ctx.fillStyle = P.mut; ctx.font = '500 ' + lab + 'px ' + SX_MONO; ctx.textAlign = 'center'; setLS(mm(0.35));
      ctx.fillText(String(t('map_' + ch)).toUpperCase(), tx0 + tile / 2, y + tile + mm(4.6));
      setLS(0); ctx.textAlign = 'left';
    });
    return tile + mm(7);
  };
  const drawSphere = (cx, cy, r) => {
    /* numéro géant derrière, comme le panneau */
    ctx.fillStyle = P.dark ? 'rgba(242,239,232,.05)' : 'rgba(10,10,10,.045)';
    ctx.font = '800 ' + r * 1.5 + 'px ' + SX_SANS; ctx.textAlign = 'center';
    ctx.fillText(gIdx, cx, cy + r * 0.55);
    ctx.textAlign = 'left';
    /* ombre au sol */
    ctx.save();
    try { ctx.filter = 'blur(' + mm(1.6) + 'px)'; } catch (err) { /* non soutenu */ }
    ctx.fillStyle = P.dark ? 'rgba(0,0,0,.55)' : 'rgba(10,10,10,.30)';
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.06, r * 0.74, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (sxState.cap) ctx.drawImage(sxState.cap, cx - r, cy - r, 2 * r, 2 * r);
    else sx2DSphere(ctx, sxState.maps.basecolor, cx, cy, r, P);
  };

  if (!land) {                                    /* portrait : la sphère puis le texte, empilés — la hauteur
                                                     de chaque bloc est budgétée pour que tout tienne dans la page */
    const fit = titleFit(zoneW);
    ctx.font = '300 ' + mm(3.3) + 'px ' + SX_SANS;
    const descLines = sxWrap(ctx, tx(e.desc) || t('dflt_desc'), zoneW * 0.94, 3).length;
    const specsH = Math.ceil(specPairs.length / 2) * mm(9);
    const mapTile = (zoneW * 0.8 - mm(3.4) * 4) / 5;
    const fixedH = mm(5.6) + fit.size * 2.05 + mm(3) + descLines * mm(4.4) + mm(5) + specsH + mm(4) + mapTile + mm(7.5);
    const d = clamp((zoneH - fixedH - mm(10)) / 2.1, mm(40), zoneW * 0.5);
    const sphCy = top + d + mm(4);
    drawSphere(W / 2, sphCy, d);
    const extra = Math.max(0, zoneH - fixedH - d * 2.1 - mm(10)) / 3;   /* l'air restant respire dans les écarts */
    let y = sphCy + d * 1.08 + mm(8);
    drawKicker(M, y); y += mm(5.6) + extra;
    y += drawTitle(M, y, fit);
    y += mm(3) + drawDesc(M, y, zoneW * 0.94) + mm(5) + extra;
    y += drawSpecs(M, y, zoneW, 2) + mm(4) + extra;
    drawMaps(M + zoneW * 0.1, y, zoneW * 0.8);
  } else {                                        /* paysage : la sphère à gauche, le texte et les cartes à droite */
    const leftW = zoneW * 0.44, rightX = M + leftW + mm(9), rightW = zoneW - leftW - mm(9);
    const d = Math.min(leftW * 0.92, (zoneH - mm(16)) / 2.1);
    drawSphere(M + leftW / 2, top + mm(2) + d, d);
    const fit = titleFit(rightW);
    let y = top + mm(2);
    drawKicker(rightX, y); y += mm(5.6);
    y += drawTitle(rightX, y, fit);
    y += mm(3) + drawDesc(rightX, y, rightW * 0.96) + mm(5);
    y += drawSpecs(rightX, y, rightW, 2) + mm(5);
    drawMaps(rightX, y, rightW);
  }
}
function sxUpdate() {
  const cv = $('#sxCanvas'), dims = $('#sxDims');
  if (!cv || !app.entry) return;
  cv.classList.toggle('no-bg', !sxState.bg);
  const { W, H } = sxDims(true);
  sxRender(cv, W, H, { bg: sxState.bg });
  const full = sxDims(false);
  if (dims) dims.innerHTML = esc(t(sxState.paper === 'a3' ? 'sx_a3mm' : 'sx_a4mm')) + ' — <b>' + full.W + ' × ' + full.H + '</b> px · <b>' + sxState.dpi + ' dpi</b>';
  const s = $('#sxPngSize'); if (s) s.textContent = full.W + '×' + full.H;
}
function openSheetExport() {
  if (!app.entry) { FX.toast(t('toast_empty'), true); return; }
  if (app.idxOpen) closeIndex();
  if (app.listOpen) closeList();
  FX.closeOv();
  if (hero) hero.commit();
  sxState.cap = null; sxState.capSize = 0; sxState.maps = {};
  const my = ++sxToken, e = app.entry;
  const nameEl = $('#sxName'); if (nameEl) nameEl.textContent = entName(e);
  sxEnsureCapture();                              /* capture synchrone, avant l'ouverture */
  Promise.all(CH.map(ch => sxLoadImg(e.maps[ch]))).then(imgs => {
    if (my !== sxToken) return;
    CH.forEach((ch, i) => { sxState.maps[ch] = imgs[i]; });
    FX.openOv($('#sheetExport'));
    sxUpdate();
  });
}
function sxFileName(ext) {
  return 'tunisian-asset_' + slug(entName(app.entry)) + '_' + (sxState.paper || 'a4') + '-' + (sxState.orient === 'l' ? 'landscape' : 'portrait') + '-' + sxState.dpi + 'dpi.' + ext;
}
function sxDownloadBlob(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 9000);
}
function sxDownloadPNG() {
  const { W, H } = sxDims(false);
  FX.toast(t('toast_sx_busy'));
  setTimeout(() => {
    try {
      const cv = document.createElement('canvas');
      sxRender(cv, W, H, { bg: sxState.bg });
      cv.toBlob(b => {
        if (!b) { FX.toast('PNG — ' + t('toast_dl_none'), true); return; }
        sxDownloadBlob(b, sxFileName('png'));
        FX.toast(fmt(t('toast_sx_dl'), { f: sxFileName('png') }));
      }, 'image/png');
    } catch (err) { console.warn('[texture] export PNG :', err); FX.toast(String(err.message || err), true); }
  }, 60);
}
/* PDF minimal, une page : le JPEG emplit la page A4/A3 aux points près —
   même écriture manuelle que l'archive ZIP (objets + xref + trailer). */
function sxBuildPDF(u8, w, h, PW, PH) {
  const enc = new TextEncoder(), parts = [], offs = [];
  let off = 0;
  const push = b => { const u = b instanceof Uint8Array ? b : enc.encode(b); parts.push(u); const o = off; off += u.length; return o; };
  push('%PDF-1.4\n');
  offs[1] = push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  offs[2] = push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  offs[3] = push('3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n');
  const content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im1 Do Q\n';
  offs[4] = push('4 0 obj\n<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\nendobj\n');
  offs[5] = push('5 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + u8.length + ' >>\nstream\n');
  push(u8);
  push('\nendstream\nendobj\n');
  const xref = off;
  let x = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) x += ('0000000000' + offs[i]).slice(-10) + ' 00000 n \n';
  push(x + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  let total = 0; parts.forEach(p => total += p.length);
  const out = new Uint8Array(total); let pos = 0;
  parts.forEach(p => { out.set(p, pos); pos += p.length; });
  return new Blob([out], { type: 'application/pdf' });
}
function sxDownloadPDF() {
  const { W, H } = sxDims(false);
  const pts = SX_PDF[sxState.paper] || SX_PDF.a4;
  const PW = sxState.orient === 'l' ? pts[1] : pts[0], PH = sxState.orient === 'l' ? pts[0] : pts[1];
  FX.toast(t('toast_sx_busy'));
  setTimeout(() => {
    try {
      const cv = document.createElement('canvas');
      sxRender(cv, W, H, { bg: true });           /* le PDF garde toujours son fond */
      cv.toBlob(jb => {
        if (!jb) { FX.toast('PDF — ' + t('toast_dl_none'), true); return; }
        jb.arrayBuffer().then(buf => {
          const u8 = new Uint8Array(buf);
          sxDownloadBlob(sxBuildPDF(u8, W, H, PW, PH), sxFileName('pdf'));
          FX.toast(fmt(t('toast_sx_dl'), { f: sxFileName('pdf') }));
        });
      }, 'image/jpeg', 0.92);
    } catch (err) { console.warn('[texture] export PDF :', err); FX.toast(String(err.message || err), true); }
  }, 60);
}

/* ── volets ── */
function openMenu() { closeSearch(); const inp = $('#q'); if (inp) inp.blur(); FX.closeOv(); FX.openOv($('#menu'), 'menu'); }

/* ── événements ── */
function bindUI() {
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };
  on('#zin', 'click', () => hero && hero.zoomBy(1));
  on('#zout', 'click', () => hero && hero.zoomBy(-1));
  /* thème clair / sombre + export de la fiche matière */
  on('#themeBtn', 'click', toggleTheme);
  on('#sxPaper', 'click', e => {
    const b = e.target.closest('button[data-paper]'); if (!b) return;
    sxState.paper = b.dataset.paper;
    $$('button', $('#sxPaper')).forEach(x => x.classList.toggle('on', x === b));
    sxEnsureCapture(); sxUpdate();
  });
  on('#sxOrient', 'click', e => {
    const b = e.target.closest('button[data-orient]'); if (!b) return;
    sxState.orient = b.dataset.orient;
    $$('button', $('#sxOrient')).forEach(x => x.classList.toggle('on', x === b));
    sxUpdate();
  });
  on('#sxDpi', 'click', e => {
    const b = e.target.closest('button[data-dpi]'); if (!b) return;
    sxState.dpi = +b.dataset.dpi || 300;
    $$('button', $('#sxDpi')).forEach(x => x.classList.toggle('on', x === b));
    sxEnsureCapture(); sxUpdate();
  });
  on('#sxBgCheck', 'change', e => { sxState.bg = e.target.checked; sxUpdate(); });
  $$('[data-sxclose]').forEach(b => b.addEventListener('click', () => FX.closeOv()));
  on('#sxPngBtn', 'click', sxDownloadPNG);
  on('#sxPdfBtn', 'click', sxDownloadPDF);
  $$('.vword').forEach(v => v.addEventListener('click', () => setMode(v.dataset.mode)));
  on('#shapeBtn', 'click', shapeCycle);
  /* cartes 2D + résolution de sortie */
  on('#mvGrid', 'click', e => { const b = e.target.closest('.mv-tile'); if (b && !b.classList.contains('off')) openMapZoom(b.dataset.ch); });
  $$('[data-mapclose]').forEach(b => b.addEventListener('click', closeMapZoom));
  on('#resSel', 'click', e => { const b = e.target.closest('button[data-res]'); if (b) setRes(b.dataset.res); });
  on('#sPrev', 'click', () => step(-1));
  on('#sNext', 'click', () => step(1));
  on('#backBtn', 'click', toggleIndex);
  on('#idxClose', 'click', closeIndex);
  on('#sphList', 'click', e => { const c = e.target.closest('.sph-cell'); if (c && c._entry) openSphere(c._cat, c._entry, c._ball); });
  on('#sphList', 'pointerover', e => {
    const c = e.target.closest ? e.target.closest('.sph-cell') : null; if (c === hovCell) return;
    if (hovCell) sphereHover(hovCell, false); hovCell = c; if (c) sphereHover(c, true);
  });
  on('#sphList', 'pointerleave', () => { if (hovCell) sphereHover(hovCell, false); hovCell = null; });
  on('#listClose', 'click', closeList);
  on('#listCats', 'click', e => { const b = e.target.closest('.lchip'); if (b) { app.listCat = b.dataset.cat; renderList(); } });
  on('#listSort', 'click', e => { const b = e.target.closest('.lsort-b'); if (b) { app.listSort = b.dataset.sort; renderList(); } });
  on('#listRows', 'click', e => {
    const b = e.target.closest('.lrow'); if (!b) return;
    const c = app.catById(b.dataset.cat), en = c && (c.entries || []).find(x => x.id === b.dataset.entry);
    if (en) { closeList(); goTo(c, en, { kind: 'full' }); }
  });

  /* téléchargement : le lien fait le travail, on ajoute le retour */
  on('#dlBtn', 'click', e => {
    if (!app.entry) { e.preventDefault(); FX.toast(t('toast_dl_none'), true); return; }
    if (!app.entry.material.pack) {                                   /* demo : archive construite ici */
      if (app.entry.maps && app.entry.maps.basecolor) { e.preventDefault(); demoDownload(app.entry, app.cat); dlFeedback(); return; }
      e.preventDefault(); FX.toast(t('toast_dl_none'), true); return;
    }
    dlFeedback();
  });

  /* recherche */
  const inp = $('#q'), list = $('#results');
  if (inp && list) {
    inp.addEventListener('input', () => { app.q = inp.value; renderSearch(); });
    inp.addEventListener('focus', () => { if (app.q.trim()) renderSearch(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); searchSel(app.sel + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); searchSel(app.sel - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); if (app.hits.length) pickSearch(app.sel < 0 ? 0 : app.sel); }
      else if (e.key === 'Escape') { e.preventDefault(); inp.blur(); closeSearch(); }
    });
    inp.addEventListener('blur', () => closeSearch());
    list.addEventListener('mousedown', e => e.preventDefault());          /* le champ garde le focus */
    list.addEventListener('click', e => { const b = e.target.closest('.res'); if (b) pickSearch(+b.dataset.i); });
    list.addEventListener('pointerover', e => { const b = e.target.closest('.res'); if (b) searchSel(+b.dataset.i); });
  }

  /* index : choisir une texture ou une catégorie, survols */
  const idx = $('#idx');
  if (idx) {
    idx.addEventListener('click', e => {
      const tex = e.target.closest('.tex');
      if (tex) { const cat = app.catById(tex.dataset.cat), en = cat && cat.entries.find(x => x.id === tex.dataset.entry); pick(cat, en, tex._ball); return; }
      const head = e.target.closest('.cat-head');
      if (head && head._cat) { if (head._cat.entries.length) pick(head._cat, head._cat.entries[0], head._ball); else FX.toast(t('toast_empty'), true); }
    });
    if (FINE) {
      idx.addEventListener('pointerover', e => { const tg = e.target.closest('.tex, .cat-head'); if (tg && tg._ball && !tg._ball.hover) tg._ball.materialize(true); });
      idx.addEventListener('pointermove', e => {
        const tg = e.target.closest('.tex, .cat-head'); if (!tg || !tg._ball) return; const r = tg.getBoundingClientRect();
        tg._ball.tiltTo(((e.clientY - r.top) / r.height - 0.5) * -0.5, ((e.clientX - r.left) / r.width - 0.5) * 0.6);
      });
      idx.addEventListener('pointerout', e => { const tg = e.target.closest('.tex, .cat-head'); if (tg && tg._ball && !tg.contains(e.relatedTarget)) { tg._ball.materialize(false); tg._ball.tiltTo(0, 0); } });
    }
    let lastY = 0, lastT = 0;
    idx.addEventListener('scroll', () => {               /* la vue défile : les sphères suivent, et glissent un peu */
      if (!indexScene) return; indexScene.invalidate();
      const now = performance.now(), y = idx.scrollTop, k = clamp((y - lastY) / Math.max(8, now - lastT) * 0.9, -1, 1);
      lastY = y; lastT = now;
      indexScene.balls.forEach((b, i) => { b.parT = k * (i % 2 ? 0.16 : -0.16); });
    }, { passive: true });
  }

  /* menu, langue, animations, commande */
  on('#burger', 'click', openMenu);
  on('#menuClose', 'click', () => FX.closeOv());
  $$('.m-link').forEach(b => b.addEventListener('click', () => {
    const act = b.dataset.act; FX.closeOv();
    setTimeout(() => {
      if (act === 'index') openIndex(); else if (act === 'list') openList(); else if (act === 'detail') { closeIndex(); closeList(); }
      else if (act === 'search') { closeIndex(); closeList(); focusSearch(); }
    }, REDUCED ? 0 : 260);
  }));
  $$('#langMenu button').forEach(b => b.addEventListener('click', () => { if (b.dataset.lang !== LANG) { LANG = b.dataset.lang; try { localStorage.setItem('ta-lang', LANG); } catch (e) { /* stockage refusé */ } relabel(); } }));
  $$('#animMenu button').forEach(b => b.addEventListener('click', () => { if ((b.dataset.anim === 'calm') !== REDUCED) setAnim(b.dataset.anim); }));
  $$('[data-close]').forEach(b => b.addEventListener('click', () => FX.closeOv()));
  addEventListener('resize', () => { clearTimeout(app._rt); app._rt = setTimeout(() => { FX.vind(); if (indexScene) indexScene.invalidate(); }, 160); });

  /* clavier */
  addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') { if (e.key === 'Escape' && FX.ov) FX.closeOv(); return; }   /* la recherche a ses propres touches */
    if (e.key === 'Escape') { if (FX.ov) FX.closeOv(); else if (app.listOpen) closeList(); else closeIndex(); return; }
    if (FX.ov || document.body.classList.contains('mb-open')) return;
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { stepCat(-1); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { stepCat(1); e.preventDefault(); }
    else if (e.key === '/') { e.preventDefault(); closeIndex(); closeList(); focusSearch(); }
    else if (e.key === 'm' || e.key === 'M') openMenu();
    else if (e.key === 'l' || e.key === 'L') { LANG = LANG === 'fr' ? 'en' : LANG === 'en' ? 'de' : 'fr'; try { localStorage.setItem('ta-lang', LANG); } catch (err) { /* stockage refusé */ } relabel(); }
    else if (e.key === 'i' || e.key === 'I') toggleIndex();
    else if (e.key === 't' || e.key === 'T') toggleList();
    else if (e.key === 'e' || e.key === 'E') openSheetExport();
    else if (e.key === 'd' || e.key === 'D') toggleTheme();
    else if (e.key === '?') FX.toast(t('toast_keys'));
  });
  addEventListener('hashchange', route);
}

/* ── démarrage ── */
function finishBoot() {
  if (app.booted) return; app.booted = true;
  FX.prog(100, t('l_start'));
  const hp = $('#hudPts'); if (hp) hp.textContent = hero ? (hero.N > 999 ? Math.round(hero.N / 100) / 10 + 'K' : String(hero.N)) : '0';
  const hud0 = $('#hudMode'); if (hud0 && !hero) hud0.textContent = t('hud_off');
  FX.viewName(t('view_detail'));
  setTimeout(() => {
    $('#loader').classList.add('done');                          /* rideaux */
    document.body.classList.remove('locked');
    FX.vind();
    if (hero) hero.intro();
    FX.intro();
    const reveal = () => { $$('#rGrid .f').forEach(f => f.classList.add('in')); };
    if (!REDUCED) {                                              /* première lecture du panneau */
      gsap.timeline({ delay: 0.35 })
        .fromTo(['#tL1', '#tL2'], { yPercent: 112 }, { yPercent: 0, duration: 1, ease: 'power3.out', stagger: 0.1 })
        .fromTo('#tDesc', { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.4)
        .add(() => { FX.type($('#rkText'), kickText(), 22); }, 0.5)
        .add(reveal, 0.25);
    } else { reveal(); gsap.set(['#tL1', '#tL2'], { yPercent: 0 }); setKicker(kickText()); }
    setTimeout(() => $('#loader').classList.add('gone'), REDUCED ? 60 : 1150);
    /* demo : données embarquées dans la page */
    /* file:// : Chrome refuse les cartes en WebGL — on le dit, au lieu d'un affichage gris */
    /* demo : cartes embarquées en data URI — rien de bloqué en file:// */
    if (!hero) FX.toast(t('toast_none'), true);
  }, REDUCED ? 60 : 420);
}
function boot() {
  FX.init(); applyLang();
  setTheme(currentTheme(), false, true);          /* le bouton suit le thème mémorisé (silencieux) */
  let saved = null; try { saved = localStorage.getItem('ta-anim'); } catch (e) { /* stockage refusé */ }
  if (saved === 'calm') { REDUCED = true; document.body.classList.add('calm'); }
  const am = $('#animMenu'); if (am) { am.dataset.anim = REDUCED ? 'calm' : 'full'; $$('button', am).forEach(b => b.classList.toggle('on', (b.dataset.anim === 'calm') === REDUCED)); }
  if (!HAS3D) document.body.classList.add('no3d');
  const s1 = HAS3D ? Engine.add(new Stage($('#cv-hero'), $('#panelL'))) : null;
  if (s1 && s1.ok) hero = new Hero(s1);
  const s3 = HAS3D ? Engine.add(new Stage($('#cv-idx'), $('#idx'), true)) : null;
  indexScene = (s3 && s3.ok) ? new IndexScene(s3) : null;
  app.sHero = s1; app.sIdx = s3;
  if (s3) s3.active = false;                                     /* l'index est caché au départ */
  if (!hero) { document.body.classList.add('no3d'); $$('#cv-hero, #cv-idx').forEach(c => c.classList.add('dead')); }
  Engine.start();
  bindUI();
  rtBind();
  FX.prog(4, t('l_index'));
  readJSON(DATA_DIR + 'manifest.json').then(manifest => {
    app.cats = parseIndex(manifest);
    if (!app.cats.length) throw new Error('data/manifest.json : aucune catégorie');
    app.cats.forEach(c => { c.entries = []; c.loaded = false; });
    console.log('[texture] data/manifest.json —', app.cats.length, 'catégories :', app.cats.map(c => c.id).join(', '));
    FX.prog(12, t('l_file'));
    const m = /^#\/?([a-z0-9_]+)\/?([a-z0-9_]*)/i.exec(location.hash), first = (m && app.catById(m[1])) || app.cats[0];
    onTexLoad = () => { app.nTex++; FX.prog(12 + Math.min(app.nTex, 5) * 14, t('l_maps')); };
    return goTo(first, null, {}).then(() => { onTexLoad = null; return loadOtherCategories(); }).then(() => { if (/^#index/i.test(location.hash)) openIndex(); });
  }).catch(err => {
    /* bibliothèque illisible : le rideau du chargeur reste — message lisible
       au lieu d'un site vide (voir README : publier le site sur GitHub Pages). */
    console.error('[texture]', err);
    const s = $('#lstatus');
    if (s) s.textContent = (FILE_PROTO ? t('serve_hint') + ' — ' : t('l_err') + ' ') + (err.message || err);
    const bar = $('#lbar'); if (bar) bar.style.transform = 'scaleX(.05)';
    const ld = $('#loader'); if (ld) ld.classList.add('peek');
  });
}

/* Accès de contrôle (console, tests headless) : __TA.app, __TA.goTo(…). */
window.__TA = { app: app, errors: ERRS, search: searchAll, step: step, openIndex: openIndex, closeIndex: closeIndex, closeList: closeList, goTo: goTo, setMode: setMode, FX: FX, t: t, entName: entName, catName: catName, hero: () => hero,
  /* thème et export fiche matière (console, tests headless) */
  theme: { get: currentTheme, set: setTheme, toggle: toggleTheme },
  sheet: { state: sxState, dims: sxDims, render: (cv, W, H, bg) => sxRender(cv, W, H, { bg: bg !== false }), open: openSheetExport,
    png: sxDownloadPNG, pdf: sxDownloadPDF, buildPDF: sxBuildPDF, capture: sxHeroCapture },
  /* servis au module moodboard : paramètres de matière, décor d'éclairage */
  matParams: matParams, envFor: r => (HAS3D ? Env.bake(r) : null) };
boot();
})();
