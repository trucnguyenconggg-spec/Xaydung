/* NHÀ 3D AI STUDIO v14.0 — CONFIG, THEMES, ROOM CATALOG, SAFE ZONE & STATE */
/* ==========================================================================
   NHÀ 3D AI STUDIO v14.0 — VOICEOVER-TO-3D AI, PBR ROOMENVIRONMENT & TIKTOK 9:16
   - 1-Step Voiceover-to-3D AI (Gemini JSON + Strict Speech-to-3D Validation)
   - Three.js r170 ACESFilmic + PCFSoftShadowMap + RoomEnvironment + Procedural PBR
   - Architectural Radial Slate-Blue Stage + Thin Shadow-Receiving Plinth
   - 3D Architectural Analysis Effects: Airflow Arrows, Skylight Sunbeams, WC Plumbing Shaft
   - Subtle Auto SFX (15–20% background level) synced in Live Preview & MP4 Export
   - TikTok 9:16 Safe Zone (>=25% bottom clearance), 0.2s Crisp Text, Zero "ZALO:"
   ========================================================================== */

const W = 1080;
const H = 1920;
const TRANS_DUR = 0.42;

const GEMINI_DEFAULT_MODEL = 'gemini-3.6-flash';
const GEMINI_MODEL_FALLBACKS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-helium',
  'gemini-4-hydrogen'
];

const HERO_GOLD = '#F5C451';
const WALL_CUT_CAP_HEX = 0x1e242c;

const THEMES = {
  amber_arch: {
    name: 'Xám Xanh Kiến Trúc (Chuẩn)',
    bgCenter: '#2e4056',
    bgMid: '#1b2839',
    bgEdge: '#0b121e',
    bgTop: '#223245',
    bgBot: '#101928',
    accent: '#F5C451',
    accent2: '#FCE4A6',
    accentHex: 0xf5c451,
    accent2Hex: 0xfce4a6,
    wallHex: 0xd8dde3,
    wallTrimHex: 0x3b4452,
    wallCapHex: 0x1e242c,
    roofHex: 0x2b3440,
    plinthHex: 0xb7c2d0,
    glow: 'rgba(148, 197, 255, 0.14)',
    badgeBg: '#b45309',
    pillBg: 'rgba(11, 18, 32, 0.72)',
    ctaBg: '#F5C451',
    ctaText: '#0b1120',
    gridLine: 'rgba(203, 213, 225, 0.04)'
  },
  emerald_modern: {
    name: 'Xanh Rêu Studio (Biệt thự)',
    bgCenter: '#263c3d',
    bgMid: '#16272a',
    bgEdge: '#0a1316',
    bgTop: '#1d3133',
    bgBot: '#0e1a1d',
    accent: '#6bb88b',
    accent2: '#c1ebd1',
    accentHex: 0x6bb88b,
    accent2Hex: 0xc1ebd1,
    wallHex: 0xd6ddd8,
    wallTrimHex: 0x364a41,
    wallCapHex: 0x1d2622,
    roofHex: 0x26352e,
    plinthHex: 0xb6c5c0,
    glow: 'rgba(107, 184, 139, 0.14)',
    badgeBg: '#0f766e',
    pillBg: 'rgba(10, 21, 21, 0.72)',
    ctaBg: '#6bb88b',
    ctaText: '#071310',
    gridLine: 'rgba(203, 225, 218, 0.04)'
  },
  blueprint_cyan: {
    name: 'Xanh Thép Hiện Đại',
    bgCenter: '#2d445f',
    bgMid: '#1a2b41',
    bgEdge: '#0b1421',
    bgTop: '#21354d',
    bgBot: '#0f1a2a',
    accent: '#60a5fa',
    accent2: '#dbeafe',
    accentHex: 0x60a5fa,
    accent2Hex: 0xdbeafe,
    wallHex: 0xd6dce5,
    wallTrimHex: 0x3b485a,
    wallCapHex: 0x1b2330,
    roofHex: 0x263140,
    plinthHex: 0xb6c3d2,
    glow: 'rgba(96, 165, 250, 0.15)',
    badgeBg: '#1d4ed8',
    pillBg: 'rgba(12, 20, 36, 0.72)',
    ctaBg: '#60a5fa',
    ctaText: '#09111f',
    gridLine: 'rgba(191, 219, 254, 0.045)'
  },
  crimson_sale: {
    name: 'Gỗ Ấm Cao Cấp',
    bgCenter: '#363745',
    bgMid: '#202330',
    bgEdge: '#0e121c',
    bgTop: '#282a38',
    bgBot: '#131621',
    accent: '#F5C451',
    accent2: '#fae0c8',
    accentHex: 0xf5c451,
    accent2Hex: 0xfae0c8,
    wallHex: 0xdcd7d0,
    wallTrimHex: 0x574437,
    wallCapHex: 0x221d1a,
    roofHex: 0x332822,
    plinthHex: 0xc2beb8,
    glow: 'rgba(245, 196, 81, 0.14)',
    badgeBg: '#9a3412',
    pillBg: 'rgba(18, 20, 30, 0.72)',
    ctaBg: '#F5C451',
    ctaText: '#140f0d',
    gridLine: 'rgba(226, 232, 240, 0.04)'
  }
};

const DEFAULT_TAT_LOGO_PATH = 'tat-logo.png';

// Built-in architectural perspective interior photos (same-origin assets/rooms/*.jpg -> zero CORS taint on MP4 export!)
const DEFAULT_ROOM_PHOTO_PATHS = {
  living:   'assets/rooms/living.jpg',
  kitchen:  'assets/rooms/kitchen.jpg',
  master:   'assets/rooms/bedroom1.jpg',
  bedroom1: 'assets/rooms/bedroom1.jpg',
  bedroom2: 'assets/rooms/bedroom2.jpg',
  bedroom3: 'assets/rooms/bedroom3.jpg',
  wc1:      'assets/rooms/wc.jpg',
  wc2:      'assets/rooms/wc.jpg',
  common:   'assets/rooms/altar.jpg',
  terrace:  'assets/rooms/terrace.jpg'
};

const MAX_FEATURED_ROOM_PHOTOS = 4;
const FEATURED_PHOTO_PRIORITY = [
  'living', 'kitchen', 'bedroom1', 'master', 'bedroom2', 'bedroom3', 'terrace', 'common', 'wc1', 'wc2'
];

const ROOM_PHOTO_SLOTS = [
  { key: 'living',   label: 'Phòng khách' },
  { key: 'kitchen',  label: 'Bếp & Bàn ăn' },
  { key: 'master',   label: 'Phòng ngủ Master' },
  { key: 'bedroom1', label: 'Phòng ngủ 1' },
  { key: 'bedroom2', label: 'Phòng ngủ 2' },
  { key: 'bedroom3', label: 'Phòng ngủ 3' },
  { key: 'wc1',      label: 'Nhà tắm / WC' },
  { key: 'common',   label: 'Phòng thờ' },
  { key: 'terrace',  label: 'Ban công / Sân thượng' },
  { key: 'parking',  label: 'Sân đậu xe' },
  { key: 'backyard', label: 'Sân sau' },
  { key: 'koi_pond', label: 'Hồ cá Koi' }
];

// Procedural PBR material assignment:
// - living & kitchen: porcelain tile with grout lines (`tile`)
// - master, bedroom1..3, lounge, common: warm oak wood planks (`wood`)
// - wc1, wc2: light architectural stone/marble (`marble`)
// - parking, backyard, lobby, terrace, stairs, atrium: architectural stone (`stone`)
const ROOM_CATALOG = {
  garden:   { label: 'Sân trước',        short: 'Sân trước',        tex: 'grass',  open: true },
  backyard: { label: 'Sân sau',          short: 'Sân sau',          tex: 'stone',  open: true },
  koi_pond: { label: 'Hồ cá Koi',        short: 'Hồ cá Koi',        tex: 'stone',  open: true },
  parking:  { label: 'Sân đậu xe',       short: 'Sân đậu xe',       tex: 'stone',  open: true },
  lobby:    { label: 'Sảnh đón',         short: 'Sảnh đón',         tex: 'stone',  open: true },
  living:   { label: 'Phòng khách',      short: 'Phòng khách',      tex: 'tile',   openPlan: true },
  kitchen:  { label: 'Bếp & Bàn ăn',     short: 'Bếp & Bàn ăn',     tex: 'tile',   openPlan: true },
  stairs:   { label: 'Cầu thang',        short: 'Cầu thang',        tex: 'stone',  openPlan: true },
  atrium:   { label: 'Giếng trời',       short: 'Giếng trời',       tex: 'stone',  openPlan: true },
  master:   { label: 'Phòng ngủ Master', short: 'Phòng ngủ Master', tex: 'wood' },
  bedroom1: { label: 'Phòng ngủ 1',      short: 'Phòng ngủ 1',      tex: 'wood' },
  bedroom2: { label: 'Phòng ngủ 2',      short: 'Phòng ngủ 2',      tex: 'wood' },
  bedroom3: { label: 'Phòng ngủ 3',      short: 'Phòng ngủ 3',      tex: 'wood' },
  wc1:      { label: 'WC chung',         short: 'WC chung',         tex: 'marble' },
  wc2:      { label: 'WC riêng',         short: 'WC riêng',         tex: 'marble' },
  lounge:   { label: 'Sinh hoạt chung',  short: 'Sinh hoạt chung',  tex: 'wood',   openPlan: true },
  common:   { label: 'Phòng thờ',        short: 'Phòng thờ',        tex: 'wood' },
  laundry:  { label: 'Sân phơi',         short: 'Sân phơi',         tex: 'tile',   open: true },
  terrace:  { label: 'Ban công',         short: 'Ban công',         tex: 'stone',  open: true }
};

// Normalize abbreviations cleanly while STRICTLY preserving AI/voiceover room labels
// (e.g., "Phòng ngủ 1/2/3", "Sân đậu xe 7 chỗ", "Sân sau", "Sân phơi", "Giếng trời").
function getFloorLabel() {
  const l = String(state.floorLabel || '').trim().toUpperCase();
  return l || `${state.floors} TẦNG`;
}

function simplifyRoomName(raw, key, floorNum = 1) {
  const cat = ROOM_CATALOG[key] || ROOM_CATALOG.living;
  let cleaned = String(raw || '').trim()
    .replace(/\bP\.\s*Khách\b/gi, 'Phòng khách')
    .replace(/\bP\.\s*Ngủ\b/gi, 'Phòng ngủ')
    .replace(/\bP\.\s*Thờ\b/gi, 'Phòng thờ')
    .replace(/\bPN\b/g, 'Phòng ngủ')
    .replace(/\bSHC\b/gi, 'Sinh hoạt chung')
    .replace(/\s+/g, ' ')
    .trim();

  // Strict guard: backyard must NEVER be labeled "Ban công"
  if (key === 'backyard') {
    if (!cleaned || /ban công|sân vườn|sân trước/i.test(cleaned)) return 'Sân sau';
    return cleaned.slice(0, 26);
  }
  if (key === 'laundry') {
    if (!cleaned || /ban công/i.test(cleaned)) return 'Sân phơi';
    return cleaned.slice(0, 26);
  }
  if (key === 'parking') {
    if (!cleaned || /hồ cá|koi/i.test(cleaned)) return 'Sân đậu xe';
    return cleaned.slice(0, 26);
  }
  if (key === 'terrace') {
    if (/sân sau/i.test(cleaned)) return 'Sân sau';
    return cleaned ? cleaned.slice(0, 26) : (floorNum >= 3 ? 'Sân thượng' : 'Ban công');
  }
  if (key === 'bedroom1' || key === 'bedroom2' || key === 'bedroom3' || key === 'master') {
    if (cleaned) return cleaned.slice(0, 26);
    return cat.label;
  }
  if (cleaned) return cleaned.slice(0, 26);
  return cat.short;
}

function buildDefaultCtaText(houseCode) {
  const code = String(houseCode || 'N520').trim().replace(/[\[\]]/g, '') || 'N520';
  return `Comment ${code} bên dưới — Nhận miễn phí Bản vẽ kích thước & List thiết bị hoàn thiện`;
}

/* ==========================================================================
   ARCHITECTURAL FLOORPLAN TEMPLATES (NORMALIZED 0..1 COORDS)
   ========================================================================== */
const ARCH_TEMPLATES = {
  townhouse_atrium: {
    1: [
      { key: 'parking',  label: 'Sân đậu xe 7 chỗ',   x: 0.00, z: 0.76, w: 1.00, d: 0.24 },
      { key: 'living',   label: 'Phòng khách',        x: 0.00, z: 0.48, w: 1.00, d: 0.28 },
      { key: 'stairs',   label: 'Cầu thang & Giếng trời', x: 0.00, z: 0.31, w: 1.00, d: 0.17 },
      { key: 'kitchen',  label: 'Bếp & Bàn ăn',       x: 0.00, z: 0.11, w: 0.72, d: 0.20 },
      { key: 'wc1',      label: 'WC Tầng 1',          x: 0.72, z: 0.11, w: 0.28, d: 0.20 },
      { key: 'backyard', label: 'Sân sau',            x: 0.00, z: 0.00, w: 1.00, d: 0.11 }
    ],
    2: [
      { key: 'terrace',  label: 'Ban công',           x: 0.00, z: 0.86, w: 1.00, d: 0.14 },
      { key: 'bedroom1', label: 'Phòng ngủ 1',        x: 0.00, z: 0.50, w: 1.00, d: 0.36 },
      { key: 'stairs',   label: 'Sảnh thang',         x: 0.00, z: 0.33, w: 0.68, d: 0.17 },
      { key: 'wc2',      label: 'WC Tầng 2',          x: 0.68, z: 0.33, w: 0.32, d: 0.17 },
      { key: 'bedroom2', label: 'Phòng ngủ 2',        x: 0.00, z: 0.06, w: 0.72, d: 0.27 },
      { key: 'wc1',      label: 'WC Sau T2',          x: 0.72, z: 0.06, w: 0.28, d: 0.27 }
    ],
    3: [
      { key: 'terrace',  label: 'Sân thượng trước',   x: 0.00, z: 0.70, w: 1.00, d: 0.30 },
      { key: 'common',   label: 'Phòng thờ',          x: 0.00, z: 0.44, w: 1.00, d: 0.26 },
      { key: 'bedroom3', label: 'Phòng ngủ 3',        x: 0.00, z: 0.14, w: 0.72, d: 0.30 },
      { key: 'wc1',      label: 'WC Tầng 3',          x: 0.72, z: 0.14, w: 0.28, d: 0.30 },
      { key: 'laundry',  label: 'Sân phơi',           x: 0.00, z: 0.00, w: 1.00, d: 0.14 }
    ]
  },
  modern_8x15_2f: {
    1: [
      { key: 'parking',  label: 'Sân đậu xe ô tô',    x: 0.00, z: 0.74, w: 0.58, d: 0.26 },
      { key: 'garden',   label: 'Sân trước xanh',     x: 0.58, z: 0.74, w: 0.42, d: 0.26 },
      { key: 'living',   label: 'Phòng khách',        x: 0.00, z: 0.44, w: 0.60, d: 0.30 },
      { key: 'stairs',   label: 'Cầu thang',          x: 0.60, z: 0.44, w: 0.40, d: 0.30 },
      { key: 'kitchen',  label: 'Bếp & Bàn ăn',       x: 0.00, z: 0.18, w: 0.54, d: 0.26 },
      { key: 'bedroom1', label: 'Phòng ngủ 1',        x: 0.54, z: 0.14, w: 0.46, d: 0.30 },
      { key: 'wc1',      label: 'WC Tầng 1',          x: 0.00, z: 0.00, w: 0.54, d: 0.18 },
      { key: 'backyard', label: 'Sân sau',            x: 0.54, z: 0.00, w: 0.46, d: 0.14 }
    ],
    2: [
      { key: 'terrace',  label: 'Ban công',           x: 0.00, z: 0.78, w: 1.00, d: 0.22 },
      { key: 'master',   label: 'Phòng ngủ Master',   x: 0.00, z: 0.44, w: 0.54, d: 0.34 },
      { key: 'common',   label: 'Phòng thờ',          x: 0.54, z: 0.52, w: 0.46, d: 0.26 },
      { key: 'stairs',   label: 'Sảnh thang',         x: 0.54, z: 0.34, w: 0.46, d: 0.18 },
      { key: 'bedroom2', label: 'Phòng ngủ 2',        x: 0.00, z: 0.00, w: 0.42, d: 0.44 },
      { key: 'wc1',      label: 'WC Tầng 2',          x: 0.42, z: 0.00, w: 0.18, d: 0.34 },
      { key: 'bedroom3', label: 'Phòng ngủ 3',        x: 0.60, z: 0.00, w: 0.40, d: 0.34 }
    ],
    3: [
      { key: 'terrace',  label: 'Sân thượng',         x: 0.00, z: 0.52, w: 1.00, d: 0.48 },
      { key: 'common',   label: 'Phòng thờ',          x: 0.00, z: 0.00, w: 0.58, d: 0.52 },
      { key: 'laundry',  label: 'Sân phơi',           x: 0.58, z: 0.00, w: 0.42, d: 0.52 }
    ]
  },
  square_8x8_2f: {
    1: [
      { key: 'garden',   label: 'Sân trước',          x: 0.00, z: 0.86, w: 1.00, d: 0.14 },
      { key: 'lobby',    label: 'Sảnh tam cấp',       x: 0.00, z: 0.68, w: 0.44, d: 0.18 },
      { key: 'living',   label: 'Phòng khách',        x: 0.44, z: 0.48, w: 0.56, d: 0.38 },
      { key: 'stairs',   label: 'Cầu thang',          x: 0.00, z: 0.38, w: 0.36, d: 0.30 },
      { key: 'kitchen',  label: 'Bếp & Bàn ăn',       x: 0.00, z: 0.00, w: 0.54, d: 0.38 },
      { key: 'bedroom1', label: 'Phòng ngủ 1',        x: 0.54, z: 0.00, w: 0.46, d: 0.32 },
      { key: 'wc1',      label: 'WC Tầng 1',          x: 0.62, z: 0.32, w: 0.38, d: 0.16 }
    ],
    2: [
      { key: 'terrace',  label: 'Ban công',           x: 0.00, z: 0.86, w: 1.00, d: 0.14 },
      { key: 'common',   label: 'Phòng thờ',          x: 0.00, z: 0.54, w: 0.48, d: 0.32 },
      { key: 'master',   label: 'Phòng ngủ Master',   x: 0.48, z: 0.46, w: 0.52, d: 0.40 },
      { key: 'stairs',   label: 'Sảnh thang',         x: 0.00, z: 0.32, w: 0.38, d: 0.22 },
      { key: 'wc2',      label: 'WC Master',          x: 0.72, z: 0.30, w: 0.28, d: 0.16 },
      { key: 'bedroom2', label: 'Phòng ngủ 2',        x: 0.00, z: 0.00, w: 0.40, d: 0.32 },
      { key: 'wc1',      label: 'WC Chung',           x: 0.40, z: 0.00, w: 0.18, d: 0.24 },
      { key: 'bedroom3', label: 'Phòng ngủ 3',        x: 0.58, z: 0.00, w: 0.42, d: 0.30 }
    ],
    3: [
      { key: 'terrace',  label: 'Sân thượng',         x: 0.00, z: 0.52, w: 1.00, d: 0.48 },
      { key: 'lounge',   label: 'Sinh hoạt chung',    x: 0.00, z: 0.00, w: 0.64, d: 0.52 },
      { key: 'laundry',  label: 'Sân phơi',           x: 0.64, z: 0.00, w: 0.36, d: 0.52 }
    ]
  },
  villa_l_shape: {
    1: [
      { key: 'koi_pond', label: 'Hồ cá Koi',          x: 0.00, z: 0.68, w: 0.54, d: 0.32 },
      { key: 'lobby',    label: 'Sảnh đón',           x: 0.54, z: 0.72, w: 0.46, d: 0.28 },
      { key: 'living',   label: 'Phòng khách',        x: 0.44, z: 0.34, w: 0.56, d: 0.38 },
      { key: 'stairs',   label: 'Cầu thang',          x: 0.24, z: 0.34, w: 0.20, d: 0.34 },
      { key: 'kitchen',  label: 'Bếp & Bàn ăn',       x: 0.00, z: 0.00, w: 0.48, d: 0.34 },
      { key: 'bedroom1', label: 'Phòng ngủ 1',        x: 0.48, z: 0.00, w: 0.34, d: 0.34 },
      { key: 'wc1',      label: 'WC Chung',           x: 0.00, z: 0.34, w: 0.24, d: 0.18 },
      { key: 'wc2',      label: 'WC Riêng',           x: 0.82, z: 0.00, w: 0.18, d: 0.34 }
    ],
    2: [
      { key: 'terrace',  label: 'Ban công',           x: 0.44, z: 0.74, w: 0.56, d: 0.26 },
      { key: 'master',   label: 'Phòng ngủ Master',   x: 0.44, z: 0.36, w: 0.56, d: 0.38 },
      { key: 'common',   label: 'Phòng thờ',          x: 0.00, z: 0.42, w: 0.44, d: 0.32 },
      { key: 'bedroom2', label: 'Phòng ngủ 2',        x: 0.00, z: 0.00, w: 0.42, d: 0.42 },
      { key: 'bedroom3', label: 'Phòng ngủ 3',        x: 0.42, z: 0.00, w: 0.38, d: 0.36 },
      { key: 'wc1',      label: 'WC Master',          x: 0.80, z: 0.00, w: 0.20, d: 0.36 }
    ],
    3: [
      { key: 'terrace',  label: 'Sân thượng',         x: 0.00, z: 0.52, w: 1.00, d: 0.48 },
      { key: 'lounge',   label: 'Sinh hoạt chung',    x: 0.00, z: 0.00, w: 0.64, d: 0.52 },
      { key: 'laundry',  label: 'Sân phơi',           x: 0.64, z: 0.00, w: 0.36, d: 0.52 }
    ]
  }
};

const LAYOUT_LABELS = {
  hero_photo_hook:     '1. Hook Nhá Nhà Đẹp 3D → Mở Mái',
  budget_hook:         '2. Hook Tài Chính (Ngân sách)',
  size_challenge_hook: '3. Hook Thách Thức Diện Tích',
  compare_split_hook:  '4. Hook So Sánh Sai / Đúng',
  build_floor1:        '5. Tầng 1: Toàn Cảnh → Lia Radar Theo Thoại',
  room_tour:           '6. Nối Tiếp Chung Tầng: Zoom Radar Từng Phòng',
  build_upper_floor:   '7. Lên Tầng 2 / Tầng 3: Toàn Cảnh → Radar Phòng',
  exploded_floors:     '8. Kết 1: Bóc Tách Tầng Xoay 180°',
  ending_assemble:     '9. Kết 2: Ráp Tầng Đóng Mái Thần Tốc',
  ending_elevator:     '10. Kết 3: Flycam Bay Dọc Tầng 1 → Mái',
  ending_cost_hero:    '11. Kết 4: Bảng Dự Toán Chi Phí',
  final_house_reveal:  '12. Màn Hình Cuối + Khung CTA Nhận Bản Vẽ',
  price_cta:           '13. Chốt Mã Nhà & CTA Comment'
};

const HOOK_NAMES = {
  hero_photo_hook: 'Nhá Nhà 3D',
  budget_hook: 'Tài Chính',
  size_challenge_hook: 'Số Liệu Lớn',
  compare_split_hook: 'So Sánh'
};

const ENDING_NAMES = {
  exploded_floors: 'Bóc Tách 180°',
  ending_assemble: 'Ráp Tầng Đóng Mái',
  ending_elevator: 'Flycam Bay Dọc',
  ending_cost_hero: 'Bảng Dự Toán'
};

const CAMERA_MODES = {
  auto:          'Cam: Tự động đa góc',
  walkthrough:   'Cam: Luồn từ cổng vào phòng (Walkthrough)',
  front_to_back: 'Cam: Bay từ trước ra sau',
  top_down_zoom: 'Cam: Nhìn từ trên xuống lao sát phòng',
  low_hero:      'Cam: Góc thấp tôn chiều sâu nội thất',
  orbit_180:     'Cam: Xoay 180° quanh nhà / phòng',
  orbit_arc:     'Cam: Lia vòng cung Gimbal 50°',
  top_to_iso:    'Cam: Đổ góc 2D trên xuống → 3D',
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
  whoosh_deep: 'SFX: Gió lướt chuyển cảnh (Whoosh)',
  coin_rain:   'SFX: Tiền rơi nhẹ',
  build_thud:  'SFX: Hạ tầng / dựng tường êm',
  floor_lift:  'SFX: Nâng / tách tầng nhẹ',
  room_pop:    'SFX: Hiện nhãn phòng (Pop)',
  stamp_slam:  'SFX: Nhấn bảng dự toán',
  cta_chime:   'SFX: Chuông nhẹ chốt CTA'
};

// TIKTOK 9:16 SAFE ZONE:
// Frame height = 1920px -> Bottom 25% = 480px -> SAFE.bottom <= 1440px.
// We lock SAFE.bottom = 1420 (26.0% clear clearance from bottom edge) so
// Cost Breakdown & CTA cards are NEVER covered by TikTok captions or buttons!
const SAFE = {
  left: 64,
  right: 956,
  top: 256,
  bottom: 1420,
  tiktokDangerY: 1440, // Exact 75% mark (25% from bottom)
  get width() { return this.right - this.left; },
  get cx() { return (this.left + this.right) / 2; }
};

/* ==========================================================================
   STATE & DOM REFS
   ========================================================================== */
const state = {
  theme: 'amber_arch',
  landWidth: 5,
  landDepth: 20,
  floors: 3,
  roofStyle: 'flat',
  archStyle: 'townhouse_atrium',
  houseCode: 'N520',
  voiceoverText: '',
  geminiModel: GEMINI_DEFAULT_MODEL,
  cameraLeadSec: 0.8,
  roomAreaOverrides: {},
  logoEnabled: true,
  logoKeyBlack: true,
  logoOpacity: 0.36,
  logoSize: 148,
  logoPos: 'top_right',
  logoImg: null,
  wallCutScale: 0.76,
  showRoomLabels: true,
  radarSpotlight: true,
  showRoomPhotos: true,
  declutterText: false, // Keep titles & room labels crisp and bright all segment long!
  parkingMode: 'car',
  archEffects: {
    auto: true,
    airflow: false,
    sunbeams: false,
    plumbing: false
  },
  costBreakdown: {
    total: '2,1 TỶ',
    items: ['Phần thô: 1,1 Tỷ', 'Hoàn thiện: 650 Triệu', 'Nội thất: 350 Triệu']
  },
  roomPhotos: {},
  featuredPhotoKeys: [], // Auto-populated up to MAX_FEATURED_ROOM_PHOTOS (4) standout rooms to keep frames crisp!
  bgmBuffer: null,
  bgmFileName: '',
  bgmVolume: 0.16,
  bgmSource: null,
  bgmGainNode: null,
  exportTailPad: 0.7,
  endingStyle: 'ending_cost_hero',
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
  postFxOnExport: false,
  tiltShift: false,
  sfxVolume: 0.18, // 18% subtle architectural SFX background level (15-20% range)
  seriesTag: 'NHÀ PHỐ 5×20M • 3 TẦNG HIỆN ĐẠI',
  floorLabel: '',
  ctaLabel: 'NHẬN MIỄN PHÍ BẢN VẼ & LIST THIẾT BỊ',
  nextTopic: buildDefaultCtaText('N520'),
  scenes: [],
  totalDuration: 0,
  currentTime: 0,
  activeSceneIdx: 0,
  isPlaying: false,
  isScrubbing: false,
  isExporting: false,
  playStartWall: 0,
  playStartCtx: null,
  playStartOffset: 0,
  singleSceneIdx: -1,
  lastTransitionIdx: -1,
  lastActiveRoomKey: '',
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
    voiceoverScriptInput: document.getElementById('voiceoverScriptInput'),
    btnAiBuildFromVoice: document.getElementById('btnAiBuildFromVoice'),
    aiVoiceStatus: document.getElementById('aiVoiceStatus'),
    aiBuildSummary: document.getElementById('aiBuildSummary'),
    houseCodeInput: document.getElementById('houseCodeInput'),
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
  return (str || 'nha-3d')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .toLowerCase().slice(0, 32) || 'nha-3d';
}

let toastTimer = null;
function showToast(msg) {
  if (!dom.toast) return;
  dom.toast.textContent = msg;
  dom.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 3000);
}
