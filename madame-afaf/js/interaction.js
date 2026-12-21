"use strict";
/* ============================================================================
   6. INTERACTION : PARALLAXE, ZOOM, SURVOL & GLISSER-COLLER
   ============================================================================ */
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(0, 0);
const camGoalPos = BASE_CAM_POS.clone();
const camGoalTarget = BASE_CAM_TARGET.clone();
const camCurTarget = BASE_CAM_TARGET.clone();
const pointerPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2);

let zoomLevel = 1.0;
let focusWorld = new THREE.Vector3(0, 0.18, 0.1);
let lastPtrClientX = window.innerWidth * 0.5, lastPtrClientY = window.innerHeight * 0.5;
let ptrVelX = 0, ptrVelY = 0;

const drag = {
  active: false, leafIdx: -1, startX: 0, startY: 0, startP: 0,
  lastX: 0, lastT: 0, vel: 0, moved: false, clickedLeft: false, grabV: 0.15
};
const hoverState = { side: 0, amount: 0, target: 0, v: 0.18 };

function markInteracted() {
  if (!hasInteracted) {
    hasInteracted = true;
    document.getElementById("dragHint").classList.add("hide");
  }
}

function updatePointerNDC(e) {
  const r = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - r.top) / r.height) * 2 + 1;
}

function addFlipWindGust(dirSign, strength) {
  CANDLES.forEach(c => {
    const outX = c.isVotive ? -0.9 : 0.9;
    c.windVel.x += (outX * 0.5 + dirSign * 0.8) * strength;
    c.windVel.y += (Math.random() - 0.5) * 0.35 * strength;
  });
}

function setStep(targetStep, instant, grabV = 0.2) {
  const prev = currentStep;
  currentStep = Math.max(0, Math.min(TOTAL_LEAVES, targetStep));
  const delta = Math.abs(currentStep - prev);

  if (delta > 0 && !instant) {
    addFlipWindGust(currentStep > prev ? -1 : 1, Math.min(1.6, 0.65 + delta * 0.14));
  }

  for (let i = 0; i < TOTAL_LEAVES; i++) {
    const st = leafStates[i];
    const tgt = i < currentStep ? 1 : 0;
    if (instant) {
      st.p = tgt; st.target = tgt; st.vp = 0; st.lag = 0; st.vLag = 0; st.delay = 0; st.stick = 0;
    } else if (st.target !== tgt) {
      st.target = tgt;
      st.grabV = grabV;
      st.twist = 1.0;
      if (delta > 1) {
        const order = tgt === 1 ? (i - prev) : (prev - 1 - i);
        st.delay = Math.max(0, order) * Math.min(0.065, 0.42 / delta);
      } else st.delay = 0;
    }
  }
  prefetchAroundStep(currentStep);
  updateUI();
}

function prefetchAroundStep(step) {
  const ids = [step * 2 - 4, step * 2 - 3, step * 2 - 2, step * 2 - 1, step * 2, step * 2 + 1, step * 2 + 2, step * 2 + 3];
  ids.forEach(idx => {
    if (idx >= 0 && idx < TOTAL_PAGES) renderPageCanvas(idx);
  });
}

canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 && e.pointerType === "mouse") return;
  markInteracted();
  updatePointerNDC(e);
  hoverState.target = 0;

  /* Clic sur une planche vidéo (couple pages 31 & 32) : lecture intégrée.
     Page 31 = feuillet 15 DOS (gauche) · page 32 = feuillet 16 FACE (droite). */
  raycaster.setFromCamera(pointerNDC, camera);
  const targets = [rightStaticCap.mesh, leftStaticCap.mesh].filter(m => m.visible);
  const hits = raycaster.intersectObjects(targets, false);

  if (currentStep === 16 && hits.length > 0) {
    const hit = hits[0];
    if (hit.uv && hit.uv.x > 0.14 && hit.uv.x < 0.86 && hit.uv.y > 0.2 && hit.uv.y < 0.9) {
      const clickedRight = hit.object === rightStaticCap.mesh;
      openVideoModal(clickedRight ? 1 : 0);
      return;
    }
  }

  const pt = new THREE.Vector3();
  const hasPt = raycaster.ray.intersectPlane(pointerPlane, pt);
  const localX = hasPt ? (pt.x - bookRoot.position.x) : 0;
  const localZ = hasPt ? pt.z : 0;
  const clickedLeft = localX < 0;
  const grabV = Math.max(0.05, Math.min(0.95, 0.5 - localZ / PAGE_H));

  drag.active = true;
  drag.startX = drag.lastX = e.clientX;
  drag.startY = e.clientY;
  drag.lastT = performance.now();
  drag.vel = 0;
  drag.moved = false;
  drag.clickedLeft = clickedLeft;
  drag.grabV = grabV;
  drag.leafIdx = -1;

  if (!clickedLeft && currentStep < TOTAL_LEAVES) {
    drag.leafIdx = currentStep;
    drag.startP = leafStates[drag.leafIdx].p;
  } else if (clickedLeft && currentStep > 0) {
    drag.leafIdx = currentStep - 1;
    drag.startP = leafStates[drag.leafIdx].p;
  }

  canvas.classList.add("is-dragging");
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
});

canvas.addEventListener("pointermove", (e) => {
  updatePointerNDC(e);
  const dxPtr = e.clientX - lastPtrClientX, dyPtr = e.clientY - lastPtrClientY;
  lastPtrClientX = e.clientX; lastPtrClientY = e.clientY;
  ptrVelX = ptrVelX * 0.5 + dxPtr * 0.5;
  ptrVelY = ptrVelY * 0.5 + dyPtr * 0.5;

  raycaster.setFromCamera(pointerNDC, camera);
  const planePt = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(pointerPlane, planePt)) {
    CANDLES.forEach(c => {
      const dist = Math.hypot(planePt.x - c.worldPos.x, planePt.z - c.worldPos.z);
      if (dist < 1.8) {
        const push = (1 - dist / 1.8) * 0.04;
        c.windVel.x += Math.max(-1.6, Math.min(1.6, ptrVelX * push));
        c.windVel.y += Math.max(-1.6, Math.min(1.6, ptrVelY * push));
      }
    });
  }

  if (!drag.active) {
    const lx = planePt.x - bookRoot.position.x;
    const lz = planePt.z;
    const onRightOuter = currentStep < TOTAL_LEAVES && lx > PAGE_W * 0.56 && lx < PAGE_W * 1.12 && Math.abs(lz) < PAGE_H * 0.55;
    const onLeftOuter = currentStep > 0 && lx < -PAGE_W * 0.56 && lx > -PAGE_W * 1.12 && Math.abs(lz) < PAGE_H * 0.55;

    if (onRightOuter) {
      hoverState.side = 1; hoverState.target = 0.65;
      hoverState.v = Math.max(0.06, Math.min(0.94, 0.5 - lz / PAGE_H));
      canvas.classList.add("is-pointer");
    } else if (onLeftOuter) {
      hoverState.side = -1; hoverState.target = 0.65;
      hoverState.v = Math.max(0.06, Math.min(0.94, 0.5 - lz / PAGE_H));
      canvas.classList.add("is-pointer");
    } else {
      hoverState.target = 0;
      canvas.classList.remove("is-pointer");
    }
    return;
  }

  const dx = e.clientX - drag.startX;
  const dy = e.clientY - drag.startY;
  if (!drag.moved && Math.hypot(dx, dy) > 6) {
    drag.moved = true;
    if (dx < 0 && currentStep < TOTAL_LEAVES) {
      drag.leafIdx = currentStep; drag.startP = leafStates[drag.leafIdx].p;
    } else if (dx > 0 && currentStep > 0) {
      drag.leafIdx = currentStep - 1; drag.startP = leafStates[drag.leafIdx].p;
    }
  }
  if (!drag.moved || drag.leafIdx < 0) return;

  const span = Math.max(240, window.innerWidth * 0.34);
  const nextP = Math.max(0, Math.min(1, drag.startP - dx / span));
  const now = performance.now();
  const dt = Math.max(0.004, (now - drag.lastT) / 1000);
  const instV = -((e.clientX - drag.lastX) / span) / dt;
  drag.vel = drag.vel * 0.5 + instV * 0.5;
  drag.lastX = e.clientX; drag.lastT = now;

  const st = leafStates[drag.leafIdx];
  st.p = nextP;
  st.vp = 0;
  st.delay = 0;
  st.grabV = drag.grabV;
  st.twist = 1.0;
  st.lag += (Math.max(-1.6, Math.min(1.6, instV * 0.42)) - st.lag) * 0.25;
  st.stick = Math.max(st.stick, Math.sin(Math.min(1, nextP / 0.32) * Math.PI) * 0.95);
});

function finishDrag(e) {
  if (!drag.active) return;
  const moved = drag.moved, lIdx = drag.leafIdx, vel = drag.vel, grabV = drag.grabV;
  drag.active = false;
  canvas.classList.remove("is-dragging");

  if (!moved) {
    if (drag.clickedLeft && currentStep > 0) setStep(currentStep - 1, false, grabV);
    else if (!drag.clickedLeft && currentStep < TOTAL_LEAVES) setStep(currentStep + 1, false, grabV);
    return;
  }
  if (lIdx < 0) return;

  const st = leafStates[lIdx];
  const FLICK = 1.15;
  let toLeft;
  if (vel > FLICK) toLeft = true;
  else if (vel < -FLICK) toLeft = false;
  else toLeft = st.p >= 0.5;

  st.vp = Math.max(-4.5, Math.min(4.5, vel * 0.72));
  st.flutter = Math.min(1.0, Math.abs(vel) * 0.35 + 0.22);
  setStep(toLeft ? lIdx + 1 : lIdx, false, grabV);
}

canvas.addEventListener("pointerup", finishDrag);
canvas.addEventListener("pointercancel", finishDrag);

/* Zoom-vers-curseur */
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  markInteracted();
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(pointerPlane, hit)) {
    hit.x = Math.max(-4.2, Math.min(4.2, hit.x));
    hit.z = Math.max(-2.6, Math.min(2.6, hit.z));
    const zoomFactor = e.deltaY < 0 ? 1.14 : 0.87;
    const prevZ = zoomLevel;
    zoomLevel = Math.max(0.88, Math.min(3.1, zoomLevel * zoomFactor));
    if (zoomLevel > prevZ) {
      focusWorld.lerp(new THREE.Vector3(hit.x, 0.22, hit.z), 0.24);
    } else if (zoomLevel < 1.15) {
      focusWorld.lerp(BASE_CAM_TARGET, 0.32);
    }
  }
}, { passive: false });

function resetCamera() {
  zoomLevel = 1.0;
  focusWorld.copy(BASE_CAM_TARGET);
}
canvas.addEventListener("dblclick", resetCamera);
