window.FAB3D = window.FAB3D || {};

window.FAB3D.App = (function () {
  let pages = [];
  let currentPage = 0;
  let userForcedMode = null;
  let hasInteracted = false;
  let rafId = 0;
  let lastFrameT = 0;

  function getMode() {
    return document.body.classList.contains("mode-single") ? "single" : "spread";
  }

  function detectMode() {
    if (userForcedMode) return userForcedMode;
    return (window.innerWidth <= 820 || window.innerHeight > window.innerWidth) ? "single" : "spread";
  }

  function pageToStep(pgIdx) {
    const totalLeaves = pages.length / 2;
    return Math.max(0, Math.min(totalLeaves, Math.floor((pgIdx + 1) / 2)));
  }

  function markInteracted() {
    if (!hasInteracted) {
      hasInteracted = true;
      const hint = document.getElementById("dragHint");
      if (hint) hint.classList.add("hide");
    }
  }

  function refreshStatus() {
    window.FAB3D.Controls.updateStatus(
      getMode(),
      currentPage,
      window.FAB3D.BookSpread.getStep(),
      pages,
      window.FAB3D.BookSpread.getTotalLeaves()
    );
  }

  function ensureAnimLoop() {
    if (!rafId) {
      lastFrameT = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    const dt = Math.min(0.036, Math.max(0.001, (now - lastFrameT) / 1000));
    lastFrameT = now;

    let keepRunning = window.FAB3D.Lighting.step(dt);

    if (getMode() === "spread") {
      if (window.FAB3D.BookSpread.stepPhysics(dt)) keepRunning = true;
      window.FAB3D.BookSpread.render();
    } else {
      if (window.FAB3D.BookSingle.stepPhysics(dt)) keepRunning = true;
      window.FAB3D.BookSingle.render();
    }

    if (keepRunning) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }

  function setDesktopStep(targetStep, instant) {
    currentPage = window.FAB3D.BookSpread.setStep(targetStep, instant);
    refreshStatus();
    ensureAnimLoop();
  }

  function applyMode() {
    window.FAB3D.VideoPlayer.resetAll();
    const mode = detectMode();
    document.body.classList.toggle("mode-single", mode === "single");
    document.body.classList.toggle("mode-spread", mode === "spread");
    document.getElementById("btnMode").textContent = mode === "single" ? "Mode 2P" : "Mode 1P";

    if (mode === "single") {
      currentPage = window.FAB3D.BookSingle.syncIdle(currentPage);
    } else {
      currentPage = window.FAB3D.BookSpread.setStep(pageToStep(currentPage), true);
      window.FAB3D.BookSpread.render();
    }
    refreshStatus();
  }

  function toggleMode() {
    userForcedMode = getMode() === "single" ? "spread" : "single";
    applyMode();
  }

  function goNext() {
    markInteracted();
    if (getMode() === "single") {
      const BS = window.FAB3D.BookSingle;
      if (BS.isTurning()) currentPage = BS.syncIdle(BS.getSettledTarget());
      if (currentPage < pages.length - 1 && BS.beginTurn(1)) {
        BS.setVel(0.95);
        ensureAnimLoop();
      }
    } else {
      const step = window.FAB3D.BookSpread.getStep();
      if (step < window.FAB3D.BookSpread.getTotalLeaves()) {
        setDesktopStep(step + 1, false);
      }
    }
  }

  function goPrev() {
    markInteracted();
    if (getMode() === "single") {
      const BS = window.FAB3D.BookSingle;
      if (BS.isTurning()) currentPage = BS.syncIdle(BS.getSettledTarget());
      if (currentPage > 0 && BS.beginTurn(-1)) {
        BS.setVel(-0.95);
        ensureAnimLoop();
      }
    } else {
      const step = window.FAB3D.BookSpread.getStep();
      if (step > 0) setDesktopStep(step - 1, false);
    }
  }

  function jumpToPage(pgIdx) {
    markInteracted();
    pgIdx = Math.max(0, Math.min(pages.length - 1, pgIdx));
    if (getMode() === "single") {
      if (pgIdx === currentPage) return;
      const dir = pgIdx > currentPage ? 1 : -1;
      if (window.FAB3D.BookSingle.beginTurn(dir, pgIdx)) {
        window.FAB3D.BookSingle.setVel(dir * 0.95);
        ensureAnimLoop();
      }
    } else {
      setDesktopStep(pageToStep(pgIdx), false);
    }
  }

  function onSingleLanded(landedPage) {
    currentPage = landedPage;
    refreshStatus();
  }

  function bootstrap() {
    window.FAB3D.Textures.init();
    pages = window.FAB3D.PageBuilder.buildAllPages();
    window.FAB3D.BookSpread.init(pages);
    window.FAB3D.BookSingle.init(pages);
    window.FAB3D.Controls.init(pages);
    window.FAB3D.Preloader.start(pages);

    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!userForcedMode) applyMode();
        else if (getMode() === "spread") window.FAB3D.BookSpread.render();
        else window.FAB3D.BookSingle.render();
      }, 120);
    });

    setTimeout(() => {
      const hint = document.getElementById("dragHint");
      if (hint) hint.classList.add("hide");
    }, 5500);

    applyMode();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }

  return {
    getMode,
    markInteracted,
    ensureAnimLoop,
    setDesktopStep,
    toggleMode,
    goNext,
    goPrev,
    jumpToPage,
    onSingleLanded
  };
})();
