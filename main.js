/* NHÀ 3D AI STUDIO v14.0 — 3-STEP STUDIO CONTROLLER, LIVE SFX PARITY, AUTOSAVE & BOOT */
/* ==========================================================================
   BUILDER SUMMARY, AUTO METADATA SYNC, HOOK/ENDING SWITCHER & SCENE EDITOR
   ========================================================================== */
function syncMetadataToDimensions() {
  const dim = `${state.landWidth}×${state.landDepth}M`;
  state.seriesTag = `NHÀ ${dim} • ${getFloorLabel()} HIỆN ĐẠI`;
  state.ctaLabel = 'NHẬN MIỄN PHÍ BẢN VẼ & LIST THIẾT BỊ';
  if (!state.houseCode || /^N\d+$/.test(state.houseCode)) {
    state.houseCode = `N${Math.round(state.landWidth)}${Math.round(state.landDepth)}`;
  }
  if (!state.nextTopic || /^Comment\s+\S+ bên dưới/i.test(state.nextTopic) || /zalo/i.test(state.nextTopic)) {
    state.nextTopic = buildDefaultCtaText(state.houseCode);
  }
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal('seriesTagInput', state.seriesTag);
  setVal('ctaLabelInput', state.ctaLabel);
  setVal('houseCodeInput', state.houseCode);
  setVal('nextTopicInput', state.nextTopic);
}

function updateBuilderSummary() {
  const area = Math.round(state.landWidth * state.landDepth);
  const estFloorArea = Math.round(area * 0.92 * state.floors);
  const aiFloors = [1, 2, 3].filter(f => state.aiSourceFlags[f]).map(f => `T${f}`).join(',');
  if (dom.houseSpecPill) dom.houseSpecPill.textContent = `${state.landWidth}×${state.landDepth}m • ${state.floors} Tầng`;
  if (dom.landSummaryHint) {
    dom.landSummaryHint.innerHTML = `Đất <b>${area}m² (${state.landWidth}×${state.landDepth}m)</b> • <b>${state.floors} tầng</b> (~${estFloorArea}m² sàn)${aiFloors ? ` • 🤖 <b>Đã dựng bởi AI (${aiFloors})</b>` : ''}.`;
  }
  if (typeof renderAiBuildSummary === 'function') renderAiBuildSummary();
}

function updateHookButtonsUI() {
  const s0 = state.scenes[0];
  const active = s0 ? s0.layout : 'size_challenge_hook';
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
    if (endKey === 'ending_cost_hero' && state.costBreakdown && Array.isArray(state.costBreakdown.items)) {
      state.scenes[idx].specs = state.costBreakdown.items.slice(0, 3);
    }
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
  const hasParking = f1.some(r => r.key === 'parking');
  const hasBackyard = f1.some(r => r.key === 'backyard');
  const code = state.houseCode || `N${Math.round(lw)}${Math.round(ld)}`;

  const scenes = [
    {
      layout: 'size_challenge_hook',
      floor: 1, targetRoom: 'all', camera: 'top_to_iso', transition: 'morph_cross', sfx: 'whoosh_deep',
      effects: { airflow: false, sunbeams: false, plumbing: false },
      title: `NHÀ ${lw}×${ld}M • ${getFloorLabel()}`,
      subtitle: `${hasParking ? 'ĐẬU Ô TÔ 7 CHỖ • ' : ''}SÁNG THOÁNG TỪNG KHÔNG GIAN`,
      highlight: 'PHÂN TÍCH CÔNG NĂNG 3D CHI TIẾT',
      stamp: `MÃ ${code}`,
      specs: [`Đất ${lw}×${ld}m (${area}m²)`, `${fCount} Tầng Full`, hasParking ? 'Sân đậu xe 7 chỗ' : `${f1.length} Khu Tầng 1`],
      voice: `Đất ${lw} nhân ${ld} mét xây nhà ${fCount} tầng sao cho vừa tiện nghi vừa sáng thoáng từng góc? Cùng mổ xẻ ngay công năng 3D chi tiết!`,
      duration: 5.0
    },
    {
      layout: 'build_floor1', floor: 1, targetRoom: hasParking ? 'parking' : 'living',
      tourStops: f1.slice(0, 3).map(r => r.key),
      camera: 'walkthrough', transition: 'morph_cross', sfx: 'build_thud',
      effects: { airflow: false, sunbeams: true, plumbing: false },
      title: 'TẦNG 1: SÂN XE, KHÁCH & GIẾNG TRỜI',
      subtitle: f1Labels.toUpperCase(),
      highlight: 'LẤY SÁNG TỰ NHIÊN QUA GIẾNG TRỜI',
      stamp: 'TẦNG 1',
      specs: f1.slice(0, 3).map(r => r.label),
      voice: `Tầng 1 phía trước là ${f1.slice(0, 3).map(r => r.label.toLowerCase()).join(', ')} liên thông cầu thang và giếng trời lấy sáng tự nhiên.`,
      duration: 5.4
    },
    {
      layout: 'room_tour', floor: 1, targetRoom: 'kitchen',
      tourStops: hasBackyard ? ['kitchen', 'wc1', 'backyard'] : f1.slice(3, 6).map(r => r.key),
      camera: 'low_hero', transition: 'wipe_glow', sfx: 'room_pop',
      effects: { airflow: true, sunbeams: true, plumbing: false },
      title: 'BẾP ĂN & SÂN SAU ĐỐI LƯU GIÓ',
      subtitle: 'THÔNG GIÓ TỰ NHIÊN XUYÊN SUỐT TẦNG TRỆT',
      highlight: 'SÁNG THOÁNG • KHÔNG ÁM MÙI BẾP',
      stamp: 'THÔNG GIÓ',
      specs: ['Bếp & Bàn ăn thoáng', hasBackyard ? 'Sân sau lấy gió' : 'Đối lưu không khí', 'Giếng trời lấy sáng'],
      voice: `Phía sau là khu bếp ăn, nhà vệ sinh cuối nhà và ${hasBackyard ? 'sân sau' : 'khoảng thoáng'} tạo luồng gió đối lưu mát mẻ cùng ánh sáng giếng trời.`,
      duration: 5.2
    }
  ];

  for (let f = 2; f <= fCount; f++) {
    const flRooms = getRoomsForFloor(f);
    const hasLaundry = flRooms.some(r => r.key === 'laundry');
    const isFloor2 = f === 2;
    scenes.push({
      layout: 'build_upper_floor', floor: f, targetRoom: flRooms[0] ? flRooms[0].key : 'bedroom1',
      tourStops: flRooms.filter(r => r.key !== 'stairs').slice(0, 4).map(r => r.key),
      camera: isFloor2 ? 'orbit_arc' : 'top_down_zoom', transition: 'zoom_punch', sfx: 'build_thud',
      effects: { airflow: hasLaundry, sunbeams: false, plumbing: isFloor2 },
      title: isFloor2 ? `TẦNG ${f}: PHÒNG NGỦ & TRỤC WC THẲNG HÀNG` : `TẦNG ${f}: PHÒNG THỜ, NGỦ & SÂN PHƠI`,
      subtitle: flRooms.map(r => r.label).slice(0, 4).join(' • ').toUpperCase(),
      highlight: isFloor2 ? 'ĐỒNG TRỤC ĐƯỜNG ỐNG KỸ THUẬT WC' : 'THÔNG GIÓ SÂN PHƠI & RIÊNG TƯ',
      stamp: `TẦNG ${f}`,
      specs: flRooms.slice(0, 3).map(r => r.label),
      voice: isFloor2
        ? `Lên tầng ${f} bố trí ${flRooms.map(r => r.label).slice(0, 3).join(', ')}, đặc biệt trục WC xếp thẳng hàng đồng trục đường ống kỹ thuật từ tầng 1 lên trên.`
        : `Lên tầng ${f} gồm ${flRooms.map(r => r.label).slice(0, 4).join(', ')} đón nắng và thông gió tự nhiên cực thoáng.`,
      duration: 5.4
    });
  }

  const costItems = (state.costBreakdown && Array.isArray(state.costBreakdown.items) && state.costBreakdown.items.length >= 2)
    ? state.costBreakdown.items.slice(0, 3)
    : ['Phần thô: 1,1 Tỷ', 'Hoàn thiện: 650 Triệu', 'Nội thất: 350 Triệu'];

  scenes.push({
    layout: 'ending_cost_hero', floor: fCount, targetRoom: 'all', camera: 'orbit_180', transition: 'zoom_punch', sfx: 'stamp_slam',
    effects: { airflow: true, sunbeams: true, plumbing: true },
    title: 'DỰ TOÁN CHI PHÍ THAM KHẢO',
    subtitle: `${lw}×${ld}M • ${getFloorLabel()} • TỔNG ~${(state.costBreakdown && state.costBreakdown.total) || '2,1 TỶ'}`,
    highlight: 'TỐI ƯU CÔNG NĂNG & CHI PHÍ',
    stamp: (state.costBreakdown && state.costBreakdown.total) || '2,1 TỶ',
    specs: costItems,
    voice: `Tổng dự toán tham khảo khoảng ${(state.costBreakdown && state.costBreakdown.total) || '2,1 tỷ'}, chia rõ ${costItems.join(', ')}.`,
    duration: 5.2
  });

  scenes.push({
    layout: 'final_house_reveal', floor: fCount, targetRoom: 'all', camera: 'zoom_in', transition: 'morph_cross', sfx: 'cta_chime',
    effects: { airflow: false, sunbeams: false, plumbing: false },
    title: `MẪU NHÀ ${code} • ${lw}×${ld}M`,
    subtitle: `${getFloorLabel()} HIỆN ĐẠI • ĐẸP CHUẨN KIẾN TRÚC`,
    highlight: `NHẬN BẢN VẼ MIỄN PHÍ`,
    stamp: `MÃ ${code}`,
    specs: [`${lw}×${ld}m (${area}m²)`, `${fCount} Tầng Full`, `Mã nhà ${code}`],
    voice: `Comment ${code} bên dưới để nhận miễn phí bản vẽ kích thước chi tiết và list thiết bị hoàn thiện nhé!`,
    duration: 5.2
  });

  syncMetadataToDimensions();
  state.scenes = scenes.map((sc, i) => normalizeScene(sc, i, scenes.length));
  updateHookButtonsUI();
  updateEndingButtonsUI();
  recalcTimeline();
  renderSceneEditorList();
  renderAiBuildSummary();
  selectSceneForEdit(0, true);
  showToast(`Đã tạo kịch bản ${scenes.length} cảnh chuẩn 3D!`);
}

function normalizeScene(raw, idx, total) {
  let lKey = raw.layout;
  if (lKey === 'money_rain_hook') lKey = 'budget_hook';
  if (lKey === 'big_stat_hook') lKey = 'size_challenge_hook';
  if (lKey === 'empty_land_hook' || lKey === 'before_after_hook' || lKey === 'blueprint_2d_hook') lKey = 'hero_photo_hook';
  if (lKey === 'cost_breakdown') lKey = 'ending_cost_hero';
  if (lKey === 'roof_orbit_180') lKey = 'ending_assemble';

  const layout = LAYOUT_LABELS[lKey] ? lKey : (idx === 0 ? 'size_challenge_hook' : (idx === total - 1 ? 'final_house_reveal' : 'room_tour'));
  const camera = CAMERA_MODES[raw.camera] ? raw.camera : 'auto';
  const transition = TRANSITION_MODES[raw.transition] ? raw.transition : (idx === 0 ? 'morph_cross' : 'zoom_punch');
  const sfx = SFX_TYPES[raw.sfx] ? raw.sfx : 'auto';
  const floor = clamp(parseInt(raw.floor, 10) || 1, 1, 3);
  const targetRoom = (raw.targetRoom === 'all' || ROOM_CATALOG[raw.targetRoom]) ? raw.targetRoom : 'all';
  const tourStops = Array.isArray(raw.tourStops)
    ? raw.tourStops.filter(rk => ROOM_CATALOG[rk])
    : undefined;
  const rawFx = (raw && typeof raw.effects === 'object' && raw.effects) ? raw.effects : {};
  const effects = {
    airflow: !!rawFx.airflow,
    sunbeams: !!rawFx.sunbeams,
    plumbing: !!rawFx.plumbing
  };
  return {
    layout, floor, targetRoom, ...(tourStops && tourStops.length ? { tourStops } : {}), camera, transition, sfx, effects,
    title: String(raw.title || `CẢNH ${idx + 1}`).replace(/zalo\s*:?/gi, '').trim(),
    subtitle: String(raw.subtitle || '').replace(/zalo\s*:?/gi, '').trim(),
    highlight: String(raw.highlight || '').replace(/zalo\s*:?/gi, '').trim(),
    stamp: String(raw.stamp || '').trim(),
    specs: Array.isArray(raw.specs) ? raw.specs.slice(0, 3) : [`${state.landWidth}×${state.landDepth}m`, `${state.floors} Tầng`, 'Chuẩn kiến trúc'],
    voice: String(raw.voice || '').trim(),
    duration: clamp(Number(raw.duration) || estimateSpeechDuration(raw.voice || raw.title), 2.2, 18.0)
  };
}

function recalcTimeline() {
  let tot = 0;
  state.scenes.forEach(s => { tot += Math.max(0.4, Number(s.duration) || 5.0); });
  state.totalDuration = Math.max(1.5, tot);
  if (dom.sceneCountBadge) dom.sceneCountBadge.textContent = `${state.scenes.length} cảnh`;
  if (dom.durationWarnBadge) dom.durationWarnBadge.textContent = `${state.totalDuration.toFixed(1)}s`;
  syncJsonBoxFromState();
  updateReadinessChecklist();
  if (typeof renderAiBuildSummary === 'function') renderAiBuildSummary();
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
    if (Array.isArray(parsed)) {
      if (!parsed.length) throw new Error('Mảng JSON không được rỗng');
      state.scenes = parsed.map((raw, i) => normalizeScene(raw, i, parsed.length));
      syncFloorCountFromScenes();
      updateHookButtonsUI();
      updateEndingButtonsUI();
      if (state.audioBuffer) autoSyncScenesByVoice(state.audioBuffer, getSelectedSpeed());
      else recalcTimeline();
      renderSceneEditorList();
      selectSceneForEdit(0, true);
      showToast(`Đã nạp ${state.scenes.length} cảnh từ JSON!`);
    } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.scenes)) {
      applyAiVoice3DResult(parsed, state.voiceoverText || '');
      showToast(`Đã nạp trọn bộ cấu hình 3D (${state.scenes.length} cảnh) từ JSON!`);
    } else {
      throw new Error('JSON phải là mảng cảnh [...] hoặc object { house, floorLayouts, scenes }');
    }
  } catch (err) {
    showToast(`⚠️ Lỗi JSON: ${err.message}`);
  }
}

function getSceneStartTime(idx) {
  let acc = 0;
  for (let i = 0; i < idx && i < state.scenes.length; i++) acc += Math.max(0.4, Number(state.scenes[i].duration) || 5.0);
  return acc;
}

function selectSceneForEdit(idx, seekToMid = false) {
  if (!state.scenes.length) return;
  state.activeSceneIdx = clamp(idx, 0, state.scenes.length - 1);
  if (seekToMid) {
    const st = getSceneStartTime(state.activeSceneIdx);
    const dur = state.scenes[state.activeSceneIdx].duration || 5;
    seekToTime(st + dur * 0.48);
  }
  renderSceneEditorList();
}

function renderSceneEditorList() {
  if (!dom.sceneList) return;
  dom.sceneList.innerHTML = '';
  const allRoomOpts = `<option value="all">Phòng: Toàn tầng</option>` +
    Object.entries(ROOM_CATALOG).map(([k, v]) => `<option value="${k}">Phòng: ${v.label}</option>`).join('');

  state.scenes.forEach((sc, idx) => {
    const fx = sc.effects || { airflow: false, sunbeams: false, plumbing: false };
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
        <input type="number" class="sc-dur" step="0.1" min="2.0" max="18" value="${sc.duration}" title="Thời lượng (giây)" />
      </div>
      <div class="scene-item-grid" style="margin-bottom:6px;align-items:center;">
        <label class="field-lbl" style="margin:0;font-size:11.5px;">⏱ Giây bắt đầu (s) — chỉnh vi sai ±5s</label>
        <input type="number" class="sc-start" step="0.1" min="0" value="${getSceneStartTime(idx).toFixed(1)}" ${idx === 0 ? 'disabled' : ''} title="Giây bắt đầu của cảnh (kéo lệch tối đa ±5s, tổng thời lượng giữ nguyên)" />
      </div>
      <div class="scene-item-grid">
        <select class="sc-floor">
          <option value="1" ${sc.floor === 1 ? 'selected' : ''}>Hiển thị: Tầng 1</option>
          <option value="2" ${sc.floor === 2 ? 'selected' : ''}>Hiển thị: Tầng 2</option>
          <option value="3" ${sc.floor === 3 ? 'selected' : ''}>Hiển thị: Tầng 3</option>
        </select>
        <select class="sc-room">${allRoomOpts}</select>
      </div>
      <div class="scene-fx-row">
        <label class="toggle-chip"><input type="checkbox" class="sc-fx-air" ${fx.airflow ? 'checked' : ''} /><span>💨 Gió đối lưu</span></label>
        <label class="toggle-chip"><input type="checkbox" class="sc-fx-sun" ${fx.sunbeams ? 'checked' : ''} /><span>☀️ Tia nắng giếng trời</span></label>
        <label class="toggle-chip"><input type="checkbox" class="sc-fx-plumb" ${fx.plumbing ? 'checked' : ''} /><span>🔧 Trục ống WC</span></label>
      </div>
      <div class="scene-item-grid">
        <input type="text" class="sc-title" value="${sc.title.replace(/"/g, '&quot;')}" placeholder="Tiêu đề lớn" />
        <input type="text" class="sc-sub" value="${sc.subtitle.replace(/"/g, '&quot;')}" placeholder="Dòng phụ" />
      </div>
      <details class="scene-details">
        <summary>Chi tiết: Chuyển cảnh, SFX, Thông số &amp; Lời thoại</summary>
        <div class="scene-item-grid" style="margin-bottom:6px;">
          <select class="sc-trans">${transOpts}</select>
          <select class="sc-sfx">${sfxOpts}</select>
        </div>
        <div class="scene-item-grid" style="margin-bottom:6px;">
          <input type="text" class="sc-hl" value="${sc.highlight.replace(/"/g, '&quot;')}" placeholder="Thẻ nổi bật" />
          <input type="text" class="sc-stamp" value="${sc.stamp.replace(/"/g, '&quot;')}" placeholder="Nhãn dấu" />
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
    const bindChk = (sel, fn) => {
      const el = item.querySelector(sel);
      if (el) el.addEventListener('change', e => { fn(e.target.checked); recalcTimeline(); renderFrameAtTime(state.currentTime); });
    };
    bindVal('.sc-layout', v => { sc.layout = v; if (idx === 0) updateHookButtonsUI(); updateEndingButtonsUI(); });
    bindVal('.sc-camera', v => { sc.camera = v; });
    bindVal('.sc-floor', v => { sc.floor = clamp(parseInt(v, 10) || 1, 1, 3); syncFloorCountFromScenes(); });
    bindVal('.sc-room', v => { sc.targetRoom = v; });
    bindVal('.sc-trans', v => { sc.transition = v; });
    bindVal('.sc-sfx', v => { sc.sfx = v; });
    bindVal('.sc-dur', v => { sc.duration = clamp(parseFloat(v) || 5.0, 2.0, 18.0); });
    const startEl = item.querySelector('.sc-start');
    if (startEl && idx > 0) {
      startEl.addEventListener('change', e => {
        const prev = state.scenes[idx - 1];
        const cur0 = getSceneStartTime(idx);
        let want = clamp(parseFloat(e.target.value) || cur0, cur0 - 5, cur0 + 5);
        let delta = want - cur0;
        // giữ tổng thời lượng: dịch ranh giới giữa cảnh trước và cảnh này
        delta = clamp(delta, 1.5 - prev.duration, sc.duration - 1.5);
        prev.duration = Math.round((prev.duration + delta) * 100) / 100;
        sc.duration = Math.round((sc.duration - delta) * 100) / 100;
        recalcTimeline();
        renderSceneEditorList();
        renderFrameAtTime(state.currentTime);
      });
    }
    bindVal('.sc-title', v => { sc.title = v; });
    bindVal('.sc-sub', v => { sc.subtitle = v; });
    bindVal('.sc-hl', v => { sc.highlight = v; });
    bindVal('.sc-stamp', v => { sc.stamp = v; });
    bindVal('.sc-specs', v => { sc.specs = v.split('|').map(x => x.trim()).filter(Boolean).slice(0, 3); });
    bindVal('.sc-voice', v => { sc.voice = v; });

    bindChk('.sc-fx-air', v => { sc.effects = { ...(sc.effects || {}), airflow: v }; });
    bindChk('.sc-fx-sun', v => { sc.effects = { ...(sc.effects || {}), sunbeams: v }; });
    bindChk('.sc-fx-plumb', v => { sc.effects = { ...(sc.effects || {}), plumbing: v }; });

    dom.sceneList.appendChild(item);
  });
}

/* ==========================================================================
   PLAYBACK LOOP (WITH LIVE MID-SCENE ROOM-POP SFX PARITY!)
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
  return renderFrameAtTime(state.currentTime);
}

function stopPlayback() {
  state.isPlaying = false;
  state.singleSceneIdx = -1;
  state.lastActiveRoomKey = '';
  state.playStartCtx = null;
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
  state.lastActiveRoomKey = '';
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
      if (audOffset < maxAud) {
        src.start(0, audOffset, Math.max(0.1, maxAud - audOffset));
        state.audioSource = src;
        state.playStartCtx = ac.currentTime; // đồng hồ audio thực: camera/phụ đề/nhãn bám theo đây
      }
    }
  }
  startLiveBgm(startOffset);
}

function animationLoop() {
  if (state.isPlaying && !state.isExporting) {
    let elapsed = (performance.now() - state.playStartWall) / 1000;
    if (state.audioSource && state.audioCtx && state.playStartCtx !== null && state.playStartCtx !== undefined) {
      // Bám tuyệt đối audio.currentTime thực (trừ độ trễ đầu ra), không cộng dồn lệch giữa các cảnh
      const lat = (state.audioCtx.outputLatency || state.audioCtx.baseLatency || 0);
      elapsed = Math.max(0, state.audioCtx.currentTime - state.playStartCtx - lat);
    }
    const t = state.playStartOffset + elapsed;
    const limit = state.singleSceneIdx >= 0
      ? getSceneStartTime(state.singleSceneIdx) + (state.scenes[state.singleSceneIdx].duration || 5)
      : state.totalDuration;

    if (t >= limit) {
      seekToTime(state.singleSceneIdx >= 0 ? getSceneStartTime(state.singleSceneIdx) : 0);
      stopPlayback();
    } else {
      const hudData = seekToTime(t);
      const info = getSceneAtTime(t);
      if (info && info.idx !== state.lastTransitionIdx) {
        state.lastTransitionIdx = info.idx;
        state.lastActiveRoomKey = '';
        if (info.idx > 0) playLiveSfx('whoosh_deep', 0.90);
        playLiveSfx(resolveSceneSfx(info.scene), 1.0);
      } else if (info && hudData && hudData.focusRoomMeta && hudData.radarAlpha > 0.18) {
        const rmKey = `${info.idx}_${hudData.focusRoomMeta.key}_${hudData.focusRoomMeta.rIdx}`;
        if (rmKey !== state.lastActiveRoomKey) {
          state.lastActiveRoomKey = rmKey;
          playLiveSfx('room_pop', 0.85);
        }
      }
    }
  }
  state.rafId = requestAnimationFrame(animationLoop);
}

/* ==========================================================================
   MANUAL FALLBACK PROMPT, READINESS CHECKLIST & AUTOSAVE
   ========================================================================== */
function buildMasterAiPromptV5() {
  const fTxt = [];
  for (let f = 1; f <= state.floors; f++) {
    const rms = getRoomsForFloor(f).map(r => `${r.key} (${r.label})`).join(', ');
    fTxt.push(`Tầng ${f}: [${rms}]`);
  }
  return `Hãy viết kịch bản video 9:16 giới thiệu nhà 3D (6–8 cảnh) trả về ĐÚNG 1 MẢNG JSON:
- Đất: ${state.landWidth}m × ${state.landDepth}m | Số tầng: ${state.floors} | Mã nhà: ${state.houseCode}
- Các phòng: ${fTxt.join(' ; ')}
- Mỗi cảnh gồm: layout, floor, targetRoom, tourStops, camera, transition, sfx, effects: { airflow, sunbeams, plumbing }, title, subtitle, highlight, stamp, specs (3 mục), voice, duration.
- CTA cuối theo mẫu: "Comment ${state.houseCode} bên dưới — Nhận miễn phí Bản vẽ kích thước & List thiết bị hoàn thiện" (không dùng ZALO).`;
}

function updateReadinessChecklist() {
  if (!dom.readinessBox) return;
  const hasWc = typeof VideoEncoder !== 'undefined';
  const fps = getExportFps();
  const sfxPct = Math.round((Number(state.sfxVolume) || 0) * 100);
  dom.readinessBox.innerHTML = `
    <div class="r-ok">✅ Đồ họa 3D Studio v14.0 (ACESFilmic + RoomEnvironment + Procedural PBR + Đế Plinth): <b>${state.landWidth}×${state.landDepth}m • ${state.floors} Tầng</b></div>
    <div class="r-ok">✅ Vùng an toàn TikTok 9:16: <b>Chừa 26% đáy</b> • Mã nhà CTA: <b>${state.houseCode}</b> • Chữ sáng rõ 0.2s</div>
    <div class="${state.audioBuffer ? 'r-ok' : 'r-warn'}">${state.audioBuffer ? '✅' : '💡'} Âm thanh: ${state.audioBuffer ? `<b>Giọng thoại (${state.audioFileName}) ✓</b>` : 'Chưa nạp giọng đọc (.mp3 / .wav)'} • ${state.sfxEnabled ? `<b>SFX tự động (${sfxPct}%) ✓</b>` : 'SFX đang tắt'}${state.bgmBuffer ? ` • 🎶 BGM: <b>${state.bgmFileName}</b>` : ''}</div>
    <div class="${hasWc ? 'r-ok' : 'r-warn'}">${hasWc ? '✅' : '⚠️'} Bộ xuất MP4 1080×1920 @ ${fps} FPS: ${hasWc ? 'WebCodecs H.264 + AAC + mp4-muxer (Sẵn sàng)' : 'Cần Chrome / Edge / Safari 16.4+'}</div>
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
   AUTOSAVE (LOCALSTORAGE) & ROOM INTERIOR PHOTO GRID UI
   ========================================================================== */
const AUTOSAVE_KEY = 'nha3d_studio_v14_project';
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
        houseCode: state.houseCode,
        voiceoverText: state.voiceoverText,
        geminiModel: state.geminiModel,
        wallCutScale: state.wallCutScale,
        cameraLeadSec: state.cameraLeadSec,
        declutterText: state.declutterText,
        showRoomPhotos: state.showRoomPhotos,
        featuredPhotoKeys: state.featuredPhotoKeys,
        parkingMode: state.parkingMode,
        sfxEnabled: state.sfxEnabled,
        sfxVolume: state.sfxVolume,
        archEffects: state.archEffects,
        costBreakdown: state.costBreakdown,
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
    if (data.houseCode) state.houseCode = String(data.houseCode).trim();
    if (typeof data.voiceoverText === 'string') state.voiceoverText = data.voiceoverText;
    if (data.geminiModel && (!GEMINI_MODEL_FALLBACKS || GEMINI_MODEL_FALLBACKS.includes(data.geminiModel))) {
      state.geminiModel = data.geminiModel;
    }
    if (data.wallCutScale) state.wallCutScale = clamp(Number(data.wallCutScale), 0.48, 0.98);
    if (data.cameraLeadSec !== undefined) state.cameraLeadSec = clamp(Number(data.cameraLeadSec), 0, 2.0);
    if (data.declutterText !== undefined) state.declutterText = !!data.declutterText;
    if (data.showRoomPhotos !== undefined) state.showRoomPhotos = !!data.showRoomPhotos;
    if (Array.isArray(data.featuredPhotoKeys)) state.featuredPhotoKeys = data.featuredPhotoKeys.slice(0, MAX_FEATURED_ROOM_PHOTOS);
    if (data.parkingMode) state.parkingMode = data.parkingMode;
    if (data.sfxEnabled !== undefined) state.sfxEnabled = !!data.sfxEnabled;
    if (data.sfxVolume !== undefined) state.sfxVolume = clamp(Number(data.sfxVolume), 0, 0.5);
    if (data.archEffects && typeof data.archEffects === 'object') {
      state.archEffects = { ...state.archEffects, ...data.archEffects };
    }
    if (data.costBreakdown && typeof data.costBreakdown === 'object') {
      state.costBreakdown = data.costBreakdown;
    }
    if (data.seriesTag) state.seriesTag = String(data.seriesTag).replace(/zalo\s*:?/gi, '').trim();
    if (data.ctaLabel) state.ctaLabel = String(data.ctaLabel).replace(/zalo\s*:?/gi, '').trim();
    if (data.nextTopic) state.nextTopic = String(data.nextTopic).replace(/zalo\s*:?/gi, '').trim();
    if (data.floorLayouts) state.floorLayouts = data.floorLayouts;
    if (data.aiSourceFlags) state.aiSourceFlags = data.aiSourceFlags;
    state.scenes = data.scenes.map((s, i) => normalizeScene(s, i, data.scenes.length));

    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
    const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = !!v; };
    setVal('landWidthInput', state.landWidth);
    setVal('landDepthInput', state.landDepth);
    setVal('floorCountSelect', state.floors);
    setVal('roofStyleSelect', state.roofStyle);
    setVal('archStyleSelect', state.archStyle);
    setVal('houseCodeInput', state.houseCode);
    setVal('voiceoverScriptInput', state.voiceoverText);
    setVal('geminiModelSelect', state.geminiModel);
    setVal('seriesTagInput', state.seriesTag);
    setVal('ctaLabelInput', state.ctaLabel);
    setVal('nextTopicInput', state.nextTopic);
    setVal('wallHeightSlider', Math.round(state.wallCutScale * 100));
    setVal('cameraLeadSlider', Math.round(state.cameraLeadSec * 10));
    setChk('chkDeclutterText', state.declutterText);
    setChk('chkShowRoomPhotos', state.showRoomPhotos);
    setChk('chkSfxEnabled', state.sfxEnabled);
    setChk('chkSfxEnabled2', state.sfxEnabled);
    setVal('sfxVolumeRange', Math.round(state.sfxVolume * 100));
    const sfxLbl = document.getElementById('sfxVolLabel');
    if (sfxLbl) sfxLbl.textContent = `${Math.round(state.sfxVolume * 100)}%`;
    setChk('chkArchFxAuto', state.archEffects.auto);
    setChk('chkArchFxAirflow', state.archEffects.airflow);
    setChk('chkArchFxSunbeams', state.archEffects.sunbeams);
    setChk('chkArchFxPlumbing', state.archEffects.plumbing);
    setVal('parkingModeSelect', state.parkingMode);
    document.querySelectorAll('.theme-btn').forEach(b => b.classList.toggle('active', b.dataset.theme === state.theme));
    return true;
  } catch (e) {
    return false;
  }
}

/* ==========================================================================
   AUTO-ASSIGNED DEFAULT INTERIOR PHOTOS & 1-TAP OVERRIDE (MAX 3–4 FEATURED)
   ========================================================================== */
function loadDefaultRoomPhoto(roomKey) {
  if (typeof DEFAULT_ROOM_PHOTO_PATHS === 'undefined' || !DEFAULT_ROOM_PHOTO_PATHS[roomKey]) return Promise.resolve(null);
  const path = DEFAULT_ROOM_PHOTO_PATHS[roomKey];
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      if (!state.roomPhotos[roomKey] || !state.roomPhotos[roomKey].isCustom) {
        state.roomPhotos[roomKey] = {
          img,
          name: path.split('/').pop(),
          thumbUrl: path,
          isDefault: true,
          isCustom: false
        };
      }
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = path;
  });
}

async function initDefaultRoomPhotos() {
  if (typeof DEFAULT_ROOM_PHOTO_PATHS === 'undefined') return;
  const keys = Object.keys(DEFAULT_ROOM_PHOTO_PATHS);
  await Promise.all(keys.map(k => loadDefaultRoomPhoto(k)));
  syncFeaturedRoomPhotoKeys(true);
  renderRoomPhotoGrid();
  if (typeof renderAiBuildSummary === 'function') renderAiBuildSummary();
  renderFrameAtTime(state.currentTime);
}

// Picks up to MAX_FEATURED_ROOM_PHOTOS (4) standout rooms present in the house
// so callout photo cards highlight key areas cleanly without cluttering the frame!
function syncFeaturedRoomPhotoKeys(preserveManual = true) {
  const cap = typeof MAX_FEATURED_ROOM_PHOTOS !== 'undefined' ? MAX_FEATURED_ROOM_PHOTOS : 4;
  const presentKeys = [];
  for (let f = 1; f <= state.floors; f++) {
    getRoomsForFloor(f).forEach(r => {
      const k = r.key;
      if (k && !presentKeys.includes(k)) presentKeys.push(k);
    });
  }
  const hasPhotoFor = k => {
    if (state.roomPhotos && state.roomPhotos[k] && state.roomPhotos[k].img) return true;
    if (typeof DEFAULT_ROOM_PHOTO_PATHS !== 'undefined' && DEFAULT_ROOM_PHOTO_PATHS[k]) return true;
    if (k === 'wc2' && ((state.roomPhotos && state.roomPhotos.wc1) || (typeof DEFAULT_ROOM_PHOTO_PATHS !== 'undefined' && DEFAULT_ROOM_PHOTO_PATHS.wc1))) return true;
    return false;
  };

  let chosen = [];
  if (preserveManual && Array.isArray(state.featuredPhotoKeys) && state.featuredPhotoKeys.length) {
    chosen = state.featuredPhotoKeys.filter(k => presentKeys.includes(k) && hasPhotoFor(k)).slice(0, cap);
  }
  if (!chosen.length) {
    const prio = (typeof FEATURED_PHOTO_PRIORITY !== 'undefined' && Array.isArray(FEATURED_PHOTO_PRIORITY))
      ? FEATURED_PHOTO_PRIORITY
      : ['living', 'kitchen', 'bedroom1', 'master', 'bedroom2', 'bedroom3', 'terrace', 'common', 'wc1'];
    for (const pk of prio) {
      if (chosen.length >= cap) break;
      if (presentKeys.includes(pk) && hasPhotoFor(pk) && !chosen.includes(pk)) {
        chosen.push(pk);
      }
    }
  }
  state.featuredPhotoKeys = chosen;
  return chosen;
}

async function replaceRoomPhotoFromFile(roomKey, file, labelText = '') {
  if (!roomKey || !file) return;
  try {
    const img = await loadImageFile(file);
    const thumbUrl = URL.createObjectURL(file);
    if (state.roomPhotos[roomKey] && state.roomPhotos[roomKey].isCustom && state.roomPhotos[roomKey].thumbUrl) {
      URL.revokeObjectURL(state.roomPhotos[roomKey].thumbUrl);
    }
    state.roomPhotos[roomKey] = {
      img,
      name: file.name,
      thumbUrl,
      isDefault: false,
      isCustom: true,
      featured: true
    };
    // Ensure this room is featured (respecting the max 4 cap cleanly!)
    const cap = typeof MAX_FEATURED_ROOM_PHOTOS !== 'undefined' ? MAX_FEATURED_ROOM_PHOTOS : 4;
    if (!Array.isArray(state.featuredPhotoKeys)) state.featuredPhotoKeys = [];
    if (!state.featuredPhotoKeys.includes(roomKey)) {
      if (state.featuredPhotoKeys.length >= cap) {
        const idxDrop = state.featuredPhotoKeys.findIndex(k => !(state.roomPhotos[k] && state.roomPhotos[k].isCustom));
        if (idxDrop >= 0) state.featuredPhotoKeys.splice(idxDrop, 1);
        else state.featuredPhotoKeys.shift();
      }
      state.featuredPhotoKeys.push(roomKey);
    }
    renderRoomPhotoGrid();
    if (typeof renderAiBuildSummary === 'function') renderAiBuildSummary();
    updateReadinessChecklist();
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
    showToast(`Đã thay ảnh phối cảnh "${labelText || roomKey}"!`);
  } catch (err) {
    showToast(`Không đọc được ảnh: ${err.message}`);
  }
}

async function restoreDefaultRoomPhoto(roomKey, labelText = '') {
  if (!roomKey) return;
  if (state.roomPhotos[roomKey] && state.roomPhotos[roomKey].isCustom && state.roomPhotos[roomKey].thumbUrl) {
    URL.revokeObjectURL(state.roomPhotos[roomKey].thumbUrl);
  }
  delete state.roomPhotos[roomKey];
  if (typeof DEFAULT_ROOM_PHOTO_PATHS !== 'undefined' && DEFAULT_ROOM_PHOTO_PATHS[roomKey]) {
    await loadDefaultRoomPhoto(roomKey);
    showToast(`Đã khôi phục ảnh mặc định cho "${labelText || roomKey}".`);
  } else {
    state.featuredPhotoKeys = (state.featuredPhotoKeys || []).filter(k => k !== roomKey);
    showToast(`Đã gỡ ảnh của "${labelText || roomKey}".`);
  }
  renderRoomPhotoGrid();
  if (typeof renderAiBuildSummary === 'function') renderAiBuildSummary();
  updateReadinessChecklist();
  scheduleAutosave();
  renderFrameAtTime(state.currentTime);
}

function toggleFeaturedRoomPhoto(roomKey, labelText = '') {
  if (!roomKey) return;
  const cap = typeof MAX_FEATURED_ROOM_PHOTOS !== 'undefined' ? MAX_FEATURED_ROOM_PHOTOS : 4;
  if (!Array.isArray(state.featuredPhotoKeys)) state.featuredPhotoKeys = [];
  const idx = state.featuredPhotoKeys.indexOf(roomKey);
  if (idx >= 0) {
    state.featuredPhotoKeys.splice(idx, 1);
    if (state.roomPhotos[roomKey]) state.roomPhotos[roomKey].featured = false;
    showToast(`Đã tắt thẻ ảnh nổi bật cho "${labelText || roomKey}".`);
  } else {
    const hasPhoto = (state.roomPhotos && state.roomPhotos[roomKey] && state.roomPhotos[roomKey].img) ||
      (roomKey === 'wc2' && state.roomPhotos && state.roomPhotos.wc1 && state.roomPhotos.wc1.img);
    if (!hasPhoto) {
      showToast(`Phòng "${labelText || roomKey}" chưa có ảnh — bấm nút 📷 ngay bên cạnh để nạp trong 1 chạm!`);
      return;
    }
    if (state.featuredPhotoKeys.length >= cap) {
      state.featuredPhotoKeys.shift();
      showToast(`Tối đa ${cap} thẻ ảnh nổi bật để khung hình luôn gọn — đã thay bằng "${labelText || roomKey}"!`);
    } else {
      showToast(`Đã bật thẻ ảnh nổi bật cho "${labelText || roomKey}" (${state.featuredPhotoKeys.length + 1}/${cap}).`);
    }
    state.featuredPhotoKeys.push(roomKey);
    if (state.roomPhotos[roomKey]) state.roomPhotos[roomKey].featured = true;
  }
  if (typeof renderAiBuildSummary === 'function') renderAiBuildSummary();
  renderRoomPhotoGrid();
  scheduleAutosave();
  renderFrameAtTime(state.currentTime);
}

function renderRoomPhotoGrid() {
  if (!dom.roomPhotoGrid) return;
  dom.roomPhotoGrid.innerHTML = '';
  const count = Object.values(state.roomPhotos || {}).filter(e => e && e.img).length;
  const featCount = (state.featuredPhotoKeys || []).length;
  if (dom.roomPhotoCountBadge) dom.roomPhotoCountBadge.textContent = `${count} ảnh • Bật ${featCount}/${MAX_FEATURED_ROOM_PHOTOS}`;

  ROOM_PHOTO_SLOTS.forEach(slot => {
    const entry = state.roomPhotos[slot.key];
    const isFeatured = Array.isArray(state.featuredPhotoKeys) && state.featuredPhotoKeys.includes(slot.key);
    const card = document.createElement('div');
    card.className = `room-photo-slot ${entry ? 'has-photo' : ''} ${isFeatured ? 'is-featured' : ''}`;
    card.innerHTML = `
      <div class="rp-thumb-wrap">
        ${entry ? `<img src="${entry.thumbUrl}" alt="${slot.label}" class="rp-thumb" />` : `<span class="rp-placeholder">🖼️</span>`}
      </div>
      <div class="rp-meta">
        <div class="rp-title">${slot.label}${entry ? (entry.isCustom ? ' <small style="color:#F5C451;">(Riêng)</small>' : ' <small style="color:#94a3b8;">(Mặc định)</small>') : ''}</div>
        <div class="rp-actions">
          <label class="btn btn-xs ${entry ? 'btn-ghost' : 'btn-accent'}" style="cursor:pointer;">
            ${entry ? '📷 Thay' : '+ Nạp'}
            <input type="file" accept="image/*" class="rp-file-input" style="display:none;" />
          </label>
          ${entry && entry.isCustom ? '<button class="btn btn-xs btn-danger-ghost rp-del-btn" type="button" title="Về ảnh mặc định">↺</button>' : ''}
        </div>
      </div>
    `;

    const inp = card.querySelector('.rp-file-input');
    if (inp) {
      inp.addEventListener('change', async e => {
        const f = e.target.files && e.target.files[0];
        if (f) await replaceRoomPhotoFromFile(slot.key, f, slot.label);
        e.target.value = '';
      });
    }

    const delBtn = card.querySelector('.rp-del-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => restoreDefaultRoomPhoto(slot.key, slot.label));
    }

    dom.roomPhotoGrid.appendChild(card);
  });
}

function syncSfxEnabledUI(enabled) {
  state.sfxEnabled = !!enabled;
  const c1 = document.getElementById('chkSfxEnabled');
  const c2 = document.getElementById('chkSfxEnabled2');
  if (c1) c1.checked = state.sfxEnabled;
  if (c2) c2.checked = state.sfxEnabled;
  updateReadinessChecklist();
  scheduleAutosave();
}

function bootApp() {
  initDomRefs();
  initHouse3D();

  // Restore Gemini API key securely from localStorage (NEVER hardcoded)
  try {
    const savedKey = localStorage.getItem('nha25d_gemini_key');
    const keyEl = document.getElementById('geminiKeyInput');
    if (savedKey && keyEl) keyEl.value = savedKey;
  } catch (e) {}

  safeOn('geminiKeyInput', 'change', e => {
    try { localStorage.setItem('nha25d_gemini_key', e.target.value.trim()); } catch (err) {}
  });
  safeOn('btnToggleApiKey', 'click', () => {
    const keyEl = document.getElementById('geminiKeyInput');
    if (!keyEl) return;
    keyEl.type = keyEl.type === 'password' ? 'text' : 'password';
  });
  safeOn('geminiModelSelect', 'change', e => {
    state.geminiModel = e.target.value;
    scheduleAutosave();
  });

  // Step 1: Voiceover-to-3D AI wiring
  safeOn('voiceoverScriptInput', 'input', e => {
    state.voiceoverText = e.target.value;
    scheduleAutosave();
  });
  safeOn('btnLoadSampleVoice', 'click', () => {
    if (dom.voiceoverScriptInput && typeof SAMPLE_VOICEOVER_VI !== 'undefined') {
      dom.voiceoverScriptInput.value = SAMPLE_VOICEOVER_VI;
      state.voiceoverText = SAMPLE_VOICEOVER_VI;
      scheduleAutosave();
      showToast('Đã dán lời thoại mẫu 5×20m 3 tầng! Bấm "✨ AI Dựng Cảnh 3D Từ Thoại" để chạy.');
    }
  });
  safeOn('btnClearVoice', 'click', () => {
    if (dom.voiceoverScriptInput) dom.voiceoverScriptInput.value = '';
    state.voiceoverText = '';
    scheduleAutosave();
  });
  safeOn('btnAiBuildFromVoice', 'click', () => {
    if (typeof generate3DFromVoiceover === 'function') generate3DFromVoiceover();
  });
  safeOn('btnJumpToExportFrom1', 'click', () => switchTab('tab-export'));
  safeOn('btnGoToExport', 'click', () => switchTab('tab-export'));
  safeOn('btnPreviewFromSummary', 'click', () => {
    seekToTime(0);
    startPlayback(-1);
  });

  // 3-Step Tab Navigation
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
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  }));

  document.querySelectorAll('.hook-style-btn').forEach(btn => btn.addEventListener('click', e => applyHookStyleToScene1(e.currentTarget.dataset.hook)));
  document.querySelectorAll('.ending-style-btn').forEach(btn => btn.addEventListener('click', e => applyEndingStyleToVideo(e.currentTarget.dataset.ending)));
  document.querySelectorAll('.sfx-demo-btn').forEach(btn => btn.addEventListener('click', e => playLiveSfx(e.currentTarget.dataset.sfx)));

  // 3D Architectural Analysis Effects quick toggles
  safeOn('chkArchFxAuto', 'change', e => {
    state.archEffects.auto = e.target.checked;
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });
  safeOn('chkArchFxAirflow', 'change', e => {
    state.archEffects.airflow = e.target.checked;
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });
  safeOn('chkArchFxSunbeams', 'change', e => {
    state.archEffects.sunbeams = e.target.checked;
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });
  safeOn('chkArchFxPlumbing', 'change', e => {
    state.archEffects.plumbing = e.target.checked;
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });

  // Wall height & camera lead sliders
  safeOn('wallHeightSlider', 'input', e => {
    const pct = clamp(parseInt(e.target.value, 10) || 76, 48, 98);
    state.wallCutScale = pct / 100;
    const lbl = document.getElementById('wallHeightLabel');
    const tag = pct < 62 ? 'Thấp' : (pct > 86 ? 'Cao' : 'Vừa đẹp');
    if (lbl) lbl.textContent = `${pct}% (${tag})`;
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });
  const updateLeadLabel = () => {
    const tenths = Math.round(clamp(Number(state.cameraLeadSec) || 0, 0, 2.0) * 10);
    const sl = document.getElementById('cameraLeadSlider');
    if (sl) sl.value = String(tenths);
    const lbl = document.getElementById('cameraLeadLabel');
    if (lbl) lbl.textContent = `+${(tenths / 10).toFixed(1)}s ${tenths === 8 ? '(Chuẩn dẫn hình)' : (tenths === 0 ? '(Cùng lúc)' : '(Đi trước thoại)')}`;
  };
  updateLeadLabel();
  safeOn('cameraLeadSlider', 'input', e => {
    const tenths = clamp(parseInt(e.target.value, 10) || 0, 0, 20);
    state.cameraLeadSec = tenths / 10;
    updateLeadLabel();
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });

  // Channel Logo wiring
  loadDefaultTatLogo();
  safeOn('chkLogoEnabled', 'change', e => { state.logoEnabled = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkLogoKeyBlack', 'change', e => { state.logoKeyBlack = e.target.checked; });
  safeOn('logoPosSelect', 'change', e => { state.logoPos = e.target.value; renderFrameAtTime(state.currentTime); });
  safeOn('logoOpacitySlider', 'input', e => {
    const pct = clamp(parseInt(e.target.value, 10) || 36, 12, 85);
    state.logoOpacity = pct / 100;
    const lbl = document.getElementById('logoOpacityLabel');
    if (lbl) lbl.textContent = `${pct}%`;
    renderFrameAtTime(state.currentTime);
  });
  safeOn('logoSizeSlider', 'input', e => {
    const sz = clamp(parseInt(e.target.value, 10) || 148, 90, 280);
    state.logoSize = sz;
    const lbl = document.getElementById('logoSizeLabel');
    if (lbl) lbl.textContent = `${sz}px`;
    renderFrameAtTime(state.currentTime);
  });
  safeOn('btnResetTatLogo', 'click', () => {
    loadDefaultTatLogo();
    showToast('Đã khôi phục logo mặc định!');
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
    } catch (err) { showToast('Không đọc được ảnh logo!'); }
    e.target.value = '';
  });

  // 3-Floor Blueprint Upload & AI Read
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

  // Step 1: Hook photo (house / land) + multi-floor blueprints
  safeOn('step1HookPhotoInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const img = await loadImageFile(f);
      const isLand = (document.getElementById('hookTypeSelect') || {}).value === 'land';
      if (isLand) { state.landPhotoImg = img; state.introHouseImg = null; }
      else { state.introHouseImg = img; state.landPhotoImg = null; state.introHouseName = f.name; }
      state.hookPhotoType = isLand ? 'land' : 'house';
      const st = document.getElementById('step1HookStatus');
      if (st) st.innerHTML = `✅ ${isLand ? 'Lô đất' : 'Nhà hoàn thiện'}: <b>${f.name}</b>`;
      const clr = document.getElementById('step1HookClear'); if (clr) clr.classList.remove('hidden');
      if (typeof ensureHookSceneForPhoto === 'function') ensureHookSceneForPhoto();
      updateReadinessChecklist();
      renderFrameAtTime(state.currentTime);
    } catch (err) { showToast(err.message || 'Không đọc được ảnh hook'); }
    e.target.value = '';
  });
  safeOn('step1HookClear', 'click', () => {
    state.introHouseImg = null; state.landPhotoImg = null;
    const st = document.getElementById('step1HookStatus'); if (st) st.textContent = 'Đã gỡ ảnh hook.';
    const clr = document.getElementById('step1HookClear'); if (clr) clr.classList.add('hidden');
    renderFrameAtTime(state.currentTime);
  });
  safeOn('step1BlueprintInput', 'change', async e => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    for (let i = 0; i < files.length; i++) {
      state.blueprintFiles[i + 1] = files[i];
      try { state.blueprintImgs[i + 1] = await loadImageFile(files[i]); } catch (err) {}
      const st = document.getElementById(`bpStatus${i + 1}`);
      if (st) st.textContent = `📐 ${files[i].name.slice(0, 18)}...`;
    }
    const st = document.getElementById('step1BlueprintStatus');
    if (st) st.innerHTML = files.length ? `✅ ${files.map((f, i) => `Tầng ${i + 1}: <b>${f.name}</b>`).join(' • ')}` : '';
    const clr = document.getElementById('step1BlueprintClear'); if (clr && files.length) clr.classList.remove('hidden');
    e.target.value = '';
  });
  safeOn('step1BlueprintClear', 'click', () => {
    state.blueprintFiles = {}; state.blueprintImgs = {};
    const st = document.getElementById('step1BlueprintStatus'); if (st) st.textContent = 'Đã gỡ ảnh mặt bằng.';
    const clr = document.getElementById('step1BlueprintClear'); if (clr) clr.classList.add('hidden');
  });

  // Hook Video & Intro/Final Photos
  safeOn('introHookVideoInput', 'change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (state.introVideoUrl) { try { URL.revokeObjectURL(state.introVideoUrl); } catch (err) {} }
    const url = URL.createObjectURL(f);
    const v = document.createElement('video');
    v.src = url; v.muted = true; v.playsInline = true; v.loop = true; v.preload = 'auto';
    v.onloadeddata = () => {
      state.introVideoEl = v; state.introVideoName = f.name; state.introVideoUrl = url;
      const clr = document.getElementById('btnClearIntroVideo');
      if (clr) clr.classList.remove('hidden');
      if (dom.introVideoStatus) dom.introVideoStatus.innerHTML = `✅ Video Hook: <b>${f.name}</b> (${(v.duration || 0).toFixed(1)}s)`;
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
    if (dom.introVideoStatus) dom.introVideoStatus.textContent = 'Tùy chọn chạy ở 3s đầu.';
    updateReadinessChecklist();
    renderFrameAtTime(state.currentTime);
  });

  safeOn('introHousePhotoInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      state.introHouseImg = await loadImageFile(f);
      state.introHouseName = f.name;
      const clr = document.getElementById('btnClearIntroPhoto');
      if (clr) clr.classList.remove('hidden');
      if (dom.introPhotoStatus) dom.introPhotoStatus.innerHTML = `✅ Ảnh 1: <b>${f.name}</b>`;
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
    if (dom.introPhotoStatus) dom.introPhotoStatus.textContent = 'Đã gỡ Ảnh 1.';
    updateReadinessChecklist();
    renderFrameAtTime(state.currentTime);
  });

  safeOn('finalHousePhotoInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      state.finalHouseImg = await loadImageFile(f);
      state.finalHouseName = f.name;
      const clr = document.getElementById('btnClearFinalPhoto');
      if (clr) clr.classList.remove('hidden');
      if (dom.finalPhotoStatus) dom.finalPhotoStatus.innerHTML = `✅ Ảnh 2: <b>${f.name}</b>`;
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
    if (dom.finalPhotoStatus) dom.finalPhotoStatus.textContent = 'Tùy chọn nền cảnh CTA cuối.';
    updateReadinessChecklist();
    renderFrameAtTime(state.currentTime);
  });

  // Custom Hook SFX upload
  safeOn('customHookSfxInput', 'change', async e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const ac = ensureAudioCtx();
      state.customHookSfxBuffer = await ac.decodeAudioData((await f.arrayBuffer()).slice(0));
      state.customHookSfxName = f.name;
      const clr = document.getElementById('btnClearHookSfx');
      if (clr) clr.classList.remove('hidden');
      if (dom.customSfxStatus) dom.customSfxStatus.innerHTML = `✅ Đang dùng file SFX Hook riêng: <b>${f.name}</b>!`;
      playLiveSfx('coin_rain');
      showToast(`Đã nạp SFX "${f.name}"!`);
    } catch (err) { showToast(`Lỗi đọc file SFX: ${err.message}`); }
    e.target.value = '';
  });
  safeOn('btnClearHookSfx', 'click', () => {
    state.customHookSfxBuffer = null; state.customHookSfxName = '';
    const clr = document.getElementById('btnClearHookSfx');
    if (clr) clr.classList.add('hidden');
    if (dom.customSfxStatus) dom.customSfxStatus.textContent = 'Đã quay lại bộ SFX nền Web Audio API (15–20%).';
  });

  // House Parameters & CTA Inputs
  const onParamChange = () => {
    const lw = document.getElementById('landWidthInput');
    const ld = document.getElementById('landDepthInput');
    const fl = document.getElementById('floorCountSelect');
    const rf = document.getElementById('roofStyleSelect');
    const as = document.getElementById('archStyleSelect');
    const dimChanged = (parseFloat(lw ? lw.value : state.landWidth) !== state.landWidth)
      || (parseFloat(ld ? ld.value : state.landDepth) !== state.landDepth);
    state.landWidth = clamp(parseFloat(lw ? lw.value : 5) || 5, 3.5, 25);
    state.landDepth = clamp(parseFloat(ld ? ld.value : 20) || 20, 6, 35);
    state.floors = clamp(parseInt(fl ? fl.value : 3, 10) || 3, 1, 3);
    state.roofStyle = rf ? rf.value : 'flat';
    if (as && as.value !== state.archStyle) {
      state.archStyle = as.value;
      state.floorLayouts = { 1: [], 2: [], 3: [] };
      state.aiSourceFlags = { 1: false, 2: false, 3: false };
    }
    if (dimChanged) syncMetadataToDimensions();
    updateBuilderSummary();
    rebuildParametricHouse();
    updateReadinessChecklist();
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  };
  safeOn('landWidthInput', 'change', onParamChange);
  safeOn('landDepthInput', 'change', onParamChange);
  safeOn('floorCountSelect', 'change', onParamChange);
  safeOn('roofStyleSelect', 'change', onParamChange);
  safeOn('archStyleSelect', 'change', onParamChange);
  safeOn('btnAutoGenerateScenes', 'click', autoGenerateScenesFromCurrentHouse);

  safeOn('houseCodeInput', 'input', e => {
    const code = e.target.value.trim().replace(/[^A-Za-z0-9-]/g, '').slice(0, 14) || 'N520';
    state.houseCode = code;
    if (/Comment \[.*\] bên dưới/i.test(state.nextTopic || '')) {
      state.nextTopic = buildDefaultCtaText(code);
      const ntEl = document.getElementById('nextTopicInput');
      if (ntEl) ntEl.value = state.nextTopic;
    }
    updateReadinessChecklist();
    scheduleAutosave();
    renderFrameAtTime(state.currentTime);
  });
  safeOn('seriesTagInput', 'input', e => { state.seriesTag = e.target.value; scheduleAutosave(); renderFrameAtTime(state.currentTime); });
  safeOn('ctaLabelInput', 'input', e => { state.ctaLabel = e.target.value; scheduleAutosave(); renderFrameAtTime(state.currentTime); });
  safeOn('nextTopicInput', 'input', e => { state.nextTopic = e.target.value; scheduleAutosave(); renderFrameAtTime(state.currentTime); });

  // Stage quick toggles
  safeOn('chkRadarSpotlight', 'change', e => { state.radarSpotlight = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkRoomLabels', 'change', e => { state.showRoomLabels = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkArchHud', 'change', e => { state.archHud = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkSafeZone', 'change', e => { state.safeZone = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkSfxEnabled', 'change', e => syncSfxEnabledUI(e.target.checked));
  safeOn('chkSfxEnabled2', 'change', e => syncSfxEnabledUI(e.target.checked));
  safeOn('chkSunsetMode', 'change', e => { state.forceSunset = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('chkPostFxExport', 'change', e => { state.postFxOnExport = e.target.checked; updateReadinessChecklist(); });
  safeOn('chkTiltShift', 'change', e => { state.tiltShift = e.target.checked; renderFrameAtTime(state.currentTime); });
  safeOn('sfxVolumeRange', 'input', e => {
    const pct = clamp(parseInt(e.target.value, 10) || 0, 0, 50);
    state.sfxVolume = pct / 100;
    const lbl = document.getElementById('sfxVolLabel');
    const tag = (pct >= 14 && pct <= 22) ? ' (Nhẹ nền)' : '';
    if (lbl) lbl.textContent = `${pct}%${tag}`;
    updateReadinessChecklist();
    scheduleAutosave();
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
      effects: { airflow: false, sunbeams: false, plumbing: false },
      title: 'GÓC KHÔNG GIAN MỚI', subtitle: 'TỐI ƯU ÁNH SÁNG & CÔNG NĂNG', highlight: 'THIẾT KẾ HIỆN ĐẠI', duration: 5.0
    }, at, state.scenes.length + 1));
    recalcTimeline();
    selectSceneForEdit(at, true);
  });

  safeOn('btnCopyVoiceover', 'click', async () => {
    const txt = (state.voiceoverText && state.voiceoverText.trim())
      ? state.voiceoverText.trim()
      : state.scenes.map(s => (s.voice || s.title || '').trim()).filter(Boolean).join('\n\n');
    const ok = await copyText(txt);
    showToast(ok ? 'Đã copy toàn bộ lời thoại để dán vào ElevenLabs / TTS!' : 'Không tự copy được.');
  });

  safeOn('btnCopyPrompt', 'click', async () => {
    const ok = await copyText(buildMasterAiPromptV5());
    showToast(ok ? 'Đã copy Prompt mẫu JSON v14.0!' : 'Không tự copy được.');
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

  // Audio / Voice / BGM / Export wiring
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
  safeOn('btnExportVideo', 'click', () => exportMp41080p());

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
    state.bgmBuffer = null; state.bgmFileName = '';
    if (dom.bgmStatusBox) dom.bgmStatusBox.textContent = 'Chưa nạp nhạc nền.';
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

  safeOn('btnResetProject', 'click', () => {
    if (!confirm('Khôi phục dự án về mặc định (xóa bản lưu tạm hiện tại)?')) return;
    try { localStorage.removeItem(AUTOSAVE_KEY); } catch (e) {}
    location.reload();
  });

  const restored = tryRestoreAutosave();
  updateBuilderSummary();
  rebuildParametricHouse();
  syncFeaturedRoomPhotoKeys(true);
  if (restored) {
    updateHookButtonsUI();
    updateEndingButtonsUI();
    recalcTimeline();
    renderSceneEditorList();
    if (typeof renderAiBuildSummary === 'function') renderAiBuildSummary();
    selectSceneForEdit(0, true);
    showToast('Đã khôi phục dự án lưu tự động!');
  } else {
    autoGenerateScenesFromCurrentHouse();
  }

  // Load built-in interior perspective photos (assets/rooms/*.jpg) & preload architectural webfonts!
  initDefaultRoomPhotos();
  if (typeof ensureCanvasFontsLoaded === 'function') {
    ensureCanvasFontsLoaded().then(() => renderFrameAtTime(state.currentTime));
  }

  const eng = document.getElementById('engineStatus');
  if (eng) {
    eng.className = 'pill pill-ok';
    eng.textContent = state.threeReady ? 'v14.2 PBR 3D ✓' : '2D Fallback';
  }
  state.rafId = requestAnimationFrame(animationLoop);
}

if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', bootApp);
else bootApp();

// Nếu có ảnh hook nhưng cảnh 1 chưa phải layout hook ảnh → đổi sang hero_photo_hook
function ensureHookSceneForPhoto() {
  if (!(state.introHouseImg || state.landPhotoImg) || !state.scenes || !state.scenes.length) return;
  const hooks = ['hero_photo_hook', 'budget_hook', 'size_challenge_hook', 'compare_split_hook'];
  if (!hooks.includes(state.scenes[0].layout)) state.scenes[0].layout = 'hero_photo_hook';
  if (typeof recalcTimeline === 'function') recalcTimeline();
}
