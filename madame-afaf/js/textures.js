"use strict";
/* ============================================================================
   2. PRNG DÉTERMINISTE & TEXTURES PBR PROCÉDURALES (CHÊNE, CUIR, PAPIER, LAITON)
   ============================================================================ */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeOakTextures() {
  const S = 1024, rand = mulberry32(42119);
  const cCol = document.createElement("canvas"), cRgh = document.createElement("canvas"), cBmp = document.createElement("canvas");
  cCol.width = cRgh.width = cBmp.width = S;
  cCol.height = cRgh.height = cBmp.height = S;
  const gC = cCol.getContext("2d"), gR = cRgh.getContext("2d"), gB = cBmp.getContext("2d");

  gC.fillStyle = "#2b1d13"; gC.fillRect(0, 0, S, S);
  gR.fillStyle = "#a8a8a8"; gR.fillRect(0, 0, S, S);
  gB.fillStyle = "#808080"; gB.fillRect(0, 0, S, S);

  const planks = 6, pH = S / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * pH;
    const tone = (rand() - 0.5) * 18;
    const baseR = Math.round(52 + tone), baseG = Math.round(35 + tone * 0.72), baseB = Math.round(23 + tone * 0.45);
    gC.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    gC.fillRect(0, y0, S, pH);

    const freq = 0.012 + rand() * 0.018;
    const phase = rand() * 50;
    for (let y = 0; y < pH; y += 2) {
      const wave = Math.sin((y + p * 31) * 0.24) * 0.5 + Math.sin((y + p * 11) * 0.08 + phase) * 0.5;
      const dark = wave * 12 + (rand() - 0.5) * 7;
      const r = Math.max(18, Math.min(95, Math.round(baseR + dark)));
      const g = Math.max(12, Math.min(72, Math.round(baseG + dark * 0.72)));
      const b = Math.max(8, Math.min(50, Math.round(baseB + dark * 0.48)));
      gC.fillStyle = `rgba(${r},${g},${b},0.65)`;
      gC.fillRect(0, y0 + y, S, 2);

      const rv = Math.max(115, Math.min(220, Math.round(166 - dark * 1.9)));
      gR.fillStyle = `rgb(${rv},${rv},${rv})`;
      gR.fillRect(0, y0 + y, S, 2);

      const bv = Math.max(80, Math.min(180, Math.round(128 + dark * 1.8)));
      gB.fillStyle = `rgb(${bv},${bv},${bv})`;
      gB.fillRect(0, y0 + y, S, 2);
    }

    const cracks = 2 + Math.floor(rand() * 3);
    for (let k = 0; k < cracks; k++) {
      let cx = rand() * S * 0.8, cy = y0 + 14 + rand() * (pH - 28);
      const len = 80 + rand() * 240;
      gC.strokeStyle = "rgba(12,8,5,0.68)";
      gB.strokeStyle = "rgba(18,18,18,0.9)";
      gR.strokeStyle = "rgba(235,235,235,0.9)";
      gC.lineWidth = gB.lineWidth = gR.lineWidth = 0.8 + rand() * 1.6;
      [gC, gB, gR].forEach(ctx => ctx.beginPath());
      [gC, gB, gR].forEach(ctx => ctx.moveTo(cx, cy));
      for (let s = 0; s < 14; s++) {
        cx += len / 14;
        cy += (rand() - 0.5) * 3.2;
        [gC, gB, gR].forEach(ctx => ctx.lineTo(cx, cy));
      }
      [gC, gB, gR].forEach(ctx => ctx.stroke());
    }

    if (rand() > 0.45) {
      const kx = 120 + rand() * (S - 240), ky = y0 + pH * (0.28 + rand() * 0.44);
      const rx = 18 + rand() * 22, ry = 8 + rand() * 9;
      for (let ring = 4; ring >= 1; ring--) {
        gC.strokeStyle = `rgba(18,11,6,${0.26 + (4 - ring) * 0.14})`;
        gC.lineWidth = 1.6;
        gC.beginPath(); gC.ellipse(kx, ky, rx * ring * 0.42, ry * ring * 0.42, 0, 0, Math.PI * 2); gC.stroke();
        gB.strokeStyle = `rgba(55,55,55,0.5)`;
        gB.beginPath(); gB.ellipse(kx, ky, rx * ring * 0.42, ry * ring * 0.42, 0, 0, Math.PI * 2); gB.stroke();
      }
    }

    gC.fillStyle = "rgba(9,6,3,0.92)"; gC.fillRect(0, y0, S, 3);
    gB.fillStyle = "#101010"; gB.fillRect(0, y0, S, 4);
    gR.fillStyle = "#efefef"; gR.fillRect(0, y0, S, 4);
  }

  for (let i = 0; i < 65; i++) {
    const sx = rand() * S, sy = rand() * S, ang = (rand() - 0.5) * 0.9, l = 18 + rand() * 68;
    gC.strokeStyle = "rgba(130,98,70,0.09)"; gC.lineWidth = 0.7;
    gC.beginPath(); gC.moveTo(sx, sy); gC.lineTo(sx + Math.cos(ang) * l, sy + Math.sin(ang) * l); gC.stroke();
    gR.strokeStyle = "rgba(215,215,215,0.22)";
    gR.beginPath(); gR.moveTo(sx, sy); gR.lineTo(sx + Math.cos(ang) * l, sy + Math.sin(ang) * l); gR.stroke();
  }

  const map = new THREE.CanvasTexture(cCol);
  const roughnessMap = new THREE.CanvasTexture(cRgh);
  const bumpMap = new THREE.CanvasTexture(cBmp);
  map.encoding = THREE.sRGBEncoding;
  [map, roughnessMap, bumpMap].forEach(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2.2, 1.8);
    t.anisotropy = 4;
  });
  return { map, roughnessMap, bumpMap };
}

function makeLeatherTextures() {
  const S = 512, rand = mulberry32(99017);
  const cCol = document.createElement("canvas"), cBmp = document.createElement("canvas"), cRgh = document.createElement("canvas");
  cCol.width = cBmp.width = cRgh.width = S;
  cCol.height = cBmp.height = cRgh.height = S;
  const gC = cCol.getContext("2d"), gB = cBmp.getContext("2d"), gR = cRgh.getContext("2d");

  gC.fillStyle = "#231a15"; gC.fillRect(0, 0, S, S);
  gB.fillStyle = "#7f7f7f"; gB.fillRect(0, 0, S, S);
  gR.fillStyle = "#c8c8c8"; gR.fillRect(0, 0, S, S);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * S, y = rand() * S, r = 1.2 + rand() * 3.1;
    const tone = Math.round(28 + rand() * 24);
    gC.fillStyle = `rgba(${tone + 10},${tone + 2},${tone - 3},0.35)`;
    gC.beginPath(); gC.arc(x, y, r, 0, Math.PI * 2); gC.fill();
    const bv = Math.round(130 + rand() * 80);
    gB.fillStyle = `rgba(${bv},${bv},${bv},0.4)`;
    gB.beginPath(); gB.arc(x, y, r, 0, Math.PI * 2); gB.fill();
    const rv = Math.round(138 + rand() * 72);
    gR.fillStyle = `rgba(${rv},${rv},${rv},0.35)`;
    gR.beginPath(); gR.arc(x, y, r, 0, Math.PI * 2); gR.fill();
  }

  for (let k = 0; k < 110; k++) {
    let x = rand() * S, y = rand() * S, a = rand() * Math.PI * 2;
    gC.strokeStyle = "rgba(8,6,4,0.48)"; gC.lineWidth = 0.6 + rand() * 0.8;
    gB.strokeStyle = "rgba(22,22,22,0.85)"; gB.lineWidth = 0.9;
    gR.strokeStyle = "rgba(236,236,236,0.7)"; gR.lineWidth = 0.8;
    [gC, gB, gR].forEach(c => { c.beginPath(); c.moveTo(x, y); });
    const steps = 4 + Math.floor(rand() * 6);
    for (let s = 0; s < steps; s++) {
      a += (rand() - 0.5) * 1.1;
      x += Math.cos(a) * (6 + rand() * 14);
      y += Math.sin(a) * (6 + rand() * 14);
      [gC, gB, gR].forEach(c => c.lineTo(x, y));
    }
    [gC, gB, gR].forEach(c => c.stroke());
  }

  const map = new THREE.CanvasTexture(cCol);
  const bumpMap = new THREE.CanvasTexture(cBmp);
  const roughnessMap = new THREE.CanvasTexture(cRgh);
  map.encoding = THREE.sRGBEncoding;
  [map, bumpMap, roughnessMap].forEach(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; });
  return { map, bumpMap, roughnessMap };
}

function makePaperFiberBump() {
  const S = 512, rand = mulberry32(133791);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() + rand() - 1) * 26;
    const v = Math.max(85, Math.min(185, Math.round(132 + n)));
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.lineCap = "round";
  for (let k = 0; k < 560; k++) {
    const x = rand() * S, y = rand() * S, len = 6 + rand() * 20, ang = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? "rgba(195,195,195,0.22)" : "rgba(70,70,70,0.22)";
    ctx.lineWidth = 0.5 + rand() * 0.7;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2.6);
  return tex;
}

function makeStratifiedEdgeTexture(verticalLines) {
  const S = 256, rand = mulberry32(verticalLines ? 5501 : 5502);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#e8e3d9"; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < S; i += 2) {
    const v = 202 + Math.round((rand() - 0.5) * 44);
    ctx.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
    if (verticalLines) ctx.fillRect(i, 0, 1.5, S);
    else ctx.fillRect(0, i, S, 1.5);
  }
  const grad = verticalLines
    ? ctx.createLinearGradient(0, 0, S, 0)
    : ctx.createLinearGradient(0, 0, 0, S);
  grad.addColorStop(0, "rgba(28,22,16,0.28)");
  grad.addColorStop(0.18, "rgba(255,252,244,0.06)");
  grad.addColorStop(0.85, "rgba(255,252,244,0.04)");
  grad.addColorStop(1, "rgba(28,22,16,0.2)");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBrassTexture() {
  const S = 256, rand = mulberry32(7104);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#9b7a42"; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 650; i++) {
    const x = rand() * S, y = rand() * S, r = 2 + rand() * 8;
    ctx.fillStyle = rand() > 0.35 ? "rgba(62,46,24,0.14)" : "rgba(218,186,112,0.12)";
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}
