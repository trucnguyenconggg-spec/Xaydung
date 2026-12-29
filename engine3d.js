/* NHÀ 3D AI STUDIO v14.0 — THREE.JS r170 3D ENGINE, ROOMENVIRONMENT & CAMERA DIRECTOR */
/* Procedural Canvas 2D PBR textures are provided by textures-procedural.js (`texCache`, `initProceduralTextures`, `getFloorMaterialMaps`). */

/* ==========================================================================
   THREE.JS 3D ENGINE — ACESFILMIC, PCFSOFTSHADOWMAP & ROOMENVIRONMENT IBL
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
    if (typeof initProceduralTextures === 'function') initProceduralTextures();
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
      renderer.toneMappingExposure = 1.04;
    }
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    const scene = new THREE.Scene();

    // Official Three.js RoomEnvironment + PMREMGenerator for realistic reflections on glass, tiles, dark stone & metal!
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const A = window.THREE_ADDONS || {};
      if (A.RoomEnvironment) {
        const roomEnv = new A.RoomEnvironment();
        const envRT = pmrem.fromScene(roomEnv, 0.04);
        scene.environment = envRT.texture;
        if (typeof roomEnv.dispose === 'function') roomEnv.dispose();
      } else {
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x233044);
        const topPanel = new THREE.Mesh(
          new THREE.PlaneGeometry(24, 24),
          new THREE.MeshBasicMaterial({ color: 0xfff6e5, side: THREE.DoubleSide })
        );
        topPanel.position.set(0, 12, 0); topPanel.rotation.x = Math.PI / 2;
        envScene.add(topPanel);
        const warmPanel = new THREE.Mesh(
          new THREE.PlaneGeometry(16, 10),
          new THREE.MeshBasicMaterial({ color: 0xffdca8, side: THREE.DoubleSide })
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
      }
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.72;
      pmrem.dispose();
    } catch (e) {}

    const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 160);

    // Calibrated Architectural Studio Lighting (-18% exposure/ambient for rich corner & furniture contact shadows)
    const hemi = new THREE.HemisphereLight(0xf1f5fb, 0x2a3548, 0.76);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe8c6, 1.24);
    sun.position.set(13, 24, 14);
    sun.castShadow = true;
    // Optimized 1024x1024 shadow map with tight dynamic frustum -> crisp soft shadows & lag-free MP4 export
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.022;
    sun.shadow.radius = 2.6;
    const d = 11.5;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 58;
    scene.add(sun);

    const coolRim = new THREE.DirectionalLight(0x8eb8ec, 0.46);
    coolRim.position.set(-15, 13, -13);
    scene.add(coolRim);

    const frontFill = new THREE.DirectionalLight(0xfff5e6, 0.22);
    frontFill.position.set(0, 9, 18);
    scene.add(frontFill);

    // Dynamic warm Spotlight tracking the active spoken room
    const radarLight = new THREE.PointLight(0xffe4b0, 0, 12, 1.35);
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

    // Optional Post-Processing Composer (Subtle Warm Bloom — opt-in only; direct PBR render is default for crisp, fast MP4 export)
    try {
      const A = window.THREE_ADDONS || {};
      if (A.EffectComposer && A.RenderPass && A.UnrealBloomPass && A.OutputPass) {
        const composer = new A.EffectComposer(renderer);
        composer.setSize(W, H);
        composer.addPass(new A.RenderPass(scene, camera));
        const bloom = new A.UnrealBloomPass(new THREE.Vector2(W, H), 0.16, 0.34, 0.90);
        composer.addPass(bloom);
        house3D.bloomPass = bloom;
        composer.addPass(new A.OutputPass());
        house3D.composer = composer;
      }
    } catch (pe) {
      house3D.composer = null;
    }

    state.threeReady = true;
    preloadAllFurnitureGlbs();
    return true;
  } catch (e) {
    state.threeReady = false;
    return false;
  }
}

const SHARED_EDGE_MAT = typeof THREE !== 'undefined'
  ? new THREE.LineBasicMaterial({ color: 0x1b222c, transparent: true, opacity: 0.26 })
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
    color: opts.map ? (opts.tint || 0xffffff) : color,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.72,
    metalness: opts.metalness !== undefined ? opts.metalness : 0.03,
    transparent: !!opts.transparent,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    emissive: opts.emissive || 0x000000,
    emissiveIntensity: opts.emissiveIntensity || 0
  };
  if (opts.map) matOpts.map = opts.map;
  if (opts.roughnessMap) matOpts.roughnessMap = opts.roughnessMap;
  if (opts.bumpMap) { matOpts.bumpMap = opts.bumpMap; matOpts.bumpScale = opts.bumpScale !== undefined ? opts.bumpScale : 0.028; }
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
  if (opts.edges && typeof THREE !== 'undefined') {
    const edgeGeo = new THREE.EdgesGeometry(geo);
    const edgeMat = opts.edgeMat || SHARED_EDGE_MAT || new THREE.LineBasicMaterial({ color: 0x1b222c, transparent: true, opacity: 0.26 });
    const lines = new THREE.LineSegments(edgeGeo, edgeMat);
    lines.renderOrder = 2;
    m.add(lines);
  }
  return m;
}

// Helper: Crisp Dark Charcoal Architectural Cutaway Wall Top Cap (standard architectural section maquette!)
function addWallCutCap(parent, x, yTop, z, w, d, capHex) {
  const capCol = capHex || (typeof WALL_CUT_CAP_HEX !== 'undefined' ? WALL_CUT_CAP_HEX : 0x1e242c);
  const cap = makeBox(w + 0.018, 0.062, d + 0.018, capCol, {
    roughness: 0.76,
    metalness: 0.06,
    polyOffset: -2,
    castShadow: false,
    receiveShadow: true
  });
  cap.position.set(x, yTop + 0.031, z);
  cap.userData.isWallCap = true;
  parent.add(cap);
}

// Architectural Exterior Perimeter Wall with Dark-Aluminum Framed Glass Window + Baseboard + Dark Charcoal Top Cap!
function addExteriorWallWithWindow(parent, x, z, len, thick, height, isHoriz, wallColor, trimColor, addWin = true, polyLayer = 0, capColor = null) {
  const pOff = 1 + polyLayer;
  const w = isHoriz ? len : thick;
  const d = isHoriz ? thick : len;
  // Baseboard (len chân tường) for crisp architectural grounding
  const base = makeBox(w + 0.015, 0.12, d + 0.015, trimColor || 0x3b4452, { roughness: 0.78, polyOffset: -1 });
  base.position.set(x, SLAB_H + 0.06, z);
  parent.add(base);

  if (!addWin || len < 1.35 || height < 1.35) {
    const m = makeBox(w, height, d, wallColor, { roughness: 0.80, edges: true, polyOffset: pOff });
    m.position.set(x, SLAB_H + height / 2, z);
    parent.add(m);
    addWallCutCap(parent, x, SLAB_H + height, z, w, d, capColor);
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
    const seg = makeBox(sw, height, sd, wallColor, { roughness: 0.80, edges: true, polyOffset: pOff });
    seg.position.set(sx, SLAB_H + height / 2, sz);
    parent.add(seg);
  });

  // Bottom sill & top header
  const cw = isHoriz ? winW : thick;
  const cd = isHoriz ? thick : winW;
  const sill = makeBox(cw, sillH, cd, wallColor, { roughness: 0.80, edges: true, polyOffset: pOff });
  sill.position.set(x, SLAB_H + sillH / 2, z);
  parent.add(sill);
  const head = makeBox(cw, headH, cd, wallColor, { roughness: 0.80, edges: true, polyOffset: pOff });
  head.position.set(x, SLAB_H + sillH + winH + headH / 2, z);
  parent.add(head);

  // Dark aluminum frame + reflective glass pane
  const gw = isHoriz ? winW - 0.06 : 0.035;
  const gd = isHoriz ? 0.035 : winW - 0.06;
  const glass = makeBox(gw, winH - 0.06, gd, 0x8ec5fc, {
    roughness: 0.06, metalness: 0.58, transparent: true, opacity: 0.44, envMapIntensity: 1.4, castShadow: false
  });
  glass.position.set(x, SLAB_H + sillH + winH / 2, z);
  glass.userData.isWindowGlass = true;
  house3D.windowMeshes.push(glass);
  parent.add(glass);

  const mullion = makeBox(isHoriz ? 0.04 : thick + 0.02, winH, isHoriz ? thick + 0.02 : 0.04, 0x1a202c, { roughness: 0.35, metalness: 0.5 });
  mullion.position.set(x, SLAB_H + sillH + winH / 2, z);
  parent.add(mullion);
  const sillBar = makeBox(isHoriz ? winW + 0.04 : thick + 0.04, 0.045, isHoriz ? thick + 0.04 : winW + 0.04, 0x1a202c, { roughness: 0.35, metalness: 0.4 });
  sillBar.position.set(x, SLAB_H + sillH + 0.02, z);
  parent.add(sillBar);

  addWallCutCap(parent, x, SLAB_H + height, z, w, d, capColor);
}

function addWallWithDoorway(parent, x, z, len, thick, height, isHoriz, wallColor, trimColor, hasDoor = true, polyLayer = 0, capColor = null) {
  const doorW = Math.min(len * 0.38, 0.88);
  const pOff = 1 + polyLayer;
  if (!hasDoor || len < 1.25) {
    const w = isHoriz ? len : thick;
    const d = isHoriz ? thick : len;
    const m = makeBox(w, height, d, wallColor, { roughness: 0.80, edges: true, polyOffset: pOff });
    m.position.set(x, SLAB_H + height / 2, z);
    parent.add(m);
    addWallCutCap(parent, x, SLAB_H + height, z, w, d, capColor);
    return;
  }

  const segLen = Math.max(0.16, (len - doorW) / 2 - 0.04);
  [-1, 1].forEach(side => {
    const offset = side * (doorW / 2 + 0.04 + segLen / 2);
    const sx = isHoriz ? x + offset : x;
    const sz = isHoriz ? z : z + offset;
    const sw = isHoriz ? segLen : thick;
    const sd = isHoriz ? thick : segLen;
    const seg = makeBox(sw, height, sd, wallColor, { roughness: 0.80, edges: true, polyOffset: pOff });
    seg.position.set(sx, SLAB_H + height / 2, sz);
    parent.add(seg);
    addWallCutCap(parent, sx, SLAB_H + height, sz, sw, sd, capColor);
    // Separate non-overlapping dark walnut doorway jamb
    const jOff = side * (doorW / 2 + 0.018);
    const jx = isHoriz ? x + jOff : x;
    const jz = isHoriz ? z : z + jOff;
    const jamb = makeBox(isHoriz ? 0.036 : thick + 0.04, height + 0.01, isHoriz ? thick + 0.04 : 0.036, 0x5c3e28, { roughness: 0.55, polyOffset: -2 });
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
  if (placeNormalizedGlb(parent, 'plant', x, y, z, 0.68 * sc, 0.98 * sc, 0.68 * sc, (x * 1.7 + z) % (Math.PI * 2))) {
    return;
  }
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
// Soft Contact Shadow plane under furniture feet (grounded look, ultra-lightweight for mobile)
function addContactShadow(parent, x, y, z, w, d, opacity = 0.34) {
  if (!texCache || !texCache.contactShadow) return;
  const mat = new THREE.MeshBasicMaterial({
    map: texCache.contactShadow,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(0.2, w * 1.18), Math.max(0.2, d * 1.18)), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y + 0.008, z);
  m.renderOrder = 1;
  parent.add(m);
}

function populateDetailedRoom(parent, key, cx, cz, rw, rd, roomCtx = {}) {
  // Furniture feet sit ABOVE the floor-finish layer (slab + layerY + floorTop thickness ≈ 0.23) so wood/tile never swallows beds & cabinets
  const y0 = SLAB_H + 0.06;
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
    const paved = makeBox(rw * 0.96, 0.04, rd * 0.96, 0xb8c0ca, { map: texCache.stone, bumpMap: texCache.stoneBump, castShadow: false, polyOffset: -2 });
    paved.position.set(cx, y0 + 0.02, cz);
    parent.add(paved);
    // Low boundary fence wall at rear (-Z) + crisp dark charcoal wall cut cap
    const rearWall = makeBox(rw * 0.94, 0.85, 0.09, 0xd4d9df, { roughness: 0.78, edges: true });
    rearWall.position.set(cx, y0 + 0.425, cz - rd * 0.44);
    parent.add(rearWall);
    addWallCutCap(parent, cx, y0 + 0.85, cz - rd * 0.44, rw * 0.94, 0.09);
    addPottedPlant(parent, cx - rw * 0.34, y0 + 0.04, cz - rd * 0.24, 0.72);
    addPottedPlant(parent, cx + rw * 0.34, y0 + 0.04, cz - rd * 0.24, 0.68);
    return;
  }

  if (key === 'koi_pond') {
    const paved = makeBox(rw * 0.96, 0.04, rd * 0.96, 0xc2c8d0, { map: texCache.stone, castShadow: false, polyOffset: -2 });
    paved.position.set(cx, y0 + 0.02, cz);
    parent.add(paved);
    addKoiPond(cx, cz, Math.max(0.7, rw * 0.72), Math.max(0.6, rd * 0.68));
    addLushTree(parent, cx + rw * 0.38, y0, cz - rd * 0.34, 0.62);
    addPottedPlant(parent, cx - rw * 0.38, y0, cz + rd * 0.34, 0.72);
    return;
  }

  if (key === 'parking') {
    const paved = makeBox(rw * 0.96, 0.04, rd * 0.96, 0xbcc4ce, { map: texCache.stone, bumpMap: texCache.stoneBump, bumpScale: 0.03, roughness: 0.84, castShadow: false, polyOffset: -2 });
    paved.position.set(cx, y0 + 0.02, cz);
    parent.add(paved);
    const bay = makeBox(rw * 0.84, 0.045, rd * 0.84, 0x8592a2, { roughness: 0.92, castShadow: false, polyOffset: -3 });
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
    // Clean front courtyard greenery + stone stepping path (NEVER spawns Koi pond unless key is 'koi_pond'!)
    const paved = makeBox(rw * 0.86, 0.04, rd * 0.86, 0xc2c8d0, {
      map: texCache.stone,
      roughnessMap: texCache.stoneRoughness,
      bumpMap: texCache.stoneBump,
      roughness: 1.0,
      castShadow: false,
      polyOffset: -2
    });
    paved.position.set(cx, y0 + 0.02, cz);
    parent.add(paved);
    addLushTree(parent, cx - rw * 0.36, y0, cz - rd * 0.24, clamp(s * 0.34, 0.45, 0.76));
    addLushTree(parent, cx + rw * 0.36, y0, cz + rd * 0.22, clamp(s * 0.30, 0.42, 0.70));
    addPottedPlant(parent, cx - rw * 0.34, y0 + 0.04, cz + rd * 0.30, 0.72);
    return;
  } else if (key === 'atrium') {
    // Architectural Skylight Atrium (Giếng trời) — pebble bed, stepping stones & indoor green tree
    const bed = makeBox(rw * 0.86, 0.05, rd * 0.86, 0xcbd5e1, {
      map: texCache.stone,
      roughnessMap: texCache.stoneRoughness,
      roughness: 1.0,
      castShadow: false,
      polyOffset: -2
    });
    bed.position.set(cx, y0 + 0.025, cz);
    parent.add(bed);
    const frame = makeBox(rw * 0.90, 0.08, rd * 0.90, 0x3f4a5a, { roughness: 0.75, polyOffset: 1 });
    frame.position.set(cx, y0 + 0.03, cz);
    parent.add(frame);
    addLushTree(parent, cx, y0 + 0.04, cz, clamp(s * 0.42, 0.56, 0.90));
    addPottedPlant(parent, cx - rw * 0.28, y0 + 0.04, cz + rd * 0.24, 0.65);
    return;
  } else if (key === 'lobby') {
    const stepW = Math.min(rw * 0.80, 2.3);
    for (let i = 0; i < 3; i++) {
      const step = makeBox(stepW + (2 - i) * 0.18, 0.09, 0.24, i % 2 === 0 ? 0xd0d5dc : 0xbec5ce, { edges: true });
      step.position.set(cx, y0 + 0.045 + i * 0.085, cz + rd * 0.34 - i * 0.20);
      parent.add(step);
      const led = makeBox(stepW + (2 - i) * 0.14, 0.015, 0.02, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.85, castShadow: false });
      led.position.set(cx, y0 + 0.08 + i * 0.085, cz + rd * 0.34 - i * 0.20 + 0.125);
      parent.add(led);
    }
    const deck = makeBox(rw * 0.88, 0.24, rd * 0.56, 0xc2c8d0, { map: texCache.stone, roughnessMap: texCache.stoneRoughness, roughness: 1.0 });
    deck.position.set(cx, y0 + 0.12, cz - rd * 0.12);
    parent.add(deck);
    const colH = 1.72;
    [-1, 1].forEach(side => {
      const colX = cx + side * (rw * 0.34), colZ = cz + rd * 0.10;
      const shaft = makeBox(0.18, colH, 0.18, 0xd8dde3, { edges: true });
      shaft.position.set(colX, y0 + 0.24 + colH / 2, colZ);
      parent.add(shaft);
      const sconce = makeBox(0.08, 0.16, 0.08, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.9 });
      sconce.position.set(colX, y0 + 1.22, colZ + 0.10);
      parent.add(sconce);
      addPottedPlant(parent, colX + side * 0.18, y0 + 0.24, colZ + 0.16, 0.78);
    });
    const canopy = makeBox(rw * 0.86, 0.14, rd * 0.52, 0x263140, { edges: true });
    canopy.position.set(cx, y0 + 0.24 + colH + 0.07, cz - rd * 0.05);
    parent.add(canopy);
    const doorW = Math.min(rw * 0.52, 1.35);
    const frame = makeBox(doorW, 1.48, 0.09, 0x5c3e28, { edges: true });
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
      const tread = makeBox(flW, 0.052, stepD * 0.82, 0x9b6b43, { roughness: 0.48, edges: true });
      tread.position.set(cx - rw * 0.20, ty, cz + rd * 0.32 - i * stepD);
      parent.add(tread);
    }
    const landY = y0 + maxStepH * 0.54;
    const land = makeBox(rw * 0.78, 0.07, rd * 0.18, 0x9b6b43, { edges: true });
    land.position.set(cx, landY, cz - rd * 0.32);
    parent.add(land);
    for (let i = 0; i < numSteps; i++) {
      const ty = landY + stepH * (i + 1) * 0.44;
      const tread = makeBox(flW, 0.052, stepD * 0.82, 0x875a36, { roughness: 0.48, edges: true });
      tread.position.set(cx + rw * 0.20, ty, cz - rd * 0.22 + i * stepD);
      parent.add(tread);
    }
    const rail = makeBox(0.032, maxStepH * 0.72, rd * 0.64, 0x8fb8cc, { transparent: true, opacity: 0.32, roughness: 0.06, metalness: 0.22, envMapIntensity: 1.5, castShadow: false });
    rail.position.set(cx, y0 + maxStepH * 0.46, cz + rd * 0.02);
    parent.add(rail);
    const topBar = makeBox(0.048, 0.038, rd * 0.64, 0x3b281c, { roughness: 0.42 });
    topBar.position.set(cx, y0 + maxStepH * 0.82, cz + rd * 0.02);
    parent.add(topBar);
    addPottedPlant(parent, cx, y0, cz + rd * 0.24, 0.65);
  } else if (key === 'living') {
    // High-contrast architectural living room: slate-greige woven rug, charcoal sofa, cognac leather pillows, dark walnut table & TV wall
    const rug = makeBox(rw * 0.66, 0.025, rd * 0.64, 0x9ba3ad, { roughness: 0.94, castShadow: false, polyOffset: -2 });
    rug.position.set(cx, y0 + 0.015, cz);
    parent.add(rug);

    const sofaD = Math.min(rd * 0.60, 2.05);
    const sofaW = Math.min(rw * 0.28, 0.72);
    const sx = cx - rw * 0.22;
    addContactShadow(parent, sx, y0, cz, sofaW + 0.18, sofaD + 0.12, 0.38);
    if (!placeNormalizedGlb(parent, 'sofa', sx, y0, cz, sofaW * 1.15, 0.72, sofaD, Math.PI / 2)) {
      const baseSofa = makeBox(sofaW, 0.16, sofaD, 0x3d4654, { map: texCache.fabric, tint: 0x3d4654, bumpMap: texCache.fabricBump, bumpScale: 0.015, roughness: 0.86, round: 0.035 });
      baseSofa.position.set(sx, y0 + 0.10, cz);
      parent.add(baseSofa);
      for (let c = -1; c <= 1; c++) {
        const cush = makeBox(sofaW * 0.90, 0.15, sofaD * 0.30, 0x525d6d, { map: texCache.fabric, tint: 0x525d6d, bumpMap: texCache.fabricBump, bumpScale: 0.014, roughness: 0.90, round: 0.045 });
        cush.position.set(sx + 0.03, y0 + 0.24, cz + c * (sofaD * 0.32));
        parent.add(cush);
        const pil = makeBox(0.09, 0.22, 0.24, c === 0 ? 0x9e5830 : (c === -1 ? 0x8b4d2b : 0xd8cfc4), { roughness: 0.72, round: 0.035 });
        pil.position.set(sx - sofaW * 0.22, y0 + 0.40, cz + c * (sofaD * 0.30));
        pil.rotation.z = -0.22;
        parent.add(pil);
      }
      const back = makeBox(0.18, 0.56, sofaD, 0x38414e, { roughness: 0.84, round: 0.05 });
      back.position.set(sx - sofaW * 0.42, y0 + 0.31, cz);
      parent.add(back);
      const chaise = makeBox(sofaW * 1.32, 0.28, sofaW * 0.82, 0x4d5767, { roughness: 0.86, round: 0.05 });
      chaise.position.set(cx - rw * 0.10, y0 + 0.16, cz + sofaD * 0.35);
      parent.add(chaise);
    }

    const tblR = clamp(Math.min(rw, rd) * 0.15, 0.24, 0.44);
    addContactShadow(parent, cx + rw * 0.04, y0, cz - rd * 0.02, tblR * 2.2, tblR * 2.2, 0.32);
    if (!placeNormalizedGlb(parent, 'coffee_table', cx + rw * 0.04, y0, cz - rd * 0.02, tblR * 2.1, 0.38, tblR * 2.8, Math.PI / 2)) {
      const tblTop = makeCyl(tblR, tblR, 0.05, 0x4e3522, { roughness: 0.36, envMapIntensity: 1.0 });
      tblTop.position.set(cx + rw * 0.04, y0 + 0.25, cz - rd * 0.02);
      parent.add(tblTop);
      const tblBase = makeCyl(tblR * 0.45, tblR * 0.55, 0.22, 0x1e2530, { roughness: 0.45, metalness: 0.35 });
      tblBase.position.set(cx + rw * 0.04, y0 + 0.12, cz - rd * 0.02);
      parent.add(tblBase);
    }

    const tvX = cx + rw * 0.35;
    if (!placeNormalizedGlb(parent, 'cabinet', tvX, y0, cz, Math.min(0.36, rw * 0.16), 0.42, sofaD * 0.72, -Math.PI / 2)) {
      const tvCab = makeBox(Math.min(0.28, rw * 0.14), 0.26, sofaD * 0.78, 0x5c3e28, { roughness: 0.55, round: 0.025 });
      tvCab.position.set(tvX, y0 + 0.22, cz);
      parent.add(tvCab);
    }
    const tvLed = makeBox(0.04, 0.03, sofaD * 0.74, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.85, castShadow: false });
    tvLed.position.set(tvX - 0.06, y0 + 0.08, cz);
    parent.add(tvLed);
    for (let sl = -3; sl <= 3; sl++) {
      const slat = makeBox(0.04, 1.15, 0.05, 0x4e3320, { roughness: 0.60 });
      slat.position.set(tvX + 0.10, y0 + 0.78, cz + sl * (sofaD * 0.11));
      parent.add(slat);
    }
    const tvScr = makeBox(0.04, 0.62, sofaD * 0.56, 0x0b111d, { roughness: 0.06, metalness: 0.68, envMapIntensity: 1.5 });
    tvScr.position.set(tvX + 0.05, y0 + 0.78, cz);
    parent.add(tvScr);

    addWarmLamp(parent, sx - 0.04, y0, cz - sofaD * 0.48, 0.84);
    addPottedPlant(parent, tvX - 0.05, y0, cz + sofaD * 0.44, 0.72);
  } else if (key === 'kitchen') {
    const cD = Math.min(0.48, rd * 0.26);
    const cW = rw * 0.80;
    // Matte warm greige-taupe handleless cabinets contrasting cleanly with bright tiled floor
    const counter = makeBox(cW, 0.62, cD, 0xbdb6ac, { roughness: 0.62, edges: true });
    counter.position.set(cx, y0 + 0.31, cz - rd * 0.34);
    parent.add(counter);
    // Dark charcoal veined architectural stone countertop!
    const topStone = makeBox(cW + 0.03, 0.058, cD + 0.05, 0xffffff, {
      map: texCache.darkStone || texCache.marble,
      roughnessMap: texCache.darkStoneRoughness || texCache.marbleRoughness,
      bumpMap: texCache.marbleBump,
      bumpScale: 0.01,
      roughness: 1.0,
      metalness: 0.08,
      envMapIntensity: 1.35
    });
    topStone.position.set(cx, y0 + 0.642, cz - rd * 0.34);
    parent.add(topStone);
    const stove = makeBox(Math.min(0.46, cW * 0.28), 0.02, cD * 0.62, 0x0b1019, { roughness: 0.05, metalness: 0.75, envMapIntensity: 1.6 });
    stove.position.set(cx - cW * 0.18, y0 + 0.678, cz - rd * 0.34);
    parent.add(stove);
    const sink = makeBox(Math.min(0.42, cW * 0.24), 0.02, cD * 0.58, 0x94a3b8, { roughness: 0.22, metalness: 0.72, envMapIntensity: 1.4 });
    sink.position.set(cx + cW * 0.20, y0 + 0.678, cz - rd * 0.34);
    parent.add(sink);
    const kLed = makeBox(cW * 0.88, 0.025, 0.04, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.82, castShadow: false });
    kLed.position.set(cx, y0 + 1.05, cz - rd * 0.34 - cD * 0.32);
    parent.add(kLed);

    // Dining table & chairs: real GLB models with automatic procedural fallback
    const dtW = Math.min(rw * 0.54, 1.56), dtD = Math.min(rd * 0.34, 0.90);
    const dtx = cx, dtz = cz + rd * 0.16;
    addContactShadow(parent, dtx, y0, dtz, dtW + 0.24, dtD + 0.36, 0.36);
    if (!placeNormalizedGlb(parent, 'dining_table', dtx, y0, dtz, dtW, 0.62, dtD, 0)) {
      const topTbl = makeBox(dtW, 0.06, dtD, 0xffffff, {
        map: texCache.darkStone || texCache.marble,
        roughnessMap: texCache.darkStoneRoughness || texCache.marbleRoughness,
        roughness: 1.0,
        metalness: 0.08,
        envMapIntensity: 1.35,
        round: 0.02
      });
      topTbl.position.set(dtx, y0 + 0.54, dtz);
      parent.add(topTbl);
      const vase = makeCyl(0.05, 0.06, 0.16, 0xe2e8f0, { roughness: 0.28 });
      vase.position.set(dtx, y0 + 0.64, dtz);
      parent.add(vase);
      [-1, 1].forEach(lx => {
        [-1, 1].forEach(lz => {
          const leg = makeCyl(0.028, 0.022, 0.52, 0x3b281c, { seg: 8 });
          leg.position.set(dtx + lx * (dtW * 0.42), y0 + 0.26, dtz + lz * (dtD * 0.40));
          parent.add(leg);
        });
      });
    }
    for (let i = -1; i <= 1; i++) {
      [-1, 1].forEach(side => {
        const chx = dtx + i * (dtW * 0.32);
        const chz = dtz + side * (dtD * 0.60);
        if (!placeNormalizedGlb(parent, 'dining_chair', chx, y0, chz, 0.34, 0.68, 0.34, side > 0 ? Math.PI : 0)) {
          const seat = makeBox(0.24, 0.045, 0.24, 0x6b645c, { roughness: 0.78, round: 0.018 });
          seat.position.set(chx, y0 + 0.32, chz);
          parent.add(seat);
          const back = makeBox(0.24, 0.28, 0.04, 0x563925, { roughness: 0.58, round: 0.015 });
          back.position.set(chx, y0 + 0.46, chz + side * 0.10);
          parent.add(back);
          const cLeg = makeBox(0.16, 0.30, 0.16, 0x3f2b1d);
          cLeg.position.set(chx, y0 + 0.15, chz);
          parent.add(cLeg);
        }
      });
    }
  } else if (key === 'master' || key === 'bedroom1' || key === 'bedroom2' || key === 'bedroom3') {
    // Rich contrasting neutral/earth bedding palettes over deep warm walnut wood flooring!
    const bedW = Math.min(rw * 0.52, 1.66);
    const bedD = Math.min(rd * 0.56, 1.86);
    const bx = cx - rw * 0.06, bz = cz;
    const rug = makeBox(bedW + 0.50, 0.02, bedD + 0.35, 0x9ea3aa, { roughness: 0.94, castShadow: false, polyOffset: -2 });
    rug.position.set(bx, y0 + 0.012, bz + 0.08);
    parent.add(rug);
    addContactShadow(parent, bx, y0, bz, bedW + 0.22, bedD + 0.22, 0.40);
    if (!placeNormalizedGlb(parent, 'bed', bx, y0, bz, bedW + 0.12, 0.92, bedD + 0.12, 0)) {
      const frame = makeBox(bedW + 0.10, 0.20, bedD + 0.10, 0x4f3524, { roughness: 0.58, round: 0.03 });
      frame.position.set(bx, y0 + 0.11, bz);
      parent.add(frame);
      const head = makeBox(bedW + 0.22, 0.84, 0.10, 0x38251a, { roughness: 0.62, round: 0.035 });
      head.position.set(bx, y0 + 0.42, bz - bedD * 0.50);
      parent.add(head);
      const hLed = makeBox(bedW + 0.16, 0.03, 0.03, 0xfef3c7, { emissive: 0xf59e0b, emissiveIntensity: 0.82, castShadow: false });
      hLed.position.set(bx, y0 + 0.85, bz - bedD * 0.50);
      parent.add(hLed);
      const mat = makeBox(bedW, 0.16, bedD, 0xeef1f5, { roughness: 0.85, round: 0.05 });
      mat.position.set(bx, y0 + 0.28, bz);
      parent.add(mat);
      const col = key === 'master' ? 0x8f5230 : (key === 'bedroom1' ? 0x4a5568 : (key === 'bedroom2' ? 0x3d5c49 : 0x735547));
      const blanket = makeBox(bedW + 0.04, 0.11, bedD * 0.58, col, { map: texCache.fabric, tint: col, bumpMap: texCache.fabricBump, bumpScale: 0.014, roughness: 0.90, round: 0.04 });
      blanket.position.set(bx, y0 + 0.35, bz + bedD * 0.20);
      parent.add(blanket);
      const runnerCol = key === 'bedroom1' ? 0x935330 : (key === 'bedroom2' ? 0x2d4034 : 0x3a281d);
      const runner = makeBox(bedW + 0.06, 0.04, bedD * 0.16, runnerCol, { roughness: 0.82 });
      runner.position.set(bx, y0 + 0.41, bz + bedD * 0.36);
      parent.add(runner);
      [-0.24, 0.24].forEach(off => {
        const pil = makeBox(bedW * 0.38, 0.13, 0.26, 0xf8fafc, { roughness: 0.85, round: 0.045 });
        pil.position.set(bx + bedW * off, y0 + 0.43, bz - bedD * 0.31);
        pil.rotation.x = 0.18;
        parent.add(pil);
      });
    }
    addWarmLamp(parent, bx - bedW * 0.58 - 0.08, y0, bz - bedD * 0.34, 0.52);
    if (key === 'master') addWarmLamp(parent, bx + bedW * 0.58 + 0.06, y0, bz - bedD * 0.34, 0.52);
    addContactShadow(parent, cx + rw * 0.34, y0, cz, Math.min(0.46, rw * 0.22), rd * 0.62, 0.36);
    if (!placeNormalizedGlb(parent, 'shelf', cx + rw * 0.34, y0, cz, Math.min(0.44, rw * 0.20), 1.36, rd * 0.56, -Math.PI / 2)) {
      const ward = makeBox(Math.min(0.40, rw * 0.18), 1.38, rd * 0.58, 0x9aa2ad, { roughness: 0.68, edges: true });
      ward.position.set(cx + rw * 0.34, y0 + 0.69, cz);
      parent.add(ward);
    }
    // Work desk + chair (every bedroom: bed + wardrobe + desk)
    const deskW = Math.min(1.05, rw * 0.40), deskD = 0.46;
    const deskX = cx - rw * 0.24, deskZ = cz + rd * 0.5 - deskD / 2 - 0.12;
    addContactShadow(parent, deskX, y0, deskZ, deskW + 0.12, deskD + 0.16, 0.30);
    const deskTop = makeBox(deskW, 0.04, deskD, 0xd6c3a3, { roughness: 0.55, round: 0.01 });
    deskTop.position.set(deskX, y0 + 0.74, deskZ);
    parent.add(deskTop);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const leg = makeBox(0.04, 0.72, 0.04, 0x3f3f46, { roughness: 0.5 });
      leg.position.set(deskX + sx * (deskW / 2 - 0.04), y0 + 0.36, deskZ + sz * (deskD / 2 - 0.04));
      parent.add(leg);
    });
    const chairSeat = makeBox(0.40, 0.06, 0.40, 0x334155, { roughness: 0.8, round: 0.02 });
    chairSeat.position.set(deskX, y0 + 0.44, deskZ - deskD / 2 - 0.30);
    parent.add(chairSeat);
    const chairBack = makeBox(0.40, 0.44, 0.05, 0x334155, { roughness: 0.8, round: 0.02 });
    chairBack.position.set(deskX, y0 + 0.70, deskZ - deskD / 2 - 0.50);
    parent.add(chairBack);
  } else if (key === 'wc1' || key === 'wc2') {
    const vanW = rw * 0.44, vanD = Math.min(0.36, rd * 0.26);
    // Warm walnut floating vanity + dark charcoal stone top!
    const van = makeBox(vanW, 0.50, vanD, 0x6b4b34, { roughness: 0.58, edges: true });
    van.position.set(cx - rw * 0.18, y0 + 0.25, cz - rd * 0.28);
    parent.add(van);
    const vanTop = makeBox(vanW + 0.02, 0.042, vanD + 0.02, 0xffffff, {
      map: texCache.darkStone || texCache.marble,
      roughnessMap: texCache.darkStoneRoughness || texCache.marbleRoughness,
      roughness: 1.0,
      metalness: 0.08,
      envMapIntensity: 1.35
    });
    vanTop.position.set(cx - rw * 0.18, y0 + 0.52, cz - rd * 0.28);
    parent.add(vanTop);
    const basin = makeCyl(0.14, 0.11, 0.08, 0xf8fafc, { roughness: 0.14, metalness: 0.08 });
    basin.position.set(cx - rw * 0.18, y0 + 0.58, cz - rd * 0.28);
    parent.add(basin);
    const mirror = makeBox(rw * 0.36, 0.42, 0.03, 0xe2e8f0, { emissive: 0xfef3c7, emissiveIntensity: 0.50, roughness: 0.05, metalness: 0.8, envMapIntensity: 1.7 });
    mirror.position.set(cx - rw * 0.18, y0 + 0.96, cz - rd * 0.40);
    parent.add(mirror);
    const toilet = makeCyl(0.14, 0.12, 0.34, 0xf8fafc, { roughness: 0.16, metalness: 0.05 });
    toilet.position.set(cx - rw * 0.20, y0 + 0.17, cz + rd * 0.18);
    parent.add(toilet);
    if (key === 'wc2' && rw > 1.2) {
      const tub = makeBox(rw * 0.42, 0.40, rd * 0.64, 0xf1f5f9, { roughness: 0.14, metalness: 0.08, envMapIntensity: 1.35, round: 0.08 });
      tub.position.set(cx + rw * 0.22, y0 + 0.20, cz + rd * 0.06);
      parent.add(tub);
    } else {
      const shower = makeBox(rw * 0.40, 1.25, rd * 0.50, 0x93c5fd, { transparent: true, opacity: 0.30, roughness: 0.06, metalness: 0.24, envMapIntensity: 1.6 });
      shower.position.set(cx + rw * 0.22, y0 + 0.625, cz + rd * 0.12);
      parent.add(shower);
    }
  } else if (key === 'lounge') {
    // Cozy family lounge / Sinh hoạt chung (Deep moss green sofa + dark walnut table)
    const rug = makeBox(rw * 0.62, 0.02, rd * 0.60, 0x9aa2ab, { roughness: 0.94, castShadow: false, polyOffset: -2 });
    rug.position.set(cx, y0 + 0.014, cz);
    parent.add(rug);
    const sw = Math.min(rw * 0.56, 1.45), sd = Math.min(rd * 0.28, 0.62);
    addContactShadow(parent, cx, y0, cz - rd * 0.16, sw + 0.16, sd + 0.16, 0.36);
    if (!placeNormalizedGlb(parent, 'sofa', cx, y0, cz - rd * 0.16, sw, 0.68, sd * 1.15, 0)) {
      const sofa = makeBox(sw, 0.26, sd, 0x3e5c4a, { map: texCache.fabric, tint: 0x3e5c4a, bumpMap: texCache.fabricBump, bumpScale: 0.014, roughness: 0.88, round: 0.05 });
      sofa.position.set(cx, y0 + 0.15, cz - rd * 0.16);
      parent.add(sofa);
      const sBack = makeBox(sw, 0.48, 0.14, 0x314a3b, { roughness: 0.85, round: 0.045 });
      sBack.position.set(cx, y0 + 0.28, cz - rd * 0.16 - sd * 0.42);
      parent.add(sBack);
    }
    const cTbl = makeCyl(clamp(s * 0.16, 0.22, 0.36), clamp(s * 0.16, 0.22, 0.36), 0.24, 0x543824, { roughness: 0.45 });
    cTbl.position.set(cx, y0 + 0.13, cz + rd * 0.14);
    parent.add(cTbl);
    addWarmLamp(parent, cx - sw * 0.46, y0, cz - rd * 0.18, 0.72);
    addPottedPlant(parent, cx + sw * 0.46, y0, cz + rd * 0.18, 0.68);
  } else if (key === 'common') {
    const aw = rw * 0.50, ad = Math.min(0.42, rd * 0.24), az = cz - rd * 0.32;
    addContactShadow(parent, cx, y0, az, aw + 0.14, ad + 0.18, 0.34);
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
    if (obj.userData && obj.userData.isGlbAsset) {
      // Shared geometry & textures live in glbModelCache; only dispose per-instance cloned material shell
      if (obj.material && obj.userData.ownsClonedMat) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m && m.dispose());
        else obj.material.dispose();
      }
      return;
    }
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach(m => { if (m && m !== SHARED_EDGE_MAT) m.dispose(); });
      } else if (obj.material !== SHARED_EDGE_MAT) {
        obj.material.dispose();
      }
    }
  });
}

function getRoomsForFloor(f) {
  if (state.floorLayouts[f] && state.floorLayouts[f].length) {
    return state.floorLayouts[f];
  }
  const tpl = ARCH_TEMPLATES[state.archStyle] || ARCH_TEMPLATES.townhouse_atrium;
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
  const lw = clamp(Number(state.landWidth) || 5, 3.5, 25);
  const ld = clamp(Number(state.landDepth) || 20, 6, 35);
  const maxDim = Math.max(lw, ld);
  const scaleM = 10.6 / maxDim;
  const worldW = lw * scaleM;
  const worldD = ld * scaleM;
  house3D.worldW = worldW;
  house3D.worldD = worldD;
  house3D.scaleM = scaleM;

  // 1. SLEEK THIN ARCHITECTURAL PLINTH (Studio Display Maquette Base receiving soft shadows!)
  const landGroup = new THREE.Group();
  const houseFootW = worldW * 0.94;
  const houseFootD = worldD * 0.94;
  const plinthW = houseFootW + 3.2;
  const plinthD = houseFootD + 3.2;

  // Thin elevated matte architectural concrete/stone plinth top receiving soft directional shadows
  const plinthTop = makeBox(plinthW, 0.16, plinthD, th.plinthHex || 0xcbd5e1, {
    map: texCache.plinth,
    tint: th.plinthHex || 0xd4dde8,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.65,
    castShadow: false,
    receiveShadow: true,
    round: 0.04
  });
  plinthTop.position.y = -0.10;
  landGroup.add(plinthTop);

  // Subtle recessed dark-slate architectural plinth shadow skirt underneath
  const plinthSkirt = makeBox(plinthW - 0.34, 0.12, plinthD - 0.34, 0x1e293b, {
    roughness: 0.88,
    castShadow: false,
    receiveShadow: false
  });
  plinthSkirt.position.y = -0.24;
  landGroup.add(plinthSkirt);

  // Wide subtle soft-shadow catcher plane surrounding the plinth for grounded studio depth
  const shadowCatcher = new THREE.Mesh(
    new THREE.PlaneGeometry(plinthW + 10, plinthD + 10),
    new THREE.ShadowMaterial({ opacity: 0.34 })
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = -0.295;
  shadowCatcher.receiveShadow = true;
  landGroup.add(shadowCatcher);

  // Subtle architectural lot boundary hairline directly under house footprint
  const hw = (houseFootW + 0.16) / 2, hd = (houseFootD + 0.16) / 2;
  const bPts = [
    new THREE.Vector3(-hw, -0.015, -hd),
    new THREE.Vector3(hw, -0.015, -hd),
    new THREE.Vector3(hw, -0.015, hd),
    new THREE.Vector3(-hw, -0.015, hd)
  ];
  landGroup.add(new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(bPts),
    new THREE.LineBasicMaterial({ color: th.accentHex, transparent: true, opacity: 0.55 })
  ));
  house3D.root.add(landGroup);
  house3D.landGroup = landGroup;

  // Dynamically tighten sun shadow frustum around the plinth for sharp shadows at lightweight 1024 resolution
  if (house3D.sun && house3D.sun.shadow && house3D.sun.shadow.camera) {
    const bound = Math.max(plinthW, plinthD) * 0.72 + (clamp(parseInt(state.floors, 10) || 2, 1, 3) * 1.3);
    const sc = house3D.sun.shadow.camera;
    sc.left = -bound; sc.right = bound; sc.top = bound; sc.bottom = -bound;
    sc.updateProjectionMatrix();
  }

  // 2. BUILD FLOORS 1..N WITH OPEN 2-SIDE CUTAWAY WALLS
  const nFloors = clamp(parseInt(state.floors, 10) || 2, 1, 3);
  const houseW = worldW * 0.94;
  const houseD = worldD * 0.94;
  const wt = 0.11;
  const wh = FLOOR_H - SLAB_H;
  const wallCapHex = th.wallCapHex || (typeof WALL_CUT_CAP_HEX !== 'undefined' ? WALL_CUT_CAP_HEX : 0x1e242c);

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

    const warmLight = new THREE.PointLight(0xffd79e, 0.86, 18, 1.5);
    warmLight.position.set(0, FLOOR_H * 0.78, 0);
    fGroup.add(warmLight);
    house3D.floorLights.push(warmLight);

    const rooms = getRoomsForFloor(f);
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
      const masterSlab = makeBox(bw, SLAB_H * 0.85, bd, 0x334155, { roughness: 0.88, edges: true, polyOffset: 4 });
      masterSlab.position.set(bcx, SLAB_H * 0.36 - 0.05, bcz);
      slabGroup.add(masterSlab);
    }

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
      if (rKeyRaw === 'common' && highestAltarFloor > 0 && f < highestAltarFloor) {
        rKeyRaw = 'lounge';
      }
      let rKey = (f >= 2 && rKeyRaw === 'garden') ? 'terrace' : rKeyRaw;
      const centerZNorm = (Number(rm.z) || 0) + (Number(rm.d) || 0) * 0.5;
      if (f === 1 && (rKey === 'garden' || rKey === 'terrace') && (centerZNorm < 0.32 || /sân sau/i.test(rm.label || ''))) {
        rKey = 'backyard';
      }
      if (f >= 2 && rKey === 'terrace' && hasFrontTerrace && centerZNorm < 0.36 && !/ban công/i.test(rm.label || '')) {
        rKey = 'laundry';
      }
      const cat = ROOM_CATALOG[rKey];

      let nx = clamp(rm.x, 0, 0.94), nz = clamp(rm.z, 0, 0.94);
      let nw = clamp(rm.w, 0.08, 1.0), nd = clamp(rm.d, 0.08, 1.0);
      if (rKey === 'garden' && nw * nd > 0.62) {
        nz = Math.max(nz, 0.72);
        nd = Math.min(nd, 1.0 - nz);
      }

      const rw = Math.max(0.45, nw * houseW);
      const rd = Math.max(0.45, nd * houseD);
      const cx = (nx * houseW - houseW / 2) + rw / 2;
      const cz = (nz * houseD - houseD / 2) + rd / 2;

      const isOpen = !!cat.open;
      const layerY = isOpen ? (-0.032 + rIdx * 0.004) : (0.004 + rIdx * 0.002);

      const slabH = isOpen ? SLAB_H * 0.72 : SLAB_H;
      const slab = makeBox(rw, slabH, rd, 0x2b3340, { roughness: 0.86, polyOffset: 2 });
      slab.position.set(cx, slabH / 2 + layerY, cz);
      slabGroup.add(slab);

      // Procedural PBR floor material (map + roughnessMap + bumpMap) reacting with RoomEnvironment!
      const pbrFloor = typeof getFloorMaterialMaps === 'function'
        ? getFloorMaterialMaps(cat.tex)
        : { map: texCache[cat.tex] || texCache.tile, roughness: 0.65, envMapIntensity: 0.9 };
      const floorTop = makeBox(rw - 0.02, 0.025, rd - 0.02, 0xffffff, {
        ...pbrFloor,
        castShadow: false,
        receiveShadow: true,
        polyOffset: -1 - rIdx
      });
      floorTop.position.set(cx, slabH + layerY + 0.015, cz);
      slabGroup.add(floorTop);

      // Soft golden room floor highlight + glowing 4-edge floor perimeter border!
      const pad = makeBox(rw - 0.12, 0.026, rd - 0.12, 0xf5c451, {
        transparent: true,
        opacity: 0.0,
        emissive: 0xf5c451,
        emissiveIntensity: 0.65,
        castShadow: false,
        receiveShadow: false
      });
      pad.position.set(cx, slabH + layerY + 0.036, cz);
      pad.userData.isFloorGlow = true;
      slabGroup.add(pad);

      const padBorderMat = new THREE.MeshStandardMaterial({
        color: 0xf5c451,
        emissive: 0xf5c451,
        emissiveIntensity: 1.55,
        roughness: 0.25,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const bThick = Math.min(0.085, Math.min(rw, rd) * 0.06);
      const bY = slabH + layerY + 0.052;
      const bw = Math.max(0.24, rw - 0.08);
      const bd = Math.max(0.24, rd - 0.08);
      [
        [bw, 0.024, bThick, cx, bY, cz - bd / 2 + bThick / 2],
        [bw, 0.024, bThick, cx, bY, cz + bd / 2 - bThick / 2],
        [bThick, 0.024, bd, cx - bw / 2 + bThick / 2, bY, cz],
        [bThick, 0.024, bd, cx + bw / 2 - bThick / 2, bY, cz]
      ].forEach(([sx, sy, sz, px, py, pz]) => {
        const seg = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), padBorderMat);
        seg.position.set(px, py, pz);
        seg.renderOrder = 5;
        seg.userData.isFloorGlow = true;
        slabGroup.add(seg);
      });

      if (!isOpen) {
        const isExtBack = nz <= inMinZ + 0.04;
        const isExtLeft = nx <= inMinX + 0.04;
        const isExtRight = (nx + nw) >= inMaxX - 0.04;
        const isExtFront = (nz + nd) >= inMaxZ - 0.04;
        const isOpenPlan = !!cat.openPlan;
        const canHaveWin = rKey !== 'wc1' && rKey !== 'wc2' && rKey !== 'stairs' && rKey !== 'atrium';

        if (isExtBack) {
          addExteriorWallWithWindow(wallGroup, cx, cz - rd / 2 + extThick / 2, rw, extThick, wh * 0.98, true, th.wallHex, th.wallTrimHex, canHaveWin, rIdx, wallCapHex);
        } else if (!isOpenPlan) {
          addWallWithDoorway(wallGroup, cx, cz - rd / 2 + wt / 2, rw - 0.02, wt * 0.85, wh * 0.68, true, th.wallHex, th.wallTrimHex, true, rIdx, wallCapHex);
        }

        if (isExtLeft) {
          addExteriorWallWithWindow(wallGroup, cx - rw / 2 + extThick / 2, cz, rd, extThick, wh * 0.98, false, th.wallHex, th.wallTrimHex, canHaveWin, rIdx, wallCapHex);
        } else if (!isOpenPlan) {
          addWallWithDoorway(wallGroup, cx - rw / 2 + wt / 2, cz, rd - 0.02, wt * 0.85, wh * 0.68, false, th.wallHex, th.wallTrimHex, true, rIdx, wallCapHex);
        }

        if (isExtRight) {
          addExteriorWallWithWindow(wallGroup, cx + rw / 2 - extThick / 2, cz, rd, extThick, wh * 0.34, false, th.wallHex, th.wallTrimHex, false, rIdx, wallCapHex);
        }

        if (isExtFront) {
          addExteriorWallWithWindow(wallGroup, cx, cz + rd / 2 - extThick / 2, rw, extThick, wh * 0.30, true, th.wallHex, th.wallTrimHex, false, rIdx, wallCapHex);
        } else if (rKey === 'wc1' || rKey === 'wc2' || rKey === 'bedroom1' || rKey === 'bedroom2' || rKey === 'bedroom3') {
          addWallWithDoorway(wallGroup, cx, cz + rd / 2 - wt / 2, rw - 0.02, wt * 0.78, wh * 0.44, true, th.wallHex, th.wallTrimHex, true, rIdx, wallCapHex);
        }
      }

      const roomFurnGrp = new THREE.Group();
      const gIdx = rKey === 'garden' ? gardenSeen++ : 0;
      populateDetailedRoom(roomFurnGrp, rKey, cx, cz, rw - 0.16, rd - 0.16, { gardenCount: gardenTotal, gardenIdx: gIdx });
      furnGroup.add(roomFurnGrp);

      const dimTargets = [slab, floorTop];
      roomFurnGrp.traverse(obj => { if (obj.isMesh && obj.material) dimTargets.push(obj); });
      dimTargets.forEach(mesh => {
        if (mesh.material && mesh.material.color && !mesh.userData.origHex) {
          mesh.userData.origHex = mesh.material.color.getHex();
        }
      });

      const cleanLabel = simplifyRoomName(rm.label, rKey, f);
      // CÙNG 1 CÔNG THỨC DUY NHẤT cho cả Đường đo CAD 3D (realW × realD) và nhãn m² (areaM2 = realW × realD)
      const realW = (rm.realW > 0) ? Math.round(rm.realW * 10) / 10 : Math.round(clamp(rm.w, 0.08, 1.0) * lw * 10) / 10;
      const realD = (rm.realD > 0) ? Math.round(rm.realD * 10) / 10 : Math.round(clamp(rm.d, 0.08, 1.0) * ld * 10) / 10;
      const rawArea = realW * realD;
      const areaM2 = rawArea < 10 ? Math.max(2.5, Math.round(rawArea * 10) / 10) : Math.round(rawArea);
      const metaKey = roomsMeta[rKey] ? `${rKey}_${rIdx}` : rKey;
      roomsMeta[metaKey] = {
        key: rKey,
        floorNum: f,
        label: cleanLabel,
        short: cleanLabel,
        cx,
        cz,
        w: rw,
        d: rd,
        realW,
        realD,
        areaM2,
        padMesh: pad,
        padBorderMat,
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

  // Rebuild 3D Architectural Analysis Effects (Airflow arrows, Skylight sunbeams, WC Plumbing shaft)
  if (typeof rebuildArchEffects3D === 'function') {
    rebuildArchEffects3D();
  }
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
// on this floor, preserving exact Bedroom 1/2/3 numbering, Sân sau, Giếng trời, Sân phơi!
function extractSpokenRoomStops(sceneObj, floorNum) {
  const fg = house3D.floorGroups[clamp(floorNum, 1, house3D.floorGroups.length) - 1];
  if (!fg) return [];
  const avail = Object.values(fg.roomsMeta);
  if (!avail.length) return [];

  if (Array.isArray(sceneObj.tourStops) && sceneObj.tourStops.length) {
    const out = [];
    sceneObj.tourStops.forEach(rk => {
      const m = getRoomMetaOnFloor(floorNum, rk);
      if (m && !out.includes(m)) out.push(m);
    });
    if (out.length) return out;
  }

  let text = `${sceneObj.voice || ''} ${sceneObj.title || ''}`.toLowerCase();
  text = text.replace(/không\s+(?:phải|cần|lo|sợ)\s+(?:leo|đi|lên|xuống)?\s*cầu thang/g, ' ');

  const patterns = [
    { re: /(sân sau|giếng trời sau)/g, keys: ['backyard'], consume: true },
    { re: /(sân phơi|giặt phơi|khu giặt|máy giặt)/g, keys: ['laundry'], consume: true },
    { re: /(sân thượng|tiệc nướng|bbq|ban công)/g, keys: ['terrace'] },
    { re: /(hồ cá|hồ koi|cá koi)/g, keys: ['koi_pond'] },
    { re: /(bãi đỗ xe|sân đậu xe|đậu.*xe|chỗ đậu|ô tô|7 chỗ|sân xe|gara)/g, keys: ['parking'] },
    { re: /(sân trước|sân đá|cổng vào|sân vườn)/g, keys: ['garden', 'parking', 'koi_pond'] },
    { re: /(sảnh đón|sảnh tam cấp|qua sảnh)/g, keys: ['lobby'] },
    { re: /(phòng khách)/g, keys: ['living'] },
    { re: /(sinh hoạt chung)/g, keys: ['lounge'] },
    { re: /(giếng trời|thông tầng)/g, keys: ['atrium', 'stairs'] },
    { re: /(cầu thang)/g, keys: ['stairs'] },
    { re: /(khu bếp|nhà bếp|bếp chữ|bếp đảo|bếp ăn|bàn ăn|nhà ăn|phòng ăn|phòng bếp)/g, keys: ['kitchen'] },
    { re: /(phòng thờ|bàn thờ)/g, keys: ['common'] },
    { re: /(phòng ngủ lớn|phòng ngủ master|master)/g, keys: ['master', 'bedroom1'], consume: true },
    { re: /(phòng ngủ\s*(?:số\s*)?(?:1|một)\b)/g, keys: ['bedroom1', 'master'], consume: true },
    { re: /(phòng ngủ\s*(?:số\s*)?(?:2|hai)\b)/g, keys: ['bedroom2'], consume: true },
    { re: /(phòng ngủ\s*(?:số\s*)?(?:3|ba)\b)/g, keys: ['bedroom3'], consume: true },
    { re: /(hai phòng ngủ|2 phòng ngủ)/g, keys: ['bedroom1', 'bedroom2', 'bedroom3'], takeAll: true, consume: true },
    { re: /(phòng ngủ sau|phòng ngủ bé|phòng ngủ ông bà|phòng ngủ trệt|phòng ngủ tầng trệt|phòng ngủ thứ|phòng ngủ khách|phòng ngủ)/g, keys: ['bedroom1', 'bedroom2', 'bedroom3', 'master'] },
    { re: /(nhà tắm|nhà vệ sinh|\bwc\b|trục wc)/g, keys: ['wc1', 'wc2'] }
  ];

  const hits = [];
  let workText = text;
  patterns.forEach(p => {
    p.re.lastIndex = 0;
    const m = p.re.exec(workText);
    if (m) {
      if (p.takeAll) {
        p.keys.forEach((k, oi) => {
          const cand = getRoomMetaOnFloor(floorNum, k);
          if (cand && !hits.some(h => h.rm === cand || h.rm.key === cand.key)) {
            hits.push({ idx: m.index + oi * 0.01, rm: cand });
          }
        });
      } else {
        let chosen = null;
        for (const k of p.keys) {
          const cand = getRoomMetaOnFloor(floorNum, k);
          if (cand && !hits.some(h => h.rm === cand || h.rm.key === cand.key)) { chosen = cand; break; }
        }
        if (chosen) hits.push({ idx: m.index, rm: chosen });
      }
      if (p.consume) {
        workText = workText.slice(0, m.index) + ' '.repeat(m[0].length) + workText.slice(m.index + m[0].length);
      }
    }
  });
  hits.sort((a, b) => a.idx - b.idx);

  let stops = hits.map(h => h.rm);
  if (stops.length > 5) stops = stops.filter(r => r.key !== 'stairs');
  stops = stops.slice(0, 6);

  if (stops.length) return stops;

  if (sceneObj.targetRoom && sceneObj.targetRoom !== 'all') {
    const tRm = getRoomMetaOnFloor(floorNum, sceneObj.targetRoom);
    if (tRm) return [tRm];
  }
  return avail.slice(0, 2);
}

// Mốc bắt đầu (0..1 của phần tour) cho từng điểm dừng: 50% theo vị trí nhắc trong thoại + 50% chia đều
function computeStopBoundaries(sc, stops, floorNum) {
  const n = stops.length;
  const out = [0];
  if (n <= 1) return out;
  const voice = String(sc.voice || '');
  const L = Math.max(1, voice.length);
  const pos = stops.map((rm, i) => {
    const pat = (typeof ROOM_VOICE_PATTERNS !== 'undefined') ? ROOM_VOICE_PATTERNS[rm.key] : null;
    const m = pat ? voice.match(pat) : null;
    return m ? clamp(m.index / L, 0, 0.98) : i / n;
  });
  for (let i = 1; i < n; i++) {
    const even = i / n;
    let b = 0.5 * pos[i] + 0.5 * even;
    b = Math.max(b, out[i - 1] + 0.7 / n * 0.5); // mỗi điểm dừng tối thiểu ~35% phần chia đều
    out.push(b);
  }
  // nén lại nếu vượt 1 để vẫn đủ chỗ cho điểm cuối
  for (let i = n - 1; i >= 1; i--) out[i] = Math.min(out[i], 1 - (n - i) * 0.35 / n);
  for (let i = 1; i < n; i++) out[i] = Math.max(out[i], out[i - 1] + 0.01);
  return out;
}

// Bộ 4 góc quay điện ảnh linh hoạt — tự động luân phiên, KHÔNG BAO GIỜ lặp cùng 1 góc ở 2 cảnh liền nhau
const CINEMATIC_ANGLES = ['axial_front_to_back', 'top_down', 'side_elevation', 'diagonal_hero'];

function pickPreferredAngleForScene(sc, stops) {
  const fx = (sc && sc.effects) || {};
  const corpus = `${(sc && sc.voice) || ''} ${(sc && sc.title) || ''}`.toLowerCase();
  const keys = (stops || []).map(r => r.key);
  const cam = (sc && sc.camera) || 'auto';

  // Tôn trọng lựa chọn camera thủ công nếu người dùng chọn rõ
  if (cam === 'top_down_zoom') return 'top_down';
  if (cam === 'front_to_back' || cam === 'walkthrough') return 'axial_front_to_back';
  if (cam === 'pan_lr') return 'side_elevation';

  // 1) Góc cắt ngang từ hông (side_elevation) cho cảnh trục ống WC thông tầng / tia nắng giếng trời
  if (fx.plumbing || fx.sunbeams || /(trục wc|ống nước|giếng trời|lấy sáng|thông tầng)/i.test(corpus)) {
    return 'side_elevation';
  }
  // 2) Góc nhìn thẳng từ trên xuống 80-85° (top_down) cho chia đất, sân trước/sân sau/giếng trời
  if (keys.some(k => k === 'backyard' || k === 'atrium' || k === 'garden') && !keys.includes('bedroom1')) {
    return 'top_down';
  }
  // 3) Góc thấp 22-28° lia dọc từ trước ra sau xuyên trục nhà (axial_front_to_back) cho tầng 1
  if ((sc && sc.floor === 1) && (keys.includes('parking') || keys.includes('living') || keys.includes('kitchen'))) {
    return 'axial_front_to_back';
  }
  // 4) Góc chéo 38-45° xoay ngược/xuôi đa hướng (diagonal_hero) cho phòng ngủ, phòng thờ, sân thượng
  return 'diagonal_hero';
}

function getSceneCinematicAngle(sceneIdx) {
  let prevAngle = null;
  for (let i = 0; i <= sceneIdx && i < state.scenes.length; i++) {
    const sc = state.scenes[i];
    const f = clamp(parseInt(sc && sc.floor, 10) || 1, 1, Math.max(1, house3D.floorGroups.length));
    const st = sc && isFloorTourLayout(sc.layout) ? extractSpokenRoomStops(sc, f) : [];
    let chosen = pickPreferredAngleForScene(sc, st);
    // Tuyệt đối không để 2 cảnh liên tiếp dùng cùng 1 góc quay!
    if (chosen === prevAngle) {
      const idx = CINEMATIC_ANGLES.indexOf(chosen);
      chosen = CINEMATIC_ANGLES[(idx + 1 + (i % 2)) % CINEMATIC_ANGLES.length];
      if (chosen === prevAngle) chosen = CINEMATIC_ANGLES[(idx + 1) % CINEMATIC_ANGLES.length];
    }
    prevAngle = chosen;
  }
  return prevAngle || 'diagonal_hero';
}

function evaluateFloorTourPoseAndActiveRoom(sceneIdx, localProg) {
  const sc = state.scenes[sceneIdx];
  const nFloors = Math.max(1, house3D.floorGroups.length);
  const targetFloor = clamp(parseInt(sc.floor, 10) || 1, 1, nFloors);
  const floorY = (targetFloor - 1) * FLOOR_H + 0.68;
  const isCont = sceneIdx > 0 && isSameFloorContinuous(state.scenes[sceneIdx - 1], sc);
  const stops = extractSpokenRoomStops(sc, targetFloor);

  const angleMode = getSceneCinematicAngle(sceneIdx);
  const camMode = (!sc.camera || sc.camera === 'auto') ? angleMode : sc.camera;
  const diagSign = (sceneIdx % 2 === 0) ? 1 : -1; // góc chéo xoay xuôi/ngược đa hướng

  const wideDist = Math.max(20.5, Math.max(house3D.worldW, house3D.worldD) * 2.10);
  const baseWideForMode = () => {
    if (angleMode === 'top_down') {
      // Nhìn thẳng từ trên xuống 80–85° (1.40–1.48 rad)
      return { lookX: 0, lookY: floorY, lookZ: 0, azim: 0.04, elev: 1.44, dist: wideDist + 1.8 };
    }
    if (angleMode === 'axial_front_to_back') {
      // Góc thấp 22–28° (0.40–0.49 rad) lia dọc từ trước ra sau xuyên trục nhà
      return { lookX: 0, lookY: floorY + 0.15, lookZ: house3D.worldD * 0.28, azim: 0.05, elev: 0.44, dist: wideDist - 2.6 };
    }
    if (angleMode === 'side_elevation') {
      // Góc cắt ngang từ hông nhìn vào (~82° azimuth, thấp 22–26°)
      return { lookX: 0, lookY: floorY + 0.20, lookZ: 0, azim: diagSign * Math.PI * 0.46, elev: 0.40, dist: wideDist - 1.2 };
    }
    // diagonal_hero: góc chéo 38–45° xoay ngược/xuôi đa hướng
    return { lookX: 0, lookY: floorY + 0.12, lookZ: 0, azim: diagSign * Math.PI * 0.25, elev: 0.72, dist: wideDist - 0.8 };
  };

  const widePose = baseWideForMode();
  const startPose = isCont ? getChainedCameraPoseAndRoom(sceneIdx - 1, 1.0).pose : widePose;
  if (!stops.length) return { pose: widePose, activeRoom: null, radarAlpha: 0 };

  const isHeroInterior = rm => rm && (rm.key === 'living' || rm.key === 'kitchen' || rm.key === 'bedroom1' || rm.key === 'master');

  const stopPoseFor = (rm, idx) => {
    const heroInt = isHeroInterior(rm);
    const roomDist = heroInt
      ? clamp(Math.max(rm.w, rm.d) * 2.5 + 5.8, 9.4, 12.6)
      : clamp(Math.max(rm.w, rm.d) * 2.9 + 6.8, 10.6, 14.8);
    const fracIdx = stops.length > 1 ? idx / (stops.length - 1) : 0.5;

    if (angleMode === 'top_down') {
      // 1) top_down: 80–85° (1.40–1.48 rad) khoe chia đất, sân trước/sau, giếng trời
      return {
        lookX: rm.cx,
        lookY: floorY,
        lookZ: rm.cz,
        azim: lerp(0.02, 0.08, fracIdx),
        elev: lerp(1.40, 1.47, fracIdx),
        dist: clamp(roomDist + 2.4, 13.0, 17.5)
      };
    }
    if (angleMode === 'axial_front_to_back') {
      // 2) axial_front_to_back: 22–28° (0.39–0.49 rad) lia dọc từ trước ra sau xuyên trục nhà
      return {
        lookX: rm.cx * 0.85,
        lookY: floorY + 0.18,
        lookZ: rm.cz,
        azim: lerp(0.03, 0.11, fracIdx) * diagSign,
        elev: lerp(0.40, 0.48, fracIdx), // 23° -> 27.5°
        dist: clamp(roomDist - 0.6, 9.2, 13.4)
      };
    }
    if (angleMode === 'side_elevation') {
      // 3) side_elevation: góc cắt ngang từ hông nhìn vào trục ống nước WC / tia nắng giếng trời
      return {
        lookX: rm.cx,
        lookY: floorY + 0.25,
        lookZ: rm.cz,
        azim: diagSign * lerp(Math.PI * 0.43, Math.PI * 0.49, fracIdx),
        elev: lerp(0.38, 0.45, fracIdx), // 22° -> 26°
        dist: clamp(roomDist + 0.8, 11.0, 15.2)
      };
    }
    // 4) diagonal_hero: góc chéo 38–45° (0.66–0.78 rad) xoay ngược/xuôi đa hướng
    const sideSign = ((sceneIdx + idx) % 2 === 0) ? 1 : -1;
    return {
      lookX: rm.cx,
      lookY: floorY + 0.16,
      lookZ: rm.cz,
      azim: sideSign * lerp(Math.PI * 0.20, Math.PI * 0.30, fracIdx),
      elev: lerp(0.66, 0.78, fracIdx), // 38° -> 45°
      dist: roomDist
    };
  };

  const _scDur = Math.max(1.0, Number(sc.duration) || 5.0);
  const introFrac = isCont ? 0.0 : Math.min(0.08, 0.4 / _scDur);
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

  const tourP = clamp((localProg - introFrac) / Math.max(0.01, 1 - introFrac), 0, 1);
  // Mốc dừng từng phòng bám theo vị trí nhắc tên trong lời thoại (pha trộn với chia đều để luôn đủ điểm dừng)
  const bnd = computeStopBoundaries(sc, stops, targetFloor);
  let segIdx = 0;
  for (let i = 0; i < stops.length; i++) if (tourP >= bnd[i] - 1e-6) segIdx = i;
  const segStart = bnd[segIdx];
  const segEnd = segIdx < stops.length - 1 ? bnd[segIdx + 1] : 1;
  const segLocal = clamp((tourP - segStart) / Math.max(0.001, segEnd - segStart), 0, 1);

  const sceneDur = Math.max(1.5, Number(sc.duration) || 5.0);
  const segDurSec = Math.max(0.4, sceneDur * (1 - introFrac) * (segEnd - segStart));
  const segLocalSec = segLocal * segDurSec;

  const fromPose = segIdx === 0 ? startPose : stopPoseFor(stops[segIdx - 1], segIdx - 1);
  const toPose = stopPoseFor(stops[segIdx], segIdx);
  // Snappy pacing: lia nhanh ~0.4s (expo ease-out) rồi giữ micro-orbit rất chậm 1–2°
  const glideDur = Math.min(0.4, segDurSec * 0.5);
  const _rawG = clamp(segLocalSec / glideDur, 0, 1);
  const glideT = 0.55 * easeInOutCubic(_rawG) + 0.45 * easeOutExpo(_rawG);
  const holdSec = Math.max(0, segLocalSec - glideDur);
  const holdDrift = clamp(holdSec / Math.max(0.3, segDurSec - glideDur), 0, 1);

  const inv = 1 - glideT;
  const midX = (fromPose.lookX + toPose.lookX) * 0.5 + (camMode === 'front_to_back' ? 0 : 0.25);
  const midZ = (fromPose.lookZ + toPose.lookZ) * 0.5;

  const heroStop = isHeroInterior(stops[segIdx]);
  const azimDrift = camMode === 'orbit_180' ? 0.12 : (heroStop ? 0.085 : 0.03); // lướt ngang nhẹ ~5° ở phòng chính
  const dollyX = heroStop ? (holdDrift - 0.5) * 0.38 : 0; // cinematic horizontal dolly qua không gian phòng
  const pose = {
    lookX: inv * inv * fromPose.lookX + 2 * inv * glideT * midX + glideT * glideT * toPose.lookX + dollyX,
    lookY: lerp(fromPose.lookY, toPose.lookY, glideT),
    lookZ: inv * inv * fromPose.lookZ + 2 * inv * glideT * midZ + glideT * glideT * toPose.lookZ,
    azim: lerp(fromPose.azim, toPose.azim, glideT) + holdDrift * azimDrift,
    elev: lerp(fromPose.elev, toPose.elev, glideT) - holdDrift * 0.015,
    dist: lerp(fromPose.dist, toPose.dist, glideT) - holdDrift * (heroStop ? 0.45 : 0.30)
  };

  // Crisp 0.2s real-time fade-in for room label & radar, holding bright at 1.0 all segment long!
  const radarIn = easeOutCubic(clamp(segLocalSec / 0.15, 0, 1));
  const radarOut = (segIdx < stops.length - 1) ? clamp((segDurSec - segLocalSec) / 0.12, 0, 1) : 1.0;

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
// Làm mờ sạch cả nhóm (tầng/mái) mà không động vào vật liệu dùng chung; khôi phục khi alpha = 1
function setGroupFade(group, alpha) {
  if (!group) return;
  const a = clamp(alpha, 0, 1);
  if (group.userData.fadeApplied === a) return;
  group.userData.fadeApplied = a;
  group.traverse(o => {
    if (o.isLineSegments || o.isLine) { o.visible = a > 0.85; return; }
    if (!o.isMesh || !o.material) return;
    const m = o.material;
    if (Array.isArray(m)) return;
    if (o.userData.fadeOrig === undefined) o.userData.fadeOrig = { t: m.transparent, o: m.opacity, d: m.depthWrite };
    const prevT = m.transparent;
    if (a >= 0.999) {
      m.transparent = o.userData.fadeOrig.t; m.opacity = o.userData.fadeOrig.o; m.depthWrite = o.userData.fadeOrig.d;
    } else {
      m.transparent = true; m.opacity = o.userData.fadeOrig.o * a; m.depthWrite = false;
    }
    if (m.transparent !== prevT) m.needsUpdate = true;
  });
}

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

// Real CC0 .glb Furniture Registry (local assets/models/*.glb — zero CORS/external link risk)
const GLB_MODEL_PATHS = {
  sofa:         'assets/models/sofa.glb',
  coffee_table: 'assets/models/coffee_table.glb',
  dining_table: 'assets/models/dining_table.glb',
  dining_chair: 'assets/models/dining_chair.glb',
  bed:          'assets/models/bed.glb',
  plant:        'assets/models/plant.glb',
  cabinet:      'assets/models/cabinet.glb',
  shelf:        'assets/models/shelf.glb'
};
const glbModelCache = {};
let _glbPreloadStarted = false;

async function preloadCustomGlbModel(key, url) {
  const Loader = window.THREE_ADDONS && window.THREE_ADDONS.GLTFLoader;
  if (!Loader) return null;
  if (glbModelCache[key]) return glbModelCache[key];
  return new Promise((resolve) => {
    const loader = new Loader();
    loader.load(url, (gltf) => {
      if (!gltf || !gltf.scene) { resolve(null); return; }
      const scene = gltf.scene;
      scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(scene);
      const size = new THREE.Vector3();
      box.getSize(size);
      if (size.x < 1e-4 || size.y < 1e-4 || size.z < 1e-4) { resolve(null); return; }
      glbModelCache[key] = { scene, size };
      resolve(glbModelCache[key]);
    }, undefined, () => resolve(null));
  });
}

async function preloadAllFurnitureGlbs() {
  if (_glbPreloadStarted) return;
  _glbPreloadStarted = true;
  const entries = Object.entries(GLB_MODEL_PATHS);
  const results = await Promise.allSettled(entries.map(([k, u]) => preloadCustomGlbModel(k, u)));
  const loadedCount = results.filter(r => r.status === 'fulfilled' && r.value).length;
  if (loadedCount > 0 && state.threeReady) {
    rebuildParametricHouse();
    if (typeof renderFrameAtTime === 'function') renderFrameAtTime(state.currentTime || 0);
  }
}

/**
 * Chuẩn hóa model .glb bằng THREE.Box3:
 * - Tự scale vừa khít (targetW, targetH, targetD) tính bằng mét/world unit của phòng
 * - Xoay đúng hướng mặt trước (rotY)
 * - Đặt đáy min.y = 0 chạm sát sàn yFloor (không bay, không chìm, không đè tường)
 * - Trả về true nếu gắn thành công, false để tự động dùng fallback dựng code cũ!
 */
function placeNormalizedGlb(parent, key, cx, yFloor, cz, targetW, targetH, targetD, rotY = 0) {
  const entry = glbModelCache[key];
  if (!entry || !entry.scene) return false;
  try {
    const clone = entry.scene.clone(true);
    clone.rotation.set(0, rotY, 0);
    clone.updateMatrixWorld(true);

    // Đo Box3 sau khi xoay để căn khớp bề rộng X và chiều sâu Z của phòng
    const rotBox = new THREE.Box3().setFromObject(clone);
    const rotSize = new THREE.Vector3();
    rotBox.getSize(rotSize);
    if (rotSize.x < 1e-4 || rotSize.y < 1e-4 || rotSize.z < 1e-4) return false;

    const sx = targetW > 0 ? (targetW / rotSize.x) : Infinity;
    const sy = targetH > 0 ? (targetH / rotSize.y) : Infinity;
    const sz = targetD > 0 ? (targetD / rotSize.z) : Infinity;
    const sc = Math.min(sx, sy, sz);
    if (!Number.isFinite(sc) || sc <= 0) return false;

    clone.scale.setScalar(sc);
    clone.updateMatrixWorld(true);

    const fitBox = new THREE.Box3().setFromObject(clone);
    const fitCenter = new THREE.Vector3();
    fitBox.getCenter(fitCenter);

    // Căn giữa X/Z và đặt đáy min.y = 0 chạm sát sàn
    clone.position.x -= fitCenter.x;
    clone.position.z -= fitCenter.z;
    clone.position.y -= fitBox.min.y;

    clone.traverse(o => {
      o.userData = o.userData || {};
      o.userData.isGlbAsset = true;
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material) {
          if (Array.isArray(o.material)) {
            o.material = o.material.map(m => {
              const cm = m.clone();
              if (cm.envMapIntensity !== undefined) cm.envMapIntensity = Math.max(0.85, cm.envMapIntensity || 1.0);
              return cm;
            });
          } else {
            const cm = o.material.clone();
            if (cm.envMapIntensity !== undefined) cm.envMapIntensity = Math.max(0.85, cm.envMapIntensity || 1.0);
            o.material = cm;
            if (cm.color) o.userData.origHex = cm.color.getHex();
          }
          o.userData.ownsClonedMat = true;
        }
      }
    });

    const holder = new THREE.Group();
    holder.position.set(cx, yFloor, cz);
    holder.add(clone);
    parent.add(holder);
    return true;
  } catch (e) {
    return false;
  }
}

/* ==========================================================================
   CAD DIMENSION LINES (dài × rộng) cho phòng đang focus — phong cách bản vẽ kiến trúc
   ========================================================================== */
const cadDim = { group: null, parts: null, texCache: {} };

function getDimLabelTexture(txt) {
  if (cadDim.texCache[txt]) return cadDim.texCache[txt];
  const c = document.createElement('canvas');
  c.width = 256; c.height = 80;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(15, 23, 42, 0.78)';
  g.beginPath(); g.roundRect ? g.roundRect(6, 10, 244, 60, 14) : g.rect(6, 10, 244, 60); g.fill();
  g.strokeStyle = 'rgba(245, 196, 81, 0.9)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#F5C451';
  g.font = '800 38px "Montserrat", "Be Vietnam Pro", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, 128, 41);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cadDim.texCache[txt] = tex;
  return tex;
}

function ensureCadDimObjects() {
  if (cadDim.group && cadDim.group.parent === house3D.root) return;
  if (cadDim.group && cadDim.group.parent) cadDim.group.parent.remove(cadDim.group);
  const g = new THREE.Group();
  g.name = 'CadDimensions';
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf5c451, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  const mk = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.012), lineMat); m.renderOrder = 30; g.add(m); return m; };
  const mkTick = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.22), lineMat); m.renderOrder = 30; g.add(m); return m; };
  const mkSprite = () => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    sp.renderOrder = 31; sp.scale.set(1.15, 0.36, 1); g.add(sp); return sp;
  };
  cadDim.parts = {
    lineMat,
    wLine: mk(), wT1: mkTick(), wT2: mkTick(), wLbl: mkSprite(),
    dLine: mk(), dT1: mkTick(), dT2: mkTick(), dLbl: mkSprite()
  };
  g.visible = false;
  house3D.root.add(g);
  cadDim.group = g;
}

function updateFocusDimensions(activeRoom, floorNum, alpha) {
  if (!state.threeReady || !house3D.root) return;
  ensureCadDimObjects();
  const g = cadDim.group, P = cadDim.parts;
  if (!activeRoom || alpha < 0.03 || ((ROOM_CATALOG[activeRoom.key] || {}).open && activeRoom.key !== 'parking')) {
    g.visible = false; return;
  }
  g.visible = true;
  const fg = house3D.floorGroups[floorNum - 1];
  const y = (fg ? fg.group.position.y : (floorNum - 1) * FLOOR_H) + SLAB_H + 0.34;
  const rw = activeRoom.w, rd = activeRoom.d;
  const off = 0.34;
  // Đường kích thước chiều ngang (dọc mép trước) và chiều sâu (dọc mép phải)
  const zF = activeRoom.cz + rd / 2 + off;
  const xR = activeRoom.cx + rw / 2 + off;
  P.wLine.scale.x = rw; P.wLine.position.set(activeRoom.cx, y, zF);
  P.wT1.position.set(activeRoom.cx - rw / 2, y, zF); P.wT2.position.set(activeRoom.cx + rw / 2, y, zF);
  P.dLine.scale.x = rd; P.dLine.rotation.y = Math.PI / 2; P.dLine.position.set(xR, y, activeRoom.cz);
  P.dT1.position.set(xR, y, activeRoom.cz - rd / 2); P.dT2.position.set(xR, y, activeRoom.cz + rd / 2);
  P.dT1.rotation.y = P.dT2.rotation.y = Math.PI / 2;
  const realW = activeRoom.realW || ((rw / Math.max(0.1, house3D.worldW)) * state.landWidth);
  const realD = activeRoom.realD || ((rd / Math.max(0.1, house3D.worldD)) * state.landDepth);
  const wTxt = `${realW.toFixed(1)}m`, dTxt = `${realD.toFixed(1)}m`;
  P.wLbl.material.map = getDimLabelTexture(wTxt); P.wLbl.material.needsUpdate = true;
  P.dLbl.material.map = getDimLabelTexture(dTxt); P.dLbl.material.needsUpdate = true;
  P.wLbl.position.set(activeRoom.cx, y + 0.22, zF + 0.05);
  P.dLbl.position.set(xR + 0.05, y + 0.22, activeRoom.cz);
  P.lineMat.opacity = 0.85 * alpha;
  P.wLbl.material.opacity = alpha; P.dLbl.material.opacity = alpha;
}

function renderHouse3DFrame(sceneObj, sceneIdx, localProg) {
  if (!state.threeReady) return null;
  const nFloors = house3D.floorGroups.length;
  const layout = sceneObj.layout;
  const targetFloor = clamp(parseInt(sceneObj.floor, 10) || 1, 1, nFloors);
  const cutScale = clamp(state.wallCutScale || 0.76, 0.48, 0.98);

  // Reset all floor pad highlights & restore full brightness before applying Radar Spotlight
  house3D.floorGroups.forEach(fg => {
    fg.wallGroup.traverse(o => { if (o.isMesh && !o.userData.isWallCap) setMeshBrightness(o, 1.0); });
    fg.slab.traverse(o => { if (o.isMesh && !o.userData.isFloorGlow) setMeshBrightness(o, 1.0); });
    Object.values(fg.roomsMeta).forEach(rm => {
      if (rm.padMesh) rm.padMesh.material.opacity = 0;
      if (rm.padBorderMat) rm.padBorderMat.opacity = 0;
      if (rm.dimTargets) rm.dimTargets.forEach(m => setMeshBrightness(m, 1.0));
    });
  });

  if (!isHookLayout(layout)) {
    house3D.floorGroups.forEach(fg => setGroupFade(fg.group, 1));
    setGroupFade(house3D.roofGroup, 1);
  }
  let roofVis = false;
  let roofY = nFloors * FLOOR_H;
  let activeFloorForLabels = -1;

  if (isHookLayout(layout)) {
    // "Exploded Floor Lift": ảnh Hook -> mô hình tường đặc -> nhấc các tầng trên bay lên cao, mờ dần để lộ tầng trệt
    const liftP = easeInOutCubic(clamp((localProg - 0.56) / 0.40, 0, 1));
    const liftStep = 3.6;
    const fadeA = 1 - clamp((liftP - 0.20) / 0.70, 0, 1);
    house3D.floorGroups.forEach((fg, idx) => {
      if (idx === 0) {
        fg.group.visible = true;
        fg.group.position.y = 0;
        fg.wallGroup.scale.y = lerp(0.96, cutScale, liftP);
        fg.furnGroup.scale.setScalar(1);
        setGroupFade(fg.group, 1);
      } else {
        fg.group.visible = fadeA > 0.02;
        fg.group.position.y = idx * FLOOR_H + liftP * (idx * liftStep + 0.8);
        fg.wallGroup.scale.y = 0.96;
        fg.furnGroup.scale.setScalar(1);
        setGroupFade(fg.group, fadeA);
      }
    });
    roofVis = fadeA > 0.02;
    roofY = nFloors * FLOOR_H + liftP * (nFloors * liftStep + 0.8);
    setGroupFade(house3D.roofGroup, fadeA);
  } else if (layout === 'build_floor1') {
    const _dur1 = Math.max(1.0, Number(sceneObj.duration) || 5.0);
    const transP = easeOutCubic(clamp((localProg * _dur1) / 0.4, 0, 1));
    house3D.floorGroups.forEach((fg, idx) => {
      if (idx === 0) {
        fg.group.visible = true;
        fg.group.position.y = 0;
        fg.wallGroup.scale.y = lerp(0.65, 1.0, transP) * cutScale;
        fg.furnGroup.scale.setScalar(1);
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
    // Chuyển tầng gọn tối đa 0.4s, nội thất Tầng 2/Tum xuất hiện CÙNG LÚC với sàn gỗ (không để sàn trống che giường!)
    const fTarget = Math.min(nFloors, Math.max(2, targetFloor));
    const _durU = Math.max(1.0, Number(sceneObj.duration) || 5.0);
    const transP = easeOutCubic(clamp((localProg * _durU) / 0.4, 0, 1));
    house3D.floorGroups.forEach((fg, idx) => {
      const fNum = idx + 1;
      if (fNum < fTarget) {
        fg.group.visible = true; fg.group.position.y = idx * FLOOR_H;
        fg.wallGroup.scale.y = 0.92; fg.furnGroup.scale.setScalar(1);
      } else if (fNum === fTarget) {
        fg.group.visible = true; fg.group.position.y = idx * FLOOR_H + lerp(1.6, 0, transP);
        fg.wallGroup.scale.y = lerp(0.55, 1.0, transP) * cutScale;
        fg.furnGroup.scale.setScalar(1);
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
        // Nội thất hiển thị cùng lúc với sàn (không trễ nhịp khi chuyển tầng)
        rm.furnGrp.scale.set(1, 1, 1);
        rm.furnGrp.position.y = 0;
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

  // LOWER FLOOR DIMMING + RADAR SPOTLIGHT & FLOOR PERIMETER GLOW (makes active room POP cleanly!)
  if (activeFloorForLabels >= 1) {
    house3D.floorGroups.forEach((fg, idx) => {
      const fNum = idx + 1;
      if (fNum < activeFloorForLabels) {
        fg.wallGroup.traverse(o => { if (o.isMesh && !o.userData.isWallCap) setMeshBrightness(o, 0.42); });
        fg.slab.traverse(o => { if (o.isMesh && !o.userData.isFloorGlow) setMeshBrightness(o, 0.42); });
        Object.values(fg.roomsMeta).forEach(rm => {
          if (rm.dimTargets) rm.dimTargets.forEach(m => setMeshBrightness(m, 0.40));
        });
      } else if (fNum === activeFloorForLabels && state.radarSpotlight && activeRoom && radarAlpha > 0.02) {
        const dimFactor = lerp(1.0, 0.75, radarAlpha);
        const wallDim = lerp(1.0, 0.88, radarAlpha);
        fg.wallGroup.traverse(o => { if (o.isMesh && !o.userData.isWallCap) setMeshBrightness(o, wallDim); });
        Object.values(fg.roomsMeta).forEach(rm => {
          const isMe = rm === activeRoom;
          const b = isMe ? 1.0 : dimFactor;
          if (rm.dimTargets) rm.dimTargets.forEach(m => setMeshBrightness(m, b));
          if (rm.padMesh) {
            rm.padMesh.material.opacity = isMe ? (0.14 + 0.08 * Math.sin(localProg * Math.PI * 6)) * radarAlpha : 0;
          }
          if (rm.padBorderMat) {
            rm.padBorderMat.opacity = isMe ? (0.76 + 0.22 * Math.sin(localProg * Math.PI * 6)) * radarAlpha : 0;
          }
        });
      }
    });
  }

  updateFocusDimensions((state.radarSpotlight !== false && activeFloorForLabels >= 1) ? activeRoom : null, activeFloorForLabels, radarAlpha);

  // Position 3D Radar Light directly over the active room (calibrated so room glows without blowing out)
  if (house3D.radarLight) {
    if (state.radarSpotlight && activeRoom && radarAlpha > 0.02 && activeFloorForLabels >= 1) {
      house3D.radarLight.intensity = 1.65 * radarAlpha;
      house3D.radarLight.position.set(activeRoom.cx, (activeFloorForLabels - 1) * FLOOR_H + 2.3, activeRoom.cz);
    } else {
      house3D.radarLight.intensity = 0;
    }
  }

  const { lookX, lookY, lookZ, azim, elev, dist } = pose;
  const camX = lookX + dist * Math.cos(elev) * Math.sin(azim);
  const camY = lookY + dist * Math.sin(elev);
  const camZ = lookZ + dist * Math.cos(elev) * Math.cos(azim);

  // Calibrated Day -> Golden Twilight Lighting (-18% ambient/exposure to eliminate white-cream washout!)
  const isClosing = layout === 'ending_assemble' || layout === 'ending_cost_hero' || layout === 'final_house_reveal' || layout === 'price_cta';
  const sunsetT = state.forceSunset
    ? 1.0
    : (isClosing ? easeInOutCubic(clamp(localProg * 1.15, 0, 1)) : 0.0);

  if (house3D.sun && house3D.hemi) {
    const daySun = new THREE.Color(0xffe6bf), duskSun = new THREE.Color(0xff944d);
    house3D.sun.color.copy(daySun).lerp(duskSun, sunsetT);
    house3D.sun.intensity = lerp(1.30, 0.56, sunsetT);
    house3D.sun.position.set(lerp(13, 18, sunsetT), lerp(25, 10, sunsetT), lerp(14, 11, sunsetT));
    const daySky = new THREE.Color(0xf1f5fb), duskSky = new THREE.Color(0x4c6094);
    house3D.hemi.color.copy(daySky).lerp(duskSky, sunsetT);
    house3D.hemi.intensity = lerp(0.76, 0.48, sunsetT);
    house3D.floorLights.forEach(pl => { pl.intensity = lerp(1.0, 2.35, sunsetT); });
    house3D.windowMeshes.forEach(wm => {
      if (wm && wm.material) {
        wm.material.emissive.setHex(0xffc978);
        wm.material.emissiveIntensity = lerp(0.0, 0.72, sunsetT);
        wm.material.opacity = lerp(0.44, 0.78, sunsetT);
      }
    });
  }

  // Update 3D Architectural Analysis Effects (Airflow arrows, Skylight sunbeams, WC Plumbing shaft)
  const activeArchFx = (typeof updateArchEffects3D === 'function')
    ? updateArchEffects3D(sceneObj, localProg)
    : { airflow: false, sunbeams: false, plumbing: false };

  house3D.camera.position.set(camX, camY, camZ);
  house3D.camera.lookAt(lookX, lookY, lookZ);
  house3D.camera.updateMatrixWorld();

  // Run full Post-Processing (SAO + Subtle Bloom) ONLY when exporting MP4 (keeps preview ultra-smooth!)
  const usePostFx = state.isExporting && state.postFxOnExport && house3D.composer;
  if (usePostFx) {
    const th = THEMES[state.theme] || THEMES.amber_arch;
    const bgKey = `rad_${state.theme}_${sunsetT > 0.35 ? 'dusk' : 'day'}`;
    if (!house3D.bgTexCache[bgKey]) {
      const bc = document.createElement('canvas');
      bc.width = 256; bc.height = 512;
      const bg = bc.getContext('2d');
      const rGr = bg.createRadialGradient(128, 250, 24, 128, 256, 320);
      if (sunsetT > 0.35) {
        rGr.addColorStop(0.0, '#36324d');
        rGr.addColorStop(0.55, '#1e2438');
        rGr.addColorStop(1.0, '#0b101c');
      } else {
        rGr.addColorStop(0.0, th.bgCenter || '#33455c');
        rGr.addColorStop(0.55, th.bgMid || '#1e2c3e');
        rGr.addColorStop(1.0, th.bgEdge || '#0d1522');
      }
      bg.fillStyle = rGr;
      bg.fillRect(0, 0, 256, 512);
      const bTex = new THREE.CanvasTexture(bc);
      if ('colorSpace' in bTex && THREE.SRGBColorSpace) bTex.colorSpace = THREE.SRGBColorSpace;
      house3D.bgTexCache[bgKey] = bTex;
    }
    house3D.scene.background = house3D.bgTexCache[bgKey];
    if (house3D.bloomPass) house3D.bloomPass.strength = lerp(0.18, 0.36, sunsetT);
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
    visibleFloorRooms,
    activeArchFx
  };
}


