window.FAB3D = window.FAB3D || {};

window.FAB3D.BookSingle = (function () {
  const SINGLE_MAX_DEG = 122;

  let singleViewport, singleBookEl, singleStackEl, sUnderEl, sUnderContent, sUnderLight, sUnderCast;
  let sLeafEl, sFrontEl, sFrontContent, sFrontLight, sBackEl, sBackLight, sCurlHost;
  let singleMesh = null;
  let pages = [];
  let currentPage = 0;

  const state = {
    turning: false, dir: 0, p: 0, target: 0, v: 0,
    fromIdx: 0, toIdx: 0, pitch: 0,
    renderedFront: -1, renderedUnder: -1
  };

  const drag = {
    active: false, pointerId: null, startX: 0, startY: 0,
    lastX: 0, lastT: 0, vel: 0, moved: false, dir: 0, grabYNorm: 0
  };

  function isHardcoverPage(idx) {
    return idx === 0 || idx === pages.length - 1;
  }

  function isInteractiveTarget(el) {
    return Boolean(el && el.closest("button, a, iframe, .vid-frame"));
  }

  function mountSlot(slotEl, pageIdx, cacheKey) {
    if (state[cacheKey] === pageIdx) return;
    state[cacheKey] = pageIdx;
    slotEl.innerHTML = pages[pageIdx].html();
  }

  function init(allPages) {
    pages = allPages;
    singleViewport = document.getElementById("singleViewport");
    singleBookEl = document.getElementById("singleBook");
    singleStackEl = document.getElementById("singleStack");
    sUnderEl = document.getElementById("sUnder");
    sUnderContent = document.getElementById("sUnderContent");
    sUnderLight = document.getElementById("sUnderLight");
    sUnderCast = document.getElementById("sUnderCast");
    sLeafEl = document.getElementById("sLeaf");
    sFrontEl = document.getElementById("sFront");
    sFrontContent = document.getElementById("sFrontContent");
    sFrontLight = document.getElementById("sFrontLight");
    sBackEl = document.getElementById("sBack");
    sBackLight = document.getElementById("sBackLight");
    sCurlHost = document.getElementById("sCurlHost");

    singleMesh = window.FAB3D.CurvedPaper.createMesh(sCurlHost, "--single-w", "--single-h");
    bindPointerEvents();
  }

  function syncIdle(idx) {
    window.FAB3D.VideoPlayer.resetAll();
    currentPage = Math.max(0, Math.min(pages.length - 1, idx));
    state.turning = false;
    state.dir = 0;
    state.p = 0;
    state.target = 0;
    state.v = 0;
    state.pitch = 0;
    state.fromIdx = currentPage;
    state.toIdx = currentPage;

    mountSlot(sFrontContent, currentPage, "renderedFront");
    sUnderEl.style.visibility = "hidden";
    sLeafEl.classList.remove("is-active", "is-curling");
    sLeafEl.classList.toggle("is-hardcover", isHardcoverPage(currentPage));
    sLeafEl.style.opacity = "1";
    singleMesh.hide();
    render();
    return currentPage;
  }

  function beginTurn(dir, targetIdx) {
    if (dir > 0 && currentPage >= pages.length - 1) return false;
    if (dir < 0 && currentPage <= 0) return false;
    window.FAB3D.VideoPlayer.resetAll();

    const nextIdx = (typeof targetIdx === "number")
      ? Math.max(0, Math.min(pages.length - 1, targetIdx))
      : currentPage + dir;
    if (nextIdx === currentPage) return false;

    state.turning = true;
    state.dir = dir;
    state.fromIdx = currentPage;
    state.toIdx = nextIdx;
    sUnderEl.style.visibility = "visible";
    sLeafEl.classList.add("is-active");

    const topPageIdx = dir > 0 ? currentPage : nextIdx;
    const underPageIdx = dir > 0 ? nextIdx : currentPage;
    mountSlot(sFrontContent, topPageIdx, "renderedFront");
    mountSlot(sUnderContent, underPageIdx, "renderedUnder");

    const topIsHC = isHardcoverPage(topPageIdx);
    sLeafEl.classList.toggle("is-hardcover", topIsHC);

    if (!topIsHC) {
      const backPaperHTML = `
        <div class="s-face-back-inner" style="background:linear-gradient(125deg,#f4f2ec 0%,#eae7df 60%,#e0ddd3 100%);">
          <span>FAB 3D · N° 03</span>
          <span style="align-self:flex-end;">IMPRESSION 3D · ARCHITECTURE</span>
        </div>`;
      singleMesh.hydrate(`single-${topPageIdx}`, pages[topPageIdx].html(), backPaperHTML);
    } else {
      singleMesh.hide();
    }

    state.p = dir > 0 ? 0 : 1;
    state.target = dir > 0 ? 1 : 0;
    state.v = 0;
    return true;
  }

  function stepPhysics(dt) {
    if (state.turning && !drag.active) {
      const topIdx = state.dir > 0 ? state.fromIdx : state.toIdx;
      const hc = isHardcoverPage(topIdx);
      const stiffness = hc ? 46 : 64;
      const damping = hc ? 12.8 : 14.4;
      const disp = state.p - state.target;

      if (Math.abs(disp) > 0.0008 || Math.abs(state.v) > 0.002) {
        const acc = -stiffness * disp - damping * state.v;
        state.v += acc * dt;
        state.p += state.v * dt;
        if (state.p < 0) { state.p = 0; state.v = 0; }
        if (state.p > 1) { state.p = 1; state.v = 0; }
        state.pitch *= Math.exp(-7 * dt);
        return true;
      } else {
        state.p = state.target;
        state.v = 0;
        const completed = (state.dir > 0 && state.target === 1) || (state.dir < 0 && state.target === 0);
        const landed = completed ? state.toIdx : state.fromIdx;
        syncIdle(landed);
        window.FAB3D.App.onSingleLanded(landed);
        return false;
      }
    }
    return drag.active;
  }

  function render() {
    const Lighting = window.FAB3D.Lighting;
    const sun = Lighting.sun;

    const effectivePage = state.turning
      ? (state.dir > 0 ? state.fromIdx + state.p : state.toIdx + state.p)
      : currentPage;
    const remainFrac = Math.max(0.18, 1 - (effectivePage / Math.max(1, pages.length - 1)) * 0.82);
    const depth = remainFrac * 12;

    singleStackEl.style.setProperty("--depth", `${depth.toFixed(2)}px`);
    singleBookEl.style.setProperty("--s-z-under", `${Math.max(0.5, depth - 0.6).toFixed(2)}px`);
    singleBookEl.style.setProperty("--s-z-top", `${depth.toFixed(2)}px`);
    singleBookEl.style.setProperty("--s-tilt-x", `${(3.0 + (sun.tiltX - 5.0) * 0.45).toFixed(2)}deg`);
    singleBookEl.style.setProperty("--s-tilt-y", `${(sun.tiltY * 0.5).toFixed(2)}deg`);

    const p = state.turning ? state.p : 0;
    const topIdx = state.turning ? (state.dir > 0 ? state.fromIdx : state.toIdx) : currentPage;
    const topIsHC = isHardcoverPage(topIdx);
    const edgeOpacity = p > 0.86 ? Math.max(0, 1 - (p - 0.86) / 0.14) : 1;

    // Inner flexible pages roll with the 12-strip curved mesh; hardcovers swing rigidly with thick 6mm edges!
    if (state.turning && !topIsHC && p > 0.002 && p < 0.998) {
      sLeafEl.classList.add("is-curling");
      singleMesh.show();
      singleMesh.render({
        p,
        vel: state.v,
        zBase: depth,
        maxDeg: SINGLE_MAX_DEG,
        pitch: state.pitch,
        dirHint: state.dir,
        zIndex: 40,
        opacity: edgeOpacity
      });
    } else {
      singleMesh.hide();
      sLeafEl.classList.remove("is-curling");
      const angleDeg = -SINGLE_MAX_DEG * p;
      const angleRad = (SINGLE_MAX_DEG * Math.PI / 180) * p;
      const zArc = Math.sin(Math.min(Math.PI, p * Math.PI)) * (topIsHC ? 1.5 : 2.2);
      sLeafEl.style.transform = `translate3d(0, 0, ${(depth + zArc).toFixed(2)}px) rotateY(${angleDeg.toFixed(3)}deg)`;
      sLeafEl.style.opacity = edgeOpacity.toFixed(3);
      Lighting.applyFace(sFrontEl, sFrontLight, angleRad, false);
      if (angleDeg < -70) Lighting.applyFace(sBackEl, sBackLight, angleRad, true);
    }

    if (state.turning) {
      Lighting.applyFace(sUnderEl, sUnderLight, 0, false);
      const lift = Math.sin(p * Math.PI);
      const castAlpha = Math.max(0, (1 - p) * 0.9);
      const castEdge = Math.max(0, (1 - p * 1.12) * 86);
      const castSoft = 14 + lift * 26;
      if (castAlpha > 0.005) {
        sUnderCast.style.opacity = "1";
        sUnderCast.style.setProperty("--cast-strength", castAlpha.toFixed(3));
        sUnderCast.style.setProperty("--cast-edge", `${castEdge.toFixed(1)}%`);
        sUnderCast.style.setProperty("--cast-soft", `${castSoft.toFixed(1)}%`);
      } else {
        sUnderCast.style.opacity = "0";
      }
    } else {
      sUnderCast.style.opacity = "0";
    }
  }

  function bindPointerEvents() {
    const App = () => window.FAB3D.App;
    const sun = window.FAB3D.Lighting.sun;

    singleViewport.addEventListener("pointerdown", (e) => {
      if (App().getMode() !== "single") return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (isInteractiveTarget(e.target)) return;

      App().markInteracted();
      const rect = singleBookEl.getBoundingClientRect();
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.lastX = e.clientX;
      drag.lastT = performance.now();
      drag.vel = 0;
      drag.moved = false;
      drag.dir = 0;
      drag.grabYNorm = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1));

      singleBookEl.classList.add("is-dragging");
      try { singleViewport.setPointerCapture(e.pointerId); } catch (_) {}
    });

    singleViewport.addEventListener("pointermove", (e) => {
      if (App().getMode() !== "single") return;

      if (!drag.active) {
        if (e.pointerType === "mouse") {
          const rect = singleViewport.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
          const ny = ((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1;
          sun.targetLx = 0.44 + nx * 0.28;
          sun.targetLy = -0.34 + ny * 0.2;
          sun.targetTiltX = 5.0 - ny * 1.4;
          sun.targetTiltY = nx * 1.6;
          App().ensureAnimLoop();
        }
        return;
      }

      if (e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const width = singleBookEl.getBoundingClientRect().width || 340;
      const dragSpan = Math.max(175, width * 0.88);

      if (!drag.moved) {
        if (Math.hypot(dx, dy) < 7) return;
        drag.moved = true;
        if (dx < 0 && currentPage < pages.length - 1) {
          if (beginTurn(1)) { drag.dir = 1; state.pitch = drag.grabYNorm; }
        } else if (dx > 0 && currentPage > 0) {
          if (beginTurn(-1)) { drag.dir = -1; state.pitch = drag.grabYNorm; }
        }
      }

      if (!drag.moved || !state.turning) return;

      const now = performance.now();
      const dt = Math.max(0.004, (now - drag.lastT) / 1000);
      const instVel = -((e.clientX - drag.lastX) / dragSpan) / dt;
      drag.vel = drag.vel * 0.55 + instVel * 0.45;
      drag.lastX = e.clientX;
      drag.lastT = now;

      state.p = drag.dir > 0
        ? Math.max(0, Math.min(1, -dx / dragSpan))
        : Math.max(0, Math.min(1, 1 - dx / dragSpan));
      state.v = drag.vel * 0.3;

      sun.targetLx = 0.44 + (0.5 - state.p) * 0.28;
      App().ensureAnimLoop();
    });

    function finishDrag(e) {
      if (!drag.active) return;
      if (e && e.pointerId !== undefined && drag.pointerId !== e.pointerId) return;

      const wasMoved = drag.moved;
      const vel = drag.vel;
      drag.active = false;
      singleBookEl.classList.remove("is-dragging");
      try { singleViewport.releasePointerCapture(drag.pointerId); } catch (_) {}

      if (!wasMoved) {
        const rect = singleBookEl.getBoundingClientRect();
        const clickX = e ? e.clientX : drag.startX;
        if (clickX < rect.left + rect.width * 0.32) App().goPrev();
        else App().goNext();
        return;
      }

      if (!state.turning) return;
      const FLICK_VEL = 1.0;
      if (state.dir > 0) {
        const complete = vel > FLICK_VEL || (vel > -FLICK_VEL && state.p >= 0.48);
        state.target = complete ? 1 : 0;
      } else {
        const complete = vel < -FLICK_VEL || (vel < FLICK_VEL && state.p <= 0.52);
        state.target = complete ? 0 : 1;
      }
      state.v = Math.max(-4.4, Math.min(4.4, vel * 0.72));
      App().ensureAnimLoop();
    }

    singleViewport.addEventListener("pointerup", finishDrag);
    singleViewport.addEventListener("pointercancel", finishDrag);
  }

  return {
    init,
    syncIdle,
    beginTurn,
    stepPhysics,
    render,
    setVel: (v) => { state.v = v; },
    isTurning: () => state.turning,
    getSettledTarget: () => ((state.dir > 0 && state.target === 1) || (state.dir < 0 && state.target === 0)) ? state.toIdx : state.fromIdx
  };
})();
