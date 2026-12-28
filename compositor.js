/* NHÀ 2.5D STUDIO v13.0 — 2D COMPOSITOR, INTERIOR AI PHOTO CARD & DYNAMIC TEXT */
/* ==========================================================================
   2D COMPOSITOR — 6 HIGH-RETENTION HOOKS, COLLISION-FREE ROOM LABELS & BLOOM
   ========================================================================== */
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
  const heroImg = state.introHouseImg || state.finalHouseImg;
  if (!hasVid && !heroImg) return false;

  const holdEnd = 0.46;
  const fadeDur = 0.16;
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
   COLLISION-FREE ALL-ROOM LABELS (NEVER OVERLAPS TEXT!)
   ========================================================================== */
function getRoomInteriorPhoto(roomKey) {
  if (!state.roomPhotos) return null;
  if (state.roomPhotos[roomKey] && state.roomPhotos[roomKey].img) return state.roomPhotos[roomKey].img;
  if (roomKey === 'wc2' && state.roomPhotos.wc1 && state.roomPhotos.wc1.img) return state.roomPhotos.wc1.img;
  if (roomKey === 'bedroom2' && state.roomPhotos.bedroom1 && state.roomPhotos.bedroom1.img) return state.roomPhotos.bedroom1.img;
  return null;
}

// Smart Non-Overlapping Interior AI Photo Card:
// Automatically places the photorealistic room photo in the opposite safe pocket
// so it NEVER covers the active 3D room (ax, ay), NEVER covers the Top Title,
// and NEVER covers the Bottom Keypoint Pill / CTA!
function drawRoomPhotoCard(c, th, rm, ax, ay, rAlpha, localProg, titleVisible) {
  const img = getRoomInteriorPhoto(rm.key);
  if (!img || !img.naturalWidth || !state.showRoomPhotos || rAlpha <= 0.03) return false;

  // v13.4 Fixed Steady Pocket: locked top-right below title so photo NEVER jumps around or overlaps text!
  const fadeP = easeInOutCubic(clamp(rAlpha, 0, 1));
  const cardW = 456;
  const cardH = 282;
  const cardX = SAFE.right - cardW - 14;
  const cardY = 530;

  // Closest anchor point on card edge for architectural leader line
  const anchorX = clamp(ax, cardX + 36, cardX + cardW - 36);
  const anchorY = (cardY + cardH / 2 < ay) ? (cardY + cardH) : cardY;

  c.save();
  c.globalAlpha = clamp(rAlpha, 0, 1);

  // 1. Sleek golden leader line from 3D room beacon to Photo Card
  c.beginPath();
  c.moveTo(ax, ay);
  const midY = (ay + anchorY) / 2;
  c.quadraticCurveTo(ax, midY, anchorX, anchorY);
  c.strokeStyle = th.accent2;
  c.lineWidth = 3.2;
  c.setLineDash([8, 6]);
  c.stroke();
  c.setLineDash([]);

  // Small connection dot on card rim
  c.beginPath();
  c.arc(anchorX, anchorY, 6, 0, Math.PI * 2);
  c.fillStyle = th.accent2;
  c.fill();

  // 2. Gentle calm fade-in (no bouncy jump) around card center
  const cx = cardX + cardW / 2;
  const cy = cardY + cardH / 2;
  const sc = lerp(0.96, 1.0, fadeP);
  c.translate(cx, cy);
  c.scale(sc, sc);
  c.translate(-cx, -cy);

  // Soft architectural drop shadow
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.65)';
  c.shadowBlur = 32;
  c.shadowOffsetY = 14;
  roundRectPath(c, cardX, cardY, cardW, cardH, 22);
  c.fillStyle = '#090d14';
  c.fill();
  c.restore();

  // 3. Clipped Photorealistic Interior Image with smooth Ken Burns micro-zoom
  c.save();
  roundRectPath(c, cardX, cardY, cardW, cardH, 22);
  c.clip();
  const ken = lerp(1.0, 1.07, easeInOutCubic(localProg));
  const ratio = Math.max(cardW / img.naturalWidth, cardH / img.naturalHeight) * ken;
  const dw = img.naturalWidth * ratio;
  const dh = img.naturalHeight * ratio;
  c.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);

  // Bottom dark gradient strip inside photo card for crisp room title + area
  const grad = c.createLinearGradient(0, cardY + cardH - 96, 0, cardY + cardH);
  grad.addColorStop(0, 'rgba(5, 8, 15, 0)');
  grad.addColorStop(0.55, 'rgba(5, 8, 15, 0.72)');
  grad.addColorStop(1, 'rgba(5, 8, 15, 0.94)');
  c.fillStyle = grad;
  c.fillRect(cardX, cardY + cardH - 96, cardW, 96);

  // v13.5: Removed redundant top-left badge for a cleaner interior photo view

  // Integrated Room Name + Area inside the card (eliminates duplicate floating tag!)
  const txt = `${rm.label.toUpperCase()} • ~${rm.areaM2}M²`;
  c.font = '900 24px "Be Vietnam Pro", sans-serif';
  c.fillStyle = '#fef3c7';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(txt, cardX + 20, cardY + cardH - 28, cardW - 40);
  c.restore();

  // Crisp golden glass frame
  roundRectPath(c, cardX, cardY, cardW, cardH, 22);
  c.lineWidth = 3.2;
  c.strokeStyle = th.accent2;
  c.stroke();

  c.restore();
  return true;
}

function drawAllRoomLabels(c, th, hudData, layout, localProg) {
  if (!hudData || hudData.activeFloorForLabels < 1) return;
  const rm = hudData.focusRoomMeta;
  const rAlpha = clamp(Number(hudData.radarAlpha) || 0, 0, 1);
  if (!rm || rAlpha <= 0.02) return;

  const floorBaseY = (hudData.activeFloorForLabels - 1) * FLOOR_H;
  const isFlatOpen = !!(ROOM_CATALOG[rm.key] && ROOM_CATALOG[rm.key].open);
  const anchorY = floorBaseY + (isFlatOpen ? 0.24 : 0.58);
  const pt = project3DToCanvas(rm.cx, anchorY, rm.cz);
  const ax = clamp(pt.x, SAFE.left + 40, SAFE.right - 40);
  const ay = clamp(pt.y, 520, 1380);

  // 1. RADAR SPOTLIGHT OVERLAY (Soft radial focus + 2 animated expanding golden radar rings!)
  if (state.radarSpotlight) {
    c.save();
    c.globalAlpha = rAlpha;

    const vig = c.createRadialGradient(ax, ay, 145, ax, ay, 540);
    vig.addColorStop(0, 'rgba(255, 240, 200, 0.08)');
    vig.addColorStop(0.45, 'rgba(6, 9, 15, 0.12)');
    vig.addColorStop(1, 'rgba(6, 9, 15, 0.42)');
    c.fillStyle = vig;
    c.fillRect(0, 0, W, H);

    for (let k = 0; k < 2; k++) {
      const wave = (localProg * 2.4 + k * 0.5) % 1.0;
      const rad = lerp(22, 132, easeOutCubic(wave));
      const wa = (1 - wave) * 0.78 * rAlpha;
      c.save();
      c.globalAlpha = wa;
      c.beginPath();
      c.arc(ax, ay, rad, 0, Math.PI * 2);
      c.strokeStyle = k === 0 ? th.accent2 : th.accent;
      c.lineWidth = lerp(4.5, 1.5, wave);
      c.stroke();
      c.restore();
    }

    c.save();
    c.translate(ax, ay);
    c.rotate(localProg * Math.PI * 1.4);
    c.beginPath();
    c.arc(0, 0, 34, 0, Math.PI * 2);
    c.strokeStyle = th.accent2;
    c.lineWidth = 2.8;
    c.setLineDash([11, 8]);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    c.beginPath();
    c.arc(ax, ay, 8.5, 0, Math.PI * 2);
    c.fillStyle = th.accent2;
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#090d14';
    c.stroke();
    c.restore();
  }

  // 2. SMART NON-OVERLAPPING PHOTOREALISTIC INTERIOR CARD (if user uploaded photo for this room)
  const isTourTitleStillVisible = !state.declutterText || localProg < 0.50;
  const drewPhoto = drawRoomPhotoCard(c, th, rm, ax, ay, rAlpha, localProg, isTourTitleStillVisible);
  if (drewPhoto) return;

  // 3. HIGH-CONTRAST ARCHITECTURAL ROOM CALLOUT TAG (crisp 0.2s fade-in, stays bright all segment!)
  if (!state.showRoomLabels) return;
  c.save();
  c.globalAlpha = rAlpha;
  const txt = `${rm.label.toUpperCase()} • ~${rm.areaM2}M²`;
  c.font = '900 28px "Be Vietnam Pro", sans-serif';
  const tw = c.measureText(txt).width;
  const bw = Math.min(SAFE.width - 36, tw + 56);
  const bh = 56;
  const bx = clamp(ax, SAFE.left + bw / 2 + 8, SAFE.right - bw / 2 - 8);
  const by = clamp(ay - 90, 505, SAFE.bottom - 150);

  // Leader stem from 3D room beacon to callout pill
  c.beginPath();
  c.moveTo(ax, ay - 12);
  c.lineTo(bx, by + bh / 2);
  c.strokeStyle = th.accent2;
  c.lineWidth = 3.2;
  c.stroke();

  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.65)';
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  roundRectPath(c, bx - bw / 2, by - bh / 2, bw, bh, 15);
  c.fillStyle = 'rgba(11, 18, 33, 0.95)';
  c.fill();
  c.restore();

  roundRectPath(c, bx - bw / 2, by - bh / 2, bw, bh, 15);
  c.lineWidth = 3;
  c.strokeStyle = th.accent2;
  c.stroke();

  // Left bright accent indicator bar inside pill
  roundRectPath(c, bx - bw / 2 + 12, by - 13, 6, 26, 3);
  c.fillStyle = th.accent;
  c.fill();

  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(txt, bx + 6, by + 1, bw - 36);
  c.restore();
}

function drawArchAnalysisBadges(c, activeArchFx, localT) {
  if (!activeArchFx) return;
  const badges = [];
  if (activeArchFx.airflow) badges.push({ icon: '💨', text: 'LUỒNG GIÓ ĐỐI LƯU', stroke: '#38bdf8', textCol: '#bae6fd' });
  if (activeArchFx.sunbeams) badges.push({ icon: '☀️', text: 'ÁNH SÁNG GIẾNG TRỜI', stroke: '#facc15', textCol: '#fef08a' });
  if (activeArchFx.plumbing) badges.push({ icon: '🔧', text: 'TRỤC ỐNG KỸ THUẬT WC', stroke: '#fb923c', textCol: '#fed7aa' });
  if (!badges.length) return;

  const alpha = easeOutCubic(clamp((localT !== undefined ? localT : 0.3) / 0.20, 0, 1));
  if (alpha <= 0.02) return;

  c.save();
  c.globalAlpha = alpha;
  c.font = '800 22px "Be Vietnam Pro", sans-serif';
  let curY = 535;
  badges.forEach(b => {
    const label = `${b.icon}  ${b.text}`;
    const pw = c.measureText(label).width + 38;
    const ph = 42;
    const px = SAFE.left;
    roundRectPath(c, px, curY, pw, ph, 12);
    c.fillStyle = 'rgba(11, 18, 33, 0.88)';
    c.fill();
    c.lineWidth = 2.2;
    c.strokeStyle = b.stroke;
    c.stroke();
    c.fillStyle = b.textCol;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(label, px + 18, curY + ph / 2 + 1);
    curY += ph + 10;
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
  c.save();
  c.font = '800 25px "Be Vietnam Pro", sans-serif';
  const tw = c.measureText(tag).width;
  const pw = Math.min(SAFE.width, tw + 58);
  const px = SAFE.cx - pw / 2;
  const py = 220;
  roundRectPath(c, px, py, pw, 52, 26);
  c.fillStyle = th.pillBg;
  c.fill();
  c.lineWidth = 2.2;
  c.strokeStyle = th.accent;
  c.stroke();

  c.beginPath();
  c.arc(px + 25, py + 26, 6, 0, Math.PI * 2);
  c.fillStyle = th.accent2;
  c.fill();

  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(tag, SAFE.cx + 8, py + 27);
  c.restore();
}

// Crisp 0.2s Fade-In High-Contrast Title Block:
// Stays bright & fully legible throughout the entire segment (never dims mid-scene!)
function drawTitleBlock(c, th, sceneObj, localProg, yTop, isHook = false, localT = 0.5) {
  const isClosing = sceneObj.layout === 'final_house_reveal' || sceneObj.layout === 'price_cta';
  const enterSec = localT !== undefined ? localT : (localProg * 5.0);
  const enter = easeOutCubic(clamp(enterSec / 0.20, 0, 1));

  // Optional legacy auto-fade ONLY if user explicitly checks Declutter Mode
  const autoFadeTour = state.declutterText && !isHook && !isClosing;
  const exit = autoFadeTour
    ? (1 - easeInOutCubic(clamp((localProg - 0.50) / 0.14, 0, 1)))
    : 1.0;

  const alpha = clamp(enter * exit, 0, 1);
  if (alpha <= 0.01) return;

  const slideY = lerp(14, 0, enter);
  const kinScale = isHook ? lerp(0.95, 1.0, enter) : 1.0;

  c.save();
  c.globalAlpha = alpha;
  c.translate(SAFE.cx, yTop + slideY);
  c.scale(kinScale, kinScale);

  let tSize = isHook ? 70 : 62;
  c.font = `900 ${tSize}px "Be Vietnam Pro", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'top';
  let titleLines = wrapTextLines(c, sceneObj.title || '', SAFE.width - 14);
  while (titleLines.length > 1 && titleLines[titleLines.length - 1].split(/\s+/).length === 1 && tSize > 44) {
    tSize -= 4;
    c.font = `900 ${tSize}px "Be Vietnam Pro", sans-serif`;
    titleLines = wrapTextLines(c, sceneObj.title || '', SAFE.width - 14);
  }

  let curY = 0;
  c.shadowColor = 'rgba(0, 0, 0, 0.72)';
  c.shadowBlur = 16;
  c.shadowOffsetY = 5;
  titleLines.forEach(line => {
    c.lineWidth = 12;
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(7, 12, 24, 0.96)';
    c.strokeText(line, 0, curY);
    c.fillStyle = isHook ? '#fef08a' : '#ffffff';
    c.fillText(line, 0, curY);
    curY += isHook ? 78 : (tSize + 10);
  });

  if (sceneObj.subtitle) {
    c.font = '800 32px "Be Vietnam Pro", sans-serif';
    const subLines = wrapTextLines(c, sceneObj.subtitle, SAFE.width - 30);
    curY += 6;
    subLines.forEach(line => {
      c.lineWidth = 9;
      c.strokeStyle = 'rgba(7, 12, 24, 0.94)';
      c.strokeText(line, 0, curY);
      c.fillStyle = isHook ? '#ffffff' : th.accent2;
      c.fillText(line, 0, curY);
      curY += 40;
    });
  }

  c.shadowBlur = 0;
  c.shadowOffsetY = 0;

  if (sceneObj.highlight && (isHook || isClosing)) {
    curY += 12;
    c.font = '800 25px "Be Vietnam Pro", sans-serif';
    const hw = Math.min(SAFE.width - 24, c.measureText(sceneObj.highlight).width + 48);
    roundRectPath(c, -hw / 2, curY, hw, 48, 14);
    c.fillStyle = isHook ? th.badgeBg : th.accent;
    c.fill();
    c.fillStyle = isHook ? '#ffffff' : '#090d14';
    c.textBaseline = 'middle';
    c.fillText(sceneObj.highlight, 0, curY + 25);
  }
  c.restore();
}

function drawSpecsRow(c, th, specs, localProg, yBottom, localT = 0.5) {
  const items = Array.isArray(specs) ? specs.filter(Boolean).slice(0, 3) : [];
  if (!items.length) return;

  if (state.declutterText) {
    const startP = 0.04;
    const endP = 0.98;
    if (localProg < startP || localProg > endP) return;

    const normP = (localProg - startP) / (endP - startP);
    const beatCount = items.length;
    const beatIdx = clamp(Math.floor(normP * beatCount), 0, beatCount - 1);
    const beatLocal = clamp((normP * beatCount) - beatIdx, 0, 1);

    const fadeIn = easeOutCubic(clamp(beatLocal / 0.14, 0, 1));
    const fadeOut = beatIdx < beatCount - 1 ? (1 - easeInOutCubic(clamp((beatLocal - 0.86) / 0.14, 0, 1))) : 1.0;
    const alpha = clamp(fadeIn * fadeOut, 0, 1);
    if (alpha <= 0.02) return;

    const text = items[beatIdx];
    const yShift = lerp(12, 0, fadeIn);

    c.save();
    c.globalAlpha = alpha;
    c.font = '900 34px "Be Vietnam Pro", sans-serif';
    const tw = c.measureText(text).width;
    const pw = clamp(tw + 100, 300, SAFE.width - 16);
    const ph = 74;
    const px = SAFE.cx - pw / 2;
    const py = yBottom - ph - 14 + yShift;

    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.65)';
    c.shadowBlur = 20;
    c.shadowOffsetY = 8;
    roundRectPath(c, px, py, pw, ph, 20);
    c.fillStyle = 'rgba(13, 22, 38, 0.95)';
    c.fill();
    c.restore();

    roundRectPath(c, px, py, pw, ph, 20);
    c.lineWidth = 3.2;
    c.strokeStyle = th.accent2;
    c.stroke();

    c.beginPath();
    c.arc(px + 32, py + ph / 2, 8, 0, Math.PI * 2);
    c.fillStyle = '#fde047';
    c.fill();

    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, SAFE.cx + 12, py + ph / 2 + 1, pw - 82);
    c.restore();
    return;
  }

  // Default High-Contrast Spec Bar: crisp 0.2s fade-in, stays bright all segment inside TikTok Safe Zone!
  const enter = easeOutCubic(clamp((localT !== undefined ? localT : localProg * 5.0) / 0.20, 0, 1));
  if (enter <= 0.02) return;

  const joined = items.join('   •   ');
  c.save();
  c.globalAlpha = enter;
  c.font = '800 27px "Be Vietnam Pro", sans-serif';
  const tw = c.measureText(joined).width;
  const pw = Math.min(SAFE.width, tw + 64);
  const ph = 66;
  const px = SAFE.cx - pw / 2;
  const py = yBottom - ph + lerp(12, 0, enter);

  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.58)';
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  roundRectPath(c, px, py, pw, ph, 18);
  c.fillStyle = 'rgba(13, 22, 38, 0.94)';
  c.fill();
  c.restore();

  roundRectPath(c, px, py, pw, ph, 18);
  c.lineWidth = 2.6;
  c.strokeStyle = th.accent2;
  c.stroke();

  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(joined, SAFE.cx, py + ph / 2 + 1, pw - 34);
  c.restore();
}

// Elevated Cost Breakdown Table strictly inside TikTok Safe Zone (bottom <= 1396px, > 27% from bottom!)
function drawCostBreakdownBars(c, th, specs, localProg, localT = 0.5) {
  const fallbackItems = (state.costBreakdown && Array.isArray(state.costBreakdown.items) && state.costBreakdown.items.length)
    ? state.costBreakdown.items
    : ['Phần thô: 50%', 'Hoàn thiện: 35%', 'Nội thất: 15%'];
  const items = (Array.isArray(specs) && specs.length >= 2) ? specs.slice(0, 3) : fallbackItems.slice(0, 3);
  const fillPcts = [0.88, 0.72, 0.48];
  const barColors = [
    'rgba(245, 158, 11, 0.36)',
    'rgba(16, 185, 129, 0.34)',
    'rgba(56, 189, 248, 0.34)'
  ];
  const accentStrips = ['#f59e0b', '#10b981', '#38bdf8'];

  const totalText = (state.costBreakdown && state.costBreakdown.total) ? String(state.costBreakdown.total).trim() : '';
  const panelX = SAFE.left + 12;
  const panelW = SAFE.width - 24;
  const barH = 92;
  const gapY = 16;
  const headerH = totalText ? 66 : 0;
  const totalBlockH = headerH + items.length * barH + (items.length - 1) * gapY + 34;
  // Anchor bottom cleanly at SAFE.bottom - 18 = 1402px (27.0% clearance above bottom edge!)
  const panelY = SAFE.bottom - 18 - totalBlockH;

  const panelAlpha = easeOutCubic(clamp((localT !== undefined ? localT : localProg * 5.0) / 0.20, 0, 1));
  if (panelAlpha <= 0.02) return;

  c.save();
  c.globalAlpha = panelAlpha;

  // Frosted high-contrast architectural panel behind the cost table
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.65)';
  c.shadowBlur = 28;
  c.shadowOffsetY = 10;
  roundRectPath(c, panelX - 10, panelY - 12, panelW + 20, totalBlockH + 14, 26);
  c.fillStyle = 'rgba(11, 18, 33, 0.90)';
  c.fill();
  c.restore();

  roundRectPath(c, panelX - 10, panelY - 12, panelW + 20, totalBlockH + 14, 26);
  c.lineWidth = 2.6;
  c.strokeStyle = th.accent;
  c.stroke();

  let curY = panelY + 6;
  if (totalText) {
    c.font = '900 32px "Be Vietnam Pro", sans-serif';
    c.fillStyle = '#fef08a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`DỰ TOÁN THAM KHẢO • ${totalText.toUpperCase()}`, SAFE.cx, curY + 24, panelW - 24);
    curY += headerH;
  }

  items.forEach((txt, idx) => {
    const tDelay = idx * 0.12;
    const itemP = easeOutCubic(clamp(((localT !== undefined ? localT : localProg * 5.0) - tDelay) / 0.24, 0, 1));
    const fillAnim = easeOutCubic(clamp((localProg - idx * 0.08) / 0.35, 0, 1));
    const x = panelX + 8;
    const y = curY + idx * (barH + gapY);
    const bw = panelW - 16;

    c.save();
    c.globalAlpha = panelAlpha * clamp(itemP, 0.25, 1);
    roundRectPath(c, x, y, bw, barH, 16);
    c.fillStyle = 'rgba(19, 30, 50, 0.96)';
    c.fill();
    c.lineWidth = 2.2;
    c.strokeStyle = 'rgba(226, 232, 240, 0.22)';
    c.stroke();

    // Animated horizontal fill bar
    const fillW = Math.max(24, (bw - 12) * fillPcts[idx % 3] * Math.max(0.2, fillAnim));
    roundRectPath(c, x + 6, y + 6, fillW, barH - 12, 12);
    c.fillStyle = barColors[idx % 3];
    c.fill();

    // Left colored category indicator strip
    roundRectPath(c, x + 6, y + 14, 7, barH - 28, 4);
    c.fillStyle = accentStrips[idx % 3];
    c.fill();

    c.font = '900 32px "Be Vietnam Pro", sans-serif';
    c.fillStyle = '#ffffff';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(`0${idx + 1}.  ${txt}`, x + 28, y + barH / 2 + 1, bw - 48);
    c.restore();
  });

  c.restore();
}

function drawRedStamp(c, th, text, localProg, cx, cy) {
  if (!text) return;
  const t = clamp((localProg - 0.12) / 0.18, 0, 1);
  if (t <= 0) return;
  const sc = lerp(1.75, 1.0, easeOutExpo(t));
  c.save();
  c.translate(cx, cy);
  c.rotate(-0.08);
  c.scale(sc, sc);
  c.globalAlpha = clamp(t * 1.6, 0, 1);

  c.font = '900 33px "Be Vietnam Pro", sans-serif';
  const tw = c.measureText(text).width;
  const bw = tw + 44, bh = 64;
  roundRectPath(c, -bw / 2, -bh / 2, bw, bh, 13);
  c.fillStyle = th.badgeBg;
  c.fill();
  c.lineWidth = 4;
  c.strokeStyle = '#fef08a';
  c.stroke();
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 2);
  c.restore();
}

function drawExplodedFloorTags(c, th, localProg) {
  if (!state.threeReady) return;
  const p = easeOutCubic(clamp(localProg / 0.18, 0, 1));
  if (p <= 0.02) return;
  c.save();
  c.globalAlpha = p;
  house3D.floorGroups.forEach((fg, idx) => {
    const wy = fg.group.position.y + FLOOR_H * 0.45;
    const pt = project3DToCanvas(-house3D.worldW * 0.55, wy, 0);
    const x = clamp(pt.x - 45, SAFE.left + 72, SAFE.right - 72);
    const y = clamp(pt.y, 540, SAFE.bottom - 120);
    const txt = `TẦNG ${idx + 1}`;
    c.font = '900 24px "JetBrains Mono", monospace';
    const pw = 128, ph = 46;
    roundRectPath(c, x - pw / 2, y - ph / 2, pw, ph, 12);
    c.fillStyle = 'rgba(11, 18, 33, 0.94)';
    c.fill();
    c.lineWidth = 2.6;
    c.strokeStyle = th.accent2;
    c.stroke();
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(txt, x, y + 1);
  });
  c.restore();
}

// Elevated Final CTA Card strictly inside TikTok 9:16 Safe Zone (bottom <= 1400px, > 27% from bottom!)
// Completely removes "ZALO:" and supports clean 2-3 line wrapped Vietnamese CTA with [MÃ NHÀ] badge!
function drawCtaCard(c, th, localProg, localT = 0.5) {
  const enter = easeOutCubic(clamp((localT !== undefined ? localT : localProg * 5.0) / 0.20, 0, 1));
  if (enter <= 0.01) return;

  const code = String(state.houseCode || 'N520').trim().toUpperCase().replace(/^\[|\]$/g, '') || 'N520';
  const rawLabel = String(state.ctaLabel || 'NHẬN MIỄN PHÍ BẢN VẼ & LIST THIẾT BỊ').replace(/zalo\s*:?/gi, '').trim();
  const headerLabel = rawLabel || 'NHẬN MIỄN PHÍ BẢN VẼ & LIST THIẾT BỊ';
  const rawCtaText = String(state.nextTopic || '').replace(/zalo\s*:?/gi, '').trim();
  const ctaText = rawCtaText || buildDefaultCtaText(code);

  const cardH = 296;
  // Lock bottom edge strictly at SAFE.bottom - 18 = 1402px (>= 27.0% clearance above bottom!)
  const y = (SAFE.bottom - 18 - cardH) + lerp(22, 0, enter);

  c.save();
  c.globalAlpha = enter;

  // High-contrast studio glass container
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.72)';
  c.shadowBlur = 32;
  c.shadowOffsetY = 12;
  roundRectPath(c, SAFE.left, y, SAFE.width, cardH, 28);
  c.fillStyle = 'rgba(11, 18, 33, 0.94)';
  c.fill();
  c.restore();

  roundRectPath(c, SAFE.left, y, SAFE.width, cardH, 28);
  c.lineWidth = 3.5;
  c.strokeStyle = th.accent;
  c.stroke();

  // Top Header + Highlighted House Code Pill
  c.font = '800 24px "Be Vietnam Pro", sans-serif';
  c.fillStyle = th.accent2;
  c.textAlign = 'center';
  c.textBaseline = 'top';
  c.fillText(headerLabel.toUpperCase(), SAFE.cx, y + 22, SAFE.width - 44);

  const codeBadgeTxt = `MÃ NHÀ: [${code}]`;
  c.font = '900 28px "JetBrains Mono", monospace';
  const cbw = Math.min(SAFE.width - 80, c.measureText(codeBadgeTxt).width + 52);
  const cbh = 48;
  const cbx = SAFE.cx - cbw / 2;
  const cby = y + 62;
  roundRectPath(c, cbx, cby, cbw, cbh, 999);
  c.fillStyle = 'rgba(254, 240, 138, 0.16)';
  c.fill();
  c.lineWidth = 2.2;
  c.strokeStyle = '#fde047';
  c.stroke();
  c.fillStyle = '#fef08a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(codeBadgeTxt, SAFE.cx, cby + cbh / 2 + 1);

  // Main Highlighted CTA Box with clean multi-line wrapping
  const bx = SAFE.left + 26;
  const by = y + 126;
  const bw = SAFE.width - 52;
  const bh = 144;
  roundRectPath(c, bx, by, bw, bh, 20);
  c.fillStyle = th.ctaBg;
  c.fill();

  // Animated light sheen sweep across CTA button
  c.save();
  roundRectPath(c, bx, by, bw, bh, 20);
  c.clip();
  const sweepX = lerp(bx - 180, bx + bw + 180, (localProg * 1.35) % 1);
  const grad = c.createLinearGradient(sweepX - 95, by, sweepX + 95, by + bh);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = grad;
  c.fillRect(bx, by, bw, bh);
  c.restore();

  // Auto-size & wrap Vietnamese CTA copy crisply on 2–3 lines
  let ctaFontSize = 31;
  c.font = `900 ${ctaFontSize}px "Be Vietnam Pro", sans-serif`;
  let lines = wrapTextLines(c, ctaText, bw - 48);
  while (lines.length > 3 && ctaFontSize > 23) {
    ctaFontSize -= 2;
    c.font = `900 ${ctaFontSize}px "Be Vietnam Pro", sans-serif`;
    lines = wrapTextLines(c, ctaText, bw - 48);
  }
  const lineH = ctaFontSize + 9;
  const startTextY = by + (bh - lines.length * lineH) / 2 + lineH / 2;

  c.fillStyle = th.ctaText;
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
  if (layout === 'hero_photo_hook') {
    drawHeroPhotoLeadIn(c, th, localProg);
  } else if (layout === 'budget_hook') {
    drawHeroPhotoLeadIn(c, th, localProg);
    drawLightCoins(c, localProg, 1 - clamp((localProg - 0.65) / 0.30, 0, 1));
  } else if (layout === 'size_challenge_hook') {
    drawHeroPhotoLeadIn(c, th, localProg);
    drawSizeChallengeOverlay(c, th, localProg);
  } else if (layout === 'compare_split_hook') {
    drawCompareSplitHook(c, th, localProg);
  }

  // 4. Final Real House Soft Light Bloom Crossfade
  const closingImg = state.finalHouseImg || state.introHouseImg;
  if (layout === 'final_house_reveal' && closingImg) {
    const fadeP = easeInOutCubic(clamp((localProg - 0.14) / 0.34, 0, 1));
    if (fadeP > 0.01) {
      drawCoverPhoto(c, closingImg, fadeP, lerp(1.00, 1.12, localProg));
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
  drawAllRoomLabels(c, th, hudData, layout, localProg);
  drawArchAnalysisBadges(c, hudData.activeArchFx, localT);

  // 6. HUD, Header, Crisp 0.2s Title & Safe-Zone Cards
  drawArchHud(c, th, hudData, sceneIdx, state.scenes.length);
  drawSeriesHeader(c, th);
  drawTitleBlock(c, th, sceneObj, localProg, 288, isHook, localT);

  if (layout === 'exploded_floors' || layout === 'ending_elevator') {
    drawExplodedFloorTags(c, th, localProg);
    drawSpecsRow(c, th, sceneObj.specs, localProg, SAFE.bottom - 18, localT);
  } else if (layout === 'ending_assemble') {
    if (sceneObj.stamp) drawRedStamp(c, th, sceneObj.stamp, localProg, SAFE.right - 185, 920);
    drawSpecsRow(c, th, sceneObj.specs, localProg, SAFE.bottom - 18, localT);
  } else if (layout === 'ending_cost_hero') {
    if (sceneObj.stamp) drawRedStamp(c, th, sceneObj.stamp, localProg, SAFE.right - 185, 560);
    drawCostBreakdownBars(c, th, sceneObj.specs, localProg, localT);
  } else if (layout === 'price_cta' || layout === 'final_house_reveal') {
    if (sceneObj.stamp) drawRedStamp(c, th, sceneObj.stamp, localProg, SAFE.right - 185, 555);
    drawCtaCard(c, th, localProg, localT);
  } else {
    if (sceneObj.stamp && isHook && layout !== 'size_challenge_hook' && layout !== 'compare_split_hook') {
      drawRedStamp(c, th, sceneObj.stamp, localProg, SAFE.right - 185, 920);
    }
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
    const dur = Math.max(1.5, Number(state.scenes[i].duration) || 5.0);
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


