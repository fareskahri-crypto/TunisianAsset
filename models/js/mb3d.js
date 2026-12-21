/* ════════════════════════════════════════════════════════════
   mb3d.js — Moodboards « Showroom 3D » pour les modèles.
   Planches nommées (localStorage) + mur vertical : les vrais
   modèles (GLB) sont posés sur des étagères, avec étiquette,
   rotation / échelle / suppression, finitions du mur, éclairage,
   sélecteur de modèles et export PNG. Le style reprend les
   classes du site de textures (mbe-*, modal-bg, idx-card).
   ════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';

const $ = s => document.querySelector(s);
const $$ = (s, c) => [...(c || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const uid = () => 'it-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const KEY = 'ta3d-boards-v1';
const COLS = 6, ROWS = 3;          /* grille du mur (emplacements) */
const CELL = 1.15;                /* taille d’une case (m) */
const WALL_H = 4.1, WALL_W = COLS * CELL + 1.1;

const MB = {
  db: null, boards: [], board: null, open: false,
  sel: null, dragging: false, grid: true,
  _cache: new Map(), _items: new Map(), _raf: 0, _dirtyAt: 0
};
const markDirty = () => { MB._dirtyAt = performance.now(); };

/* ── i18n minimal (miroir des clés de app.js) ── */
let LANG = 'fr';
const DICT = {
  fr: {
    mb_n_items: '{n} modèle{s}', mb_new_board: '＋ Nouvelle planche…', mb_del: 'Suppr.',
    mb_open_b: 'Ouvrir', toast_mb_added: 'Ajouté au moodboard « {b} »', toast_mb_new: 'Moodboard « {b} » créé',
    toast_mb_del: 'Moodboard supprimé', toast_mb_empty: 'Le moodboard est vide — ajoutez des modèles avec « + Modèle ».',
    untitled: 'Showroom — Modèles'
  },
  en: {
    mb_n_items: '{n} model{s}', mb_new_board: '＋ New board…', mb_del: 'Del.',
    mb_open_b: 'Open', toast_mb_added: 'Added to moodboard “{b}”', toast_mb_new: 'Moodboard “{b}” created',
    toast_mb_del: 'Moodboard deleted', toast_mb_empty: 'The moodboard is empty — add models with “+ Model”.',
    untitled: 'Showroom — Models'
  }
};
function t(k, vars) {
  let s = (DICT[LANG] && DICT[LANG][k]) || DICT.fr[k] || k;
  if (vars) for (const v in vars) s = s.replace(new RegExp(`\\{${v}\\}`, 'g'), vars[v]);
  return s;
}
function toast(msg, err) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.classList.toggle('err', !!err); el.classList.add('on');
  clearTimeout(MB._tt); MB._tt = setTimeout(() => el.classList.remove('on'), 2600);
}

/* ── état des planches ── */
function loadBoards() {
  try { MB.boards = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { MB.boards = []; }
  if (!Array.isArray(MB.boards)) MB.boards = [];
}
function saveBoards() {
  try { localStorage.setItem(KEY, JSON.stringify(MB.boards)); } catch (e) { /* stockage refusé */ }
}
const modelById = id => MB.db ? MB.db.models.find(m => m.id === id) : null;

/* ────────────────────────────────────────────────────
   scène 3D — mur, sol, éclairage
   ──────────────────────────────────────────────────── */
let renderer = null, scene = null, camera = null, controls = null, gltfLoader = null;
let wallMesh = null, floorMesh = null, gridTex = null, keyLight = null;
const raycaster = new THREE.Raycaster();

function initScene() {
  const cv = $('#cv-mb');
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);   /* showroom léger : le mur est grand, le GPU logiciel est faible */
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdcd5c8);

  camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60);
  camera.position.set(0, 2.0, 6.4);

  controls = new OrbitControls(camera, cv);
  controls.target.set(0, 2.05, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.minDistance = 1.4;
  controls.maxDistance = 12;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };

  /* lumière : clé + hémisphérique douce */
  keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight, new THREE.HemisphereLight(0xf6f1e8, 0x8d8578, 0.75));
  setLightAngle(32);

  /* mur + sol */
  wallMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(WALL_W, WALL_H),
    new THREE.MeshStandardMaterial({ color: 0xEDE4D8, roughness: 0.95 })
  );
  wallMesh.position.set(0, WALL_H / 2, 0);
  wallMesh.receiveShadow = true;
  scene.add(wallMesh);

  floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 14),
    new THREE.MeshStandardMaterial({ color: 0xcfc7b8, roughness: 1 })
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  /* grille murale : texture canvas à cheveux fins */
  gridTex = makeGridTexture('#EDE4D8');
  wallMesh.material.map = gridTex;
  wallMesh.material.needsUpdate = true;

  const ro = new ResizeObserver(() => resize());
  ro.observe(cv.parentElement);
  resize();

  bindStage(cv);
  /* rendu continu pendant l'édition, bridé à ~20 i/s (GPU logiciel) :
     sans frame fraîche, le canvas est effacé par le compositeur */
  let frame = 0;
  renderer.setAnimationLoop(() => {
    if (!MB.open) return;
    controls.update();
    if ((frame++ % 3) === 0) renderer.render(scene, camera);
  });
}

function makeGridTexture(wallHex) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = Math.round(1024 * WALL_H / WALL_W);
  const x = c.getContext('2d');
  x.fillStyle = wallHex; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = 'rgba(10,10,10,.09)'; x.lineWidth = 1;
  for (let i = 1; i < COLS; i++) {
    const px = Math.round((WALL_W - CELL * COLS) / 2 + i * CELL) / WALL_W * c.width;
    x.beginPath(); x.moveTo(px, 0); x.lineTo(px, c.height); x.stroke();
  }
  for (let j = 1; j < ROWS; j++) {
    const py = Math.round((WALL_H - CELL * ROWS) / 2 + j * CELL) / WALL_H * c.height;
    x.beginPath(); x.moveTo(0, py); x.lineTo(c.width, py); x.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function resize() {
  const box = renderer.domElement.parentElement;
  const w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  markDirty();
}

function setLightAngle(deg) {
  const r = THREE.MathUtils.degToRad(deg);
  keyLight.position.set(Math.sin(r) * 5, 4.2, Math.cos(r) * 3 + 2.2);
  keyLight.target.position.set(0, 1.2, 0);
  keyLight.target.updateMatrixWorld();
  markDirty();
}

/* position d’une case (col,row) → monde */
function slotPos(col, row) {
  return new THREE.Vector3(
    (col - (COLS - 1) / 2) * CELL,
    (WALL_H - CELL * ROWS) / 2 + row * CELL + CELL * 0.52,
    0.16
  );
}

/* ────────────────────────────────────────────────────
   éléments du mur : le vrai modèle + étagère + étiquette
   ──────────────────────────────────────────────────── */
async function getModelObject(modelId) {
  if (MB._cache.has(modelId)) return MB._cache.get(modelId).clone(true);
  const m = modelById(modelId);
  if (!m) return null;
  if (!gltfLoader) {
    gltfLoader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('js/vendor/libs/draco/gltf/');
    gltfLoader.setDRACOLoader(draco);
  }
  const path = m.view_file || (m.files && (m.files.GLB || m.files.GLT || {}).path);
  if (!path) return null;
  let obj = null;
  if (path.toLowerCase().endsWith('.obj')) {
    /* OBJ + MTL : même modèle, ensemble léger */
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const objLoader = new OBJLoader();
    obj = objLoader.parse(text);
    obj.traverse(c => {
      if (c.isMesh) {
        if (c.geometry && c.geometry.attributes && !c.geometry.attributes.normal) c.geometry.computeVertexNormals();
        if (!c.material || (!c.material.map && c.material.color && c.material.color.getHex() === 0xffffff && c.material.type === 'MeshPhongMaterial')) {
          c.material = new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.6, metalness: 0.05 });
        }
      }
    });
    try {
      const mtlPath = path.replace(/[^/]*$/, '') + m.id + '.mtl';
      const mres = await fetch(mtlPath);
      if (mres.ok) {
        const mats = new MTLLoader().parse(await mres.text(), path.replace(/[^/]*$/, ''));
        mats.preload();
        obj.traverse(c => {
          if (c.isMesh && c.material && c.material.name && mats.materials[c.material.name]) {
            c.material = mats.materials[c.material.name];
          }
        });
      }
    } catch (e) { /* sans MTL, l’OBJ garde ses matériaux par défaut */ }
  } else {
    if (!gltfLoader) {
      gltfLoader = new GLTFLoader();
      const draco = new DRACOLoader();
      draco.setDecoderPath('js/vendor/libs/draco/gltf/');
      gltfLoader.setDRACOLoader(draco);
    }
    const isGltf = path.toLowerCase().endsWith('.gltf');
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = isGltf ? await res.text() : await res.arrayBuffer();
    const gltf = await new Promise((ok, ko) =>
      gltfLoader.parse(data, path.replace(/[^/]*$/, ''), ok, ko));
    obj = gltf.scene;
  }
  /* normalisation : hauteur cible ≈ 0.62, posé à plat */
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return null;
  const size = new THREE.Vector3(); box.getSize(size);
  let f = 1;
  const maxDim = Math.max(size.x, size.y, size.z);
  if (isFinite(maxDim) && (maxDim > 8 || maxDim < 0.05)) f = 1.6 / maxDim;
  else f = 0.62 / Math.max(size.y, 0.0001);
  obj.scale.setScalar(f);
  obj.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(obj);
  const c = new THREE.Vector3(); box2.getCenter(c);
  const holder = new THREE.Group();
  holder.add(obj);
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box2.min.y;
  obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  downscaleTextures(obj, 1024);
  MB._cache.set(modelId, holder);
  return holder.clone(true);
}

/* les textures 4K sont inutiles sur des petits objets de mur :
   on les rééchantillonne (≤1024 px) — mémoire et envoi GPU divisés */
function downscaleTextures(root, max) {
  const done = new WeakSet();
  root.traverse(o => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
        const tx = m[key];
        if (!tx || !tx.image || done.has(tx)) continue;
        done.add(tx);
        const img = tx.image;
        const w = img.width || (img.videoWidth || 0), h = img.height || 0;
        if (!w || !h || (w <= max && h <= max)) continue;
        const f = Math.min(max / w, max / h);
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * f)); c.height = Math.max(1, Math.round(h * f));
        const x = c.getContext('2d');
        try {
          x.drawImage(img, 0, 0, c.width, c.height);
          const nt = new THREE.CanvasTexture(c);
          nt.colorSpace = tx.colorSpace;
          nt.wrapS = tx.wrapS; nt.wrapT = tx.wrapT;
          nt.flipY = tx.flipY;
          nt.channel = tx.channel;
          m[key] = nt;
          if (tx.dispose) tx.dispose();
        } catch (e) { /* image non dessinable — on garde l’originale */ }
      }
      m.needsUpdate = true;
    }
  });
}

function makeLabel(model) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 132;
  const x = c.getContext('2d');
  x.fillStyle = '#F7F2EA'; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = 'rgba(10,10,10,.5)'; x.lineWidth = 3; x.strokeRect(6, 6, c.width - 12, c.height - 12);
  x.fillStyle = '#0A0A0A';
  x.font = '700 46px "Helvetica Neue", Arial, sans-serif';
  x.fillText(String(model.title).toUpperCase().slice(0, 26), 26, 56);
  x.fillStyle = '#E64D01';
  x.fillRect(26, 72, 42, 5);
  x.fillStyle = '#55504a';
  x.font = '30px ui-monospace, "Courier New", monospace';
  x.fillText(String(model.manufacturer || '—').toUpperCase().slice(0, 30), 26, 112);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.119),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  return mesh;
}

async function buildItem(it) {
  const model = modelById(it.modelId);
  if (!model) return null;
  const g = new THREE.Group();
  g.userData.item = it;

  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(CELL * 0.62, 0.035, 0.3),
    new THREE.MeshStandardMaterial({ color: 0xF7F2EA, roughness: 0.9 })
  );
  shelf.castShadow = true; shelf.receiveShadow = true;
  shelf.position.set(0, -0.008, 0.02);
  g.add(shelf);

  const obj = await getModelObject(it.modelId);
  if (obj) g.add(obj);

  const label = makeLabel(model);
  label.position.set(0, -0.11, 0.16);
  g.add(label);

  applyItem(g, it);
  scene.add(g);
  MB._items.set(it.uid, g);
  return g;
}

function applyItem(g, it) {
  const p = slotPos(it.col, it.row);
  g.position.copy(p);
  g.rotation.y = THREE.MathUtils.degToRad(it.rot || 0);
  g.scale.setScalar(it.scale || 1);
  markDirty();
}

/* ────────────────────────────────────────────────────
   sélection / drag sur le mur
   ──────────────────────────────────────────────────── */
let selHelper = null;

function select(g) {
  MB.sel = g;
  const flt = $('#mbeFloat');
  if (!g) {
    flt.hidden = true;
    if (selHelper) { scene.remove(selHelper); selHelper = null; }
    return;
  }
  const it = g.userData.item, m = modelById(it.modelId);
  $('#fltName').textContent = m ? m.title : '—';
  $('#fltTris').textContent = m ? `${(m.polycount || 0).toLocaleString(LANG === 'fr' ? 'fr-FR' : 'en-US').replace(/\u202f|\u00a0/g, ' ')} TRIS` : '';
  $('#fltRotVal').textContent = `${it.rot || 0}°`;
  $('#fltScaleVal').textContent = `${(it.scale || 1).toFixed(1)}×`;
  flt.hidden = false;
  if (selHelper) scene.remove(selHelper);
  selHelper = new THREE.BoxHelper(g, 0xE64D01);
  scene.add(selHelper);
  markDirty();
}

function itemAt(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((ev.clientX - r.left) / r.width) * 2 - 1,
    -((ev.clientY - r.top) / r.height) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects([...MB._items.values()], true);
  for (const h of hits) {
    let o = h.object;
    while (o && !o.userData.item) o = o.parent;
    if (o) return o;
  }
  return null;
}

function wallPoint(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((ev.clientX - r.left) / r.width) * 2 - 1,
    -((ev.clientY - r.top) / r.height) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObject(wallMesh, false)[0];
  return hit ? hit.point : null;
}

function snapToSlot(p) {
  const col = Math.round((p.x / CELL) + (COLS - 1) / 2);
  const row = Math.round((WALL_H - p.y - CELL / 2) / CELL);
  return {
    col: Math.max(0, Math.min(COLS - 1, col)),
    row: Math.max(0, Math.min(ROWS - 1, row))
  };
}

function bindStage(cv) {
  cv.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const g = itemAt(e);
    if (g) {
      select(g);
      MB.dragging = true;
      controls.enabled = false;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* événement synthétique */ }
    } else {
      select(null);
    }
  });
  cv.addEventListener('pointermove', e => {
    if (!MB.dragging || !MB.sel) return;
    const p = wallPoint(e);
    if (!p) return;
    const it = MB.sel.userData.item;
    const s = snapToSlot(p);
    if (s.col !== it.col || s.row !== it.row) {
      it.col = s.col; it.row = s.row;
      applyItem(MB.sel, it);
      if (selHelper) selHelper.update();
      saveBoards();
    }
  });
  const endDrag = () => { MB.dragging = false; controls.enabled = true; };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
}

/* ────────────────────────────────────────────────────
   planches : rendu du mur depuis les données
   ──────────────────────────────────────────────────── */
function clearWall() {
  MB._items.forEach(g => scene.remove(g));
  MB._items.clear();
  select(null);
}

async function renderBoard() {
  clearWall();
  const items = (MB.board && MB.board.items) || [];
  /* construction séquentielle : étaler les envois GPU (une texture 4K
     à la fois) — le pic parallèle peut bloquer les GPU logiciels */
  for (const it of items) {
    await buildItem(it).catch(() => null);
  }
  $('#mbTitleInput').value = MB.board ? MB.board.name : '';
  applyWall(MB.board ? MB.board.wall : '#EDE4D8');
  setGrid(MB.board ? MB.board.grid !== false : true);
  if (MB.board && typeof MB.board.light === 'number') setLightAngle(MB.board.light);
  markDirty();
}

/* ────────────────────────────────────────────────────
   réglages scène (panneau latéral)
   ──────────────────────────────────────────────────── */
function applyWall(hex) {
  const col = new THREE.Color(hex);
  wallMesh.material.color.set('#ffffff');
  wallMesh.material.map = makeGridTexture(hex);
  wallMesh.material.needsUpdate = true;
  floorMesh.material.color.copy(col).multiplyScalar(0.72);
  if (MB.board) { MB.board.wall = hex; saveBoards(); }
  $$('#wallSwatches .wall-btn').forEach(b => b.classList.toggle('active', b.dataset.wall === hex));
  markDirty();
}

function setGrid(on) {
  MB.grid = on;
  wallMesh.material.map = on ? makeGridTexture(MB.board ? MB.board.wall : '#EDE4D8') : null;
  wallMesh.material.color.set(on ? '#ffffff' : (MB.board ? MB.board.wall : '#EDE4D8'));
  wallMesh.material.needsUpdate = true;
  const b = $('#mbGridToggle');
  if (b) b.textContent = on ? 'ON' : 'OFF';
  markDirty();
}

/* ────────────────────────────────────────────────────
   modales : gestion des planches / ajout / sélecteur
   ──────────────────────────────────────────────────── */
function openModal(id) {
  const m = document.getElementById(id);
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
}
function closeModal(id) {
  const m = document.getElementById(id);
  m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
}

function renderBoardsList() {
  const box = $('#boardsList');
  box.innerHTML = MB.boards.length ? '' : `<div style="font-family:var(--mono);font-size:11px;color:var(--mut);padding:12px 0;">—</div>`;
  MB.boards.forEach(b => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:10px;border:1px solid var(--hair);padding:10px 12px;background:var(--paper);';
    row.innerHTML =
      `<div style="flex:1;min-width:0;"><b style="font-size:13px;text-transform:uppercase;letter-spacing:-.01em;">${esc(b.name)}</b>` +
      `<div style="font-family:var(--mono);font-size:9px;color:var(--mut);text-transform:uppercase;margin-top:2px;">${esc(t('mb_n_items', { n: (b.items || []).length, s: (b.items || []).length > 1 ? 's' : '' }))}</div></div>` +
      `<button class="btn-outline" data-open="${b.id}" style="padding:6px 12px;">${esc(t('mb_open_b'))}</button>` +
      `<button class="btn-outline" data-del="${b.id}" style="padding:6px 10px;border-color:#c81e1e;color:#c81e1e;">✕</button>`;
    box.appendChild(row);
  });
  $$('[data-open]', box).forEach(b => b.addEventListener('click', async () => {
    MB.board = MB.boards.find(x => x.id === b.dataset.open) || MB.board;
    closeModal('mbBoards');
    await openEditor();
  }));
  $$('[data-del]', box).forEach(b => b.addEventListener('click', () => {
    MB.boards = MB.boards.filter(x => x.id !== b.dataset.del);
    if (MB.board && MB.board.id === b.dataset.del) MB.board = MB.boards[0] || null;
    saveBoards();
    toast(t('toast_mb_del'));
    renderBoardsList();
  }));
}

function createBoard(name) {
  const b = { id: uid(), name: name || t('untitled'), items: [], wall: '#EDE4D8', grid: true, light: 32 };
  MB.boards.push(b);
  saveBoards();
  toast(t('toast_mb_new', { b: b.name }));
  return b;
}

function fillBoardSelect() {
  const sel = $('#addBoardSelect');
  sel.innerHTML = MB.boards.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('') +
    `<option value="__new">${esc(t('mb_new_board'))}</option>`;
}

async function addModelToBoard(board, modelId) {
  const used = new Set((board.items || []).map(i => `${i.col}:${i.row}`));
  let col = 0, row = 0, found = false;
  /* on remplit d'abord la rangée du bas (comme des étagères) */
  for (let r = 0; r < ROWS && !found; r++) {
    for (let c = 0; c < COLS && !found; c++) {
      if (!used.has(`${c}:${r}`)) { col = c; row = r; found = true; }
    }
  }
  const it = { uid: uid(), modelId, col, row, rot: 0, scale: 1 };
  board.items = board.items || [];
  board.items.push(it);
  saveBoards();
  toast(t('toast_mb_added', { b: board.name }));
}

/* sélecteur de modèles (depuis l’éditeur) */
function renderPickGrid() {
  const grid = $('#pickGrid');
  grid.innerHTML = MB.db.models.map(m =>
    `<div class="idx-card" data-mid="${esc(m.id)}" data-cursor="VIEW">` +
    `<img class="idx-thumb" src="${esc(m.thumb || `assets/img/thumbs/${m.id}.png`)}" alt="${esc(m.title)}" loading="lazy">` +
    `<div class="idx-info"><div class="idx-cat">${esc(m.manufacturer || '—')}</div>` +
    `<div class="idx-name">${esc(m.title)}</div></div></div>`).join('');
  $$('.idx-card', grid).forEach(el => el.addEventListener('click', async () => {
    if (!MB.board) return;
    await addModelToBoard(MB.board, el.dataset.mid);
    await renderBoard();
    closeModal('mbPick');
  }));
}

/* ────────────────────────────────────────────────────
   ouverture / fermeture de l’éditeur
   ──────────────────────────────────────────────────── */
async function openEditor() {
  if (!MB.board) MB.board = MB.boards[0] || createBoard(t('untitled'));
  MB.open = true;
  const ed = $('#mbEditor');
  ed.classList.add('open');
  ed.setAttribute('aria-hidden', 'false');
  /* pause du rendu principal pendant l’édition */
  const V = window.TA3D && window.TA3D.viewer;
  if (V) V.paused = true;
  /* laisser le compositeur retirer le flou de la modale avant
     l’envoi GPU des modèles (blocage possible sur GPU logiciel) */
  await new Promise(r => setTimeout(r, 350));
  resize();
  await renderBoard();
}

function closeEditor() {
  MB.open = false;
  const ed = $('#mbEditor');
  ed.classList.remove('open');
  ed.setAttribute('aria-hidden', 'true');
  const V = window.TA3D && window.TA3D.viewer;
  if (V && window.TA3D.app.mode !== 'cad') V.paused = false;
}

/* ────────────────────────────────────────────────────
   API publique
   ──────────────────────────────────────────────────── */
window.MB3D = {
  openBoards() {
    renderBoardsList();
    openModal('mbBoards');
  },
  async openAdd(model) {
    $('#addMatName').textContent = model ? model.title : '—';
    fillBoardSelect();
    openModal('mbAdd');
    MB._pendingModel = model ? model.id : null;
  },
  async openBoardById(id) {
    MB.board = MB.boards.find(b => b.id === id) || MB.board;
    await openEditor();
  },
  refreshLang(l) {
    LANG = l === 'en' ? 'en' : 'fr';
    if (MB.open && MB.sel) select(MB.sel);
    if ($('#mbBoards').classList.contains('open')) renderBoardsList();
    if ($('#mbPick').classList.contains('open')) renderPickGrid();
  },
  get isOpen() { return MB.open; },
  get scene() { return scene; },
  get camera() { return camera; },
  get items() { return [...MB._items.values()]; },
  debug() {
    return {
      boards: MB.boards.map(b => ({ name: b.name, n: (b.items || []).length })),
      items: MB._items.size,
      sceneChildren: scene ? scene.children.length : 0,
      open: MB.open, grid: MB.grid
    };
  }
};

/* ────────────────────────────────────────────────────
   démarrage + câblage
   ──────────────────────────────────────────────────── */
function wire() {
  /* fermeture modales (boutons ✕) */
  $$('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));

  /* gestion des planches */
  $('#createBoardBtn').addEventListener('click', () => {
    const inp = $('#newBoardName');
    createBoard(inp.value.trim());
    inp.value = '';
    renderBoardsList();
  });

  /* ajout du modèle courant */
  $('#confirmAddMbBtn').addEventListener('click', async () => {
    const sel = $('#addBoardSelect');
    let board = MB.boards.find(b => b.id === sel.value);
    if (!board) board = createBoard('');
    if (MB._pendingModel) await addModelToBoard(board, MB._pendingModel);
    closeModal('mbAdd');
    MB.board = board;
    await openEditor();
  });

  /* éditeur */
  $('#closeMbEditorBtn').addEventListener('click', closeEditor);
  $('#mbResetViewBtn').addEventListener('click', () => {
    camera.position.set(0, 2.0, 6.4);
    controls.target.set(0, 2.05, 0);
    controls.update();
  });
  $('#mbPickOpenBtn').addEventListener('click', () => { renderPickGrid(); openModal('mbPick'); });
  $('#mbExportBtn').addEventListener('click', () => {
    renderer.render(scene, camera);                 /* capture dans la même tâche */
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(MB.board ? MB.board.name : 'moodboard').replace(/[^\w\-]+/g, '_')}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* inspecteur flottant */
  const rot = d => {
    if (!MB.sel) return;
    const it = MB.sel.userData.item;
    it.rot = ((it.rot || 0) + d + 540) % 360 - 180;
    applyItem(MB.sel, it);
    if (selHelper) selHelper.update();
    $('#fltRotVal').textContent = `${Math.round(it.rot)}°`;
    saveBoards();
  };
  const scl = d => {
    if (!MB.sel) return;
    const it = MB.sel.userData.item;
    it.scale = Math.max(0.4, Math.min(2.4, (it.scale || 1) + d));
    applyItem(MB.sel, it);
    if (selHelper) selHelper.update();
    $('#fltScaleVal').textContent = `${it.scale.toFixed(1)}×`;
    saveBoards();
  };
  $('#fltRotL').addEventListener('click', () => rot(-15));
  $('#fltRotR').addEventListener('click', () => rot(15));
  $('#fltScaleDown').addEventListener('click', () => scl(-0.1));
  $('#fltScaleUp').addEventListener('click', () => scl(0.1));
  $('#fltDel').addEventListener('click', () => {
    if (!MB.sel || !MB.board) return;
    const it = MB.sel.userData.item;
    MB.board.items = MB.board.items.filter(x => x.uid !== it.uid);
    saveBoards();
    renderBoard();
  });

  /* panneau latéral */
  $$('#wallSwatches .wall-btn').forEach(b => b.addEventListener('click', () => applyWall(b.dataset.wall)));
  $('#wallCustomColor').addEventListener('input', e => applyWall(e.target.value));
  $('#mbGridToggle').addEventListener('click', () => { setGrid(!MB.grid); if (MB.board) { MB.board.grid = MB.grid; saveBoards(); } });
  $('#mbLightAngle').addEventListener('input', e => {
    setLightAngle(+e.target.value);
    if (MB.board) { MB.board.light = +e.target.value; saveBoards(); }
  });
  $('#mbLightInt').addEventListener('input', e => { keyLight.intensity = +e.target.value; markDirty(); });

  /* titre de la planche */
  $('#mbTitleInput').addEventListener('change', e => {
    if (!MB.board) return;
    MB.board.name = e.target.value.trim() || t('untitled');
    e.target.value = MB.board.name;
    saveBoards();
  });

  addEventListener('resize', () => { if (MB.open) resize(); });
}

function boot() {
  LANG = document.documentElement.lang === 'en' ? 'en' : 'fr';
  const start = db => {
    if (MB.db) return;                     /* ne démarrer qu’une fois (événement + sondage) */
    MB.db = db;
    loadBoards();
    initScene();
    wire();
    /* planche d’exemple au premier lancement */
    if (!MB.boards.length && db.models.length) {
      const b = createBoard(t('untitled'));
      addModelToBoard(b, db.models[0].id);
    }
  };
  document.addEventListener('ta3d:db', e => start(e.detail), { once: true });
  /* repli : si l’événement est déjà passé (module chargé après) */
  const poll = setInterval(() => {
    if (MB.db) { clearInterval(poll); return; }
    const db = window.TA3D && window.TA3D.app && window.TA3D.app.db;
    if (db) { clearInterval(poll); start(db); }
  }, 400);
  setTimeout(() => clearInterval(poll), 30000);
}

boot();
