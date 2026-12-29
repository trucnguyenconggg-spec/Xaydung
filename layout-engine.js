/* ==========================================================================
   LAYOUT ENGINE (deterministic architectural math — zero AI geometry)
   1. Mọi tầng (T1, T2, T3/Tum) BẮT BUỘC giữ cố định lõi Cầu thang + Giếng trời
      ở giữa nhà (sâu 2.5m–3.0m), KHÔNG gộp vào phòng ngủ hay phòng thờ.
   2. WC KHÔNG BAO GIỜ rộng hết bề ngang nhà: rộng tối đa 1.6m–2.0m, sâu 2.0m–2.4m
      (diện tích thực 3.5m²–4.5m²), đặt nép gọn một bên cạnh bếp hoặc sảnh thang.
   3. Tổng chiều sâu các phân khu dọc trục nhà cộng lại ĐÚNG BẰNG chiều dài đất.
   Quy ước đầu ra: x,z,w,d chuẩn hoá 0..1; z = 0 là phía SAU, z = 1 là MẶT TIỀN.
   ========================================================================== */
const WALL_T = 0.11;

const ROOM_DEPTH_RULES = {
  parking:  { min: 4.2, w: 3.4 },
  garden:   { min: 1.6, w: 1.4 },
  koi_pond: { min: 1.8, w: 1.3 },
  lobby:    { min: 1.6, w: 1.1 },
  living:   { min: 3.4, w: 3.8 },
  kitchen:  { min: 2.8, w: 3.0 },
  stairs:   { min: 2.6, w: 0, fixed: 2.8 }, // lõi thang cố định 2.5m–3.0m
  atrium:   { min: 1.5, w: 0, fixed: 1.8 },
  backyard: { min: 1.4, w: 1.2 },
  master:   { min: 3.4, w: 3.4 },
  bedroom1: { min: 3.0, w: 3.2 },
  bedroom2: { min: 3.0, w: 3.0 },
  bedroom3: { min: 2.8, w: 2.8 },
  wc1:      { min: 2.0, w: 0, fixed: 2.2 },
  wc2:      { min: 2.0, w: 0, fixed: 2.2 },
  lounge:   { min: 2.6, w: 2.2 },
  common:   { min: 2.4, w: 1.8 },
  laundry:  { min: 1.6, w: 1.2 },
  terrace:  { min: 2.0, w: 2.0 }
};

function computeWcDims(landW) {
  const W = Math.max(3, Number(landW) || 5);
  // WC rộng tối đa 1.6m–2.0m (<= 42% bề ngang), sâu 2.0m–2.4m -> diện tích thực 3.5–4.5m²
  const wcW = Math.min(2.0, Math.max(1.6, Math.round(W * 0.36 * 10) / 10));
  const wcD = Math.min(2.4, Math.max(2.0, Math.round((4.0 / wcW) * 10) / 10));
  return { wcW, wcD, wcWf: Math.min(0.48, wcW / W) };
}

function layoutRuleFor(key, landW) {
  if (/^wc/.test(key)) {
    const { wcD } = computeWcDims(landW);
    return { min: wcD, w: 0, fixed: wcD };
  }
  return ROOM_DEPTH_RULES[key] || { min: 2.6, w: 2.0 };
}

// Đảm bảo MỌI tầng đều có lõi Cầu thang cố định ở giữa nhà (không bị gộp vào phòng ngủ/thờ)
function ensureCentralStairsCore(rooms) {
  const arr = rooms.map(r => ({ key: r.key, label: r.label }));
  if (!arr.some(r => r.key === 'stairs')) {
    const midIdx = Math.max(1, Math.floor(arr.length / 2));
    arr.splice(midIdx, 0, { key: 'stairs', label: 'Cầu thang & Giếng trời' });
  }
  return arr;
}

// Gom hàng thông minh: WC luôn nép gọn 1 bên (rộng 1.6–2.0m) cạnh sảnh thang / bếp / giếng trời / sân sau
function groupRoomsIntoRows(rooms, landW) {
  const { wcWf } = computeWcDims(landW);
  const rows = [];
  const isWc = r => r && /^wc/.test(r.key);
  const canPairWithWc = r => r && (r.key === 'stairs' || r.key === 'kitchen' || r.key === 'atrium' || r.key === 'backyard' || r.key === 'laundry');
  const canPairStairsAtrium = (a, b) => (a.key === 'stairs' && b.key === 'atrium') || (a.key === 'atrium' && b.key === 'stairs');

  for (let i = 0; i < rooms.length; i++) {
    const a = rooms[i];
    const b = rooms[i + 1];
    if (b && isWc(b) && canPairWithWc(a)) {
      rows.push([{ room: a, wf: 1 - wcWf, side: 'left' }, { room: b, wf: wcWf, side: 'right' }]);
      i++;
    } else if (b && isWc(a) && canPairWithWc(b)) {
      rows.push([{ room: b, wf: 1 - wcWf, side: 'left' }, { room: a, wf: wcWf, side: 'right' }]);
      i++;
    } else if (b && canPairStairsAtrium(a, b)) {
      const aIsStairs = a.key === 'stairs';
      rows.push([
        { room: a, wf: aIsStairs ? 0.62 : 0.38 },
        { room: b, wf: aIsStairs ? 0.38 : 0.62 }
      ]);
      i++;
    } else if (isWc(a)) {
      // WC đứng một mình: KHÔNG BAO GIỜ chiếm hết bề ngang nhà — nép gọn về bên phải (rộng 1.6–2.0m)
      rows.push([{ room: a, wf: wcWf, xOffset: 1 - wcWf }]);
    } else {
      rows.push([{ room: a, wf: 1 }]);
    }
  }
  return rows;
}

/**
 * @param {Array<{key:string,label:string}>} orderedRooms  phòng theo thứ tự TRƯỚC → SAU
 * @param {number} landW  bề ngang đất (m)
 * @param {number} landD  chiều sâu đất (m)
 * @returns {Array<{key,label,x,z,w,d,realW,realD,areaM2}>}
 */
function computeDeterministicFloorLayout(orderedRooms, landW, landD) {
  if (!Array.isArray(orderedRooms) || !orderedRooms.length) return [];
  const W = Math.max(3, Number(landW) || 5);
  const D = Math.max(6, Number(landD) || 15);

  const withCore = ensureCentralStairsCore(orderedRooms);
  const rows = groupRoomsIntoRows(withCore, W);

  // 1. Chiều sâu cơ sở mỗi hàng (lõi thang cố định 2.8m; WC cố định 2.0–2.4m)
  const info = rows.map(row => {
    const hasStairs = row.some(c => c.room.key === 'stairs');
    const hasOnlyWc = row.every(c => /^wc/.test(c.room.key));
    let minD = 0, fixed = 0, wt = 0;
    row.forEach(cell => {
      const r = layoutRuleFor(cell.room.key, W);
      minD = Math.max(minD, r.min);
      if (r.fixed) fixed = Math.max(fixed, r.fixed);
      wt = Math.max(wt, r.w);
    });
    if (hasStairs) { fixed = Math.min(3.0, Math.max(2.5, fixed || 2.8)); wt = 0; }
    if (hasOnlyWc) { fixed = computeWcDims(W).wcD; wt = 0; }
    return { minD, fixed, wt, isFixed: fixed > 0 && wt === 0 };
  });

  let depths = info.map(i => i.isFixed ? i.fixed : i.minD);
  const fixedSum = depths.reduce((a, d, i) => a + (info[i].isFixed ? d : 0), 0);
  const flexBase = depths.reduce((a, d, i) => a + (info[i].isFixed ? 0 : d), 0);
  const flexTarget = Math.max(1.2, D - fixedSum);

  if (flexTarget >= flexBase) {
    // 2. Chia phần dư cho các phòng linh hoạt theo trọng số (giữ nguyên lõi thang 2.5–3.0m & WC 2.0–2.4m!)
    const extra = flexTarget - flexBase;
    const totalW = info.reduce((a, i) => a + (i.isFixed ? 0 : i.wt), 0);
    if (totalW > 0) {
      depths = depths.map((d, i) => info[i].isFixed ? d : d + extra * (info[i].wt / totalW));
    } else {
      const flexCount = info.filter(i => !i.isFixed).length || 1;
      depths = depths.map((d, i) => info[i].isFixed ? d : d + extra / flexCount);
    }
  } else {
    // 3. Đất ngắn: co các phòng linh hoạt theo tỉ lệ để tổng = đúng D (vẫn giữ lõi thang >= 2.5m)
    const k = flexBase > 0 ? (flexTarget / flexBase) : 1;
    depths = depths.map((d, i) => info[i].isFixed ? d : Math.max(1.4, d * k));
    const curSum = depths.reduce((a, b) => a + b, 0);
    if (Math.abs(curSum - D) > 0.001) {
      const curFlex = depths.reduce((a, d, i) => a + (info[i].isFixed ? 0 : d), 0);
      if (curFlex > 0.5) {
        const k2 = (D - fixedSum) / curFlex;
        depths = depths.map((d, i) => info[i].isFixed ? d : d * k2);
      } else {
        depths = depths.map(d => d * D / curSum);
      }
    }
  }

  // 4. Làm tròn 0.1m sao cho tổng chiều sâu các hàng ĐÚNG BẰNG D (VD: 15.0m)
  depths = depths.map(d => Math.round(d * 10) / 10);
  const diffD = Math.round((D - depths.reduce((a, b) => a + b, 0)) * 10) / 10;
  if (Math.abs(diffD) >= 0.05) {
    let adjustIdx = info.findIndex(i => !i.isFixed);
    if (adjustIdx < 0) adjustIdx = depths.length - 1;
    depths[adjustIdx] = Math.round((depths[adjustIdx] + diffD) * 10) / 10;
  }

  // 5. Xuất toạ độ chuẩn hoá + số đo thực (realW, realD, areaM2 = realW * realD)
  const out = [];
  let cursorM = D; // mép trước = D
  rows.forEach((row, ri) => {
    const rowD = depths[ri];
    const zM = Math.max(0, Math.round((cursorM - rowD) * 100) / 100);
    let xc = 0;
    row.forEach((cell, ci) => {
      const isWcCell = /^wc/.test(cell.room.key);
      const xStart = cell.xOffset !== undefined ? cell.xOffset : xc;
      const wn = (cell.xOffset !== undefined) ? cell.wf : (ci === row.length - 1 ? (1 - xStart) : cell.wf);
      // Nếu WC ghép với bếp/thang cao hơn 2.4m -> khóa chiều sâu WC ở 2.0–2.4m để diện tích 3.5–4.5m²!
      const cellD = isWcCell ? Math.min(2.4, Math.max(2.0, rowD)) : rowD;
      const cellZM = isWcCell ? zM : zM;
      const realW = Math.round(wn * W * 10) / 10;
      const realD = Math.round(cellD * 10) / 10;
      const rawArea = realW * realD;
      const areaM2 = rawArea < 10 ? Math.round(rawArea * 10) / 10 : Math.round(rawArea);
      out.push({
        key: cell.room.key,
        label: cell.room.label,
        x: Math.round(xStart * 1000) / 1000,
        z: Math.round((cellZM / D) * 1000) / 1000,
        w: Math.round(wn * 1000) / 1000,
        d: Math.round((cellD / D) * 1000) / 1000,
        realW,
        realD,
        areaM2
      });
      xc = xStart + wn;
    });
    cursorM = zM;
  });
  return out;
}

// Kiểm tra: tổng diện tích các phòng ≈ rộng × sâu của tầng (sai số ≤ 2%).
function validateFloorAreaCoverage(rooms, landW, landD) {
  const total = (rooms || []).reduce((a, r) => a + r.w * r.d, 0);
  return { coverage: total, ok: Math.abs(total - 1) <= 0.02, areaM2: Math.round(total * landW * landD) };
}

// Mỗi phòng được nhắc trong thoại phải có ĐÚNG 1 cảnh dừng camera.
const ROOM_VOICE_PATTERNS = {
  parking:  /(sân trước|sân đậu xe|bãi đỗ xe|đậu xe|đỗ xe|ô tô|7 chỗ|4 chỗ|gara|sân xe)/i,
  garden:   /(sân trước|sân vườn|tiểu cảnh trước)/i,
  koi_pond: /(hồ cá|cá koi|hồ koi)/i,
  lobby:    /(sảnh đón|sảnh tam cấp)/i,
  living:   /(phòng khách|p\.\s*khách|sảnh khách)/i,
  stairs:   /(cầu thang)/i,
  atrium:   /(giếng trời)/i,
  kitchen:  /(phòng bếp|khu bếp|bếp\s*(?:&|và)?\s*bàn ăn|bếp|phòng ăn|bàn ăn)/i,
  wc1:      /(wc\s*1|wc chung|vệ sinh chung|wc|vệ sinh|toilet|nhà tắm)/i,
  wc2:      /(wc\s*2|wc riêng|vệ sinh riêng)/i,
  backyard: /(sân sau)/i,
  master:   /(phòng ngủ master|ngủ master|phòng ngủ lớn|pn\s*master)/i,
  bedroom1: /(phòng ngủ\s*(?:số\s*)?(?:1|một)|pn\s*1)\b/i,
  bedroom2: /(phòng ngủ\s*(?:số\s*)?(?:2|hai)|pn\s*2)\b/i,
  bedroom3: /(phòng ngủ\s*(?:số\s*)?(?:3|ba)|pn\s*3)\b/i,
  lounge:   /(sinh hoạt chung)/i,
  common:   /(phòng thờ|p\.\s*thờ)/i,
  laundry:  /(sân phơi|giặt phơi)/i,
  terrace:  /(sân thượng|ban công)/i
};

// Thứ tự chuẩn Tầng 1 từ trước ra sau: Sân trước/đậu xe -> Phòng khách -> Cầu thang & Giếng trời -> Bếp -> WC -> Sân sau
const FLOOR1_CANON_ORDER = ['parking', 'garden', 'koi_pond', 'lobby', 'living', 'stairs', 'atrium', 'kitchen', 'wc1', 'wc2', 'backyard'];

function sortStopsForScene(stopKeys, floorNum, sceneVoice) {
  const vc = String(sceneVoice || '');
  const canonIdx = k => {
    const idx = FLOOR1_CANON_ORDER.indexOf(k);
    return idx >= 0 ? idx : 99;
  };
  const posOf = k => {
    const pt = ROOM_VOICE_PATTERNS[k] || (k === 'wc2' ? ROOM_VOICE_PATTERNS.wc1 : null);
    const m = pt ? vc.match(pt) : null;
    return m ? m.index : 1e6;
  };
  const arr = [...stopKeys];
  arr.sort((a, b) => {
    const pa = posOf(a), pb = posOf(b);
    if (pa !== pb) return pa - pb;
    if (floorNum === 1) return canonIdx(a) - canonIdx(b);
    return 0;
  });
  // Guard Tầng 1: nếu có cả Sân trước/đậu xe và Phòng khách trong cùng cảnh nhưng thoại không nhắc Phòng khách trước Sân trước -> luôn giữ Sân trước trước Phòng khách
  if (floorNum === 1) {
    const frontKey = arr.find(k => k === 'parking' || k === 'garden' || k === 'koi_pond');
    const livIdx = arr.indexOf('living');
    const frIdx = frontKey ? arr.indexOf(frontKey) : -1;
    if (frIdx > livIdx && livIdx >= 0) {
      const pFront = posOf(frontKey), pLiv = posOf('living');
      if (pFront >= 1e6 || pFront <= pLiv) {
        arr.splice(frIdx, 1);
        arr.splice(livIdx, 0, frontKey);
      }
    }
  }
  return arr;
}

function enforceOneScenePerRoom(scenes, floorLayouts, voiceText) {
  if (!Array.isArray(scenes) || !scenes.length) return scenes;
  const claimed = new Set();
  scenes.forEach(sc => {
    const f = sc.floor || 1;
    const keys = new Set((floorLayouts[f] || []).map(r => r.key));
    const seen = [];
    (Array.isArray(sc.tourStops) ? sc.tourStops : []).forEach(k => {
      const kk = String(k);
      if (keys.has(kk) && !claimed.has(kk) && !seen.includes(kk)) { seen.push(kk); claimed.add(kk); }
    });
    sc.tourStops = sortStopsForScene(seen, f, sc.voice);
  });
  const voice = String(voiceText || '');
  [1, 2, 3].forEach(f => {
    (floorLayouts[f] || []).forEach(r => {
      const pat = ROOM_VOICE_PATTERNS[r.key] || (r.key === 'wc2' ? ROOM_VOICE_PATTERNS.wc1 : null);
      if (!pat || claimed.has(r.key) || !pat.test(voice)) return;
      const cand = scenes.filter(s => (s.floor || 1) === f && s.layout !== 'ending_cost_hero' && s.layout !== 'final_house_reveal' && s.layout !== 'price_cta');
      if (!cand.length) return;
      const best = cand.find(s => pat.test(String(s.voice || ''))) || (f === 1 && (r.key === 'parking' || r.key === 'garden') ? cand[0] : cand[cand.length - 1]);
      best.tourStops = sortStopsForScene((best.tourStops || []).concat(r.key), f, best.voice);
      claimed.add(r.key);
    });
  });
  return scenes;
}

// Đồng bộ 1 nguồn diện tích duy nhất: trích xuất số m² rõ ràng từ lời thoại hoặc specs chân trang
const ROOM_AREA_EXTRACTORS = [
  ['parking',  /(?:sân\s*trước|sân\s*đậu\s*xe|sân\s*xe|gara)[^.,;\n|]{0,28}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['garden',   /(?:sân\s*trước|sân\s*vườn)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['living',   /(?:phòng\s*khách|p\.\s*khách|\bkhách\b|\bpk\b)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['kitchen',  /(?:phòng\s*bếp|bếp\s*(?:&|và)?\s*bàn\s*ăn|bếp\s*ăn|khu\s*bếp|bếp)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['backyard', /(?:sân\s*sau)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['master',   /(?:phòng\s*ngủ\s*master|ngủ\s*master|pn\s*master|phòng\s*ngủ\s*lớn)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['bedroom1', /(?:phòng\s*ngủ\s*(?:số\s*)?(?:1|một)|p\.\s*ngủ\s*1|ngủ\s*1|pn\s*1)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['bedroom2', /(?:phòng\s*ngủ\s*(?:số\s*)?(?:2|hai)|p\.\s*ngủ\s*2|ngủ\s*2|pn\s*2)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['bedroom3', /(?:phòng\s*ngủ\s*(?:số\s*)?(?:3|ba)|p\.\s*ngủ\s*3|ngủ\s*3|pn\s*3)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['wc1',      /(?:wc\s*1|wc\s*chung|vệ\s*sinh\s*1|wc)[^.,;\n|]{0,20}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['wc2',      /(?:wc\s*2|wc\s*riêng|vệ\s*sinh\s*2)[^.,;\n|]{0,20}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['lounge',   /(?:sinh\s*hoạt\s*chung)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['common',   /(?:phòng\s*thờ|p\.\s*thờ|\bthờ\b)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['laundry',  /(?:sân\s*phơi|giặt\s*phơi)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi],
  ['terrace',  /(?:sân\s*thượng|ban\s*công)[^.,;\n|]{0,24}?(\d+(?:[.,]\d+)?)\s*(?:m²|m2|mét\s*vuông)/gi]
];

function extractExplicitRoomAreasFromText(text) {
  const out = {};
  const src = String(text || '');
  if (!src) return out;
  for (const [key, re] of ROOM_AREA_EXTRACTORS) {
    re.lastIndex = 0;
    const m = re.exec(src);
    if (m && m[1]) {
      const val = parseFloat(m[1].replace(',', '.'));
      if (val >= 2 && val <= 120) out[key] = Math.round(val * 10) / 10;
    }
  }
  return out;
}

function extractExplicitRoomAreas(voiceText, scenes) {
  const corpus = [String(voiceText || '')];
  if (Array.isArray(scenes)) {
    scenes.forEach(sc => {
      if (sc && Array.isArray(sc.specs)) corpus.push(sc.specs.join(' | '));
      if (sc && sc.voice) corpus.push(sc.voice);
    });
  }
  // Ưu tiên specs chân trang (chi tiết gọn) rồi đến lời thoại
  const fromVoice = extractExplicitRoomAreasFromText(String(voiceText || '') + ' ' + (Array.isArray(scenes) ? scenes.map(s => s.voice || '').join(' ') : ''));
  const fromSpecs = extractExplicitRoomAreasFromText(Array.isArray(scenes) ? scenes.map(s => (s.specs || []).join(' | ')).join(' | ') : '');
  return { ...fromVoice, ...fromSpecs };
}

function resolveRoomAreaDisplay(rm, sceneObj) {
  if (!rm) return { value: 0, exact: false };
  // 1. Ưu tiên diện tích ghi ngay trong specs/voice của cảnh hiện tại
  if (sceneObj) {
    const localSpecMap = extractExplicitRoomAreasFromText((sceneObj.specs || []).join(' | '));
    if (localSpecMap[rm.key] !== undefined) return { value: localSpecMap[rm.key], exact: true };
    const localVoiceMap = extractExplicitRoomAreasFromText(sceneObj.voice || '');
    if (localVoiceMap[rm.key] !== undefined) return { value: localVoiceMap[rm.key], exact: true };
  }
  // 2. Sau đó lấy từ bảng đồng bộ toàn video (state.roomAreaOverrides hoặc tự trích từ state.scenes/voiceoverText)
  const dynamicMap = extractExplicitRoomAreas(typeof state !== 'undefined' ? state.voiceoverText : '', typeof state !== 'undefined' ? state.scenes : []);
  const overrides = { ...((typeof state !== 'undefined' && state.roomAreaOverrides) || {}), ...dynamicMap };
  if (overrides[rm.key] !== undefined) return { value: overrides[rm.key], exact: true };
  // 3. Mặc định dùng diện tích từ layout 3D
  return { value: rm.areaM2, exact: false };
}

// Định dạng nhãn phòng 3D sạch: nếu tên phòng ĐÃ có số m² (VD "Phòng khách 20m²") thì KHÔNG nối thêm "• 20m²"
function formatRoomBadgeText(rm, sceneObj) {
  if (!rm) return '';
  const rawLbl = String(rm.label || '').trim();
  const upLbl = rawLbl.toUpperCase().replace(/(\d+(?:[.,]\d+)?)\s*M2\b/g, '$1M²');
  if (rm.key === 'stairs' || rm.key === 'atrium') return upLbl;
  if (/\d+(?:[.,]\d+)?\s*M[²2]/i.test(upLbl)) return upLbl;
  const ar = resolveRoomAreaDisplay(rm, sceneObj);
  if (!ar || !ar.value) return upLbl;
  return `${upLbl} • ${ar.exact ? '' : '~'}${ar.value}M²`;
}
