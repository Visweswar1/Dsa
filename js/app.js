import { BASE_NODES, BASE_EDGES, MAP_SCALE_METERS_PER_PX, haversineMeters } from './campus-data.js';
import { getIstTimeInfo, getTour360Scene, getTour360SceneMeta, buildTour360Url } from './campus-knowledge.js';
import {
  CampusGraph,
  ALGORITHM_SOURCE_SNIPPET,
  PROBLEM_SOLVING_APPROACH,
  COMPLEXITY_ROWS,
  VIVA_QA
} from './campus-graph.js';
import { runCampusUnitTests } from './unit-tests.js';
import { parseRoomCode, parseRoomPairQuery, routeWithRooms, calcFloorMeters, BTECH_TIMETABLE_RUSH } from './room-router.js';
import { Campus3DViewer } from './campus-3d.js';
import { CampusChatbot } from './campus-chatbot.js';
import { CampusGpsTracker } from './gps-tracker.js';
import { getBlockFloorDirectory, getVerticalAccessInfo } from './block-floors.js';
import {
  OSM_BUILDINGS,
  OSM_ROADS,
  OSM_ZONES,
  OSM_POIS
} from './osm-overlay-data.js';

let graph = new CampusGraph();
function initDefaultGraph() {
  graph = new CampusGraph();
  BASE_NODES.forEach((n) => graph.addLocation(n));
  BASE_EDGES.forEach(([u, v, w, src]) => graph.connectLocations(u, v, w, src));
}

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

// DOM Refs
const svg = document.getElementById('campus-svg');
const mapWorld = document.getElementById('map-world');
const viewport = document.getElementById('viewport');
const panZoomLayer = document.getElementById('pan-zoom-layer');
const zoomReadout = document.getElementById('zoom-readout');

const layerOsmOverlay = document.getElementById('layer-osm-overlay');

const layerEdges = document.getElementById('layer-graph-edges');
const layerWeights = document.getElementById('layer-graph-weights');
const layerNodes = document.getElementById('layer-graph-nodes');
const layerBlockBadges = document.getElementById('layer-block-badges');
const layerCustomNodes = document.getElementById('layer-custom-nodes');
const layerCustomLabels = document.getElementById('layer-custom-labels');
const layerActiveRoute = document.getElementById('layer-active-route');
const layerGpsMarker = document.getElementById('layer-gps-marker');

const selectStart = document.getElementById('select-start');
const selectEnd = document.getElementById('select-end');
const filterStart = document.getElementById('filter-start');
const filterEnd = document.getElementById('filter-end');
const roomBadgeStart = document.getElementById('room-badge-start');
const roomBadgeEnd = document.getElementById('room-badge-end');
const edgeFrom = document.getElementById('edge-from');
const edgeTo = document.getElementById('edge-to');
const distA = document.getElementById('dist-a');
const distB = document.getElementById('dist-b');

const globalSearch = document.getElementById('global-search');
const globalResults = document.getElementById('global-search-results');

let activeFromRoom = null;
let activeToRoom = null;
let currentJourney = null;
let currentGpsState = null;
let verticalMode = 'stairs';
let is3DMode = false;
let is360Mode = false;
let tour360LoadedOnce = false;
let tour360Steps = [];
let tour360ActiveIdx = 0;
let tour360AutoTimer = null;
let lastLoaded360Scene = '';
let flashAnimFrame = null;
let orientationMode = 'signboard';
let pickMode = false;
let scale = 1;
let translateX = 0;
let translateY = 0;
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;

function displayLabel(node) {
  if (!node) return '';
  const sameName = node.name.toLowerCase().includes(node.block.toLowerCase());
  return sameName ? node.name : `${node.name} (${node.block})`;
}

function matchesNode(node, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    node.name.toLowerCase().includes(q) ||
    node.block.toLowerCase().includes(q) ||
    (node.note || '').toLowerCase().includes(q)
  );
}

function populateSelect(sel, query, fallbackId, emptyLabel = '') {
  const current = sel.value || fallbackId;
  const qTrim = String(query || '').trim();
  const nodes = Array.from(graph.vertices.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((n) => matchesNode(n, qTrim));

  sel.innerHTML = '';
  if (emptyLabel && !qTrim) {
    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = emptyLabel;
    sel.appendChild(emptyOpt);
  }

  nodes.forEach((n) => {
    const opt = document.createElement('option');
    opt.value = n.id;
    opt.textContent = displayLabel(n);
    sel.appendChild(opt);
  });

  if (nodes.some((n) => n.id === current)) {
    sel.value = current;
  } else if (emptyLabel && !qTrim && !current) {
    sel.value = '';
  } else if (nodes.length > 0 && qTrim) {
    sel.value = nodes[0].id;
  } else if (emptyLabel) {
    sel.value = '';
  } else if (nodes.length > 0) {
    sel.value = nodes[0].id;
  }
}

const tour360StartSel = document.getElementById('tour360-start');
const tour360EndSel = document.getElementById('tour360-end');

function refreshAllSelectors() {
  populateSelect(selectStart, activeFromRoom ? '' : filterStart.value, '', '-- Select starting location --');
  populateSelect(selectEnd, activeToRoom ? '' : filterEnd.value, '', '-- Select where you want to go --');
  if (tour360StartSel) {
    populateSelect(tour360StartSel, '', selectStart.value, 'Start: Gate 1');
    tour360StartSel.value = selectStart.value;
  }
  if (tour360EndSel) {
    populateSelect(tour360EndSel, '', selectEnd.value, 'Dest: D Block');
    tour360EndSel.value = selectEnd.value;
  }
  populateSelect(edgeFrom, '', 'admission');
  populateSelect(edgeTo, '', 'dblock');
  populateSelect(distA, '', 'entrance');
  populateSelect(distB, '', 'management');
}

function syncRoomInput(which, rawText) {
  const parsed = parseRoomCode(rawText);
  const badge = which === 'start' ? roomBadgeStart : roomBadgeEnd;
  const sel = which === 'start' ? selectStart : selectEnd;

  if (parsed && graph.vertices.has(parsed.vertexId)) {
    if (which === 'start') activeFromRoom = parsed;
    else activeToRoom = parsed;

    badge.textContent = `Room ${parsed.formattedCode} → ${parsed.blockCode} · ${parsed.floorLabel} · ${parsed.roomNumber}`;
    badge.classList.remove('hidden');
    populateSelect(sel, '', parsed.vertexId);
    sel.value = parsed.vertexId;
  } else {
    if (which === 'start') activeFromRoom = null;
    else activeToRoom = null;

    badge.classList.add('hidden');
    const emptyLabel = which === 'start' ? '-- Select starting location --' : '-- Select where you want to go --';
    populateSelect(sel, rawText, '', emptyLabel);
  }
}

function setRoomEndpoint(which, roomObj) {
  const input = which === 'start' ? filterStart : filterEnd;
  const badge = which === 'start' ? roomBadgeStart : roomBadgeEnd;
  const sel = which === 'start' ? selectStart : selectEnd;

  input.value = roomObj.formattedCode;
  if (which === 'start') activeFromRoom = roomObj;
  else activeToRoom = roomObj;

  badge.textContent = `Room ${roomObj.formattedCode} → ${roomObj.blockCode} · ${roomObj.floorLabel} · ${roomObj.roomNumber}`;
  badge.classList.remove('hidden');
  const emptyLabel = which === 'start' ? '-- Select starting location --' : '-- Select where you want to go --';
  populateSelect(sel, '', roomObj.vertexId, emptyLabel);
  sel.value = roomObj.vertexId;
}

function clearRoomEndpoint(which, vertexId) {
  const input = which === 'start' ? filterStart : filterEnd;
  const badge = which === 'start' ? roomBadgeStart : roomBadgeEnd;
  const sel = which === 'start' ? selectStart : selectEnd;

  input.value = '';
  if (which === 'start') activeFromRoom = null;
  else activeToRoom = null;
  badge.classList.add('hidden');
  const emptyLabel = which === 'start' ? '-- Select starting location --' : '-- Select where you want to go --';
  populateSelect(sel, '', vertexId || '', emptyLabel);
  sel.value = vertexId || '';
}

function applyOrientation(mode) {
  orientationMode = mode;
  const isNorth = mode === 'north';
  if (isNorth) {
    mapWorld.setAttribute('transform', 'translate(450, 600) scale(0.76) rotate(-158) translate(-450, -600)');
    document.getElementById('compass-needle').setAttribute('transform', 'rotate(0)');
    document.getElementById('svg-subtitle').textContent = 'CAMPUS BLUEPRINT · TRUE NORTH-UP (GOOGLE MAPS ALIGNED)';
    document.getElementById('tb-orient').textContent = 'ORIENTATION: TRUE NORTH-UP (0°)';
    if (is3DMode && campus3D) campus3D.setPreset('north');
  } else {
    mapWorld.removeAttribute('transform');
    document.getElementById('compass-needle').setAttribute('transform', 'rotate(158)');
    document.getElementById('svg-subtitle').textContent = 'CAMPUS BLUEPRINT · SIGNBOARD ORIENTATION (158° SSW-UP)';
    document.getElementById('tb-orient').textContent = 'ORIENTATION: SIGNBOARD (N=158°)';
    if (is3DMode && campus3D) campus3D.setPreset('aerial');
  }

  const rotAngle = isNorth ? 158 : 0;
  document.querySelectorAll('.rot-label, .rot-group').forEach((el) => {
    const x = el.dataset.x;
    const y = el.dataset.y;
    el.setAttribute('transform', rotAngle ? `rotate(${rotAngle} ${x} ${y})` : '');
  });
  document.getElementById('lbl-auditorium').setAttribute('transform', isNorth ? 'rotate(158 208 504)' : '');

  document.querySelectorAll('.orient-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.orient === mode);
  });

  renderGraphOverlays();
  runSelectedRoute();
}

function renderOsmOverlay(rotAngle) {
  if (!layerOsmOverlay) return;
  const toggleOsm = document.getElementById('toggle-osm');
  layerOsmOverlay.innerHTML = '';
  if (!toggleOsm || !toggleOsm.checked) return;

  OSM_ZONES.forEach((z) => {
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', z.pts.map(([x, y]) => `${x},${y}`).join(' '));
    poly.setAttribute('fill', 'rgba(52, 211, 153, 0.14)');
    poly.setAttribute('stroke', '#10b981');
    poly.setAttribute('stroke-width', '1.2');
    poly.setAttribute('stroke-dasharray', '3 2');
    layerOsmOverlay.appendChild(poly);
  });

  OSM_ROADS.forEach((r) => {
    const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    pl.setAttribute('points', r.pts.map(([x, y]) => `${x},${y}`).join(' '));
    pl.setAttribute('fill', 'none');
    pl.setAttribute('stroke', r.kind === 'footway' ? '#f59e0b' : '#fb923c');
    pl.setAttribute('stroke-width', r.kind === 'primary' ? '3' : '1.5');
    pl.setAttribute('stroke-dasharray', r.kind === 'footway' ? '2 2' : '5 3');
    pl.setAttribute('opacity', '0.78');
    layerOsmOverlay.appendChild(pl);
  });

  OSM_BUILDINGS.forEach((b) => {
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    poly.setAttribute('points', b.pts.map(([x, y]) => `${x},${y}`).join(' '));
    poly.setAttribute('fill', 'rgba(251, 191, 36, 0.18)');
    poly.setAttribute('stroke', '#f59e0b');
    poly.setAttribute('stroke-width', '1.8');
    layerOsmOverlay.appendChild(poly);

    if (b.name && b.name !== 'OSM Building') {
      const cx = b.pts.reduce((s, p) => s + p[0], 0) / b.pts.length;
      const cy = b.pts.reduce((s, p) => s + p[1], 0) / b.pts.length;
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', cx);
      t.setAttribute('y', cy - 6);
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('font-size', '7.5');
      t.setAttribute('font-weight', '700');
      t.setAttribute('fill', '#fbbf24');
      if (rotAngle) t.setAttribute('transform', `rotate(${rotAngle} ${cx} ${cy - 6})`);
      t.textContent = `OSM: ${b.name}`;
      layerOsmOverlay.appendChild(t);
    }
  });

  OSM_POIS.forEach((p, i) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', p.x);
    c.setAttribute('cy', p.y);
    c.setAttribute('r', '3.5');
    c.setAttribute('fill', '#fbbf24');
    c.setAttribute('stroke', '#0f172a');
    c.setAttribute('stroke-width', '1');
    layerOsmOverlay.appendChild(c);

    if (p.label && p.label !== 'Gate') {
      const ty = p.y - 6 - (i % 4) * 8;
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', p.x + 6);
      t.setAttribute('y', ty);
      t.setAttribute('font-size', '6.8');
      t.setAttribute('font-weight', '700');
      t.setAttribute('fill', '#fde047');
      if (rotAngle) t.setAttribute('transform', `rotate(${rotAngle} ${p.x + 6} ${ty})`);
      t.textContent = p.label;
      layerOsmOverlay.appendChild(t);
    }
  });
}

let crowdMode = false;
let selectedCrowdLevel = 2;
let rushMode = 'normal';

const btnCrowdMode = document.getElementById('btn-crowd-mode');
const btnBreakRush = document.getElementById('btn-break-rush');
const crowdBanner = document.getElementById('crowd-banner');
const crowdCountBadge = document.getElementById('crowd-count-badge');

function syncCrowdBannerUI() {
  const crowded = graph.getCrowdedEdges();
  if (crowdCountBadge) {
    crowdCountBadge.textContent = `${crowded.length} crowded ${crowded.length === 1 ? 'path' : 'paths'}`;
  }
  if (btnCrowdMode) {
    btnCrowdMode.classList.toggle('active', crowdMode);
    if (crowdMode) {
      btnCrowdMode.textContent = crowded.length ? `👥 Crowd: On (${crowded.length})` : '👥 Crowd: On';
    } else {
      btnCrowdMode.textContent = crowded.length ? `👥 Crowd (${crowded.length})` : '👥 Add Crowd';
    }
  }
  if (btnBreakRush) {
    btnBreakRush.classList.toggle('active', rushMode !== 'normal');
    btnBreakRush.textContent =
      rushMode === 'break' ? '☕ Break Rush: On' :
      rushMode === 'lunch' ? '🍽 Lunch Rush: On' :
      '🕒 Break Rush';
  }
  const btnCrowdBreak = document.getElementById('btn-crowd-break');
  const btnCrowdLunch = document.getElementById('btn-crowd-lunch');
  if (btnCrowdBreak) btnCrowdBreak.classList.toggle('active', rushMode === 'break');
  if (btnCrowdLunch) btnCrowdLunch.classList.toggle('active', rushMode === 'lunch');

  if (crowdBanner) {
    crowdBanner.classList.toggle('hidden', !crowdMode && crowded.length === 0);
  }
}

function applyBtechRushPreset(mode) {
  rushMode = mode === 'break' || mode === 'lunch' ? mode : 'normal';
  graph.clearAllCrowds();
  if (rushMode !== 'normal') {
    const preset = BTECH_TIMETABLE_RUSH[rushMode];
    if (preset) {
      preset.edges.forEach(([u, v, lvl]) => graph.setEdgeCrowd(u, v, lvl));
    }
  }
  syncCrowdBannerUI();
  renderGraphOverlays();
  runSelectedRoute();
}

function toggleEdgeCrowd(u, v, explicitLevel = null) {
  const cur = graph.getEdgeCrowd(u, v);
  const next = explicitLevel !== null ? explicitLevel : (cur === selectedCrowdLevel ? 0 : selectedCrowdLevel);
  graph.setEdgeCrowd(u, v, next);
  syncCrowdBannerUI();
  renderGraphOverlays();
  runSelectedRoute();
}

function renderGraphOverlays() {
  const showGraph = document.getElementById('toggle-graph').checked;
  const showWeights = document.getElementById('toggle-weights').checked;
  const showBlocks = document.getElementById('toggle-blocks').checked;
  const showMissing = document.getElementById('toggle-missing').checked;
  const rotAngle = orientationMode === 'north' ? 158 : 0;

  renderOsmOverlay(rotAngle);

  document.getElementById('layer-missing-blocks').style.display = showMissing ? '' : 'none';
  document.getElementById('layer-missing-labels').style.display =
    showMissing && document.getElementById('toggle-labels').checked ? '' : 'none';

  layerEdges.innerHTML = '';
  layerWeights.innerHTML = '';
  layerNodes.innerHTML = '';
  layerBlockBadges.innerHTML = '';
  layerCustomNodes.innerHTML = '';
  layerCustomLabels.innerHTML = '';

  const edges = graph.getEdges();
  document.getElementById('hdr-stats').textContent = `${graph.vertices.size} Locations · ${edges.length} Paths`;

  const showEdgesForCrowd = crowdMode || graph.getCrowdedEdges().length > 0;
  if (showGraph || showWeights || showEdgesForCrowd) {
    edges.forEach(({ u, v, weight }) => {
      const a = graph.vertices.get(u);
      const b = graph.vertices.get(v);
      if (!a || !b) return;
      if (!showMissing && (a.missing || b.missing)) return;
      const crowdLvl = graph.getEdgeCrowd(u, v);

      if (showGraph || crowdMode) {
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', a.x);
        line.setAttribute('y1', a.y);
        line.setAttribute('x2', b.x);
        line.setAttribute('y2', b.y);
        line.setAttribute('stroke', a.missing || b.missing ? 'var(--map-bldg-missing-stroke)' : 'var(--map-edge)');
        line.setAttribute('stroke-width', crowdMode ? '2' : '1.4');
        line.setAttribute('stroke-dasharray', '4 3');
        line.setAttribute('opacity', a.missing || b.missing ? '0.55' : '0.78');
        layerEdges.appendChild(line);
      }

      if (crowdLvl > 0) {
        const cLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        cLine.setAttribute('x1', a.x);
        cLine.setAttribute('y1', a.y);
        cLine.setAttribute('x2', b.x);
        cLine.setAttribute('y2', b.y);
        cLine.setAttribute('stroke', crowdLvl >= 2 ? '#fb7185' : '#fbbf24');
        cLine.setAttribute('stroke-width', crowdLvl >= 2 ? '5' : '3.8');
        cLine.setAttribute('stroke-dasharray', '6 4');
        cLine.setAttribute('stroke-linecap', 'round');
        cLine.setAttribute('opacity', '0.9');
        layerEdges.appendChild(cLine);
      }

      if (crowdMode) {
        const hitLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        hitLine.setAttribute('x1', a.x);
        hitLine.setAttribute('y1', a.y);
        hitLine.setAttribute('x2', b.x);
        hitLine.setAttribute('y2', b.y);
        hitLine.setAttribute('stroke', 'transparent');
        hitLine.setAttribute('stroke-width', '14');
        hitLine.style.cursor = 'pointer';
        hitLine.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleEdgeCrowd(u, v);
        });
        layerEdges.appendChild(hitLine);
      }

      if (showWeights || crowdLvl > 0) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        if (rotAngle) g.setAttribute('transform', `rotate(${rotAngle} ${mx} ${my})`);
        if (crowdMode) {
          g.style.cursor = 'pointer';
          g.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleEdgeCrowd(u, v);
          });
        }

        const labelStr = crowdLvl >= 2 ? '⛔ +240m' : crowdLvl === 1 ? '👥 +90m' : `${weight}m`;
        const wBox = crowdLvl > 0 ? 44 : 26;
        const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bg.setAttribute('x', mx - wBox / 2);
        bg.setAttribute('y', my - 6.5);
        bg.setAttribute('width', String(wBox));
        bg.setAttribute('height', '12');
        bg.setAttribute('rx', '3');
        bg.setAttribute('fill', crowdLvl >= 2 ? 'rgba(136, 19, 55, 0.94)' : 'var(--map-bg)');
        bg.setAttribute('stroke', crowdLvl >= 2 ? '#fb7185' : crowdLvl === 1 ? '#fbbf24' : 'none');
        bg.setAttribute('stroke-width', crowdLvl > 0 ? '0.9' : '0');
        bg.setAttribute('opacity', '0.94');
        g.appendChild(bg);

        const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        txt.setAttribute('x', mx);
        txt.setAttribute('y', my + 2.5);
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('font-size', '7.2');
        txt.setAttribute('font-family', 'monospace');
        txt.setAttribute('font-weight', '700');
        txt.setAttribute('fill', crowdLvl >= 2 ? '#fecdd3' : crowdLvl === 1 ? '#fde68a' : 'var(--map-route)');
        txt.textContent = labelStr;
        g.appendChild(txt);
        layerWeights.appendChild(g);
      }
    });
  }

  for (const node of graph.vertices.values()) {
    if (node.missing && !showMissing) continue;

    if (node.custom) {
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', node.x - 16);
      rect.setAttribute('y', node.y - 12);
      rect.setAttribute('width', '32');
      rect.setAttribute('height', '24');
      rect.setAttribute('rx', '3');
      rect.setAttribute('fill', 'var(--map-bldg)');
      rect.setAttribute('stroke', 'var(--map-route)');
      rect.setAttribute('stroke-width', '1.8');
      rect.classList.add('bldg-interactive');
      rect.addEventListener('click', (e) => handleBuildingClick(node.id, e));
      layerCustomNodes.appendChild(rect);

      const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      lbl.setAttribute('x', node.x);
      lbl.setAttribute('y', node.y - 17);
      if (rotAngle) lbl.setAttribute('transform', `rotate(${rotAngle} ${node.x} ${node.y - 17})`);
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('font-size', '10');
      lbl.setAttribute('font-weight', '700');
      lbl.setAttribute('fill', 'var(--map-route)');
      lbl.textContent = node.name;
      layerCustomLabels.appendChild(lbl);
    }

    if (showBlocks && (BLOCK_TAG_IDS.has(node.id) || node.custom || node.blockEdited)) {
      const tagText = node.blockEdited || node.custom
        ? node.block.toUpperCase()
        : (BLOCK_TAG_LABELS[node.id] || node.block.toUpperCase());
      const bx = node.bx ?? node.x;
      const by = node.by ?? node.y + 18;
      const bgGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      if (rotAngle) bgGroup.setAttribute('transform', `rotate(${rotAngle} ${bx} ${by})`);

      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', bx);
      txt.setAttribute('y', by);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-family', 'monospace');
      txt.setAttribute('font-size', '7.6');
      txt.setAttribute('font-weight', '700');
      txt.setAttribute('letter-spacing', '0.6');
      txt.setAttribute('fill', node.missing ? 'var(--map-missing-text)' : 'var(--map-badge-text)');
      txt.setAttribute('opacity', '0.88');
      txt.setAttribute('pointer-events', 'none');
      txt.textContent = `[${tagText}]`;
      bgGroup.appendChild(txt);
      layerBlockBadges.appendChild(bgGroup);
    }

    if (showGraph) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('cx', node.x);
      dot.setAttribute('cy', node.y);
      dot.setAttribute('r', '3.5');
      dot.setAttribute('fill', 'var(--map-bg)');
      dot.setAttribute('stroke', node.missing ? 'var(--map-bldg-missing-stroke)' : 'var(--map-edge)');
      dot.setAttribute('stroke-width', '1.6');
      dot.style.cursor = 'pointer';
      dot.addEventListener('click', (e) => handleBuildingClick(node.id, e));
      layerNodes.appendChild(dot);
    }
  }

  renderEdgeTable(document.getElementById('edge-search').value);
  renderDistanceCompare();
}

function renderEndpointsInfo() {
  const s = graph.vertices.get(selectStart.value);
  const e = graph.vertices.get(selectEnd.value);
  const box = document.getElementById('endpoints-block-info');
  if (!s || !e) {
    box.innerHTML = '';
    return;
  }
  const fromStr = activeFromRoom
    ? `${activeFromRoom.formattedCode} (${activeFromRoom.blockCode} · ${activeFromRoom.floorLabel})`
    : displayLabel(s);
  const toStr = activeToRoom
    ? `${activeToRoom.formattedCode} (${activeToRoom.blockCode} · ${activeToRoom.floorLabel})`
    : displayLabel(e);

  box.innerHTML = `
    <div><strong style="color: var(--emerald);">FROM:</strong> ${fromStr}</div>
    <div><strong style="color: var(--rose);">TO:</strong> ${toStr}</div>
  `;
}

function renderActiveRoute(journey, algo) {
  if (flashAnimFrame) {
    cancelAnimationFrame(flashAnimFrame);
    flashAnimFrame = null;
  }
  layerActiveRoute.innerHTML = '';
  renderEndpointsInfo();
  const rotAngle = orientationMode === 'north' ? 158 : 0;

  const stepsEl = document.getElementById('route-steps');
  const totalsEl = document.getElementById('route-totals');
  const badgeEl = document.getElementById('route-algo-badge');
  const compareEl = document.getElementById('route-compare');
  const distSentenceEl = document.getElementById('overall-distance-sentence');
  const distValueEl = document.getElementById('overall-distance-value');
  const distTimeEl = document.getElementById('overall-distance-time');
  const distBreakdownEl = document.getElementById('overall-distance-breakdown');

  const startNode = graph.vertices.get(selectStart.value);
  const endNode = graph.vertices.get(selectEnd.value);
  const fromLabel = activeFromRoom
    ? `${activeFromRoom.formattedCode} (${activeFromRoom.blockCode}, ${activeFromRoom.floorLabel})`
    : displayLabel(startNode);
  const toLabel = activeToRoom
    ? `${activeToRoom.formattedCode} (${activeToRoom.blockCode}, ${activeToRoom.floorLabel})`
    : displayLabel(endNode);

  const accessModeTag = (activeToRoom?.floorNum || activeFromRoom?.floorNum)
    ? (verticalMode === 'lift' ? ' · 🛗 Lift' : ' · 🪜 Stairs')
    : '';
  badgeEl.textContent = (algo === 'bfs' ? 'BFS (Fewest Hops)' : 'Dijkstra (Shortest Distance)') + accessModeTag;

  if (!startNode || !endNode) {
    totalsEl.textContent = 'Select start & destination';
    compareEl.classList.add('hidden');
    if (!startNode && !endNode) {
      distSentenceEl.innerHTML = 'Choose <strong>where you are starting from</strong> and <strong>where you want to go</strong> above.';
    } else if (!startNode) {
      distSentenceEl.innerHTML = `Destination: <strong>${toLabel}</strong> — now choose <strong>where you are starting from</strong>.`;
    } else {
      distSentenceEl.innerHTML = `Starting from <strong>${fromLabel}</strong> — now choose <strong>where you want to go</strong>.`;
    }
    const singleFloorM = !startNode && activeToRoom
      ? calcFloorMeters(activeToRoom.floorNum, verticalMode, activeToRoom.hasLift)
      : 0;
    const singleViaLabel = verticalMode === 'lift' && activeToRoom?.hasLift ? 'Lift' : 'Stairs';
    distValueEl.textContent = !startNode && activeToRoom ? `+${singleFloorM} m` : '— m';
    distTimeEl.textContent = 'Waiting for route';
    distBreakdownEl.innerHTML = !startNode && activeToRoom
      ? `<span>Floor access via <strong>${singleViaLabel}</strong>: <strong>+${singleFloorM} m</strong> (${activeToRoom.floorLabel}) · Select a <strong>Starting Location</strong> above to calculate total route.</span>`
      : '<span>Pick both locations (or type a room code like <strong>MT03</strong>) to calculate the shortest path.</span>';
    stepsEl.innerHTML = '<li class="step-item" style="color: var(--muted);">Enter your starting location and destination above to show the shortest walking route on the map.</li>';
    const fsHudEmpty = document.getElementById('fullscreen-route-hud');
    if (fsHudEmpty) fsHudEmpty.textContent = 'Select starting location & destination';
    const stripRouteEmpty = document.getElementById('strip-active-route');
    if (stripRouteEmpty) stripRouteEmpty.textContent = 'Select starting location & destination';
    renderAlgoTrace(null, algo);
    return;
  }

  if (!journey || !journey.outdoor) {
    totalsEl.textContent = 'No path';
    compareEl.classList.add('hidden');
    distSentenceEl.innerHTML = `Going from <strong>${fromLabel}</strong> to <strong>${toLabel}</strong>: no connecting path found.`;
    distValueEl.textContent = '—';
    distTimeEl.textContent = 'Disconnected';
    distBreakdownEl.innerHTML = '<span>Connect these locations in the Add/Link tab to calculate distance.</span>';
    stepsEl.innerHTML = `<li style="color: var(--rose);">No connecting path found. Use "Add/Link" to connect these locations.</li>`;
    renderAlgoTrace(null, algo);
    return;
  }

  const result = journey.outdoor;
  const walkMins = Math.max(1, Math.round(journey.estimatedSeconds / 60));
  totalsEl.textContent = journey.sameBuilding
    ? `${journey.totalDistance} m (Indoor) · ~${walkMins} min`
    : `${journey.totalDistance} m · ${result.hops.length} hops · ~${walkMins} min`;

  distSentenceEl.innerHTML = `Going from <strong>${fromLabel}</strong> to <strong>${toLabel}</strong>, the overall distance is:`;
  distValueEl.textContent = `${journey.totalDistance} meters`;
  distTimeEl.textContent = `~${walkMins} min walk`;
  if (journey.sameBuilding) {
    distBreakdownEl.innerHTML = `
      <span>Indoor transition: <strong>${journey.indoorDistance} m</strong></span>
      <span>· Same building</span>
    `;
  } else {
    const crowdCount = graph.getCrowdedEdges().length;
    distBreakdownEl.innerHTML = `
      <span>Outdoor path: <strong>${result.totalDistance} m</strong> (${result.hops.length} hops)</span>
      ${journey.indoorDistance > 0 ? `<span>· Indoor stairs/lift: <strong>${journey.indoorDistance} m</strong></span>` : ''}
      ${journey.crowdDelaySeconds > 0 ? `<span style="color:var(--rose);">· Crowd slowdown on ${result.crowdedHops} path</span>` : (crowdCount > 0 ? `<span style="color:var(--emerald);">· Clear detour avoiding crowd</span>` : '')}
    `;
  }

  const otherAlgo = algo === 'bfs' ? 'dijkstra' : 'bfs';
  const otherRes = otherAlgo === 'bfs'
    ? graph.bfs(selectStart.value, selectEnd.value)
    : graph.dijkstra(selectStart.value, selectEnd.value);

  if (!journey.sameBuilding && otherRes && (otherRes.totalDistance !== result.totalDistance || otherRes.hops.length !== result.hops.length)) {
    compareEl.classList.remove('hidden');
    compareEl.textContent = `${otherAlgo.toUpperCase()} outdoor alternative: ${otherRes.totalDistance} m in ${otherRes.hops.length} hops`;
  } else {
    compareEl.classList.add('hidden');
  }

  // Draw outdoor route polyline if traversing between blocks
  const points = result.path.map((id) => {
    const n = graph.vertices.get(id);
    return `${n.x},${n.y}`;
  }).join(' ');

  if (result.path.length > 1) {
    const glow = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    glow.setAttribute('points', points);
    glow.setAttribute('fill', 'none');
    glow.setAttribute('stroke', 'var(--map-route-glow)');
    glow.setAttribute('stroke-width', '12');
    glow.setAttribute('stroke-linecap', 'round');
    glow.setAttribute('stroke-linejoin', 'round');
    layerActiveRoute.appendChild(glow);

    const mainLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    mainLine.setAttribute('points', points);
    mainLine.setAttribute('fill', 'none');
    mainLine.setAttribute('stroke', 'var(--map-route)');
    mainLine.setAttribute('stroke-width', '4.2');
    mainLine.setAttribute('stroke-linecap', 'round');
    mainLine.setAttribute('stroke-linejoin', 'round');
    mainLine.setAttribute('stroke-dasharray', '9 5');
    mainLine.classList.add('route-animated');
    layerActiveRoute.appendChild(mainLine);

    // Animated Flash runner + trailing speed sparks from Start -> End (60fps via getPointAtLength)
    const svgNS = 'http://www.w3.org/2000/svg';
    const pathD = result.path
      .map((id, i) => {
        const n = graph.vertices.get(id);
        return `${i === 0 ? 'M' : 'L'} ${n.x} ${n.y}`;
      })
      .join(' ');

    const motionPath = document.createElementNS(svgNS, 'path');
    motionPath.setAttribute('d', pathD);
    motionPath.setAttribute('fill', 'none');
    motionPath.setAttribute('stroke', 'none');
    layerActiveRoute.appendChild(motionPath);

    const flashSpecs = [
      { r: 16, fill: 'url(#flash-glow-grad)', lag: 0, opacity: 0.95 },
      { r: 5.2, fill: '#ffffff', lag: 0, opacity: 1, stroke: '#f59e0b' },
      { r: 4.0, fill: '#fde047', lag: 0.03, opacity: 0.75 },
      { r: 2.8, fill: '#fbbf24', lag: 0.06, opacity: 0.45 }
    ];
    const flashOrbs = flashSpecs.map((sp) => {
      const orb = document.createElementNS(svgNS, 'circle');
      orb.setAttribute('r', sp.r);
      orb.setAttribute('fill', sp.fill);
      orb.setAttribute('opacity', sp.opacity);
      if (sp.stroke) {
        orb.setAttribute('stroke', sp.stroke);
        orb.setAttribute('stroke-width', '1.6');
      }
      orb.setAttribute('pointer-events', 'none');
      layerActiveRoute.appendChild(orb);
      return { orb, lag: sp.lag };
    });

    const totalLen = motionPath.getTotalLength();
    const durationMs = Math.max(1800, Math.min(4600, result.path.length * 650));
    let startTs = null;

    const tickFlash = (ts) => {
      if (!motionPath.isConnected) return;
      if (!is3DMode && !is360Mode) {
        if (startTs === null) startTs = ts;
        const progress = ((ts - startTs) % durationMs) / durationMs;

        flashOrbs.forEach(({ orb, lag }) => {
          const p = Math.max(0, progress - lag);
          const pt = motionPath.getPointAtLength(p * totalLen);
          orb.setAttribute('cx', pt.x);
          orb.setAttribute('cy', pt.y);
        });
      }

      flashAnimFrame = requestAnimationFrame(tickFlash);
    };
    flashAnimFrame = requestAnimationFrame(tickFlash);

    result.hops.forEach((hop) => {
      const a = graph.vertices.get(hop.from);
      const b = graph.vertices.get(hop.to);
      if (!a || !b) return;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      if (rotAngle) g.setAttribute('transform', `rotate(${rotAngle} ${mx} ${my})`);

      const pill = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      pill.setAttribute('x', mx - 16);
      pill.setAttribute('y', my - 7.5);
      pill.setAttribute('width', '32');
      pill.setAttribute('height', '14');
      pill.setAttribute('rx', '4');
      pill.setAttribute('fill', 'var(--map-badge-bg)');
      pill.setAttribute('stroke', 'var(--map-route)');
      pill.setAttribute('stroke-width', '1');
      g.appendChild(pill);

      const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', mx);
      txt.setAttribute('y', my + 2.5);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-family', 'monospace');
      txt.setAttribute('font-size', '8.2');
      txt.setAttribute('font-weight', '700');
      txt.setAttribute('fill', 'var(--map-route)');
      txt.textContent = `${hop.weight}m`;
      g.appendChild(txt);
      layerActiveRoute.appendChild(g);
    });
  }

  result.path.forEach((id, idx) => {
    const n = graph.vertices.get(id);
    const isEndpoint = idx === 0 || idx === result.path.length - 1;
    if (isEndpoint) {
      const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      pulse.setAttribute('cx', n.x);
      pulse.setAttribute('cy', n.y);
      pulse.setAttribute('r', '10');
      pulse.setAttribute('fill', 'none');
      pulse.setAttribute('stroke', idx === 0 ? '#16a34a' : 'var(--map-pin)');
      pulse.setAttribute('stroke-width', '2.5');
      pulse.classList.add('pulse-ring');
      layerActiveRoute.appendChild(pulse);
    }

    const badge = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    badge.setAttribute('cx', n.x);
    badge.setAttribute('cy', n.y);
    badge.setAttribute('r', isEndpoint ? '10' : '7.5');
    badge.setAttribute('fill', idx === 0 ? '#16a34a' : idx === result.path.length - 1 ? 'var(--map-pin)' : '#0284c7');
    badge.setAttribute('stroke', '#ffffff');
    badge.setAttribute('stroke-width', '2');
    layerActiveRoute.appendChild(badge);

    const num = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    num.setAttribute('x', n.x);
    num.setAttribute('y', n.y + 3.2);
    if (rotAngle) num.setAttribute('transform', `rotate(${rotAngle} ${n.x} ${n.y})`);
    num.setAttribute('text-anchor', 'middle');
    num.setAttribute('font-size', '9');
    num.setAttribute('font-weight', '700');
    num.setAttribute('fill', '#ffffff');
    num.textContent = idx + 1;
    layerActiveRoute.appendChild(num);
  });

  // Step-by-step instructions (Indoor Start -> Outdoor Graph -> Indoor End)
  stepsEl.innerHTML = '';
  let stepNo = 1;

  const appendIndoorStep = (text, tag, cls) => {
    const li = document.createElement('li');
    li.className = 'step-item';
    li.innerHTML = `
      <div>
        <span class="step-num">${stepNo++}</span>
        <span>${text}</span>
      </div>
      <span class="badge ${cls}" style="flex-shrink:0;">${tag}</span>
    `;
    stepsEl.appendChild(li);
  };

  journey.indoorStart.forEach((txt) => appendIndoorStep(txt, 'Indoor', 'badge-green'));

  if (!journey.sameBuilding) {
    if (result.path.length === 1) {
      const node = graph.vertices.get(result.path[0]);
      appendIndoorStep(`Both endpoints are at <strong>${displayLabel(node)}</strong> (0 m outdoor)`, 'Same Zone', 'badge-blue');
    } else {
      result.hops.forEach((hop) => {
        const a = graph.vertices.get(hop.from);
        const b = graph.vertices.get(hop.to);
        const li = document.createElement('li');
        li.className = 'step-item';
        const isCrowded = (hop.crowdLevel || 0) > 0;
        const crowdBtnText = hop.crowdLevel >= 2 ? '⛔ Clear' : hop.crowdLevel === 1 ? '👥 Clear' : '👥 +Crowd';
        li.innerHTML = `
          <div>
            <span class="step-num">${stepNo++}</span>
            <strong>${a.name}</strong>
            <span style="color: var(--muted);"> → </span>
            <strong>${b.name}</strong>
            <div style="font-size: 10px; color: var(--muted); margin-left: 22px;">${a.block} → ${b.block} · ${hop.source}${isCrowded ? ` · <span style="color:var(--rose);font-weight:700;">+${hop.penalty}m crowd penalty</span>` : ''}</div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
            <button type="button" class="hop-crowd-btn${isCrowded ? ' is-crowded' : ''}" title="Toggle crowd congestion on this walkway">${crowdBtnText}</button>
            <span class="mono" style="font-size: 11px; color: var(--amber); font-weight: 700; white-space: nowrap;">${hop.weight} m</span>
          </div>
        `;
        li.querySelector('.hop-crowd-btn').addEventListener('click', (e) => {
          e.stopPropagation();
          toggleEdgeCrowd(hop.from, hop.to, isCrowded ? 0 : 2);
        });
        stepsEl.appendChild(li);
      });
    }
  }

  journey.indoorEnd.forEach((txt) => appendIndoorStep(txt, 'Indoor', 'badge-blue'));

  const fsHud = document.getElementById('fullscreen-route-hud');
  if (fsHud) {
    fsHud.innerHTML = `<strong style="color:var(--primary);">${fromLabel}</strong> → <strong style="color:var(--emerald);">${toLabel}</strong> · <strong style="color:var(--amber);">${journey.totalDistance} m</strong> (~${walkMins} min)`;
  }

  const stripRoute = document.getElementById('strip-active-route');
  const stripAlgo = document.getElementById('strip-active-algo');
  if (stripRoute) {
    stripRoute.innerHTML = `${fromLabel} → ${toLabel} · <span style="color:var(--amber);">${journey.totalDistance} m (~${walkMins} min)</span>`;
  }
  if (stripAlgo) {
    stripAlgo.textContent = algo === 'bfs' ? 'BFS (Fewest Hops)' : 'Dijkstra (Min Meters)';
  }

  renderAlgoTrace(result, algo);
}

function renderProblemAndComplexity() {
  const approachEl = document.getElementById('algo-problem-approach');
  const liveVeEl = document.getElementById('algo-live-ve');
  const compBodyEl = document.getElementById('algo-complexity-body');

  if (approachEl && !approachEl.dataset.populated) {
    approachEl.dataset.populated = '1';
    approachEl.innerHTML = `
      <div><strong style="color:var(--text);">Problem Statement:</strong> ${PROBLEM_SOLVING_APPROACH.problemStatement}</div>
      <div style="margin-top:5px;"><strong style="color:var(--text);">Data Structure:</strong> ${PROBLEM_SOLVING_APPROACH.dataStructure}</div>
      <ul style="margin:6px 0 0;padding-left:16px;display:flex;flex-direction:column;gap:4px;">
        ${PROBLEM_SOLVING_APPROACH.algorithms
          .map((a) => `<li><strong style="color:var(--primary);">${a.name}:</strong> ${a.summary}</li>`)
          .join('')}
      </ul>
    `;
  }

  const V = graph.vertices.size;
  const E = graph.getEdges().length;
  if (liveVeEl) {
    liveVeEl.textContent = `Graph State: V = ${V}, E = ${E} (Dijkstra ≤ V² + E = ${V * V + E} ops | BFS ≤ V + E = ${V + E} ops)`;
  }

  if (compBodyEl && !compBodyEl.dataset.populated) {
    compBodyEl.dataset.populated = '1';
    compBodyEl.innerHTML = COMPLEXITY_ROWS.map(
      (row) => `
        <tr title="${row.reason}">
          <td>
            <div style="font-weight:600;color:var(--text);">${row.operation}</div>
            <div style="font-size:9.5px;color:var(--muted);">${row.reason}</div>
          </td>
          <td class="mono" style="color:var(--amber);white-space:nowrap;font-size:10.5px;">${row.time}</td>
          <td class="mono" style="color:var(--emerald);white-space:nowrap;font-size:10.5px;">${row.space}</td>
        </tr>
      `
    ).join('');
  }

  const vivaEl = document.getElementById('algo-viva-qa');
  if (vivaEl && !vivaEl.dataset.populated) {
    vivaEl.dataset.populated = '1';
    vivaEl.innerHTML = VIVA_QA.map(
      (item, i) => `
        <div style="padding:5px 7px;border-radius:6px;background:var(--surface);border:1px solid var(--border);">
          <div style="font-weight:700;color:var(--text);">Q${i + 1}. ${item.q}</div>
          <div style="color:var(--muted);margin-top:2px;line-height:1.4;">${item.a}</div>
        </div>
      `
    ).join('');
  }

  const runTestsBtn = document.getElementById('btn-run-tests');
  const testBodyEl = document.getElementById('test-results-body');
  const testBadgeEl = document.getElementById('test-summary-badge');
  const executeAndRenderTests = () => {
    if (!testBodyEl) return;
    const cases = runCampusUnitTests();
    const passCount = cases.filter((c) => c.passed).length;
    if (testBadgeEl) {
      testBadgeEl.className = `badge ${passCount === cases.length ? 'badge-green' : 'badge-amber'} mono`;
      testBadgeEl.textContent = `${passCount}/${cases.length} PASS`;
    }
    testBodyEl.innerHTML = cases
      .map(
        (tc) => `
          <tr>
            <td>
              <div style="font-weight:700;color:var(--text);">${tc.id} · ${tc.operation}</div>
              <div class="mono" style="font-size:9.5px;color:var(--muted);">${tc.input}</div>
            </td>
            <td style="font-size:10px;color:var(--muted);word-break:break-word;">
              <div>Exp: <span class="mono" style="color:var(--text);">${tc.expected}</span></div>
              <div>Got: <span class="mono" style="color:var(--emerald);">${tc.actual}</span></div>
            </td>
            <td style="white-space:nowrap;"><span class="badge ${tc.passed ? 'badge-green' : 'badge-amber'} mono">${tc.passed ? 'PASS' : 'FAIL'}</span></td>
          </tr>
        `
      )
      .join('');
  };

  if (testBodyEl && !testBodyEl.dataset.populated) {
    testBodyEl.dataset.populated = '1';
    executeAndRenderTests();
  }
  if (runTestsBtn && !runTestsBtn.dataset.wired) {
    runTestsBtn.dataset.wired = '1';
    runTestsBtn.addEventListener('click', executeAndRenderTests);
  }
}

let tracePreviewAlgo = null;

function renderAlgoTrace(result, algo) {
  renderProblemAndComplexity();
  const compEl = document.getElementById('algo-complexity');
  const metricsEl = document.getElementById('algo-metrics');
  const visitedEl = document.getElementById('algo-visited-order');
  const traceBtnDijk = document.getElementById('trace-btn-dijkstra');
  const traceBtnBfs = document.getElementById('trace-btn-bfs');
  document.getElementById('algo-code-view').textContent = ALGORITHM_SOURCE_SNIPPET;

  const sId = selectStart.value;
  const eId = selectEnd.value;
  if (!sId || !eId) {
    compEl.textContent = algo === 'bfs' ? 'Active: BFS · O(V+E)' : 'Active: Dijkstra · O(V²+E)';
    metricsEl.textContent = 'Select a starting location and destination in Directions to compare Dijkstra vs. BFS.';
    visitedEl.innerHTML = '';
    return;
  }
  const dijkRes = graph.dijkstra(sId, eId);
  const bfsRes = graph.bfs(sId, eId);
  const showAlgo = tracePreviewAlgo || algo;

  compEl.textContent = algo === 'bfs' ? 'Active: BFS · O(V+E)' : 'Active: Dijkstra · O(V²+E)';
  if (traceBtnDijk) traceBtnDijk.classList.toggle('active', showAlgo === 'dijkstra');
  if (traceBtnBfs) traceBtnBfs.classList.toggle('active', showAlgo === 'bfs');

  if (traceBtnDijk && !traceBtnDijk.dataset.wired) {
    traceBtnDijk.dataset.wired = '1';
    traceBtnDijk.addEventListener('click', () => {
      tracePreviewAlgo = 'dijkstra';
      renderAlgoTrace(currentJourney?.outdoor, document.querySelector('input[name="algo"]:checked').value);
    });
    traceBtnBfs.addEventListener('click', () => {
      tracePreviewAlgo = 'bfs';
      renderAlgoTrace(currentJourney?.outdoor, document.querySelector('input[name="algo"]:checked').value);
    });
  }

  const shownRes = showAlgo === 'bfs' ? bfsRes : dijkRes;
  if (!result || !shownRes) {
    metricsEl.textContent = 'No route found between selected locations.';
    visitedEl.innerHTML = '';
    return;
  }

  metricsEl.innerHTML = `
    <div>• <strong style="color:var(--amber);">Dijkstra (Min Meters):</strong> <strong>${dijkRes.totalDistance} m</strong> · ${dijkRes.hops.length} hops · checked <strong>${dijkRes.visitedOrder.length}/${graph.vertices.size}</strong> (${dijkRes.relaxations ?? 0} updates)</div>
    <div>• <strong style="color:var(--primary);">BFS (Fewest Turns):</strong> <strong>${bfsRes.totalDistance} m</strong> · ${bfsRes.hops.length} hops · checked <strong>${bfsRes.visitedOrder.length}/${graph.vertices.size}</strong></div>
  `;

  visitedEl.innerHTML = '';
  shownRes.visitedOrder.forEach((id) => {
    const n = graph.vertices.get(id);
    const inFinal = shownRes.path.includes(id);
    const chip = document.createElement('span');
    chip.className = `badge ${inFinal ? 'badge-amber' : 'badge-blue'}`;
    chip.textContent = n ? n.name : id;
    visitedEl.appendChild(chip);
  });
}

function renderDistanceCompare() {
  const a = graph.vertices.get(distA.value);
  const b = graph.vertices.get(distB.value);
  const out = document.getElementById('dist-compare-result');
  if (!a || !b) { out.innerHTML = ''; return; }

  const dijk = graph.dijkstra(a.id, b.id);
  const bfs = graph.bfs(a.id, b.id);
  const mapStraight = Math.round(Math.hypot(a.x - b.x, a.y - b.y) * MAP_SCALE_METERS_PER_PX);
  const gpsMeters = (a.lat && b.lat) ? Math.round(haversineMeters(a.lat, a.lon, b.lat, b.lon) * 10) / 10 : null;

  out.innerHTML = `
    <div><strong>${a.name}</strong> ↔ <strong>${b.name}</strong></div>
    <div style="margin-top: 4px;">
      • ${gpsMeters !== null ? `GPS Straight-Line (Haversine): <strong style="color: var(--emerald);">${gpsMeters} m</strong>` : `Calibrated Straight-Line: <strong>~${mapStraight} m</strong>`}
    </div>
    <div>• Dijkstra Walking Path: <strong style="color: var(--amber);">${dijk ? `${dijk.totalDistance} m (${dijk.hops.length} hops)` : 'Disconnected'}</strong></div>
    <div>• BFS Fewest-Hops Path: <strong>${bfs ? `${bfs.totalDistance} m (${bfs.hops.length} hops)` : 'Disconnected'}</strong></div>
  `;
}

function renderEdgeTable(filter = '') {
  const q = filter.trim().toLowerCase();
  const table = document.getElementById('edge-table');
  table.innerHTML = '';

  const edges = graph.getEdges().filter(({ u, v, weight, source }) => {
    if (!q) return true;
    const a = graph.vertices.get(u);
    const b = graph.vertices.get(v);
    return (
      a.name.toLowerCase().includes(q) ||
      b.name.toLowerCase().includes(q) ||
      a.block.toLowerCase().includes(q) ||
      b.block.toLowerCase().includes(q) ||
      String(weight).includes(q) ||
      source.toLowerCase().includes(q)
    );
  });

  edges.forEach(({ u, v, weight, source }) => {
    const a = graph.vertices.get(u);
    const b = graph.vertices.get(v);
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;border-radius:6px;background:var(--surface);border:1px solid var(--border);font-size:11px;cursor:pointer;';
    row.innerHTML = `
      <div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
        <strong>${a.name}</strong> ↔ <strong>${b.name}</strong>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
        <span class="badge ${source === 'GPS' ? 'badge-green' : 'badge-blue'}">${source}</span>
        <span class="mono" style="color:var(--amber);font-weight:700;">${weight} m</span>
      </div>
    `;
    row.addEventListener('click', () => {
      clearRoomEndpoint('start', u);
      clearRoomEndpoint('end', v);
      runSelectedRoute();
    });
    table.appendChild(row);
  });
}

function renderGlobalSearch() {
  const q = globalSearch.value.trim();
  if (!q) {
    globalResults.classList.add('hidden');
    return;
  }

  globalResults.innerHTML = '';

  // 1) Room-to-Room query like "MT03 to E201"
  const pair = parseRoomPairQuery(q);
  if (pair && graph.vertices.has(pair.fromRoom.vertexId) && graph.vertices.has(pair.toRoom.vertexId)) {
    const item = document.createElement('div');
    item.className = 'search-item';
    item.style.background = 'rgba(56, 189, 248, 0.12)';
    item.innerHTML = `
      <div style="min-width:0;">
        <div>
          <span class="badge badge-amber">ROOM ROUTE</span>
          <strong style="margin-left:4px;">${pair.fromRoom.formattedCode} → ${pair.toRoom.formattedCode}</strong>
        </div>
        <div style="font-size:10.5px;color:var(--muted);">
          ${pair.fromRoom.blockCode} (${pair.fromRoom.floorLabel}) → ${pair.toRoom.blockCode} (${pair.toRoom.floorLabel})
        </div>
      </div>
      <button class="btn-primary" style="padding:4px 9px;font-size:11px;flex-shrink:0;">Navigate</button>
    `;
    item.querySelector('button').addEventListener('click', () => {
      setRoomEndpoint('start', pair.fromRoom);
      setRoomEndpoint('end', pair.toRoom);
      globalResults.classList.add('hidden');
      runSelectedRoute();
    });
    globalResults.appendChild(item);
  }

  // 2) Single Room Code like "MT03", "DGL01", "E201"
  const singleRoom = parseRoomCode(q);
  if (singleRoom && graph.vertices.has(singleRoom.vertexId)) {
    const item = document.createElement('div');
    item.className = 'search-item';
    item.style.background = 'rgba(52, 211, 153, 0.10)';
    item.innerHTML = `
      <div style="min-width:0;">
        <div>
          <span class="badge badge-green">ROOM</span>
          <strong style="margin-left:4px;">${singleRoom.formattedCode}</strong>
          <span style="color:var(--muted);"> · ${singleRoom.blockCode}</span>
        </div>
        <div style="font-size:10.5px;color:var(--muted);">${singleRoom.floorLabel} · ${singleRoom.roomNumber}</div>
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button data-act="from" class="btn-outline" style="padding:3px 7px;font-size:10.5px;">From</button>
        <button data-act="to" class="btn-primary" style="padding:3px 7px;font-size:10.5px;">Go To</button>
      </div>
    `;
    item.querySelector('[data-act="from"]').addEventListener('click', () => {
      setRoomEndpoint('start', singleRoom);
      globalResults.classList.add('hidden');
      runSelectedRoute();
    });
    item.querySelector('[data-act="to"]').addEventListener('click', () => {
      setRoomEndpoint('end', singleRoom);
      globalResults.classList.add('hidden');
      runSelectedRoute();
    });
    globalResults.appendChild(item);
  }

  // 3) Building / Landmark matches
  const matches = Array.from(graph.vertices.values())
    .filter((n) => matchesNode(n, q))
    .slice(0, 8);

  if (matches.length === 0 && !pair && !singleRoom) {
    globalResults.innerHTML = `<div style="padding:10px;font-size:12px;color:var(--muted);">No matching block or room code found. Try e.g. <code>MT03</code>, <code>DGL01</code>, <code>E201</code>, or <code>MT03 to E201</code>.</div>`;
  } else {
    matches.forEach((n) => {
      const item = document.createElement('div');
      item.className = 'search-item';
      item.innerHTML = `
        <div style="min-width:0;">
          <div>
            <span class="badge ${n.missing ? 'badge-green' : 'badge-blue'}">${n.block}</span>
            <strong style="margin-left:4px;">${n.name}</strong>
          </div>
          <div style="font-size:10.5px;color:var(--muted);">${n.note || ''}</div>
        </div>
        <div style="display:flex;gap:4px;flex-shrink:0;">
          <button data-act="from" class="btn-outline" style="padding:3px 7px;font-size:10.5px;">From</button>
          <button data-act="to" class="btn-primary" style="padding:3px 7px;font-size:10.5px;">Go To</button>
        </div>
      `;
      item.querySelector('[data-act="from"]').addEventListener('click', () => {
        clearRoomEndpoint('start', n.id);
        globalResults.classList.add('hidden');
        runSelectedRoute();
      });
      item.querySelector('[data-act="to"]').addEventListener('click', () => {
        clearRoomEndpoint('end', n.id);
        globalResults.classList.add('hidden');
        runSelectedRoute();
      });
      globalResults.appendChild(item);
    });
  }
  globalResults.classList.remove('hidden');
}

function runSelectedRoute() {
  const start = selectStart.value;
  const end = selectEnd.value;
  const algo = document.querySelector('input[name="algo"]:checked').value;
  if (!start || !end) {
    currentJourney = null;
    renderActiveRoute(null, algo);
    if (typeof syncTour360RouteView === 'function') syncTour360RouteView(false, true);
    return;
  }
  if (tour360StartSel) tour360StartSel.value = start || '';
  if (tour360EndSel) tour360EndSel.value = end || '';
  const journey = routeWithRooms(graph, start, end, activeFromRoom, activeToRoom, algo, verticalMode, rushMode);
  currentJourney = journey;
  renderActiveRoute(journey, algo);
  if (typeof syncTour360RouteView === 'function') syncTour360RouteView(is360Mode, true);
}

function openBuildingInspector(structOrId) {
  const id = typeof structOrId === 'string' ? structOrId : structOrId?.id;
  const node = graph.vertices.get(id);
  const struct = typeof structOrId === 'object' ? structOrId : campus3D?.structures?.find((s) => s.id === id);
  const target = struct || node;
  if (!target) return;

  selected3DStruct = { id: target.id, block: target.block, name: target.name, floors: target.floors || 1, details: target.details || node?.note || '' };
  const floors = getBlockFloorDirectory(id, { ...node, floors: target.floors });
  const access = getVerticalAccessInfo(id, { ...node, floors: target.floors });

  document.getElementById('b3d-block').textContent = target.block || 'Block';
  document.getElementById('b3d-floors').textContent =
    floors.length === 1 ? 'Ground Level' : `${floors.length} Floors`;
  const accessBadgeEl = document.getElementById('b3d-access');
  if (accessBadgeEl) {
    accessBadgeEl.textContent = access.badgeText;
  }
  document.getElementById('b3d-title').textContent = target.name;
  document.getElementById('b3d-details').textContent = access.hasStairs
    ? `${selected3DStruct.details} · ${access.stairLocation} · ♿ 2 Wheelchairs`
    : selected3DStruct.details;

  const floorListEl = document.getElementById('b3d-floor-list');
  if (floorListEl) {
    floorListEl.innerHTML = '';
    floors.forEach((f) => {
      const floorMeters = calcFloorMeters(f.floorNum, verticalMode, access.hasLift);
      const isSelectedFloor = activeToRoom && activeToRoom.vertexId === id && Math.round(activeToRoom.floorNum) === Math.round(f.floorNum);
      const accessIcons = access.hasLift
        ? `🪜 Stairs${f.floorNum > 0 ? ' + 🛗 Lift' : ' Lobby'}`
        : (floors.length > 1 ? '🪜 Stairs Only' : 'Ground');
      const row = document.createElement('div');
      row.className = `floor-row${isSelectedFloor ? ' active' : ''}`;
      row.innerHTML = `
        <div style="min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="color:var(--primary);">${f.label}</strong>
            ${floors.length > 1 ? `<span class="mono" style="font-size:10px;color:var(--amber);font-weight:700;">+${floorMeters} m</span>` : ''}
            ${floors.length > 1 ? `<span style="font-size:9.5px;color:#34d399;font-weight:600;">${accessIcons}</span>` : ''}
          </div>
          <div style="color:var(--muted);font-size:10.5px;">${f.summary}</div>
        </div>
        <button class="btn-primary" style="padding:3px 8px;font-size:10.5px;flex-shrink:0;">Go</button>
      `;
      const selectFloorAction = (e) => {
        if (e) e.stopPropagation();
        floorListEl.querySelectorAll('.floor-row').forEach((r) => r.classList.remove('active'));
        row.classList.add('active');

        const parsed = f.code ? parseRoomCode(f.code) : null;
        const floorRoom = parsed && parsed.vertexId === id
          ? { ...parsed, hasLift: access.hasLift }
          : {
              raw: `${target.block} ${f.label}`,
              formattedCode: `${target.block} (${f.label})`,
              blockCode: target.block || target.name,
              blockName: target.name,
              vertexId: id,
              floorNum: f.floorNum,
              floorLabel: f.label,
              roomNumber: f.summary,
              hasLift: access.hasLift
            };
        setRoomEndpoint('end', floorRoom);
        runSelectedRoute();
        switchSidebarTab('route');
        if (!selectStart.value) {
          selectStart.focus();
        }
      };
      row.addEventListener('click', selectFloorAction);
      row.querySelector('button').addEventListener('click', selectFloorAction);
      floorListEl.appendChild(row);
    });
  }

  card3D.classList.remove('hidden');
}

function handleBuildingClick(id, e) {
  if (pickMode) return;
  e.stopPropagation();
  if (e.shiftKey) {
    clearRoomEndpoint('end', id);
    runSelectedRoute();
    return;
  }
  openBuildingInspector(id);
}

// Event Wiring
document.querySelectorAll('.bldg-interactive').forEach((el) =>
  el.addEventListener('click', (e) => handleBuildingClick(el.dataset.id, e))
);

globalSearch.addEventListener('input', renderGlobalSearch);
globalSearch.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const pair = parseRoomPairQuery(globalSearch.value);
    if (pair && graph.vertices.has(pair.fromRoom.vertexId) && graph.vertices.has(pair.toRoom.vertexId)) {
      setRoomEndpoint('start', pair.fromRoom);
      setRoomEndpoint('end', pair.toRoom);
      globalResults.classList.add('hidden');
      runSelectedRoute();
    }
  }
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('.global-search-wrap')) globalResults.classList.add('hidden');
  document.querySelectorAll('.popover-menu[open]').forEach((menu) => {
    if (!menu.contains(e.target)) menu.removeAttribute('open');
  });
});

filterStart.addEventListener('input', () => { syncRoomInput('start', filterStart.value); runSelectedRoute(); });
filterEnd.addEventListener('input', () => { syncRoomInput('end', filterEnd.value); runSelectedRoute(); });

selectStart.addEventListener('change', () => {
  if (activeFromRoom && activeFromRoom.vertexId !== selectStart.value) {
    activeFromRoom = null;
    filterStart.value = '';
    roomBadgeStart.classList.add('hidden');
  }
  runSelectedRoute();
});

selectEnd.addEventListener('change', () => {
  if (activeToRoom && activeToRoom.vertexId !== selectEnd.value) {
    activeToRoom = null;
    filterEnd.value = '';
    roomBadgeEnd.classList.add('hidden');
  }
  runSelectedRoute();
});

document.getElementById('btn-find-route').addEventListener('click', () => {
  if (!selectStart.value) { selectStart.focus(); }
  else if (!selectEnd.value) { selectEnd.focus(); }
  runSelectedRoute();
});
document.querySelectorAll('input[name="algo"]').forEach((r) => r.addEventListener('change', runSelectedRoute));

const btnModeStairs = document.getElementById('btn-mode-stairs');
const btnModeLift = document.getElementById('btn-mode-lift');
function setVerticalMode(mode) {
  verticalMode = mode === 'lift' ? 'lift' : 'stairs';
  if (btnModeStairs) {
    const active = verticalMode === 'stairs';
    btnModeStairs.style.borderColor = active ? 'var(--primary)' : '';
    btnModeStairs.style.color = active ? 'var(--primary)' : '';
    btnModeStairs.style.background = active ? 'rgba(56, 189, 248, 0.14)' : '';
  }
  if (btnModeLift) {
    const active = verticalMode === 'lift';
    btnModeLift.style.borderColor = active ? 'var(--primary)' : '';
    btnModeLift.style.color = active ? 'var(--primary)' : '';
    btnModeLift.style.background = active ? 'rgba(56, 189, 248, 0.14)' : '';
  }
  if (selected3DStruct && !card3D.classList.contains('hidden')) {
    openBuildingInspector(selected3DStruct.id);
  }
  runSelectedRoute();
}
if (btnModeStairs) btnModeStairs.addEventListener('click', () => setVerticalMode('stairs'));
if (btnModeLift) btnModeLift.addEventListener('click', () => setVerticalMode('lift'));

document.getElementById('btn-swap').addEventListener('click', () => {
  const prevS = selectStart.value;
  const prevE = selectEnd.value;
  const prevFromR = activeFromRoom;
  const prevToR = activeToRoom;

  if (prevToR) setRoomEndpoint('start', prevToR);
  else clearRoomEndpoint('start', prevE);

  if (prevFromR) setRoomEndpoint('end', prevFromR);
  else clearRoomEndpoint('end', prevS);

  runSelectedRoute();
});

distA.addEventListener('change', renderDistanceCompare);
distB.addEventListener('change', renderDistanceCompare);
document.getElementById('edge-search').addEventListener('input', (e) => renderEdgeTable(e.target.value));

document.getElementById('btn-copy-code').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(ALGORITHM_SOURCE_SNIPPET);
    document.getElementById('btn-copy-code').textContent = 'Copied!';
    setTimeout(() => (document.getElementById('btn-copy-code').textContent = 'Copy Code'), 1400);
  } catch {}
});

function switchSidebarTab(target) {
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === target);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
  const panel = document.getElementById(`tab-${target}`);
  if (panel) panel.classList.remove('hidden');
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchSidebarTab(btn.dataset.tab));
});

document.querySelectorAll('.orient-btn').forEach((btn) => btn.addEventListener('click', () => applyOrientation(btn.dataset.orient)));

const wrap3D = document.getElementById('campus-3d-wrap');
const canvas3D = document.getElementById('campus-3d-canvas');
const card3D = document.getElementById('building-3d-card');
const zoomReadout3D = document.getElementById('cam3d-zoom-readout');
const btn3DFly = document.getElementById('btn-3d-fly');
const btn3DWalk = document.getElementById('btn-3d-walk');
let selected3DStruct = null;

function sync3DZoomReadout(pct) {
  if (zoomReadout3D) zoomReadout3D.textContent = `${pct}%`;
  if (is3DMode) zoomReadout.textContent = `${pct}%`;
}

function sync3DFlyUI(mode) {
  if (btn3DFly) {
    btn3DFly.classList.toggle('active', mode === 'fly');
    btn3DFly.textContent = mode === 'fly' ? '⏸ Stop Fly' : '▶ Fly Route';
  }
  if (btn3DWalk) {
    btn3DWalk.classList.toggle('active', mode === 'walk');
    btn3DWalk.textContent = mode === 'walk' ? '⏸ Stop Walk' : '🚶 Walk View';
  }
}

const campus3D = new Campus3DViewer(
  canvas3D,
  () => ({
    graph,
    journey: currentJourney,
    startId: selectStart.value,
    endId: selectEnd.value,
    fromRoom: activeFromRoom,
    toRoom: activeToRoom,
    verticalMode,
    showMissing: document.getElementById('toggle-missing').checked,
    showOsm: document.getElementById('toggle-osm')?.checked || false,
    showBlocks: document.getElementById('toggle-blocks').checked,
    showGraph: document.getElementById('toggle-graph').checked,
    showWeights: document.getElementById('toggle-weights').checked,
    showLabels: document.getElementById('toggle-labels').checked,
    showGreenery: document.getElementById('toggle-greenery').checked,
    crowds: graph.getCrowdedEdges(),
    gpsLocation: currentGpsState
  }),
  (struct, e) => {
    openBuildingInspector(struct);
    if (e && e.shiftKey) {
      clearRoomEndpoint('end', struct.id);
      runSelectedRoute();
    }
  },
  sync3DZoomReadout,
  sync3DFlyUI
);

if (btn3DFly) btn3DFly.addEventListener('click', () => campus3D.toggleFlyMode());
if (btn3DWalk) btn3DWalk.addEventListener('click', () => campus3D.toggleWalkMode());

const btnHighContrast = document.getElementById('btn-high-contrast');
if (btnHighContrast) {
  btnHighContrast.addEventListener('click', () => {
    const on = document.body.classList.toggle('high-contrast');
    btnHighContrast.classList.toggle('btn-primary', on);
    btnHighContrast.classList.toggle('btn-outline', !on);
    btnHighContrast.textContent = on ? 'Aa+ On' : 'Aa+ Clear';
  });
}

const campusInfoModal = document.getElementById('campus-info-modal');
const btnCampusInfo = document.getElementById('btn-campus-info');
const btnCampusInfoClose = document.getElementById('campus-info-close');
if (btnCampusInfo && campusInfoModal) {
  btnCampusInfo.addEventListener('click', () => {
    campusInfoModal.classList.remove('hidden');
    btnCampusInfo.closest('details')?.removeAttribute('open');
  });
}
if (btnCampusInfoClose && campusInfoModal) {
  btnCampusInfoClose.addEventListener('click', () => campusInfoModal.classList.add('hidden'));
}
if (campusInfoModal) {
  campusInfoModal.addEventListener('click', (e) => {
    if (e.target === campusInfoModal) campusInfoModal.classList.add('hidden');
  });
}

document.getElementById('b3d-close').addEventListener('click', () => card3D.classList.add('hidden'));
document.getElementById('b3d-set-start').addEventListener('click', () => {
  if (!selected3DStruct) return;
  clearRoomEndpoint('start', selected3DStruct.id);
  runSelectedRoute();
});
document.getElementById('b3d-set-end').addEventListener('click', () => {
  if (!selected3DStruct) return;
  clearRoomEndpoint('end', selected3DStruct.id);
  runSelectedRoute();
});

const btn3DPan = document.getElementById('btn-3d-mode-pan');
const btn3DOrbit = document.getElementById('btn-3d-mode-orbit');
if (btn3DPan && btn3DOrbit) {
  btn3DPan.addEventListener('click', () => {
    campus3D.setDragMode('pan');
    btn3DPan.classList.add('active');
    btn3DOrbit.classList.remove('active');
  });
  btn3DOrbit.addEventListener('click', () => {
    campus3D.setDragMode('orbit');
    btn3DOrbit.classList.add('active');
    btn3DPan.classList.remove('active');
  });
}
const btn3DZoomIn = document.getElementById('btn-3d-zoom-in');
const btn3DZoomOut = document.getElementById('btn-3d-zoom-out');
if (btn3DZoomIn) btn3DZoomIn.addEventListener('click', () => campus3D.zoom(0.84));
if (btn3DZoomOut) btn3DZoomOut.addEventListener('click', () => campus3D.zoom(1.18));

document.querySelectorAll('.cam-preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => campus3D.setPreset(btn.dataset.preset));
});
document.querySelectorAll('.cam-tilt-btn').forEach((btn) => {
  btn.addEventListener('click', () => campus3D.setTilt(btn.dataset.tilt));
});
document.getElementById('btn-3d-rot-left').addEventListener('click', () => campus3D.rotateBy(-Math.PI / 8));
document.getElementById('btn-3d-rot-right').addEventListener('click', () => campus3D.rotateBy(Math.PI / 8));

const wrap360 = document.getElementById('campus-360-wrap');
const stage360 = document.getElementById('campus-360-stage');
const panoViewport360 = document.getElementById('tour360-viewport');
const panoCube360 = document.getElementById('tour360-cube');
const hudArrow360 = document.getElementById('tour360-hud-arrow');
const loading360 = document.getElementById('campus-360-loading');
const btn360Reload = document.getElementById('btn-360-reload');
const btn360Prev = document.getElementById('btn-360-prev');
const btn360Next = document.getElementById('btn-360-next');
const btn360Auto = document.getElementById('btn-360-autowalk');
const btn360Ext = document.getElementById('btn-360-external');
const tour360MetricsEl = document.getElementById('tour360-route-metrics');
const tour360StopsEl = document.getElementById('tour360-stops');
const tour360CaptionEl = document.getElementById('tour360-step-caption');

let tour360Yaw = 15;
let tour360Pitch = 0;
let tour360Fov = 620;
let tour360Dragging = false;
let tour360LastX = 0;
let tour360LastY = 0;

function applyTour360Camera() {
  if (panoViewport360) panoViewport360.style.perspective = `${tour360Fov}px`;
  if (panoCube360) {
    panoCube360.style.transform = `translateZ(${tour360Fov}px) rotateX(${tour360Pitch}deg) rotateY(${tour360Yaw}deg)`;
  }
}

if (panoViewport360) {
  panoViewport360.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    tour360Dragging = true;
    tour360LastX = e.clientX;
    tour360LastY = e.clientY;
    try { panoViewport360.setPointerCapture(e.pointerId); } catch {}
  });
  panoViewport360.addEventListener('pointermove', (e) => {
    if (!tour360Dragging) return;
    e.stopPropagation();
    const dx = e.clientX - tour360LastX;
    const dy = e.clientY - tour360LastY;
    tour360LastX = e.clientX;
    tour360LastY = e.clientY;
    tour360Yaw -= dx * 0.28;
    tour360Pitch = Math.max(-68, Math.min(68, tour360Pitch + dy * 0.24));
    applyTour360Camera();
  });
  const endDrag360 = (e) => {
    tour360Dragging = false;
    try { if (e && panoViewport360.hasPointerCapture(e.pointerId)) panoViewport360.releasePointerCapture(e.pointerId); } catch {}
  };
  panoViewport360.addEventListener('pointerup', endDrag360);
  panoViewport360.addEventListener('pointercancel', endDrag360);
  panoViewport360.addEventListener('wheel', (e) => {
    e.preventDefault();
    e.stopPropagation();
    tour360Fov = Math.max(400, Math.min(1080, tour360Fov - Math.sign(e.deltaY) * 45));
    applyTour360Camera();
  }, { passive: false });
}

function stopTour360AutoWalk() {
  if (tour360AutoTimer) {
    clearInterval(tour360AutoTimer);
    tour360AutoTimer = null;
  }
  if (btn360Auto) {
    btn360Auto.classList.remove('active');
    btn360Auto.textContent = '▶ Auto-Walk 360°';
  }
}

function loadTour360CubeScene(vertexId, roomObj = null, force = false) {
  if (!panoCube360) return;
  const meta = getTour360SceneMeta(vertexId, roomObj);
  if (btn360Ext) btn360Ext.href = buildTour360Url(meta.label);
  const sceneKey = `${meta.pid}:${meta.level}`;
  if (!force && lastLoaded360Scene === sceneKey && tour360LoadedOnce) return;

  tour360LoadedOnce = true;
  lastLoaded360Scene = sceneKey;
  tour360Yaw = 15;
  tour360Pitch = 0;
  applyTour360Camera();

  loading360?.classList.remove('hidden');
  const baseUrl = `https://www.immersivetourz.com/presidencyuniversity/media/${meta.pid}_0`;
  const faces = [
    ['f', 'translateZ(-511px)'],
    ['r', 'rotateY(-90deg) translateZ(-511px)'],
    ['b', 'rotateY(180deg) translateZ(-511px)'],
    ['l', 'rotateY(90deg) translateZ(-511px)'],
    ['u', 'rotateX(-90deg) translateZ(-511px)'],
    ['d', 'rotateX(90deg) translateZ(-511px)']
  ];

  panoCube360.innerHTML = '';
  let loadedCount = 0;
  const finishLoad = () => {
    loadedCount += 1;
    if (loadedCount >= 4) loading360?.classList.add('hidden');
  };
  setTimeout(() => loading360?.classList.add('hidden'), 1800);

  for (const [face, tr] of faces) {
    const faceEl = document.createElement('div');
    faceEl.className = 'tour360-face';
    faceEl.style.transform = tr;
    for (const [row, col] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const img = document.createElement('img');
      img.alt = `${meta.label} (${face})`;
      img.decoding = 'async';
      img.src = `${baseUrl}/${face}/${meta.level}/${row}_${col}.webp`;
      if (face === 'f') {
        img.addEventListener('load', finishLoad, { once: true });
        img.addEventListener('error', finishLoad, { once: true });
      }
      faceEl.appendChild(img);
    }
    panoCube360.appendChild(faceEl);
  }
}

function ensureDefaultRouteIfEmpty() {
  if (selectStart.value && selectEnd.value) return false;
  const startId = selectStart.value || 'entrance';
  const endId = selectEnd.value || (startId === 'dblock' ? 'entrance' : 'dblock');
  if (!selectStart.value) clearRoomEndpoint('start', startId);
  if (!selectEnd.value) clearRoomEndpoint('end', endId);
  runSelectedRoute();
  return true;
}

function selectTour360Step(idx, shouldLoadScene = true) {
  if (!tour360Steps.length) return;
  tour360ActiveIdx = Math.max(0, Math.min(tour360Steps.length - 1, idx));
  const step = tour360Steps[tour360ActiveIdx];
  tour360StopsEl?.querySelectorAll('.tour360-stop-btn').forEach((el, i) => {
    el.classList.toggle('active', i === tour360ActiveIdx);
    if (i === tour360ActiveIdx) el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  });

  const prevStep = tour360Steps[tour360ActiveIdx - 1];
  const nextStep = tour360Steps[tour360ActiveIdx + 1];
  const legNote = nextStep
    ? `Next: walk <strong>${step.nextHopMeters} m</strong> (${step.nextHopSrc}) → ${nextStep.shortLabel}`
    : (step.indoorNote ? step.indoorNote : 'Final destination reached');

  if (tour360CaptionEl) {
    tour360CaptionEl.innerHTML = `
      <span>Stop <strong>${tour360ActiveIdx + 1}/${tour360Steps.length}</strong>: <strong>${step.fullName}</strong> · 360° Panorama: <code>${step.scene}</code></span>
      <span style="color:var(--muted);">${legNote}</span>
    `;
  }
  if (hudArrow360) {
    hudArrow360.innerHTML = '';
    if (prevStep) {
      const bPrev = document.createElement('button');
      bPrev.type = 'button';
      bPrev.className = 'tour360-street-btn';
      bPrev.style.borderColor = 'rgba(56, 189, 248, 0.75)';
      bPrev.style.color = '#e0f2fe';
      bPrev.textContent = `◀ Back: ${prevStep.shortLabel}`;
      bPrev.addEventListener('click', () => {
        stopTour360AutoWalk();
        selectTour360Step(tour360ActiveIdx - 1, true);
      });
      hudArrow360.appendChild(bPrev);
    }
    if (nextStep) {
      const bNext = document.createElement('button');
      bNext.type = 'button';
      bNext.className = 'tour360-street-btn';
      bNext.textContent = `🚶 Walk ${step.nextHopMeters} m → ${nextStep.shortLabel} (${nextStep.scene}) ▶`;
      bNext.addEventListener('click', () => {
        stopTour360AutoWalk();
        selectTour360Step(tour360ActiveIdx + 1, true);
      });
      hudArrow360.appendChild(bNext);
    } else {
      const bDone = document.createElement('div');
      bDone.className = 'tour360-street-btn';
      bDone.style.borderColor = 'rgba(52, 211, 153, 0.85)';
      bDone.style.color = '#a7f3d0';
      bDone.style.cursor = 'default';
      bDone.textContent = `🎯 Arrived: ${step.fullName}${step.indoorNote ? ` · ${step.indoorNote}` : ''}`;
      hudArrow360.appendChild(bDone);
    }
  }
  if (btn360Prev) btn360Prev.disabled = tour360ActiveIdx <= 0;
  if (btn360Next) btn360Next.disabled = tour360ActiveIdx >= tour360Steps.length - 1;

  if (shouldLoadScene && is360Mode) {
    loadTour360CubeScene(step.id, step.roomObj, false);
  } else if (btn360Ext) {
    btn360Ext.href = buildTour360Url(step.scene);
  }
}

function syncTour360RouteView(shouldLoadScene = false, resetIndex = false) {
  const algo = document.querySelector('input[name="algo"]:checked')?.value || 'dijkstra';
  document.querySelectorAll('.tour360-algo-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.algo === algo);
  });

  const path = currentJourney?.outdoor?.path || [];
  const hops = currentJourney?.outdoor?.hops || [];
  if (!currentJourney || path.length === 0) {
    tour360Steps = [];
    tour360ActiveIdx = 0;
    stopTour360AutoWalk();
    if (tour360MetricsEl) tour360MetricsEl.textContent = 'Select Start & Destination';
    if (tour360StopsEl) tour360StopsEl.innerHTML = '';
    if (hudArrow360) hudArrow360.innerHTML = '';
    if (tour360CaptionEl) {
      tour360CaptionEl.textContent = 'Choose Start & Destination above to step along Dijkstra or BFS checkpoints in 360°.';
    }
    if (shouldLoadScene && is360Mode && !tour360LoadedOnce) {
      loadTour360CubeScene('entrance', null, true);
    }
    return;
  }

  let cumMeters = 0;
  tour360Steps = path.map((id, i) => {
    const node = graph.vertices.get(id);
    const roomObj = i === 0 ? activeFromRoom : (i === path.length - 1 ? activeToRoom : null);
    const hop = hops[i];
    const entry = {
      id,
      roomObj,
      shortLabel: node?.block || node?.name || id,
      fullName: roomObj ? `${node?.name || id} (${roomObj.formattedCode})` : (node?.name || id),
      cumMeters,
      nextHopMeters: hop ? hop.weight : 0,
      nextHopSrc: hop ? hop.source : '',
      indoorNote: i === path.length - 1 && currentJourney.indoorEnd?.length ? currentJourney.indoorEnd[0] : '',
      scene: getTour360Scene(id, roomObj)
    };
    if (hop) cumMeters += hop.weight;
    return entry;
  });

  const altAlgo = algo === 'bfs' ? 'dijkstra' : 'bfs';
  const altJourney = routeWithRooms(graph, path[0], path.at(-1), activeFromRoom, activeToRoom, altAlgo, verticalMode, rushMode);
  const mins = Math.max(1, Math.round((currentJourney.estimatedSeconds || 0) / 60));
  if (tour360MetricsEl) {
    const algoLabel = algo === 'bfs' ? 'BFS' : 'Dijkstra';
    const altLabel = altAlgo === 'bfs' ? 'BFS' : 'Dijkstra';
    const altTxt = altJourney ? ` · ${altLabel}: ${altJourney.totalDistance} m (${altJourney.outdoor.hops.length} turns)` : '';
    tour360MetricsEl.textContent = `${algoLabel}: ${currentJourney.totalDistance} m · ${path.length} stops (~${mins} min)${altTxt}`;
  }

  if (tour360StopsEl) {
    tour360StopsEl.innerHTML = '';
    tour360Steps.forEach((st, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tour360-stop-btn';
      btn.innerHTML = `<span>${i + 1}. ${st.shortLabel}</span><span class="mono" style="opacity:0.75;">${st.cumMeters}m</span>`;
      btn.title = `${st.fullName} → 360° Scene: ${st.scene}`;
      btn.addEventListener('click', () => {
        stopTour360AutoWalk();
        selectTour360Step(i, true);
      });
      tour360StopsEl.appendChild(btn);

      if (i < tour360Steps.length - 1) {
        const arr = document.createElement('span');
        arr.className = 'tour360-stop-arrow';
        arr.textContent = `─${st.nextHopMeters}m→`;
        tour360StopsEl.appendChild(arr);
      }
    });
  }

  if (resetIndex || tour360ActiveIdx >= tour360Steps.length) {
    tour360ActiveIdx = 0;
  }
  selectTour360Step(tour360ActiveIdx, shouldLoadScene);
}

if (tour360StartSel) {
  tour360StartSel.addEventListener('change', () => {
    clearRoomEndpoint('start', tour360StartSel.value);
    runSelectedRoute();
  });
}
if (tour360EndSel) {
  tour360EndSel.addEventListener('change', () => {
    clearRoomEndpoint('end', tour360EndSel.value);
    runSelectedRoute();
  });
}

document.querySelectorAll('.tour360-algo-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    ensureDefaultRouteIfEmpty();
    const targetAlgo = btn.dataset.algo;
    const radio = document.querySelector(`input[name="algo"][value="${targetAlgo}"]`);
    if (radio && !radio.checked) {
      radio.checked = true;
      runSelectedRoute();
    } else {
      syncTour360RouteView(is360Mode, true);
    }
  });
});

if (btn360Prev) {
  btn360Prev.addEventListener('click', () => {
    ensureDefaultRouteIfEmpty();
    stopTour360AutoWalk();
    selectTour360Step(tour360ActiveIdx - 1, true);
  });
}
if (btn360Next) {
  btn360Next.addEventListener('click', () => {
    ensureDefaultRouteIfEmpty();
    stopTour360AutoWalk();
    selectTour360Step(tour360ActiveIdx + 1, true);
  });
}
if (btn360Auto) {
  btn360Auto.addEventListener('click', () => {
    ensureDefaultRouteIfEmpty();
    if (tour360AutoTimer) {
      stopTour360AutoWalk();
      return;
    }
    if (!tour360Steps.length) return;
    btn360Auto.classList.add('active');
    btn360Auto.textContent = '⏸ Stop Auto-Walk';
    selectTour360Step(tour360ActiveIdx, true);
    tour360AutoTimer = setInterval(() => {
      if (!is360Mode || !tour360Steps.length) {
        stopTour360AutoWalk();
        return;
      }
      if (tour360ActiveIdx >= tour360Steps.length - 1) {
        stopTour360AutoWalk();
        return;
      }
      selectTour360Step(tour360ActiveIdx + 1, true);
    }, 4500);
  });
}

if (btn360Reload) {
  btn360Reload.addEventListener('click', () => {
    const step = tour360Steps[tour360ActiveIdx];
    tour360Yaw = 15;
    tour360Pitch = 0;
    tour360Fov = 620;
    applyTour360Camera();
    loadTour360CubeScene(step?.id || 'entrance', step?.roomObj || null, true);
  });
}

document.querySelectorAll('.style-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.style;
    document.querySelectorAll('.style-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    if (mode === '3d') {
      is3DMode = true;
      is360Mode = false;
      stopTour360AutoWalk();
      viewport.classList.remove('mode-360');
      viewport.classList.add('mode-3d');
      isDragging = false;
      panZoomLayer.classList.add('hidden');
      wrap360?.classList.add('hidden');
      wrap3D.classList.remove('hidden');
      campus3D.cancelDrag();
      campus3D.start();
      sync3DZoomReadout(campus3D.getZoomPercent());
      return;
    }

    if (mode === 'tour360') {
      is3DMode = false;
      is360Mode = true;
      isDragging = false;
      viewport.classList.remove('mode-3d');
      viewport.classList.add('mode-360');
      campus3D.cancelDrag();
      campus3D.stop();
      panZoomLayer.classList.add('hidden');
      wrap3D.classList.add('hidden');
      wrap360?.classList.remove('hidden');
      if (!ensureDefaultRouteIfEmpty()) {
        syncTour360RouteView(true, false);
      }
      return;
    }

    is3DMode = false;
    is360Mode = false;
    stopTour360AutoWalk();
    viewport.classList.remove('mode-3d', 'mode-360');
    campus3D.cancelDrag();
    campus3D.stop();
    wrap3D.classList.add('hidden');
    wrap360?.classList.add('hidden');
    panZoomLayer.classList.remove('hidden');
    applyTransform();
    svg.classList.remove('map-theme-blueprint', 'map-theme-architectural', 'map-theme-sketch', 'sketch-filter-active');
    svg.classList.add(`map-theme-${mode}`);
    if (mode === 'sketch') svg.classList.add('sketch-filter-active');
  });
});

function setPickMode(on) {
  pickMode = on;
  document.body.classList.toggle('pick-mode-active', on);
  document.getElementById('pick-banner').classList.toggle('hidden', !on);
}
document.getElementById('btn-pick-map').addEventListener('click', () => setPickMode(true));
document.getElementById('cancel-pick').addEventListener('click', () => setPickMode(false));

svg.addEventListener('click', (e) => {
  if (!pickMode) return;
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const coords = pt.matrixTransform(mapWorld.getScreenCTM().inverse());
  document.getElementById('new-loc-x').value = Math.round(Math.max(40, Math.min(860, coords.x)));
  document.getElementById('new-loc-y').value = Math.round(Math.max(110, Math.min(1100, coords.y)));
  setPickMode(false);
});

function showEditFeedback(msg) {
  const el = document.getElementById('edit-feedback');
  el.textContent = msg;
  el.classList.remove('hidden');
}

document.getElementById('btn-add-loc').addEventListener('click', () => {
  const rawName = document.getElementById('new-loc-name').value.trim();
  const rawBlock = document.getElementById('new-loc-block').value.trim() || 'Custom';
  if (!rawName) { showEditFeedback('Enter a location name first.'); return; }
  const x = Number(document.getElementById('new-loc-x').value) || 460;
  const y = Number(document.getElementById('new-loc-y').value) || 540;
  const baseId = rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  let id = baseId || `loc-${Date.now()}`, suffix = 2;
  while (graph.vertices.has(id)) id = `${baseId}-${suffix++}`;
  const code = `V${String(graph.vertices.size + 1).padStart(2, '0')}`;
  graph.addLocation({ id, code, block: rawBlock, name: rawName.toUpperCase(), x, y, bx: x, by: y + 20, custom: true, note: `Custom location (${rawBlock})` });
  refreshAllSelectors();
  edgeFrom.value = id;
  renderGraphOverlays();
  document.getElementById('new-loc-name').value = '';
  document.getElementById('new-loc-block').value = '';
  showEditFeedback(`Added "${rawName.toUpperCase()}" (${rawBlock}) at (${x}, ${y}). Connect it to an existing path below.`);
});

document.getElementById('btn-estimate-dist').addEventListener('click', () => {
  const a = graph.vertices.get(edgeFrom.value);
  const b = graph.vertices.get(edgeTo.value);
  if (!a || !b) return;
  const meters = (a.lat && b.lat)
    ? Math.max(5, Math.round(haversineMeters(a.lat, a.lon, b.lat, b.lon)))
    : Math.max(10, Math.round(Math.hypot(a.x - b.x, a.y - b.y) * MAP_SCALE_METERS_PER_PX));
  document.getElementById('edge-weight').value = meters;
});

document.getElementById('btn-add-edge').addEventListener('click', () => {
  const u = edgeFrom.value, v = edgeTo.value, w = Number(document.getElementById('edge-weight').value);
  if (u === v) { showEditFeedback('Choose two different locations.'); return; }
  graph.connectLocations(u, v, w, 'Custom');
  renderGraphOverlays();
  runSelectedRoute();
  showEditFeedback(`Connected ${graph.vertices.get(u).name} ↔ ${graph.vertices.get(v).name} (${Math.round(w)} m).`);
});

document.getElementById('btn-reset-graph').addEventListener('click', () => {
  initDefaultGraph();
  clearRoomEndpoint('start', 'entrance');
  clearRoomEndpoint('end', 'management');
  syncCrowdBannerUI();
  refreshAllSelectors();
  renderGraphOverlays();
  runSelectedRoute();
  showEditFeedback('Reset to default 36 campus locations and 63 paths.');
});

document.getElementById('toggle-missing').addEventListener('change', renderGraphOverlays);
const toggleOsmEl = document.getElementById('toggle-osm');
if (toggleOsmEl) toggleOsmEl.addEventListener('change', renderGraphOverlays);
document.getElementById('toggle-blocks').addEventListener('change', renderGraphOverlays);
document.getElementById('toggle-graph').addEventListener('change', renderGraphOverlays);
document.getElementById('toggle-weights').addEventListener('change', renderGraphOverlays);
document.getElementById('toggle-labels').addEventListener('change', (e) => {
  const v = e.target.checked ? '' : 'none';
  document.getElementById('layer-labels').style.display = v;
  layerCustomLabels.style.display = v;
  renderGraphOverlays();
});
document.getElementById('toggle-greenery').addEventListener('change', (e) => {
  document.getElementById('layer-greenery').style.display = e.target.checked ? '' : 'none';
  renderGraphOverlays();
});

if (btnCrowdMode) {
  btnCrowdMode.addEventListener('click', () => {
    crowdMode = !crowdMode;
    syncCrowdBannerUI();
    renderGraphOverlays();
  });
}
document.querySelectorAll('.crowd-level-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedCrowdLevel = Number(btn.dataset.level) || 2;
    document.querySelectorAll('.crowd-level-btn').forEach((b) => b.classList.toggle('active', b === btn));
  });
});
const btnCrowdRush = document.getElementById('btn-crowd-rush');
if (btnCrowdRush) {
  btnCrowdRush.addEventListener('click', () => {
    rushMode = 'normal';
    graph.setEdgeCrowd('coe', 'hr', 2);
    graph.setEdgeCrowd('admission', 'commerce', 2);
    graph.setEdgeCrowd('entrance', 'fountain', 2);
    syncCrowdBannerUI();
    renderGraphOverlays();
    runSelectedRoute();
  });
}
if (btnBreakRush) {
  btnBreakRush.addEventListener('click', () => {
    const next = rushMode === 'normal' ? 'break' : rushMode === 'break' ? 'lunch' : 'normal';
    applyBtechRushPreset(next);
  });
}
const btnCrowdBreak = document.getElementById('btn-crowd-break');
if (btnCrowdBreak) {
  btnCrowdBreak.addEventListener('click', () => applyBtechRushPreset(rushMode === 'break' ? 'normal' : 'break'));
}
const btnCrowdLunch = document.getElementById('btn-crowd-lunch');
if (btnCrowdLunch) {
  btnCrowdLunch.addEventListener('click', () => applyBtechRushPreset(rushMode === 'lunch' ? 'normal' : 'lunch'));
}
const btnCrowdClear = document.getElementById('btn-crowd-clear');
if (btnCrowdClear) {
  btnCrowdClear.addEventListener('click', () => {
    rushMode = 'normal';
    graph.clearAllCrowds();
    syncCrowdBannerUI();
    renderGraphOverlays();
    runSelectedRoute();
  });
}
const btnCrowdDone = document.getElementById('btn-crowd-done');
if (btnCrowdDone) {
  btnCrowdDone.addEventListener('click', () => {
    crowdMode = false;
    syncCrowdBannerUI();
    renderGraphOverlays();
  });
}

function fitSvg() {
  const rect = viewport.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  scale = Math.max(0.45, Math.min(2.2, Number(Math.min((rect.width - 28) / 660, (rect.height - 20) / 880).toFixed(2))));
  translateX = 0; translateY = 0; applyTransform();
}

// Fullscreen Map Toggle (native Fullscreen API + CSS fallback)
const mapCardEl = document.querySelector('.map-card');
const btnFullscreen = document.getElementById('btn-fullscreen');
const fsHudEl = document.getElementById('fullscreen-route-hud');

function updateFullscreenState(active) {
  mapCardEl.classList.toggle('is-fullscreen', active);
  fsHudEl.classList.toggle('hidden', !active);
  btnFullscreen.textContent = active ? '✕ Exit Fullscreen' : '⛶ Fullscreen';
  setTimeout(fitSvg, 80);
}

btnFullscreen.addEventListener('click', async () => {
  const currentlyNative = document.fullscreenElement === mapCardEl;
  const currentlyFallback = mapCardEl.classList.contains('is-fullscreen');
  if (currentlyNative) {
    await document.exitFullscreen();
    updateFullscreenState(false);
  } else if (currentlyFallback) {
    updateFullscreenState(false);
  } else {
    try {
      if (mapCardEl.requestFullscreen) {
        await mapCardEl.requestFullscreen();
        updateFullscreenState(true);
      } else {
        updateFullscreenState(true);
      }
    } catch {
      updateFullscreenState(true);
    }
  }
});

document.addEventListener('fullscreenchange', () => {
  updateFullscreenState(document.fullscreenElement === mapCardEl);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && mapCardEl.classList.contains('is-fullscreen') && !document.fullscreenElement) {
    updateFullscreenState(false);
  }
});
function applyTransform() {
  panZoomLayer.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
  zoomReadout.textContent = `${Math.round(scale * 100)}%`;
}
document.getElementById('zoom-in').addEventListener('click', () => {
  if (is360Mode) return;
  if (is3DMode) { campus3D.zoom(0.84); return; }
  scale = Math.min(2.8, +(scale + 0.15).toFixed(2)); applyTransform();
});
document.getElementById('zoom-out').addEventListener('click', () => {
  if (is360Mode) return;
  if (is3DMode) { campus3D.zoom(1.18); return; }
  scale = Math.max(0.35, +(scale - 0.15).toFixed(2)); applyTransform();
});
document.getElementById('zoom-reset').addEventListener('click', () => {
  if (is360Mode) return;
  if (is3DMode) { campus3D.setPreset(orientationMode === 'north' ? 'north' : 'aerial'); return; }
  fitSvg();
});
viewport.addEventListener('wheel', (e) => {
  if (is3DMode || is360Mode || e.target.closest('.gps-status-pill, .building-3d-card')) return;
  e.preventDefault();
  scale = Math.max(0.35, Math.min(2.8, +(scale + (e.deltaY < 0 ? 0.1 : -0.1)).toFixed(2)));
  applyTransform();
}, { passive: false });
viewport.addEventListener('pointerdown', (e) => {
  if (
    is3DMode ||
    is360Mode ||
    pickMode ||
    e.target.closest('.bldg-interactive, .gps-status-pill, .building-3d-card, .campus-3d-wrap, .campus-360-wrap, button, input, select, a')
  ) return;
  isDragging = true; dragStartX = e.clientX - translateX; dragStartY = e.clientY - translateY;
  viewport.setPointerCapture(e.pointerId);
});
viewport.addEventListener('pointermove', (e) => {
  if (is3DMode || is360Mode || !isDragging) return;
  translateX = e.clientX - dragStartX; translateY = e.clientY - dragStartY; applyTransform();
});
viewport.addEventListener('pointerup', () => { isDragging = false; });
viewport.addEventListener('pointercancel', () => { isDragging = false; });

function buildResolvedSvgString() {
  const clone = svg.cloneNode(true);
  const cs = getComputedStyle(svg);
  const vars = [
    '--map-bg', '--map-frame', '--map-lawn', '--map-lawn-stroke', '--map-road',
    '--map-road-edge', '--map-highway', '--map-bldg', '--map-bldg-stroke',
    '--map-bldg-missing', '--map-bldg-missing-stroke', '--map-bldg-shadow',
    '--map-text', '--map-title', '--map-pin', '--map-pin-dark', '--map-route',
    '--map-route-glow', '--map-edge', '--map-badge-bg', '--map-badge-stroke',
    '--map-badge-text', '--map-missing-text', '--map-grid', '--map-hatch'
  ];
  clone.setAttribute('width', '900'); clone.setAttribute('height', '1200');
  if (svg.classList.contains('sketch-filter-active')) {
    clone.querySelectorAll('.sketch-layer').forEach((el) => el.setAttribute('filter', 'url(#ink-wobble)'));
  }
  let str = new XMLSerializer().serializeToString(clone);
  vars.forEach((v) => {
    const val = cs.getPropertyValue(v).trim();
    if (val) str = str.split(`var(${v})`).join(val);
  });
  return str;
}

document.getElementById('btn-export-svg').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([buildResolvedSvgString()], { type: 'image/svg+xml;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'presidency-campus-navigation.svg'; a.click();
  URL.revokeObjectURL(url);
});
document.getElementById('btn-export-png').addEventListener('click', () => {
  if (is3DMode) {
    canvas3D.toBlob((b) => {
      const pngUrl = URL.createObjectURL(b);
      const a = document.createElement('a'); a.href = pngUrl; a.download = 'presidency-campus-3d.png'; a.click();
      URL.revokeObjectURL(pngUrl);
    }, 'image/png');
    return;
  }
  const img = new Image();
  const url = URL.createObjectURL(new Blob([buildResolvedSvgString()], { type: 'image/svg+xml;charset=utf-8' }));
  img.onload = () => {
    const canvas = document.createElement('canvas'); canvas.width = 1800; canvas.height = 2400;
    canvas.getContext('2d').drawImage(img, 0, 0, 1800, 2400); URL.revokeObjectURL(url);
    canvas.toBlob((b) => {
      const pngUrl = URL.createObjectURL(b);
      const a = document.createElement('a'); a.href = pngUrl; a.download = 'presidency-campus-navigation.png'; a.click();
      URL.revokeObjectURL(pngUrl);
    }, 'image/png');
  };
  img.src = url;
});

// Boot
initDefaultGraph();
refreshAllSelectors();
selectStart.value = '';
selectEnd.value = '';
distA.value = 'entrance';
distB.value = 'management';
renderGraphOverlays();
runSelectedRoute();
window.addEventListener('resize', fitSvg);
setTimeout(fitSvg, 50);

const btnGpsLocate = document.getElementById('btn-gps-locate');
const gpsStatusPill = document.getElementById('gps-status-pill');
let lastGpsUiKey = '';

if (gpsStatusPill) {
  gpsStatusPill.addEventListener('pointerdown', (e) => e.stopPropagation());
  gpsStatusPill.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    e.stopPropagation();
    if (btn.id === 'gps-btn-stop') {
      gpsTracker.stop();
    } else if (btn.id === 'gps-btn-retry' || btn.id === 'gps-btn-live') {
      gpsTracker.startLive();
    } else if (btn.id === 'gps-btn-demo') {
      gpsTracker.startDemoWalk(currentJourney?.outdoor?.path || []);
    } else if (btn.id === 'gps-btn-set-start') {
      if (!currentGpsState?.nearestNode) return;
      clearRoomEndpoint('start', currentGpsState.nearestNode.id);
      switchSidebarTab('route');
      runSelectedRoute();
      if (!selectEnd.value) selectEnd.focus();
    }
  });
}

function renderGpsOverlay(gps) {
  currentGpsState = gps;
  if (btnGpsLocate) {
    btnGpsLocate.classList.toggle('btn-primary', Boolean(gps?.active));
    btnGpsLocate.classList.toggle('btn-outline', !gps?.active);
    btnGpsLocate.textContent = gps?.active ? '📍 GPS On' : '📍 GPS';
  }

  if (layerGpsMarker) layerGpsMarker.innerHTML = '';

  if (!gps || !gps.active) {
    lastGpsUiKey = '';
    if (gpsStatusPill) gpsStatusPill.classList.add('hidden');
    return;
  }

  if (gpsStatusPill) {
    gpsStatusPill.classList.remove('hidden');
    if (gps.mode === 'waiting') {
      const key = 'waiting';
      if (lastGpsUiKey !== key) {
        lastGpsUiKey = key;
        gpsStatusPill.innerHTML = `
          <div class="gps-status-top">
            <strong>📍 ${gps.message}</strong>
            <button type="button" id="gps-btn-stop" class="chatbot-icon-btn">✕</button>
          </div>
          <div class="gps-status-actions">
            <button type="button" id="gps-btn-demo" class="chip-btn">Demo Walk on Campus</button>
          </div>
        `;
      }
    } else if (gps.mode === 'error') {
      const key = `error:${gps.error}`;
      if (lastGpsUiKey !== key) {
        lastGpsUiKey = key;
        gpsStatusPill.innerHTML = `
          <div class="gps-status-top">
            <strong style="color:var(--amber);">📍 GPS Notice</strong>
            <button type="button" id="gps-btn-stop" class="chatbot-icon-btn">✕</button>
          </div>
          <div style="color:var(--muted);">${gps.error}</div>
          <div class="gps-status-actions">
            <button type="button" id="gps-btn-retry" class="chip-btn">Retry Live GPS</button>
            <button type="button" id="gps-btn-demo" class="chip-btn active">Simulate Campus Walk</button>
          </div>
        `;
      }
    } else {
      const key = `fix:${gps.mode}:${gps.onCampus}:${gps.nearestNode?.id || ''}`;
      if (lastGpsUiKey !== key) {
        lastGpsUiKey = key;
        gpsStatusPill.innerHTML = `
          <div class="gps-status-top">
            <span class="badge ${gps.mode === 'demo' ? 'badge-amber' : 'badge-green'}">${gps.mode === 'demo' ? 'DEMO GPS WALK' : 'LIVE KALMAN GPS'}</span>
            <button type="button" id="gps-btn-stop" class="chatbot-icon-btn">Stop</button>
          </div>
          <div id="gps-coords-text" class="gps-status-coords"></div>
          <div id="gps-near-text" style="color:var(--muted);"></div>
          <div class="gps-status-actions">
            ${gps.onCampus ? `<button type="button" id="gps-btn-set-start" class="chip-btn active">Use ${gps.nearestNode.block || gps.nearestNode.name} as Start</button>` : ''}
            ${gps.mode === 'live' ? '<button type="button" id="gps-btn-demo" class="chip-btn">Demo Walk</button>' : '<button type="button" id="gps-btn-live" class="chip-btn">Use Real GPS</button>'}
          </div>
        `;
      }
      const coordsEl = gpsStatusPill.querySelector('#gps-coords-text');
      const nearEl = gpsStatusPill.querySelector('#gps-near-text');
      if (coordsEl) {
        coordsEl.textContent = `${gps.lat.toFixed(6)}, ${gps.lon.toFixed(6)} · ±${gps.accuracy} m`;
      }
      if (nearEl) {
        nearEl.innerHTML = gps.onCampus
          ? `Near <strong>${gps.nearestNode.name}</strong> (${gps.nearestMeters} m)`
          : `Off campus · ${(gps.nearestMeters / 1000).toFixed(2)} km to ${gps.nearestNode.block}`;
      }
    }
  }

  // Draw pulsing blue "You Are Here" GPS marker on the 2D SVG map
  if (layerGpsMarker && gps.onCampus && Number.isFinite(gps.svgX) && Number.isFinite(gps.svgY)) {
    const rPx = Math.max(8, Math.min(48, (gps.accuracy || 6) / MAP_SCALE_METERS_PER_PX));
    const accRing = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    accRing.setAttribute('cx', gps.svgX);
    accRing.setAttribute('cy', gps.svgY);
    accRing.setAttribute('r', rPx);
    accRing.setAttribute('fill', 'rgba(56, 189, 248, 0.16)');
    accRing.setAttribute('stroke', 'rgba(56, 189, 248, 0.6)');
    accRing.setAttribute('stroke-width', '1');

    const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    pulse.setAttribute('cx', gps.svgX);
    pulse.setAttribute('cy', gps.svgY);
    pulse.setAttribute('r', '7');
    pulse.setAttribute('fill', 'none');
    pulse.setAttribute('stroke', '#38bdf8');
    pulse.setAttribute('stroke-width', '2');
    pulse.setAttribute('class', 'gps-pulse-circle');

    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', gps.svgX);
    dot.setAttribute('cy', gps.svgY);
    dot.setAttribute('r', '5.5');
    dot.setAttribute('fill', '#0284c7');
    dot.setAttribute('stroke', '#ffffff');
    dot.setAttribute('stroke-width', '2');

    layerGpsMarker.append(accRing, pulse, dot);
  }
}

const gpsTracker = new CampusGpsTracker(() => graph, renderGpsOverlay);

if (btnGpsLocate) {
  btnGpsLocate.addEventListener('click', () => {
    if (gpsTracker.isActive()) gpsTracker.stop();
    else gpsTracker.startLive();
  });
}

const chatbotRoot = document.getElementById('campus-chatbot-root');
if (chatbotRoot) {
  new CampusChatbot(chatbotRoot, {
    getGraph: () => graph,
    setRoomEndpoint,
    clearRoomEndpoint,
    runSelectedRoute,
    openBuildingInspector,
    switchSidebarTab,
    getGpsState: () => currentGpsState,
    getLiveTimeInfo: () => getCurrentLiveTimeInfo(),
    startLiveGps: () => gpsTracker.startLive(),
    startDemoGps: () => gpsTracker.startDemoWalk(currentJourney?.outdoor?.path || []),
    stopGps: () => gpsTracker.stop(),
    getCurrentEndpoints: () => ({
      startId: selectStart.value,
      endId: selectEnd.value,
      fromRoom: activeFromRoom,
      toRoom: activeToRoom
    }),
    switchToView: (styleName) => {
      const btn = document.querySelector(`.style-btn[data-style="${styleName}"]`);
      if (btn) btn.click();
    }
  });
}

// --- Official Live UTC -> Bengaluru IST Time Sync ---
const liveTimeSync = {
  offsetMs: 0,
  source: 'local-utc',
  syncedOnce: false
};
let dayPreviewOverride = false;
let manualRushOverride = false;

function getCurrentLiveTimeInfo() {
  return {
    ...getIstTimeInfo(Date.now() + liveTimeSync.offsetMs),
    source: liveTimeSync.source
  };
}

function updateLiveTimeUI() {
  const info = getCurrentLiveTimeInfo();
  const clockEl = document.getElementById('campus-live-clock');
  if (clockEl) {
    clockEl.textContent = `Live: ${info.istFormatted} (${info.source})`;
  }
  const rushBadge = document.getElementById('campus-live-rush-badge');
  if (rushBadge) {
    rushBadge.textContent = info.campusRushMode === 'lunch'
      ? 'Lunch Rush Now'
      : info.campusRushMode === 'break'
        ? 'Break Rush Now'
        : 'Normal Flow Now';
  }
  const libEl = document.getElementById('live-status-lib');
  if (libEl) libEl.textContent = `· ${info.libraryStatus}`;
  const busEl = document.getElementById('live-status-bus');
  if (busEl) busEl.textContent = `· ${info.transportStatus}`;
  const spEl = document.getElementById('live-status-sports');
  if (spEl) spEl.textContent = `· ${info.sportsStatus}`;

  const btnSun = document.getElementById('btn-3d-sun');
  if (!dayPreviewOverride) {
    campus3D.setSunHour(info.istHourDecimal);
    if (btnSun) {
      const icon = info.sunMood === 'night' ? '🌙' : info.sunMood === 'sunset' ? '🌅' : '☀️';
      btnSun.textContent = `${icon} ${info.istShort}`;
      btnSun.classList.remove('active');
    }
  } else if (btnSun) {
    btnSun.textContent = '☀️ Day Preview';
    btnSun.classList.add('active');
  }

  if (!manualRushOverride && info.campusRushMode !== rushMode) {
    applyBtechRushPreset(info.campusRushMode);
  }
}

async function syncOfficialTimeFromServer() {
  try {
    const t0 = Date.now();
    const res = await fetch('./api/time', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const rtt = Date.now() - t0;
    if (Number.isFinite(data.utcMs)) {
      liveTimeSync.offsetMs = data.utcMs + Math.round(rtt / 2) - Date.now();
      liveTimeSync.source = data.source || 'nist.gov (UTC)';
      liveTimeSync.syncedOnce = true;
      updateLiveTimeUI();
    }
  } catch {}
}

const btn3DSun = document.getElementById('btn-3d-sun');
if (btn3DSun) {
  btn3DSun.addEventListener('click', () => {
    dayPreviewOverride = !dayPreviewOverride;
    if (dayPreviewOverride) {
      campus3D.setSunHour(12.5);
    }
    updateLiveTimeUI();
  });
}

['btn-break-rush', 'btn-crowd-break', 'btn-crowd-lunch', 'btn-crowd-clear'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('click', () => {
      manualRushOverride = true;
    }, { capture: true });
  }
});

updateLiveTimeUI();
syncOfficialTimeFromServer();
setInterval(updateLiveTimeUI, 30 * 1000);
setInterval(syncOfficialTimeFromServer, 5 * 60 * 1000);
