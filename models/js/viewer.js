/* ════════════════════════════════════════════════════════════
   viewer.js — 3D engine (texture-site layout).
   · renders the model into #cv-hero (transparent canvas over
     the paper card), OrbitControls bound to #heroHit
   · loaders: GLB/GLTF (Draco), FBX, OBJ(+MTL), STL, PLY —
     byte-accurate fetch() progress for heavy files
   · modes: shaded · polygon (wire / solid+wire / points)
   · ray tracing: progressive path tracer (three-gpu-pathtracer)
   · smooth camera: damped orbit + tweened zoom / reset
   · adaptive resolution to keep the frame rate stable
   ════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';
import { WebGLPathTracer } from 'three-gpu-pathtracer';

const PALETTE = ['#0A0A0A', '#E64D01', '#1f5fbf', '#0d7a4f', '#8a2be2', '#b8860b', '#e0115f', '#0e7c7b'];

/* HDR equirect environment as a float DataTexture — the path tracer
   requires env maps with raw float data (canvas textures fail). */
function makeEnvDataTexture(w = 64, h = 32) {
  const data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    const base = 0.55 + 0.5 * (1 - Math.abs(t - 0.42) * 2.1);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let r = base, g = base, b = base * 1.02;
      for (const [hx, hy, rad, amp] of [[w * 0.3, h * 0.22, w * 0.09, 4.2], [w * 0.72, h * 0.18, w * 0.07, 3.4]]) {
        const dx = (x - hx) / rad, dy = (y - hy) / rad;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          const f = (1 - d2) * (1 - d2) * amp;
          r += f; g += f; b += f;
        }
      }
      data[i] = Math.max(0.03, r); data[i + 1] = Math.max(0.03, g);
      data[i + 2] = Math.max(0.03, b); data[i + 3] = 1;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;
  return tex;
}

class Viewer {
  constructor(opts) {
    this.o = Object.assign({
      canvas: null, hit: null,
      onStats: null, onProgress: null, onLoaded: null, onError: null, onSpp: null
    }, opts);
    this.mode = 'shaded';
    this.polySub = 'wire';
    this.rtOn = false;
    this.paused = false;
    this.stats = { tris: 0, verts: 0, meshes: 0, dims: '—' };
    this._origMats = new Map();
    this._tweens = [];
    this._fps = { ema: 60, t: 0, frames: 0, lastAdj: 0, scale: 1 };
    this._initGL();
    this._initScene();
    this._initLoaders();
    this._bind();
    this._raf = this._raf.bind(this);
    requestAnimationFrame(this._raf);
  }

  /* ─────────── GL / scene setup ─────────── */
  _initGL() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.o.canvas, antialias: true, alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x000000, 0);   /* transparent — paper card shows through */
    this.isWebGL2 = this.renderer.capabilities.isWebGL2;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.01, 200);
    this.camera.position.set(2.2, 1.5, 2.2);

    /* controls receive pointer events through the hero-hit layer */
    this.controls = new OrbitControls(this.camera, this.o.hit || this.o.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.085;
    this.controls.minDistance = 0.05;
    this.controls.maxDistance = 80;
    this.controls.maxPolarAngle = Math.PI * 0.55;

    this.hemi = new THREE.HemisphereLight(0xf4efe6, 0x777168, 0.85);
    this.key = new THREE.DirectionalLight(0xffffff, 2.1);
    this.key.position.set(2.6, 4.2, 2.2);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.00035;
    this.key.shadow.normalBias = 0.02;
    this.fill = new THREE.DirectionalLight(0xdfe8f2, 0.5);
    this.fill.position.set(-3, 2.4, -2.2);
    this.scene.add(this.hemi, this.key, this.fill);

    /* env: PMREM for raster + float DataTexture for the path tracer */
    this.envDataTex = makeEnvDataTexture();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envPMREM = pmrem.fromEquirectangular(this.envDataTex).texture;
    pmrem.dispose();
    this.scene.environment = this.envPMREM;

    /* soft contact shadow on the paper */
    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.ShadowMaterial({ opacity: 0.3 })
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.modelRoot = new THREE.Group();
    this.scene.add(this.modelRoot);

    /* RT scene (model only + float env) */
    this.rtScene = new THREE.Scene();
    this.rtScene.environment = this.envDataTex;
    this.rtScene.background = new THREE.Color(0xd9dde2);

    this.raycaster = new THREE.Raycaster();
    this._resize();
  }

  _initLoaders() {
    this.draco = new DRACOLoader();
    this.draco.setDecoderPath('js/vendor/libs/draco/gltf/');
    this.gltfLoader = new GLTFLoader().setDRACOLoader(this.draco);
    this.fbxLoader = new FBXLoader();
    this.objLoader = new OBJLoader();
    this.mtlLoader = new MTLLoader();
    this.stlLoader = new STLLoader();
    this.plyLoader = new PLYLoader();
  }

  _bind() {
    this.ro = new ResizeObserver(() => this._resize());
    this.ro.observe(this.o.canvas.parentElement);
    addEventListener('resize', () => this._resize());
    this.controls.addEventListener('change', () => {
      if (this.pt) this.pt.updateCamera();
    });
    this.o.canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (this.o.onError) this.o.onError('WebGL context lost — reload the page to continue.');
    });
    /* double-click: focus orbit target on the surface */
    (this.o.hit || this.o.canvas).addEventListener('dblclick', e => {
      const hit = this.raycastModel(e);
      if (hit) this._tweenVec(this.controls.target, hit, 380);
    });
  }

  _resize() {
    const w = this.o.canvas.parentElement.clientWidth;
    const h = this.o.canvas.parentElement.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.pt) this.pt.updateCamera();
  }

  /* ─────────── loading ─────────── */
  async loadModel({ url, kind, mtlUrl }) {
    if (this._loading) return { ok: false, error: 'busy' };
    this._loading = true;
    const prog = (p, bytes) => { if (this.o.onProgress) this.o.onProgress(p, bytes, kind); };
    try {
      this.disposeModel();
      prog(0, 0);
      const buf = await this._fetch(url, prog);
      prog(0.98, 0);
      let obj = null;
      if (kind === 'glb' || kind === 'gltf') {
        obj = await this._parseGLTF(buf, url);
      } else if (kind === 'fbx') {
        obj = this.fbxLoader.parse(buf, '');
      } else if (kind === 'obj') {
        const text = new TextDecoder().decode(buf);
        obj = this.objLoader.parse(text);
        if (mtlUrl) {
          const mtlBuf = await this._fetch(mtlUrl, null);
          const mats = this.mtlLoader.parse(new TextDecoder().decode(mtlBuf), mtlUrl.replace(/[^/]*$/, ''));
          mats.preload();
          obj.traverse(c => {
            if (c.isMesh && c.material && c.material.name && mats.materials[c.material.name]) {
              c.material = mats.materials[c.material.name];
            }
          });
        }
      } else if (kind === 'stl') {
        const geo = this.stlLoader.parse(buf);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xb9b4aa, roughness: 0.55, metalness: 0.1 }));
        obj = new THREE.Group();
        obj.add(mesh);
      } else if (kind === 'ply') {
        const geo = this.plyLoader.parse(buf);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xb9b4aa, vertexColors: !!geo.attributes.color, roughness: 0.55 }));
        obj = new THREE.Group();
        obj.add(mesh);
      } else {
        throw new Error('Unsupported format: ' + kind);
      }
      if (!obj) throw new Error('Empty file');
      this._onLoaded(obj);
      prog(1, 0);
      if (this.o.onLoaded) this.o.onLoaded(this.stats);
      return { ok: true, stats: this.stats };
    } catch (err) {
      console.error('[viewer] load failed:', err);
      if (this.o.onError) this.o.onError(String(err && err.message || err));
      return { ok: false, error: String(err && err.message || err) };
    } finally {
      this._loading = false;
    }
  }

  _fetch(url, prog) {
    return new Promise(async (resolve, reject) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`);
        const total = parseInt(res.headers.get('Content-Length') || 0, 10);
        if (!res.body || !window.ReadableStream) {
          const b = await res.arrayBuffer();
          if (prog) prog(1);
          return resolve(b);
        }
        const reader = res.body.getReader();
        const chunks = [];
        let recv = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          recv += value.length;
          if (prog) prog(total ? recv / total : 0, recv);
        }
        const out = new Uint8Array(recv);
        let o = 0;
        for (const c of chunks) { out.set(c, o); o += c.length; }
        resolve(out.buffer);
      } catch (e) { reject(e); }
    });
  }

  _parseGLTF(buf, url) {
    return new Promise((resolve, reject) => {
      const isGltfJson = (buf.byteLength > 4 && new Uint8Array(buf, 0, 4)[0] === 0x7b);
      const data = isGltfJson ? new TextDecoder().decode(buf) : buf;
      this.gltfLoader.parse(data, url.replace(/[^/]*$/, ''), g => resolve(g.scene), reject);
    });
  }

  _onLoaded(obj) {
    /* normalize: center XZ, floor at y=0, auto-scale odd units */
    const box = new THREE.Box3().setFromObject(obj);
    let factor = 1;
    if (!box.isEmpty()) {
      const s = new THREE.Vector3();
      box.getSize(s);
      const maxDim = Math.max(s.x, s.y, s.z);
      if (isFinite(maxDim) && (maxDim > 40 || maxDim < 0.04)) factor = 1.6 / maxDim;
    }
    this.factor = factor;
    obj.scale.setScalar(factor);
    obj.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(obj);
    const c = new THREE.Vector3();
    box2.getCenter(c);
    obj.position.x -= c.x;
    obj.position.z -= c.z;
    obj.position.y -= box2.min.y;

    let tris = 0, verts = 0, meshes = 0;
    obj.traverse(o => {
      if (o.isMesh) {
        meshes++;
        const g = o.geometry;
        if (g && g.attributes && !g.attributes.normal) g.computeVertexNormals();
        if (g && g.index) tris += g.index.count / 3;
        else if (g && g.attributes.position) tris += g.attributes.position.count / 3;
        if (g && g.attributes.position) verts += g.attributes.position.count;
        o.castShadow = true;
        o.receiveShadow = true;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
          if (m.emissiveMap) m.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          if (m.envMapIntensity !== undefined) m.envMapIntensity = 1.0;
        }
        this._origMats.set(o.uuid, o.material);
      }
    });
    this.modelRoot.add(obj);
    this.modelRoot.updateMatrixWorld(true);

    const bb = new THREE.Box3().setFromObject(this.modelRoot);
    const sz = new THREE.Vector3();
    bb.getSize(sz);
    const dimsOrig = [sz.x / factor, sz.y / factor, sz.z / factor];
    this.stats = {
      tris: Math.round(tris), verts, meshes,
      dims: dimsOrig.map(d => factor === 1 ? Math.round(d * 1000) : d.toFixed(2)).join(' × '),
      dimVals: dimsOrig
    };

    const r = Math.max(0.3, sz.length() * 0.6);
    const sc = this.key.shadow.camera;
    sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r;
    sc.near = 0.05; sc.far = 20;
    sc.updateProjectionMatrix();
    this.ground.position.y = -0.001;

    this.applyMode(true);
    this.fitCamera(false);
    if (this.pt && this.rtOn) this._rtSetScene();
  }

  disposeModel() {
    if (this.rtOn) this.setRayTracing(false, true);
    const kill = o => {
      o.traverse(n => {
        if (n.isMesh || n.isLine || n.isPoints) {
          if (n.geometry) n.geometry.dispose();
          const mats = Array.isArray(n.material) ? n.material : [n.material];
          for (const m of mats) {
            if (!m) continue;
            for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'specularMap']) {
              if (m[key] && m[key].dispose) m[key].dispose();
            }
            m.dispose();
          }
        }
      });
    };
    kill(this.modelRoot);
    this.modelRoot.clear();
    this._origMats.clear();
    this.stats = { tris: 0, verts: 0, meshes: 0, dims: '—' };
  }

  /* ─────────── modes ─────────── */
  setMode(m, silent) {
    if (m !== 'shaded' && m !== 'polygon') return;
    if (this.mode === m && !silent) return;
    if (m !== 'shaded') this.setRayTracing(false, true);
    this.mode = m;
    this.applyMode();
  }

  applyMode(force) {
    if (!this.modelRoot.children.length && !force) return;
    /* remove helpers from the previous pass FIRST */
    this._polyCleanup && this._polyCleanup();
    this._polyCleanup = null;

    const meshes = [];
    this.modelRoot.traverse(o => { if (o.isMesh && !o.userData._helper) meshes.push(o); });

    for (const m of meshes) m.material = this._origMats.get(m.uuid) || m.material;
    this.ground.visible = true;

    if (this.mode === 'polygon') {
      this._applyPolygon(meshes);
      this.ground.visible = false;
    }
  }

  _applyPolygon(meshes) {
    const helpers = [];
    const mats = [];
    if (this.polySub === 'wire') {
      let i = 0;
      for (const m of meshes) {
        const wm = new THREE.MeshBasicMaterial({ wireframe: true, color: PALETTE[i % PALETTE.length] });
        mats.push(wm);
        m.material = wm;
        i++;
      }
    } else if (this.polySub === 'solid') {
      const solid = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.9, metalness: 0 });
      const wire = new THREE.MeshBasicMaterial({ wireframe: true, color: 0x0A0A0A });
      mats.push(solid, wire);
      for (const m of meshes) {
        m.material = solid;
        const overlay = m.clone();
        overlay.material = wire;
        overlay.userData._helper = true;
        overlay.castShadow = false;
        overlay.receiveShadow = false;
        m.parent.add(overlay);
        helpers.push(overlay);
      }
    } else { /* points */
      const pm = new THREE.PointsMaterial({ color: 0x0A0A0A, size: 0.004, sizeAttenuation: true });
      mats.push(pm);
      for (const m of meshes) {
        const pts = new THREE.Points(m.geometry, pm);
        pts.position.copy(m.position);
        pts.quaternion.copy(m.quaternion);
        pts.scale.copy(m.scale);
        pts.userData._helper = true;
        m.parent.add(pts);
        m.visible = false;
        helpers.push({ obj: pts, mesh: m });
      }
    }
    this._polyCleanup = () => {
      for (const h of helpers) {
        if (h.obj) { h.obj.parent && h.obj.parent.remove(h.obj); h.mesh.visible = true; }
        else { h.parent && h.parent.remove(h); }
      }
      for (const m of mats) m.dispose();
    };
  }

  setPolygonSub(sub) {
    this.polySub = sub;
    this.applyMode();
  }

  /* ─────────── ray tracing ─────────── */
  get rtSupported() {
    return this.isWebGL2 && !!window.WebGL2RenderingContext;
  }

  setRayTracing(on, silent) {
    if (on === this.rtOn) return true;
    if (on) {
      if (!this.rtSupported) {
        if (this.o.onError) this.o.onError('WebGL2 requis pour le ray tracing.');
        return false;
      }
      if (!this.modelRoot.children.length) {
        if (this.o.onError) this.o.onError('Aucun modèle chargé.');
        return false;
      }
      this.rtOn = true;
      try {
        if (!this.pt) this.pt = new WebGLPathTracer(this.renderer);
        this.pt.dynamicLowRes = true;
        this.pt.minSamples = 1;
        this.pt.fadeDuration = 250;
        this.pt.bounces = 5;
        this.pt.filterGlossyFactor = 0.5;
        this._rtSetScene();
      } catch (e) {
        console.error('[viewer] PT init failed', e);
        this.rtOn = false;
        if (!silent && this.o.onError) this.o.onError('Le ray tracing n’a pas pu démarrer sur cet appareil.');
        return false;
      }
    } else {
      this.rtOn = false;
      if (this.pt) {
        if (this.rtScene.children.includes(this.modelRoot)) this.scene.add(this.modelRoot);
        /* three-gpu-pathtracer 0.0.23's dispose() references a removed
           internal — clean up defensively instead */
        try {
          const q = this.pt._quad;
          if (q && q.dispose) q.dispose();
          const core = this.pt._pathTracer;
          if (core && core.dispose) core.dispose();
          const mat = this.pt.material;
          if (mat && mat.envMapInfo && mat.envMapInfo.dispose) mat.envMapInfo.dispose();
        } catch (e) { console.warn('[viewer] pt cleanup', e.message); }
        this.pt = null;
      }
    }
    return true;
  }

  _rtSetScene() {
    if (this.scene.children.includes(this.modelRoot)) this.rtScene.add(this.modelRoot);
    try {
      this.pt.setScene(this.rtScene, this.camera);
      this.pt.reset();
    } catch (e) {
      console.error('[viewer] setScene failed', e);
      this.setRayTracing(false, true);
      if (this.o.onError) this.o.onError('Ray tracing impossible pour ce modèle — mode raster conservé.');
    }
  }

  get rtTarget() { return this._rtTarget || 64; }
  set rtTarget(v) { this._rtTarget = Math.max(1, Math.min(512, v | 0)); }
  get rtSamples() { return this.pt ? this.pt.samples : 0; }

  /* ─────────── camera helpers ─────────── */
  fitCamera(animated) {
    const box = new THREE.Box3().setFromObject(this.modelRoot);
    if (box.isEmpty()) return;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = Math.max(sphere.radius / Math.sin(fovRad / 2) * 1.15, sphere.radius * 1.4 + 0.2);
    const dir = new THREE.Vector3(1, 0.5, 1).normalize();
    const target = sphere.center.clone();
    target.y = Math.max(target.y - sphere.radius * 0.12, 0);
    const pos = target.clone().add(dir.multiplyScalar(dist));
    if (animated) {
      this._tweenVec(this.camera.position, pos, 650);
      this._tweenVec(this.controls.target, target, 650);
    } else {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
    }
  }

  zoomIn() { this._zoomBy(0.78); }
  zoomOut() { this._zoomBy(1.28); }

  _zoomBy(f) {
    const d = this.camera.position.clone().sub(this.controls.target);
    const to = this.controls.target.clone().add(d.multiplyScalar(f));
    this._tweenVec(this.camera.position, to, 240);
  }

  _tweenVec(v, to, dur) {
    this._tweens.push({ t0: performance.now(), dur, obj: v, from: v.clone(), to: to.clone() });
  }

  raycastModel(e) {
    const r = this.o.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.modelRoot, true)
      .filter(h => h.object.isMesh && !h.object.userData._helper);
    return hits.length ? hits[0].point : null;
  }

  /* ─────────── render loop ─────────── */
  _raf(t) {
    requestAnimationFrame(this._raf);
    const dt = this._lastT ? (t - this._lastT) : 16;
    this._lastT = t;
    if (this.paused) return;

    for (let i = this._tweens.length - 1; i >= 0; i--) {
      const tw = this._tweens[i];
      const k = Math.min(1, (t - tw.t0) / tw.dur);
      const e = 1 - Math.pow(1 - k, 3);
      if (tw.obj && tw.obj.isVector3) tw.obj.lerpVectors(tw.from, tw.to, e);
      if (k >= 1) this._tweens.splice(i, 1);
    }

    /* adaptive resolution */
    this._fps.frames++;
    this._fps.t += dt;
    if (this._fps.t >= 1000) {
      const fps = this._fps.frames * 1000 / this._fps.t;
      this._fps.ema = this._fps.ema * 0.6 + fps * 0.4;
      this._fps.frames = 0; this._fps.t = 0;
      if (this.o.onStats) this.o.onStats(Math.round(this._fps.ema), this.renderer.info.render.triangles, this.renderer.info.render.calls);
      if (!this.rtOn && t - this._fps.lastAdj > 2500) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (this._fps.ema < 26 && this._fps.scale > 0.55) {
          this._fps.scale = Math.max(0.55, this._fps.scale - 0.15);
          this.renderer.setPixelRatio(dpr * this._fps.scale);
          this._fps.lastAdj = t;
        } else if (this._fps.ema > 55 && this._fps.scale < 1) {
          this._fps.scale = Math.min(1, this._fps.scale + 0.15);
          this.renderer.setPixelRatio(dpr * this._fps.scale);
          this._fps.lastAdj = t;
        }
      }
    }

    this.controls.update();

    if (this.rtOn && this.pt) {
      if (this.pt.samples < this.rtTarget && !this.pt.isCompiling) {
        try { this.pt.renderSample(); } catch (e) {
          console.error('[viewer] renderSample failed', e);
          this.setRayTracing(false, true);
        }
      }
      if (this.o.onSpp) this.o.onSpp(this.pt.samples);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    this.ro.disconnect();
    this.disposeModel();
    this.renderer.dispose();
  }
}

export { Viewer };
