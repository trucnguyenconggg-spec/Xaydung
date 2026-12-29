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
  parking:  /(đậu xe|đỗ xe|ô tô|gara|sân xe)/i,
  koi_pond: /(hồ cá|cá koi)/i,
  living:   /(phòng khách|sảnh khách)/i,
  kitchen:  /(bếp|phòng ăn|bàn ăn)/i,
  stairs:   /(cầu thang)/i,
  atrium:   /(giếng trời)/i,
  backyard: /(sân sau)/i,
  master:   /(phòng ngủ master|ngủ master|phòng ngủ lớn)/i,
  bedroom1: /(phòng ngủ\s*(số\s*)?(1|một))\b/i,
  bedroom2: /(phòng ngủ\s*(số\s*)?(2|hai))\b/i,
  bedroom3: /(phòng ngủ\s*(số\s*)?(3|ba))\b/i,
  wc1:      /(wc|vệ sinh|toilet|nhà tắm)/i,
  common:   /(phòng thờ)/i,
  laundry:  /(sân phơi|giặt phơi)/i,
  terrace:  /(sân thượng|ban công)/i
};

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
    const vc = String(sc.voice || '');
    const posOf = k => { const pt = ROOM_VOICE_PATTERNS[k] || (k === 'wc2' ? ROOM_VOICE_PATTERNS.wc1 : null); const m = pt ? vc.match(pt) : null; return m ? m.index : 1e6; };
    seen.sort((a, b) => posOf(a) - posOf(b));
    sc.tourStops = seen;
  });
  const voice = String(voiceText || '');
  [1, 2, 3].forEach(f => {
    (floorLayouts[f] || []).forEach(r => {
      const pat = ROOM_VOICE_PATTERNS[r.key] || (r.key === 'wc2' ? ROOM_VOICE_PATTERNS.wc1 : null);
      if (!pat || claimed.has(r.key) || !pat.test(voice)) return;
      const cand = scenes.filter(s => (s.floor || 1) === f && s.layout !== 'ending_cost_hero' && s.layout !== 'final_house_reveal' && s.layout !== 'price_cta');
      if (!cand.length) return;
      const best = cand.find(s => pat.test(String(s.voice || ''))) || cand[cand.length - 1];
      best.tourStops = (best.tourStops || []).concat(r.key);
      { const vc2 = String(best.voice || ''); const pos2 = k => { const pt = ROOM_VOICE_PATTERNS[k]; const m = pt ? vc2.match(pt) : null; return m ? m.index : 1e6; }; best.tourStops.sort((a, b) => pos2(a) - pos2(b)); }
      claimed.add(r.key);
    });
  });
  return scenes;
}
