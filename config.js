/* NHÀ 2.5D STUDIO v13.0 — CONFIG, THEMES, TEMPLATES & STATE */
/* ==========================================================================
   NHÀ 2.5D STUDIO v10.0 — HOOK NHÀ THẬT, NHÃN PHÒNG CHỐNG CHỒNG & MP4 1080P
   - 6 High-Retention Hooks (Hero House Photo First, Budget Hook, Size Challenge,
     Before/After Wipe, 2D Blueprint Morph, Compare Split)
   - Auto All-Room Floating Labels with 2D Collision-Avoidance (never overlaps!)
   - Adjustable Wall Cutaway Height (default 76% — crisp volume + clear interior)
   - Clean Staircase (NO stray trees indoors!) + Open Doorways + Centered Camera
   - 3-Floor AI Blueprint Reader (gemini-3.5-flash-lite) + Warm Organic SFX
   - Open-Source Three.js + mp4-muxer + WebCodecs -> 1080x1920 .MP4 (NO WebM)
   ========================================================================== */

const W = 1080;
const H = 1920;
const TRANS_DUR = 0.42;

const THEMES = {
  amber_arch: {
    name: 'Kem Gỗ (Hài hòa)',
    bgTop: '#12141a',
    bgBot: '#1d222d',
    accent: '#d4a373',
    accent2: '#f3d5b5',
    accentHex: 0xd4a373,
    accent2Hex: 0xf3d5b5,
    wallHex: 0xf4f0e8,
    wallTrimHex: 0x5c5346,
    roofHex: 0x343a44,
    glow: 'rgba(212, 163, 115, 0.24)',
    badgeBg: '#b45309',
    pillBg: 'rgba(18, 20, 26, 0.88)',
    ctaBg: '#d4a373',
    ctaText: '#111318',
    gridLine: 'rgba(255, 255, 255, 0.04)'
  },
  emerald_modern: {
    name: 'Xanh Rêu (Biệt thự)',
    bgTop: '#0d1512',
    bgBot: '#172621',
    accent: '#6b9e78',
    accent2: '#b7d9be',
    accentHex: 0x6b9e78,
    accent2Hex: 0xb7d9be,
    wallHex: 0xf3f5f2,
    wallTrimHex: 0x43574a,
    roofHex: 0x2c3a32,
    glow: 'rgba(107, 158, 120, 0.24)',
    badgeBg: '#2f6f4e',
    pillBg: 'rgba(13, 22, 18, 0.88)',
    ctaBg: '#6b9e78',
    ctaText: '#0b120e',
    gridLine: 'rgba(255, 255, 255, 0.04)'
  },
  blueprint_cyan: {
    name: 'Xám Đá (Hiện đại)',
    bgTop: '#0f141c',
    bgBot: '#1b2432',
    accent: '#7aa2c4',
    accent2: '#cde0f0',
    accentHex: 0x7aa2c4,
    accent2Hex: 0xcde0f0,
    wallHex: 0xf2f4f7,
    wallTrimHex: 0x475569,
    roofHex: 0x2b3442,
    glow: 'rgba(122, 162, 196, 0.24)',
    badgeBg: '#3b6ea5',
    pillBg: 'rgba(15, 20, 28, 0.88)',
    ctaBg: '#7aa2c4',
    ctaText: '#0b1017',
    gridLine: 'rgba(255, 255, 255, 0.04)'
  },
  crimson_sale: {
    name: 'Nâu Ấm (Sang trọng)',
    bgTop: '#161110',
    bgBot: '#271e1b',
    accent: '#c98a5b',
    accent2: '#f2d0b6',
    accentHex: 0xc98a5b,
    accent2Hex: 0xf2d0b6,
    wallHex: 0xf6f1eb,
    wallTrimHex: 0x6e503c,
    roofHex: 0x3b2d26,
    glow: 'rgba(201, 138, 91, 0.24)',
    badgeBg: '#9a3412',
    pillBg: 'rgba(22, 17, 16, 0.88)',
    ctaBg: '#c98a5b',
    ctaText: '#140f0d',
    gridLine: 'rgba(255, 255, 255, 0.04)'
  }
};

const DEFAULT_TAT_LOGO_PATH = 'tat-logo.png';

const ROOM_PHOTO_SLOTS = [
  { key: 'living',   label: 'Phòng khách' },
  { key: 'kitchen',  label: 'Bếp & Bàn ăn' },
  { key: 'master',   label: 'Phòng ngủ lớn' },
  { key: 'bedroom1', label: 'Phòng ngủ 1' },
  { key: 'bedroom2', label: 'Phòng ngủ 2' },
  { key: 'koi_pond', label: 'Hồ cá Koi' },
  { key: 'parking',  label: 'Bãi đỗ xe' },
  { key: 'garden',   label: 'Sân vườn' },
  { key: 'wc1',      label: 'Nhà tắm / WC' },
  { key: 'common',   label: 'Phòng thờ' },
  { key: 'lounge',   label: 'Sinh hoạt chung' },
  { key: 'terrace',  label: 'Ban công / ST' }
];

const ROOM_CATALOG = {
  garden:   { label: 'Sân vườn',      short: 'Sân vườn',      tex: 'grass', open: true },
  backyard: { label: 'Sân sau',       short: 'Sân sau',       tex: 'stone', open: true },
  koi_pond: { label: 'Hồ cá Koi',     short: 'Hồ cá Koi',     tex: 'stone', open: true },
  parking:  { label: 'Bãi đỗ xe',     short: 'Bãi đỗ xe',     tex: 'stone', open: true },
  lobby:    { label: 'Sảnh đón',      short: 'Sảnh đón',      tex: 'stone', open: true },
  living:   { label: 'Phòng khách',   short: 'Phòng khách',   tex: 'wood',  openPlan: true },
  kitchen:  { label: 'Bếp ăn',        short: 'Bếp ăn',        tex: 'tile',  openPlan: true },
  stairs:   { label: 'Cầu thang',     short: 'Cầu thang',     tex: 'stone', openPlan: true },
  master:   { label: 'Phòng ngủ lớn', short: 'Phòng ngủ lớn', tex: 'wood' },
  bedroom1: { label: 'Phòng ngủ',     short: 'Phòng ngủ',     tex: 'wood' },
  bedroom2: { label: 'Phòng ngủ',     short: 'Phòng ngủ',     tex: 'wood' },
  wc1:      { label: 'Nhà tắm',       short: 'Nhà tắm',       tex: 'wc' },
  wc2:      { label: 'Nhà tắm',       short: 'Nhà tắm',       tex: 'wc' },
  lounge:   { label: 'Sinh hoạt chung', short: 'Sinh hoạt chung', tex: 'wood', openPlan: true },
  common:   { label: 'Phòng thờ',     short: 'Phòng thờ',     tex: 'wood' },
  laundry:  { label: 'Giặt phơi',     short: 'Giặt phơi',     tex: 'tile' },
  terrace:  { label: 'Ban công',      short: 'Ban công',      tex: 'stone', open: true }
};

// Always convert technical abbreviations (PN, WC, Master, SHC, P.) into clean everyday Vietnamese
function simplifyRoomName(raw, key, floorNum = 1) {
  const cat = ROOM_CATALOG[key] || ROOM_CATALOG.living;
  if (key === 'wc1' || key === 'wc2') return 'Nhà tắm';
  if (key === 'master') return floorNum === 1 ? 'Phòng ngủ' : 'Phòng ngủ lớn';
  if (key === 'koi_pond') return 'Hồ cá Koi';
  if (key === 'parking') return 'Bãi đỗ xe';
  if (key === 'bedroom1') return (raw && /bé|con|trẻ|nhỏ|ông bà/i.test(raw)) ? raw.trim() : 'Phòng ngủ 1';
  if (key === 'bedroom2') return (raw && /bé|con|trẻ|nhỏ/i.test(raw)) ? raw.trim() : 'Phòng ngủ 2';
  if (key === 'terrace') return floorNum >= 3 ? 'Sân thượng' : 'Ban công';
  if (key === 'laundry') return 'Giặt phơi';
  if (key === 'lounge') return 'Sinh hoạt chung';
  if (key === 'common') return 'Phòng thờ';
  if (key === 'living') return 'Phòng khách';
  if (key === 'kitchen') return 'Bếp ăn';
  if (key === 'stairs') return 'Cầu thang';
  if (key === 'lobby') return 'Sảnh đón';
  if (key === 'backyard') return 'Sân sau';
  if (key === 'garden') return 'Sân vườn';
  return cat.short;
}

/* ==========================================================================
   3 DISTINCT ARCHITECTURAL FLOORPLAN TEMPLATES (NORMALIZED 0..1 COORDS)
   ========================================================================== */
const ARCH_TEMPLATES = {
  // 0. NHÀ HIỆN ĐẠI 8×15M 2 TẦNG MÁI LỆCH — Bãi đỗ xe + Hồ cá Koi + Đủ 2 PN Bé tách biệt!
  modern_8x15_2f: {
    1: [
      { key: 'parking',  label: 'Bãi đỗ xe ô tô',  x: 0.00, z: 0.74, w: 0.56, d: 0.26 },
      { key: 'koi_pond', label: 'Hồ cá Koi',       x: 0.56, z: 0.74, w: 0.44, d: 0.26 },
      { key: 'living',   label: 'Phòng khách',     x: 0.00, z: 0.44, w: 0.60, d: 0.30 },
      { key: 'stairs',   label: 'Cầu thang',       x: 0.60, z: 0.44, w: 0.40, d: 0.30 },
      { key: 'kitchen',  label: 'Bếp & Bàn ăn',    x: 0.00, z: 0.18, w: 0.54, d: 0.26 },
      { key: 'bedroom1', label: 'Phòng ngủ ông bà',x: 0.54, z: 0.14, w: 0.46, d: 0.30 },
      { key: 'wc1',      label: 'Nhà tắm chung',   x: 0.00, z: 0.00, w: 0.54, d: 0.18 },
      { key: 'backyard', label: 'Sân sau thoáng',  x: 0.54, z: 0.00, w: 0.46, d: 0.14 }
    ],
    2: [
      { key: 'terrace',  label: 'Ban công xanh',   x: 0.00, z: 0.78, w: 1.00, d: 0.22 },
      { key: 'master',   label: 'Phòng ngủ lớn',   x: 0.00, z: 0.44, w: 0.54, d: 0.34 },
      { key: 'common',   label: 'Phòng thờ',       x: 0.54, z: 0.52, w: 0.46, d: 0.26 },
      { key: 'stairs',   label: 'Sảnh thang',      x: 0.54, z: 0.34, w: 0.46, d: 0.18 },
      { key: 'bedroom1', label: 'Phòng ngủ bé 1',  x: 0.00, z: 0.00, w: 0.42, d: 0.44 },
      { key: 'wc1',      label: 'Nhà tắm tầng 2',  x: 0.42, z: 0.00, w: 0.18, d: 0.34 },
      { key: 'bedroom2', label: 'Phòng ngủ bé 2',  x: 0.60, z: 0.00, w: 0.40, d: 0.34 }
    ],
    3: [
      { key: 'terrace',  label: 'Sân thượng BBQ',  x: 0.00, z: 0.52, w: 1.00, d: 0.48 },
      { key: 'common',   label: 'Phòng thờ',       x: 0.00, z: 0.00, w: 0.58, d: 0.52 },
      { key: 'laundry',  label: 'Giặt phơi',       x: 0.58, z: 0.00, w: 0.42, d: 0.52 }
    ]
  },
  // 1. NHÀ VUÔNG 8×8M MÁI NHẬT 2 TẦNG (Khớp hoàn toàn với bộ bản vẽ 8x8m 4PN 3WC!)
  square_8x8_2f: {
    1: [
      { key: 'garden',   label: 'Sân vườn trước',  x: 0.00, z: 0.86, w: 1.00, d: 0.14 },
      { key: 'lobby',    label: 'Sảnh tam cấp',    x: 0.00, z: 0.68, w: 0.44, d: 0.18 },
      { key: 'living',   label: 'Phòng khách',     x: 0.44, z: 0.48, w: 0.56, d: 0.38 },
      { key: 'stairs',   label: 'Cầu thang trái',  x: 0.00, z: 0.38, w: 0.36, d: 0.30 },
      { key: 'kitchen',  label: 'Bếp & Bàn ăn',    x: 0.00, z: 0.00, w: 0.54, d: 0.38 },
      { key: 'bedroom1', label: 'PN Tầng trệt',    x: 0.54, z: 0.00, w: 0.46, d: 0.32 },
      { key: 'wc1',      label: 'WC Tầng 1',       x: 0.62, z: 0.32, w: 0.38, d: 0.16 }
    ],
    2: [
      { key: 'terrace',  label: 'Ban công xanh',   x: 0.00, z: 0.86, w: 1.00, d: 0.14 },
      { key: 'common',   label: 'Phòng thờ & SHC', x: 0.00, z: 0.54, w: 0.48, d: 0.32 },
      { key: 'master',   label: 'PN Master',       x: 0.48, z: 0.46, w: 0.52, d: 0.40 },
      { key: 'stairs',   label: 'Sảnh thang',      x: 0.00, z: 0.32, w: 0.38, d: 0.22 },
      { key: 'wc2',      label: 'WC Master',       x: 0.72, z: 0.30, w: 0.28, d: 0.16 },
      { key: 'bedroom1', label: 'PN Bé 1',         x: 0.00, z: 0.00, w: 0.40, d: 0.32 },
      { key: 'wc1',      label: 'WC Chung',        x: 0.40, z: 0.00, w: 0.18, d: 0.24 },
      { key: 'bedroom2', label: 'PN Bé 2',         x: 0.58, z: 0.00, w: 0.42, d: 0.30 }
    ],
    3: [
      { key: 'terrace',  label: 'Sân thượng BBQ',  x: 0.00, z: 0.52, w: 1.00, d: 0.48 },
      { key: 'common',   label: 'Phòng sinh hoạt', x: 0.00, z: 0.00, w: 0.64, d: 0.52 },
      { key: 'wc1',      label: 'WC & Giặt phơi',  x: 0.64, z: 0.00, w: 0.36, d: 0.52 }
    ]
  },
  townhouse_atrium: {
    1: [
      { key: 'garden',   label: 'Gara Ô tô 7 chỗ',    x: 0.00, z: 0.77, w: 1.00, d: 0.23 },
      { key: 'living',   label: 'Phòng khách',        x: 0.00, z: 0.49, w: 1.00, d: 0.28 },
      { key: 'stairs',   label: 'Cầu thang giữa',     x: 0.00, z: 0.31, w: 1.00, d: 0.18 },
      { key: 'kitchen',  label: 'Bếp đảo & Bàn ăn',   x: 0.00, z: 0.11, w: 0.72, d: 0.20 },
      { key: 'wc1',      label: 'WC Cuối nhà',        x: 0.72, z: 0.11, w: 0.28, d: 0.20 },
      { key: 'terrace',  label: 'Sân sau lấy gió',    x: 0.00, z: 0.00, w: 1.00, d: 0.11 }
    ],
    2: [
      { key: 'terrace',  label: 'Ban công xanh',      x: 0.00, z: 0.85, w: 1.00, d: 0.15 },
      { key: 'master',   label: 'PN Master',          x: 0.00, z: 0.51, w: 1.00, d: 0.34 },
      { key: 'stairs',   label: 'Sảnh thang',         x: 0.00, z: 0.34, w: 0.62, d: 0.17 },
      { key: 'wc1',      label: 'WC Master',          x: 0.62, z: 0.34, w: 0.38, d: 0.17 },
      { key: 'bedroom1', label: 'Phòng ngủ Sau',      x: 0.00, z: 0.04, w: 0.70, d: 0.30 },
      { key: 'wc2',      label: 'WC Riêng',           x: 0.70, z: 0.04, w: 0.30, d: 0.30 }
    ],
    3: [
      { key: 'terrace',  label: 'Sân thượng BBQ',     x: 0.00, z: 0.64, w: 1.00, d: 0.36 },
      { key: 'common',   label: 'Phòng thờ',          x: 0.00, z: 0.36, w: 1.00, d: 0.28 },
      { key: 'bedroom2', label: 'Phòng ngủ 3',        x: 0.00, z: 0.05, w: 0.70, d: 0.31 },
      { key: 'wc1',      label: 'WC & Sân phơi',      x: 0.70, z: 0.05, w: 0.30, d: 0.31 }
    ]
  },
  villa_l_shape: {
    1: [
      { key: 'garden',   label: 'Sân vườn & Hồ cá',   x: 0.00, z: 0.68, w: 0.54, d: 0.32 },
      { key: 'lobby',    label: 'Sảnh tam cấp',       x: 0.54, z: 0.72, w: 0.46, d: 0.28 },
      { key: 'living',   label: 'Phòng khách',        x: 0.44, z: 0.34, w: 0.56, d: 0.38 },
      { key: 'stairs',   label: 'Cầu thang',          x: 0.24, z: 0.34, w: 0.20, d: 0.34 },
      { key: 'kitchen',  label: 'Bếp & Nhà ăn',       x: 0.00, z: 0.00, w: 0.48, d: 0.34 },
      { key: 'bedroom1', label: 'PN Tầng trệt',       x: 0.48, z: 0.00, w: 0.34, d: 0.34 },
      { key: 'wc1',      label: 'WC Chung',           x: 0.00, z: 0.34, w: 0.24, d: 0.18 },
      { key: 'wc2',      label: 'WC Riêng',           x: 0.82, z: 0.00, w: 0.18, d: 0.34 }
    ],
    2: [
      { key: 'terrace',  label: 'Ban công Chill',     x: 0.44, z: 0.74, w: 0.56, d: 0.26 },
      { key: 'master',   label: 'PN Master',          x: 0.44, z: 0.36, w: 0.56, d: 0.38 },
      { key: 'common',   label: 'Phòng thờ',          x: 0.00, z: 0.42, w: 0.44, d: 0.32 },
      { key: 'bedroom1', label: 'PN Bé 1',            x: 0.00, z: 0.00, w: 0.42, d: 0.42 },
      { key: 'bedroom2', label: 'PN Bé 2',            x: 0.42, z: 0.00, w: 0.38, d: 0.36 },
      { key: 'wc1',      label: 'WC Master',          x: 0.80, z: 0.00, w: 0.20, d: 0.36 }
    ],
    3: [
      { key: 'terrace',  label: 'Sân thượng BBQ',     x: 0.00, z: 0.52, w: 1.00, d: 0.48 },
      { key: 'common',   label: 'Phòng sinh hoạt',    x: 0.00, z: 0.00, w: 0.64, d: 0.52 },
      { key: 'wc1',      label: 'WC & Giặt phơi',     x: 0.64, z: 0.00, w: 0.36, d: 0.52 }
    ]
  }
};

const LAYOUT_LABELS = {
  hero_photo_hook:     '1. Hook Nhá Nhà Đẹp 3D → Mở Mái',
  budget_hook:         '2. Hook Tài Chính (Nền Nhà Đẹp + Xu Rơi)',
  size_challenge_hook: '3. Hook Thách Thức Diện Tích (Nền Nhà Đẹp)',
  compare_split_hook:  '4. Hook So Sánh Sai / Đúng (Nền Nhà Đẹp)',
  build_floor1:        '5. Tầng 1: Toàn Cảnh → Lia Radar Theo Thoại',
  room_tour:           '6. Nối Tiếp Chung Tầng: Zoom Radar Từng Phòng',
  build_upper_floor:   '7. Lên Tầng 2 / Tầng 3: Toàn Cảnh → Radar Phòng',
  exploded_floors:     '8. Kết 1: Bóc Tách Tầng Xoay 180°',
  ending_assemble:     '9. Kết 2: Ráp Tầng Đóng Mái Thần Tốc',
  ending_elevator:     '10. Kết 3: Flycam Bay Dọc Tầng 1 → Mái',
  ending_cost_hero:    '11. Kết 4: Tóm Tắt Dự Toán + Biểu Đồ',
  final_house_reveal:  '12. Chốt Ảnh Nhà Hoàn Thiện + Thẻ Zalo',
  price_cta:           '13. Chốt Giá Lớn & CTA Liên Hệ'
};

const HOOK_NAMES = {
  hero_photo_hook: 'Nhá Nhà 3D',
  budget_hook: 'Tài Chính',
  size_challenge_hook: 'Số Liệu Lớn',
  compare_split_hook: 'So Sánh (Nhà Thật)'
};

const ENDING_NAMES = {
  exploded_floors: 'Bóc Tách 180°',
  ending_assemble: 'Ráp Tầng Đóng Mái',
  ending_elevator: 'Flycam Bay Dọc',
  ending_cost_hero: 'Dự Toán + Biểu Đồ'
};

const CAMERA_MODES = {
  auto:          'Cam: Tự động đa góc (đổi mỗi phòng)',
  walkthrough:   'Cam: Luồn từ cổng vào đúng phòng (Walkthrough)',
  front_to_back: 'Cam: Bay từ trước ra sau (Cân khung)',
  top_down_zoom: 'Cam: Nhìn từ trên xuống lao sát phòng',
  low_hero:      'Cam: Góc thấp tôn chiều sâu nội thất',
  orbit_180:     'Cam: Xoay 180° quanh nhà / phòng',
  orbit_arc:     'Cam: Lia vòng cung Gimbal 50°',
  top_to_iso:    'Cam: Đổ góc 2D trên xuống → 2.5D',
  zoom_in:       'Cam: Zoom In lao sát phòng',
  zoom_out:      'Cam: Zoom Out rút rộng toàn cảnh',
  pan_lr:        'Cam: Lia ngang tham quan'
};

const TRANSITION_MODES = {
  morph_cross: 'Chuyển: Hòa mờ điện ảnh',
  zoom_punch:  'Chuyển: Zoom-Punch êm mượt',
  whip_pan:    'Chuyển: Whip-Pan lướt ngang',
  wipe_glow:   'Chuyển: Quét sáng mềm',
  flash_cut:   'Chuyển: Lóe sáng mềm'
};

const SFX_TYPES = {
  auto:        'SFX: Tự động theo cảnh',
  whoosh_deep: 'SFX: 💨 Gió lướt mượt (Pink Noise)',
  coin_rain:   'SFX: 💰 Tiền rơi êm (Kim loại + Giấy)',
  build_thud:  'SFX: 🧱 Đặt khối ấm (Có vang)',
  floor_lift:  'SFX: 🚀 Nâng tầng êm ái',
  room_pop:    'SFX: ✨ Gõ gỗ nhẹ chuyển phòng',
  stamp_slam:  'SFX: 🔴 Đóng dấu trầm ấm',
  cta_chime:   'SFX: 🔔 Chuông ấm chốt CTA'
};

const SAFE = {
  left: 66,
  right: 958,
  top: 268,
  bottom: 1580,
  get width() { return this.right - this.left; },
  get cx() { return (this.left + this.right) / 2; }
};

/* ==========================================================================
   STATE & DOM REFS
   ========================================================================== */
const state = {
  theme: 'amber_arch',
  landWidth: 8,
  landDepth: 15,
  floors: 2,
  roofStyle: 'shed_wood',
  archStyle: 'modern_8x15_2f',
  cameraLeadSec: 0.6,
  logoEnabled: true,
  logoKeyBlack: true,
  logoOpacity: 0.38,
  logoSize: 155,
  logoPos: 'top_right',
  logoImg: null,
  wallCutScale: 0.76, // Sweet-spot wall height (taller than v4.2's 0.58, still clear!)
  showRoomLabels: true,
  radarSpotlight: true,
  showRoomPhotos: true,
  declutterText: true,
  parkingMode: 'car_bikes',
  roomPhotos: {},
  bgmBuffer: null,
  bgmFileName: '',
  bgmVolume: 0.16,
  bgmSource: null,
  bgmGainNode: null,
  exportTailPad: 0.7,
  endingStyle: 'exploded_floors',
  floorLayouts: { 1: [], 2: [], 3: [] },
  aiSourceFlags: { 1: false, 2: false, 3: false },
  blueprintFiles: { 1: null, 2: null, 3: null },
  blueprintImgs: { 1: null, 2: null, 3: null },
  landPhotoImg: null,
  landPhotoName: '',
  introHouseImg: null,
  introHouseName: '',
  introVideoEl: null,
  introVideoName: '',
  introVideoUrl: '',
  finalHouseImg: null,
  finalHouseName: '',
  customHookSfxBuffer: null,
  customHookSfxName: '',
  archHud: false,
  safeZone: false,
  sfxEnabled: true,
  forceSunset: false,
  postFxOnExport: true,
  tiltShift: true,
  sfxVolume: 0.95,
  seriesTag: 'ĐẤT 8×8M • NHÀ 2 TẦNG MÁI NHẬT',
  ctaLabel: 'NHẬN BỘ BẢN VẼ 8×8M • ZALO:',
  nextTopic: '09xx.xxx.xxx — Tư vấn bố trí miễn phí',
  scenes: [],
  totalDuration: 0,
  currentTime: 0,
  activeSceneIdx: 0,
  isPlaying: false,
  isScrubbing: false,
  isExporting: false,
  playStartWall: 0,
  playStartOffset: 0,
  singleSceneIdx: -1,
  lastTransitionIdx: -1,
  rafId: null,
  audioCtx: null,
  audioBuffer: null,
  audioFileRaw: null,
  audioEffectiveDur: 0,
  audioManualTrimEnd: 0,
  audioFileName: '',
  audioSource: null,
  micRecorder: null,
  micChunks: [],
  isRecordingMic: false,
  threeReady: false
};

let compositeCanvas, ctx;
let prevCanvas, prevCtx;
let dom = {};

function initDomRefs() {
  compositeCanvas = document.getElementById('compositeCanvas');
  ctx = compositeCanvas ? compositeCanvas.getContext('2d') : null;
  prevCanvas = document.createElement('canvas');
  prevCanvas.width = W;
  prevCanvas.height = H;
  prevCtx = prevCanvas.getContext('2d');
  dom = {
    overlayBadge: document.getElementById('sceneOverlayBadge'),
    scrub: document.getElementById('timelineScrub'),
    scrubSceneLabel: document.getElementById('scrubSceneLabel'),
    scrubClockLabel: document.getElementById('scrubClockLabel'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    sceneList: document.getElementById('sceneList'),
    scriptInput: document.getElementById('scriptInput'),
    sceneCountBadge: document.getElementById('sceneCountBadge'),
    durationWarnBadge: document.getElementById('durationWarnBadge'),
    activeHookBadge: document.getElementById('activeHookBadge'),
    activeEndingBadge: document.getElementById('activeEndingBadge'),
    houseSpecPill: document.getElementById('houseSpecPill'),
    landSummaryHint: document.getElementById('landSummaryHint'),
    aiReaderBadge: document.getElementById('aiReaderBadge'),
    aiBlueprintStatus: document.getElementById('aiBlueprintStatus'),
    introPhotoStatus: document.getElementById('introPhotoStatus'),
    introVideoStatus: document.getElementById('introVideoStatus'),
    finalPhotoStatus: document.getElementById('finalPhotoStatus'),
    customSfxStatus: document.getElementById('customSfxStatus'),
    readinessBox: document.getElementById('readinessBox'),
    audioStatusBox: document.getElementById('audioStatusBox'),
    audioStatusPill: document.getElementById('audioStatusPill'),
    roomPhotoGrid: document.getElementById('roomPhotoGrid'),
    roomPhotoCountBadge: document.getElementById('roomPhotoCountBadge'),
    bgmStatusBox: document.getElementById('bgmStatusBox'),
    exportStatus: document.getElementById('exportStatus'),
    toast: document.getElementById('toast')
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutCubic = t => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutExpo = t => {
  const x = clamp(t, 0, 1);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
};
const easeOutBack = t => {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const speedRamp = t => {
  const x = clamp(t, 0, 1);
  return x < 0.35
    ? 0.55 * easeOutExpo(x / 0.35)
    : 0.55 + 0.45 * easeInOutCubic((x - 0.35) / 0.65);
};

function fmtClock(sec) {
  const s = Math.max(0, sec);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

function slugify(str) {
  return (str || 'nha-25d')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .toLowerCase().slice(0, 32) || 'nha-25d';
}

let toastTimer = null;
function showToast(msg) {
  if (!dom.toast) return;
  dom.toast.textContent = msg;
  dom.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2800);
}

