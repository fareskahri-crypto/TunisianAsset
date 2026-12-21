window.FAB3D = window.FAB3D || {};

window.FAB3D.CurvedPaper = (function () {
  const N = window.FAB3D.CONFIG.CURVE_STRIPS || 12;

  /**
   * Computes smooth rolling strip angles for N hinged 3D segments.
   * Guarantees every cumulative angle phi_k stays within [-maxDeg, 0] so:
   *  - The paper peels with genuine "sticky" spine resistance at lift-off
   *  - Mid-turn forms a supple billowing/rolling arch (NEVER a flat rigid plane!)
   *  - Fast flicks induce realistic smooth cloth-like elastic whip on the outer edge
   *  - Landing smoothly unrolls onto the opposite stack without ever clipping z < 0.
   */
  function solveCurveAngles(p, vel, maxDeg, dirHint) {
    const phis = new Array(N);
    const clampedP = Math.max(0, Math.min(1, p));
    const sinP = Math.sin(Math.PI * clampedP);
    const cosP = Math.cos(Math.PI * clampedP);

    // Sticky spine curve: spine holds back slightly at start (0..0.16) and settles first at end (0.84..1)
    const pSpine = Math.max(0, Math.min(1, (clampedP - 0.15) / 0.70));
    const sSpine = pSpine * pSpine * (3 - 2 * pSpine);

    // Smooth responsive outer edge curve
    const sEdge = 0.5 - 0.5 * cosP;

    // Velocity-coupled inertial wave & supple billowing bow (ensures non-planar curve even at p=0.5)
    const vLag = Math.max(-0.16, Math.min(0.16, (vel || 0) * 0.055));
    const bowDir = dirHint === 0 ? 1 : (dirHint > 0 ? 1 : -1);

    for (let k = 0; k < N; k++) {
      const u = k / (N - 1); // 0 = spine, 1 = outer fore-edge
      const wU = Math.pow(u, 1.12);

      // Sticky outer peel-curl: outer edge lifts ahead of spine at start & floats down softly at finish
      const peelRoll = sinP * cosP * 0.42 * Math.pow(u, 1.3);

      // Continuous mid-turn supple material arch (curved ribbon, never flat vertical)
      const suppleBow = sinP * sinP * (0.14 * bowDir) * Math.sin(Math.PI * u * 0.85);

      // Smooth elastic drag whip on outer strips when flicking
      const whip = -vLag * sinP * Math.pow(u, 1.55);

      let frac = sSpine * (1 - wU) + sEdge * wU + peelRoll + suppleBow + whip;
      frac = Math.max(0, Math.min(1, frac));
      phis[k] = -maxDeg * frac;
    }

    const thetas = new Array(N);
    thetas[0] = phis[0];
    for (let k = 1; k < N; k++) {
      thetas[k] = phis[k] - phis[k - 1];
    }
    return { thetas, phis };
  }

  /**
   * Sanitizes cloned HTML for the curved turning mesh so iframes become lightweight posters
   * while turning, keeping 60fps silky smooth and preserving native playback on settled pages.
   */
  function sanitizeForMesh(html) {
    if (!html || !html.includes("<iframe")) return html;
    return html.replace(/<iframe[\s\S]*?<\/iframe>/gi, '<div style="width:100%;height:100%;background:#141311;"></div>');
  }

  /**
   * Creates a single reusable 12-segment hierarchical 3D curved paper mesh.
   */
  function createMesh(parentEl, sizeVarW, sizeVarH) {
    const root = document.createElement("div");
    root.className = "curl-mesh";
    root.style.setProperty("--mesh-w", `var(${sizeVarW})`);
    root.style.setProperty("--mesh-h", `var(${sizeVarH})`);

    const segs = [];
    let host = root;

    for (let k = 0; k < N; k++) {
      const seg = document.createElement("div");
      seg.className = k === 0 ? "curl-seg is-root" : "curl-seg";

      const front = document.createElement("div");
      front.className = "seg-face seg-front";
      const frontInner = document.createElement("div");
      frontInner.className = "seg-inner";
      frontInner.style.transform = `translateX(calc(${-k} * var(${sizeVarW}) / ${N}))`;
      const frontShade = document.createElement("div");
      frontShade.className = "seg-shade";
      front.appendChild(frontInner);
      front.appendChild(frontShade);

      const back = document.createElement("div");
      back.className = "seg-face seg-back";
      const backInner = document.createElement("div");
      backInner.className = "seg-inner";
      // Exact spine-aligned back coordinate mapping: strip k maps to slice (N - 1 - k)
      backInner.style.transform = `translateX(calc(${-(N - 1 - k)} * var(${sizeVarW}) / ${N}))`;
      const backShade = document.createElement("div");
      backShade.className = "seg-shade";
      back.appendChild(backInner);
      back.appendChild(backShade);

      seg.appendChild(front);
      seg.appendChild(back);
      host.appendChild(seg);
      host = seg;

      segs.push({
        el: seg,
        frontInner,
        backInner,
        frontShade,
        backShade
      });
    }

    parentEl.appendChild(root);

    return {
      root,
      segs,
      ownerKey: null,
      live: false,

      hydrate(ownerKey, frontHTML, backHTML) {
        if (this.ownerKey === ownerKey) return;
        this.ownerKey = ownerKey;
        const safeFront = sanitizeForMesh(frontHTML);
        const safeBack = sanitizeForMesh(backHTML);
        for (let k = 0; k < N; k++) {
          segs[k].frontInner.innerHTML = safeFront;
          segs[k].backInner.innerHTML = safeBack;
        }
      },

      show() {
        if (!this.live) {
          this.live = true;
          root.classList.add("is-live");
        }
      },

      hide() {
        if (this.live) {
          this.live = false;
          root.classList.remove("is-live");
        }
      },

      /**
       * Renders the curved rolling paper in 3D space with per-strip specular sheen
       * and subtle diagonal corner-peel twist.
       */
      render(opts) {
        const {
          p,
          vel = 0,
          zBase = 0,
          maxDeg = 180,
          pitch = 0,
          dirHint = 1,
          zIndex = 60,
          opacity = 1
        } = opts;

        const { thetas, phis } = solveCurveAngles(p, vel, maxDeg, dirHint);
        const sinP = Math.sin(Math.min(Math.PI, p * Math.PI));
        const zLift = sinP * 2.2;

        // Subtle diagonal corner peel twist on the root + outer segments
        const rootTwistX = pitch * sinP * 2.2;
        root.style.transform = `translate3d(0, 0, ${(zBase + zLift).toFixed(2)}px)${Math.abs(rootTwistX) > 0.02 ? ` rotateX(${rootTwistX.toFixed(2)}deg)` : ""}`;
        root.style.zIndex = String(zIndex);
        root.style.opacity = opacity.toFixed(3);

        const Lighting = window.FAB3D.Lighting;
        const sunPow = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sun-power")) || 1;

        for (let k = 0; k < N; k++) {
          const seg = segs[k];
          const u = k / (N - 1);
          // Progressive corner-peel micro-twist across the outer half
          const segTwist = k > 3 ? pitch * sinP * 0.38 * u : 0;
          seg.el.style.transform = `rotateY(${thetas[k].toFixed(3)}deg)${Math.abs(segTwist) > 0.02 ? ` rotateX(${segTwist.toFixed(2)}deg)` : ""}`;

          const phiRad = (-phis[k] * Math.PI) / 180;
          const sf = Lighting.computeStripShade(phiRad, false, u);
          const sb = Lighting.computeStripShade(phiRad, true, u);

          seg.frontShade.style.setProperty("--seg-spec", (sf.spec * sunPow).toFixed(3));
          seg.frontShade.style.setProperty("--seg-dark", sf.dark.toFixed(3));
          seg.frontShade.style.setProperty("--seg-dark-r", (sf.dark * 0.85).toFixed(3));

          seg.backShade.style.setProperty("--seg-spec", (sb.spec * sunPow).toFixed(3));
          seg.backShade.style.setProperty("--seg-dark", sb.dark.toFixed(3));
          seg.backShade.style.setProperty("--seg-dark-r", (sb.dark * 0.85).toFixed(3));
        }
      }
    };
  }

  return { N, solveCurveAngles, createMesh };
})();
