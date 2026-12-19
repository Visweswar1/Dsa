/**
 * Campus Navigation System — Weighted Undirected Graph Data Structure
 * Supports:
 *  - addLocation(node)        -> Add vertex
 *  - connectLocations(u,v,w)  -> Add/update weighted edge (meters)
 *  - bfs(start, end)          -> Breadth-First Search (fewest hops) + trace
 *  - dijkstra(start, end)     -> Dijkstra's Shortest-Path (min meters) + trace
 */

export class CampusGraph {
  constructor() {
    this.vertices = new Map(); // id -> vertex metadata
    this.adj = new Map();      // id -> Array<{ to, weight, source }>
    this.edgeCrowds = new Map(); // edgeKey -> { u, v, level: 1 | 2 }
  }

  edgeKey(u, v) {
    return u < v ? `${u}::${v}` : `${v}::${u}`;
  }

  setEdgeCrowd(u, v, level = 0) {
    if (!this.vertices.has(u) || !this.vertices.has(v) || u === v) return false;
    const edge = (this.adj.get(u) || []).find((e) => e.to === v);
    if (!edge) return false;
    const key = this.edgeKey(u, v);
    const lvl = Number(level) || 0;
    if (lvl <= 0) {
      this.edgeCrowds.delete(key);
    } else {
      this.edgeCrowds.set(key, { u, v, level: lvl >= 2 ? 2 : 1 });
    }
    return true;
  }

  getEdgeCrowd(u, v) {
    return this.edgeCrowds.get(this.edgeKey(u, v))?.level || 0;
  }

  getCrowdedEdges() {
    return Array.from(this.edgeCrowds.values());
  }

  clearAllCrowds() {
    this.edgeCrowds.clear();
  }

  getEffectiveWeight(u, v, baseWeight) {
    const level = this.getEdgeCrowd(u, v);
    const penalty = level === 2 ? 240 : level === 1 ? 90 : 0;
    return {
      baseWeight,
      penalty,
      weight: baseWeight + penalty,
      crowdLevel: level
    };
  }

  addLocation(node) {
    if (this.vertices.has(node.id)) return false;
    this.vertices.set(node.id, { ...node });
    this.adj.set(node.id, []);
    return true;
  }

  updateBlock(id, blockCode) {
    const node = this.vertices.get(id);
    if (!node) return false;
    node.block = blockCode.trim() || node.block;
    return true;
  }

  connectLocations(u, v, weight, source = 'Custom') {
    if (!this.vertices.has(u) || !this.vertices.has(v) || u === v) return false;
    const w = Math.max(1, Math.round(Number(weight) || 1));
    const upsert = (a, b) => {
      const list = this.adj.get(a);
      const existing = list.find((e) => e.to === b);
      if (existing) {
        existing.weight = w;
        existing.source = source;
      } else {
        list.push({ to: b, weight: w, source });
      }
    };
    upsert(u, v);
    upsert(v, u);
    return true;
  }

  getEdges() {
    const seen = new Set();
    const edges = [];
    for (const [u, neighbors] of this.adj.entries()) {
      for (const { to: v, weight, source } of neighbors) {
        const key = u < v ? `${u}::${v}` : `${v}::${u}`;
        if (!seen.has(key)) {
          seen.add(key);
          edges.push({ u, v, weight, source });
        }
      }
    }
    return edges;
  }

  /**
   * Breadth-First Search (BFS): finds route with minimum number of hops.
   */
  bfs(startId, endId) {
    if (!this.vertices.has(startId) || !this.vertices.has(endId)) return null;
    if (startId === endId) {
      return { path: [startId], hops: [], totalDistance: 0, visitedOrder: [startId], steps: 1 };
    }

    const queue = [startId];
    const visited = new Set([startId]);
    const parent = new Map();
    const visitedOrder = [];

    while (queue.length > 0) {
      const curr = queue.shift();
      visitedOrder.push(curr);
      if (curr === endId) break;

      for (const { to } of this.adj.get(curr) || []) {
        if (!visited.has(to)) {
          visited.add(to);
          parent.set(to, curr);
          queue.push(to);
        }
      }
    }

    if (!parent.has(endId)) return null;
    const path = [];
    for (let cur = endId; cur !== undefined; cur = parent.get(cur)) {
      path.unshift(cur);
    }
    return {
      ...this._buildRouteDetails(path),
      visitedOrder,
      steps: visitedOrder.length
    };
  }

  /**
   * Dijkstra's Shortest-Path Algorithm: finds route with minimum total meters.
   */
  dijkstra(startId, endId) {
    if (!this.vertices.has(startId) || !this.vertices.has(endId)) return null;
    if (startId === endId) {
      return { path: [startId], hops: [], totalDistance: 0, visitedOrder: [startId], relaxations: 0 };
    }

    const dist = new Map();
    const parent = new Map();
    const unvisited = new Set();
    const visitedOrder = [];
    let relaxations = 0;

    for (const id of this.vertices.keys()) {
      dist.set(id, Infinity);
      unvisited.add(id);
    }
    dist.set(startId, 0);

    while (unvisited.size > 0) {
      let u = null;
      let best = Infinity;
      for (const id of unvisited) {
        if (dist.get(id) < best) {
          best = dist.get(id);
          u = id;
        }
      }
      if (u === null || best === Infinity) break;
      unvisited.delete(u);
      visitedOrder.push(u);
      if (u === endId) break;

      for (const { to: v, weight } of this.adj.get(u) || []) {
        if (!unvisited.has(v)) continue;
        const { weight: effWeight } = this.getEffectiveWeight(u, v, weight);
        const alt = dist.get(u) + effWeight;
        if (alt < dist.get(v)) {
          dist.set(v, alt);
          parent.set(v, u);
          relaxations++;
        }
      }
    }

    if (!parent.has(endId)) return null;
    const path = [];
    for (let cur = endId; cur !== undefined; cur = parent.get(cur)) {
      path.unshift(cur);
    }
    return {
      ...this._buildRouteDetails(path),
      visitedOrder,
      relaxations
    };
  }

  _buildRouteDetails(path) {
    const hops = [];
    let totalDistance = 0;
    let effectiveCost = 0;
    let crowdedHops = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      const edge = (this.adj.get(from) || []).find((e) => e.to === to);
      const baseWeight = edge ? edge.weight : 0;
      const source = edge ? edge.source : 'Custom';
      const { penalty, weight: effWeight, crowdLevel } = this.getEffectiveWeight(from, to, baseWeight);
      if (crowdLevel > 0) crowdedHops++;
      totalDistance += baseWeight;
      effectiveCost += effWeight;
      hops.push({
        from,
        to,
        weight: baseWeight,
        effectiveWeight: effWeight,
        penalty,
        crowdLevel,
        source
      });
    }
    return {
      path,
      hops,
      totalDistance,
      effectiveCost,
      totalPenalty: effectiveCost - totalDistance,
      crowdedHops
    };
  }
}

export const ALGORITHM_SOURCE_SNIPPET = `class CampusGraph {
  addLocation(node) {
    this.vertices.set(node.id, node);
    this.adj.set(node.id, []);
  }

  connectLocations(u, v, meters) {
    this.adj.get(u).push({ to: v, weight: meters });
    this.adj.get(v).push({ to: u, weight: meters });
  }

  // Fewest hops (Unweighted shortest path) - O(V + E)
  bfs(start, end) {
    const queue = [start], visited = new Set([start]), parent = new Map();
    while (queue.length) {
      const curr = queue.shift();
      if (curr === end) break;
      for (const { to } of this.adj.get(curr)) {
        if (!visited.has(to)) {
          visited.add(to);
          parent.set(to, curr);
          queue.push(to);
        }
      }
    }
    return reconstructPath(parent, end);
  }

  // Minimum distance in meters - O(V^2 + E) / O((V + E) log V)
  dijkstra(start, end) {
    const dist = new Map(), parent = new Map(), unvisited = new Set(this.vertices.keys());
    for (const id of unvisited) dist.set(id, Infinity);
    dist.set(start, 0);
    while (unvisited.size) {
      const u = minDistVertex(unvisited, dist);
      unvisited.delete(u);
      if (u === end) break;
      for (const { to: v, weight } of this.adj.get(u)) {
        if (dist.get(u) + weight < dist.get(v)) {
          dist.set(v, dist.get(u) + weight);
          parent.set(v, u);
        }
      }
    }
    return reconstructPath(parent, end);
  }
}`;


export const PROBLEM_SOLVING_APPROACH = {
  problemStatement:
    'Physical campus boards omit 12+ buildings (Blocks D–U, Library 1F, Courts), room codes (MT03, DIV01) hide floor levels, and visitors lack shortest walking distance in meters plus combined indoor-outdoor guidance.',
  dataStructure:
    'Weighted Undirected Graph stored via Adjacency List (Map<id, Array<{ to, weight, source }>> + Map<id, Vertex>). Chosen over an Adjacency Matrix because campus paths are sparse (|V| = 37, |E| = 91), reducing memory from O(V²) to O(V + E) and speeding neighbor traversal.',
  algorithms: [
    {
      name: "Dijkstra's Algorithm (Shortest Path · Min Meters)",
      summary:
        'Greedily selects the unvisited vertex u with smallest dist[u] and relaxes neighbor edges whenever dist[u] + w < dist[v], guaranteeing minimum total walking meters.'
    },
    {
      name: 'Breadth-First Search / BFS (Fewest Hops)',
      summary:
        'Uses a FIFO queue to explore the graph level-by-level, guaranteeing the route with the minimum number of edge hops/turns.'
    },
    {
      name: 'Hybrid Room-Code + GPS Kalman Pipeline',
      summary:
        'Parses room tokens (MT03 → M Block 3F) in O(1), adds indoor exit/entry (12 m + 15 m/floor) to outdoor Dijkstra/BFS paths, and smooths live GPS lat/lon via a 2D Kalman filter.'
    }
  ]
};

export const COMPLEXITY_ROWS = [
  { operation: 'Build Graph (Adjacency List)', time: 'O(V + E)', space: 'O(V + E)', reason: 'Inserts |V| = 37 vertices and 2|E| = 182 undirected edge entries into Maps.' },
  { operation: 'addLocation(node)', time: 'O(1) avg', space: 'O(1)', reason: 'Hash-map insertion into vertices and empty adjacency bucket.' },
  { operation: 'connectLocations(u, v, w)', time: 'O(deg(u) + deg(v))', space: 'O(1)', reason: 'Appends or updates symmetric edge entries (bounded O(1) avg on sparse graph).' },
  { operation: 'bfs(start, end)', time: 'O(V + E)', space: 'O(V)', reason: 'Visits each vertex and adjacency edge once using queue, visited Set, and parent Map.' },
  { operation: 'dijkstra(start, end)', time: 'O(V² + E)', space: 'O(V)', reason: 'Linear min-extract over unvisited Set + edge relaxations (O((V+E) log V) with min-heap).' },
  { operation: 'parseRoomCode & Haversine', time: 'O(1)', space: 'O(1)', reason: 'Fixed regex token parse and closed-form trigonometric GPS formula.' }
];

export const VIVA_QA = [
  {
    q: 'Why choose an Adjacency List over an Adjacency Matrix?',
    a: 'With V = 37 buildings/landmarks and E = 91 paths (~4.9 edges per location), an adjacency list uses O(V + E) space and visits only real neighbors, whereas a 37×37 matrix wastes O(V²) memory on mostly empty entries.'
  },
  {
    q: 'When would you prefer Dijkstra over BFS?',
    a: 'Dijkstra minimizes total walking distance in weighted meters (e.g. 410 m vs 455 m). BFS ignores edge weights and minimizes only the number of intermediate stops/hops.'
  },
  {
    q: 'Does Dijkstra work if edge weights were negative?',
    a: 'No—Dijkstra assumes non-negative edge weights because settled vertices are never revisited. Campus distances are always positive (> 0 m), so Dijkstra is guaranteed optimal.'
  },
  {
    q: 'How are indoor rooms like MT03 and DIV01 integrated?',
    a: 'Room codes parse in O(1) to block + floor number; the router computes outdoor meters from start block to destination block via Dijkstra, then adds vertical floor travel (lift/stairs).'
  }
];
