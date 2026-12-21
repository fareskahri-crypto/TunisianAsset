"use strict";
/* ============================================================================
   8. BOUCLE PRINCIPALE (RÉSOLVEUR 60 FPS + CANDÈLES + TRANSITION CRÉPUSCULE)
   ============================================================================ */
function targetSkyValue() {
  if (skyMode === "midnight") return 0.0;
  if (skyMode === "dawn") return 0.36;
  if (skyMode === "golden") return 0.68;
  if (skyMode === "sunset") return 1.0;
  return currentStep / TOTAL_LEAVES;
}

function updateAtmosphere(dt, tNow) {
  const goal = targetSkyValue();
  skyProgressSmoothed += (goal - skyProgressSmoothed) * (1 - Math.exp(-3.2 * dt));
  const t = skyProgressSmoothed;

  skyUniforms.uProgress.value = t;
  skyUniforms.uTime.value = tNow;

  const fogC = new THREE.Color().setRGB(
    0.035 + 0.14 * Math.pow(t, 1.35),
    0.042 + 0.07 * t,
    0.075 + 0.09 * Math.sin(t * Math.PI)
  );
  scene.fog.color.copy(fogC);
  scene.background.copy(fogC);

  moonRim.intensity = 0.56 * (1 - smoothstepJS(0.28, 0.85, t));
  const sunAmt = smoothstepJS(0.32, 0.96, t);
  sunLight.intensity = sunAmt * 2.15;
  sunLight.color.setRGB(1.0, 0.78 - 0.18 * t, 0.54 - 0.24 * t);
  sunLight.position.set(9.5, 5.4 - 2.3 * t, -5.8 + 1.4 * t);

  hemiLight.intensity = 0.22 + 0.52 * sunAmt;
  hemiLight.color.setRGB(0.18 + 0.52 * t, 0.23 + 0.28 * t, 0.38 + 0.06 * (1 - t));
  hemiLight.groundColor.setRGB(0.08 + 0.16 * t, 0.06 + 0.08 * t, 0.04 + 0.03 * t);

  bookBounce.intensity = 0.2 + 0.38 * sunAmt;
  shaftMat.uniforms.uOpacity.value = smoothstepJS(0.42, 0.95, t) * 0.16;
  dustUniforms.uTime.value = tNow;
  dustUniforms.uPower.value = 0.16 + sunAmt * 0.56;

  const candleGain = 1.0 - 0.26 * sunAmt;
  CANDLES.forEach((c, ci) => {
    c.fUniforms.uTime.value = tNow;
    const k = 18.0, damp = 4.6;
    c.windVel.x += (-k * c.wind.x - damp * c.windVel.x) * dt;
    c.windVel.y += (-k * c.wind.y - damp * c.windVel.y) * dt;
    c.wind.x = Math.max(-1.6, Math.min(1.6, c.wind.x + c.windVel.x * dt));
    c.wind.y = Math.max(-1.6, Math.min(1.6, c.wind.y + c.windVel.y * dt));
    c.fUniforms.uWind.value.copy(c.wind);

    const flick = 1.0 + Math.sin(tNow * 11.4 + ci * 3.7) * 0.06 + Math.sin(tNow * 23.8 + ci) * 0.035;
    c.light.intensity = c.baseInt * candleGain * flick;
    c.glow.material.opacity = (0.64 + 0.14 * flick) * (0.85 + 0.15 * candleGain);
    c.poolMat.emissiveIntensity = 0.68 * flick;
    c.waxMat.emissiveIntensity = (c.isVotive ? 0.3 : 0.22) * flick;

    const windMag = Math.hypot(c.wind.x, c.wind.y);
    c.smokeSpawnTimer -= dt;
    if (windMag > 0.22 && c.smokeSpawnTimer <= 0) {
      c.smokeSpawnTimer = 0.11;
      const slot = c.smokePts.find(s => s.life <= 0);
      if (slot) {
        slot.life = slot.maxLife = 0.9 + Math.random() * 0.7;
        slot.x = c.tipLocal.x; slot.y = c.tipLocal.y; slot.z = c.tipLocal.z;
        slot.vx = c.wind.x * 0.35; slot.vy = 0.42 + Math.random() * 0.18; slot.vz = c.wind.y * 0.35;
      }
    }
    c.smokePts.forEach((s, si) => {
      if (s.life > 0) {
        s.life -= dt;
        s.x += (s.vx + Math.sin(tNow * 3 + si) * 0.06) * dt;
        s.y += s.vy * dt; s.z += s.vz * dt;
        c.smPos[si * 3] = s.x; c.smPos[si * 3 + 1] = s.y; c.smPos[si * 3 + 2] = s.z;
      } else {
        c.smPos[si * 3 + 1] = -20;
      }
    });
    c.smGeo.attributes.position.needsUpdate = true;
  });

  const lbl = document.getElementById("skyLbl");
  if (t < 0.22) lbl.textContent = "Minuit";
  else if (t < 0.48) lbl.textContent = "Aube";
  else if (t < 0.76) lbl.textContent = "Heure Dorée";
  else lbl.textContent = "Coucher";
}

function updateBookAndPages(dt, tNow) {
  hoverState.amount += (hoverState.target - hoverState.amount) * (1 - Math.exp(-10 * dt));

  let sumP = 0;
  const activeIndices = [];
  for (let i = 0; i < TOTAL_LEAVES; i++) {
    const st = leafStates[i];
    if (!(drag.active && drag.leafIdx === i)) {
      if (st.delay > 0) {
        st.delay = Math.max(0, st.delay - dt);
      } else {
        const disp = st.p - st.target;
        const isCoverLeaf = (i === 0 || i === TOTAL_LEAVES - 1);
        /* Couvertures : ressorts plus lourds (feuilles cartonnées épaisses) */
        const stiffness = isCoverLeaf ? 60 : 36;
        const damping   = isCoverLeaf ? 14.5 : 10.2;
        if (Math.abs(disp) > 0.0005 || Math.abs(st.vp) > 0.001) {
          st.vp += (-stiffness * disp - damping * st.vp) * dt;
          st.p = Math.max(0, Math.min(1, st.p + st.vp * dt));
        } else {
          st.p = st.target; st.vp = 0;
        }
      }
      const lagGoal = Math.max(-1.4, Math.min(1.4, st.vp * 0.36));
      st.vLag += (-32 * (st.lag - lagGoal) - 8.5 * st.vLag) * dt;
      st.lag += st.vLag * dt;
      st.stick += (Math.sin(Math.min(1, st.p / 0.32) * Math.PI) * 0.85 - st.stick) * (1 - Math.exp(-10 * dt));
      st.twist *= Math.exp(-3.4 * dt);
      st.flutter *= Math.exp(-4.2 * dt);
    }
    sumP += st.p;
    if (st.p > 0.001 && st.p < 0.999) activeIndices.push(i);
  }

  const shiftGoal = -PAGE_W * 0.5 * (1 - leafStates[0].p) + PAGE_W * 0.5 * leafStates[TOTAL_LEAVES - 1].p;
  bookShiftX += (shiftGoal - bookShiftX) * (1 - Math.exp(-6.5 * dt));
  bookRoot.position.x = bookShiftX;

  const leftFrac = sumP / TOTAL_LEAVES;
  const rightFrac = (TOTAL_LEAVES - sumP) / TOTAL_LEAVES;
  const leftH = Math.max(0.004, leftFrac * MAX_STACK);
  const rightH = Math.max(0.004, rightFrac * MAX_STACK);
  const baseTop = BOARD_THICK;

  stackRightMesh.visible = rightFrac > 0.025;
  stackRightMesh.scale.y = rightH;
  stackRightMesh.position.set(PAGE_W * 0.5, baseTop + rightH * 0.5, 0);

  stackLeftMesh.visible = leftFrac > 0.025;
  stackLeftMesh.scale.y = leftH;
  stackLeftMesh.position.set(-PAGE_W * 0.5, baseTop + leftH * 0.5, 0);

  backBoardL.visible = leftFrac > 0.01 || leafStates[0].p > 0.06;
  backBoardR.visible = rightFrac > 0.01 || leafStates[TOTAL_LEAVES - 1].p < 0.94;

  /* Ruban marque-page */
  const rp = ribbonGeo.attributes.position.array;
  let tRZero = 0;
  for (let i = 0; i < rp.length; i += 3) {
    const ry = rp[i + 1];
    tRZero = (0.525 - ry) / 1.05;
    rp[i] = Math.sin(tNow * 1.4 + tRZero * 2.5) * 0.028 * tRZero + 0.05;
    rp[i + 2] = 0;
  }
  ribbonGeo.attributes.position.needsUpdate = true;
  ribbonMesh.position.set(-0.02, 0.006 + (1 - tRZero) * 0.02, PAGE_H * 0.5 + 0.52);
  ribbonMesh.rotation.x = -Math.PI * 0.5;

  let topRightLeaf = -1, topLeftLeaf = -1;
  for (let i = 0; i < TOTAL_LEAVES; i++) {
    if (leafStates[i].p <= 0.001 && topRightLeaf === -1) topRightLeaf = i;
    if (leafStates[i].p >= 0.999) topLeftLeaf = i;
  }
  if (topRightLeaf >= 0) {
    rightStaticCap.mesh.visible = true;
    assignLeafTextures(rightStaticCap, topRightLeaf);
    deformLeafGeometry(rightStaticCap.data, {
      p: 0, lag: 0, stick: 0, twist: 0, grabV: hoverState.v,
      hoverAmt: (hoverState.side === 1 && activeIndices.length === 0) ? hoverState.amount : 0,
      hoverV: hoverState.v, hoverSide: 1,
      yStartRight: baseTop + rightH + 0.005, yStartLeft: baseTop + leftH + 0.005,
      thick: (topRightLeaf === 0) ? BOARD_THICK : LEAF_THICK,
      stiffScale: (topRightLeaf === 0) ? 0.07 : 1.0,
      stackYRight: baseTop + rightH, stackYLeft: baseTop + leftH, flutter: 0
    });
  } else rightStaticCap.mesh.visible = false;

  if (topLeftLeaf >= 0) {
    leftStaticCap.mesh.visible = true;
    assignLeafTextures(leftStaticCap, topLeftLeaf);
    deformLeafGeometry(leftStaticCap.data, {
      p: 1, lag: 0, stick: 0, twist: 0, grabV: hoverState.v,
      hoverAmt: (hoverState.side === -1 && activeIndices.length === 0) ? hoverState.amount : 0,
      hoverV: hoverState.v, hoverSide: -1,
      yStartRight: baseTop + rightH + 0.005, yStartLeft: baseTop + leftH + 0.005,
      thick: (topLeftLeaf === TOTAL_LEAVES - 1) ? BOARD_THICK : LEAF_THICK,
      stiffScale: (topLeftLeaf === TOTAL_LEAVES - 1) ? 0.07 : 1.0,
      stackYRight: baseTop + rightH, stackYLeft: baseTop + leftH, flutter: 0
    });
  } else leftStaticCap.mesh.visible = false;

  const shownActive = activeIndices.slice(0, ACTIVE_POOL.length);
  ACTIVE_POOL.forEach((slot, sIdx) => {
    if (sIdx >= shownActive.length) { slot.mesh.visible = false; return; }
    const lIdx = shownActive[sIdx];
    const st = leafStates[lIdx];
    slot.mesh.visible = true;
    assignLeafTextures(slot, lIdx);
    const zLift = (TOTAL_LEAVES - lIdx) * 0.0012 + sIdx * 0.008;
    const isCover = (lIdx === 0 || lIdx === TOTAL_LEAVES - 1);
    deformLeafGeometry(slot.data, {
      p: st.p, lag: st.lag, stick: st.stick, twist: st.twist, grabV: st.grabV,
      hoverAmt: 0, hoverV: 0.2, hoverSide: 1,
      yStartRight: baseTop + rightH + 0.012 + zLift,
      yStartLeft: baseTop + leftH + 0.012 + zLift,
      thick: isCover ? BOARD_THICK : LEAF_THICK,
      stiffScale: isCover ? 0.07 : 1.0,
      stackYRight: baseTop + rightH, stackYLeft: baseTop + leftH,
      flutter: st.flutter
    });
  });
}

function updateCamera(dt, tNow) {
  const parX = pointerNDC.x * (0.95 / zoomLevel);
  const parY = pointerNDC.y * (0.48 / zoomLevel);
  const breathe = Math.sin(tNow * 0.55) * 0.05;

  const offset = BASE_CAM_POS.clone().sub(BASE_CAM_TARGET).multiplyScalar(1 / zoomLevel);
  camGoalTarget.set(focusWorld.x + parX * 0.16, focusWorld.y, focusWorld.z - parY * 0.1);
  camGoalPos.set(
    camGoalTarget.x + offset.x + parX * 0.72,
    Math.max(1.25, camGoalTarget.y + offset.y + parY * 0.42 + breathe),
    camGoalTarget.z + offset.z
  );

  const ease = 1 - Math.exp(-6.2 * dt);
  camera.position.lerp(camGoalPos, ease);
  camCurTarget.lerp(camGoalTarget, ease);
  camera.lookAt(camCurTarget);
}

function handleResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(highQuality ? Math.min(2, window.devicePixelRatio || 1) : 1);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", handleResize);
handleResize();

/* Amorçage */
prefetchAroundStep(0);
setStep(0, true, 0.2);
const badge = document.getElementById("loadBadge");
badge.textContent = "36 pages prêtes · WebGL actif";
setTimeout(() => badge.classList.add("hide"), 3200);
setTimeout(() => document.getElementById("dragHint").classList.add("hide"), 6800);

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    pageTexCache.forEach((_, idx) => renderPageCanvas(idx));
  });
}

/* Préchargement silencieux des photos locales */
(function preloadLocalPhotos() {
  const queue = [];
  const seen = new Set();
  PAGE_DEFS.forEach((d, idx) => {
    if (d.img && !seen.has(d.img)) { seen.add(d.img); queue.push({ idx, img: d.img }); }
  });
  let ptr = 0, loaded = 0;
  const worker = async () => {
    while (ptr < queue.length) {
      const it = queue[ptr++];
      await new Promise(resolve => {
        loadPhotoCORS(it.img, null, (res) => {
          if (res.state === "ok") {
            loaded++;
            PAGE_DEFS.forEach((d, pIdx) => { if (d.img === it.img && pageTexCache.has(pIdx)) renderPageCanvas(pIdx); });
          }
          resolve();
        });
      });
    }
  };
  Promise.all(Array.from({ length: 4 }, worker)).then(() => {
    if (loaded > 0) {
      badge.textContent = `${loaded} planches intégrées en 3D · Galerie HD complète`;
      badge.classList.remove("hide");
      setTimeout(() => badge.classList.add("hide"), 3500);
    }
  });
})();

let lastT = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.036, Math.max(0.001, (now - lastT) / 1000));
  lastT = now;
  const tNow = now * 0.001;
  ptrVelX *= Math.exp(-8 * dt);
  ptrVelY *= Math.exp(-8 * dt);

  updateAtmosphere(dt, tNow);
  updateBookAndPages(dt, tNow);
  updateCamera(dt, tNow);
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
