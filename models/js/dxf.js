/* ════════════════════════════════════════════════════════════
   dxf.js — ASCII DXF parser + Canvas 2D viewer.
   Entities: LINE, LWPOLYLINE, POLYLINE/VERTEX, CIRCLE, ARC, TEXT,
   MTEXT (basic), POINT, INSERT (block flattening), SOLID, 3DFACE.
   Never throws: unknown entities / malformed pairs are skipped.
   ════════════════════════════════════════════════════════════ */

/* Approximate AutoCAD Color Index → CSS color.
   0/256 = ByLayer (null), 1-9 exact, 10-249 hue grid, 250-255 gray. */
function aciToHex(aci) {
  if (aci == null || aci === 0 || aci === 256) return null;
  const fixed = { 1:'#FF0000',2:'#FFFF00',3:'#00FF00',4:'#00FFFF',5:'#0000FF',6:'#FF00FF',7:'#FFFFFF',8:'#808080',9:'#C0C0C0' };
  if (fixed[aci]) return fixed[aci];
  if (aci >= 250) { const g = [51,80,105,130,160,190][aci - 250] ?? 128; return `rgb(${g},${g},${g})`; }
  if (aci >= 10 && aci <= 249) {
    const i = aci - 10, hue = Math.floor(i / 10) * 15;
    const v = 1 - Math.floor((i % 10) / 5) * 0.35;
    const s = 1 - (i % 5) * 0.18;
    const f = n => { const k = (n + hue / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); };
    return `rgb(${f(5)},${f(3)},${f(1)})`;
  }
  return '#FFFFFF';
}

const KNOWN = new Set(['LINE', 'CIRCLE', 'ARC', 'TEXT', 'MTEXT', 'POINT', 'LWPOLYLINE', 'POLYLINE', 'INSERT', 'SOLID', '3DFACE', 'VERTEX', 'SEQEND']);

function parseDXF(text) {
  const out = { layers: {}, order: [], entities: [], blocks: {}, insunits: 4, bounds: null };

  /* 1 ─ tokenize into [code, value] pairs */
  const raw = text.split(/\r\n|\r|\n/);
  const pairs = [];
  for (let i = 0; i + 1 < raw.length;) {
    const c = parseInt(raw[i], 10);
    if (Number.isNaN(c)) { i++; continue; }
    pairs.push([c, raw[i + 1]]);
    i += 2;
  }

  /* 2 ─ walk */
  let section = null, cur = null, poly = null, curBlock = null, expectUnits = false;
  const N = pairs.length;

  const regLayer = (name, color, frozen) => {
    if (!name || out.layers[name]) return;
    out.layers[name] = { color, hex: aciToHex(color), on: !frozen, n: 0 };
    out.order.push(name);
  };
  const bb = (pts) => {
    for (const p of pts) {
      if (!p || !isFinite(p[0]) || !isFinite(p[1])) continue;
      if (!out.bounds) out.bounds = { minx: p[0], miny: p[1], maxx: p[0], maxy: p[1] };
      else {
        if (p[0] < out.bounds.minx) out.bounds.minx = p[0];
        if (p[1] < out.bounds.miny) out.bounds.miny = p[1];
        if (p[0] > out.bounds.maxx) out.bounds.maxx = p[0];
        if (p[1] > out.bounds.maxy) out.bounds.maxy = p[1];
      }
    }
  };
  const store = (e) => {
    if (section === 'BLOCKS' && curBlock) { curBlock.items.push(e); return; }
    out.entities.push(e);
    regLayer(e.layer, e.aci ?? 256, false);
    if (out.layers[e.layer]) out.layers[e.layer].n++;
    switch (e.type) {
      case 'LINE': bb([[e.x1, e.y1], [e.x2, e.y2]]); break;
      case 'CIRCLE': case 'ARC': bb([[e.x - e.r, e.y - e.r], [e.x + e.r, e.y + e.r]]); break;
      case 'TEXT': case 'MTEXT': case 'POINT': bb([[e.x || 0, e.y || 0]]); break;
      case 'LWPOLYLINE': case 'POLYLINE': bb(e.pts || []); break;
      case 'INSERT': bb([[e.x || 0, e.y || 0]]); break;
      case 'SOLID': case '3DFACE':
        bb([[e.x1, e.y1], [e.x2, e.y2], [e.x3, e.y3], [e.x4 ?? e.x3, e.y4 ?? e.y3]]); break;
    }
  };

  const finish = () => {
    if (!cur) return;
    if (cur.kind === 'layer') { regLayer(cur.name, cur.color, cur.frozen); }
    else if (cur.kind === 'vertex') { if (poly && poly.pts) poly.pts.push([cur.x || 0, cur.y || 0]); }
    else if (cur.kind !== 'blockdef') {
      if (cur.type === 'TEXT' || cur.type === 'MTEXT') cur.text = cleanText(cur.text || '');
      store(cur);
    }
    cur = null;
  };

  for (let p = 0; p < N; p++) {
    const [code, val] = pairs[p];

    if (code === 0) {
      const t = val.trim().toUpperCase();
      if (cur && cur.type === t && (t === 'VERTEX')) { finish(); }
      else finish();
      if (t === 'SECTION') { const nx = pairs[++p]; section = nx ? nx[1].trim().toUpperCase() : null; continue; }
      if (t === 'ENDSEC') { section = null; curBlock = null; poly = null; continue; }
      if (t === 'EOF') break;

      if (section === 'HEADER') continue;   /* handled below via 9-codes */

      if (section === 'TABLES' && t === 'LAYER') { cur = { kind: 'layer' }; continue; }
      if (section === 'BLOCKS' && t === 'BLOCK') { cur = { kind: 'blockdef' }; continue; }

      if ((section === 'ENTITIES' || section === 'BLOCKS') && KNOWN.has(t)) {
        if (poly && t !== 'VERTEX' && t !== 'SEQEND') { store(poly); poly = null; }  /* missing SEQEND safety */
        if (t === 'VERTEX') { cur = { kind: 'vertex' }; continue; }
        if (t === 'SEQEND') { if (poly) { store(poly); poly = null; } continue; }
        cur = { type: t, layer: '0', aci: 256 };
        if (t === 'POLYLINE') { cur.pts = []; cur.closed = false; poly = cur; }
        if (t === 'LWPOLYLINE') { cur.pts = []; cur.closed = false; }
        continue;
      }
      continue;
    }

    /* ── data pair ── */
    if (section === 'HEADER' && code === 9 && val.trim() === '$INSUNITS') { expectUnits = true; continue; }
    if (expectUnits && code === 70) { out.insunits = parseInt(val, 10) || out.insunits; expectUnits = false; continue; }
    if (!cur) continue;

    if (cur.kind === 'layer') {
      if (code === 2) cur.name = val;
      else if (code === 62) cur.color = parseInt(val, 10);
      else if (code === 70) cur.frozen = !!(parseInt(val, 10) & 1);
      continue;
    }
    if (cur.kind === 'blockdef') {
      if (code === 2 && !cur.named) { cur.named = true; out.blocks[val] = cur.items = []; curBlock = cur; }
      else if (code === 10) cur.bx = parseFloat(val);
      else if (code === 20) cur.by = parseFloat(val);
      if (curBlock) { curBlock.bx = cur.bx || 0; curBlock.by = cur.by || 0; }
      continue;
    }
    if (cur.kind === 'vertex') {
      if (code === 10) cur.x = parseFloat(val);
      else if (code === 20) cur.y = parseFloat(val);
      continue;
    }

    /* normal entity */
    const f = parseFloat(val);
    switch (code) {
      case 8: cur.layer = val; break;
      case 62: cur.aci = parseInt(val, 10); break;
    }
    switch (cur.type) {
      case 'LINE':
        if (code === 10) cur.x1 = f; else if (code === 20) cur.y1 = f;
        else if (code === 11) cur.x2 = f; else if (code === 21) cur.y2 = f;
        break;
      case 'CIRCLE':
        if (code === 10) cur.x = f; else if (code === 20) cur.y = f;
        else if (code === 40) cur.r = f;
        break;
      case 'ARC':
        if (code === 10) cur.x = f; else if (code === 20) cur.y = f;
        else if (code === 40) cur.r = f;
        else if (code === 50) cur.a1 = f; else if (code === 51) cur.a2 = f;
        break;
      case 'TEXT': case 'MTEXT':
        if (code === 1) cur.text = (cur.text || '') + val;
        else if (code === 10) cur.x = f; else if (code === 20) cur.y = f;
        else if (code === 40) cur.h = f;
        else if (code === 50) cur.rot = f;
        break;
      case 'POINT':
        if (code === 10) cur.x = f; else if (code === 20) cur.y = f;
        break;
      case 'LWPOLYLINE':
        if (code === 70) cur.closed = !!(parseInt(val, 10) & 1);
        else if (code === 10) cur._x = f;
        else if (code === 20) cur.pts.push([cur._x || 0, f]);
        break;
      case 'POLYLINE':
        if (code === 70) cur.closed = !!(parseInt(val, 10) & 1);
        break;
      case 'INSERT':
        if (code === 2) cur.block = val;
        else if (code === 10) cur.x = f; else if (code === 20) cur.y = f;
        else if (code === 41) cur.sx = f; else if (code === 42) cur.sy = f;
        else if (code === 50) cur.rot = f;
        break;
      case 'SOLID': case '3DFACE':
        if (code === 10) cur.x1 = f; else if (code === 20) cur.y1 = f;
        else if (code === 11) cur.x2 = f; else if (code === 21) cur.y2 = f;
        else if (code === 12) cur.x3 = f; else if (code === 22) cur.y3 = f;
        else if (code === 13) cur.x4 = f; else if (code === 23) cur.y4 = f;
        break;
    }
  }
  finish();
  if (poly) store(poly);
  return out;
}

function cleanText(s) {
  return s.replace(/\\[A-Za-z][^;\\]*;/g, '').replace(/[{}]/g, '').replace(/\\P/g, ' ').trim();
}

/* ────────────────────────────────────────────────────
   DXFView — Canvas 2D viewer: pan / wheel-zoom / layers
   ──────────────────────────────────────────────────── */
class DXFView {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.dxf = null;
    this.s = 1; this.ox = 0; this.oy = 0;
    this.onCoords = null;
    this._bind();
  }

  load(parsed) {
    this.dxf = parsed;
    this.fit();
  }

  fit() {
    if (!this.dxf || !this.dxf.bounds) return;
    const w = this.cv.clientWidth, h = this.cv.clientHeight;
    if (!w || !h) return;
    const b = this.dxf.bounds;
    const pad = 0.08;
    const sx = w / ((b.maxx - b.minx) * (1 + pad));
    const sy = h / ((b.maxy - b.miny) * (1 + pad));
    this.s = Math.max(1e-9, Math.min(sx, sy));
    this.ox = (w - (b.maxx + b.minx) * this.s) / 2;
    this.oy = (h + (b.maxy + b.miny) * this.s) / 2;
    this.draw();
  }

  toScreen(x, y) { return [x * this.s + this.ox, -y * this.s + this.oy]; }
  toWorld(px, py) { return [(px - this.ox) / this.s, -(py - this.oy) / this.s]; }

  zoomAt(px, py, f) {
    const [wx, wy] = this.toWorld(px, py);
    this.s *= f;
    const [sx, sy] = this.toScreen(wx, wy);
    this.ox += px - sx; this.oy += py - sy;
    this.draw();
  }

  panBy(dx, dy) { this.ox += dx; this.oy += dy; this.draw(); }

  draw() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.cv.clientWidth, h = this.cv.clientHeight;
    if (w === 0 || h === 0) return;
    if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) {
      this.cv.width = Math.round(w * dpr);
      this.cv.height = Math.round(h * dpr);
    }
    const ctx = this.ctx;
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.transparent) {
      ctx.clearRect(0, 0, w, h);          /* CAD overlay: paper gradient shows through */
    } else {
      const css = getComputedStyle(document.documentElement);
      ctx.fillStyle = css.getPropertyValue('--cad-bg').trim() || '#F7F2EA';
      ctx.fillRect(0, 0, w, h);
    }
    if (!this.dxf) return;
    const ink = dark ? '#F2EFE8' : '#0A0A0A';
    const s = this.s;
    const texts = [];

    for (const lname of this.dxf.order) {
      const L = this.dxf.layers[lname];
      if (!L || !L.on) continue;
      const col = (L.hex && L.hex !== '#FFFFFF') ? L.hex : ink;
      ctx.strokeStyle = col;
      ctx.fillStyle = col;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const e of this.dxf.entities) {
        if (e.layer !== lname) continue;
        this._strokeEntity(ctx, e, s, texts);
      }
      ctx.stroke();
      /* text pass (needs font sizing) */
      for (const e of texts) {
        const [x, y] = this.toScreen(e.x || 0, e.y || 0);
        const px = Math.max(7, (e.h || 2.5) * s);
        ctx.save();
        ctx.font = `${px}px SFMono-Regular, Menlo, Consolas, monospace`;
        if (e.rot) { ctx.translate(x, y); ctx.rotate(-e.rot * Math.PI / 180); ctx.fillText(e.text, 0, 0); }
        else ctx.fillText(e.text, x, y);
        ctx.restore();
      }
      texts.length = 0;
    }
  }

  _strokeEntity(ctx, e, s, texts) {
    switch (e.type) {
      case 'LINE': {
        if (e.x1 == null || e.x2 == null) break;
        const [x1, y1] = this.toScreen(e.x1, e.y1), [x2, y2] = this.toScreen(e.x2, e.y2);
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        break;
      }
      case 'LWPOLYLINE': case 'POLYLINE': {
        if (!e.pts || !e.pts.length) break;
        let p0 = this.toScreen(e.pts[0][0], e.pts[0][1]);
        ctx.moveTo(p0[0], p0[1]);
        for (let k = 1; k < e.pts.length; k++) {
          const p = this.toScreen(e.pts[k][0], e.pts[k][1]);
          ctx.lineTo(p[0], p[1]);
        }
        if (e.closed) ctx.lineTo(p0[0], p0[1]);
        break;
      }
      case 'CIRCLE': {
        if (e.r == null) break;
        const [cx, cy] = this.toScreen(e.x, e.y);
        ctx.moveTo(cx + e.r * s, cy);
        ctx.arc(cx, cy, Math.max(e.r * s, 0.4), 0, Math.PI * 2, false);
        break;
      }
      case 'ARC': {
        if (e.r == null || e.a1 == null || e.a2 == null) break;
        const [cx, cy] = this.toScreen(e.x, e.y);
        const r = Math.max(e.r * s, 0.4);
        const a1 = -e.a1 * Math.PI / 180, a2 = -e.a2 * Math.PI / 180;
        ctx.moveTo(cx + r * Math.cos(a1), cy + r * Math.sin(a1));
        ctx.arc(cx, cy, r, a1, a2, true);
        break;
      }
      case 'POINT': {
        const [x, y] = this.toScreen(e.x || 0, e.y || 0);
        ctx.moveTo(x - 2, y); ctx.lineTo(x + 2, y);
        break;
      }
      case 'SOLID': case '3DFACE': {
        const p1 = this.toScreen(e.x1 ?? 0, e.y1 ?? 0), p2 = this.toScreen(e.x2 ?? 0, e.y2 ?? 0),
              p3 = this.toScreen(e.x3 ?? 0, e.y3 ?? 0), p4 = this.toScreen(e.x4 ?? e.x3 ?? 0, e.y4 ?? e.y3 ?? 0);
        ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]);
        ctx.closePath();
        break;
      }
      case 'INSERT': {
        const blk = this.dxf.blocks && this.dxf.blocks[e.block];
        if (!blk || !blk.items) break;
        const sx = e.sx ?? 1, sy = e.sy ?? e.sx ?? 1;
        const rot = (e.rot || 0) * Math.PI / 180;
        const cosR = Math.cos(rot), sinR = Math.sin(rot);
        const tx = (wx, wy) => {
          const lx = (wx - (blk.bx || 0)) * sx, ly = (wy - (blk.by || 0)) * sy;
          const rx = lx * cosR + ly * sinR, ry = -lx * sinR + ly * cosR;
          return this.toScreen((e.x || 0) + rx, (e.y || 0) + ry);
        };
        for (const be of blk.items) {
          if (be.type === 'LINE' && be.x1 != null && be.x2 != null) {
            const a = tx(be.x1, be.y1), b = tx(be.x2, be.y2);
            ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
          } else if ((be.type === 'LWPOLYLINE' || be.type === 'POLYLINE') && be.pts) {
            const a = tx(be.pts[0][0], be.pts[0][1]);
            ctx.moveTo(a[0], a[1]);
            for (let k = 1; k < be.pts.length; k++) {
              const p = tx(be.pts[k][0], be.pts[k][1]);
              ctx.lineTo(p[0], p[1]);
            }
          } else if (be.type === 'CIRCLE' && be.r != null) {
            const c = tx(be.x, be.y);
            const r = be.r * sx * s;
            ctx.moveTo(c[0] + r, c[1]);
            ctx.arc(c[0], c[1], Math.max(r, 0.4), 0, Math.PI * 2, false);
          }
        }
        break;
      }
      case 'TEXT': case 'MTEXT': {
        if (e.text) texts.push(e);
        break;
      }
    }
  }

  _bind() {
    const cv = this.cv;
    let down = false, lx = 0, ly = 0, moved = false;
    cv.addEventListener('pointerdown', e => {
      down = true; moved = false; lx = e.clientX; ly = e.clientY;
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', e => {
      const r = cv.getBoundingClientRect();
      if (down) {
        if (Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly) > 2) moved = true;
        this.panBy(e.clientX - lx, e.clientY - ly);
        lx = e.clientX; ly = e.clientY;
      } else if (this.onCoords) {
        const [wx, wy] = this.toWorld(e.clientX - r.left, e.clientY - r.top);
        this.onCoords(wx, wy);
      }
    });
    cv.addEventListener('pointerup', () => { down = false; });
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      this.zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.15 : 1 / 1.15);
    }, { passive: false });
    cv.addEventListener('dblclick', () => this.fit());
  }
}

export { parseDXF, DXFView, aciToHex };
