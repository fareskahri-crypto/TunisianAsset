window.FAB3D = window.FAB3D || {};

window.FAB3D.Preloader = {
  start(pages) {
    const badge = document.getElementById("loadBadge");
    const label = document.getElementById("loadTxt");
    const { COVER_IMG, COVER_FALLBACK } = window.FAB3D.CONFIG;
    const TIMEOUT_MS = 12000;
    const PARALLEL = 6;

    const items = [];
    const seen = new Set();
    const add = (src, fb) => {
      if (src && !seen.has(src)) {
        seen.add(src);
        items.push({ src, fb: fb || "" });
      }
    };

    add(COVER_IMG, COVER_FALLBACK);
    const tpl = document.createElement("template");
    pages.forEach(pg => {
      tpl.innerHTML = pg.html();
      tpl.content.querySelectorAll("img").forEach(im => add(im.getAttribute("src"), im.dataset.fb));
    });

    let done = 0, ok = 0;
    const show = () => { label.textContent = `Planches ${done}/${items.length}`; };

    const attempt = (url, priority) => new Promise(resolve => {
      const im = new Image();
      im.decoding = "async";
      im.referrerPolicy = "no-referrer";
      im.fetchPriority = priority;
      let settled = false;
      const finish = v => { if (!settled) { settled = true; clearTimeout(timer); resolve(v); } };
      const timer = setTimeout(() => finish(false), TIMEOUT_MS);
      im.onload = () => finish(true);
      im.onerror = () => finish(false);
      im.src = url;
    });

    const loadItem = async (it, priority) =>
      (await attempt(it.src, priority)) || (it.fb ? await attempt(it.fb, priority) : false);

    const record = (good) => {
      done++;
      if (good) ok++;
      show();
    };

    show();
    (async () => {
      if (items.length) record(await loadItem(items[0], "high"));
      let next = 1;
      const worker = async () => {
        while (next < items.length) {
          const it = items[next++];
          record(await loadItem(it, "auto"));
        }
      };
      await Promise.all(Array.from({ length: PARALLEL }, worker));
      badge.classList.add("is-done");
      label.textContent = `Édition prête · ${ok}/${items.length} images`;
      setTimeout(() => badge.classList.add("hide"), 2400);
    })();
  }
};
