/* ============================================================================
   CORE ENGINE: Storage (localStorage + IndexedDB), Dual Gemini API Router,
   System Prompt Builder, Markdown Renderer, Voice TTS, Navigation & UI Helpers
   ============================================================================ */

const STORAGE_KEY = 'gemini_personal_workspace_v2';
const IDB_NAME = 'GeminiPersonalMediaDB';
const IDB_VERSION = 1;

/* ---------- IndexedDB Wrapper for Heavy Data (Images, PDFs, Notebook Sources) ---------- */
const MediaDB = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('media')) {
          db.createObjectStore('media', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('blobs')) {
          db.createObjectStore('blobs', { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => {
        this._db = e.target.result;
        resolve(this._db);
      };
      req.onerror = () => reject(req.error);
    });
  },
  async put(storeName, item) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve(item);
      tx.onerror = () => reject(tx.error);
    });
  },
  async get(storeName, id) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  },
  async getAll(storeName) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },
  async del(storeName, id) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },
  async clear(storeName) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  },
  async estimateBytes() {
    let total = 0;
    try {
      const media = await this.getAll('media');
      const blobs = await this.getAll('blobs');
      for (const m of media) total += JSON.stringify(m).length;
      for (const b of blobs) total += JSON.stringify(b).length;
    } catch (_) {}
    return total;
  }
};

/* ---------- Default State ---------- */
function createDefaultState() {
  const today = new Date().toISOString().slice(0, 10);
  return {
    profile: {
      name: 'Personal Workspace',
      initial: 'S',
      avatarColor: '#1a73e8'
    },
    api: {
      primaryKey: '',
      secondaryKey: '',
      activeSlot: 'primary',
      autoFallback: true,
      modelPreset: 'auto', // auto | everyday | deeper | code
      thinkingLevel: 'medium' // low | medium | high
    },
    settings: {
      theme: 'dark', // dark | light | system
      googleSearchEnabled: true,
      memoryEnabled: true,
      autoSaveChats: true,
      instructions: '',
      memoryItems: [], // { id, category, text, createdAt }
      notifications: {
        scheduled: false,
        responses: false
      },
      tasks: {
        autoRun: true,
        defaultModel: 'everyday'
      },
      voice: {
        voiceName: '',
        rate: 1.0,
        pitch: 1.0,
        sttLang: 'mr-IN'
      },
      notebook: {
        defaultLang: 'Marathi'
      }
    },
    usage: {
      todayDate: today,
      todayCount: 0,
      dailyLimit: 100,
      weekStart: today,
      weekCount: 0,
      weeklyLimit: 500,
      totalCount: 0
    },
    chats: [], // { id, title, pinned, unread, updatedAt, gemId, mode, messages: [] }
    activeChatId: null,
    notebooks: [], // { id, title, updatedAt, sources: [{id, name, type, preview, blobId, selected}], messages: [], studio: {} }
    activeNotebookId: null,
    gems: [
      {
        id: 'gem_builtin_tutor',
        name: 'Guided Tutor',
        description: 'Step-by-step concept teacher using simple everyday examples.',
        instructions: 'You are a patient, practical teacher. Explain one concept step-by-step using simple everyday examples, then check understanding with a short question.',
        color: '#1a73e8',
        author: 'Google',
        builtin: true
      },
      {
        id: 'gem_builtin_coder',
        name: 'Code Partner',
        description: 'Clean architecture, debugging, and first-principles engineering.',
        instructions: 'You are a senior software engineer. Provide clean, well-structured, bug-free code with brief explanation of trade-offs.',
        color: '#0f9d58',
        author: 'Google',
        builtin: true
      },
      {
        id: 'gem_builtin_critic',
        name: 'First-Principles Critic',
        description: 'Stress-tests ideas, finds blind spots and practical flaws.',
        instructions: 'Analyze the user idea from first principles. Be intellectually honest, point out flaws, edge cases, and practical trade-offs clearly without flattery.',
        color: '#db4437',
        author: 'Google',
        builtin: true
      }
    ],
    artifacts: [], // Canvas saved items: { id, title, type: 'html'|'markdown'|'code', content, updatedAt }
    styles: [
      { id: 'style_1', name: 'Concise Bullet Brief', prompt: 'Respond in crisp bullet points with key takeaways bolded. No fluff.' },
      { id: 'style_2', name: 'Marathi Friendly Mentor', prompt: 'Respond in natural Devanagari Marathi with English technical terms in brackets. Friendly, direct peer tone.' }
    ],
    scheduled: [], // { id, title, prompt, intervalMin, enabled, lastRunAt, nextRunAt }
    feedbackNotes: [] // local feedback log
  };
}

/* ---------- State Manager ---------- */
const Store = {
  state: createDefaultState(),
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const def = createDefaultState();
        this.state = {
          ...def,
          ...parsed,
          profile: { ...def.profile, ...(parsed.profile || {}) },
          api: { ...def.api, ...(parsed.api || {}) },
          settings: {
            ...def.settings,
            ...(parsed.settings || {}),
            notifications: { ...def.settings.notifications, ...(parsed.settings?.notifications || {}) },
            tasks: { ...def.settings.tasks, ...(parsed.settings?.tasks || {}) },
            voice: { ...def.settings.voice, ...(parsed.settings?.voice || {}) },
            notebook: { ...def.settings.notebook, ...(parsed.settings?.notebook || {}) }
          },
          usage: { ...def.usage, ...(parsed.usage || {}) }
        };
      }
    } catch (err) {
      console.error('State load error:', err);
      this.state = createDefaultState();
    }
    this.rolloverUsageDates();
  },
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.error('localStorage save warning:', err);
      App.toast('Storage almost full — export a JSON backup in Settings.');
    }
  },
  rolloverUsageDates() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.state.usage.todayDate !== today) {
      this.state.usage.todayDate = today;
      this.state.usage.todayCount = 0;
    }
    const weekStart = new Date(this.state.usage.weekStart || today);
    const diffDays = (Date.now() - weekStart.getTime()) / (1000 * 60 * 60 * 24);
    if (diffDays >= 7 || isNaN(diffDays)) {
      this.state.usage.weekStart = today;
      this.state.usage.weekCount = 0;
    }
  },
  trackUsage() {
    this.rolloverUsageDates();
    this.state.usage.todayCount += 1;
    this.state.usage.weekCount += 1;
    this.state.usage.totalCount += 1;
    this.save();
  },
  uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
};

/* ---------- Model Routing & System Prompt Builder ---------- */
const MODEL_PRESETS = {
  auto: {
    id: 'auto',
    label: 'Auto',
    shortLabel: 'Gemini',
    desc: 'Smartly balances speed and depth',
    model: 'gemini-2.5-flash'
  },
  everyday: {
    id: 'everyday',
    label: 'Everyday help',
    shortLabel: 'Flash',
    desc: 'Fast answers for daily tasks (gemini-2.5-flash)',
    model: 'gemini-2.5-flash'
  },
  deeper: {
    id: 'deeper',
    label: 'Deeper analysis',
    shortLabel: 'Pro',
    desc: 'Deep reasoning & research (gemini-2.5-pro)',
    model: 'gemini-2.5-pro'
  },
  code: {
    id: 'code',
    label: 'Code & complex work',
    shortLabel: 'Pro Code',
    desc: 'High-precision coding & math (gemini-2.5-pro)',
    model: 'gemini-2.5-pro'
  }
};

const GeminiAPI = {
  getOrderedKeys() {
    const { primaryKey, secondaryKey, activeSlot, autoFallback } = Store.state.api;
    const keys = [];
    if (activeSlot === 'secondary') {
      if (secondaryKey.trim()) keys.push({ slot: 'Secondary', key: secondaryKey.trim() });
      if (autoFallback && primaryKey.trim()) keys.push({ slot: 'Primary', key: primaryKey.trim() });
    } else {
      if (primaryKey.trim()) keys.push({ slot: 'Primary', key: primaryKey.trim() });
      if (autoFallback && secondaryKey.trim()) keys.push({ slot: 'Secondary', key: secondaryKey.trim() });
    }
    return keys;
  },

  buildSystemPrompt(extraSystem = '') {
    const parts = [];
    const { memoryEnabled, instructions, memoryItems } = Store.state.settings;

    if (instructions && instructions.trim()) {
      parts.push(`USER CUSTOM INSTRUCTIONS:\n${instructions.trim()}`);
    }
    if (memoryEnabled && memoryItems && memoryItems.length > 0) {
      const grouped = {};
      for (const m of memoryItems) {
        const cat = m.category || 'General';
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(`- ${m.text}`);
      }
      const memText = Object.entries(grouped)
        .map(([cat, lines]) => `### ${cat}\n${lines.join('\n')}`)
        .join('\n\n');
      parts.push(`PERSONAL MEMORY SUMMARY (Use naturally when relevant):\n${memText}`);
    }
    if (extraSystem && extraSystem.trim()) {
      parts.push(extraSystem.trim());
    }
    return parts.join('\n\n---\n\n');
  },

  resolveModel(presetOverride) {
    const preset = MODEL_PRESETS[presetOverride || Store.state.api.modelPreset] || MODEL_PRESETS.auto;
    return preset.model;
  },

  getThinkingBudget() {
    const lvl = Store.state.api.thinkingLevel || 'medium';
    if (lvl === 'low') return 1024;
    if (lvl === 'high') return 8192;
    return 4096;
  },

  async generateContent({ contents, systemInstruction = '', presetOverride = null, temperature = 0.7, useSearch = null }) {
    const keys = this.getOrderedKeys();
    if (keys.length === 0) {
      throw new Error('NO_API_KEY');
    }

    const model = this.resolveModel(presetOverride);
    const fullSystem = this.buildSystemPrompt(systemInstruction);
    const searchActive = useSearch !== null ? Boolean(useSearch) : Boolean(Store.state.settings.googleSearchEnabled);

    const payload = {
      contents,
      generationConfig: {
        temperature
      }
    };
    if (fullSystem) {
      payload.systemInstruction = { parts: [{ text: fullSystem }] };
    }
    if (searchActive) {
      payload.tools = [{ google_search: {} }];
    }
    // Attach thinkingBudget for 2.5 models when supported
    if (model.includes('2.5')) {
      payload.generationConfig.thinkingConfig = {
        thinkingBudget: this.getThinkingBudget()
      };
    }

    let lastErr = null;
    for (let i = 0; i < keys.length; i++) {
      const { slot, key } = keys[i];
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok) {
          const msg = data?.error?.message || `HTTP ${res.status}`;
          // Fallback on 429 rate limit or 403/503 key error if backup exists
          if ((res.status === 429 || res.status === 403 || res.status === 503) && i + 1 < keys.length) {
            App.toast(`${slot} key limit reached — switching to Backup key...`);
            lastErr = new Error(msg);
            continue;
          }
          // Retry once without thinkingConfig or tools if model rejects either
          if (res.status === 400 && (msg.toLowerCase().includes('thinking') || msg.toLowerCase().includes('tool') || msg.toLowerCase().includes('search'))) {
            const retryPayload = JSON.parse(JSON.stringify(payload));
            if (msg.toLowerCase().includes('thinking') && retryPayload.generationConfig) {
              delete retryPayload.generationConfig.thinkingConfig;
            }
            if (msg.toLowerCase().includes('tool') || msg.toLowerCase().includes('search')) {
              delete retryPayload.tools;
            }
            const retryRes = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(retryPayload)
            });
            const retryData = await retryRes.json();
            if (retryRes.ok) {
              Store.trackUsage();
              return this._extractText(retryData);
            }
          }
          throw new Error(msg);
        }

        Store.trackUsage();
        return this._extractText(data);
      } catch (err) {
        lastErr = err;
        if (i + 1 < keys.length) continue;
        throw err;
      }
    }
    throw lastErr || new Error('API request failed');
  },

  _extractText(data) {
    const cand = data?.candidates?.[0] || {};
    const parts = cand?.content?.parts || [];
    let text = parts.filter((p) => typeof p.text === 'string' && !p.thought).map((p) => p.text).join('\n').trim();
    if (!text) {
      text = parts.filter((p) => typeof p.text === 'string').map((p) => p.text).join('\n').trim();
    }
    if (!text) return 'No response text returned.';

    const gm = cand?.groundingMetadata;
    const chunks = Array.isArray(gm?.groundingChunks) ? gm.groundingChunks : [];
    const seen = new Set();
    const sources = [];
    for (const ch of chunks) {
      const uri = ch?.web?.uri;
      const title = (ch?.web?.title || '').trim();
      if (uri && !seen.has(uri)) {
        seen.add(uri);
        let label = title;
        if (!label) {
          try { label = new URL(uri).hostname.replace(/^www\./, ''); } catch (_) { label = 'Source'; }
        }
        label = label.replace(/[\[\]()]/g, '');
        sources.push(`- [${label}](${uri})`);
        if (sources.length >= 5) break;
      }
    }
    if (sources.length > 0) {
      text += `\n\n---\n**🌐 Sources:**\n${sources.join('\n')}`;
    }
    return text;
  },

  async generateImage(prompt) {
    const keys = this.getOrderedKeys();
    if (keys.length === 0) throw new Error('NO_API_KEY');

    let lastErr = null;
    for (let i = 0; i < keys.length; i++) {
      const { slot, key } = keys[i];
      // Try Gemini native image generation endpoint first, then Imagen 3
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(key)}`;
      try {
        const res = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ['TEXT', 'IMAGE'] }
          })
        });
        const data = await res.json();
        if (res.ok) {
          const parts = data?.candidates?.[0]?.content?.parts || [];
          const imgPart = parts.find((p) => p.inlineData && p.inlineData.data);
          if (imgPart) {
            Store.trackUsage();
            return {
              mimeType: imgPart.inlineData.mimeType || 'image/png',
              dataUrl: `data:${imgPart.inlineData.mimeType || 'image/png'};base64,${imgPart.inlineData.data}`,
              caption: parts.filter((p) => p.text).map((p) => p.text).join(' ').trim()
            };
          }
        }
        // Fallback to Imagen 3 predict endpoint
        const imagenUrl = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(key)}`;
        const res2 = await fetch(imagenUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instances: [{ prompt }],
            parameters: { sampleCount: 1 }
          })
        });
        const data2 = await res2.json();
        if (res2.ok && data2?.predictions?.[0]?.bytesBase64Encoded) {
          Store.trackUsage();
          const mime = data2.predictions[0].mimeType || 'image/png';
          return {
            mimeType: mime,
            dataUrl: `data:${mime};base64,${data2.predictions[0].bytesBase64Encoded}`,
            caption: prompt
          };
        }
        const errMsg = data2?.error?.message || data?.error?.message || `HTTP ${res.status}`;
        if ((res.status === 429 || res2.status === 429) && i + 1 < keys.length) {
          App.toast(`${slot} key limit reached — trying Backup key...`);
          continue;
        }
        lastErr = new Error(errMsg);
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr || new Error('Image generation failed. Check if your API key has image generation enabled.');
  },

  async testKey(key) {
    if (!key || !key.trim()) throw new Error('Key is empty');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }] })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
    return true;
  }
};

/* ---------- Safe Markdown Renderer ---------- */
const MD = {
  escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },
  render(mdText) {
    if (!mdText) return '';
    const codeBlocks = [];
    let text = String(mdText).replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
      const idx = codeBlocks.length;
      const safeLang = this.escapeHtml(lang || 'code');
      const safeCode = this.escapeHtml(code.replace(/\n$/, ''));
      codeBlocks.push(
        `<div class="code-block">
          <div class="code-block-header">
            <span>${safeLang}</span>
            <button class="ai-action-btn" onclick="MD.copyCode(this)" data-code="${encodeURIComponent(code.replace(/\n$/, ''))}">Copy</button>
          </div>
          <pre><code>${safeCode}</code></pre>
        </div>`
      );
      return `@@CODEBLOCK_${idx}@@`;
    });

    text = this.escapeHtml(text);

    // Inline formatting
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
    text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#8ab4f8;text-decoration:underline">$1</a>');
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    // Line-by-line block parser
    const lines = text.split('\n');
    let html = '';
    let inUl = false;
    let inOl = false;
    let inTable = false;

    const closeLists = () => {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (inOl) { html += '</ol>'; inOl = false; }
      if (inTable) { html += '</tbody></table>'; inTable = false; }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^@@CODEBLOCK_(\d+)@@$/.test(line.trim())) {
        closeLists();
        const idx = Number(line.trim().match(/\d+/)[0]);
        html += codeBlocks[idx];
        continue;
      }
      if (/^\|(.+)\|$/.test(line.trim())) {
        if (inUl) { html += '</ul>'; inUl = false; }
        if (inOl) { html += '</ol>'; inOl = false; }
        const cells = line.trim().slice(1, -1).split('|').map((c) => c.trim());
        if (cells.every((c) => /^[-:]+$/.test(c))) continue;
        if (!inTable) {
          inTable = true;
          html += `<table><thead><tr>${cells.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>`;
        } else {
          html += `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
        }
        continue;
      } else if (inTable) {
        html += '</tbody></table>';
        inTable = false;
      }

      if (/^###\s+(.+)/.test(line)) {
        closeLists();
        html += `<h3>${line.replace(/^###\s+/, '')}</h3>`;
      } else if (/^##\s+(.+)/.test(line)) {
        closeLists();
        html += `<h2>${line.replace(/^##\s+/, '')}</h2>`;
      } else if (/^#\s+(.+)/.test(line)) {
        closeLists();
        html += `<h1>${line.replace(/^#\s+/, '')}</h1>`;
      } else if (/^&gt;\s?(.+)/.test(line)) {
        closeLists();
        html += `<blockquote>${line.replace(/^&gt;\s?/, '')}</blockquote>`;
      } else if (/^[-*]\s+(.+)/.test(line)) {
        if (inOl) { html += '</ol>'; inOl = false; }
        if (!inUl) { html += '<ul>'; inUl = true; }
        html += `<li>${line.replace(/^[-*]\s+/, '')}</li>`;
      } else if (/^\d+\.\s+(.+)/.test(line)) {
        if (inUl) { html += '</ul>'; inUl = false; }
        if (!inOl) { html += '<ol>'; inOl = true; }
        html += `<li>${line.replace(/^\d+\.\s+/, '')}</li>`;
      } else if (line.trim() === '') {
        closeLists();
      } else {
        closeLists();
        html += `<p>${line}</p>`;
      }
    }
    closeLists();
    return html;
  },
  copyCode(btn) {
    const raw = decodeURIComponent(btn.dataset.code || '');
    navigator.clipboard.writeText(raw).then(() => {
      const old = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = old; }, 1400);
    });
  }
};

/* ---------- Voice TTS Manager ---------- */
const Voice = {
  speakingId: null,
  stop() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    this.speakingId = null;
    document.querySelectorAll('.tts-btn.active').forEach((b) => b.classList.remove('active'));
  },
  speak(text, id = 'default', btnEl = null) {
    if (!('speechSynthesis' in window)) {
      App.toast('Read Aloud is not supported in this browser.');
      return;
    }
    if (this.speakingId === id) {
      this.stop();
      return;
    }
    this.stop();
    const clean = String(text || '')
      .replace(/```[\s\S]*?```/g, ' Code block. ')
      .replace(/---\s*\*\*🌐 Sources:\*\*[\s\S]*$/g, '')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
      .replace(/[#*_`>]/g, '');
    const utter = new SpeechSynthesisUtterance(clean);
    const { voiceName, rate, pitch } = Store.state.settings.voice;
    utter.rate = Number(rate) || 1.0;
    utter.pitch = Number(pitch) || 1.0;
    const voices = window.speechSynthesis.getVoices();
    if (voiceName) {
      const found = voices.find((v) => v.name === voiceName);
      if (found) utter.voice = found;
    }
    this.speakingId = id;
    if (btnEl) btnEl.classList.add('active');
    utter.onend = () => this.stop();
    utter.onerror = () => this.stop();
    window.speechSynthesis.speak(utter);
  }
};

/* ---------- App Router, Theme, Notifications & Overlays ---------- */
const App = {
  currentView: 'chat',
  init() {
    try {
      const shell = document.getElementById('app');
      if (shell && shell.clientHeight < 100) {
        shell.style.height = '100vh';
      }
      Store.load();
      this.applyTheme();
      this.registerServiceWorker();
      this.renderProfileBadge();

    if (typeof ChatUI !== 'undefined') ChatUI.init();
    if (typeof SettingsUI !== 'undefined') SettingsUI.init();
    if (typeof KnowledgeUI !== 'undefined') KnowledgeUI.init();
    if (typeof StudioUI !== 'undefined') StudioUI.init();

    this.renderSearchPill();
    this.navigate('chat');
    this.refreshIcons();

      if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = () => { if (Store.state.settings.theme === 'system') this.applyTheme(); };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else if (mq.addListener) mq.addListener(onChange);
      }
      window.addEventListener('load', () => this.refreshIcons());
    } catch (err) {
      const pane = document.getElementById('view-chat');
      if (pane) {
        pane.innerHTML = `<div style="padding:24px;color:#f28b82;font-family:sans-serif"><h3>App Startup Error</h3><pre style="white-space:pre-wrap">${String(err && err.stack || err)}</pre></div>`;
      }
      console.error('App init error:', err);
    }
  },

  registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  },

  applyTheme() {
    const pref = Store.state.settings.theme || 'dark';
    let resolved = pref;
    if (pref === 'system') {
      resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#000000' : '#ffffff');
    if (this.syncSearchPill) this.syncSearchPill();
  },

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  renderProfileBadge() {
    const { name, initial, avatarColor } = Store.state.profile;
    const { primaryKey, secondaryKey, activeSlot } = Store.state.api;
    const av = document.getElementById('sidebar-avatar');
    const nm = document.getElementById('sidebar-username');
    const st = document.getElementById('sidebar-key-status');
    if (av) {
      av.textContent = (initial || name?.[0] || 'S').toUpperCase();
      av.style.background = avatarColor || '#1a73e8';
    }
    if (nm) nm.textContent = name || 'Personal Workspace';
    if (st) {
      const has1 = !!primaryKey.trim();
      const has2 = !!secondaryKey.trim();
      if (has1 && has2) st.textContent = `Dual Key (${activeSlot === 'secondary' ? 'Backup' : 'Primary'})`;
      else if (has1 || has2) st.textContent = 'API Key Connected';
      else st.textContent = 'Tap to add API Key';
    }
  },

  openSidebar() {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    if (window.innerWidth >= 960) {
      sb.classList.toggle('collapsed-desktop');
      return;
    }
    sb.classList.add('open');
    bd.classList.remove('hidden');
  },

  closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  },

  navigate(view, subParam = null) {
    this.currentView = view;
    this.closeSidebar();
    this.closeAllSheets();

    document.querySelectorAll('.view-pane').forEach((p) => p.classList.remove('active'));
    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.sidebar-nav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });

    if (view === 'chat' && typeof ChatUI !== 'undefined') ChatUI.render();
    if (view === 'settings' && typeof SettingsUI !== 'undefined') SettingsUI.render(subParam || 'main');
    if (view === 'notebooks' && typeof KnowledgeUI !== 'undefined') KnowledgeUI.renderNotebook(subParam);
    if (view === 'gems' && typeof KnowledgeUI !== 'undefined') KnowledgeUI.renderGems();
    if (view === 'students' && typeof KnowledgeUI !== 'undefined') KnowledgeUI.renderStudents();
    if (view === 'images' && typeof StudioUI !== 'undefined') StudioUI.renderImages();
    if (view === 'library' && typeof StudioUI !== 'undefined') StudioUI.renderLibrary(subParam);
    if (view === 'scheduled' && typeof StudioUI !== 'undefined') StudioUI.renderScheduled();
    if (view === 'canvas' && typeof StudioUI !== 'undefined') StudioUI.renderCanvas(subParam);
    if (view === 'research' && typeof StudioUI !== 'undefined') StudioUI.renderResearch();

    this.updateSearchPillVisibility();
    this.refreshIcons();
  },

  renderSearchPill() {
    if (document.getElementById('live-search-pill')) return;
    const pill = document.createElement('button');
    pill.id = 'live-search-pill';
    pill.type = 'button';
    pill.style.cssText = [
      'position:fixed',
      'top:58px',
      'right:14px',
      'z-index:45',
      'display:inline-flex',
      'align-items:center',
      'gap:6px',
      'padding:5px 11px',
      'border-radius:999px',
      'font-size:12px',
      'font-weight:500',
      'cursor:pointer',
      'backdrop-filter:blur(8px)',
      'transition:all 0.2s ease'
    ].join(';');
    pill.onclick = () => this.toggleGoogleSearch();
    document.body.appendChild(pill);
    this.syncSearchPill();
  },

  syncSearchPill() {
    const pill = document.getElementById('live-search-pill');
    if (!pill) return;
    const on = Boolean(Store.state.settings.googleSearchEnabled);
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (on) {
      pill.style.background = isLight ? 'rgba(26,115,232,0.12)' : 'rgba(138,180,248,0.16)';
      pill.style.color = isLight ? '#1a73e8' : '#8ab4f8';
      pill.style.border = isLight ? '1px solid rgba(26,115,232,0.35)' : '1px solid rgba(138,180,248,0.38)';
      pill.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:#34a853;display:inline-block"></span><span>Search: ON</span>';
    } else {
      pill.style.background = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)';
      pill.style.color = isLight ? '#5f6368' : '#9aa0a6';
      pill.style.border = isLight ? '1px solid rgba(0,0,0,0.15)' : '1px solid rgba(255,255,255,0.14)';
      pill.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:#9aa0a6;display:inline-block"></span><span>Search: OFF</span>';
    }
  },

  updateSearchPillVisibility() {
    const pill = document.getElementById('live-search-pill');
    if (!pill) return;
    pill.style.display = this.currentView === 'chat' ? 'inline-flex' : 'none';
    this.syncSearchPill();
  },

  toggleGoogleSearch() {
    Store.state.settings.googleSearchEnabled = !Store.state.settings.googleSearchEnabled;
    Store.save();
    this.syncSearchPill();
    this.toast(
      Store.state.settings.googleSearchEnabled
        ? '🌐 Live Google Search: ON (ताजी माहिती व लिंक्स मिळतील)'
        : 'Search: OFF (फक्त AI मेमरी आणि कोटा बचत)'
    );
  },

  newChat(opts = {}) {
    if (typeof ChatUI !== 'undefined') ChatUI.startNewChat(opts);
    this.navigate('chat');
  },

  openSheet(html) {
    const sheet = document.getElementById('bottom-sheet');
    const bd = document.getElementById('sheet-backdrop');
    sheet.innerHTML = `<div class="sheet-handle"></div>${html}`;
    sheet.classList.remove('hidden');
    bd.classList.remove('hidden');
    this.refreshIcons();
  },

  openModal(title, bodyHtml) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-card" onclick="event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-title">${MD.escapeHtml(title)}</div>
          <button class="icon-btn sm" onclick="App.closeModal()"><i data-lucide="x"></i></button>
        </div>
        <div>${bodyHtml}</div>
      </div>
    `;
    root.onclick = () => this.closeModal();
    root.classList.remove('hidden');
    this.refreshIcons();
  },

  closeModal() {
    const root = document.getElementById('modal-root');
    if (typeof ChatUI !== 'undefined' && ChatUI.stopCameraStream) ChatUI.stopCameraStream();
    root.classList.add('hidden');
    root.innerHTML = '';
  },

  closeAllSheets() {
    document.getElementById('bottom-sheet').classList.add('hidden');
    document.getElementById('sheet-backdrop').classList.add('hidden');
    document.querySelectorAll('.dropdown-menu').forEach((m) => m.remove());
  },

  toast(msg, ms = 2800) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(() => { el.remove(); }, ms);
  },

  notify(title, body, type = 'responses') {
    if (!Store.state.settings.notifications[type]) return;
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body, icon: './icon.svg' }); } catch (_) {}
    } else {
      this.toast(`${title}: ${body}`);
    }
  }
};

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => App.init());
} else {
  App.init();
}
