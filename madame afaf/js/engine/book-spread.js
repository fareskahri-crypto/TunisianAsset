window.FAB3D = window.FAB3D || {};

window.FAB3D.BookSpread = (function () {
  let bookEl, bookViewport, bookShadowEl, bookContactEl, bookSpineEl, stackLeftEl, stackRightEl, spineGutterEl, curlPoolEl;
  let pages = [];
  let totalLeaves = 0;
  let leaves = [];
  let leafState = [];
  let curlPool = [];
  let currentLeafStep = 0;

  const hoverPeek = { idx: -1, amount: 0, target: 0 };
  const drag = {
    active: false, pointerId: null, leafIdx: -1, dir: 0,
    startX: 0, startY: 0, startP: 0, lastX: 0, lastT: 0,
    vel: 0, moved: false, clickedLeft: false, grabYNorm: 0
  };

  function isHardcover(idx) {
    return idx === 0 || idx === totalLeaves - 1;
  }

  function isInteractiveTarget(el) {
    return Boolean(el && el.closest("button, a, iframe, .vid-frame"));
  }

  function getBookPageWidth() {
    return bookEl.getBoundingClientRect().width || 460;
  }

  function init(allPages) {
    pages = allPages;
    totalLeaves = pages.length / 2;

    bookEl = document.getElementById("book");
    bookViewport = document.getElementById("bookViewport");
    bookShadowEl = document.getElementById("bookShadow");
    bookContactEl = document.getElementById("bookContactShadow");
    bookSpineEl = document.getElementById("bookSpine");
    stackLeftEl = document.getElementById("stackLeft");
    stackRightEl = document.getElementById("stackRight");
    spineGutterEl = document.getElementById("spineGutter");
    curlPoolEl = document.getElementById("curlPool");

    // Build all 11 double-sided leaves (Leaf 0 & Leaf 10 = extra-thick rigid hardcovers)
    for (let i = 0; i < totalLeaves; i++) {
      const hc = isHardcover(i);
      const leaf = document.createElement("div");
      leaf.className = hc ? "leaf is-hardcover" : "leaf";
      leaf.dataset.index = i;

      const frontHTML = pages[i * 2].html();
      const backHTML = pages[i * 2 + 1].html();

      leaf.innerHTML = `
        <div class="face face-front">
          ${frontHTML}
          <div class="paper-grain"></div>
          <div class="paper-light"></div>
          <div class="paper-cast"></div>
          <div class="corner-hint"></div>
        </div>
        <div class="face face-back">
          ${backHTML}
          <div class="paper-grain"></div>
          <div class="paper-light"></div>
          <div class="paper-cast"></div>
          <div class="corner-hint"></div>
        </div>
        ${hc ? '<div class="hc-edge hc-fore"></div><div class="hc-edge hc-top"></div><div class="hc-edge hc-bottom"></div><div class="hc-edge hc-spine"></div>' : ''}`;

      bookEl.appendChild(leaf);

      const front = leaf.querySelector(".face-front");
      const back = leaf.querySelector(".face-back");

      leaves.push({
        el: leaf,
        isHardcover: hc,
        frontHTML,
        backHTML,
        front,
        back,
        frontLight: front.querySelector(".paper-light"),
        backLight: back.querySelector(".paper-light"),
        frontCast: front.querySelector(".paper-cast"),
        backCast: back.querySelector(".paper-cast"),
        frontHint: front.querySelector(".corner-hint"),
        backHint: back.querySelector(".corner-hint")
      });

      leafState.push({ p: 0, target: 0, v: 0, delay: 0, pitch: 0, dirHint: 1 });
    }

    // Create 3-slot reusable pool of 12-strip smooth rolling curved paper meshes
    const poolSize = window.FAB3D.CONFIG.CURL_POOL_SIZE || 3;
    for (let k = 0; k < poolSize; k++) {
      curlPool.push(window.FAB3D.CurvedPaper.createMesh(curlPoolEl, "--page-w", "--page-h"));
    }

    bindPointerEvents();
  }

  function setStep(targetStep, instant) {
    window.FAB3D.VideoPlayer.resetAll();
    const prevStep = currentLeafStep;
    currentLeafStep = Math.max(0, Math.min(totalLeaves, targetStep));
    const delta = Math.abs(currentLeafStep - prevStep);

    for (let i = 0; i < totalLeaves; i++) {
      const st = leafState[i];
      const tgt = i < currentLeafStep ? 1 : 0;
      if (instant) {
        st.p = tgt;
        st.target = tgt;
        st.v = 0;
        st.delay = 0;
        st.pitch = 0;
      } else if (st.target !== tgt) {
        st.target = tgt;
        st.dirHint = tgt === 1 ? 1 : -1;
        st.pitch = 0;
        if (delta > 1) {
          const order = tgt === 1 ? (i - prevStep) : (prevStep - 1 - i);
          const clampedOrder = Math.max(0, order);
          const stepDelay = Math.min(0.065, 0.34 / Math.max(1, delta));
          st.delay = clampedOrder * stepDelay;
        } else {
          st.delay = 0;
        }
      }
    }

    const pg = currentLeafStep === 0 ? 0 : Math.min(pages.length - 1, currentLeafStep * 2 - 1);
    return pg;
  }

  function stepPhysics(dt) {
    let active = false;

    if (Math.abs(hoverPeek.target - hoverPeek.amount) > 0.0005) {
      hoverPeek.amount += (hoverPeek.target - hoverPeek.amount) * (1 - Math.exp(-13 * dt));
      active = true;
    } else {
      hoverPeek.amount = hoverPeek.target;
    }

    for (let i = 0; i < totalLeaves; i++) {
      if (drag.active && drag.leafIdx === i) {
        active = true;
        continue;
      }
      const st = leafState[i];
      if (st.delay > 0) {
        st.delay = Math.max(0, st.delay - dt);
        active = true;
        continue;
      }

      // Hardcovers have heavier architectural board inertia; inner sheets are agile & smooth
      const hc = isHardcover(i);
      const stiffness = hc ? 42 : 58;
      const damping = hc ? 12.2 : 13.6;

      const disp = st.p - st.target;
      if (Math.abs(disp) > 0.0006 || Math.abs(st.v) > 0.0015) {
        const acc = -stiffness * disp - damping * st.v;
        st.v += acc * dt;
        st.p += st.v * dt;
        if (st.p < 0) { st.p = 0; st.v = 0; }
        if (st.p > 1) { st.p = 1; st.v = 0; }
        st.pitch *= Math.exp(-7 * dt);
        active = true;
      } else {
        st.p = st.target;
        st.v = 0;
        st.pitch = 0;
      }
    }

    return active;
  }

  function render() {
    const { MAX_STACK_PX, HARDCOVER_PX } = window.FAB3D.CONFIG;
    const innerLeaves = Math.max(1, totalLeaves - 2);
    const sheetStep = MAX_STACK_PX / innerLeaves;
    const pageW = getBookPageWidth();
    const Lighting = window.FAB3D.Lighting;
    const sun = Lighting.sun;

    const pFirst = leafState[0].p;
    const pLast = leafState[totalLeaves - 1].p;

    const shiftFactor = 0.5 * pFirst + 0.5 * pLast;
    bookEl.style.setProperty("--book-shift", `${(shiftFactor * pageW).toFixed(2)}px`);
    bookEl.style.setProperty("--tilt-x", `${sun.tiltX.toFixed(2)}deg`);
    bookEl.style.setProperty("--tilt-y", `${sun.tiltY.toFixed(2)}deg`);

    // Inner paper stack depth (leaves 1 .. totalLeaves-2) sits cleanly ON TOP of the 6mm hardcover bases
    let sumInnerP = 0;
    for (let i = 1; i < totalLeaves - 1; i++) sumInnerP += leafState[i].p;
    const leftDepth = Math.max(0, (sumInnerP / innerLeaves) * MAX_STACK_PX);
    const rightDepth = Math.max(0, ((innerLeaves - sumInnerP) / innerLeaves) * MAX_STACK_PX);

    stackLeftEl.style.setProperty("--depth", `${leftDepth.toFixed(2)}px`);
    stackRightEl.style.setProperty("--depth", `${rightDepth.toFixed(2)}px`);
    stackLeftEl.style.opacity = leftDepth > 0.3 ? "1" : "0";
    stackRightEl.style.opacity = rightDepth > 0.3 ? "1" : "0";

    // Thick 24px bound spine aligns across the full book depth (6mm cover + 12mm pages + 6mm cover)
    const totalBookThick = HARDCOVER_PX * 2 + MAX_STACK_PX;
    bookSpineEl.style.width = `${totalBookThick}px`;
    if (pLast > 0.5) {
      bookSpineEl.style.opacity = Math.min(1, (pLast - 0.35) * 1.6).toFixed(3);
      bookSpineEl.style.left = `-${totalBookThick}px`;
      bookSpineEl.style.transformOrigin = "right center";
      bookSpineEl.style.transform = "rotateY(90deg)";
    } else {
      bookSpineEl.style.opacity = Math.min(1, Math.max(0, 1 - pFirst * 1.35)).toFixed(3);
      bookSpineEl.style.left = "0px";
      bookSpineEl.style.transformOrigin = "left center";
      bookSpineEl.style.transform = "rotateY(-90deg)";
    }

    const openAmt = Math.min(pFirst, 1 - pLast);
    spineGutterEl.style.opacity = (openAmt * 0.9).toFixed(3);
    const maxZ = HARDCOVER_PX + Math.max(leftDepth, rightDepth) + 1.0;
    spineGutterEl.style.transform = `translateZ(${maxZ.toFixed(2)}px)`;

    const footprintW = pageW * (1 + openAmt * 0.98) + 12;
    const footprintCenter = pageW * (0.5 - pFirst * 0.5 - pLast * 0.5);
    bookShadowEl.style.width = `${footprintW.toFixed(1)}px`;
    bookShadowEl.style.left = `${footprintCenter.toFixed(1)}px`;
    bookContactEl.style.width = `${(footprintW * 0.98).toFixed(1)}px`;
    bookContactEl.style.left = `${(footprintCenter - footprintW * 0.49).toFixed(1)}px`;

    // Find primary turning leaf for cast shadow projection
    let turningIdx = -1, turningP = 0, maxMid = 0;
    for (let i = 0; i < totalLeaves; i++) {
      const mid = Math.sin(leafState[i].p * Math.PI);
      if (mid > maxMid) {
        maxMid = mid;
        turningIdx = i;
        turningP = leafState[i].p;
      }
    }

    // Track which inner leaves need a live 12-strip curved rolling mesh this frame
    const assignedMeshes = new Set();
    const archOffset = openAmt * 0.01;

    for (let i = 0; i < totalLeaves; i++) {
      const L = leaves[i];
      const st = leafState[i];
      const hc = L.isHardcover;

      const hasPeek = !drag.active && !hc && hoverPeek.idx === i && Math.abs(hoverPeek.amount) > 0.001;
      const isMoving = Math.abs(st.p - st.target) > 0.0005 || Math.abs(st.v) > 0.0015 || (drag.active && drag.leafIdx === i);

      // Keep Hardcover Front (0) and Back (totalLeaves-1) ALWAYS visible so covers never vanish!
      const isVisible = (
        hc ||
        i === currentLeafStep ||
        i === currentLeafStep - 1 ||
        i === currentLeafStep + 1 ||
        i === currentLeafStep - 2 ||
        isMoving ||
        hasPeek
      );

      L.el.classList.toggle("is-culled", !isVisible);
      L.el.classList.toggle("is-active", isMoving);

      const interactive = (i === currentLeafStep || i === currentLeafStep - 1 || (drag.active && drag.leafIdx === i));
      L.el.classList.toggle("is-interactive", interactive);

      if (!isVisible) {
        L.el.classList.remove("is-curling");
        continue;
      }

      let pRender = st.p;
      if (!isMoving && !hc && openAmt > 0.5) {
        if (i === currentLeafStep && pRender === 0) pRender = archOffset;
        else if (i === currentLeafStep - 1 && pRender === 1) pRender = 1 - archOffset;
      }
      if (hasPeek) {
        pRender = Math.max(0, Math.min(1, pRender + hoverPeek.amount));
      }

      // Compute exact physical Z stack coordinate (Hardcovers sit at z=3mm base on each side!)
      let zRight, zLeft;
      if (i === 0) {
        // Front hardcover rests on TOP of right stack when closed (p=0), and as BASE of left side when open (p=1)!
        zRight = HARDCOVER_PX + MAX_STACK_PX + HARDCOVER_PX * 0.5;
        zLeft = HARDCOVER_PX * 0.5;
      } else if (i === totalLeaves - 1) {
        // Back hardcover rests as BASE of right side when open (p=0), and on TOP of left stack when closed (p=1)!
        zRight = HARDCOVER_PX * 0.5;
        zLeft = HARDCOVER_PX + MAX_STACK_PX + HARDCOVER_PX * 0.5;
      } else {
        // Flexible inner paper sheets sit strictly between z = HARDCOVER_PX and HARDCOVER_PX + MAX_STACK_PX
        zRight = HARDCOVER_PX + (totalLeaves - 2 - i) * sheetStep + 0.5;
        zLeft = HARDCOVER_PX + (i - 1) * sheetStep + 0.5;
      }

      const zBase = zRight * (1 - pRender) + zLeft * pRender;
      const zIndex = pRender < 0.5 ? (totalLeaves - i + 40) : (i + 10);

      // USE 12-STRIP SMOOTH ROLLING CURVED MESH FOR ANY ACTIVE/PEELING INNER PAPER LEAF!
      const useCurvedMesh = !hc && (isMoving || hasPeek) && pRender > 0.002 && pRender < 0.998;

      if (useCurvedMesh) {
        // Find or allocate a pooled curved mesh for leaf i
        let mesh = curlPool.find(m => m.ownerKey === `leaf-${i}`);
        if (!mesh) {
          mesh = curlPool.find(m => !assignedMeshes.has(m));
        }
        if (mesh) {
          assignedMeshes.add(mesh);
          mesh.hydrate(`leaf-${i}`, L.frontHTML, L.backHTML);
          mesh.show();
          mesh.render({
            p: pRender,
            vel: st.v,
            zBase,
            maxDeg: 180,
            pitch: hasPeek ? 0.85 : st.pitch,
            dirHint: st.dirHint,
            zIndex: zIndex + 30,
            opacity: 1
          });
          L.el.classList.add("is-curling");
          continue;
        }
      }

      // Stationary inner sheet OR Thick Rigid Hardcover Board
      L.el.classList.remove("is-curling");
      const angleDeg = -180 * pRender;
      const angleRad = Math.PI * pRender;
      const zArc = Math.sin(angleRad) * (hc ? 1.4 : 2.2);
      const pitchDeg = hc ? 0 : (st.pitch * Math.sin(angleRad) * 2.0);

      L.el.style.transform = `translate3d(0, 0, ${(zBase + zArc).toFixed(2)}px) rotateY(${angleDeg.toFixed(3)}deg)${Math.abs(pitchDeg) > 0.02 ? ` rotateX(${pitchDeg.toFixed(2)}deg)` : ""}`;
      L.el.style.zIndex = String(zIndex);

      if (pRender < 0.55) Lighting.applyFace(L.front, L.frontLight, angleRad, false);
      if (pRender > 0.45) Lighting.applyFace(L.back, L.backLight, angleRad, true);

      // Dynamic cast shadow onto underlying flat page
      let fAlpha = 0, fEdge = 0, fSoft = 24;
      let bAlpha = 0, bEdge = 0, bSoft = 24;

      if (turningIdx !== -1 && maxMid > 0.004) {
        if (i === turningIdx + 1 && turningP < 0.92) {
          const lift = Math.sin(turningP * Math.PI);
          fAlpha = Math.max(0, (1 - turningP) * 0.92);
          fEdge = Math.max(0, (1 - turningP * 1.12) * 86);
          fSoft = 14 + lift * 28;
        } else if (i === turningIdx - 1 && turningP > 0.08) {
          const lift = Math.sin(turningP * Math.PI);
          bAlpha = Math.max(0, turningP * 0.92);
          bEdge = Math.max(0, ((turningP - 0.08) / 0.92) * 86);
          bSoft = 14 + lift * 28;
        }
      }

      if (fAlpha > 0.005) {
        L.frontCast.style.opacity = "1";
        L.frontCast.style.setProperty("--cast-strength", fAlpha.toFixed(3));
        L.frontCast.style.setProperty("--cast-edge", `${fEdge.toFixed(1)}%`);
        L.frontCast.style.setProperty("--cast-soft", `${fSoft.toFixed(1)}%`);
      } else {
        L.frontCast.style.opacity = "0";
      }

      if (bAlpha > 0.005) {
        L.backCast.style.opacity = "1";
        L.backCast.style.setProperty("--cast-strength", bAlpha.toFixed(3));
        L.backCast.style.setProperty("--cast-edge", `${bEdge.toFixed(1)}%`);
        L.backCast.style.setProperty("--cast-soft", `${bSoft.toFixed(1)}%`);
      } else {
        L.backCast.style.opacity = "0";
      }
    }

    // Release unused curved meshes
    curlPool.forEach(mesh => {
      if (!assignedMeshes.has(mesh)) mesh.hide();
    });
  }

  function bindPointerEvents() {
    const App = () => window.FAB3D.App;
    const sun = window.FAB3D.Lighting.sun;

    bookViewport.addEventListener("pointerdown", (e) => {
      if (App().getMode() !== "spread") return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (isInteractiveTarget(e.target)) return;

      App().markInteracted();
      hoverPeek.target = 0;

      const bookRect = bookEl.getBoundingClientRect();
      const spineX = bookRect.left;
      const clickedLeft = e.clientX < spineX;

      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastT = performance.now();
      drag.vel = 0;
      drag.moved = false;
      drag.leafIdx = -1;
      drag.dir = 0;
      drag.clickedLeft = clickedLeft;
      drag.grabYNorm = Math.max(-1, Math.min(1, ((e.clientY - bookRect.top) / (bookRect.height || 1)) * 2 - 1));

      if (!clickedLeft && currentLeafStep < totalLeaves) {
        drag.leafIdx = currentLeafStep;
        drag.dir = 1;
        drag.startP = leafState[drag.leafIdx].p;
      } else if (clickedLeft && currentLeafStep > 0) {
        drag.leafIdx = currentLeafStep - 1;
        drag.dir = -1;
        drag.startP = leafState[drag.leafIdx].p;
      }

      bookEl.classList.add("is-dragging");
      try { bookViewport.setPointerCapture(e.pointerId); } catch (_) {}
    });

    bookViewport.addEventListener("pointermove", (e) => {
      if (App().getMode() !== "spread") return;

      if (!drag.active) {
        const vpRect = bookViewport.getBoundingClientRect();
        const nx = ((e.clientX - vpRect.left) / (vpRect.width || 1)) * 2 - 1;
        const ny = ((e.clientY - vpRect.top) / (vpRect.height || 1)) * 2 - 1;
        sun.targetLx = 0.44 + nx * 0.3;
        sun.targetLy = -0.34 + ny * 0.22;
        sun.targetTiltX = 5.0 - ny * 1.5;
        sun.targetTiltY = nx * 1.8;

        // Sticky corner curl hover-peel on inner flexible sheets!
        const bookRect = bookEl.getBoundingClientRect();
        const pageW = bookRect.width || 460;
        const leftOuterEdge = bookRect.left - pageW;

        const nearRightEdge = (currentLeafStep < totalLeaves) &&
          e.clientX > bookRect.right - 104 && e.clientX < bookRect.right + 18 &&
          e.clientY > bookRect.top && e.clientY < bookRect.bottom;

        const nearLeftEdge = (currentLeafStep > 0) &&
          e.clientX > leftOuterEdge - 18 && e.clientX < leftOuterEdge + 104 &&
          e.clientY > bookRect.top && e.clientY < bookRect.bottom;

        if (hoverPeek.idx >= 0 && leaves[hoverPeek.idx]) {
          leaves[hoverPeek.idx].frontHint.style.opacity = "0";
          leaves[hoverPeek.idx].backHint.style.opacity = "0";
        }

        if (nearRightEdge) {
          hoverPeek.idx = currentLeafStep;
          hoverPeek.target = isHardcover(currentLeafStep) ? 0 : 0.085;
          leaves[currentLeafStep].frontHint.style.opacity = "0.9";
        } else if (nearLeftEdge) {
          hoverPeek.idx = currentLeafStep - 1;
          hoverPeek.target = isHardcover(currentLeafStep - 1) ? 0 : -0.085;
          leaves[currentLeafStep - 1].backHint.style.opacity = "0.9";
        } else {
          hoverPeek.target = 0;
        }

        App().ensureAnimLoop();
        return;
      }

      if (e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 6) {
        drag.moved = true;
        window.FAB3D.VideoPlayer.resetAll();
        if (dx < 0 && currentLeafStep < totalLeaves) {
          drag.leafIdx = currentLeafStep;
          drag.dir = 1;
          drag.startP = leafState[drag.leafIdx].p;
        } else if (dx > 0 && currentLeafStep > 0) {
          drag.leafIdx = currentLeafStep - 1;
          drag.dir = -1;
          drag.startP = leafState[drag.leafIdx].p;
        }
      }

      if (!drag.moved || drag.leafIdx < 0) return;

      const pageW = getBookPageWidth();
      const dragSpan = Math.max(220, pageW * 1.32);
      const nextP = Math.max(0, Math.min(1, drag.startP - dx / dragSpan));

      const now = performance.now();
      const dt = Math.max(0.004, (now - drag.lastT) / 1000);
      const instVel = -((e.clientX - drag.lastX) / dragSpan) / dt;
      drag.vel = drag.vel * 0.55 + instVel * 0.45;
      drag.lastX = e.clientX;
      drag.lastT = now;

      const st = leafState[drag.leafIdx];
      st.p = nextP;
      st.v = drag.vel * 0.35;
      st.delay = 0;
      st.pitch = drag.grabYNorm;
      st.dirHint = drag.dir;

      sun.targetLx = 0.44 + (0.5 - nextP) * 0.34;
      App().ensureAnimLoop();
    });

    function finishDrag(e) {
      if (!drag.active) return;
      if (e && e.pointerId !== undefined && drag.pointerId !== e.pointerId) return;

      const wasMoved = drag.moved;
      const leafIdx = drag.leafIdx;
      const clickedLeft = drag.clickedLeft;
      const vel = drag.vel;

      drag.active = false;
      bookEl.classList.remove("is-dragging");
      try { bookViewport.releasePointerCapture(drag.pointerId); } catch (_) {}

      if (!wasMoved) {
        if (clickedLeft) App().goPrev();
        else App().goNext();
        return;
      }

      if (leafIdx < 0) return;
      const st = leafState[leafIdx];
      const FLICK_VEL = 1.05;
      let shouldFlipToLeft;
      if (vel > FLICK_VEL) shouldFlipToLeft = true;
      else if (vel < -FLICK_VEL) shouldFlipToLeft = false;
      else shouldFlipToLeft = st.p >= 0.48;

      st.v = Math.max(-4.2, Math.min(4.2, vel * 0.72));
      App().setDesktopStep(shouldFlipToLeft ? leafIdx + 1 : leafIdx, false);
    }

    bookViewport.addEventListener("pointerup", finishDrag);
    bookViewport.addEventListener("pointercancel", finishDrag);
    bookViewport.addEventListener("pointerleave", () => {
      if (!drag.active) {
        sun.targetLx = 0.44;
        sun.targetLy = -0.34;
        sun.targetTiltX = 5.0;
        sun.targetTiltY = 0;
        if (hoverPeek.idx >= 0 && leaves[hoverPeek.idx]) {
          leaves[hoverPeek.idx].frontHint.style.opacity = "0";
          leaves[hoverPeek.idx].backHint.style.opacity = "0";
        }
        hoverPeek.target = 0;
        App().ensureAnimLoop();
      }
    });
  }

  return {
    init,
    setStep,
    stepPhysics,
    render,
    getStep: () => currentLeafStep,
    getTotalLeaves: () => totalLeaves,
    getLeaves: () => leaves
  };
})();
