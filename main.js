/* NHÀ 2.5D STUDIO v13.0 — UI CONTROLLER, AUTOSAVE & BOOT */
/* ==========================================================================
   BUILDER SUMMARY, AUTO METADATA SYNC, HOOK SWITCHER & SCENE EDITOR
   ========================================================================== */
function syncMetadataToDimensions() {
  const dim = `${state.landWidth}×${state.landDepth}M`;
  state.seriesTag = `ĐẤT ${dim} • NHÀ ${state.floors} TẦNG`;
  state.ctaLabel = `NHẬN BỘ BẢN VẼ ${dim} • ZALO:`;
  const sEl = document.getElementById('seriesTagInput');
  const cEl = document.getElementById('ctaLabelInput');
  if (sEl) sEl.value = state.seriesTag;
  if (cEl) cEl.value = state.ctaLabel;
}

function updateBuilderSummary() {
  const area = Math.round(state.landWidth * state.landDepth);
  const estFloorArea = Math.round(area * 0.92 * state.floors);
  const aiFloors = [1, 2, 3].filter(f => state.aiSourceFlags[f]).map(f => `T${f}`).join(',');
  if (dom.houseSpecPill) dom.houseSpecPill.textContent = `${state.landWidth}×${state.landDepth}m • ${state.floors} Tầng`;
  if (dom.landSummaryHint) {
    dom.landSummaryHint.innerHTML = `Đất <b>${area}m² (${state.landWidth}×${state.landDepth}m)</b> • <b>${state.floors} tầng</b> (~${estFloorArea}m² sàn)${aiFloors ? ` • 🤖 <b>Đã dùng bản vẽ AI (${aiFloors})</b>` : ''}.`;
  }
}

function updateHookButtonsUI() {
  const s0 = state.scenes[0];
  const active = s0 ? s0.layout : 'hero_photo_hook';
  document.querySelectorAll('.hook-style-btn').forEach(b => b.classList.toggle('active', b.dataset.hook === active));
  if (dom.activeHookBadge) dom.activeHookBadge.textContent = `Hook: ${HOOK_NAMES[active] || active}`;
}

function applyHookStyleToScene1(hookKey) {
  if (!state.scenes.length) return;
  const s0 = state.scenes[0];
  s0.layout = hookKey;
  s0.sfx = hookKey === 'budget_hook' ? 'coin_rain' : 'whoosh_deep';
  updateHookButtonsUI();
  updateEndingButtonsUI();
  recalcTimeline();
  renderSceneEditorList();
  selectSceneForEdit(0, true);
  showToast(`Đã đổi Hook Cảnh #1: ${HOOK_NAMES[hookKey] || hookKey}`);
}

function updateEndingButtonsUI() {
  const endSc = state.scenes.find(s => isEndingShowcaseLayout(s.layout));
  const active = endSc ? endSc.layout : state.endingStyle;
  state.endingStyle = active;
  document.querySelectorAll('.ending-style-btn').forEach(b => b.classList.toggle('active', b.dataset.ending === active));
  if (dom.activeEndingBadge) dom.activeEndingBadge.textContent = `Kết: ${ENDING_NAMES[active] || active}`;
}

function applyEndingStyleToVideo(endKey) {
  state.endingStyle = endKey;
  let idx = state.scenes.findIndex(s => isEndingShowcaseLayout(s.layout));
  if (idx < 0 && state.scenes.length >= 2) idx = state.scenes.length - 2;
  if (idx >= 0 && state.scenes[idx]) {
    state.scenes[idx].layout = endKey;
    state.scenes[idx].sfx = endKey === 'ending_assemble' ? 'build_thud' : (endKey === 'ending_cost_hero' ? 'stamp_slam' : 'floor_lift');
  }
  updateEndingButtonsUI();
  recalcTimeline();
  renderSceneEditorList();
  if (idx >= 0) selectSceneForEdit(idx, true);
  showToast(`Đã đổi Kiểu Kết: ${ENDING_NAMES[endKey] || endKey}!`);
}

function syncFloorCountFromScenes() {
  let maxF = 1;
  state.scenes.forEach(s => { if (s.floor > maxF) maxF = s.floor; });
  if (maxF > state.floors) {
    state.floors = clamp(maxF, 1, 3);
    const flSel = document.getElementById('floorCountSelect');
    if (flSel) flSel.value = String(state.floors);
    rebuildParametricHouse();
    updateBuilderSummary();
    showToast(`Đã tự động nâng mô hình lên ${state.floors} tầng khớp kịch bản!`);
  }
}

function autoGenerateScenesFromCurrentHouse() {
  stopPlayback();
  const lw = state.landWidth, ld = state.landDepth, area = Math.round(lw * ld), fCount = state.floors;
  const f1 = getRoomsForFloor(1);
  const f1Labels = f1.map(r => r.label).slice(0, 4).join(' • ');
  const angles = ['low_hero', 'top_down_zoom', 'orbit_arc'];

  const scenes = [
    {
      layout: 'hero_photo_hook',
      floor: 1, targetRoom: 'all', camera: 'top_to_iso', transition: 'morph_cross', sfx: 'whoosh_deep',
      title: `ĐẤT ${lw}×${ld}M XÂY GÌ?`,
      subtitle: `${area}M² CHIA ${fCount} TẦNG SAO CHO SANG & THOÁNG?`,
      highlight: 'XEM NGAY BẢN MỔ XẺ CHI TIẾT TỪNG TẦNG',
      stamp: 'MẪU HOT 2026',
      specs: [`${lw}m × ${ld}m`, `${fCount} Tầng Full`, `${f1.length} Khu Tầng 1`],
      voice: `Có mảnh đất ${lw} nhân ${ld} mét, xây ${fCount} tầng sao để vừa sang bên ngoài vừa thoáng bên trong? Cùng mổ xẻ ngay từng tầng!`,
      duration: 5.5
    },
    {
      layout: 'build_floor1', floor: 1, targetRoom: 'living', camera: 'walkthrough', transition: 'morph_cross', sfx: 'build_thud',
      title: 'TẦNG 1: GỌN & ĐỦ CÔNG NĂNG',
      subtitle: f1Labels.toUpperCase(),
      highlight: 'CỬA THÔNG MỞ • ÁNH SÁNG TỰ NHIÊN',
      stamp: 'TẦNG 1',
      specs: f1.slice(0, 3).map(r => r.label),
      voice: `Mặt bằng tầng một gồm ${f1Labels}, bố trí mạch lạc và lấy sáng cực thoáng.`,
      duration: 5.4
    }
  ];

  const tourRooms = f1.filter(r => r.key !== 'wc1' && r.key !== 'wc2' && r.key !== 'stairs' && r.key !== 'garden' && r.key !== 'living').slice(0, fCount === 1 ? 3 : 2);
  tourRooms.forEach((rm, i) => {
    scenes.push({
      layout: 'room_tour', floor: 1, targetRoom: rm.key, camera: angles[i % angles.length],
      transition: i % 2 === 0 ? 'whip_pan' : 'wipe_glow', sfx: 'room_pop',
      title: rm.label.toUpperCase(),
      subtitle: 'GÓC NHÌN CHI TIẾT • TỐI ƯU KHÔNG GIAN',
      highlight: 'NỘI THẤT GỌN GÀNG • ÁNH SÁNG ẤM ÁP',
      stamp: i === 0 ? 'ĐIỂM ĂN TIỀN' : 'CHUẨN ĐẸP',
      specs: ['Vật liệu sang', 'Ánh sáng ấm', 'Cửa thông thoáng'],
      voice: `Di chuyển camera vào khu ${rm.label.toLowerCase()}, không gian bố trí hợp lý, vật liệu ấm cúng và ngập tràn ánh sáng.`,
      duration: 5.0
    });
  });

  for (let f = 2; f <= fCount; f++) {
    const flRooms = getRoomsForFloor(f);
    scenes.push({
      layout: 'build_upper_floor', floor: f, targetRoom: flRooms[0] ? flRooms[0].key : 'master',
      camera: 'orbit_arc', transition: 'zoom_punch', sfx: 'build_thud',
      title: `LÊN TẦNG ${f} HOÀN CHỈNH`,
      subtitle: flRooms.map(r => r.label).slice(0, 3).join(' • ').toUpperCase(),
      highlight: `${flRooms.length} PHÒNG RIÊNG TƯ & TIỆN NGHI`,
      stamp: `TẦNG ${f}`,
      specs: flRooms.slice(0, 3).map(r => r.label),
      voice: `Lắp tiếp tầng ${f} với ${flRooms.map(r => r.label).slice(0, 3).join(', ')}, đảm bảo riêng tư tuyệt đối cho cả gia đình.`,
      duration: 5.4
    });
  }

  if (fCount >= 2) {
    scenes.push({
      layout: 'exploded_floors', floor: fCount, targetRoom: 'all', camera: 'orbit_180', transition: 'zoom_punch', sfx: 'floor_lift',
      title: `BÓC TÁCH ${fCount} TẦNG • 180°`,
      subtitle: `~${Math.round(area * 0.92 * fCount)}M² SÀN SỬ DỤNG • KHÔNG GÓC CHẾT`,
      highlight: 'PHÂN KHU RÕ RÀNG • THÔNG GIÓ 4 PHÍA',
      stamp: `${fCount} TẦNG FULL`,
      specs: [`${area}m² Đất`, `~${Math.round(area * 0.92 * fCount)}m² Sàn`, 'Thông gió tốt'],
      voice: `Nhấc tách cả ${fCount} tầng lên xoay một trăm tám mươi độ, mọi phòng đều kết nối mượt mà không thừa mét vuông nào.`,
      duration: 5.4
    });
  }

  scenes.push({
    layout: 'final_house_reveal', floor: fCount, targetRoom: 'all', camera: 'zoom_in', transition: 'morph_cross', sfx: 'cta_chime',
    title: `HOÀN THIỆN NHÀ ${lw}×${ld}M`,
    subtitle: `${fCount} TẦNG ĐẸP BỀN 30 NĂM`,
    highlight: 'NHẮN ZALO NHẬN TRỌN BỘ BẢN VẼ MIỄN PHÍ',
    stamp: 'TẶNG BẢN VẼ',
    specs: [`${lw}×${ld}m (${area}m²)`, `${fCount} Tầng Full`, 'Hỗ trợ dự toán'],
    voice: `Và đây là mẫu nhà hoàn thiện thực tế cho mảnh đất ${lw} nhân ${ld} mét. Nhắn Zalo bên dưới để nhận trọn bộ bản vẽ chi tiết nhé!`,
    duration: 5.6
  });

  syncMetadataToDimensions();
  state.scenes = scenes.map((sc, i) => normalizeScene(sc, i, scenes.length));
  updateHookButtonsUI();
  updateEndingButtonsUI();
  recalcTimeline();
  renderSceneEditorList();
  selectSceneForEdit(0, true);
  showToast(`Đã tự tạo kịch bản ${scenes.length} cảnh bám sát từng phòng!`);
}

function normalizeScene(raw, idx, total) {
  // Map legacy v4.2 hook keys gracefully so old JSON keeps working!
  let lKey = raw.layout;
  if (lKey === 'money_rain_hook') lKey = 'budget_hook';
  if (lKey === 'big_stat_hook') lKey = 'size_challenge_hook';
  if (lKey === 'empty_land_hook' || lKey === 'before_after_hook' || lKey === 'blueprint_2d_hook') lKey = 'hero_photo_hook';
  if (lKey === 'cost_breakdown') lKey = 'ending_cost_hero';
  if (lKey === 'roof_orbit_180') lKey = 'ending_assemble';

  const layout = LAYOUT_LABELS[lKey] ? lKey : (idx === 0 ? 'hero_photo_hook' : (idx === total - 1 ? 'final_house_reveal' : 'room_tour'));
  const camera = CAMERA_MODES[raw.camera] ? raw.camera : 'auto';
  const transition = TRANSITION_MODES[raw.transition] ? raw.transition : (idx === 0 ? 'morph_cross' : 'zoom_punch');
  const sfx = SFX_TYPES[raw.sfx] ? raw.sfx : 'auto';
  const floor = clamp(parseInt(raw.floor, 10) || 1, 1, 3);
  const targetRoom = (raw.targetRoom === 'all' || ROOM_CATALOG[raw.targetRoom]) ? raw.targetRoom : 'all';
  const tourStops = Array.isArray(raw.tourStops)
    ? raw.tourStops.filter(rk => ROOM_CATALOG[rk])
    : undefined;
  return {
    layout, floor, targetRoom, ...(tourStops && tourStops.length ? { tourStops } : {}), camera, transition, sfx,
    title: String(raw.title || `CẢNH ${idx + 1}`).trim(),
    subtitle: String(raw.subtitle || '').trim(),
    highlight: String(raw.highlight || '').trim(),
    stamp: String(raw.stamp || '').trim(),
    specs: Array.isArray(raw.specs) ? raw.specs.slice(0, 3) : [`${state.landWidth}×${state.landDepth}m`, `${state.floors} Tầng`, 'Tối ưu 100%'],
    voice: String(raw.voice || '').trim(),
    duration: clamp(Number(raw.duration) || estimateSpeechDuration(raw.voice || raw.title), 2.2, 15.0)
  };
}

function recalcTimeline() {
  let tot = 0;
  state.scenes.forEach(s => { tot += Math.max(1.5, Number(s.duration) || 5.0); });
  state.totalDuration = Math.max(1.5, tot);
  if (dom.sceneCountBadge) dom.sceneCountBadge.textContent = `${state.scenes.length} cảnh`;
  if (dom.durationWarnBadge) dom.durationWarnBadge.textContent = `${state.totalDuration.toFixed(1)}s`;
  syncJsonBoxFromState();
  updateReadinessChecklist();
  scheduleAutosave();
}

function syncJsonBoxFromState() {
  if (!dom.scriptInput) return;
  dom.scriptInput.value = JSON.stringify(state.scenes, null, 2);
}

function applyScriptFromBox() {
  if (!dom.scriptInput) return;
  try {
    const parsed = JSON.parse(dom.scriptInput.value.trim());
    if (!Array.isArray(parsed) || !parsed.length) throw new Error('JSON phải là mảng các cảnh [ {...} ]');
    state.scenes = parsed.map((raw, i) => normalizeScene(raw, i, parsed.length));
    syncFloorCountFromScenes();
    updateHookButtonsUI();
    if (state.audioBuffer) {
      autoSyncScenesByVoice(state.audioBuffer, getSelectedSpeed());
    } else {
      recalcTimeline();
    }
    renderSceneEditorList();
    selectSceneForEdit(0, true);
    showToast(`Đã nạp ${state.scenes.length} cảnh từ JSON!`);
  } catch (err) {
    showToast(`⚠️ Lỗi JSON: ${err.message}`);
  }
}

function getSceneStartTime(idx) {
  let acc = 0;
  for (let i = 0; i < idx && i < state.scenes.length; i++) acc += Math.max(1.5, Number(state.scenes[i].duration) || 5.0);
  return acc;
}

function selectSceneForEdit(idx, seekToMid = false) {
  if (!state.scenes.length) return;
  state.activeSceneIdx = clamp(idx, 0, state.scenes.length - 1);
  if (seekToMid) {
    const st = getSceneStartTime(state.activeSceneIdx);
    const dur = state.scenes[state.activeSceneIdx].duration || 5;
    seekToTime(st + dur * 0.45);
  }
  renderSceneEditorList();
}

function renderSceneEditorList() {
  if (!dom.sceneList) return;
  dom.sceneList.innerHTML = '';
  const allRoomOpts = `<option value="all">Phòng: Toàn tầng</option>` +
    Object.entries(ROOM_CATALOG).map(([k, v]) => `<option value="${k}">Phòng: ${v.label}</option>`).join('');

  state.scenes.forEach((sc, idx) => {
    const item = document.createElement('div');
    item.className = `scene-item ${idx === state.activeSceneIdx ? 'active-scene' : ''}`;
    const layoutOpts = Object.entries(LAYOUT_LABELS).map(([k, v]) => `<option value="${k}" ${sc.layout === k ? 'selected' : ''}>${v}</option>`).join('');
    const camOpts = Object.entries(CAMERA_MODES).map(([k, v]) => `<option value="${k}" ${sc.camera === k ? 'selected' : ''}>${v}</option>`).join('');
    const transOpts = Object.entries(TRANSITION_MODES).map(([k, v]) => `<option value="${k}" ${sc.transition === k ? 'selected' : ''}>${v}</option>`).join('');
    const sfxOpts = Object.entries(SFX_TYPES).map(([k, v]) => `<option value="${k}" ${sc.sfx === k ? 'selected' : ''}>${v}</option>`).join('');

    item.innerHTML = `
      <div class="scene-item-head">
        <strong style="font-size:12.5px; color:#fde047;">Cảnh #${idx + 1} • Tầng ${sc.floor} • ${sc.duration}s</strong>
        <div class="scene-item-actions">
          <button class="btn btn-xs btn-ghost sc-preview-btn" type="button">👁️ Xem</button>
          <button class="btn btn-xs btn-accent sc-play1-btn" type="button">▶ Chạy cảnh</button>
          ${state.scenes.length > 1 ? '<button class="btn btn-xs btn-danger-ghost sc-del-btn" type="button">✕</button>' : ''}
        </div>
      </div>
      <div class="scene-item-grid-3">
        <select class="sc-layout">${layoutOpts}</select>
        <select class="sc-camera">${camOpts}</select>
        <input type="number" class="sc-dur" step="0.1" min="2.0" max="15" value="${sc.duration}" title="Thời lượng (giây)" />
      </div>
      <div class="scene-item-grid">
        <select class="sc-floor">
          <option value="1" ${sc.floor === 1 ? 'selected' : ''}>Hiển thị: Tầng 1</option>
          <option value="2" ${sc.floor === 2 ? 'selected' : ''}>Hiển thị: Tầng 2</option>
          <option value="3" ${sc.floor === 3 ? 'selected' : ''}>Hiển thị: Tầng 3</option>
        </select>
        <select class="sc-room">${allRoomOpts}</select>
      </div>
      <div class="scene-item-grid">
        <select class="sc-trans">${transOpts}</select>
        <select class="sc-sfx">${sfxOpts}</select>
      </div>
      <div class="scene-item-grid">
        <input type="text" class="sc-title" value="${sc.title.replace(/"/g, '&quot;')}" placeholder="Tiêu đề lớn" />
        <input type="text" class="sc-sub" value="${sc.subtitle.replace(/"/g, '&quot;')}" placeholder="Dòng phụ" />
      </div>
      <details class="scene-details">
        <summary>Thêm: Thẻ nổi bật, Dấu đỏ, 3 Thông số &amp; Lời thoại</summary>
        <div class="scene-item-grid" style="margin-bottom:6px;">
          <input type="text" class="sc-hl" value="${sc.highlight.replace(/"/g, '&quot;')}" placeholder="Thẻ vàng/đỏ nổi bật" />
          <input type="text" class="sc-stamp" value="${sc.stamp.replace(/"/g, '&quot;')}" placeholder="Dấu đỏ" />
        </div>
        <input type="text" class="sc-specs" value="${(sc.specs || []).join(' | ').replace(/"/g, '&quot;')}" placeholder="3 thông số cách nhau bởi dấu |" style="margin-bottom:6px;" />
        <textarea class="sc-voice" rows="2" placeholder="Lời thoại...">${sc.voice}</textarea>
      </details>
    `;

    const rSel = item.querySelector('.sc-room');
    if (rSel) rSel.value = sc.targetRoom || 'all';

    item.querySelector('.sc-preview-btn').onclick = () => selectSceneForEdit(idx, true);
    item.querySelector('.sc-play1-btn').onclick = () => startPlayback(idx);
    const delBtn = item.querySelector('.sc-del-btn');
    if (delBtn) delBtn.onclick = () => {
      state.scenes.splice(idx, 1);
      recalcTimeline();
      selectSceneForEdit(Math.max(0, idx - 1), true);
    };

    const bindVal = (sel, fn) => {
      const el = item.querySelector(sel);
      if (el) el.addEventListener('change', e => { fn(e.target.value); recalcTimeline(); renderFrameAtTime(state.currentTime); });
    };
    bindVal('.sc-layout', v => { sc.layout = v; if (idx === 0) updateHookButtonsUI(); });
    bindVal('.sc-camera', v => { sc.camera = v; });
    bindVal('.sc-floor', v => { sc.floor = clamp(parseInt(v, 10) || 1, 1, 3); syncFloorCountFromScenes(); });
    bindVal('.sc-room', v => { sc.targetRoom = v; });
    bindVal('.sc-trans', v => { sc.transition = v; });
    bindVal('.sc-sfx', v => { sc.sfx = v; });
    bindVal('.sc-dur', v => { sc.duration = clamp(parseFloat(v) || 5.0, 2.0, 15.0); });
    bindVal('.sc-title', v => { sc.title = v; });
    bindVal('.sc-sub', v => { sc.subtitle = v; });
    bindVal('.sc-hl', v => { sc.highlight = v; });
    bindVal('.sc-stamp', v => { sc.stamp = v; });
    bindVal('.sc-specs', v => { sc.specs = v.split('|').map(x => x.trim()).filter(Boolean).slice(0, 3); });
    bindVal('.sc-voice', v => { sc.voice = v; });

    dom.sceneList.appendChild(item);
  });
}

/* ==========================================================================
   PLAYBACK LOOP
   ========================================================================== */
function seekToTime(t) {
  state.currentTime = clamp(t, 0, state.totalDuration);
  const info = getSceneAtTime(state.currentTime);
  if (info) {
    state.activeSceneIdx = info.idx;
    if (dom.scrubSceneLabel) dom.scrubSceneLabel.textContent = `Cảnh ${info.idx + 1}/${state.scenes.length} • ${CAMERA_MODES[info.scene.camera] || ''}`;
  }
  if (dom.scrubClockLabel) dom.scrubClockLabel.textContent = `${state.currentTime.toFixed(1)}s / ${state.totalDuration.toFixed(1)}s`;
  if (dom.overlayBadge) dom.overlayBadge.textContent = `${fmtClock(state.currentTime)} / ${fmtClock(state.totalDuration)}`;
  if (dom.scrub && !state.isScrubbing) dom.scrub.value = String(Math.round((state.currentTime / state.totalDuration) * 1000));
  renderFrameAtTime(state.currentTime);
}

function stopPlayback() {
  state.isPlaying = false;
  state.singleSceneIdx = -1;
  if (state.audioSource) { try { state.audioSource.stop(); } catch (e) {} state.audioSource = null; }
  stopLiveBgm();
  if (dom.btnPlayPause) dom.btnPlayPause.textContent = '▶ Phát hết';
}

function startPlayback(singleIdx = -1) {
  stopPlayback();
  if (!state.scenes.length) return;
  state.singleSceneIdx = singleIdx;
  const startOffset = singleIdx >= 0 ? getSceneStartTime(singleIdx) : (state.currentTime >= state.totalDuration - 0.1 ? 0 : state.currentTime);
  state.playStartOffset = startOffset;
  state.playStartWall = performance.now();
  state.lastTransitionIdx = -1;
  state.isPlaying = true;
  if (dom.btnPlayPause) dom.btnPlayPause.textContent = '⏸ Tạm dừng';

  if (state.audioBuffer) {
    const ac = ensureAudioCtx();
    if (ac) {
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const src = ac.createBufferSource();
      src.buffer = state.audioBuffer;
      const spd = getSelectedSpeed();
      src.playbackRate.value = spd;
      src.connect(ac.destination);
      const audOffset = startOffset * spd;
      const maxAud = getEffectiveAudioSec();
      if (audOffset < maxAud) { src.start(0, audOffset, Math.max(0.1, maxAud - audOffset)); state.audioSource = src; }
    }
  }
  startLiveBgm(startOffset);
}

function animationLoop() {
  if (state.isPlaying && !state.isExporting) {
    const elapsed = (performance.now() - state.playStartWall) / 1000;
    const t = state.playStartOffset + elapsed;
    const limit = state.singleSceneIdx >= 0
      ? getSceneStartTime(state.singleSceneIdx) + (state.scenes[state.singleSceneIdx].duration || 5)
      : state.totalDuration;

    if (t >= limit) {
      seekToTime(state.singleSceneIdx >= 0 ? getSceneStartTime(state.singleSceneIdx) : 0);
      stopPlayback();
    } else {
      seekToTime(t);
      const info = getSceneAtTime(t);
      if (info && info.idx !== state.lastTransitionIdx) {
        state.lastTransitionIdx = info.idx;
        if (info.idx > 0) playLiveSfx('whoosh_deep');
        playLiveSfx(resolveSceneSfx(info.scene));
      }
    }
  }
  state.rafId = requestAnimationFrame(animationLoop);
}


/* ==========================================================================
   MASTER AI PROMPT v5.0, READINESS CHECKLIST & BOOT
   ========================================================================== */
function buildMasterAiPromptV5() {
  const fTxt = [];
  for (let f = 1; f <= state.floors; f++) {
    const rms = getRoomsForFloor(f).map(r => `${r.key} (${r.label})`).join(', ');
    fTxt.push(`Tầng ${f}: [${rms}]`);
  }
  return `Hãy viết kịch bản video Reels/TikTok giới thiệu thiết kế nhà (7–8 cảnh, tổng 36–44 giây, nhịp nhanh hút khách) trả về ĐÚNG 1 MẢNG JSON (không kèm text giải thích).

THÔNG TIN NGÔI NHÀ:
- Đất: ${state.landWidth}m × ${state.landDepth}m (${Math.round(state.landWidth * state.landDepth)}m²) | Số tầng: ${state.floors} | Mái: ${state.roofStyle}
- Các phòng có sẵn: ${fTxt.join(' ; ')}

QUY TẮC CAMERA RADAR THEO THOẠI & 4 KIỂU KẾT v10.0:
1. Cảnh 1 (100% mở trên nền ảnh nhà hoàn thiện): chọn 1 trong 4 hook: "hero_photo_hook", "budget_hook", "size_challenge_hook", "compare_split_hook".
2. Cảnh 2: "layout": "build_floor1", "floor": 1, "camera": "orbit_arc", "sfx": "build_thud".
3. Cảnh 3 & 4 (Tour từng phòng, nêu 1 giải pháp thông minh): "layout": "room_tour", "targetRoom" chọn đúng key phòng, luân phiên "camera": "low_hero", "top_down_zoom", "orbit_arc", "sfx": "room_pop".
4. Nếu nhà 2–3 tầng: thêm "layout": "build_upper_floor" ("floor": 2, rồi "floor": 3), "sfx": "build_thud".
5. Cảnh cao trào trước chốt (luân phiên 4 kiểu kết): "exploded_floors" (bóc tách 180°), "ending_assemble" (ráp tầng đóng mái), "ending_elevator" (flycam bay dọc T1->mái), hoặc "ending_cost_hero" (biểu đồ dự toán).
6. Cảnh cuối: "layout": "final_house_reveal", "floor": ${state.floors}, "camera": "zoom_in", "sfx": "cta_chime".

QUY TẮC CHỮ & THOẠI:
- "title" <= 6 từ in hoa, "subtitle" <= 10 từ, "highlight" <= 8 từ, "stamp" <= 4 từ, "specs" mảng đúng 3 thẻ ngắn.
- "voice": lời đọc tiếng Việt tự nhiên, viết số bằng chữ để dán thẳng vào ElevenLabs.

Yêu cầu thêm: [ĐIỀN NGÂN SÁCH / ĐIỂM NHẤN CỦA BẠN]`;
}

function updateReadinessChecklist() {
  if (!dom.readinessBox) return;
  const hasWc = typeof VideoEncoder !== 'undefined';
  const fps = getExportFps();
  dom.readinessBox.innerHTML = `
    <div class="r-ok">✅ Mô hình 3D ES-PBR v13.0 (Bo góc + AO/Bloom + Đuôi MP4 +0.7s): <b>${state.landWidth}×${state.landDepth}m • ${state.floors} Tầng</b> • ${state.declutterText ? 'Chữ gọn tự mờ ✓' : 'Chữ đầy đủ'}</div>
    <div class="${Object.keys(state.roomPhotos || {}).length ? 'r-ok' : 'r-warn'}">${Object.keys(state.roomPhotos || {}).length ? '✅' : '💡'} Ảnh nội thất AI từng phòng (chống che phòng &amp; chữ): <b>${Object.keys(state.roomPhotos || {}).length} phòng</b> ${state.bgmBuffer ? `• 🎶 Nhạc nền: <b>${state.bgmFileName}</b>` : '• Chưa nạp nhạc nền BGM'}</div>
    <div class="${(state.introHouseImg || state.finalHouseImg) ? 'r-ok' : 'r-warn'}">${(state.introHouseImg || state.finalHouseImg) ? '✅' : '💡'} Ảnh nhà / mảnh đất: ${state.introHouseImg ? `Mở đầu: <b>${state.introHouseName}</b>` : 'Chưa nạp Ảnh 1'} • ${state.finalHouseImg ? `Chốt cuối: <b>${state.finalHouseName}</b>` : (state.introHouseImg ? 'Chốt cuối: <i>tự dùng Ảnh 1</i>' : 'Chưa nạp Ảnh 2')}</div>
    <div class="${hasWc ? 'r-ok' : 'r-warn'}">${hasWc ? '✅' : '⚠️'} Bộ xuất MP4 1080×1920 @ ${fps} FPS: ${hasWc ? 'WebCodecs H.264 + mp4-muxer (Không WebM)' : 'Cần Chrome/Edge/Safari mới'}</div>
    <div class="r-ok">✅ Kịch bản: <b>${state.scenes.length} cảnh • ${state.totalDuration.toFixed(1)}s</b> • ${state.sfxEnabled ? `SFX Mượt (${Math.round(state.sfxVolume * 100)}%)` : 'Tắt SFX'}${state.audioBuffer ? ' + Giọng đọc' : ''}</div>
  `;
  const mp4Pill = document.getElementById('mp4EnginePill');
  if (mp4Pill) {
    mp4Pill.textContent = hasWc ? 'MP4 1080p ✓' : 'Cần Chrome/Safari';
    mp4Pill.className = `pill ${hasWc ? 'pill-ok' : 'pill-warn'}`;
  }
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Không đọc được ảnh')); };
    img.src = url;
  });
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}

function safeOn(id, ev, fn) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(ev, fn);
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('active', p.id === tabId));
}


function loadDefaultTatLogo() {
  const img = new Image();
  img.onload = () => {
    state.logoImg = img;
    renderFrameAtTime(state.currentTime);
  };
  img.src = DEFAULT_TAT_LOGO_PATH;
}


/* ==========================================================================
   v13.0 AUTOSAVE (LOCALSTORAGE) & ROOM INTERIOR AI PHOTO GRID UI
   ========================================================================== */
const AUTOSAVE_KEY = 'nha25d_studio_v13_project';
let _autosaveTimer = null;

function scheduleAutosave() {
  clearTimeout(_autosaveTimer);
  _autosaveTimer = setTimeout(() => {
    try {
      const payload = {
        theme: state.theme,
        landWidth: state.landWidth,
        landDepth: state.landDepth,
        floors: state.floors,
        roofStyle: state.roofStyle,
        archStyle: state.archStyle,
        wallCutScale: state.wallCutScale,
        cameraLeadSec: state.cameraLeadSec,
        declutterText: state.declutterText,
        showRoomPhotos: state.showRoomPhotos,
        parkingMode: state.parkingMode,
        seriesTag: state.seriesTag,
        ctaLabel: state.ctaLabel,
        nextTopic: state.nextTopic,
        floorLayouts: state.floorLayouts,
        aiSourceFlags: state.aiSourceFlags,
        scenes: state.scenes
      };
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(payload));
    } catch (e) {}
  }, 450);
}

function tryRestoreAutosave() {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.scenes) || !data.scenes.length) return false;
    if (data.theme && THEMES[data.theme]) state.theme = data.theme;
    if (data.landWidth) state.landWidth = clamp(Number(data.landWidth), 3.5, 25);
    if (data.landDepth) state.landDepth = clamp(Number(data.landDepth), 6, 35);
    if (data.floors) state.floors = clamp(parseInt(data.floors, 10), 1, 3);
    if (data.roofStyle) state.roofStyle = data.roofStyle;
    if (data.archStyle) state.archStyle = data.archStyle;
    if (data.wallCutScale) state.wallCutScale = clamp(Number(data.wallCutScale), 0.48, 0.98);
    if (data.cameraLeadSec !== undefined) state.cameraLeadSec = clamp(Number(data.cameraLeadSec), 0, 1.2);
    if (data.declutterText !== undefined) state.declutterText = !!data.declutterText;
    if (data.showRoomPhotos !== undefined) state.showRoomPhotos = !!data.showRoomPhotos;
    if (data.parkingMode) state.parkingMode = data.parkingMode;
    if (data.seriesTag) state.seriesTag = data.seriesTag;
    if (data.ctaLabel) state.ctaLabel = data.ctaLabel;
    if (data.nextTopic) state.nextTopic = data.nextTopic;
    if (data.floorLayouts) state.floorLayouts = data.floorLayouts;
    if (data.aiSourceFlags) state.aiSourceFlags = data.aiSourceFlags;
    state.scenes = data.scenes.map((s, i) => normalizeScene(s, i, data.scenes.length));

    // Sync form controls to restored values
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
    const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = !!v; };
    setVal('landWidthInput', state.landWidth);
    setVal('landDepthInput', state.landDepth);
    setVal('floorCountSelect', state.floors);
    setVal('roofStyleSelect', state.roofStyle);
    setVal('archStyleSelect', state.archStyle);
    setVal('seriesTagInput', state.seriesTag);
    setVal('ctaLabelInput', state.ctaLabel);
    setVal('nextTopicInput', state.nextTopic);
    setVal('wallHeightSlider', Math.round(state.wallCutScale * 100));
    setVal('cameraLeadSlider', Math.round(state.cameraLeadSec * 10));
    setChk('chkDeclutterText', state.declutterText);
    setChk('chkShowRoomPhotos', state.showRoomPhotos);
    setVal('parkingModeSelect', state.parkingMode);
    document.querySelectorAll('.theme-btn').forEach(b => b.classList.toggle('active', b.dataset.theme === state.theme));
    return true;
  } catch (e) {
    return false;
  }
}

function renderRoomPhotoGrid() {
  if (!dom.roomPhotoGrid) return;
  dom.roomPhotoGrid.innerHTML = '';
  const count = Object.keys(state.roomPhotos || {}).length;
  if (dom.roomPhotoCountBadge) dom.roomPhotoCountBadge.textContent = `${count} ảnh đã nạp`;

  ROOM_PHOTO_SLOTS.forEach(slot => {
    const entry = state.roomPhotos[slot.key];
    const card = document.createElement('div');
    card.className = `room-photo-slot ${entry ? 'has-photo' : ''}`;
    card.innerHTML = `
      <div class="rp-thumb-wrap">
        ${entry ? `<img src="${entry.thumbUrl}" alt="${slot.label}" class="rp-thumb" />` : `<span class="rp-placeholder">🖼️</span>`}
      </div>
      <div class="rp-meta">
        <div class="rp-title">${slot.label}</div>
        <div class="rp-actions">
          <label class="btn btn-xs ${entry ? 'btn-ghost' : 'btn-accent'}" style="cursor:pointer;">
            ${entry ? 'Đổi' : '+ Nạp'}
            <input type="file" accept="image/*" class="rp-file-input" style="display:none;" />
          </label>
          ${entry ? '<button class="btn btn-xs btn-danger-ghost rp-del-btn" type="button">✕</button>' : ''}
        </div>
      </div>
    `;

    const inp = card.querySelector('.rp-file-input');
    if (inp) {
      inp.addEventListener('change', async e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const img = await loadImageFile(f);
          const thumbUrl = URL.createObjectURL(f);
          if (state.roomPhotos[slot.key] && state.roomPhotos[slot.key].thumbUrl) {
            URL.revokeObjectURL(state.roomPhotos[slot.key].thumbUrl);
          }
          state.roomPhotos[slot.key] = { img, name: f.name, thumbUrl };
          renderRoomPhotoGrid();
          updateReadinessChecklist();
          renderFrameAtTime(state.currentTime);
          showToast(`Đã nạp ảnh nội thất "${slot.label}"!`);
        } catch (err) {
          showToast(`Không đọc được ảnh: ${err.message}`);
        }
        e.target.value = '';
      });
    }

    const delBtn = card.querySelector('.rp-del-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (state.roomPhotos[slot.key] && state.roomPhotos[slot.key].thumbUrl) {
          URL.revokeObjectURL(state.roomPhotos[slot.key].thumbUrl);
        }
        delete state.roomPhotos[slot.key];
        renderRoomPhotoGrid();
        updateReadinessChecklist();
        renderFrameAtTime(state.currentTime);
      });
    }

    dom.roomPhotoGrid.appendChild(card);
  });
}

function bootApp() {
  initDomRefs();
  initHouse3D();

  try {
    const savedKey = localStorage.getItem('nha25d_gemini_key');
    const keyEl = document.getElementById('geminiKeyInput');
    if (savedKey && keyEl) keyEl.value = savedKey;
  } catch (e) {}

  const tabNav = document.getElementById('tabNav');
  if (tabNav) {
    tabNav.addEventListener('click', e => {
      const btn = e.target.closest('.tab-btn');
      if (btn && btn.dataset.tab) switchTab(btn.dataset.tab);
    });
  }

  document.querySelectorAll('.theme-btn').forEach(btn => btn.addEventListener('click', e => {
    document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    state.theme = e.currentTarget.dataset.theme;
    rebuildParametricHouse();
    renderFrameAtTime(state.currentTime);
  }));

  document.querySelectorAll('.hook-style-btn').forEach(btn => btn.addEventListener('click', e => applyHookStyleToScene1(e.currentTarget.dataset.hook)));
  document.querySelectorAll('.ending-style-btn').forEach(btn => btn.addEventListener('click', e => applyEndingStyleToVideo(e.currentTarget.dataset.ending)));
  document.querySelectorAll('.sfx-demo-btn').forEach(btn => btn.addEventListener('click', e => playLiveSfx(e.currentTarget.dataset.sfx)));

  // Wall height slider (48% .. 98%, default 76%)
  safeOn('wallHeightSlider', 'input', e => {
    const pct = clamp(parseInt(e.target.value, 10) || 76, 48, 98);
    state.wallCutScale = pct / 100;
    const lbl = document.getElementById('wallHeightLabel');
    const tag = pct < 62 ? 'Thấp' : (pct > 86 ? 'Cao' : 'Vừa đẹp');
    if (lbl) lbl.textContent = `${pct}% (${tag})`;
    updateReadinessChecklist();
    renderFrameAtTime(state.currentTime);
  });

  // v11.0 Camera Lead-Time slider (0.0s .. 1.2s, default 0.6s)
  safeOn('cameraLeadSlider', 'input', e => {
    const tenths = clamp(parseInt(e.target.value, 10) || 0, 0, 12);
    state.cameraLeadSec = tenths / 10;
    const lbl = document.getElementById('cameraLeadLabel');
    if (lbl) lbl.textContent = `${state.cameraLeadSec.toFixed(1)}s ${tenths === 6 ? '(Chuẩn dẫn hình)' : (tenths === 0 ? '(Cùng lúc)' : '(Đi trước thoại)')}`;
    renderFrameAtTime(state.currentTime);
  });

  // v11.0 Channel Logo (TAT Build & Design) wiring
  loadDefaultTatLogo();
  safeOn('chkLogoEnabled', 'change', e => { state.logoEnabled = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkLogoKeyBlack', 'change', e => { state.logoKeyBlack = e.target.checked; });
  safeOn('logoPosSelect', 'change', e => { state.logoPos = e.target.value; renderFrameAtTime(state.currentTime); });
  safeOn('logoOpacitySlider', 'input', e => {
    const pct = clamp(parseInt(e.target.value, 10) || 38, 12, 85);
    state.logoOpacity = pct / 100;
    const lbl = document.getElementById('logoOpacityLabel');
    if (lbl) lbl.textContent = `${pct}%`;
    renderFrameAtTime(state.currentTime);
  });
  safeOn('logoSizeSlider', 'input', e => {
    const sz = clamp(parseInt(e.target.value, 10) || 155, 90, 280);
    state.logoSize = sz;
    const lbl = document.getElementById('logoSizeLabel');
    if (lbl) lbl.textContent = `${sz}px`;
    renderFrameAtTime(state.currentTime);
  });
  safeOn('btnResetTatLogo', 'click', () => {
    loadDefaultTatLogo();
    showToast('Đã khôi phục logo TAT Build & Design!');
  });
  safeOn('logoFileInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const rawImg = await loadImageFile(f);
      state.logoImg = state.logoKeyBlack ? keyOutBlackBackground(rawImg) : rawImg;
      state.logoEnabled = true;
      const chk = document.getElementById('chkLogoEnabled');
      if (chk) chk.checked = true;
      renderFrameAtTime(state.currentTime);
      showToast('Đã nạp logo kênh mới!');
    } catch (err) {
      showToast('Không đọc được ảnh logo!');
    }
    e.target.value = '';
  });

  // 3-Floor Independent Blueprint Upload & AI Read
  [1, 2, 3].forEach(f => {
    safeOn(`bpFile${f}`, 'change', async e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      state.blueprintFiles[f] = file;
      try { state.blueprintImgs[f] = await loadImageFile(file); } catch (err) {}
      const st = document.getElementById(`bpStatus${f}`);
      if (st) st.textContent = `📐 ${file.name.slice(0, 18)}...`;
      showToast(`Đã chọn bản vẽ Tầng ${f} — bấm "🤖 Đọc T${f}"!`);
      renderFrameAtTime(state.currentTime);
      e.target.value = '';
    });
  });
  document.querySelectorAll('.bp-read-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const f = parseInt(e.currentTarget.dataset.floor, 10) || 1;
      analyzeBlueprintForFloor(f);
    });
  });
  document.querySelectorAll('.bp-flip-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const f = parseInt(e.currentTarget.dataset.floor, 10) || 1;
      const cur = getRoomsForFloor(f);
      if (!cur || !cur.length) return;
      state.floorLayouts[f] = cur.map(rm => ({
        ...rm,
        x: clamp(Math.round((1 - (Number(rm.x) || 0) - (Number(rm.w) || 0.3)) * 1000) / 1000, 0, 0.94),
        z: clamp(Math.round((1 - (Number(rm.z) || 0) - (Number(rm.d) || 0.3)) * 1000) / 1000, 0, 0.94)
      }));
      rebuildParametricHouse();
      renderFrameAtTime(state.currentTime);
      showToast(`Đã xoay đảo ngược hướng 180° cho Tầng ${f}!`);
    });
  });

  // Hook Short Video (3-4s MP4/WebM) — auto-falls back to static Photo 1 if empty!
  safeOn('introHookVideoInput', 'change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (state.introVideoUrl) { try { URL.revokeObjectURL(state.introVideoUrl); } catch (err) {} }
    const url = URL.createObjectURL(f);
    const v = document.createElement('video');
    v.src = url;
    v.muted = true;
    v.playsInline = true;
    v.loop = true;
    v.preload = 'auto';
    v.onloadeddata = () => {
      state.introVideoEl = v;
      state.introVideoName = f.name;
      state.introVideoUrl = url;
      const clr = document.getElementById('btnClearIntroVideo');
      if (clr) clr.classList.remove('hidden');
      if (dom.introVideoStatus) dom.introVideoStatus.innerHTML = `✅ Video Hook: <b>${f.name}</b> (${(v.duration || 0).toFixed(1)}s) — ưu tiên chạy ở 3s đầu!`;
      updateReadinessChecklist();
      renderFrameAtTime(state.currentTime);
      showToast(`Đã nạp Video Hook "${f.name}"!`);
    };
    v.onerror = () => { showToast('Không đọc được file video Hook!'); };
    e.target.value = '';
  });
  safeOn('btnClearIntroVideo', 'click', () => {
    if (state.introVideoUrl) { try { URL.revokeObjectURL(state.introVideoUrl); } catch (err) {} }
    state.introVideoEl = null; state.introVideoName = ''; state.introVideoUrl = '';
    const clr = document.getElementById('btnClearIntroVideo');
    if (clr) clr.classList.add('hidden');
    if (dom.introVideoStatus) dom.introVideoStatus.textContent = 'Để trống → web tự dùng Ảnh tĩnh 1 (Mở đầu).';
    updateReadinessChecklist();
    renderFrameAtTime(state.currentTime);
  });

  // Photo 1: Intro / Hook Photo (House angle 1 or Empty Land photo)
  safeOn('introHousePhotoInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      state.introHouseImg = await loadImageFile(f);
      state.introHouseName = f.name;
      const clr = document.getElementById('btnClearIntroPhoto');
      if (clr) clr.classList.remove('hidden');
      if (dom.introPhotoStatus) dom.introPhotoStatus.innerHTML = `✅ Ảnh 1 (Mở đầu): <b>${f.name}</b>${state.finalHouseImg ? '' : ' (cảnh cuối tự dùng ảnh này)'}`;
      updateReadinessChecklist();
      renderFrameAtTime(state.currentTime);
      showToast(`Đã nạp Ảnh Mở Đầu "${f.name}"!`);
    } catch (err) { showToast(err.message); }
    e.target.value = '';
  });
  safeOn('btnClearIntroPhoto', 'click', () => {
    state.introHouseImg = null; state.introHouseName = '';
    const clr = document.getElementById('btnClearIntroPhoto');
    if (clr) clr.classList.add('hidden');
    if (dom.introPhotoStatus) dom.introPhotoStatus.textContent = 'Đã gỡ Ảnh 1 (Mở đầu).';
    updateReadinessChecklist();
    renderFrameAtTime(state.currentTime);
  });

  // Photo 2: Closing / Finale House Photo (Different angle — falls back to Photo 1 if empty!)
  safeOn('finalHousePhotoInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      state.finalHouseImg = await loadImageFile(f);
      state.finalHouseName = f.name;
      const clr = document.getElementById('btnClearFinalPhoto');
      if (clr) clr.classList.remove('hidden');
      if (dom.finalPhotoStatus) dom.finalPhotoStatus.innerHTML = `✅ Ảnh 2 (Chốt cuối): <b>${f.name}</b> — hiển thị góc nhìn riêng ở cảnh Hoàn Thiện cuối!`;
      updateReadinessChecklist();
      renderFrameAtTime(state.currentTime);
      showToast(`Đã nạp Ảnh Chốt Cuối "${f.name}"!`);
    } catch (err) { showToast(err.message); }
    e.target.value = '';
  });
  safeOn('btnClearFinalPhoto', 'click', () => {
    state.finalHouseImg = null; state.finalHouseName = '';
    const clr = document.getElementById('btnClearFinalPhoto');
    if (clr) clr.classList.add('hidden');
    if (dom.finalPhotoStatus) dom.finalPhotoStatus.textContent = 'Để trống → cảnh cuối sẽ tự động dùng Ảnh 1.';
    updateReadinessChecklist();
    renderFrameAtTime(state.currentTime);
  });

  // Custom Real Hook SFX MP3 upload
  safeOn('customHookSfxInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const ac = ensureAudioCtx();
      state.customHookSfxBuffer = await ac.decodeAudioData((await f.arrayBuffer()).slice(0));
      state.customHookSfxName = f.name;
      const clr = document.getElementById('btnClearHookSfx');
      if (clr) clr.classList.remove('hidden');
      if (dom.customSfxStatus) dom.customSfxStatus.innerHTML = `✅ Đang dùng file SFX thật: <b>${f.name}</b>!`;
      playLiveSfx('coin_rain');
      showToast(`Đã nạp SFX thật "${f.name}"!`);
    } catch (err) { showToast(`Lỗi đọc file SFX: ${err.message}`); }
    e.target.value = '';
  });
  safeOn('btnClearHookSfx', 'click', () => {
    state.customHookSfxBuffer = null; state.customHookSfxName = '';
    const clr = document.getElementById('btnClearHookSfx');
    if (clr) clr.classList.add('hidden');
    if (dom.customSfxStatus) dom.customSfxStatus.textContent = 'Đã quay lại bộ SFX mượt có vang phòng.';
  });

  const onParamChange = () => {
    const lw = document.getElementById('landWidthInput');
    const ld = document.getElementById('landDepthInput');
    const fl = document.getElementById('floorCountSelect');
    const rf = document.getElementById('roofStyleSelect');
    const as = document.getElementById('archStyleSelect');
    const dimChanged = (parseFloat(lw ? lw.value : state.landWidth) !== state.landWidth)
      || (parseFloat(ld ? ld.value : state.landDepth) !== state.landDepth);
    state.landWidth = clamp(parseFloat(lw ? lw.value : 8) || 8, 3.5, 25);
    state.landDepth = clamp(parseFloat(ld ? ld.value : 8) || 8, 6, 35);
    state.floors = clamp(parseInt(fl ? fl.value : 2, 10) || 2, 1, 3);
    state.roofStyle = rf ? rf.value : 'japanese';
    if (as && as.value !== state.archStyle) {
      state.archStyle = as.value;
      state.floorLayouts = { 1: [], 2: [], 3: [] };
      state.aiSourceFlags = { 1: false, 2: false, 3: false };
    }
    if (dimChanged) syncMetadataToDimensions();
    updateBuilderSummary();
    rebuildParametricHouse();
    updateReadinessChecklist();
    renderFrameAtTime(state.currentTime);
  };
  safeOn('landWidthInput', 'change', onParamChange);
  safeOn('landDepthInput', 'change', onParamChange);
  safeOn('floorCountSelect', 'change', onParamChange);
  safeOn('roofStyleSelect', 'change', onParamChange);
  safeOn('archStyleSelect', 'change', onParamChange);
  safeOn('btnAutoGenerateScenes', 'click', autoGenerateScenesFromCurrentHouse);

  safeOn('seriesTagInput', 'input', e => { state.seriesTag = e.target.value; renderFrameAtTime(state.currentTime); });
  safeOn('ctaLabelInput', 'input', e => { state.ctaLabel = e.target.value; renderFrameAtTime(state.currentTime); });
  safeOn('nextTopicInput', 'input', e => { state.nextTopic = e.target.value; renderFrameAtTime(state.currentTime); });

  safeOn('chkRadarSpotlight', 'change', e => { state.radarSpotlight = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkRoomLabels', 'change', e => { state.showRoomLabels = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkArchHud', 'change', e => { state.archHud = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkSafeZone', 'change', e => { state.safeZone = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkSfxEnabled', 'change', e => { state.sfxEnabled = e.target.checked; updateReadinessChecklist(); });
  safeOn('chkSunsetMode', 'change', e => { state.forceSunset = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkPostFxExport', 'change', e => { state.postFxOnExport = e.target.checked; updateReadinessChecklist(); });
  safeOn('chkTiltShift', 'change', e => { state.tiltShift = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('sfxVolumeRange', 'input', e => {
    const pct = parseInt(e.target.value, 10) || 0;
    state.sfxVolume = pct / 100;
    const lbl = document.getElementById('sfxVolLabel');
    if (lbl) lbl.textContent = `${pct}%`;
    updateReadinessChecklist();
  });

  safeOn('btnParseScript', 'click', applyScriptFromBox);
  safeOn('btnPlayPause', 'click', () => state.isPlaying ? stopPlayback() : startPlayback(-1));
  safeOn('btnReplayScene', 'click', () => startPlayback(state.activeSceneIdx));
  safeOn('btnStop', 'click', () => { stopPlayback(); seekToTime(0); });
  safeOn('btnTestSfx2', 'click', playAllDemoSfx);

  safeOn('btnAddScene', 'click', () => {
    const at = Math.max(1, state.scenes.length - 1);
    state.scenes.splice(at, 0, normalizeScene({
      layout: 'room_tour', floor: 1, targetRoom: 'living', camera: 'low_hero', transition: 'zoom_punch', sfx: 'room_pop',
      title: 'GÓC KHÔNG GIAN MỚI', subtitle: 'TỐI ƯU ÁNH SÁNG & CÔNG NĂNG', highlight: 'THIẾT KẾ HIỆN ĐẠI', duration: 5.0
    }, at, state.scenes.length + 1));
    recalcTimeline();
    selectSceneForEdit(at, true);
  });

  safeOn('btnCopyVoiceover', 'click', async () => {
    const txt = state.scenes.map(s => (s.voice || s.title || '').trim()).filter(Boolean).join('\n\n');
    const ok = await copyText(txt);
    showToast(ok ? 'Đã copy toàn bộ lời thoại dán vào ElevenLabs!' : 'Không tự copy được.');
  });

  safeOn('btnCopyPrompt', 'click', async () => {
    const ok = await copyText(buildMasterAiPromptV5());
    showToast(ok ? 'Đã copy Prompt AI Chuẩn v10.0!' : 'Không tự copy được.');
  });

  const scrub = document.getElementById('timelineScrub');
  if (scrub) {
    scrub.addEventListener('pointerdown', () => { state.isScrubbing = true; });
    scrub.addEventListener('pointerup', () => { state.isScrubbing = false; });
    scrub.addEventListener('input', e => {
      if (state.isPlaying) stopPlayback();
      seekToTime((Number(e.target.value) / 1000) * state.totalDuration);
    });
  }

  safeOn('btnRecordMic', 'click', toggleMicRecording);
  safeOn('audioFileInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (f) {
      try { await decodeAndAttachAudio(await f.arrayBuffer(), f.name, f); }
      catch (err) { setAudioStatus(`⚠️ Lỗi đọc file âm thanh: ${err.message}`, false); }
    }
    e.target.value = '';
  });
  safeOn('btnAiSyncAudio', 'click', syncScenesWithGeminiAudio);
  safeOn('btnApplyAudioTrim', 'click', () => {
    if (!state.audioBuffer) return showToast('Hãy nạp file giọng đọc trước!');
    const v = parseFloat((document.getElementById('audioTrimEndInput') || {}).value) || 0;
    state.audioManualTrimEnd = clamp(v, 0, state.audioBuffer.duration);
    autoSyncScenesByVoice(state.audioBuffer, getSelectedSpeed());
    renderSceneEditorList();
    setAudioStatus(`✂️ Đã cắt đuôi âm thanh tại ${(getEffectiveAudioSec() / getSelectedSpeed()).toFixed(1)}s và chia lại ${state.scenes.length} cảnh!`, true);
    showToast(`Đã cắt giọng còn ${(getEffectiveAudioSec() / getSelectedSpeed()).toFixed(1)}s!`);
  });
  safeOn('btnClearAudio', 'click', () => {
    stopPlayback();
    state.audioBuffer = null; state.audioFileRaw = null; state.audioEffectiveDur = 0; state.audioManualTrimEnd = 0; state.audioFileName = '';
    state.scenes.forEach(s => { s.duration = estimateSpeechDuration(s.voice || s.title); });
    recalcTimeline(); renderSceneEditorList();
    setAudioStatus('Đã gỡ giọng đọc — đang dùng nhịp tự tính theo thoại.', false);
  });
  safeOn('btnResyncSilence', 'click', () => {
    if (!state.audioBuffer) return showToast('Hãy nạp file giọng đọc trước!');
    autoSyncScenesByVoice(state.audioBuffer, getSelectedSpeed());
    renderSceneEditorList();
    showToast('Đã khớp thời lượng các cảnh theo giọng đọc!');
  });

  const chkClean = document.getElementById('chkCleanNoWatermark');
  const wmRow = document.getElementById('optionalWatermarkRow');
  if (chkClean && wmRow) chkClean.addEventListener('change', () => {
    wmRow.classList.toggle('hidden', chkClean.checked);
    renderFrameAtTime(state.currentTime);
  });

  safeOn('exportFps', 'change', updateReadinessChecklist);
  safeOn('btnExportVideo', 'click', exportMp41080p);

  // v13.0 Declutter Text & Interior AI Photos toggles
  safeOn('chkDeclutterText', 'change', e => {
    state.declutterText = e.target.checked;
    updateReadinessChecklist();
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });
  safeOn('parkingModeSelect', 'change', e => {
    state.parkingMode = e.target.value;
    scheduleAutosave();
    rebuildParametricHouse();
    renderFrameAtTime(state.currentTime);
  });
  safeOn('chkShowRoomPhotos', 'change', e => {
    state.showRoomPhotos = e.target.checked;
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });

  // v13.0 BGM (Background Music) wiring
  safeOn('bgmFileInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (f) {
      try { await decodeAndAttachBgm(await f.arrayBuffer(), f.name); }
      catch (err) { showToast(`Lỗi đọc nhạc nền: ${err.message}`); }
    }
    e.target.value = '';
  });
  safeOn('btnClearBgm', 'click', () => {
    stopLiveBgm();
    state.bgmBuffer = null;
    state.bgmFileName = '';
    if (dom.bgmStatusBox) dom.bgmStatusBox.textContent = 'Chưa nạp nhạc nền. Nạp 1 bản nhạc nhẹ (.mp3) sẽ giúp video bớt khô và giữ chân người xem tốt hơn!';
    updateReadinessChecklist();
    showToast('Đã gỡ nhạc nền BGM.');
  });
  safeOn('bgmVolumeRange', 'input', e => {
    const pct = clamp(parseInt(e.target.value, 10) || 0, 0, 45);
    state.bgmVolume = pct / 100;
    const lbl = document.getElementById('bgmVolLabel');
    if (lbl) lbl.textContent = `${pct}%`;
    if (state.bgmGainNode && state.audioCtx) {
      const targetVol = state.audioBuffer ? state.bgmVolume * 0.85 : state.bgmVolume * 1.35;
      state.bgmGainNode.gain.setTargetAtTime(clamp(targetVol, 0.001, 0.5), state.audioCtx.currentTime, 0.08);
    }
  });

  // v13.0 Reset Project button (clears localStorage autosave)
  safeOn('btnResetProject', 'click', () => {
    if (!confirm('Khôi phục dự án về mặc định (xóa bản lưu tạm hiện tại)?')) return;
    try { localStorage.removeItem(AUTOSAVE_KEY); } catch (e) {}
    location.reload();
  });

  // Render Room Interior AI Photo uploader grid
  renderRoomPhotoGrid();

  // Boot: restore autosaved project if available, else generate default house
  const restored = tryRestoreAutosave();
  updateBuilderSummary();
  rebuildParametricHouse();
  if (restored) {
    updateHookButtonsUI();
    updateEndingButtonsUI();
    recalcTimeline();
    renderSceneEditorList();
    selectSceneForEdit(0, true);
    showToast('Đã khôi phục dự án lưu tự động!');
  } else {
    autoGenerateScenesFromCurrentHouse();
  }

  const eng = document.getElementById('engineStatus');
  if (eng) {
    eng.className = 'pill pill-ok';
    eng.textContent = state.threeReady ? 'v13.0 3D-PRO ✓' : '2D Fallback';
  }
  state.rafId = requestAnimationFrame(animationLoop);
}

if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bootApp);
else bootApp();
