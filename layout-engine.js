/* ==========================================================================
   LAYOUT ENGINE (deterministic, no AI geometry)
   AI chỉ trả: kích thước đất, số tầng, danh sách phòng theo thứ tự TRƯỚC → SAU,
   và các thông số nêu rõ (sân trước, sân sau...). Mọi toạ độ x/z/w/d do hàm
   dưới đây tính: chia chiều sâu còn lại theo tỉ lệ, kích thước cầu thang/hành
   lang thực tế, trừ độ dày tường chuẩn, đảm bảo tổng diện tích = rộng × sâu.
   Quy ước đầu ra: x,z,w,d chuẩn hoá 0..1; z = 0 là phía SAU, z = 1 là MẶT TIỀN.
   ========================================================================== */
const WALL_T = 0.11; // độ dày tường chuẩn (m)

// min = chiều sâu tối thiểu (m); w = trọng số chia phần dư; fixed = chiều sâu cố định (m)
const ROOM_DEPTH_RULES = {
  parking:  { min: 5.2, w: 4.0 },
  garden:   { min: 1.6, w: 1.6 },
  koi_pond: { min: 1.8, w: 1.4 },
  lobby:    { min: 1.8, w: 1.2 },
  living:   { min: 3.6, w: 4.2 },
  kitchen:  { min: 3.0, w: 3.2 },
  stairs:   { min: 2.8, w: 0, fixed: 3.0 },
  atrium:   { min: 1.6, w: 1.0 },
  backyard: { min: 1.8, w: 1.6 },
  master:   { min: 3.6, w: 3.6 },
  bedroom1: { min: 3.2, w: 3.4 },
  bedroom2: { min: 3.2, w: 3.2 },
  bedroom3: { min: 3.2, w: 3.0 },
  wc1:      { min: 2.0, w: 0.8, fixed: 2.4 },
  wc2:      { min: 2.0, w: 0.8, fixed: 2.4 },
  lounge:   { min: 2.8, w: 2.6 },
  common:   { min: 2.6, w: 2.0 },
  laundry:  { min: 1.8, w: 1.2 },
  terrace:  { min: 2.0, w: 2.0 }
};

function layoutRuleFor(key, landW) {
  const r = ROOM_DEPTH_RULES[key] || { min: 2.6, w: 2.0 };
  // WC thực tế ≤ ~7m² khi đứng một mình: chiều sâu = 7 / bề ngang (kẹp 1.8–2.4m)
  if (/^wc/.test(key) && landW) {
    const d = Math.min(2.4, Math.max(1.8, 7.0 / landW));
    return { min: d, w: r.w, fixed: d };
  }
  return r;
}

// Gom hàng: cầu thang/giếng trời đi chung hàng với WC liền kề để không lãng phí chiều sâu.
function groupRoomsIntoRows(rooms, landW) {
  const rows = [];
  const canPair = (a, b) => landW >= 3.6 && (
    (a.key === 'stairs' && /^wc/.test(b.key)) || (/^wc/.test(a.key) && b.key === 'stairs') ||
    (a.key === 'stairs' && b.key === 'atrium') || (a.key === 'atrium' && b.key === 'stairs')
  );
  for (let i = 0; i < rooms.length; i++) {
    const a = rooms[i];
    const b = rooms[i + 1];
    if (b && canPair(a, b)) {
      const aIsStairs = a.key === 'stairs';
      rows.push([
        { room: a, wf: aIsStairs ? 0.55 : 0.45 },
        { room: b, wf: aIsStairs ? 0.45 : 0.55 }
      ]);
      i++;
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
 * @returns {Array<{key,label,x,z,w,d}>} toạ độ chuẩn hoá, phủ kín 100% (rộng × sâu)
 */
function computeDeterministicFloorLayout(orderedRooms, landW, landD) {
  if (!Array.isArray(orderedRooms) || !orderedRooms.length) return [];
  const W = Math.max(3, Number(landW) || 5);
  const D = Math.max(6, Number(landD) || 20);
  const usableD = D; // chiều sâu tổng, tường bao nằm trong khối đã chuẩn hoá
  const rows = groupRoomsIntoRows(orderedRooms, W);

  // 1. Chiều sâu cơ sở mỗi hàng
  const info = rows.map(row => {
    let minD = 0, fixed = 0, wt = 0;
    row.forEach(cell => {
      const r = layoutRuleFor(cell.room.key, W);
      minD = Math.max(minD, r.min);
      if (r.fixed) fixed = Math.max(fixed, r.fixed);
      wt = Math.max(wt, r.w);
    });
    return { minD, fixed, wt };
  });

  let depths = info.map(i => i.fixed || i.minD);
  const sumBase = depths.reduce((a, b) => a + b, 0);
  let extra = usableD - sumBase;

  if (extra > 0) {
    // 2. Chia phần dư theo tỉ lệ trọng số
    const totalW = info.reduce((a, i) => a + (i.fixed ? 0 : i.wt), 0);
    if (totalW > 0) {
      depths = depths.map((d, i) => info[i].fixed ? d : d + extra * (info[i].wt / totalW));
    } else {
      depths = depths.map(d => d + extra / depths.length);
    }
  } else if (extra < 0) {
    // 3. Thiếu chỗ: co các phòng không cố định theo tỉ lệ, không dưới 1.6m
    const flexSum = depths.reduce((a, d, i) => a + (info[i].fixed ? 0 : d), 0);
    const fixedSum = sumBase - flexSum;
    const target = Math.max(usableD - fixedSum, rows.length * 1.6);
    const k = flexSum > 0 ? target / flexSum : 1;
    depths = depths.map((d, i) => info[i].fixed ? d : Math.max(1.6, d * k));
  }

  // 4. Chuẩn hoá để tổng = đúng chiều sâu đất
  const total = depths.reduce((a, b) => a + b, 0);
  depths = depths.map(d => d * usableD / total);

  // 5. Xuất toạ độ: hàng đầu tiên ở MẶT TIỀN (z lớn)
  const out = [];
  let cursor = 1; // mép trước
  rows.forEach((row, ri) => {
    const dn = depths[ri] / usableD;
    const z = Math.max(0, cursor - dn);
    let xc = 0;
    row.forEach((cell, ci) => {
      const wn = ci === row.length - 1 ? 1 - xc : cell.wf;
      out.push({
        key: cell.room.key,
        label: cell.room.label,
        x: Math.round(xc * 1000) / 1000,
        z: Math.round(z * 1000) / 1000,
        w: Math.round(wn * 1000) / 1000,
        d: Math.round(dn * 1000) / 1000
      });
      xc += wn;
    });
    cursor = z;
  });
  // đóng khe hở làm tròn ở phía sau nhà
  if (out.length) {
    const lastRowZ = Math.min(...out.map(r => r.z));
    if (lastRowZ > 0 && lastRowZ < 0.01) {
      out.forEach(r => { if (r.z === lastRowZ) { r.d = Math.round((r.d + r.z) * 1000) / 1000; r.z = 0; } });
    }
  }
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
