/* NHÀ 3D AI STUDIO v14.0 — SUBTLE AUTO WEB AUDIO SFX (15–20% LEVEL), BGM & GEMINI AUDIO SYNC */

function ensureAudioCtx() {
  if (!state.audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    state.audioCtx = new AC();
  }
  return state.audioCtx;
}

function getSelectedSpeed() {
  const el = document.getElementById('voiceSpeed');
  return el ? clamp(parseFloat(el.value) || 1.0, 0.75, 1.5) : 1.0;
}

function estimateSpeechDuration(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return clamp(Math.round((words / 2.75 + 1.1) * 10) / 10, 3.0, 12.0);
}

function getEffectiveAudioSec() {
  if (!state.audioBuffer) return 0;
  if (state.audioManualTrimEnd > 0.2) {
    return Math.min(state.audioBuffer.duration, state.audioManualTrimEnd);
  }
  return state.audioEffectiveDur > 0.2 ? state.audioEffectiveDur : state.audioBuffer.duration;
}

function detectEffectiveAudioEnd(buffer) {
  if (!buffer) return 0;
  const ch = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const thresh = 0.012;
  let last = ch.length - 1;
  while (last > sr && Math.abs(ch[last]) < thresh) last--;
  return clamp((last / sr) + 0.18, 0.5, buffer.duration);
}

function setAudioStatus(html, ok = false) {
  if (dom.audioStatusBox) dom.audioStatusBox.innerHTML = html;
  if (dom.audioStatusPill) {
    dom.audioStatusPill.textContent = ok ? 'Đã nạp giọng ✓' : 'Chưa nạp giọng';
    dom.audioStatusPill.className = `pill ${ok ? 'pill-ok' : 'pill-warn'}`;
  }
}

function autoSyncScenesByVoice(buffer, speed = 1.0) {
  if (!buffer || !state.scenes.length) return;
  // Thời lượng THỰC sau khi áp dụng tốc độ phát = audioDuration / playbackRate
  const totalSec = Math.max(1.0, getEffectiveAudioSec() / Math.max(0.5, speed));
  const n = state.scenes.length;
  const hasHookPhoto = !!(state.introHouseImg || state.landPhotoImg || state.introVideoEl);

  // Tách thời gian nền cho ảnh Hook (~2.7s) & nhịp nhấc/hạ tầng (~0.45s) khi tổng thời lượng cho phép
  const baseExtras = state.scenes.map((sc, i) => {
    if (i === 0 && hasHookPhoto && typeof isHookLayout === 'function' && isHookLayout(sc.layout)) return 2.7;
    if (sc.layout === 'build_upper_floor' || sc.layout === 'exploded_floors') return 0.45;
    return 0;
  });
  const sumExtra = baseExtras.reduce((x, y) => x + y, 0);
  const extraScale = (totalSec > sumExtra + n * 1.2) ? 1.0 : Math.max(0, (totalSec * 0.35) / Math.max(0.01, sumExtra));
  const reserved = baseExtras.map(v => v * extraScale);
  const remainSec = Math.max(0.5, totalSec - reserved.reduce((x, y) => x + y, 0));

  const weights = state.scenes.map(sc => {
    const wc = String(sc.voice || sc.title || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(4, wc);
  });
  const sumW = weights.reduce((x, y) => x + y, 0);

  // Mốc thời gian tích lũy chính xác (không làm tròn rời từng cảnh -> không cộng dồn độ trễ)
  const rawDurs = state.scenes.map((_, i) => reserved[i] + remainSec * (weights[i] / sumW));
  const minD = Math.min(1.6, (totalSec / n) * 0.72);
  const clamped = rawDurs.map(d => Math.max(minD, d));
  const sumC = clamped.reduce((x, y) => x + y, 0);
  const k = totalSec / Math.max(0.01, sumC);

  let acc = 0;
  state.scenes.forEach((sc, i) => {
    if (i === n - 1) {
      sc.duration = Math.max(0.4, Math.round((totalSec - acc) * 1000) / 1000);
    } else {
      const d = Math.max(0.4, Math.round((clamped[i] * k) * 1000) / 1000);
      sc.duration = d;
      acc += d;
    }
  });
  recalcTimeline();
}

async function decodeAndAttachAudio(arrayBuf, name, rawFile = null) {
  const ac = ensureAudioCtx();
  if (!ac) throw new Error('Trình duyệt không hỗ trợ Web Audio API');
  const buf = await ac.decodeAudioData(arrayBuf.slice(0));
  state.audioBuffer = buf;
  state.audioFileRaw = rawFile;
  state.audioFileName = name || 'voice.mp3';
  state.audioEffectiveDur = detectEffectiveAudioEnd(buf);
  state.audioManualTrimEnd = 0;
  autoSyncScenesByVoice(buf, getSelectedSpeed());
  if (typeof renderSceneEditorList === 'function') renderSceneEditorList();
  setAudioStatus(
    `✅ Đã nạp giọng đọc <b>${state.audioFileName}</b> (${(getEffectiveAudioSec() / getSelectedSpeed()).toFixed(1)}s). Bấm <b>🤖 AI Nghe Giọng Khớp Cảnh</b> để căn giây chuẩn từng câu!`,
    true
  );
  showToast(`Đã nạp giọng đọc: ${state.audioFileName}`);
}

async function decodeAndAttachBgm(arrayBuf, name) {
  const ac = ensureAudioCtx();
  if (!ac) throw new Error('Trình duyệt không hỗ trợ Web Audio API');
  const buf = await ac.decodeAudioData(arrayBuf.slice(0));
  state.bgmBuffer = buf;
  state.bgmFileName = name || 'bgm.mp3';
  if (dom.bgmStatusBox) {
    dom.bgmStatusBox.innerHTML = `✅ Đã nạp nhạc nền: <b>${state.bgmFileName}</b> (${buf.duration.toFixed(1)}s) — tự lặp vòng &amp; hạ tiếng dưới giọng đọc.`;
  }
  updateReadinessChecklist();
  showToast(`Đã nạp nhạc nền: ${state.bgmFileName}`);
}

function stopLiveBgm() {
  if (state.bgmSource) {
    try { state.bgmSource.stop(); } catch (e) {}
    state.bgmSource = null;
  }
  state.bgmGainNode = null;
}

function startLiveBgm(offsetSec = 0) {
  stopLiveBgm();
  if (!state.bgmBuffer || state.bgmVolume <= 0.005) return;
  const ac = ensureAudioCtx();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  const src = ac.createBufferSource();
  src.buffer = state.bgmBuffer;
  src.loop = true;
  const gain = ac.createGain();
  const targetVol = state.audioBuffer ? state.bgmVolume * 0.85 : state.bgmVolume * 1.35;
  gain.gain.value = clamp(targetVol, 0.001, 0.5);
  src.connect(gain);
  gain.connect(ac.destination);
  const loopOff = state.bgmBuffer.duration > 0.2 ? (offsetSec % state.bgmBuffer.duration) : 0;
  src.start(0, loopOff);
  state.bgmSource = src;
  state.bgmGainNode = gain;
}

function resolveSceneSfx(sc) {
  if (!sc) return 'room_pop';
  if (sc.sfx && sc.sfx !== 'auto') return sc.sfx;
  if (sc.layout === 'budget_hook') return 'coin_rain';
  if (typeof isHookLayout === 'function' && isHookLayout(sc.layout)) return 'whoosh_deep';
  if (sc.layout === 'build_floor1' || sc.layout === 'build_upper_floor' || sc.layout === 'ending_assemble') return 'build_thud';
  if (sc.layout === 'exploded_floors' || sc.layout === 'ending_elevator') return 'floor_lift';
  if (sc.layout === 'ending_cost_hero') return 'stamp_slam';
  if (sc.layout === 'final_house_reveal' || sc.layout === 'price_cta') return 'cta_chime';
  return 'room_pop';
}

function buildSfxBus(ac, dest) {
  // Subtle warm low-pass shelf on SFX bus so synth cues never sound harsh or pierce speech
  const bus = ac.createGain();
  bus.gain.value = 1.0;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 4600;
  lp.Q.value = 0.6;
  bus.connect(lp);
  lp.connect(dest);
  return bus;
}

function createPinkNoiseBuffer(ac, durSec = 0.45) {
  const len = Math.max(1, Math.floor(ac.sampleRate * durSec));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.14, -1, 1);
    b6 = white * 0.115926;
  }
  return buf;
}

// Calibrated Architectural SFX Synthesizer:
// Normalized internally so `vol = 0.18` (18% default) genuinely produces clean 15–20%
// background level directly under voiceover — audible & tactile without masking speech!
function scheduleSfxOnContext(ac, dest, startTime, type, vol = 0.18, bus = null) {
  const out = bus || dest;
  const t = Math.max(0, startTime);
  const v = clamp(vol, 0.005, 0.85);

  if (type === 'coin_rain' && state.customHookSfxBuffer) {
    const src = ac.createBufferSource();
    src.buffer = state.customHookSfxBuffer;
    const g = ac.createGain();
    g.gain.setValueAtTime(v * 0.95, t);
    src.connect(g); g.connect(out);
    src.start(t);
    return;
  }

  // 1. Scene transition Whoosh (silky filtered pink-noise breeze)
  if (type === 'whoosh_deep') {
    const src = ac.createBufferSource();
    src.buffer = createPinkNoiseBuffer(ac, 0.38);
    const flt = ac.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.setValueAtTime(1.15, t);
    flt.frequency.setValueAtTime(240, t);
    flt.frequency.exponentialRampToValueAtTime(1150, t + 0.14);
    flt.frequency.exponentialRampToValueAtTime(210, t + 0.36);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(v * 0.92, t + 0.11);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.37);
    src.connect(flt); flt.connect(g); g.connect(out);
    src.start(t); src.stop(t + 0.38);
    return;
  }

  // 2. Floor / Wall assembly soft architectural thud (`build_thud` / `stamp_slam`)
  if (type === 'build_thud' || type === 'stamp_slam') {
    const osc = ac.createOscillator();
    osc.type = 'triangle';
    const baseF = type === 'stamp_slam' ? 128 : 155;
    osc.frequency.setValueAtTime(baseF, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.19);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(v * 0.98, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.22);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + 0.23);

    // Subtle crisp architectural wood-settle transient
    const click = ac.createOscillator();
    click.type = 'sine';
    click.frequency.setValueAtTime(420, t);
    click.frequency.exponentialRampToValueAtTime(160, t + 0.045);
    const cg = ac.createGain();
    cg.gain.setValueAtTime(0.0005, t);
    cg.gain.linearRampToValueAtTime(v * 0.35, t + 0.005);
    cg.gain.exponentialRampToValueAtTime(0.0005, t + 0.055);
    click.connect(cg); cg.connect(out);
    click.start(t); click.stop(t + 0.06);
    return;
  }

  // 3. Floor separation / lift (`floor_lift`)
  if (type === 'floor_lift') {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(540, t + 0.30);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0005, t);
    g.gain.linearRampToValueAtTime(v * 0.72, t + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 0.34);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + 0.36);
    return;
  }

  // 4. Budget shimmer (`coin_rain`)
  if (type === 'coin_rain') {
    [1046.5, 1318.5, 1568.0, 2093.0].forEach((freq, i) => {
      const dt = t + i * 0.068;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, dt);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0005, dt);
      g.gain.linearRampToValueAtTime(v * 0.45, dt + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, dt + 0.22);
      osc.connect(g); g.connect(out);
      osc.start(dt); osc.stop(dt + 0.24);
    });
    return;
  }

  // 5. Final CTA warm architectural chime (`cta_chime`)
  if (type === 'cta_chime') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const dt = t + i * 0.055;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, dt);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0005, dt);
      g.gain.linearRampToValueAtTime(v * 0.46, dt + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0005, dt + 0.56);
      osc.connect(g); g.connect(out);
      osc.start(dt); osc.stop(dt + 0.58);
    });
    return;
  }

  // 6. Default: crisp subtle label pop (`room_pop`)
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(640, t);
  osc.frequency.exponentialRampToValueAtTime(340, t + 0.065);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0005, t);
  g.gain.linearRampToValueAtTime(v * 0.78, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0005, t + 0.085);
  osc.connect(g); g.connect(out);
  osc.start(t); osc.stop(t + 0.095);
}

function playLiveSfx(type, scale = 1.0) {
  if (!state.sfxEnabled || state.sfxVolume <= 0.005) return;
  const ac = ensureAudioCtx();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  const bus = buildSfxBus(ac, ac.destination);
  scheduleSfxOnContext(ac, ac.destination, ac.currentTime + 0.01, type, state.sfxVolume * scale, bus);
}

function playAllDemoSfx() {
  const list = ['whoosh_deep', 'build_thud', 'room_pop', 'floor_lift', 'cta_chime'];
  list.forEach((s, i) => setTimeout(() => playLiveSfx(s), i * 360));
}

async function toggleMicRecording() {
  const btn = document.getElementById('btnRecordMic');
  if (state.isRecordingMic && state.micRecorder) {
    state.micRecorder.stop();
    state.isRecordingMic = false;
    if (btn) btn.textContent = '🎙️ Thu giọng';
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    state.micChunks = [];
    const rec = new MediaRecorder(stream);
    rec.ondataavailable = e => { if (e.data.size > 0) state.micChunks.push(e.data); };
    rec.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(state.micChunks, { type: rec.mimeType || 'audio/webm' });
      try {
        await decodeAndAttachAudio(await blob.arrayBuffer(), 'mic-voice.webm', blob);
      } catch (err) {
        showToast('Không giải mã được giọng thu: ' + err.message);
      }
    };
    rec.start();
    state.micRecorder = rec;
    state.isRecordingMic = true;
    if (btn) btn.textContent = '⏹ Dừng thu';
    showToast('Đang thu âm giọng đọc...');
  } catch (err) {
    showToast('Không mở được micro: ' + err.message);
  }
}

function resolveAudioMimeType(fileObj) {
  const rawType = String((fileObj && fileObj.type) || '').toLowerCase();
  if (rawType && rawType !== 'application/octet-stream') {
    if (rawType === 'audio/mp3' || rawType === 'audio/x-mp3') return 'audio/mpeg';
    if (rawType === 'audio/x-wav') return 'audio/wav';
    if (rawType === 'audio/x-m4a') return 'audio/mp4';
    return rawType;
  }
  const name = String((fileObj && fileObj.name) || '').toLowerCase();
  if (name.endsWith('.wav')) return 'audio/wav';
  if (name.endsWith('.m4a') || name.endsWith('.mp4')) return 'audio/mp4';
  if (name.endsWith('.ogg')) return 'audio/ogg';
  if (name.endsWith('.webm')) return 'audio/webm';
  if (name.endsWith('.aac')) return 'audio/aac';
  return 'audio/mpeg';
}

async function syncScenesWithGeminiAudio() {
  if (!state.audioFileRaw) {
    return showToast('Hãy nạp file giọng đọc (.mp3 / .wav) trước!');
  }
  const keyEl = document.getElementById('geminiKeyInput');
  const modEl = document.getElementById('geminiModelSelect');
  const apiKey = keyEl ? keyEl.value.trim() : '';
  if (!apiKey) {
    showToast('Hãy dán Gemini API Key ở Bước 1 trước!');
    return;
  }
  const AUDIO_SYNC_MODELS = ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-helium', 'gemini-4-hydrogen'];
  const rawSel = modEl ? modEl.value : GEMINI_DEFAULT_MODEL;
  const chosenModel = (rawSel && !/^gemini-(?:1\.5|2\.0|2\.5)/i.test(rawSel)) ? rawSel : GEMINI_DEFAULT_MODEL;
  const totalSec = getEffectiveAudioSec() / getSelectedSpeed();
  setAudioStatus(`⏳ Đang gửi file giọng (${totalSec.toFixed(1)}s) cho <b>${chosenModel}</b> nghe &amp; căn từng cảnh...`, false);
  try {
    const b64 = await fileToBase64(state.audioFileRaw);
    const mime = resolveAudioMimeType(state.audioFileRaw);
    const sceneSummaries = state.scenes.map((s, i) => `#${i + 1}: "${s.voice || s.title}"`).join('\n');
    const prompt = `Listen carefully to this Vietnamese voiceover (total effective duration: ${totalSec.toFixed(1)} seconds) and align these ${state.scenes.length} scenes in exact spoken order:\n${sceneSummaries}\nReturn ONLY JSON: { "durations": [d1, d2, ...] } where the sum of durations equals approximately ${totalSec.toFixed(1)}.`;

    const { parsed, modelUsed } = await callGeminiJsonApi({
      apiKey,
      model: chosenModel,
      fallbackModels: AUDIO_SYNC_MODELS,
      parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: b64 } }],
      temperature: 0.1,
      onStatus: msg => setAudioStatus(msg, false)
    });

    if (!parsed || !Array.isArray(parsed.durations) || parsed.durations.length !== state.scenes.length) {
      throw new Error('Số cảnh trả về không khớp.');
    }
    parsed.durations.forEach((d, i) => {
      state.scenes[i].duration = clamp(Math.round((Number(d) || 4) * 10) / 10, 2.0, 25.0);
    });
    recalcTimeline();
    if (typeof renderSceneEditorList === 'function') renderSceneEditorList();
    setAudioStatus(`✅ AI (${modelUsed}) đã nghe và căn khớp thời lượng cho cả <b>${state.scenes.length} cảnh</b> (${state.totalDuration.toFixed(1)}s)!`, true);
    showToast(`AI (${modelUsed}) đã căn khớp giọng đọc thành công!`);
  } catch (err) {
    setAudioStatus(`⚠️ AI nghe giọng tạm bận (${err.message}). Đã tự động chuyển sang chia khớp theo số từ.`, true);
    autoSyncScenesByVoice(state.audioBuffer, getSelectedSpeed());
    if (typeof renderSceneEditorList === 'function') renderSceneEditorList();
  }
}
