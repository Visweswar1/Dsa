/**
 * Presidency University Room Code Parser & Multi-Floor Room-to-Room Router
 *
 * Supports:
 * 1. Letter-floor codes: e.g. MT03 (M Block, Third Floor, Room 03),
 *    MG05 (M Block, Ground), MF02 (First), MS04 (Second), DGL01 (D Block, Ground, Lab 01)
 * 2. Numeric-floor codes: e.g. E201 (E Block, 2nd Floor, Room 01),
 *    S501 (S Block, 5th Floor, Room 01), M303, UB05 / UB-05
 * 3. Named campus facilities/rooms: Seminar Hall 1-4, Law Library, Technical Library,
 *    CRDI, Gym, NVIDIA Lab, Maggie Point, HOD Cabins, etc.
 */

export const BLOCK_TO_VERTEX = {
  M: { vertexId: 'management', blockName: 'M Block (School of Management · 1F Library)', hasLift: true, floors: 'G, 1F–4F' },
  D: { vertexId: 'dblock', blockName: 'D Block (NVIDIA Labs & Registrar Area)', hasLift: true, floors: 'G, 1F–4F' },
  E: { vertexId: 'eblock', blockName: 'E Block (Mech Labs, CRDI & Seminar Halls 3–4)', hasLift: true, floors: 'G, 1F–4F' },
  F: { vertexId: 'fblock', blockName: 'F Block (ECE Dept & Seminar Halls 1–2)', hasLift: true, floors: 'G, 1F–4F' },
  L: { vertexId: 'lblock', blockName: 'L Block (SOCSE, HOD Cabins & 5F Gym)', hasLift: true, floors: 'B, LG, UG, G, 1F–5F' },
  H: { vertexId: 'hblock', blockName: 'H Block (Engineering Wing)', hasLift: true, floors: 'G, 1F–4F' },
  J: { vertexId: 'jblock', blockName: 'J Block (Engineering Wing)', hasLift: true, floors: 'G, 1F–4F' },
  K: { vertexId: 'kblock', blockName: 'K Block (Engineering Wing)', hasLift: true, floors: 'G, 1F–4F' },
  N: { vertexId: 'npqru', blockName: 'N Block (Engineering, Physics Labs & NT Rooms)', hasLift: true, floors: 'G, 1F–6F' },
  P: { vertexId: 'npqru', blockName: 'P Block (B.Tech 3rd Yr PT/PS/PIV & Basement)', hasLift: true, floors: 'B, G, 1F–6F' },
  Q: { vertexId: 'npqru', blockName: 'Q Block (Engineering Classrooms)', hasLift: true, floors: 'G, 1F–6F' },
  R: { vertexId: 'npqru', blockName: 'R Block (Engineering Classrooms)', hasLift: true, floors: 'G, 1F–6F' },
  U: { vertexId: 'npqru', blockName: 'U Block (Classrooms & Vending Area)', hasLift: true, floors: 'G, 1F–6F' },
  S: { vertexId: 'sblock', blockName: 'S Block (6F Faculty, Law Lib 5F & MakerSpace)', hasLift: true, floors: 'G, 1F–6F' },
  C: { vertexId: 'commerce', blockName: 'School of Commerce', hasLift: true, floors: 'G, 1F–4F' },
  UB: { vertexId: 'design', blockName: 'UB Block (School of Design)', hasLift: true, floors: 'G, 1F–4F' },
  Law: { vertexId: 'law', blockName: 'School of Law (Moot Court Wing)', hasLift: true, floors: 'G, 1F–4F' },
  Media: { vertexId: 'media', blockName: 'School of Media Studies', hasLift: true, floors: 'G, 1F–4F' }
};

export const FLOOR_MAP = {
  B: { num: -1, label: 'Basement' },
  LG: { num: -0.5, label: 'Lower Ground' },
  UG: { num: 0.5, label: 'Upper Ground' },
  G: { num: 0, label: 'Ground Floor' },
  GF: { num: 0, label: 'Ground Floor' },
  '0': { num: 0, label: 'Ground Floor' },
  F: { num: 1, label: '1st Floor' },
  I: { num: 1, label: '1st Floor' },
  '1': { num: 1, label: '1st Floor' },
  '1F': { num: 1, label: '1st Floor' },
  S: { num: 2, label: '2nd Floor' },
  II: { num: 2, label: '2nd Floor' },
  '2': { num: 2, label: '2nd Floor' },
  '2F': { num: 2, label: '2nd Floor' },
  T: { num: 3, label: '3rd Floor' },
  III: { num: 3, label: '3rd Floor' },
  '3': { num: 3, label: '3rd Floor' },
  '3F': { num: 3, label: '3rd Floor' },
  IV: { num: 4, label: '4th Floor' },
  FO: { num: 4, label: '4th Floor' },
  '4': { num: 4, label: '4th Floor' },
  '4F': { num: 4, label: '4th Floor' },
  V: { num: 5, label: '5th Floor' },
  FI: { num: 5, label: '5th Floor' },
  '5': { num: 5, label: '5th Floor' },
  '5F': { num: 5, label: '5th Floor' },
  VI: { num: 6, label: '6th Floor' },
  SI: { num: 6, label: '6th Floor' },
  '6': { num: 6, label: '6th Floor' },
  '6F': { num: 6, label: '6th Floor' }
};

export const NAMED_ROOMS = [
  { aliases: ['law library'], code: 'E-2F-LL', vertexId: 'eblock', block: 'E', floorNum: 2, floorLabel: '2nd Floor', roomLabel: 'Law Library (E Block 2F & S Block 5F · Main Lib M Block 1F)', isLab: false },
  { aliases: ['m block library', 'central library', 'technical library', 'tech library', 'reading room', 'library'], code: 'M-1F-LIB', vertexId: 'management', block: 'M', floorNum: 1, floorLabel: '1st Floor', roomLabel: 'Library (M Block 1st Floor)', isLab: false },
  { aliases: ['crdi'], code: 'E-4F-CRDI', vertexId: 'eblock', block: 'E', floorNum: 4, floorLabel: '4th Floor', roomLabel: 'CRDI Research Cell', isLab: true },
  { aliases: ['seminar hall 3', 'seminar hall 4', 'seminar halls 3 and 4'], code: 'E-SH3/4', vertexId: 'eblock', block: 'E', floorNum: 1, floorLabel: '1st Floor', roomLabel: 'Seminar Halls 3 & 4', isLab: false },
  { aliases: ['seminar hall 1', 'seminar hall 2', 'seminar halls 1 and 2'], code: 'F-SH1/2', vertexId: 'fblock', block: 'F', floorNum: 1, floorLabel: '1st Floor', roomLabel: 'Seminar Halls 1 & 2', isLab: false },
  { aliases: ['nvidia', 'nvidia lab', 'nvidia labs'], code: 'DGL01', vertexId: 'dblock', block: 'D', floorNum: 0, floorLabel: 'Ground Floor', roomLabel: 'NVIDIA Lab (DGL01–03)', isLab: true },
  { aliases: ['gym', 'indoor sports'], code: 'L-5F-GYM', vertexId: 'lblock', block: 'L', floorNum: 5, floorLabel: '5th Floor', roomLabel: 'Gym & Indoor Sports', isLab: false },
  { aliases: ['hod cabin', 'hod cabins'], code: 'L-2F-HOD', vertexId: 'lblock', block: 'L', floorNum: 2, floorLabel: '2nd Floor', roomLabel: 'HOD Cabins', isLab: false },
  { aliases: ['maggie point', 'p block stationery'], code: 'P-B-STALL', vertexId: 'npqru', block: 'P', floorNum: -1, floorLabel: 'Basement', roomLabel: 'P Block Basement Stalls / Stationery', isLab: false },
  { aliases: ['makerspace', 'build club'], code: 'S-4F-MS', vertexId: 'sblock', block: 'S', floorNum: 4, floorLabel: '4th Floor', roomLabel: 'MakerSpace & Build Club (S Block 4F)', isLab: true },
  { aliases: ['gpu cluster', 'gpu lab', 'high end gpu'], code: 'D-3F-GPU', vertexId: 'dblock', block: 'D', floorNum: 3, floorLabel: '3rd Floor', roomLabel: 'High-End GPU Computing Cluster (D Block 3F)', isLab: true },
  { aliases: ['mechatronics', 'cmm', 'bearing test'], code: 'E-1F-MECH', vertexId: 'eblock', block: 'E', floorNum: 1, floorLabel: '1st Floor', roomLabel: 'Mechatronics Lab (E Block 1F · CMM)', isLab: true },
  { aliases: ['machine shop', 'cnc', 'profile projector'], code: 'E-GF-SHOP', vertexId: 'eblock', block: 'E', floorNum: 0, floorLabel: 'Ground Floor', roomLabel: 'Machine Shop Lab (E Block GF · CNC)', isLab: true },
  { aliases: ['physics lab', 'ftir', 'corrosion'], code: 'N-GF-PHY', vertexId: 'npqru', block: 'N', floorNum: 0, floorLabel: 'Ground Floor', roomLabel: 'Physics Lab (N Block GF · FTIR)', isLab: true },
  { aliases: ['dt04', 'draughting', 'draughting studio'], code: 'DT04', vertexId: 'design', block: 'UB', floorNum: 3, floorLabel: '3rd Floor', roomLabel: 'Draughting Studio DT04 (UB 3F)', isLab: true },
  { aliases: ['moot court'], code: 'LAW-MOOT', vertexId: 'law', block: 'Law', floorNum: 0, floorLabel: 'Ground Floor', roomLabel: 'Moot Court Hall', isLab: false },
  { aliases: ['podcast studio', 'tv studio', 'media lab'], code: 'MEDIA-LAB', vertexId: 'media', block: 'Media', floorNum: 0, floorLabel: 'Ground Floor', roomLabel: 'TV, Podcast & Photography Studios', isLab: true }
];

export function parseRoomCode(raw) {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();

  // Check named rooms first
  for (const nr of NAMED_ROOMS) {
    if (nr.aliases.some((a) => lower === a || lower.includes(a))) {
      const info = BLOCK_TO_VERTEX[nr.block] || { blockName: `${nr.block} Block`, hasLift: true };
      return {
        raw: cleaned,
        formattedCode: nr.code,
        blockCode: `${nr.block} Block`,
        blockName: info.blockName,
        vertexId: nr.vertexId,
        floorNum: nr.floorNum,
        floorLabel: nr.floorLabel,
        roomNumber: nr.roomLabel,
        isLab: nr.isLab,
        hasLift: info.hasLift
      };
    }
  }

  // Normalize uppercase alphanumeric token (strip spaces/hyphens)
  const norm = cleaned.toUpperCase().replace(/[\s\-_]+/g, '');

  // Pattern 1: UB05 / UB-05 / UB102 / UBIV01 / UBT03
  let m = norm.match(/^(UB)(?:(III|II|IV|VI|I|V|LG|UG|FO|FI|SI|[1-6]F|GF|[BGFST])(L?)(\d{1,3})|(\d{2,3}))$/);
  if (m) {
    const info = BLOCK_TO_VERTEX.UB;
    if (m[5]) {
      const digits = m[5];
      if (digits.length === 2) {
        return {
          raw: cleaned,
          formattedCode: `UB-${digits}`,
          blockCode: 'UB Block',
          blockName: info.blockName,
          vertexId: info.vertexId,
          floorNum: 0,
          floorLabel: 'Ground Floor',
          roomNumber: `Studio/Room ${digits}`,
          isLab: false,
          hasLift: info.hasLift
        };
      }
      const f = FLOOR_MAP[digits[0]] || FLOOR_MAP['0'];
      return {
        raw: cleaned,
        formattedCode: `UB-${digits}`,
        blockCode: 'UB Block',
        blockName: info.blockName,
        vertexId: info.vertexId,
        floorNum: f.num,
        floorLabel: f.label,
        roomNumber: `Room ${digits.slice(1)}`,
        isLab: false,
        hasLift: info.hasLift
      };
    }
    const [, , flr, labFlag, num] = m;
    const f = FLOOR_MAP[flr];
    if (f) {
      const padded = num.padStart(2, '0');
      return {
        raw: cleaned,
        formattedCode: `UB${flr}${labFlag}${padded}`,
        blockCode: 'UB Block',
        blockName: info.blockName,
        vertexId: info.vertexId,
        floorNum: f.num,
        floorLabel: f.label,
        roomNumber: `${labFlag === 'L' ? 'Lab' : 'Room'} ${padded}`,
        isLab: labFlag === 'L',
        hasLift: info.hasLift
      };
    }
  }

  // Pattern 2: Letter or Roman-numeral floor code across all blocks (plus optional A/B/C batch suffix):
  // e.g. DIV01, PT03, NT02, PS02, PIV01, MT03, DGL01, LGL01a, LFL01, LFL03a, DSL03a
  m = norm.match(/^([MDEFLHJKNPQRUSC])(LG|UG|FO|FI|SI|III|II|IV|VI|I|V|GF|[1-6]F|[BGFST])(L?)(\d{1,3})([A-C])?$/);
  if (m) {
    const [, blk, flr, labFlag, num, batchSuffix = ''] = m;
    const info = BLOCK_TO_VERTEX[blk];
    const f = FLOOR_MAP[flr];
    if (info && f) {
      const padded = num.padStart(2, '0');
      const sec = batchSuffix ? batchSuffix.toLowerCase() : '';
      return {
        raw: cleaned,
        formattedCode: `${blk}${flr}${labFlag}${padded}${sec}`,
        blockCode: `${blk} Block`,
        blockName: info.blockName,
        vertexId: info.vertexId,
        floorNum: f.num,
        floorLabel: f.label,
        roomNumber: `${labFlag === 'L' ? 'Lab' : 'Room'} ${padded}${sec ? ` (${sec.toUpperCase()})` : ''}`,
        isLab: labFlag === 'L',
        hasLift: info.hasLift
      };
    }
  }

  // Pattern 3: Numeric-floor code like E201, S501, M303, D401, D104, N002
  m = norm.match(/^([MDEFLHJKNPQRUSC])([0-6])(\d{2})$/);
  if (m) {
    const [, blk, flrDigit, room] = m;
    const info = BLOCK_TO_VERTEX[blk];
    const f = FLOOR_MAP[flrDigit];
    if (info && f) {
      return {
        raw: cleaned,
        formattedCode: `${blk}${flrDigit}${room}`,
        blockCode: `${blk} Block`,
        blockName: info.blockName,
        vertexId: info.vertexId,
        floorNum: f.num,
        floorLabel: f.label,
        roomNumber: `Room ${room}`,
        isLab: false,
        hasLift: info.hasLift
      };
    }
  }

  return null;
}

/**
 * Parses combined queries like "MT03 to E201", "MT03 -> DGL01", "from MG01 to S501"
 */
export function parseRoomPairQuery(query) {
  const m = String(query || '').trim().match(/^(?:from\s+)?(.+?)\s*(?:->|to|=>|—|-)\s*(.+)$/i);
  if (!m) return null;
  const fromRoom = parseRoomCode(m[1]);
  const toRoom = parseRoomCode(m[2]);
  if (fromRoom && toRoom) return { fromRoom, toRoom };
  return null;
}

/**
 * Vertical distance penalty per floor:
 * - Stairs (default): 12 m lobby/entry + 15 m per floor climbed/descended
 * - Lift (on lift-equipped blocks): 12 m lobby walk + 10 m per floor transition
 */
export function calcFloorMeters(floorNum, verticalMode = 'stairs', hasLift = true) {
  const f = Math.abs(Number(floorNum) || 0);
  const perFloor = verticalMode === 'lift' && hasLift ? 10 : 15;
  return 12 + Math.round(f * perFloor);
}

function formatFloorTag(n) {
  const v = Math.round(Number(n) || 0);
  if (v === 0) return 'GF';
  if (v < 0) return `B${Math.abs(v)}`;
  return `${v}F`;
}

function formatStairProgression(fromFloor, toFloor) {
  const a = Math.round(Number(fromFloor) || 0);
  const b = Math.round(Number(toFloor) || 0);
  if (a === b) return formatFloorTag(a);
  const step = b > a ? 1 : -1;
  const tags = [];
  for (let f = a; step > 0 ? f <= b : f >= b; f += step) {
    tags.push(formatFloorTag(f));
  }
  return tags.join(' → ');
}

/**
 * Computes full indoor + outdoor route between two rooms or buildings.
 * - Room-to-Room in same building (corridor + stairs/lift)
 * - Room-to-Block, Block-to-Room, or Room-to-Room across campus
 * - Indoor floor transition: Stairs (12 m lobby + 15 m/floor) or Lift (12 m + 10 m/floor + wait)
 * - Outdoor path: CampusGraph Dijkstra or BFS
 */
export const BTECH_TIMETABLE_RUSH = {
  break: {
    label: 'B.Tech 3rd Year Break Rush (10:40–10:50 & 2:20–2:30)',
    edges: [
      ['npqru', 'foodhub', 2],
      ['npqru', 'law', 2],
      ['npqru', 'sblock', 1],
      ['kblock', 'foodhub', 2],
      ['jblock', 'foodhub', 1],
      ['lblock', 'fblock', 1],
      ['lblock', 'media', 1],
      ['dblock', 'admission', 1]
    ]
  },
  lunch: {
    label: 'B.Tech 3rd Year Lunch Rush (11:45–1:25 · 3CSE09–3CSE11)',
    edges: [
      ['npqru', 'foodhub', 2],
      ['npqru', 'law', 2],
      ['npqru', 'sblock', 2],
      ['kblock', 'foodhub', 2],
      ['jblock', 'foodhub', 2],
      ['commerce', 'foodhub', 2],
      ['lblock', 'fblock', 2],
      ['lblock', 'media', 2],
      ['dblock', 'admission', 2],
      ['dblock', 'eblock', 1],
      ['cafeteria', 'dominos', 2],
      ['cafeteria', 'auditorium', 2],
      ['management', 'dsa', 2]
    ]
  }
};

export function routeWithRooms(graph, startVertexId, endVertexId, fromRoom, toRoom, algo = 'dijkstra', verticalMode = 'stairs', rushMode = 'normal') {
  const outdoor = algo === 'bfs' ? graph.bfs(startVertexId, endVertexId) : graph.dijkstra(startVertexId, endVertexId);
  if (!outdoor) return null;

  const preferLift = verticalMode === 'lift';
  const indoorStart = [];
  const indoorEnd = [];
  let indoorDistance = 0;

  const btechRushBlocks = new Set(['npqru', 'lblock', 'dblock']);
  const rushActive = rushMode === 'break' || rushMode === 'lunch';
  const rushStepM = rushMode === 'lunch' ? 15 : rushMode === 'break' ? 10 : 0;
  const rushTag = rushMode === 'lunch' ? 'B.Tech 3rd Year Lunch Rush' : rushMode === 'break' ? 'B.Tech 3rd Year Break Rush' : '';

  // Same building special case
  if (fromRoom && toRoom && startVertexId === endVertexId) {
    const floorDiff = Math.abs(toRoom.floorNum - fromRoom.floorNum);
    if (floorDiff === 0) {
      const corridorDist = 18;
      return {
        outdoor,
        sameBuilding: true,
        verticalMode: preferLift ? 'lift' : 'stairs',
        rushMode,
        fromRoom,
        toRoom,
        indoorStart: [
          `Start at ${fromRoom.formattedCode} (${fromRoom.blockCode}, ${fromRoom.floorLabel}, ${fromRoom.roomNumber})`,
          `Walk along the ${fromRoom.floorLabel} corridor to ${toRoom.formattedCode} (${toRoom.roomNumber})`
        ],
        indoorEnd: [],
        indoorDistance: corridorDist,
        totalDistance: corridorDist,
        estimatedSeconds: Math.round(corridorDist / 0.90)
      };
    }

    const useLiftHere = preferLift && fromRoom.hasLift;
    const isRushHere = rushActive && btechRushBlocks.has(startVertexId);
    const vertDist = Math.round(floorDiff * (useLiftHere ? 10 : 15)) + (useLiftHere ? 14 : 16) + (isRushHere ? rushStepM : 0);
    const dir = toRoom.floorNum > fromRoom.floorNum ? 'up' : 'down';
    const prog = formatStairProgression(fromRoom.floorNum, toRoom.floorNum);
    const viaLine = useLiftHere
      ? `Take ${fromRoom.blockCode} Lift ${dir} ${floorDiff} floor(s) (${prog}) to ${toRoom.floorLabel}${isRushHere ? ` [${rushTag}]` : ''}`
      : `Climb ${fromRoom.blockCode} Stairs ${dir} ${floorDiff} floor(s): ${prog}${preferLift && !fromRoom.hasLift ? ' [stairs-only block]' : ''}${isRushHere ? ` [${rushTag}]` : ''}`;
    const rushSecs = isRushHere ? (useLiftHere ? 45 : 28) : 0;
    const liftSecs = (useLiftHere ? Math.round(floorDiff * 5) + 22 : Math.round(floorDiff * 4)) + rushSecs;
    return {
      outdoor,
      sameBuilding: true,
      verticalMode: preferLift ? 'lift' : 'stairs',
      rushMode,
      fromRoom,
      toRoom,
      indoorStart: [
        `Start at ${fromRoom.formattedCode} (${fromRoom.blockCode}, ${fromRoom.floorLabel}, ${fromRoom.roomNumber})`,
        viaLine,
        `Proceed to ${toRoom.formattedCode} (${toRoom.roomNumber})`
      ],
      indoorEnd: [],
      indoorDistance: vertDist,
      totalDistance: vertDist,
      estimatedSeconds: Math.round(vertDist / 0.90) + liftSecs
    };
  }

  // Different buildings: exit start building -> outdoor graph -> enter target building
  let extraSeconds = 0;
  if (fromRoom) {
    const downFloors = Math.abs(fromRoom.floorNum);
    const useLiftFrom = preferLift && fromRoom.hasLift && downFloors > 0;
    const isRushFrom = rushActive && downFloors > 0 && btechRushBlocks.has(fromRoom.vertexId);
    const exitDist = calcFloorMeters(downFloors, preferLift ? 'lift' : 'stairs', fromRoom.hasLift) + (isRushFrom ? rushStepM : 0);
    indoorDistance += exitDist;
    extraSeconds += (useLiftFrom ? Math.round(downFloors * 5) + 22 : Math.round(downFloors * 4)) + (isRushFrom ? (useLiftFrom ? 45 : 28) : 0);
    indoorStart.push(`Start at ${fromRoom.formattedCode} (${fromRoom.blockCode}, ${fromRoom.floorLabel}, ${fromRoom.roomNumber})`);
    if (downFloors > 0) {
      const dir = fromRoom.floorNum > 0 ? 'down' : 'up';
      const prog = formatStairProgression(fromRoom.floorNum, 0);
      if (useLiftFrom) {
        indoorStart.push(`Take ${fromRoom.blockCode} Lift ${dir} ${downFloors} floor(s) (${prog}) to Ground Exit (${exitDist} m)${isRushFrom ? ` [${rushTag}]` : ''}`);
      } else {
        indoorStart.push(`Climb ${fromRoom.blockCode} Stairs ${dir} ${downFloors} floor(s): ${prog} → Ground Exit (${exitDist} m)${isRushFrom ? ` [${rushTag}]` : ''}`);
      }
    } else {
      indoorStart.push(`Walk to ${fromRoom.blockCode} Ground Exit (${exitDist} m)`);
    }
  }

  if (toRoom) {
    const upFloors = Math.abs(toRoom.floorNum);
    const useLiftTo = preferLift && toRoom.hasLift && upFloors > 0;
    const isRushTo = rushActive && upFloors > 0 && btechRushBlocks.has(toRoom.vertexId);
    const enterDist = calcFloorMeters(upFloors, preferLift ? 'lift' : 'stairs', toRoom.hasLift) + (isRushTo ? rushStepM : 0);
    indoorDistance += enterDist;
    extraSeconds += (useLiftTo ? Math.round(upFloors * 5) + 22 : Math.round(upFloors * 4)) + (isRushTo ? (useLiftTo ? 45 : 28) : 0);
    if (upFloors > 0) {
      const dir = toRoom.floorNum > 0 ? 'up' : 'down';
      const prog = formatStairProgression(0, toRoom.floorNum);
      if (useLiftTo) {
        indoorEnd.push(`Enter ${toRoom.blockCode} Lobby and take Lift ${dir} ${upFloors} floor(s) (${prog}) to ${toRoom.floorLabel} (${enterDist} m)${isRushTo ? ` [${rushTag}]` : ''}`);
      } else {
        indoorEnd.push(`Enter ${toRoom.blockCode} Staircase and climb ${dir} ${upFloors} floor(s): ${prog} (${enterDist} m)${preferLift && !toRoom.hasLift ? ' [stairs-only block]' : ''}${isRushTo ? ` [${rushTag}]` : ''}`);
      }
    } else {
      indoorEnd.push(`Enter ${toRoom.blockCode} on ${toRoom.floorLabel} (${enterDist} m)`);
    }
    indoorEnd.push(`Arrive at ${toRoom.formattedCode} (${toRoom.roomNumber})`);
  }

  const crowdDelaySeconds = (outdoor.hops || []).reduce(
    (sum, h) => sum + (h.crowdLevel === 2 ? 120 : h.crowdLevel === 1 ? 55 : 0),
    0
  );
  const totalDistance = outdoor.totalDistance + indoorDistance;
  const estimatedSeconds = Math.round(totalDistance / 0.90) + extraSeconds + crowdDelaySeconds;

  return {
    outdoor,
    sameBuilding: false,
    verticalMode: preferLift ? 'lift' : 'stairs',
    rushMode,
    fromRoom,
    toRoom,
    indoorStart,
    indoorEnd,
    indoorDistance,
    crowdDelaySeconds,
    totalDistance,
    estimatedSeconds
  };
}
