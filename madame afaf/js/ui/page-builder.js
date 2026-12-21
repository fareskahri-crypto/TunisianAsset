window.FAB3D = window.FAB3D || {};

window.FAB3D.PageBuilder = (function () {
  const { TEAM, GROUP, MADE_WITH, COVER_IMG, COVER_FALLBACK, INTRO_IMG, INTRO_FALLBACK } = window.FAB3D.CONFIG;

  function escAttr(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function makeOfflineSVG(code, caption, isVideo) {
    const safeCap = String(caption || "").replace(/[<>&'"]/g, "").slice(0, 40);
    const bg = isVideo ? "#1c1b18" : "#e6e5e0";
    const fg = isVideo ? "#f4f4f2" : "#3a3834";
    const sub = isVideo ? "#b5b2aa" : "#7a7770";
    const stroke = isVideo ? "#4a4842" : "#c2c0b9";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">
      <rect width="600" height="800" fill="${bg}"/>
      <g stroke="${stroke}" stroke-width="1" fill="none">
        <path d="M0 160H600M0 320H600M0 480H600M0 640H600"/>
        <path d="M120 0V800M240 0V800M360 0V800M480 0V800"/>
      </g>
      <rect x="60" y="60" width="480" height="680" stroke="${sub}" stroke-width="1.2" fill="none"/>
      <text x="80" y="110" font-family="monospace" font-size="16" fill="${fg}" letter-spacing="3">${code}</text>
      <text x="80" y="698" font-family="sans-serif" font-size="15" fill="${fg}">${safeCap}</text>
      <text x="80" y="722" font-family="monospace" font-size="11" fill="${sub}" letter-spacing="2">${isVideo ? "APERÇU VIDÉO · CLIQUER POUR LIRE" : "PLANCHE ARCHITECTURALE"}</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  // Zero-duplicate fallback handler: each image has a dedicated unique reserve URL
  window.handleImgErr = function (img) {
    const step = Number(img.dataset.step || 0);
    if (step === 0 && img.dataset.fb) {
      img.dataset.step = "1";
      img.src = img.dataset.fb;
    } else if (step < 2) {
      img.dataset.step = "2";
      img.src = makeOfflineSVG(img.dataset.code || "PLANCHE", img.alt, img.dataset.kind === "video");
    }
  };

  function imgTag(src, fb, alt, code, eager, isVideo) {
    const load = eager ? "eager" : "lazy";
    return `<img src="${escAttr(src)}" data-fb="${escAttr(fb)}" data-code="${escAttr(code)}" data-kind="${isVideo ? "video" : "photo"}" data-step="0" alt="${escAttr(alt)}" loading="${load}" decoding="async" draggable="false" referrerpolicy="no-referrer" onerror="window.handleImgErr(this)">`;
  }

  function barcodeSVG() {
    const bars = [2,1,1,3,1,2,1,1,2,3,1,1,2,1,3,1,2,1,1,2,2,1,3,1,1,2,1,2];
    let x = 2, rects = "";
    bars.forEach((w, i) => {
      if (i % 2 === 0) rects += `<rect x="${x}" y="0" width="${w * 2.1}" height="40" fill="#24221f"/>`;
      x += w * 2.5 + 1.2;
    });
    return `<svg class="cf-barcode" viewBox="0 0 ${Math.ceil(x + 2)} 48" aria-label="Code-barres éditorial">
      ${rects}
      <text x="2" y="47" font-family="monospace" font-size="6.2" fill="#5c5954" letter-spacing="0.8">9 782026 030203</text>
    </svg>`;
  }

  function buildAllPages() {
    const CHAPTERS = window.FAB3D.CHAPTERS;
    const VIDEOS = window.FAB3D.VIDEOS;
    const VideoPlayer = window.FAB3D.VideoPlayer;
    const pages = [];

    // 0: Page 1 — THICK HARDCOVER FRONT COVER
    pages.push({
      label: "Couverture",
      isCover: true,
      html: () => `
        <div class="cover-front">
          <div class="cf-header">
            <div class="cf-meta">
              <div>
                <div class="cf-issue">03</div>
                <div class="cf-sub">Nouveaux matériaux</div>
                <div class="cf-details">
                  Édition 2026<br>
                  ${GROUP}<br>
                  Architecture &amp; 3D<br>
                  7 chap. · 2 vidéos
                </div>
              </div>
              ${barcodeSVG()}
            </div>
            <div class="cf-brand">
              <div class="cf-masthead">FAB 3D</div>
              <div class="cf-made">Made with ${MADE_WITH}</div>
              <div class="cf-index">
                Résumé — Chaîne numérique — Technologies ISO/ASTM — Matériaux innovants — Architecture — Design d’intérieur — Limites, normes &amp; ACV — Vidéos
              </div>
            </div>
          </div>
          <div class="cf-hero">
            ${imgTag(COVER_IMG, COVER_FALLBACK, "Habitat imprimé en 3D illuminé au crépuscule", "COUVERTURE", true, false)}
            <div class="cf-hero-title">Impression 3D en Architecture</div>
          </div>
        </div>`
    });

    // 1: Page 2 — Sommaire (Inside Front Hardcover)
    pages.push({
      label: "Sommaire",
      html: () => `
        <div class="pg pg-pad pg-endpaper">
          <div class="pg-head"><span>Index · FAB 3D N° 03</span><span>SOMMAIRE</span></div>
          <div class="ed-num" style="margin-top:3.5%;margin-bottom:1%;">Sommaire</div>
          <div class="ed-kicker">7 chapitres illustrés · 2 vidéos · Crédits</div>
          <div class="toc-list">
            ${CHAPTERS.map(ch => {
              const startPg = 3 + (ch.num - 1) * 2;
              const pA = String(startPg + 1).padStart(2, "0");
              const pB = String(startPg + 2).padStart(2, "0");
              return `
                <button class="toc-row" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(${startPg});">
                  <span class="tr-n">0${ch.num}</span>
                  <span><span class="tr-t">${ch.short}</span><span class="tr-s">${ch.title}</span></span>
                  <span class="tr-p">P. ${pA}–${pB}</span>
                </button>`;
            }).join("")}
            <button class="toc-row" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(17);">
              <span class="tr-n">▶</span>
              <span><span class="tr-t">Vidéos (YouTube Shorts)</span><span class="tr-s">Béton 3DCP &amp; maquette filament couleur</span></span>
              <span class="tr-p">P. 18–19</span>
            </button>
            <button class="toc-row" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(19);">
              <span class="tr-n">★</span>
              <span><span class="tr-t">Équipe &amp; Crédits</span><span class="tr-s">${GROUP} · Colophon</span></span>
              <span class="tr-p">P. 20–21</span>
            </button>
          </div>
          <div class="pg-foot"><span>${GROUP}</span><span>P. 02</span></div>
        </div>`
    });

    // 2: Page 3 — Avant-propos
    pages.push({
      label: "Avant-propos",
      html: () => `
        <div class="pg pg-pad">
          <div class="pg-head"><span>Note d’édition</span><span>AVANT-PROPOS</span></div>
          <div class="spacer-sm"></div>
          <div class="ed-kicker">Module · Nouveaux matériaux et technologies</div>
          <h2 class="ed-title">L’Impression 3D en Architecture</h2>
          <p class="ed-lead">En construisant un objet par ajout successif de matière plutôt que par enlèvement, la fabrication additive transforme la chaîne de conception, la matérialité et la faisabilité géométrique.</p>
          <div class="spacer-md"></div>
          <div class="plate" style="flex:1.35;">
            ${imgTag(INTRO_IMG, INTRO_FALLBACK, "Atelier d’architecture et maquettes d’étude", "AVANT-PROPOS", true, false)}
          </div>
          <div class="cap"><strong>${GROUP}</strong> — ${TEAM.join(" · ")}</div>
          <div class="pg-foot">
            <button class="ed-next" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(17);">▶ Vidéos</button>
            <button class="ed-next" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(3);">Ch. 01 →</button>
          </div>
        </div>`
    });

    // 3..16: 7 Chapters x 1 Spread (2 pages each = 14 pages, pages 04..17)
    CHAPTERS.forEach((ch, ci) => {
      const pLeftNum = 4 + ci * 2;
      const pRightNum = pLeftNum + 1;
      const pLS = String(pLeftNum).padStart(2, "0");
      const pRS = String(pRightNum).padStart(2, "0");
      const cNum = String(ch.num).padStart(2, "0");
      const nextPgIdx = ci < CHAPTERS.length - 1 ? 3 + (ci + 1) * 2 : 17;
      const nextLbl = ci < CHAPTERS.length - 1 ? `Ch. 0${ch.num + 1} →` : `▶ Vidéos →`;
      const eager = ci <= 1;

      // Alternate editorial visual rhythm between full-bleed plate & framed plate+specs
      const isBleedLeft = ci % 2 === 0;

      const leftFn = isBleedLeft
        ? () => `
            <div class="pg pg-bleed">
              <div class="plate-bleed">
                ${imgTag(ch.lImg, ch.lFb, ch.lCap, `CH.${cNum}`, eager, false)}
                <div class="bleed-cap"><span>${ch.lCap}</span><span>P. ${pLS}</span></div>
              </div>
            </div>`
        : () => `
            <div class="pg pg-pad">
              <div class="pg-head"><span>${ch.kicker} · ${ch.short}</span><span>PLANCHE ${cNum}</span></div>
              <div class="spacer-sm"></div>
              <div class="plate" style="flex:1.45;">
                ${imgTag(ch.lImg, ch.lFb, ch.lCap, `PL. ${pLS}`, eager, false)}
              </div>
              <div class="cap"><strong>FIG. ${pLS}</strong> — ${ch.lCap}</div>
              <div class="ed-spec">${ch.spec.map(([k, v]) => `<div><b>${k}</b>${v}</div>`).join("")}</div>
              <div class="pg-foot"><span>FAB 3D · N° 03</span><span>P. ${pLS}</span></div>
            </div>`;

      const rightFn = () => `
        <div class="pg pg-pad">
          <div class="pg-head"><span>${ch.kicker}</span><span>${ch.subtitle}</span></div>
          <div class="ed-num">${cNum}</div>
          <h2 class="ed-title">${ch.title}</h2>
          <p class="ed-lead">${ch.lead}</p>
          ${ch.isoMatrix
            ? `<div class="iso-grid">${ch.isoMatrix.map(([k, v]) => `<div class="iso-cell"><b>${k}</b><span>${v}</span></div>`).join("")}</div>`
            : `<ul class="ed-points">${ch.points.map(([k, v]) => `<li><strong>${k} :</strong> ${v}</li>`).join("")}</ul>`
          }
          <div class="plate" style="flex:1;">
            ${imgTag(ch.rImg, ch.rFb, ch.rCap, `PL. ${pRS}`, eager, false)}
          </div>
          <div class="cap"><strong>FIG. ${pRS}</strong> — ${ch.rCap}</div>
          <div class="pg-foot">
            <button class="ed-next" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(${nextPgIdx});">${nextLbl}</button>
            <span>P. ${pRS}</span>
          </div>
        </div>`;

      pages.push({ label: `Ch. ${cNum} · ${ch.short}`, html: leftFn });
      pages.push({ label: `Ch. ${cNum} · ${ch.short}`, html: rightFn });
    });

    // 17 & 18: Pages 18–19 — VIDÉOS (PLACED BEFORE ÉQUIPE & CRÉDITS!)
    VIDEOS.forEach((v, i) => {
      const pNum = 18 + i;
      pages.push({
        label: `Vidéo ${v.num}`,
        html: () => `
          <div class="pg pg-pad">
            <div class="pg-head">
              <span>Vidéo ${v.num} / 02 · Lecture native</span>
              <span>P. ${pNum}</span>
            </div>
            <div class="vid-wrap">
              <div class="vid-frame" data-vid="${escAttr(v.id)}" data-vidx="${i}" data-title="${escAttr(v.title)}">
                ${VideoPlayer.buildPosterHTML(v, imgTag)}
              </div>
            </div>
            <div class="vid-meta">
              <div style="min-width:0;">
                <div class="vid-title">${v.title}</div>
                <div class="vid-sub">${v.channel} · ${v.duration}</div>
              </div>
              <div class="vid-actions">
                <button class="vid-link subtle" type="button" title="Réinitialiser l’aperçu" onclick="window.FAB3D.VideoPlayer.resetSingle(event, this)">↺</button>
                <a class="vid-link" href="${escAttr(v.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">YouTube ↗</a>
              </div>
            </div>
            <div class="pg-foot" style="margin-top:2%;">
              <span>${v.tag}</span>
              ${i === 1
                ? `<button class="ed-next" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(19);">Équipe →</button>`
                : `<span>P. ${pNum}</span>`}
            </div>
          </div>`
      });
    });

    // 19: Page 20 — ÉQUIPE & CRÉDITS (RIGHT BEFORE THE BACK COVER!)
    pages.push({
      label: "Équipe & Crédits",
      html: () => `
        <div class="pg pg-pad">
          <div class="pg-head"><span>Colophon &amp; Crédits</span><span>P. 20</span></div>
          <div class="ed-num" style="margin-top:5%;">Équipe</div>
          <div class="ed-kicker">${GROUP} · Nouveaux matériaux et technologies</div>
          <div class="credits-grid">
            ${TEAM.map((n, i) => `
              <div class="credit-card">
                <div>
                  <div class="cc-i">MEMBRE 0${i + 1}</div>
                  <div class="cc-name">${n}</div>
                </div>
                <div class="cc-grp">${GROUP}</div>
              </div>`).join("")}
          </div>
          <p class="ed-note" style="margin-top:auto;margin-bottom:4%;color:var(--ink-muted);">
            Synthèse académique consacrée à la fabrication additive (impression 3D) en architecture, design d’intérieur et ingénierie des matériaux.
          </p>
          <div class="pg-foot"><span>${GROUP}</span><span>P. 20</span></div>
        </div>`
    });

    // 20: Page 21 — Note de clôture (Inside Back Hardcover)
    pages.push({
      label: "Clôture",
      html: () => `
        <div class="pg pg-pad pg-endpaper">
          <div class="pg-head"><span>Repères &amp; Clôture</span><span>P. 21</span></div>
          <div class="ed-num" style="margin-top:6%;">Synthèse</div>
          <div class="ed-kicker">À retenir · Approche hybride</div>
          <p class="ed-lead" style="margin-top:3%;">
            L’avenir constructif de l’impression 3D ne repose pas sur le tout-imprimé, mais sur l’intelligence d’assemblage entre géométries additives sur mesure et filières conventionnelles éprouvées.
          </p>
          <div class="ed-spec" style="margin-top:8%;">
            <div><b>Édition</b>FAB 3D · N° 03 (2026)</div>
            <div><b>Contenu</b>7 chapitres · 2 vidéos</div>
            <div><b>Réalisation</b>${GROUP}</div>
            <div><b>Navigation</b>Sommaire &amp; gestes 3D</div>
          </div>
          <div class="cb-actions" style="margin-top:auto;margin-bottom:5%;">
            <button class="cb-btn" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(0);">↺ Couverture</button>
            <button class="cb-btn ghost" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(17);">▶ Revoir vidéos</button>
          </div>
          <div class="pg-foot"><span>FIN DU CAHIER</span><span>P. 21</span></div>
        </div>`
    });

    // 21: Page 22 — THICK HARDCOVER BACK COVER (4e de couverture)
    pages.push({
      label: "4e de couverture",
      isCover: true,
      html: () => `
        <div class="cover-back">
          <div class="ed-kicker">Fin de l’édition · 2026</div>
          <div>
            <div class="cb-mark">FAB 3D</div>
            <p class="cb-center" style="margin-top:14px;">
              Fabrication additive en architecture, design d’intérieur et ingénierie.<br><br>
              ${TEAM.join(" — ")}<br>
              ${GROUP}
            </p>
            <div class="cb-actions">
              <button class="cb-btn" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(0);">↺ Rouvrir</button>
              <button class="cb-btn ghost" type="button" onclick="event.stopPropagation(); window.FAB3D.App.jumpToPage(17);">▶ Vidéos</button>
            </div>
          </div>
          <div class="pg-foot" style="margin-top:0;">
            <span>NOUVEAUX MATÉRIAUX</span>
            <span>N° 03</span>
          </div>
        </div>`
    });

    return pages;
  }

  return { buildAllPages, imgTag };
})();
