/* NHÀ 2.5D STUDIO v13.0 — THREE.JS r170 3D ENGINE & CAMERA DIRECTOR */
/* ==========================================================================
   PROCEDURAL ARCHITECTURAL TEXTURES (WOOD, STONE, GRASS, ROOF TILES)
   ========================================================================== */
const texCache = {};

function makeCanvasTexture(drawFn, size = 256, repeatX = 2, repeatY = 2) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  drawFn(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function initProceduralTextures() {
  if (typeof THREE === 'undefined' || texCache.ready) return;

  texCache.wood = makeCanvasTexture((g, s) => {
    g.fillStyle = '#c4a686';
    g.fillRect(0, 0, s, s);
    const planks = 8, pw = s / planks;
    for (let i = 0; i < planks; i++) {
      const shade = ((i * 37) % 14) - 7;
      g.fillStyle = `rgb(${194 + shade}, ${165 + shade}, ${134 + shade})`;
      g.fillRect(i * pw, 0, pw - 1.5, s);
      g.strokeStyle = 'rgba(78, 48, 22, 0.16)';
      g.lineWidth = 1;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(i * pw + (k + 0.5) * (pw / 4), 0);
        g.lineTo(i * pw + (k + 0.5) * (pw / 4), s);
        g.stroke();
      }
      const jy = ((i * 97) % (s - 30)) + 15;
      g.fillStyle = 'rgba(65, 38, 18, 0.42)';
      g.fillRect(i * pw, jy, pw, 2);
    }
  }, 256, 2, 2);

  texCache.stone = makeCanvasTexture((g, s) => {
    g.fillStyle = '#cbd5e1';
    g.fillRect(0, 0, s, s);
    const n = 4, cw = s / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const d = (((x * 13 + y * 29) % 14) - 7);
        g.fillStyle = `rgb(${214 + d}, ${210 + d}, ${202 + d})`;
        g.fillRect(x * cw + 2, y * cw + 2, cw - 4, cw - 4);
      }
    }
    g.strokeStyle = 'rgba(71, 85, 105, 0.35)';
    g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, s); g.stroke();
      g.beginPath(); g.moveTo(0, i * cw); g.lineTo(s, i * cw); g.stroke();
    }
  }, 256, 2, 2);

  texCache.tile = makeCanvasTexture((g, s) => {
    g.fillStyle = '#e7dfd3';
    g.fillRect(0, 0, s, s);
    const n = 4, cw = s / n;
    g.strokeStyle = 'rgba(120, 108, 92, 0.28)';
    g.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, s); g.stroke();
      g.beginPath(); g.moveTo(0, i * cw); g.lineTo(s, i * cw); g.stroke();
    }
  }, 256, 2, 2);

  texCache.wc = makeCanvasTexture((g, s) => {
    g.fillStyle = '#94a3b8';
    g.fillRect(0, 0, s, s);
    const n = 6, cw = s / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const d = ((x + y) % 2) * 10;
        g.fillStyle = `rgb(${168 + d}, ${178 + d}, ${188 + d})`;
        g.fillRect(x * cw + 1.5, y * cw + 1.5, cw - 3, cw - 3);
      }
    }
  }, 256, 2, 2);

  texCache.grass = makeCanvasTexture((g, s) => {
    g.fillStyle = '#5c7c58';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 700; i++) {
      const rx = ((i * 73) % s);
      const ry = ((i * 139) % s);
      g.fillStyle = i % 3 === 0 ? '#6d8f68' : (i % 3 === 1 ? '#4c6a49' : '#7ba075');
      g.fillRect(rx, ry, 3, 4);
    }
  }, 256, 3, 3);

  texCache.roof = makeCanvasTexture((g, s) => {
    g.fillStyle = '#334155';
    g.fillRect(0, 0, s, s);
    const rows = 10, rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const grad = g.createLinearGradient(0, y, 0, y + rh);
      grad.addColorStop(0, '#475569');
      grad.addColorStop(0.7, '#273449');
      grad.addColorStop(1, '#1e293b');
      g.fillStyle = grad;
      g.fillRect(0, y, s, rh);
      g.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      g.lineWidth = 2;
      for (let x = 0; x < s; x += 24) {
        g.beginPath(); g.moveTo(x + (r % 2) * 12, y); g.lineTo(x + (r % 2) * 12, y + rh); g.stroke();
      }
    }
  }, 256, 3, 3);

  // Procedural PBR Bump Maps for tactile wood planks & stone paving
  texCache.woodBump = makeCanvasTexture((g, s) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, s, s);
    const planks = 8, pw = s / planks;
    for (let i = 0; i < planks; i++) {
      g.fillStyle = '#202020';
      g.fillRect(i * pw, 0, 2, s);
      const jy = ((i * 97) % (s - 30)) + 15;
      g.fillRect(i * pw, jy, pw, 2);
    }
  }, 256, 2, 2);

  texCache.stoneBump = makeCanvasTexture((g, s) => {
    g.fillStyle = '#909090';
    g.fillRect(0, 0, s, s);
    const n = 4, cw = s / n;
    g.strokeStyle = '#252525';
    g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, s); g.stroke();
      g.beginPath(); g.moveTo(0, i * cw); g.lineTo(s, i * cw); g.stroke();
    }
  }, 256, 2, 2);

  texCache.ready = true;
}

/* ==========================================================================
   THREE.JS 2.5D ENGINE — TALLER CUTAWAY WALLS, OPEN DOORWAYS & CLEAN STAIRS
   ========================================================================== */
const FLOOR_H = 2.60;
const SLAB_H = 0.18;

const house3D = {
  renderer: null,
  scene: null,
  camera: null,
  canvas: null,
  root: null,
  landGroup: null,
  landTex: null,
  floorGroups: [],
  roofGroup: null,
  floorLights: [],
  windowMeshes: [],
  composer: null,
  saoPass: null,
  bloomPass: null,
  hemi: null,
  sun: null,
  coolRim: null,
  frontFill: null,
  bgTexCache: {},
  worldW: 8.8,
  worldD: 8.8,
  scaleM: 1.1
};

function initHouse3D() {
  if (typeof THREE === 'undefined') {
    state.threeReady = false;
    return false;
  }
  try {
    initProceduralTextures();
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const renderer = new THREE.WebGLRenderer({
      canvas: c,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true
    });
    renderer.setSize(W, H, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if ('toneMapping' in renderer && THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.14;
    }
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    const scene = new THREE.Scene();
    // Open-source Three.js PMREM Studio Environment for crisp PBR reflections on glass, water, tiles & metal!
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x1f2736);
      const topPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfff3d9, side: THREE.DoubleSide })
      );
      topPanel.position.set(0, 12, 0); topPanel.rotation.x = Math.PI / 2;
      envScene.add(topPanel);
      const warmPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 10),
        new THREE.MeshBasicMaterial({ color: 0xffd7a1, side: THREE.DoubleSide })
      );
      warmPanel.position.set(12, 5, 10); warmPanel.lookAt(0, 0, 0);
      envScene.add(warmPanel);
      const coolPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 10),
        new THREE.MeshBasicMaterial({ color: 0x9ec5f0, side: THREE.DoubleSide })
      );
      coolPanel.position.set(-12, 6, -10); coolPanel.lookAt(0, 0, 0);
      envScene.add(coolPanel);
      scene.environment = pmrem.fromScene(envScene, 0.04).texture;
      pmrem.dispose();
    } catch (e) {}
    const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 160);

    // Soft architectural diorama lighting (warm golden key + soft sky fill + cool rim)
    const hemi = new THREE.HemisphereLight(0xfff8eb, 0x1a2234, 0.88);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe8c2, 1.38);
    sun.position.set(13, 25, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 3.0;
    const d = 14;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 60;
    scene.add(sun);

    const coolRim = new THREE.DirectionalLight(0xa5c8f0, 0.52);
    coolRim.position.set(-15, 12, -13);
    scene.add(coolRim);

    const frontFill = new THREE.DirectionalLight(0xfff5e4, 0.30);
    frontFill.position.set(0, 8, 18);
    scene.add(frontFill);

    // Dynamic warm Spotlight tracking the active spoken room!
    const radarLight = new THREE.PointLight(0xffe7b8, 0, 12, 1.3);
    radarLight.position.set(0, 4, 0);
    scene.add(radarLight);
    house3D.radarLight = radarLight;
    house3D.hemi = hemi;
    house3D.sun = sun;
    house3D.coolRim = coolRim;
    house3D.frontFill = frontFill;

    house3D.canvas = c;
    house3D.renderer = renderer;
    house3D.scene = scene;
    house3D.camera = camera;
    house3D.root = new THREE.Group();
    scene.add(house3D.root);

    // v12.0 Post-Processing Composer (SAO + Subtle Warm UnrealBloom + OutputPass — runs ONLY during Export for smooth mobile preview!)
    try {
      const A = window.THREE_ADDONS || {};
      if (A.EffectComposer && A.RenderPass && A.UnrealBloomPass && A.OutputPass) {
        const composer = new A.EffectComposer(renderer);
        composer.setSize(W, H);
        composer.addPass(new A.RenderPass(scene, camera));
        if (A.SAOPass) {
          const sao = new A.SAOPass(scene, camera);
          sao.params.saoBias = 0.45;
          sao.params.saoIntensity = 0.028;
          sao.params.saoScale = 18;
          sao.params.saoKernelRadius = 32;
          sao.params.saoMinResolution = 0;
          sao.params.saoBlur = true;
          sao.params.saoBlurRadius = 5;
          sao.params.saoBlurStdDev = 3;
          sao.params.saoBlurDepthCutoff = 0.012;
          composer.addPass(sao);
          house3D.saoPass = sao;
        }
        const bloom = new A.UnrealBloomPass(new THREE.Vector2(W, H), 0.24, 0.42, 0.84);
        composer.addPass(bloom);
        house3D.bloomPass = bloom;
        composer.addPass(new A.OutputPass());
        house3D.composer = composer;
      }
    } catch (pe) {
      house3D.composer = null;
    }

    state.threeReady = true;
    return true;
  } catch (e) {
    state.threeReady = false;
    return false;
  }
}

const SHARED_EDGE_MAT = typeof THREE !== 'undefined'
  ? new THREE.LineBasicMaterial({ color: 0x332d26, transparent: true, opacity: 0.19 })
  : null;

function makeBox(w, h, d, color, opts = {}) {
  const bw = Math.max(0.03, w), bh = Math.max(0.02, h), bd = Math.max(0.03, d);
  let geo;
  if (opts.round && window.THREE_ADDONS && window.THREE_ADDONS.RoundedBoxGeometry) {
    const reqR = typeof opts.round === 'number' ? opts.round : 0.04;
    const rad = Math.max(0.004, Math.min(reqR, bw * 0.36, bh * 0.36, bd * 0.36));
    geo = new window.THREE_ADDONS.RoundedBoxGeometry(bw, bh, bd, 3, rad);
  } else {
    geo = new THREE.BoxGeometry(bw, bh, bd);
  }
  const matOpts = {
    color: opts.map ? 0xffffff : color,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.72,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.03,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    emissive: opts.emissive || 0x000000,
    emissiveIntensity: opts.emissiveIntensity || 0
  };
  if (opts.map) matOpts.map = opts.map;
  if (opts.bumpMap) { matOpts.bumpMap = opts.bumpMap; matOpts.bumpScale = opts.bumpScale !== undefined ? opts.bumpScale : 0.035; }
  if (opts.envMapIntensity !== undefined) matOpts.envMapIntensity = opts.envMapIntensity;
  if (opts.polyOffset) {
    matOpts.polygonOffset = true;
    matOpts.polygonOffsetFactor = opts.polyOffset;
    matOpts.polygonOffsetUnits = opts.polyOffset;
  }
  const mat = new THREE.MeshStandardMaterial(matOpts);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = opts.castShadow !== false;
  m.receiveShadow = opts.receiveShadow !== false;
  // Crisp SketchUp-style architectural edge lines on walls, slabs, and major furniture
  if (opts.edges && typeof THREE !== 'undefined') {
    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = opts.edgeMat || SHARED_EDGE_MAT || new THREE.LineBasicMaterial({ color: 0x2a2520, transparent: true, opacity: 0.26 });
    const lines = new THREE.LineSegments(edgeGeo, edgeMat);
    lines.renderOrder = 2;
    m.add(lines);
  }
  return m;
}

// Anti-flicker SketchUp architectural wall with crisp doorway gap + muted warm wood jambs
// Architectural Exterior Perimeter Wall with Dark-Aluminum Framed Glass Window + Baseboard!
function addExteriorWallWithWindow(parent, x, z, len, thick, height, isHoriz, wallColor, trimColor, addWin = true, polyLayer = 0) {
  const pOff = 1 + polyLayer;
  const w = isHoriz ? len : thick;
  const d = isHoriz ? thick : len;
  // Baseboard (len chân tường) for crisp architectural grounding
  const base = makeBox(w + 0.015, 0.12, d + 0.015, trimColor || 0x475569, { roughness: 0.72, polyOffset: -1 });
  base.position.set(x, SLAB_H + 0.06, z);
  parent.add(base);

  if (!addWin || len < 1.35 || height < 1.35) {
    const m = makeBox(w, height, d, wallColor, { roughness: 0.56, edges: true, polyOffset: pOff });
    m.position.set(x, SLAB_H + height / 2, z);
    parent.add(m);
    if (trimColor) {
      const cap = makeBox(w + 0.02, 0.048, d + 0.02, trimColor, { polyOffset: -1 });
      cap.position.set(x, SLAB_H + height + 0.024, z);
      parent.add(cap);
    }
    return;
  }

  // Split wall around a sleek framed glass window
  const winW = clamp(len * 0.44, 0.65, 1.55);
  const sillH = height * 0.36;
  const winH = height * 0.46;
  const headH = Math.max(0.14, height - sillH - winH);
  const sideLen = Math.max(0.18, (len - winW) / 2);

  // Left & Right solid pillars
  [-1, 1].forEach(side => {
    const off = side * (winW / 2 + sideLen / 2);
    const sx = isHoriz ? x + off : x;
    const sz = isHoriz ? z : z + off;
    const sw = isHoriz ? sideLen : thick;
    const sd = isHoriz ? thick : sideLen;
    const seg = makeBox(sw, height, sd, wallColor, { roughness: 0.56, edges: true, polyOffset: pOff });
    seg.position.set(sx, SLAB_H + height / 2, sz);
    parent.add(seg);
  });

  // Bottom sill & top header
  const cw = isHoriz ? winW : thick;
  const cd = isHoriz ? thick : winW;
  const sill = makeBox(cw, sillH, cd, wallColor, { roughness: 0.56, edges: true, polyOffset: pOff });
  sill.position.set(x, SLAB_H + sillH / 2, z);
  parent.add(sill);
  const head = makeBox(cw, headH, cd, wallColor, { roughness: 0.56, edges: true, polyOffset: pOff });
  head.position.set(x, SLAB_H + sillH + winH + headH / 2, z);
  parent.add(head);

  // Dark aluminum frame + reflective glass pane
  const gw = isHoriz ? winW - 0.06 : 0.035;
  const gd = isHoriz ? 0.035 : winW - 0.06;
  const glass = makeBox(gw, winH - 0.06, gd, 0x93c5fd, {
    roughness: 0.06, metalness: 0.55, transparent: true, opacity: 0.42, envMapIntensity: 1.5, castShadow: false
  });
  glass.position.set(x, SLAB_H + sillH + winH / 2, z);
  glass.userData.isWindowGlass = true;
  house3D.windowMeshes.push(glass);
  parent.add(glass);

  const mullion = makeBox(isHoriz ? 0.04 : thick + 0.02, winH, isHoriz ? thick + 0.02 : 0.04, 0x1e293b, { roughness: 0.35, metalness: 0.5 });
  mullion.position.set(x, SLAB_H + sillH + winH / 2, z);
  parent.add(mullion);
  const sillBar = makeBox(isHoriz ? winW + 0.04 : thick + 0.04, 0.045, isHoriz ? thick + 0.04 : winW + 0.04, 0x1e293b, { roughness: 0.35, metalness: 0.4 });
  sillBar.position.set(x, SLAB_H + sillH + 0.02, z);
  parent.add(sillBar);

  if (trimColor) {
    const cap = makeBox(w + 0.02, 0.048, d + 0.02, trimColor, { polyOffset: -1 });
    cap.position.set(x, SLAB_H + height + 0.024, z);
    parent.add(cap);
  }
}

function addWallWithDoorway(parent, x, z, len, thick, height, isHoriz, wallColor, trimColor, hasDoor = true, polyLayer = 0) {
  const doorW = Math.min(len * 0.38, 0.88);
  const pOff = 1 + polyLayer;
  if (!hasDoor || len < 1.25) {
    const w = isHoriz ? len : thick;
    const d = isHoriz ? thick : len;
    const m = makeBox(w, height, d, wallColor, { roughness: 0.58, edges: true, polyOffset: pOff });
    m.position.set(x, SLAB_H + height / 2, z);
    parent.add(m);
    if (trimColor) {
      const cap = makeBox(w + 0.018, 0.045, d + 0.018, trimColor, { polyOffset: -1 });
      cap.position.set(x, SLAB_H + height + 0.024, z);
      parent.add(cap);
    }
    return;
  }

  const segLen = Math.max(0.16, (len - doorW) / 2 - 0.04);
  [-1, 1].forEach(side => {
    const offset = side * (doorW / 2 + 0.04 + segLen / 2);
    const sx = isHoriz ? x + offset : x;
    const sz = isHoriz ? z : z + offset;
    const sw = isHoriz ? segLen : thick;
    const sd = isHoriz ? thick : segLen;
    const seg = makeBox(sw, height, sd, wallColor, { roughness: 0.58, edges: true, polyOffset: pOff });
    seg.position.set(sx, SLAB_H + height / 2, sz);
    parent.add(seg);
    if (trimColor) {
      const cap = makeBox(sw + 0.018, 0.045, sd + 0.018, trimColor, { polyOffset: -1 });
      cap.position.set(sx, SLAB_H + height + 0.024, sz);
      parent.add(cap);
    }
    // Separate non-overlapping warm oak doorway jamb (never shares faces with wall!)
    const jOff = side * (doorW / 2 + 0.018);
    const jx = isHoriz ? x + jOff : x;
    const jz = isHoriz ? z : z + jOff;
    const jamb = makeBox(isHoriz ? 0.036 : thick + 0.04, height + 0.01, isHoriz ? thick + 0.04 : 0.036, 0x7c624c, { roughness: 0.55, polyOffset: -2 });
    jamb.position.set(jx, SLAB_H + height / 2, jz);
    parent.add(jamb);
  });
}

function makeCyl(rTop, rBot, h, color, opts = {}) {
  const geo = new THREE.CylinderGeometry(Math.max(0.015, rTop), Math.max(0.015, rBot), Math.max(0.015, h), opts.seg || 16);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.55,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.08,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    emissive: opts.emissive || 0x000000,
    emissiveIntensity: opts.emissiveIntensity || 0
  });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = opts.castShadow !== false;
  m.receiveShadow = opts.receiveShadow !== false;
  return m;
}

function addLushTree(parent, x, y, z, sc = 1) {
  const g = new THREE.Group();
  const trunk = makeCyl(0.05 * sc, 0.08 * sc, 0.62 * sc, 0x6b5340, { roughness: 0.9 });
  trunk.position.y = 0.31 * sc;
  g.add(trunk);
  const cols = [0x4a6b48, 0x5c7f57, 0x3d5a3c, 0x6e9166];
  const offsets = [[0, 0.84, 0, 0.38], [-0.20, 0.68, 0.14, 0.26], [0.20, 0.72, -0.14, 0.27], [0.06, 0.94, 0.12, 0.22]];
  offsets.forEach(([ox, oy, oz, r], i) => {
    const cr = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * sc, 1),
      new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.82 })
    );
    cr.position.set(ox * sc, oy * sc, oz * sc);
    cr.scale.set(1.08, 0.86, 1.05);
    cr.castShadow = true;
    g.add(cr);
  });
  g.position.set(x, y, z);
  parent.add(g);
}

function addPottedPlant(parent, x, y, z, sc = 1) {
  const g = new THREE.Group();
  const pot = makeCyl(0.13 * sc, 0.10 * sc, 0.24 * sc, 0xe7e2d9, { roughness: 0.5 });
  pot.position.y = 0.12 * sc;
  g.add(pot);
  const soil = makeCyl(0.115 * sc, 0.115 * sc, 0.03 * sc, 0x42352c, { castShadow: false });
  soil.position.y = 0.24 * sc;
  g.add(soil);
  [[0, 0.36, 0, 0.17, 0x4d704a], [0.08, 0.30, 0.06, 0.12, 0x648a5f], [-0.08, 0.31, -0.05, 0.12, 0x3e5c3c]].forEach(([ox, oy, oz, r, col]) => {
    const leaf = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * sc, 1),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 })
    );
    leaf.position.set(ox * sc, oy * sc, oz * sc);
    leaf.castShadow = true;
    g.add(leaf);
  });
  g.position.set(x, y, z);
  parent.add(g);
}

function addWarmLamp(parent, x, y, z, h = 0.38) {
  const base = makeCyl(0.05, 0.075, h * 0.56, 0x7c624c, { metalness: 0.25, roughness: 0.4 });
  base.position.set(x, y + h * 0.28, z);
  parent.add(base);
  const shade = makeCyl(0.09, 0.13, h * 0.44, 0xfff5d6, { emissive: 0xffc864, emissiveIntensity: 0.95, castShadow: false });
  shade.position.set(x, y + h * 0.78, z);
  parent.add(shade);
}

/* ==========================================================================
   DETAILED ROOM BUILDERS (NO STRAY TREES INSIDE STAIRS OR BEDROOMS!)
   ========================================================================== */
function populateDetailedRoom(parent, key, cx, cz, rw, rd, roomCtx = {}) {
  const y0 = SLAB_H;
  const s = Math.min(rw, rd);
  const isNarrowTownhouse = state.landWidth <= 6.5;

  const addKoiPond = (px, pz, pondW, pondD) => {
    const pg = new THREE.Group();
    const border = makeBox(pondW + 0.18, 0.12, pondD + 0.18, 0x57534e, { roughness: 0.85, edges: true });
    border.position.set(0, 0.06, 0);
    pg.add(border);
    const water = makeBox(pondW, 0.09, pondD, 0x2b8ca8, { roughness: 0.08, metalness: 0.42, transparent: true, opacity: 0.84, castShadow: false });
    water.position.set(0, 0.09, 0);
    water.userData.isWater = true;
    pg.add(water);
    // 3 glowing orange/white Koi fish that gently swim!
    for (let k = 0; k < 3; k++) {
      const fish = makeBox(0.05, 0.025, 0.14, k === 1 ? 0xfef3c7 : 0xf97316, { emissive: k === 1 ? 0xf59e0b : 0xea580c, emissiveIntensity: 0.45, castShadow: false });
      fish.position.set((k - 1) * pondW * 0.24, 0.138, (k % 2 === 0 ? -1 : 1) * pondD * 0.16);
      fish.userData.isKoi = true;
      fish.userData.koiPhase = k * 2.1;
      fish.userData.baseX = fish.position.x;
      fish.userData.baseZ = fish.position.z;
      pg.add(fish);
    }
    // Natural stepping stones
    const stones = Math.min(3, Math.max(2, Math.floor(pondW / 0.45)));
    for (let i = 0; i < stones; i++) {
      const st = makeCyl(0.17, 0.19, 0.05, 0xd6d3d1, { roughness: 0.8, seg: 10 });
      st.position.set(-pondW * 0.25 + i * (pondW * 0.25), 0.125, pondD * 0.24 - (i % 2) * 0.08);
      pg.add(st);
    }
    pg.position.set(px, y0, pz);
    parent.add(pg);
  };

  const addModernCar = (px, pz, cw, cd) => {
    const cg = new THREE.Group();
    const sm = house3D.scaleM || 1.0;
    // Khóa theo kích thước ô tô thực tế (~4.3m x 1.8m) thay vì phình theo % ô đỗ xe
    const carLen = Math.min(cd * 0.84, 4.30 * sm);
    const carW = Math.min(cw * 0.66, 1.82 * sm);
    const sc = carW / 1.15;

    const carShadow = makeBox(carW * 1.05, 0.012, carLen * 1.02, 0x0f172a, { transparent: true, opacity: 0.38, castShadow: false, receiveShadow: false });
    carShadow.position.set(0, 0.01, 0);
    cg.add(carShadow);

    const skirt = makeBox(carW * 0.96, 0.07 * sc, carLen * 0.94, 0x1e293b, { roughness: 0.72 });
    skirt.position.set(0, 0.13 * sc, 0);
    cg.add(skirt);

    const body = makeBox(carW, 0.22 * sc, carLen * 0.96, 0xe2e8f0, { roughness: 0.26, metalness: 0.55, envMapIntensity: 1.25, round: 0.06 * sc });
    body.position.set(0, 0.25 * sc, 0);
    cg.add(body);

    const hood = makeBox(carW * 0.94, 0.055 * sc, carLen * 0.30, 0xf1f5f9, { roughness: 0.24, metalness: 0.58, envMapIntensity: 1.25, round: 0.02 * sc });
    hood.position.set(0, 0.36 * sc, carLen * 0.30);
    hood.rotation.x = 0.08;
    cg.add(hood);

    const grille = makeBox(carW * 0.64, 0.12 * sc, 0.04, 0x111827, { roughness: 0.4, metalness: 0.45 });
    grille.position.set(0, 0.23 * sc, carLen * 0.48);
    cg.add(grille);

    const cabin = makeBox(carW * 0.84, 0.22 * sc, carLen * 0.44, 0x0f172a, { roughness: 0.10, metalness: 0.82, envMapIntensity: 1.6, round: 0.045 * sc });
    cabin.position.set(0, 0.45 * sc, -carLen * 0.08);
    cg.add(cabin);

    const windshield = makeBox(carW * 0.82, 0.22 * sc, 0.045, 0x1e293b, { roughness: 0.08, metalness: 0.86, envMapIntensity: 1.6 });
    windshield.position.set(0, 0.43 * sc, carLen * 0.15);
    windshield.rotation.x = -0.58;
    cg.add(windshield);

    const rearGlass = makeBox(carW * 0.82, 0.20 * sc, 0.045, 0x1e293b, { roughness: 0.08, metalness: 0.86, envMapIntensity: 1.6 });
    rearGlass.position.set(0, 0.43 * sc, -carLen * 0.32);
    rearGlass.rotation.x = 0.42;
    cg.add(rearGlass);

    const roofCap = makeBox(carW * 0.80, 0.04 * sc, carLen * 0.42, 0xf8fafc, { roughness: 0.22, metalness: 0.55, envMapIntensity: 1.25, round: 0.02 * sc });
    roofCap.position.set(0, 0.56 * sc, -carLen * 0.09);
    cg.add(roofCap);

    [-1, 1].forEach(side => {
      const mir = makeBox(0.09 * sc, 0.05 * sc, 0.065 * sc, 0xe2e8f0, { roughness: 0.26, metalness: 0.5 });
      mir.position.set(side * (carW * 0.52), 0.38 * sc, carLen * 0.12);
      cg.add(mir);
    });

    const wx = carW * 0.48, wz = carLen * 0.30;
    [[-wx, -wz], [wx, -wz], [-wx, wz], [wx, wz]].forEach(([x, z]) => {
      const tire = makeCyl(0.14 * sc, 0.14 * sc, 0.10 * sc, 0x111827, { roughness: 0.88, seg: 16 });
      tire.rotation.z = Math.PI / 2;
      tire.position.set(x, 0.14 * sc, z);
      cg.add(tire);
      const rim = makeCyl(0.08 * sc, 0.08 * sc, 0.11 * sc, 0xcbd5e1, { roughness: 0.30, metalness: 0.82, seg: 12 });
      rim.rotation.z = Math.PI / 2;
      rim.position.set(x, 0.14 * sc, z);
      cg.add(rim);
    });

    [-carW * 0.34, carW * 0.34].forEach(hx => {
      const hl = makeBox(0.14 * sc, 0.048 * sc, 0.035, 0xfef9c3, { emissive: 0xfef08a, emissiveIntensity: 0.8, castShadow: false });
      hl.position.set(hx, 0.27 * sc, carLen * 0.48 + 0.004);
      cg.add(hl);
    });
    const tailBar = makeBox(carW * 0.78, 0.04 * sc, 0.035, 0xef4444, { emissive: 0xdc2626, emissiveIntensity: 0.7, castShadow: false });
    tailBar.position.set(0, 0.28 * sc, -carLen * 0.48 - 0.004);
    cg.add(tailBar);

    cg.position.set(px, y0, pz);
    parent.add(cg);
  };

  const addMotorbike = (px, pz, rotY = 0, bodyColor = 0x334155) => {
    const mg = new THREE.Group();
    const sm = house3D.scaleM || 1.0;
    const sc = clamp(sm * 0.85, 0.48, 0.82);

    const sh = makeBox(0.32 * sc, 0.01, 1.38 * sc, 0x0f172a, { transparent: true, opacity: 0.34, castShadow: false, receiveShadow: false });
    sh.position.set(0, 0.01, 0);
    mg.add(sh);

    // 2 wheels
    [-0.46 * sc, 0.46 * sc].forEach(wz => {
      const t = makeCyl(0.19 * sc, 0.19 * sc, 0.08 * sc, 0x111827, { roughness: 0.9, seg: 14 });
      t.rotation.z = Math.PI / 2;
      t.position.set(0, 0.19 * sc, wz);
      mg.add(t);
      const r = makeCyl(0.11 * sc, 0.11 * sc, 0.088 * sc, 0xcbd5e1, { roughness: 0.35, metalness: 0.75, seg: 10 });
      r.rotation.z = Math.PI / 2;
      r.position.set(0, 0.19 * sc, wz);
      mg.add(r);
    });

    // Body + floorboard + seat
    const body = makeBox(0.26 * sc, 0.28 * sc, 0.92 * sc, bodyColor, { roughness: 0.36, metalness: 0.35, round: 0.04 * sc });
    body.position.set(0, 0.38 * sc, -0.05 * sc);
    mg.add(body);
    const seat = makeBox(0.24 * sc, 0.10 * sc, 0.56 * sc, 0x1e1e24, { roughness: 0.78, round: 0.03 * sc });
    seat.position.set(0, 0.54 * sc, -0.14 * sc);
    mg.add(seat);

    // Front shield + steering column + handlebar
    const shield = makeBox(0.28 * sc, 0.46 * sc, 0.16 * sc, bodyColor, { roughness: 0.36, metalness: 0.35, round: 0.03 * sc });
    shield.position.set(0, 0.46 * sc, 0.34 * sc);
    shield.rotation.x = -0.22;
    mg.add(shield);
    const bar = makeBox(0.56 * sc, 0.045 * sc, 0.05 * sc, 0x1e293b, { roughness: 0.45, metalness: 0.6 });
    bar.position.set(0, 0.74 * sc, 0.30 * sc);
    mg.add(bar);
    // Headlight
    const hl = makeBox(0.11 * sc, 0.08 * sc, 0.04 * sc, 0xfef9c3, { emissive: 0xfef08a, emissiveIntensity: 0.75, castShadow: false });
    hl.position.set(0, 0.62 * sc, 0.41 * sc);
    mg.add(hl);

    mg.rotation.y = rotY;
    mg.position.set(px, y0, pz);
    parent.add(mg);
  };

  if (key === 'backyard') {
    const paved = makeBox(rw * 0.96, 0.04, rd * 0.96, 0xd6d3d1, { map: texCache.stone, bumpMap: texCache.stoneBump, castShadow: false, polyOffset: -2 });
    paved.position.set(cx, y0 + 0.02, cz);
    parent.add(paved);
    // Low boundary fence wall at rear (-Z) + neat skylight planter strip
    const rearWall = makeBox(rw * 0.94, 0.85, 0.09, 0xe7e5e4, { roughness: 0.72, edges: true });
    rearWall.position.set(cx, y0 + 0.425, cz - rd * 0.44);
    parent.add(rearWall);
    addPottedPlant(parent, cx - rw * 0.34, y0 + 0.04, cz - rd * 0.24, 0.72);
    addPottedPlant(parent, cx + rw * 0.34, y0 + 0.04, cz - rd * 0.24, 0.68);
    return;
  }

  if (key === 'koi_pond') {
    const paved = makeBox(rw * 0.96, 0.04, rd * 0.96, 0xd6d3d1, { map: texCache.stone, castShadow: false, polyOffset: -2 });
    paved.position.set(cx, y0 + 0.02, cz);
    parent.add(paved);
    addKoiPond(cx, cz, Math.max(0.7, rw * 0.72), Math.max(0.6, rd * 0.68));
    addLushTree(parent, cx + rw * 0.38, y0, cz - rd * 0.34, 0.62);
    addPottedPlant(parent, cx - rw * 0.38, y0, cz + rd * 0.34, 0.72);
    return;
  }

  if (key === 'parking') {
    const paved = makeBox(rw * 0.96, 0.04, rd * 0.96, 0xcbd5e1, { map: texCache.stone, bumpMap: texCache.stoneBump, bumpScale: 0.03, roughness: 0.84, castShadow: false, polyOffset: -2 });
    paved.position.set(cx, y0 + 0.02, cz);
    parent.add(paved);
    const bay = makeBox(rw * 0.84, 0.045, rd * 0.84, 0x94a3b8, { roughness: 0.92, castShadow: false, polyOffset: -3 });
    bay.position.set(cx, y0 + 0.024, cz);
    parent.add(bay);
    const mode = state.parkingMode || 'car_bikes';
    if (mode === 'car') {
      addModernCar(cx, cz, rw, rd);
    } else if (mode === 'car_bikes') {
      addModernCar(cx - rw * 0.14, cz, rw * 0.82, rd);
      addMotorbike(cx + rw * 0.28, cz - rd * 0.16, 0.08, 0xb91c1c);
      addMotorbike(cx + rw * 0.28, cz + rd * 0.18, -0.06, 0x1e3a5f);
    } else if (mode === 'bikes') {
      addMotorbike(cx - rw * 0.24, cz, 0.05, 0xb91c1c);
      addMotorbike(cx, cz - rd * 0.04, -0.04, 0x334155);
      addMotorbike(cx + rw * 0.24, cz + rd * 0.02, 0.06, 0x1e3a5f);
    }
    addPottedPlant(parent, cx - rw * 0.40, y0, cz + rd * 0.38, 0.68);
    return;
  }

  if (key === 'garden') {
    // CLEAN OPEN COURTYARD (NO 3D CARS — clean stone paving + optional Koi pond & natural greenery!)
    const gardenCount = roomCtx.gardenCount || 1;
    const gardenIdx = roomCtx.gardenIdx || 0;
    if (gardenCount >= 2) {
      const isLeftSide = cx <= 0 || gardenIdx === 0;
      if (isLeftSide) {
        // Clean open stone courtyard space (empty parking pad, zero clutter)
        const paved = makeBox(rw * 0.92, 0.04, rd * 0.92, 0xd6d3d1, { map: texCache.stone, castShadow: false, polyOffset: -2 });
        paved.position.set(cx, y0 + 0.02, cz);
        parent.add(paved);
        addPottedPlant(parent, cx - rw * 0.38, y0 + 0.04, cz - rd * 0.34, 0.75);
      } else {
        addKoiPond(cx, cz - rd * 0.05, clamp(rw * 0.66, 0.80, 1.75), clamp(rd * 0.56, 0.70, 1.55));
        addLushTree(parent, cx + rw * 0.34, y0, cz - rd * 0.26, clamp(s * 0.32, 0.45, 0.76));
      }
    } else if (rd > 1.15 && rw > 1.8) {
      // Single front yard: clean open stone court on left + tranquil Koi pond on right
      const paved = makeBox(rw * 0.48, 0.04, rd * 0.88, 0xd6d3d1, { map: texCache.stone, castShadow: false, polyOffset: -2 });
      paved.position.set(cx - rw * 0.22, y0 + 0.02, cz);
      parent.add(paved);
      addKoiPond(cx + rw * 0.24, cz - rd * 0.04, clamp(rw * 0.30, 0.80, 1.65), clamp(rd * 0.50, 0.72, 1.50));
      addLushTree(parent, cx + rw * 0.42, y0, cz - rd * 0.28, clamp(s * 0.30, 0.45, 0.76));
    } else {
      const paved = makeBox(rw * 0.90, 0.04, rd * 0.86, 0xd6d3d1, { map: texCache.stone, castShadow: false, polyOffset: -2 });
      paved.position.set(cx, y0 + 0.02, cz);
      parent.add(paved);
      addLushTree(parent, cx - rw * 0.40, y0, cz, clamp(s * 0.34, 0.44, 0.74));
      addLushTree(parent, cx + rw * 0.40, y0, cz, clamp(s * 0.32, 0.42, 0.72));
    }
  } else if (key === 'lobby') {
    const stepW = Math.min(rw * 0.80, 2.3);
    for (let i = 0; i < 3; i++) {
      const step = makeBox(stepW + (2 - i) * 0.18, 0.09, 0.24, i % 2 === 0 ? 0xe7e5e4 : 0xd6d3d1, { edges: true });
      step.position.set(cx, y0 + 0.045 + i * 0.085, cz + rd * 0.34 - i * 0.20);
      parent.add(step);
      // Warm LED strip under step lip
      const led = makeBox(stepW + (2 - i) * 0.14, 0.015, 0.02, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.9, castShadow: false });
      led.position.set(cx, y0 + 0.08 + i * 0.085, cz + rd * 0.34 - i * 0.20 + 0.125);
      parent.add(led);
    }
    const deck = makeBox(rw * 0.88, 0.24, rd * 0.56, 0xd6d3d1, { map: texCache.stone });
    deck.position.set(cx, y0 + 0.12, cz - rd * 0.12);
    parent.add(deck);
    const colH = 1.72;
    [-1, 1].forEach(side => {
      const colX = cx + side * (rw * 0.34), colZ = cz + rd * 0.10;
      const shaft = makeBox(0.18, colH, 0.18, 0xf5f2eb, { edges: true });
      shaft.position.set(colX, y0 + 0.24 + colH / 2, colZ);
      parent.add(shaft);
      const sconce = makeBox(0.08, 0.16, 0.08, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 1.0 });
      sconce.position.set(colX, y0 + 1.22, colZ + 0.10);
      parent.add(sconce);
      addPottedPlant(parent, colX + side * 0.18, y0 + 0.24, colZ + 0.16, 0.78);
    });
    const canopy = makeBox(rw * 0.86, 0.14, rd * 0.52, 0x334155, { edges: true });
    canopy.position.set(cx, y0 + 0.24 + colH + 0.07, cz - rd * 0.05);
    parent.add(canopy);
    const doorW = Math.min(rw * 0.52, 1.35);
    const frame = makeBox(doorW, 1.48, 0.09, 0x7c5a40, { edges: true });
    frame.position.set(cx, y0 + 0.24 + 0.74, cz - rd * 0.40);
    parent.add(frame);
  } else if (key === 'stairs') {
    const numSteps = 7;
    const flW = Math.min(rw * 0.36, 0.78);
    const stepD = (rd * 0.68) / numSteps;
    const maxStepH = (FLOOR_H - SLAB_H) * 0.56;
    const stepH = maxStepH / numSteps;

    for (let i = 0; i < numSteps; i++) {
      const ty = y0 + stepH * (i + 1) * 0.52;
      const tread = makeBox(flW, 0.052, stepD * 0.82, 0xd4b28c, { roughness: 0.45, edges: true });
      tread.position.set(cx - rw * 0.20, ty, cz + rd * 0.32 - i * stepD);
      parent.add(tread);
    }
    const landY = y0 + maxStepH * 0.54;
    const land = makeBox(rw * 0.78, 0.07, rd * 0.18, 0xd4b28c, { edges: true });
    land.position.set(cx, landY, cz - rd * 0.32);
    parent.add(land);
    for (let i = 0; i < numSteps; i++) {
      const ty = landY + stepH * (i + 1) * 0.44;
      const tread = makeBox(flW, 0.052, stepD * 0.82, 0xc8a37a, { roughness: 0.45, edges: true });
      tread.position.set(cx + rw * 0.20, ty, cz - rd * 0.22 + i * stepD);
      parent.add(tread);
    }
    const rail = makeBox(0.032, maxStepH * 0.72, rd * 0.64, 0xa3bec9, { transparent: true, opacity: 0.22, roughness: 0.08, castShadow: false });
    rail.position.set(cx, y0 + maxStepH * 0.46, cz + rd * 0.02);
    parent.add(rail);
    const topBar = makeBox(0.048, 0.038, rd * 0.64, 0x5c4938, { roughness: 0.4 });
    topBar.position.set(cx, y0 + maxStepH * 0.82, cz + rd * 0.02);
    parent.add(topBar);
    // Small indoor skylight greenery tucked neatly under stairs
    addPottedPlant(parent, cx, y0, cz + rd * 0.24, 0.65);
  } else if (key === 'living') {
    // Soft woven rug
    const rug = makeBox(rw * 0.66, 0.025, rd * 0.64, 0xd6cfc5, { roughness: 0.92, castShadow: false, polyOffset: -2 });
    rug.position.set(cx, y0 + 0.015, cz);
    parent.add(rug);

    // Luxury multi-cushion L-shaped beige sofa + throw pillows
    const sofaD = Math.min(rd * 0.60, 2.05);
    const sofaW = Math.min(rw * 0.28, 0.72);
    const sx = cx - rw * 0.22;
    const baseSofa = makeBox(sofaW, 0.16, sofaD, 0xa8927c, { roughness: 0.75, round: 0.035 });
    baseSofa.position.set(sx, y0 + 0.10, cz);
    parent.add(baseSofa);
    // 3 individual plush seat cushions
    for (let c = -1; c <= 1; c++) {
      const cush = makeBox(sofaW * 0.90, 0.15, sofaD * 0.30, 0xcab8a4, { roughness: 0.85, round: 0.045 });
      cush.position.set(sx + 0.03, y0 + 0.24, cz + c * (sofaD * 0.32));
      parent.add(cush);
      // Angled throw pillow
      const pil = makeBox(0.09, 0.22, 0.24, c === 0 ? 0x8f745a : 0xe7dfd5, { roughness: 0.85, round: 0.035 });
      pil.position.set(sx - sofaW * 0.22, y0 + 0.40, cz + c * (sofaD * 0.30));
      pil.rotation.z = -0.22;
      parent.add(pil);
    }
    const back = makeBox(0.18, 0.56, sofaD, 0xb8a38d, { roughness: 0.8, round: 0.05 });
    back.position.set(sx - sofaW * 0.42, y0 + 0.31, cz);
    parent.add(back);
    const chaise = makeBox(sofaW * 1.32, 0.28, sofaW * 0.82, 0xcab8a4, { roughness: 0.85, round: 0.05 });
    chaise.position.set(cx - rw * 0.10, y0 + 0.16, cz + sofaD * 0.35);
    parent.add(chaise);

    // Round wooden coffee table with tea tray
    const tblR = clamp(Math.min(rw, rd) * 0.15, 0.24, 0.44);
    const tblTop = makeCyl(tblR, tblR, 0.05, 0xd4b28c, { roughness: 0.42 });
    tblTop.position.set(cx + rw * 0.04, y0 + 0.25, cz - rd * 0.02);
    parent.add(tblTop);
    const tblBase = makeCyl(tblR * 0.45, tblR * 0.55, 0.22, 0x6b5340, { roughness: 0.6 });
    tblBase.position.set(cx + rw * 0.04, y0 + 0.12, cz - rd * 0.02);
    parent.add(tblBase);

    // Floating TV Console + Slatted Oak Feature Wall (Lam gỗ) + Warm LED Backlight!
    const tvX = cx + rw * 0.35;
    const tvCab = makeBox(Math.min(0.28, rw * 0.14), 0.26, sofaD * 0.78, 0x9c7b5c, { round: 0.025 });
    tvCab.position.set(tvX, y0 + 0.22, cz);
    parent.add(tvCab);
    const tvLed = makeBox(0.04, 0.03, sofaD * 0.74, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.95, castShadow: false });
    tvLed.position.set(tvX - 0.06, y0 + 0.08, cz);
    parent.add(tvLed);
    // Vertical wood slats behind TV
    for (let sl = -3; sl <= 3; sl++) {
      const slat = makeBox(0.04, 1.15, 0.05, 0x8c6849);
      slat.position.set(tvX + 0.10, y0 + 0.78, cz + sl * (sofaD * 0.11));
      parent.add(slat);
    }
    const tvScr = makeBox(0.04, 0.62, sofaD * 0.56, 0x0f172a, { roughness: 0.08, metalness: 0.55 });
    tvScr.position.set(tvX + 0.05, y0 + 0.78, cz);
    parent.add(tvScr);

    addWarmLamp(parent, sx - 0.04, y0, cz - sofaD * 0.48, 0.84);
    addPottedPlant(parent, tvX - 0.05, y0, cz + sofaD * 0.44, 0.72);
  } else if (key === 'kitchen') {
    const cD = Math.min(0.48, rd * 0.26);
    const cW = rw * 0.80;
    const counter = makeBox(cW, 0.62, cD, 0xf5f2eb, { roughness: 0.4, edges: true });
    counter.position.set(cx, y0 + 0.31, cz - rd * 0.34);
    parent.add(counter);
    const topStone = makeBox(cW + 0.02, 0.05, cD + 0.04, 0x475569, { roughness: 0.22 });
    topStone.position.set(cx, y0 + 0.64, cz - rd * 0.34);
    parent.add(topStone);
    // Black glass induction cooktop + sink
    const stove = makeBox(Math.min(0.46, cW * 0.28), 0.02, cD * 0.62, 0x0f172a, { roughness: 0.08, metalness: 0.6 });
    stove.position.set(cx - cW * 0.18, y0 + 0.675, cz - rd * 0.34);
    parent.add(stove);
    const sink = makeBox(Math.min(0.42, cW * 0.24), 0.02, cD * 0.58, 0xcbd5e1, { roughness: 0.25, metalness: 0.5 });
    sink.position.set(cx + cW * 0.20, y0 + 0.675, cz - rd * 0.34);
    parent.add(sink);
    // Warm under-cabinet LED strip
    const kLed = makeBox(cW * 0.88, 0.025, 0.04, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.9, castShadow: false });
    kLed.position.set(cx, y0 + 1.05, cz - rd * 0.34 - cD * 0.32);
    parent.add(kLed);

    // Sleek light oak dining table + 4 slim legs + centerpiece vase + chairs with backrests
    const dtW = Math.min(rw * 0.54, 1.56), dtD = Math.min(rd * 0.34, 0.90);
    const dtx = cx, dtz = cz + rd * 0.16;
    const topTbl = makeBox(dtW, 0.055, dtD, 0xd4b28c, { roughness: 0.42, round: 0.02 });
    topTbl.position.set(dtx, y0 + 0.54, dtz);
    parent.add(topTbl);
    const vase = makeCyl(0.05, 0.06, 0.16, 0xf8fafc, { roughness: 0.3 });
    vase.position.set(dtx, y0 + 0.64, dtz);
    parent.add(vase);
    [-1, 1].forEach(lx => {
      [-1, 1].forEach(lz => {
        const leg = makeCyl(0.028, 0.022, 0.52, 0x5c4938, { seg: 8 });
        leg.position.set(dtx + lx * (dtW * 0.42), y0 + 0.26, dtz + lz * (dtD * 0.40));
        parent.add(leg);
      });
    });
    for (let i = -1; i <= 1; i++) {
      [-1, 1].forEach(side => {
        const chx = dtx + i * (dtW * 0.32);
        const chz = dtz + side * (dtD * 0.60);
        const seat = makeBox(0.24, 0.045, 0.24, 0xe7e2d9, { round: 0.018 });
        seat.position.set(chx, y0 + 0.32, chz);
        parent.add(seat);
        const back = makeBox(0.24, 0.28, 0.04, 0xcab8a4, { round: 0.015 });
        back.position.set(chx, y0 + 0.46, chz + side * 0.10);
        parent.add(back);
        const cLeg = makeBox(0.16, 0.30, 0.16, 0x78685a);
        cLeg.position.set(chx, y0 + 0.15, chz);
        parent.add(cLeg);
      });
    }
  } else if (key === 'master' || key === 'bedroom1' || key === 'bedroom2') {
    const bedW = Math.min(rw * 0.52, 1.66);
    const bedD = Math.min(rd * 0.56, 1.86);
    const bx = cx - rw * 0.06, bz = cz;
    // Soft bedroom rug
    const rug = makeBox(bedW + 0.50, 0.02, bedD + 0.35, 0xd8d2c8, { roughness: 0.92, castShadow: false, polyOffset: -2 });
    rug.position.set(bx, y0 + 0.012, bz + 0.08);
    parent.add(rug);
    const frame = makeBox(bedW + 0.10, 0.20, bedD + 0.10, 0x8c6849, { round: 0.03 });
    frame.position.set(bx, y0 + 0.11, bz);
    parent.add(frame);
    const head = makeBox(bedW + 0.22, 0.84, 0.10, 0x6b4e38, { round: 0.035 });
    head.position.set(bx, y0 + 0.42, bz - bedD * 0.50);
    parent.add(head);
    // Warm headboard backlight LED strip
    const hLed = makeBox(bedW + 0.16, 0.03, 0.03, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.95, castShadow: false });
    hLed.position.set(bx, y0 + 0.85, bz - bedD * 0.50);
    parent.add(hLed);
    const mat = makeBox(bedW, 0.16, bedD, 0xf8f6f2, { roughness: 0.82, round: 0.05 });
    mat.position.set(bx, y0 + 0.28, bz);
    parent.add(mat);
    const col = key === 'master' ? 0xb59a7e : (key === 'bedroom1' ? 0x7b93a6 : 0x829980);
    const blanket = makeBox(bedW + 0.04, 0.11, bedD * 0.58, col, { roughness: 0.85, round: 0.04 });
    blanket.position.set(bx, y0 + 0.35, bz + bedD * 0.20);
    parent.add(blanket);
    // Folded accent throw at foot of bed
    const runner = makeBox(bedW + 0.06, 0.04, bedD * 0.16, 0x6b5340, { roughness: 0.85 });
    runner.position.set(bx, y0 + 0.41, bz + bedD * 0.36);
    parent.add(runner);
    [-0.24, 0.24].forEach(off => {
      const pil = makeBox(bedW * 0.38, 0.13, 0.26, 0xffffff, { roughness: 0.85, round: 0.045 });
      pil.position.set(bx + bedW * off, y0 + 0.43, bz - bedD * 0.31);
      pil.rotation.x = 0.18;
      parent.add(pil);
    });
    addWarmLamp(parent, bx - bedW * 0.58 - 0.08, y0, bz - bedD * 0.34, 0.52);
    if (key === 'master') addWarmLamp(parent, bx + bedW * 0.58 + 0.06, y0, bz - bedD * 0.34, 0.52);
    const ward = makeBox(Math.min(0.40, rw * 0.18), 1.38, rd * 0.58, 0xede8df, { edges: true });
    ward.position.set(cx + rw * 0.34, y0 + 0.69, cz);
    parent.add(ward);
  } else if (key === 'wc1' || key === 'wc2') {
    const van = makeBox(rw * 0.44, 0.52, Math.min(0.36, rd * 0.26), 0xf5f2eb, { edges: true });
    van.position.set(cx - rw * 0.18, y0 + 0.26, cz - rd * 0.28);
    parent.add(van);
    const basin = makeCyl(0.14, 0.11, 0.08, 0xffffff, { roughness: 0.2 });
    basin.position.set(cx - rw * 0.18, y0 + 0.56, cz - rd * 0.28);
    parent.add(basin);
    // Glowing backlit vanity mirror
    const mirror = makeBox(rw * 0.36, 0.42, 0.03, 0xe2e8f0, { emissive: 0xfef3c7, emissiveIntensity: 0.55, roughness: 0.1 });
    mirror.position.set(cx - rw * 0.18, y0 + 0.96, cz - rd * 0.40);
    parent.add(mirror);
    const toilet = makeCyl(0.14, 0.12, 0.34, 0xffffff, { roughness: 0.2 });
    toilet.position.set(cx - rw * 0.20, y0 + 0.17, cz + rd * 0.18);
    parent.add(toilet);
    if (key === 'wc2' && rw > 1.2) {
      // Freestanding spa bathtub
      const tub = makeBox(rw * 0.42, 0.40, rd * 0.64, 0xf8fafc, { roughness: 0.18, round: 0.08 });
      tub.position.set(cx + rw * 0.22, y0 + 0.20, cz + rd * 0.06);
      parent.add(tub);
    } else {
      const shower = makeBox(rw * 0.40, 1.25, rd * 0.50, 0xa3bec9, { transparent: true, opacity: 0.24, roughness: 0.08 });
      shower.position.set(cx + rw * 0.22, y0 + 0.625, cz + rd * 0.12);
      parent.add(shower);
    }
  } else if (key === 'lounge') {
    // Cozy family lounge / Sinh hoạt chung (NO altar!)
    const rug = makeBox(rw * 0.62, 0.02, rd * 0.60, 0xd6cfc5, { roughness: 0.92, castShadow: false, polyOffset: -2 });
    rug.position.set(cx, y0 + 0.014, cz);
    parent.add(rug);
    const sw = Math.min(rw * 0.56, 1.45), sd = Math.min(rd * 0.28, 0.62);
    const sofa = makeBox(sw, 0.26, sd, 0xcab8a4, { roughness: 0.82, round: 0.05 });
    sofa.position.set(cx, y0 + 0.15, cz - rd * 0.16);
    parent.add(sofa);
    const sBack = makeBox(sw, 0.48, 0.14, 0xb59f89, { roughness: 0.82, round: 0.045 });
    sBack.position.set(cx, y0 + 0.28, cz - rd * 0.16 - sd * 0.42);
    parent.add(sBack);
    const cTbl = makeCyl(clamp(s * 0.16, 0.22, 0.36), clamp(s * 0.16, 0.22, 0.36), 0.24, 0xd4b28c, { roughness: 0.45 });
    cTbl.position.set(cx, y0 + 0.13, cz + rd * 0.14);
    parent.add(cTbl);
    addWarmLamp(parent, cx - sw * 0.46, y0, cz - rd * 0.18, 0.72);
    addPottedPlant(parent, cx + sw * 0.46, y0, cz + rd * 0.18, 0.68);
  } else if (key === 'common') {
    const aw = rw * 0.50, ad = Math.min(0.42, rd * 0.24), az = cz - rd * 0.32;
    const altarTop = makeBox(aw, 0.08, ad, 0x8c6244, { roughness: 0.45, edges: true });
    altarTop.position.set(cx, y0 + 0.82, az);
    parent.add(altarTop);
    [-1, 1].forEach(lx => {
      const leg = makeBox(0.08, 0.80, ad * 0.82, 0x6b4a33);
      leg.position.set(cx + lx * (aw * 0.42), y0 + 0.40, az);
      parent.add(leg);
    });
    addWarmLamp(parent, cx - aw * 0.34, y0 + 0.86, az, 0.22);
    addWarmLamp(parent, cx + aw * 0.34, y0 + 0.86, az, 0.22);
    const tea = makeBox(rw * 0.38, 0.22, rd * 0.30, 0xb09377, { edges: true });
    tea.position.set(cx, y0 + 0.11, cz + rd * 0.14);
    parent.add(tea);
  } else if (key === 'laundry') {
    // Neat laundry & drying room (front-load washer + utility sink + drying rack)
    const washer = makeBox(0.46, 0.58, 0.44, 0xf8fafc, { edges: true });
    washer.position.set(cx - rw * 0.22, y0 + 0.29, cz - rd * 0.26);
    parent.add(washer);
    const drum = makeCyl(0.14, 0.14, 0.04, 0x334155, { seg: 14 });
    drum.rotation.x = Math.PI / 2;
    drum.position.set(cx - rw * 0.22, y0 + 0.30, cz - rd * 0.26 + 0.23);
    parent.add(drum);
    const uSink = makeBox(0.44, 0.56, 0.40, 0xe7e2d9, { edges: true });
    uSink.position.set(cx + rw * 0.22, y0 + 0.28, cz - rd * 0.26);
    parent.add(uSink);
    // Drying rack frame
    const rackW = Math.min(rw * 0.52, 0.95);
    const bar = makeBox(rackW, 0.03, 0.03, 0x64748b);
    bar.position.set(cx, y0 + 0.88, cz + rd * 0.16);
    parent.add(bar);
    [-1, 1].forEach(sx => {
      const post = makeBox(0.03, 0.88, 0.03, 0x64748b);
      post.position.set(cx + sx * (rackW / 2), y0 + 0.44, cz + rd * 0.16);
      parent.add(post);
    });
  } else if (key === 'terrace') {
    const rail = makeBox(rw * 0.96, 0.62, 0.05, 0xa3bec9, { transparent: true, opacity: 0.26, roughness: 0.08 });
    rail.position.set(cx, y0 + 0.31, cz + rd * 0.45);
    parent.add(rail);
    addPottedPlant(parent, cx - rw * 0.38, y0, cz + rd * 0.18, 0.88);
    addPottedPlant(parent, cx + rw * 0.38, y0, cz + rd * 0.18, 0.82);
    // If large rooftop terrace (rd > 1.8), add outdoor BBQ table + pergola beams!
    if (rd > 1.8 && rw > 2.2) {
      const bTbl = makeBox(Math.min(1.3, rw * 0.36), 0.06, Math.min(0.75, rd * 0.32), 0xc4a17d, { edges: true });
      bTbl.position.set(cx, y0 + 0.50, cz - rd * 0.06);
      parent.add(bTbl);
      const bLeg = makeBox(Math.min(1.0, rw * 0.26), 0.48, Math.min(0.45, rd * 0.20), 0x5c4938);
      bLeg.position.set(cx, y0 + 0.24, cz - rd * 0.06);
      parent.add(bLeg);
    }
  }
}

function disposeGroupRecursive(grp) {
  if (!grp) return;
  grp.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
      else obj.material.dispose();
    }
  });
}

function getRoomsForFloor(f) {
  if (state.floorLayouts[f] && state.floorLayouts[f].length) {
    return state.floorLayouts[f];
  }
  const tpl = ARCH_TEMPLATES[state.archStyle] || ARCH_TEMPLATES.square_8x8_2f;
  return tpl[f] || tpl[1];
}

function rebuildParametricHouse() {
  if (!state.threeReady) return;
  if (house3D.landGroup) { house3D.root.remove(house3D.landGroup); disposeGroupRecursive(house3D.landGroup); }
  house3D.floorGroups.forEach(fg => { house3D.root.remove(fg.group); disposeGroupRecursive(fg.group); });
  if (house3D.roofGroup) { house3D.root.remove(house3D.roofGroup); disposeGroupRecursive(house3D.roofGroup); }
  house3D.floorGroups = [];
  house3D.floorLights = [];
  house3D.windowMeshes = [];

  const th = THEMES[state.theme] || THEMES.amber_arch;
  const lw = clamp(Number(state.landWidth) || 8, 3.5, 25);
  const ld = clamp(Number(state.landDepth) || 8, 6, 35);
  const maxDim = Math.max(lw, ld);
  const scaleM = 10.6 / maxDim;
  const worldW = lw * scaleM;
  const worldD = ld * scaleM;
  house3D.worldW = worldW;
  house3D.worldD = worldD;
  house3D.scaleM = scaleM;

  // 1. TIGHT ARCHITECTURAL FOUNDATION PLINTH (MATCHES EXACT HOUSE FOOTPRINT — ZERO CLUTTER!)
  const landGroup = new THREE.Group();
  const houseFootW = worldW * 0.94;
  const houseFootD = worldD * 0.94;

  // Compact earth/soil sub-layer directly under foundation
  const earthSub = makeBox(houseFootW + 0.46, 0.22, houseFootD + 0.46, 0x2d241e, { roughness: 0.95, castShadow: false });
  earthSub.position.y = -0.34;
  landGroup.add(earthSub);

  // Reinforced concrete foundation plinth snugly hugging the house frame
  const concretePlinth = makeBox(houseFootW + 0.20, 0.26, houseFootD + 0.20, 0x334155, { roughness: 0.82, castShadow: false });
  concretePlinth.position.y = -0.13;
  landGroup.add(concretePlinth);

  const plotGeo = new THREE.PlaneGeometry(houseFootW + 0.14, houseFootD + 0.14);
  const plotMat = new THREE.MeshStandardMaterial({ map: texCache.stone, color: 0x64748b, roughness: 0.90 });
  const landPlane = new THREE.Mesh(plotGeo, plotMat);
  landPlane.rotation.x = -Math.PI / 2;
  landPlane.position.y = -0.025;
  landPlane.receiveShadow = true;
  landGroup.add(landPlane);

  // Architectural Front Sidewalk + Curb + Asphalt Street Strip (+Z) so house looks grounded like an Enscape render!
  const sidewalkD = 1.15;
  const sidewalk = makeBox(houseFootW + 2.4, 0.16, sidewalkD, 0x94a3b8, { map: texCache.stone, bumpMap: texCache.stoneBump, bumpScale: 0.02, roughness: 0.85, castShadow: false });
  sidewalk.position.set(0, -0.18, houseFootD / 2 + sidewalkD / 2 + 0.10);
  landGroup.add(sidewalk);

  const curb = makeBox(houseFootW + 2.4, 0.18, 0.12, 0xcbd5e1, { roughness: 0.78, castShadow: false });
  curb.position.set(0, -0.17, houseFootD / 2 + sidewalkD + 0.14);
  landGroup.add(curb);

  const roadD = 2.6;
  const road = makeBox(houseFootW + 3.6, 0.08, roadD, 0x1e2430, { roughness: 0.92, castShadow: false });
  road.position.set(0, -0.24, houseFootD / 2 + sidewalkD + roadD / 2 + 0.18);
  landGroup.add(road);

  // Dashed white street center line
  for (let rx = -houseFootW * 0.42; rx <= houseFootW * 0.42; rx += 1.65) {
    const dash = makeBox(0.85, 0.015, 0.10, 0xe2e8f0, { roughness: 0.7, castShadow: false });
    dash.position.set(rx, -0.195, houseFootD / 2 + sidewalkD + roadD * 0.52 + 0.18);
    landGroup.add(dash);
  }

  // Crisp subtle boundary outline right around the foundation plinth
  const hw = (houseFootW + 0.22) / 2, hd = (houseFootD + 0.22) / 2;
  const bPts = [
    new THREE.Vector3(-hw, 0.02, -hd),
    new THREE.Vector3(hw, 0.02, -hd),
    new THREE.Vector3(hw, 0.02, hd),
    new THREE.Vector3(-hw, 0.02, hd)
  ];
  landGroup.add(new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(bPts),
    new THREE.LineBasicMaterial({ color: th.accentHex, transparent: true, opacity: 0.65 })
  ));
  house3D.root.add(landGroup);
  house3D.landGroup = landGroup;

  // 2. BUILD FLOORS 1..N WITH OPEN 2-SIDE CUTAWAY WALLS (Back + Left full walls; Front + Right open!)
  const nFloors = clamp(parseInt(state.floors, 10) || 2, 1, 3);
  const houseW = worldW * 0.94;
  const houseD = worldD * 0.94;
  const wt = 0.11;
  const wh = FLOOR_H - SLAB_H;

  // GLOBAL 1-ALTAR RULE: Only the HIGHEST floor with 'common' gets the Altar ('Phòng thờ').
  // Any lower floor with 'common' automatically becomes 'lounge' ('Sinh hoạt chung')!
  let highestAltarFloor = 0;
  for (let ff = 1; ff <= nFloors; ff++) {
    const rms = getRoomsForFloor(ff);
    if (rms.some(r => r.key === 'common')) highestAltarFloor = ff;
  }

  for (let f = 1; f <= nFloors; f++) {
    const fGroup = new THREE.Group();
    const slabGroup = new THREE.Group();
    const wallGroup = new THREE.Group();
    const furnGroup = new THREE.Group();
    const roomsMeta = {};

    const warmLight = new THREE.PointLight(0xffcf87, 1.40, 18, 1.5);
    warmLight.position.set(0, FLOOR_H * 0.78, 0);
    fGroup.add(warmLight);
    house3D.floorLights.push(warmLight);

    const rooms = getRoomsForFloor(f);
    // SOLID ANTI-BLEED STRUCTURAL BASE PLATE on upper floors (f >= 2):
    // Prevents lower floors from ever poking through gaps between rooms on Floor 2 or Floor 3!
    if (f >= 2 && rooms.length) {
      let bMinX = 1, bMaxX = 0, bMinZ = 1, bMaxZ = 0;
      rooms.forEach(r => {
        const rx = clamp(Number(r.x) || 0, 0, 0.94);
        const rz = clamp(Number(r.z) || 0, 0, 0.94);
        const rwN = clamp(Number(r.w) || 0.3, 0.08, 1.0);
        const rdN = clamp(Number(r.d) || 0.3, 0.08, 1.0);
        bMinX = Math.min(bMinX, rx);
        bMaxX = Math.max(bMaxX, Math.min(1, rx + rwN));
        bMinZ = Math.min(bMinZ, rz);
        bMaxZ = Math.max(bMaxZ, Math.min(1, rz + rdN));
      });
      const bw = Math.max(1.2, (bMaxX - bMinX) * houseW + 0.08);
      const bd = Math.max(1.2, (bMaxZ - bMinZ) * houseD + 0.08);
      const bcx = ((bMinX + bMaxX) / 2 - 0.5) * houseW;
      const bcz = ((bMinZ + bMaxZ) / 2 - 0.5) * houseD;
      const masterSlab = makeBox(bw, SLAB_H * 0.85, bd, 0x262c36, { roughness: 0.9, edges: true, polyOffset: 4 });
      masterSlab.position.set(bcx, SLAB_H * 0.36 - 0.05, bcz);
      slabGroup.add(masterSlab);
    }

    // Compute exact indoor building envelope on this floor so exterior walls sit FLUSH on the real house perimeter!
    let inMinX = 1, inMaxX = 0, inMinZ = 1, inMaxZ = 0;
    rooms.forEach(r => {
      const rk = ROOM_CATALOG[r.key] ? r.key : 'living';
      if (!ROOM_CATALOG[rk].open) {
        const rx = clamp(Number(r.x) || 0, 0, 0.94);
        const rz = clamp(Number(r.z) || 0, 0, 0.94);
        const rwN = clamp(Number(r.w) || 0.3, 0.08, 1.0);
        const rdN = clamp(Number(r.d) || 0.3, 0.08, 1.0);
        inMinX = Math.min(inMinX, rx);
        inMaxX = Math.max(inMaxX, Math.min(1, rx + rwN));
        inMinZ = Math.min(inMinZ, rz);
        inMaxZ = Math.max(inMaxZ, Math.min(1, rz + rdN));
      }
    });
    if (inMinX >= inMaxX) { inMinX = 0; inMaxX = 1; inMinZ = 0; inMaxZ = 1; }

    // Clean corner pillar ONLY at Back-Left where Back & Left full exterior walls meet (no stray pillar next to backyard!)
    const extThick = 0.14;
    const xL = inMinX * houseW - houseW / 2 + extThick / 2;
    const zB = inMinZ * houseD - houseD / 2 + extThick / 2;
    const colBL = makeBox(extThick + 0.02, wh * 0.98, extThick + 0.02, th.wallHex, { roughness: 0.55, edges: true, polyOffset: -1 });
    colBL.position.set(xL, SLAB_H + (wh * 0.98) / 2, zB);
    wallGroup.add(colBL);

    const gardenTotal = rooms.filter(r => r.key === 'garden').length;
    const hasFrontTerrace = rooms.some(r => (r.key === 'terrace' || (f >= 2 && r.key === 'garden')) && ((Number(r.z) || 0) + (Number(r.d) || 0) * 0.5) >= 0.48);
    let gardenSeen = 0;
    rooms.forEach((rm, rIdx) => {
      let rKeyRaw = ROOM_CATALOG[rm.key] ? rm.key : 'living';
      // Enforce 1-Altar Rule: lower floor 'common' becomes 'lounge' (Sinh hoạt chung)
      if (rKeyRaw === 'common' && highestAltarFloor > 0 && f < highestAltarFloor) {
        rKeyRaw = 'lounge';
      }
      // On upper floors (f >= 2), convert accidental 'garden' into 'terrace'
      let rKey = (f >= 2 && rKeyRaw === 'garden') ? 'terrace' : rKeyRaw;
      // Strict Front vs Back outdoor guard:
      // - Floor 1: any rear outdoor 'garden' (centerZ < 0.32) is 'backyard' (Sân sau), NEVER 'Sân vườn'!
      // - Floor 2+: any rear 'terrace' when front terrace exists is 'laundry' (Giặt phơi)!
      const centerZNorm = (Number(rm.z) || 0) + (Number(rm.d) || 0) * 0.5;
      if (f === 1 && rKey === 'garden' && centerZNorm < 0.32) {
        rKey = 'backyard';
      }
      if (f >= 2 && rKey === 'terrace' && hasFrontTerrace && centerZNorm < 0.42) {
        rKey = 'laundry';
      }
      const cat = ROOM_CATALOG[rKey];

      // Prevent full-lot garden boxes from overlapping indoor rooms on Floor 1
      let nx = clamp(rm.x, 0, 0.94), nz = clamp(rm.z, 0, 0.94);
      let nw = clamp(rm.w, 0.08, 1.0), nd = clamp(rm.d, 0.08, 1.0);
      if (rKey === 'garden' && nw * nd > 0.62) {
        // Trim oversized AI garden box to front strip only so it never causes Z-fighting under indoor rooms
        nz = Math.max(nz, 0.72);
        nd = Math.min(nd, 1.0 - nz);
      }

      const rw = Math.max(0.45, nw * houseW);
      const rd = Math.max(0.45, nd * houseD);
      const cx = (nx * houseW - houseW / 2) + rw / 2;
      const cz = (nz * houseD - houseD / 2) + rd / 2;
      const tex = texCache[cat.tex] || texCache.wood;

      // ANTI-FLICKER Y-LAYERING: outdoor open areas sit slightly lower; each indoor slab has unique micro Y-offset!
      const isOpen = !!cat.open;
      const layerY = isOpen ? (-0.035 + rIdx * 0.004) : (0.012 + rIdx * 0.007);

      const slabH = isOpen ? SLAB_H * 0.72 : SLAB_H;
      const slab = makeBox(rw, slabH, rd, 0x3b424c, { roughness: 0.85, polyOffset: 2 });
      slab.position.set(cx, slabH / 2 + layerY, cz);
      slabGroup.add(slab);

      const bMap = cat.tex === 'wood' ? texCache.woodBump : ((cat.tex === 'stone' || cat.tex === 'tile') ? texCache.stoneBump : null);
      const floorTop = makeBox(rw - 0.02, 0.025, rd - 0.02, 0xffffff, {
        map: tex,
        bumpMap: bMap,
        bumpScale: 0.025,
        roughness: cat.tex === 'tile' || cat.tex === 'wc' ? 0.48 : 0.72,
        envMapIntensity: 0.85,
        castShadow: false,
        polyOffset: -1 - rIdx
      });
      floorTop.position.set(cx, slabH + layerY + 0.015, cz);
      slabGroup.add(floorTop);

      const pad = makeBox(rw - 0.10, 0.03, rd - 0.10, th.accentHex, {
        transparent: true,
        opacity: 0.0,
        emissive: th.accentHex,
        emissiveIntensity: 0.75,
        castShadow: false
      });
      pad.position.set(cx, slabH + layerY + 0.036, cz);
      slabGroup.add(pad);

      if (!isOpen) {
        // COMPLETE ARCHITECTURAL HOUSE SHELL:
        // - Exterior Back (-Z) & Left (-X): Full-height flush perimeter walls with framed glass windows
        // - Exterior Right (+X) & Front (+Z): Flush low cutaway perimeter walls (36% height) so house forms 1 complete cohesive volume!
        // - Interior partitions: Flush clean walls (zero awkward inward floating gap!)
        const isExtBack = nz <= inMinZ + 0.04;
        const isExtLeft = nx <= inMinX + 0.04;
        const isExtRight = (nx + nw) >= inMaxX - 0.04;
        const isExtFront = (nz + nd) >= inMaxZ - 0.04;
        const isOpenPlan = !!cat.openPlan;
        const canHaveWin = rKey !== 'wc1' && rKey !== 'wc2' && rKey !== 'stairs';

        // 1. Back wall (-Z)
        if (isExtBack) {
          addExteriorWallWithWindow(wallGroup, cx, cz - rd / 2 + extThick / 2, rw, extThick, wh * 0.98, true, th.wallHex, th.wallTrimHex, canHaveWin, rIdx);
        } else if (!isOpenPlan) {
          addWallWithDoorway(wallGroup, cx, cz - rd / 2 + wt / 2, rw - 0.02, wt * 0.85, wh * 0.68, true, th.wallHex, th.wallTrimHex, true, rIdx);
        }

        // 2. Left wall (-X)
        if (isExtLeft) {
          addExteriorWallWithWindow(wallGroup, cx - rw / 2 + extThick / 2, cz, rd, extThick, wh * 0.98, false, th.wallHex, th.wallTrimHex, canHaveWin, rIdx);
        } else if (!isOpenPlan) {
          addWallWithDoorway(wallGroup, cx - rw / 2 + wt / 2, cz, rd - 0.02, wt * 0.85, wh * 0.68, false, th.wallHex, th.wallTrimHex, true, rIdx);
        }

        // 3. Right outer edge (+X): Flush low cutaway perimeter wall so bedrooms/living room form a complete outer edge!
        if (isExtRight) {
          addExteriorWallWithWindow(wallGroup, cx + rw / 2 - extThick / 2, cz, rd, extThick, wh * 0.34, false, th.wallHex, th.wallTrimHex, false, rIdx);
        }

        // 4. Front edge (+Z): Flush low cutaway perimeter wall on outer front facade; low partition for interior enclosed rooms
        if (isExtFront) {
          addExteriorWallWithWindow(wallGroup, cx, cz + rd / 2 - extThick / 2, rw, extThick, wh * 0.30, true, th.wallHex, th.wallTrimHex, false, rIdx);
        } else if (rKey === 'wc1' || rKey === 'wc2' || rKey === 'bedroom1' || rKey === 'bedroom2') {
          addWallWithDoorway(wallGroup, cx, cz + rd / 2 - wt / 2, rw - 0.02, wt * 0.78, wh * 0.44, true, th.wallHex, th.wallTrimHex, true, rIdx);
        }
      }

      const roomFurnGrp = new THREE.Group();
      const gIdx = rKey === 'garden' ? gardenSeen++ : 0;
      populateDetailedRoom(roomFurnGrp, rKey, cx, cz, rw - 0.16, rd - 0.16, { gardenCount: gardenTotal, gardenIdx: gIdx });
      furnGroup.add(roomFurnGrp);

      // Cache original material colors for smooth Radar Spotlight Dimming!
      const dimTargets = [slab, floorTop];
      roomFurnGrp.traverse(obj => { if (obj.isMesh && obj.material) dimTargets.push(obj); });
      dimTargets.forEach(mesh => {
        if (mesh.material && mesh.material.color && !mesh.userData.origHex) {
          mesh.userData.origHex = mesh.material.color.getHex();
        }
      });

      const cleanLabel = simplifyRoomName(rm.label, rKey, f);
      const areaM2 = Math.max(3, Math.round(clamp(rm.w, 0.08, 1.0) * lw * clamp(rm.d, 0.08, 1.0) * ld));
      const metaKey = roomsMeta[rKey] ? `${rKey}_${rIdx}` : rKey;
      roomsMeta[metaKey] = {
        key: rKey,
        label: cleanLabel,
        short: cleanLabel,
        cx,
        cz,
        w: rw,
        d: rd,
        areaM2,
        padMesh: pad,
        furnGrp: roomFurnGrp,
        dimTargets,
        rIdx
      };
    });

    fGroup.add(slabGroup);
    fGroup.add(wallGroup);
    fGroup.add(furnGroup);
    fGroup.position.y = (f - 1) * FLOOR_H;
    house3D.root.add(fGroup);
    wallGroup.traverse(obj => {
      if (obj.isMesh && obj.material && obj.material.color && !obj.userData.origHex) {
        obj.userData.origHex = obj.material.color.getHex();
      }
    });
    slabGroup.traverse(obj => {
      if (obj.isMesh && obj.material && obj.material.color && !obj.userData.origHex) {
        obj.userData.origHex = obj.material.color.getHex();
      }
    });
    house3D.floorGroups.push({ group: fGroup, slab: slabGroup, wallGroup, furnGroup, roomsMeta });
  }

  // 3. SHAPE-ACCURATE ARCHITECTURAL ROOF (FITS ONLY ENCLOSED INDOOR ROOMS -> TRUE L-SHAPE!)
  const roofGroup = new THREE.Group();
  const topRooms = getRoomsForFloor(nFloors).filter(rm => {
    const rk = ROOM_CATALOG[rm.key] ? rm.key : 'living';
    return !ROOM_CATALOG[rk].open;
  });

  if (state.roofStyle === 'flat' && topRooms.length) {
    // Build sleek L-shaped / custom-shaped flat roof slabs matching ONLY the enclosed rooms!
    topRooms.forEach((rm, idx) => {
      const rw = Math.max(0.5, clamp(rm.w, 0.08, 1.0) * houseW) + 0.28;
      const rd = Math.max(0.5, clamp(rm.d, 0.08, 1.0) * houseD) + 0.28;
      const cx = (clamp(rm.x, 0, 0.94) * houseW - houseW / 2) + (clamp(rm.w, 0.08, 1.0) * houseW) / 2;
      const cz = (clamp(rm.z, 0, 0.94) * houseD - houseD / 2) + (clamp(rm.d, 0.08, 1.0) * houseD) / 2;
      const yOff = idx * 0.005;
      // Warm teak wood ceiling soffit underside
      const soffit = makeBox(rw, 0.08, rd, 0x8c6849, { roughness: 0.65, polyOffset: 1 });
      soffit.position.set(cx, 0.04 + yOff, cz);
      roofGroup.add(soffit);
      // Matte dark architectural roof cap
      const cap = makeBox(rw + 0.06, 0.16, rd + 0.06, th.roofHex, { roughness: 0.72, polyOffset: -1 - idx });
      cap.position.set(cx, 0.16 + yOff, cz);
      roofGroup.add(cap);
    });
  } else {
    // Compute tight bounding box of enclosed indoor rooms (never covers front yard/courtyard!)
    let minX = houseW / 2, maxX = -houseW / 2, minZ = houseD / 2, maxZ = -houseD / 2;
    const srcRooms = topRooms.length ? topRooms : getRoomsForFloor(nFloors);
    srcRooms.forEach(rm => {
      const x1 = clamp(rm.x, 0, 0.94) * houseW - houseW / 2;
      const x2 = x1 + clamp(rm.w, 0.08, 1.0) * houseW;
      const z1 = clamp(rm.z, 0, 0.94) * houseD - houseD / 2;
      const z2 = z1 + clamp(rm.d, 0.08, 1.0) * houseD;
      if (x1 < minX) minX = x1; if (x2 > maxX) maxX = x2;
      if (z1 < minZ) minZ = z1; if (z2 > maxZ) maxZ = z2;
    });
    const roofW = Math.max(2.0, (maxX - minX) + 0.50);
    const roofD = Math.max(2.0, (maxZ - minZ) + 0.50);
    const rcx = (minX + maxX) / 2;
    const rcz = (minZ + maxZ) / 2;

    if (state.roofStyle === 'shed_wood') {
      // Modern slanted mono-pitch roof with warm teak wood soffit underside + matte dark metal top!
      const tilt = 0.16;
      const pivot = new THREE.Group();
      pivot.position.set(rcx, 0.52, rcz);
      const soffit = makeBox(roofW + 0.12, 0.10, roofD + 0.24, 0x9a6b43, { roughness: 0.58 });
      soffit.position.y = -0.05;
      pivot.add(soffit);
      // Wood slats accent lines underneath
      const numSlats = Math.max(4, Math.floor(roofW / 0.75));
      for (let si = 0; si < numSlats; si++) {
        const sx = -roofW * 0.44 + (si / Math.max(1, numSlats - 1)) * (roofW * 0.88);
        const slat = makeBox(0.05, 0.04, roofD + 0.16, 0x6b4423, { roughness: 0.7, castShadow: false });
        slat.position.set(sx, -0.11, 0);
        pivot.add(slat);
      }
      const metalCap = makeBox(roofW + 0.24, 0.16, roofD + 0.34, 0x1e293b, { roughness: 0.42, metalness: 0.35 });
      metalCap.position.y = 0.08;
      pivot.add(metalCap);
      // Warm architectural front fascia strip
      const fascia = makeBox(roofW + 0.26, 0.22, 0.10, 0xd4a373, { roughness: 0.55 });
      fascia.position.set(0, 0.02, (roofD + 0.34) / 2);
      pivot.add(fascia);
      pivot.rotation.x = tilt;
      roofGroup.add(pivot);
    } else if (state.roofStyle === 'terrace') {
      // Open modern rooftop terrace with wooden pergola louvers + glass parapet + plants!
      const deck = makeBox(roofW - 0.16, 0.14, roofD - 0.16, 0xd6d3d1, { map: texCache.stone, roughness: 0.82 });
      deck.position.set(rcx, 0.07, rcz);
      roofGroup.add(deck);
      // Glass parapet around back & left edges
      const railBack = makeBox(roofW - 0.2, 0.48, 0.06, 0x93c5fd, { transparent: true, opacity: 0.42, roughness: 0.12 });
      railBack.position.set(rcx, 0.36, rcz - (roofD - 0.22) / 2);
      roofGroup.add(railBack);
      const railFront = makeBox(roofW - 0.2, 0.42, 0.06, 0x93c5fd, { transparent: true, opacity: 0.38, roughness: 0.12 });
      railFront.position.set(rcx, 0.33, rcz + (roofD - 0.22) / 2);
      roofGroup.add(railFront);
      // Steel + teak wood pergola frame over rear 55% of terrace
      const pD = roofD * 0.52, pW = roofW * 0.86, pZ = rcz - roofD * 0.16;
      [[-pW / 2, -pD / 2], [pW / 2, -pD / 2], [-pW / 2, pD / 2], [pW / 2, pD / 2]].forEach(([px, pz]) => {
        const col = makeBox(0.12, 1.35, 0.12, 0x1e293b, { roughness: 0.5 });
        col.position.set(rcx + px, 0.80, pZ + pz);
        roofGroup.add(col);
      });
      const slats = 7;
      for (let i = 0; i < slats; i++) {
        const lz = pZ - pD / 2 + (i / (slats - 1)) * pD;
        const beam = makeBox(pW + 0.18, 0.09, 0.11, 0xa16207, { roughness: 0.62 });
        beam.position.set(rcx, 1.48, lz);
        roofGroup.add(beam);
      }
      addPottedPlant(roofGroup, rcx - pW * 0.42, 0.14, rcz + roofD * 0.32, 0.8);
      addPottedPlant(roofGroup, rcx + pW * 0.42, 0.14, rcz + roofD * 0.32, 0.8);
    } else if (state.roofStyle === 'japanese') {
      const eave = makeBox(roofW, 0.18, roofD, 0x262c36);
      eave.position.set(rcx, 0.09, rcz);
      roofGroup.add(eave);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(roofW, roofD) * 0.70, 1.90, 4),
        new THREE.MeshStandardMaterial({ map: texCache.roof, roughness: 0.55 })
      );
      cone.rotation.y = Math.PI / 4;
      cone.scale.set(roofW / Math.max(roofW, roofD), 1, roofD / Math.max(roofW, roofD));
      cone.position.set(rcx, 1.12, rcz);
      cone.castShadow = true;
      roofGroup.add(cone);
    } else {
      const eave = makeBox(roofW, 0.16, roofD, 0x262c36);
      eave.position.set(rcx, 0.08, rcz);
      roofGroup.add(eave);
      const shape = new THREE.Shape();
      shape.moveTo(-roofW / 2, 0);
      shape.lineTo(roofW / 2, 0);
      shape.lineTo(0, 2.15);
      shape.closePath();
      const prismGeo = new THREE.ExtrudeGeometry(shape, { depth: roofD, bevelEnabled: false });
      prismGeo.translate(0, 0, -roofD / 2);
      const prism = new THREE.Mesh(prismGeo, new THREE.MeshStandardMaterial({ map: texCache.roof, roughness: 0.52 }));
      prism.position.set(rcx, 0.15, rcz);
      prism.castShadow = true;
      roofGroup.add(prism);
    }
  }
  roofGroup.position.y = nFloors * FLOOR_H;
  house3D.root.add(roofGroup);
  house3D.roofGroup = roofGroup;
}

function project3DToCanvas(wx, wy, wz) {
  if (!state.threeReady) return { x: W / 2, y: H / 2 };
  const v = new THREE.Vector3(wx, wy, wz);
  v.project(house3D.camera);
  return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
}

/* ==========================================================================
   PER-FRAME 3D UPDATE — SMOOTH HOOK CONTINUITY, TALLER WALLS & CENTERED CAM
   ========================================================================== */
function isHookLayout(layout) {
  return layout === 'hero_photo_hook' || layout === 'budget_hook' || layout === 'size_challenge_hook' || layout === 'compare_split_hook';
}

function isEndingShowcaseLayout(layout) {
  return layout === 'exploded_floors' || layout === 'ending_assemble' || layout === 'ending_elevator' || layout === 'ending_cost_hero';
}

function isFloorTourLayout(layout) {
  return layout === 'build_floor1' || layout === 'build_upper_floor' || layout === 'room_tour';
}

function isSameFloorContinuous(prevSc, curSc) {
  if (!prevSc || !curSc) return false;
  return prevSc.floor === curSc.floor && isFloorTourLayout(prevSc.layout) && isFloorTourLayout(curSc.layout);
}

function getRoomMetaOnFloor(floorNum, roomKey) {
  const fg = house3D.floorGroups[clamp(floorNum, 1, house3D.floorGroups.length) - 1];
  if (!fg) return null;
  if (!roomKey || roomKey === 'all') return null;
  const matches = Object.values(fg.roomsMeta).filter(r => r.key === roomKey);
  if (matches.length > 1 && roomKey === 'terrace') {
    matches.sort((a, b) => b.cz - a.cz);
    return matches[0];
  }
  return fg.roomsMeta[roomKey] || matches[0] || null;
}

// SMART VIETNAMESE SPEECH-ORDER DETECTOR:
// Reads the scene's narration (`voice`) and extracts the exact ordered list of rooms mentioned
// on this floor, so camera glides + radar spotlights follow the narration word-for-word!
function extractSpokenRoomStops(sceneObj, floorNum) {
  const fg = house3D.floorGroups[clamp(floorNum, 1, house3D.floorGroups.length) - 1];
  if (!fg) return [];
  const avail = Object.values(fg.roomsMeta);
  if (!avail.length) return [];

  // 1. Respect explicit JSON `tourStops` array if provided
  if (Array.isArray(sceneObj.tourStops) && sceneObj.tourStops.length) {
    const out = [];
    sceneObj.tourStops.forEach(rk => {
      const m = getRoomMetaOnFloor(floorNum, rk);
      if (m && !out.includes(m)) out.push(m);
    });
    if (out.length) return out;
  }

  // 2. Parse Vietnamese narration in exact character order (with negation & duplicate guards!)
  let text = `${sceneObj.voice || ''} ${sceneObj.title || ''}`.toLowerCase();
  // Strip negated stairs mentions like "không phải leo cầu thang", "không cần leo cầu thang"
  text = text.replace(/không\s+(?:phải|cần|lo|sợ)\s+(?:leo|đi|lên|xuống)?\s*cầu thang/g, ' ');

  const patterns = [
    { re: /(sân thượng|tiệc nướng|bbq|ban công)/g, keys: ['terrace'] },
    { re: /(sân sau|giếng trời sau)/g, keys: ['backyard'] },
    { re: /(hồ cá|hồ koi|cá koi)/g, keys: ['koi_pond', 'garden'] },
    { re: /(bãi đỗ xe|đậu.*xe|chỗ đậu|ô tô|sân xe|gara)/g, keys: ['parking', 'garden'] },
    { re: /(sân trước|sân đá|cổng vào|sân vườn)/g, keys: ['garden', 'parking', 'koi_pond'] },
    { re: /(sảnh đón|sảnh tam cấp|qua sảnh)/g, keys: ['lobby'] },
    { re: /(phòng khách)/g, keys: ['living'] },
    { re: /(sinh hoạt chung)/g, keys: ['lounge'] },
    { re: /(cầu thang|giếng trời)/g, keys: ['stairs'] },
    { re: /(khu bếp|nhà bếp|bếp chữ|bếp đảo|bếp ăn|bàn ăn|nhà ăn|phòng ăn)/g, keys: ['kitchen'] },
    { re: /(phòng thờ|bàn thờ)/g, keys: ['common'] },
    { re: /(phòng ngủ lớn|phòng ngủ master|master)/g, keys: ['master', 'bedroom1'], consume: true },
    { re: /(hai phòng ngủ|2 phòng ngủ)/g, keys: ['bedroom1', 'bedroom2'], takeAll: true, consume: true },
    { re: /(phòng ngủ sau|phòng ngủ bé|phòng ngủ ông bà|phòng ngủ trệt|phòng ngủ tầng trệt|phòng ngủ thứ|phòng ngủ khách|phòng ngủ)/g, keys: ['bedroom1', 'bedroom2', 'master'] },
    { re: /(giặt phơi|sân phơi|máy giặt)/g, keys: ['laundry'] },
    { re: /(nhà tắm|nhà vệ sinh|\bwc\b)/g, keys: ['wc1', 'wc2'] }
  ];

  const hits = [];
  let workText = text;
  patterns.forEach(p => {
    const m = p.re.exec(workText);
    if (m) {
      if (p.takeAll) {
        p.keys.forEach((k, oi) => {
          const cand = getRoomMetaOnFloor(floorNum, k);
          if (cand && !hits.some(h => h.rm === cand)) hits.push({ idx: m.index + oi * 0.01, rm: cand });
        });
      } else {
        let chosen = null;
        for (const k of p.keys) {
          const cand = getRoomMetaOnFloor(floorNum, k);
          if (cand && !hits.some(h => h.rm === cand)) { chosen = cand; break; }
        }
        if (chosen) hits.push({ idx: m.index, rm: chosen });
      }
      if (p.consume) {
        // Mask consumed phrase with spaces so generic 'phòng ngủ' NEVER re-triggers 'master' on the same words!
        workText = workText.slice(0, m.index) + ' '.repeat(m[0].length) + workText.slice(m.index + m[0].length);
      }
    }
  });
  hits.sort((a, b) => a.idx - b.idx);

  // Skip 'stairs' if 3+ main rooms are already found so camera spends time on showcase rooms
  let stops = hits.map(h => h.rm);
  if (stops.length > 3) stops = stops.filter(r => r.key !== 'stairs');
  stops = stops.slice(0, 5);

  if (stops.length) return stops;

  // Fallback to targetRoom if specified
  if (sceneObj.targetRoom && sceneObj.targetRoom !== 'all') {
    const tRm = getRoomMetaOnFloor(floorNum, sceneObj.targetRoom);
    if (tRm) return [tRm];
  }
  return avail.slice(0, 2);
}

// Compute active room & smooth camera pose for a Floor Tour scene:
// - First scene on a floor: starts WIDE (shows entire floor layout clearly!) -> smoothly zooms & glides stop-by-stop!
// - Subsequent scenes on the SAME floor: seamlessly chains from previous scene's final camera pose -> stop-by-stop!
function evaluateFloorTourPoseAndActiveRoom(sceneIdx, localProg) {
  const sc = state.scenes[sceneIdx];
  const nFloors = Math.max(1, house3D.floorGroups.length);
  const targetFloor = clamp(parseInt(sc.floor, 10) || 1, 1, nFloors);
  const floorY = (targetFloor - 1) * FLOOR_H + 0.68;
  const isCont = sceneIdx > 0 && isSameFloorContinuous(state.scenes[sceneIdx - 1], sc);
  const stops = extractSpokenRoomStops(sc, targetFloor);

  // Resolve active camera mode ('auto' dynamically varies angle across scenes so video is never monotonous!)
  const autoCycle = ['top_to_iso', 'orbit_arc', 'low_hero', 'front_to_back', 'top_down_zoom'];
  const camMode = (!sc.camera || sc.camera === 'auto') ? autoCycle[sceneIdx % autoCycle.length] : sc.camera;

  const wideDist = Math.max(21.5, Math.max(house3D.worldW, house3D.worldD) * 2.15);
  const baseWideForMode = () => {
    if (camMode === 'top_down_zoom' || camMode === 'top_to_iso') {
      return { lookX: 0, lookY: floorY, lookZ: 0, azim: Math.PI * 0.06, elev: 1.24, dist: wideDist + 1.2 };
    }
    if (camMode === 'front_to_back') {
      return { lookX: 0, lookY: floorY, lookZ: house3D.worldD * 0.25, azim: Math.PI * 0.04, elev: 0.56, dist: wideDist - 1.5 };
    }
    if (camMode === 'walkthrough') {
      return { lookX: 0, lookY: floorY, lookZ: house3D.worldD * 0.34, azim: Math.PI * 0.14, elev: 0.42, dist: 15.2 };
    }
    if (camMode === 'low_hero') {
      return { lookX: 0, lookY: floorY + 0.15, lookZ: 0, azim: Math.PI * 0.26, elev: 0.44, dist: wideDist - 1.2 };
    }
    if (camMode === 'orbit_180') {
      return { lookX: 0, lookY: floorY, lookZ: 0, azim: Math.PI * 0.06, elev: 0.64, dist: wideDist };
    }
    if (camMode === 'pan_lr') {
      return { lookX: -house3D.worldW * 0.22, lookY: floorY, lookZ: 0, azim: Math.PI * 0.12, elev: 0.64, dist: wideDist - 1.8 };
    }
    return { lookX: 0, lookY: floorY, lookZ: 0, azim: Math.PI * 0.24, elev: 0.66, dist: wideDist };
  };

  const widePose = baseWideForMode();
  const startPose = isCont ? getChainedCameraPoseAndRoom(sceneIdx - 1, 1.0).pose : widePose;
  if (!stops.length) return { pose: widePose, activeRoom: null, radarAlpha: 0 };

  const stopPoseFor = (rm, idx) => {
    const isOpen = !!(ROOM_CATALOG[rm.key] && ROOM_CATALOG[rm.key].open);
    const roomDist = clamp(Math.max(rm.w, rm.d) * 3.0 + 7.0, 11.0, 15.4);
    const fracIdx = stops.length > 1 ? idx / (stops.length - 1) : 0.5;

    if (camMode === 'top_down_zoom') {
      return {
        lookX: rm.cx, lookY: floorY, lookZ: rm.cz,
        azim: lerp(Math.PI * 0.04, Math.PI * 0.14, fracIdx),
        elev: 1.12,
        dist: clamp(roomDist + 1.2, 12.2, 16.5)
      };
    }
    if (camMode === 'front_to_back') {
      return {
        lookX: rm.cx * 0.85, lookY: floorY, lookZ: rm.cz,
        azim: lerp(Math.PI * 0.03, Math.PI * 0.10, fracIdx),
        elev: 0.54,
        dist: clamp(roomDist - 0.6, 10.6, 14.4)
      };
    }
    if (camMode === 'walkthrough') {
      return {
        lookX: rm.cx, lookY: floorY + 0.10, lookZ: rm.cz,
        azim: clamp(Math.PI * 0.16 + ((idx % 2 === 0 ? -1 : 1) * 0.06 * Math.PI), 0.08 * Math.PI, 0.30 * Math.PI),
        elev: 0.40,
        dist: clamp(roomDist - 1.2, 10.2, 13.6)
      };
    }
    if (camMode === 'low_hero') {
      return {
        lookX: rm.cx, lookY: floorY + 0.12, lookZ: rm.cz,
        azim: lerp(Math.PI * 0.20, Math.PI * 0.32, fracIdx),
        elev: 0.43,
        dist: clamp(roomDist - 0.8, 10.6, 14.2)
      };
    }
    if (camMode === 'orbit_180') {
      return {
        lookX: rm.cx, lookY: floorY, lookZ: rm.cz,
        azim: lerp(Math.PI * 0.08, Math.PI * 0.92, fracIdx),
        elev: 0.62,
        dist: clamp(roomDist + 0.8, 12.0, 16.0)
      };
    }
    if (camMode === 'orbit_arc') {
      return {
        lookX: rm.cx, lookY: floorY, lookZ: rm.cz,
        azim: lerp(Math.PI * 0.12, Math.PI * 0.38, fracIdx),
        elev: 0.62,
        dist: roomDist
      };
    }
    if (camMode === 'top_to_iso') {
      return {
        lookX: rm.cx, lookY: floorY, lookZ: rm.cz,
        azim: lerp(Math.PI * 0.12, Math.PI * 0.28, fracIdx),
        elev: lerp(0.96, 0.58, fracIdx),
        dist: roomDist
      };
    }
    if (camMode === 'zoom_out') {
      return {
        lookX: rm.cx * 0.6, lookY: floorY, lookZ: rm.cz * 0.6,
        azim: Math.PI * 0.22,
        elev: 0.68,
        dist: lerp(12.2, wideDist, fracIdx)
      };
    }
    if (camMode === 'pan_lr') {
      return {
        lookX: rm.cx, lookY: floorY, lookZ: rm.cz,
        azim: lerp(Math.PI * 0.08, Math.PI * 0.30, fracIdx),
        elev: 0.60,
        dist: roomDist
      };
    }
    // zoom_in / fallback
    return {
      lookX: rm.cx, lookY: floorY, lookZ: rm.cz,
      azim: clamp(Math.PI * 0.24 + ((idx % 3) - 1) * 0.04 * Math.PI, Math.PI * 0.16, Math.PI * 0.34),
      elev: isOpen ? 0.58 : 0.66,
      dist: clamp(roomDist - 0.8, 10.6, 14.5)
    };
  };

  // Phase 1 on a brand-new floor: establish wide view for first 18%
  const introFrac = isCont ? 0.0 : 0.18;
  if (localProg < introFrac) {
    const p = easeInOutCubic(localProg / introFrac);
    return {
      pose: {
        lookX: widePose.lookX,
        lookY: widePose.lookY,
        lookZ: widePose.lookZ,
        azim: widePose.azim + p * 0.06,
        elev: widePose.elev - p * 0.04,
        dist: widePose.dist - p * 1.2
      },
      activeRoom: null,
      radarAlpha: 0
    };
  }

  // Phase 2: Sequential speech-driven room glides honoring selected camera angle!
  const tourP = clamp((localProg - introFrac) / Math.max(0.01, 1 - introFrac), 0, 1);
  const segLen = 1 / stops.length;
  const segIdx = clamp(Math.floor(tourP / segLen), 0, stops.length - 1);
  const segLocal = clamp((tourP - segIdx * segLen) / segLen, 0, 1);

  const fromPose = segIdx === 0 ? startPose : stopPoseFor(stops[segIdx - 1], segIdx - 1);
  const toPose = stopPoseFor(stops[segIdx], segIdx);
  // v13.3 Cinematic Speed-Ramp: fast launch into room, crisp eased settle while Radar & AI Photo pop!
  const glideT = speedRamp(clamp(segLocal / 0.42, 0, 1));
  const holdDrift = segLocal > 0.42 ? ((segLocal - 0.42) / 0.58) : 0;

  const inv = 1 - glideT;
  const midX = (fromPose.lookX + toPose.lookX) * 0.5 + (camMode === 'front_to_back' ? 0 : 0.25);
  const midZ = (fromPose.lookZ + toPose.lookZ) * 0.5;

  const azimDrift = camMode === 'orbit_180' ? 0.18 : (camMode === 'orbit_arc' ? 0.11 : 0.05);
  const pose = {
    lookX: inv * inv * fromPose.lookX + 2 * inv * glideT * midX + glideT * glideT * toPose.lookX,
    lookY: lerp(fromPose.lookY, toPose.lookY, glideT),
    lookZ: inv * inv * fromPose.lookZ + 2 * inv * glideT * midZ + glideT * glideT * toPose.lookZ,
    azim: lerp(fromPose.azim, toPose.azim, glideT) + holdDrift * azimDrift,
    elev: lerp(fromPose.elev, toPose.elev, glideT) - holdDrift * 0.032 + Math.sin(segLocal * Math.PI) * 0.015,
    dist: lerp(fromPose.dist, toPose.dist, glideT) - holdDrift * 0.72
  };

  const radarIn = easeOutCubic(clamp((segLocal - 0.10) / 0.20, 0, 1));
  const radarOut = 1 - clamp((segLocal - 0.89) / 0.11, 0, 1);
  return {
    pose,
    activeRoom: stops[segIdx],
    radarAlpha: clamp(radarIn * radarOut, 0, 1)
  };
}

function getChainedCameraPoseAndRoom(sceneIdx, localProg) {
  const sc = state.scenes[sceneIdx];
  const nFloors = Math.max(1, house3D.floorGroups.length);
  const baseH = nFloors === 3 ? 3.5 : (nFloors === 2 ? 2.2 : 1.0);
  const baseDist = nFloors === 3 ? 25.5 : (nFloors === 2 ? 22.2 : 20.0);
  if (!sc) return { pose: { lookX: 0, lookY: baseH, lookZ: 0, azim: Math.PI * 0.24, elev: 0.62, dist: baseDist }, activeRoom: null, radarAlpha: 0 };

  const layout = sc.layout;
  const sm = easeInOutCubic(localProg);
  const sr = speedRamp(localProg);

  if (isFloorTourLayout(layout)) {
    return evaluateFloorTourPoseAndActiveRoom(sceneIdx, localProg);
  }

  if (isHookLayout(layout)) {
    const spinP = easeInOutCubic(clamp((localProg - 0.42) / 0.58, 0, 1));
    return {
      pose: {
        lookX: 0,
        lookY: lerp(baseH, 0.72, spinP),
        lookZ: 0,
        azim: lerp(Math.PI * 0.10, Math.PI * 0.24, spinP),
        elev: lerp(0.48, 0.64, spinP),
        dist: lerp(baseDist, 22.0, spinP)
      },
      activeRoom: null,
      radarAlpha: 0
    };
  }

  if (layout === 'exploded_floors') {
    return {
      pose: {
        lookX: 0,
        lookY: baseH + nFloors * 1.15,
        lookZ: 0,
        azim: lerp(Math.PI * 0.14, Math.PI * 0.46, sm),
        elev: 0.56 + 0.06 * Math.sin(localProg * Math.PI),
        dist: baseDist + 4.8
      },
      activeRoom: null,
      radarAlpha: 0
    };
  }

  if (layout === 'ending_assemble') {
    // Rapid Assembly Drop: starts slightly elevated & pulls into heroic low 3/4 view as roof snaps down!
    return {
      pose: {
        lookX: 0,
        lookY: lerp(baseH + 1.0, baseH + 0.3, sm),
        lookZ: 0,
        azim: lerp(Math.PI * 0.34, Math.PI * 0.18, sm),
        elev: lerp(0.68, 0.38, sm),
        dist: lerp(baseDist + 3.0, baseDist - 2.4, sr)
      },
      activeRoom: null,
      radarAlpha: 0
    };
  }

  if (layout === 'ending_elevator') {
    // Vertical Drone Elevator: rises smoothly from Floor 1 -> Floor 2 -> Floor 3 -> Roof!
    const topY = nFloors * FLOOR_H + 0.6;
    return {
      pose: {
        lookX: 0,
        lookY: lerp(0.8, topY * 0.85, sm),
        lookZ: 0,
        azim: lerp(Math.PI * 0.18, Math.PI * 0.30, sm),
        elev: lerp(0.32, 0.56, sm),
        dist: lerp(18.5, baseDist + 1.5, sm)
      },
      activeRoom: null,
      radarAlpha: 0
    };
  }

  if (layout === 'ending_cost_hero') {
    return {
      pose: {
        lookX: 0,
        lookY: baseH + 0.5,
        lookZ: 0,
        azim: lerp(Math.PI * 0.16, Math.PI * 0.34, sm),
        elev: 0.58,
        dist: baseDist + 1.8
      },
      activeRoom: null,
      radarAlpha: 0
    };
  }

  // final_house_reveal / price_cta
  return {
    pose: {
      lookX: 0,
      lookY: baseH,
      lookZ: 0,
      azim: lerp(Math.PI * 0.20, Math.PI * 0.28, sm),
      elev: lerp(0.60, 0.46, sm),
      dist: lerp(baseDist, baseDist - 3.6, sr)
    },
    activeRoom: null,
    radarAlpha: 0
  };
}

// Helper to smoothly dim or illuminate meshes using their cached original color
let _tmpBrightnessColor = null;
function setMeshBrightness(mesh, factor) {
  if (!mesh || !mesh.material || !mesh.material.color || mesh.userData.origHex === undefined) return;
  if (!_tmpBrightnessColor) _tmpBrightnessColor = new THREE.Color();
  _tmpBrightnessColor.setHex(mesh.userData.origHex);
  mesh.material.color.setRGB(
    clamp(_tmpBrightnessColor.r * factor, 0, 1),
    clamp(_tmpBrightnessColor.g * factor, 0, 1),
    clamp(_tmpBrightnessColor.b * factor, 0, 1)
  );
}

// Optional GLTF (.glb) furniture registry ready for future 3D asset upgrades
const glbModelCache = {};
async function preloadCustomGlbModel(key, url) {
  const Loader = window.THREE_ADDONS && window.THREE_ADDONS.GLTFLoader;
  if (!Loader) return null;
  if (glbModelCache[key]) return glbModelCache[key];
  return new Promise((resolve) => {
    const loader = new Loader();
    loader.load(url, (gltf) => {
      glbModelCache[key] = gltf.scene;
      resolve(gltf.scene);
    }, undefined, () => resolve(null));
  });
}

function renderHouse3DFrame(sceneObj, sceneIdx, localProg) {
  if (!state.threeReady) return null;
  const nFloors = house3D.floorGroups.length;
  const layout = sceneObj.layout;
  const targetFloor = clamp(parseInt(sceneObj.floor, 10) || 1, 1, nFloors);
  const cutScale = clamp(state.wallCutScale || 0.76, 0.48, 0.98);

  // Reset all floor pad highlights & restore full brightness before applying Radar Spotlight
  house3D.floorGroups.forEach(fg => {
    fg.wallGroup.traverse(o => { if (o.isMesh) setMeshBrightness(o, 1.0); });
    fg.slab.traverse(o => { if (o.isMesh) setMeshBrightness(o, 1.0); });
    Object.values(fg.roomsMeta).forEach(rm => {
      if (rm.padMesh) rm.padMesh.material.opacity = 0;
      if (rm.dimTargets) rm.dimTargets.forEach(m => setMeshBrightness(m, 1.0));
    });
  });

  let roofVis = false;
  let roofY = nFloors * FLOOR_H;
  let activeFloorForLabels = -1;

  if (isHookLayout(layout)) {
    // Even architectural floor separation (Floor 1 <-> Floor 2 <-> Roof lift with uniform spacing!)
    const liftP = easeInOutCubic(clamp((localProg - 0.56) / 0.40, 0, 1));
    const liftStep = 3.2;
    house3D.floorGroups.forEach((fg, idx) => {
      if (idx === 0) {
        fg.group.visible = true;
        fg.group.position.y = 0;
        fg.wallGroup.scale.y = lerp(0.96, cutScale, liftP);
        fg.furnGroup.scale.setScalar(1);
      } else {
        fg.group.visible = liftP < 0.88;
        fg.group.position.y = idx * FLOOR_H + liftP * idx * liftStep;
        fg.wallGroup.scale.y = 0.96;
        fg.furnGroup.scale.setScalar(1);
      }
    });
    roofVis = liftP < 0.84;
    roofY = nFloors * FLOOR_H + liftP * nFloors * liftStep;
  } else if (layout === 'build_floor1') {
    const wallP = easeOutCubic(clamp(0.45 + localProg * 0.85, 0.45, 1));
    const furnP = easeOutBack(clamp(0.35 + localProg * 1.05, 0.35, 1));
    house3D.floorGroups.forEach((fg, idx) => {
      if (idx === 0) {
        fg.group.visible = true;
        fg.group.position.y = 0;
        fg.wallGroup.scale.y = Math.max(0.01, wallP * cutScale);
        fg.furnGroup.scale.setScalar(Math.max(0.01, furnP));
      } else {
        fg.group.visible = false;
      }
    });
    activeFloorForLabels = 1;
  } else if (layout === 'room_tour') {
    house3D.floorGroups.forEach((fg, idx) => {
      const fNum = idx + 1;
      fg.group.visible = fNum <= targetFloor;
      fg.group.position.y = idx * FLOOR_H;
      fg.wallGroup.scale.y = fNum === targetFloor ? cutScale : 0.92;
      fg.furnGroup.scale.setScalar(1);
    });
    activeFloorForLabels = targetFloor;
  } else if (layout === 'build_upper_floor') {
    const fTarget = Math.min(nFloors, Math.max(2, targetFloor));
    const dropP = easeOutCubic(clamp(localProg / 0.22, 0, 1));
    const wallP = easeOutBack(clamp((localProg - 0.14) / 0.32, 0, 1));
    const furnP = easeOutBack(clamp((localProg - 0.30) / 0.28, 0, 1));
    house3D.floorGroups.forEach((fg, idx) => {
      const fNum = idx + 1;
      if (fNum < fTarget) {
        fg.group.visible = true; fg.group.position.y = idx * FLOOR_H;
        fg.wallGroup.scale.y = 0.92; fg.furnGroup.scale.setScalar(1);
      } else if (fNum === fTarget) {
        fg.group.visible = true; fg.group.position.y = idx * FLOOR_H + lerp(2.8, 0, dropP);
        fg.wallGroup.scale.y = Math.max(0.01, wallP * cutScale);
        fg.furnGroup.scale.setScalar(Math.max(0.01, furnP));
      } else {
        fg.group.visible = false;
      }
    });
    activeFloorForLabels = fTarget;
  } else if (layout === 'exploded_floors') {
    const sepP = easeOutBack(clamp(localProg / 0.42, 0, 1));
    const gap = sepP * (nFloors === 3 ? 2.25 : 2.65);
    house3D.floorGroups.forEach((fg, idx) => {
      fg.group.visible = true;
      fg.group.position.y = idx * (FLOOR_H + gap);
      fg.wallGroup.scale.y = cutScale;
      fg.furnGroup.scale.setScalar(1);
    });
    roofVis = true;
    roofY = nFloors * FLOOR_H + nFloors * gap + 0.35 * sepP;
  } else if (layout === 'ending_assemble') {
    // Rapid Assembly Drop: floors snap down sequentially from bottom to top, then roof locks on!
    house3D.floorGroups.forEach((fg, idx) => {
      const st = idx * 0.20;
      const p = easeOutCubic(clamp((localProg - st) / 0.26, 0, 1));
      fg.group.visible = localProg >= st * 0.85;
      fg.group.position.y = idx * FLOOR_H + lerp(4.2, 0, p);
      fg.wallGroup.scale.y = lerp(cutScale, 0.96, easeInOutCubic(clamp((localProg - 0.55) / 0.35, 0, 1)));
      fg.furnGroup.scale.setScalar(1);
    });
    const roofSt = nFloors * 0.20;
    const roofP = easeOutCubic(clamp((localProg - roofSt) / 0.26, 0, 1));
    roofVis = localProg >= roofSt * 0.9;
    roofY = nFloors * FLOOR_H + lerp(5.2, 0, roofP);
  } else if (layout === 'ending_elevator') {
    // Vertical Flycam Elevator: clean stacked cutaway with slightly separated levels & roof hovered on top
    house3D.floorGroups.forEach((fg, idx) => {
      fg.group.visible = true;
      fg.group.position.y = idx * (FLOOR_H + 0.42);
      fg.wallGroup.scale.y = cutScale;
      fg.furnGroup.scale.setScalar(1);
    });
    roofVis = true;
    roofY = nFloors * (FLOOR_H + 0.42) + 0.35;
  } else {
    // ending_cost_hero / final_house_reveal / price_cta
    house3D.floorGroups.forEach((fg, idx) => {
      fg.group.visible = true; fg.group.position.y = idx * FLOOR_H;
      fg.wallGroup.scale.y = 0.96; fg.furnGroup.scale.setScalar(1);
    });
    roofVis = true;
    roofY = nFloors * FLOOR_H;
  }

  house3D.roofGroup.visible = roofVis;
  house3D.roofGroup.position.y = roofY;

  // Furniture Drop-In (ONLY on first scene of each floor) + Shimmering Koi Water & Swimming Koi!
  const isContSameFloor = sceneIdx > 0 && isSameFloorContinuous(state.scenes[sceneIdx - 1], sceneObj);
  house3D.floorGroups.forEach((fg, fIdx) => {
    const roomsArr = Object.values(fg.roomsMeta);
    roomsArr.forEach((rm, idx) => {
      if (rm.furnGrp) {
        if (!isContSameFloor && layout === 'build_floor1' && fIdx === 0) {
          const delay = 0.04 + (idx % 6) * 0.05;
          const tPop = clamp((localProg - delay) / 0.26, 0, 1);
          rm.furnGrp.scale.set(1, Math.max(0.01, easeOutBack(tPop)), 1);
          rm.furnGrp.position.y = lerp(0.85, 0, easeOutCubic(tPop));
        } else if (!isContSameFloor && layout === 'build_upper_floor' && (fIdx + 1) === targetFloor) {
          const delay = 0.14 + (idx % 6) * 0.05;
          const tPop = clamp((localProg - delay) / 0.24, 0, 1);
          rm.furnGrp.scale.set(1, Math.max(0.01, easeOutBack(tPop)), 1);
          rm.furnGrp.position.y = lerp(0.90, 0, easeOutCubic(tPop));
        } else {
          rm.furnGrp.scale.set(1, 1, 1);
          rm.furnGrp.position.y = 0;
        }
        rm.furnGrp.traverse(obj => {
          if (obj.userData && obj.userData.isWater && obj.material) {
            obj.material.opacity = 0.78 + 0.08 * Math.sin(localProg * Math.PI * 6);
          }
          if (obj.userData && obj.userData.isKoi) {
            const ph = (obj.userData.koiPhase || 0) + localProg * Math.PI * 2;
            obj.position.x = obj.userData.baseX + Math.sin(ph) * 0.14;
            obj.position.z = obj.userData.baseZ + Math.cos(ph) * 0.10;
            obj.rotation.y = Math.atan2(Math.cos(ph) * 0.14, -Math.sin(ph) * 0.10);
          }
        });
      }
    });
  });

  // Get Camera Pose + Active Spoken Room for Radar Spotlight!
  const camResult = getChainedCameraPoseAndRoom(sceneIdx, localProg);
  const { pose, activeRoom, radarAlpha } = camResult;

  // LOWER FLOOR DIMMING + RADAR SPOTLIGHT DIMMING (makes the active room POP while rest of floor softly fades!)
  if (activeFloorForLabels >= 1) {
    house3D.floorGroups.forEach((fg, idx) => {
      const fNum = idx + 1;
      if (fNum < activeFloorForLabels) {
        // Gently dim lower floors below active floor so upper floor layout stands out crisply!
        fg.wallGroup.traverse(o => { if (o.isMesh) setMeshBrightness(o, 0.42); });
        fg.slab.traverse(o => { if (o.isMesh) setMeshBrightness(o, 0.42); });
        Object.values(fg.roomsMeta).forEach(rm => {
          if (rm.dimTargets) rm.dimTargets.forEach(m => setMeshBrightness(m, 0.40));
        });
      } else if (fNum === activeFloorForLabels && state.radarSpotlight && activeRoom && radarAlpha > 0.02) {
        const dimFactor = lerp(1.0, 0.44, radarAlpha);
        const wallDim = lerp(1.0, 0.62, radarAlpha);
        fg.wallGroup.traverse(o => { if (o.isMesh) setMeshBrightness(o, wallDim); });
        Object.values(fg.roomsMeta).forEach(rm => {
          const isMe = rm === activeRoom;
          const b = isMe ? lerp(1.0, 1.12, radarAlpha) : dimFactor;
          if (rm.dimTargets) rm.dimTargets.forEach(m => setMeshBrightness(m, b));
          if (rm.padMesh) {
            rm.padMesh.material.opacity = isMe ? (0.20 + 0.14 * Math.sin(localProg * Math.PI * 8)) * radarAlpha : 0;
          }
        });
      }
    });
  }

  // Position 3D Radar Light directly over the active room!
  if (house3D.radarLight) {
    if (state.radarSpotlight && activeRoom && radarAlpha > 0.02 && activeFloorForLabels >= 1) {
      house3D.radarLight.intensity = 2.4 * radarAlpha;
      house3D.radarLight.position.set(activeRoom.cx, (activeFloorForLabels - 1) * FLOOR_H + 2.3, activeRoom.cz);
    } else {
      house3D.radarLight.intensity = 0;
    }
  }

  const { lookX, lookY, lookZ, azim, elev, dist } = pose;
  const camX = lookX + dist * Math.cos(elev) * Math.sin(azim);
  const camY = lookY + dist * Math.sin(elev);
  const camZ = lookZ + dist * Math.cos(elev) * Math.cos(azim);

  // v12.0 Sunset / Twilight Lighting (auto Day -> Golden Twilight on closing scenes, or manual toggle!)
  const isClosing = layout === 'ending_assemble' || layout === 'ending_cost_hero' || layout === 'final_house_reveal' || layout === 'price_cta';
  const sunsetT = state.forceSunset
    ? 1.0
    : (isClosing ? easeInOutCubic(clamp(localProg * 1.15, 0, 1)) : 0.0);

  if (house3D.sun && house3D.hemi) {
    const daySun = new THREE.Color(0xffe8c2), duskSun = new THREE.Color(0xff944d);
    house3D.sun.color.copy(daySun).lerp(duskSun, sunsetT);
    house3D.sun.intensity = lerp(1.38, 0.62, sunsetT);
    house3D.sun.position.set(lerp(13, 18, sunsetT), lerp(25, 10, sunsetT), lerp(14, 11, sunsetT));
    const daySky = new THREE.Color(0xfff8eb), duskSky = new THREE.Color(0x52679e);
    house3D.hemi.color.copy(daySky).lerp(duskSky, sunsetT);
    house3D.hemi.intensity = lerp(0.88, 0.52, sunsetT);
    house3D.floorLights.forEach(pl => { pl.intensity = lerp(1.40, 2.75, sunsetT); });
    house3D.windowMeshes.forEach(wm => {
      if (wm && wm.material) {
        wm.material.emissive.setHex(0xffc978);
        wm.material.emissiveIntensity = lerp(0.0, 0.78, sunsetT);
        wm.material.opacity = lerp(0.42, 0.78, sunsetT);
      }
    });
  }

  // v12.0 Hook Wireframe Blueprint Scan Morph (Hero Photo -> Glowing Wireframe -> Solid 3D!)
  const wirePulse = isHookLayout(layout)
    ? Math.sin(clamp((localProg - 0.44) / 0.24, 0, 1) * Math.PI)
    : 0;
  house3D.floorGroups.forEach(fg => {
    fg.wallGroup.traverse(o => {
      if (o.isMesh && o.material && !o.userData.isWindowGlass) {
        o.material.wireframe = wirePulse > 0.52;
      }
    });
  });

  house3D.camera.position.set(camX, camY, camZ);
  house3D.camera.lookAt(lookX, lookY, lookZ);
  house3D.camera.updateMatrixWorld();

  // Run full Post-Processing (SAO + Warm Bloom) ONLY when exporting MP4 (keeps mobile preview 60fps!)
  const usePostFx = state.isExporting && state.postFxOnExport && house3D.composer;
  if (usePostFx) {
    const th = THEMES[state.theme] || THEMES.amber_arch;
    const bgKey = `${state.theme}_${sunsetT > 0.35 ? 'dusk' : 'day'}`;
    if (!house3D.bgTexCache[bgKey]) {
      const bc = document.createElement('canvas');
      bc.width = 64; bc.height = 128;
      const bg = bc.getContext('2d');
      const gr = bg.createLinearGradient(0, 0, 0, 128);
      if (sunsetT > 0.35) {
        gr.addColorStop(0, '#0f172a');
        gr.addColorStop(0.50, '#2a2238');
        gr.addColorStop(1, '#05070e');
      } else {
        gr.addColorStop(0, th.bgTop);
        gr.addColorStop(0.52, th.bgBot);
        gr.addColorStop(1, '#04070d');
      }
      bg.fillStyle = gr; bg.fillRect(0, 0, 64, 128);
      const bTex = new THREE.CanvasTexture(bc);
      if ('colorSpace' in bTex && THREE.SRGBColorSpace) bTex.colorSpace = THREE.SRGBColorSpace;
      house3D.bgTexCache[bgKey] = bTex;
    }
    house3D.scene.background = house3D.bgTexCache[bgKey];
    if (house3D.bloomPass) house3D.bloomPass.strength = lerp(0.20, 0.42, sunsetT);
    try {
      house3D.composer.render();
    } catch (ce) {
      house3D.scene.background = null;
      house3D.renderer.render(house3D.scene, house3D.camera);
    }
  } else {
    house3D.scene.background = null;
    house3D.renderer.render(house3D.scene, house3D.camera);
  }

  const visibleFloorRooms = (activeFloorForLabels >= 1 && house3D.floorGroups[activeFloorForLabels - 1])
    ? Object.values(house3D.floorGroups[activeFloorForLabels - 1].roomsMeta)
    : [];

  return {
    canvas: house3D.canvas,
    azimuthDeg: Math.round(((azim * 180) / Math.PI + 360) % 360),
    zoomPct: Math.round((20 / dist) * 100),
    focusRoomMeta: activeRoom,
    radarAlpha,
    targetFloor,
    activeFloorForLabels,
    visibleFloorRooms
  };
}

