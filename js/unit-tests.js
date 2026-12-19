import { CampusGraph } from './campus-graph.js';
import { BASE_NODES, BASE_EDGES, haversineMeters } from './campus-data.js';
import { parseRoomCode, routeWithRooms, BTECH_TIMETABLE_RUSH } from './room-router.js';
import { getVerticalAccessInfo } from './block-floors.js';
import { matchKnowledgeTopics, getIstTimeInfo, getTour360Scene, getTour360SceneMeta, buildTour360Url } from './campus-knowledge.js';

function buildStandardGraph() {
  const g = new CampusGraph();
  BASE_NODES.forEach((n) => g.addLocation(n));
  BASE_EDGES.forEach(([u, v, w, src]) => g.connectLocations(u, v, w, src));
  return g;
}

/**
 * Executes the shared automated unit test suite verifying Graph CRUD,
 * Dijkstra shortest paths, BFS minimum-hop traversal, hybrid room routing,
 * boundary cases, and Haversine GPS distance math.
 */
export function runCampusUnitTests() {
  const results = [];
  const record = (id, operation, input, expected, fn) => {
    try {
      const { actual, passed } = fn();
      results.push({ id, operation, input, expected, actual, passed: Boolean(passed) });
    } catch (err) {
      results.push({ id, operation, input, expected, actual: `Error: ${err.message}`, passed: false });
    }
  };

  // TC-01: Vertex & symmetric edge CRUD
  record(
    'TC-01',
    'addLocation & connectLocations',
    'Add V99, connect V99 <-> fountain (50m)',
    'added=true, dup=false, d=50m',
    () => {
      const g = buildStandardGraph();
      const added = g.addLocation({ id: 'v99', code: 'V99', block: 'Test', name: 'TEST ZONE', x: 460, y: 610 });
      const dup = g.addLocation({ id: 'v99', code: 'V99', block: 'Test', name: 'DUP', x: 0, y: 0 });
      g.connectLocations('v99', 'fountain', 50, 'UnitTest');
      const res = g.dijkstra('v99', 'fountain');
      const actual = `added=${added}, dup=${dup}, d=${res?.totalDistance}m`;
      return { actual, passed: added === true && dup === false && res?.totalDistance === 50 };
    }
  );

  // TC-02: Dijkstra weighted shortest path Gate -> M Block
  record(
    'TC-02',
    'Dijkstra (Entrance -> M Block)',
    "dijkstra('entrance', 'management')",
    '450 m · 3 hops',
    () => {
      const g = buildStandardGraph();
      const res = g.dijkstra('entrance', 'management');
      const actual = `${res?.totalDistance} m · ${res?.hops?.length} hops`;
      return { actual, passed: res?.totalDistance === 450 && res?.hops?.length === 3 };
    }
  );

  // TC-03: Dijkstra weighted shortest path M Block -> D Block
  record(
    'TC-03',
    'Dijkstra (M Block -> D Block)',
    "dijkstra('management', 'dblock')",
    '420 m (via DSA→COE→HR→Com→Adm)',
    () => {
      const g = buildStandardGraph();
      const res = g.dijkstra('management', 'dblock');
      const shortPath = (res?.path || []).map((id) => g.vertices.get(id)?.block || id).join('→');
      const actual = `${res?.totalDistance} m (${shortPath})`;
      return { actual, passed: res?.totalDistance === 420 && res?.path?.[0] === 'management' && res?.path?.at(-1) === 'dblock' };
    }
  );

  // TC-04: BFS fewest-hops path
  record(
    'TC-04',
    'BFS (Entrance -> D Block)',
    "bfs('entrance', 'dblock')",
    '415 m · 3 hops',
    () => {
      const g = buildStandardGraph();
      const res = g.bfs('entrance', 'dblock');
      const actual = `${res?.totalDistance} m · ${res?.hops?.length} hops`;
      return { actual, passed: res?.hops?.length === 3 && res?.totalDistance === 415 };
    }
  );

  // TC-05: Hybrid indoor room-to-room routing (MT03 -> DIV01)
  record(
    'TC-05',
    'Room Parser & Hybrid Route',
    "routeWithRooms('MT03' -> 'DIV01')",
    'MT03(3F)→DIV01(4F) = 549 m (~10 min)',
    () => {
      const g = buildStandardGraph();
      const fromRoom = parseRoomCode('MT03');
      const toRoom = parseRoomCode('DIV01');
      const jBlockRoom = parseRoomCode('JII04');
      const journey = routeWithRooms(g, fromRoom.vertexId, toRoom.vertexId, fromRoom, toRoom, 'dijkstra');
      const mins = Math.round((journey?.estimatedSeconds || 0) / 60);
      const actual = `${fromRoom?.formattedCode}(${fromRoom?.floorNum}F)→${toRoom?.formattedCode}(${toRoom?.floorNum}F) = ${journey?.totalDistance} m (~${mins} min)`;
      const expectedMeters = 420 + (12 + 3 * 15) + (12 + 4 * 15); // 420 outdoor + 57 exit + 72 entry = 549m
      return {
        actual,
        passed: fromRoom?.floorNum === 3 && toRoom?.floorNum === 4 && jBlockRoom?.vertexId === 'jblock' && journey?.totalDistance === expectedMeters
      };
    }
  );

  // TC-06: Boundary & error handling + Haversine check
  record(
    'TC-06',
    'Edge Cases & GPS Haversine',
    'Same vertex, invalid ID, Gate↔M Block GPS',
    'same=0m, missing=null, gps>350m',
    () => {
      const g = buildStandardGraph();
      const same = g.dijkstra('fountain', 'fountain');
      const miss = g.dijkstra('fountain', 'nonexistent_block');
      const gate = g.vertices.get('entrance');
      const mba = g.vertices.get('management');
      const gps = Math.round(haversineMeters(gate.lat, gate.lon, mba.lat, mba.lon));
      const actual = `same=${same?.totalDistance}m, missing=${miss}, gps=${gps}m`;
      return { actual, passed: same?.totalDistance === 0 && miss === null && gps > 350 && gps < 450 };
    }
  );

  // TC-07: Crowd avoidance rerouting via Dijkstra effective weights
  record(
    'TC-07',
    'Crowd Rerouting (Dijkstra)',
    "Heavy crowd on 'coe <-> hr' for M Block -> D Block",
    'Detours around hr (422 m)',
    () => {
      const g = buildStandardGraph();
      const normal = g.dijkstra('management', 'dblock');
      g.setEdgeCrowd('coe', 'hr', 2);
      const rerouted = g.dijkstra('management', 'dblock');
      const avoidedHr = !(rerouted?.path || []).includes('hr');
      const actual = `${normal?.totalDistance}m→detour ${rerouted?.totalDistance}m (${(rerouted?.path || []).join('→')})`;
      return {
        actual,
        passed: normal?.totalDistance === 420 && avoidedHr && rerouted?.totalDistance === 422
      };
    }
  );

  // TC-08: Per-block floor Stairs vs Lift vertical routing & metadata
  record(
    'TC-08',
    'Floor Stairs & Lift Access',
    "DIV01 (4F Stairs vs Lift) & DSA (2F Stairs Only)",
    'Stairs=487m (GF→4F), Lift=467m, DSA hasLift=false',
    () => {
      const g = buildStandardGraph();
      const dAccess = getVerticalAccessInfo('dblock', g.vertices.get('dblock'));
      const dsaAccess = getVerticalAccessInfo('dsa', g.vertices.get('dsa'));
      const toRoom = parseRoomCode('DIV01');
      const byStairs = routeWithRooms(g, 'entrance', 'dblock', null, toRoom, 'dijkstra', 'stairs');
      const byLift = routeWithRooms(g, 'entrance', 'dblock', null, toRoom, 'dijkstra', 'lift');
      const hasProg = (byStairs?.indoorEnd || []).some((s) => s.includes('GF → 1F → 2F → 3F → 4F'));
      const actual = `Stairs=${byStairs?.totalDistance}m, Lift=${byLift?.totalDistance}m, dsaLift=${dsaAccess.hasLift}`;
      return {
        actual,
        passed:
          dAccess.hasStairs &&
          dAccess.hasLift &&
          dsaAccess.hasStairs &&
          !dsaAccess.hasLift &&
          byStairs?.totalDistance === 487 &&
          byLift?.totalDistance === 467 &&
          hasProg
      };
    }
  );

  // TC-09: Real B.Tech 3rd Year Timetable Rooms (PT03, NT02, LGL01a, LFL01, DSL03a) & Break Rush Rerouting
  record(
    'TC-09',
    'B.Tech 3rd Yr Rooms & Break Rush',
    "Parse PT03/NT02/LGL01a/LFL01/DSL03a & Break Rush detour (kblock→npqru)",
    'PT03=P 3F, DSL03a=D 2F, Break detour via media (105m)',
    () => {
      const pt03 = parseRoomCode('PT03');
      const nt02 = parseRoomCode('NT02');
      const lgl01a = parseRoomCode('LGL01a');
      const lfl01 = parseRoomCode('LFL01');
      const dsl03a = parseRoomCode('DSL03a');

      const g = buildStandardGraph();
      const normal = g.dijkstra('kblock', 'npqru');
      BTECH_TIMETABLE_RUSH.break.edges.forEach(([u, v, lvl]) => g.setEdgeCrowd(u, v, lvl));
      const breakRoute = routeWithRooms(g, 'kblock', 'npqru', null, pt03, 'dijkstra', 'stairs', 'break');
      const avoidedFoodHub = !(breakRoute?.outdoor?.path || []).includes('foodhub');
      const actual = `PT03=${pt03?.blockCode}(${pt03?.floorNum}F), kblock→npqru: ${normal?.totalDistance}m→break ${breakRoute?.outdoor?.totalDistance}m`;
      return {
        actual,
        passed:
          pt03?.vertexId === 'npqru' && pt03?.floorNum === 3 &&
          nt02?.vertexId === 'npqru' && nt02?.floorNum === 3 &&
          lgl01a?.vertexId === 'lblock' && lgl01a?.floorNum === 0 && lgl01a?.isLab &&
          lfl01?.vertexId === 'lblock' && lfl01?.floorNum === 1 && lfl01?.isLab &&
          dsl03a?.vertexId === 'dblock' && dsl03a?.floorNum === 2 && dsl03a?.isLab &&
          normal?.totalDistance === 90 &&
          avoidedFoodHub &&
          breakRoute?.outdoor?.totalDistance === 105
      };
    }
  );

  // TC-10: Walkable Main Lawn cross-campus shortcut & crowd bypass
  record(
    'TC-10',
    'Main Lawn Footpath Crossing',
    "Entrance -> Auditorium & Fountain with Entrance<->Fountain crowded",
    'Entrance→Main Lawn→Audi = 395m; bypasses congested gate road across Main Lawn (300m)',
    () => {
      const g = buildStandardGraph();
      const toAudi = g.dijkstra('entrance', 'auditorium');
      g.setEdgeCrowd('entrance', 'fountain', 2);
      const toFountainCrowded = g.dijkstra('entrance', 'fountain');
      const usedLawn = (toAudi?.path || []).includes('mainlawn') && (toFountainCrowded?.path || []).includes('mainlawn');
      const actual = `Audi=${toAudi?.totalDistance}m (${(toAudi?.path || []).join('→')}), FountainDetour=${toFountainCrowded?.totalDistance}m`;
      return {
        actual,
        passed: usedLawn && toAudi?.totalDistance === 395 && toFountainCrowded?.totalDistance === 300
      };
    }
  );

  // TC-11: Official Website Labs & Facility Search (MakerSpace S-4F, GPU D-3F, Mechatronics E-1F, Law Library E-2F, Moot Court, Podcast Studio, DT04)
  record(
    'TC-11',
    'Official Labs & Facilities',
    'Parse MakerSpace, GPU Lab, Mechatronics, Machine Shop, Physics Lab, Law Library, Moot Court, Podcast Studio, DT04',
    'MakerSpace=S 4F, LawLib=E 2F, Moot=Law, Podcast=Media, DT04=UB 3F',
    () => {
      const ms = parseRoomCode('MakerSpace');
      const gpu = parseRoomCode('GPU Lab');
      const mech = parseRoomCode('Mechatronics');
      const shop = parseRoomCode('Machine Shop');
      const phy = parseRoomCode('Physics Lab');
      const lawLib = parseRoomCode('Law Library');
      const moot = parseRoomCode('Moot Court');
      const podcast = parseRoomCode('Podcast Studio');
      const dt = parseRoomCode('DT04');
      const actual = `MS=${ms?.blockCode}(${ms?.floorNum}F), LL=${lawLib?.blockCode}(${lawLib?.floorNum}F), Moot=${moot?.vertexId}, DT04=${dt?.blockCode}(${dt?.floorNum}F)`;
      return {
        actual,
        passed:
          ms?.vertexId === 'sblock' && ms?.floorNum === 4 &&
          gpu?.vertexId === 'dblock' && gpu?.floorNum === 3 &&
          mech?.vertexId === 'eblock' && mech?.floorNum === 1 &&
          shop?.vertexId === 'eblock' && shop?.floorNum === 0 &&
          phy?.vertexId === 'npqru' && phy?.floorNum === 0 &&
          lawLib?.vertexId === 'eblock' && lawLib?.floorNum === 2 &&
          moot?.vertexId === 'law' && moot?.floorNum === 0 &&
          podcast?.vertexId === 'media' && podcast?.floorNum === 0 &&
          dt?.vertexId === 'design' && dt?.floorNum === 3
      };
    }
  );

  // TC-12: Official Website Knowledge Retrieval (Library hours, Wheelchairs, All Website Info)
  record(
    'TC-12',
    'Campus Knowledge Base FAQ',
    'Query library timings, wheelchairs, and full website summary',
    'Library=8:30 AM–6:30 PM, Wheelchairs=2/block, All=9 topics',
    () => {
      const lib = matchKnowledgeTopics('what are library timings');
      const wheel = matchKnowledgeTopics('are wheelchairs available');
      const all = matchKnowledgeTopics('everything about website');
      const libOk = lib.some((t) => t.id === 'library' && t.html.includes('8:30 AM – 6:30 PM'));
      const wheelOk = wheel.some((t) => t.id === 'medical_accessibility' && t.html.includes('2 wheelchairs stationed in EVERY block'));
      const actual = `lib=${libOk}, wheel=${wheelOk}, allTopics=${all.length}`;
      return {
        actual,
        passed: libOk && wheelOk && all.length === 9
      };
    }
  );

  // TC-13: Live UTC -> IST Schedule, Library Open/Closed & Automatic Break/Lunch Rush Calculation
  record(
    'TC-13',
    'Live UTC → IST Time & Status',
    'Test Tue 10:45 AM IST (Break), Tue 12:30 PM IST (Lunch), Sun 2:00 PM IST',
    'Tue 10:45=Open/break, Tue 12:30=Open/lunch, Sun=Closed/normal',
    () => {
      // 2026-12-08 is a Tuesday. IST = UTC + 5h30m.
      const tueBreak = getIstTimeInfo(Date.UTC(2026, 11, 8, 5, 15, 0));   // 10:45 AM IST
      const tueLunch = getIstTimeInfo(Date.UTC(2026, 11, 8, 7, 0, 0));    // 12:30 PM IST
      const sunAft = getIstTimeInfo(Date.UTC(2026, 11, 13, 8, 30, 0));    // Sun 2:00 PM IST
      const actual = `10:45=${tueBreak.libraryOpen}/${tueBreak.campusRushMode}, 12:30=${tueLunch.libraryOpen}/${tueLunch.campusRushMode}, Sun=${sunAft.libraryOpen}/${sunAft.campusRushMode}`;
      return {
        actual,
        passed:
          tueBreak.libraryOpen === true && tueBreak.campusRushMode === 'break' &&
          tueLunch.libraryOpen === true && tueLunch.campusRushMode === 'lunch' &&
          sunAft.libraryOpen === false && sunAft.campusRushMode === 'normal'
      };
    }
  );

  // TC-14: 360° Real-Photo Guided Route Mapping for Dijkstra & BFS Paths (all 37 nodes covered)
  record(
    'TC-14',
    '360° Tour Dijkstra & BFS Scene Map',
    'Verify all 37 nodes resolve to official 360° scenes + MakerSpace override',
    '37/37 mapped, Entrance=Main Entrance, MakerSpace=Makers Space',
    () => {
      const missing = BASE_NODES.filter((n) => !getTour360SceneMeta(n.id)?.pid?.startsWith('panorama_')).map((n) => n.id);
      const msMeta = getTour360SceneMeta('sblock', parseRoomCode('MakerSpace'));
      const url = buildTour360Url(msMeta.label);
      const actual = `mapped=${BASE_NODES.length - missing.length}/${BASE_NODES.length}, MS=${msMeta.label} (${msMeta.pid.slice(0, 17)})`;
      return {
        actual,
        passed:
          missing.length === 0 &&
          getTour360Scene('entrance') === 'Main Entrance' &&
          msMeta.label === 'Makers Space' &&
          msMeta.pid.startsWith('panorama_') &&
          url.includes('skip-loading') &&
          url.includes('media-name=Makers%20Space')
      };
    }
  );

  return results;
}
