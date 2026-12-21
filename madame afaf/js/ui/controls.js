window.FAB3D = window.FAB3D || {};

window.FAB3D.Controls = (function () {
  let drawer, drawerList, drawerButtons = [], statusTxt;
  let sunModeIdx = 0;

  function init(pages) {
    const App = window.FAB3D.App;
    const { CHAPTERS, CONFIG } = window.FAB3D;
    const { GROUP, SUN_MODES } = CONFIG;

    drawer = document.getElementById("drawer");
    drawerList = document.getElementById("drawerList");
    statusTxt = document.getElementById("statusTxt");

    const entries = [
      { num: "—", label: "Couverture", pgIdx: 0, endIdx: 0, meta: "Reliure" },
      { num: "00", label: "Sommaire & Intro", pgIdx: 1, endIdx: 2, meta: "P. 02–03" },
      ...CHAPTERS.map(ch => ({
        num: "0" + ch.num,
        label: ch.short,
        pgIdx: 3 + (ch.num - 1) * 2,
        endIdx: 4 + (ch.num - 1) * 2,
        meta: `P. ${String(4 + (ch.num - 1) * 2).padStart(2, "0")}–${String(5 + (ch.num - 1) * 2).padStart(2, "0")}`
      })),
      { num: "▶", label: "Vidéos (Shorts)", pgIdx: 17, endIdx: 18, meta: "P. 18–19" },
      { num: "★", label: "Équipe & Crédits", pgIdx: 19, endIdx: 20, meta: GROUP },
      { num: "■", label: "4e de couverture", pgIdx: 21, endIdx: 21, meta: "Reliure" }
    ];

    entries.forEach(item => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "drawer-item";
      b.dataset.start = item.pgIdx;
      b.dataset.end = item.endIdx;
      b.innerHTML = `<span class="di-num">${item.num}</span><span>${item.label}</span><span class="di-pg">${item.meta}</span>`;
      b.onclick = () => { App.jumpToPage(item.pgIdx); drawer.classList.remove("open"); };
      drawerList.appendChild(b);
      drawerButtons.push(b);
    });

    document.getElementById("btnFirst").onclick = () => App.jumpToPage(0);
    document.getElementById("btnPrev").onclick = () => App.goPrev();
    document.getElementById("btnNext").onclick = () => App.goNext();
    document.getElementById("btnLast").onclick = () => App.jumpToPage(pages.length - 1);
    document.getElementById("btnIndex").onclick = () => drawer.classList.toggle("open");
    document.getElementById("btnVideos").onclick = () => { App.jumpToPage(17); drawer.classList.remove("open"); };
    document.getElementById("btnCloseDrawer").onclick = () => drawer.classList.remove("open");

    const btnSun = document.getElementById("btnSun");
    btnSun.onclick = () => {
      sunModeIdx = (sunModeIdx + 1) % SUN_MODES.length;
      const m = SUN_MODES[sunModeIdx];
      btnSun.textContent = m.label;
      btnSun.title = m.title;
      btnSun.classList.toggle("active", m.active);
      document.documentElement.style.setProperty("--sun-power", m.power);
      document.documentElement.style.setProperty("--sun-warmth", m.warmth);
      App.ensureAnimLoop();
    };

    document.getElementById("btnMode").onclick = () => App.toggleMode();

    document.getElementById("btnFs").onclick = () => {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };

    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") App.goNext();
      else if (e.key === "ArrowLeft") App.goPrev();
      else if (e.key === "Home") App.jumpToPage(0);
      else if (e.key === "End") App.jumpToPage(pages.length - 1);
      else if (e.key === "Escape") drawer.classList.remove("open");
    });
  }

  function updateStatus(mode, currentPage, currentLeafStep, pages, totalLeaves) {
    if (mode === "single") {
      statusTxt.textContent = `${pages[currentPage].label} · ${currentPage + 1}/${pages.length}`;
      document.getElementById("btnFirst").disabled = currentPage === 0;
      document.getElementById("btnPrev").disabled = currentPage === 0;
      document.getElementById("btnNext").disabled = currentPage === pages.length - 1;
      document.getElementById("btnLast").disabled = currentPage === pages.length - 1;
    } else {
      if (currentLeafStep === 0) statusTxt.textContent = "Couverture · FAB 3D";
      else if (currentLeafStep === 1) statusTxt.textContent = "Sommaire · Avant-propos";
      else if (currentLeafStep === 9) statusTxt.textContent = "Vidéos · 01 & 02";
      else if (currentLeafStep === 10) statusTxt.textContent = "Équipe & Crédits";
      else if (currentLeafStep === totalLeaves) statusTxt.textContent = "4e de couverture";
      else {
        const l = pages[currentLeafStep * 2 - 1];
        statusTxt.textContent = `${l.label} (${currentLeafStep}/${totalLeaves - 1})`;
      }
      document.getElementById("btnFirst").disabled = currentLeafStep === 0;
      document.getElementById("btnPrev").disabled = currentLeafStep === 0;
      document.getElementById("btnNext").disabled = currentLeafStep === totalLeaves;
      document.getElementById("btnLast").disabled = currentLeafStep === totalLeaves;
    }

    document.getElementById("btnVideos").classList.toggle("active", currentPage === 17 || currentPage === 18);
    drawerButtons.forEach(b => {
      const s = Number(b.dataset.start);
      const e = Number(b.dataset.end);
      b.classList.toggle("active", currentPage >= s && currentPage <= e);
    });
  }

  return { init, updateStatus };
})();
