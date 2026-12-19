/**
 * Campus Amenity Categories & Per-Block Floor Directory
 */

export const AMENITY_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'medical', label: 'Medical' },
  { id: 'libraries', label: 'Libraries' },
  { id: 'food', label: 'Food & Coffee' },
  { id: 'admin', label: 'ATM & Offices' },
  { id: 'sports', label: 'Sports' },
  { id: 'parking', label: 'Parking' },
  { id: 'academic', label: 'Academic Blocks' }
];

const CATEGORY_NODE_IDS = {
  medical: new Set(['medical']),
  libraries: new Set(['management', 'library', 'eblock', 'sblock', 'law']),
  food: new Set(['cafeteria', 'dominos', 'foodhub', 'hostel', 'fee', 'lblock', 'npqru']),
  admin: new Set(['coe', 'fee', 'hr', 'registrar', 'admission', 'dsa', 'transport', 'entrance']),
  sports: new Set(['sports', 'cricket', 'courts', 'lblock']),
  parking: new Set(['parking', 'facparking']),
  academic: new Set([
    'management', 'engineering', 'law', 'media', 'commerce', 'design',
    'dblock', 'eblock', 'fblock', 'lblock', 'hblock', 'jblock', 'kblock', 'npqru', 'sblock'
  ])
};

export function matchesAmenityCategory(node, categoryId) {
  if (!node || categoryId === 'all') return true;
  const set = CATEGORY_NODE_IDS[categoryId];
  return set ? set.has(node.id) : true;
}

const SPECIFIC_FLOORS = {
  management: {
    prefix: 'M',
    floors: [
      { floorNum: 4, label: '4th Floor', code: 'MIV01', summary: 'MIV Series Lecture Halls & Seminar Rooms' },
      { floorNum: 3, label: '3rd Floor', code: 'MT01', summary: 'MT Classrooms (e.g. MT03) & Management Studios' },
      { floorNum: 2, label: '2nd Floor', code: 'MS01', summary: 'MS Classrooms & Faculty Cabins' },
      { floorNum: 1, label: '1st Floor', code: 'library', summary: 'Central & Technical Library (8:30 AM–6:30 PM Mon–Sat · 40,500+ Books)' },
      { floorNum: 0, label: 'Ground Floor', code: 'MG01', summary: 'Main Entrance, Lift Lobby & MG Classrooms' }
    ]
  },
  library: {
    prefix: 'M',
    floors: [
      { floorNum: 1, label: '1st Floor', code: 'library', summary: 'Central & Technical Library (M Block 1F · 8:30 AM–6:30 PM · Closed Sun)' },
      { floorNum: 0, label: 'Ground Floor', code: 'MG01', summary: 'M Block Lift / Stairs Entry to 1F Library' }
    ]
  },
  dblock: {
    prefix: 'D',
    floors: [
      { floorNum: 4, label: '4th Floor', code: 'DIV01', summary: 'DIV Classrooms (DIV01–DIV12) & Compute Labs' },
      { floorNum: 3, label: '3rd Floor', code: 'DIII01', summary: 'High-End GPU Computing Cluster & DIII Classrooms' },
      { floorNum: 2, label: '2nd Floor', code: 'DSL03', summary: 'DII Classrooms & DCCN Lab (DSL03 / DSL03a)' },
      { floorNum: 1, label: '1st Floor', code: 'DI01', summary: 'DI Classrooms · Walkway link toward Registrar (1F)' },
      { floorNum: 0, label: 'Ground Floor', code: 'DGL01', summary: 'NVIDIA AI Labs (DGL01–DGL03), Gaming/AR-VR Labs & Stationery' }
    ]
  },
  eblock: {
    prefix: 'E',
    floors: [
      { floorNum: 4, label: '4th Floor', code: 'CRDI', summary: 'CRDI Research Cell & Project Suites' },
      { floorNum: 3, label: '3rd Floor', code: 'E301', summary: 'E3xx Classrooms & Mechanical Design Wing' },
      { floorNum: 2, label: '2nd Floor', code: 'Law Library', summary: 'Law Library & E2xx Classrooms (e.g. E201)' },
      { floorNum: 1, label: '1st Floor', code: 'Seminar Hall 3', summary: 'Seminar Halls 3 & 4 · Mechatronics Lab (CMM & Bearing Test Rig)' },
      { floorNum: 0, label: 'Ground Floor', code: 'EG01', summary: 'Machine Shop (CNC & 3D Profile Projector), Fluid Mech & Mech Workshops' }
    ]
  },
  fblock: {
    prefix: 'F',
    floors: [
      { floorNum: 4, label: '4th Floor', code: 'FIV01', summary: 'FIV Classrooms & Communication Labs' },
      { floorNum: 3, label: '3rd Floor', code: 'FT01', summary: 'FT ECE Classrooms & VLSI Lab' },
      { floorNum: 2, label: '2nd Floor', code: 'FS01', summary: 'ECE Dept Classrooms' },
      { floorNum: 1, label: '1st Floor', code: 'Seminar Hall 1', summary: 'Seminar Halls 1 & 2' },
      { floorNum: 0, label: 'Ground Floor', code: 'FG01', summary: 'ECE Ground Entrance, Embedded Lab & VCR Engine/Emission Lab' }
    ]
  },
  lblock: {
    prefix: 'L',
    floors: [
      { floorNum: 5, label: '5th Floor', code: 'Gym', summary: 'Gymnasium & Indoor Sports Facility' },
      { floorNum: 4, label: '4th Floor', code: 'LIV01', summary: 'SOCSE Classrooms' },
      { floorNum: 3, label: '3rd Floor', code: 'LT01', summary: 'SOCSE Classrooms & Computing Labs' },
      { floorNum: 2, label: '2nd Floor', code: 'HOD Cabins', summary: 'HOD Cabins & Faculty Suites' },
      { floorNum: 1, label: '1st Floor', code: 'LFL01', summary: 'Mini Auditorium · DSA & Web Tech Labs (LFL01 / LFL03)' },
      { floorNum: 0, label: 'Ground Floor', code: 'LGL01', summary: 'Java Lab (LGL01 / LGL01a), SOCSE Entry & Lift Bank' },
      { floorNum: -1, label: 'Basement / LG', code: 'LB01', summary: 'Lower Ground & Basement Classrooms' }
    ]
  },
  sblock: {
    prefix: 'S',
    floors: [
      { floorNum: 6, label: '6th Floor', code: 'S601', summary: 'Faculty Cabins' },
      { floorNum: 5, label: '5th Floor', code: 'S501', summary: 'Law Library Wing & S5xx Rooms (e.g. S501)' },
      { floorNum: 4, label: '4th Floor', code: 'MakerSpace', summary: 'MakerSpace (S Block 4F) · Build Club Prototyping & S4xx Halls' },
      { floorNum: 3, label: '3rd Floor', code: 'S301', summary: 'S3xx Classrooms' },
      { floorNum: 2, label: '2nd Floor', code: 'S201', summary: 'S2xx Classrooms' },
      { floorNum: 1, label: '1st Floor', code: 'S101', summary: 'Engineering & Multidisciplinary Classrooms' },
      { floorNum: 0, label: 'Ground Floor', code: 'SG01', summary: 'S Block Ground Lobby & Lift' }
    ]
  },
  npqru: {
    prefix: 'P',
    floors: [
      { floorNum: 4, label: '4th Floor', code: 'PIV01', summary: 'B.Tech 3rd Yr PIV01–PIV02 (3CSE09) & N/P/Q/R/U Classrooms' },
      { floorNum: 3, label: '3rd Floor', code: 'PT03', summary: 'B.Tech 3rd Yr PT01–PT03 (3CSE09–11) & NT02 (N Block)' },
      { floorNum: 2, label: '2nd Floor', code: 'PS02', summary: 'B.Tech 3rd Yr PS02–PS03 & Engineering Lecture Halls' },
      { floorNum: 1, label: '1st Floor', code: 'N101', summary: 'Physics & Engineering Labs' },
      { floorNum: 0, label: 'Ground Floor', code: 'NG01', summary: 'Physics Lab (FTIR / Electro-chemical) & U Block Vending Zone' },
      { floorNum: -1, label: 'Basement', code: 'Maggie Point', summary: 'P Block Basement Stalls, Maggie Point & Stationery' }
    ]
  },
  design: {
    prefix: 'UB',
    floors: [
      { floorNum: 4, label: '4th Floor', code: 'UB401', summary: 'Design Critique & Thesis Studios' },
      { floorNum: 3, label: '3rd Floor', code: 'UB301', summary: 'Draughting Studio (DT04), Product & Space Design Studios, 3D Printer' },
      { floorNum: 2, label: '2nd Floor', code: 'UB201', summary: 'Multimedia, Animation, Game Design & CAD Classrooms' },
      { floorNum: 1, label: '1st Floor', code: 'UB101', summary: 'Fashion & Exhibition Spaces' },
      { floorNum: 0, label: 'Ground Floor', code: 'UB05', summary: 'Main Atrium & Model Workshop (e.g. UB-05)' }
    ]
  },
  coe: {
    prefix: 'COE',
    floors: [
      { floorNum: 3, label: '3rd Floor', code: null, summary: 'Academic Evaluation & Records Wing' },
      { floorNum: 2, label: '2nd Floor', code: null, summary: 'Central Exam Control & Administration' },
      { floorNum: 1, label: '1st Floor', code: null, summary: 'Controller of Examination (COE) Offices' },
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'Fee Counter, HR Wing, Cafe Coffee Day & Federal Bank ATM' }
    ]
  },
  fee: {
    prefix: 'Accounts',
    floors: [
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'Fee Counter, Federal Bank ATM, Cafe Coffee Day (CCD) & Corn Shop' }
    ]
  },
  medical: {
    prefix: 'Med',
    floors: [
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'Manipal Hospitals Medical Center · Doctor + Nurse till 9 PM · 10 Beds · 24h Ambulance' }
    ]
  },
  transport: {
    prefix: 'Transp.',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'AC Bus & Campus Shuttles (6 AM–7 PM Mon–Sat · Rajanukunte & 2 km Hostels)' }
    ]
  },
  dsa: {
    prefix: 'DSA',
    floors: [
      { floorNum: 1, label: '1st Floor', code: null, summary: 'Student Clubs, Cultural Council & Activity Coordination' },
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'Department of Student Affairs (DSA) Helpdesk & Walkway to M Block' }
    ]
  },
  admission: {
    prefix: 'Admission',
    floors: [
      { floorNum: 1, label: '1st Floor', code: null, summary: 'Counseling Cabins & Admissions Records' },
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'Admissions Front Office & Visitor Reception' }
    ]
  },
  hr: {
    prefix: 'HR',
    floors: [
      { floorNum: 2, label: '2nd Floor', code: null, summary: 'Faculty & Staff HR Administration' },
      { floorNum: 1, label: '1st Floor', code: null, summary: 'HR Meeting Rooms & Wing' },
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'Human Resources Reception & Admin Canopy Courtyard' }
    ]
  },
  registrar: {
    prefix: 'Registrar',
    floors: [
      { floorNum: 2, label: '2nd Floor', code: null, summary: 'Academic Records & University Administration' },
      { floorNum: 1, label: '1st Floor', code: null, summary: 'Registrar Office · Walkway Link toward D Block (1F)' },
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'HR-2 Admin Annex Main Entry' }
    ]
  },
  auditorium: {
    prefix: 'Audi',
    floors: [
      { floorNum: 1, label: '1st Floor', code: null, summary: '500+ Seat Main Auditorium Hall & Stage' },
      { floorNum: 0, label: 'Ground Floor', code: null, summary: "Main Cafeteria & Domino's Wing" }
    ]
  },
  cafeteria: {
    prefix: 'Food Ct',
    floors: [
      { floorNum: 1, label: '1st Floor', code: null, summary: 'Upper Dining & Student Seating Lounge' },
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'Main Campus Canteen & Food Counters' }
    ]
  },
  dominos: {
    prefix: "Domino's",
    floors: [
      { floorNum: 0, label: 'Ground Floor', code: null, summary: "Domino's Pizza Express Counter (Beside Cafeteria)" }
    ]
  },
  foodhub: {
    prefix: 'Food Hub',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'Udaya Upahar, Cafe Taj Delight, Lassi & Momo Stalls' }
    ]
  },
  hostel: {
    prefix: 'Mess',
    floors: [
      { floorNum: 1, label: '1st Floor', code: null, summary: 'Upper Dining Hall' },
      { floorNum: 0, label: 'Ground Floor', code: null, summary: 'Hostel Mess Main Dining Hall & Entry' }
    ]
  },
  entrance: {
    prefix: 'Gate 1',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'Main Entry (OSM Gate) · Student ID & Security Checkpoint' }
    ]
  },
  parking: {
    prefix: 'Parking',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'Student 2-Wheeler & Visitor Parking Area (Near Main Gate)' }
    ]
  },
  facparking: {
    prefix: 'Fac. Pkg',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: '4W & 2W Faculty & Staff Parking Lots along West Avenue' }
    ]
  },
  fountain: {
    prefix: 'Hub',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'Central Four-Way Junction Roundabout & Fountain Plaza' }
    ]
  },
  sports: {
    prefix: 'Field',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'Main Playground, Football Field & Running Track' }
    ]
  },
  mainlawn: {
    prefix: 'Main Lawn',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'Open Walkable Central Lawn between Main Gate, Hostel Mess, Auditorium & Fountain' }
    ]
  },
  cricket: {
    prefix: 'Nets',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'Cricket Practice Pitch & Nets' }
    ]
  },
  courts: {
    prefix: 'Courts',
    floors: [
      { floorNum: 0, label: 'Ground Level', code: null, summary: 'Outdoor Basketball, Volleyball & Kabaddi Courts' }
    ]
  }
};

export function getBlockFloorDirectory(vertexId, node) {
  if (SPECIFIC_FLOORS[vertexId]) {
    return SPECIFIC_FLOORS[vertexId].floors;
  }

  const totalFloors = Number(node?.floors) || (
    ['commerce', 'engineering', 'media', 'law', 'hblock', 'jblock', 'kblock'].includes(vertexId) ? 4 :
    ['registrar', 'hr'].includes(vertexId) ? 3 :
    ['auditorium', 'cafeteria', 'dsa', 'admission', 'hostel'].includes(vertexId) ? 2 : 1
  );

  if (totalFloors <= 1) {
    return [{
      floorNum: 0,
      label: 'Ground Level',
      code: null,
      summary: node?.note || `${node?.name || 'Location'} Main Ground Area`
    }];
  }

  const roman = ['G', 'I', 'II', 'III', 'IV', 'V', 'VI'];
  const prefix = node?.block?.split(' ')[0]?.replace(/[^A-Za-z]/g, '') || '';
  const canCodeRoom = ['M', 'D', 'E', 'F', 'L', 'H', 'J', 'K', 'N', 'P', 'Q', 'R', 'S', 'U', 'C', 'UB'].includes(prefix);

  const list = [];
  for (let f = totalFloors; f >= 0; f--) {
    if (f === totalFloors && totalFloors > 1) {
      list.push({
        floorNum: f,
        label: f === 1 ? '1st Floor' : f === 2 ? '2nd Floor' : f === 3 ? '3rd Floor' : `${f}th Floor`,
        code: canCodeRoom ? `${prefix}${roman[f] || f}01` : null,
        summary: `${node?.name || 'Building'} — Top Floor`
      });
    } else if (f === 0) {
      list.push({
        floorNum: 0,
        label: 'Ground Floor',
        code: canCodeRoom ? `${prefix}G01` : null,
        summary: node?.note || `${node?.name || 'Building'} Main Entrance & Ground Facilities`
      });
    } else {
      const label = f === 1 ? '1st Floor' : f === 2 ? '2nd Floor' : f === 3 ? '3rd Floor' : `${f}th Floor`;
      list.push({
        floorNum: f,
        label,
        code: canCodeRoom ? `${prefix}${roman[f] || f}01` : null,
        summary: canCodeRoom
          ? `${node?.block || ''} ${label} Classrooms & Labs`
          : `${node?.name || 'Building'} — ${label}`
      });
    }
  }
  return list;
}

export const STAIR_LOCATIONS = {
  management: 'Main Atrium & East/West Wing Stairwells + Elevators',
  dblock: 'North & South Atrium Stairwells + Lift Lobby',
  eblock: 'North Courtyard & Central Stairwells + Lift Lobby',
  fblock: 'Central Corridor Stairwells + Elevator Lobby',
  lblock: 'Library Main Atrium Staircase + Elevators',
  sblock: 'SoC Atrium & East Wing Stairwells + Lift',
  hblock: 'H-Block Central Stairwell + Lift',
  jblock: 'J-Block North & South Stairwells + Lift',
  kblock: 'K-Block Courtyard Stairwell + Lift',
  npqru: 'Wing N/P/Q/R/U Corridor Stairwells + Elevators',
  coe: 'COE North Lobby Staircase + Lift',
  hr: 'HR Lobby Staircase + Lift',
  registrar: 'Main Registrar Stairwell + Lift',
  admission: 'Admissions Foyer Staircase',
  commerce: 'East Courtyard Stairwell + Lift',
  engineering: 'Engineering Atrium Stairwell + Elevators',
  media: 'Studio Wing Stairwell + Lift',
  law: 'Moot Court Lobby Stairwell + Lift',
  design: 'Design Atrium Staircase + Lift',
  auditorium: 'Foyer Side Staircases to Balcony',
  cafeteria: 'Dining Hall Side Staircase to Mezzanine',
  dsa: 'DSA Front Foyer Staircase',
  hostel: 'Hostel Wing Stairwells',
  fee: 'Fee Counter Foyer Steps & Ramp'
};

/**
 * Returns per-block vertical circulation metadata (stairs & lifts per floor).
 */
export function getVerticalAccessInfo(vertexId, node) {
  const floors = getBlockFloorDirectory(vertexId, node);
  const totalFloors = floors.length;
  const maxFloorNum = floors.reduce((m, f) => Math.max(m, Number(f.floorNum) || 0), 0);
  const hasStairs = totalFloors >= 2 || maxFloorNum >= 1;
  const liftBlocks = new Set([
    'management', 'dblock', 'eblock', 'fblock', 'lblock', 'sblock',
    'hblock', 'jblock', 'kblock', 'npqru', 'coe', 'hr', 'registrar',
    'admission', 'commerce', 'engineering', 'media', 'law', 'design'
  ]);
  const hasLift = hasStairs && (liftBlocks.has(vertexId) || totalFloors >= 3);
  const stairLocation =
    STAIR_LOCATIONS[vertexId] ||
    (hasStairs ? 'Central Corridor Stairwell' : 'Step-free Ground Access');

  const topLabel = maxFloorNum > 0 ? `GF–${maxFloorNum}F` : 'GF';
  const badgeText = !hasStairs
    ? 'Ground Access'
    : hasLift
      ? `🪜 Stairs (${topLabel}) · 🛗 Lift`
      : `🪜 Stairs (${topLabel})`;

  return {
    hasStairs,
    hasLift,
    totalFloors,
    maxFloorNum,
    stairLocation,
    badgeText
  };
}
