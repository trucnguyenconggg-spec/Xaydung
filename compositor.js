/* NHÀ 3D AI STUDIO v14.2 — EDITORIAL TYPOGRAPHY, GLASSMORPHISM & INTERIOR CALLOUT CARDS */
/* ==========================================================================
   2D COMPOSITOR — HERO KEYWORD MASK SLIDE-UP, GLASSMORPHISM & CALLOUT PHOTOS
   ========================================================================== */
const FONT_ARCH = '"Be Vietnam Pro", "Montserrat", sans-serif';
const FONT_HERO_NUM = '"Montserrat", "Be Vietnam Pro", sans-serif';

function easeOutQuart(t) {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 4);
}

let _canvasFontsLoadedPromise = null;
async function ensureCanvasFontsLoaded() {
  if (!document.fonts || typeof document.fonts.load !== 'function') return true;
  if (!_canvasFontsLoadedPromise) {
    _canvasFontsLoadedPromise = Promise.allSettled([
      document.fonts.load('700 30px "Be Vietnam Pro"'),
      document.fonts.load('800 38px "Be Vietnam Pro"'),
      document.fonts.load('900 84px "Be Vietnam Pro"'),
      document.fonts.load('800 42px "Montserrat"'),
      document.fonts.load('900 92px "Montserrat"'),
      document.fonts.load('800 28px "JetBrains Mono"')
    ]).then(() => document.fonts.ready).catch(() => true);
  }
  return _canvasFontsLoadedPromise;
}

function roundRectPath(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

// Architectural Glassmorphism panel: translucent smoked dark backdrop + frosted top sheen + crisp 1px luminous border
function drawGlassPanel(c, x, y, w, h, r = 18, opts = {}) {
  const fillAlpha = opts.fillAlpha !== undefined ? opts.fillAlpha : 0.68;
  const borderColor = opts.borderColor || 'rgba(255, 255, 255, 0.24)';
  const borderWidth = opts.borderWidth !== undefined ? opts.borderWidth : 1.3;
  const tintRgb = opts.tintRgb || '10, 16, 28';

  c.save();
  // Soft grounded architectural shadow
  c.shadowColor = 'rgba(0, 0, 0, 0.48)';
  c.shadowBlur = opts.shadowBlur !== undefined ? opts.shadowBlur : 24;
  c.shadowOffsetY = opts.shadowOffsetY !== undefined ? opts.shadowOffsetY : 8;
  roundRectPath(c, x, y, w, h, r);
  c.fillStyle = `rgba(${tintRgb}, ${fillAlpha})`;
  c.fill();
  c.restore();

  // Frosted diagonal glass highlight sheen inside the card
  c.save();
  roundRectPath(c, x, y, w, h, r);
  c.clip();
  const sheen = c.createLinearGradient(x, y, x + w * 0.35, y + h);
  sheen.addColorStop(0.0, 'rgba(255, 255, 255, 0.13)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.03)');
  sheen.addColorStop(1.0, 'rgba(255, 255, 255, 0.00)');
  c.fillStyle = sheen;
  c.fillRect(x, y, w, h);

  // Subtle top luminous hairline inside glass edge
  const topRim = c.createLinearGradient(x, y, x + w, y);
  topRim.addColorStop(0.0, 'rgba(255, 255, 255, 0.04)');
  topRim.addColorStop(0.35, 'rgba(255, 255, 255, 0.30)');
  topRim.addColorStop(0.75, 'rgba(245, 196, 81, 0.28)');
  topRim.addColorStop(1.0, 'rgba(255, 255, 255, 0.04)');
  c.fillStyle = topRim;
  c.fillRect(x + r * 0.4, y, w - r * 0.8, 1.5);
  c.restore();

  // Crisp delicate 1px glass border
  c.save();
  roundRectPath(c, x, y, w, h, r);
  c.lineWidth = borderWidth;
  c.strokeStyle = borderColor;
  c.stroke();
  c.restore();
}

function wrapTextLines(c, text, maxW) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = cur + ' ' + words[i];
    if (c.measureText(test).width <= maxW) cur = test;
    else { lines.push(cur); cur = words[i]; }
  }
  lines.push(cur);
  return lines;
}

function seededRand(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawCoverPhoto(c, img, alpha, scale) {
  if (!img || !img.naturalWidth) return;
  c.save();
  c.globalAlpha = alpha;
  c.translate(W / 2, H / 2);
  const ratio = Math.max(W / img.naturalWidth, H / img.naturalHeight) * scale;
  const dw = img.naturalWidth * ratio;
  const dh = img.naturalHeight * ratio;
  c.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  c.restore();
}

// Lightweight 10-particle edge-framed coins (zero lag!)
function drawLightCoins(c, localProg, alphaMul = 1) {
  const count = 10;
  c.save();
  for (let i = 0; i < count; i++) {
    const r1 = seededRand(i * 4.7 + 1);
    const r2 = seededRand(i * 8.3 + 2);
    const speed = 0.90 + r2 * 0.50;
    const tLoop = (localProg * speed + r1) % 1.0;
    const isLeft = i % 2 === 0;
    const x = (isLeft ? (65 + r1 * 165) : (W - 230 + r1 * 165)) + Math.sin(tLoop * Math.PI * 2 + i) * 20;
    const y = lerp(-70, H + 70, tLoop);
    const rot = (tLoop * 2.5 + r1 * 5.0) * (isLeft ? 1 : -1);
    const isBill = i % 3 === 0;

    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.globalAlpha = alphaMul * (tLoop < 0.12 ? tLoop / 0.12 : (tLoop > 0.85 ? (1 - tLoop) / 0.15 : 0.80));

    if (isBill) {
      roundRectPath(c, -34, -17, 68, 34, 6);
      c.fillStyle = '#15803d';
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = '#fde047';
      c.stroke();
      c.fillStyle = '#fde047';
      c.font = '900 17px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('$', 0, 1);
    } else {
      c.beginPath();
      c.arc(0, 0, 20, 0, Math.PI * 2);
      c.fillStyle = '#f59e0b';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = '#fef08a';
      c.stroke();
      c.fillStyle = '#78350f';
      c.font = '900 19px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('₫', 0, 1);
    }
    c.restore();
  }
  c.restore();
}

// HOOK 1 & 2 & 3 HELPER: Shows the finished Hero House Photo for first ~44% of Hook,
// then Soft-Light-Blooms seamlessly directly into the rising 2.5D model!
function drawHeroPhotoLeadIn(c, th, localProg) {
  const vid = state.introVideoEl;
  const hasVid = vid && vid.readyState >= 2 && vid.videoWidth > 0;
  const heroImg = state.introHouseImg || state.landPhotoImg || state.finalHouseImg;
  if (!hasVid && !heroImg) return false;

  // Giữ ảnh ~2.7s (theo thời lượng cảnh), rồi crossfade 0.8s sang 3D
  const _dur = Math.max(3.2, window.__heroSceneDur || 5);
  const holdEnd = clamp(2.7 / _dur, 0.3, 0.7);
  const fadeDur = clamp(0.8 / _dur, 0.1, 0.25);
  if (localProg >= holdEnd + fadeDur) return false;

  const fadeOut = localProg <= holdEnd ? 0 : easeInOutCubic((localProg - holdEnd) / fadeDur);
  const alpha = 1 - fadeOut;
  const pMove = clamp(localProg / (holdEnd + fadeDur), 0, 1);

  if (hasVid) {
    // Sync short hook video frame cleanly for both preview and MP4 export
    const dur = Math.max(0.5, vid.duration || 4.0);
    const targetT = clamp(pMove * Math.min(dur - 0.05, 4.2), 0, Math.max(0, dur - 0.05));
    if (Math.abs((vid.currentTime || 0) - targetT) > 0.04) {
      try { vid.currentTime = targetT; } catch (e) {}
    }
    c.save();
    c.globalAlpha = alpha;
    c.translate(W / 2, H / 2);
    const ratio = Math.max(W / vid.videoWidth, H / vid.videoHeight) * lerp(1.02, 1.08, easeOutCubic(pMove));
    const dw = vid.videoWidth * ratio;
    const dh = vid.videoHeight * ratio;
    c.drawImage(vid, -dw / 2, -dh / 2, dw, dh);
    c.restore();
  } else {
    const kenScale = lerp(1.04, 1.18, easeOutCubic(pMove));
    c.save();
    c.translate(W / 2, H / 2);
    c.rotate(lerp(-0.022, 0.018, pMove)); // Dynamic subtle 3D cinematic tilt
    c.translate(-W / 2, -H / 2);
    drawCoverPhoto(c, heroImg, alpha, kenScale);
    c.restore();
  }

  // Subtle golden light sweep on the hero photo at 0.12..0.38 to grab attention
  if (localProg < holdEnd) {
    const swP = clamp(localProg / holdEnd, 0, 1);
    const sx = lerp(-260, W + 260, swP);
    c.save();
    const lg = c.createLinearGradient(sx - 120, 0, sx + 120, H * 0.4);
    lg.addColorStop(0, 'rgba(255,255,255,0)');
    lg.addColorStop(0.5, 'rgba(255, 248, 215, 0.22)');
    lg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = lg;
    c.fillRect(0, 0, W, H);
    c.restore();
  }

  // Soft bloom peak during crossfade into 2.5D
  if (fadeOut > 0.02 && fadeOut < 0.98) {
    const bloom = Math.sin(fadeOut * Math.PI) * 0.52;
    const bg = c.createRadialGradient(W / 2, H * 0.52, 40, W / 2, H * 0.52, 700);
    bg.addColorStop(0, `rgba(255, 248, 220, ${bloom})`);
    bg.addColorStop(1, 'rgba(255, 248, 220, 0)');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
  }
  return true;
}

function drawSizeChallengeOverlay(c, th, localProg) {
  const pIn = easeOutCubic(clamp(localProg / 0.22, 0, 1));
  const pOut = clamp((localProg - 0.50) / 0.22, 0, 1);
  const alpha = pIn * (1 - pOut);
  if (alpha <= 0.02) return;

  c.save();
  c.globalAlpha = alpha;
  c.translate(W / 2, H * 0.53);
  const sc = lerp(0.84, 1.04, pIn);
  c.scale(sc, sc);

  const big = `${state.landWidth}×${state.landDepth}M`;
  c.font = '900 162px "JetBrains Mono", monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineWidth = 16;
  c.strokeStyle = 'rgba(4, 7, 13, 0.92)';
  c.strokeText(big, 0, -34);
  c.fillStyle = th.accent2;
  c.fillText(big, 0, -34);

  const sub = `${state.floors} TẦNG • ${Math.round(state.landWidth * state.landDepth)}M² ĐẤT`;
  c.font = '900 44px "Be Vietnam Pro", sans-serif';
  c.lineWidth = 10;
  c.strokeText(sub, 0, 72);
  c.fillStyle = '#ffffff';
  c.fillText(sub, 0, 72);
  c.restore();
}

function drawBeforeAfterHook(c, th, localProg) {
  if (!state.finalHouseImg) return;
  const fadeOut = clamp((localProg - 0.58) / 0.24, 0, 1);
  if (fadeOut >= 0.99) return;

  const wipeP = easeInOutCubic(clamp((localProg - 0.06) / 0.46, 0, 1));
  const wipeX = lerp(W * 0.08, W * 0.92, wipeP);

  c.save();
  c.globalAlpha = 1 - fadeOut;
  c.beginPath();
  c.rect(0, 0, wipeX, H);
  c.clip();
  drawCoverPhoto(c, state.finalHouseImg, 1.0, lerp(1.02, 1.10, localProg));
  c.restore();

  // Glowing divider line
  if (fadeOut < 0.85) {
    c.save();
    c.globalAlpha = 1 - fadeOut;
    const wg = c.createLinearGradient(wipeX - 38, 0, wipeX + 38, 0);
    wg.addColorStop(0, 'rgba(255,255,255,0)');
    wg.addColorStop(0.5, th.accent2);
    wg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = wg;
    c.fillRect(wipeX - 38, 260, 76, H - 520);
    c.fillStyle = '#ffffff';
    c.fillRect(wipeX - 2.5, 260, 5, H - 520);
    c.restore();
  }
}

function drawBlueprint2DHook(c, th, localProg) {
  const bpImg = state.blueprintImgs[1];
  if (!bpImg) return;
  const fadeOut = clamp((localProg - 0.42) / 0.26, 0, 1);
  const alpha = 1 - fadeOut;
  if (alpha <= 0.02) return;

  c.save();
  c.globalAlpha = alpha * 0.96;
  const sc = lerp(0.86, 0.98, localProg);
  const ratio = Math.min((W * 0.80) / bpImg.naturalWidth, (H * 0.54) / bpImg.naturalHeight) * sc;
  const dw = bpImg.naturalWidth * ratio, dh = bpImg.naturalHeight * ratio;
  const x = (W - dw) / 2, y = H * 0.54 - dh / 2;

  roundRectPath(c, x - 14, y - 14, dw + 28, dh + 28, 22);
  c.fillStyle = 'rgba(7, 11, 18, 0.88)';
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = th.accent;
  c.stroke();
  c.drawImage(bpImg, x, y, dw, dh);
  c.restore();
}

function drawCompareSplitHook(c, th, localProg) {
  // Always keep Finished Hero House Photo as rich backdrop behind comparison cards!
  drawHeroPhotoLeadIn(c, th, localProg);
  const fadeOut = clamp((localProg - 0.50) / 0.16, 0, 1);
  const p = easeOutCubic(clamp(localProg / 0.18, 0, 1)) * (1 - fadeOut);
  if (p <= 0.02) return;

  const y = H * 0.50, h = 315, cardW = (SAFE.width - 20) / 2;
  c.save();
  c.globalAlpha = p;

  roundRectPath(c, SAFE.left, y, cardW, h, 22);
  c.fillStyle = 'rgba(28, 12, 16, 0.92)';
  c.fill();
  c.lineWidth = 3; c.strokeStyle = '#ef4444'; c.stroke();
  c.fillStyle = '#fca5a5';
  c.font = '900 32px "Be Vietnam Pro", sans-serif';
  c.textAlign = 'center';
  c.fillText('❌ CHIA KIỂU CŨ', SAFE.left + cardW / 2, y + 68);
  c.fillStyle = '#e2e8f0';
  c.font = '700 27px "Be Vietnam Pro", sans-serif';
  c.fillText('Hành lang tối & bí', SAFE.left + cardW / 2, y + 145);
  c.fillText('Thiếu phòng ngủ trệt', SAFE.left + cardW / 2, y + 198);
  c.fillText('Lãng phí diện tích', SAFE.left + cardW / 2, y + 250);

  const rx = SAFE.left + cardW + 20;
  roundRectPath(c, rx, y, cardW, h, 22);
  c.fillStyle = 'rgba(8, 28, 22, 0.92)';
  c.fill();
  c.lineWidth = 3; c.strokeStyle = '#10b981'; c.stroke();
  c.fillStyle = '#6ee7b7';
  c.font = '900 32px "Be Vietnam Pro", sans-serif';
  c.fillText('✅ CHIA CHUẨN MỚI', rx + cardW / 2, y + 68);
  c.fillStyle = '#ffffff';
  c.font = '700 27px "Be Vietnam Pro", sans-serif';
  c.fillText('Sáng thoáng 2 mặt', rx + cardW / 2, y + 145);
  c.fillText('Đủ phòng cho 3 thế hệ', rx + cardW / 2, y + 198);
  c.fillText('Tối ưu từng mét vuông', rx + cardW / 2, y + 250);
  c.restore();
}

/* ==========================================================================
   COLLISION-FREE ROOM CALLOUTS & "PHỐI CẢNH THỰC TẾ" GLASSMORPHISM PHOTO CARD
   ========================================================================== */
function getRoomInteriorPhoto(roomKey) {
  if (!state.roomPhotos || !roomKey) return null;
  if (state.roomPhotos[roomKey] && state.roomPhotos[roomKey].img && state.roomPhotos[roomKey].img.naturalWidth) {
    return state.roomPhotos[roomKey].img;
  }
  // Allow secondary WC to share WC1 perspective ONLY if wc2 has no custom upload;
  // NEVER fall back between bedrooms (Phòng ngủ 1, 2, 3 always stay 100% distinct!)
  if (roomKey === 'wc2' && state.roomPhotos.wc1 && state.roomPhotos.wc1.img && state.roomPhotos.wc1.img.naturalWidth) {
    return state.roomPhotos.wc1.img;
  }
  return null;
}

function isRoomPhotoFeatured(roomKey) {
  if (!roomKey) return false;
  const entry = state.roomPhotos && state.roomPhotos[roomKey];
  if (entry && entry.isCustom && entry.featured !== false) return true;
  if (Array.isArray(state.featuredPhotoKeys) && state.featuredPhotoKeys.length) {
    return state.featuredPhotoKeys.includes(roomKey);
  }
  return ['living', 'kitchen', 'bedroom1', 'master'].includes(roomKey);
}

// Upgraded "PHỐI CẢNH THỰC TẾ" Glassmorphism Callout Photo Card:
// Points directly to the active 3D room (paired with 3D glowing floor perimeter), capped to 3–4 highlight zones!
function drawRoomPhotoCard(c, th, rm, ax, ay, rAlpha, localProg, titleVisible, sceneObj = null) {
  if (!state.showRoomPhotos || rAlpha <= 0.03 || !isRoomPhotoFeatured(rm.key)) return false;
  const img = getRoomInteriorPhoto(rm.key);
  if (!img || !img.naturalWidth) return false;

  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';
  const fadeP = easeOutQuart(clamp(rAlpha, 0, 1));
  const cardW = 466;
  const cardH = 290;
  const cardX = SAFE.right - cardW - 6;
  const cardY = 556;

  // Smart anchor point on closest edge of card to active 3D room beacon
  const anchorX = clamp(ax, cardX + 36, cardX + cardW - 36);
  const anchorY = (cardY + cardH * 0.5 < ay) ? (cardY + cardH) : cardY;
  const slideOffset = lerp(22, 0, fadeP);

  c.save();
  c.globalAlpha = clamp(rAlpha, 0, 1);

  // 1. Crisp architectural champagne-gold pointer line from 3D room floor beacon to Photo Card
  const elbowX = anchorX;
  const elbowY = lerp(anchorY + slideOffset, ay, 0.42);
  c.save();
  c.shadowColor = 'rgba(245, 196, 81, 0.55)';
  c.shadowBlur = 10;
  c.beginPath();
  c.moveTo(ax, ay);
  c.quadraticCurveTo(ax, elbowY, elbowX, anchorY + slideOffset);
  c.strokeStyle = gold;
  c.lineWidth = 2.8;
  c.stroke();
  c.restore();

  // Anchor junction dot on card rim
  c.beginPath();
  c.arc(anchorX, anchorY + slideOffset, 6.5, 0, Math.PI * 2);
  c.fillStyle = gold;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = '#090d14';
  c.stroke();

  // 2. Smooth 0.25s slide-up + gentle scale arrival
  const drawY = cardY + slideOffset;
  const cx = cardX + cardW / 2;
  const cy = drawY + cardH / 2;
  const sc = lerp(0.95, 1.0, fadeP);
  c.translate(cx, cy);
  c.scale(sc, sc);
  c.translate(-cx, -cy);

  // Glassmorphism container backdrop & soft shadow
  drawGlassPanel(c, cardX - 6, drawY - 6, cardW + 12, cardH + 12, 22, {
    fillAlpha: 0.72,
    borderColor: 'rgba(245, 196, 81, 0.55)',
    borderWidth: 1.6,
    shadowBlur: 32,
    shadowOffsetY: 14
  });

  // 3. Clipped Photorealistic Interior Image with subtle Ken Burns zoom
  c.save();
  roundRectPath(c, cardX, drawY, cardW, cardH, 17);
  c.clip();
  const ken = lerp(1.0, 1.065, easeInOutCubic(localProg));
  const ratio = Math.max(cardW / img.naturalWidth, cardH / img.naturalHeight) * ken;
  const dw = img.naturalWidth * ratio;
  const dh = img.naturalHeight * ratio;
  c.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);

  // Subtle top vignette + bottom dark glass strip for crisp Vietnamese typography
  const topScrim = c.createLinearGradient(0, drawY, 0, drawY + 64);
  topScrim.addColorStop(0, 'rgba(6, 10, 18, 0.62)');
  topScrim.addColorStop(1, 'rgba(6, 10, 18, 0)');
  c.fillStyle = topScrim;
  c.fillRect(cardX, drawY, cardW, 64);

  const botScrim = c.createLinearGradient(0, drawY + cardH - 102, 0, drawY + cardH);
  botScrim.addColorStop(0, 'rgba(6, 10, 18, 0)');
  botScrim.addColorStop(0.45, 'rgba(6, 10, 18, 0.70)');
  botScrim.addColorStop(1, 'rgba(6, 10, 18, 0.92)');
  c.fillStyle = botScrim;
  c.fillRect(cardX, drawY + cardH - 102, cardW, 102);

  // Compact Glassmorphism badge "PHỐI CẢNH THỰC TẾ" top-left
  const badgeText = 'PHỐI CẢNH THỰC TẾ';
  c.font = `800 16px ${FONT_ARCH}`;
  const btw = c.measureText(badgeText).width + 26;
  roundRectPath(c, cardX + 12, drawY + 12, btw, 30, 999);
  c.fillStyle = 'rgba(10, 16, 28, 0.72)';
  c.fill();
  c.lineWidth = 1.1;
  c.strokeStyle = 'rgba(245, 196, 81, 0.72)';
  c.stroke();
  c.fillStyle = gold;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(badgeText, cardX + 25, drawY + 28);

  // Bottom champagne accent hairline + Room Name & Area
  roundRectPath(c, cardX + 16, drawY + cardH - 42, 4, 24, 2);
  c.fillStyle = gold;
  c.fill();

  const txt = typeof formatRoomBadgeText === 'function' ? formatRoomBadgeText(rm, sceneObj) : rm.label.toUpperCase();
  c.font = `900 23px ${FONT_ARCH}`;
  c.fillStyle = '#ffffff';
  c.shadowColor = 'rgba(0, 0, 0, 0.7)';
  c.shadowBlur = 8;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(txt, cardX + 29, drawY + cardH - 29, cardW - 44);
  c.restore();

  // Inner fine glass border around image
  roundRectPath(c, cardX, drawY, cardW, cardH, 17);
  c.lineWidth = 1.2;
  c.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  c.stroke();

  c.restore();
  return true;
}

function drawAllRoomLabels(c, th, hudData, layout, localProg, sceneObj = null) {
  if (!hudData || hudData.activeFloorForLabels < 1) return;
  const rm = hudData.focusRoomMeta;
  const rAlpha = clamp(Number(hudData.radarAlpha) || 0, 0, 1);
  if (!rm || rAlpha <= 0.02) return;

  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';
  const floorBaseY = (hudData.activeFloorForLabels - 1) * FLOOR_H;
  const isFlatOpen = !!(ROOM_CATALOG[rm.key] && ROOM_CATALOG[rm.key].open);
  const anchorY = floorBaseY + (isFlatOpen ? 0.24 : 0.58);
  const pt = project3DToCanvas(rm.cx, anchorY, rm.cz);
  const ax = clamp(pt.x, SAFE.left + 40, SAFE.right - 40);
  const ay = clamp(pt.y, 520, 1380);

  // 1. RADAR SPOTLIGHT OVERLAY (Soft radial focus + expanding champagne beacon rings paired with 3D floor glow!)
  if (state.radarSpotlight) {
    c.save();
    c.globalAlpha = rAlpha;

    const vig = c.createRadialGradient(ax, ay, 145, ax, ay, 540);
    vig.addColorStop(0, 'rgba(245, 196, 81, 0.07)');
    vig.addColorStop(0.45, 'rgba(6, 9, 15, 0.10)');
    vig.addColorStop(1, 'rgba(6, 9, 15, 0.36)');
    c.fillStyle = vig;
    c.fillRect(0, 0, W, H);

    for (let k = 0; k < 2; k++) {
      const wave = (localProg * 2.2 + k * 0.5) % 1.0;
      const rad = lerp(20, 118, easeOutCubic(wave));
      const wa = (1 - wave) * 0.72 * rAlpha;
      c.save();
      c.globalAlpha = wa;
      c.beginPath();
      c.arc(ax, ay, rad, 0, Math.PI * 2);
      c.strokeStyle = k === 0 ? gold : th.accent2;
      c.lineWidth = lerp(3.6, 1.2, wave);
      c.stroke();
      c.restore();
    }

    c.save();
    c.translate(ax, ay);
    c.rotate(localProg * Math.PI * 1.4);
    c.beginPath();
    c.arc(0, 0, 30, 0, Math.PI * 2);
    c.strokeStyle = gold;
    c.lineWidth = 2.4;
    c.setLineDash([10, 7]);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    c.beginPath();
    c.arc(ax, ay, 7.5, 0, Math.PI * 2);
    c.fillStyle = gold;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = '#090d14';
    c.stroke();
    c.restore();
  }

  // 2. "PHỐI CẢNH THỰC TẾ" CALLOUT PHOTO CARD (Auto-enabled on up to 3–4 standout rooms!)
  const isTourTitleStillVisible = !state.declutterText || localProg < 0.50;
  const drewPhoto = drawRoomPhotoCard(c, th, rm, ax, ay, rAlpha, localProg, isTourTitleStillVisible, sceneObj);
  if (drewPhoto) return;

  // 3. GLASSMORPHISM ARCHITECTURAL ROOM CALLOUT TAG (for non-featured rooms so screen stays sleek!)
  if (!state.showRoomLabels) return;
  c.save();
  c.globalAlpha = rAlpha;
  const txt = typeof formatRoomBadgeText === 'function' ? formatRoomBadgeText(rm, sceneObj) : rm.label.toUpperCase();
  c.font = `800 26px ${FONT_ARCH}`;
  const tw = c.measureText(txt).width;
  const bw = Math.min(SAFE.width - 36, tw + 56);
  const bh = 54;
  const bx = clamp(ax, SAFE.left + bw / 2 + 8, SAFE.right - bw / 2 - 8);
  const by = clamp(ay - 90, 520, SAFE.bottom - 150);

  // Pointer stem from 3D room beacon to Glassmorphism tag
  c.beginPath();
  c.moveTo(ax, ay - 10);
  c.lineTo(bx, by + bh / 2);
  c.strokeStyle = gold;
  c.lineWidth = 2.6;
  c.stroke();

  drawGlassPanel(c, bx - bw / 2, by - bh / 2, bw, bh, 14, {
    fillAlpha: 0.72,
    borderColor: 'rgba(245, 196, 81, 0.52)',
    borderWidth: 1.3
  });

  // Left champagne accent bar inside pill
  roundRectPath(c, bx - bw / 2 + 12, by - 12, 4.5, 24, 2.5);
  c.fillStyle = gold;
  c.fill();

  c.fillStyle = '#ffffff';
  c.shadowColor = 'rgba(0, 0, 0, 0.55)';
  c.shadowBlur = 8;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(txt, bx + 6, by + 1, bw - 36);
  c.restore();
}

function drawArchAnalysisBadges(c, activeArchFx, localT) {
  if (!activeArchFx) return;
  const badges = [];
  if (activeArchFx.airflow) badges.push({ icon: '💨', text: 'LUỒNG GIÓ ĐỐI LƯU', stroke: 'rgba(56, 189, 248, 0.65)', textCol: '#e0f2fe' });
  if (activeArchFx.sunbeams) badges.push({ icon: '☀️', text: 'ÁNH SÁNG GIẾNG TRỜI', stroke: 'rgba(245, 196, 81, 0.68)', textCol: '#fef3c7' });
  if (activeArchFx.plumbing) badges.push({ icon: '🔧', text: 'TRỤC ỐNG KỸ THUẬT WC', stroke: 'rgba(251, 146, 60, 0.65)', textCol: '#ffedd5' });
  if (!badges.length) return;

  const alpha = easeOutQuart(clamp((localT !== undefined ? localT : 0.3) / 0.25, 0, 1));
  if (alpha <= 0.02) return;

  c.save();
  c.globalAlpha = alpha;
  c.font = `800 20px ${FONT_ARCH}`;
  let curY = 556;
  badges.forEach(b => {
    const label = `${b.icon}  ${b.text}`;
    const pw = c.measureText(label).width + 34;
    const ph = 40;
    const px = SAFE.left;
    drawGlassPanel(c, px, curY, pw, ph, 12, {
      fillAlpha: 0.64,
      borderColor: b.stroke,
      borderWidth: 1.2,
      shadowBlur: 14,
      shadowOffsetY: 4
    });
    c.fillStyle = b.textCol;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(label, px + 16, curY + ph / 2 + 1);
    curY += ph + 9;
  });
  c.restore();
}

function keyOutBlackBackground(img) {
  try {
    const maxDim = 280;
    const iw = img.naturalWidth || img.width || 220;
    const ih = img.naturalHeight || img.height || 220;
    const sc = Math.min(1, maxDim / Math.max(iw, ih));
    const cw = Math.max(2, Math.round(iw * sc));
    const ch = Math.max(2, Math.round(ih * sc));
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0, cw, ch);
    const id = g.getImageData(0, 0, cw, ch);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.max(d[i], d[i + 1], d[i + 2]);
      if (lum <= 20) d[i + 3] = 0;
      else if (lum < 58) d[i + 3] = Math.round(((lum - 20) / 38) * d[i + 3]);
    }
    g.putImageData(id, 0, 0);
    return c;
  } catch (e) {
    return img;
  }
}

function drawChannelLogo(c) {
  if (!state.logoEnabled || !state.logoImg) return;
  const src = state.logoImg;
  const iw = src.naturalWidth || src.width || 200;
  const ih = src.naturalHeight || src.height || 200;
  const size = clamp(Number(state.logoSize) || 148, 80, 320);
  const ratio = iw / Math.max(1, ih);
  const dw = ratio >= 1 ? size : size * ratio;
  const dh = ratio >= 1 ? size / ratio : size;

  let lx = SAFE.right - dw - 8;
  let ly = 104;
  if (state.logoPos === 'top_left') { lx = SAFE.left + 8; ly = 104; }
  else if (state.logoPos === 'bottom_right') { lx = SAFE.right - dw - 8; ly = SAFE.bottom - dh - 18; }
  else if (state.logoPos === 'center_ghost') { lx = (W - dw) / 2; ly = (H - dh) / 2; }

  c.save();
  c.globalAlpha = clamp(Number(state.logoOpacity) || 0.36, 0.08, 0.92);
  c.drawImage(src, lx, ly, dw, dh);
  c.restore();
}

function drawArchHud(c, th, hudData, sceneIdx, totalScenes) {
  if (!state.archHud || state.isExporting) return;
  c.save();
  const x = SAFE.left, y = 98;
  roundRectPath(c, x, y, 420, 54, 16);
  c.fillStyle = 'rgba(11, 18, 33, 0.84)';
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = th.accent;
  c.stroke();

  const cx = x + 30, cy = y + 27;
  c.beginPath();
  c.arc(cx, cy, 15, 0, Math.PI * 2);
  c.strokeStyle = th.accent;
  c.lineWidth = 2;
  c.stroke();

  const rad = ((hudData.azimuthDeg || 45) * Math.PI) / 180;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + Math.sin(rad) * 11, cy - Math.cos(rad) * 11);
  c.strokeStyle = '#ef4444';
  c.lineWidth = 3;
  c.stroke();

  c.fillStyle = '#e2e8f0';
  c.font = '700 19.5px "JetBrains Mono", monospace';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(`${state.landWidth}×${state.landDepth}m • ${state.floors}T • C${sceneIdx + 1}/${totalScenes}`, x + 56, cy + 1);
  c.restore();
}

function drawSafeZoneOverlay(c) {
  if (!state.safeZone || state.isExporting) return;
  c.save();
  // Safe Zone boundary box (bottom edge = 1420px, > 26% above bottom)
  c.strokeStyle = 'rgba(56, 189, 248, 0.88)';
  c.lineWidth = 3;
  c.setLineDash([14, 10]);
  c.strokeRect(SAFE.left, SAFE.top, SAFE.width, SAFE.bottom - SAFE.top);
  c.setLineDash([]);
  c.fillStyle = 'rgba(125, 211, 252, 0.95)';
  c.font = '800 21px "JetBrains Mono", monospace';
  c.textAlign = 'left';
  c.textBaseline = 'bottom';
  c.fillText('VÙNG AN TOÀN TIKTOK 9:16 (CHỪA 26% ĐÁY)', SAFE.left + 8, SAFE.top - 10);

  // Bottom 25% TikTok Caption & UI Danger Zone (y = 1440..1920)
  const dangerY = SAFE.tiktokDangerY || Math.round(H * 0.75);
  c.fillStyle = 'rgba(239, 68, 68, 0.16)';
  c.fillRect(0, dangerY, W, H - dangerY);
  c.strokeStyle = 'rgba(248, 113, 113, 0.88)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, dangerY);
  c.lineTo(W, dangerY);
  c.stroke();
  c.fillStyle = '#fca5a5';
  c.font = '800 24px "Be Vietnam Pro", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('⛔ VÙNG CAPTION & NÚT TIKTOK (25% DƯỚI — ĐÃ ĐẨY CTA & DỰ TOÁN LÊN TRÊN)', W / 2, dangerY + 46);
  c.restore();
}

function drawSeriesHeader(c, th) {
  const tag = (state.seriesTag || '').trim();
  if (!tag) return;
  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';
  c.save();
  c.font = `800 22px ${FONT_ARCH}`;
  const tw = c.measureText(tag).width;
  const pw = Math.min(SAFE.width - 140, tw + 48);
  const px = SAFE.left;
  const py = 232;
  drawGlassPanel(c, px, py, pw, 44, 999, {
    fillAlpha: 0.62,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1.2,
    shadowBlur: 16,
    shadowOffsetY: 5
  });

  c.beginPath();
  c.arc(px + 20, py + 22, 5, 0, Math.PI * 2);
  c.fillStyle = gold;
  c.fill();

  c.fillStyle = '#f8fafc';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(tag, px + 34, py + 23, pw - 46);
  c.restore();
}

// Splits a scene title into a compact bright context Kicker + a dominant 1.8-2x Champagne Gold Hero Keyword
function extractHeroTitleParts(sceneObj, isHook) {
  const rawTitle = String(sceneObj.title || '').trim();
  if (!rawTitle) return { kicker: '', hero: '', isNumericHero: false };

  // 1. Cost Breakdown Scene -> elevate total cost figure (e.g., "2,1 TỶ") as giant Hero Keyword
  const priceRe = /(\d+(?:[.,]\d+)?\s*(?:TỶ|TRIỆU|TR|TỈ))/i;
  const titlePrice = rawTitle.match(priceRe);
  if (sceneObj.layout === 'ending_cost_hero') {
    const costTot = (state.costBreakdown && state.costBreakdown.total) ? String(state.costBreakdown.total).trim() : '';
    const heroPrice = titlePrice ? titlePrice[1].toUpperCase() : (costTot ? costTot.toUpperCase() : '');
    if (heroPrice) {
      const rest = rawTitle.replace(priceRe, '').replace(/[•:\-–—]+/g, ' ').replace(/\s+/g, ' ').trim();
      return { kicker: rest || 'DỰ TOÁN CHI PHÍ THAM KHẢO', hero: heroPrice, isNumericHero: true };
    }
  }
  if (titlePrice) {
    const rest = rawTitle.replace(priceRe, '').replace(/[•:\-–—]+/g, ' ').replace(/\s+/g, ' ').trim();
    return { kicker: rest || 'DỰ TOÁN CHI PHÍ', hero: titlePrice[1].toUpperCase(), isNumericHero: true };
  }

  // 2. House Code + Dimension (e.g., "MẪU NHÀ [N520] • 5×20M")
  const codeDimRe = /((?<![A-Z0-9])\[?(?:\d{1,2}X\d{1,2}|[A-Z]{1,3}\d{2,5})\]?(?![A-Z0-9])(?:\s*[•\-]\s*\d+(?:[.,]\d+)?\s*[x×]\s*\d+(?:[.,]\d+)?\s*m?²?)?)/i;
  const dimRe = /(\d+(?:[.,]\d+)?\s*[x×]\s*\d+(?:[.,]\d+)?\s*m²?|\d+\s*m²)/i;
  if (sceneObj.layout === 'final_house_reveal' || sceneObj.layout === 'price_cta') {
    const cd = rawTitle.match(codeDimRe);
    if (cd) {
      const rest = rawTitle.replace(cd[0], '').replace(/[•:\-–—]+/g, ' ').replace(/\s+/g, ' ').trim();
      return { kicker: rest || 'MẪU NHÀ HIỆN ĐẠI', hero: cd[1].toUpperCase().replace(/[\[\]]/g, ''), isNumericHero: true };
    }
  }

  // 3. Dimension Hero (e.g., "NHÀ 5×20M ĐẬU XE 7 CHỖ" -> Hero "5×20M" or "5×20M • 3 TẦNG")
  const dm = rawTitle.match(dimRe);
  if (dm && isHook) {
    const rest = rawTitle.replace(dm[0], '').replace(/[•:\-–—]+/g, ' ').replace(/\s+/g, ' ').trim();
    return { kicker: rest || `NHÀ PHỐ ${state.floors} TẦNG`, hero: dm[1].toUpperCase(), isNumericHero: true };
  }

  // 4. Colon-structured Floor / Zone Titles (e.g., "TẦNG 1: SÂN XE, KHÁCH & GIẾNG TRỜI")
  const colonIdx = rawTitle.indexOf(':');
  if (colonIdx > 0 && colonIdx < rawTitle.length - 2) {
    const left = rawTitle.slice(0, colonIdx).trim();
    const right = rawTitle.slice(colonIdx + 1).trim();
    return { kicker: left.toUpperCase(), hero: right.toUpperCase(), isNumericHero: false };
  }

  // 5. Key architectural zone phrases inside title (e.g., "BẾP ĂN & SÂN SAU ĐỐI LƯU GIÓ")
  const zoneRe = /(SÂN ĐẬU XE(?:\s*7 CHỖ|\s*Ô TÔ)?|PHÒNG KHÁCH|BẾP(?:\s*(?:&|VÀ)?\s*BÀN ĂN|\s*ĂN)?(?:\s*(?:&|VÀ)\s*SÂN SAU)?|SÂN SAU|GIẾNG TRỜI|PHÒNG NGỦ(?:\s*(?:MASTER|1|2|3|1,\s*2|1\s*&\s*2))?|PHÒNG THỜ|SÂN THƯỢNG|SÂN PHƠI|TRỤC\s*WC)/i;
  const zm = rawTitle.match(zoneRe);
  if (zm) {
    const rest = rawTitle.replace(zm[0], '').replace(/[•:\-–—]+/g, ' ').replace(/\s+/g, ' ').trim();
    return { kicker: rest ? rest.toUpperCase() : '', hero: zm[0].toUpperCase(), isNumericHero: false };
  }

  // 6. Bullet separator or fallback split
  const parts = rawTitle.split(/\s*[•\-–—]\s*/).filter(Boolean);
  if (parts.length >= 2) {
    return { kicker: parts[0].toUpperCase(), hero: parts.slice(1).join(' • ').toUpperCase(), isNumericHero: false };
  }
  return { kicker: '', hero: rawTitle.toUpperCase(), isNumericHero: false };
}

// Editorial Architectural Title Block:
// - Be Vietnam Pro 800-900 + Montserrat 900 synced with MP4 export
// - Hero Keyword 1.8x-2.0x ExtraBold in Champagne Gold (#F5C451) + compact bright white subtitle with soft shadow
// - Crisp 0.25s Mask Slide-Up reveal + thin vertical champagne accent bar!
// Tách dòng chữ thành các cụm động 2–3 từ (hoặc từng từ) để highlight theo nhịp giọng đọc
function splitKineticChunks(line) {
  const words = String(line || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 3) return words;
  const chunks = [];
  for (let i = 0; i < words.length; i += 2) {
    chunks.push(words.slice(i, i + 2).join(' '));
  }
  return chunks;
}

function drawKineticLine(c, text, x, y, maxW, fontSpec, activeFrac, baseFill, spokenFill, goldColor, isHero) {
  const chunks = splitKineticChunks(text);
  if (!chunks.length) return;

  c.save();
  c.font = fontSpec;
  c.textAlign = 'left';
  c.textBaseline = 'top';

  const spaceW = c.measureText(' ').width;
  const widths = chunks.map(ch => c.measureText(ch).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, chunks.length - 1);
  const scaleFit = totalW > maxW ? (maxW / totalW) : 1.0;

  // Chỉ số cụm đang đọc theo localProg (chạy mượt suốt cảnh)
  const rawPos = clamp(activeFrac, 0, 0.999) * chunks.length;
  const activeIdx = Math.min(chunks.length - 1, Math.floor(rawPos));
  const chunkLocal = rawPos - activeIdx; // 0..1 trong cụm hiện tại
  // Pop nhẹ 1.0 -> 1.08 -> 1.0 khi cụm sáng lên
  const popWave = Math.sin(clamp(chunkLocal / 0.45, 0, 1) * Math.PI);
  const activeScale = 1.0 + 0.08 * popWave;

  let curX = x;
  chunks.forEach((ch, idx) => {
    const cw = widths[idx] * scaleFit;
    const isActive = idx === activeIdx;
    const isSpoken = idx < activeIdx;
    const hasKeyNum = /\d/.test(ch);

    c.save();
    if (isActive) {
      const cx = curX + cw * 0.5;
      const cy = y + (isHero ? 26 : 14);
      c.translate(cx, cy);
      c.scale(activeScale * scaleFit, activeScale);
      c.translate(-widths[idx] * 0.5, -(isHero ? 26 : 14));
      c.shadowColor = 'rgba(245, 196, 81, 0.55)';
      c.shadowBlur = isHero ? 22 : 14;
      c.shadowOffsetY = 4;
      if (isHero) {
        c.lineWidth = 4.5;
        c.lineJoin = 'round';
        c.strokeStyle = 'rgba(6, 10, 20, 0.68)';
        c.strokeText(ch, 0, 0);
      }
      c.fillStyle = goldColor;
      c.fillText(ch, 0, 0);
    } else {
      c.translate(curX, y);
      c.scale(scaleFit, 1);
      c.shadowColor = 'rgba(4, 8, 18, 0.82)';
      c.shadowBlur = isHero ? 16 : 10;
      c.shadowOffsetY = isHero ? 4 : 2;
      if (isHero) {
        c.lineWidth = 4.2;
        c.lineJoin = 'round';
        c.strokeStyle = 'rgba(6, 10, 20, 0.58)';
        c.strokeText(ch, 0, 0);
      }
      // Từ chứa con số/đã đọc giữ sáng rõ; từ chưa đọc trắng dịu
      c.fillStyle = (isHero && hasKeyNum && isSpoken) ? goldColor : (isSpoken ? spokenFill : baseFill);
      c.fillText(ch, 0, 0);
    }
    c.restore();

    curX += cw + spaceW * scaleFit;
  });
  c.restore();
}

function drawTitleBlock(c, th, sceneObj, localProg, yTop, isHook = false, localT = 0.5) {
  const isClosing = sceneObj.layout === 'final_house_reveal' || sceneObj.layout === 'price_cta';
  const enterSec = localT !== undefined ? localT : (localProg * 5.0);
  // Hiệu ứng xuất hiện mượt có độ nảy nhẹ (ease-out back 0.22s), khớp nhịp Lead-time
  const rawE = clamp(enterSec / 0.22, 0, 1);
  const pHero = easeOutQuart(rawE);
  const bounceScale = 1.0 + 0.045 * Math.sin(rawE * Math.PI) * (1 - rawE * 0.5);
  const pSub = easeOutQuart(clamp((enterSec - 0.04) / 0.22, 0, 1));

  const autoFadeTour = state.declutterText && !isHook && !isClosing;
  const exit = autoFadeTour
    ? (1 - easeInOutCubic(clamp((localProg - 0.50) / 0.14, 0, 1)))
    : 1.0;

  const alpha = clamp(pHero * exit, 0, 1);
  if (alpha <= 0.01) return;

  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';
  const { kicker, hero, isNumericHero } = extractHeroTitleParts(sceneObj, isHook);
  const barX = SAFE.left;
  const textX = SAFE.left + 22;
  const maxTextW = SAFE.width - 26;

  const kickerSize = 31;
  let heroSize = isNumericHero ? (isHook ? 96 : 86) : (isHook ? 74 : 64);
  const heroFontFamily = isNumericHero ? FONT_HERO_NUM : FONT_ARCH;

  c.save();
  c.font = `900 ${heroSize}px ${heroFontFamily}`;
  let heroLines = wrapTextLines(c, hero, maxTextW);
  while (heroLines.length > 2 && heroSize > 48) {
    heroSize -= 4;
    c.font = `900 ${heroSize}px ${heroFontFamily}`;
    heroLines = wrapTextLines(c, hero, maxTextW);
  }
  heroLines.forEach(ln => {
    while (c.measureText(ln).width > maxTextW && heroSize > 46) {
      heroSize -= 3;
      c.font = `900 ${heroSize}px ${heroFontFamily}`;
    }
  });
  heroLines = wrapTextLines(c, hero, maxTextW).slice(0, 2);

  const kickerH = kicker ? (kickerSize + 10) : 0;
  const heroLineH = Math.round(heroSize * 1.08);
  const heroBlockH = heroLines.length * heroLineH;
  const subText = String(sceneObj.subtitle || '').trim();
  const subFontSize = 30;
  c.font = `700 ${subFontSize}px ${FONT_ARCH}`;
  const subLines = subText ? wrapTextLines(c, subText, maxTextW).slice(0, 2) : [];
  const subH = subLines.length ? (subLines.length * 38 + 10) : 0;
  const totalBlockH = kickerH + heroBlockH + subH;

  // 1. Sleek Champagne Gold Accent Bar (slides & grows cleanly in 0.22s)
  const barH = Math.max(60, totalBlockH - 6) * pHero;
  c.save();
  c.globalAlpha = alpha;
  const barGrad = c.createLinearGradient(0, yTop, 0, yTop + barH);
  barGrad.addColorStop(0, gold);
  barGrad.addColorStop(1, 'rgba(245, 196, 81, 0.22)');
  roundRectPath(c, barX, yTop + 4, 6, barH, 3);
  c.fillStyle = barGrad;
  c.shadowColor = 'rgba(245, 196, 81, 0.55)';
  c.shadowBlur = 14;
  c.fill();
  c.restore();

  let curY = yTop;

  // 2. Kicker line (ease-out 0.22s slide-up)
  if (kicker) {
    c.save();
    c.beginPath();
    c.rect(textX - 6, curY - 6, maxTextW + 14, kickerH + 8);
    c.clip();
    c.globalAlpha = alpha;
    c.font = `800 ${kickerSize}px ${FONT_ARCH}`;
    c.textAlign = 'left';
    c.textBaseline = 'top';
    c.shadowColor = 'rgba(4, 8, 18, 0.80)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 3;
    c.fillStyle = '#e2e8f0';
    c.fillText(kicker, textX, curY + lerp(kickerH + 10, 0, pHero), maxTextW);
    c.restore();
    curY += kickerH;
  }

  // 3. KINETIC HERO KEYWORD (chạy từng cụm theo giọng đọc, sáng vàng champagne #F5C451 + pop 1.0->1.08->1.0)
  c.save();
  c.globalAlpha = clamp(pHero * exit, 0, 1);
  const heroSlideY = lerp(heroLineH * 0.72, 0, pHero);
  const heroProg = clamp(localProg / 0.58, 0, 0.999);
  const heroFontSpec = `900 ${heroSize}px ${heroFontFamily}`;

  heroLines.forEach((line, li) => {
    const ly = curY + li * heroLineH + heroSlideY;
    const lineStart = li / Math.max(1, heroLines.length);
    const lineSpan = 1 / Math.max(1, heroLines.length);
    const lineFrac = heroLines.length === 1 ? heroProg : clamp((heroProg - lineStart) / lineSpan, 0, 0.999);
    c.save();
    if (rawE < 1) {
      c.translate(textX, ly);
      c.scale(bounceScale, bounceScale);
      c.translate(-textX, -ly);
    }
    drawKineticLine(c, line, textX, ly, maxTextW, heroFontSpec, lineFrac, 'rgba(241, 245, 249, 0.74)', '#ffffff', gold, true);
    c.restore();
  });
  c.restore();
  curY += heroBlockH + 8;

  // 4. KINETIC SUBTITLE (nối tiếp nhịp đọc với cụm đang đọc sáng vàng dịu, từ chưa đọc trắng dịu)
  if (subLines.length) {
    c.save();
    c.globalAlpha = clamp(pSub * exit, 0, 1);
    const subSlideY = lerp(26, 0, pSub);
    const subProg = clamp((localProg - 0.18) / 0.76, 0, 0.999);
    const subFontSpec = `700 ${subFontSize}px ${FONT_ARCH}`;
    subLines.forEach((line, li) => {
      const ly = curY + li * 38 + subSlideY;
      const lStart = li / Math.max(1, subLines.length);
      const lSpan = 1 / Math.max(1, subLines.length);
      const lFrac = subLines.length === 1 ? subProg : clamp((subProg - lStart) / lSpan, 0, 0.999);
      drawKineticLine(c, line, textX, ly, maxTextW, subFontSpec, lFrac, 'rgba(226, 232, 240, 0.72)', '#f8fafc', gold, false);
    });
    c.restore();
  }

  c.restore();
}

function drawSpecsRow(c, th, specs, localProg, yBottom, localT = 0.5) {
  const items = Array.isArray(specs) ? specs.filter(Boolean).slice(0, 3) : [];
  if (!items.length) return;
  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';

  if (state.declutterText) {
    const startP = 0.04;
    const endP = 0.98;
    if (localProg < startP || localProg > endP) return;

    const normP = (localProg - startP) / (endP - startP);
    const beatCount = items.length;
    const beatIdx = clamp(Math.floor(normP * beatCount), 0, beatCount - 1);
    const beatLocal = clamp((normP * beatCount) - beatIdx, 0, 1);

    const fadeIn = easeOutQuart(clamp(beatLocal / 0.14, 0, 1));
    const fadeOut = beatIdx < beatCount - 1 ? (1 - easeInOutCubic(clamp((beatLocal - 0.86) / 0.14, 0, 1))) : 1.0;
    const alpha = clamp(fadeIn * fadeOut, 0, 1);
    if (alpha <= 0.02) return;

    const text = items[beatIdx];
    const yShift = lerp(14, 0, fadeIn);

    c.save();
    c.globalAlpha = alpha;
    c.font = `800 32px ${FONT_ARCH}`;
    const tw = c.measureText(text).width;
    const pw = clamp(tw + 96, 300, SAFE.width - 16);
    const ph = 70;
    const px = SAFE.cx - pw / 2;
    const py = yBottom - ph - 14 + yShift;

    drawGlassPanel(c, px, py, pw, ph, 18, {
      fillAlpha: 0.72,
      borderColor: 'rgba(255, 255, 255, 0.26)',
      borderWidth: 1.3
    });

    roundRectPath(c, px + 18, py + 18, 4.5, ph - 36, 3);
    c.fillStyle = gold;
    c.fill();

    c.fillStyle = '#ffffff';
    c.shadowColor = 'rgba(0, 0, 0, 0.6)';
    c.shadowBlur = 8;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, SAFE.cx + 10, py + ph / 2 + 1, pw - 76);
    c.restore();
    return;
  }

  // Default Glassmorphism Spec Bar: 0.25s Mask Slide-Up inside TikTok Safe Zone (bottom <= 1402px)
  const enter = easeOutQuart(clamp((localT !== undefined ? localT : localProg * 5.0) / 0.25, 0, 1));
  if (enter <= 0.02) return;

  const joined = items.join('   •   ');
  c.save();
  c.globalAlpha = enter;
  c.font = `800 26px ${FONT_ARCH}`;
  const tw = c.measureText(joined).width;
  const pw = Math.min(SAFE.width, tw + 74);
  const ph = 64;
  const px = SAFE.cx - pw / 2;
  const py = yBottom - ph + lerp(16, 0, enter);

  drawGlassPanel(c, px, py, pw, ph, 16, {
    fillAlpha: 0.66,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1.25
  });

  // Subtle champagne dot accent on left
  c.beginPath();
  c.arc(px + 22, py + ph / 2, 4.5, 0, Math.PI * 2);
  c.fillStyle = gold;
  c.fill();

  c.fillStyle = '#ffffff';
  c.shadowColor = 'rgba(0, 0, 0, 0.55)';
  c.shadowBlur = 8;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(joined, SAFE.cx + 6, py + ph / 2 + 1, pw - 46);
  c.restore();
}

// Elevated Glassmorphism Cost Breakdown Table strictly inside TikTok Safe Zone (bottom <= 1402px, >=27% clearance!)
function drawCostBreakdownBars(c, th, specs, localProg, localT = 0.5) {
  const fallbackItems = (state.costBreakdown && Array.isArray(state.costBreakdown.items) && state.costBreakdown.items.length)
    ? state.costBreakdown.items
    : ['Phần thô: 50%', 'Hoàn thiện: 35%', 'Nội thất: 15%'];
  const items = (Array.isArray(specs) && specs.length >= 2) ? specs.slice(0, 3) : fallbackItems.slice(0, 3);
  const fillPcts = [0.88, 0.72, 0.48];
  const barColors = [
    'rgba(245, 196, 81, 0.30)',
    'rgba(52, 211, 153, 0.28)',
    'rgba(56, 189, 248, 0.28)'
  ];
  const accentStrips = ['#F5C451', '#34d399', '#38bdf8'];
  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';

  const totalText = (state.costBreakdown && state.costBreakdown.total) ? String(state.costBreakdown.total).trim() : '';
  const panelX = SAFE.left + 8;
  const panelW = SAFE.width - 16;
  const barH = 88;
  const gapY = 14;
  const headerH = totalText ? 62 : 0;
  const totalBlockH = headerH + items.length * barH + (items.length - 1) * gapY + 32;
  // Lock bottom strictly at SAFE.bottom - 18 = 1402px (27.0% clearance above TikTok caption zone!)
  const enterSec = localT !== undefined ? localT : localProg * 5.0;
  const panelP = easeOutQuart(clamp(enterSec / 0.25, 0, 1));
  if (panelP <= 0.02) return;

  const panelY = (SAFE.bottom - 18 - totalBlockH) + lerp(20, 0, panelP);

  c.save();
  c.globalAlpha = panelP;

  // Sleek translucent Glassmorphism outer container with delicate 1px bright border
  drawGlassPanel(c, panelX - 8, panelY - 10, panelW + 16, totalBlockH + 12, 22, {
    fillAlpha: 0.68,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1.3,
    shadowBlur: 28,
    shadowOffsetY: 10
  });

  let curY = panelY + 6;
  if (totalText) {
    c.font = `900 30px ${FONT_ARCH}`;
    c.fillStyle = gold;
    c.shadowColor = 'rgba(0, 0, 0, 0.65)';
    c.shadowBlur = 10;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`DỰ TOÁN THAM KHẢO • ${totalText.toUpperCase()}`, SAFE.cx, curY + 22, panelW - 24);
    c.shadowBlur = 0;
    curY += headerH;
  }

  items.forEach((txt, idx) => {
    const tDelay = idx * 0.08;
    const itemP = easeOutQuart(clamp((enterSec - tDelay) / 0.25, 0, 1));
    const fillAnim = easeOutCubic(clamp((localProg - idx * 0.08) / 0.35, 0, 1));
    const x = panelX + 6;
    const y = curY + idx * (barH + gapY);
    const bw = panelW - 12;

    c.save();
    c.globalAlpha = panelP * clamp(itemP, 0.25, 1);
    drawGlassPanel(c, x, y, bw, barH, 14, {
      fillAlpha: 0.56,
      borderColor: 'rgba(255, 255, 255, 0.18)',
      borderWidth: 1.0,
      shadowBlur: 10,
      shadowOffsetY: 4
    });

    // Animated horizontal progress fill bar
    const fillW = Math.max(24, (bw - 10) * fillPcts[idx % 3] * Math.max(0.22, fillAnim));
    roundRectPath(c, x + 5, y + 5, fillW, barH - 10, 10);
    c.fillStyle = barColors[idx % 3];
    c.fill();

    // Left sleek vertical category accent strip
    roundRectPath(c, x + 6, y + 15, 5, barH - 30, 3);
    c.fillStyle = accentStrips[idx % 3];
    c.fill();

    // Split label vs monetary value so numbers shine in Champagne Gold!
    const colonI = txt.indexOf(':');
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.shadowColor = 'rgba(0, 0, 0, 0.65)';
    c.shadowBlur = 8;
    if (colonI > 0 && colonI < txt.length - 1) {
      const kPart = `0${idx + 1}.  ${txt.slice(0, colonI + 1)}`;
      const vPart = txt.slice(colonI + 1).trim();
      c.font = `700 28px ${FONT_ARCH}`;
      c.fillStyle = '#e2e8f0';
      c.fillText(kPart, x + 24, y + barH / 2 + 1, bw * 0.56);
      c.font = `900 32px ${FONT_HERO_NUM}`;
      c.fillStyle = idx === 0 ? gold : '#ffffff';
      c.textAlign = 'right';
      c.fillText(vPart, x + bw - 22, y + barH / 2 + 1, bw * 0.42);
    } else {
      c.font = `800 30px ${FONT_ARCH}`;
      c.fillStyle = '#ffffff';
      c.fillText(`0${idx + 1}.  ${txt}`, x + 24, y + barH / 2 + 1, bw - 44);
    }
    c.restore();
  });

  c.restore();
}

function drawRedStamp(c, th, text, localProg, cx, cy) {
  if (!text) return;
  const t = clamp((localProg - 0.12) / 0.18, 0, 1);
  if (t <= 0) return;
  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';
  const sc = lerp(1.65, 1.0, easeOutExpo(t));
  c.save();
  c.translate(cx, cy);
  c.rotate(-0.07);
  c.scale(sc, sc);
  c.globalAlpha = clamp(t * 1.6, 0, 1);

  c.font = `900 31px ${FONT_ARCH}`;
  const tw = c.measureText(text).width;
  const bw = tw + 44, bh = 60;
  drawGlassPanel(c, -bw / 2, -bh / 2, bw, bh, 14, {
    fillAlpha: 0.82,
    borderColor: gold,
    borderWidth: 2.0,
    tintRgb: '154, 52, 18'
  });
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 2);
  c.restore();
}

function drawExplodedFloorTags(c, th, localProg) {
  if (!state.threeReady) return;
  const p = easeOutQuart(clamp(localProg / 0.18, 0, 1));
  if (p <= 0.02) return;
  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';
  c.save();
  c.globalAlpha = p;
  house3D.floorGroups.forEach((fg, idx) => {
    const wy = fg.group.position.y + FLOOR_H * 0.45;
    const pt = project3DToCanvas(-house3D.worldW * 0.55, wy, 0);
    const x = clamp(pt.x - 45, SAFE.left + 72, SAFE.right - 72);
    const y = clamp(pt.y, 540, SAFE.bottom - 120);
    const txt = `TẦNG ${idx + 1}`;
    c.font = `800 22px ${FONT_HERO_NUM}`;
    const pw = 124, ph = 44;
    drawGlassPanel(c, x - pw / 2, y - ph / 2, pw, ph, 12, {
      fillAlpha: 0.72,
      borderColor: 'rgba(245, 196, 81, 0.58)',
      borderWidth: 1.2,
      shadowBlur: 12
    });
    c.fillStyle = gold;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(txt, x, y + 1);
  });
  c.restore();
}

// Elevated Final Glassmorphism CTA Card strictly inside TikTok 9:16 Safe Zone (bottom <= 1402px, >=27% clearance!)
// Completely removes "ZALO:" and supports clean 2-3 line wrapped Vietnamese CTA with [MÃ NHÀ] badge!
function drawCtaCard(c, th, localProg, localT = 0.5) {
  const enter = easeOutQuart(clamp((localT !== undefined ? localT : localProg * 5.0) / 0.25, 0, 1));
  if (enter <= 0.01) return;

  const gold = typeof HERO_GOLD !== 'undefined' ? HERO_GOLD : '#F5C451';
  const code = String(state.houseCode || 'N520').trim().replace(/[\[\]]/g, '') || 'N520';
  const rawLabel = String(state.ctaLabel || 'NHẬN MIỄN PHÍ BẢN VẼ & LIST THIẾT BỊ').replace(/zalo\s*:?/gi, '').trim();
  const headerLabel = rawLabel || 'NHẬN MIỄN PHÍ BẢN VẼ & LIST THIẾT BỊ';
  const rawCtaText = String(state.nextTopic || '').replace(/[\[\]]/g, '').replace(/zalo\s*:?/gi, '').trim();
  const ctaText = rawCtaText || buildDefaultCtaText(code);

  const cardH = 292;
  // Lock bottom edge strictly at SAFE.bottom - 18 = 1402px (>= 27.0% clearance above bottom!)
  const y = (SAFE.bottom - 18 - cardH) + lerp(24, 0, enter);

  c.save();
  c.globalAlpha = enter;

  // Sleek Architectural Glassmorphism outer frame
  drawGlassPanel(c, SAFE.left, y, SAFE.width, cardH, 24, {
    fillAlpha: 0.72,
    borderColor: 'rgba(245, 196, 81, 0.48)',
    borderWidth: 1.5,
    shadowBlur: 32,
    shadowOffsetY: 12
  });

  // Top Header + Highlighted House Code Pill
  c.font = `800 23px ${FONT_ARCH}`;
  c.fillStyle = '#e2e8f0';
  c.textAlign = 'center';
  c.textBaseline = 'top';
  c.fillText(headerLabel.toUpperCase(), SAFE.cx, y + 20, SAFE.width - 44);

  const codeBadgeTxt = `MÃ NHÀ: ${code}`;
  c.font = `900 28px ${FONT_HERO_NUM}`;
  const cbw = Math.min(SAFE.width - 80, c.measureText(codeBadgeTxt).width + 52);
  const cbh = 46;
  const cbx = SAFE.cx - cbw / 2;
  const cby = y + 58;
  roundRectPath(c, cbx, cby, cbw, cbh, 999);
  c.fillStyle = 'rgba(245, 196, 81, 0.16)';
  c.fill();
  c.lineWidth = 1.4;
  c.strokeStyle = gold;
  c.stroke();
  c.fillStyle = gold;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(codeBadgeTxt, SAFE.cx, cby + cbh / 2 + 1);

  // Main Highlighted Champagne CTA Box with clean multi-line wrapping
  const bx = SAFE.left + 24;
  const by = y + 120;
  const bw = SAFE.width - 48;
  const bh = 146;
  roundRectPath(c, bx, by, bw, bh, 18);
  const ctaGrad = c.createLinearGradient(bx, by, bx + bw, by + bh);
  ctaGrad.addColorStop(0.0, '#FCE091');
  ctaGrad.addColorStop(0.5, gold);
  ctaGrad.addColorStop(1.0, '#E0A124');
  c.fillStyle = ctaGrad;
  c.fill();

  // Animated light sheen sweep across CTA button
  c.save();
  roundRectPath(c, bx, by, bw, bh, 18);
  c.clip();
  const sweepX = lerp(bx - 180, bx + bw + 180, (localProg * 1.35) % 1);
  const grad = c.createLinearGradient(sweepX - 95, by, sweepX + 95, by + bh);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.44)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = grad;
  c.fillRect(bx, by, bw, bh);
  c.restore();

  // Auto-size & wrap Vietnamese CTA copy crisply on 2–3 lines
  let ctaFontSize = 30;
  c.font = `900 ${ctaFontSize}px ${FONT_ARCH}`;
  let lines = wrapTextLines(c, ctaText, bw - 48);
  while (lines.length > 3 && ctaFontSize > 23) {
    ctaFontSize -= 2;
    c.font = `900 ${ctaFontSize}px ${FONT_ARCH}`;
    lines = wrapTextLines(c, ctaText, bw - 48);
  }
  const lineH = ctaFontSize + 9;
  const startTextY = by + (bh - lines.length * lineH) / 2 + lineH / 2;

  c.fillStyle = '#0b1120';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  lines.forEach((ln, li) => {
    c.fillText(ln, SAFE.cx, startTextY + li * lineH, bw - 38);
  });

  c.restore();
}

function renderSceneToCanvas(targetCtx, sceneObj, sceneIdx, localProg, localT = 0.5) {
  const th = THEMES[state.theme] || THEMES.amber_arch;
  const c = targetCtx;
  const layout = sceneObj.layout;
  const isHook = isHookLayout(layout);

  // 1. ARCHITECTURAL SLATE-BLUE RADIAL GRADIENT STUDIO BACKDROP (Light luminous center -> dark vignette edges)
  const radBg = c.createRadialGradient(W / 2, H * 0.48, 90, W / 2, H * 0.50, 1220);
  radBg.addColorStop(0.0, th.bgCenter || '#33455c');
  radBg.addColorStop(0.55, th.bgMid || '#1e2c3e');
  radBg.addColorStop(1.0, th.bgEdge || '#0d1522');
  c.fillStyle = radBg;
  c.fillRect(0, 0, W, H);

  // Subtle architectural drafting blueprint grid
  c.save();
  c.strokeStyle = th.gridLine;
  c.lineWidth = 1.25;
  for (let gx = 0; gx <= W; gx += 90) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke(); }
  for (let gy = 0; gy <= H; gy += 90) { c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke(); }
  c.restore();

  // Gentle studio top-center softbox halo behind the architectural model
  const spot = c.createRadialGradient(W / 2, H * 0.49, 40, W / 2, H * 0.49, 620);
  spot.addColorStop(0, th.glow);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = spot;
  c.fillRect(0, 0, W, H);

  // 2. Render 3D Parametric House (+ optional subtle Tilt-Shift Diorama Blur)
  let hudData = { azimuthDeg: 45, zoomPct: 100, focusRoomMeta: null, targetFloor: 1, visibleFloorRooms: [], activeArchFx: null };
  const r3d = renderHouse3DFrame(sceneObj, sceneIdx, localProg);
  if (r3d) {
    c.drawImage(r3d.canvas, 0, 0, W, H);
    hudData = r3d;
    const isWideDiorama = isEndingShowcaseLayout(layout) || (isFloorTourLayout(layout) && !r3d.focusRoomMeta);
    if (state.tiltShift && isWideDiorama) {
      c.save();
      c.filter = 'blur(4px)';
      c.globalAlpha = 0.52;
      c.save();
      c.beginPath(); c.rect(0, 0, W, H * 0.20); c.clip();
      c.drawImage(r3d.canvas, 0, 0, W, H);
      c.restore();
      c.save();
      c.beginPath(); c.rect(0, H * 0.80, W, H * 0.20); c.clip();
      c.drawImage(r3d.canvas, 0, 0, W, H);
      c.restore();
      c.filter = 'none';
      c.restore();
    }
  }

  // 3. Hook Overlays
  window.__heroSceneDur = sceneObj.duration || 5;
  if (layout === 'hero_photo_hook') {
    drawHeroPhotoLeadIn(c, th, localProg);
  } else if (layout === 'budget_hook') {
    drawHeroPhotoLeadIn(c, th, localProg);
  } else if (layout === 'size_challenge_hook') {
    drawHeroPhotoLeadIn(c, th, localProg);
  } else if (layout === 'compare_split_hook') {
    drawCompareSplitHook(c, th, localProg);
  }

  // 4. Final Real House Soft Light Bloom Crossfade (chuyển mượt về lại ảnh mặt tiền nhà hoàn thiện ở màn CTA cuối)
  const closingImg = state.finalHouseImg || state.introHouseImg;
  if ((layout === 'final_house_reveal' || layout === 'price_cta') && closingImg) {
    const fadeP = easeInOutCubic(clamp(localProg / 0.24, 0, 1));
    if (fadeP > 0.01) {
      drawCoverPhoto(c, closingImg, fadeP, lerp(1.02, 1.12, localProg));
      const bloom = Math.sin(fadeP * Math.PI) * 0.45;
      if (bloom > 0.01) {
        const bg = c.createRadialGradient(W / 2, H * 0.5, 40, W / 2, H * 0.5, 700);
        bg.addColorStop(0, `rgba(255, 248, 220, ${bloom})`);
        bg.addColorStop(1, 'rgba(255, 248, 220, 0)');
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
      }
    }
  }

  // Soft balanced edge readability gradient (slate-navy, never crushing black!)
  const topVig = c.createLinearGradient(0, 0, 0, 440);
  topVig.addColorStop(0, 'rgba(11, 18, 33, 0.72)');
  topVig.addColorStop(0.65, 'rgba(11, 18, 33, 0.18)');
  topVig.addColorStop(1, 'rgba(11, 18, 33, 0)');
  c.fillStyle = topVig;
  c.fillRect(0, 0, W, 440);

  const botVig = c.createLinearGradient(0, H - 520, 0, H);
  botVig.addColorStop(0, 'rgba(11, 18, 33, 0)');
  botVig.addColorStop(0.55, 'rgba(11, 18, 33, 0.36)');
  botVig.addColorStop(1, 'rgba(11, 18, 33, 0.78)');
  c.fillStyle = botVig;
  c.fillRect(0, H - 520, W, 520);

  // 5. Room Callout Labels + Active Architectural Analysis Badges
  drawAllRoomLabels(c, th, hudData, layout, localProg, sceneObj);
  const hideArchBadges = isHook || layout === 'ending_cost_hero' || layout === 'price_cta' || layout === 'final_house_reveal';
  if (!hideArchBadges) drawArchAnalysisBadges(c, hudData.activeArchFx, localT);

  // 6. HUD, Header, Crisp 0.2s Title & Safe-Zone Cards
  drawArchHud(c, th, hudData, sceneIdx, state.scenes.length);
  drawSeriesHeader(c, th);
  drawTitleBlock(c, th, sceneObj, localProg, 294, isHook, localT);

  if (layout === 'exploded_floors' || layout === 'ending_elevator') {
    drawExplodedFloorTags(c, th, localProg);
    drawSpecsRow(c, th, sceneObj.specs, localProg, SAFE.bottom - 18, localT);
  } else if (layout === 'ending_assemble') {
    drawSpecsRow(c, th, sceneObj.specs, localProg, SAFE.bottom - 18, localT);
  } else if (layout === 'ending_cost_hero') {
    drawCostBreakdownBars(c, th, sceneObj.specs, localProg, localT);
  } else if (layout === 'price_cta' || layout === 'final_house_reveal') {
    drawCtaCard(c, th, localProg, localT);
  } else {
    drawSpecsRow(c, th, sceneObj.specs, localProg, SAFE.bottom - 18, localT);
  }

  const chkClean = document.getElementById('chkCleanNoWatermark');
  const chName = document.getElementById('channelName');
  if (chkClean && !chkClean.checked && chName && chName.value.trim()) {
    c.save();
    c.font = '700 26px "Be Vietnam Pro", sans-serif';
    c.fillStyle = 'rgba(255,255,255,0.72)';
    c.textAlign = 'right';
    c.fillText(chName.value.trim(), SAFE.right, 136);
    c.restore();
  }

  drawChannelLogo(c);
  drawSafeZoneOverlay(c);
  return hudData;
}

function getSceneAtTime(t) {
  let acc = 0;
  for (let i = 0; i < state.scenes.length; i++) {
    const dur = Math.max(0.4, Number(state.scenes[i].duration) || 5.0);
    if (t < acc + dur || i === state.scenes.length - 1) {
      const localT = clamp(t - acc, 0, dur);
      return { idx: i, scene: state.scenes[i], localT, dur, localProg: clamp(localT / dur, 0, 1) };
    }
    acc += dur;
  }
  return null;
}

function renderFrameAtTime(t) {
  if (!ctx || !state.scenes.length) return null;
  const rawLead = (state.isPlaying || state.isExporting) ? (Number(state.cameraLeadSec) || 0) : 0;
  const remToEnd = Math.max(0, state.totalDuration - t);
  const lead = rawLead * clamp(remToEnd / 1.5, 0, 1);
  const visualT = clamp(t + lead, 0, Math.max(0.01, state.totalDuration - 0.001));
  const info = getSceneAtTime(visualT);
  if (!info) return null;

  const { idx, scene, localT, localProg } = info;
  const transMode = scene.transition || 'morph_cross';
  let hudData = null;

  const sameFloorCont = idx > 0 && isSameFloorContinuous(state.scenes[idx - 1], scene);
  if (idx > 0 && !sameFloorCont && localT < TRANS_DUR) {
    const tp = easeInOutCubic(localT / TRANS_DUR);
    const prevScene = state.scenes[idx - 1];
    renderSceneToCanvas(prevCtx, prevScene, idx - 1, 1.0, prevScene.duration || 5.0);
    hudData = renderSceneToCanvas(ctx, scene, idx, localProg, localT);

    if (transMode === 'zoom_punch') {
      ctx.save();
      ctx.globalAlpha = 1 - tp;
      ctx.drawImage(prevCanvas, 0, 0);
      ctx.restore();
    } else if (transMode === 'whip_pan') {
      ctx.drawImage(prevCanvas, lerp(0, -W, tp), 0);
    } else if (transMode === 'wipe_glow') {
      const wx = lerp(0, W, tp);
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx, 0, W - wx, H);
      ctx.clip();
      ctx.drawImage(prevCanvas, 0, 0);
      ctx.restore();
      const th = THEMES[state.theme] || THEMES.amber_arch;
      ctx.fillStyle = th.accent2;
      ctx.fillRect(wx - 4, 0, 8, H);
    } else if (transMode === 'flash_cut') {
      if (tp < 0.45) ctx.drawImage(prevCanvas, 0, 0);
      const flash = Math.sin(tp * Math.PI) * 0.48;
      ctx.fillStyle = `rgba(255, 250, 235, ${flash})`;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.save();
      ctx.globalAlpha = 1 - tp;
      ctx.drawImage(prevCanvas, 0, 0);
      ctx.restore();
    }
  } else {
    hudData = renderSceneToCanvas(ctx, scene, idx, localProg, localT);
  }
  return hudData;
}


