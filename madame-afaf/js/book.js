"use strict";
/* ============================================================================
   5. RIG DU LIVRE : CARTONNAGE CUIR, COINS LAITON, RUBAN, TAS DE PAPIER
      + FEUILLES VOLUMIQUES ÉPAISSES & PHYSIQUE DE ROULEMENT
   ============================================================================ */
const bookRoot = new THREE.Group();
scene.add(bookRoot);

const leatherMat = new THREE.MeshStandardMaterial({
  map: leatherTex.map, bumpMap: leatherTex.bumpMap, roughnessMap: leatherTex.roughnessMap,
  bumpScale: 0.032, roughness: 1.0, metalness: 0.06
});
const brassCornerMat = new THREE.MeshStandardMaterial({
  map: brassTex, roughness: 0.32, metalness: 0.9, color: 0xc9a662
});

function makeCornerProtector(sx, sz) {
  const g = new THREE.Group();
  const l = 0.26, th = 0.078;
  const barA = new THREE.Mesh(new THREE.BoxGeometry(l, th, 0.04), brassCornerMat);
  barA.position.set(-sx * l * 0.5, 0, 0);
  const barB = new THREE.Mesh(new THREE.BoxGeometry(0.04, th, l), brassCornerMat);
  barB.position.set(0, 0, -sz * l * 0.5);
  const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), brassCornerMat);
  rivet.position.set(-sx * 0.06, th * 0.5, -sz * 0.06);
  g.add(barA, barB, rivet);
  g.castShadow = true;
  return g;
}

/* Planches cartonnées (couverture ÉPAISSE, débords, coins laiton) */
const backBoardR = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + BOARD_OVERHANG, BOARD_THICK, PAGE_H + BOARD_OVERHANG * 2), leatherMat);
backBoardR.position.set((PAGE_W + BOARD_OVERHANG) * 0.5, BOARD_THICK * 0.5, 0);
backBoardR.castShadow = true; backBoardR.receiveShadow = true;
const cRR1 = makeCornerProtector(1, 1); cRR1.position.set((PAGE_W + BOARD_OVERHANG) * 0.5, 0.006, (PAGE_H + BOARD_OVERHANG * 2) * 0.5);
const cRR2 = makeCornerProtector(1, -1); cRR2.position.set((PAGE_W + BOARD_OVERHANG) * 0.5, 0.006, -(PAGE_H + BOARD_OVERHANG * 2) * 0.5);
backBoardR.add(cRR1, cRR2);
bookRoot.add(backBoardR);

const backBoardL = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + BOARD_OVERHANG, BOARD_THICK, PAGE_H + BOARD_OVERHANG * 2), leatherMat);
backBoardL.position.set(-(PAGE_W + BOARD_OVERHANG) * 0.5, BOARD_THICK * 0.5, 0);
backBoardL.castShadow = true; backBoardL.receiveShadow = true;
const cLL1 = makeCornerProtector(-1, 1); cLL1.position.set(-(PAGE_W + BOARD_OVERHANG) * 0.5, 0.006, (PAGE_H + BOARD_OVERHANG * 2) * 0.5);
const cLL2 = makeCornerProtector(-1, -1); cLL2.position.set(-(PAGE_W + BOARD_OVERHANG) * 0.5, 0.006, -(PAGE_H + BOARD_OVERHANG * 2) * 0.5);
backBoardL.add(cLL1, cLL2);
bookRoot.add(backBoardL);

const spineBridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, BOARD_THICK * 1.18, PAGE_H + BOARD_OVERHANG * 2), leatherMat);
spineBridge.position.set(0, BOARD_THICK * 0.55, 0);
spineBridge.receiveShadow = true; spineBridge.castShadow = true;
bookRoot.add(spineBridge);

/* Ruban marque-page cramoisi */
const ribbonMat = new THREE.MeshStandardMaterial({ color: 0x6e1722, roughness: 0.72, metalness: 0.04, side: THREE.DoubleSide });
const ribbonGeo = new THREE.PlaneGeometry(0.11, 1.05, 2, 16);
const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
ribbonMesh.castShadow = true; ribbonMesh.receiveShadow = true;
bookRoot.add(ribbonMesh);

/* Tas de papier stratifiés */
const edgeForeMat = new THREE.MeshStandardMaterial({ map: edgeTexFore, roughness: 0.85, metalness: 0.0 });
const edgeVertMat = new THREE.MeshStandardMaterial({ map: edgeTexVert, roughness: 0.85, metalness: 0.0 });
const stackMats = [edgeForeMat, edgeForeMat, edgeVertMat, edgeVertMat, edgeVertMat, edgeVertMat];

const stackRightMesh = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, 1, PAGE_H), stackMats);
stackRightMesh.castShadow = true; stackRightMesh.receiveShadow = true;
bookRoot.add(stackRightMesh);

const stackLeftMesh = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, 1, PAGE_H), stackMats);
stackLeftMesh.castShadow = true; stackLeftMesh.receiveShadow = true;
bookRoot.add(stackLeftMesh);

/* ---------- FEUILLES VOLUMIQUES + NOYAU DE DÉFORMATION ---------- */
function buildThickLeafGeometry(segU, segV) {
  const NU = segU + 1, NV = segV + 1, G = NU * NV;
  const foreVerts = NV * 2, botVerts = NU * 2, topVerts = NU * 2;
  const totalV = G * 2 + foreVerts + botVerts + topVerts;

  const pos = new Float32Array(totalV * 3);
  const norm = new Float32Array(totalV * 3);
  const uv = new Float32Array(totalV * 2);

  for (let k = 0; k < NV; k++) {
    const v = k / segV;
    for (let j = 0; j < NU; j++) {
      const u = j / segU;
      const fi = k * NU + j;
      uv[fi * 2] = u;
      uv[fi * 2 + 1] = v;
      const bi = G + fi;
      uv[bi * 2] = 1.0 - u;
      uv[bi * 2 + 1] = v;
    }
  }
  const idx = [];
  for (let k = 0; k < segV; k++) {
    for (let j = 0; j < segU; j++) {
      const a = k * NU + j, b = a + 1, c = a + NU + 1, d = a + NU;
      idx.push(a, b, c, a, c, d);
    }
  }
  const frontIdxCount = idx.length;
  for (let k = 0; k < segV; k++) {
    for (let j = 0; j < segU; j++) {
      const a = G + k * NU + j, b = a + 1, c = a + NU + 1, d = a + NU;
      idx.push(a, c, b, a, d, c);
    }
  }
  const backIdxCount = idx.length - frontIdxCount;

  const foreOff = G * 2;
  for (let k = 0; k < NV; k++) {
    const fi = foreOff + k * 2;
    uv[fi * 2] = 0; uv[fi * 2 + 1] = k / segV;
    uv[(fi + 1) * 2] = 1; uv[(fi + 1) * 2 + 1] = k / segV;
  }
  for (let k = 0; k < segV; k++) {
    const f0 = foreOff + k * 2, b0 = f0 + 1, f1 = f0 + 2, b1 = f0 + 3;
    idx.push(f0, b0, f1, b0, b1, f1);
  }
  const botOff = foreOff + foreVerts;
  for (let j = 0; j < NU; j++) {
    const fi = botOff + j * 2;
    uv[fi * 2] = j / segU; uv[fi * 2 + 1] = 0;
    uv[(fi + 1) * 2] = j / segU; uv[(fi + 1) * 2 + 1] = 1;
  }
  for (let j = 0; j < segU; j++) {
    const f0 = botOff + j * 2, b0 = f0 + 1, f1 = f0 + 2, b1 = f0 + 3;
    idx.push(f0, b0, f1, b0, b1, f1);
  }
  const topOff = botOff + botVerts;
  for (let j = 0; j < NU; j++) {
    const fi = topOff + j * 2;
    uv[fi * 2] = j / segU; uv[fi * 2 + 1] = 0;
    uv[(fi + 1) * 2] = j / segU; uv[(fi + 1) * 2 + 1] = 1;
  }
  for (let j = 0; j < segU; j++) {
    const f0 = topOff + j * 2, b0 = f0 + 1, f1 = f0 + 2, b1 = f0 + 3;
    idx.push(f0, f1, b0, b0, f1, b1);
  }
  const rimIdxCount = idx.length - frontIdxCount - backIdxCount;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.addGroup(0, frontIdxCount, 0);
  geo.addGroup(frontIdxCount, backIdxCount, 1);
  geo.addGroup(frontIdxCount + backIdxCount, rimIdxCount, 2);

  return {
    geo, segU, segV, NU, NV, G, foreOff, botOff, topOff,
    cx: new Float32Array(G), cy: new Float32Array(G), cz: new Float32Array(G),
    nx: new Float32Array(G), ny: new Float32Array(G), nz: new Float32Array(G)
  };
}

function makePaperFaceMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    clearcoat: 0.22,
    clearcoatRoughness: 0.36,
    reflectivity: 0.42,
    bumpMap: paperBump,
    bumpScale: 0.008,
    side: THREE.FrontSide
  });
}

const rimEdgeMat = new THREE.MeshStandardMaterial({
  color: 0xebe6db, roughness: 0.86, metalness: 0.0
});

function smoothstepJS(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Noyau de déformation (roulement inextensible + pelage collant).
 * Couvertures 0 & 17 : raideur 0.07 (très rigides), épaisseur BOARD_THICK.
 */
function deformLeafGeometry(data, opts) {
  const {
    p, lag, stick, twist, grabV, hoverAmt, hoverV, hoverSide,
    yStartRight, yStartLeft, thick, stiffScale, stackYRight, stackYLeft, flutter
  } = opts;
  const { geo, segU, segV, NU, NV, G, foreOff, botOff, topOff, cx, cy, cz, nx, ny, nz } = data;
  const ds = PAGE_W / segU;
  const pClamped = Math.max(0, Math.min(1, p));
  const openSin = Math.sin(pClamped * Math.PI);

  const xAnchor = 0.02 * (1 - 2 * pClamped);
  const yAnchor = yStartRight * (1 - pClamped) + yStartLeft * pClamped + 0.015 * openSin;
  const halfT = thick * 0.5;
  const flex = stiffScale;

  for (let k = 0; k <= segV; k++) {
    const v = k / segV;
    const zBase = (0.5 - v) * PAGE_H;

    const dFromGrab = grabV < 0.5 ? Math.max(0, v - grabV) : Math.max(0, grabV - v);
    const diagLead = (0.5 - dFromGrab) * twist * (0.24 * openSin + 0.14 * Math.abs(lag)) * flex;
    const pRow = Math.max(0, Math.min(1, pClamped - diagLead * (pClamped < 0.5 ? 1 : 0.75)));

    const phiBase = Math.PI * pRow;

    const peelIn = Math.sin(Math.min(1, pRow / 0.28) * Math.PI * 0.5) * (1 - smoothstepJS(0.24, 0.74, pRow));
    const rollOut = smoothstepJS(0.45, 0.80, pRow) * (1 - smoothstepJS(0.80, 1.0, pRow));

    let x = xAnchor;
    let y = yAnchor;
    const rowOff = k * NU;
    cx[rowOff] = x; cy[rowOff] = y; cz[rowOff] = zBase;

    for (let j = 1; j <= segU; j++) {
      const uMid = (j - 0.5) / segU;
      const uEnd = j / segU;

      const rightArch = 0.26 * Math.exp(-4.6 * uMid) - 0.068 * Math.pow(uMid, 0.75);
      const leftArch  = -(0.26 * Math.exp(-4.6 * uMid) - 0.068 * Math.pow(uMid, 0.75));
      const archAngle = (rightArch * (1 - pRow) + leftArch * pRow) * (1 - 0.65 * Math.sin(pRow * Math.PI)) * flex;

      const peelAngle = (
        0.58 * Math.sin(Math.PI * uMid * 0.92) * (peelIn * stick)
        - 0.64 * Math.pow(uMid, 1.75) * peelIn * stick
      ) * flex;

      const landWave = (
        -0.52 * Math.sin(Math.PI * uMid) * rollOut
        + 0.42 * Math.pow(uMid, 1.8) * rollOut
      ) * flex;

      const whip = -lag * (0.28 * uMid + 0.52 * uMid * uMid) * flex;
      const sag = -0.14 * openSin * Math.sin(uMid * Math.PI) * flex;
      const wave = flutter * Math.sin(uMid * 4.5 - pRow * 9.0) * uMid * 0.06 * flex;

      let hoverCurl = 0;
      if (hoverAmt > 0.001) {
        const vDist = Math.abs(v - hoverV);
        const cornerMask = Math.max(0, 1 - vDist * 1.65) * smoothstepJS(0.55, 0.98, uMid);
        hoverCurl = hoverSide * hoverAmt * cornerMask * 1.25 * flex;
      }

      const theta = phiBase + archAngle + peelAngle + landWave + whip + sag + wave + hoverCurl;
      x += Math.cos(theta) * ds;
      y += Math.sin(theta) * ds;

      const minFloor = x >= 0 ? stackYRight : stackYLeft;
      const floorBlend = smoothstepJS(0.06, 0.32, Math.abs(x));
      if (pRow < 0.14 || pRow > 0.86 || Math.abs(x) > 0.15) {
        const softY = minFloor + halfT + 0.002;
        if (y < softY && (pRow < 0.3 || pRow > 0.7 || floorBlend > 0.4)) {
          y = softY;
        }
      }

      const zTwist = zBase + Math.sin(theta) * uEnd * (v - grabV) * 0.03 * openSin * flex;

      cx[rowOff + j] = x;
      cy[rowOff + j] = y;
      cz[rowOff + j] = zTwist;
    }
  }

  for (let k = 0; k <= segV; k++) {
    const km = Math.max(0, k - 1), kp = Math.min(segV, k + 1);
    for (let j = 0; j <= segU; j++) {
      const jm = Math.max(0, j - 1), jp = Math.min(segU, j + 1);
      const id = k * NU + j;
      const iL = k * NU + jm, iR = k * NU + jp;
      const iD = km * NU + j, iU = kp * NU + j;

      const tux = cx[iR] - cx[iL], tuy = cy[iR] - cy[iL], tuz = cz[iR] - cz[iL];
      const tvx = cx[iU] - cx[iD], tvy = cy[iU] - cy[iD], tvz = cz[iU] - cz[iD];

      let ox = tuy * tvz - tuz * tvy;
      let oy = tuz * tvx - tux * tvz;
      let oz = tux * tvy - tuy * tvx;
      const len = Math.hypot(ox, oy, oz) || 1;
      nx[id] = ox / len; ny[id] = oy / len; nz[id] = oz / len;
    }
  }

  const posAttr = geo.attributes.position.array;
  const nrmAttr = geo.attributes.normal.array;

  for (let id = 0; id < G; id++) {
    const x = cx[id], y = cy[id], z = cz[id];
    const ox = nx[id], oy = ny[id], oz = nz[id];
    const f3 = id * 3, b3 = (G + id) * 3;
    posAttr[f3] = x + ox * halfT; posAttr[f3 + 1] = y + oy * halfT; posAttr[f3 + 2] = z + oz * halfT;
    nrmAttr[f3] = ox; nrmAttr[f3 + 1] = oy; nrmAttr[f3 + 2] = oz;
    posAttr[b3] = x - ox * halfT; posAttr[b3 + 1] = y - oy * halfT; posAttr[b3 + 2] = z - oz * halfT;
    nrmAttr[b3] = -ox; nrmAttr[b3 + 1] = -oy; nrmAttr[b3 + 2] = -oz;
  }

  const copyRimPair = (dstVertIdx, srcId, enx, eny, enz) => {
    const f3 = dstVertIdx * 3, b3 = (dstVertIdx + 1) * 3;
    const x = cx[srcId], y = cy[srcId], z = cz[srcId];
    const ox = nx[srcId], oy = ny[srcId], oz = nz[srcId];
    posAttr[f3] = x + ox * halfT; posAttr[f3 + 1] = y + oy * halfT; posAttr[f3 + 2] = z + oz * halfT;
    posAttr[b3] = x - ox * halfT; posAttr[b3 + 1] = y - oy * halfT; posAttr[b3 + 2] = z - oz * halfT;
    const ln = Math.hypot(enx, eny, enz) || 1;
    nrmAttr[f3] = nrmAttr[b3] = enx / ln;
    nrmAttr[f3 + 1] = nrmAttr[b3 + 1] = eny / ln;
    nrmAttr[f3 + 2] = nrmAttr[b3 + 2] = enz / ln;
  };
  for (let k = 0; k <= segV; k++) {
    const id = k * NU + segU, prev = id - 1;
    copyRimPair(foreOff + k * 2, id, cx[id] - cx[prev], cy[id] - cy[prev], cz[id] - cz[prev]);
  }
  for (let j = 0; j <= segU; j++) {
    const id = j, next = id + NU;
    copyRimPair(botOff + j * 2, id, cx[id] - cx[next], cy[id] - cy[next], cz[id] - cz[next]);
  }
  for (let j = 0; j <= segU; j++) {
    const id = segV * NU + j, prev = id - NU;
    copyRimPair(topOff + j * 2, id, cx[id] - cx[prev], cy[id] - cy[prev], cz[id] - cz[prev]);
  }

  geo.attributes.position.needsUpdate = true;
  geo.attributes.normal.needsUpdate = true;
  geo.computeBoundingSphere();
}

/* Pool de 5 feuillets dynamiques + 2 caps statiques */
function createLeafSlot() {
  const data = buildThickLeafGeometry(SEG_U, SEG_V);
  const fMat = makePaperFaceMaterial();
  const bMat = makePaperFaceMaterial();
  const mesh = new THREE.Mesh(data.geo, [fMat, bMat, rimEdgeMat]);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.visible = false;
  bookRoot.add(mesh);
  return { data, fMat, bMat, mesh, frontPg: -1, backPg: -1 };
}

const rightStaticCap = createLeafSlot();
const leftStaticCap  = createLeafSlot();
const ACTIVE_POOL = [createLeafSlot(), createLeafSlot(), createLeafSlot(), createLeafSlot(), createLeafSlot()];

function assignLeafTextures(slot, leafIdx) {
  const fPg = leafIdx * 2, bPg = leafIdx * 2 + 1;
  if (slot.frontPg !== fPg) {
    slot.frontPg = fPg;
    const f = renderPageCanvas(fPg);
    slot.fMat.map = f.tex; slot.fMat.roughnessMap = f.rghTex; slot.fMat.needsUpdate = true;
  }
  if (slot.backPg !== bPg) {
    slot.backPg = bPg;
    const b = renderPageCanvas(bPg);
    slot.bMat.map = b.tex; slot.bMat.roughnessMap = b.rghTex; slot.bMat.needsUpdate = true;
  }
  /* Tranche cuir pour les deux feuillets de couverture (0 et TOTAL_LEAVES-1) */
  if (leafIdx === 0 || leafIdx === TOTAL_LEAVES - 1) slot.mesh.material[2] = leatherMat;
  else slot.mesh.material[2] = rimEdgeMat;
}

/* États de ressort par feuillet */
const leafStates = Array.from({ length: TOTAL_LEAVES }, () => ({
  p: 0, vp: 0, target: 0, delay: 0,
  lag: 0, vLag: 0, stick: 0, twist: 0, grabV: 0.2, flutter: 0
}));

let currentStep = 0;
let bookShiftX = -PAGE_W * 0.5;
let skyMode = "auto";
let skyProgressSmoothed = 0;
let highQuality = true;
let hasInteracted = false;
