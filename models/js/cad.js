/* ════════════════════════════════════════════════════════════
   cad.js — CAD inspection overlays: overall dimensions (W×D×H),
   grid + axes, 2-point measurement tool with labelled distances.
   All labels are CSS2D objects (crisp, theme-aware via .lbl).
   ════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const INK = 0x0A0A0A;
const ORANGE = 0xE64D01;

function fmtDist(m) {
  if (!isFinite(m)) return '—';
  if (Math.abs(m) >= 0.9995) return `${m.toFixed(3)} m (${Math.round(m * 1000)} mm)`;
  return `${Math.round(m * 1000)} mm`;
}

function makeLabel(text, cls = 'lbl dim') {
  const div = document.createElement('div');
  div.className = cls;
  div.textContent = text;
  const o = new CSS2DObject(div);
  return o;
}

class CADOverlay {
  constructor() {
    this.group = new THREE.Group();          /* dims + grid + axes            */
    this.group.visible = false;
    this.measureGroup = new THREE.Group();   /* measurements                   */
    this.measureGroup.visible = false;
    this.measures = [];
    this.measuring = false;
    this._pending = [];                       /* clicked points of current measurement */
    this._disposables = [];
    this._raycast = null;                     /* fn(evt) → Vector3 | null (set by viewer) */
    this._onClick = null;
    this.onMeasureInfo = null;                 /* cb(text) — last measurement */
  }

  /* ── overall dimensions + grid, sized to the model bbox ── */
  buildFor(bbox) {
    this.clear();
    if (!bbox || bbox.isEmpty()) return;
    const size = new THREE.Vector3(); bbox.getSize(size);
    const min = bbox.min.clone(), max = bbox.max.clone();
    const cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2;
    const off = Math.max(size.x, size.y, size.z) * 0.12;
    const tick = off * 0.06;

    const mat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.85 });
    const gridMat = [new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.10 }),
                     new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.22 })];
    this._disposables.push(mat, ...gridMat);

    /* grid below the model, 1 m major / 0.1 m minor when small */
    const span = Math.max(2, Math.ceil(Math.max(size.x, size.z) * 2.2));
    const gdiv = 20;
    const grid = new THREE.GridHelper(span, gdiv, INK, INK);
    grid.material = gridMat[0];
    grid.position.set(cx, -0.001, cz);
    this.group.add(grid);
    this._disposables.push(grid.geometry);

    /* axes */
    const axLen = span / 2 + 0.15;
    const axMat = new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.9 });
    this._disposables.push(axMat);
    const axis = (a, b) => {
      const g = new THREE.BufferGeometry().setFromPoints([a, b]);
      this._disposables.push(g);
      return new THREE.Line(g, axMat);
    };
    this.group.add(axis(new THREE.Vector3(-axLen + cx, 0, cz), new THREE.Vector3(axLen + cx, 0, cz)));
    this.group.add(axis(new THREE.Vector3(cx, 0, -axLen + cz), new THREE.Vector3(cx, 0, axLen + cz)));
    const lx = makeLabel('X'); lx.position.set(axLen + cx, 0.01, cz); this.group.add(lx);
    const lz = makeLabel('Z'); lz.position.set(cx, 0.01, axLen + cz); this.group.add(lz);
    const ly = makeLabel('Y'); ly.position.set(cx, max.y + off * 0.8, cz); this.group.add(ly);

    /* ── dimension builder: line + extension lines + ticks + label ── */
    const dim = (p1, p2, label, labelPos) => {
      const pts = [];
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const d = dir.clone().normalize();
      const n = Math.abs(d.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const side = new THREE.Vector3().crossVectors(d, n).normalize();
      const t = new THREE.Vector3().crossVectors(side, d).normalize().multiplyScalar(tick);
      /* main line */
      pts.push(p1, p2);
      /* arrow ticks (oblique strokes, drafting style) */
      for (const p of [p1, p2]) {
        pts.push(p.clone().add(t), p.clone().sub(t));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      this._disposables.push(g);
      this.group.add(new THREE.LineSegments(g, mat));
      const l = makeLabel(label);
      l.position.copy(labelPos);
      this.group.add(l);
    };
    /* extension line helper */
    const ext = (from, to) => {
      const g = new THREE.BufferGeometry().setFromPoints([from, to]);
      this._disposables.push(g);
      const m2 = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.35 });
      this._disposables.push(m2);
      this.group.add(new THREE.LineSegments(g, m2));
    };

    /* W — along X, in front of the model (z = max.z + off) */
    const zw = max.z + off, y0 = min.y;
    ext(new THREE.Vector3(min.x, y0, max.z), new THREE.Vector3(min.x, y0, zw));
    ext(new THREE.Vector3(max.x, y0, max.z), new THREE.Vector3(max.x, y0, zw));
    dim(new THREE.Vector3(min.x, y0, zw), new THREE.Vector3(max.x, y0, zw),
        `W ${Math.round(size.x * 1000)}`, new THREE.Vector3(cx, y0, zw + off * 0.22));

    /* D — along Z, right side (x = max.x + off) */
    const xd = max.x + off;
    ext(new THREE.Vector3(max.x, y0, min.z), new THREE.Vector3(xd, y0, min.z));
    ext(new THREE.Vector3(max.x, y0, max.z), new THREE.Vector3(xd, y0, max.z));
    dim(new THREE.Vector3(xd, y0, min.z), new THREE.Vector3(xd, y0, max.z),
        `D ${Math.round(size.z * 1000)}`, new THREE.Vector3(xd + off * 0.22, y0, cz));

    /* H — vertical, at the front-right corner */
    const xh = xd + off * 0.6, zh = zw + off * 0.6;
    ext(new THREE.Vector3(max.x, min.y, max.z), new THREE.Vector3(xh, min.y, zh));
    ext(new THREE.Vector3(max.x, max.y, max.z), new THREE.Vector3(xh, max.y, zh));
    dim(new THREE.Vector3(xh, min.y, zh), new THREE.Vector3(xh, max.y, zh),
        `H ${Math.round(size.y * 1000)}`, new THREE.Vector3(xh + off * 0.22, (min.y + max.y) / 2, zh));
  }

  /* ── measurement tool ── */
  attach(viewer) {
    this._raycast = e => viewer.raycastModel(e);
  }

  setMeasuring(on) {
    this.measuring = !!on;
    this._pending = [];
    return this.measuring;
  }

  handlePointer(e) {
    if (!this.measuring || !this._raycast) return false;
    const hit = this._raycast(e);
    if (!hit) return true;               /* measuring active but missed: swallow */
    this._pending.push(hit.clone());
    this._addMarker(hit);
    if (this._pending.length >= 2) {
      const [a, b] = this._pending;
      this._createMeasure(a, b);
      this._pending = [];
    }
    return true;                          /* consumed — no orbit start */
  }

  _addMarker(p) {
    const g = new THREE.SphereGeometry(0.008, 12, 8);
    const m = new THREE.MeshBasicMaterial({ color: ORANGE });
    this._disposables.push(g, m);
    const s = new THREE.Mesh(g, m);
    s.position.copy(p);
    this.measureGroup.add(s);
    if (this._pending.length === 1) this._tempMarker = s;
    else if (this._pending.length === 2 && this._tempMarker) { /* first kept as part of measure */ }
  }

  _createMeasure(a, b) {
    const g = new THREE.BufferGeometry().setFromPoints([a, b]);
    const m = new THREE.LineBasicMaterial({ color: ORANGE });
    this._disposables.push(g, m);
    const line = new THREE.Line(g, m);
    this.measureGroup.add(line);
    const dist = a.distanceTo(b);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    const lbl = makeLabel(fmtDist(dist), 'lbl meas');
    lbl.position.copy(mid);
    this.measureGroup.add(lbl);
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y), dz = Math.abs(a.z - b.z);
    this.measures.push({ line, lbl, dist, dx, dy, dz });
    if (this.onMeasureInfo) this.onMeasureInfo(fmtDist(dist), { dx, dy, dz, dist });
  }

  clearMeasures() {
    for (const m of this.measures) {
      this.measureGroup.remove(m.line);
      if (m.lbl.element && m.lbl.element.parentNode) m.lbl.element.parentNode.removeChild(m.lbl.element);
    }
    this.measures = [];
    this._pending = [];
    /* remove stray markers */
    while (this.measureGroup.children.length) {
      const c = this.measureGroup.children[0];
      this.measureGroup.remove(c);
    }
  }

  setDimsVisible(v) { this.group.visible = !!v; }
  setMeasuresVisible(v) { this.measureGroup.visible = !!v; }

  clear() {
    const kill = obj => {
      obj.traverse(o => {
        if (o.isCSS2DObject && o.element && o.element.parentNode) o.element.parentNode.removeChild(o.element);
      });
      this.group.remove(obj);
    };
    for (const c of [...this.group.children]) kill(c);
    this.clearMeasures();
    for (const d of this._disposables) { try { d.dispose(); } catch (e) { /* ok */ } }
    this._disposables = [];
  }
}

export { CADOverlay, fmtDist };
