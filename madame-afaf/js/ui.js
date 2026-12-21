"use strict";
/* ============================================================================
   7. UI : SOMMAIRE, GALERIE HD, LIGHTBOX, LECTEUR VIDÉO INTÉGRÉ & CONTRÔLES
   ============================================================================ */
const drawer = document.getElementById("drawer");
const drawerList = document.getElementById("drawerList");
const indexEntries = [
  { num: "—", label: "Couverture", step: 0, meta: "FAB 3D" },
  { num: "00", label: "Sommaire & Avant-propos", step: 1, meta: "Index" },
  ...CHAPTERS.map(ch => ({ num: "0" + ch.num, label: ch.short, step: 2 + (ch.num - 1) * 2, meta: "2 couples" })),
  { num: "▶", label: "Vidéos (YouTube Shorts)", step: 16, meta: "2 vidéos" },
  { num: "★", label: "Équipe & Crédits", step: 17, meta: GROUP },
  { num: "■", label: "4e de couverture", step: 18, meta: "Fin" }
];
const drawerBtns = indexEntries.map(it => {
  const b = document.createElement("button");
  b.type = "button"; b.className = "drawer-item";
  b.innerHTML = `<span class="di-num">${it.num}</span><span>${it.label}</span><span class="di-pg">${it.meta}</span>`;
  b.onclick = () => { markInteracted(); setStep(it.step, false, 0.25); drawer.classList.remove("open"); };
  drawerList.appendChild(b);
  return { btn: b, step: it.step };
});

/* Galerie HD (images auto-hébergées — plus aucun souci CORS) */
const galleryModal = document.getElementById("galleryModal");
const galleryGrid = document.getElementById("galleryGrid");
const lightboxModal = document.getElementById("lightboxModal");
let galleryBuilt = false;
function buildGalleryOnce() {
  if (galleryBuilt) return; galleryBuilt = true;
  GALLERY_ITEMS.forEach(item => {
    const card = document.createElement("div");
    card.className = "gal-card";
    const im = document.createElement("img");
    im.loading = "lazy"; im.src = item.src; im.alt = item.cap;
    const cap = document.createElement("div"); cap.className = "gal-cap";
    cap.innerHTML = `<b>${item.code}</b>${item.cap}`;
    card.append(im, cap);
    card.onclick = () => {
      document.getElementById("lbTitle").textContent = item.code;
      const lbi = document.getElementById("lbImg");
      lbi.src = im.currentSrc || item.src; lbi.alt = item.cap;
      document.getElementById("lbMeta").textContent = item.cap;
      lightboxModal.classList.add("open");
    };
    galleryGrid.appendChild(card);
  });
}

/* Lecteur vidéo — lecture INTÉGRÉE dans le navigateur (iframe YouTube) */
const videoModal = document.getElementById("videoModal");
let activeVidIdx = 0;
function mountVideoEmbed(v) {
  const stage = document.getElementById("vmStage");
  let url = `https://www.youtube.com/embed/${encodeURIComponent(v.id)}?autoplay=1&playsinline=1&rel=0`;
  if (window.location.origin && /^https?:$/i.test(window.location.protocol)) {
    url += `&origin=${encodeURIComponent(window.location.origin)}`;
  }
  stage.innerHTML = `<iframe src="${url}" title="${v.title.replace(/"/g, "&quot;")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
}
function openVideoModal(vIdx) {
  const v = VIDEOS[vIdx]; if (!v) return;
  activeVidIdx = vIdx;
  document.getElementById("vmTitle").textContent = `Vidéo ${v.num} · ${v.tag}`;
  document.getElementById("vmExternal").href = v.url;
  const note = document.getElementById("vmNote");
  const embedBtn = document.getElementById("vmEmbedBtn");
  mountVideoEmbed(v);
  note.textContent = `${v.title} — ${v.channel} · ${v.duration}`;
  embedBtn.style.display = "none";
  videoModal.classList.add("open");
}
document.getElementById("vmEmbedBtn").onclick = () => mountVideoEmbed(VIDEOS[activeVidIdx]);
document.getElementById("btnCloseVideo").onclick = () => {
  videoModal.classList.remove("open");
  document.getElementById("vmStage").innerHTML = "";
};
document.getElementById("btnGallery").onclick = () => { buildGalleryOnce(); galleryModal.classList.add("open"); };
document.getElementById("btnCloseGallery").onclick = () => galleryModal.classList.remove("open");
document.getElementById("btnCloseLb").onclick = () => lightboxModal.classList.remove("open");
document.querySelectorAll(".vid-chip").forEach(btn => {
  btn.onclick = () => openVideoModal(Number(btn.dataset.vidx));
});

const SKY_MODES = ["auto", "midnight", "dawn", "golden", "sunset"];
const SKY_NAMES = { auto: "Auto · Pages", midnight: "Minuit", dawn: "Aube", golden: "Heure Dorée", sunset: "Coucher" };
document.getElementById("btnSky").onclick = (e) => {
  const i = (SKY_MODES.indexOf(skyMode) + 1) % SKY_MODES.length;
  skyMode = SKY_MODES[i];
  e.target.textContent = SKY_NAMES[skyMode];
};

document.getElementById("btnQuality").onclick = (e) => {
  highQuality = !highQuality;
  renderer.setPixelRatio(highQuality ? Math.min(2, window.devicePixelRatio || 1) : 1);
  candleRight.light.castShadow = highQuality;
  sunLight.castShadow = highQuality;
  e.target.textContent = highQuality ? "Qualité: Haute" : "Qualité: Éco";
};

document.getElementById("btnReset").onclick = resetCamera;
document.getElementById("btnIndex").onclick = () => drawer.classList.toggle("open");
document.getElementById("btnCloseDrawer").onclick = () => drawer.classList.remove("open");
document.getElementById("btnVideos").onclick = () => { markInteracted(); setStep(16, false, 0.25); drawer.classList.remove("open"); };
document.getElementById("btnFirst").onclick = () => { markInteracted(); setStep(0, false, 0.25); };
document.getElementById("btnPrev").onclick = () => { markInteracted(); setStep(currentStep - 1, false, 0.25); };
document.getElementById("btnNext").onclick = () => { markInteracted(); setStep(currentStep + 1, false, 0.25); };
document.getElementById("btnLast").onclick = () => { markInteracted(); setStep(TOTAL_LEAVES, false, 0.25); };
document.getElementById("btnFs").onclick = () => {
  if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
};
document.getElementById("skyRail").onclick = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  markInteracted(); setStep(Math.round(frac * TOTAL_LEAVES), false, 0.2);
};

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") { markInteracted(); setStep(currentStep + 1, false, 0.22); }
  else if (e.key === "ArrowLeft") { markInteracted(); setStep(currentStep - 1, false, 0.22); }
  else if (e.key === "Home") { markInteracted(); setStep(0, false, 0.22); }
  else if (e.key === "End") { markInteracted(); setStep(TOTAL_LEAVES, false, 0.22); }
  else if (e.key === "r" || e.key === "R") resetCamera();
  else if (e.key === "Escape") {
    drawer.classList.remove("open");
    galleryModal.classList.remove("open");
    lightboxModal.classList.remove("open");
    videoModal.classList.remove("open");
    document.getElementById("vmStage").innerHTML = "";
  }
});

function updateUI() {
  const st = document.getElementById("statusTxt");
  if (currentStep === 0) st.textContent = "Couverture · FAB 3D";
  else if (currentStep === 1) st.textContent = "Sommaire · Avant-propos";
  else if (currentStep === 16) st.textContent = "Vidéos · 01 & 02";
  else if (currentStep === 17) st.textContent = "Équipe · Colophon";
  else if (currentStep === 18) st.textContent = "4e de couverture";
  else {
    const chIdx = Math.floor((currentStep - 2) / 2) + 1;
    const spIdx = ((currentStep - 2) % 2) + 1;
    st.textContent = `Ch. 0${chIdx} · Couple ${spIdx}/2 (${currentStep}/${TOTAL_LEAVES})`;
  }
  document.getElementById("btnFirst").disabled = currentStep === 0;
  document.getElementById("btnPrev").disabled = currentStep === 0;
  document.getElementById("btnNext").disabled = currentStep === TOTAL_LEAVES;
  document.getElementById("btnLast").disabled = currentStep === TOTAL_LEAVES;
  document.getElementById("btnVideos").classList.toggle("active", currentStep === 16);
  document.getElementById("vidChipBar").classList.toggle("show", currentStep === 16);
  document.getElementById("skyThumb").style.left = `${(currentStep / TOTAL_LEAVES) * 100}%`;

  drawerBtns.forEach((d, idx) => {
    const nextStep = idx < drawerBtns.length - 1 ? drawerBtns[idx + 1].step : 99;
    d.btn.classList.toggle("active", currentStep >= d.step && currentStep < nextStep);
  });
}
