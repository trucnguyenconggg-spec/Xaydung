/* NHÀ 2.5D STUDIO v13.3 — WEB AUDIO SFX, BGM AUTO-DUCKING & GEMINI AUDIO SYNC */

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
  const totalSec = getEffectiveAudioSec() / Math.max(0.5, speed);
  const weights = state.scenes.map(sc => {
    const wc = String(sc.voice || sc.title || '').trim().split(/\s+/).filter(Boolean).length;
    return Math.max(4, wc);
  });
  const sumW = weights.reduce((a, b) => a + b, 0);
  let used = 0;
  state.scenes.forEach((sc, i) => {
    if (i === state.scenes.length - 1) {
      sc.duration = clamp(Math.round((totalSec - used) * 10) / 10, 2.0, 25.0);
    } else {
      const d = Math.max(2.0, Math.round((totalSec * (weights[i] / sumW)) * 10) / 10);
      sc.duration = d;
      used += d;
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
    `✅ Đã nạp <b>${state.audioFileName}</b> (${(getEffectiveAudioSec() / getSelectedSpeed()).toFixed(1)}s). Bấm <b>🤖 AI Nghe Giọng Khớp Cảnh</b> để chia giây chuẩn xác hơn!`,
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
  const bus = ac.createGain();
  bus.gain.value = 1.0;
  bus.connect(dest);
  return bus;
}

function createPinkNoiseBuffer(ac, durSec = 0.5) {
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
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
    b6 = white * 0.115926;
  }
  return buf;
}

function scheduleSfxOnContext(ac, dest, startTime, type, vol = 0.8, bus = null) {
  const out = bus || dest;
  const t = Math.max(0, startTime);
  const v = clamp(vol, 0.01, 1.5);

  if (type === 'coin_rain' && state.customHookSfxBuffer) {
    const src = ac.createBufferSource();
    src.buffer = state.customHookSfxBuffer;
    const g = ac.createGain();
    g.gain.setValueAtTime(v * 0.85, t);
    src.connect(g); g.connect(out);
    src.start(t);
    return;
  }

  if (type === 'whoosh_deep') {
    const src = ac.createBufferSource();
    src.buffer = createPinkNoiseBuffer(ac, 0.42);
    const flt = ac.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.setValueAtTime(1.1, t);
    flt.frequency.setValueAtTime(220, t);
    flt.frequency.exponentialRampToValueAtTime(1050, t + 0.16);
    flt.frequency.exponentialRampToValueAtTime(190, t + 0.40);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(v * 0.45, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.41);
    src.connect(flt); flt.connect(g); g.connect(out);
    src.start(t); src.stop(t + 0.42);
    return;
  }

  if (type === 'build_thud' || type === 'stamp_slam') {
    const osc = ac.createOscillator();
    osc.type = 'triangle';
    const baseF = type === 'stamp_slam' ? 115 : 145;
    osc.frequency.setValueAtTime(baseF, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(v * 0.48, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + 0.26);
    return;
  }

  if (type === 'floor_lift') {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.34);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(v * 0.24, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + 0.38);
    return;
  }

  if (type === 'coin_rain') {
    [1318, 1760, 2093, 2637].forEach((freq, i) => {
      const dt = t + i * 0.075;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, dt);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.001, dt);
      g.gain.linearRampToValueAtTime(v * 0.16, dt + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, dt + 0.24);
      osc.connect(g); g.connect(out);
      osc.start(dt); osc.stop(dt + 0.26);
    });
    return;
  }

  if (type === 'cta_chime') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const dt = t + i * 0.06;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, dt);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.001, dt);
      g.gain.linearRampToValueAtTime(v * 0.18, dt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, dt + 0.65);
      osc.connect(g); g.connect(out);
      osc.start(dt); osc.stop(dt + 0.68);
    });
    return;
  }

  // Default: soft wood pop / tick (`room_pop`)
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, t);
  osc.frequency.exponentialRampToValueAtTime(240, t + 0.065);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(v * 0.28, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(g); g.connect(out);
  osc.start(t); osc.stop(t + 0.10);
}

function playLiveSfx(type) {
  if (!state.sfxEnabled || state.sfxVolume <= 0.01) return;
  const ac = ensureAudioCtx();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  scheduleSfxOnContext(ac, ac.destination, ac.currentTime + 0.01, type, state.sfxVolume);
}

function playAllDemoSfx() {
  const list = ['whoosh_deep', 'room_pop', 'build_thud', 'floor_lift', 'cta_chime'];
  list.forEach((s, i) => setTimeout(() => playLiveSfx(s), i * 380));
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

async function syncScenesWithGeminiAudio() {
  if (!state.audioFileRaw) {
    return showToast('Hãy nạp file giọng đọc (.mp3) trước!');
  }
  const keyEl = document.getElementById('geminiKeyInput');
  const modEl = document.getElementById('geminiModelSelect');
  const apiKey = keyEl ? keyEl.value.trim() : '';
  if (!apiKey) {
    showToast('Hãy dán Gemini API Key ở Tab 1 trước!');
    return;
  }
  const chosenModel = modEl ? modEl.value : 'gemini-3.5-flash-lite';
  const totalSec = getEffectiveAudioSec() / getSelectedSpeed();
  setAudioStatus(`⏳ Đang gửi file giọng (${totalSec.toFixed(1)}s) cho <b>${chosenModel}</b> nghe &amp; căn từng cảnh...`, false);
  try {
    const b64 = await fileToBase64(state.audioFileRaw);
    const mime = state.audioFileRaw.type || 'audio/mp3';
    const sceneSummaries = state.scenes.map((s, i) => `#${i + 1}: "${s.voice || s.title}"`).join('\n');
    const prompt = `Listen carefully to this Vietnamese voiceover (total effective duration: ${totalSec.toFixed(1)} seconds) and align these ${state.scenes.length} scenes in exact spoken order:\n${sceneSummaries}\nReturn ONLY JSON: { "durations": [d1, d2, ...] } where the sum of durations equals approximately ${totalSec.toFixed(1)}.`;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(chosenModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: b64 } }] }],
        generationConfig: { temperature: 0.1, responseMimeType: 'application/json' }
      })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    const rawText = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text) || '';
    const parsed = JSON.parse(rawText.replace(/```json|```/g, '').trim());
    if (!parsed || !Array.isArray(parsed.durations) || parsed.durations.length !== state.scenes.length) {
      throw new Error('Số cảnh trả về không khớp.');
    }
    parsed.durations.forEach((d, i) => {
      state.scenes[i].duration = clamp(Math.round((Number(d) || 4) * 10) / 10, 2.0, 25.0);
    });
    recalcTimeline();
    if (typeof renderSceneEditorList === 'function') renderSceneEditorList();
    setAudioStatus(`✅ AI đã nghe và căn khớp thời lượng cho cả <b>${state.scenes.length} cảnh</b> (${state.totalDuration.toFixed(1)}s)!`, true);
    showToast('AI đã căn khớp giọng đọc thành công!');
  } catch (err) {
    setAudioStatus(`⚠️ Lỗi AI nghe giọng (${err.message}). Đang dùng chia tự động theo số từ.`, true);
    autoSyncScenesByVoice(state.audioBuffer, getSelectedSpeed());
    if (typeof renderSceneEditorList === 'function') renderSceneEditorList();
  }
}
