/* NHÀ 3D AI STUDIO v14.0 — PROCEDURAL CANVAS 2D PBR TEXTURES (ZERO EXTERNAL IMAGES) */
/* Generates synced diffuse map (sRGB), roughnessMap (Linear), and bumpMap (Linear)
   for porcelain floor tiles with grout, oak wood planks, light marble/stone, paving & sunbeams. */

const texCache = {};

function makeCanvasTexture(drawFn, size = 512, repeatX = 2, repeatY = 2, isColor = true) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  drawFn(g, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if ('colorSpace' in tex) {
    tex.colorSpace = isColor && THREE.SRGBColorSpace ? THREE.SRGBColorSpace : (THREE.NoColorSpace || '');
  }
  tex.needsUpdate = true;
  return tex;
}

// Deterministic lightweight pseudo-random for crisp repeatable procedural grain
function texRand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function initProceduralTextures() {
  if (typeof THREE === 'undefined' || texCache.ready) return;

  /* ------------------------------------------------------------------------
     1. BRIGHT VEINED PORCELAIN FLOOR TILE WITH CRISP GROUT (Phòng khách & Bếp)
     ------------------------------------------------------------------------ */
  const tileGrid = 4;
  texCache.tile = makeCanvasTexture((g, s) => {
    const cw = s / tileGrid;
    // Darker crisp architectural slate grout so every tile grid reads clearly
    g.fillStyle = '#6c7785';
    g.fillRect(0, 0, s, s);

    for (let ty = 0; ty < tileGrid; ty++) {
      for (let tx = 0; tx < tileGrid; tx++) {
        const x0 = tx * cw + 3.5;
        const y0 = ty * cw + 3.5;
        const w = cw - 7;
        const h = cw - 7;
        const seed = tx * 19 + ty * 47 + 3;
        const shift = Math.round((texRand(seed) - 0.5) * 10);
        const r = 236 + shift, gr = 237 + shift, b = 238 + shift;

        // Clean bright cool-ivory porcelain base
        const grad = g.createLinearGradient(x0, y0, x0 + w, y0 + h);
        grad.addColorStop(0, `rgb(${Math.min(248, r + 6)}, ${Math.min(248, gr + 6)}, ${Math.min(249, b + 5)})`);
        grad.addColorStop(1, `rgb(${r - 8}, ${gr - 7}, ${b - 6})`);
        g.fillStyle = grad;
        g.fillRect(x0, y0, w, h);

        // Distinct architectural stone veining inside each tile
        g.save();
        g.beginPath();
        g.rect(x0, y0, w, h);
        g.clip();
        for (let v = 0; v < 4; v++) {
          g.strokeStyle = v % 2 === 0 ? 'rgba(98, 110, 126, 0.28)' : 'rgba(136, 146, 160, 0.22)';
          g.lineWidth = v === 0 ? 2.4 : 1.4;
          const sx = x0 + texRand(seed + v * 7) * w;
          const sy = y0 + texRand(seed + v * 11) * h;
          g.beginPath();
          g.moveTo(sx - 44, sy - 26);
          g.bezierCurveTo(
            sx - 12, sy + (texRand(seed + v) - 0.5) * 42,
            sx + 22, sy - (texRand(seed + v + 2) - 0.5) * 38,
            sx + 56, sy + 28
          );
          g.stroke();
        }
        // Subtle chamfer highlight along top-left edge of tile
        g.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        g.lineWidth = 1.4;
        g.strokeRect(x0 + 0.7, y0 + 0.7, w - 1.4, h - 1.4);
        g.restore();
      }
    }
  }, 512, 2.5, 2.5, true);

  texCache.tileRoughness = makeCanvasTexture((g, s) => {
    const cw = s / tileGrid;
    // Matte grout lines (high roughness ~0.92 -> rgb 235)
    g.fillStyle = '#ebebeb';
    g.fillRect(0, 0, s, s);
    for (let ty = 0; ty < tileGrid; ty++) {
      for (let tx = 0; tx < tileGrid; tx++) {
        // Satin porcelain surface (roughness ~0.26..0.34 -> rgb 66..86)
        const v = 68 + Math.round(texRand(tx * 17 + ty * 31) * 16);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(tx * cw + 3.5, ty * cw + 3.5, cw - 7, cw - 7);
      }
    }
  }, 512, 2.5, 2.5, false);

  texCache.tileBump = makeCanvasTexture((g, s) => {
    const cw = s / tileGrid;
    g.fillStyle = '#1e1e1e';
    g.fillRect(0, 0, s, s);
    g.fillStyle = '#dedede';
    for (let ty = 0; ty < tileGrid; ty++) {
      for (let tx = 0; tx < tileGrid; tx++) {
        g.fillRect(tx * cw + 3.5, ty * cw + 3.5, cw - 7, cw - 7);
      }
    }
  }, 512, 2.5, 2.5, false);

  /* ------------------------------------------------------------------------
     2. DEEP WARM WALNUT-OAK WOOD FLOOR PLANKS (Phòng ngủ, Sinh hoạt chung, Phòng thờ)
     ------------------------------------------------------------------------ */
  const woodPlanks = 8;
  texCache.wood = makeCanvasTexture((g, s) => {
    const pw = s / woodPlanks;
    g.fillStyle = '#472c18';
    g.fillRect(0, 0, s, s);

    for (let i = 0; i < woodPlanks; i++) {
      const x0 = i * pw;
      const tone = Math.round((texRand(i * 23 + 5) - 0.5) * 24);
      // Deep warm roasted walnut-oak contrasting richly against soft grey walls
      const r = 138 + tone, gr = 92 + Math.round(tone * 0.78), b = 56 + Math.round(tone * 0.55);
      const grad = g.createLinearGradient(x0, 0, x0 + pw, 0);
      grad.addColorStop(0, `rgb(${r - 10}, ${gr - 8}, ${b - 6})`);
      grad.addColorStop(0.5, `rgb(${r + 8}, ${gr + 6}, ${b + 4})`);
      grad.addColorStop(1, `rgb(${r - 12}, ${gr - 9}, ${b - 7})`);
      g.fillStyle = grad;
      g.fillRect(x0 + 1.8, 0, pw - 3.6, s);

      // Rich organic flowing wood grain lines
      for (let k = 0; k < 12; k++) {
        const gx = x0 + 4 + (k / 12) * (pw - 8);
        const alpha = 0.14 + texRand(i * 41 + k * 13) * 0.16;
        g.strokeStyle = k % 3 === 0 ? `rgba(42, 22, 9, ${alpha})` : `rgba(82, 46, 22, ${alpha})`;
        g.lineWidth = 1.1 + texRand(i + k * 7) * 1.3;
        g.beginPath();
        g.moveTo(gx, 0);
        const wave = (texRand(i * 19 + k) - 0.5) * 7;
        g.bezierCurveTo(gx + wave, s * 0.33, gx - wave, s * 0.66, gx, s);
        g.stroke();
      }

      // Staggered plank horizontal end-joint
      const jy = Math.round(((i * 137 + 55) % (s - 64)) + 32);
      g.fillStyle = 'rgba(34, 18, 8, 0.75)';
      g.fillRect(x0 + 1, jy, pw - 2, 3);
      // Plank seam shadow
      g.fillStyle = 'rgba(30, 16, 7, 0.65)';
      g.fillRect(x0, 0, 2.2, s);
    }
  }, 512, 2.2, 2.2, true);

  texCache.woodRoughness = makeCanvasTexture((g, s) => {
    const pw = s / woodPlanks;
    g.fillStyle = '#efefef';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < woodPlanks; i++) {
      const x0 = i * pw;
      const base = 118 + Math.round(texRand(i * 29 + 1) * 24);
      g.fillStyle = `rgb(${base},${base},${base})`;
      g.fillRect(x0 + 2, 0, pw - 4, s);
      g.strokeStyle = `rgb(${base + 22},${base + 22},${base + 22})`;
      g.lineWidth = 1.6;
      for (let k = 0; k < 6; k++) {
        const gx = x0 + 5 + (k / 6) * (pw - 10);
        g.beginPath(); g.moveTo(gx, 0); g.lineTo(gx, s); g.stroke();
      }
      const jy = Math.round(((i * 137 + 55) % (s - 64)) + 32);
      g.fillStyle = '#f0f0f0';
      g.fillRect(x0, jy, pw, 3);
    }
  }, 512, 2.2, 2.2, false);

  texCache.woodBump = makeCanvasTexture((g, s) => {
    const pw = s / woodPlanks;
    g.fillStyle = '#9e9e9e';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < woodPlanks; i++) {
      g.fillStyle = '#181818';
      g.fillRect(i * pw, 0, 2.8, s);
      const jy = Math.round(((i * 137 + 55) % (s - 64)) + 32);
      g.fillRect(i * pw, jy, pw, 2.8);
    }
  }, 512, 2.2, 2.2, false);

  /* ------------------------------------------------------------------------
     3. ARCHITECTURAL MARBLE / STONE VEINING (WC) & DARK CHARCOAL STONE (Mặt bếp & Bàn đảo)
     ------------------------------------------------------------------------ */
  texCache.marble = makeCanvasTexture((g, s) => {
    const grad = g.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#dde3ea');
    grad.addColorStop(0.5, '#d2d9e2');
    grad.addColorStop(1, '#dbe1e8');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);

    for (let p = 0; p < 24; p++) {
      const px = texRand(p * 13 + 1) * s;
      const py = texRand(p * 29 + 2) * s;
      const rad = 36 + texRand(p * 7) * 85;
      const rg = g.createRadialGradient(px, py, 2, px, py, rad);
      rg.addColorStop(0, 'rgba(130, 144, 162, 0.22)');
      rg.addColorStop(1, 'rgba(130, 144, 162, 0)');
      g.fillStyle = rg;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }

    for (let v = 0; v < 16; v++) {
      g.strokeStyle = v % 3 === 0 ? 'rgba(71, 85, 105, 0.30)' : 'rgba(100, 116, 139, 0.22)';
      g.lineWidth = v % 4 === 0 ? 2.4 : 1.2;
      g.beginPath();
      let vx = texRand(v * 31) * s;
      let vy = texRand(v * 17) * s;
      g.moveTo(vx, vy);
      for (let seg = 0; seg < 5; seg++) {
        vx += (texRand(v * 11 + seg * 5) - 0.35) * 110;
        vy += (texRand(v * 19 + seg * 7) - 0.35) * 95;
        g.lineTo(vx, vy);
      }
      g.stroke();
    }

    const half = s / 2;
    g.strokeStyle = 'rgba(71, 85, 105, 0.38)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(half, 0); g.lineTo(half, s);
    g.moveTo(0, half); g.lineTo(s, half);
    g.stroke();
  }, 512, 2, 2, true);

  texCache.marbleRoughness = makeCanvasTexture((g, s) => {
    g.fillStyle = '#404040';
    g.fillRect(0, 0, s, s);
    for (let p = 0; p < 18; p++) {
      const px = texRand(p * 13 + 1) * s;
      const py = texRand(p * 29 + 2) * s;
      const rad = 30 + texRand(p * 7) * 70;
      const rg = g.createRadialGradient(px, py, 2, px, py, rad);
      rg.addColorStop(0, 'rgba(98, 98, 98, 0.4)');
      rg.addColorStop(1, 'rgba(64, 64, 64, 0)');
      g.fillStyle = rg;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
    const half = s / 2;
    g.strokeStyle = '#d4d4d4';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(half, 0); g.lineTo(half, s);
    g.moveTo(0, half); g.lineTo(s, half);
    g.stroke();
  }, 512, 2, 2, false);

  texCache.marbleBump = makeCanvasTexture((g, s) => {
    g.fillStyle = '#c8c8c8';
    g.fillRect(0, 0, s, s);
    const half = s / 2;
    g.strokeStyle = '#282828';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(half, 0); g.lineTo(half, s);
    g.moveTo(0, half); g.lineTo(s, half);
    g.stroke();
  }, 512, 2, 2, false);

  // Dark Charcoal-Graphite Veined Stone for Kitchen Countertop, Island & Vanity Top!
  texCache.darkStone = makeCanvasTexture((g, s) => {
    const grad = g.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#363d48');
    grad.addColorStop(0.5, '#2a303a');
    grad.addColorStop(1, '#323944');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);

    for (let p = 0; p < 22; p++) {
      const px = texRand(p * 17 + 4) * s;
      const py = texRand(p * 37 + 9) * s;
      const rad = 32 + texRand(p * 9) * 80;
      const rg = g.createRadialGradient(px, py, 2, px, py, rad);
      rg.addColorStop(0, 'rgba(84, 96, 114, 0.24)');
      rg.addColorStop(1, 'rgba(42, 48, 58, 0)');
      g.fillStyle = rg;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }

    // Fine pale quartz/marble veins across dark slate stone
    for (let v = 0; v < 14; v++) {
      g.strokeStyle = v % 3 === 0 ? 'rgba(226, 232, 240, 0.30)' : 'rgba(176, 188, 204, 0.18)';
      g.lineWidth = v % 4 === 0 ? 1.8 : 0.95;
      g.beginPath();
      let vx = texRand(v * 41) * s;
      let vy = texRand(v * 23) * s;
      g.moveTo(vx, vy);
      for (let seg = 0; seg < 6; seg++) {
        vx += (texRand(v * 13 + seg * 7) - 0.32) * 105;
        vy += (texRand(v * 21 + seg * 5) - 0.35) * 90;
        g.lineTo(vx, vy);
      }
      g.stroke();
    }
  }, 512, 1.5, 1.5, true);

  texCache.darkStoneRoughness = makeCanvasTexture((g, s) => {
    // Sleek honed dark granite/quartz (roughness ~0.22..0.30 -> rgb 56..78)
    g.fillStyle = '#424242';
    g.fillRect(0, 0, s, s);
    for (let p = 0; p < 16; p++) {
      const px = texRand(p * 17 + 4) * s;
      const py = texRand(p * 37 + 9) * s;
      const rad = 28 + texRand(p * 9) * 65;
      const rg = g.createRadialGradient(px, py, 2, px, py, rad);
      rg.addColorStop(0, 'rgba(92, 92, 92, 0.38)');
      rg.addColorStop(1, 'rgba(66, 66, 66, 0)');
      g.fillStyle = rg;
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
  }, 512, 1.5, 1.5, false);

  // Alias `wc` to `marble` for backward compatibility
  texCache.wc = texCache.marble;
  texCache.wcRoughness = texCache.marbleRoughness;

  /* ------------------------------------------------------------------------
     4. OUTDOOR ARCHITECTURAL STONE PAVING (Sân đậu xe, Sân sau, Ban công, Đế)
     ------------------------------------------------------------------------ */
  const stoneGrid = 4;
  texCache.stone = makeCanvasTexture((g, s) => {
    g.fillStyle = '#94a3b8';
    g.fillRect(0, 0, s, s);
    const cw = s / stoneGrid;
    for (let y = 0; y < stoneGrid; y++) {
      for (let x = 0; x < stoneGrid; x++) {
        const d = Math.round((texRand(x * 13 + y * 29) - 0.5) * 14);
        g.fillStyle = `rgb(${208 + d}, ${212 + d}, ${216 + d})`;
        g.fillRect(x * cw + 3, y * cw + 3, cw - 6, cw - 6);
      }
    }
    // Fine stone speckle
    for (let i = 0; i < 900; i++) {
      const rx = texRand(i * 17) * s;
      const ry = texRand(i * 31) * s;
      g.fillStyle = i % 2 === 0 ? 'rgba(71, 85, 105, 0.10)' : 'rgba(255, 255, 255, 0.14)';
      g.fillRect(rx, ry, 2, 2);
    }
  }, 512, 2.2, 2.2, true);

  texCache.stoneRoughness = makeCanvasTexture((g, s) => {
    g.fillStyle = '#ececec';
    g.fillRect(0, 0, s, s);
    const cw = s / stoneGrid;
    for (let y = 0; y < stoneGrid; y++) {
      for (let x = 0; x < stoneGrid; x++) {
        const v = 165 + Math.round(texRand(x * 11 + y * 19) * 26);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x * cw + 3, y * cw + 3, cw - 6, cw - 6);
      }
    }
  }, 512, 2.2, 2.2, false);

  texCache.stoneBump = makeCanvasTexture((g, s) => {
    g.fillStyle = '#b4b4b4';
    g.fillRect(0, 0, s, s);
    const cw = s / stoneGrid;
    g.strokeStyle = '#252525';
    g.lineWidth = 4;
    for (let i = 0; i <= stoneGrid; i++) {
      g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, s); g.stroke();
      g.beginPath(); g.moveTo(0, i * cw); g.lineTo(s, i * cw); g.stroke();
    }
  }, 512, 2.2, 2.2, false);

  /* ------------------------------------------------------------------------
     5. ARCHITECTURAL PLINTH CONCRETE / MICRO-CEMENT TEXTURE
     ------------------------------------------------------------------------ */
  texCache.plinth = makeCanvasTexture((g, s) => {
    g.fillStyle = '#dce3ec';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) {
      const rx = texRand(i * 19 + 3) * s;
      const ry = texRand(i * 43 + 7) * s;
      const sz = 1 + texRand(i * 5) * 3;
      g.fillStyle = i % 2 === 0 ? 'rgba(100, 116, 139, 0.08)' : 'rgba(255, 255, 255, 0.18)';
      g.fillRect(rx, ry, sz, sz);
    }
  }, 256, 3, 3, true);

  /* ------------------------------------------------------------------------
     6. GRASS, ROOF TILES & VOLUMETRIC SUNBEAM ALPHA TEXTURE
     ------------------------------------------------------------------------ */
  texCache.grass = makeCanvasTexture((g, s) => {
    g.fillStyle = '#5c7c58';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const rx = ((i * 73) % s);
      const ry = ((i * 139) % s);
      g.fillStyle = i % 3 === 0 ? '#6e9468' : (i % 3 === 1 ? '#4b6b47' : '#7ea576');
      g.fillRect(rx, ry, 3, 5);
    }
  }, 256, 3, 3, true);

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
  }, 256, 3, 3, true);

  // Soft vertical + horizontal feathered alpha gradient for translucent skylight sunbeams
  texCache.sunbeamAlpha = makeCanvasTexture((g, s) => {
    g.clearRect(0, 0, s, s);
    const vGrad = g.createLinearGradient(0, 0, 0, s);
    vGrad.addColorStop(0.0, 'rgba(255, 248, 210, 0.0)');
    vGrad.addColorStop(0.14, 'rgba(255, 245, 195, 0.78)');
    vGrad.addColorStop(0.65, 'rgba(255, 238, 175, 0.42)');
    vGrad.addColorStop(1.0, 'rgba(255, 235, 165, 0.0)');
    g.fillStyle = vGrad;
    g.fillRect(0, 0, s, s);

    // Soft horizontal falloff so beam edges never look hard
    g.globalCompositeOperation = 'destination-in';
    const hGrad = g.createLinearGradient(0, 0, s, 0);
    hGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
    hGrad.addColorStop(0.28, 'rgba(255,255,255,0.85)');
    hGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
    hGrad.addColorStop(0.72, 'rgba(255,255,255,0.85)');
    hGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
    g.fillStyle = hGrad;
    g.fillRect(0, 0, s, s);
    g.globalCompositeOperation = 'source-over';
  }, 256, 1, 1, true);
  texCache.sunbeamAlpha.wrapS = THREE.ClampToEdgeWrapping;
  texCache.sunbeamAlpha.wrapT = THREE.ClampToEdgeWrapping;

  // 9. LIGHTWEIGHT WOVEN FABRIC PBR (256px) for Sofas & Bedding (removes flat plastic look)
  texCache.fabric = makeCanvasTexture((g, s) => {
    g.fillStyle = '#e8e8e6';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      g.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
      g.fillRect(0, y, s, 2);
    }
    for (let x = 0; x < s; x += 4) {
      g.fillStyle = x % 8 === 0 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
      g.fillRect(x, 0, 2, s);
    }
  }, 256, 3, 3, true);

  texCache.fabricBump = makeCanvasTexture((g, s) => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      for (let x = 0; x < s; x += 4) {
        const hi = ((x + y) / 4) % 2 === 0;
        g.fillStyle = hi ? '#9a9a9a' : '#686868';
        g.fillRect(x, y, 2, 2);
      }
    }
  }, 256, 3, 3, false);

  // 10. SOFT FURNITURE CONTACT SHADOW (128px radial/rounded gradient, zero GPU cost on mobile)
  texCache.contactShadow = makeCanvasTexture((g, s) => {
    g.clearRect(0, 0, s, s);
    const rg = g.createRadialGradient(s * 0.5, s * 0.5, s * 0.10, s * 0.5, s * 0.5, s * 0.50);
    rg.addColorStop(0.0, 'rgba(6, 10, 20, 0.72)');
    rg.addColorStop(0.58, 'rgba(6, 10, 20, 0.34)');
    rg.addColorStop(1.0, 'rgba(6, 10, 20, 0.0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, s, s);
  }, 128, 1, 1, true);
  texCache.contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  texCache.contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  texCache.ready = true;
}

function getFloorMaterialMaps(texKey) {
  initProceduralTextures();
  if (texKey === 'tile') {
    return {
      map: texCache.tile,
      roughnessMap: texCache.tileRoughness,
      bumpMap: texCache.tileBump,
      bumpScale: 0.018,
      roughness: 1.0,
      metalness: 0.04,
      envMapIntensity: 1.15
    };
  }
  if (texKey === 'wood') {
    return {
      map: texCache.wood,
      roughnessMap: texCache.woodRoughness,
      bumpMap: texCache.woodBump,
      bumpScale: 0.022,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.92
    };
  }
  if (texKey === 'marble' || texKey === 'wc') {
    return {
      map: texCache.marble,
      roughnessMap: texCache.marbleRoughness,
      bumpMap: texCache.marbleBump,
      bumpScale: 0.015,
      roughness: 1.0,
      metalness: 0.05,
      envMapIntensity: 1.28
    };
  }
  if (texKey === 'stone') {
    return {
      map: texCache.stone,
      roughnessMap: texCache.stoneRoughness,
      bumpMap: texCache.stoneBump,
      bumpScale: 0.024,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.92
    };
  }
  return {
    map: texCache[texKey] || texCache.grass,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.55
  };
}
