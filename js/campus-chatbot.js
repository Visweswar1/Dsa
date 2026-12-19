/**
 * Presidency University — Lower-Right Interactive Campus Chatbot
 * Answers queries on routes (Dijkstra/BFS), room codes, building floors,
 * campus facilities, distances (Haversine & walking), and 2D/3D map controls.
 */

import { haversineMeters, MAP_SCALE_METERS_PER_PX } from './campus-data.js';
import { parseRoomCode, parseRoomPairQuery, routeWithRooms } from './room-router.js';
import { matchesAmenityCategory, getBlockFloorDirectory } from './block-floors.js';
import { matchKnowledgeTopics } from './campus-knowledge.js';

const NODE_ALIASES = {
  entrance: ['gate', 'main gate', 'entry', 'university entrance', 'gate 1', 'entrance gate'],
  parking: ['2 wheeler', 'two wheeler', 'bike parking', 'student parking'],
  facparking: ['faculty parking', 'staff parking', 'car parking', '4w parking'],
  hostel: ['mess', 'hostel mess', 'dining hall'],
  sports: ['playground', 'football', 'sports field', 'field'],
  cricket: ['cricket pitch', 'cricket nets', 'nets'],
  courts: ['sports courts', 'basketball', 'volleyball', 'kabaddi'],
  fountain: ['roundabout', 'hub', 'fountain plaza', 'plaza'],
  hr: ['hr office', 'admin north'],
  fee: ['fee counter', 'accounts', 'ccd', 'cafe coffee day', 'atm', 'federal bank', 'corn shop'],
  transport: ['bus desk', 'shuttle', 'university bus', 'transport office'],
  medical: ['medical room', 'clinic', 'hospital', 'doctor', 'first aid', 'sick room', 'health'],
  coe: ['controller of examination', 'exam cell', 'exam', 'exams', 'evaluation'],
  dsa: ['student affairs', 'department of student affairs'],
  cafeteria: ['canteen', 'food court', 'main canteen'],
  auditorium: ['audi', 'main auditorium'],
  dominos: ['domino', "domino's", 'pizza'],
  management: ['m block', 'm-block', 'school of management', 'management block', 'management', 'mba', 'som', 'mba/som', 'mba block', 'som block'],
  library: ['lib', 'central library', 'technical library', 'tech library', 'reading room'],
  registrar: ['office of the registrar', 'd-reg', 'registrar office', 'registrar'],
  admission: ['admission office', 'admissions', 'front office', 'admission'],
  design: ['ub', 'ub block', 'school of design', 'design block', 'design studios', 'design'],
  commerce: ['school of commerce', 'commerce wing', 'commerce block', 'commerce'],
  engineering: ['soe', 'school of engineering', 'engineering wing', 'engineering block', 'engineering'],
  media: ['school of media', 'media studies', 'podcast', 'media studios', 'media block', 'media'],
  law: ['school of law', 'moot court', 'law wing', 'law block', 'law'],
  dblock: ['d block', 'd-block', 'nvidia', 'nvidia lab', 'nvidia labs', 'stationery'],
  eblock: ['e block', 'e-block', 'crdi', 'mech', 'mechanical', 'seminar hall 3', 'seminar hall 4', 'law library'],
  fblock: ['f block', 'f-block', 'ece', 'vlsi', 'seminar hall 1', 'seminar hall 2'],
  lblock: ['l block', 'l-block', 'gym', 'hod', 'hod cabins', 'socse', 'hatti kaapi', 'mini audi'],
  hblock: ['h block', 'h-block', 'hblock'],
  jblock: ['j block', 'j-block', 'jblock'],
  kblock: ['k block', 'k-block', 'kblock'],
  npqru: ['n block', 'p block', 'q block', 'r block', 'u block', 'maggie point', 'vending', 'npqru'],
  sblock: ['s block', 's-block', 'makerspace', 'maker space', 'build club'],
  foodhub: ['food hub', 'udaya upahar', 'cafe taj', 'lassi', 'momo', 'food stalls']
};

const AMENITY_KEYWORDS = [
  { cat: 'food', words: ['food', 'eat', 'hungry', 'canteen', 'cafe', 'coffee', 'lunch', 'breakfast', 'snacks', 'pizza', 'mess', 'domino', 'maggie'] },
  { cat: 'libraries', words: ['library', 'libraries', 'books', 'study hall', 'reading'] },
  { cat: 'medical', words: ['medical', 'clinic', 'doctor', 'first aid', 'ambulance', 'health', 'sick'] },
  { cat: 'admin', words: ['atm', 'bank', 'fee', 'fees', 'office', 'registrar', 'admission', 'coe', 'exam', 'hr', 'bus', 'shuttle', 'transport'] },
  { cat: 'sports', words: ['sport', 'sports', 'cricket', 'football', 'basketball', 'volleyball', 'kabaddi', 'gym', 'ground', 'field'] },
  { cat: 'parking', words: ['park', 'parking', 'bike', 'car', 'vehicle', 'scooter'] },
  { cat: 'academic', words: ['academic', 'blocks', 'departments', 'labs', 'classrooms'] }
];

const QUICK_PROMPTS = [
  'Locate me',
  'Library timings?',
  'Gate to D Block',
  'Everything from website',
  'Find PT03'
];

function stripConversationalFillers(text) {
  return String(text || '')
    .trim()
    .replace(/^(?:please\s+|hey\s+|hi\s+|bot\s+|can\s+you\s+|could\s+you\s+|would\s+you\s+|help\s+me\s+|tell\s+me\s+|show\s+me\s+|i\s*(?:'d|would)?\s*(?:like|want|need)\s+to\s+|i\s*(?:'m|am)\s+looking\s+for\s+)+/i, '')
    .trim();
}

const STOP_WORDS = new Set(['the', 'a', 'an', 'my', 'campus', 'presidency', 'block', 'school', 'office', 'area', 'room', 'building', 'to', 'go', 'get', 'head', 'reach', 'walk', 'take', 'bring', 'navigate', 'route', 'directions', 'find', 'want', 'need', 'please', 'for', 'of', 'in', 'at', 'on', 'is', 'where', 'me', 'you', 'i']);

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractFloorNumber(text) {
  const s = String(text || '').toLowerCase();
  if (/\b(?:ground\s*floor|ground|gf|0th\s*floor)\b/.test(s)) return 0;
  if (/\b(?:basement|lower\s*ground|lg)\b/.test(s)) return -1;
  if (/\b(?:1st|first)\s*(?:floor)?\b|\b1f\b|\bfloor\s*1\b/.test(s)) return 1;
  if (/\b(?:2nd|second)\s*(?:floor)?\b|\b2f\b|\bfloor\s*2\b/.test(s)) return 2;
  if (/\b(?:3rd|third)\s*(?:floor)?\b|\b3f\b|\bfloor\s*3\b/.test(s)) return 3;
  if (/\b(?:4th|fourth)\s*(?:floor)?\b|\b4f\b|\bfloor\s*4\b/.test(s)) return 4;
  if (/\b(?:5th|fifth)\s*(?:floor)?\b|\b5f\b|\bfloor\s*5\b/.test(s)) return 5;
  if (/\b(?:6th|sixth)\s*(?:floor)?\b|\b6f\b|\bfloor\s*6\b/.test(s)) return 6;
  return null;
}

function stripFloorPhrases(text) {
  return String(text || '')
    .replace(/\b(?:on|to|in|at|of|the)?\s*(?:ground\s*floor|basement|lower\s*ground|(?:1st|first|2nd|second|3rd|third|4th|fourth|5th|fifth|6th|sixth|0th)\s*floor|[0-6]f|gf|lg|floor\s*[0-6])\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatWalkDuration(seconds) {
  const s = Math.max(0, Math.round(seconds || 0));
  if (s < 60) return `${s} sec`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return rem >= 15 ? `${mins} min ${rem} s` : `${mins} min`;
}

export class CampusChatbot {
  constructor(rootEl, hooks) {
    this.root = rootEl;
    this.hooks = hooks;
    this.isOpen = false;
    this.lastContextVertexId = null;
    this.pendingDestination = null;
    this.pendingStart = null;
    this.history = [];
    this.aiConfigured = false;
    this.aiModel = 'gemini-3-flash-preview';
    this._buildUI();
    this._addBotWelcome();
    this._refreshAiStatus();
  }

  _buildUI() {
    this.root.innerHTML = `
      <div id="chatbot-panel" class="chatbot-panel hidden" role="dialog" aria-label="Presidency Campus Assistant">
        <div class="chatbot-header">
          <div class="chatbot-header-left">
            <span class="chatbot-dot"></span>
            <div>
              <div class="chatbot-title">Campus Assistant</div>
              <div class="chatbot-sub">Routes · Rooms · Floors · Distances</div>
            </div>
          </div>
          <div class="chatbot-header-actions">
            <button id="chatbot-ai-key-btn" class="chatbot-icon-btn ai-needed" title="Connect Google AI Studio (Gemini) API key">🔑 AI Key</button>
            <button id="chatbot-clear" class="chatbot-icon-btn" title="Clear chat">Clear</button>
            <button id="chatbot-close" class="chatbot-icon-btn" title="Minimize chatbot" aria-label="Close chat">✕</button>
          </div>
        </div>

        <div id="chatbot-key-panel" class="chatbot-key-panel hidden">
          <form id="chatbot-key-form" class="chatbot-key-row" autocomplete="off">
            <input id="chatbot-key-input" type="password" class="chatbot-key-input" placeholder="Paste Google AI Studio API key (AIza...)" aria-label="Google AI Studio API Key" />
            <button type="submit" class="chatbot-act-btn primary">Save</button>
            <button type="button" id="chatbot-key-remove" class="chatbot-act-btn hidden">Clear Key</button>
          </form>
          <div id="chatbot-key-status" class="chatbot-key-status">Saved locally in <code>.env</code> on this server only (never exposed in frontend code).</div>
        </div>

        <div id="chatbot-messages" class="chatbot-messages" aria-live="polite"></div>

        <div id="chatbot-chips" class="chatbot-chips"></div>

        <form id="chatbot-form" class="chatbot-input-row" autocomplete="off">
          <input
            id="chatbot-input"
            type="text"
            class="chatbot-input"
            placeholder="Ask e.g. Gate to E Block, MT03, Library..."
            aria-label="Ask the campus assistant"
          />
          <button type="submit" class="chatbot-send-btn">Send</button>
        </form>
      </div>

      <button id="chatbot-fab" class="chatbot-fab" aria-expanded="false" aria-controls="chatbot-panel" title="Ask Presidency Campus Assistant">
        <svg class="chatbot-fab-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <span class="chatbot-fab-label">Ask Campus Bot</span>
      </button>
    `;

    this.panelEl = this.root.querySelector('#chatbot-panel');
    this.fabEl = this.root.querySelector('#chatbot-fab');
    this.messagesEl = this.root.querySelector('#chatbot-messages');
    this.chipsEl = this.root.querySelector('#chatbot-chips');
    this.formEl = this.root.querySelector('#chatbot-form');
    this.inputEl = this.root.querySelector('#chatbot-input');
    this.aiKeyBtnEl = this.root.querySelector('#chatbot-ai-key-btn');
    this.keyPanelEl = this.root.querySelector('#chatbot-key-panel');
    this.keyFormEl = this.root.querySelector('#chatbot-key-form');
    this.keyInputEl = this.root.querySelector('#chatbot-key-input');
    this.keyRemoveEl = this.root.querySelector('#chatbot-key-remove');
    this.keyStatusEl = this.root.querySelector('#chatbot-key-status');

    QUICK_PROMPTS.forEach((label) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chatbot-chip';
      btn.textContent = label;
      btn.addEventListener('click', () => this.submitUserQuery(label));
      this.chipsEl.appendChild(btn);
    });

    this.fabEl.addEventListener('click', () => this.toggle());
    this.root.querySelector('#chatbot-close').addEventListener('click', () => this.close());
    this.root.querySelector('#chatbot-clear').addEventListener('click', () => {
      this.messagesEl.innerHTML = '';
      this.lastContextVertexId = null;
      this.pendingDestination = null;
      this.pendingStart = null;
      this.history = [];
      this._addBotWelcome();
    });

    this.aiKeyBtnEl.addEventListener('click', () => {
      this.keyPanelEl.classList.toggle('hidden');
      if (!this.keyPanelEl.classList.contains('hidden')) {
        setTimeout(() => this.keyInputEl.focus(), 40);
      }
    });

    this.keyFormEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      const apiKey = this.keyInputEl.value.trim();
      if (!apiKey) return;
      this.keyStatusEl.textContent = 'Saving API key locally...';
      try {
        const res = await fetch('./api/chat/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Could not save key');
        this.keyInputEl.value = '';
        this._applyAiStatus(data.configured, data.model);
        this.keyStatusEl.textContent = `Connected (${data.model}). Key stored safely in local .env.`;
        this.keyPanelEl.classList.add('hidden');
        this._appendBotMessage(`<span class="chatbot-ai-pill">Gemini AI Connected</span><br>Google AI Studio is now active with full Presidency University building, floor &amp; distance data.`);
      } catch (err) {
        this.keyStatusEl.textContent = err.message || 'Server error while saving key.';
      }
    });

    this.keyRemoveEl.addEventListener('click', async () => {
      try {
        const res = await fetch('./api/chat/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clear: true })
        });
        const data = await res.json();
        this._applyAiStatus(Boolean(data.configured), data.model);
        this.keyStatusEl.textContent = 'Key cleared. Using built-in offline campus assistant.';
      } catch {}
    });

    this.formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = this.inputEl.value.trim();
      if (!val) return;
      this.inputEl.value = '';
      this.submitUserQuery(val);
    });
  }

  _applyAiStatus(configured, model) {
    this.aiConfigured = Boolean(configured);
    if (model) this.aiModel = model;
    if (this.aiKeyBtnEl) {
      this.aiKeyBtnEl.classList.toggle('ai-ready', this.aiConfigured);
      this.aiKeyBtnEl.classList.toggle('ai-needed', !this.aiConfigured);
      this.aiKeyBtnEl.textContent = this.aiConfigured ? '✨ AI On' : '🔑 AI Key';
    }
    if (this.keyRemoveEl) {
      this.keyRemoveEl.classList.toggle('hidden', !this.aiConfigured);
    }
  }

  async _refreshAiStatus() {
    try {
      const res = await fetch('./api/chat/status');
      if (!res.ok) return;
      const data = await res.json();
      this._applyAiStatus(data.configured, data.model);
    } catch {}
  }

  _buildCampusSnapshot() {
    const graph = this.hooks.getGraph();
    const nodes = Array.from(graph.vertices.values()).map((n) => {
      const floors = getBlockFloorDirectory(n.id, n);
      const floorsSummary = floors.slice(0, 6).map((f) => `${f.label}: ${f.summary}`).join(' | ');
      return {
        id: n.id,
        block: n.block,
        name: n.name,
        lat: n.lat ?? null,
        lon: n.lon ?? null,
        note: n.note || '',
        floorsSummary
      };
    });
    const edges = graph.getEdges().map((e) => ({ u: e.u, v: e.v, weight: e.weight }));
    return { nodes, edges };
  }

  _formatGeminiProse(text) {
    return escapeHtml(String(text || ''))
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\r?\n/g, '<br>');
  }

  _resolveAiEndpoint(id, roomCode, fallbackFloor = null) {
    const graph = this.hooks.getGraph();
    let parsedRoom = roomCode ? parseRoomCode(roomCode) : null;
    const resolvedId = (id && graph.vertices.has(id)) ? id : (parsedRoom && graph.vertices.has(parsedRoom.vertexId) ? parsedRoom.vertexId : null);
    if (!resolvedId) return null;
    const vertex = graph.vertices.get(resolvedId);

    if (!parsedRoom && fallbackFloor !== null && Number.isFinite(Number(fallbackFloor))) {
      const floorNum = Math.round(Number(fallbackFloor));
      const dirs = getBlockFloorDirectory(vertex.id, vertex);
      const match = dirs.find((f) => (floorNum < 0 ? f.floorNum < 0 : Math.round(f.floorNum) === floorNum));
      if (match) {
        parsedRoom = (match.code && parseRoomCode(match.code)) || {
          formattedCode: `${vertex.block} (${match.label})`,
          blockCode: vertex.block || vertex.name,
          vertexId: vertex.id,
          floorNum: match.floorNum,
          floorLabel: match.label,
          roomNumber: match.summary,
          hasLift: true
        };
      }
    }
    return { vertex, room: parsedRoom };
  }

  _executeGeminiPlan(plan, rawUserText) {
    const graph = this.hooks.getGraph();
    const action = String(plan?.action || 'answer_only');
    const algo = plan?.algo === 'bfs' ? 'bfs' : 'dijkstra';
    const isDist = /\b(distance|how\s+far|how\s+long|meters?)\b/i.test(rawUserText);
    const current = this.hooks.getCurrentEndpoints();

    const startObj = this._resolveAiEndpoint(plan?.startId, plan?.startRoom);
    const endObj = this._resolveAiEndpoint(plan?.endId, plan?.endRoom, plan?.floorNum);

    if (action === 'route' && startObj && endObj) {
      const reply = this._buildRouteReply(startObj, endObj, algo, isDist);
      const noteHtml = plan.replyText
        ? `<div class="chatbot-meta-line"><span class="chatbot-ai-pill">Gemini AI</span> ${this._formatGeminiProse(plan.replyText)}</div>`
        : '';
      return { html: noteHtml + reply.html, actions: reply.actions };
    }

    if (action === 'ask_start' && endObj) {
      const floorMatch = plan.floorNum !== null && plan.floorNum !== undefined
        ? getBlockFloorDirectory(endObj.vertex.id, endObj.vertex).find((f) => Math.round(f.floorNum) === Math.round(plan.floorNum)) || null
        : null;
      return this._promptForStart(endObj, algo, floorMatch);
    }

    if (action === 'ask_destination' && startObj) {
      return this._promptForDestination(startObj, algo);
    }

    if (action === 'floor_info') {
      const targetVertex = endObj?.vertex
        || startObj?.vertex
        || (this.lastContextVertexId && graph.vertices.get(this.lastContextVertexId))
        || (current.endId && graph.vertices.get(current.endId));
      const fNum = plan?.floorNum !== null && plan?.floorNum !== undefined ? Math.round(Number(plan.floorNum)) : null;
      if (targetVertex && fNum !== null && Number.isFinite(fNum)) {
        return this._replyForBuildingFloor(targetVertex, fNum, algo, false);
      }
    }

    if (action === 'locate_gps') {
      return this._handleGpsIntent(endObj, algo);
    }

    const focusVertex = endObj?.vertex || startObj?.vertex || null;
    if (focusVertex) this.lastContextVertexId = focusVertex.id;

    const actions = [];
    if (focusVertex) {
      const startV = (current.startId && graph.vertices.get(current.startId)) || graph.vertices.get('entrance');
      if (startV && startV.id !== focusVertex.id) {
        actions.push({
          label: `Route from ${startV.block || startV.name}`,
          primary: true,
          onClick: () => this._applyEndpointsToMap({ vertex: startV, room: current.fromRoom }, { vertex: focusVertex, room: endObj?.room || null }, algo)
        });
      }
      actions.push({
        label: `Inspect ${focusVertex.block || focusVertex.name}`,
        onClick: () => this.hooks.openBuildingInspector(focusVertex.id)
      });
    }

    return {
      html: `<span class="chatbot-ai-pill">Gemini AI</span><div>${this._formatGeminiProse(plan?.replyText || 'Here is what I found.')}</div>`,
      actions
    };
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  open() {
    this.isOpen = true;
    this.panelEl.classList.remove('hidden');
    this.fabEl.setAttribute('aria-expanded', 'true');
    this.fabEl.classList.add('is-open');
    setTimeout(() => this.inputEl.focus(), 40);
  }

  close() {
    this.isOpen = false;
    this.panelEl.classList.add('hidden');
    this.fabEl.setAttribute('aria-expanded', 'false');
    this.fabEl.classList.remove('is-open');
  }

  _addBotWelcome() {
    this._appendBotMessage(
      `Hi! Ask me anything about <strong>Presidency University</strong>:<br>
      • <strong>Live GPS</strong>: <em>"Locate me"</em> or <em>"From my location to D Block"</em><br>
      • <strong>Routes &amp; Rooms</strong>: <em>"Gate to PT03"</em> or <em>"Find MakerSpace"</em><br>
      • <strong>Campus Info</strong>: <em>"Library timings"</em>, <em>"Bus hours"</em>, <em>"Helplines"</em>, or <em>"Everything from website"</em>`
    );
  }

  async submitUserQuery(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return;
    if (!this.isOpen) this.open();

    this._appendUserMessage(text);
    this.history.push({ role: 'user', text });

    // Immediate live GPS actions, live UTC->IST time/open-status queries & full curated summaries run directly without waiting on AI latency
    const directGpsMatch = /\b(locate\s+me|find\s+me|where\s+am\s+i|use\s+(?:my\s+|live\s+)?gps|start\s+gps|track\s+me|from\s+(?:my\s+location|here|gps))\b/i.test(text);
    const directFullInfoMatch = /\b(everything\s+(?:you|from|collected|about)|all\s+website\s+info|entire\s+website|all\s+collected)\b/i.test(text);
    const directLiveTimeMatch = /\b(what\s+time|current\s+time|time\s+now|utc|ist\s+time|right\s+now|open\s+now|closed\s+now|is\s+(?:the\s+)?(?:library|bus|buses|shuttle|medical|sports)\s+(?:open|running|closed))\b/i.test(text);
    if (this.aiConfigured && !directGpsMatch && !directFullInfoMatch && !directLiveTimeMatch) {
      const thinkingEl = document.createElement('div');
      thinkingEl.className = 'chatbot-msg chatbot-msg-bot chatbot-thinking';
      thinkingEl.innerHTML = `<div class="chatbot-msg-body">Thinking with Gemini...</div>`;
      this.messagesEl.appendChild(thinkingEl);
      this._scrollToBottom();

      try {
        const current = this.hooks.getCurrentEndpoints();
        const gps = this.hooks.getGpsState?.();
        const liveTime = this.hooks.getLiveTimeInfo?.();
        const res = await fetch('./api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            message: text,
            history: this.history.slice(0, -1).slice(-8),
            campusSnapshot: this._buildCampusSnapshot(),
            currentState: {
              startId: current.startId || '',
              endId: current.endId || '',
              fromRoom: current.fromRoom ? current.fromRoom.formattedCode : null,
              toRoom: current.toRoom ? current.toRoom.formattedCode : null,
              lastContextVertexId: this.lastContextVertexId,
              gps: gps && gps.active ? { lat: gps.lat, lon: gps.lon, nearest: gps.nearestNode?.name || null, onCampus: gps.onCampus } : null,
              liveTime: liveTime ? { ist: liveTime.istFormatted, source: liveTime.source, library: liveTime.libraryStatus, transport: liveTime.transportStatus, rush: liveTime.campusRushMode } : null
            }
          })
        });
        const data = await res.json();
        thinkingEl.remove();
        if (!res.ok) throw new Error(data.error || `AI error (${res.status})`);
        const botReply = this._executeGeminiPlan(data.result, text);
        this.history.push({ role: 'model', text: data.result?.replyText || text });
        this._appendBotMessage(botReply.html, botReply.actions, botReply.onMounted);
        return;
      } catch {
        thinkingEl.remove();
        const fallback = this._answerQuery(text);
        this._appendBotMessage(fallback.html, fallback.actions, fallback.onMounted);
        return;
      }
    }

    const reply = this._answerQuery(text);
    this.history.push({ role: 'model', text: text });
    this._appendBotMessage(reply.html, reply.actions, reply.onMounted);
  }

  _appendUserMessage(text) {
    const div = document.createElement('div');
    div.className = 'chatbot-msg chatbot-msg-user';
    div.textContent = text;
    this.messagesEl.appendChild(div);
    this._scrollToBottom();
  }

  _appendBotMessage(html, actions = [], onMounted = null) {
    const wrap = document.createElement('div');
    wrap.className = 'chatbot-msg chatbot-msg-bot';

    const body = document.createElement('div');
    body.className = 'chatbot-msg-body';
    body.innerHTML = html;
    wrap.appendChild(body);

    const renderActions = (actList) => {
      const prevRow = wrap.querySelector('.chatbot-actions');
      if (prevRow) prevRow.remove();
      if (!actList || actList.length === 0) return;
      const actRow = document.createElement('div');
      actRow.className = 'chatbot-actions';
      actList.forEach((a) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = a.primary ? 'chatbot-act-btn primary' : 'chatbot-act-btn';
        btn.textContent = a.label;
        btn.addEventListener('click', a.onClick);
        actRow.appendChild(btn);
      });
      wrap.appendChild(actRow);
    };

    renderActions(actions);
    this.messagesEl.appendChild(wrap);
    this._scrollToBottom();

    const handle = {
      update: (nextHtml, nextActions = []) => {
        body.innerHTML = nextHtml;
        renderActions(nextActions);
        this._scrollToBottom();
      }
    };
    if (typeof onMounted === 'function') {
      onMounted(handle);
    }
    return handle;
  }

  _scrollToBottom() {
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  /**
   * Resolves user text into either a parsed room endpoint or a graph vertex,
   * adapting case-insensitively and honoring user-entered node names/codes.
   */
  _resolvePlace(rawFragment) {
    const cleaned = String(rawFragment || '')
      .trim()
      .replace(/[?!.,]+$/g, '')
      .replace(/^(?:the|a|an|my|campus|presidency)\s+/i, '')
      .trim();
    if (!cleaned) return null;

    const graph = this.hooks.getGraph();
    const room = parseRoomCode(cleaned);
    if (room && graph.vertices.has(room.vertexId)) {
      return {
        vertex: graph.vertices.get(room.vertexId),
        room
      };
    }

    const q = cleaned.toLowerCase();
    if (STOP_WORDS.has(q)) return null;
    const nodes = Array.from(graph.vertices.values());

    // 1. Exact id, block, or name match
    for (const n of nodes) {
      if (
        n.id.toLowerCase() === q ||
        n.name.toLowerCase() === q ||
        n.block.toLowerCase() === q ||
        n.code.toLowerCase() === q
      ) {
        return { vertex: n, room: null };
      }
    }

    // 2. Alias table match (longest alias first, word-boundary safe)
    let aliasHit = null;
    let aliasLen = 0;
    for (const [id, aliases] of Object.entries(NODE_ALIASES)) {
      if (!graph.vertices.has(id)) continue;
      for (const a of aliases) {
        const matched = a === q || new RegExp(`\\b${escapeRegExp(a)}\\b`, 'i').test(q);
        if (matched && a.length > aliasLen) {
          aliasLen = a.length;
          aliasHit = graph.vertices.get(id);
        }
      }
    }
    if (aliasHit) return { vertex: aliasHit, room: null };

    // 3. Best substring match across name, block, and notes (supports custom user-added places)
    let best = null;
    let bestScore = 0;
    const words = q.split(/\s+/).filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
    if (words.length === 0) return null;
    for (const n of nodes) {
      const hayName = n.name.toLowerCase();
      const hayBlock = n.block.toLowerCase();
      const hayNote = (n.note || '').toLowerCase();
      let score = 0;
      if (hayName.includes(q)) score += 10;
      if (hayBlock.includes(q)) score += 9;
      if (words.length > 0 && new RegExp(`\\b${escapeRegExp(q)}\\b`, 'i').test(hayNote)) score += 4;
      for (const w of words) {
        if (hayName.includes(w)) score += 4;
        if (hayBlock.includes(w)) score += 4;
        if (new RegExp(`\\b${escapeRegExp(w)}\\b`, 'i').test(hayNote)) score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        best = n;
      }
    }

    return bestScore >= 4 && best ? { vertex: best, room: null } : null;
  }

  _extractRoutePair(text) {
    const graph = this.hooks.getGraph();

    // Check explicit room-to-room first
    const roomPair = parseRoomPairQuery(text);
    if (roomPair && graph.vertices.has(roomPair.fromRoom.vertexId) && graph.vertices.has(roomPair.toRoom.vertexId)) {
      return {
        from: { vertex: graph.vertices.get(roomPair.fromRoom.vertexId), room: roomPair.fromRoom },
        to: { vertex: graph.vertices.get(roomPair.toRoom.vertexId), room: roomPair.toRoom }
      };
    }

    // Strip helper phrasing like "using dijkstra" / "via bfs" before splitting endpoints
    const stripped = text
      .replace(/\b(using|via|with)\s+(dijkstra|bfs|shortest\s+walk|fewest\s+(turns|hops|stops))\b/gi, '')
      .replace(/^(?:show\s+(?:me\s+)?|find\s+(?:the\s+)?|get\s+(?:me\s+)?|give\s+(?:me\s+)?)?(?:directions|route|path|way|distance|walk|how\s+(?:far|long|to\s+go|do\s+i\s+get))\s+/i, '')
      .trim();

    const patterns = [
      /^(?:between|from)\s+(.+?)\s+(?:and|to|->|=>|till|until)\s+(.+)$/i,
      /^(.+?)\s*(?:->|=>)\s*(.+)$/,
      /^(.+?)\s+\bto\b\s+(.+)$/i
    ];

    for (const pat of patterns) {
      const m = stripped.match(pat);
      if (m) {
        const from = this._resolvePlace(m[1]);
        const to = this._resolvePlace(m[2]);
        if (from && to) return { from, to };
      }
    }

    // Reverse pattern: "how to reach <dest> from <start>"
    const rev = text.match(/\b(?:reach|get\s+to|go\s+to)\s+(.+?)\s+\bfrom\b\s+(.+)$/i);
    if (rev) {
      const to = this._resolvePlace(rev[1]);
      const from = this._resolvePlace(rev[2]);
      if (from && to) return { from, to };
    }

    return null;
  }

  _applyEndpointsToMap(from, to, algo = 'dijkstra') {
    if (from.room) this.hooks.setRoomEndpoint('start', from.room);
    else this.hooks.clearRoomEndpoint('start', from.vertex.id);

    if (to.room) this.hooks.setRoomEndpoint('end', to.room);
    else this.hooks.clearRoomEndpoint('end', to.vertex.id);

    const radio = document.querySelector(`input[name="algo"][value="${algo}"]`);
    if (radio) radio.checked = true;

    this.hooks.runSelectedRoute();
    this.hooks.switchSidebarTab('route');
  }

  _buildRouteReply(from, to, algo = 'dijkstra', isDistanceCompare = false) {
    const graph = this.hooks.getGraph();
    const journey = routeWithRooms(graph, from.vertex.id, to.vertex.id, from.room, to.room, algo);

    const fromName = from.room
      ? `${from.room.formattedCode} (${from.vertex.block})`
      : from.vertex.name;
    const toName = to.room
      ? `${to.room.formattedCode} (${to.vertex.block})`
      : to.vertex.name;

    if (!journey) {
      return {
        html: `No connected walking path found between <strong>${escapeHtml(fromName)}</strong> and <strong>${escapeHtml(toName)}</strong>. You can link them in the <strong>Add Place</strong> tab.`
      };
    }

    // Show the route live on the map
    this.lastContextVertexId = to.vertex.id;
    this.pendingDestination = null;
    this.pendingStart = null;
    this._applyEndpointsToMap(from, to, algo);

    const walkStr = formatWalkDuration(journey.estimatedSeconds);
    const out = journey.outdoor;
    const pathNames = out.path
      .map((id) => {
        const v = graph.vertices.get(id);
        return escapeHtml(v ? v.block || v.name : id);
      })
      .join(' → ');

    let extraHtml = '';
    if (isDistanceCompare) {
      const a = from.vertex;
      const b = to.vertex;
      const straight = a.lat && b.lat
        ? `${Math.round(haversineMeters(a.lat, a.lon, b.lat, b.lon))} m (GPS Haversine)`
        : `~${Math.round(Math.hypot(a.x - b.x, a.y - b.y) * MAP_SCALE_METERS_PER_PX)} m (Map scale)`;
      extraHtml = `<div class="chatbot-meta-line">Straight-line: ${escapeHtml(straight)} · Hops: ${out.hops.length}</div>`;
    }

    const indoorHints = [...journey.indoorStart, ...journey.indoorEnd];
    const indoorHtml = indoorHints.length > 0
      ? `<div class="chatbot-steps-preview">${indoorHints.map((s) => `• ${escapeHtml(s)}`).join('<br>')}</div>`
      : '';

    return {
      html: `
        <div class="chatbot-route-badge">${algo === 'bfs' ? 'BFS (Fewest Turns)' : 'Dijkstra (Shortest Path)'}</div>
        <div><strong>${escapeHtml(fromName)}</strong> → <strong>${escapeHtml(toName)}</strong></div>
        <div class="chatbot-stat-line">
          <strong>${journey.totalDistance} m</strong> · ~${escapeHtml(walkStr)} walk
        </div>
        ${extraHtml}
        ${!journey.sameBuilding ? `<div class="chatbot-path-chain">${pathNames}</div>` : ''}
        ${indoorHtml}
        <div class="chatbot-meta-line">Highlighted live on your campus map.</div>
      `,
      actions: [
        {
          label: `Inspect ${to.vertex.block || to.vertex.name}`,
          onClick: () => this.hooks.openBuildingInspector(to.vertex.id)
        },
        {
          label: 'View in 3D',
          primary: true,
          onClick: () => this.hooks.switchToView('3d')
        }
      ]
    };
  }

  _promptForStart(destObj, algo, floorMatch = null) {
    const graph = this.hooks.getGraph();
    this.lastContextVertexId = destObj.vertex.id;
    this.pendingDestination = { dest: destObj, algo };
    this.pendingStart = null;

    if (destObj.room) this.hooks.setRoomEndpoint('end', destObj.room);
    else this.hooks.clearRoomEndpoint('end', destObj.vertex.id);
    this.hooks.runSelectedRoute();

    const destTitle = floorMatch
      ? `${destObj.vertex.block || destObj.vertex.name} · ${floorMatch.label}`
      : `${destObj.vertex.name}${destObj.vertex.block ? ` (${destObj.vertex.block})` : ''}`;

    const floorDetailHtml = floorMatch
      ? `<div><strong>${escapeHtml(floorMatch.summary)}</strong>${floorMatch.code ? ` (e.g. <code>${escapeHtml(floorMatch.code)}</code>)` : ''}</div>`
      : '';

    const quickStartIds = [];
    const gps = this.hooks.getGpsState?.();
    if (gps?.active && gps?.onCampus && gps.nearestNode) quickStartIds.push(gps.nearestNode.id);
    ['entrance', 'fountain', 'management', 'dblock'].forEach((id) => {
      if (id !== destObj.vertex.id && graph.vertices.has(id) && !quickStartIds.includes(id)) {
        quickStartIds.push(id);
      }
    });

    const actions = quickStartIds.slice(0, 3).map((id, idx) => {
      const n = graph.vertices.get(id);
      return {
        label: `From ${n.block || n.name}`,
        primary: idx === 0,
        onClick: () => {
          const reply = this._buildRouteReply({ vertex: n, room: null }, destObj, algo, false);
          this._appendBotMessage(reply.html, reply.actions);
        }
      };
    });
    actions.push({
      label: 'Open Floor Card',
      onClick: () => this.hooks.openBuildingInspector(destObj.vertex.id)
    });

    return {
      html: `
        <div class="chatbot-route-badge">Destination Set · ${escapeHtml(destTitle)}</div>
        ${floorDetailHtml}
        <div><strong>Where are you starting from?</strong></div>
        <div class="chatbot-meta-line">Reply with your starting block or room (e.g. <em>Gate</em>, <em>M Block</em>, <em>MT03</em>) or pick one below:</div>
      `,
      actions
    };
  }

  _promptForDestination(startObj, algo) {
    const graph = this.hooks.getGraph();
    this.lastContextVertexId = startObj.vertex.id;
    this.pendingStart = { start: startObj, algo };
    this.pendingDestination = null;

    if (startObj.room) this.hooks.setRoomEndpoint('start', startObj.room);
    else this.hooks.clearRoomEndpoint('start', startObj.vertex.id);
    this.hooks.runSelectedRoute();

    const startTitle = `${startObj.vertex.name}${startObj.vertex.block ? ` (${startObj.vertex.block})` : ''}`;
    const quickDestIds = ['dblock', 'management', 'law', 'entrance']
      .filter((id) => id !== startObj.vertex.id && graph.vertices.has(id))
      .slice(0, 3);

    const actions = quickDestIds.map((id, idx) => {
      const n = graph.vertices.get(id);
      return {
        label: `To ${n.block || n.name}`,
        primary: idx === 0,
        onClick: () => {
          const reply = this._buildRouteReply(startObj, { vertex: n, room: null }, algo, false);
          this._appendBotMessage(reply.html, reply.actions);
        }
      };
    });

    return {
      html: `
        <div class="chatbot-route-badge">Start Set · ${escapeHtml(startTitle)}</div>
        <div><strong>Where do you want to go?</strong></div>
        <div class="chatbot-meta-line">Reply with your destination block or room (e.g. <em>D Block</em>, <em>DIV01</em>, <em>Library</em>) or pick one below:</div>
      `,
      actions
    };
  }

  _replyForBuildingFloor(vertex, floorNum, algo, autoApplyRoute = false) {
    const graph = this.hooks.getGraph();
    this.lastContextVertexId = vertex.id;
    const floors = getBlockFloorDirectory(vertex.id, vertex);
    const match = floors.find((f) => (floorNum < 0 ? f.floorNum < 0 : Math.round(f.floorNum) === floorNum));

    if (!match) {
      const floorLines = floors
        .slice(0, 5)
        .map((f) => `• <strong>${escapeHtml(f.label)}</strong>: ${escapeHtml(f.summary)}`)
        .join('<br>');
      return {
        html: `<strong>${escapeHtml(vertex.name)}</strong> doesn't have floor ${floorNum}. Here are its floors:<div class="chatbot-steps-preview">${floorLines}</div>`,
        actions: [{ label: 'Open Floor Card', onClick: () => this.hooks.openBuildingInspector(vertex.id) }]
      };
    }

    const parsedRoom = match.code ? parseRoomCode(match.code) : null;
    const targetRoom =
      parsedRoom && parsedRoom.vertexId === vertex.id
        ? parsedRoom
        : {
            formattedCode: `${vertex.block} (${match.label})`,
            blockCode: vertex.block || vertex.name,
            vertexId: vertex.id,
            floorNum: match.floorNum,
            floorLabel: match.label,
            roomNumber: match.summary,
            hasLift: true
          };

    const destObj = { vertex, room: targetRoom };
    const current = this.hooks.getCurrentEndpoints();
    const startVertex = current.startId ? graph.vertices.get(current.startId) : null;

    if (!startVertex) {
      return this._promptForStart(destObj, algo, match);
    }

    const preview = routeWithRooms(graph, startVertex.id, vertex.id, current.fromRoom, targetRoom, algo);

    if (autoApplyRoute && preview) {
      this._applyEndpointsToMap({ vertex: startVertex, room: current.fromRoom }, destObj, algo);
    }

    const distNote = preview
      ? `<div class="chatbot-stat-line"><strong>${preview.totalDistance} m</strong> · ~${escapeHtml(formatWalkDuration(preview.estimatedSeconds))} walk (from ${escapeHtml(startVertex.block || startVertex.name)})</div>`
      : '';

    return {
      html: `
        <div class="chatbot-route-badge">${escapeHtml(vertex.block || vertex.name)} · ${escapeHtml(match.label)}</div>
        <div><strong>${escapeHtml(match.summary)}</strong>${match.code ? ` (e.g. <code>${escapeHtml(match.code)}</code>)` : ''}</div>
        ${distNote}
        ${autoApplyRoute ? '<div class="chatbot-meta-line">Highlighted live on your campus map.</div>' : ''}
      `,
      actions: [
        {
          label: `Route to ${match.label}`,
          primary: true,
          onClick: () => this._applyEndpointsToMap({ vertex: startVertex, room: current.fromRoom }, destObj, algo)
        },
        {
          label: 'Open Floor Card',
          onClick: () => this.hooks.openBuildingInspector(vertex.id)
        }
      ]
    };
  }

  _formatLiveGpsReply(gps, pendingDestObj = null, algo = 'dijkstra') {
    const graph = this.hooks.getGraph();
    if (gps && gps.active && Number.isFinite(gps.lat)) {
      const nearest = gps.nearestNode;
      const locStatus = gps.onCampus
        ? `Inside campus — <strong>${gps.nearestMeters} m</strong> from <strong>${escapeHtml(nearest.name)}</strong>`
        : `~<strong>${(gps.nearestMeters / 1000).toFixed(2)} km</strong> from campus (nearest: ${escapeHtml(nearest.name)})`;

      if (pendingDestObj && nearest) {
        const r = this._buildRouteReply({ vertex: nearest, room: null }, pendingDestObj, algo, false);
        const gpsPrefix = `<div class="chatbot-meta-line">📍 GPS fix near <strong>${escapeHtml(nearest.block || nearest.name)}</strong> (<code>${gps.lat.toFixed(5)}, ${gps.lon.toFixed(5)}</code> · ±${gps.accuracy} m)</div>`;
        return { html: gpsPrefix + r.html, actions: r.actions };
      }

      return {
        html: `
          <div class="chatbot-route-badge">${gps.mode === 'demo' ? 'Demo Walk GPS' : 'Live Kalman GPS'}</div>
          <div>Lat: <code>${gps.lat.toFixed(6)}</code> · Lon: <code>${gps.lon.toFixed(6)}</code> (±${gps.accuracy} m)</div>
          <div class="chatbot-meta-line">${locStatus}</div>
        `,
        actions: [
          ...(nearest
            ? [{
                label: `Set Start: ${nearest.block || nearest.name}`,
                primary: true,
                onClick: () => {
                  this.hooks.clearRoomEndpoint('start', nearest.id);
                  this.hooks.runSelectedRoute();
                }
              }]
            : []),
          { label: 'Stop GPS', onClick: () => this.hooks.stopGps?.() }
        ]
      };
    }

    if (gps?.mode === 'error') {
      const fallbackActions = [
        { label: 'Try Demo Walk GPS', primary: true, onClick: () => this.hooks.startDemoGps?.() },
        { label: 'Retry Live GPS', onClick: () => this.hooks.startLiveGps?.() }
      ];
      if (pendingDestObj && graph.vertices.has('entrance')) {
        fallbackActions.push({
          label: `Route Gate 1 → ${pendingDestObj.vertex.block || pendingDestObj.vertex.name}`,
          onClick: () => {
            const r = this._buildRouteReply({ vertex: graph.vertices.get('entrance'), room: null }, pendingDestObj, algo, false);
            this._appendBotMessage(r.html, r.actions);
          }
        });
      }
      return {
        html: `<div class="chatbot-route-badge">📍 GPS Permission / Signal Needed</div><div>${escapeHtml(gps.error)}</div>`,
        actions: fallbackActions
      };
    }

    return {
      html: `<div class="chatbot-route-badge">📍 Locating via Live GPS...</div><div>Requesting high-accuracy latitude &amp; longitude from your browser. Allow location permission if prompted.</div>`,
      actions: [
        { label: 'Try Demo Walk GPS', primary: true, onClick: () => this.hooks.startDemoGps?.() }
      ]
    };
  }

  _handleGpsIntent(pendingDestObj = null, algo = 'dijkstra') {
    const cur = this.hooks.getGpsState?.();
    if (cur && cur.active && Number.isFinite(cur.lat)) {
      return this._formatLiveGpsReply(cur, pendingDestObj, algo);
    }

    this.hooks.startLiveGps?.();
    return {
      html: `<div class="chatbot-route-badge">📍 Turning On Live GPS...</div><div>Fetching your device coordinates to locate your nearest Presidency block...</div>`,
      actions: [
        { label: 'Try Demo Walk GPS', primary: true, onClick: () => this.hooks.startDemoGps?.() }
      ],
      onMounted: (msgHandle) => {
        let ticks = 0;
        const timer = setInterval(() => {
          ticks += 1;
          const latest = this.hooks.getGpsState?.();
          if (latest && ((latest.active && Number.isFinite(latest.lat)) || latest.mode === 'error')) {
            clearInterval(timer);
            const resolved = this._formatLiveGpsReply(latest, pendingDestObj, algo);
            msgHandle.update(resolved.html, resolved.actions);
          } else if (ticks >= 48) {
            clearInterval(timer);
          }
        }, 250);
      }
    };
  }

  _answerQuery(rawText) {
    const coreText = stripConversationalFillers(rawText);
    const lower = coreText.toLowerCase().trim();
    const graph = this.hooks.getGraph();
    const algo = /\b(bfs|fewest\s+turns|fewest\s+hops|fewest\s+stops)\b/i.test(lower) ? 'bfs' : 'dijkstra';

    // 1. Greetings & general help
    if (/^(hi+|hello+|hey+|hii+|yo+|sup|good\s*(morning|afternoon|evening)|help|what\s+can\s+you\s+do)[!?.]*$/i.test(lower)) {
      return {
        html: `Ask me about:<br>
          • <strong>GPS</strong>: <em>"Locate me"</em> or <em>"From my location to D Block"</em><br>
          • <strong>Routes &amp; Rooms</strong>: <em>"Gate to PT03"</em>, <em>"MT03 to DGL01"</em><br>
          • <strong>Campus Website Info</strong>: <em>"Library timings"</em>, <em>"Bus hours"</em>, <em>"Hostels"</em>, <em>"Helplines"</em>, <em>"Everything from website"</em>`
      };
    }

    // 1.5 Live GPS Locate ("locate me", "where am i", "from my location to D Block", etc.)
    const gpsFromToMatch = coreText.match(/(?:from\s+)?(?:my\s+(?:live\s+)?location|my\s+gps|current\s+location|here|gps)\s+to\s+(.+)$/i);
    if (gpsFromToMatch) {
      const destPlace = this._resolvePlace(stripFloorPhrases(gpsFromToMatch[1]) || gpsFromToMatch[1]);
      return this._handleGpsIntent(destPlace, algo);
    }

    if (/\b(where\s+am\s+i|locate\s+me|find\s+me|find\s+my\s+location|my\s+location|my\s+gps|live\s+location|gps\s+location|current\s+location|use\s+(?:my\s+|live\s+)?gps|turn\s+on\s+gps|start\s+gps|coordinates?|track\s+me|gps)\b/i.test(lower)) {
      return this._handleGpsIntent(null, algo);
    }

    // 1.7 Complete Official Website Knowledge Base (with live UTC -> IST facility status)
    const live = this.hooks.getLiveTimeInfo?.();
    if (live && /\b(what\s+time|current\s+time|time\s+now|utc|ist\s+time|right\s+now|is\s+(?:the\s+)?(?:library|bus|buses|shuttle|medical|sports)\s+(?:open|running|closed)|open\s+now)\b/i.test(lower)) {
      const rushTxt = live.campusRushMode === 'lunch'
        ? '🍽 Lunch Rush (11:45 AM–1:25 PM)'
        : live.campusRushMode === 'break'
          ? '☕ Break Rush (10:40/2:20)'
          : 'Normal Campus Flow';
      const liveBanner = `<div class="chatbot-route-badge">🕒 ${escapeHtml(live.istFormatted)} · ${escapeHtml(live.source || 'UTC')}</div>
        <div style="margin-bottom:8px;">
          • <strong>Library</strong>: ${escapeHtml(live.libraryStatus)}<br>
          • <strong>AC Buses &amp; Shuttles</strong>: ${escapeHtml(live.transportStatus)}<br>
          • <strong>Medical Center</strong>: ${escapeHtml(live.medicalStatus)}<br>
          • <strong>Sports Complex</strong>: ${escapeHtml(live.sportsStatus)}<br>
          • <strong>Crowd Status</strong>: ${rushTxt}
        </div>`;
      const topics = matchKnowledgeTopics(coreText);
      const extraHtml = topics.slice(0, 2).map((t) => `<div style="margin-bottom:8px;">${t.html}</div>`).join('');
      return {
        html: `${liveBanner}${extraHtml}`,
        actions: [{ label: 'Open Campus Guide', onClick: () => document.getElementById('btn-campus-info')?.click() }]
      };
    }

    const isRoutePhrasing = /\b(?:to|from|between)\b.*\b(?:to|and|block|room|gate|fountain|library|hostel|audi|cafeteria)\b/i.test(lower)
      && !/\b(mon|sat|sun|timing|hours|open|close|break|lunch|morning|afternoon)\b/i.test(lower);
    const isPureLocationAsk = /^(?:where\s+is|find|locate|take\s+me\s+to|go\s+to|route\s+to)\s+(?:the\s+)?(?:library|hostel|medical|sports|crdi|m\s*block|d\s*block|e\s*block|f\s*block|s\s*block)\??$/i.test(lower);

    if (!isRoutePhrasing && !isPureLocationAsk) {
      const topics = matchKnowledgeTopics(coreText);
      if (topics.length > 0) {
        let html = topics.map((t) => `<div style="margin-bottom:8px;">${t.html}</div>`).join('');
        if (live && topics.some((t) => ['library', 'transport', 'medical_accessibility', 'placements_clubs_schedule'].includes(t.id))) {
          html = `<div style="margin-bottom:8px;color:var(--primary);font-size:11.5px;">🕒 <strong>Live (${escapeHtml(live.istShort)} · ${escapeHtml(live.source || 'UTC')})</strong> — Lib: ${escapeHtml(live.libraryStatus)} | Bus: ${escapeHtml(live.transportStatus)}</div>` + html;
        }
        const actions = [];
        if (/\b(360|virtual\s+tour|realistic|panorama|street\s+view)\b/i.test(lower)) {
          actions.push({ label: '🌐 Open 360° Tour View', primary: true, onClick: () => this.hooks.switchToView?.('tour360') });
        } else if (topics.some((t) => t.id === 'library')) {
          actions.push({ label: 'Route to Library', primary: true, onClick: () => this.hooks.openBuildingInspector('library') });
        } else if (topics.some((t) => t.id === 'medical_accessibility')) {
          actions.push({ label: 'Show Medical Center', primary: true, onClick: () => this.hooks.openBuildingInspector('medical') });
        } else if (topics.some((t) => t.id === 'transport')) {
          actions.push({ label: 'Show Transport Desk', primary: true, onClick: () => this.hooks.openBuildingInspector('transport') });
        }
        actions.push({
          label: 'Open Campus Guide',
          onClick: () => document.getElementById('btn-campus-info')?.click()
        });
        return { html, actions };
      }
    }

    // 2. App / Algorithm / Controls explanations
    if (/\b(dijkstra|algorithm|formula|haversine|bfs|how\s+does\s+it\s+work|complexity)\b/i.test(lower)) {
      const V = graph.vertices.size;
      const E = graph.getEdges().length;
      return {
        html: `<strong>How Routing Works:</strong><br>
          The campus has <strong>V = ${V}</strong> locations connected by <strong>E = ${E}</strong> weighted walking paths (meters).<br>
          • <strong>Dijkstra</strong> picks the closest unvisited spot and updates neighbors whenever <code>dist(u) + w &lt; dist(v)</code> (<span class="mono">O(V² + E)</span>).<br>
          • Walk time adds indoor floors (<span class="mono">15 m/floor</span>) at realistic <span class="mono">0.90 m/s</span> campus walking speed.<br>
          • Straight-line GPS comparisons use the <strong>Haversine</strong> formula.`,
        actions: [
          {
            label: 'Open Distances Tab',
            onClick: () => this.hooks.switchSidebarTab('algo')
          }
        ]
      };
    }

    if (/\b(3d\s+control|how\s+to\s+zoom|controls?|rotate|orbit|pan|fly\s+route|walk\s+view)\b/i.test(lower)) {
      return {
        html: `<strong>Map &amp; 3D Controls:</strong><br>
          • <strong>3D View</strong>: <code>Ctrl + Scroll</code> (or mouse wheel) zooms to cursor · Drag to pan · <code>Right/Shift + Drag</code> to rotate 360°.<br>
          • Use <strong>▶ Fly Route</strong> or <strong>🚶 Walk View</strong> in 3D mode to preview your route.<br>
          • Click any building to view its floor directory.`,
        actions: [
          { label: 'Switch to 3D View', primary: true, onClick: () => this.hooks.switchToView('3d') }
        ]
      };
    }

    // 3. Pair routes / "distance between X and Y"
    const isDistanceQuery = /\b(distance|how\s+far|how\s+long|meters?)\b/i.test(lower);
    const pair = this._extractRoutePair(coreText);
    if (pair) {
      return this._buildRouteReply(pair.from, pair.to, algo, isDistanceQuery);
    }

    // 4. Handle pending start/destination replies AND explicit "From <place>" start changes
    const requestedFloor = extractFloorNumber(coreText);
    const hasToIntent = /^(?:to\s+|go\s+to\s+|take\s+me\s+to\s+|navigate\s+to\s+|directions\s+(?:to|for)\s+|route\s+(?:to|for)\s+|way\s+to\s+|walk\s+to\s+)/i.test(coreText);
    const hasFloorWord = /\b(floors?|inside|what(?:'s|s|\s+is)\s+in|rooms?\s+in)\b/i.test(lower);
    const fromStartMatch = coreText.match(/^(?:from|at|near|i\s*(?:'m|am)\s+(?:at|near|in|from)|start(?:ing)?\s+(?:at|from|in))\s+(.+)$/i);

    if (this.pendingDestination && !hasToIntent && !hasFloorWord && requestedFloor === null) {
      const startCandidate = (fromStartMatch ? fromStartMatch[1] : coreText).trim();
      const startPlace = this._resolvePlace(startCandidate);
      if (startPlace) {
        const pending = this.pendingDestination;
        this.pendingDestination = null;
        return this._buildRouteReply(startPlace, pending.dest, pending.algo || algo, false);
      }
    }

    if (fromStartMatch && !hasToIntent && !hasFloorWord) {
      const rawStart = fromStartMatch[1].trim();
      const startPlace = this._resolvePlace(stripFloorPhrases(rawStart) || rawStart);
      if (startPlace) {
        const current = this.hooks.getCurrentEndpoints();
        const activeDest = current.endId ? graph.vertices.get(current.endId) : null;
        if (activeDest && (activeDest.id !== startPlace.vertex.id || current.toRoom || startPlace.room)) {
          return this._buildRouteReply(startPlace, { vertex: activeDest, room: current.toRoom }, algo, isDistanceQuery);
        }
        return this._promptForDestination(startPlace, algo);
      }
    }

    if (this.pendingStart && !fromStartMatch && !hasFloorWord) {
      const destCandidate = coreText.replace(/^to\s+/i, '').trim();
      const destPlace = this._resolvePlace(stripFloorPhrases(destCandidate) || destCandidate);
      if (destPlace) {
        const pending = this.pendingStart;
        this.pendingStart = null;
        if (requestedFloor !== null && !destPlace.room) {
          this._applyEndpointsToMap(pending.start, destPlace, pending.algo || algo);
          return this._replyForBuildingFloor(destPlace.vertex, requestedFloor, pending.algo || algo, true);
        }
        return this._buildRouteReply(pending.start, destPlace, pending.algo || algo, false);
      }
    }

    // 4.5 Single-destination routing / distance intent ("To D block", "take me to X", "go to X")
    const navMatch = coreText.match(
      /^(?:take\s+me\s+to|navigate\s+to|go\s+to|directions\s+(?:to|for)|route\s+(?:to|for)|way\s+to|walk\s+to|distance\s+to|how\s+far\s+is|how\s+(?:do\s+i\s+)?(?:get|go|reach|walk)\s+(?:to\s+)?|to\s+)\s*(.+)$/i
    );
    if (navMatch) {
      const targetText = navMatch[1];
      const dest = this._resolvePlace(stripFloorPhrases(targetText) || targetText);
      if (dest) {
        if (requestedFloor !== null && !dest.room) {
          return this._replyForBuildingFloor(dest.vertex, requestedFloor, algo, true);
        }
        const current = this.hooks.getCurrentEndpoints();
        const startVertex = current.startId ? graph.vertices.get(current.startId) : null;
        if (!startVertex) {
          return this._promptForStart(dest, algo);
        }
        let chosenStart = startVertex;
        let startRoom = current.fromRoom;
        if (chosenStart.id === dest.vertex.id && !startRoom && !dest.room && graph.vertices.has('entrance')) {
          return this._promptForStart(dest, algo);
        }
        return this._buildRouteReply({ vertex: chosenStart, room: startRoom }, dest, algo, isDistanceQuery);
      }
      if (requestedFloor !== null && this.lastContextVertexId && graph.vertices.has(this.lastContextVertexId)) {
        return this._replyForBuildingFloor(graph.vertices.get(this.lastContextVertexId), requestedFloor, algo, true);
      }
    }

    // 5. Room code lookup ("where is MT03?", "DGL01", "E201")
    const roomQueryCandidate = coreText
      .replace(/^(?:where\s+is|find|locate|show|what\s+floor\s+is|which\s+block\s+is)\s+/i, '')
      .replace(/[?!.]+$/g, '')
      .trim();
    const room = parseRoomCode(roomQueryCandidate);
    if (room && graph.vertices.has(room.vertexId)) {
      const vertex = graph.vertices.get(room.vertexId);
      this.lastContextVertexId = vertex.id;
      const current = this.hooks.getCurrentEndpoints();
      const startVertex = graph.vertices.get(current.startId) || graph.vertices.get('entrance');
      const preview = routeWithRooms(graph, startVertex.id, vertex.id, current.fromRoom, room, algo);
      const distNote = preview
        ? `<div class="chatbot-meta-line">From ${escapeHtml(startVertex.name)}: <strong>${preview.totalDistance} m</strong> (~${escapeHtml(formatWalkDuration(preview.estimatedSeconds))})</div>`
        : '';

      return {
        html: `
          <div class="chatbot-route-badge">Room Located</div>
          <div><strong>${escapeHtml(room.formattedCode)}</strong> → <strong>${escapeHtml(room.blockCode)}</strong></div>
          <div>${escapeHtml(room.floorLabel)} · ${escapeHtml(room.roomNumber)} (${room.hasLift ? 'Lift + Stairs' : 'Stairs'})</div>
          ${distNote}
        `,
        actions: [
          {
            label: 'Show Route Here',
            primary: true,
            onClick: () => {
              this._applyEndpointsToMap({ vertex: startVertex, room: current.fromRoom }, { vertex, room }, algo);
            }
          },
          {
            label: `Inspect ${room.blockCode}`,
            onClick: () => this.hooks.openBuildingInspector(vertex.id)
          }
        ]
      };
    }

    // 6. Amenity / category search when asking for options/list/places or broad categories
    const wantsCategoryList = /\b(options?|places?|spots?|list|all|where\s+can\s+i|eat|hungry|libraries|sports|parking|offices?|blocks?)\b/i.test(lower)
      && !/\b(block|floor|room)\b/i.test(lower);
    if (wantsCategoryList) {
      for (const group of AMENITY_KEYWORDS) {
        if (group.words.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower))) {
          const matches = Array.from(graph.vertices.values()).filter((n) => matchesAmenityCategory(n, group.cat));
          if (matches.length > 0) {
            const shown = matches.slice(0, 6);
            const listHtml = shown
              .map((n) => `• <strong>${escapeHtml(n.name)}</strong> (${escapeHtml(n.block)})`)
              .join('<br>');

            const current = this.hooks.getCurrentEndpoints();
            const startVertex = graph.vertices.get(current.startId) || graph.vertices.get('entrance');

            return {
              html: `
                <div><strong>Matching Campus Places (${matches.length}):</strong></div>
                <div class="chatbot-steps-preview">${listHtml}</div>
              `,
              actions: shown.slice(0, 3).map((n, idx) => ({
                label: `Go: ${n.block || n.name}`,
                primary: idx === 0,
                onClick: () => this._applyEndpointsToMap({ vertex: startVertex, room: current.fromRoom }, { vertex: n, room: null }, algo)
              }))
            };
          }
        }
      }
    }

    // 7. Floor list / inside building info ("D block 4th floor", "what is in L block", or follow-up "4th floor")
    const floorIntent = /\b(floors?|inside|what(?:'s|s|\s+is)\s+in|rooms?\s+in|lift|elevator|about|details)\b/i.test(lower);
    const cleanedPlaceText = stripFloorPhrases(
      coreText.replace(/^(?:where\s+is|what(?:'s|s|\s+is)\s+in|what\s+is\s+on|which\s+rooms?\s+(?:on|in)|tell\s+me\s+about|show\s+me|find|locate|floors?\s+(?:in|of)|rooms?\s+in)\s+/i, '')
    )
      .replace(/\bfloors?\b/gi, '')
      .trim();
    const placeGuess = this._resolvePlace(cleanedPlaceText);

    if (placeGuess && requestedFloor !== null) {
      return this._replyForBuildingFloor(placeGuess.vertex, requestedFloor, algo, false);
    }

    if (!placeGuess && requestedFloor !== null) {
      const fallbackId = this.lastContextVertexId || this.hooks.getCurrentEndpoints().endId || this.hooks.getCurrentEndpoints().startId;
      if (fallbackId && graph.vertices.has(fallbackId)) {
        return this._replyForBuildingFloor(graph.vertices.get(fallbackId), requestedFloor, algo, false);
      }
      return {
        html: `Which building's floor are you looking for? For example, try <em>"D Block 4th floor"</em>, <em>"E Block 2nd floor"</em>, or <em>"L Block 5th floor"</em>.`
      };
    }

    if (placeGuess && (floorIntent || /\b(?:where\s+is|locate|find|show)\b/i.test(lower) || coreText.split(/\s+/).length <= 5)) {
      const v = placeGuess.vertex;
      this.lastContextVertexId = v.id;
      const floors = getBlockFloorDirectory(v.id, v);
      const floorLines = floors
        .slice(0, 5)
        .map((f) => `• <strong>${escapeHtml(f.label)}</strong>: ${escapeHtml(f.summary)}`)
        .join('<br>');
      const current = this.hooks.getCurrentEndpoints();
      const startVertex = graph.vertices.get(current.startId) || graph.vertices.get('entrance');

      return {
        html: `
          <div><strong>${escapeHtml(v.name)}</strong> (${escapeHtml(v.block)})</div>
          ${v.note ? `<div class="chatbot-meta-line">${escapeHtml(v.note)}</div>` : ''}
          ${floors.length > 0 ? `<div class="chatbot-steps-preview">${floorLines}</div>` : ''}
        `,
        actions: [
          {
            label: `Route from ${startVertex.block || startVertex.name}`,
            primary: true,
            onClick: () => this._applyEndpointsToMap({ vertex: startVertex, room: current.fromRoom }, placeGuess, algo)
          },
          {
            label: 'Open Floor Card',
            onClick: () => this.hooks.openBuildingInspector(v.id)
          }
        ]
      };
    }

    // 8. Secondary amenity / category fallback ("coffee", "atm", "doctor")
    for (const group of AMENITY_KEYWORDS) {
      if (group.words.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower))) {
        const matches = Array.from(graph.vertices.values()).filter((n) => matchesAmenityCategory(n, group.cat));
        if (matches.length > 0) {
          const shown = matches.slice(0, 6);
          const listHtml = shown
            .map((n) => `• <strong>${escapeHtml(n.name)}</strong> (${escapeHtml(n.block)})`)
            .join('<br>');

          const current = this.hooks.getCurrentEndpoints();
          const startVertex = graph.vertices.get(current.startId) || graph.vertices.get('entrance');

          return {
            html: `
              <div><strong>Matching Campus Places (${matches.length}):</strong></div>
              <div class="chatbot-steps-preview">${listHtml}</div>
            `,
            actions: shown.slice(0, 3).map((n, idx) => ({
              label: `Go: ${n.block || n.name}`,
              primary: idx === 0,
              onClick: () => this._applyEndpointsToMap({ vertex: startVertex, room: current.fromRoom }, { vertex: n, room: null }, algo)
            }))
          };
        }
      }
    }

    // 8. Fallback: show helpful examples + suggest close building names if any single word matches
    return {
      html: `I couldn't match a specific block or room from "<em>${escapeHtml(rawText)}</em>".<br>
        Try asking things like:<br>
        • <em>"Gate to L Block"</em><br>
        • <em>"Where is MT03?"</em> or <em>"Find DGL01"</em><br>
        • <em>"Food options"</em> or <em>"E Block floors"</em>`
    };
  }
}
