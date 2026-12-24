/* ════════════════════════════════════════════════════════════
   app.js — Tunisian Asset · Modèles 3D.
   Drives the texture-library layout (same DOM, same classes):
   preloader, frame, custom cursor, detail view (hero 3D + right
   panel), index + list views, menu, search, toasts, i18n FR/EN.
   The options are for 3D models: format checkboxes (download),
   polygon density modes, CAD = DXF drawing view, ray tracing.
   ════════════════════════════════════════════════════════════ */
import { Viewer } from './viewer.js';
import { parseDXF, DXFView } from './dxf.js';

const $ = s => document.querySelector(s);
const $$ = (s, ctx) => [...(ctx || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const hasGsap = typeof window.gsap !== 'undefined';
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

function fmtInt(n) { return Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' '); }
function fmtMB(n) {
  if (!n || n <= 0) return '—';
  if (n < 1024 * 1024) return `${Math.round(n / 1024)}K`;
  return `${(n / 1048576).toFixed(1).replace('.', ',')}M`;
}
function fmtMBlong(n) {
  if (!n || n <= 0) return '—';
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
}

/* ────────────────────────────────────────────────────
   i18n — FR par défaut, EN via le menu
   ──────────────────────────────────────────────────── */
const I18N = {
  fr: {
    fr_lib: 'Modèles 3D', fr_keys: '← → modèles · / recherche · Y + zoom · R ray tracing',
    brand_sub: 'MODÈLES 3D — TUNIS',
    m_shaded: 'Ombré', m_polygon: 'Polygone', m_cad: 'CAO',
    ps_wire: 'Fil', ps_solid: 'Solide', ps_points: 'Points',
    rt_samp: 'Échantillons', rt_t: 'Ray tracing — rendu physique des matériaux',
    rt_t_on: 'Ray tracing activé — cliquez pour arrêter',
    dxf_hint: 'Glisser : déplacer · Molette : zoom · Double-clic : ajuster',
    dxf_layers: 'Calques', dxf_fit: 'Ajuster',
    dxf_note: 'Dessin technique 2D — DXF rendu dans le navigateur ; le DWG propriétaire reste au téléchargement.',
    search_ph: 'Rechercher un modèle',
    f_formats: 'Formats', rs_note_fmt: 'Cochez au moins un format — puis téléchargez',
    rs_note_sel: 'Sélection — {list} · {size}',
    f_tris: 'Triangles', f_verts: 'Sommets',
    f_dims: 'Taille L×P×H', f_weight: 'Poids total',
    f_mesh: 'Maillage', f_tex: 'Textures',
    mesh_one: '1 — maillage unique', mesh_many: '{n} — maillages',
    f_made: 'Fabricant', download: 'Télécharger', provider_open: 'Voir la source',
    p3_kicker: 'Liste', p3_t1: 'Tous les', p3_t2: 'modèles',
    p3_lead: 'Chaque modèle est présenté par son rendu 3D réel.',
    st_mod: 'Modèles multi-formats', st_tris: 'Triangles au total', st_fmt: 'Formats proposés',
    list_kicker: 'Liste', list_t1: 'Tous les', list_t2: 'modèles',
    list_lead: 'Tous les modèles de la bibliothèque. Cliquez une ligne pour l’ouvrir en détail.',
    list_col_name: 'Modèle', list_col_tris: 'Triangles', list_col_verts: 'Sommets',
    list_col_size: 'Poids', list_col_prov: 'Fabricant', list_col_fmt: 'Formats',
    list_empty: 'Aucun modèle pour l’instant.',
    m_detail: 'Détail', m_index: 'Index', m_list: 'Liste', m_search: 'Rechercher',
    m_lang: 'Langue', m_anim: 'Animations', anim_full: 'Complètes', anim_calm: 'Apaisées',
    theme: 'Mode sombre / Thème',
    view_detail: 'Détail', view_index: 'Index', view_list: 'Liste', view_cad: 'CAO',
    toast_loaded: 'Chargé — {n} triangles · {v} sommets',
    toast_dl: 'Téléchargement — {n} fichier{s} · {size}',
    toast_no_fmt: 'Cochez au moins un format.',
    toast_no_dxf: 'Pas de dessin DXF pour ce modèle — le DWG propriétaire reste au téléchargement.',
    toast_rt_on: 'Ray tracing — rendu physique en cours…',
    toast_rt_off: 'Ray tracing arrêté — retour au rendu raster.',
    toast_rt_cpu: 'Moteur GPU uniquement (WebGL2) — le CPU n’est pas disponible ici.',
    toast_rt_need: 'Activez d’abord la vue « Ombré ».',
    toast_err: 'Erreur — {msg}',
    loading: 'CHARGEMENT', parsing: 'ANALYSE',
    sort_name: 'Nom', sort_tris: 'Triangles', sort_weight: 'Poids',
    chip_all: 'Tous', models_unit: 'modèles',
    src_line: 'SOURCE — data/models.json → {n} modèles',
    dl_files: '{n} fichier{s}', group_lib: 'Bibliothèque',
    m_mood: 'Moodboards', mb_save: 'Moodboard +', mb_open: 'Moodboards',
    mb_reset: 'Vue initiale', mb_add: '+ Modèle', mb_export: 'Export PNG',
    mb_hud_l: 'CLIC GAUCHE', mb_hud_b: 'FOND · CLIC GAUCHE', mb_hud_r: 'CLIC DROIT', mb_hud_w: 'MOLETTE',
    mb_hud1: 'Sélectionner / Déplacer sur le mur', mb_hud2: 'Orbiter', mb_hud3: 'Pan', mb_hud4: 'Zoom',
    mb_wall: 'Finition du mur', mb_w1: 'Enduit Chaud', mb_w2: 'Blanc Mat', mb_w3: 'Ardoise', mb_w4: 'Travertin',
    mb_scene: 'Scène &amp; éclairage', mb_grid: 'Grille murale', mb_light: 'Angle lumière', mb_int: 'Intensité',
    mb_hint: 'Cliquez sur un modèle du mur pour l’ajuster — rotation, échelle, suppression.',
    mb_boards_h: 'Mes Moodboards', mb_new_name: 'Nom du nouveau moodboard…', mb_create: 'Créer',
    mb_add_h: 'Ajouter au Moodboard', mb_add_model: 'Modèle :', mb_add_board: 'Moodboard cible',
    mb_cancel: 'Annuler', mb_add_open: 'Ajouter &amp; Ouvrir', mb_pick_h: 'Ajouter un modèle au mur',
    mb_new_board: '＋ Nouvelle planche…', mb_n_items: '{n} modèle{s}',
    toast_mb_added: 'Ajouté au moodboard « {b} »', toast_mb_new: 'Moodboard « {b} » créé',
    toast_mb_del: 'Moodboard supprimé', toast_mb_empty: 'Le moodboard est vide — ajoutez des modèles avec « + Modèle ».'
  },
  en: {
    fr_lib: '3D Models', fr_keys: '← → models · / search · Y + zoom · R ray tracing',
    brand_sub: '3D MODELS — TUNIS',
    m_shaded: 'Shaded', m_polygon: 'Polygon', m_cad: 'CAD',
    ps_wire: 'Wire', ps_solid: 'Solid', ps_points: 'Points',
    rt_samp: 'Samples', rt_t: 'Ray tracing — physically based rendering',
    rt_t_on: 'Ray tracing on — click to stop',
    dxf_hint: 'Drag: pan · Wheel: zoom · Double-click: fit',
    dxf_layers: 'Layers', dxf_fit: 'Fit',
    dxf_note: '2D technical drawing — DXF rendered in the browser; the proprietary DWG stays in the downloads.',
    search_ph: 'Search a model',
    f_formats: 'Formats', rs_note_fmt: 'Check at least one format — then download',
    rs_note_sel: 'Selection — {list} · {size}',
    f_tris: 'Triangles', f_verts: 'Vertices',
    f_dims: 'Size W×D×H', f_weight: 'Total weight',
    f_mesh: 'Mesh', f_tex: 'Textures',
    mesh_one: '1 — single mesh', mesh_many: '{n} — meshes',
    f_made: 'Manufacturer', download: 'Download', provider_open: 'View source',
    p3_kicker: 'List', p3_t1: 'All the', p3_t2: 'models',
    p3_lead: 'Every model presented by its real 3D render.',
    st_mod: 'Multi-format models', st_tris: 'Triangles in total', st_fmt: 'Formats offered',
    list_kicker: 'List', list_t1: 'All the', list_t2: 'models',
    list_lead: 'Every model of the library. Click a row to open it in detail.',
    list_col_name: 'Model', list_col_tris: 'Triangles', list_col_verts: 'Vertices',
    list_col_size: 'Weight', list_col_prov: 'Manufacturer', list_col_fmt: 'Formats',
    list_empty: 'No model for now.',
    m_detail: 'Detail', m_index: 'Index', m_list: 'List', m_search: 'Search',
    m_lang: 'Language', m_anim: 'Animations', anim_full: 'Full', anim_calm: 'Calm',
    theme: 'Dark mode / Theme',
    view_detail: 'Detail', view_index: 'Index', view_list: 'List', view_cad: 'CAD',
    toast_loaded: 'Loaded — {n} triangles · {v} vertices',
    toast_dl: 'Downloading — {n} file{s} · {size}',
    toast_no_fmt: 'Check at least one format.',
    toast_no_dxf: 'No DXF drawing for this model — the proprietary DWG stays in the downloads.',
    toast_rt_on: 'Ray tracing — physically based rendering…',
    toast_rt_off: 'Ray tracing stopped — back to raster.',
    toast_rt_cpu: 'GPU engine only (WebGL2) — CPU is not available here.',
    toast_rt_need: 'Switch to the “Shaded” view first.',
    toast_err: 'Error — {msg}',
    loading: 'LOADING', parsing: 'PARSING',
    sort_name: 'Name', sort_tris: 'Triangles', sort_weight: 'Weight',
    chip_all: 'All', models_unit: 'models',
    src_line: 'SOURCE — data/models.json → {n} models',
    dl_files: '{n} file{s}', group_lib: 'Library',
    m_mood: 'Moodboards', mb_save: 'Moodboard +', mb_open: 'Moodboards',
    mb_reset: 'Reset view', mb_add: '+ Model', mb_export: 'Export PNG',
    mb_hud_l: 'LEFT CLICK', mb_hud_b: 'BACKGROUND · LEFT', mb_hud_r: 'RIGHT CLICK', mb_hud_w: 'WHEEL',
    mb_hud1: 'Select / move on the wall', mb_hud2: 'Orbit', mb_hud3: 'Pan', mb_hud4: 'Zoom',
    mb_wall: 'Wall finish', mb_w1: 'Warm Plaster', mb_w2: 'Mat White', mb_w3: 'Slate', mb_w4: 'Travertine',
    mb_scene: 'Scene &amp; lighting', mb_grid: 'Wall grid', mb_light: 'Light angle', mb_int: 'Intensity',
    mb_hint: 'Click a model on the wall to adjust it — rotation, scale, delete.',
    mb_boards_h: 'My Moodboards', mb_new_name: 'New moodboard name…', mb_create: 'Create',
    mb_add_h: 'Add to Moodboard', mb_add_model: 'Model:', mb_add_board: 'Target moodboard',
    mb_cancel: 'Cancel', mb_add_open: 'Add &amp; Open', mb_pick_h: 'Add a model to the wall',
    mb_new_board: '＋ New board…', mb_n_items: '{n} model{s}',
    toast_mb_added: 'Added to moodboard “{b}”', toast_mb_new: 'Moodboard “{b}” created',
    toast_mb_del: 'Moodboard deleted', toast_mb_empty: 'The moodboard is empty — add models with “+ Model”.'
  }
};

/* ────────────────────────────────────────────────────
   FX — petites chorégraphies du site de textures
   ──────────────────────────────────────────────────── */
const FX = {
  _tt: 0,
  toast(msg, err) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.toggle('err', !!err); el.classList.add('on');
    clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), 2600);
  },
  /* échange de valeur : l'ancienne remonte, la nouvelle arrive du bas */
  roll(field, text) {
    if (!field) return;
    const box = field.querySelector('.roll'); if (!box) return;
    $$('.val', field).forEach(v => {
      v.classList.remove('inn'); v.classList.add('out');
      setTimeout(() => { if (v.parentNode) v.parentNode.removeChild(v); }, 480);
    });
    const nv = document.createElement('span');
    nv.className = 'val inn'; nv.textContent = String(text);
    box.appendChild(nv);
  },
  /* index orange sous le mode actif */
  vind() {
    const ind = $('#vind'), on = $('.vword.on'); if (!ind || !on) return;
    const mobile = matchMedia('(max-width:1023px)').matches;
    ind.style.transform = mobile ? `translateX(${on.offsetLeft}px)` : `translateY(${on.offsetTop}px)`;
  },
  /* révèle la grille de données : les champs montent un par un (--d) */
  revealFields() {
    const fs = $$('#rGrid .f'); if (!fs.length) return;
    fs.forEach(f => f.classList.remove('in'));
    if (REDUCED || CALM) { fs.forEach(f => f.classList.add('in')); return; }
    fs.forEach((f, i) => {
      if (hasGsap) window.gsap.delayedCall(i * 0.06, () => f.classList.add('in'));
      else setTimeout(() => f.classList.add('in'), i * 60);
    });
  },
  /* révèle les blocs .rv d’une vue (index / liste) en cascade */
  revealRv(rootSel) {
    const rv = $$(`${rootSel} .rv`);
    rv.forEach(x => x.classList.remove('in'));
    if (REDUCED || CALM) { rv.forEach(x => x.classList.add('in')); return; }
    rv.forEach((x, i) => {
      if (hasGsap) window.gsap.delayedCall(0.08 + i * 0.07, () => x.classList.add('in'));
      else setTimeout(() => x.classList.add('in'), 80 + i * 70);
    });
  },
  count(el, to) {
    if (!el) return;
    if (REDUCED || !hasGsap) { el.textContent = fmtInt(to); return; }
    const o = { v: 0 };
    window.gsap.to(o, { v: to, duration: 0.9, ease: 'power2.out', onUpdate: () => { el.textContent = fmtInt(o.v); } });
  },
  openOv(el, kind) {
    if (!el) return; this.ov = el;
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    document.body.classList.toggle('menu-open', kind === 'menu');
    if (kind === 'menu' && hasGsap) {
      window.gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' },
        { clipPath: 'inset(0 0 0% 0)', duration: REDUCED ? 0.01 : 0.9, ease: 'power4.inOut' });
      if (!REDUCED) $$('.m-link', el).forEach((a, i) =>
        window.gsap.fromTo($('.li', a), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'power3.out', delay: 0.35 + i * 0.07 }));
    }
  },
  closeOv() {
    if (!this.ov) return;
    this.ov.classList.remove('open'); this.ov.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-open');
    this.ov = null;
  }
};

/* ────────────────────────────────────────────────────
   état global
   ──────────────────────────────────────────────────── */
const app = {
  db: null, idx: 0, mode: 'shaded', polySub: 'wire', rt: false,
  sel: new Set(), dxfCache: new Map(), dxfFor: null, booted: false, _loadingFmt: false,
  listCat: 'ALL', listSort: 'tris',
  get model() { return this.db ? this.db.models[this.idx] : null; }
};

let lang = 'fr';
try { lang = localStorage.getItem('ta3d-lang') || 'fr'; } catch (e) { /* refusé */ }
let CALM = false;
try { CALM = localStorage.getItem('ta3d-anim') === 'calm'; } catch (e) { /* refusé */ }
const D = x => (CALM || REDUCED ? 0.01 : x);

function t(key, vars) {
  let s = (I18N[lang] && I18N[lang][key]) || I18N.fr[key] || key;
  if (vars) for (const k in vars) s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), vars[k]);
  return s;
}

function applyI18n() {
  $$('[data-i18n]').forEach(el => { el.innerHTML = t(el.getAttribute('data-i18n')); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
  $$('[data-i18n-t]').forEach(el => { el.title = t(el.getAttribute('data-i18n-t')); });
  document.documentElement.lang = lang;
  if (hasGsap && !REDUCED && !CALM) {
    window.gsap.fromTo('[data-i18n]', { opacity: 0.15 }, { opacity: 1, duration: 0.5, stagger: 0.012, overwrite: 'auto', clearProps: 'opacity' });
  }
  renderDetail(app.model, false);
  renderList();
  syncDlUI();
}

/* ────────────────────────────────────────────────────
   curseur personnalisé (dot + anneau + libellé)
   ──────────────────────────────────────────────────── */
function initCursor() {
  if (!matchMedia('(pointer:fine)').matches) return;
  const dot = $('#curDot'), ring = $('#curRing'), label = $('#curLabel');
  if (!dot || !ring) return;
  let rx = innerWidth / 2, ry = innerHeight / 2, tx = rx, ty = ry;
  addEventListener('mousemove', e => {
    tx = e.clientX; ty = e.clientY;
    dot.style.transform = `translate(${tx - 3}px,${ty - 3}px)`;
    const c = e.target && e.target.closest ? e.target.closest('[data-cursor]') : null;
    document.body.classList.toggle('c-hover', !!c);
    if (label) label.textContent = c ? c.getAttribute('data-cursor') : '';
  }, { passive: true });
  addEventListener('mousedown', () => document.body.classList.add('c-press'));
  addEventListener('mouseup', () => document.body.classList.remove('c-press'));
  const loop = () => {
    rx += (tx - rx) * 0.16; ry += (ty - ry) * 0.16;
    ring.style.transform = `translate(${rx - 17}px,${ry - 17}px)`;
    requestAnimationFrame(loop);
  };
  loop();
}

/* ────────────────────────────────────────────────────
   visionneuse 3D + HUD
   ──────────────────────────────────────────────────── */
let viewer = null, dxfView = null;

function initViewer() {
  viewer = new Viewer({
    canvas: $('#cv-hero'),
    hit: $('#heroHit'),
    onStats: (fps, tris, draws) => {
      if (app._loadingFmt || app.mode === 'cad') return;
      $('#hFps').textContent = `${fps} FPS`;
      $('#hTris').textContent = `${fmtInt(tris)} TRIS`;
      $('#hDraws').textContent = `${draws} DRAWS`;
    },
    onProgress: (p, bytes, kind) => {
      app._loadingFmt = true;
      const lab = p >= 0.98 ? t('parsing') : t('loading');
      $('#hFps').textContent = `${lab} ${kind.toUpperCase()}`;
      $('#hTris').textContent = `${Math.round(p * 100)} %`;
      $('#hDraws').textContent = bytes ? fmtMBlong(bytes) : '';
      /* premier chargement : pilote aussi le preloader */
      const L = $('#loader');
      if (L && !L.hidden && !app.booted) {
        const pct = 12 + p * 84;
        $('#lnum').textContent = pad2(Math.round(pct));
        $('#lbar').style.width = pct + '%';
        $('#lstatus').textContent = `${app.model.title} — ${kind.toUpperCase()}`;
      }
    },
    onLoaded: stats => {
      app._loadingFmt = false;
      FX.roll($('[data-key="tris"]'), fmtInt(stats.tris));
      FX.roll($('[data-key="verts"]'), fmtInt(stats.verts));
      FX.roll($('[data-key="mesh"]'), stats.meshes === 1 ? t('mesh_one') : t('mesh_many', { n: fmtInt(stats.meshes) }));
      if (stats.dims && stats.dims !== '—') FX.roll($('[data-key="dims"]'), stats.dims + (viewer.factor === 1 ? ' mm' : ''));
      FX.toast(t('toast_loaded', { n: fmtInt(stats.tris), v: fmtInt(stats.verts) }));
      hideLoader();
      app.booted = true;
    },
    onError: msg => FX.toast(t('toast_err', { msg }), true),
    onSpp: n => rtText(n)
  });
}

function hideLoader() {
  const L = $('#loader'); if (!L || L.hidden) return;
  if (hasGsap) {
    window.gsap.to('.curtain.t', { yPercent: -100, duration: D(0.8), ease: 'power4.inOut' });
    window.gsap.to('.curtain.b', { yPercent: 100, duration: D(0.8), ease: 'power4.inOut' });
    window.gsap.to('#loader .l-in', { opacity: 0, duration: D(0.3) });
    window.gsap.to(L, { opacity: 0, duration: D(0.5), delay: D(0.55), onComplete: () => { L.hidden = true; } });
  } else {
    L.hidden = true;
  }
  document.body.classList.remove('locked');
}

/* ────────────────────────────────────────────────────
   chargement du modèle affiché (le format le plus stable)
   ──────────────────────────────────────────────────── */
function viewKindOf(path) {
  const e = (path.split('.').pop() || '').toLowerCase();
  return { glb: 'glb', gltf: 'gltf', fbx: 'fbx', obj: 'obj', stl: 'stl', ply: 'ply' }[e] || null;
}

async function loadCurrent() {
  const m = app.model;
  const vf = m.view_file || (m.files && (m.files.GLB || m.files.GLT || m.files.FBX || m.files.OBJ || {}).path);
  if (!vf) { FX.toast(t('toast_err', { msg: 'view_file manquant' }), true); return; }
  const kind = viewKindOf(vf);
  if (!kind) { FX.toast(t('toast_err', { msg: 'format non visible' }), true); return; }
  const opts = { url: vf, kind };
  /* OBJ : matériaux distants si l'URL du .mtl est déclarée dans la base */
  if (kind === 'obj' && m.files && m.files.OBJ && m.files.OBJ.mtl) opts.mtlUrl = m.files.OBJ.mtl;
  await viewer.loadModel(opts);
}

async function showModel(i, animate) {
  if (i < 0 || i >= app.db.models.length) return;
  app.idx = i;
  setMode('shaded', true);
  renderDetail(app.model, animate !== false);
  await loadCurrent();
}

/* ────────────────────────────────────────────────────
   panneau droit — détail du modèle
   ──────────────────────────────────────────────────── */
/* vignettes : URL distante depuis la base, tuile générée si l'URL est morte */
function thumbFallback(m) {
  const init = (String(m.title || m.id || '3D').trim().charAt(0) || '3D').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#ece5d8"/><circle cx="320" cy="212" r="94" fill="none" stroke="#d9cfbc" stroke-width="2"/><text x="320" y="226" font-family="Georgia,serif" font-size="108" text-anchor="middle" fill="#22201c">${init}</text><text x="320" y="416" font-family="monospace" font-size="22" letter-spacing="7" text-anchor="middle" fill="#8a8377">PREVIEW</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
function thumbOf(m) { return m.thumb || thumbFallback(m); }
function ensureThumb(el, m) {
  const url = m.thumb || '';
  if (!url) return;
  const probe = new Image();
  probe.onerror = () => el.style.setProperty('--thumb', `url("${thumbFallback(m)}")`);
  probe.src = url;
}

function renderDetail(m, animate) {
  if (!m) return;
  /* kicker */
  $('#rkText').textContent = `MODÈLE ${pad2(app.idx + 1)} — ${fmtInt(m.polycount || (viewer && viewer.stats.tris) || 0)} TRIS`;
  /* titre en deux lignes, lettres en cascade */
  const parts = String(m.title).split(/\s+—\s+|\s+-\s+/);
  let l1 = m.title, l2 = '';
  if (parts.length > 1) { l1 = parts[0].trim(); l2 = parts.slice(1).join(' — ').trim(); }
  else { const w = String(m.title).split(' '); if (w.length > 1) { l1 = w[0]; l2 = w.slice(1).join(' '); } }
  $('#tL1').textContent = l1.toUpperCase();
  $('#tL2').textContent = l2.toUpperCase();
  if (animate && hasGsap) {
    window.gsap.fromTo('#rTitle .li', { yPercent: 115 }, { yPercent: 0, duration: D(0.9), ease: 'power4.out', stagger: 0.08 });
    window.gsap.fromTo('#tDesc', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: D(0.6), delay: D(0.15) });
  }
  /* description */
  $('#tDesc').textContent = m.description || '—';
  /* formats (sélecteur principal → cases à cocher) */
  renderFormats(m);
  /* grille de données */
  const s = (viewer && viewer.stats && viewer.stats.tris) ? viewer.stats : m;
  FX.roll($('[data-key="tris"]'), fmtInt(s.tris || m.polycount || 0));
  /* densité polygonale — barres orange (façon « Note » du site textures),
     sur le nombre déclaré du modèle : stable quand on change de modèle */
  const bars = $('#mDensity');
  if (bars) {
    const tr = m.polycount || s.tris || 0;
    const n = tr < 5000 ? 1 : tr < 10000 ? 2 : tr < 25000 ? 3 : tr < 60000 ? 4 : 5;
    $$('i', bars).forEach((b, i) => b.classList.toggle('on', i < n));
  }
  FX.roll($('[data-key="verts"]'), fmtInt(s.verts || m.vertices || 0));
  /* maillage : « 1 — maillage unique » ou « 9 — maillages » */
  const nm = s.meshes || m.meshes || 0;
  FX.roll($('[data-key="mesh"]'), nm === 1 ? t('mesh_one') : t('mesh_many', { n: fmtInt(nm) }));
  /* jeu de textures (organisé — plus un paragraphe) */
  FX.roll($('[data-key="tex"]'), m.texture_set || '—');
  FX.roll($('[data-key="dims"]'), (s.dims && s.dims !== '—') ? s.dims + ((viewer && viewer.factor === 1) ? ' mm' : '') : '—');
  const total = Object.values(m.files || {}).reduce((a, f) => a + (f.size || 0), 0);
  FX.roll($('[data-key="weight"]'), fmtMBlong(total));
  /* fabricant + source (URL du fabricant) */
  const prov = $('#tProv'), provBtn = $('#provBtn');
  prov.textContent = m.manufacturer || '—';
  if (m.manufacturer_url) {
    prov.href = m.manufacturer_url; prov.style.pointerEvents = '';
    provBtn.href = m.manufacturer_url; provBtn.style.display = '';
  } else {
    prov.removeAttribute('href'); prov.style.pointerEvents = 'none';
    provBtn.style.display = 'none';
  }
  /* navigation */
  const prev = app.idx > 0 ? app.db.models[app.idx - 1] : null;
  const next = app.idx < app.db.models.length - 1 ? app.db.models[app.idx + 1] : null;
  $('#sPrev .lbl').textContent = prev ? prev.title : '—';
  $('#sNext .lbl').textContent = next ? next.title : '—';
  $('#navCur').textContent = pad2(app.idx + 1);
  $('#navTot').textContent = pad2(app.db.models.length);
  $('#plateNo').textContent = pad2(app.idx + 1);
  $('#mvName').textContent = m.title;
  /* réinitialise la sélection de formats */
  app.sel.clear();
  syncDlUI();
  /* les champs montent un par un (comme le site textures) */
  FX.revealFields();
}

function renderFormats(m) {
  const box = $('#fmtBtns'); if (!box) return;
  box.innerHTML = '';
  Object.entries(m.files || {}).forEach(([ext, f]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.fmt = ext;
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('data-cursor', 'CHECK');
    if (f.note) b.title = `${ext} — ${f.note}`;
    b.innerHTML = `${esc(ext)}<small>${f.size ? fmtMB(f.size) : '…'}</small>`;
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) app.sel.add(ext); else app.sel.delete(ext);
      syncDlUI();
    });
    box.appendChild(b);
    if (!f.size) headSize(m, ext, b);
  });
}

async function headSize(m, ext, btn) {
  try {
    const r = await fetch(m.files[ext].path, { method: 'HEAD' });
    const n = parseInt(r.headers.get('Content-Length') || 0, 10);
    if (n) {
      m.files[ext].size = n;
      const sm = btn.querySelector('small'); if (sm) sm.textContent = fmtMB(n);
      syncDlUI();
    }
  } catch (e) { /* taille inconnue — on reste sur « … » */ }
}

function syncDlUI() {
  const m = app.model; if (!m) return;
  const n = app.sel.size;
  let total = 0;
  for (const ext of app.sel) { const f = m.files[ext]; if (f && f.size) total += f.size; }
  const btn = $('#dlBtn');
  if (btn) btn.setAttribute('aria-disabled', n === 0 ? 'true' : 'false');
  const dl = $('#dlSize');
  if (n === 0) {
    dl.textContent = '';
    const tot = Object.values(m.files || {}).reduce((a, f) => a + (f.size || 0), 0);
    FX.roll($('[data-key="weight"]'), fmtMBlong(tot));
  } else {
    dl.textContent = `${t('dl_files', { n, s: n > 1 ? 's' : '' })} · ${fmtMBlong(total)}`;
  }
  /* légende vivante façon référence : « SÉLECTION — GLB + FBX · 47,8 MB » */
  const note = $('#rsNote');
  if (note) note.textContent = n === 0
    ? t('rs_note_fmt')
    : t('rs_note_sel', { list: [...app.sel].join(' + ').toUpperCase(), size: fmtMBlong(total) });
}

function downloadSelected(e) {
  const m = app.model;
  if (!app.sel.size) { e && e.preventDefault(); FX.toast(t('toast_no_fmt'), true); return; }
  const items = [...app.sel].map(ext => ({ ext, f: m.files[ext] })).filter(x => x.f && x.f.path);
  let total = 0;
  for (const it of items) if (it.f.size) total += it.f.size;
  FX.toast(t('toast_dl', { n: items.length, s: items.length > 1 ? 's' : '', size: fmtMBlong(total) }));
  items.forEach((it, i) => {
    setTimeout(() => {
      const p = it.f.path;
      if (/^https?:\/\//i.test(p)) {
        window.open(p, '_blank', 'noopener');
      } else {
        const a = document.createElement('a');
        a.href = p; a.download = p.split('/').pop();
        document.body.appendChild(a); a.click(); a.remove();
      }
    }, i * 420);
  });
}

/* ────────────────────────────────────────────────────
   modes : Ombré · Polygone · CAO (dessin DXF)
   ──────────────────────────────────────────────────── */
function setMode(mode, silent) {
  const m = app.model;
  if (mode === 'cad') {
    const dxfPath = (m.drawing && m.drawing.dxf) || (m.files && m.files.DXF && m.files.DXF.path);
    if (!dxfPath) {
      if (!silent) FX.toast(t('toast_no_dxf'), true);
      return;
    }
  }
  if (mode !== 'shaded' && app.rt) rtOff(true);
  app.mode = mode;
  document.body.dataset.mode = mode;
  $$('.vword').forEach(v => v.classList.toggle('on', v.dataset.mode === mode));
  FX.vind();
  $('#viewName').textContent = t(mode === 'cad' ? 'view_cad' : mode === 'polygon' ? 'view_detail' : 'view_detail');

  const dxfOn = mode === 'cad';
  const dv = $('#dxfView');
  dv.classList.toggle('on', dxfOn);
  dv.setAttribute('aria-hidden', dxfOn ? 'false' : 'true');
  viewer.paused = dxfOn;
  if (dxfOn) {
    openCad();
  } else {
    viewer.setMode(mode === 'polygon' ? 'polygon' : 'shaded', true);
  }
}

async function openCad() {
  const m = app.model;
  const dxfPath = (m.drawing && m.drawing.dxf) || (m.files && m.files.DXF && m.files.DXF.path);
  if (!dxfPath) return;
  if (!dxfView) {
    dxfView = new DXFView($('#cvDxf'));
    dxfView.transparent = true;
    dxfView.onCoords = (x, y) => {
      $('#dxfCoords').textContent = `X ${Math.round(x)} · Y ${Math.round(y)} mm`;
    };
  }
  if (app.dxfFor !== m.id || !dxfView.dxf) {
    $('#hFps').textContent = `${t('loading')} DXF`;
    $('#hTris').textContent = '';
    $('#hDraws').textContent = '';
    let parsed = app.dxfCache.get(dxfPath);
    if (!parsed) {
      try {
        const res = await fetch(dxfPath);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        $('#hFps').textContent = `${t('parsing')} DXF`;
        await new Promise(r => setTimeout(r, 20));
        parsed = parseDXF(text);
        app.dxfCache.set(dxfPath, parsed);
      } catch (e) {
        FX.toast(t('toast_err', { msg: e.message }), true);
        setMode('shaded', true);
        return;
      }
    }
    dxfView.load(parsed);
    app.dxfFor = m.id;
    buildDxfLayers(parsed);
  }
  dxfView.fit();
  $('#hFps').textContent = 'DXF';
  $('#hTris').textContent = `${fmtInt(dxfView.dxf.entities.length)} ENT`;
  $('#hDraws').textContent = `${Object.keys(dxfView.dxf.layers).length} CALQ`;
}

function buildDxfLayers(parsed) {
  const box = $('#dxfLayerList'); if (!box) return;
  box.innerHTML = '';
  parsed.order.slice(0, 40).forEach(name => {
    const L = parsed.layers[name]; if (!L) return;
    const d = document.createElement('div');
    d.className = 'dxf-layer' + (L.on ? '' : ' off');
    d.innerHTML = `<span class="sw" style="background:${L.hex || '#888'}"></span><span>${esc(name)} · ${L.n}</span>`;
    d.addEventListener('click', () => {
      L.on = !L.on;
      d.classList.toggle('off', !L.on);
      dxfView.draw();
    });
    box.appendChild(d);
  });
}

/* ────────────────────────────────────────────────────
   ray tracing — HUD façon site textures
   ──────────────────────────────────────────────────── */
function rtText(n) {
  $('#rtTxt').textContent = `RAY TRACING — ${Math.round(n || 0)} SPP / ${viewer.rtTarget}`;
}

function rtOn() {
  if (app.mode !== 'shaded') { FX.toast(t('toast_rt_need'), true); return; }
  const ok = viewer.setRayTracing(true);
  if (!ok) return;
  app.rt = true;
  $('#rtBtn').setAttribute('aria-pressed', 'true');
  $('#rtBtn').title = t('rt_t_on');
  $('#rtHud').hidden = false;
  rtText(0);
  FX.toast(t('toast_rt_on'));
}

function rtOff(silent) {
  viewer.setRayTracing(false, true);
  app.rt = false;
  $('#rtBtn').setAttribute('aria-pressed', 'false');
  $('#rtBtn').title = t('rt_t');
  $('#rtHud').hidden = true;
  if (!silent) FX.toast(t('toast_rt_off'));
}

function rtSetEng(eng) {
  if (eng === 'cpu') {
    /* le traceur de chemins de modèles entiers est GPU uniquement */
    FX.toast(t('toast_rt_cpu'), true);
    return;
  }
  $$('#rtHud .rt-eng button').forEach(b => b.setAttribute('aria-pressed', b.dataset.eng === 'gpu' ? 'true' : 'false'));
}

function rtSetSamples(v) {
  v = Math.max(1, Math.min(512, parseInt(v, 10) || 64));
  viewer.rtTarget = v;
  $('#rtSampRange').value = v;
  $('#rtSampNum').value = v;
  rtText(viewer.rtSamples);
}

/* ────────────────────────────────────────────────────
   vues : index (grille) + liste (tableau)
   ──────────────────────────────────────────────────── */
function openIndex() {
  closeList(true);
  const v = $('#idx');
  document.body.dataset.view = 'index';
  v.setAttribute('aria-hidden', 'false');
  renderIndex();
  FX.revealRv('#idx');
  if (hasGsap) {
    window.gsap.fromTo('#idx .p-title .li', { yPercent: 110 }, { yPercent: 0, duration: D(0.9), ease: 'power4.out', stagger: 0.08 });
    window.gsap.fromTo('#idx .sph-cell', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: D(0.55), stagger: 0.02, ease: 'power2.out', delay: D(0.15) });
  }
  $('#viewName').textContent = t('view_index');
}

function closeIndex(silent) {
  const v = $('#idx');
  if (v.getAttribute('aria-hidden') === 'true') return;
  const done = () => {
    v.setAttribute('aria-hidden', 'true');
    if (document.body.dataset.view === 'index') document.body.dataset.view = 'detail';
    $('#viewName').textContent = t('view_detail');
  };
  if (hasGsap && !silent) {
    window.gsap.to('#idx .idx-in', { opacity: 0, y: -12, duration: D(0.3), onComplete: () => { window.gsap.set('#idx .idx-in', { opacity: 1, y: 0 }); done(); } });
  } else done();
}

function renderIndex() {
  const box = $('#sphList'); if (!box) return;
  const models = app.db.models;
  box.innerHTML =
    `<section class="sph-group"><h3><i>01</i>${esc(t('group_lib'))}<em>${models.length} ${esc(t('models_unit'))}</em></h3><div class="sph-grid">` +
    models.map((m, i) =>
      `<button class="sph-cell" data-i="${i}" data-cursor="VIEW" aria-label="${esc(m.title)}">` +
      `<span class="sph-ball fb" style="--thumb:url('${esc(thumbOf(m))}')"></span>` +
      `<span class="sph-name">${esc(m.title)}</span>` +
      `<span class="sph-prov">${esc(m.manufacturer || '—')}</span></button>`
    ).join('') + '</div></section>';
  $$('.sph-cell', box).forEach(el => el.addEventListener('click', () => {
    closeIndex(true);
    showModel(+el.dataset.i);
  }));
  $$('.sph-ball', box).forEach((el, i) => ensureThumb(el, models[i]));
  renderIndexStats();
}

function renderIndexStats() {
  if (!app.db) return;
  const models = app.db.models;
  const tris = models.reduce((a, m) => a + (m.polycount || 0), 0);
  const fmts = new Set(); models.forEach(m => Object.keys(m.files || {}).forEach(e => fmts.add(e)));
  FX.count($('#stModels'), models.length);
  FX.count($('#stTris'), tris);
  FX.count($('#stFmt'), fmts.size);
  $('#srcLine').textContent = t('src_line', { n: models.length });
}

function openList() {
  closeIndex(true);
  const v = $('#list');
  document.body.dataset.view = 'list';
  v.setAttribute('aria-hidden', 'false');
  renderList();
  FX.revealRv('#list');
  if (hasGsap) {
    window.gsap.fromTo('#list .lrow:not(.lhead)', { x: -14, opacity: 0 }, { x: 0, opacity: 1, duration: D(0.45), stagger: 0.03, ease: 'power2.out', delay: D(0.2) });
  }
  $('#viewName').textContent = t('view_list');
}

function closeList(silent) {
  const v = $('#list');
  if (v.getAttribute('aria-hidden') === 'true') return;
  const done = () => {
    v.setAttribute('aria-hidden', 'true');
    if (document.body.dataset.view === 'list') document.body.dataset.view = 'detail';
    $('#viewName').textContent = t('view_detail');
  };
  if (hasGsap && !silent) {
    window.gsap.to('#list .list-in', { opacity: 0, y: -12, duration: D(0.3), onComplete: () => { window.gsap.set('#list .list-in', { opacity: 1, y: 0 }); done(); } });
  } else done();
}

function renderList() {
  if (!app.db) return;
  /* chips : filtrer par format disponible */
  const cats = $('#listCats');
  const fmts = new Set(); app.db.models.forEach(m => Object.keys(m.files || {}).forEach(e => fmts.add(e)));
  cats.innerHTML = `<button class="lchip" data-c="ALL" aria-pressed="${app.listCat === 'ALL' ? 'true' : 'false'}">${esc(t('chip_all'))}</button>` +
    [...fmts].map(f => `<button class="lchip" data-c="${f}" aria-pressed="${app.listCat === f ? 'true' : 'false'}">${f}</button>`).join('');
  $$('.lchip', cats).forEach(b => b.addEventListener('click', () => {
    app.listCat = b.dataset.c;
    $$('.lchip', cats).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    renderListRows();
  }));
  /* tri */
  const sorts = [['tris', 'sort_tris'], ['name', 'sort_name'], ['weight', 'sort_weight']];
  const ls = $('#listSort');
  ls.innerHTML = sorts.map(([k, key]) =>
    `<button class="lsort-b" data-s="${k}" aria-pressed="${app.listSort === k ? 'true' : 'false'}">${esc(t(key))}</button>`).join('');
  $$('.lsort-b', ls).forEach(b => b.addEventListener('click', () => {
    app.listSort = b.dataset.s;
    $$('.lsort-b', ls).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    renderListRows();
  }));
  renderListRows();
}

function renderListRows() {
  const rows = $('#listRows');
  let models = app.db.models.slice();
  if (app.listCat !== 'ALL') models = models.filter(m => (m.files || {})[app.listCat]);
  const weight = m => Object.values(m.files || {}).reduce((a, f) => a + (f.size || 0), 0);
  if (app.listSort === 'name') models.sort((a, b) => String(a.title).localeCompare(String(b.title)));
  else if (app.listSort === 'weight') models.sort((a, b) => weight(b) - weight(a));
  else models.sort((a, b) => (b.polycount || 0) - (a.polycount || 0));
  rows.innerHTML = models.map((m, i) => {
    const glob = app.db.models.indexOf(m);
    return `<li><button class="lrow${glob === app.idx ? ' on' : ''}" data-i="${glob}" data-cursor="VIEW">` +
      `<span class="l-n">${pad2(i + 1)}</span>` +
      `<span class="l-th" style="--thumb:url('${esc(thumbOf(m))}')"></span>` +
      `<span class="l-name"><b>${esc(m.title)}</b><small>${esc(m.description || '')}</small></span>` +
      `<span class="l-cat c-hide">${fmtInt(m.polycount || 0)}</span>` +
      `<span class="l-maps c-hide">${fmtInt(m.vertices || 0)}</span>` +
      `<span class="l-tile c-hide">${fmtMBlong(weight(m))}</span>` +
      `<span class="l-prov">${esc(m.manufacturer || '—')}</span>` +
      `<span class="l-rat c-hide">${Object.keys(m.files || {}).length}×</span>` +
      '</button></li>';
  }).join('');
  $$('.l-th', rows).forEach((el, i) => ensureThumb(el, models[i]));
  $('#listEmpty').hidden = models.length > 0;
  $('#listCount').textContent = `${pad2(models.length)} ${t('models_unit').toUpperCase()}`;
  $$('.lrow', rows).forEach(el => el.addEventListener('click', () => {
    closeList(true);
    showModel(+el.dataset.i);
  }));
}

/* ────────────────────────────────────────────────────
   recherche
   ──────────────────────────────────────────────────── */
function runSearch(qs) {
  const box = $('#results');
  const q = qs.trim().toLowerCase();
  if (!q) { box.hidden = true; box.innerHTML = ''; return; }
  const hits = app.db.models.map((m, i) => ({ m, i }))
    .filter(({ m }) =>
      String(m.title).toLowerCase().includes(q) ||
      String(m.manufacturer || '').toLowerCase().includes(q) ||
      String(m.description || '').toLowerCase().includes(q) ||
      Object.keys(m.files || {}).some(e => e.toLowerCase().includes(q)))
    .slice(0, 12);
  box.hidden = false;
  box.innerHTML =
    `<li class="r-head" aria-hidden="true"><span>Nº</span><span>${esc(t('list_col_name'))}</span><span>FMT</span></li>` +
    hits.map(({ m, i }) =>
      `<li><button class="res" data-i="${i}" data-cursor="OPEN">` +
      `<span>${pad2(i + 1)}</span>` +
      `<span><b>${esc(m.title)}</b><small>${esc(m.manufacturer || '')} · ${fmtInt(m.polycount || 0)} tris</small></span>` +
      `<span>${Object.keys(m.files || {}).length}×</span></button></li>`).join('') +
    (hits.length ? '' : `<li class="r-head">${esc(t('list_empty'))}</li>`);
  $$('.res', box).forEach(el => el.addEventListener('click', () => {
    box.hidden = true;
    showModel(+el.dataset.i);
  }));
}

/* ────────────────────────────────────────────────────
   menu
   ──────────────────────────────────────────────────── */
function menuAct(act) {
  FX.closeOv();
  if (act === 'detail') { closeIndex(true); closeList(true); }
  else if (act === 'index') openIndex();
  else if (act === 'list') openList();
  else if (act === 'search') { const q = $('#q'); if (q) { q.focus(); q.select(); } }
  else if (act === 'moodboard' && window.MB3D) window.MB3D.openBoards();
}

function setLang(l) {
  lang = l === 'en' ? 'en' : 'fr';
  try { localStorage.setItem('ta3d-lang', lang); } catch (e) { /* refusé */ }
  $('#langMenu').dataset.lang = lang;
  $$('#langMenu button').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
  applyI18n();
  if (window.MB3D && window.MB3D.refreshLang) window.MB3D.refreshLang(lang);
}

function setAnim(mode) {
  CALM = mode === 'calm';
  try { localStorage.setItem('ta3d-anim', CALM ? 'calm' : 'full'); } catch (e) { /* refusé */ }
  $('#animMenu').dataset.anim = CALM ? 'calm' : 'full';
  $$('#animMenu button').forEach(b => b.classList.toggle('on', b.dataset.anim === (CALM ? 'calm' : 'full')));
}

/* ────────────────────────────────────────────────────
   démarrage
   ──────────────────────────────────────────────────── */
/* logo + favicon pilotés par la base (URLs distantes — repli inline si l'URL meurt) */
function initBranding() {
  const s = (app.db && app.db.site) || {};
  const img = $('#logoImg');
  if (img) {
    if (s.logo) img.src = s.logo;
    img.addEventListener('error', () => { img.src = thumbFallback({ title: 'TA' }); }, { once: true });
  }
  const fav = $('#faviconLink');
  if (fav && s.favicon) fav.href = s.favicon;
}

async function boot() {
  initCursor();
  applyI18n();
  if (document.documentElement.getAttribute('data-theme') === 'dark') $('#themeBtn').setAttribute('aria-pressed', 'true');
  try {
    const res = await fetch('data/models.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    app.db = await res.json();
  } catch (e) {
    const st = $('#lstatus');
    if (st) { st.textContent = `data/models.json — ${e.message}`; st.style.color = '#E64D01'; }
    document.body.classList.remove('locked');
    FX.toast(t('toast_err', { msg: 'data/models.json' }), true);
    return;
  }
  $('#plateTotal').textContent = pad2(app.db.models.length);
  $('#navTot').textContent = pad2(app.db.models.length);
  $('#menuSrc').textContent = t('src_line', { n: app.db.models.length });
  initBranding();
  initViewer();
  if (lang !== 'fr') setLang(lang);
  if (CALM) setAnim('calm');
  await showModel(0, false);
  /* la base est prête : le moteur moodboard peut se brancher */
  document.dispatchEvent(new CustomEvent('ta3d:db', { detail: app.db }));
}

/* ────────────────────────────────────────────────────
   câblage des événements
   ──────────────────────────────────────────────────── */
function wire() {
  /* navigation modèles */
  $('#sPrev').addEventListener('click', () => { if (app.idx > 0) showModel(app.idx - 1); });
  $('#sNext').addEventListener('click', () => { if (app.idx < app.db.models.length - 1) showModel(app.idx + 1); });
  /* zoom */
  $('#zin').addEventListener('click', () => viewer.zoomIn());
  $('#zout').addEventListener('click', () => viewer.zoomOut());
  /* thème */
  $('#themeBtn').addEventListener('click', () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.documentElement.setAttribute('data-theme', dark ? 'light' : 'dark');
    $('#themeBtn').setAttribute('aria-pressed', dark ? 'false' : 'true');
    try { localStorage.setItem('ta-theme', dark ? 'light' : 'dark'); } catch (e) { /* refusé */ }
    if (dxfView && app.mode === 'cad') dxfView.draw();
  });
  /* ray tracing */
  $('#rtBtn').addEventListener('click', () => (app.rt ? rtOff() : rtOn()));
  $$('#rtHud .rt-eng button').forEach(b => b.addEventListener('click', () => rtSetEng(b.dataset.eng)));
  $('#rtSampRange').addEventListener('input', e => rtSetSamples(e.target.value));
  $('#rtSampNum').addEventListener('change', e => rtSetSamples(e.target.value));
  /* échantillons : apparaissent au survol du rendu (tactile : au toucher) */
  const pl = $('#panelL');
  pl.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') $('#rtSamp').classList.add('show'); });
  pl.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') $('#rtSamp').classList.remove('show'); });
  pl.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !app.rt) return;
    $('#rtSamp').classList.add('show');
    clearTimeout(app._sampT); app._sampT = setTimeout(() => $('#rtSamp').classList.remove('show'), 2600);
  });
  /* modes */
  $$('.vword').forEach(v => v.addEventListener('click', () => setMode(v.dataset.mode)));
  $$('#polySub button').forEach(b => b.addEventListener('click', () => {
    $$('#polySub button').forEach(x => x.classList.toggle('on', x === b));
    viewer.setPolygonSub(b.dataset.sub);
  }));
  /* vues */
  $('#backBtn').addEventListener('click', () => {
    const open = document.body.dataset.view === 'list';
    if (open) closeList(); else openList();
    $('#backBtn').setAttribute('aria-expanded', open ? 'false' : 'true');
  });
  $('#idxClose').addEventListener('click', () => closeIndex());
  $('#listClose').addEventListener('click', () => closeList());
  /* menu */
  $('#burger').addEventListener('click', () => FX.openOv($('#menu'), 'menu'));
  $('#menuClose').addEventListener('click', () => FX.closeOv());
  $$('#menu .m-link').forEach(b => b.addEventListener('click', () => menuAct(b.dataset.act)));
  $$('#langMenu button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  $$('#animMenu button').forEach(b => b.addEventListener('click', () => setAnim(b.dataset.anim)));
  /* recherche */
  const q = $('#q');
  q.addEventListener('input', () => runSearch(q.value));
  q.addEventListener('keydown', e => {
    if (e.key === 'Escape') { q.value = ''; runSearch(''); q.blur(); }
    if (e.key === 'Enter') { const first = $('#results .res'); if (first) first.click(); }
  });
  /* téléchargement */
  $('#dlBtn').addEventListener('click', downloadSelected);
  /* moodboards — moteur dédié (js/mb3d.js) */
  $('#mbSaveBtn').addEventListener('click', () => { if (window.MB3D) window.MB3D.openAdd(app.model); });
  $('#mbOpenBtn').addEventListener('click', () => { if (window.MB3D) window.MB3D.openBoards(); });
  $$('[data-close]').forEach(b => b.addEventListener('click', () => {
    const m = document.getElementById(b.dataset.close);
    if (m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }
  }));
  /* CAO */
  $('#dxfFit').addEventListener('click', () => dxfView && dxfView.fit());
  /* clavier */
  addEventListener('keydown', e => onKey(e));
  addEventListener('resize', () => {
    FX.vind();
    if (app.mode === 'cad' && dxfView) dxfView.fit();
  });
}

function onKey(e) {
  if (e.target instanceof Element && e.target.matches('input, textarea, select')) return;
  if (!app.db) return;
  const k = e.key;
  if (k === 'Escape') {
    if (FX.ov) { FX.closeOv(); return; }
    if (!$('#results').hidden) { $('#q').value = ''; runSearch(''); return; }
    if (document.body.dataset.view === 'index') { closeIndex(); return; }
    if (document.body.dataset.view === 'list') { closeList(); return; }
    return;
  }
  if (k === 'ArrowRight') { if (app.idx < app.db.models.length - 1) showModel(app.idx + 1); e.preventDefault(); }
  else if (k === 'ArrowLeft') { if (app.idx > 0) showModel(app.idx - 1); e.preventDefault(); }
  else if (k === '+' || k === '=' || k.toLowerCase() === 'y') { viewer.zoomIn(); e.preventDefault(); }
  else if (k === '-' || k === '_') { viewer.zoomOut(); e.preventDefault(); }
  else if (k === '/') { const q = $('#q'); q.focus(); q.select(); e.preventDefault(); }
  else if (k === '1') setMode('shaded');
  else if (k === '2') setMode('polygon');
  else if (k === '3') setMode('cad');
  else if (k.toLowerCase() === 'r') { if (app.rt) rtOff(); else rtOn(); }
  else if (k.toLowerCase() === 'f') viewer.fitCamera(true);
}

/* point d’entrée */
wire();
boot();

/* exposé pour le débogage (lecture seule) */
window.TA3D = { get app() { return app; }, get viewer() { return viewer; }, get dxfView() { return dxfView; } };
