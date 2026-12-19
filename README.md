# Presidency University Campus Navigation

A web-based campus map and pathfinder for Presidency University, Bengaluru, built as a DSA project using Dijkstra's algorithm and BFS on a campus graph.

## How the Graph & Routing Work

The campus is modeled as a weighted undirected graph (`V = 37` buildings/landmarks and `E = 91` walkable paths) inside `js/campus-data.js` and `js/campus-graph.js`:

- **Dijkstra's algorithm** computes the shortest walking path in meters and dynamically shifts around crowded walkways when crowd mode or break-rush is turned on.
- **BFS** finds an alternate path based on the fewest hops/turns.
- **Indoor room routing** (`js/room-router.js`, `js/block-floors.js`) parses room codes like `MT03`, `DIV01`, `DGL01`, `PT03`, or `E201`, maps them to their block and floor, and lets you switch between Stairs and Lift.

## Main Features

- **2D Map**: Interactive SVG campus graph with Dijkstra vs. BFS comparison, a full distance matrix, crowd simulation, and support for adding temporary places/paths.
- **3D View**: Three.js scene loading `assets/presidency_university.glb` with clickable building floor cards, animated route lines, Fly Route / Walk View camera controls, and IST-synced lighting.
- **360° Tour**: Cube-map panorama walkthrough synced step-by-step with the selected Dijkstra or BFS route.
- **Live GPS & Campus Assistant**: Browser geolocation smoothed with a Kalman filter (`js/gps-tracker.js`), plus a helper chatbot for routes, room lookup, library/shuttle timings, and university links (works offline/locally, or with Gemini when configured).

## Project Layout

```text
├── assets/
│   └── presidency_university.glb
├── js/
│   ├── campus-graph.js      # Graph class, Dijkstra, and BFS
│   ├── campus-data.js       # 37 vertices, 91 edges, GPS coordinates
│   ├── room-router.js       # Room code parser & multi-floor routing
│   ├── block-floors.js      # Building floor directories & lift/stairs info
│   ├── campus-3d.js         # Three.js 3D viewer and path rendering
│   ├── campus-chatbot.js    # Route, GPS, and FAQ assistant
│   ├── campus-knowledge.js  # Timings, university links, and 360° scenes
│   ├── gps-tracker.js       # Geolocation tracking + Kalman filter
│   ├── unit-tests.js        # Graph, routing, and schedule test cases
│   └── app.js               # Main UI wiring, 2D SVG map, and 360° tour
├── tests/
│   └── campus-graph.test.mjs
├── server.js                # Node HTTP server, /api/time, and /api/chat
├── index.html
└── styles.css
```

## Running Locally

Requires **Node.js 18+** (no external packages to install).

```bash
npm start
```

Then open `http://localhost:5175` in your browser.

### Optional: Gemini AI in the Chatbot

Copy `.env.example` to `.env` and add your API key:

```env
GEMINI_API_KEY=your_key_here
```

Without a key, routing, room lookup, GPS, and all built-in campus FAQs still work locally.

## Running Tests

```bash
npm test
```

Runs the 14 unit tests in `tests/campus-graph.test.mjs`.
