const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 5175;
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = __dirname;
const ENV_PATH = path.join(ROOT, '.env');
const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

let knowledgeModCache = null;
async function getKnowledgeModule() {
  if (knowledgeModCache) return knowledgeModCache;
  try {
    knowledgeModCache = await import('./js/campus-knowledge.js');
  } catch {}
  return knowledgeModCache;
}

async function getOfficialKnowledgeText() {
  const mod = await getKnowledgeModule();
  return typeof mod?.formatOfficialKnowledgePrompt === 'function'
    ? mod.formatOfficialKnowledgePrompt()
    : '';
}

const timeSyncState = {
  offsetMs: 0,
  source: 'system-utc',
  lastSyncAt: 0,
  inflight: null
};

async function fetchOfficialUtcSample() {
  const sources = [
    {
      label: 'nist.gov (Official UTC)',
      probe: async () => {
        const res = await fetch('https://www.nist.gov/', { method: 'HEAD', signal: AbortSignal.timeout(2200) });
        const d = res.headers.get('date');
        const ms = d ? Date.parse(d) : NaN;
        return Number.isFinite(ms) ? ms : null;
      }
    },
    {
      label: 'cloudflare.com (UTC)',
      probe: async () => {
        const res = await fetch('https://cloudflare.com/cdn-cgi/trace', { signal: AbortSignal.timeout(2200) });
        const txt = await res.text();
        const m = txt.match(/ts=([0-9.]+)/);
        const ms = m ? Math.round(parseFloat(m[1]) * 1000) : NaN;
        return Number.isFinite(ms) ? ms : null;
      }
    },
    {
      label: 'google.com (UTC)',
      probe: async () => {
        const res = await fetch('https://www.google.com/', { method: 'HEAD', signal: AbortSignal.timeout(2200) });
        const d = res.headers.get('date');
        const ms = d ? Date.parse(d) : NaN;
        return Number.isFinite(ms) ? ms : null;
      }
    }
  ];

  for (const s of sources) {
    try {
      const t0 = Date.now();
      const utcMs = await s.probe();
      const rtt = Date.now() - t0;
      if (utcMs && Number.isFinite(utcMs)) {
        return { offsetMs: utcMs + Math.round(rtt / 2) - Date.now(), source: s.label };
      }
    } catch {}
  }
  return { offsetMs: 0, source: 'system-utc' };
}

async function getLiveOfficialTime() {
  const now = Date.now();
  if (now - timeSyncState.lastSyncAt > 5 * 60 * 1000) {
    if (!timeSyncState.inflight) {
      timeSyncState.inflight = fetchOfficialUtcSample()
        .then((res) => {
          timeSyncState.offsetMs = res.offsetMs;
          timeSyncState.source = res.source;
          timeSyncState.lastSyncAt = Date.now();
        })
        .finally(() => {
          timeSyncState.inflight = null;
        });
    }
    await timeSyncState.inflight;
  }

  const utcMs = Date.now() + timeSyncState.offsetMs;
  const mod = await getKnowledgeModule();
  const info = typeof mod?.getIstTimeInfo === 'function'
    ? mod.getIstTimeInfo(utcMs)
    : { utcMs, utcIso: new Date(utcMs).toISOString() };
  return { ...info, source: timeSyncState.source };
}

function loadEnvFile() {
  if (!fs.existsSync(ENV_PATH)) return {};
  const out = {};
  const lines = fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

function getGeminiApiKey() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return process.env.GEMINI_API_KEY.trim();
  }
  const env = loadEnvFile();
  return (env.GEMINI_API_KEY || '').trim();
}

function saveGeminiApiKey(newKey) {
  const cleaned = String(newKey || '').trim().replace(/[\r\n]/g, '');
  let lines = [];
  if (fs.existsSync(ENV_PATH)) {
    lines = fs.readFileSync(ENV_PATH, 'utf8')
      .split(/\r?\n/)
      .filter((l) => !/^\s*GEMINI_API_KEY\s*=/.test(l) && l.trim() !== '');
  }
  if (cleaned) {
    lines.push(`GEMINI_API_KEY=${cleaned}`);
  }
  fs.writeFileSync(ENV_PATH, lines.join('\n') + (lines.length ? '\n' : ''), { encoding: 'utf8', mode: 0o600 });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary'
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function buildSystemInstruction(campusSnapshot, currentState, officialKnowledge = '', liveTime = null) {
  const nodesText = (campusSnapshot?.nodes || [])
    .map((n) => `- id="${n.id}" | block="${n.block}" | name="${n.name}" | coords=(${n.lat ?? '?'}, ${n.lon ?? '?'})${n.note ? ` | info="${n.note}"` : ''}${n.floorsSummary ? ` | floors: ${n.floorsSummary}` : ''}`)
    .join('\n');

  const edgesText = (campusSnapshot?.edges || [])
    .map((e) => `- ${e.u} <-> ${e.v} : ${e.weight} m`)
    .join('\n');

  const stateLine = JSON.stringify({
    startId: currentState?.startId || '',
    endId: currentState?.endId || '',
    fromRoom: currentState?.fromRoom || null,
    toRoom: currentState?.toRoom || null,
    lastContextVertexId: currentState?.lastContextVertexId || null,
    gps: currentState?.gps || null
  });

  return `You are the official AI Campus Assistant for Presidency University (Itgalpura, Rajanakunte, Bengaluru), embedded inside its interactive 2D & 3D Campus Navigation web app.

STRICT DATA GROUNDING RULES:
1. ONLY use facts, block IDs, room codes, floor layouts, and walkway distances provided below. NEVER invent buildings, rooms, or walking distances.
2. When the user wants directions or distances between two places, or to/from a place, set the appropriate "action" and valid node IDs from the list below so the app's exact Dijkstra/BFS graph engine computes and highlights the live path on the 2D & 3D map.
3. Understand aliases: "M Block" / "SOM" / "MBA" = "management"; "Gate" / "Gate 1" / "Main Gate" = "entrance"; "NVIDIA labs" = "dblock"; "Food" / "Canteen" = "cafeteria" or "foodhub"; "Gym" = "lblock"; "Library" = "library" (M Block 1F; also E Block 2F Law Lib, S Block 5F Law Lib); "Law" = "law"; "Design" / "UB" = "design"; "Commerce" = "commerce"; "Media" = "media"; "Engineering" / "SoE" = "engineering"; "Registrar" / "HR-2" = "registrar".
4. Room code patterns:
   - M Block: MG01..15 (GF), MF01..15 / M-1F-LIB (1F), MS01..15 (2F), MT01..15 (3F), MIV01..15 (4F)
   - D Block: DGL01..03 / NVIDIA LABS (GF), DI01..12 (1F), DII01..12 (2F), DIII01..12 (3F), DIV01..12 (4F)
   - E Block: EG (GF), EI / E1xx (1F), EII / E2xx (2F), EIII / E3xx (3F), EIV / E4xx / CRDI (4F)
   - F Block: FG (GF), FI / F1xx (1F), FII / F2xx (2F), FIII / F3xx (3F), FIV / F4xx (4F)
   - L Block: L0xx (GF), L1xx (1F), L2xx / HOD (2F), L3xx (3F), L4xx (4F), L5xx / GYM (5F)
5. Follow-up handling:
   - If the user only states a destination (e.g. "To D block") AND current state startId is empty (""), use action="ask_start" with endId set so the app asks where they are starting from (do NOT assume entrance unless they say Gate).
   - If the user says "From <place>" (e.g. "From management") and endId is already active in currentState (e.g. "dblock"), set action="route", startId=<new start>, endId=<currentState.endId>, preserve endRoom/floor if already chosen.
   - If the user only says a floor (e.g. "4th floor"), use endId = lastContextVertexId or currentState.endId or currentState.startId, set floorNum = 4, and action = "floor_info" (or "ask_start" if they were building a destination without a start).

    - If the user asks "locate me", "where am I?", "track my GPS", or "route from my current location to <X>", set action="locate_gps" (and endId / endRoom if destination <X> is specified).
    - If the user asks about campus timings (library, buses, shuttles, sports, B.Tech 3rd yr breaks), helplines, hostels, medical center/wheelchairs, Deans/leadership, CoEs, placements, clubs, labs, or student portals, or asks "what time is it" / "is X open right now", use BOTH the CURRENT LIVE UTC->IST TIME below and the verified OFFICIAL PRESIDENCY UNIVERSITY WEBSITE FACTS.

CURRENT LIVE OFFICIAL UTC -> BENGALURU IST TIME:
${liveTime ? `Source: ${liveTime.source} | IST: ${liveTime.istFormatted} | UTC: ${liveTime.utcIso} | Library: ${liveTime.libraryStatus} | Transport: ${liveTime.transportStatus} | Medical: ${liveTime.medicalStatus} | Sports: ${liveTime.sportsStatus} | Rush: ${liveTime.campusRushMode}` : 'Not synced'}

OFFICIAL PRESIDENCY UNIVERSITY WEBSITE FACTS (VERIFIED):
${officialKnowledge || '(none)'}

CURRENT LIVE MAP STATE:
${stateLine}

PRESIDENCY UNIVERSITY LOCATIONS (NODES):
${nodesText}

WALKWAY NETWORK DISTANCES (UNDIRECTED WEIGHTED EDGES IN METERS):
${edgesText}

RESPONSE FORMAT:
Respond ONLY with a valid JSON object matching this exact schema (no markdown fences):
{
  "action": "route" | "ask_start" | "ask_destination" | "floor_info" | "building_info" | "room_info" | "locate_gps" | "answer_only",
  "startId": string | null,
  "startRoom": string | null,
  "endId": string | null,
  "endRoom": string | null,
  "floorNum": number | null,
  "algo": "dijkstra" | "bfs",
  "replyText": string
}
IMPORTANT FOR replyText:
- When action is "route" or "floor_info", keep replyText to ONE brief friendly sentence (e.g. "Highlighting the shortest route from M Block to D Block (4th Floor).") and NEVER approximate meter numbers or intermediate stops—the app renders the exact Dijkstra/BFS meters and hop chain immediately below your message.
- Only cite specific meter distances or paths when action is "answer_only", using exact summed edge weights from WALKWAY NETWORK DISTANCES.`;
}

async function callGeminiApi(apiKey, payload) {
  const { message, history = [], campusSnapshot = {}, currentState = {} } = payload;
  const [officialKnowledge, liveTime] = await Promise.all([
    getOfficialKnowledgeText(),
    getLiveOfficialTime()
  ]);
  const systemInstruction = buildSystemInstruction(campusSnapshot, currentState, officialKnowledge, liveTime);

  const contents = [];
  for (const turn of (Array.isArray(history) ? history.slice(-8) : [])) {
    if (!turn || !turn.text) continue;
    contents.push({
      role: turn.role === 'model' ? 'model' : 'user',
      parts: [{ text: String(turn.text).slice(0, 1200) }]
    });
  }
  contents.push({
    role: 'user',
    parts: [{ text: String(message || '').slice(0, 1200) }]
  });

  const modelsToTry = [DEFAULT_GEMINI_MODEL, 'gemini-3.1-flash-lite-preview', 'gemini-flash-latest'];
  let lastError = null;

  for (const model of [...new Set(modelsToTry)]) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.15,
          maxOutputTokens: 2048,
          responseMimeType: 'application/json'
        }
      })
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const msg = data?.error?.message || `Gemini HTTP ${resp.status}`;
      lastError = new Error(msg);
      if (resp.status === 404 || resp.status === 503) continue;
      throw lastError;
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const textPart = parts.find((p) => !p.thought && typeof p.text === 'string')
      || parts.find((p) => typeof p.text === 'string');
    const rawText = textPart?.text || '';
    if (!rawText) {
      throw new Error('Empty response from Gemini API');
    }

    let parsed = null;
    try {
      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = { action: 'answer_only', replyText: rawText };
    }
    return { model, result: parsed };
  }

  throw lastError || new Error('Gemini API request failed');
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/time' && req.method === 'GET') {
    try {
      const timeInfo = await getLiveOfficialTime();
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(JSON.stringify(timeInfo));
    } catch (err) {
      sendJson(res, 500, { error: err.message || 'Time sync failed' });
    }
    return;
  }

  if (urlPath === '/api/chat/status' && req.method === 'GET') {
    const key = getGeminiApiKey();
    sendJson(res, 200, {
      configured: Boolean(key),
      model: DEFAULT_GEMINI_MODEL
    });
    return;
  }

  if (urlPath === '/api/chat/config' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req, 16 * 1024);
      const key = String(body.apiKey || '').trim();
      if (body.clear) {
        saveGeminiApiKey('');
        sendJson(res, 200, { configured: false, model: DEFAULT_GEMINI_MODEL });
        return;
      }
      if (!key || key.length < 15) {
        sendJson(res, 400, { error: 'Please paste a valid Google AI Studio (Gemini) API key.' });
        return;
      }
      saveGeminiApiKey(key);
      sendJson(res, 200, { configured: true, model: DEFAULT_GEMINI_MODEL });
    } catch (err) {
      sendJson(res, 400, { error: err.message || 'Failed to save API key.' });
    }
    return;
  }

  if (urlPath === '/api/chat' && req.method === 'POST') {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      sendJson(res, 401, { error: 'GEMINI_API_KEY is not configured yet.' });
      return;
    }
    try {
      const body = await readJsonBody(req, 512 * 1024);
      if (!body || !String(body.message || '').trim()) {
        sendJson(res, 400, { error: 'Empty chat message.' });
        return;
      }
      const response = await callGeminiApi(apiKey, body);
      sendJson(res, 200, response);
    } catch (err) {
      sendJson(res, 502, { error: err.message || 'Gemini request failed.' });
    }
    return;
  }

  const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relPath);

  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const headers = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.glb' ? 'public, max-age=300' : 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache'
    };
    res.writeHead(200, headers);
    res.end(data);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Presidency Campus Navigation System running at http://localhost:${PORT}`);
});
