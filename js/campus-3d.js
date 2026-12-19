import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import {
  OSM_BUILDINGS,
  OSM_ROADS,
  OSM_ZONES,
  OSM_POIS
} from './osm-overlay-data.js';

const BLOCK_TAG_IDS = new Set([
  'management', 'dblock', 'eblock', 'fblock', 'lblock'
]);

const BLOCK_TAG_LABELS = {
  management: 'M BLOCK · 1F LIB',
  dblock: 'NVIDIA LABS',
  eblock: 'CRDI · MECH',
  fblock: 'ECE DEPT',
  lblock: '5F GYM · HOD'
};

/**
 * Presidency University Interactive 3D Campus Engine
 * Powered by the custom Blender model (/assets/presidency_university.glb)
 * layered with real-time Three.js shadows, sun-time lighting, animated Fountain water jets,
 * campus shuttle buses, active floor highlight bands, animated 3D route ribbon, Flash comet,
 * aerial Fly Route & street-level Walk View, and click-to-inspect floor directory.
 */

const MOODS = {
  day: {
    label: '☀️ Day',
    skyTop: '#2563eb',
    skyHorizon: '#dbeafe',
    fog: '#bfdbfe',
    sunColor: 0xfff8eb,
    sunIntensity: 2.35,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x3b4d34,
    hemiIntensity: 1.05,
    ambientIntensity: 0.55,
    windowGlow: 0.08,
    lampIntensity: 0.0
  },
  sunset: {
    label: '🌅 Sunset',
    skyTop: '#0f172a',
    skyHorizon: '#fb923c',
    fog: '#1e293b',
    sunColor: 0xffb36b,
    sunIntensity: 2.1,
    hemiSky: 0x93c5fd,
    hemiGround: 0x2b1d1c,
    hemiIntensity: 0.85,
    ambientIntensity: 0.38,
    windowGlow: 0.85,
    lampIntensity: 1.4
  },
  night: {
    label: '🌙 Night',
    skyTop: '#020617',
    skyHorizon: '#0f172a',
    fog: '#060c1a',
    sunColor: 0x93c5fd,
    sunIntensity: 0.85,
    hemiSky: 0x3b82f6,
    hemiGround: 0x090d16,
    hemiIntensity: 0.50,
    ambientIntensity: 0.28,
    windowGlow: 1.45,
    lampIntensity: 2.5
  }
};

// Exact verified coordinates in /assets/presidency_university.glb space (1:1 aligned with 2D blueprint)
const GLB_COORDS = {
  entrance: [14.0, 1.2, -192.0],
  parking: [-12.3, 1.2, -172.5],
  facparking: [83.5, 1.2, -67],
  mainlawn: [38.8, 1.2, -107.1],
  sports: [-21.5, 1.2, -122.5],
  cricket: [-68.5, 1.2, -38],
  courts: [-106, 1.2, -38],
  fountain: [-12.5, 1.6, 0],
  hostel: [76.3, 4.0, -36],
  hr: [-19, 8.0, 33.5],
  registrar: [-24.8, 8.0, 50],
  coe: [1.5, 6.0, 52],
  dsa: [15, 6.0, 58],
  fee: [38, 4.5, 37.5],
  medical: [57, 4.5, 37.5],
  transport: [46.5, 4.5, 27],
  management: [64.0, 8.0, 58.0],
  library: [39, 8.0, 58],
  cafeteria: [102.6, 5.0, 30.3],
  dominos: [80.8, 5.0, 30.3],
  auditorium: [93.4, 8.0, 38.2],
  admission: [-58.3, 4.5, 32.2],
  commerce: [-41.1, 4.5, 39.1],
  dblock: [-105, 14.0, 19],
  eblock: [-105.5, 14.0, 45],
  fblock: [-105.5, 14.0, 72.5],
  lblock: [-106, 14.0, 100.3],
  engineering: [-84.8, 14.0, 51.3],
  hblock: [-60.5, 10.0, 50.0],
  jblock: [-71.3, 10.0, 64.5],
  kblock: [-54.5, 10.0, 73.0],
  media: [-79, 10.0, 84],
  sblock: [-90.5, 10.0, 125.3],
  law: [-78.0, 10.0, 108.8],
  npqru: [-63.8, 10.0, 126.1],
  design: [-73.8, 10.0, 149.2],
  foodhub: [-49.5, 10.0, 85]
};

// Paved GLB Road Centerline Graph (derived strictly from Road0..9 & open Fountain Plaza perimeter)
const ROAD_NODES = {
  g_gate: [18.5, -182],
  g_north: [16, -206],
  g_mid: [9, -115],
  g_south: [-3.5, -45],
  ml_s: [26, -152],
  ml_mid: [38.8, -107.1],
  ml_n: [44, -62],
  pl_n: [-16, -17],
  pl_ne: [0, -11.5],
  pl_e: [4.5, 0],
  pl_se: [0, 12],
  pl_s: [-12.5, 16.5],
  pl_sw: [-26, 11],
  pl_w: [-29.5, -1],
  pl_nw: [-25, -12.5],
  r0_e: [-23.5, -175],
  r0_m: [-88, -182],
  r0_w: [-158, -187],
  r2_e: [86.5, -217.5],
  r5_s: [81, -170],
  r4_n: [71.5, -172],
  r4_m: [64, -115],
  r4_s: [51.5, -45],
  r4_f: [26.5, 0],
  r4_b: [11.5, 20],
  r6_n: [74, -160],
  r6_m: [81.5, -100],
  r6_s: [96, -55],
  r8_n2: [58, 6],
  r8_n3: [91.5, 11],
  r8_e1: [116.5, 25],
  r8_e2: [121.5, 75],
  r8_s1: [91.5, 85],
  r8_s2: [55, 74],
  r8_s3: [15, 70],
  r8_s4: [1.5, 68],
  r8_fee: [31.5, 3],
  r8_mba_s: [68.5, 8],
  r8_mba_n: [68.5, 47],
  r8_mba_w: [34, 47],
  r7_nw0: [-36, -14],
  r7_nw1: [-52, -1],
  r7_nw2: [-105, 2],
  r7_nw3: [-132, 5],
  r7_w1: [-133.5, 19],
  r7_w2: [-133.5, 45],
  r7_w3: [-132.5, 72.5],
  r7_w4: [-132, 100.5],
  r7_w5: [-125, 148],
  r7_sw: [-106, 182],
  r7_s: [-78, 188],
  r7_se: [-54, 180],
  r7_e1: [-43.5, 145],
  r7_e2: [-42, 115.5],
  r7_e3: [-43.5, 84],
  r7_e4: [-42.5, 52],
  r7_e5: [-42, 24],
  r9_w: [-70, 5],
  c_n: [-80, 3],
  c_e: [-79, 44],
  c_f: [-82, 72],
  c_l: [-83.5, 100],
  c_s: [-81, 132],
  c_sw: [-90, 160]
};

const ROAD_LINKS = [
  ['g_gate', 'r0_e'], ['r0_e', 'r0_m'], ['r0_m', 'r0_w'],
  ['g_gate', 'g_north'], ['g_north', 'r2_e'], ['r2_e', 'r5_s'], ['r5_s', 'r4_n'], ['r5_s', 'r6_n'],
  ['g_gate', 'g_mid'], ['g_mid', 'g_south'], ['g_south', 'pl_n'],
  ['g_gate', 'ml_s'], ['r0_e', 'ml_s'], ['ml_s', 'ml_mid'], ['ml_mid', 'ml_n'], ['ml_mid', 'g_mid'], ['ml_n', 'r4_s'], ['ml_n', 'r4_f'], ['r4_s', 'r8_n2'], ['r4_s', 'r8_n3'],
  ['pl_n', 'pl_ne'], ['pl_ne', 'pl_e'], ['pl_e', 'pl_se'], ['pl_se', 'pl_s'],
  ['pl_s', 'pl_sw'], ['pl_sw', 'pl_w'], ['pl_w', 'pl_nw'], ['pl_nw', 'pl_n'],
  ['pl_e', 'r4_f'], ['pl_se', 'r4_b'], ['pl_w', 'r7_nw0'], ['pl_sw', 'r7_e5'],
  ['r4_n', 'r4_m'], ['r4_m', 'r4_s'], ['r4_s', 'r4_f'], ['r4_f', 'r4_b'],
  ['r6_n', 'r6_m'], ['r6_m', 'r6_s'], ['r6_s', 'r4_s'], ['r8_n3', 'r6_s'],
  ['r4_f', 'r8_fee'], ['r8_fee', 'r8_n2'], ['r8_n2', 'r8_n3'], ['r8_n3', 'r8_e1'], ['r8_e1', 'r8_e2'],
  ['r8_n2', 'r8_mba_s'], ['r8_mba_s', 'r8_mba_n'], ['r8_mba_n', 'r8_mba_w'], ['r8_mba_n', 'r8_s2'], ['r8_mba_w', 'r8_s3'],
  ['r8_e2', 'r8_s1'], ['r8_s1', 'r8_s2'], ['r8_s2', 'r8_s3'], ['r8_s3', 'r8_s4'],
  ['r7_nw0', 'r7_nw1'], ['r7_nw1', 'r9_w'], ['r9_w', 'c_n'], ['c_n', 'r7_nw2'], ['r7_nw2', 'r7_nw3'],
  ['c_n', 'c_e'], ['c_e', 'c_f'], ['c_f', 'c_l'], ['c_l', 'c_s'], ['c_s', 'c_sw'],
  ['c_sw', 'r7_s'], ['c_sw', 'r7_sw'],
  ['r7_nw3', 'r7_w1'], ['r7_w1', 'r7_w2'], ['r7_w2', 'r7_w3'], ['r7_w3', 'r7_w4'],
  ['r7_w4', 'r7_w5'], ['r7_w5', 'r7_sw'], ['r7_sw', 'r7_s'], ['r7_s', 'r7_se'],
  ['r7_se', 'r7_e1'], ['r7_e1', 'r7_e2'], ['r7_e2', 'r7_e3'], ['r7_e3', 'r7_e4'],
  ['r7_e4', 'r7_e5'], ['r7_e5', 'r7_nw0']
];

const VERTEX_TO_ROAD = {
  entrance: 'g_gate',
  parking: 'r0_e',
  sports: 'g_mid',
  fountain: 'pl_n',
  facparking: 'r4_m',
  mainlawn: 'ml_mid',
  hostel: 'r4_s',
  fee: 'r8_fee',
  medical: 'r8_fee',
  transport: 'r4_b',
  hr: 'pl_s',
  registrar: 'r7_e5',
  coe: 'r8_s4',
  dsa: 'r8_s3',
  management: 'r8_mba_n',
  library: 'r8_s2',
  dominos: 'r8_s2',
  cafeteria: 'r8_s1',
  auditorium: 'r8_n3',
  admission: 'r7_e5',
  commerce: 'r7_e5',
  hblock: 'c_e',
  jblock: 'c_f',
  kblock: 'r7_e3',
  media: 'c_f',
  foodhub: 'r7_e3',
  npqru: 'c_s',
  design: 'r7_se',
  sblock: 'c_s',
  law: 'c_l',
  lblock: 'c_l',
  fblock: 'c_f',
  eblock: 'c_e',
  engineering: 'c_e',
  dblock: 'c_n',
  cricket: 'r9_w',
  courts: 'r7_nw2'
};

export class Campus3DViewer {
  constructor(canvas, getState, onSelectBuilding, onZoomChange, onFlyChange) {
    this.canvas = canvas;
    this.getState = getState;
    this.onSelectBuilding = onSelectBuilding;
    this.onZoomChange = onZoomChange || (() => {});
    this.onFlyChange = onFlyChange || (() => {});

    // Framed smoothly to match the Blender aerial showcase render
    this.defaultCam = { yaw: -0.58, pitch: 0.46, dist: 275, targetX: -12, targetZ: -12 };
    this.camCur = { ...this.defaultCam };
    this.camGoal = { ...this.defaultCam };

    this.dragMode = 'pan';
    this.isDragging = false;
    this.isOrbiting = false;
    this.dragMoved = false;
    this.lastX = 0;
    this.lastY = 0;
    this.lastNDCX = 0;
    this.lastNDCY = 0;
    this.hoverTipEl = this.canvas.parentElement?.querySelector('#cam3d-hover-tip') || null;
    if (!this.hoverTipEl && this.canvas.parentElement && typeof document !== 'undefined') {
      const tip = document.createElement('div');
      tip.id = 'cam3d-hover-tip';
      tip.style.cssText = 'position:absolute;pointer-events:none;z-index:12;display:none;padding:4px 9px;border-radius:6px;background:rgba(15,23,42,0.92);border:1px solid rgba(56,189,248,0.55);color:#f8fafc;font-size:11.5px;font-weight:600;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,0.4);transform:translate(12px,-28px);';
      this.canvas.parentElement.appendChild(tip);
      this.hoverTipEl = tip;
    }

    this.hoveredId = null;
    this.selectedId = null;
    this.active = false;
    this.rafId = null;
    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.moodKey = 'day';
    this.sunHour = 12.5;
    this.flyMode = 'none';
    this.flyActive = false;
    this.flyProgress = 0;
    this.lastRouteKey = '';
    this.lastGraphFlag = '';
    this.lastWeightFlag = '';
    this.lastBlockTagFlag = '';
    this.lastCrowdFlag = '';
    this.lastCustomFlag = '';
    this.lastLayerVisFlag = '';
    this.osmBuilt = false;
    this.spriteMatCache = new Map();

    this.interactiveMeshes = [];
    this.customInteractiveMeshes = [];
    this.labelEntries = [];
    this.missingMeshEntries = [];
    this.greeneryMeshes = [];
    this.buildingBounds = new Map();
    this.buildingStairAnchor = new Map();
    this.stairGroupsById = new Map();
    this.floorHighlightBox = null;
    this.glassMaterials = [];
    this.lampBulbs = [];
    this.students = [];
    this.fountainDroplets = [];
    this.fountainRipples = [];
    this.routeAnimData = null;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-99, -99);

    this._buildMetadata();
    this._initThree();
    this._loadBlenderGLB();
    this._buildFountainEffects();
    this._buildStreetlampsAndStudents();
    this._applyMood('day');
    this._bindEvents();
  }

  _buildMetadata() {
    this.structures = [
      { id: 'management', name: 'SCHOOL OF MANAGEMENT', shortLabel: 'M BLOCK · MBA/SOM', block: 'M Block', floors: 4, details: '4 Floors (MG, MF, MS, MT / MIV) · 1F: Central & Tech Library · Lift' },
      { id: 'library', name: 'LIBRARY (M BLOCK 1F)', shortLabel: '1F LIBRARY', block: 'M Block · 1F', floors: 4, details: 'Located on M Block 1st Floor · Central & Technical Library' },
      { id: 'auditorium', name: 'AUDITORIUM', shortLabel: 'AUDITORIUM', block: 'Audi', floors: 2, details: '500+ Seat Main Auditorium · Cultural & Seminar Venue' },
      { id: 'cafeteria', name: 'CAFETERIA', shortLabel: 'CAFETERIA', block: 'Food Ct', floors: 2, details: 'Main Campus Canteen · Multi-Floor Dining' },
      { id: 'dsa', name: 'DSA', shortLabel: 'DSA', block: 'DSA', floors: 2, details: 'Department of Student Affairs' },
      { id: 'coe', name: 'CONTROLLER OF EXAMINATION', shortLabel: 'COE', block: 'COE', floors: 4, details: 'Examination Cell · Central Admin Wing' },
      { id: 'hr', name: 'HR OFFICE', shortLabel: 'HR BLOCK', block: 'Admin-HR', floors: 3, details: 'Human Resources & Admin Canopy Courtyard' },
      { id: 'fee', name: 'FEE COUNTER / MEDICAL', shortLabel: 'FEE / MED', block: 'Accounts', floors: 2, details: 'Fee Counter, Medical Center, Federal Bank ATM & CCD' },
      { id: 'medical', name: 'MEDICAL', shortLabel: 'MEDICAL', block: 'Med', floors: 1, details: 'Campus Medical Room' },
      { id: 'admission', name: 'ADMISSION OFFICE', shortLabel: 'ADMISSION', block: 'D-Front', floors: 2, details: 'Admissions Front Office' },
      { id: 'dblock', name: 'D BLOCK (NVIDIA LABS)', shortLabel: 'D BLOCK', block: 'D Block', floors: 4, details: 'D Block (DGL01–03 NVIDIA Labs, DI–DIV) · Stationery (GF)' },
      { id: 'eblock', name: 'E BLOCK (CRDI & MECH)', shortLabel: 'E BLOCK', block: 'E Block', floors: 4, details: 'E Block · Seminar Halls 3–4, Law Lib (2F), CRDI (4F)' },
      { id: 'fblock', name: 'F BLOCK (ECE DEPT)', shortLabel: 'F BLOCK', block: 'F Block', floors: 4, details: 'F Block · Electronics Dept & Seminar Halls 1–2' },
      { id: 'lblock', name: 'L BLOCK (GYM & HOD)', shortLabel: 'L BLOCK', block: 'L Block', floors: 5, details: 'L Block · HOD Cabins (2F), Gym (5F), Hatti Kaapi' },
      { id: 'hblock', name: 'H BLOCK', shortLabel: 'H BLOCK', block: 'H Block', floors: 4, details: 'H Block Engineering Academic Wing (4 Floors)' },
      { id: 'jblock', name: 'J BLOCK', shortLabel: 'J BLOCK', block: 'J Block', floors: 4, details: 'J Block Engineering Academic Wing (4 Floors)' },
      { id: 'kblock', name: 'K BLOCK', shortLabel: 'K BLOCK', block: 'K Block', floors: 4, details: 'K Block Engineering Academic Wing (4 Floors)' },
      { id: 'npqru', name: 'N / P / Q / R / U BLOCKS', shortLabel: 'N·P·Q·R·U', block: 'N·P·Q·R·U', floors: 6, details: '6-Floor Engineering Wing (N Physics, P Stalls, Q/R/U)' },
      { id: 'sblock', name: 'S BLOCK (MAKER SPACE)', shortLabel: 'S BLOCK', block: 'S Block', floors: 6, details: 'S Block · Build Club, Law Lib (5F), Faculty Cabins (6F)' },
      { id: 'hostel', name: 'HOSTEL MESS', shortLabel: 'HOSTEL MESS', block: 'Mess', floors: 2, details: 'Hostel Dining Hall & Mess' },
      { id: 'fountain', name: 'FOUNTAIN', shortLabel: 'FOUNTAIN', block: 'Hub', floors: 1, details: 'Central Campus Roundabout & Fountain Plaza' },
      { id: 'sports', name: 'SPORTS FIELD', shortLabel: 'FOOTBALL COURT', block: 'Field', floors: 1, details: 'Main Football Field & Track' },
      { id: 'courts', name: 'SPORTS COURTS (BB/VB/KB)', shortLabel: 'BASKET COURT', block: 'Courts', floors: 1, details: 'Basketball, Volleyball & Kabaddi Courts' },
      { id: 'cricket', name: 'CRICKET PITCH', shortLabel: 'CRICKET NETS', block: 'Nets', floors: 1, details: 'Cricket Practice Pitch & Nets' },
      { id: 'facparking', name: 'FACULTY & STAFF PARKING', shortLabel: 'FACULTY PARKING', block: 'Fac. Pkg', floors: 1, details: '4W & 2W Faculty / Staff Parking along West Avenue' },
      { id: 'parking', name: 'PARKING AREA', shortLabel: 'PARKING', block: 'Parking', floors: 1, details: 'Student 2-Wheeler & Visitor Parking near Main Gate' },
      { id: 'entrance', name: 'UNIVERSITY ENTRANCE', shortLabel: 'MAIN GATE', block: 'Gate 1', floors: 1, details: 'Main Entrance Gate & Security Frisking' },
      { id: 'registrar', name: 'OFFICE OF THE REGISTRAR', shortLabel: 'REGISTRAR', block: 'D-Reg', floors: 3, details: 'HR-2 Admin Annex (1F Link toward D Block)' },
      { id: 'transport', name: 'TRANSPORT OFFICE', shortLabel: 'TRANSPORT', block: 'Transp.', floors: 1, details: 'Shuttle & AC Bus Desk (Mon–Sat 6 AM–7 PM · +91 9742255744)' },
      { id: 'commerce', name: 'SCHOOL OF COMMERCE', shortLabel: 'COMMERCE', block: 'C/Com', floors: 4, details: 'Commerce Academic Wing (Beside HR & Admission)' },
      { id: 'engineering', name: 'SCHOOL OF ENGINEERING', shortLabel: 'SOE WING', block: 'SoE', floors: 4, details: 'School of Engineering Main Courtyard (D/E/F/H/J)' },
      { id: 'media', name: 'SCHOOL OF MEDIA STUDIES', shortLabel: 'MEDIA', block: 'Media', floors: 4, details: 'TV, Editing & Podcast Studios' },
      { id: 'law', name: 'SCHOOL OF LAW', shortLabel: 'LAW WING', block: 'Law', floors: 4, details: 'Law Wing · Moot Court Hall (Law Lib in E-2F & S-5F)' },
      { id: 'design', name: 'SCHOOL OF DESIGN (UB)', shortLabel: 'UB DESIGN', block: 'UB', floors: 4, details: 'UB Block · Draughting Studio DT04 (3F), Textile/Product Labs' },
      { id: 'foodhub', name: 'UDAYA UPAHAR / FOOD STALLS', shortLabel: 'FOOD HUB', block: 'Food Hub', floors: 1, details: 'Udaya Upahar, Cafe Taj Delight, Lassi & Momo Stalls' },
      { id: 'dominos', name: "DOMINO'S PIZZA", shortLabel: "DOMINO'S", block: "Domino's", floors: 1, details: "Domino's Express Counter (Beside Cafeteria)" },
      { id: 'mainlawn', name: 'MAIN LAWN', shortLabel: 'MAIN LAWN', block: 'Main Lawn', floors: 1, details: 'Walkable Central Lawn Shortcut (Gate ↔ Hostel/Audi/Fountain)' }
    ];
    this.structById = new Map(this.structures.map((s) => [s.id, s]));

    // Precompute road adjacency list & edge lengths once instead of rebuilding per route
    this._roadAdj = new Map();
    Object.keys(ROAD_NODES).forEach((k) => this._roadAdj.set(k, []));
    ROAD_LINKS.forEach(([u, v]) => {
      const a = ROAD_NODES[u], b = ROAD_NODES[v];
      if (!a || !b) return;
      const w = Math.hypot(a[0] - b[0], a[1] - b[1]);
      this._roadAdj.get(u).push([v, w]);
      this._roadAdj.get(v).push([u, w]);
    });
    this._lastHoverPickTs = 0;
  }

  _disposeGroup(group) {
    if (!group) return;
    const cachedMats = this.spriteMatCache ? new Set(this.spriteMatCache.values()) : null;
    group.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const m of mats) {
        if (!m || (cachedMats && cachedMats.has(m))) continue;
        if (m.map && typeof m.map.dispose === 'function') m.map.dispose();
        if (typeof m.dispose === 'function') m.dispose();
      }
    });
    group.clear();
  }

  _nodeTo3D(node, graphVertices) {
    if (!node) return new THREE.Vector3(0, 2, 0);
    const fixed = GLB_COORDS[node.id];
    if (fixed) return new THREE.Vector3(fixed[0], fixed[1], fixed[2]);

    // Custom added vertex: exact inverse of 2D SVG projection (scale 2.38 around Fountain 460, 595)
    const x = -12.5 - (node.x - 460) / 2.38;
    const z = -(node.y - 595) / 2.38;
    return new THREE.Vector3(x, 4, z);
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(MOODS.day.fog, 0.00085);

    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 2, 3200);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    // Atmospheric sky dome shader
    const skyGeo = new THREE.SphereGeometry(1800, 32, 20);
    this.skyUniforms = {
      topColor: { value: new THREE.Color(MOODS.day.skyTop) },
      bottomColor: { value: new THREE.Color(MOODS.day.skyHorizon) }
    };
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y * 1.6, 0.0, 1.0);
          gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.6)), 1.0);
        }
      `
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x3b4d34, 1.05);
    this.scene.add(this.hemiLight);

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfff8eb, 2.35);
    this.sunLight.position.set(160, 260, -140);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 900;
    const d = 240;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.scene.add(this.sunLight);

    this.fountainGlow = new THREE.PointLight(0x38bdf8, 1.8, 65, 1.6);
    this.fountainGlow.position.set(-12.5, 10, 0);
    this.scene.add(this.fountainGlow);

    this.flashPointLight = new THREE.PointLight(0xfbbf24, 0, 55, 1.5);
    this.scene.add(this.flashPointLight);

    this.glbGroup = new THREE.Group();
    this.graphEdgesGroup = new THREE.Group();
    this.edgeWeightsGroup = new THREE.Group();
    this.blockTagsGroup = new THREE.Group();
    this.osmGroup = new THREE.Group();
    this.osmGroup.visible = false;
    this.customGroup = new THREE.Group();
    this.crowdGroup = new THREE.Group();
    this.stairsGroup = new THREE.Group();
    this.routeGroup = new THREE.Group();

    // Glowing floor highlight wrap
    const fhGeo = new THREE.BoxGeometry(1, 1, 1);
    const fhMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.52,
      depthWrite: false
    });
    this.floorHighlightBox = new THREE.Mesh(fhGeo, fhMat);
    this.floorHighlightBox.visible = false;

    // Live GPS Beacon ("You Are Here")
    this.gpsGroup = new THREE.Group();
    const gpsCore = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    gpsCore.position.y = 3.2;
    const gpsRing = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 4.6, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    gpsRing.rotation.x = -Math.PI / 2;
    gpsRing.position.y = 0.35;
    this.gpsPulseRing = gpsRing;
    this.gpsGroup.add(gpsCore, gpsRing);
    this.gpsGroup.visible = false;

    this.scene.add(
      this.glbGroup,
      this.osmGroup,
      this.graphEdgesGroup,
      this.edgeWeightsGroup,
      this.blockTagsGroup,
      this.customGroup,
      this.crowdGroup,
      this.stairsGroup,
      this.routeGroup,
      this.floorHighlightBox,
      this.gpsGroup
    );
  }

  _mapGlbNameToId(rawName) {
    if (!rawName) return null;
    const n = rawName.toUpperCase();
    if (n.includes('MBA') || n.includes('SOM')) return 'management';
    if (n.includes('AUDITORIUM')) return 'auditorium';
    if (n.includes('HOSTEL')) return 'hostel';
    if (n.includes('FEE') || n.includes('MED')) return 'fee';
    if (n.includes('COE')) return 'coe';
    if (n.includes('DSA')) return 'dsa';
    if (n.includes('HR-2') || n.includes('REGISTRAR')) return 'registrar';
    if (n.includes('HR')) return 'hr';
    if (n.includes('ADMISSION')) return 'admission';
    if (n === 'BLDG_D' || n === 'ROOF_D' || n.startsWith('LABEL_D')) return 'dblock';
    if (n === 'BLDG_E' || n === 'ROOF_E' || n.startsWith('LABEL_E')) return 'eblock';
    if (n === 'BLDG_F' || n === 'ROOF_F' || n.startsWith('LABEL_F')) return 'fblock';
    if (n === 'BLDG_L' || n === 'ROOF_L' || n.startsWith('LABEL_L')) return 'lblock';
    if (n === 'BLDG_S' || n === 'ROOF_S' || n.startsWith('LABEL_S')) return 'sblock';
    if (n.startsWith('BLDG_H') || n.startsWith('ROOF_H') || n.startsWith('LABEL_H')) return 'hblock';
    if (n.startsWith('BLDG_J') || n.startsWith('ROOF_J') || n.startsWith('LABEL_J')) return 'jblock';
    if (n.startsWith('BLDG_K') || n.startsWith('ROOF_K') || n.startsWith('LABEL_K')) return 'kblock';
    if (
      n.startsWith('BLDG_N') || n.startsWith('BLDG_P') || n.startsWith('BLDG_Q') ||
      n.startsWith('BLDG_R') || n.startsWith('BLDG_U') ||
      n.startsWith('ROOF_N') || n.startsWith('ROOF_P') || n.startsWith('ROOF_Q') ||
      n.startsWith('ROOF_R') || n.startsWith('ROOF_U')
    ) return 'npqru';
    if (n.includes('FOUNTAIN') || n === 'PLAZA') return 'fountain';
    if (n === 'MAINLAWN' || n.includes('MAIN LAWN')) return 'mainlawn';
    if (n.includes('FOOTBALL')) return 'sports';
    if (n.includes('BASKET')) return 'courts';
    if (n.includes('CRICKET')) return 'cricket';
    if (n === 'FAC4W' || n === 'FACTW' || n === 'FOURW') return 'facparking';
    if (n === 'VISITOR') return 'parking';
    if (n.includes('FRISK') || n.includes('MAIN GATE')) return 'entrance';
    return null;
  }

  _svgTo3D(px, py, y = 0.6) {
    return new THREE.Vector3(
      -12.5 - (px - 460) / 2.38,
      y,
      -(py - 595) / 2.38
    );
  }

  _isMissingGlbMeshName(rawName) {
    if (!rawName) return false;
    const n = rawName.trim();
    if (n === 'BasketCourt' || n === 'Fac4W' || n === 'FacTW') return true;
    return /^(?:Bldg|Roof|Win|Label)_(?:D|E|F|L|S|H|J|K|N|P|Q|R|U)(?:$|_|\s)/i.test(n);
  }

  _makeBadgeSprite(text, opts = {}) {
    const fg = opts.fg || '#e2e8f0';
    const bg = opts.bg || 'rgba(15, 23, 42, 0.88)';
    const border = opts.border || 'rgba(56, 189, 248, 0.72)';
    const fontSize = opts.fontSize || 24;
    const heightWorld = opts.heightWorld || 3.4;
    const mono = opts.mono !== false;
    const key = `${text}|${fg}|${bg}|${border}|${fontSize}|${mono ? 1 : 0}`;

    let cached = this.spriteMatCache.get(key);
    if (!cached) {
      const cvs = document.createElement('canvas');
      const ctx = cvs.getContext('2d');
      const font = `700 ${fontSize}px ${mono ? 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' : 'system-ui, -apple-system, "Segoe UI", sans-serif'}`;
      ctx.font = font;
      const metrics = ctx.measureText(text);
      const padX = Math.round(fontSize * 0.65);
      const padY = Math.round(fontSize * 0.42);
      const w = Math.max(64, Math.ceil(metrics.width + padX * 2));
      const h = Math.max(32, Math.ceil(fontSize + padY * 2));
      cvs.width = w;
      cvs.height = h;

      ctx.font = font;
      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 3;
      const r = 8;
      ctx.beginPath();
      ctx.roundRect(1.5, 1.5, w - 3, h - 3, r);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 1);

      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false
      });
      cached = { mat, aspect: w / h };
      this.spriteMatCache.set(key, cached);
    }

    const sprite = new THREE.Sprite(cached.mat);
    sprite.scale.set(heightWorld * cached.aspect, heightWorld, 1);
    sprite.raycast = () => {};
    return sprite;
  }

  _buildOsmOverlay3D() {
    if (this.osmBuilt) return;
    this.osmBuilt = true;
    this.osmGroup.clear();

    // OSM Zones (Lawns, Fountain Plaza, University Pitch)
    const zoneFillMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const zoneLineMat = new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.9 });
    OSM_ZONES.forEach((z) => {
      if (!z.pts || z.pts.length < 3) return;
      const pts3 = z.pts.map(([x, y]) => this._svgTo3D(x, y, 0.55));
      const shape = new THREE.Shape();
      shape.moveTo(pts3[0].x, -pts3[0].z);
      for (let i = 1; i < pts3.length; i++) shape.lineTo(pts3[i].x, -pts3[i].z);
      const meshGeo = new THREE.ShapeGeometry(shape);
      meshGeo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(meshGeo, zoneFillMat);
      mesh.position.y = 0.55;
      this.osmGroup.add(mesh);

      const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts3), zoneLineMat);
      this.osmGroup.add(loop);
    });

    // OSM Roads & Footways
    const footMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88 });
    const roadMat = new THREE.LineBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.9 });
    OSM_ROADS.forEach((r) => {
      if (!r.pts || r.pts.length < 2) return;
      const pts3 = r.pts.map(([x, y]) => this._svgTo3D(x, y, 0.85));
      this.osmGroup.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts3),
        r.kind === 'footway' ? footMat : roadMat
      ));
    });

    // OSM Building Outlines + Volumetric Wireframes + Labels
    const bldgBaseMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.20,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const bldgEdgeMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 });
    OSM_BUILDINGS.forEach((b) => {
      if (!b.pts || b.pts.length < 3) return;
      const basePts = b.pts.map(([x, y]) => this._svgTo3D(x, y, 0.75));
      const topPts = b.pts.map(([x, y]) => this._svgTo3D(x, y, 7.5));
      const shape = new THREE.Shape();
      shape.moveTo(basePts[0].x, -basePts[0].z);
      for (let i = 1; i < basePts.length; i++) shape.lineTo(basePts[i].x, -basePts[i].z);
      const footGeo = new THREE.ShapeGeometry(shape);
      footGeo.rotateX(-Math.PI / 2);
      const footMesh = new THREE.Mesh(footGeo, bldgBaseMat);
      footMesh.position.y = 0.75;
      this.osmGroup.add(footMesh);

      this.osmGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(basePts), bldgEdgeMat));
      this.osmGroup.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(topPts), bldgEdgeMat));

      const pillarPts = [];
      for (let i = 0; i < basePts.length; i++) {
        pillarPts.push(basePts[i], topPts[i]);
      }
      this.osmGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pillarPts), bldgEdgeMat));

      if (b.name && b.name !== 'OSM Building') {
        const cx = b.pts.reduce((s, p) => s + p[0], 0) / b.pts.length;
        const cy = b.pts.reduce((s, p) => s + p[1], 0) / b.pts.length;
        const sp = this._makeBadgeSprite(`OSM: ${b.name}`, {
          fg: '#fef08a',
          bg: 'rgba(120, 53, 15, 0.9)',
          border: '#f59e0b',
          fontSize: 22,
          heightWorld: 3.6,
          mono: false
        });
        sp.position.copy(this._svgTo3D(cx, cy, 10.5));
        this.osmGroup.add(sp);
      }
    });

    // OSM POIs
    const poiGeo = new THREE.SphereGeometry(1.15, 10, 10);
    const poiMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    OSM_POIS.forEach((p, idx) => {
      const pos = this._svgTo3D(p.x, p.y, 2.4);
      const m = new THREE.Mesh(poiGeo, poiMat);
      m.position.copy(pos);
      this.osmGroup.add(m);
      if (p.label && p.label !== 'Gate') {
        const sp = this._makeBadgeSprite(p.label, {
          fg: '#fde047',
          bg: 'rgba(15, 23, 42, 0.9)',
          border: '#f59e0b',
          fontSize: 20,
          heightWorld: 3.1,
          mono: false
        });
        sp.position.set(pos.x, 6.2 + (idx % 4) * 3.4, pos.z);
        this.osmGroup.add(sp);
      }
    });
  }

  _syncLayerVisibility(state) {
    const showMissing = Boolean(state.showMissing);
    const showLabels = Boolean(state.showLabels);
    const showGreenery = Boolean(state.showGreenery);
    const showOsm = Boolean(state.showOsm);

    const visKey = `${showMissing}-${showLabels}-${showGreenery}-${showOsm}`;
    if (this.lastLayerVisFlag !== visKey) {
      this.lastLayerVisFlag = visKey;

      for (const entry of this.missingMeshEntries) {
        entry.mesh.visible = showMissing;
      }
      for (const entry of this.labelEntries) {
        entry.mesh.visible = showLabels && (!entry.missing || showMissing);
      }
      for (const mesh of this.greeneryMeshes) {
        if (mesh.userData?.permanentHidden) continue;
        mesh.visible = showGreenery;
      }
      for (const [bId, sGroup] of this.stairGroupsById.entries()) {
        const nodeMissing = Boolean(state.graph?.vertices?.get(bId)?.missing);
        sGroup.visible = !nodeMissing || showMissing;
      }

      if (showOsm && !this.osmBuilt) {
        this._buildOsmOverlay3D();
      }
      this.osmGroup.visible = showOsm;
    }
  }

  _loadBlenderGLB() {
    const loader = new GLTFLoader();
    loader.load(
      './assets/presidency_university.glb',
      (gltf) => {
        const root = gltf.scene;
        const matVisited = new Set();
        let roadMaterialRef = null;

        // Clear filler trees inside the connecting courtyard aisle between D/E/F/L/S and Admission/H/J/N/P/Q/U
        const aislePoly = [
          [-86.0, 1.0], [-85.8, 9.0], [-86.3, 33.0], [-86.3, 111.5], [-82.8, 111.8],
          [-82.8, 139.2], [-94.0, 145.0], [-94.0, 166.0], [-92.0, 191.0], [-84.5, 191.0],
          [-85.5, 166.0], [-85.5, 152.0], [-79.3, 142.5], [-79.3, 126.0], [-80.8, 105.0],
          [-80.8, 86.0], [-77.8, 71.5], [-77.8, 57.5], [-71.8, 57.5], [-71.8, 42.5],
          [-69.8, 41.5], [-69.8, 33.5], [-73.0, 32.0], [-74.0, 1.0]
        ];
        const pointInAisle = (px, pz) => {
          let inside = false;
          for (let i = 0, j = aislePoly.length - 1; i < aislePoly.length; j = i++) {
            const [xi, zi] = aislePoly[i];
            const [xj, zj] = aislePoly[j];
            if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) {
              inside = !inside;
            }
          }
          return inside;
        };

        // Collect all tree meshes first, cluster trunk + canopy pieces at the same (x, z),
        // then clear sports/courtyard grounds & thin dense clusters cleanly with no orphan trunks
        const treeCandidates = [];
        const rawTreeMeshes = [];

        root.traverse((obj) => {
          if (!obj.isMesh) return;
          const nm = obj.name || '';
          if (nm.toUpperCase().includes('FEE')) {
            obj.position.x += 15;
            obj.position.z += 2;
            obj.updateMatrixWorld(true);
          }
          if (nm.toUpperCase().includes('ADMISSION')) {
            if (nm === 'Label_ADMISSION') {
              obj.position.z = 32.2;
              obj.scale.z *= 1.3;
            } else {
              obj.scale.z *= 2.4;
              obj.position.z = 32.2;
            }
            obj.updateMatrixWorld(true);
          }
          if (nm === 'Road7') {
            roadMaterialRef = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          }
          const parentNm = obj.parent?.name || '';
          const isTreeMesh = /^tree(?:[._\s]|$)/i.test(nm) || /^tree(?:[._\s]|$)/i.test(parentNm);
          if (isTreeMesh) {
            const tBox = new THREE.Box3().setFromObject(obj);
            const tCtr = new THREE.Vector3();
            tBox.getCenter(tCtr);
            rawTreeMeshes.push({ mesh: obj, x: tCtr.x, z: tCtr.z });
            return;
          } else if (nm === 'LawnE' || nm === 'LawnW' || nm === 'MainLawn' || nm === 'SportsArea') {
            this.greeneryMeshes.push(obj);
          }

          const isMissingMesh = this._isMissingGlbMeshName(nm);
          if (nm.startsWith('Label_')) {
            this.labelEntries.push({ mesh: obj, missing: isMissingMesh });
          } else if (isMissingMesh) {
            this.missingMeshEntries.push({ mesh: obj });
          }
          if (nm.startsWith('Fountain')) {
            obj.scale.multiplyScalar(0.58);
          } else if (nm === 'Label_FOUNTAIN') {
            obj.scale.multiplyScalar(0.62);
            obj.position.y = 1.45;
          } else if (nm === 'Plaza') {
            obj.scale.x *= 0.84;
            obj.scale.z *= 0.84;
          }
          const isGround = nm === 'Ground' || nm === 'CampusSoil';
          obj.receiveShadow = true;
          obj.castShadow = !isGround && !nm.startsWith('Road') && !nm.startsWith('Lawn') && !nm.includes('Court') && !nm.includes('Pitch');

          // Enhance materials (glass glow, crisp shadows, glossy water)
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m || matVisited.has(m)) return;
            matVisited.add(m);
            if (m.name === 'glass') {
              m.emissive = new THREE.Color(0xfde68a);
              m.emissiveIntensity = MOODS[this.moodKey]?.windowGlow ?? 0.1;
              m.roughness = 0.2;
              m.metalness = 0.6;
              this.glassMaterials.push(m);
            } else if (m.name === 'water') {
              m.emissive = new THREE.Color(0x0284c7);
              m.emissiveIntensity = 0.45;
              m.roughness = 0.12;
              m.metalness = 0.6;
            }
          });

          const id = this._mapGlbNameToId(nm);
          if (id) {
            const struct = this.structById.get(id) || {
              id,
              name: nm.replace(/^Bldg_/, '').replace(/\s+/g, ' '),
              block: id.toUpperCase(),
              floors: 4,
              details: 'Presidency University Campus Building'
            };
            obj.userData.struct = struct;
            this.interactiveMeshes.push(obj);

            if (nm.startsWith('Bldg_')) {
              const box = new THREE.Box3().setFromObject(obj);
              const existing = this.buildingBounds.get(id);
              if (existing) existing.union(box);
              else this.buildingBounds.set(id, box);
            }
          }
        });

        // Cluster trunk & foliage meshes by proximity so every tree hides/shows completely
        const treeClusters = [];
        for (const item of rawTreeMeshes) {
          let cluster = treeClusters.find((c) => Math.hypot(c.x - item.x, c.z - item.z) < 3.5);
          if (!cluster) {
            cluster = { x: item.x, z: item.z, meshes: [] };
            treeClusters.push(cluster);
          }
          cluster.meshes.push(item.mesh);
        }
        const keptTreeClusters = [];
        for (const c of treeClusters) {
          const blockedZone =
            pointInAisle(c.x, c.z) ||
            (c.x > -87 && c.x < -67.5 && c.z > 12 && c.z < 156) ||
            (c.x > -72 && c.x < -46 && c.z > 14 && c.z < 36) ||
            (c.x > 25 && c.x < 72 && c.z > 8 && c.z < 50) ||
            // Open Sports Field / Cricket / Courts quadrant where extra GLB forest trees sat
            (c.x > -128 && c.x < -28 && c.z > -115 && c.z < -6) ||
            (c.x > -120 && c.x < -12 && c.z > -165 && c.z < -95);
          const minGap = c.x < -15 ? 24 : 15;
          const keep = !blockedZone && !keptTreeClusters.some((k) => Math.hypot(k.x - c.x, k.z - c.z) < minGap);
          if (keep) {
            keptTreeClusters.push(c);
            c.meshes.forEach((m) => this.greeneryMeshes.push(m));
          } else {
            c.meshes.forEach((m) => {
              m.visible = false;
              m.userData.permanentHidden = true;
            });
          }
        }

        this.glbGroup.add(root);

        // Add single continuous paved connecting road between D/E/F/L/S and Admission/H/J/N/Q/U
        const aisleShape = new THREE.Shape();
        aisleShape.moveTo(aislePoly[0][0], -aislePoly[0][1]);
        for (let i = 1; i < aislePoly.length; i++) {
          aisleShape.lineTo(aislePoly[i][0], -aislePoly[i][1]);
        }
        aisleShape.closePath();
        const aisleGeo = new THREE.ShapeGeometry(aisleShape);
        aisleGeo.rotateX(-Math.PI / 2);
        const aisleMat = roadMaterialRef || new THREE.MeshStandardMaterial({ color: 0x4d4d50, roughness: 0.9, metalness: 0.05 });
        const aisleRoadMesh = new THREE.Mesh(aisleGeo, aisleMat);
        aisleRoadMesh.name = 'Courtyard_Connecting_Road';
        aisleRoadMesh.position.y = 0.109;
        aisleRoadMesh.receiveShadow = true;
        aisleRoadMesh.castShadow = false;
        this.glbGroup.add(aisleRoadMesh);

        // Direct paved road from Road8 courtyard up between Auditorium & Fee/Med + walkway in front of MBA/SOM
        const mbaRoadGeo = new THREE.PlaneGeometry(4.8, 45);
        mbaRoadGeo.rotateX(-Math.PI / 2);
        const mbaRoadMesh = new THREE.Mesh(mbaRoadGeo, aisleMat);
        mbaRoadMesh.name = 'MBlock_Direct_Road';
        mbaRoadMesh.position.set(68.7, 0.11, 28);
        mbaRoadMesh.receiveShadow = true;
        mbaRoadMesh.castShadow = false;
        this.glbGroup.add(mbaRoadMesh);

        const mbaWalkGeo = new THREE.PlaneGeometry(45, 6.2);
        mbaWalkGeo.rotateX(-Math.PI / 2);
        const mbaWalkMesh = new THREE.Mesh(mbaWalkGeo, aisleMat);
        mbaWalkMesh.name = 'MBlock_Front_Walkway';
        mbaWalkMesh.position.set(48.5, 0.11, 47);
        mbaWalkMesh.receiveShadow = true;
        mbaWalkMesh.castShadow = false;
        this.glbGroup.add(mbaWalkMesh);

        // Extend ground walkway under the covered bridge between MBA/SOM and DSA
        const mbaDsaGroundGeo = new THREE.PlaneGeometry(11, 26);
        mbaDsaGroundGeo.rotateX(-Math.PI / 2);
        const mbaDsaGroundMesh = new THREE.Mesh(mbaDsaGroundGeo, aisleMat);
        mbaDsaGroundMesh.name = 'MBlock_DSA_GroundWay';
        mbaDsaGroundMesh.position.set(25.25, 0.11, 58);
        mbaDsaGroundMesh.receiveShadow = true;
        this.glbGroup.add(mbaDsaGroundMesh);

        // Covered 1F Skywalk Bridge connecting MBA/SOM (X=30) and DSA (X=20.5)
        const bridgeGroup = new THREE.Group();
        bridgeGroup.name = 'MBlock_DSA_Skybridge';
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xebeae6, roughness: 0.72 });
        const bridgeWinMat = new THREE.MeshStandardMaterial({ color: 0x3f4236, roughness: 0.3, metalness: 0.4 });
        const bridgeBody = new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.7, 5.8), wallMat);
        bridgeBody.position.set(25.25, 4.55, 58.5);
        bridgeBody.castShadow = true;
        bridgeBody.receiveShadow = true;
        const bridgeWin = new THREE.Mesh(new THREE.BoxGeometry(10.05, 1.05, 5.9), bridgeWinMat);
        bridgeWin.position.set(25.25, 4.55, 58.5);
        bridgeGroup.add(bridgeBody, bridgeWin);
        this.glbGroup.add(bridgeGroup);

        // Add flat 3D ground labels matching GLB label style onto the gray Faculty Parking pads
        const addGroundPadLabel = (lines, cx, cz, width, depth) => {
          const cvs = document.createElement('canvas');
          cvs.width = 512;
          cvs.height = 256;
          const ctx = cvs.getContext('2d');
          ctx.clearRect(0, 0, cvs.width, cvs.height);
          ctx.fillStyle = '#1b2b7a';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const fontSize = lines.length > 1 ? 54 : 62;
          ctx.font = `800 ${fontSize}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
          if (lines.length === 1) {
            ctx.fillText(lines[0], cvs.width / 2, cvs.height / 2);
          } else {
            ctx.fillText(lines[0], cvs.width / 2, cvs.height / 2 - 36);
            ctx.fillText(lines[1], cvs.width / 2, cvs.height / 2 + 36);
          }
          const tex = new THREE.CanvasTexture(cvs);
          tex.colorSpace = THREE.SRGBColorSpace;
          const mat = new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2
          });
          const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
          mesh.rotation.x = -Math.PI / 2;
          mesh.position.set(cx, 0.24, cz);
          mesh.userData.struct = this.structById.get('facparking');
          this.interactiveMeshes.push(mesh);
          this.labelEntries.push({ mesh, missing: true });
          this.glbGroup.add(mesh);
        };

        addGroundPadLabel(['FACULTY', 'PARKING'], 83.5, -67.0, 28, 15);
        addGroundPadLabel(['FACULTY 2W'], 88.0, -99.0, 27, 13);
        addGroundPadLabel(['FACULTY', 'PARKING (4W)'], 121.5, -130.0, 40, 21);

        root.updateMatrixWorld(true);

        // Fit any oversized rooftop Label_* strictly inside its corresponding building roof
        // Handles Three.js GLTFLoader name sanitization (spaces/newlines/slashes -> underscores)
        const normKey = (s) =>
          String(s || '')
            .toUpperCase()
            .replace(/[^A-Z0-9]+/g, '')
            .replace(/(BLOCK|MESS)$/, '');

        const bldgBoundsByKey = new Map();
        root.traverse((obj) => {
          if (!obj.isMesh || !obj.name?.startsWith('Bldg_')) return;
          const rawKey = normKey(obj.name.slice(5));
          const box = new THREE.Box3().setFromObject(obj);
          const sz = new THREE.Vector3();
          const ctr = new THREE.Vector3();
          box.getSize(sz);
          box.getCenter(ctr);
          bldgBoundsByKey.set(rawKey, { box, sz, ctr });
        });

        root.traverse((obj) => {
          if (!obj.isMesh || !obj.name?.startsWith('Label_')) return;
          const lblKey = normKey(obj.name.slice(6));
          const info = bldgBoundsByKey.get(lblKey);
          if (!info) return;

          const lBox = new THREE.Box3().setFromObject(obj);
          const lSz = new THREE.Vector3();
          lBox.getSize(lSz);
          if (lSz.x <= 0.1 || lSz.z <= 0.1) return;

          const maxW = info.sz.x * 0.80;
          const maxD = info.sz.z * 0.72;
          const ratio = Math.min(1, maxW / lSz.x, maxD / lSz.z);
          if (ratio < 0.98) {
            obj.scale.multiplyScalar(ratio);
            obj.updateMatrixWorld(true);
            const afterBox = new THREE.Box3().setFromObject(obj);
            const afterCtr = new THREE.Vector3();
            afterBox.getCenter(afterCtr);
            obj.position.x += info.ctr.x - afterCtr.x;
            obj.position.z += info.ctr.z - afterCtr.z;
          }
        });

        // Ensure 100% (37/37) 2D-to-3D clickable parity for courtyard/shared-mass zones
        const covered3DIds = new Set(this.interactiveMeshes.map((m) => m.userData?.struct?.id).filter(Boolean));
        const hitboxGeo = new THREE.BoxGeometry(9.5, 5.5, 9.5);
        const hitboxMat = new THREE.MeshBasicMaterial({
          colorWrite: false,
          depthWrite: false,
          transparent: true,
          opacity: 0
        });
        for (const struct of this.structures) {
          if (covered3DIds.has(struct.id)) continue;
          const coords = GLB_COORDS[struct.id];
          if (!coords) continue;
          const hitMesh = new THREE.Mesh(hitboxGeo, hitboxMat);
          hitMesh.position.set(coords[0], Math.max(2.8, coords[1] * 0.5), coords[2]);
          hitMesh.castShadow = false;
          hitMesh.receiveShadow = false;
          hitMesh.userData.struct = struct;
          this.interactiveMeshes.push(hitMesh);
          this.glbGroup.add(hitMesh);
        }

        this._buildBuildingStaircases();

        // Re-apply active sun mood to glass windows and layer visibility toggles once loaded
        this.setSunHour(this.sunHour);
        this.lastLayerVisFlag = '';
        this.lastBlockTagFlag = '';
        this._syncLayerVisibility(this.getState());
      },
      undefined,
      (err) => {
        console.error('Failed to load presidency_university.glb:', err);
      }
    );
  }

  _buildBuildingStaircases() {
    this.stairsGroup.clear();
    this.buildingStairAnchor.clear();
    this.stairGroupsById.clear();

    const stepMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.25 });
    const trimMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const landingMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.68, metalness: 0.28 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.75 });
    const liftMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.38,
      roughness: 0.2,
      metalness: 0.5
    });
    const liftFreeIds = new Set(['auditorium', 'cafeteria', 'dsa', 'hostel', 'fee']);
    const westCourtyardSpine = new Set(['dblock', 'eblock', 'fblock', 'lblock']);

    for (const [id, box] of this.buildingBounds.entries()) {
      const struct = this.structById.get(id);
      const floors = Math.max(1, struct?.floors || (id === 'fee' ? 1 : 4));
      if (floors < 2) continue;

      const sz = new THREE.Vector3();
      const ctr = new THREE.Vector3();
      box.getSize(sz);
      box.getCenter(ctr);
      if (sz.y < 2.2 || sz.x < 3 || sz.z < 3) continue;

      const fh = sz.y / floors;
      const roadKey = VERTEX_TO_ROAD[id];
      const roadPt = (roadKey && ROAD_NODES[roadKey]) || [0, 0];
      const dx = roadPt[0] - ctr.x;
      const dz = roadPt[1] - ctr.z;
      let alongZ = (Math.abs(dz) / Math.max(1, sz.z * 0.5)) >= (Math.abs(dx) / Math.max(1, sz.x * 0.5));

      let nX = alongZ ? 0 : (Math.sign(dx) || 1);
      let nZ = alongZ ? (Math.sign(dz) || 1) : 0;

      // Put D/E/F/L Courtyard stairwells facing +X (Courtyard walkways toward Admission/H/J/K/N/P),
      // and avoid placing primary stairs solely on hidden -Z back walls away from the camera.
      if (westCourtyardSpine.has(id)) {
        nX = 1;
        nZ = 0;
      } else if (nZ === -1 && Math.abs(dx) > 3) {
        nX = Math.sign(dx) || 1;
        nZ = 0;
      }

      const bStairGroup = new THREE.Group();
      const metaStruct = struct || {
        id,
        name: id.toUpperCase(),
        block: id.toUpperCase(),
        floors,
        details: 'Multi-floor Academic Block with Stairwells'
      };
      const addPart = (mesh, interactive = false) => {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.struct = metaStruct;
        bStairGroup.add(mesh);
        if (interactive) this.interactiveMeshes.push(mesh);
      };

      const hasLift = !liftFreeIds.has(id) && floors >= 3;

      const buildStairwellOnFace = (fnX, fnZ, recordPrimaryAnchor) => {
        const faceAlongZ = fnX === 0;
        const tX = faceAlongZ ? 1 : 0;
        const tZ = faceAlongZ ? 0 : 1;
        const halfNormal = faceAlongZ ? sz.z * 0.5 : sz.x * 0.5;
        const spanT = faceAlongZ ? sz.x : sz.z;
        const bayDepth = id === 'dblock' ? 2.9 : 2.5;
        const runLen = Math.min(Math.max(4.8, spanT * 0.56), 8.5);
        const wallOffset = halfNormal + 0.25;
        const midNormal = wallOffset + bayDepth * 0.5;

        const worldAt = (nOff, tOff, y) =>
          new THREE.Vector3(
            ctr.x + fnX * nOff + tX * tOff,
            y,
            ctr.z + fnZ * nOff + tZ * tOff
          );

        const floorLandingPts = [];
        const liftFloorPts = [];
        const flightSegments = [];
        const liftT = -runLen * 0.5 - 1.35;

        const gfY = box.min.y + 0.28;
        floorLandingPts.push(worldAt(midNormal, -runLen * 0.5, gfY + 0.35));
        liftFloorPts.push(worldAt(wallOffset + 1.0, liftT, gfY + 0.35));

        const stepCount = 6;
        const stepLen = runLen / stepCount;
        const slabW = faceAlongZ ? runLen + 1.8 : bayDepth + 0.9;
        const slabD = faceAlongZ ? bayDepth + 0.9 : runLen + 1.8;

        for (let f = 0; f < floors - 1; f++) {
          const y0 = box.min.y + f * fh + 0.28;
          const y1 = box.min.y + (f + 1) * fh + 0.28;
          const dir = f % 2 === 0 ? 1 : -1;
          const tStart = -dir * (runLen * 0.5);
          const tEnd = dir * (runLen * 0.5);

          const stepsForFlight = [];
          for (let s = 0; s < stepCount; s++) {
            const frac = (s + 0.5) / stepCount;
            const curT = tStart + (tEnd - tStart) * frac;
            const curY = y0 + (y1 - y0) * frac;
            const sGeo = faceAlongZ
              ? new THREE.BoxGeometry(stepLen * 0.96, 0.34, bayDepth * 0.84)
              : new THREE.BoxGeometry(bayDepth * 0.84, 0.34, stepLen * 0.96);
            const tread = new THREE.Mesh(sGeo, stepMat);
            tread.position.copy(worldAt(midNormal, curT, curY));
            addPart(tread, false);

            const trimGeo = faceAlongZ
              ? new THREE.BoxGeometry(stepLen * 0.98, 0.1, 0.26)
              : new THREE.BoxGeometry(0.26, 0.1, stepLen * 0.98);
            const trim = new THREE.Mesh(trimGeo, trimMat);
            trim.position.copy(worldAt(midNormal + bayDepth * 0.36, curT, curY + 0.17));
            bStairGroup.add(trim);

            stepsForFlight.push(worldAt(midNormal, curT, curY + 0.42));
          }

          const pBot = worldAt(wallOffset + bayDepth + 0.05, tStart, y0 + 1.05);
          const pTop = worldAt(wallOffset + bayDepth + 0.05, tEnd, y1 + 1.05);
          const railCurve = new THREE.LineCurve3(pBot, pTop);
          const railMesh = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 4, 0.08, 6, false), railMat);
          bStairGroup.add(railMesh);

          [pBot, pTop].forEach((p) => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 6), railMat);
            post.position.set(p.x, p.y - 0.52, p.z);
            bStairGroup.add(post);
          });

          const landingMesh = new THREE.Mesh(new THREE.BoxGeometry(slabW, 0.38, slabD), landingMat);
          landingMesh.position.copy(worldAt(midNormal - 0.15, 0, y1));
          addPart(landingMesh, true);

          const nextFloorLanding = worldAt(midNormal, tEnd, y1 + 0.35);
          floorLandingPts.push(nextFloorLanding);
          liftFloorPts.push(worldAt(wallOffset + 1.0, liftT, y1 + 0.35));
          flightSegments.push({ fromPt: worldAt(midNormal, tStart, y0 + 0.35), midPts: stepsForFlight, toPt: nextFloorLanding });
        }

        if (hasLift && recordPrimaryAnchor) {
          const shaftH = (floors - 0.65) * fh;
          const shaftMesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, shaftH, 1.8), liftMat);
          shaftMesh.position.copy(worldAt(wallOffset + 0.9, liftT, box.min.y + shaftH * 0.5));
          addPart(shaftMesh, true);
        }

        if (recordPrimaryAnchor) {
          const entrancePt = worldAt(wallOffset + bayDepth + 1.9, -runLen * 0.5, 0.85);
          this.buildingStairAnchor.set(id, {
            entrancePt,
            liftEntrancePt: worldAt(wallOffset + 2.8, liftT, 0.85),
            floorLandingPts,
            liftFloorPts,
            flightSegments,
            hasLift,
            fh,
            minY: box.min.y,
            floors,
            ctr: ctr.clone(),
            worldAt
          });
        }
      };

      buildStairwellOnFace(nX, nZ, true);

      // D Block gets a prominent second exterior staircase on its camera-facing West facade (-X, Road7)
      // as well as its East Courtyard stairwell (+X) so D Block stairs are unmistakable from any angle.
      if (id === 'dblock') {
        buildStairwellOnFace(-1, 0, false);
      }

      this.stairsGroup.add(bStairGroup);
      this.stairGroupsById.set(id, bStairGroup);
    }
  }

  _buildFountainEffects() {
    const fGroup = new THREE.Group();
    fGroup.position.set(-12.5, 0.55, 0);
    fGroup.scale.setScalar(0.58);

    // Expanding concentric ripple rings on top of GLB FountainWater
    for (let i = 0; i < 3; i++) {
      const rGeo = new THREE.RingGeometry(0.6, 1.3, 32);
      rGeo.rotateX(-Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.y = 0.25;
      fGroup.add(rMesh);
      this.fountainRipples.push({ mesh: rMesh, mat: rMat, phase: i / 3 });
    }

    // 48 animated parabolic fountain water droplets
    const dropGeo = new THREE.SphereGeometry(0.36, 6, 6);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.92 });
    for (let i = 0; i < 48; i++) {
      const mesh = new THREE.Mesh(dropGeo, dropMat);
      fGroup.add(mesh);
      this.fountainDroplets.push({
        mesh,
        angle: (i / 48) * Math.PI * 2 + (i % 3) * 0.35,
        phase: (i * 0.137) % 1,
        radius: 4.5 + (i % 4) * 1.4,
        peak: 10.5 + (i % 3) * 2.2
      });
    }

    this.scene.add(fGroup);
  }

  _buildStreetlampsAndStudents() {
    // 64 animated walking campus students strolling strictly along paved walkways & Fountain Plaza
    const walkPaths = [
      // Main Gate -> Fountain -> East Lawn loop
      [
        ROAD_NODES.g_gate, ROAD_NODES.g_mid, ROAD_NODES.g_south, ROAD_NODES.pl_n,
        ROAD_NODES.pl_ne, ROAD_NODES.pl_e, ROAD_NODES.r4_f, ROAD_NODES.r4_s,
        ROAD_NODES.r4_m, ROAD_NODES.r4_n, ROAD_NODES.r5_s, ROAD_NODES.g_north
      ],
      // Engineering & Academic Spine (Road7: D, E, F, L, S, U, R, Q, P, N, K, J, H)
      [
        ROAD_NODES.pl_w, ROAD_NODES.r7_nw0, ROAD_NODES.r7_nw1, ROAD_NODES.r7_nw2,
        ROAD_NODES.r7_nw3, ROAD_NODES.r7_w1, ROAD_NODES.r7_w2, ROAD_NODES.r7_w3,
        ROAD_NODES.r7_w4, ROAD_NODES.r7_w5, ROAD_NODES.r7_sw, ROAD_NODES.r7_s,
        ROAD_NODES.r7_se, ROAD_NODES.r7_e1, ROAD_NODES.r7_e2, ROAD_NODES.r7_e3,
        ROAD_NODES.r7_e4, ROAD_NODES.r7_e5, ROAD_NODES.pl_sw
      ],
      // Central Plaza <-> M Block / Cafeteria / Auditorium loop (Road8)
      [
        ROAD_NODES.pl_e, ROAD_NODES.r4_f, ROAD_NODES.r8_fee, ROAD_NODES.r8_n2,
        ROAD_NODES.r8_n3, ROAD_NODES.r8_e1, ROAD_NODES.r8_e2, ROAD_NODES.r8_s1,
        ROAD_NODES.r8_s2, ROAD_NODES.r8_s3, ROAD_NODES.r8_s4, ROAD_NODES.r8_s3,
        ROAD_NODES.r8_s2, ROAD_NODES.r8_s1, ROAD_NODES.r8_e2, ROAD_NODES.r8_e1,
        ROAD_NODES.r8_n3, ROAD_NODES.r8_n2, ROAD_NODES.r8_fee, ROAD_NODES.r4_f
      ],
      // Inner Connecting Courtyard Road (between D/E/F/L/S and Admission/H/J/N/Q/U)
      [
        ROAD_NODES.r7_nw1, ROAD_NODES.r9_w, ROAD_NODES.c_n, ROAD_NODES.c_e,
        ROAD_NODES.c_f, ROAD_NODES.c_l, ROAD_NODES.c_s, ROAD_NODES.c_sw,
        ROAD_NODES.r7_s, ROAD_NODES.r7_se, ROAD_NODES.r7_e1, ROAD_NODES.r7_e2,
        ROAD_NODES.r7_e3, ROAD_NODES.r7_e4, ROAD_NODES.r7_e5, ROAD_NODES.r7_nw0
      ],
      // Fountain Plaza -> Sports -> Gate promenade loop
      [
        ROAD_NODES.g_gate, ROAD_NODES.r0_e, ROAD_NODES.g_mid, ROAD_NODES.g_south,
        ROAD_NODES.pl_n, ROAD_NODES.pl_w, ROAD_NODES.r7_nw0, ROAD_NODES.r7_nw1,
        ROAD_NODES.r9_w, ROAD_NODES.pl_nw, ROAD_NODES.pl_n
      ],
      // Fountain Plaza casual stroll
      [
        ROAD_NODES.pl_n, ROAD_NODES.pl_ne, ROAD_NODES.pl_e, ROAD_NODES.pl_se,
        ROAD_NODES.pl_s, ROAD_NODES.pl_sw, ROAD_NODES.pl_w, ROAD_NODES.pl_nw
      ]
    ];

    const shirtColors = [0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x06b6d4, 0xf97316, 0x6366f1, 0x14b8a6];
    const shirtMats = shirtColors.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.65 }));
    const headMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });

    const torsoGeo = new THREE.BoxGeometry(0.65, 0.78, 0.36);
    const headGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const packGeo = new THREE.BoxGeometry(0.46, 0.56, 0.24);
    const legGeo = new THREE.BoxGeometry(0.22, 0.72, 0.24);

    const curves = walkPaths.map(
      (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0.15, z)), true, 'catmullrom', 0.15)
    );

    const STUDENT_COUNT = 64;
    for (let i = 0; i < STUDENT_COUNT; i++) {
      const grp = new THREE.Group();
      const torso = new THREE.Mesh(torsoGeo, shirtMats[i % shirtMats.length]);
      torso.position.y = 1.15;
      torso.castShadow = true;

      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 1.76;
      head.castShadow = true;

      const pack = new THREE.Mesh(packGeo, packMat);
      pack.position.set(0, 1.18, -0.26);

      const legL = new THREE.Mesh(legGeo, legMat);
      legL.position.set(-0.16, 0.38, 0);
      const legR = new THREE.Mesh(legGeo, legMat);
      legR.position.set(0.16, 0.38, 0);

      grp.add(torso, head, pack, legL, legR);
      this.scene.add(grp);

      const curve = curves[i % curves.length];
      this.students.push({
        group: grp,
        legL,
        legR,
        curve,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.0085 + (i % 7) * 0.0021,
        offset: (i / STUDENT_COUNT + (i % 5) * 0.07) % 1,
        laneOffset: ((i % 5) - 2) * 0.9
      });
    }

    // Subtle evening lamp bulbs along Main Lawn & Fountain plaza
    const lampPts = [
      [2, -140], [18, -140], [-4, -75], [14, -75], [-28, -12], [6, -12], [20, 16], [55, 22]
    ];
    const poleGeo = new THREE.CylinderGeometry(0.16, 0.24, 6.5, 6);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
    const bulbGeo = new THREE.SphereGeometry(0.6, 8, 8);
    lampPts.forEach(([x, z]) => {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x, 3.25, z);
      this.scene.add(pole);

      const bulb = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: 0xfef3c7 }));
      bulb.position.set(x, 6.7, z);
      this.scene.add(bulb);
      this.lampBulbs.push(bulb);
    });
  }

  _createRouteFlowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 32;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, 256, 32);

    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(x + 4, 4);
      ctx.lineTo(x + 20, 16);
      ctx.lineTo(x + 4, 28);
      ctx.lineTo(x + 12, 28);
      ctx.lineTo(x + 28, 16);
      ctx.lineTo(x + 12, 4);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _stopTour() {
    this.flyActive = false;
    this.flyMode = 'none';
    this.onFlyChange('none');
  }

  _applyMood(moodKey) {
    this.moodKey = moodKey in MOODS ? moodKey : 'day';
    const hourMap = { day: 12.5, sunset: 17.75, night: 20.5 };
    this.setSunHour(hourMap[this.moodKey] ?? 12.5);
  }

  setSunHour(hour) {
    const h = Math.max(6, Math.min(21, Number(hour) || 12.5));
    this.sunHour = h;
    const daySpan = Math.max(0, Math.min(1, (h - 6) / 12.5));
    const elevation = Math.sin(daySpan * Math.PI);
    const azimuth = (daySpan - 0.5) * Math.PI * 0.92;

    if (h >= 19.0) {
      this.moodKey = 'night';
      this._lerpAtmosphere(MOODS.night, MOODS.night, 1);
      this.sunLight.position.set(-140, 220, 120);
    } else if (h >= 16.5) {
      const k = Math.min(1, (h - 16.5) / 2.5);
      this.moodKey = k > 0.75 ? 'night' : 'sunset';
      this._lerpAtmosphere(MOODS.sunset, MOODS.night, k > 0.5 ? (k - 0.5) * 2 : 0);
      this.sunLight.position.set(
        Math.sin(azimuth) * 240,
        Math.max(45, elevation * 250),
        -120
      );
    } else if (h < 8.5) {
      const k = Math.max(0, (h - 6) / 2.5);
      this.moodKey = k < 0.5 ? 'sunset' : 'day';
      this._lerpAtmosphere(MOODS.sunset, MOODS.day, k);
      this.sunLight.position.set(
        Math.sin(azimuth) * 240,
        Math.max(55, elevation * 250),
        -120
      );
    } else {
      this.moodKey = 'day';
      this._lerpAtmosphere(MOODS.day, MOODS.day, 1);
      this.sunLight.position.set(
        Math.sin(azimuth) * 220,
        Math.max(130, elevation * 270),
        -110
      );
    }
    return this.sunHour;
  }

  _lerpAtmosphere(a, b, t) {
    this.skyUniforms.topColor.value.copy(new THREE.Color(a.skyTop).lerp(new THREE.Color(b.skyTop), t));
    this.skyUniforms.bottomColor.value.copy(new THREE.Color(a.skyHorizon).lerp(new THREE.Color(b.skyHorizon), t));
    this.scene.fog.color.copy(new THREE.Color(a.fog).lerp(new THREE.Color(b.fog), t));

    this.sunLight.color.copy(new THREE.Color(a.sunColor).lerp(new THREE.Color(b.sunColor), t));
    this.sunLight.intensity = a.sunIntensity + (b.sunIntensity - a.sunIntensity) * t;
    this.hemiLight.color.copy(new THREE.Color(a.hemiSky).lerp(new THREE.Color(b.hemiSky), t));
    this.hemiLight.groundColor.copy(new THREE.Color(a.hemiGround).lerp(new THREE.Color(b.hemiGround), t));
    this.hemiLight.intensity = a.hemiIntensity + (b.hemiIntensity - a.hemiIntensity) * t;
    this.ambientLight.intensity = a.ambientIntensity + (b.ambientIntensity - a.ambientIntensity) * t;

    const winGlow = a.windowGlow + (b.windowGlow - a.windowGlow) * t;
    const lampInt = a.lampIntensity + (b.lampIntensity - a.lampIntensity) * t;
    this.glassMaterials.forEach((m) => { m.emissiveIntensity = winGlow; });
    this.lampBulbs.forEach((bMesh) => { bMesh.visible = lampInt > 0.25; });
  }

  cycleMood() {
    const order = ['day', 'sunset', 'night'];
    const next = order[(order.indexOf(this.moodKey) + 1) % order.length];
    this._applyMood(next);
    return MOODS[next].label;
  }

  toggleFlyMode() {
    if (this.flyMode === 'fly') {
      this._stopTour();
      return false;
    }
    this.flyMode = 'fly';
    this.flyActive = true;
    this.flyProgress = 0;
    this.cancelDrag();
    this.onFlyChange('fly');
    return true;
  }

  toggleWalkMode() {
    if (this.flyMode === 'walk') {
      this._stopTour();
      return false;
    }
    this.flyMode = 'walk';
    this.flyActive = true;
    this.flyProgress = 0;
    this.cancelDrag();
    this.onFlyChange('walk');
    return true;
  }

  _syncDynamicState(state) {
    // Active Floor Highlight Band around Start/End/Library building in the GLB
    const fromFloor = state.fromRoom ? Math.max(0, Math.round(state.fromRoom.floorNum)) : null;
    const toFloor = state.toRoom ? Math.max(0, Math.round(state.toRoom.floorNum)) : null;

    let highlightId = null;
    let highlightFloor = null;
    if (toFloor !== null && this.buildingBounds.has(state.endId)) {
      highlightId = state.endId;
      highlightFloor = toFloor;
    } else if (fromFloor !== null && this.buildingBounds.has(state.startId)) {
      highlightId = state.startId;
      highlightFloor = fromFloor;
    } else if (state.endId === 'library' && this.buildingBounds.has('management')) {
      highlightId = 'management';
      highlightFloor = 1;
    }

    if (highlightId) {
      const box = this.buildingBounds.get(highlightId);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const floors = Math.max(1, this.structById.get(highlightId)?.floors || 4);
      const fh = size.y / floors;
      const clampedF = Math.min(floors - 1, Math.max(0, highlightFloor));

      this.floorHighlightBox.visible = true;
      this.floorHighlightBox.scale.set(size.x + 2.2, Math.max(2.6, fh * 0.9), size.z + 2.2);
      this.floorHighlightBox.position.set(center.x, box.min.y + clampedF * fh + fh * 0.5, center.z);
    } else {
      this.floorHighlightBox.visible = false;
    }

    this._syncLayerVisibility(state);

    // Optional full walkway graph network lines + nodes
    const allEdges = state.graph.getEdges();
    const edgeFlag = `${state.showGraph}-${state.showMissing}-${allEdges.length}-${state.graph.vertices.size}`;
    if (this.lastGraphFlag !== edgeFlag) {
      this.lastGraphFlag = edgeFlag;
      this._disposeGroup(this.graphEdgesGroup);
      if (state.showGraph) {
        const pts = [];
        for (const { u, v } of allEdges) {
          const na = state.graph.vertices.get(u);
          const nb = state.graph.vertices.get(v);
          if (!na || !nb) continue;
          if (!state.showMissing && (na.missing || nb.missing)) continue;
          const pA = this._nodeTo3D(na, state.graph.vertices);
          const pB = this._nodeTo3D(nb, state.graph.vertices);
          pA.y = 2.0;
          pB.y = 2.0;
          pts.push(pA, pB);
        }
        if (pts.length) {
          this.graphEdgesGroup.add(
            new THREE.LineSegments(
              new THREE.BufferGeometry().setFromPoints(pts),
              new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
            )
          );
        }

        const nodeGeo = new THREE.SphereGeometry(1.1, 10, 10);
        const baseNodeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const missNodeMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
        for (const node of state.graph.vertices.values()) {
          if (node.missing && !state.showMissing) continue;
          const p = this._nodeTo3D(node, state.graph.vertices);
          const dot = new THREE.Mesh(nodeGeo, node.missing ? missNodeMat : baseNodeMat);
          dot.position.set(p.x, 2.2, p.z);
          this.graphEdgesGroup.add(dot);
        }
      }
    }

    // Optional All Edge Meters pills
    const weightFlag = `${Boolean(state.showWeights)}-${Boolean(state.showMissing)}-${allEdges.length}`;
    if (this.lastWeightFlag !== weightFlag) {
      this.lastWeightFlag = weightFlag;
      this._disposeGroup(this.edgeWeightsGroup);
      if (state.showWeights) {
        for (const { u, v, weight } of allEdges) {
          const na = state.graph.vertices.get(u);
          const nb = state.graph.vertices.get(v);
          if (!na || !nb) continue;
          if (!state.showMissing && (na.missing || nb.missing)) continue;
          const pA = this._nodeTo3D(na, state.graph.vertices);
          const pB = this._nodeTo3D(nb, state.graph.vertices);
          const sp = this._makeBadgeSprite(`${weight}m`, {
            fg: '#fbbf24',
            bg: 'rgba(15, 23, 42, 0.92)',
            border: 'rgba(251, 191, 36, 0.75)',
            fontSize: 22,
            heightWorld: 3.1
          });
          sp.position.set((pA.x + pB.x) / 2, 4.2, (pA.z + pB.z) / 2);
          this.edgeWeightsGroup.add(sp);
        }
      }
    }

    // Optional Block Tags pills (matches 2D Block Tags)
    const customNodes = [];
    let tagStateSig = '';
    for (const node of state.graph.vertices.values()) {
      if (node.custom) customNodes.push(node);
      if (BLOCK_TAG_IDS.has(node.id) || node.custom || node.blockEdited) {
        tagStateSig += `${node.id}:${node.block}|`;
      }
    }
    const blockFlag = `${Boolean(state.showBlocks)}-${Boolean(state.showMissing)}-${this.buildingBounds.size}-${tagStateSig}`;
    if (this.lastBlockTagFlag !== blockFlag) {
      this.lastBlockTagFlag = blockFlag;
      this._disposeGroup(this.blockTagsGroup);
      if (state.showBlocks) {
        for (const node of state.graph.vertices.values()) {
          if (node.missing && !state.showMissing) continue;
          if (!(BLOCK_TAG_IDS.has(node.id) || node.custom || node.blockEdited)) continue;
          const tagText = node.blockEdited || node.custom
            ? String(node.block || '').toUpperCase()
            : (BLOCK_TAG_LABELS[node.id] || String(node.block || '').toUpperCase());
          const sp = this._makeBadgeSprite(`[${tagText}]`, {
            fg: node.missing ? '#6ee7b7' : '#7dd3fc',
            bg: 'rgba(15, 23, 42, 0.9)',
            border: node.missing ? '#10b981' : '#38bdf8',
            fontSize: 22,
            heightWorld: 3.6
          });
          const box = this.buildingBounds.get(node.id);
          if (box) {
            const ctr = new THREE.Vector3();
            box.getCenter(ctr);
            sp.position.set(ctr.x, box.max.y + 4.8, ctr.z);
          } else {
            const pos = this._nodeTo3D(node, state.graph.vertices);
            sp.position.set(pos.x, node.custom ? 15.2 : 8.5, pos.z);
          }
          this.blockTagsGroup.add(sp);
        }
      }
    }

    // Sync user-added custom places in 3D
    const customSig = customNodes.map((n) => `${n.id}:${n.x},${n.y}:${n.name}:${n.missing ? 1 : 0}`).join('|');
    const customFlag = `${Boolean(state.showLabels)}-${Boolean(state.showMissing)}-${customSig}`;
    if (this.lastCustomFlag !== customFlag) {
      this.lastCustomFlag = customFlag;
      this.customGroup.clear();
      this.customInteractiveMeshes = [];
      for (const node of customNodes) {
        if (node.missing && !state.showMissing) continue;
        const pos = this._nodeTo3D(node, state.graph.vertices);
        const boxGeo = new THREE.BoxGeometry(10, 8, 10);
        const boxMat = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          roughness: 0.45,
          metalness: 0.25
        });
        const mesh = new THREE.Mesh(boxGeo, boxMat);
        mesh.position.set(pos.x, 4.1, pos.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.struct = {
          id: node.id,
          name: node.name,
          block: node.block || node.code,
          floors: 2,
          details: node.note || 'Custom added campus location'
        };
        this.customGroup.add(mesh);
        this.customInteractiveMeshes.push(mesh);

        if (state.showLabels) {
          const sp = this._makeBadgeSprite(node.name, {
            fg: '#f8fafc',
            bg: 'rgba(15, 23, 42, 0.92)',
            border: '#f59e0b',
            fontSize: 24,
            heightWorld: 3.8,
            mono: false
          });
          sp.position.set(pos.x, 11.0, pos.z);
          this.customGroup.add(sp);
        }
      }
    }

    // Live GPS marker position sync
    if (state.gpsLocation && state.gpsLocation.active && state.gpsLocation.onCampus && Number.isFinite(state.gpsLocation.glbX)) {
      this.gpsGroup.visible = true;
      this.gpsGroup.position.set(state.gpsLocation.glbX, 0, state.gpsLocation.glbZ);
      const pulse = 1 + ((this.elapsed * 1.4) % 1) * 1.1;
      this.gpsPulseRing.scale.set(pulse, pulse, 1);
      this.gpsPulseRing.material.opacity = 0.72 * (1 - ((this.elapsed * 1.4) % 1));
    } else {
      this.gpsGroup.visible = false;
    }

    // Optional 3D Crowd overlays along congested edges
    const crowds = Array.isArray(state.crowds) ? state.crowds : [];
    const crowdSig = crowds.map((c) => `${c.u}-${c.v}:${c.level}`).sort().join('|');
    if (this.lastCrowdFlag !== crowdSig) {
      this.lastCrowdFlag = crowdSig;
      this._disposeGroup(this.crowdGroup);
      const headMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
      const shirtGeo = new THREE.BoxGeometry(0.75, 1.0, 0.45);
      const headGeo = new THREE.SphereGeometry(0.28, 8, 8);
      for (const { u, v, level } of crowds) {
        const na = state.graph.vertices.get(u);
        const nb = state.graph.vertices.get(v);
        if (!na || !nb) continue;
        const pA = this._nodeTo3D(na, state.graph.vertices);
        const pB = this._nodeTo3D(nb, state.graph.vertices);
        const mid = new THREE.Vector3((pA.x + pB.x) / 2, 0.25, (pA.z + pB.z) / 2);
        const barPts = [new THREE.Vector3(pA.x, 1.35, pA.z), new THREE.Vector3(pB.x, 1.35, pB.z)];
        const curve = new THREE.LineCurve3(barPts[0], barPts[1]);
        const col = level >= 2 ? 0xfb7185 : 0xfbbf24;
        const bar = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 12, level >= 2 ? 0.85 : 0.6, 6, false),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72 })
        );
        this.crowdGroup.add(bar);

        const count = level >= 2 ? 7 : 4;
        const shirtMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 });
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const r = 1.4 + (i % 2) * 0.9;
          const px = mid.x + Math.cos(ang) * r;
          const pz = mid.z + Math.sin(ang) * r;
          const body = new THREE.Mesh(shirtGeo, shirtMat);
          body.position.set(px, 0.95, pz);
          const head = new THREE.Mesh(headGeo, headMat);
          head.position.set(px, 1.68, pz);
          this.crowdGroup.add(body, head);
        }

        const sp = this._makeBadgeSprite(level >= 2 ? '⛔ HEAVY CROWD (+240m)' : '👥 BUSY (+90m)', {
          fg: level >= 2 ? '#fecdd3' : '#fde68a',
          bg: 'rgba(15, 23, 42, 0.92)',
          border: level >= 2 ? '#fb7185' : '#fbbf24',
          fontSize: 22,
          heightWorld: 3.6
        });
        sp.position.set(mid.x, 5.8, mid.z);
        this.crowdGroup.add(sp);
      }
    }

    // Active Route 3D Ribbon + Start/End Beacons + Flash Comet (rebuilds on floor/stairs/lift changes)
    const pathIds = state.journey?.outdoor?.path || [];
    const fromFloorSig = state.fromRoom ? Math.round(state.fromRoom.floorNum) : 0;
    const toFloorSig = state.toRoom ? Math.round(state.toRoom.floorNum) : (state.endId === 'library' ? 1 : 0);
    const routeKey = `${pathIds.join('>')}|${state.startId}:${fromFloorSig}|${state.endId}:${toFloorSig}|${state.verticalMode || 'stairs'}|${this.buildingBounds.size}|${crowdSig}`;
    if (this.lastRouteKey !== routeKey) {
      this.lastRouteKey = routeKey;
      this._rebuildRoute3D(state);
    }
  }

  _nearestRoadNode(vec3) {
    let bestId = 'pl_n';
    let bestD = Infinity;
    for (const [id, [rx, rz]] of Object.entries(ROAD_NODES)) {
      const d = Math.hypot(rx - vec3.x, rz - vec3.z);
      if (d < bestD) {
        bestD = d;
        bestId = id;
      }
    }
    return bestId;
  }

  _shortestRoadPath(startId, endId, vertices) {
    const startRoad = VERTEX_TO_ROAD[startId] || this._nearestRoadNode(this._nodeTo3D(vertices.get(startId)));
    const endRoad = VERTEX_TO_ROAD[endId] || this._nearestRoadNode(this._nodeTo3D(vertices.get(endId)));

    const adj = this._roadAdj;
    const dist = new Map();
    const prev = new Map();
    const unvisited = new Set(adj.keys());
    unvisited.forEach((k) => dist.set(k, Infinity));
    dist.set(startRoad, 0);

    while (unvisited.size) {
      let u = null;
      let best = Infinity;
      for (const k of unvisited) {
        const d = dist.get(k);
        if (d < best) { best = d; u = k; }
      }
      if (!u || best === Infinity || u === endRoad) break;
      unvisited.delete(u);

      for (const [v, w] of adj.get(u)) {
        if (!unvisited.has(v)) continue;
        const alt = best + w;
        if (alt < dist.get(v)) {
          dist.set(v, alt);
          prev.set(v, u);
        }
      }
    }

    const rPath = [];
    let cur = endRoad;
    while (cur) {
      rPath.unshift(cur);
      if (cur === startRoad) break;
      cur = prev.get(cur);
    }
    if (rPath[0] !== startRoad) return [ROAD_NODES[startRoad], ROAD_NODES[endRoad]];
    return rPath.map((id) => ROAD_NODES[id]);
  }

  _rebuildRoute3D(state) {
    this._disposeGroup(this.routeGroup);
    this.routeAnimData = null;
    this.flashPointLight.intensity = 0;

    const sNode = state.graph.vertices.get(state.startId);
    const eNode = state.graph.vertices.get(state.endId);

    const fromFloor = state.fromRoom ? Math.max(0, Math.round(state.fromRoom.floorNum)) : 0;
    const toFloor = state.toRoom
      ? Math.max(0, Math.round(state.toRoom.floorNum))
      : (state.endId === 'library' ? 1 : 0);
    const startAnchor = this.buildingStairAnchor.get(state.startId);
    const endAnchor = this.buildingStairAnchor.get(state.endId);
    const preferLift = state.verticalMode === 'lift';

    const floorYFor = (anchor, fNum) => {
      if (!anchor || fNum <= 0) return 0.5;
      const cl = Math.min(anchor.floors - 1, Math.max(0, fNum));
      return anchor.minY + cl * anchor.fh + 0.5;
    };

    const addBeacon = (node, colorHex, floorY = 0.5) => {
      if (!node) return null;
      const pos = this._nodeTo3D(node, state.graph.vertices);
      const bGroup = new THREE.Group();
      bGroup.position.set(pos.x, floorY, pos.z);

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 1.4, 34, 14, 1, true),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      );
      pillar.position.y = 17;

      const radar = new THREE.Mesh(
        new THREE.RingGeometry(4, 6.2, 28),
        new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
      );
      radar.rotation.x = -Math.PI / 2;
      radar.position.y = 1.2;

      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(2.6, 0),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      orb.position.y = 37;

      bGroup.add(pillar, radar, orb);
      this.routeGroup.add(bGroup);
      return { radar, orb };
    };

    const startBeacon = addBeacon(sNode, 0x34d399, floorYFor(startAnchor, fromFloor));
    const endBeacon = addBeacon(eNode, 0xfb7185, floorYFor(endAnchor, toFloor));

    // Append stair zig-zag (or vertical lift ride) waypoints between ground (0) and floor k
    const pushClimbPoints = (destVecs, anchor, targetF, goingDown) => {
      if (!anchor || targetF <= 0) return;
      const clF = Math.min(anchor.floors - 1, Math.max(0, targetF));
      if (clF <= 0) return;
      const useLift = preferLift && anchor.hasLift && state[goingDown ? 'fromRoom' : 'toRoom']?.hasLift !== false;

      const climbPts = [];
      if (useLift && anchor.liftFloorPts?.length > clF) {
        const enterLift = anchor.liftEntrancePt.clone();
        enterLift.y = 0.85;
        climbPts.push(enterLift);
        for (let f = 0; f <= clF; f++) {
          climbPts.push(anchor.liftFloorPts[f].clone());
        }
        const roomInFloor = anchor.ctr.clone();
        roomInFloor.y = anchor.liftFloorPts[clF].y;
        climbPts.push(roomInFloor);
      } else {
        const enterStair = anchor.entrancePt.clone();
        enterStair.y = 0.85;
        climbPts.push(enterStair);
        if (anchor.floorLandingPts?.length) {
          climbPts.push(anchor.floorLandingPts[0].clone());
        }
        for (let f = 0; f < clF; f++) {
          const seg = anchor.flightSegments?.[f];
          if (seg) {
            climbPts.push(seg.fromPt.clone());
            // Sample start/mid/end stair steps for smooth zig-zag climb ribbon
            const mIdx = Math.floor(seg.midPts.length / 2);
            if (seg.midPts[mIdx]) climbPts.push(seg.midPts[mIdx].clone());
            climbPts.push(seg.toPt.clone());
          } else if (anchor.floorLandingPts?.[f + 1]) {
            climbPts.push(anchor.floorLandingPts[f + 1].clone());
          }
        }
        const topLanding = anchor.floorLandingPts?.[clF];
        if (topLanding) {
          const roomInFloor = anchor.ctr.clone();
          roomInFloor.y = topLanding.y + 0.2;
          climbPts.push(roomInFloor);
        }
      }

      if (goingDown) climbPts.reverse();
      for (const p of climbPts) {
        const last = destVecs[destVecs.length - 1];
        if (!last || last.distanceTo(p) > 0.45) destVecs.push(p);
      }
    };

    const pathIds = state.journey?.outdoor?.path || [];
    const pathVecs = [];

    if (state.journey?.sameBuilding && startAnchor && fromFloor !== toFloor) {
      // Intra-building floor climb/descent directly up or down the building's 3D staircase / lift
      const clFrom = Math.min(startAnchor.floors - 1, fromFloor);
      const clTo = Math.min(startAnchor.floors - 1, toFloor);
      const lo = Math.min(clFrom, clTo);
      const hi = Math.max(clFrom, clTo);
      const intraPts = [];
      for (let f = lo; f < hi; f++) {
        const seg = startAnchor.flightSegments?.[f];
        if (seg) {
          intraPts.push(seg.fromPt.clone());
          const mIdx = Math.floor(seg.midPts.length / 2);
          if (seg.midPts[mIdx]) intraPts.push(seg.midPts[mIdx].clone());
          intraPts.push(seg.toPt.clone());
        }
      }
      if (clFrom > clTo) intraPts.reverse();
      pathVecs.push(...intraPts);
    } else if (pathIds.length >= 2) {
      if (fromFloor > 0 && startAnchor) {
        pushClimbPoints(pathVecs, startAnchor, fromFloor, true);
      }

      // Stitch paved GLB roads along each consecutive Dijkstra/BFS waypoint
      const roadXZ = [];
      for (let i = 0; i < pathIds.length - 1; i++) {
        const segPts = this._shortestRoadPath(pathIds[i], pathIds[i + 1], state.graph.vertices);
        for (const pt of segPts) {
          const last = roadXZ[roadXZ.length - 1];
          if (!last || Math.hypot(last[0] - pt[0], last[1] - pt[1]) > 1.0) {
            roadXZ.push(pt);
          }
        }
      }
      for (const [rx, rz] of (() => {
        const clean = [];
        for (const pt of roadXZ) {
          if (clean.length >= 2 && Math.hypot(clean[clean.length - 2][0] - pt[0], clean[clean.length - 2][1] - pt[1]) < 2.0) {
            clean.pop();
            continue;
          }
          clean.push(pt);
        }
        return clean;
      })()) {
        const v = new THREE.Vector3(rx, 0.85, rz);
        const last = pathVecs[pathVecs.length - 1];
        if (!last || last.distanceTo(v) > 0.6) pathVecs.push(v);
      }

      if (pathVecs.length < 2 && sNode && eNode && fromFloor === 0 && toFloor === 0) {
        const pA = this._nodeTo3D(sNode, state.graph.vertices);
        const pB = this._nodeTo3D(eNode, state.graph.vertices);
        pathVecs.length = 0;
        pathVecs.push(new THREE.Vector3(pA.x, 0.85, pA.z));
        if (roadXZ.length === 1) {
          const [mx, mz] = roadXZ[0];
          if (Math.hypot(mx - pA.x, mz - pA.z) > 2 && Math.hypot(mx - pB.x, mz - pB.z) > 2) {
            pathVecs.push(new THREE.Vector3(mx, 0.85, mz));
          }
        }
        pathVecs.push(new THREE.Vector3(pB.x, 0.85, pB.z));
      }

      if (toFloor > 0 && endAnchor) {
        pushClimbPoints(pathVecs, endAnchor, toFloor, false);
      }
    }

    if (pathVecs.length < 2) {
      this.routeAnimData = { curve: null, startBeacon, endBeacon, trail: [] };
      return;
    }

    const curve = new THREE.CatmullRomCurve3(pathVecs, false, 'catmullrom', 0.12);
    const flowTex = this._createRouteFlowTexture();
    const segs = Math.max(60, pathVecs.length * 16);
    const tubeGeo = new THREE.TubeGeometry(curve, segs, 0.95, 10, false);
    const tubeMat = new THREE.MeshBasicMaterial({ map: flowTex, transparent: true, opacity: 0.96 });
    this.routeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    const glowGeo = new THREE.TubeGeometry(curve, segs, 1.9, 8, false);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.25, depthWrite: false });
    this.routeGroup.add(new THREE.Mesh(glowGeo, glowMat));

    const flashOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    const flashHalo = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.45, depthWrite: false })
    );
    flashOrb.add(flashHalo);
    this.routeGroup.add(flashOrb);

    const trail = [];
    for (let i = 0; i < 12; i++) {
      const ratio = 1 - i / 12;
      const tMesh = new THREE.Mesh(
        new THREE.SphereGeometry(1.35 * ratio, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.72 * ratio,
          depthWrite: false
        })
      );
      this.routeGroup.add(tMesh);
      trail.push(tMesh);
    }

    this.flashPointLight.intensity = 2.4;
    this.routeAnimData = {
      curve,
      flowTex,
      flashOrb,
      trail,
      startBeacon,
      endBeacon,
      dur: Math.max(3.4, Math.min(9.0, pathVecs.length * 0.85))
    };
  }

  cancelDrag() {
    this.isDragging = false;
    this.isOrbiting = false;
    this.dragMoved = false;
    this.canvas.style.cursor = this.hoveredId ? 'pointer' : 'grab';
  }

  _groundHitAtNDC(nx, ny, camState) {
    if (!this.camera || Math.abs(nx) > 1.2 || Math.abs(ny) > 1.2) return null;
    const ty = 6;
    const cp = Math.cos(camState.pitch);
    const sp = Math.sin(camState.pitch);
    const sy = Math.sin(camState.yaw);
    const cy = Math.cos(camState.yaw);
    const tmpCam = this.camera.clone();
    tmpCam.aspect = this.camera.aspect || 1;
    tmpCam.updateProjectionMatrix();
    tmpCam.position.set(
      camState.targetX + camState.dist * cp * sy,
      ty + camState.dist * sp,
      camState.targetZ + camState.dist * cp * cy
    );
    tmpCam.lookAt(camState.targetX, ty, camState.targetZ);
    tmpCam.updateMatrixWorld(true);
    const rc = new THREE.Raycaster();
    rc.setFromCamera({ x: nx, y: ny }, tmpCam);
    const hit = new THREE.Vector3();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ty);
    if (!rc.ray.intersectPlane(plane, hit)) return null;
    if (!Number.isFinite(hit.x) || !Number.isFinite(hit.z)) return null;
    return hit;
  }

  _zoomAtNDC(nx, ny, factor) {
    const oldDist = this.camGoal.dist;
    const newDist = Math.max(18, Math.min(640, oldDist * factor));
    const hitBefore = this._groundHitAtNDC(nx, ny, this.camGoal);
    if (hitBefore && Math.abs(hitBefore.x) < 420 && Math.abs(hitBefore.z) < 450) {
      const ratio = newDist / oldDist;
      this.camGoal.targetX = Math.max(-240, Math.min(240, hitBefore.x + (this.camGoal.targetX - hitBefore.x) * ratio));
      this.camGoal.targetZ = Math.max(-280, Math.min(260, hitBefore.z + (this.camGoal.targetZ - hitBefore.z) * ratio));
    }
    this.camGoal.dist = newDist;
    this.onZoomChange(this.getZoomPercent());
  }

  _updateHoverUI(hit, clientX, clientY, rect) {
    this.hoveredId = hit ? hit.id : null;
    this.canvas.style.cursor = this.hoveredId ? 'pointer' : 'grab';
    if (!this.hoverTipEl) return;
    if (hit && !this.isDragging && rect) {
      this.hoverTipEl.textContent = `${hit.name} · Click for floors`;
      this.hoverTipEl.style.left = `${Math.min(rect.width - 180, Math.max(8, clientX - rect.left))}px`;
      this.hoverTipEl.style.top = `${Math.max(34, clientY - rect.top)}px`;
      this.hoverTipEl.style.display = 'block';
    } else {
      this.hoverTipEl.style.display = 'none';
    }
  }

  setDragMode(mode) {
    this.dragMode = mode === 'orbit' ? 'orbit' : 'pan';
  }

  getZoomPercent() {
    return Math.round((275 / this.camGoal.dist) * 100);
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this._stopTour();
      this.isDragging = true;
      const forcePan = e.ctrlKey;
      const forceOrbit = e.button === 2 || e.button === 1 || e.shiftKey || e.altKey || (!forcePan && this.dragMode === 'orbit');
      this.isOrbiting = forceOrbit;
      this.dragMoved = false;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      const rect = this.canvas.getBoundingClientRect();
      this.lastNDCX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.lastNDCY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerNDC.set(this.lastNDCX, this.lastNDCY);
      if (this.hoverTipEl) this.hoverTipEl.style.display = 'none';
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {}
      this.canvas.style.cursor = this.isOrbiting ? 'ew-resize' : 'grabbing';
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('pointermove', (e) => {
      e.stopPropagation();
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerNDC.set(nx, ny);

      if (this.isDragging && e.buttons === 0) {
        this.cancelDrag();
      }

      if (this.isDragging) {
        const dx = Math.max(-160, Math.min(160, e.clientX - this.lastX));
        const dy = Math.max(-160, Math.min(160, e.clientY - this.lastY));
        if (Math.hypot(dx, dy) > 3) this.dragMoved = true;

        if (this.isOrbiting) {
          this.camGoal.yaw -= dx * 0.0065;
          this.camGoal.pitch = Math.max(0.10, Math.min(1.50, this.camGoal.pitch + dy * 0.0055));
        } else {
          const hitPrev = this._groundHitAtNDC(this.lastNDCX, this.lastNDCY, this.camGoal);
          const hitCurr = this._groundHitAtNDC(nx, ny, this.camGoal);
          if (hitPrev && hitCurr && Math.hypot(hitCurr.x - hitPrev.x, hitCurr.z - hitPrev.z) < 80) {
            this.camGoal.targetX -= (hitCurr.x - hitPrev.x);
            this.camGoal.targetZ -= (hitCurr.z - hitPrev.z);
          } else {
            const cosY = Math.cos(this.camCur.yaw);
            const sinY = Math.sin(this.camCur.yaw);
            const panScale = this.camGoal.dist * 0.0014;
            const forwardScale = panScale / Math.max(0.35, Math.sin(this.camCur.pitch));
            this.camGoal.targetX -= dx * cosY * panScale + dy * sinY * forwardScale;
            this.camGoal.targetZ -= -dx * sinY * panScale + dy * cosY * forwardScale;
          }
          this.camGoal.targetX = Math.max(-240, Math.min(240, this.camGoal.targetX));
          this.camGoal.targetZ = Math.max(-280, Math.min(260, this.camGoal.targetZ));
        }
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        this.lastNDCX = nx;
        this.lastNDCY = ny;
      } else {
        const now = performance.now();
        if (now - this._lastHoverPickTs >= 32) {
          this._lastHoverPickTs = now;
          const hit = this._pickBuilding();
          this._updateHoverUI(hit, e.clientX, e.clientY, rect);
        } else if (this.hoveredId && this.hoverTipEl && this.hoverTipEl.style.display === 'block') {
          this.hoverTipEl.style.left = `${Math.min(rect.width - 180, Math.max(8, e.clientX - rect.left))}px`;
          this.hoverTipEl.style.top = `${Math.max(34, e.clientY - rect.top)}px`;
        }
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      if (this.isDragging && !this.dragMoved && e.button === 0) {
        const rect = this.canvas.getBoundingClientRect();
        this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        const hit = this._pickBuilding();
        if (hit) {
          this.selectedId = hit.id;
          this.onSelectBuilding(hit, e);
        }
      }
      try {
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {}
      this.cancelDrag();
    });

    this.canvas.addEventListener('pointercancel', (e) => {
      e.stopPropagation();
      this.cancelDrag();
    });
    this.canvas.addEventListener('lostpointercapture', () => this.cancelDrag());
    this.canvas.addEventListener('pointerleave', () => {
      this._updateHoverUI(null);
      if (!this.isDragging) this.canvas.style.cursor = 'grab';
    });
    window.addEventListener('blur', () => this.cancelDrag());

    const handleWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._stopTour();
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        this.pointerNDC.x = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
        this.pointerNDC.y = Math.max(-1, Math.min(1, -((e.clientY - rect.top) / rect.height) * 2 + 1));
      }

      // Two-finger trackpad slide (non-zero deltaX without Ctrl) glides across the map; Ctrl+scroll / pinch or mouse wheel zooms into hovered spot!
      if (!e.ctrlKey && Math.abs(e.deltaX) > 1.5) {
        const cosY = Math.cos(this.camCur.yaw);
        const sinY = Math.sin(this.camCur.yaw);
        const slide = this.camGoal.dist * 0.0012;
        const fwd = slide / Math.max(0.35, Math.sin(this.camCur.pitch));
        this.camGoal.targetX = Math.max(-240, Math.min(240, this.camGoal.targetX + e.deltaX * cosY * slide + e.deltaY * sinY * fwd));
        this.camGoal.targetZ = Math.max(-280, Math.min(260, this.camGoal.targetZ - e.deltaX * sinY * slide + e.deltaY * cosY * fwd));
        return;
      }

      const normDelta = Math.max(-120, Math.min(120, e.deltaY));
      const speed = e.ctrlKey ? 0.0022 : 0.0014;
      const factor = Math.exp(normDelta * speed);
      this._zoomAtNDC(this.pointerNDC.x, this.pointerNDC.y, factor);
    };

    this.canvas.addEventListener('wheel', handleWheel, { passive: false });
    const wrapEl = this.canvas.closest('.campus-3d-wrap');
    if (wrapEl) {
      wrapEl.addEventListener('wheel', (e) => {
        if (e.ctrlKey && e.target !== this.canvas) {
          e.preventDefault();
          handleWheel(e);
        }
      }, { passive: false });
    }
  }

  _pickBuilding() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const targets = this.customInteractiveMeshes.length
      ? [...this.interactiveMeshes, ...this.customInteractiveMeshes]
      : this.interactiveMeshes;
    const hits = this.raycaster.intersectObjects(targets, false);
    for (const h of hits) {
      let cur = h.object;
      let vis = true;
      while (cur) {
        if (!cur.visible) { vis = false; break; }
        cur = cur.parent;
      }
      if (!vis) continue;
      if (h.object.userData?.struct) return h.object.userData.struct;
    }
    return null;
  }

  rotateBy(deltaRad) {
    this._stopTour();
    this.camGoal.yaw += deltaRad;
  }

  setTilt(level) {
    this._stopTour();
    if (level === 'low') this.camGoal.pitch = 0.30;
    else if (level === 'mid') this.camGoal.pitch = 0.65;
    else this.camGoal.pitch = 1.40;
  }

  setPreset(preset) {
    this.cancelDrag();
    this._stopTour();
    if (preset === 'aerial' || preset === 'north') {
      this.camGoal = { ...this.defaultCam };
    }
    this.onZoomChange(this.getZoomPercent());
  }

  zoom(factor) {
    this._stopTour();
    this._zoomAtNDC(0, 0, factor);
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.clock.start();
    const tick = () => {
      if (!this.active) return;
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  render() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const cw = parent.clientWidth || 720;
    const ch = parent.clientHeight || 620;
    if (this.lastW !== cw || this.lastH !== ch) {
      this.lastW = cw;
      this.lastH = ch;
      this.renderer.setSize(cw, ch, false);
      this.camera.aspect = cw / ch;
      this.camera.updateProjectionMatrix();
    }

    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;
    const t = this.elapsed;

    const state = this.getState();
    this._syncDynamicState(state);

    // 1. Animated Fountain droplets & ripples
    this.fountainDroplets.forEach((d) => {
      const p = (t * 0.9 + d.phase) % 1;
      const r = 1.0 + d.radius * p;
      const y = 2.0 + Math.sin(p * Math.PI) * d.peak * 0.72 - p * p * 5;
      d.mesh.position.set(Math.cos(d.angle) * r, Math.max(0.5, y), Math.sin(d.angle) * r);
    });
    this.fountainRipples.forEach((rp) => {
      const p = (t * 0.52 + rp.phase) % 1;
      const s = 1.2 + p * 8.5;
      rp.mesh.scale.set(s, 1, s);
      rp.mat.opacity = 0.75 * (1 - p);
    });
    this.fountainGlow.intensity = 1.6 + Math.sin(t * 4.0) * 0.35;

    // 2. Animated walking campus students along paved roads & Fountain Plaza (zero vehicles inside campus)
    this.students.forEach((st, idx) => {
      let u = (t * st.speed * st.dir + st.offset) % 1;
      if (u < 0) u += 1;
      let uAhead = (u + 0.008 * st.dir) % 1;
      if (uAhead < 0) uAhead += 1;

      const pos = st.curve.getPointAt(u);
      const ahead = st.curve.getPointAt(uAhead);
      const sideX = -(ahead.z - pos.z);
      const sideZ = ahead.x - pos.x;
      const sideLen = Math.hypot(sideX, sideZ) || 1;

      st.group.position.set(
        pos.x + (sideX / sideLen) * st.laneOffset,
        0.15 + Math.abs(Math.sin(t * 7 + idx)) * 0.08,
        pos.z + (sideZ / sideLen) * st.laneOffset
      );
      st.group.lookAt(
        ahead.x + (sideX / sideLen) * st.laneOffset,
        0.15,
        ahead.z + (sideZ / sideLen) * st.laneOffset
      );
      const swing = Math.sin(t * 7 + idx) * 0.45;
      st.legL.rotation.x = swing;
      st.legR.rotation.x = -swing;
    });

    // 3. Animated route beacons, ribbon, Flash comet & Fly/Walk autopilot
    if (this.routeAnimData) {
      const rad = this.routeAnimData;
      [rad.startBeacon, rad.endBeacon].forEach((b, idx) => {
        if (!b) return;
        const pulse = 0.9 + ((t * 0.9 + idx * 0.5) % 1) * 1.3;
        b.radar.scale.set(pulse, pulse, 1);
        b.radar.material.opacity = Math.max(0.15, 1.3 - pulse * 0.55);
        b.orb.rotation.y = t * 2.2;
        b.orb.position.y = 37 + Math.sin(t * 3 + idx) * 2.2;
      });

      if (rad.curve) {
        rad.flowTex.offset.x = -(t * 1.6);
        const prog = (t % rad.dur) / rad.dur;
        const fPos = rad.curve.getPointAt(prog);
        rad.flashOrb.position.copy(fPos);
        this.flashPointLight.position.set(fPos.x, fPos.y + 4, fPos.z);

        rad.trail.forEach((tm, i) => {
          const tp = Math.max(0, prog - (i + 1) * 0.012);
          tm.position.copy(rad.curve.getPointAt(tp));
        });

        if (this.flyActive) {
          const isWalk = this.flyMode === 'walk';
          this.flyProgress = (this.flyProgress + dt / (rad.dur * (isWalk ? 2.4 : 1.6))) % 1;
          if (isWalk) {
            // Walk strictly on the road curve at pedestrian eye level looking ahead down the road
            const tWalk = this.flyProgress * 0.94;
            const eyePt = rad.curve.getPointAt(tWalk);
            const lookPt = rad.curve.getPointAt(Math.min(1, tWalk + 0.06));
            this.camGoal.targetX = lookPt.x;
            this.camGoal.targetZ = lookPt.z;
            const dx = eyePt.x - lookPt.x;
            const dz = eyePt.z - lookPt.z;
            this.camGoal.yaw = Math.atan2(dx, dz);
            this.camGoal.pitch = 0.04;
            this.camGoal.dist = Math.max(5, Math.hypot(dx, dz));
          } else {
            const pt = rad.curve.getPointAt(this.flyProgress);
            const tangent = rad.curve.getTangentAt(this.flyProgress);
            this.camGoal.targetX = pt.x;
            this.camGoal.targetZ = pt.z;
            this.camGoal.yaw = Math.atan2(-tangent.x, -tangent.z);
            this.camGoal.pitch = 0.44;
            this.camGoal.dist = 135;
          }
        }
      }
    }

    // 4. Smooth camera damping
    const damp = 1 - Math.exp(-10 * dt);
    const yawDiff = Math.atan2(
      Math.sin(this.camGoal.yaw - this.camCur.yaw),
      Math.cos(this.camGoal.yaw - this.camCur.yaw)
    );
    this.camCur.yaw += yawDiff * damp;
    this.camCur.pitch += (this.camGoal.pitch - this.camCur.pitch) * damp;
    this.camCur.dist += (this.camGoal.dist - this.camCur.dist) * damp;
    this.camCur.targetX += (this.camGoal.targetX - this.camCur.targetX) * damp;
    this.camCur.targetZ += (this.camGoal.targetZ - this.camCur.targetZ) * damp;

    const tx = this.camCur.targetX;
    const tz = this.camCur.targetZ;
    const ty = this.flyMode === 'walk' ? 2.4 : 6;
    const cp = Math.cos(this.camCur.pitch);
    const sp = Math.sin(this.camCur.pitch);
    const sy = Math.sin(this.camCur.yaw);
    const cy = Math.cos(this.camCur.yaw);

    this.camera.position.set(
      tx + this.camCur.dist * cp * sy,
      ty + this.camCur.dist * sp + (this.flyMode === 'walk' ? 1.2 : 0),
      tz + this.camCur.dist * cp * cy
    );
    this.camera.lookAt(tx, ty, tz);

    this.renderer.render(this.scene, this.camera);
  }
}
