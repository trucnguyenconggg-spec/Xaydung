/* NHÀ 2.5D STUDIO v13.0 — GEMINI VISION READER & MP4 1080P EXPORTER */
/* ==========================================================================
   3-FLOOR GEMINI VISION AI BLUEPRINT READER (gemini-3.5-flash-lite + 404 AUTO)
   ========================================================================== */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Không đọc được file bản vẽ'));
    reader.readAsDataURL(file);
  });
}

async function analyzeBlueprintForFloor(targetFloor) {
  const keyEl = document.getElementById('geminiKeyInput');
  const modEl = document.getElementById('geminiModelSelect');
  const statusSlot = document.getElementById(`bpStatus${targetFloor}`);

  const apiKey = keyEl ? keyEl.value.trim() : '';
  if (!apiKey) {
    showToast('Hãy dán Gemini API Key (AIzaSy...) trước khi bấm đọc bản vẽ!');
    if (keyEl) keyEl.focus();
    return;
  }
  const file = state.blueprintFiles[targetFloor];
  if (!file) {
    showToast(`Hãy chọn ảnh bản vẽ cho Tầng ${targetFloor} trước!`);
    return;
  }

  try { localStorage.setItem('nha25d_gemini_key', apiKey); } catch (e) {}
  const chosenModel = modEl ? modEl.value : 'gemini-3.5-flash-lite';

  const btns = document.querySelectorAll('.bp-read-btn');
  btns.forEach(b => { b.disabled = true; });
  if (statusSlot) statusSlot.textContent = `⏳ Đang đọc T${targetFloor}...`;
  if (dom.aiBlueprintStatus) dom.aiBlueprintStatus.innerHTML = `⏳ Đang gửi bản vẽ Tầng ${targetFloor} tới <b>${chosenModel}</b>...`;

  try {
    const b64 = await fileToBase64(file);
    const mime = file.type || 'image/jpeg';

    const prompt = `Analyze this architectural 2D floorplan image for Floor ${targetFloor} (user lot size: ${state.landWidth}m x ${state.landDepth}m) and return ONLY a valid JSON object (no markdown fences, no commentary):
{
  "rooms": [
    { "key": "living", "label": "Phòng khách", "x": 0.0, "z": 0.44, "w": 0.60, "d": 0.30 }
  ]
}
STRICT RULES:
- Read every Vietnamese text label printed on the drawing CAREFULLY. NEVER confuse "Phòng ngủ" (bedroom) with "Bếp" (kitchen)!
- "key" MUST be one of:
  * "parking" (Gara / Sân đậu ô tô / Bãi đỗ xe, near front z >= 0.65)
  * "koi_pond" (Hồ cá Koi / Tiểu cảnh nước, near front z >= 0.65)
  * "garden" (Sân trước / Sân vườn trước ONLY, near front z >= 0.60)
  * "backyard" (Sân sau / Giếng trời sau ONLY, near back z <= 0.30 — NEVER label backyard as "garden"!)
  * "lobby" (Sảnh đón / Sảnh tam cấp)
  * "living" (Phòng khách)
  * "kitchen" (Bếp / Bếp ăn / Phòng ăn)
  * "stairs" (Cầu thang / Sảnh thang)
  * "master" (Phòng ngủ lớn / Phòng ngủ Master)
  * "bedroom1" (Phòng ngủ 1 / Phòng ngủ bé 1 / Phòng ngủ ông bà)
  * "bedroom2" (Phòng ngủ 2 / Phòng ngủ bé 2 — ALWAYS separate 2 kids bedrooms into bedroom1 & bedroom2!)
  * "wc1", "wc2" (Nhà tắm / WC / Nhà vệ sinh)
  * "lounge" (Sinh hoạt chung)
  * "common" (Phòng thờ — ONLY on upper/top floor!)
  * "laundry" (Giặt phơi / Sân phơi)
  * "terrace" (Ban công / Sân thượng trước)
- (x, z, w, d) are STRICTLY NON-OVERLAPPING normalized 0.0..1.0 boxes where (x=0, z=0) is BACK-LEFT and (x=1, z=1) is FRONT-RIGHT (street facade).`;

    const payloadBody = JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: b64 } }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
    });

    const candidates = [chosenModel, 'gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash']
      .filter((v, idx, arr) => v && arr.indexOf(v) === idx);

    let data = null;
    let lastErr = '';
    for (let i = 0; i < candidates.length; i++) {
      const m = candidates[i];
      if (i > 0 && dom.aiBlueprintStatus) dom.aiBlueprintStatus.innerHTML = `⏳ Tự chuyển sang <b>${m}</b>...`;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payloadBody });
      if (resp.ok) {
        data = await resp.json();
        if (modEl && modEl.value !== m) modEl.value = m;
        break;
      }
      const errTxt = await resp.text();
      lastErr = `HTTP ${resp.status}: ${errTxt.slice(0, 200)}`;
      const sug = errTxt.match(/models\/(gemini-[a-zA-Z0-9._-]+)/);
      if (resp.status === 404 && sug && sug[1] && !candidates.includes(sug[1])) candidates.splice(i + 1, 0, sug[1]);
      if (resp.status !== 404) break;
    }

    if (!data) throw new Error(lastErr || 'Không gọi được model Gemini phù hợp.');

    const rawText = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text) || '';
    const parsed = JSON.parse(rawText.replace(/```json|```/g, '').trim());
    if (!parsed || !Array.isArray(parsed.rooms) || !parsed.rooms.length) throw new Error('AI không trả về danh sách phòng.');

    let usedBed1 = false;
    let usedWc1 = false;
    const inferKey = (rawKey, rawLbl, czNorm) => {
      const lbl = String(rawLbl || '').toLowerCase();
      if (/hồ cá|cá koi|hồ koi/.test(lbl)) return 'koi_pond';
      if (/đỗ xe|đậu xe|ô tô|gara|sân xe/.test(lbl)) return 'parking';
      if (/sân sau|giếng trời sau/.test(lbl)) return 'backyard';
      if (/giặt|sân phơi|phơi đồ/.test(lbl)) return 'laundry';
      if (/ban công|sân thượng|bbq/.test(lbl)) return 'terrace';
      if (/phòng thờ|bàn thờ/.test(lbl)) return 'common';
      if (/sinh hoạt chung|shc/.test(lbl)) return 'lounge';
      if (/nhà tắm|vệ sinh|\bwc\b|toilet/.test(lbl)) {
        if (!usedWc1) { usedWc1 = true; return 'wc1'; }
        return 'wc2';
      }
      if (/master|ngủ lớn|ngủ chính/.test(lbl)) return 'master';
      if (/phòng ngủ|\bpn\b|ngủ bé|ngủ con|ngủ ông bà|ngủ trệt|ngủ khách/.test(lbl)) {
        if (!usedBed1) { usedBed1 = true; return 'bedroom1'; }
        return 'bedroom2';
      }
      if (/bếp|phòng ăn|bàn ăn|nhà ăn/.test(lbl)) return 'kitchen';
      if (/phòng khách|p\.\s*khách/.test(lbl)) return 'living';
      if (/cầu thang|sảnh thang/.test(lbl)) return 'stairs';
      if (/sảnh|tam cấp/.test(lbl)) return 'lobby';
      if (/sân trước|sân vườn/.test(lbl)) return (targetFloor === 1 && czNorm < 0.32) ? 'backyard' : 'garden';

      let k = ROOM_CATALOG[rawKey] ? rawKey : 'living';
      if (targetFloor === 1 && k === 'garden' && czNorm < 0.32) k = 'backyard';
      if (k === 'bedroom1') {
        if (!usedBed1) usedBed1 = true;
        else k = 'bedroom2';
      }
      return k;
    };

    const validRooms = parsed.rooms.map(r => {
      const rx = clamp(Number(r.x) || 0, 0, 0.92);
      const rz = clamp(Number(r.z) || 0, 0, 0.92);
      const rw = clamp(Number(r.w) || 0.3, 0.1, 1.0);
      const rd = clamp(Number(r.d) || 0.3, 0.1, 1.0);
      const czNorm = rz + rd * 0.5;
      const k = inferKey(r.key, r.label, czNorm);
      return {
        key: k,
        label: String(r.label || (ROOM_CATALOG[k] && ROOM_CATALOG[k].label) || 'Phòng').slice(0, 24),
        x: rx, z: rz, w: rw, d: rd
      };
    });
    // 1. Auto-normalize room bounding boxes to fill 0..1 (removes white margins from blueprint photos so m² is 100% accurate!)
    if (validRooms.length >= 2) {
      let minX = 1, maxX = 0, minZ = 1, maxZ = 0;
      validRooms.forEach(r => {
        minX = Math.min(minX, r.x); maxX = Math.max(maxX, r.x + r.w);
        minZ = Math.min(minZ, r.z); maxZ = Math.max(maxZ, r.z + r.d);
      });
      const spanX = maxX - minX, spanZ = maxZ - minZ;
      if (spanX > 0.25 && spanZ > 0.25 && (spanX < 0.94 || spanZ < 0.94)) {
        validRooms.forEach(r => {
          r.x = clamp(Math.round(((r.x - minX) / spanX) * 1000) / 1000, 0, 0.94);
          r.z = clamp(Math.round(((r.z - minZ) / spanZ) * 1000) / 1000, 0, 0.94);
          r.w = clamp(Math.round((r.w / spanX) * 1000) / 1000, 0.08, 1.0);
          r.d = clamp(Math.round((r.d / spanZ) * 1000) / 1000, 0.08, 1.0);
        });
      }
    }

    // 2. Auto-orientation guard for Floor 1 & Floor 2/3:
    // Floor 1: if front yard (parking / koi_pond / garden) is in back half (z < 0.45), auto-flip 180 deg!
    if (targetFloor === 1) {
      const frontYard = validRooms.find(r => r.key === 'parking' || r.key === 'koi_pond' || r.key === 'garden');
      if (frontYard && (frontYard.z + frontYard.d * 0.5) < 0.45) {
        validRooms.forEach(r => {
          r.x = clamp(Math.round((1 - r.x - r.w) * 1000) / 1000, 0, 0.94);
          r.z = clamp(Math.round((1 - r.z - r.d) * 1000) / 1000, 0, 0.94);
        });
      }
    }
    // Floor 2/3: if Ban công (terrace) was read in the back half (z < 0.45), auto-flip 180 deg!
    if (targetFloor >= 2) {
      const terr = validRooms.find(r => r.key === 'terrace');
      if (terr && (terr.z + terr.d * 0.5) < 0.45) {
        validRooms.forEach(r => {
          r.x = clamp(Math.round((1 - r.x - r.w) * 1000) / 1000, 0, 0.94);
          r.z = clamp(Math.round((1 - r.z - r.d) * 1000) / 1000, 0, 0.94);
        });
      }
    }
    // Preserve user's entered landWidth/landDepth so m² calculations NEVER get overwritten to 8x8m!

    if (targetFloor > state.floors) {
      state.floors = targetFloor;
      const flSel = document.getElementById('floorCountSelect');
      if (flSel) flSel.value = String(state.floors);
    }

    state.floorLayouts[targetFloor] = validRooms;
    state.aiSourceFlags[targetFloor] = true;

    rebuildParametricHouse();
    updateBuilderSummary();
    renderSceneEditorList();
    renderFrameAtTime(state.currentTime);

    const names = validRooms.map(r => r.label).join(', ');
    if (statusSlot) statusSlot.innerHTML = `<span style="color:#6ee7b7;">✅ Đã dựng ${validRooms.length} phòng</span>`;
    if (dom.aiReaderBadge) dom.aiReaderBadge.textContent = `AI đã đọc T${targetFloor} ✓`;
    if (dom.aiBlueprintStatus) dom.aiBlueprintStatus.innerHTML = `✅ AI đã dựng xong <b>Tầng ${targetFloor}</b> (${names}) và gắn nhãn chống chồng chữ!`;
    showToast(`AI đã dựng Tầng ${targetFloor} (${validRooms.length} phòng)!`);
  } catch (err) {
    if (statusSlot) statusSlot.textContent = '⚠️ Lỗi đọc';
    if (dom.aiBlueprintStatus) dom.aiBlueprintStatus.innerHTML = `⚠️ Lỗi đọc Tầng ${targetFloor}: ${err.message || err}`;
    showToast(`Lỗi AI: ${err.message || err}`);
  } finally {
    btns.forEach(b => { b.disabled = false; });
  }
}


/* ==========================================================================
   OPEN-SOURCE MP4 1080×1920 EXPORTER (mp4-muxer + WebCodecs H.264 / AAC)
   ========================================================================== */
function getExportFps() {
  const el = document.getElementById('exportFps');
  return el ? (parseInt(el.value, 10) || 30) : 30;
}

function getExportBitrate() {
  const el = document.getElementById('exportBitrate');
  return el ? (parseInt(el.value, 10) || 7000000) : 7000000;
}

function setExportStatus(html) {
  if (dom.exportStatus) dom.exportStatus.innerHTML = html;
}

async function resolveMp4Muxer() {
  if (window.Mp4Muxer && window.Mp4Muxer.Muxer) return window.Mp4Muxer;
  try { return await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/+esm'); }
  catch (e) { return null; }
}

async function pickSupportedH264Config(fps, bitrate) {
  const codecs = ['avc1.640028', 'avc1.4d002a', 'avc1.420028', 'avc1.42001f'];
  for (const codec of codecs) {
    const cfg = { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration: 'prefer-hardware' };
    try {
      const sup = await VideoEncoder.isConfigSupported(cfg);
      if (sup && sup.supported) return cfg;
    } catch (e) {}
  }
  return null;
}

async function renderMixedAudioOffline(totalDuration) {
  const sampleRate = 48000;
  const length = Math.ceil(totalDuration * sampleRate);
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC) return null;

  const oac = new OAC(2, length, sampleRate);
  // v12.0 Broadcast Audio Normalization (~ -16 dB punchy voiceover + soft limiter)
  const master = oac.createGain();
  master.gain.value = 1.05;
  const comp = oac.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 18;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.006;
  comp.release.value = 0.16;
  const makeup = oac.createGain();
  makeup.gain.value = 1.15;
  master.connect(comp);
  comp.connect(makeup);
  makeup.connect(oac.destination);
  const sfxBus = buildSfxBus(oac, master);

  if (state.audioBuffer) {
    const src = oac.createBufferSource();
    src.buffer = state.audioBuffer;
    const spd = getSelectedSpeed();
    src.playbackRate.value = spd;
    src.connect(master);
    const maxPlay = Math.min(totalDuration * spd, getEffectiveAudioSec());
    src.start(0, 0, Math.max(0.1, maxPlay));
  }

  if (state.sfxEnabled && state.sfxVolume > 0.01) {
    let acc = 0;
    state.scenes.forEach((sc, idx) => {
      const dur = Math.max(1.5, Number(sc.duration) || 5.0);
      if (idx > 0) scheduleSfxOnContext(oac, master, Math.max(0, acc - 0.05), 'whoosh_deep', state.sfxVolume * 0.90, sfxBus);
      const mainSfx = resolveSceneSfx(sc);
      scheduleSfxOnContext(oac, master, acc + 0.08, mainSfx, state.sfxVolume, sfxBus);
      if (sc.stamp && mainSfx !== 'stamp_slam') {
        scheduleSfxOnContext(oac, master, acc + dur * 0.22, 'stamp_slam', state.sfxVolume * 0.48, sfxBus);
      }

      // v13.3 Rich Mid-Scene SFX: per-room Radar pop + short whoosh on every tourStop!
      if (typeof isFloorTourLayout === 'function' && isFloorTourLayout(sc.layout)) {
        const isCont = idx > 0 && typeof isSameFloorContinuous === 'function' && isSameFloorContinuous(state.scenes[idx - 1], sc);
        const introFrac = isCont ? 0.0 : 0.18;
        const nFloors = Math.max(1, (house3D.floorGroups && house3D.floorGroups.length) || 1);
        const tFloor = clamp(parseInt(sc.floor, 10) || 1, 1, nFloors);
        const stops = (typeof extractSpokenRoomStops === 'function') ? extractSpokenRoomStops(sc, tFloor) : [];
        if (stops.length > 0) {
          const segDur = (dur * (1 - introFrac)) / stops.length;
          stops.forEach((rm, sIdx) => {
            const stTime = acc + dur * introFrac + sIdx * segDur;
            if (sIdx > 0 || !isCont) {
              scheduleSfxOnContext(oac, master, Math.max(acc + 0.12, stTime - 0.04), 'whoosh_deep', state.sfxVolume * 0.36, sfxBus);
            }
            scheduleSfxOnContext(oac, master, stTime + segDur * 0.10, 'room_pop', state.sfxVolume * 0.58, sfxBus);
          });
        }
      }

      // v13.3 Subtle beat tick SFX when bottom keypoint pills (`specs`) switch in Declutter Mode
      if (state.declutterText && Array.isArray(sc.specs) && sc.specs.length > 1) {
        const beatItems = sc.specs.filter(Boolean).slice(0, 3);
        const startT = acc + dur * 0.06;
        const spanT = dur * 0.88;
        for (let b = 1; b < beatItems.length; b++) {
          const bt = startT + (b / beatItems.length) * spanT;
          scheduleSfxOnContext(oac, master, bt, 'room_pop', state.sfxVolume * 0.24, sfxBus);
        }
      }

      acc += dur;
    });
  }
  // v13.0 Looping Background Music (BGM) with Auto-Ducking & Smooth Fade-In / Fade-Out
  if (state.bgmBuffer && state.bgmVolume > 0.005) {
    const bgmSrc = oac.createBufferSource();
    bgmSrc.buffer = state.bgmBuffer;
    bgmSrc.loop = true;
    const bgmGain = oac.createGain();
    const baseBgm = state.audioBuffer ? (state.bgmVolume * 0.82) : (state.bgmVolume * 1.25);
    const vol = clamp(baseBgm, 0.01, 0.45);
    bgmGain.gain.setValueAtTime(0.001, 0);
    bgmGain.gain.linearRampToValueAtTime(vol, Math.min(0.6, totalDuration * 0.15));
    const fadeStart = Math.max(0.6, totalDuration - 1.25);
    bgmGain.gain.setValueAtTime(vol, fadeStart);
    bgmGain.gain.linearRampToValueAtTime(0.001, totalDuration);
    bgmSrc.connect(bgmGain);
    bgmGain.connect(oac.destination);
    bgmSrc.start(0);
    bgmSrc.stop(totalDuration);
  }

  return await oac.startRendering();
}

async function encodeAudioBufferToAac(audioBuf, muxer) {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return false;
  const cfg = { codec: 'mp4a.40.2', numberOfChannels: audioBuf.numberOfChannels, sampleRate: audioBuf.sampleRate, bitrate: 128000 };
  try {
    const sup = await AudioEncoder.isConfigSupported(cfg);
    if (!sup || !sup.supported) return false;
  } catch (e) { return false; }

  const encoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: err => console.error('AudioEncoder error:', err)
  });
  encoder.configure(cfg);

  const chCount = audioBuf.numberOfChannels;
  const sr = audioBuf.sampleRate;
  const totalSamples = audioBuf.length;
  const frameChunk = 1024;

  for (let offset = 0; offset < totalSamples; offset += frameChunk) {
    const count = Math.min(frameChunk, totalSamples - offset);
    const planar = new Float32Array(count * chCount);
    for (let ch = 0; ch < chCount; ch++) planar.set(audioBuf.getChannelData(ch).subarray(offset, offset + count), ch * count);
    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate: sr,
      numberOfFrames: count,
      numberOfChannels: chCount,
      timestamp: Math.round((offset / sr) * 1e6),
      data: planar
    });
    encoder.encode(audioData);
    audioData.close();
  }
  await encoder.flush();
  encoder.close();
  return true;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function exportMp41080p() {
  if (state.isExporting) return;
  stopPlayback();

  const wrap = document.getElementById('exportProgressWrap');
  const fill = document.getElementById('exportProgressFill');
  const txt = document.getElementById('exportProgressText');
  const btn = document.getElementById('btnExportVideo');

  const hasWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
  const Mp4MuxerLib = await resolveMp4Muxer();

  if (!hasWebCodecs || !Mp4MuxerLib) {
    setExportStatus('⚠️ Hãy mở bằng <b>Chrome / Edge / Safari 16.4+</b> để xuất chuẩn MP4 1080p (không dùng WebM).');
    return showToast('Cần Chrome / Edge / Safari mới nhất để xuất MP4!');
  }

  const fps = getExportFps();
  const bitrate = getExportBitrate();
  const vConfig = await pickSupportedH264Config(fps, bitrate);
  if (!vConfig) {
    setExportStatus('⚠️ Không tìm thấy bộ mã hóa H.264 phù hợp trên thiết bị này.');
    return;
  }

  state.isExporting = true;
  if (btn) btn.disabled = true;
  if (wrap) wrap.classList.remove('hidden');
  if (fill) fill.style.width = '0%';

  try {
    if (txt) txt.textContent = 'Đang trộn giọng đọc & SFX mượt...';
    setExportStatus('⏳ Bước 1/3: Đang trộn giọng đọc + SFX mượt (có vang phòng)...');
    let mixedAudio = null;
    let includeAudio = false;
    try {
      const exportDur = state.totalDuration + (Number(state.exportTailPad) || 0.7);
      mixedAudio = await renderMixedAudioOffline(exportDur);
      if (mixedAudio && typeof AudioEncoder !== 'undefined') {
        const aSup = await AudioEncoder.isConfigSupported({
          codec: 'mp4a.40.2',
          numberOfChannels: mixedAudio.numberOfChannels,
          sampleRate: mixedAudio.sampleRate,
          bitrate: 128000
        });
        includeAudio = !!(aSup && aSup.supported);
      }
    } catch (e) { includeAudio = false; }

    const target = new Mp4MuxerLib.ArrayBufferTarget();
    const muxerOpts = {
      target,
      video: { codec: 'avc', width: W, height: H },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset'
    };
    if (includeAudio && mixedAudio) {
      muxerOpts.audio = { codec: 'aac', numberOfChannels: mixedAudio.numberOfChannels, sampleRate: mixedAudio.sampleRate };
    }
    const muxer = new Mp4MuxerLib.Muxer(muxerOpts);

    let encErr = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: e => { encErr = e; }
    });
    videoEncoder.configure(vConfig);

    const exportDurFinal = state.totalDuration + (Number(state.exportTailPad) || 0.7);
    const totalFrames = Math.ceil(exportDurFinal * fps);
    const frameDurUs = Math.round(1e6 / fps);
    setExportStatus(`⏳ Bước 2/3: Đang render ${totalFrames} khung hình 1080×1920 @ ${fps} FPS (H.264)...`);

    for (let f = 0; f < totalFrames; f++) {
      if (encErr) throw encErr;
      renderFrameAtTime(f / fps);

      const frame = new VideoFrame(compositeCanvas, { timestamp: f * frameDurUs, duration: frameDurUs });
      videoEncoder.encode(frame, { keyFrame: (f % (fps * 2)) === 0 });
      frame.close();

      while (videoEncoder.encodeQueueSize > 8) await sleep(10);

      if (f % 4 === 0 || f === totalFrames - 1) {
        const pct = Math.round(((f + 1) / totalFrames) * 100);
        if (fill) fill.style.width = `${pct}%`;
        if (txt) txt.textContent = `Đang kết xuất MP4 1080p... Frame ${f + 1}/${totalFrames} (${pct}%)`;
        await sleep(0);
      }
    }

    if (txt) txt.textContent = 'Đang hoàn tất H.264 & âm thanh AAC...';
    await videoEncoder.flush();
    videoEncoder.close();

    if (includeAudio && mixedAudio) {
      setExportStatus('⏳ Bước 3/3: Đang nén âm thanh AAC & đóng gói MP4 Fast-Start...');
      await encodeAudioBufferToAac(mixedAudio, muxer);
    }

    muxer.finalize();
    const mp4Blob = new Blob([target.buffer], { type: 'video/mp4' });
    const filename = `${slugify(state.seriesTag)}_v13.3_${fps}fps.mp4`;
    const url = URL.createObjectURL(mp4Blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20000);

    const mb = (mp4Blob.size / (1024 * 1024)).toFixed(2);
    setExportStatus(`✅ Đã xuất thành công <b>${filename}</b> (${mb} MB • 1080×1920 • ${fps} FPS • H.264${includeAudio ? ' + AAC' : ''} • MP4 Fast-Start).`);
    showToast(`Đã tải xong ${filename} (${mb} MB)!`);
  } catch (err) {
    setExportStatus(`⚠️ Lỗi xuất MP4: ${err.message || err}`);
    showToast(`Lỗi xuất MP4: ${err.message || err}`);
  } finally {
    state.isExporting = false;
    if (btn) btn.disabled = false;
    if (wrap) wrap.classList.add('hidden');
    seekToTime(0);
  }
}

