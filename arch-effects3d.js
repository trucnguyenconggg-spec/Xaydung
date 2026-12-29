/* NHÀ 3D AI STUDIO v14.0 — 3D ARCHITECTURAL ANALYSIS EFFECTS
   1. Animated light-blue airflow arrows through atrium, backyard & laundry
   2. Soft volumetric vertical sunbeams descending through skylight / atrium
   3. Highlighted vertical MEP plumbing riser shaft connecting WC stacks across floors */

const archEffects3D = {
  root: null,
  airflowGroup: null,
  sunbeamsGroup: null,
  plumbingGroup: null,
  airflowTracks: [],
  sunbeamUnits: [],
  plumbingData: null
};

const ARCH_EFFECT_KEYWORDS = {
  airflow: /(thông gió|luồng gió|đối lưu|lấy gió|gió mát|thoáng khí|gió tự nhiên|sân sau|sân phơi|đẩy khí nóng|thoát mùi|thông thoáng)/i,
  sunbeams: /(lấy sáng|giếng trời|ánh sáng tự nhiên|tia nắng|ánh nắng|nắng tự nhiên|thông tầng|tràn ngập ánh sáng|lấy ánh sáng|sáng tự nhiên)/i,
  plumbing: /(trục wc|trục kỹ thuật|đường ống|ống nước|đồng trục|hộp kỹ thuật|cấp thoát nước|wc thẳng hàng|trục vệ sinh|ống thoát|thoát nước|thẳng trục)/i
};

function resolveActiveArchEffects(sceneObj) {
  const lay = sceneObj && sceneObj.layout;
  if (lay === 'hero_photo_hook' || lay === 'budget_hook' || lay === 'size_challenge_hook' || lay === 'compare_split_hook' ||
      lay === 'ending_cost_hero' || lay === 'final_house_reveal' || lay === 'price_cta') {
    return { airflow: false, sunbeams: false, plumbing: false };
  }
  const manual = state.archEffects || { auto: true, airflow: false, sunbeams: false, plumbing: false };
  let airflow = !!manual.airflow;
  let sunbeams = !!manual.sunbeams;
  let plumbing = !!manual.plumbing;

  if (manual.auto && sceneObj) {
    const fx = sceneObj.effects || {};
    if (fx.airflow) airflow = true;
    if (fx.sunbeams) sunbeams = true;
    if (fx.plumbing) plumbing = true;

    // Keyword auto-detection on scene narration + title + subtitle + specs
    const corpus = [
      sceneObj.voice || '',
      sceneObj.title || '',
      sceneObj.subtitle || '',
      Array.isArray(sceneObj.specs) ? sceneObj.specs.join(' ') : ''
    ].join(' ');

    if (ARCH_EFFECT_KEYWORDS.airflow.test(corpus)) airflow = true;
    if (ARCH_EFFECT_KEYWORDS.sunbeams.test(corpus)) sunbeams = true;
    if (ARCH_EFFECT_KEYWORDS.plumbing.test(corpus)) plumbing = true;
  }

  return { airflow, sunbeams, plumbing };
}

function findAnchorOnFloors(keysPriority) {
  for (const key of keysPriority) {
    for (let f = 0; f < house3D.floorGroups.length; f++) {
      const fg = house3D.floorGroups[f];
      if (!fg || !fg.roomsMeta) continue;
      const match = Object.values(fg.roomsMeta).find(r => r.key === key);
      if (match) return { cx: match.cx, cz: match.cz, w: match.w, d: match.d, floorIdx: f, key };
    }
  }
  return null;
}

function findWcStackAnchor() {
  const wcHits = [];
  house3D.floorGroups.forEach((fg, fIdx) => {
    if (!fg || !fg.roomsMeta) return;
    const wcs = Object.values(fg.roomsMeta).filter(r => r.key === 'wc1' || r.key === 'wc2');
    if (wcs.length) {
      // Pick the WC closest to rear/side shared wet wall
      wcs.sort((a, b) => a.cz - b.cz);
      wcHits.push({ floorIdx: fIdx, rm: wcs[0] });
    }
  });
  if (!wcHits.length) {
    return {
      cx: house3D.worldW * 0.34,
      cz: -house3D.worldD * 0.28,
      floors: house3D.floorGroups.map((_, i) => i)
    };
  }
  // Anchor shaft at corner of primary WC stack so vertical pipes visibly pierce straight through
  const avgX = wcHits.reduce((acc, h) => acc + h.rm.cx, 0) / wcHits.length;
  const avgZ = wcHits.reduce((acc, h) => acc + h.rm.cz, 0) / wcHits.length;
  return {
    cx: avgX + (wcHits[0].rm.w * 0.24),
    cz: avgZ - (wcHits[0].rm.d * 0.26),
    floors: wcHits.map(h => h.floorIdx)
  };
}

function createAirflowArrowMesh() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.4,
    metalness: 0.0,
    transparent: true,
    opacity: 0.45,
    depthWrite: false
  });
  // Pointed aerodynamic chevron cone aligned along +Z (for lookAt!)
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.20, 10), mat);
  cone.rotation.x = Math.PI / 2;
  cone.position.z = 0.08;
  g.add(cone);

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.010, 0.21, 8), mat);
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -0.10;
  g.add(tail);

  return g;
}

function rebuildArchEffects3D() {
  if (!state.threeReady || !house3D.root) return;
  if (archEffects3D.root) {
    house3D.root.remove(archEffects3D.root);
    disposeGroupRecursive(archEffects3D.root);
  }

  const root = new THREE.Group();
  root.name = 'ArchAnalysisEffects';
  const airflowGroup = new THREE.Group();
  const sunbeamsGroup = new THREE.Group();
  const plumbingGroup = new THREE.Group();

  const nFloors = Math.max(1, house3D.floorGroups.length);
  const totalH = nFloors * FLOOR_H;
  const hw = (house3D.worldW || 8) * 0.47;
  const hd = (house3D.worldD || 10) * 0.47;

  const atriumAnchor = findAnchorOnFloors(['atrium', 'stairs', 'backyard']) || { cx: 0, cz: -0.2, w: 1.6, d: 1.6 };
  const backyardAnchor = findAnchorOnFloors(['backyard', 'laundry']);
  const laundryAnchor = findAnchorOnFloors(['laundry', 'terrace']);
  const wcStack = findWcStackAnchor();

  /* ------------------------------------------------------------------------
     1. ANIMATED LIGHT-BLUE AIRFLOW STREAMLINES & ARROWS (`airflowGroup`)
     ------------------------------------------------------------------------ */
  archEffects3D.airflowTracks = [];
  const rearX = backyardAnchor ? backyardAnchor.cx : atriumAnchor.cx;
  const rearZ = backyardAnchor ? backyardAnchor.cz : -hd * 0.85;
  const topExitX = laundryAnchor ? laundryAnchor.cx : atriumAnchor.cx;
  const topExitZ = laundryAnchor ? laundryAnchor.cz : -hd * 0.65;

  const streamDefs = [
    // Track 1: Front cool breeze -> Living -> Atrium -> Backyard exhaust
    [
      new THREE.Vector3(-hw * 0.18, 1.05, hd * 0.92),
      new THREE.Vector3(-hw * 0.10, 1.15, hd * 0.40),
      new THREE.Vector3(atriumAnchor.cx, 1.35, atriumAnchor.cz),
      new THREE.Vector3(rearX, 1.45, rearZ),
      new THREE.Vector3(rearX, 2.35, rearZ - 0.85)
    ],
    // Track 2: Thermal chimney updraft rising through Giếng trời / Cầu thang across floors
    [
      new THREE.Vector3(atriumAnchor.cx + 0.15, 0.85, hd * 0.65),
      new THREE.Vector3(atriumAnchor.cx, 1.30, atriumAnchor.cz + 0.25),
      new THREE.Vector3(atriumAnchor.cx - 0.12, Math.min(totalH * 0.55, 1.2 + FLOOR_H), atriumAnchor.cz),
      new THREE.Vector3(atriumAnchor.cx + 0.10, totalH - 0.65, atriumAnchor.cz - 0.18),
      new THREE.Vector3(topExitX, totalH + 1.15, topExitZ)
    ],
    // Track 3: Upper-level cross-ventilation (Balcony -> Upper floor -> Sân phơi / Sân sau)
    [
      new THREE.Vector3(hw * 0.22, Math.max(1.5, (nFloors - 1) * FLOOR_H + 1.05), hd * 0.92),
      new THREE.Vector3(hw * 0.12, Math.max(1.6, (nFloors - 1) * FLOOR_H + 1.18), hd * 0.25),
      new THREE.Vector3(atriumAnchor.cx + 0.18, Math.max(1.7, (nFloors - 1) * FLOOR_H + 1.30), atriumAnchor.cz - 0.20),
      new THREE.Vector3(topExitX, Math.max(2.0, (nFloors - 1) * FLOOR_H + 1.55), rearZ - 0.55)
    ]
  ];

  streamDefs.forEach((pts, tIdx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 44, 0.020, 6, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.renderOrder = 10;
    airflowGroup.add(tubeMesh);

    const arrows = [];
    const arrowCount = 3;
    for (let a = 0; a < arrowCount; a++) {
      const ar = createAirflowArrowMesh();
      ar.renderOrder = 11;
      airflowGroup.add(ar);
      arrows.push({ mesh: ar, phase: a / arrowCount });
    }
    archEffects3D.airflowTracks.push({ curve, tubeMat, arrows, speed: 0.85 + tIdx * 0.12 });
  });

  /* ------------------------------------------------------------------------
     2. SOFT VOLUMETRIC SKYLIGHT SUNBEAMS (`sunbeamsGroup`)
     ------------------------------------------------------------------------ */
  archEffects3D.sunbeamUnits = [];
  const sunTargets = [{ cx: atriumAnchor.cx, cz: atriumAnchor.cz, span: clamp(Math.min(atriumAnchor.w || 1.6, atriumAnchor.d || 1.6), 1.15, 2.5) }];
  if (backyardAnchor && (Math.hypot(backyardAnchor.cx - atriumAnchor.cx, backyardAnchor.cz - atriumAnchor.cz) > 1.5)) {
    sunTargets.push({ cx: backyardAnchor.cx, cz: backyardAnchor.cz, span: clamp(Math.min(backyardAnchor.w || 1.4, backyardAnchor.d || 1.2), 0.95, 2.0) });
  }

  sunTargets.forEach((st, idx) => {
    const unit = new THREE.Group();
    const beamH = totalH + 2.4;
    const beamW = st.span * 0.92;

    // 3 crossed translucent vertical sunbeam planes with soft feathered gradient alpha
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      map: texCache.sunbeamAlpha,
      transparent: true,
      opacity: idx === 0 ? 0.18 : 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const shaftGroup = new THREE.Group();
    [0, Math.PI / 3, (Math.PI * 2) / 3].forEach(ang => {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(beamW, beamH), planeMat);
      pl.rotation.y = ang;
      pl.renderOrder = 9;
      shaftGroup.add(pl);
    });
    // Slight natural sun angle
    shaftGroup.rotation.z = 0.08;
    shaftGroup.rotation.x = -0.05;
    shaftGroup.position.y = beamH * 0.5 + 0.15;
    unit.add(shaftGroup);

    // Subtle glowing skylight aperture frame at the top
    const ringGeo = new THREE.RingGeometry(beamW * 0.36, beamW * 0.46, 24);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const topRing = new THREE.Mesh(ringGeo, ringMat);
    topRing.rotation.x = -Math.PI / 2;
    topRing.position.y = totalH + 0.45;
    topRing.visible = false; // bỏ vòng sáng gắt
    unit.add(topRing);

    // Warm sunlit pool glow on Floor 1
    const poolGeo = new THREE.CircleGeometry(beamW * 0.52, 24);
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.30,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const pool = new THREE.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = SLAB_H + 0.08;
    pool.visible = false; // bỏ vòng loang sáng dưới sàn
    unit.add(pool);

    unit.position.set(st.cx, 0, st.cz);
    sunbeamsGroup.add(unit);
    archEffects3D.sunbeamUnits.push({ unit, shaftGroup, topRing, planeMat, poolMat, baseH: beamH, baseOpacity: idx === 0 ? 0.18 : 0.15 });
  });

  /* ------------------------------------------------------------------------
     3. VERTICAL WC TECHNICAL PLUMBING SHAFT (`plumbingGroup`)
     ------------------------------------------------------------------------ */
  const shaftH = Math.max(1.5, totalH - 0.12); // giữ trong phạm vi chiều cao các tầng, không vọt lên trời
  const pRoot = new THREE.Group();
  pRoot.position.set(wcStack.cx, 0, wcStack.cz);

  // Translucent technical shaft box highlight (hộp kỹ thuật trục WC)
  const chaseGeo = new THREE.BoxGeometry(0.36, shaftH, 0.28);
  const chaseMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.06,
    depthWrite: false
  });
  const chaseBox = new THREE.Mesh(chaseGeo, chaseMat);
  chaseBox.position.y = shaftH * 0.5;
  chaseBox.renderOrder = 8;
  const chaseEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(chaseGeo),
    new THREE.LineBasicMaterial({ color: 0x9ccbe6, transparent: true, opacity: 0.4 })
  );
  chaseBox.add(chaseEdges);
  pRoot.add(chaseBox);

  // 3 color-coded vertical MEP riser pipes
  const pipeSpecs = [
    { x: -0.08, z: 0.0, r: 0.030, col: 0xe9a86a, em: 0xb9783a }, // Main drainage stack (Amber)
    { x:  0.05, z: 0.03, r: 0.020, col: 0x7fb6dc, em: 0x4a86ad }, // Cold water supply (Cyan)
    { x:  0.11, z: -0.03, r: 0.016, col: 0x8fcab5, em: 0x5d9c86 } // Vent pipe (Emerald)
  ];
  const pipes = [];
  pipeSpecs.forEach(sp => {
    const pMat = new THREE.MeshStandardMaterial({
      color: sp.col,
      emissive: sp.em,
      emissiveIntensity: 0.3,
      roughness: 0.4,
      metalness: 0.1,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    const pMesh = new THREE.Mesh(new THREE.CylinderGeometry(sp.r, sp.r, shaftH, 12), pMat);
    pMesh.position.set(sp.x, shaftH * 0.5, sp.z);
    pMesh.renderOrder = 9;
    pRoot.add(pMesh);
    pipes.push(pMesh);
  });

  // Floor penetration collars + horizontal branch stubs connecting each floor's WC
  const collars = [];
  for (let f = 0; f < nFloors; f++) {
    const cGrp = new THREE.Group();
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.20, 0.012, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xf2d48a, transparent: true, opacity: 0.5 })
    );
    collar.rotation.x = Math.PI / 2;
    cGrp.add(collar);

    // Horizontal stub into WC fixture area
    const stub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3, roughness: 0.4, transparent: true, opacity: 0.6 })
    );
    stub.rotation.z = Math.PI / 2;
    stub.position.set(-0.26, 0.26, 0.14);
    cGrp.add(stub);

    cGrp.position.y = f * FLOOR_H + SLAB_H + 0.06;
    pRoot.add(cGrp);
    collars.push({ grp: cGrp, floorIdx: f });
  }

  // Animated vertical flow pulse beads moving cleanly up/down the shaft
  const pulses = [];
  for (let i = 0; i < 4; i++) {
    const isSupply = i % 2 === 0;
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 10, 8),
      new THREE.MeshBasicMaterial({
        color: isSupply ? 0x7dd3fc : 0xfcd34d,
        transparent: true,
        opacity: 0.6
      })
    );
    pulse.position.set(isSupply ? 0.05 : -0.08, 0.5, isSupply ? 0.03 : 0);
    pulse.renderOrder = 12;
    pRoot.add(pulse);
    pulses.push({ mesh: pulse, dir: isSupply ? 1 : -1, phase: i * 0.25 });
  }

  plumbingGroup.add(pRoot);
  archEffects3D.plumbingData = { pRoot, chaseBox, pipes, collars, pulses, baseH: shaftH };

  root.add(airflowGroup);
  root.add(sunbeamsGroup);
  root.add(plumbingGroup);
  house3D.root.add(root);

  archEffects3D.root = root;
  archEffects3D.airflowGroup = airflowGroup;
  archEffects3D.sunbeamsGroup = sunbeamsGroup;
  archEffects3D.plumbingGroup = plumbingGroup;
}

const _tmpAirPos = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
const _tmpAirTan = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
const _tmpAirLook = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;

function updateArchEffects3D(sceneObj, localProg) {
  if (!archEffects3D.root) return { airflow: false, sunbeams: false, plumbing: false };
  const active = resolveActiveArchEffects(sceneObj);

  // Compute current dynamic stack height (handles exploded_floors & single-floor cutaway!)
  let topVisibleY = FLOOR_H;
  house3D.floorGroups.forEach(fg => {
    if (fg.group.visible) {
      topVisibleY = Math.max(topVisibleY, fg.group.position.y + FLOOR_H);
    }
  });
  const nFloors = Math.max(1, house3D.floorGroups.length);
  const fullH = nFloors * FLOOR_H;
  const heightRatio = clamp(topVisibleY / Math.max(0.5, fullH), 0.36, 2.2);

  // 1. Update Airflow Arrows
  archEffects3D.airflowGroup.visible = active.airflow;
  if (active.airflow) {
    archEffects3D.airflowGroup.scale.y = clamp(heightRatio, 0.55, 1.65);
    archEffects3D.airflowTracks.forEach(tr => {
      tr.tubeMat.opacity = 0.16 + 0.06 * Math.sin(localProg * Math.PI * 4);
      tr.arrows.forEach(a => {
        const u = (localProg * tr.speed * 1.45 + a.phase) % 1.0;
        const pos = tr.curve.getPointAt(u, _tmpAirPos || new THREE.Vector3());
        const tan = tr.curve.getTangentAt(u, _tmpAirTan || new THREE.Vector3());
        a.mesh.position.copy(pos);
        const lookTarget = (_tmpAirLook || new THREE.Vector3()).copy(pos).add(tan);
        a.mesh.lookAt(lookTarget);
        const edgeFade = u < 0.08 ? u / 0.08 : (u > 0.90 ? (1 - u) / 0.10 : 1);
        const sc = clamp(edgeFade, 0.01, 1.0);
        a.mesh.scale.setScalar(sc);
      });
    });
  }

  // 2. Update Skylight Sunbeams
  archEffects3D.sunbeamsGroup.visible = active.sunbeams;
  if (active.sunbeams) {
    const shimmer = 0.88 + 0.18 * Math.sin(localProg * Math.PI * 5);
    archEffects3D.sunbeamUnits.forEach(u => {
      const targetBeamH = topVisibleY + 2.2;
      const sy = targetBeamH / Math.max(1, u.baseH);
      u.shaftGroup.scale.y = sy;
      u.shaftGroup.position.y = targetBeamH * 0.5 + 0.1;
      u.topRing.position.y = topVisibleY + 0.35;
      u.planeMat.opacity = u.baseOpacity * shimmer;
      u.poolMat.opacity = 0;
    });
  }

  // 3. Update Vertical WC Plumbing Shaft
  archEffects3D.plumbingGroup.visible = active.plumbing;
  if (active.plumbing && archEffects3D.plumbingData) {
    const pd = archEffects3D.plumbingData;
    const dynH = Math.min(topVisibleY, pd.baseH + 0.12) - 0.12;
    const sy = dynH / Math.max(1, pd.baseH);
    pd.chaseBox.scale.y = sy;
    pd.chaseBox.position.y = dynH * 0.5;
    pd.pipes.forEach(p => {
      p.scale.y = sy;
      p.position.y = dynH * 0.5;
    });
    pd.collars.forEach(c => {
      const fg = house3D.floorGroups[c.floorIdx];
      c.grp.visible = !!(fg && fg.group.visible);
      if (fg) c.grp.position.y = fg.group.position.y + SLAB_H + 0.08;
    });
    pd.pulses.forEach(pl => {
      const u = (localProg * 1.6 + pl.phase) % 1.0;
      const yNorm = pl.dir > 0 ? u : (1 - u);
      pl.mesh.position.y = lerp(0.25, dynH - 0.2, yNorm);
    });
  }

  return active;
}
