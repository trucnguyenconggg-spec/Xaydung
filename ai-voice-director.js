/* NHÀ 3D AI STUDIO v14.0 — VOICEOVER-TO-3D GEMINI AI DIRECTOR
   1-Step Workflow: Paste Vietnamese Voiceover -> Gemini JSON -> Full 3D House + Scenes + Effects + Cost + CTA */

const SAMPLE_VOICEOVER_VI = `Đất 5 nhân 20 mét xây nhà phố 3 tầng hiện đại sao cho vừa đậu được ô tô 7 chỗ vừa sáng thoáng từng góc?
Tầng 1 phía trước chừa sân đậu xe 7 chỗ rộng rãi, bước vào là phòng khách sang trọng liên thông cầu thang và giếng trời giữa nhà.
Phía sau là khu bếp ăn rộng thoáng, một nhà vệ sinh cuối nhà và sân sau giúp lấy sáng từ giếng trời và tạo luồng gió đối lưu mát mẻ xuyên suốt tầng trệt.
Lên tầng 2 bố trí Phòng ngủ 1 phía trước có ban công đón nắng và Phòng ngủ 2 phía sau yên tĩnh, khu WC được xếp đồng trục đường ống kỹ thuật thẳng hàng từ tầng 1 lên tầng 3 giúp tối ưu thi công và dễ bảo trì.
Lên tầng 3 phía trước là sân thượng và phòng thờ trang nghiêm, phía sau là Phòng ngủ 3 cùng sân phơi thông gió cực thoáng.
Tổng dự toán tham khảo mẫu nhà này khoảng 2,1 tỷ đồng, trong đó phần thô 1,1 tỷ, hoàn thiện 650 triệu và nội thất 350 triệu.
Comment N520 bên dưới để nhận miễn phí bản vẽ kích thước chi tiết và list thiết bị hoàn thiện nhé!`;

/* ==========================================================================
   RESILIENT GEMINI API CALLER (STABLE 3.x MODELS + AUTO 404 & LISTMODELS FALLBACK)
   ========================================================================== */
async function discoverLiveGeminiModels(apiKey) {
  try {
    const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!resp.ok) return [];
    const data = await resp.json();
    const list = Array.isArray(data.models) ? data.models : [];
    const usable = list
      .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(name => /^gemini-/i.test(name) && !/embedding|tts|image|imagen|veo|live|audio-preview|transcribe/i.test(name));

    // Prioritize active stable Flash / Helium models (exclude deprecated 1.5/2.0/2.5-flash)
    const activeUsable = usable.filter(name => !/^gemini-(?:1\.5|2\.0|2\.5-flash$)/i.test(name));
    const listToSort = activeUsable.length ? activeUsable : usable;
    listToSort.sort((a, b) => {
      const score = n => {
        let s = 0;
        if (/flash|helium|hydrogen/i.test(n)) s += 50;
        if (/^gemini-3\.6-flash$/i.test(n)) s += 38;
        else if (/^gemini-3\.5-flash-lite$/i.test(n)) s += 36;
        else if (/^gemini-3\.8-flash$/i.test(n)) s += 34;
        else if (/^gemini-helium$/i.test(n)) s += 32;
        else if (/^gemini-4-hydrogen$/i.test(n)) s += 30;
        if (/preview|exp/i.test(n)) s -= 12;
        return s;
      };
      return score(b) - score(a);
    });
    return listToSort;
  } catch (e) {
    return [];
  }
}

function safeParseGeminiJson(rawText) {
  let cleaned = String(rawText || '').trim();
  // Strip markdown code fences if any
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    // Attempt extracting outermost JSON object or array
    const firstObj = cleaned.indexOf('{');
    const lastObj = cleaned.lastIndexOf('}');
    if (firstObj >= 0 && lastObj > firstObj) {
      return JSON.parse(cleaned.slice(firstObj, lastObj + 1));
    }
    const firstArr = cleaned.indexOf('[');
    const lastArr = cleaned.lastIndexOf(']');
    if (firstArr >= 0 && lastArr > firstArr) {
      return JSON.parse(cleaned.slice(firstArr, lastArr + 1));
    }
    throw e;
  }
}

const geminiDelayMs = ms => new Promise(resolve => setTimeout(resolve, ms));

async function callGeminiJsonApi({ apiKey, model, fallbackModels, systemInstruction, parts, temperature = 0.15, onStatus, retryDelayMs = 2000 }) {
  const key = String(apiKey || '').trim();
  if (!key) throw new Error('Thiếu Gemini API Key');

  const fallbackPool = Array.isArray(fallbackModels) && fallbackModels.length
    ? fallbackModels
    : ((typeof GEMINI_MODEL_FALLBACKS !== 'undefined' && Array.isArray(GEMINI_MODEL_FALLBACKS))
      ? GEMINI_MODEL_FALLBACKS
      : ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-helium', 'gemini-4-hydrogen']);
  const baseCandidates = [model, ...fallbackPool]
    .filter((v, idx, arr) => v && arr.indexOf(v) === idx);

  const payloadObj = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature,
      responseMimeType: 'application/json'
    }
  };
  if (systemInstruction) {
    payloadObj.systemInstruction = { parts: [{ text: systemInstruction }] };
  }
  const payloadBody = JSON.stringify(payloadObj);

  let triedDiscovery = false;
  let lastErr = '';
  const attemptsLog = [];

  for (let i = 0; i < baseCandidates.length; i++) {
    const m = baseCandidates[i];
    if (i > 0 && typeof onStatus === 'function') {
      onStatus(`🔄 Tự động chuyển sang model dự phòng <b>${m}</b>...`);
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(key)}`;
    let shouldTryNextModel = false;

    // Each model gets 1 initial try + 1 automatic retry after 2 seconds on 503/429/5xx/network hiccups!
    for (let attempt = 1; attempt <= 2; attempt++) {
      let resp = null;
      let netErr = null;
      try {
        resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payloadBody
        });
      } catch (fe) {
        netErr = fe;
      }

      if (netErr) {
        attemptsLog.push(`${m}#${attempt}:network`);
        lastErr = `Lỗi mạng (${m}): ${netErr.message || netErr}`;
        if (attempt === 1) {
          if (typeof onStatus === 'function') {
            onStatus(`⏳ Kết nối tới <b>${m}</b> bị gián đoạn, tự động thử lại sau 2 giây...`);
          }
          await geminiDelayMs(retryDelayMs);
          continue;
        }
        shouldTryNextModel = true;
        break;
      }

      if (resp.ok) {
        const data = await resp.json();
        const cand = data && data.candidates && data.candidates[0];
        const partsOut = cand && cand.content && cand.content.parts ? cand.content.parts : [];
        const text = partsOut.map(p => p.text || '').join('').trim();
        if (!text) {
          attemptsLog.push(`${m}#${attempt}:empty`);
          lastErr = `Model ${m} trả về phản hồi rỗng.`;
          if (attempt === 1) {
            await geminiDelayMs(retryDelayMs);
            continue;
          }
          shouldTryNextModel = true;
          break;
        }
        const parsed = safeParseGeminiJson(text);
        attemptsLog.push(`${m}#${attempt}:ok`);
        return { parsed, modelUsed: m, attemptsLog };
      }

      const errTxt = await resp.text();
      attemptsLog.push(`${m}#${attempt}:${resp.status}`);
      lastErr = `HTTP ${resp.status} (${m}): ${errTxt.slice(0, 220)}`;

      // Auth / permission errors fail fast immediately
      if (resp.status === 401 || resp.status === 403) {
        throw new Error(`API Key không hợp lệ hoặc bị giới hạn quyền (${resp.status}).`);
      }

      // 503 (Overloaded/Unavailable), 429 (Rate limit/Quota), 500/502/504 -> retry 1x after 2s, then fallback to next model!
      if (resp.status === 503 || resp.status === 429 || resp.status === 500 || resp.status === 502 || resp.status === 504) {
        if (attempt === 1) {
          const reason = resp.status === 503 ? 'đang quá tải (503)' : (resp.status === 429 ? 'chạm giới hạn tốc độ (429)' : `tạm lỗi (${resp.status})`);
          if (typeof onStatus === 'function') {
            onStatus(`⏳ Model <b>${m}</b> ${reason}, tự động thử lại sau 2 giây...`);
          }
          await geminiDelayMs(retryDelayMs);
          continue;
        }
        shouldTryNextModel = true;
        break;
      }

      // 404 or unsupported model -> append suggested or live-discovered models and move immediately to next model
      if (resp.status === 404 || /not found|not supported/i.test(errTxt)) {
        const sug = errTxt.match(/models\/(gemini-[a-zA-Z0-9._-]+)/);
        if (sug && sug[1] && !baseCandidates.includes(sug[1])) {
          baseCandidates.splice(i + 1, 0, sug[1]);
        }
        shouldTryNextModel = true;
        break;
      }

      // Other 400 bad request errors: do not spin forever
      throw new Error(lastErr);
    }

    if (shouldTryNextModel) {
      if (i === baseCandidates.length - 1 && !triedDiscovery) {
        triedDiscovery = true;
        if (typeof onStatus === 'function') onStatus('⏳ Đang tự dò thêm model dự phòng khả dụng cho API Key của bạn...');
        const liveModels = await discoverLiveGeminiModels(key);
        liveModels.forEach(lm => {
          if (!baseCandidates.includes(lm)) baseCandidates.push(lm);
        });
      }
      continue;
    }
    break;
  }

  throw new Error(lastErr || 'Không kết nối được tới Gemini API.');
}

/* ==========================================================================
   STRICT SYSTEM PROMPT FOR VOICEOVER-TO-3D ARCHITECTURAL JSON GENERATION
   ========================================================================== */
const VOICE_TO_3D_SYSTEM_PROMPT = `Bạn là Kiến trúc sư trưởng & Đạo diễn video 3D chuyên nghiệp cho ứng dụng "Nhà 3D AI Studio".
Nhiệm vụ của bạn: Đọc kỹ LỜI THOẠI TIẾNG VIỆT của người dùng và trả về ĐÚNG 1 ĐỐI TƯỢNG JSON HỢP LỆ (không markdown, không giải thích ngoài JSON) khớp 100% cấu trúc dữ liệu scene của ứng dụng.

QUY TẮC CỐT LÕI — BẮT BUỘC TUÂN THỦ 100%:
1. KHỚP TUYỆT ĐỐI LỜI THOẠI ↔ VẬT THỂ 3D & NHÃN PHÒNG:
   - Nếu lời thoại nói "đậu xe 7 chỗ", "sân đậu xe", "đỗ ô tô", "gara" -> PHẢI dựng phòng có key: "parking", label: "Sân đậu xe 7 chỗ" (hoặc đúng cụm từ thoại) và house.parkingMode: "car" (hoặc "car_bikes" nếu có nhắc xe máy). TUYỆT ĐỐI KHÔNG dựng "koi_pond" (hồ cá Koi) trừ khi lời thoại nhắc rõ "hồ cá" hoặc "cá Koi"!
   - Nếu lời thoại nói "sân sau" -> PHẢI dùng key: "backyard", đặt ở cuối nhà (z: 0.00) và ghi label: "Sân sau". TUYỆT ĐỐI KHÔNG dùng key "terrace" hay ghi nhãn "Ban công"!
   - Nếu lời thoại nói "sân phơi" / "giặt phơi" -> PHẢI dùng key: "laundry", label: "Sân phơi" (hoặc "Giặt phơi").
   - Nếu lời thoại nói "giếng trời" -> dùng key: "atrium" (hoặc kết hợp cạnh "stairs"), label: "Giếng trời".
   - Đánh số "Phòng ngủ 1", "Phòng ngủ 2", "Phòng ngủ 3", "Phòng ngủ Master" CHÍNH XÁC 100% theo đúng thứ tự xuất hiện trong lời thoại (dùng các key: "bedroom1", "bedroom2", "bedroom3", "master").
   - Mỗi tầng trong "floorLayouts" CHỈ là DANH SÁCH PHÒNG theo thứ tự từ MẶT TIỀN (phía trước) → PHÍA SAU nhà, mỗi phần tử chỉ có { "key", "label" }. TUYỆT ĐỐI KHÔNG tự bịa tọa độ x/z/w/d hay diện tích từng phòng — phần mềm sẽ tự chia mặt bằng sao cho tổng diện tích các phòng đúng bằng (rộng × sâu) của tầng. Mỗi phòng chỉ xuất hiện 1 lần; số lượng phòng trên mỗi tầng phải thực tế với bề rộng đất (đất hẹp 4m thì không quá 5 phòng/tầng).
   - Chỉ đưa vào các thông số được lời thoại nói rõ (ví dụ sân trước, sân sau, số phòng ngủ); không tự thêm phòng không được nhắc.
   - Nếu thoại có "tum": "floors" = số tầng + 1 (tum là tầng trên cùng, có floorLayouts riêng gồm Sân thượng/Phòng thờ/Phòng ngủ/Sân phơi... đúng theo thoại).
   - "houseCode": chép ĐÚNG NGUYÊN VĂN mã sau từ "Comment" trong lời thoại (ví dụ "Comment 5x15" -> "5x15"), KHÔNG tự đổi sang dạng N515, KHÔNG thêm dấu ngoặc [].
   - "floorLabel": ghi đúng số tầng theo lời thoại, ví dụ "2 TẦNG 1 TUM"; "floors" là số tầng xây dựng thực (không đếm tum/sân thượng thành 1 tầng thứ 3 nếu thoại nói "tum"). TUYỆT ĐỐI KHÔNG tự đổi "2 tầng" thành "3 tầng".
   - Các key phòng hợp lệ DUY NHẤT: "parking", "koi_pond", "garden", "lobby", "living", "stairs", "atrium", "kitchen", "backyard", "master", "bedroom1", "bedroom2", "bedroom3", "wc1", "wc2", "lounge", "common", "laundry", "terrace".

2. TỰ ĐỘNG BẬT HIỆU ỨNG PHÂN TÍCH KIẾN TRÚC 3D TRONG TỪNG CẢNH:
   Mỗi phần tử trong "scenes" phải có object "effects": { "airflow": boolean, "sunbeams": boolean, "plumbing": boolean }:
   - Bật "airflow": true khi câu thoại của cảnh nhắc tới thông gió, đối lưu, luồng gió, gió mát, sân sau, sân phơi, thoáng khí.
   - Bật "sunbeams": true khi câu thoại nhắc tới giếng trời, lấy sáng, ánh sáng tự nhiên, nắng tự nhiên, thông tầng.
   - Bật "plumbing": true khi câu thoại nhắc tới trục WC, đường ống nước, hộp kỹ thuật, WC thẳng hàng / đồng trục.

3. TỰ ĐỘNG TRÍCH XUẤT BẢNG DỰ TOÁN & MÃ NHÀ CTA:
   - Trích xuất chính xác tổng kinh phí và 3 hạng mục (Phần thô / Hoàn thiện / Nội thất) từ lời thoại vào "costBreakdown": { "total": "...", "items": ["Phần thô: ...", "Hoàn thiện: ...", "Nội thất: ..."] }. Nếu lời thoại có nhắc dự toán/chi phí, BẮT BUỘC tạo 1 cảnh có layout: "ending_cost_hero" với specs chính là 3 hạng mục dự toán đó.
   - Trích xuất mã nhà (ví dụ: N520, NP3T, BT815...) từ lời thoại; nếu thoại chưa nêu mã nhà, tự tạo mã ngắn gọn theo kích thước (VD: đất 5x20 -> "N520").
   - Đặt CTA cuối theo đúng mẫu: "Comment MÃ NHÀ bên dưới — Nhận miễn phí Bản vẽ kích thước & List thiết bị hoàn thiện". TUYỆT ĐỐI KHÔNG ghi chữ "ZALO:" hay số điện thoại giả.

4. CHIA CẢNH KHỚP NGUYÊN VĂN LỜI THOẠI:
   - Chia toàn bộ lời thoại thành 6–9 cảnh mạch lạc, theo đúng thứ tự người đọc nói. Trường "voice" của các cảnh ghép lại phải chứa trọn vẹn lời thoại gốc của người dùng.
   - Cảnh 1 dùng 1 trong các hook: "hero_photo_hook" | "size_challenge_hook" | "budget_hook" | "compare_split_hook".
   - Các cảnh giới thiệu từng tầng dùng: "build_floor1" (tầng 1), "room_tour" (đi tiếp trên cùng tầng), "build_upper_floor" (khi lên tầng 2, tầng 3). Đặt "floor" đúng số tầng (1..3) và "tourStops" là mảng các key phòng có thật trên tầng đó theo ĐÚNG THỨ TỰ câu thoại nhắc đến!
   - Cảnh kết dự toán/tổng thể dùng "ending_cost_hero" (nếu có dự toán) hoặc "exploded_floors" / "ending_assemble" / "ending_elevator".
   - Cảnh cuối cùng dùng "final_house_reveal" (hoặc "price_cta").
   - "layout" hợp lệ: "hero_photo_hook", "budget_hook", "size_challenge_hook", "compare_split_hook", "build_floor1", "room_tour", "build_upper_floor", "exploded_floors", "ending_assemble", "ending_elevator", "ending_cost_hero", "final_house_reveal", "price_cta".
   - "camera" hợp lệ: "auto", "walkthrough", "front_to_back", "top_down_zoom", "low_hero", "orbit_180", "orbit_arc", "top_to_iso", "zoom_in", "zoom_out", "pan_lr".
   - "transition" hợp lệ: "morph_cross", "zoom_punch", "whip_pan", "wipe_glow", "flash_cut".
   - "sfx" hợp lệ: "auto", "whoosh_deep", "coin_rain", "build_thud", "floor_lift", "room_pop", "stamp_slam", "cta_chime".
   - "title" <= 7 từ IN HOA sắc gọn; "subtitle" <= 11 từ; "specs" đúng 3 mục ngắn gọn.
   - CẤM ngắt/viết tiêu đề, phụ đề bắt đầu bằng liên từ cụt (VÀ, VỚI, HOẶC, NHƯNG, CÙNG, ...) hoặc kết thúc lửng (ví dụ "VÀ BẾP MỞ"). Mỗi tiêu đề/phụ đề phải là cụm từ trọn nghĩa, ngắn, tự nhiên (ví dụ "PHÒNG KHÁCH & BẾP MỞ").
   - MỌI phòng được nhắc tên trong lời thoại (ví dụ "phòng ngủ số 3", "phòng thờ", "WC") phải xuất hiện trong "tourStops" của ĐÚNG 1 cảnh (không thiếu, không lặp ở 2 cảnh, không nhảy cóc), để camera dừng lại và hiện nhãn phòng đó.

CẤU TRÚC JSON BẮT BUỘC TRẢ VỀ:
{
  "house": {
    "landWidth": 5,
    "landDepth": 20,
    "floors": 2,
    "floorLabel": "2 TẦNG 1 TUM",
    "roofStyle": "flat",
    "parkingMode": "car",
    "houseCode": "N520",
    "seriesTag": "NHÀ PHỐ 5×20M • 2 TẦNG 1 TUM"
  },
  "costBreakdown": {
    "total": "2,1 TỶ",
    "items": ["Phần thô: 1,1 Tỷ", "Hoàn thiện: 650 Triệu", "Nội thất: 350 Triệu"]
  },
  "cta": {
    "houseCode": "N520",
    "label": "NHẬN MIỄN PHÍ BẢN VẼ & LIST THIẾT BỊ",
    "text": "Comment N520 bên dưới — Nhận miễn phí Bản vẽ kích thước & List thiết bị hoàn thiện"
  },
  "floorLayouts": {
    "1": [
      { "key": "parking", "label": "Sân đậu xe 7 chỗ" },
      { "key": "living", "label": "Phòng khách" }
    ],
    "2": [],
    "3": []
  },
  "scenes": [
    {
      "layout": "size_challenge_hook",
      "floor": 1,
      "targetRoom": "all",
      "tourStops": [],
      "camera": "top_to_iso",
      "transition": "morph_cross",
      "sfx": "whoosh_deep",
      "effects": { "airflow": false, "sunbeams": false, "plumbing": false },
      "title": "NHÀ PHỐ 5×20M 3 TẦNG",
      "subtitle": "ĐẬU Ô TÔ 7 CHỖ • SÁNG THOÁNG TỪNG GÓC",
      "highlight": "MỔ XẺ CÔNG NĂNG CHI TIẾT",
      "stamp": "MẪU CHUẨN",
      "specs": ["Đất 5×20m", "3 Tầng Full", "Sân đậu xe 7 chỗ"],
      "voice": "...",
      "duration": 5.0
    }
  ]
}`;

/* ==========================================================================
   DETERMINISTIC SPEECH-TO-3D POST-VALIDATOR & STATE APPLICATOR
   ========================================================================== */
function sanitizeFloorRooms(rawRooms, floorNum, fullVoiceLower) {
  if (!Array.isArray(rawRooms) || !rawRooms.length) return [];
  const wantsParking = /(đậu xe|đỗ xe|ô tô|7 chỗ|4 chỗ|gara|sân xe)/i.test(fullVoiceLower);
  const wantsKoi = /(hồ cá|cá koi|hồ koi)/i.test(fullVoiceLower);
  const wantsBackyard = /(sân sau)/i.test(fullVoiceLower);

  const cleaned = rawRooms.map(r => {
    let k = ROOM_CATALOG[r.key] ? r.key : 'living';
    let lbl = String(r.label || (ROOM_CATALOG[k] && ROOM_CATALOG[k].label) || 'Phòng').trim();
    const rx = clamp(Number(r.x) || 0, 0, 0.92);
    const rz = clamp(Number(r.z) || 0, 0, 0.92);
    const rw = clamp(Number(r.w) || 0.35, 0.10, 1.0 - rx);
    const rd = clamp(Number(r.d) || 0.25, 0.08, 1.0 - rz);
    const cz = rz + rd * 0.5;

    // Guard 1: NEVER spawn Koi pond if voice asks for car parking and does NOT mention Koi!
    if (floorNum === 1 && k === 'koi_pond' && !wantsKoi) {
      k = wantsParking ? 'parking' : 'garden';
      if (/koi|hồ cá/i.test(lbl)) lbl = wantsParking ? 'Sân đậu xe' : 'Sân trước';
    }
    if (floorNum === 1 && wantsParking && !wantsKoi && (k === 'garden') && cz >= 0.65 && /xe|ô tô|gara/i.test(lbl)) {
      k = 'parking';
    }

    // Guard 2: Rear outdoor space on Floor 1 MUST be 'backyard' ("Sân sau"), NEVER "Ban công"!
    if (floorNum === 1 && (k === 'terrace' || k === 'garden' || /sân sau/i.test(lbl)) && (cz < 0.32 || /sân sau/i.test(lbl))) {
      k = 'backyard';
      if (!/sân sau/i.test(lbl)) lbl = 'Sân sau';
    }
    if (floorNum === 1 && k === 'backyard' && /ban công/i.test(lbl)) {
      lbl = 'Sân sau';
    }

    // Guard 3: Laundry / Sân phơi
    if (/sân phơi|giặt phơi/i.test(lbl)) {
      k = 'laundry';
    }

    // Guard 4: Giếng trời
    if (/giếng trời/i.test(lbl) && k !== 'stairs' && k !== 'backyard') {
      k = 'atrium';
    }

    // Guard 5: Explicit bedroom numbering from label
    if (/phòng ngủ\s*(?:số\s*)?3\b/i.test(lbl)) k = 'bedroom3';
    else if (/phòng ngủ\s*(?:số\s*)?2\b/i.test(lbl)) k = 'bedroom2';
    else if (/phòng ngủ\s*(?:số\s*)?1\b/i.test(lbl)) k = 'bedroom1';
    else if (/master|ngủ lớn/i.test(lbl)) k = 'master';

    return {
      key: k,
      label: simplifyRoomName(lbl, k, floorNum),
      x: Math.round(rx * 1000) / 1000,
      z: Math.round(rz * 1000) / 1000,
      w: Math.round(rw * 1000) / 1000,
      d: Math.round(rd * 1000) / 1000
    };
  });

  // Ensure Floor 1 has a parking room if voice explicitly requested car parking and none exists
  if (floorNum === 1 && wantsParking && !cleaned.some(r => r.key === 'parking')) {
    const frontRoom = cleaned.find(r => (r.z + r.d * 0.5) >= 0.68 && (r.key === 'garden' || r.key === 'koi_pond' || r.key === 'lobby'));
    if (frontRoom) {
      frontRoom.key = 'parking';
      frontRoom.label = /7 chỗ/i.test(fullVoiceLower) ? 'Sân đậu xe 7 chỗ' : 'Sân đậu xe ô tô';
    }
  }

  // Ensure Floor 1 backyard has exact label "Sân sau" if mentioned
  if (floorNum === 1 && wantsBackyard) {
    cleaned.forEach(r => {
      if (r.key === 'backyard' && !/sân sau/i.test(r.label)) r.label = 'Sân sau';
    });
  }

  // Deterministic layout: ignore AI geometry, keep ONLY the ordered room list (front -> back)
  const hasCoords = rawRooms.every(r => r && r.z !== undefined);
  const ordered = cleaned.map((r, i) => ({ r, i, c: r.z + r.d * 0.5 }));
  if (hasCoords) ordered.sort((a, b) => (b.c - a.c) || (a.i - b.i));
  const seenKeys = new Set();
  const list = [];
  ordered.forEach(o => {
    const k = o.r.key;
    if (seenKeys.has(k) && k !== 'wc1' && k !== 'wc2') return; // mỗi phòng chỉ 1 lần
    seenKeys.add(k);
    list.push({ key: k, label: o.r.label });
  });
  const laid = computeDeterministicFloorLayout(list, state.landWidth, state.landDepth);
  if (laid.length) return laid;
  return cleaned;
}

function applyAiVoice3DResult(parsed, originalVoiceover) {
  const voiceLower = String(originalVoiceover || '').toLowerCase();
  const house = parsed.house || {};

  // 1. House dimensions, floors, roof & parkingMode
  const lw = clamp(Number(house.landWidth) || state.landWidth || 5, 3.5, 25);
  const ld = clamp(Number(house.landDepth) || state.landDepth || 20, 6, 35);
  let fl = clamp(parseInt(house.floors, 10) || state.floors || 2, 1, 3);
  const validRoofs = ['flat', 'shed_wood', 'japanese', 'thai', 'terrace'];
  const roofStyle = validRoofs.includes(house.roofStyle) ? house.roofStyle : 'flat';

  let parkingMode = ['car', 'car_bikes', 'bikes', 'empty'].includes(house.parkingMode) ? house.parkingMode : 'car';
  if (/(ô tô|7 chỗ|4 chỗ|đậu xe|đỗ xe|gara)/i.test(voiceLower)) {
    parkingMode = /xe máy/i.test(voiceLower) ? 'car_bikes' : 'car';
  } else if (/xe máy/i.test(voiceLower)) {
    parkingMode = 'bikes';
  }

  // Số tầng hiển thị: ưu tiên đúng lời thoại ("2 tầng 1 tum"), không tự đổi thành 3 tầng
  const mFl = voiceLower.match(/(\d|một|hai|ba|bốn)\s*tầng\s*(?:và\s*)?(?:(\d|một)\s*)?(tum|lửng|sân thượng)?/);
  const numMap = { 'một': 1, 'hai': 2, 'ba': 3, 'bốn': 4 };
  if (mFl) {
    const n = numMap[mFl[1]] || parseInt(mFl[1], 10) || fl;
    if (mFl[3] && fl <= n) fl = clamp(n + 1, 1, 3); // tầng tum/lửng là tầng trên cùng có đủ phòng để camera dừng
    state.floorLabel = `${n} TẦNG` + (mFl[3] ? ` ${mFl[2] ? (numMap[mFl[2]] || mFl[2]) : 1} ${mFl[3].toUpperCase()}` : '');
  } else {
    state.floorLabel = String(house.floorLabel || '').replace(/zalo\s*:?/gi, '').trim().toUpperCase().slice(0, 24);
  }
  state.landWidth = lw;
  state.landDepth = ld;
  state.floors = fl;
  state.roofStyle = roofStyle;
  state.parkingMode = parkingMode;

  // 2. House Code & CTA (ZERO "ZALO:"!)
  // Mã Comment lấy ĐÚNG 100% từ lời thoại (giữ nguyên chữ hoa/thường), chỉ khi thoại không có mới dùng mã AI/tự tạo
  const spoken = String(originalVoiceover || '').match(/comment\s*(?:mã\s*)?[\[\(]?\s*([A-Za-z0-9][A-Za-z0-9-]{1,11})/i);
  const rawCode = spoken ? spoken[1] : ((parsed.cta && parsed.cta.houseCode) || house.houseCode || `N${Math.round(lw)}${Math.round(ld)}`);
  const houseCode = String(rawCode).trim().replace(/[^A-Za-z0-9-]/g, '').slice(0, 12) || `N${Math.round(lw)}${Math.round(ld)}`;
  state.houseCode = houseCode;
  state.seriesTag = String((mFl ? `NHÀ ${lw}×${ld}M • ${getFloorLabel()}` : '') || house.seriesTag || `NHÀ ${lw}×${ld}M • ${getFloorLabel()} HIỆN ĐẠI`).replace(/zalo\s*:?/gi, '').trim().slice(0, 46);
  state.ctaLabel = String((parsed.cta && parsed.cta.label) || 'NHẬN MIỄN PHÍ BẢN VẼ & LIST THIẾT BỊ').replace(/zalo\s*:?/gi, '').trim().slice(0, 44);
  const aiCtaText = String((parsed.cta && parsed.cta.text) || '').replace(/[\[\]]/g, '').replace(/zalo\s*:?/gi, '').trim();
  state.nextTopic = (!spoken && aiCtaText && aiCtaText.includes(houseCode)) ? aiCtaText : buildDefaultCtaText(houseCode);

  // 3. Cost Breakdown (Phần thô / Hoàn thiện / Nội thất)
  const cb = parsed.costBreakdown || {};
  const cbItems = Array.isArray(cb.items) && cb.items.length
    ? cb.items.map(s => String(s).trim()).filter(Boolean).slice(0, 3)
    : ['Phần thô: 50%', 'Hoàn thiện: 35%', 'Nội thất: 15%'];
  state.costBreakdown = {
    total: String(cb.total || '').trim(),
    items: cbItems
  };

  // 4. Floor Layouts (1..N) with strict speech-to-3D post-validation
  const rawLayouts = parsed.floorLayouts || {};
  state.floorLayouts = { 1: [], 2: [], 3: [] };
  state.aiSourceFlags = { 1: false, 2: false, 3: false };
  for (let f = 1; f <= fl; f++) {
    const rooms = sanitizeFloorRooms(rawLayouts[String(f)] || rawLayouts[f], f, voiceLower);
    if (rooms.length) {
      state.floorLayouts[f] = rooms;
      state.aiSourceFlags[f] = true;
    }
  }

  // Cross-floor strict bedroom deduplication (ensures Phòng ngủ 1, 2, 3 NEVER duplicate keys, names, or photos!)
  const usedBedKeys = new Set();
  const bedOrder = ['bedroom1', 'bedroom2', 'bedroom3', 'master'];
  for (let f = 1; f <= fl; f++) {
    const rms = state.floorLayouts[f] || [];
    rms.forEach(r => {
      if (r.key === 'master' || r.key === 'bedroom1' || r.key === 'bedroom2' || r.key === 'bedroom3') {
        if (usedBedKeys.has(r.key)) {
          const nextFree = bedOrder.find(bk => !usedBedKeys.has(bk));
          if (nextFree) {
            r.key = nextFree;
            const numMatch = nextFree.match(/bedroom(\d)/);
            r.label = numMatch ? `Phòng ngủ ${numMatch[1]}` : 'Phòng ngủ Master';
          }
        }
        usedBedKeys.add(r.key);
      }
    });
  }

  // 5. Scenes with effects + exact speech-synced guardrails
  const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
  if (!rawScenes.length) {
    throw new Error('AI không trả về danh sách cảnh (scenes).');
  }

  if ((state.introHouseImg || state.landPhotoImg) && rawScenes[0] && ![ 'hero_photo_hook','budget_hook','size_challenge_hook','compare_split_hook' ].includes(rawScenes[0].layout)) rawScenes[0].layout = 'hero_photo_hook';
  enforceOneScenePerRoom(rawScenes, state.floorLayouts, voiceLower);
  if (mFl) {
    const fixFl = t => String(t || '').replace(/\b\d\s*TẦNG(?:\s*\d\s*(?:TUM|LỬNG|SÂN THƯỢNG))?/gi, m => (/^\d/.test(m) && m.trim()[0] !== state.floorLabel[0]) ? state.floorLabel : m);
    rawScenes.forEach(sc => {
      ['title', 'subtitle', 'highlight', 'stamp'].forEach(k => { if (sc[k]) sc[k] = fixFl(sc[k]); });
      if (Array.isArray(sc.specs)) sc.specs = sc.specs.map(fixFl);
    });
  }
  state.scenes = rawScenes.map((raw, idx) => {
    const sc = normalizeScene(raw, idx, rawScenes.length);
    // Strip any accidental "ZALO:" from highlight/subtitle
    sc.highlight = sc.highlight.replace(/zalo\s*:?/gi, '').trim();
    sc.subtitle = sc.subtitle.replace(/zalo\s*:?/gi, '').trim();

    // Merge AI-specified effects + keyword auto-detection
    const rawFx = (raw && typeof raw.effects === 'object' && raw.effects) ? raw.effects : {};
    const corpus = `${sc.voice} ${sc.title} ${sc.subtitle} ${(sc.specs || []).join(' ')}`;
    sc.effects = {
      airflow: !!(rawFx.airflow || (typeof ARCH_EFFECT_KEYWORDS !== 'undefined' && ARCH_EFFECT_KEYWORDS.airflow.test(corpus))),
      sunbeams: !!(rawFx.sunbeams || (typeof ARCH_EFFECT_KEYWORDS !== 'undefined' && ARCH_EFFECT_KEYWORDS.sunbeams.test(corpus))),
      plumbing: !!(rawFx.plumbing || (typeof ARCH_EFFECT_KEYWORDS !== 'undefined' && ARCH_EFFECT_KEYWORDS.plumbing.test(corpus)))
    };

    // Ensure ending_cost_hero uses the extracted costBreakdown items!
    if (sc.layout === 'ending_cost_hero' && state.costBreakdown.items.length >= 2) {
      sc.specs = state.costBreakdown.items.slice(0, 3);
    }
    return sc;
  });

  // Keep Auto effects active so scene-specific airflow/sunbeams/plumbing animate automatically!
  state.archEffects.auto = true;

  // Sync form inputs in DOM
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
  const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = !!v; };
  setVal('landWidthInput', state.landWidth);
  setVal('landDepthInput', state.landDepth);
  setVal('floorCountSelect', state.floors);
  setVal('roofStyleSelect', state.roofStyle);
  setVal('parkingModeSelect', state.parkingMode);
  setVal('houseCodeInput', state.houseCode);
  setVal('seriesTagInput', state.seriesTag);
  setVal('ctaLabelInput', state.ctaLabel);
  setVal('nextTopicInput', state.nextTopic);
  setChk('chkArchFxAuto', true);

  if (typeof extractExplicitRoomAreas === "function") {
    state.roomAreaOverrides = extractExplicitRoomAreas(originalVoiceover, state.scenes);
  }

  // Rebuild 3D model + Architectural Analysis Effects + Auto-assign 3–4 Featured Photos + Timeline + Preview
  rebuildParametricHouse();
  if (typeof syncFeaturedRoomPhotoKeys === 'function') syncFeaturedRoomPhotoKeys(true);
  updateBuilderSummary();
  updateHookButtonsUI();
  updateEndingButtonsUI();
  if (state.audioBuffer) {
    autoSyncScenesByVoice(state.audioBuffer, getSelectedSpeed());
  } else {
    recalcTimeline();
  }
  renderSceneEditorList();
  renderAiBuildSummary();
  if (typeof renderRoomPhotoGrid === 'function') renderRoomPhotoGrid();
  selectSceneForEdit(0, true);
}

function renderAiBuildSummary() {
  if (!dom.aiBuildSummary) return;
  const cap = typeof MAX_FEATURED_ROOM_PHOTOS !== 'undefined' ? MAX_FEATURED_ROOM_PHOTOS : 4;
  const featuredSet = new Set(Array.isArray(state.featuredPhotoKeys) ? state.featuredPhotoKeys : []);

  const fxCount = {
    airflow: state.scenes.filter(s => s.effects && s.effects.airflow).length,
    sunbeams: state.scenes.filter(s => s.effects && s.effects.sunbeams).length,
    plumbing: state.scenes.filter(s => s.effects && s.effects.plumbing).length
  };
  const fxBadges = [];
  if (fxCount.airflow) fxBadges.push(`💨 Luồng gió (${fxCount.airflow} cảnh)`);
  if (fxCount.sunbeams) fxBadges.push(`☀️ Tia nắng giếng trời (${fxCount.sunbeams} cảnh)`);
  if (fxCount.plumbing) fxBadges.push(`🔧 Trục ống WC (${fxCount.plumbing} cảnh)`);

  const costLine = (state.costBreakdown && state.costBreakdown.items && state.costBreakdown.items.length)
    ? `${state.costBreakdown.total ? `<b>${state.costBreakdown.total}</b> — ` : ''}${state.costBreakdown.items.join(' • ')}`
    : 'Chưa có dữ liệu dự toán';

  dom.aiBuildSummary.innerHTML = `
    <div class="ai-sum-grid">
      <div class="ai-sum-pill">📐 <b>${state.landWidth}×${state.landDepth}m</b> • ${state.floors} Tầng</div>
      <div class="ai-sum-pill">🎬 <b>${state.scenes.length} cảnh</b> (${state.totalDuration.toFixed(1)}s)</div>
      <div class="ai-sum-pill">🏷️ Mã nhà: <b>${state.houseCode}</b></div>
      <div class="ai-sum-pill">🖼️ Thẻ phối cảnh: <b>${featuredSet.size}/${cap}</b></div>
    </div>
    <div id="aiSummaryFloorsWrap" class="ai-sum-floors"></div>
    <div class="ai-photo-cap-note">💡 Đã tự gán ảnh <b>Phối Cảnh Thực Tế</b> mặc định cho tối đa <b>${cap} khu vực nổi bật</b> (★ sáng vàng). Bấm <b>★</b> để bật/tắt hoặc bấm <b>📷</b> cạnh mỗi phòng để thay ảnh từ máy trong 1 chạm.</div>
    <div class="ai-sum-meta"><b>Hiệu ứng 3D tự động:</b> ${fxBadges.length ? fxBadges.join(' · ') : 'Sẵn sàng bật thủ công hoặc theo từ khóa thoại'}</div>
    <div class="ai-sum-meta"><b>Dự toán trích xuất:</b> ${costLine}</div>
  `;

  const wrap = dom.aiBuildSummary.querySelector('#aiSummaryFloorsWrap');
  if (!wrap) return;

  for (let f = 1; f <= state.floors; f++) {
    const row = document.createElement('div');
    row.className = 'ai-floor-row';
    const lblEl = document.createElement('div');
    lblEl.className = 'ai-floor-lbl';
    lblEl.textContent = `Tầng ${f}`;
    row.appendChild(lblEl);

    const chips = document.createElement('div');
    chips.className = 'ai-room-chips';

    const rooms = getRoomsForFloor(f);
    rooms.forEach(rm => {
      const k = rm.key;
      const entry = (state.roomPhotos && state.roomPhotos[k]) ||
        (k === 'wc2' && state.roomPhotos && state.roomPhotos.wc1) || null;
      const isFeat = featuredSet.has(k);
      const isCustom = !!(state.roomPhotos && state.roomPhotos[k] && state.roomPhotos[k].isCustom);

      const chip = document.createElement('div');
      chip.className = `ai-room-chip ${isFeat ? 'is-featured' : ''} ${isCustom ? 'is-custom' : ''}`;
      chip.dataset.roomKey = k;

      const thumbHtml = (entry && entry.thumbUrl)
        ? `<img src="${entry.thumbUrl}" alt="${rm.label}" class="ai-room-thumb" />`
        : '';

      chip.innerHTML = `
        ${thumbHtml}
        <span class="ai-room-name">${rm.label}</span>
        <button type="button" class="ai-room-star-btn ${isFeat ? 'active' : ''}" title="${isFeat ? 'Đang bật thẻ Phối Cảnh Thực Tế (bấm để tắt)' : 'Bật thẻ Phối Cảnh Thực Tế (tối đa 4 phòng)'}">${isFeat ? '★' : '☆'}</button>
        <label class="ai-room-cam-btn" title="Chọn ảnh phối cảnh thực tế từ máy để thay đè (1 chạm)">
          📷
          <input type="file" accept="image/*" class="ai-room-file-inp" style="display:none;" />
        </label>
        ${isCustom ? '<button type="button" class="ai-room-reset-btn" title="Khôi phục ảnh mặc định">↺</button>' : ''}
      `;

      const starBtn = chip.querySelector('.ai-room-star-btn');
      if (starBtn) {
        starBtn.addEventListener('click', () => {
          if (typeof toggleFeaturedRoomPhoto === 'function') toggleFeaturedRoomPhoto(k, rm.label);
        });
      }
      const fileInp = chip.querySelector('.ai-room-file-inp');
      if (fileInp) {
        fileInp.addEventListener('change', async e => {
          const file = e.target.files && e.target.files[0];
          if (file && typeof replaceRoomPhotoFromFile === 'function') {
            await replaceRoomPhotoFromFile(k, file, rm.label);
          }
          e.target.value = '';
        });
      }
      const rstBtn = chip.querySelector('.ai-room-reset-btn');
      if (rstBtn) {
        rstBtn.addEventListener('click', () => {
          if (typeof restoreDefaultRoomPhoto === 'function') restoreDefaultRoomPhoto(k, rm.label);
        });
      }
      chips.appendChild(chip);
    });

    row.appendChild(chips);
    wrap.appendChild(row);
  }
}

async function generate3DFromVoiceover() {
  const keyEl = document.getElementById('geminiKeyInput');
  const modEl = document.getElementById('geminiModelSelect');
  const voiceEl = dom.voiceoverScriptInput || document.getElementById('voiceoverScriptInput');
  const btn = dom.btnAiBuildFromVoice || document.getElementById('btnAiBuildFromVoice');

  const apiKey = keyEl ? keyEl.value.trim() : '';
  const voiceText = voiceEl ? voiceEl.value.trim() : '';
  const chosenModel = modEl ? modEl.value : GEMINI_DEFAULT_MODEL;

  if (!apiKey) {
    showToast('Hãy dán Gemini API Key (AIzaSy...) ở Bước 1 trước!');
    if (keyEl) keyEl.focus();
    return;
  }
  if (!voiceText || voiceText.length < 20) {
    showToast('Hãy dán lời thoại tiếng Việt (tối thiểu 1–2 câu) vào ô thoại trước!');
    if (voiceEl) voiceEl.focus();
    return;
  }

  try { localStorage.setItem('nha25d_gemini_key', apiKey); } catch (e) {}
  state.voiceoverText = voiceText;
  state.geminiModel = chosenModel;

  const setStatus = html => { if (dom.aiVoiceStatus) dom.aiVoiceStatus.innerHTML = html; };
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ AI đang phân tích thoại & dựng mô hình 3D...';
  }
  setStatus(`⏳ Đang gửi lời thoại tới <b>${chosenModel}</b> (JSON mode) để dựng mặt bằng, nhãn phòng, hiệu ứng 3D & dự toán...`);

  try {
    const userPrompt = `Dưới đây là toàn bộ lời thoại tiếng Việt của video kiến trúc 3D. Hãy phân tích chính xác 100% từng chi tiết và trả về JSON đầy đủ theo đúng quy tắc:\n\n"""\n${voiceText}\n"""`;

    // Bản vẽ mặt bằng (nếu có) → gửi kèm Gemini Vision để đọc vị trí phòng, cầu thang, WC, số đo
    const parts = [{ text: userPrompt }];
    const bpFloors = [1, 2, 3].filter(f => state.blueprintFiles && state.blueprintFiles[f]);
    for (const f of bpFloors) {
      try {
        const file = state.blueprintFiles[f];
        const b64 = await fileToBase64(file);
        parts.push({ text: `Ảnh bản vẽ mặt bằng TẦNG ${f} (đọc thứ tự phòng từ mặt tiền → phía sau, cầu thang, WC, số đo; áp dụng vào "floorLayouts" tầng ${f}):` });
        parts.push({ inline_data: { mime_type: file.type || 'image/jpeg', data: b64 } });
      } catch (be) { /* bỏ qua ảnh lỗi */ }
    }
    if (bpFloors.length) setStatus(`⏳ Đã đính kèm ${bpFloors.length} ảnh mặt bằng — Gemini Vision đang đọc bản vẽ & thoại...`);

    const { parsed, modelUsed } = await callGeminiJsonApi({
      apiKey,
      model: chosenModel,
      systemInstruction: VOICE_TO_3D_SYSTEM_PROMPT,
      parts,
      temperature: 0.12,
      onStatus: setStatus
    });

    if (modEl && modEl.value !== modelUsed) {
      // Ensure option exists if ListModels discovered a newer model
      if (![...modEl.options].some(o => o.value === modelUsed)) {
        const opt = document.createElement('option');
        opt.value = modelUsed;
        opt.textContent = `${modelUsed} (Tự nhận diện)`;
        modEl.appendChild(opt);
      }
      modEl.value = modelUsed;
      state.geminiModel = modelUsed;
    }

    applyAiVoice3DResult(parsed, voiceText);

    setStatus(`✅ <b>Dựng cảnh 3D hoàn tất bằng ${modelUsed}!</b> Đã tạo mô hình <b>${state.landWidth}×${state.landDepth}m (${state.floors} tầng)</b> với <b>${state.scenes.length} cảnh</b> khớp 100% thoại, hiệu ứng 3D & mã nhà <b>${state.houseCode}</b>.`);
    showToast(`AI đã dựng xong ${state.scenes.length} cảnh 3D từ lời thoại!`);

    // Smoothly guide user to Step 2 so they immediately see the summary & 3D preview
    if (typeof switchTab === 'function') switchTab('tab-scenes');
  } catch (err) {
    setStatus(`⚠️ <b>Không dựng được từ AI:</b> ${err.message || err}. Kiểm tra lại API Key hoặc thử lại.`);
    showToast(`Lỗi AI: ${err.message || err}`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✨ AI Dựng Cảnh 3D Từ Thoại';
    }
  }
}
