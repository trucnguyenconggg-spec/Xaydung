/* NHÀ 3D AI STUDIO v14.0 — GEMINI VISION BLUEPRINT READER & MP4 1080P EXPORTER */
/* ==========================================================================
   3-FLOOR GEMINI VISION AI BLUEPRINT READER (RESILIENT 404-SAFE MODEL FALLBACK)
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
    showToast('Hãy dán Gemini API Key (AIzaSy...) ở Bước 1 trước khi bấm đọc bản vẽ!');
    if (keyEl) keyEl.focus();
    return;
  }
  const file = state.blueprintFiles[targetFloor];
  if (!file) {
    showToast(`Hãy chọn ảnh bản vẽ cho Tầng ${targetFloor} trước!`);
    return;
  }

  try { localStorage.setItem('nha25d_gemini_key', apiKey); } catch (e) {}
  const chosenModel = modEl ? modEl.value : GEMINI_DEFAULT_MODEL;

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
- Read every Vietnamese text label printed on the drawing CAREFULLY. NEVER confuse "Phòng ngủ" with "Bếp" or "Sân sau" with "Ban công"!
- "key" MUST be one of:
  * "parking" (Gara / Sân đậu ô tô / Bãi đỗ xe, near front z >= 0.65)
  * "koi_pond" (Hồ cá Koi / Tiểu cảnh nước — ONLY if explicitly drawn/labeled!)
  * "garden" (Sân trước / Sân vườn trước ONLY, near front z >= 0.60)
  * "backyard" (Sân sau / Giếng trời sau ONLY, near back z <= 0.30 — NEVER label backyard as "Ban công"!)
  * "lobby" (Sảnh đón / Sảnh tam cấp)
  * "living" (Phòng khách)
  * "kitchen" (Bếp / Bếp ăn / Phòng ăn)
  * "stairs" (Cầu thang / Sảnh thang)
  * "atrium" (Giếng trời / Thông tầng)
  * "master" (Phòng ngủ Master / Phòng ngủ lớn)
  * "bedroom1", "bedroom2", "bedroom3" (Phòng ngủ 1, Phòng ngủ 2, Phòng ngủ 3 — preserve exact numbering!)
  * "wc1", "wc2" (Nhà tắm / WC / Nhà vệ sinh)
  * "lounge" (Sinh hoạt chung)
  * "common" (Phòng thờ — ONLY on upper/top floor!)
  * "laundry" (Sân phơi / Giặt phơi)
  * "terrace" (Ban công / Sân thượng trước)
- (x, z, w, d) are STRICTLY NON-OVERLAPPING normalized 0.0..1.0 boxes where (x=0, z=0) is BACK-LEFT and (x=1, z=1) is FRONT-RIGHT (street facade).`;

    const { parsed, modelUsed } = await callGeminiJsonApi({
      apiKey,
      model: chosenModel,
      parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: b64 } }],
      temperature: 0.15,
      onStatus: msg => { if (dom.aiBlueprintStatus) dom.aiBlueprintStatus.innerHTML = msg; }
    });

    if (modEl && modEl.value !== modelUsed) modEl.value = modelUsed;
    if (!parsed || !Array.isArray(parsed.rooms) || !parsed.rooms.length) throw new Error('AI không trả về danh sách phòng.');

    let usedBed = 0;
    let usedWc1 = false;
    const inferKey = (rawKey, rawLbl, czNorm) => {
      const lbl = String(rawLbl || '').toLowerCase();
      if (/hồ cá|cá koi|hồ koi/.test(lbl)) return 'koi_pond';
      if (/đỗ xe|đậu xe|ô tô|gara|sân xe/.test(lbl)) return 'parking';
      if (/sân sau|giếng trời sau/.test(lbl)) return 'backyard';
      if (/giếng trời|thông tầng/.test(lbl)) return 'atrium';
      if (/giặt|sân phơi|phơi đồ/.test(lbl)) return 'laundry';
      if (/ban công|sân thượng|bbq/.test(lbl)) return 'terrace';
      if (/phòng thờ|bàn thờ/.test(lbl)) return 'common';
      if (/sinh hoạt chung|shc/.test(lbl)) return 'lounge';
      if (/nhà tắm|vệ sinh|\bwc\b|toilet/.test(lbl)) {
        if (!usedWc1) { usedWc1 = true; return 'wc1'; }
        return 'wc2';
      }
      if (/master|ngủ lớn|ngủ chính/.test(lbl)) return 'master';
      if (/phòng ngủ\s*(?:số\s*)?3\b/.test(lbl)) return 'bedroom3';
      if (/phòng ngủ\s*(?:số\s*)?2\b/.test(lbl)) return 'bedroom2';
      if (/phòng ngủ\s*(?:số\s*)?1\b/.test(lbl)) return 'bedroom1';
      if (/phòng ngủ|\bpn\b|ngủ bé|ngủ con|ngủ ông bà|ngủ trệt|ngủ khách/.test(lbl)) {
        usedBed++;
        return usedBed === 1 ? 'bedroom1' : (usedBed === 2 ? 'bedroom2' : 'bedroom3');
      }
      if (/bếp|phòng ăn|bàn ăn|nhà ăn/.test(lbl)) return 'kitchen';
      if (/phòng khách|p\.\s*khách/.test(lbl)) return 'living';
      if (/cầu thang|sảnh thang/.test(lbl)) return 'stairs';
      if (/sảnh|tam cấp/.test(lbl)) return 'lobby';
      if (/sân trước|sân vườn/.test(lbl)) return (targetFloor === 1 && czNorm < 0.32) ? 'backyard' : 'garden';

      let k = ROOM_CATALOG[rawKey] ? rawKey : 'living';
      if (targetFloor === 1 && k === 'garden' && czNorm < 0.32) k = 'backyard';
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
        label: simplifyRoomName(r.label || (ROOM_CATALOG[k] && ROOM_CATALOG[k].label) || 'Phòng', k, targetFloor),
        x: rx, z: rz, w: rw, d: rd
      };
    });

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

    if (targetFloor === 1) {
      const frontYard = validRooms.find(r => r.key === 'parking' || r.key === 'koi_pond' || r.key === 'garden');
      if (frontYard && (frontYard.z + frontYard.d * 0.5) < 0.45) {
        validRooms.forEach(r => {
          r.x = clamp(Math.round((1 - r.x - r.w) * 1000) / 1000, 0, 0.94);
          r.z = clamp(Math.round((1 - r.z - r.d) * 1000) / 1000, 0, 0.94);
        });
      }
    }
    if (targetFloor >= 2) {
      const terr = validRooms.find(r => r.key === 'terrace');
      if (terr && (terr.z + terr.d * 0.5) < 0.45) {
        validRooms.forEach(r => {
          r.x = clamp(Math.round((1 - r.x - r.w) * 1000) / 1000, 0, 0.94);
          r.z = clamp(Math.round((1 - r.z - r.d) * 1000) / 1000, 0, 0.94);
        });
      }
    }

    if (targetFloor > state.floors) {
      state.floors = targetFloor;
      const flSel = document.getElementById('floorCountSelect');
      if (flSel) flSel.value = String(state.floors);
    }

    state.floorLayouts[targetFloor] = validRooms;
    state.aiSourceFlags[targetFloor] = true;

    rebuildParametricHouse();
    updateBuilderSummary();
    if (typeof renderAiBuildSummary === 'function') renderAiBuildSummary();
    renderSceneEditorList();
    renderFrameAtTime(state.currentTime);

    const names = validRooms.map(r => r.label).join(', ');
    if (statusSlot) statusSlot.innerHTML = `<span style="color:#6ee7b7;">✅ Đã dựng ${validRooms.length} phòng</span>`;
    if (dom.aiReaderBadge) dom.aiReaderBadge.textContent = `AI đã đọc T${targetFloor} ✓`;
    if (dom.aiBlueprintStatus) dom.aiBlueprintStatus.innerHTML = `✅ AI (${modelUsed}) đã dựng xong <b>Tầng ${targetFloor}</b> (${names})!`;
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
   Mixes Voiceover + Subtle Auto SFX (15–20%) + Optional Auto-Ducked BGM!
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
  // Fallback without hardwareAcceleration hint (important for software-only environments!)
  for (const codec of codecs) {
    const cfg = { codec, width: W, height: H, bitrate, framerate: fps };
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
  const master = oac.createGain();
  master.gain.value = 1.02;
  const comp = oac.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 16;
  comp.ratio.value = 3.0;
  comp.attack.value = 0.005;
  comp.release.value = 0.15;
  const makeup = oac.createGain();
  makeup.gain.value = 1.08;
  master.connect(comp);
  comp.connect(makeup);
  makeup.connect(oac.destination);
  const sfxBus = buildSfxBus(oac, master);

  let sfxEventsScheduled = 0;

  // 1. Primary Voiceover Track (full clarity)
  if (state.audioBuffer) {
    const voiceGain = oac.createGain();
    voiceGain.gain.value = 1.0;
    const src = oac.createBufferSource();
    src.buffer = state.audioBuffer;
    const spd = getSelectedSpeed();
    src.playbackRate.value = spd;
    src.connect(voiceGain);
    voiceGain.connect(master);
    const maxPlay = Math.min(totalDuration * spd, getEffectiveAudioSec());
    src.start(0, 0, Math.max(0.1, maxPlay));
  }

  // 2. Auto Architectural SFX Track (calibrated 15–20% background level so speech stays crystal clear!)
  if (state.sfxEnabled && state.sfxVolume > 0.005) {
    let acc = 0;
    const baseSfx = clamp(state.sfxVolume, 0.01, 0.65);
    state.scenes.forEach((sc, idx) => {
      const dur = Math.max(1.5, Number(sc.duration) || 5.0);
      // Scene transition whoosh
      if (idx > 0) {
        scheduleSfxOnContext(oac, master, Math.max(0, acc - 0.04), 'whoosh_deep', baseSfx * 0.90, sfxBus);
        sfxEventsScheduled++;
      }
      // Primary scene motion SFX (wall/floor build thud, floor lift, cta chime, etc.)
      const mainSfx = resolveSceneSfx(sc);
      scheduleSfxOnContext(oac, master, acc + 0.08, mainSfx, baseSfx, sfxBus);
      sfxEventsScheduled++;

      if (sc.stamp && mainSfx !== 'stamp_slam') {
        scheduleSfxOnContext(oac, master, acc + dur * 0.18, 'stamp_slam', baseSfx * 0.65, sfxBus);
        sfxEventsScheduled++;
      }

      // Per-room label pop & gentle camera glide whoosh inside Floor Tour scenes
      if (typeof isFloorTourLayout === 'function' && isFloorTourLayout(sc.layout)) {
        const isCont = idx > 0 && typeof isSameFloorContinuous === 'function' && isSameFloorContinuous(state.scenes[idx - 1], sc);
        const introFrac = isCont ? 0.0 : 0.16;
        const nFloors = Math.max(1, (house3D.floorGroups && house3D.floorGroups.length) || 1);
        const tFloor = clamp(parseInt(sc.floor, 10) || 1, 1, nFloors);
        const stops = (typeof extractSpokenRoomStops === 'function') ? extractSpokenRoomStops(sc, tFloor) : [];
        if (stops.length > 0) {
          const segDur = (dur * (1 - introFrac)) / stops.length;
          stops.forEach((rm, sIdx) => {
            const stTime = acc + dur * introFrac + sIdx * segDur;
            if (sIdx > 0 || !isCont) {
              scheduleSfxOnContext(oac, master, Math.max(acc + 0.12, stTime - 0.03), 'whoosh_deep', baseSfx * 0.55, sfxBus);
              sfxEventsScheduled++;
            }
            scheduleSfxOnContext(oac, master, stTime + 0.05, 'room_pop', baseSfx * 0.85, sfxBus);
            sfxEventsScheduled++;
          });
        }
      }

      acc += dur;
    });
  }

  // 3. Looping Background Music (BGM) with Auto-Ducking & Smooth Fade-In / Fade-Out
  if (state.bgmBuffer && state.bgmVolume > 0.005) {
    const bgmSrc = oac.createBufferSource();
    bgmSrc.buffer = state.bgmBuffer;
    bgmSrc.loop = true;
    const bgmGain = oac.createGain();
    const baseBgm = state.audioBuffer ? (state.bgmVolume * 0.80) : (state.bgmVolume * 1.20);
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

  const rendered = await oac.startRendering();
  rendered._sfxEventsScheduled = sfxEventsScheduled;
  rendered._hasVoice = !!state.audioBuffer;
  rendered._hasBgm = !!(state.bgmBuffer && state.bgmVolume > 0.005);
  return rendered;
}

async function pickSupportedAudioConfig(numberOfChannels, sampleRate) {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
  // Prefer AAC (mp4a.40.2 — universal iOS/TikTok/macOS/Windows), fall back cleanly to Opus in MP4 (Linux Chrome / software WebCodecs)
  const candidates = [
    { muxerCodec: 'aac', label: 'AAC', frameSize: 1024, cfg: { codec: 'mp4a.40.2', numberOfChannels, sampleRate, bitrate: 128000 } },
    { muxerCodec: 'opus', label: 'Opus', frameSize: 960, cfg: { codec: 'opus', numberOfChannels, sampleRate, bitrate: 128000 } }
  ];
  for (const cand of candidates) {
    try {
      const sup = await AudioEncoder.isConfigSupported(cand.cfg);
      if (sup && sup.supported) return cand;
    } catch (e) {}
  }
  return null;
}

async function encodeAudioBufferToTrack(audioBuf, muxer, audioCodecPlan) {
  if (!audioCodecPlan || typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return false;

  let encError = null;
  const encoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: err => { encError = err; console.error('AudioEncoder error:', err); }
  });
  encoder.configure(audioCodecPlan.cfg);

  const chCount = audioBuf.numberOfChannels;
  const sr = audioBuf.sampleRate;
  const totalSamples = audioBuf.length;
  const frameChunk = audioCodecPlan.frameSize || 1024;

  for (let offset = 0; offset < totalSamples; offset += frameChunk) {
    if (encError) throw encError;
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
  if (encError) throw encError;
  return true;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function exportMp41080p(opts = {}) {
  if (state.isExporting) return null;
  stopPlayback();

  const wrap = document.getElementById('exportProgressWrap');
  const fill = document.getElementById('exportProgressFill');
  const txt = document.getElementById('exportProgressText');
  const btn = document.getElementById('btnExportVideo');

  const hasWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
  const Mp4MuxerLib = await resolveMp4Muxer();

  if (!hasWebCodecs || !Mp4MuxerLib) {
    setExportStatus('⚠️ Hãy mở bằng <b>Chrome / Edge / Safari 16.4+</b> để xuất chuẩn MP4 1080p (không dùng WebM).');
    showToast('Cần Chrome / Edge / Safari mới nhất để xuất MP4!');
    return null;
  }

  const fps = opts.fps || getExportFps();
  const bitrate = opts.bitrate || getExportBitrate();
  const vConfig = await pickSupportedH264Config(fps, bitrate);
  if (!vConfig) {
    setExportStatus('⚠️ Không tìm thấy bộ mã hóa H.264 phù hợp trên thiết bị này.');
    return null;
  }

  state.isExporting = true;
  if (btn) btn.disabled = true;
  if (wrap) wrap.classList.remove('hidden');
  if (fill) fill.style.width = '0%';

  try {
    if (typeof ensureCanvasFontsLoaded === 'function') {
      await ensureCanvasFontsLoaded();
    }
    if (txt) txt.textContent = 'Đang trộn giọng thoại & SFX nền (15–20%)...';
    setExportStatus('⏳ Bước 1/3: Đang trộn giọng thoại + SFX nền + nhạc nền BGM (48kHz Stereo)...');
    let mixedAudio = null;
    let audioCodecPlan = null;
    const exportDurFinal = state.totalDuration + (Number(state.exportTailPad) || 0.7);

    try {
      mixedAudio = await renderMixedAudioOffline(exportDurFinal);
      if (mixedAudio) {
        audioCodecPlan = await pickSupportedAudioConfig(mixedAudio.numberOfChannels, mixedAudio.sampleRate);
      }
    } catch (e) {
      console.warn('Audio offline mix warning:', e);
      audioCodecPlan = null;
    }

    const target = new Mp4MuxerLib.ArrayBufferTarget();
    const muxerOpts = {
      target,
      video: { codec: 'avc', width: W, height: H },
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset'
    };
    if (audioCodecPlan && mixedAudio) {
      muxerOpts.audio = {
        codec: audioCodecPlan.muxerCodec,
        numberOfChannels: mixedAudio.numberOfChannels,
        sampleRate: mixedAudio.sampleRate
      };
    }
    const muxer = new Mp4MuxerLib.Muxer(muxerOpts);

    let encErr = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: e => { encErr = e; }
    });
    videoEncoder.configure(vConfig);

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

    if (txt) txt.textContent = 'Đang hoàn tất H.264 & nén âm thanh...';
    await videoEncoder.flush();
    videoEncoder.close();

    let audioEncodedOk = false;
    if (audioCodecPlan && mixedAudio) {
      setExportStatus(`⏳ Bước 3/3: Đang nén âm thanh ${audioCodecPlan.label} (Giọng thoại + SFX) & đóng gói MP4 Fast-Start...`);
      audioEncodedOk = await encodeAudioBufferToTrack(mixedAudio, muxer, audioCodecPlan);
    }

    muxer.finalize();
    const mp4Blob = new Blob([target.buffer], { type: 'video/mp4' });
    const filename = `${slugify((state.houseCode || 'nha') + '_' + state.seriesTag)}_v14_${fps}fps.mp4`;

    if (!opts.skipDownload) {
      const url = URL.createObjectURL(mp4Blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 20000);
    }

    // Compute audio peak telemetry
    let audioPeak = 0;
    if (mixedAudio) {
      const ch0 = mixedAudio.getChannelData(0);
      for (let i = 0; i < ch0.length; i += 64) {
        const a = Math.abs(ch0[i]);
        if (a > audioPeak) audioPeak = a;
      }
    }

    const mb = (mp4Blob.size / (1024 * 1024)).toFixed(2);
    const audioDetails = audioEncodedOk
      ? `${audioCodecPlan.label} (${mixedAudio._hasVoice ? 'Giọng thoại ✓' : 'Chưa có giọng'}${mixedAudio._sfxEventsScheduled ? ` + ${mixedAudio._sfxEventsScheduled} SFX ✓` : ''}${mixedAudio._hasBgm ? ' + BGM ✓' : ''})`
      : 'Chỉ hình';
    setExportStatus(`✅ Đã xuất thành công <b>${filename}</b> (${mb} MB • 1080×1920 • ${fps} FPS • H.264 + ${audioDetails}).`);
    showToast(`Đã xuất xong ${filename} (${mb} MB)!`);

    return {
      filename,
      sizeBytes: mp4Blob.size,
      totalFrames,
      fps,
      durationSec: exportDurFinal,
      audioEncodedOk,
      audioCodec: audioCodecPlan ? audioCodecPlan.label : null,
      hasVoice: !!(mixedAudio && mixedAudio._hasVoice),
      sfxEvents: (mixedAudio && mixedAudio._sfxEventsScheduled) || 0,
      hasBgm: !!(mixedAudio && mixedAudio._hasBgm),
      audioPeak: Math.round(audioPeak * 1000) / 1000,
      blob: mp4Blob
    };
  } catch (err) {
    setExportStatus(`⚠️ Lỗi xuất MP4: ${err.message || err}`);
    showToast(`Lỗi xuất MP4: ${err.message || err}`);
    return null;
  } finally {
    state.isExporting = false;
    if (btn) btn.disabled = false;
    if (wrap) wrap.classList.add('hidden');
    seekToTime(0);
  }
}
