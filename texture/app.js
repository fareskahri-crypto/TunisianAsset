(() => {
'use strict';

/* ---------- settings (library.json is the only thing the owner edits) ---------- */
const LIB_URL = 'library.json';
const POLL_MS = 30000;
const CONCURRENCY = 6;
const API = 'https://www.googleapis.com/drive/v3/files';
const THUMB_SIZE = 400;
const DEFAULT_RES = '2K';
const SPACING = 2.3;              // distance between balls on the row
const VISIBLE = 3.2;              // balls further than this from the centre are hidden
const GLASS_POS = [3.3, -1.6];    // the glass collector (bottom right)
const GLASS_R = 1.1;

const MAPS = [
  { key: 'color',     label: 'Color',             re: /^(basecolor|base|albedo|diffuse|diff|color|col)$/ },
  { key: 'normal',    label: 'Normal',            re: /^(normal|nrm|nor|norm)$/ },
  { key: 'roughness', label: 'Roughness',         re: /^(roughness|rough|rgh)$/ },
  { key: 'metalness', label: 'Metalness',         re: /^(metalness|metallic|metal|mtl)$/ },
  { key: 'height',    label: 'Height',            re: /^(height|displacement|disp|bump)$/ },
  { key: 'ao',        label: 'Ambient occlusion', re: /^(ao|occlusion|ambientocclusion)$/ },
  { key: 'opacity',   label: 'Opacity',           re: /^(opacity|alpha)$/ },
  { key: 'specular',  label: 'Specular',          re: /^(specular|spec|gloss|glossiness)$/ },
];

const $ = s => document.querySelector(s);
const els = {
  stage: $('#stage'), search: $('#search'), filters: $('#filters'),
  banner: $('#banner'), hint: $('#hint'), gcount: $('#gcount'), notice: $('#notice')
};

/* ---------- state ---------- */
let CFG = { apiKey: '' };
let CATS = [];                    // [{ name, version, materials }]
let MATS = new Map();             // key -> material
let LIST = [];                    // materials currently on the row (after filter + search)
let DEMO = null;
let filter = 'all', query = '';
let goal = 0, pos = 0;            // goal: index of the centre ball; pos: animated position
let dragging = false;
let drag = { down: false, x: 0, startPos: 0, moved: 0 };
let pinned = false, hoverCentre = false, overBanner = false, hideTimer = null;
let armed = null;                 // { key, map, res, file } – an option waiting for a click on its ball
let collected = 0;
const settings = new Map();       // key -> { res }
const objs = new Map();           // key -> { mesh, mat, idx }
const flights = [];               // balls falling into the glass
let lastCfgText = '';
let pxPerUnit = 100;

const lerp = (a, b, t) => a + (b - a) * t;
const clampIdx = i => (LIST.length ? Math.max(0, Math.min(LIST.length - 1, i)) : 0);

/* ---------- helpers ---------- */
const mapLimit = async (items, limit, fn) => {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  }));
  return out;
};
const pickRes = mat => (mat.resolutions.includes(DEFAULT_RES) ? DEFAULT_RES : mat.resolutions[0]);
function settingsFor(mat) {
  let s = settings.get(mat.key);
  if (!s) { s = { res: pickRes(mat) }; settings.set(mat.key, s); }
  if (!mat.resolutions.includes(s.res)) s.res = pickRes(mat);
  return s;
}
function notify(lines) {
  els.notice.innerHTML = '';
  if (!lines.length) { els.notice.hidden = true; return; }
  els.notice.hidden = false;
  const ul = document.createElement('ul');
  for (const l of lines) { const li = document.createElement('li'); li.textContent = l; ul.appendChild(li); }
  els.notice.appendChild(ul);
}

/* ---------- configuration ---------- */
function parseFolderId(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(/\/folders\/([A-Za-z0-9_-]+)/) || url.match(/[?&]id=([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}
function normalizeEntries(cfg, problems) {
  const list = Array.isArray(cfg.categories) ? cfg.categories : [];
  const valid = [];
  list.forEach((e, i) => {
    const id = parseFolderId(e && e.url);
    const name = e && typeof e.name === 'string' ? e.name.trim() : '';
    const version = Number(e && e.version);
    if (!id || !name || !Number.isFinite(version)) {
      problems.push(`Entry ${i + 1} ignored: needs a Google Drive folder url, a name and a numeric version.`);
      return;
    }
    valid.push({ id, name, version });
  });
  const best = new Map();
  for (const e of valid) {
    const k = e.name.toLowerCase();
    const c = best.get(k);
    if (!c) { best.set(k, e); continue; }
    if (e.version > c.version) { problems.push(`Older version ${c.version} of "${c.name}" ignored.`); best.set(k, e); }
    else problems.push(`Older version ${e.version} of "${e.name}" ignored.`);
  }
  return [...best.values()];
}

/* ---------- Google Drive (metadata only while indexing) ---------- */
async function drive(params) {
  const u = new URL(API);
  Object.entries({ ...params, key: CFG.apiKey }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u);
  if (!r.ok) throw new Error(r.status === 403 || r.status === 404
    ? `Drive returned ${r.status}: check the folder is shared "Anyone with the link" and the ID is correct`
    : `Drive returned ${r.status}`);
  return r.json();
}
async function listChildren(folderId, foldersOnly) {
  const files = [];
  let token = null;
  const mime = foldersOnly ? "mimeType='application/vnd.google-apps.folder'" : "mimeType contains 'image/'";
  do {
    const params = {
      q: `'${folderId}' in parents and trashed=false and ${mime}`,
      fields: 'nextPageToken,files(id,name,mimeType,size,thumbnailLink)',
      pageSize: '1000', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true'
    };
    if (token) params.pageToken = token;
    const d = await drive(params);
    files.push(...(d.files || []));
    token = d.nextPageToken;
  } while (token);
  return files;
}
/* "velvet_4K_basecolor.jpg" -> { map: 'color', res: '4K' } */
function classify(name) {
  const base = name.replace(/\.[^.]+$/, '').toLowerCase();
  const tokens = base.split(/[\s_\-.]+/).filter(Boolean);
  let map = null, res = null;
  for (const t of tokens) {
    if (!map) { const hit = MAPS.find(m => m.re.test(t)); if (hit) map = hit.key; }
    if (!res) {
      const k = t.match(/^(\d+)k$/);
      const px = t.match(/^(\d{3,5})$/);
      if (k) res = k[1] + 'K';
      else if (px) res = Math.round(+px[1] / 1024) + 'K';
    }
  }
  return { map, res };
}
const resNum = r => (r === 'default' ? 0 : parseInt(r, 10) || 0);
function indexMaterial(folder, files, cat) {
  const items = [];
  for (const f of files) {
    if (!/\.(png|jpe?g|webp)$/i.test(f.name)) continue;
    const { map, res } = classify(f.name);
    if (!map) continue;
    items.push({ id: f.id, name: f.name, size: Number(f.size) || 0, map, res: res || 'default' });
  }
  if (!items.length) return null;
  const color = items.find(i => i.map === 'color') || items[0];
  const thumbSource = files.find(f => f.id === color.id);
  return {
    key: `${cat.name}/${folder.id}`, id: folder.id, name: folder.name, category: cat.name, version: cat.version,
    files: items,
    maps: [...new Set(items.map(i => i.map))],
    resolutions: [...new Set(items.map(i => i.res))].sort((a, b) => resNum(a) - resNum(b)),
    thumb: thumbSource ? thumbSource.thumbnailLink || null : null
  };
}
async function buildCatalogue(entries, problems) {
  const cats = await Promise.all(entries.map(async e => {
    try {
      const folders = await listChildren(e.id, true);
      const mats = await mapLimit(folders, CONCURRENCY, async f => {
        try { return indexMaterial(f, await listChildren(f.id, false), e); }
        catch (err) { problems.push(`"${e.name} / ${f.name}" skipped: ${err.message}`); return null; }
      });
      return { ...e, materials: mats.filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)) };
    } catch (err) {
      problems.push(`Category "${e.name}" unavailable: ${err.message}`);
      return null;
    }
  }));
  return cats.filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
}

/* ---------- demo texture: one sphere with three maps (colour, roughness, normal) ---------- */
function makeDemo() {
  const S = 1024;
  const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const color = canvas(), rough = canvas(), height = canvas(), normal = canvas(), noise = canvas();

  const cc = color.getContext('2d');
  const g = cc.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, '#EADBC2');
  g.addColorStop(1, '#B88A5C');
  cc.fillStyle = g;
  cc.fillRect(0, 0, S, S);
  cc.globalAlpha = 0.22;
  for (let i = 0; i < 90; i++) {
    cc.fillStyle = i % 3 ? '#6B4226' : '#F7F2EA';
    cc.beginPath();
    cc.ellipse(Math.random() * S, Math.random() * S, 14 + Math.random() * 120, 6 + Math.random() * 34, Math.random() * Math.PI, 0, Math.PI * 2);
    cc.fill();
  }
  cc.globalAlpha = 1;
  const cd = cc.getImageData(0, 0, S, S), cdd = cd.data;
  for (let i = 0; i < cdd.length; i += 4) { const n = (Math.random() - 0.5) * 14; cdd[i] += n; cdd[i + 1] += n; cdd[i + 2] += n; }
  cc.putImageData(cd, 0, 0);

  const nc0 = noise.getContext('2d');
  const nd = nc0.createImageData(S, S);
  for (let i = 0; i < nd.data.length; i += 4) { const v = Math.random() * 255; nd.data[i] = nd.data[i + 1] = nd.data[i + 2] = v; nd.data[i + 3] = 255; }
  nc0.putImageData(nd, 0, 0);

  const hc = height.getContext('2d');
  hc.filter = 'blur(5px)';
  hc.drawImage(noise, 0, 0);
  hc.filter = 'none';
  const H = hc.getImageData(0, 0, S, S).data;

  const rc = rough.getContext('2d');
  const rd = rc.createImageData(S, S);
  for (let i = 0; i < H.length; i += 4) { const v = 120 + H[i] * 0.35; rd.data[i] = rd.data[i + 1] = rd.data[i + 2] = v; rd.data[i + 3] = 255; }
  rc.putImageData(rd, 0, 0);

  const nrc = normal.getContext('2d');
  const out = nrc.createImageData(S, S);
  const hgt = (x, y) => H[(((y + S) % S) * S + ((x + S) % S)) * 4] / 255;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (hgt(x + 1, y) - hgt(x - 1, y)) * 4;
    const dy = (hgt(x, y + 1) - hgt(x, y - 1)) * 4;
    let nx = -dx, ny = -dy, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const o = (y * S + x) * 4;
    out.data[o] = (nx * 0.5 + 0.5) * 255;
    out.data[o + 1] = (ny * 0.5 + 0.5) * 255;
    out.data[o + 2] = (nz * 0.5 + 0.5) * 255;
    out.data[o + 3] = 255;
  }
  nrc.putImageData(out, 0, 0);
  return { color, rough, normal };
}
function parseDriveId(url) {
  if (typeof url !== 'string') return null;
  const m = url.match(/\/d\/([A-Za-z0-9_-]+)/) || url.match(/[?&]id=([A-Za-z0-9_-]+)/);
  return m ? m[1] : null;
}
function demoCatalogue(cfg) {
  if (!DEMO) DEMO = makeDemo();
  const id = cfg && cfg.demoUrl ? parseDriveId(cfg.demoUrl) : null;
  const useDrive = !!(id && cfg.apiKey && !String(cfg.apiKey).startsWith('YOUR_'));
  const res = useDrive ? 'default' : '1K';
  const mat = {
    key: 'demo/sphere', id: 'demo', name: 'Sphère démo', category: 'Démo', version: 0, demo: true,
    canvases: DEMO,
    files: [
      useDrive
        ? { map: 'color', res, name: 'demo_base_color.jpg', id, size: 0 }
        : { map: 'color', res, name: 'demo_base_color.png', gen: 'color' },
      { map: 'roughness', res, name: 'demo_roughness.png', gen: 'rough' },
      { map: 'normal',    res, name: 'demo_normal.png',    gen: 'normal' },
    ],
    maps: ['color', 'roughness', 'normal'],
    resolutions: [res],
    colorId: useDrive ? id : null,
    thumb: null
  };
  return [{ name: 'Démo', version: 0, materials: [mat] }];
}

/* ---------- catalogue refresh (start + whenever the library file changes) ---------- */
/* library.txt:  apikey = KEY  and  one line per folder:  URL | Category | Version */
function parseTxt(text, problems) {
  const cfg = { apiKey: '', categories: [] };
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const key = line.match(/^apikey\s*=\s*(.+)$/i);
    if (key) { cfg.apiKey = key[1].trim(); return; }
    const demo = line.match(/^demo\s*=\s*(.+)$/i);
    if (demo) { cfg.demoUrl = demo[1].trim(); return; }
    const parts = line.split('|').map(p => p.trim());
    if (parts.length !== 3) {
      problems.push(`Line ${i + 1} ignored: use URL | Category | Version`);
      return;
    }
    cfg.categories.push({ url: parts[0], name: parts[1], version: parts[2] });
  });
  return cfg;
}

async function fetchConfig() {
  for (const [file, kind] of [['library.txt', 'txt'], ['library.json', 'json']]) {
    const r = await fetch(file + '?t=' + Date.now(), { cache: 'no-store' });
    if (r.ok) return { text: await r.text(), kind };
    if (r.status !== 404) throw new Error(`${file} HTTP ${r.status}`);
  }
  throw new Error('no library.txt or library.json found');
}

async function refresh() {
  let found;
  try { found = await fetchConfig(); }
  catch (err) {
    notify([`Could not read the library file (${err.message}). Showing the last catalogue.`]);
    return;
  }
  const { text, kind } = found;
  if (text === lastCfgText) return;
  lastCfgText = text;

  const problems = [];
  let cfg;
  try { cfg = kind === 'txt' ? parseTxt(text, problems) : JSON.parse(text); }
  catch { notify(['library.json is not valid JSON. Showing the last catalogue.']); return; }

  CFG = cfg;
  if (!cfg.apiKey || String(cfg.apiKey).startsWith('YOUR_')) {
    applyCatalogue(demoCatalogue(cfg), [...problems, 'Mode démo — ajoutez votre clé API dans library.txt pour charger votre bibliothèque.']);
    return;
  }
  const entries = normalizeEntries(cfg, problems);
  const cats = await buildCatalogue(entries, problems);
  if (!cats.length) {
    problems.push('Aucune catégorie valide : mode démo.');
    applyCatalogue(demoCatalogue(cfg), problems);
    return;
  }
  applyCatalogue(cats, problems);
}

function applyCatalogue(cats, problems) {
  CATS = cats;
  MATS = new Map();
  CATS.forEach(c => c.materials.forEach(m => MATS.set(m.key, m)));
  for (const [k, o] of objs) {
    if (!MATS.has(k) || o.src !== MATS.get(k)) { scene && scene.remove(o.mesh); objs.delete(k); }
  }
  if (armed && !MATS.has(armed.key)) armed = null;
  if (filter !== 'all' && !CATS.some(c => c.name === filter)) filter = 'all';
  notify(problems);
  renderFilters();
  refreshList();
}

/* ---------- top bar: search and category filter ---------- */
function renderFilters() {
  els.filters.innerHTML = '';
  ['all', ...CATS.map(c => c.name)].forEach(name => {
    const b = document.createElement('button');
    b.className = 'chip-f' + (name === filter ? ' on' : '');
    b.textContent = name === 'all' ? 'Tous' : name;
    b.addEventListener('click', () => { filter = name; goal = 0; pos = 0; renderFilters(); refreshList(); });
    els.filters.appendChild(b);
  });
}
els.search.addEventListener('input', () => { query = els.search.value; goal = 0; pos = 0; refreshList(); });

function refreshList() {
  const q = query.trim().toLowerCase();
  LIST = [];
  for (const c of CATS) {
    if (filter !== 'all' && c.name !== filter) continue;
    for (const m of c.materials) {
      if (q && !(m.name + ' ' + m.category).toLowerCase().includes(q)) continue;
      LIST.push(m);
    }
  }
  goal = clampIdx(Math.round(goal));
  if (renderer) {
    for (const o of objs.values()) o.idx = -1;
    LIST.forEach((m, i) => { ensureObj(m).idx = i; });
  }
  renderBanner();
  updateBanner();
  updateHint();
}

/* ---------- options banner (appears on hover over the centre ball, or after a click) ---------- */
function centreMat() { return LIST[clampIdx(Math.round(goal))] || null; }

function renderBanner() {
  const mat = centreMat();
  els.banner.innerHTML = '';
  if (!mat) return;
  const s = settingsFor(mat);

  const head = document.createElement('div');
  head.className = 'b-head';
  head.innerHTML = '';
  const cat = document.createElement('div'); cat.className = 'b-cat'; cat.textContent = mat.category;
  const name = document.createElement('div'); name.className = 'b-name'; name.textContent = mat.name;
  head.append(cat, name);
  els.banner.appendChild(head);

  if (mat.resolutions.length > 1) {
    const row = document.createElement('div');
    row.className = 'b-res';
    mat.resolutions.forEach(r => {
      const b = document.createElement('button');
      b.className = 'b-chip' + (r === s.res ? ' on' : '');
      b.textContent = r === 'default' ? 'Std' : r;
      b.addEventListener('click', () => { s.res = r; renderBanner(); });
      row.appendChild(b);
    });
    els.banner.appendChild(row);
  }

  MAPS.filter(mp => mat.maps.includes(mp.key)).forEach(mp => {
    const file = mat.files.find(f => f.map === mp.key && f.res === s.res);
    if (!file) return;
    const b = document.createElement('button');
    const isArmed = armed && armed.key === mat.key && armed.map === mp.key && armed.res === s.res;
    b.className = 'b-row' + (isArmed ? ' on' : '');
    b.innerHTML = '';
    const l = document.createElement('span'); l.textContent = mp.label;
    const r = document.createElement('span'); r.textContent = `${s.res === 'default' ? 'Std' : s.res} ↓`;
    b.append(l, r);
    b.addEventListener('click', () => {
      armed = isArmed ? null : { key: mat.key, map: mp.key, res: s.res, file };
      renderBanner(); updateHint();
    });
    els.banner.appendChild(b);
  });
}

function updateBanner() {
  const open = (pinned || hoverCentre || overBanner) && LIST.length > 0;
  els.banner.classList.toggle('open', open);
}

function updateHint() {
  if (armed) {
    const m = MATS.get(armed.key);
    els.hint.textContent = `Cliquez la sphère${m ? ' « ' + m.name + ' »' : ''} pour la déposer dans le verre`;
  } else {
    els.hint.textContent = 'Survolez la sphère centrale · ← → pour défiler';
  }
}

els.banner.addEventListener('pointerenter', () => { overBanner = true; updateBanner(); });
els.banner.addEventListener('pointerleave', () => { overBanner = false; updateBanner(); });

/* ---------- download ---------- */
async function driveMedia(id) {
  const u = new URL(`${API}/${id}`);
  u.searchParams.set('alt', 'media');
  u.searchParams.set('key', CFG.apiKey);
  const r = await fetch(u);
  if (!r.ok) throw new Error('download ' + r.status);
  return r.blob();
}
function canvasBlob(cv) { return new Promise(res => cv.toBlob(res, 'image/png')); }
function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function download(mat, file) {
  try {
    const blob = file.gen ? await canvasBlob(mat.canvases[file.gen]) : await driveMedia(file.id);
    saveBlob(blob, file.name);
  } catch (err) {
    notify([`Téléchargement impossible : ${err.message}`]);
  }
}

/* ---------- 3D: row of balls, glass collector, drop ---------- */
let renderer = null, scene = null, camera = null, geo = null, loader = null, ray = null, ndc = null, glass = null;
const texCache = new Map();

function tintFor(name) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const c = new THREE.Color();
  c.setHSL((h % 360) / 360, 0.12, 0.62);
  return c;
}
function loadThumb(url) {
  const key = url.replace(/=s\d+$/, `=s${THUMB_SIZE}`);
  if (!texCache.has(key)) {
    texCache.set(key, new Promise((res, rej) => {
      loader.load(key, t => { t.anisotropy = 4; res(t); }, undefined, rej);
    }));
  }
  return texCache.get(key);
}
async function driveThumb(id) {
  const u = new URL(`${API}/${id}`);
  u.searchParams.set('fields', 'thumbnailLink');
  u.searchParams.set('key', CFG.apiKey);
  const r = await fetch(u);
  if (!r.ok) return null;
  const d = await r.json();
  return d.thumbnailLink || null;
}
function applyTexture(o, mat) {
  const mm = o.mat;
  if (mat.demo) {
    mm.map = new THREE.CanvasTexture(mat.canvases.color);
    mm.roughnessMap = new THREE.CanvasTexture(mat.canvases.rough);
    mm.normalMap = new THREE.CanvasTexture(mat.canvases.normal);
    mm.normalScale = new THREE.Vector2(0.7, 0.7);
    mm.roughness = 1;
    mm.color.set(0xffffff);
    mm.needsUpdate = true;
    if (mat.colorId) {
      driveThumb(mat.colorId)
        .then(url => (url ? loadThumb(url) : null))
        .then(tex => {
          if (!tex || o.src !== mat) return;
          mm.map = tex;
          mm.needsUpdate = true;
        })
        .catch(() => { /* keep the generated colour if Drive cannot be reached */ });
    }
    return;
  }
  mm.map = null;
  mm.color.copy(tintFor(mat.name));
  mm.needsUpdate = true;
  if (!mat.thumb) return;
  loadThumb(mat.thumb).then(tex => {
    if (!MATS.has(mat.key)) return;
    mm.map = tex;
    mm.color.set(0xffffff);
    mm.needsUpdate = true;
  }).catch(() => { /* keep the tint if the preview cannot load */ });
}
function ensureObj(mat) {
  let o = objs.get(mat.key);
  if (o) return o;
  const m = new THREE.MeshStandardMaterial({ color: 0xbdb8ae, roughness: 0.55, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, m);
  mesh.visible = false;
  mesh.userData.key = mat.key;
  scene.add(mesh);
  o = { mesh, mat: m, idx: -1, src: mat };
  objs.set(mat.key, o);
  applyTexture(o, mat);
  return o;
}

function initScene() {
  if (typeof THREE === 'undefined') {
    notify(['Le moteur 3D n\'a pas pu être chargé.']);
    return false;
  }
  renderer = new THREE.WebGLRenderer({ canvas: els.stage, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const key = new THREE.DirectionalLight(0xffffff, 0.9);
  key.position.set(3, 5, 6);
  scene.add(key);

  geo = new THREE.SphereGeometry(1, 48, 32);
  loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');

  /* the glass collector */
  glass = new THREE.Group();
  glass.position.set(GLASS_POS[0], GLASS_POS[1], 0);
  glass.scale.setScalar(GLASS_R);
  scene.add(glass);
  glass.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false
  })));

  ray = new THREE.Raycaster();
  ndc = new THREE.Vector2();
  new ResizeObserver(resize).observe(els.stage.parentElement);
  resize();
  requestAnimationFrame(frame);
  return true;
}

function resize() {
  if (!renderer) return;
  const w = els.stage.clientWidth, h = els.stage.clientHeight;
  if (w < 10 || h < 10) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(9.5, 4.6 / (tanHalf * camera.aspect));
  camera.position.set(0, 0.2, dist);
  camera.lookAt(0, 0.2, 0);
  const halfW = dist * tanHalf * camera.aspect;
  pxPerUnit = w / (2 * halfW);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!dragging && Math.abs(goal - pos) > 0.0005) pos += (goal - pos) * 0.14;
  else if (!dragging) pos = goal;

  for (const o of objs.values()) {
    if (o.idx < 0) { o.mesh.visible = false; continue; }
    const d = o.idx - pos;
    const vis = Math.abs(d) < VISIBLE;
    o.mesh.visible = vis;
    if (!vis) continue;
    o.mesh.position.set(d * SPACING, 0.2, 0);
    o.mesh.scale.setScalar(Math.max(0.5, 1.15 - 0.4 * Math.abs(d)));
    o.mesh.rotation.y += 0.004;
  }

  for (let i = flights.length - 1; i >= 0; i--) {
    const f = flights[i];
    const t = Math.min(1, (now - f.start) / 900);
    const e = t * t * (3 - 2 * t);
    const m = f.mesh;
    m.position.x = lerp(f.from.x, GLASS_POS[0], e);
    m.position.y = lerp(f.from.y, GLASS_POS[1], e) + Math.sin(Math.PI * t) * 1.2;
    m.scale.setScalar(lerp(f.from.s, 0.34 * GLASS_R, e));
    m.rotation.z = -Math.PI * 2 * e;
    if (t >= 1) {
      scene.remove(m);
      flights.splice(i, 1);
      land(f.key);
    }
  }

  renderer.render(scene, camera);
}

/* a ball that reaches the glass joins the pile inside it and stays until refresh */
function land(key) {
  const o = objs.get(key);
  if (!o) return;
  const b = new THREE.Mesh(geo, o.mat);
  b.scale.setScalar(0.34);
  const k = collected++;
  const a = k * 2.399;
  const r = Math.min(0.4, 0.16 + 0.07 * Math.sqrt(k));
  b.position.set(Math.cos(a) * r, ((k % 3) - 1) * 0.18 - 0.1, Math.sin(a) * r);
  glass.add(b);
  els.gcount.textContent = `${collected} téléchargé${collected > 1 ? 's' : ''}`;
}

function dropBall(idx) {
  const mat = LIST[idx];
  const o = objs.get(mat.key);
  if (!o || !armed) return;
  const file = armed.file;
  armed = null;
  renderBanner(); updateHint();
  const clone = new THREE.Mesh(geo, o.mat);
  clone.position.copy(o.mesh.position);
  clone.scale.copy(o.mesh.scale);
  scene.add(clone);
  flights.push({ mesh: clone, key: mat.key, from: { x: clone.position.x, y: clone.position.y, s: clone.scale.x }, start: performance.now() });
  download(mat, file);
}

/* ---------- pointer: drag the row, hover the centre ball, click to pin / drop ---------- */
function pick(e) {
  const r = els.stage.getBoundingClientRect();
  ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(ndc, camera);
  const meshes = [...objs.values()].filter(o => o.mesh.visible).map(o => o.mesh);
  const h = ray.intersectObjects(meshes)[0];
  if (!h) return null;
  const o = objs.get(h.object.userData.key);
  return o ? { idx: o.idx } : null;
}

function hover(e) {
  if (drag.down || !LIST.length) return;
  const h = pick(e);
  const over = !!h && h.idx === clampIdx(Math.round(goal));
  if (over !== hoverCentre) {
    hoverCentre = over;
    if (over) renderBanner();
    clearTimeout(hideTimer);
    hideTimer = setTimeout(updateBanner, over ? 0 : 220);
  }
}

function handleClick(e) {
  if (!LIST.length) return;
  const h = pick(e);
  if (!h) { pinned = false; updateBanner(); return; }
  if (armed && armed.key === LIST[h.idx].key) { dropBall(h.idx); return; }
  if (h.idx === clampIdx(Math.round(goal))) { pinned = !pinned; updateBanner(); return; }
  goal = h.idx;
  pinned = false;
  renderBanner(); updateBanner();
}

els.stage.addEventListener('pointerdown', e => {
  drag = { down: true, x: e.clientX, startPos: pos, moved: 0 };
});
addEventListener('pointermove', e => {
  if (drag.down) {
    const dx = e.clientX - drag.x;
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved > 5) {
      dragging = true;
      pos = Math.max(0, Math.min(LIST.length - 1, drag.startPos - dx / (pxPerUnit * SPACING)));
    }
    return;
  }
  if (e.target === els.stage) hover(e);
});
addEventListener('pointerup', e => {
  if (!drag.down) return;
  drag.down = false;
  if (dragging) {
    dragging = false;
    goal = clampIdx(Math.round(pos));
    renderBanner(); updateBanner();
    return;
  }
  if (e.target === els.stage) handleClick(e);
});
els.stage.addEventListener('pointerleave', () => {
  if (drag.down) return;
  hoverCentre = false;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(updateBanner, 220);
});

/* keyboard: arrows move the row */
addEventListener('keydown', e => {
  if (document.activeElement === els.search) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    goal = clampIdx(goal + (e.key === 'ArrowRight' ? 1 : -1));
    pinned = false;
    renderBanner(); updateBanner(); updateHint();
  }
});

/* ---------- start ---------- */
initScene();
applyCatalogue(demoCatalogue(null), []);
refresh();
setInterval(refresh, POLL_MS);
})();
