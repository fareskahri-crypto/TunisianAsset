"use strict";
/* ============================================================================
   4. SCÈNE THREE.JS (BUREAU CHÊNE, CANDÈLES, CIEL, POUSSIÈRE, RAYONS)
   ============================================================================ */
const canvas = document.getElementById("glCanvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090b12);
scene.fog = new THREE.FogExp2(0x090b12, 0.036);

const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 90);
const BASE_CAM_POS = new THREE.Vector3(0.0, 5.45, 5.85);
const BASE_CAM_TARGET = new THREE.Vector3(0.0, 0.18, 0.1);
camera.position.copy(BASE_CAM_POS);
camera.lookAt(BASE_CAM_TARGET);

/* Dimensions du livre (format portrait 3:4) */
const PAGE_W = 2.38;
const PAGE_H = 3.173;
const MAX_STACK = 0.28;
const LEAF_THICK = 0.011;
const BOARD_THICK = 0.062;     /* couverture ÉPAISSE (5× le papier) */
const BOARD_OVERHANG = 0.095;
const SEG_U = 40;
const SEG_V = 24;

/* Textures PBR partagées */
const oakTex = makeOakTextures();
const leatherTex = makeLeatherTextures();
const paperBump = makePaperFiberBump();
const edgeTexFore = makeStratifiedEdgeTexture(true);
const edgeTexVert = makeStratifiedEdgeTexture(false);
const brassTex = makeBrassTexture();

/* ---------- DÔME CIEL (MINUIT → CRÉPUSCULE → HEURE DORÉE → COUCHER) ---------- */
const skyUniforms = {
  uProgress: { value: 0.0 },
  uTime: { value: 0.0 }
};
const skyGeo = new THREE.SphereGeometry(42, 48, 32);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: skyUniforms,
  vertexShader: `
    varying vec3 vWorldDir;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldDir = normalize(position);
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uProgress;
    uniform float uTime;
    varying vec3 vWorldDir;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    void main() {
      vec3 d = normalize(vWorldDir);
      float horizon = pow(1.0 - abs(d.y), 3.6);

      vec3 z0 = vec3(0.015, 0.022, 0.052), h0 = vec3(0.042, 0.055, 0.115);
      vec3 z1 = vec3(0.065, 0.075, 0.185), h1 = vec3(0.28, 0.21, 0.36);
      vec3 z2 = vec3(0.16, 0.19, 0.34),   h2 = vec3(0.86, 0.44, 0.28);
      vec3 z3 = vec3(0.20, 0.11, 0.24),   h3 = vec3(1.00, 0.42, 0.16);

      vec3 zen, hor;
      float t = clamp(uProgress, 0.0, 1.0);
      if (t < 0.33) {
        float k = smoothstep(0.0, 0.33, t);
        zen = mix(z0, z1, k); hor = mix(h0, h1, k);
      } else if (t < 0.68) {
        float k = smoothstep(0.33, 0.68, t);
        zen = mix(z1, z2, k); hor = mix(h1, h2, k);
      } else {
        float k = smoothstep(0.68, 1.0, t);
        zen = mix(z2, z3, k); hor = mix(h2, h3, k);
      }

      vec3 col = mix(zen, hor, pow(1.0 - max(0.0, d.y), 2.2));
      vec3 sunDir = normalize(vec3(0.58, mix(-0.18, 0.19, t), -0.80));
      float sunAmt = max(0.0, dot(d, sunDir));
      float sunVis = smoothstep(0.34, 0.92, t);
      col += vec3(1.0, 0.62, 0.26) * pow(sunAmt, 8.0) * 0.65 * sunVis;
      col += vec3(1.0, 0.88, 0.62) * pow(sunAmt, 96.0) * 1.9 * sunVis;

      float starMask = (1.0 - smoothstep(0.18, 0.62, t)) * smoothstep(0.08, 0.45, d.y);
      vec2 sg = floor(d.xz / (d.y + 0.35) * 90.0);
      float st = hash(sg);
      if (st > 0.992) {
        float tw = 0.65 + 0.35 * sin(uTime * 2.2 + st * 400.0);
        col += vec3(0.75, 0.84, 1.0) * (st - 0.992) * 130.0 * starMask * tw;
      }
      gl_FragColor = vec4(col + horizon * 0.02 * hor, 1.0);
    }
  `
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

/* ---------- BUREAU CHÊNE PATINÉ ---------- */
const deskMat = new THREE.MeshStandardMaterial({
  map: oakTex.map,
  roughnessMap: oakTex.roughnessMap,
  bumpMap: oakTex.bumpMap,
  bumpScale: 0.045,
  roughness: 1.0,
  metalness: 0.04
});
const deskMesh = new THREE.Mesh(new THREE.BoxGeometry(28, 0.4, 18), deskMat);
deskMesh.position.set(0, -0.2, 0);
deskMesh.receiveShadow = true;
scene.add(deskMesh);

/* ---------- ÉCLAIRAGE ---------- */
const hemiLight = new THREE.HemisphereLight(0x283659, 0x160f0b, 0.24);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffb470, 0.0);
sunLight.position.set(9.5, 4.2, -6.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -6.5;
sunLight.shadow.camera.right = 6.5;
sunLight.shadow.camera.top = 5.5;
sunLight.shadow.camera.bottom = -5.5;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 26;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);

const moonRim = new THREE.DirectionalLight(0x7d9bd6, 0.48);
moonRim.position.set(-7.5, 6.2, -4.5);
scene.add(moonRim);

const bookBounce = new THREE.PointLight(0xffca8a, 0.22, 12, 2);
bookBounce.position.set(0, 3.6, 2.2);
scene.add(bookBounce);

/* Rayons volumétriques */
const shaftMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
  uniforms: { uOpacity: { value: 0.0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform float uOpacity;
    varying vec2 vUv;
    void main(){
      float edgeX = sin(vUv.x * 3.14159265);
      float fadeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.2, vUv.y);
      float beam = pow(edgeX, 2.0) * fadeY;
      gl_FragColor = vec4(vec3(1.0, 0.68, 0.36) * beam * uOpacity, beam * uOpacity);
    }
  `
});
const shafts = [];
for (let i = 0; i < 3; i++) {
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.2 + i * 0.9, 12), shaftMat);
  sh.position.set(3.2 + i * 1.4, 3.8, -3.5 + i * 1.1);
  sh.rotation.set(0.32, -0.58, 0.72);
  scene.add(sh);
  shafts.push(sh);
}

/* Poussières flottantes */
const DUST_N = 140;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(DUST_N * 3);
const dustPh = new Float32Array(DUST_N);
const dRand = mulberry32(8842);
for (let i = 0; i < DUST_N; i++) {
  dustPos[i * 3] = (dRand() - 0.5) * 11;
  dustPos[i * 3 + 1] = 0.25 + dRand() * 4.4;
  dustPos[i * 3 + 2] = (dRand() - 0.5) * 8;
  dustPh[i] = dRand() * Math.PI * 2;
}
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
dustGeo.setAttribute("aPhase", new THREE.BufferAttribute(dustPh, 1));
const dustUniforms = { uTime: { value: 0 }, uPower: { value: 0.22 } };
const dustMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: dustUniforms,
  vertexShader: `
    attribute float aPhase;
    uniform float uTime;
    varying float vTw;
    void main() {
      vec3 p = position;
      p.x += sin(uTime * 0.35 + aPhase) * 0.16;
      p.y += cos(uTime * 0.28 + aPhase * 1.3) * 0.12;
      p.z += sin(uTime * 0.22 + aPhase * 0.7) * 0.14;
      vTw = 0.55 + 0.45 * sin(uTime * 1.6 + aPhase * 4.0);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = (22.0 / -mv.z) * vTw;
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    uniform float uPower;
    varying float vTw;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float a = smoothstep(0.5, 0.05, d) * vTw * uPower;
      gl_FragColor = vec4(vec3(1.0, 0.84, 0.62) * a, a);
    }
  `
});
scene.add(new THREE.Points(dustGeo, dustMat));

/* ---------- DEUX CANDÈLES ---------- */
function createGlowSprite(colorHex, size) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0.0, "rgba(255,244,205,0.95)");
  g.addColorStop(0.24, "rgba(255,172,72,0.55)");
  g.addColorStop(0.58, "rgba(255,112,32,0.16)");
  g.addColorStop(1.0, "rgba(255,80,10,0.0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  const mat = new THREE.SpriteMaterial({
    map: tex, color: colorHex, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.72
  });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(size, size, 1);
  return sp;
}

function buildCandle({ pos, waxR, waxH, cupR, cupH, isVotive, seed, lightInt, lightDist }) {
  const group = new THREE.Group();
  group.position.set(pos[0], 0, pos[2]);
  scene.add(group);
  const rand = mulberry32(seed);

  const brassMat = new THREE.MeshStandardMaterial({
    map: brassTex, roughness: 0.34, metalness: 0.88, color: 0xc5a15e
  });
  const holderPts = isVotive
    ? [
        new THREE.Vector2(0, 0), new THREE.Vector2(cupR * 0.92, 0),
        new THREE.Vector2(cupR, cupH * 0.16), new THREE.Vector2(cupR * 1.04, cupH),
        new THREE.Vector2(cupR * 0.96, cupH), new THREE.Vector2(cupR * 0.9, cupH * 0.12),
        new THREE.Vector2(0, cupH * 0.12)
      ]
    : [
        new THREE.Vector2(0, 0), new THREE.Vector2(cupR * 0.74, 0),
        new THREE.Vector2(cupR, cupH * 0.82), new THREE.Vector2(cupR * 1.04, cupH),
        new THREE.Vector2(cupR * 0.94, cupH * 0.92), new THREE.Vector2(cupR * 0.68, cupH * 0.2),
        new THREE.Vector2(0, cupH * 0.2)
      ];
  const holder = new THREE.Mesh(new THREE.LatheGeometry(holderPts, 40), brassMat);
  holder.castShadow = true; holder.receiveShadow = true;
  group.add(holder);

  const waxBaseY = isVotive ? cupH * 0.13 : cupH * 0.22;
  const waxMat = new THREE.MeshStandardMaterial({
    color: isVotive ? 0xf5e8cf : 0xeedec2,
    roughness: 0.42, metalness: 0.0,
    emissive: 0xff8b2c, emissiveIntensity: isVotive ? 0.32 : 0.24
  });

  const wPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(waxR * 0.98, 0),
    new THREE.Vector2(waxR * 1.01, waxH * 0.35),
    new THREE.Vector2(waxR * 0.97, waxH * 0.78),
    new THREE.Vector2(waxR * 1.02, waxH),
    new THREE.Vector2(waxR * 0.72, waxH - (isVotive ? 0.03 : 0.08)),
    new THREE.Vector2(0, waxH - (isVotive ? 0.045 : 0.10))
  ];
  const waxMesh = new THREE.Mesh(new THREE.LatheGeometry(wPts, 36), waxMat);
  waxMesh.position.y = waxBaseY;
  waxMesh.castShadow = true; waxMesh.receiveShadow = true;
  group.add(waxMesh);

  const poolMat = new THREE.MeshStandardMaterial({
    color: 0xffd088, emissive: 0xff9b38, emissiveIntensity: 0.75,
    roughness: 0.12, metalness: 0.0
  });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(waxR * 0.74, 28), poolMat);
  pool.rotation.x = -Math.PI * 0.5;
  pool.position.y = waxBaseY + waxH - (isVotive ? 0.032 : 0.082);
  group.add(pool);

  if (!isVotive) {
    for (let d = 0; d < 6; d++) {
      const ang = (d / 6) * Math.PI * 2 + rand() * 0.4;
      const dLen = 0.26 + rand() * (waxH * 0.58);
      const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.044, dLen, 10), waxMat);
      drip.position.set(Math.cos(ang) * waxR * 0.99, waxBaseY + waxH - dLen * 0.5, Math.sin(ang) * waxR * 0.99);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), waxMat);
      bead.scale.set(1, 1.35, 0.8);
      bead.position.set(Math.cos(ang) * waxR * 1.0, waxBaseY + waxH - dLen, Math.sin(ang) * waxR * 1.0);
      group.add(drip, bead);
    }
    for (let s = 0; s < 5; s++) {
      const a = rand() * Math.PI * 2, rr = cupR * (1.1 + rand() * 0.55);
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.045 + rand() * 0.055, 10, 8), waxMat);
      drop.scale.set(1.2, 0.24, 1.1);
      drop.position.set(Math.cos(a) * rr, 0.01, Math.sin(a) * rr);
      group.add(drop);
    }
  }

  const wickBaseY = waxBaseY + waxH - (isVotive ? 0.04 : 0.09);
  const wickH = isVotive ? 0.11 : 0.19;
  const wickCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, wickBaseY, 0),
    new THREE.Vector3(0.012, wickBaseY + wickH * 0.65, 0.008),
    new THREE.Vector3(0.025, wickBaseY + wickH, 0.012)
  );
  const wick = new THREE.Mesh(
    new THREE.TubeGeometry(wickCurve, 8, isVotive ? 0.012 : 0.016, 6, false),
    new THREE.MeshStandardMaterial({ color: 0x16120f, roughness: 0.95 })
  );
  group.add(wick);
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(isVotive ? 0.016 : 0.022, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff6218 })
  );
  ember.position.set(0.025, wickBaseY + wickH, 0.012);
  group.add(ember);

  const flameH = isVotive ? 0.28 : 0.48;
  const flameR = isVotive ? 0.068 : 0.105;
  const fUniforms = {
    uTime: { value: 0 },
    uWind: { value: new THREE.Vector2(0, 0) },
    uSeed: { value: seed * 0.13 }
  };
  const fGeo = new THREE.ConeGeometry(flameR, flameH, 24, 24, false);
  fGeo.translate(0, flameH * 0.5, 0);
  const fMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: fUniforms,
    vertexShader: `
      uniform float uTime;
      uniform vec2 uWind;
      uniform float uSeed;
      varying float vH;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec3 p = position;
        float h = clamp(p.y / ${flameH.toFixed(4)}, 0.0, 1.0);
        vH = h;
        float bulge = sin(pow(h, 0.58) * 3.14159265) * 1.48;
        p.xz *= bulge;
        float wobX = sin(uTime * 6.8 + uSeed + h * 5.2) * 0.022 * h + sin(uTime * 15.1 + uSeed) * 0.008 * h;
        float wobZ = cos(uTime * 5.9 + uSeed + h * 4.4) * 0.018 * h;
        p.x += (uWind.x * 0.34 + wobX) * h * h;
        p.z += (uWind.y * 0.34 + wobZ) * h * h;
        p.y *= 1.0 + sin(uTime * 9.5 + uSeed) * 0.045 * h;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying float vH;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float fres = pow(max(0.0, abs(dot(normalize(vN), normalize(vV)))), 1.4);
        vec3 blueBase = vec3(0.16, 0.44, 1.0);
        vec3 goldCore = vec3(1.0, 0.96, 0.78);
        vec3 amberMid = vec3(1.0, 0.56, 0.14);
        vec3 tipRed   = vec3(0.88, 0.24, 0.04);

        vec3 col = mix(blueBase, goldCore, smoothstep(0.04, 0.32, vH));
        col = mix(col, amberMid, smoothstep(0.28, 0.72, vH));
        col = mix(col, tipRed, smoothstep(0.68, 1.0, vH));
        float hollow = mix(0.25, 1.0, smoothstep(0.0, 0.25, vH));
        float coreBoost = smoothstep(0.18, 0.48, fres) * smoothstep(0.08, 0.45, vH) * (1.0 - smoothstep(0.6, 0.95, vH));
        col += vec3(0.95, 0.88, 0.6) * coreBoost * 0.85;
        float alpha = smoothstep(0.0, 0.1, vH) * (1.0 - smoothstep(0.82, 1.0, vH)) * (0.45 + 0.55 * fres) * hollow;
        gl_FragColor = vec4(col * alpha * 1.45, alpha);
      }
    `
  });
  const flameMesh = new THREE.Mesh(fGeo, fMat);
  flameMesh.position.set(0.025, wickBaseY + wickH - 0.015, 0.012);
  group.add(flameMesh);

  const glow = createGlowSprite(0xffa44c, isVotive ? 0.95 : 1.75);
  glow.position.set(0.025, wickBaseY + wickH + flameH * 0.45, 0.012);
  group.add(glow);

  const light = new THREE.PointLight(0xff9f45, lightInt, lightDist, 1.8);
  light.position.set(0.025, wickBaseY + wickH + flameH * 0.55, 0.012);
  light.castShadow = !isVotive;
  if (!isVotive) {
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0012;
  }
  group.add(light);

  const smokePts = [];
  const smokeVel = [];
  const SM_N = 12;
  const smGeo = new THREE.BufferGeometry();
  const smPos = new Float32Array(SM_N * 3);
  for (let i = 0; i < SM_N; i++) {
    smPos[i * 3 + 1] = -10;
    smokePts.push({ life: 0, maxLife: 1.4, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  }
  smGeo.setAttribute("position", new THREE.BufferAttribute(smPos, 3));
  const smMat = new THREE.PointsMaterial({
    color: 0xbcb8b0, size: isVotive ? 0.14 : 0.22,
    transparent: true, opacity: 0.18, depthWrite: false
  });
  const smoke = new THREE.Points(smGeo, smMat);
  group.add(smoke);

  return {
    group, worldPos: new THREE.Vector3(pos[0], waxBaseY + waxH, pos[2]),
    fUniforms, light, baseInt: lightInt, glow, waxMat, poolMat,
    wind: new THREE.Vector2(0, 0), windVel: new THREE.Vector2(0, 0),
    smokePts, smPos, smGeo, smokeSpawnTimer: 0, isVotive,
    tipLocal: new THREE.Vector3(0.025, wickBaseY + wickH + flameH * 0.85, 0.012)
  };
}

const candleRight = buildCandle({
  pos: [3.62, 0, -1.32], waxR: 0.36, waxH: 1.45, cupR: 0.56, cupH: 0.16,
  isVotive: false, seed: 101, lightInt: 2.35, lightDist: 14
});
const candleLeft = buildCandle({
  pos: [-3.46, 0, 0.72], waxR: 0.26, waxH: 0.25, cupR: 0.30, cupH: 0.26,
  isVotive: true, seed: 202, lightInt: 1.15, lightDist: 8.5
});
const CANDLES = [candleRight, candleLeft];
