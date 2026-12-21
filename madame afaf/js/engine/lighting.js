window.FAB3D = window.FAB3D || {};

window.FAB3D.Lighting = (function () {
  const sun = {
    lx: 0.44, ly: -0.34, lz: 0.84,
    targetLx: 0.44, targetLy: -0.34,
    tiltX: 5.0, tiltY: 0,
    targetTiltX: 5.0, targetTiltY: 0
  };

  function step(dt) {
    let moving = false;
    const ease = 1 - Math.exp(-9 * dt);
    if (Math.abs(sun.targetLx - sun.lx) > 0.0005 || Math.abs(sun.targetLy - sun.ly) > 0.0005) {
      sun.lx += (sun.targetLx - sun.lx) * ease;
      sun.ly += (sun.targetLy - sun.ly) * ease;
      moving = true;
    }
    if (Math.abs(sun.targetTiltX - sun.tiltX) > 0.01 || Math.abs(sun.targetTiltY - sun.tiltY) > 0.01) {
      sun.tiltX += (sun.targetTiltX - sun.tiltX) * ease;
      sun.tiltY += (sun.targetTiltY - sun.tiltY) * ease;
      moving = true;
    }
    return moving;
  }

  function computeFace(angleRad, isBack) {
    const s = Math.sin(angleRad);
    const c = Math.cos(angleRad);
    const nx = isBack ? s : -s;
    const nz = isBack ? -c : c;

    const lLen = Math.hypot(sun.lx, sun.ly, sun.lz) || 1;
    const lx = sun.lx / lLen;
    const ly = sun.ly / lLen;
    const lz = sun.lz / lLen;

    const ndotl = Math.max(0, nx * lx + nz * lz);

    const hx = lx, hy = ly, hz = lz + 1;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const ndoth = Math.max(0, (nx * hx + nz * hz) / hLen);

    const spec = Math.pow(ndoth, 11) * 0.62 + Math.pow(ndoth, 3.2) * 0.16;
    const p = angleRad / Math.PI;
    const rawPos = isBack
      ? (110 - (p - 0.5) * 128 + sun.lx * 34)
      : (70 - p * 118 + sun.lx * 34);
    const specPos = Math.max(-20, Math.min(120, rawPos));
    const specY = Math.max(10, Math.min(82, 24 - sun.ly * 42));

    const shade = Math.max(0, (1 - ndotl) * 0.44);
    const bend = Math.sin(angleRad);
    return { spec, specPos, specY, shade, bend };
  }

  function applyFace(faceEl, lightEl, angleRad, isBack) {
    const L = computeFace(angleRad, isBack);
    const specStr = L.spec.toFixed(3);
    const posStr = `${L.specPos.toFixed(1)}%`;
    const yStr = `${L.specY.toFixed(1)}%`;
    faceEl.style.setProperty("--spec-pos", posStr);
    faceEl.style.setProperty("--spec-y", yStr);
    faceEl.style.setProperty("--spec-alpha", specStr);
    lightEl.style.setProperty("--spec-pos", posStr);
    lightEl.style.setProperty("--spec-y", yStr);
    lightEl.style.setProperty("--spec-alpha", specStr);
    lightEl.style.setProperty("--shade-alpha", L.shade.toFixed(3));
    lightEl.style.setProperty("--bend-alpha", L.bend.toFixed(3));
  }

  // Per-strip shading for the 12-segment curved rolling paper mesh
  function computeStripShade(phiRad, isBack, stripFrac) {
    const s = Math.sin(phiRad);
    const c = Math.cos(phiRad);
    const nx = isBack ? s : -s;
    const nz = isBack ? -c : c;

    const lLen = Math.hypot(sun.lx, sun.ly, sun.lz) || 1;
    const lx = sun.lx / lLen;
    const lz = sun.lz / lLen;

    const ndotl = Math.max(0, nx * lx + nz * lz);
    const hx = lx, hz = lz + 1;
    const hLen = Math.hypot(hx, hz) || 1;
    const ndoth = Math.max(0, (nx * hx + nz * hz) / hLen);

    // Smooth curved crest highlight + spine occlusion
    const spec = Math.min(0.46, Math.pow(ndoth, 9) * 0.42 + Math.pow(ndoth, 2.5) * 0.08);
    const spineAO = stripFrac < 0.16 ? (1 - stripFrac / 0.16) * 0.22 : 0;
    const dark = Math.min(0.55, Math.max(0, (1 - ndotl) * 0.42) + spineAO);
    return { spec, dark };
  }

  return { sun, step, computeFace, applyFace, computeStripShade };
})();
