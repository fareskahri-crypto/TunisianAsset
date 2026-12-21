"use strict";
/* ============================================================================
   3. COMPOSITEUR ÉDITORIAL 2D (CANVAS) + CHARGEMENT PHOTO LOCAL (SANS TAINT)
   ============================================================================ */
const TEX_W = 864, TEX_H = 1152;
const pageTexCache = new Map();
const photoCache = new Map();

function loadPhotoCORS(url, fb, onReady) {
  if (!url) return;
  if (photoCache.has(url)) {
    const entry = photoCache.get(url);
    if (entry.state !== "loading" && onReady) onReady(entry);
    return;
  }
  const entry = { state: "loading", img: null };
  photoCache.set(url, entry);

  const im = new Image();
  im.onload = () => {
    entry.state = "ok";
    entry.img = im;
    if (onReady) onReady(entry);
  };
  im.onerror = () => { entry.state = "fail"; if (onReady) onReady(entry); };
  im.src = url; // local, same-origin assets: no CORS taint possible
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text || "").split(/\s+/);
  let line = "", lines = [];
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
      if (maxLines && lines.length >= maxLines - 1) break;
    } else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, idx) => ctx.fillText(l, x, y + idx * lineHeight));
  return y + lines.length * lineHeight;
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const ir = iw / ih, br = w / h;
  let sx = 0, sy = 0, sw = iw, sh = ih;
  if (ir > br) { sw = ih * br; sx = (iw - sw) * 0.5; }
  else { sh = iw / br; sy = (ih - sh) * 0.5; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/* Plante géométrique d'architecture — repli si une photo locale manque */
function drawArchitecturalPlate(ctx, x, y, w, h, code, cap, seedIdx, darkBg) {
  const rand = mulberry32(2026 + seedIdx * 73);
  const fg = darkBg ? "rgba(244,242,236,0.22)" : "rgba(36,34,31,0.16)";
  const accent = darkBg ? "rgba(232,140,86,0.48)" : "rgba(36,34,31,0.45)";
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (darkBg) { grad.addColorStop(0, "#24201c"); grad.addColorStop(1, "#12100f"); }
  else { grad.addColorStop(0, "#e9e6df"); grad.addColorStop(1, "#d2cec4"); }
  ctx.fillStyle = grad; ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = fg; ctx.lineWidth = 1;
  const step = Math.max(28, Math.round(w / 10));
  for (let gx = x; gx <= x + w; gx += step) {
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
  }
  for (let gy = y; gy <= y + h; gy += step) {
    ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
  }

  const mode = seedIdx % 7;
  const cx = x + w * 0.5, cy = y + h * 0.48;
  ctx.strokeStyle = accent;
  if (mode === 0) {
    for (let i = 0; i < 18; i++) {
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, y + h * (0.78 - i * 0.03), w * (0.38 - i * 0.012), h * 0.06, Math.sin(i * 0.3) * 0.08, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (mode === 1) {
    for (let i = -8; i <= 8; i++) {
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.1, cy + i * 22);
      ctx.bezierCurveTo(cx - w * 0.12, cy - i * 32, cx + w * 0.12, cy + i * 38, x + w * 0.9, cy - i * 16);
      ctx.stroke();
    }
  } else if (mode === 2) {
    for (let i = 0; i < 24; i++) {
      const ly = y + h * 0.2 + i * (h * 0.025);
      ctx.lineWidth = i % 4 === 0 ? 2 : 1;
      ctx.beginPath();
      for (let t = 0; t <= 24; t++) {
        const px = x + w * 0.14 + (t / 24) * w * 0.72;
        const py = ly + Math.sin(t * 0.65 + i * 0.35) * 11;
        if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (mode === 3) {
    for (let i = 0; i < 20; i++) {
      const r = w * (0.08 + i * 0.022);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, y + h * 0.76, r, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }
  } else if (mode === 4) {
    for (let i = 0; i < 11; i++) {
      const ox = (i - 5) * (w * 0.065);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.08, y + h * 0.68);
      ctx.quadraticCurveTo(cx + ox, y + h * 0.18, x + w * 0.92, y + h * 0.68);
      ctx.stroke();
    }
  } else if (mode === 5) {
    for (let i = 0; i < 10; i++) {
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - (w * 0.36 - i * 16), cy - (h * 0.28 - i * 14), (w * 0.36 - i * 16) * 2, (h * 0.28 - i * 14) * 2);
    }
  } else {
    for (let a = 0; a < 28; a++) {
      const ang = (a / 28) * Math.PI * 2;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * 24, cy + Math.sin(ang) * 24);
      ctx.lineTo(cx + Math.cos(ang) * (w * 0.42), cy + Math.sin(ang) * (h * 0.38));
      ctx.stroke();
    }
    for (let r = 1; r <= 6; r++) {
      ctx.beginPath(); ctx.arc(cx, cy, r * w * 0.062, 0, Math.PI * 2); ctx.stroke();
    }
  }

  ctx.strokeStyle = darkBg ? "rgba(244,242,236,0.55)" : "rgba(36,34,31,0.5)";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);

  ctx.font = `500 ${Math.round(Math.max(13, w * 0.022))}px "JetBrains Mono", monospace`;
  ctx.fillStyle = darkBg ? "rgba(244,242,236,0.8)" : "rgba(36,34,31,0.75)";
  ctx.fillText(code, x + 26, y + 38);
  const pill = "↗ GALERIE HD";
  const pw = ctx.measureText(pill).width + 18;
  ctx.fillStyle = darkBg ? "rgba(244,242,236,0.16)" : "rgba(36,34,31,0.09)";
  ctx.fillRect(x + w - pw - 24, y + 20, pw, 26);
  ctx.fillStyle = darkBg ? "#f5f4f0" : "#24221f";
  ctx.fillText(pill, x + w - pw - 15, y + 38);

  if (cap) {
    ctx.fillStyle = darkBg ? "rgba(244,242,236,0.62)" : "rgba(36,34,31,0.58)";
    ctx.font = `400 ${Math.round(Math.max(12, w * 0.02))}px "Inter", sans-serif`;
    ctx.fillText(cap.slice(0, 42), x + 26, y + h - 26);
  }
  ctx.restore();
}

function drawPaperTooth(ctx, w, h, seed) {
  const rand = mulberry32(seed);
  ctx.save();
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(130,122,108,0.05)" : "rgba(255,254,248,0.08)";
    ctx.fillRect(rand() * w, rand() * h, 1.5 + rand() * 2, 1.5);
  }
  ctx.restore();
}

function drawGutterShadow(ctx, w, h, isLeftPage) {
  const grad = isLeftPage
    ? ctx.createLinearGradient(w - 92, 0, w, 0)
    : ctx.createLinearGradient(0, 0, 92, 0);
  if (isLeftPage) {
    grad.addColorStop(0, "rgba(24,20,16,0)");
    grad.addColorStop(0.55, "rgba(24,20,16,0.06)");
    grad.addColorStop(0.86, "rgba(18,14,10,0.18)");
    grad.addColorStop(1, "rgba(12,9,6,0.34)");
  } else {
    grad.addColorStop(0, "rgba(12,9,6,0.34)");
    grad.addColorStop(0.14, "rgba(18,14,10,0.18)");
    grad.addColorStop(0.45, "rgba(24,20,16,0.06)");
    grad.addColorStop(1, "rgba(24,20,16,0)");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function drawHeaderFooter(ctx, leftHead, rightHead, leftFoot, rightFoot, padX) {
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillStyle = "#5c5954";
  ctx.textAlign = "left"; ctx.fillText(leftHead.toUpperCase(), padX, 66);
  ctx.textAlign = "right"; ctx.fillText(rightHead.toUpperCase(), TEX_W - padX, 66);
  ctx.strokeStyle = "#c6c5c0"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(padX, 82); ctx.lineTo(TEX_W - padX, 82); ctx.stroke();

  ctx.beginPath(); ctx.moveTo(padX, TEX_H - 76); ctx.lineTo(TEX_W - padX, TEX_H - 76); ctx.stroke();
  ctx.fillStyle = "#7f7b75";
  ctx.textAlign = "left"; ctx.fillText(leftFoot.toUpperCase(), padX, TEX_H - 48);
  ctx.textAlign = "right"; ctx.fillText(rightFoot.toUpperCase(), TEX_W - padX, TEX_H - 48);
  ctx.textAlign = "left";
}

function paintPlateOrFallback(ctx, rCtx, x, y, w, h, def, seedIdx, darkBg, forceSyncLoad) {
  rCtx.fillStyle = "#5e5e5e";
  rCtx.fillRect(x, y, w, h);

  const entry = photoCache.get(def.img);
  if (entry && entry.state === "ok" && entry.img) {
    drawCoverImage(ctx, entry.img, x, y, w, h);
    ctx.fillStyle = "rgba(24,20,16,0.08)";
    ctx.fillRect(x, y, w, h);
  } else {
    drawArchitecturalPlate(ctx, x, y, w, h, def.code || "PLANCHE", def.cap, seedIdx, darkBg);
    if (forceSyncLoad && def.img) {
      loadPhotoCORS(def.img, null, (res) => {
        if (res.state === "ok") redrawPage(seedIdx);
      });
    }
  }
}

function renderPageCanvas(idx) {
  const def = PAGE_DEFS[idx];
  const isLeftPage = (idx % 2 === 1);
  let entry = pageTexCache.get(idx);
  if (!entry) {
    const canvas = document.createElement("canvas");
    canvas.width = TEX_W; canvas.height = TEX_H;
    const rghCanvas = document.createElement("canvas");
    rghCanvas.width = 256; rghCanvas.height = 342;
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    const rghTex = new THREE.CanvasTexture(rghCanvas);
    entry = { canvas, tex, rghCanvas, rghTex };
    pageTexCache.set(idx, entry);
  }

  const ctx = entry.canvas.getContext("2d");
  const rCtx = entry.rghCanvas.getContext("2d");
  const sx = 256 / TEX_W, sy = 342 / TEX_H;
  rCtx.fillStyle = "#a4a4a4";
  rCtx.fillRect(0, 0, 256, 342);
  rCtx.save(); rCtx.scale(sx, sy);

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = (def.type === "cover" || def.type === "back_cover") ? "#efefec" : "#f5f4f0";
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  const padX = 62;

  if (def.type === "cover") {
    const headerH = Math.round(TEX_H * 0.305);
    const leftW = Math.round(TEX_W * 0.275);
    ctx.strokeStyle = "#9f9d97"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, headerH); ctx.lineTo(TEX_W, headerH); ctx.stroke();
    ctx.strokeStyle = "#c6c5c0";
    ctx.beginPath(); ctx.moveTo(leftW, 0); ctx.lineTo(leftW, headerH); ctx.stroke();

    ctx.fillStyle = "#24221f";
    ctx.font = 'italic 400 108px "Cormorant Garamond", Georgia, serif';
    ctx.fillText("03", 28, 114);
    ctx.font = '400 18px "Cormorant Garamond", Georgia, serif';
    ctx.fillText("Nouveaux matériaux", 30, 146);
    ctx.fillStyle = "#5c5954";
    ctx.font = '400 14px "Cormorant Garamond", Georgia, serif';
    ["Édition 2026", GROUP, "Architecture & 3D", "7 chap. · 2 vidéos"].forEach((t, i) => ctx.fillText(t, 30, 180 + i * 19));

    let bx = 30, by = headerH - 72;
    ctx.fillStyle = "#24221f";
    BARCODE_BARS.forEach((bw, i) => {
      if (i % 2 === 0) ctx.fillRect(bx, by, bw * 2.3, 42);
      bx += bw * 2.7 + 1.3;
    });
    ctx.fillStyle = "#5c5954";
    ctx.font = '400 10px "JetBrains Mono", monospace';
    ctx.fillText("9 782026 030203", 30, by + 56);

    ctx.strokeStyle = "#c6c5c0";
    ctx.beginPath(); ctx.moveTo(leftW, headerH * 0.54); ctx.lineTo(TEX_W, headerH * 0.54); ctx.stroke();
    ctx.fillStyle = "#24221f";
    ctx.font = '700 116px "Inter", Helvetica, sans-serif';
    ctx.fillText("FAB 3D", leftW + 40, headerH * 0.40);
    ctx.fillStyle = "#7f7b75";
    ctx.font = '400 15px "Inter", sans-serif';
    ctx.fillText("Made with " + MADE_WITH, leftW + 42, headerH * 0.65);
    ctx.fillStyle = "#24221f";
    ctx.font = '400 18px "Cormorant Garamond", Georgia, serif';
    wrapText(ctx,
      "Résumé — Chaîne numérique — Technologies ISO/ASTM — Matériaux innovants — Architecture & Intérieur — Limites, normes & ACV — Exposé — Vidéos",
      leftW + 42, headerH * 0.78, TEX_W - leftW - 76, 24, 4);

    paintPlateOrFallback(ctx, rCtx, 0, headerH, TEX_W, TEX_H - headerH, def, idx, true, true);
    const cg = ctx.createLinearGradient(0, TEX_H - 280, 0, TEX_H);
    cg.addColorStop(0, "rgba(18,15,12,0)");
    cg.addColorStop(1, "rgba(18,15,12,0.78)");
    ctx.fillStyle = cg; ctx.fillRect(0, TEX_H - 280, TEX_W, 280);

    ctx.fillStyle = "rgba(244,244,242,0.95)";
    ctx.font = '300 26px "Inter", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("IMPRESSION 3D EN ARCHITECTURE", TEX_W * 0.5, TEX_H - 58);
    ctx.textAlign = "left";
    const hg = ctx.createLinearGradient(0, 0, 26, 0);
    hg.addColorStop(0, "rgba(16,14,12,0.34)");
    hg.addColorStop(0.45, "rgba(255,255,250,0.22)");
    hg.addColorStop(1, "rgba(16,14,12,0)");
    ctx.fillStyle = hg; ctx.fillRect(0, 0, 26, TEX_H);

  } else if (def.type === "sommaire") {
    drawHeaderFooter(ctx, "Index · FAB 3D N° 03", "SOMMAIRE", GROUP, "GLISSER →", padX);
    ctx.fillStyle = "#24221f";
    ctx.font = 'italic 400 94px "Cormorant Garamond", serif';
    ctx.fillText("Sommaire", padX, 184);
    ctx.fillStyle = "#7f7b75";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText("16 COUPLES DE PAGES · 2 PAR CHAPITRE + 2 VIDÉOS", padX, 222);

    const rows = [
      ...CHAPTERS.map(ch => ({
        n: "0" + ch.num, t: ch.short, s: ch.title,
        p: `P. ${String(4 + (ch.num - 1) * 4).padStart(2, "0")}–${String(4 + (ch.num - 1) * 4 + 3).padStart(2, "0")}`
      })),
      { n: "▶", t: "Vidéos (YouTube Shorts)", s: "Impression béton & maquette multicolore", p: "P. 31–32" },
      { n: "★", t: "Équipe & Crédits", s: GROUP, p: "P. 33–34" }
    ];
    let ry = 286;
    rows.forEach((r) => {
      ctx.strokeStyle = "#c6c5c0"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(padX, ry); ctx.lineTo(TEX_W - padX, ry); ctx.stroke();
      ctx.fillStyle = "#24221f";
      ctx.font = 'italic 400 34px "Cormorant Garamond", serif';
      ctx.fillText(r.n, padX, ry + 48);
      ctx.font = '600 22px "Inter", sans-serif';
      ctx.fillText(r.t, padX + 76, ry + 36);
      ctx.fillStyle = "#5c5954";
      ctx.font = '400 15px "Inter", sans-serif';
      ctx.fillText(r.s, padX + 76, ry + 58);
      ctx.textAlign = "right";
      ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillStyle = "#7f7b75";
      ctx.fillText(r.p, TEX_W - padX, ry + 44);
      ctx.textAlign = "left";
      ry += 82;
    });
    ctx.beginPath(); ctx.moveTo(padX, ry); ctx.lineTo(TEX_W - padX, ry); ctx.stroke();

  } else if (def.type === "avant") {
    drawHeaderFooter(ctx, "Note d’édition", "AVANT-PROPOS", "▶ ALLER AUX VIDÉOS", "CH. 01 →", padX);
    ctx.fillStyle = "#7f7b75";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText("MONOGRAPHIE PHOTOGRAPHIQUE · 2026", padX, 146);
    ctx.fillStyle = "#24221f";
    ctx.font = '600 38px "Inter", sans-serif';
    ctx.fillText("L’Impression 3D en Architecture", padX, 198);
    ctx.font = '400 28px "Cormorant Garamond", serif';
    wrapText(ctx,
      "Sept chapitres synthétiques enrichis de planches iconographiques, prolongés par deux démonstrations vidéo : maquettes, enveloppes paramétriques, nœuds optimisés, mobilier sur mesure et matières biosourcées ou recyclées.",
      padX, 250, TEX_W - padX * 2, 38, 5);
    paintPlateOrFallback(ctx, rCtx, padX, 422, TEX_W - padX * 2, 560, def, idx, false, true);
    ctx.fillStyle = "#24221f";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(`${GROUP} — ${TEAM.join(" · ")}`, padX, 1018);

  } else if (def.type === "ch_left") {
    const { ch, sp, si, pNum } = def;
    if (sp.layout === "opening" || sp.layout === "case") {
      paintPlateOrFallback(ctx, rCtx, 0, 0, TEX_W, TEX_H, def, idx, true, true);
      const bg = ctx.createLinearGradient(0, TEX_H - 220, 0, TEX_H);
      bg.addColorStop(0, "rgba(20,18,16,0)"); bg.addColorStop(1, "rgba(20,18,16,0.82)");
      ctx.fillStyle = bg; ctx.fillRect(0, TEX_H - 220, TEX_W, 220);
      ctx.fillStyle = "rgba(244,244,242,0.94)";
      ctx.font = '500 15px "JetBrains Mono", monospace';
      ctx.fillText(sp.lCap.toUpperCase(), padX, TEX_H - 54);
      ctx.textAlign = "right"; ctx.fillText("P. " + pNum, TEX_W - padX, TEX_H - 54); ctx.textAlign = "left";
    } else if (sp.layout === "process") {
      drawHeaderFooter(ctx, `${ch.kicker} · ${ch.short}`, `Couple ${si + 1}/2`, "FAB 3D · N° 03", "P. " + pNum, padX);
      paintPlateOrFallback(ctx, rCtx, padX, 132, TEX_W - padX * 2, 820, def, idx, false, true);
      ctx.fillStyle = "#24221f"; ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText(`FIG. ${pNum} — ${sp.lCap}`, padX, 994);
    } else {
      drawHeaderFooter(ctx, `${ch.kicker} · Détail`, `Couple ${si + 1}/2`, "ANALYSE TECHNIQUE", "P. " + pNum, padX);
      paintPlateOrFallback(ctx, rCtx, padX, 132, TEX_W - padX * 2, 680, def, idx, false, true);
      ctx.fillStyle = "#24221f"; ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText(`FIG. ${pNum} — ${sp.lCap}`, padX, 850);
      ctx.strokeStyle = "#c6c5c0"; ctx.beginPath(); ctx.moveTo(padX, 886); ctx.lineTo(TEX_W - padX, 886); ctx.stroke();
      (sp.spec || []).forEach(([k, v], kIdx) => {
        const sx0 = padX + kIdx * ((TEX_W - padX * 2) * 0.52);
        ctx.fillStyle = "#24221f"; ctx.font = '500 13px "JetBrains Mono", monospace';
        ctx.fillText(k.toUpperCase(), sx0, 924);
        ctx.fillStyle = "#5c5954"; ctx.font = '400 20px "Inter", sans-serif';
        wrapText(ctx, v, sx0, 956, (TEX_W - padX * 2) * 0.46, 26, 2);
      });
    }

  } else if (def.type === "ch_right") {
    const { ch, ci, sp, si, pNum } = def;
    if (sp.layout === "opening") {
      drawHeaderFooter(ctx, ch.kicker, `Couple ${si + 1}/2`, sp.subtitle, "P. " + pNum, padX);
      ctx.fillStyle = "#24221f";
      ctx.font = 'italic 400 104px "Cormorant Garamond", serif';
      ctx.fillText(String(ch.num).padStart(2, "0"), padX, 198);
      ctx.font = '600 34px "Inter", sans-serif';
      wrapText(ctx, ch.title, padX, 248, TEX_W - padX * 2, 42, 2);
      ctx.font = '400 28px "Cormorant Garamond", serif';
      wrapText(ctx, sp.text, padX, 326, TEX_W - padX * 2, 38, 6);
      paintPlateOrFallback(ctx, rCtx, padX, 540, TEX_W - padX * 2, 470, def, idx, false, true);
      ctx.fillStyle = "#24221f"; ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText(`FIG. ${pNum} — ${sp.rCap}`, padX, 1058);
    } else if (sp.layout === "process") {
      drawHeaderFooter(ctx, sp.subtitle, `Couple ${si + 1}/2`, "MONOGRAPHIE 3D", "P. " + pNum, padX);
      ctx.fillStyle = "#7f7b75"; ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText(`${ch.short.toUpperCase()} · ${si + 1} / 2`, padX, 152);
      ctx.fillStyle = "#24221f"; ctx.font = '400 28px "Cormorant Garamond", serif';
      wrapText(ctx, sp.text, padX, 200, TEX_W - padX * 2, 39, 6);
      ctx.strokeStyle = "#c6c5c0"; ctx.beginPath(); ctx.moveTo(padX, 424); ctx.lineTo(TEX_W - padX, 424); ctx.stroke();
      paintPlateOrFallback(ctx, rCtx, padX, 468, TEX_W - padX * 2, 522, def, idx, false, true);
      ctx.fillStyle = "#24221f"; ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText(`FIG. ${pNum} — ${sp.rCap}`, padX, 1026);
    } else if (sp.layout === "detail") {
      drawHeaderFooter(ctx, sp.subtitle, `Couple ${si + 1}/2`, "FAB 3D · N° 03", "P. " + pNum, padX);
      ctx.fillStyle = "#24221f"; ctx.font = '400 28px "Cormorant Garamond", serif';
      wrapText(ctx, sp.text, padX, 148, TEX_W - padX * 2, 38, 5);
      paintPlateOrFallback(ctx, rCtx, padX, 330, TEX_W - padX * 2, 660, def, idx, false, true);
      ctx.fillStyle = "#24221f"; ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText(`FIG. ${pNum} — ${sp.rCap}`, padX, 1026);
    } else {
      const nextLbl = ci < CHAPTERS.length - 1 ? `CH. 0${ch.num + 1} →` : "VIDÉOS →";
      drawHeaderFooter(ctx, `Synthèse · ${ch.kicker}`, `Couple 2/2`, nextLbl, "P. " + pNum, padX);
      ctx.fillStyle = "#7f7b75"; ctx.font = '500 13px "JetBrains Mono", monospace';
      ctx.fillText(sp.subtitle.toUpperCase(), padX, 150);
      ctx.fillStyle = "#24221f"; ctx.font = '400 29px "Cormorant Garamond", serif';
      wrapText(ctx, sp.text, padX, 200, TEX_W - padX * 2, 39, 6);
      paintPlateOrFallback(ctx, rCtx, padX, 444, TEX_W - padX * 2, 548, def, idx, false, true);
      ctx.fillStyle = "#24221f"; ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText(`FIG. ${pNum} — ${sp.rCap}`, padX, 1026);
    }

  } else if (def.type === "closing") {
    drawHeaderFooter(ctx, "Colophon", "P. 34", "FIN", "N° 03", padX);
    ctx.fillStyle = "#24221f";
    ctx.font = 'italic 400 96px "Cormorant Garamond", serif';
    ctx.fillText("Colophon", padX, 214);
    ctx.fillStyle = "#7f7b75";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText("FAB 3D — N° 03 · NOUVEAUX MATÉRIAUX ET TECHNOLOGIES", padX, 256);
    ctx.fillStyle = "#24221f"; ctx.font = '400 27px "Cormorant Garamond", serif';
    const y1 = wrapText(ctx, "Monographie photographique éditée en 2026 — 7 chapitres, 28 planches, 2 vidéos.", padX, 330, TEX_W - padX * 2, 38, 3);
    const y2 = wrapText(ctx, "Planches auto-hébergées, impression WebGL, navigation page par page.", padX, y1 + 40, TEX_W - padX * 2, 38, 3);
    ctx.strokeStyle = "#c6c5c0"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padX, y2 + 60); ctx.lineTo(TEX_W - padX, y2 + 60); ctx.stroke();
    ctx.fillStyle = "#5c5954"; ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText("FAB 3D · IMPRESSION 3D EN ARCHITECTURE", padX, y2 + 100);
    ctx.fillText(GROUP.toUpperCase() + " · " + TEAM.join(" · "), padX, y2 + 130);
    ctx.fillText("9 782026 030203", padX, y2 + 160);
    let bx = padX, by = y2 + 180;
    ctx.fillStyle = "#24221f";
    BARCODE_BARS.forEach((bw, i) => {
      if (i % 2 === 0) ctx.fillRect(bx, by, bw * 2.3, 42);
      bx += bw * 2.7 + 1.3;
    });

  } else if (def.type === "video") {
    const v = def.v;
    drawHeaderFooter(ctx, `Vidéo ${v.num} / 02 · YouTube Short`, "P. " + def.pNum, v.tag, "P. " + def.pNum, padX);
    const fh = 760, fw = Math.round(fh * 9 / 16);
    const fx = Math.round((TEX_W - fw) * 0.5), fy = 126;
    paintPlateOrFallback(ctx, rCtx, fx, fy, fw, fh, def, idx, true, true);
    ctx.fillStyle = "rgba(18,16,14,0.34)"; ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = "#24221f"; ctx.lineWidth = 2; ctx.strokeRect(fx, fy, fw, fh);
    const pcx = fx + fw * 0.5, pcy = fy + fh * 0.5;
    ctx.fillStyle = "rgba(245,244,240,0.95)";
    ctx.beginPath(); ctx.arc(pcx, pcy, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#24221f";
    ctx.beginPath(); ctx.moveTo(pcx - 10, pcy - 18); ctx.lineTo(pcx - 10, pcy + 18); ctx.lineTo(pcx + 20, pcy); ctx.closePath(); ctx.fill();

    ctx.fillStyle = "rgba(16,14,12,0.82)"; ctx.fillRect(fx + 14, fy + fh - 50, fw - 28, 36);
    ctx.fillStyle = "#f5f4f0"; ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText("CLIQUER POUR LIRE", fx + 26, fy + fh - 27);
    ctx.textAlign = "right"; ctx.fillText(v.duration, fx + fw - 26, fy + fh - 27); ctx.textAlign = "left";

    ctx.fillStyle = "#24221f"; ctx.font = '400 28px "Cormorant Garamond", serif';
    wrapText(ctx, v.title, padX, 940, TEX_W - padX * 2, 34, 2);
    ctx.fillStyle = "#5c5954"; ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(`${v.channel} · ${v.duration} · LECTURE INTÉGRÉE AU NAVIGATEUR`, padX, 1020);

  } else if (def.type === "credits") {
    drawHeaderFooter(ctx, "Colophon & Crédits", "P. 33", GROUP, "P. 33", padX);
    ctx.fillStyle = "#24221f";
    ctx.font = 'italic 400 96px "Cormorant Garamond", serif';
    ctx.fillText("Équipe", padX, 214);
    ctx.fillStyle = "#7f7b75";
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(`${GROUP.toUpperCase()} · NOUVEAUX MATÉRIAUX ET TECHNOLOGIES`, padX, 256);

    TEAM.forEach((n, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const cx0 = padX + col * ((TEX_W - padX * 2) * 0.52);
      const cy0 = 330 + row * 158;
      const cw = (TEX_W - padX * 2) * 0.45;
      ctx.strokeStyle = "#24221f"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + cw, cy0); ctx.stroke();
      ctx.fillStyle = "#7f7b75"; ctx.font = '500 14px "JetBrains Mono", monospace';
      ctx.fillText("0" + (i + 1), cx0, cy0 + 28);
      ctx.fillStyle = "#24221f"; ctx.font = '400 34px "Cormorant Garamond", serif';
      ctx.fillText(n, cx0, cy0 + 72);
      ctx.fillStyle = "#5c5954"; ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText(GROUP.toUpperCase(), cx0, cy0 + 100);
    });
    ctx.fillStyle = "#5c5954"; ctx.font = '400 25px "Cormorant Garamond", serif';
    wrapText(ctx, "Recherche académique : L’Impression 3D (Fabrication Additive) en Architecture, Design d’Intérieur et Ingénierie.", padX, 940, TEX_W - padX * 2, 36, 3);

  } else if (def.type === "back_cover") {
    ctx.fillStyle = "#7f7b75"; ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.fillText("FIN DE L’ÉDITION · 2026", padX, 106);
    ctx.strokeStyle = "#24221f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(padX, 412); ctx.lineTo(TEX_W - padX, 412); ctx.stroke();
    ctx.fillStyle = "#24221f"; ctx.font = '700 84px "Inter", sans-serif';
    ctx.fillText("FAB 3D", padX, 502);
    ctx.strokeStyle = "#c6c5c0"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padX, 526); ctx.lineTo(TEX_W - padX, 526); ctx.stroke();
    ctx.fillStyle = "#5c5954"; ctx.font = '400 27px "Cormorant Garamond", serif';
    const nextY = wrapText(ctx, "Fabrication additive en architecture, design d’intérieur et ingénierie.", padX, 588, TEX_W - padX * 2, 38, 3);
    ctx.fillText(TEAM.join(" — "), padX, nextY + 34);
    ctx.fillText(GROUP, padX, nextY + 72);
    drawHeaderFooter(ctx, "", "", "NOUVEAUX MATÉRIAUX", "N° 03", padX);
  }

  drawPaperTooth(ctx, TEX_W, TEX_H, 800 + idx * 17);
  if (def.type !== "cover" && def.type !== "back_cover") drawGutterShadow(ctx, TEX_W, TEX_H, isLeftPage);

  rCtx.restore();
  entry.tex.needsUpdate = true;
  entry.rghTex.needsUpdate = true;
  return entry;
}

function redrawPage(idx) {
  if (idx >= 0 && idx < TOTAL_PAGES) renderPageCanvas(idx);
}
