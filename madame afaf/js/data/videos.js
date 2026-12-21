window.FAB3D = window.FAB3D || {};

window.FAB3D.VIDEOS = [
  {
    num: "01",
    id: "fOgLIU-Y9j8",
    url: "https://www.youtube.com/shorts/fOgLIU-Y9j8",
    title: "Building A Modern Home With 3D Concrete Printing",
    channel: "NEXORA FUTURE",
    duration: "0:11",
    tag: "3DCP CHANTIER"
  },
  {
    num: "02",
    id: "wjA6-MNeWO0",
    url: "https://www.youtube.com/shorts/wjA6-MNeWO0",
    title: "Elevate your architectural 3D models with Co Print!",
    channel: "Co Print 3D",
    duration: "0:24",
    tag: "MAQUETTE 3D FILAMENT"
  }
];

window.FAB3D.VideoPlayer = (function () {
  function escAttr(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function buildEmbedURL(id) {
    const base = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
    if (window.location.origin && /^https?:\/\//i.test(window.location.origin)) {
      return `${base}&origin=${encodeURIComponent(window.location.origin)}`;
    }
    return base;
  }

  function buildPosterHTML(v, imgTagFn) {
    return `
      <button class="vid-poster" type="button" aria-label="Lire ${escAttr(v.title)}" onclick="window.FAB3D.VideoPlayer.play(event, this)">
        ${imgTagFn(
          `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
          `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`,
          v.title,
          `VIDÉO ${v.num}`,
          true,
          true
        )}
        <span class="vid-play" aria-hidden="true"></span>
        <span class="vid-badge"><span>Lire dans la page</span><span>${v.duration}</span></span>
      </button>`;
  }

  // Always mounts the native YouTube player directly inside the magazine page
  function play(ev, btn) {
    if (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    const page = btn.closest(".pg");
    const wrap = btn.closest(".vid-frame") || (page && page.querySelector(".vid-frame"));
    if (!wrap) return;
    const idx = Number(wrap.dataset.vidx);
    const v = window.FAB3D.VIDEOS[idx];
    if (!v) return;

    const ifr = document.createElement("iframe");
    ifr.src = buildEmbedURL(v.id);
    ifr.title = v.title;
    ifr.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    ifr.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    ifr.setAttribute("allowfullscreen", "");
    wrap.innerHTML = "";
    wrap.appendChild(ifr);
  }

  function resetSingle(ev, btn) {
    if (ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    const page = btn.closest(".pg");
    const wrap = page && page.querySelector(".vid-frame");
    if (!wrap) return;
    const idx = Number(wrap.dataset.vidx);
    const v = window.FAB3D.VIDEOS[idx];
    if (v && window.FAB3D.PageBuilder) {
      wrap.innerHTML = buildPosterHTML(v, window.FAB3D.PageBuilder.imgTag);
    }
  }

  function resetAll() {
    if (!window.FAB3D.PageBuilder) return;
    document.querySelectorAll(".vid-frame").forEach(wrap => {
      if (wrap.querySelector("iframe")) {
        const idx = Number(wrap.dataset.vidx);
        const v = window.FAB3D.VIDEOS[idx];
        if (v) wrap.innerHTML = buildPosterHTML(v, window.FAB3D.PageBuilder.imgTag);
      }
    });
  }

  return { buildPosterHTML, play, resetSingle, resetAll };
})();
