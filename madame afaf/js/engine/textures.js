window.FAB3D = window.FAB3D || {};

window.FAB3D.Textures = {
  init() {
    try {
      let seed = 133791;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      // 1. Matte-satin cellulose paper fiber grain
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");
      const img = ctx.createImageData(256, 256);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (rand() + rand() - 1) * 14;
        const v = Math.max(222, Math.min(255, Math.round(246 + n)));
        d[i] = v;
        d[i + 1] = Math.max(220, v - 1);
        d[i + 2] = Math.max(216, v - 3);
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);

      ctx.lineCap = "round";
      for (let k = 0; k < 240; k++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const len = 4 + rand() * 13;
        const ang = rand() * Math.PI * 2;
        const dark = rand() > 0.45;
        ctx.strokeStyle = dark
          ? `rgba(146, 139, 126, ${(0.05 + rand() * 0.06).toFixed(3)})`
          : `rgba(255, 254, 250, ${(0.14 + rand() * 0.1).toFixed(3)})`;
        ctx.lineWidth = 0.5 + rand() * 0.65;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
      document.documentElement.style.setProperty("--paper-grain-url", `url("${c.toDataURL("image/png")}")`);

      // 2. Micro satin-coated specular sparkle over photos
      const s = document.createElement("canvas");
      s.width = 256;
      s.height = 256;
      const sctx = s.getContext("2d");
      const simg = sctx.createImageData(256, 256);
      const sd = simg.data;
      for (let i = 0; i < sd.length; i += 4) {
        const r = rand();
        const bright = r > 0.72 ? Math.round((r - 0.72) * 140) : 0;
        sd[i] = 255;
        sd[i + 1] = 252;
        sd[i + 2] = 244;
        sd[i + 3] = bright;
      }
      sctx.putImageData(simg, 0, 0);
      document.documentElement.style.setProperty("--paper-sheen-grain-url", `url("${s.toDataURL("image/png")}")`);
    } catch (_) {}
  }
};
