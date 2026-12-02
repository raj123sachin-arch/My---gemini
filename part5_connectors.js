/* ============================================================================
   PART 5: Connectors & Extensions Engine (v22)
   - Dedicated Connectors UI (Cards, Brand Logos, Toggle Switches, Key/OAuth Setup)
   - Google OAuth 2.0 (Google Identity Services) for Gmail, Drive, Calendar, Docs
   - Real Gemini API Function Calling (tools / functionDeclarations) Loop
   - Rich In-Chat Tool Cards (YouTube Videos, Weather, Maps Places, Workspace, GitHub)
   - Live @Mention Autocomplete & + Menu Active Connectors Strip
   ============================================================================ */

const CONNECTOR_DEFS = [
  {
    id: 'search',
    handle: '@Search',
    name: 'Google Search',
    group: 'google',
    desc: 'Real-time web grounding & clickable live sources via Gemini API.',
    needs: 'none',
    badge: 'Built-in',
    color: '#4285f4',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-1 2.3-2 3v2.5h3.2c1.9-1.8 3.1-4.3 3.1-7.3z"/><path fill="#34A853" d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.2-2.5c-.9.6-2.1 1-3.6 1-2.8 0-5.1-1.9-6-4.4H2.7v2.6C4.4 19.6 7.9 22 12 22z"/><path fill="#FBBC05" d="M6 13.6c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7H2.7C2 8.4 1.6 10 1.6 11.6s.4 3.2 1.1 4.6l3.3-2.6z"/><path fill="#EA4335" d="M12 5.2c1.5 0 2.9.5 3.9 1.5l2.9-2.9C17.1 2.2 14.8 1.2 12 1.2 7.9 1.2 4.4 3.6 2.7 7l3.3 2.6c.9-2.5 3.2-4.4 6-4.4z"/></svg>`
  },
  {
    id: 'youtube',
    handle: '@YouTube',
    name: 'YouTube',
    group: 'google',
    desc: 'Search videos via YouTube Data API v3 & show playable video cards in chat.',
    needs: 'key',
    keyField: 'youtubeApiKey',
    keyLabel: 'YouTube Data API v3 Key',
    keyHint: 'Google Cloud Console → APIs & Services → Enable YouTube Data API v3 → Credentials → API Key',
    color: '#ff0000',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2" y="5" width="20" height="14" rx="4" fill="#FF0000"/><polygon points="10,9 16,12 10,15" fill="#FFFFFF"/></svg>`
  },
  {
    id: 'maps',
    handle: '@Maps',
    name: 'Google Maps',
    group: 'google',
    desc: 'Find places, cafes, shops & directions (Google Places API or Free OSM fallback).',
    needs: 'optional_key',
    keyField: 'mapsApiKey',
    keyLabel: 'Google Maps Places API Key (Optional)',
    keyHint: 'Optional: Enable "Places API (New)" in Google Cloud. Leave blank to use free OpenStreetMap + Google Maps links.',
    color: '#34a853',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><path fill="#34A853" d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7z"/><circle cx="12" cy="9" r="2.7" fill="#FFFFFF"/></svg>`
  },
  {
    id: 'gmail',
    handle: '@Gmail',
    name: 'Gmail',
    group: 'workspace',
    desc: 'Search & summarize your emails using Google OAuth 2.0 (read-only).',
    needs: 'oauth',
    scope: 'https://www.googleapis.com/auth/gmail.readonly',
    color: '#ea4335',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="2" y="4" width="20" height="16" rx="3" fill="#1e222a" stroke="#EA4335" stroke-width="1.6"/><path d="M3.5 6.5L12 13l8.5-6.5" fill="none" stroke="#EA4335" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  },
  {
    id: 'drive',
    handle: '@Drive',
    name: 'Google Drive',
    group: 'workspace',
    desc: 'Search your Drive files, PDFs & folders directly from chat.',
    needs: 'oauth',
    scope: 'https://www.googleapis.com/auth/drive.metadata.readonly',
    color: '#fbbc04',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><polygon points="8.5,3 15.5,3 22,14.5 15,14.5" fill="#FBBC05"/><polygon points="2,14.5 8.5,3 12,9.2 5.5,20.5" fill="#34A853"/><polygon points="5.5,20.5 9,14.5 22,14.5 18.5,20.5" fill="#4285F4"/></svg>`
  },
  {
    id: 'calendar',
    handle: '@Calendar',
    name: 'Google Calendar',
    group: 'workspace',
    desc: 'Check upcoming events, meetings & daily schedule.',
    needs: 'oauth',
    scope: 'https://www.googleapis.com/auth/calendar.readonly',
    color: '#4285f4',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="4" width="18" height="17" rx="3" fill="#4285F4"/><rect x="6" y="9" width="12" height="9" rx="1.5" fill="#FFFFFF"/><text x="12" y="16" text-anchor="middle" font-size="8" font-weight="700" fill="#1A73E8">31</text></svg>`
  },
  {
    id: 'docs',
    handle: '@Docs',
    name: 'Google Docs',
    group: 'workspace',
    desc: 'Read and summarize your Google Docs content via OAuth 2.0.',
    needs: 'oauth',
    scope: 'https://www.googleapis.com/auth/documents.readonly',
    color: '#4c8df6',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 2h8l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#4285F4"/><path d="M8 12h8M8 15.5h8M8 19h5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/></svg>`
  },
  {
    id: 'weather',
    handle: '@Weather',
    name: 'Weather',
    group: 'thirdparty',
    desc: 'Live temperature, humidity & 3-day forecast (Free Open-Meteo or OpenWeatherMap).',
    needs: 'optional_key',
    keyField: 'weatherApiKey',
    keyLabel: 'OpenWeatherMap API Key (Optional)',
    keyHint: 'Works FREE with zero key via Open-Meteo! Optionally paste an OpenWeatherMap key if preferred.',
    color: '#fdd663',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="10" cy="10" r="4.5" fill="#FDD663"/><path d="M8 19h9.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6-1.2A3.5 3.5 0 0 0 8 19z" fill="#8AB4F8"/></svg>`
  },
  {
    id: 'github',
    handle: '@GitHub',
    name: 'GitHub',
    group: 'thirdparty',
    desc: 'Search repositories, issues & code (public free, or add PAT for private repos).',
    needs: 'optional_key',
    keyField: 'githubToken',
    keyLabel: 'GitHub Personal Access Token (Optional)',
    keyHint: 'Public repos work without a token. Add a PAT (ghp_... / github_pat_...) for private repos & higher rate limits.',
    color: '#e8eaed',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><path fill="#E8EAED" d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.26C22 6.58 17.52 2 12 2z"/></svg>`
  },
  {
    id: 'notion',
    handle: '@Notion',
    name: 'Notion',
    group: 'thirdparty',
    desc: 'Search your Notion pages & databases (requires Token + CORS Proxy URL).',
    needs: 'notion',
    keyField: 'notionToken',
    keyLabel: 'Notion Integration Token',
    keyHint: 'Notion blocks direct browser requests (CORS). Add your Notion Token + your Cloudflare Worker / CORS Proxy URL.',
    color: '#ffffff',
    logoSvg: `<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="3" width="18" height="18" rx="3.5" fill="#1b1d22" stroke="#E8EAED" stroke-width="1.6"/><text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">N</text></svg>`
  }
];

function createDefaultConnectorsState() {
  return {
    enabled: {
      search: true,
      youtube: false,
      maps: true,
      gmail: false,
      drive: false,
      calendar: false,
      docs: false,
      weather: true,
      github: false,
      notion: false
    },
    keys: {
      youtubeApiKey: '',
      mapsApiKey: '',
      weatherApiKey: '',
      githubToken: '',
      notionToken: '',
      notionProxyUrl: '',
      googleOAuthClientId: ''
    }
  };
}

const ConnectorsStore = {
  get() {
    if (!Store.state.settings.connectors) {
      Store.state.settings.connectors = createDefaultConnectorsState();
    }
    const c = Store.state.settings.connectors;
    const def = createDefaultConnectorsState();
    c.enabled = { ...def.enabled, ...(c.enabled || {}) };
    c.keys = { ...def.keys, ...(c.keys || {}) };
    // Keep search toggle strictly synced with googleSearchEnabled
    c.enabled.search = Boolean(Store.state.settings.googleSearchEnabled);
    return c;
  },

  isEnabled(id) {
    if (id === 'search') return Boolean(Store.state.settings.googleSearchEnabled);
    return Boolean(this.get().enabled[id]);
  },

  setEnabled(id, val) {
    const c = this.get();
    const boolVal = Boolean(val);
    c.enabled[id] = boolVal;
    if (id === 'search') {
      Store.state.settings.googleSearchEnabled = boolVal;
      if (App.syncSearchPill) App.syncSearchPill();
    }
    Store.save();
  },

  getKey(field) {
    return (this.get().keys[field] || '').trim();
  },

  setKey(field, val) {
    const c = this.get();
    c.keys[field] = String(val || '').trim();
    Store.save();
  },

  getActiveDefs() {
    return CONNECTOR_DEFS.filter((d) => this.isEnabled(d.id));
  },

  getActiveCount() {
    return this.getActiveDefs().length;
  }
};

/* ---------- Google OAuth 2.0 (Google Identity Services — Client-Side Token Flow) ---------- */
const GoogleAuth = {
  _token: null,
  _expiresAt: 0,
  _gisLoading: null,

  isSignedIn() {
    return Boolean(this._token && Date.now() < this._expiresAt - 15000);
  },

  getToken() {
    return this.isSignedIn() ? this._token : null;
  },

  getRemainingMin() {
    if (!this.isSignedIn()) return 0;
    return Math.max(1, Math.round((this._expiresAt - Date.now()) / 60000));
  },

  loadGisScript() {
    if (window.google?.accounts?.oauth2) return Promise.resolve();
    if (this._gisLoading) return this._gisLoading;
    this._gisLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        this._gisLoading = null;
        reject(new Error('Google OAuth स्क्रिप्ट लोड झाली नाही (इंटरनेट तपासा).'));
      };
      document.head.appendChild(s);
    });
    return this._gisLoading;
  },

  async signIn(extraScopes = []) {
    const clientId = ConnectorsStore.getKey('googleOAuthClientId');
    if (!clientId) {
      throw new Error('आधी Google OAuth Client ID सेट करा (Connectors → Workspace Setup).');
    }
    await this.loadGisScript();
    if (!window.google?.accounts?.oauth2) {
      throw new Error('Google Identity Services उपलब्ध नाही.');
    }

    const baseScopes = [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/drive.metadata.readonly',
      'https://www.googleapis.com/auth/calendar.readonly',
      'https://www.googleapis.com/auth/documents.readonly',
      ...extraScopes
    ];
    const scopeStr = [...new Set(baseScopes)].join(' ');

    return new Promise((resolve, reject) => {
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: scopeStr,
          callback: (resp) => {
            if (resp && resp.access_token) {
              this._token = resp.access_token;
              this._expiresAt = Date.now() + (Number(resp.expires_in) || 3500) * 1000;
              resolve(this._token);
            } else {
              reject(new Error(resp?.error_description || resp?.error || 'Google लॉगिन रद्द झाले किंवा अयशस्वी झाले.'));
            }
          },
          error_callback: (err) => {
            reject(new Error(err?.message || 'Google OAuth पॉप-अप उघडू शकले नाही.'));
          }
        });
        tokenClient.requestAccessToken({ prompt: this._token ? '' : 'consent' });
      } catch (err) {
        reject(err);
      }
    });
  },

  signOut() {
    const tok = this._token;
    this._token = null;
    this._expiresAt = 0;
    try {
      if (tok && window.google?.accounts?.oauth2?.revoke) {
        window.google.accounts.oauth2.revoke(tok, () => {});
      }
    } catch (_) {}
  }
};

/* ---------- Gemini Function Calling Declarations & Live Tool Executors ---------- */
const ConnectorsEngine = {
  _declarationsMap: {
    youtube: {
      name: 'search_youtube',
      description: 'Search YouTube videos using YouTube Data API v3. Use when the user asks for videos, tutorials, songs, or uses @YouTube.',
      parameters: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING', description: 'Search query for YouTube videos' },
          maxResults: { type: 'INTEGER', description: 'Number of videos to return (1 to 6, default 4)' }
        },
        required: ['query']
      }
    },
    gmail: {
      name: 'search_gmail',
      description: 'Search and read snippets of the user Gmail inbox. Use when user asks about emails, messages, bills, or uses @Gmail.',
      parameters: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING', description: 'Gmail search query (e.g. "from:amazon", "is:unread", "invoice", or empty for latest emails)' },
          maxResults: { type: 'INTEGER', description: 'Max emails to fetch (1 to 8, default 5)' }
        },
        required: ['query']
      }
    },
    drive: {
      name: 'search_drive',
      description: 'Search files and documents in the user Google Drive. Use when user asks to find Drive files or uses @Drive.',
      parameters: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING', description: 'File name keyword to search in Google Drive' },
          maxResults: { type: 'INTEGER', description: 'Max files to return (1 to 10, default 6)' }
        },
        required: ['query']
      }
    },
    calendar: {
      name: 'list_calendar_events',
      description: 'List upcoming events from the user Google Calendar. Use when user asks about schedule, meetings, appointments, or uses @Calendar.',
      parameters: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING', description: 'Optional keyword filter for events' },
          daysAhead: { type: 'INTEGER', description: 'Number of days ahead to check (default 7)' }
        }
      }
    },
    docs: {
      name: 'read_google_doc',
      description: 'Find and read text content of a Google Doc by title or document ID. Use when user asks to summarize/read a Google Doc or uses @Docs.',
      parameters: {
        type: 'OBJECT',
        properties: {
          queryOrDocId: { type: 'STRING', description: 'Google Doc title to search for, or exact Google Doc ID' }
        },
        required: ['queryOrDocId']
      }
    },
    maps: {
      name: 'search_maps_places',
      description: 'Search places, restaurants, nurseries, shops, addresses, and locations on Google Maps. Use when user asks for places or uses @Maps.',
      parameters: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING', description: 'Place search query including city/area (e.g. "plant nursery in Nagpur", "cafes near Sitabuldi Nagpur")' }
        },
        required: ['query']
      }
    },
    weather: {
      name: 'get_weather',
      description: 'Get live current weather and 3-day forecast for any city. Use when user asks about temperature, rain, weather, or uses @Weather.',
      parameters: {
        type: 'OBJECT',
        properties: {
          city: { type: 'STRING', description: 'City name (e.g. "Nagpur", "Pune", "Mumbai")' }
        },
        required: ['city']
      }
    },
    github: {
      name: 'search_github',
      description: 'Search GitHub repositories or issues. Use when user asks about GitHub repos, code projects, or uses @GitHub.',
      parameters: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING', description: 'GitHub search query (e.g. "esp32 hydroponics", "user:raj123sachin-arch")' },
          type: { type: 'STRING', description: 'Either "repositories" or "issues" (default "repositories")' }
        },
        required: ['query']
      }
    },
    notion: {
      name: 'search_notion',
      description: 'Search Notion workspace pages and databases. Use when user asks about Notion notes or uses @Notion.',
      parameters: {
        type: 'OBJECT',
        properties: {
          query: { type: 'STRING', description: 'Search keyword for Notion pages' }
        },
        required: ['query']
      }
    }
  },

  _fnToConnectorId: {
    search_youtube: 'youtube',
    search_gmail: 'gmail',
    search_drive: 'drive',
    list_calendar_events: 'calendar',
    read_google_doc: 'docs',
    search_maps_places: 'maps',
    get_weather: 'weather',
    search_github: 'github',
    search_notion: 'notion'
  },

  _intentPatterns: {
    youtube: /\b(youtube|yt|video|videos|watch|tutorial|song)\b|(युट्यूब|यूट्यूब|व्हिडिओ|गाणं|गाणे)/i,
    gmail: /\b(gmail|email|emails|inbox|mail|mails)\b|(जीमेल|ईमेल|मेल)/i,
    drive: /\b(google\s*drive|drive\s*files?|my\s*drive)\b|(गुगल\s*ड्राईव्ह|ड्राईव्ह)/i,
    calendar: /\b(calendar|schedule|meeting|meetings|events?|appointment)\b|(कॅलेंडर|मीटिंग|वेळापत्रक)/i,
    docs: /\b(google\s*docs?|gdoc)\b|(गुगल\s*डॉक)/i,
    maps: /\b(google\s*maps?|directions?|nearby|near\s+me|location|address|route)\b|(नकाशा|मॅप|जवळच|जवळचे|ठिकाण|पत्ता)/i,
    weather: /\b(weather|temperature|forecast|rain|humidity|climate\s+today)\b|(हवामान|तापमान|पाऊस|थंडी|उष्णता)/i,
    github: /\b(github|repo|repos|repository|pull\s*request)\b|(गिटहब)/i,
    notion: /\b(notion)\b|(नोशन)/i
  },

  parseMentions(text) {
    const found = [];
    const raw = String(text || '');
    for (const d of CONNECTOR_DEFS) {
      const re = new RegExp(`(^|\\s)${d.handle}\\b`, 'i');
      if (re.test(raw)) found.push(d.id);
    }
    return found;
  },

  resolveToolPlan(userText) {
    const mentions = this.parseMentions(userText);

    // Explicit @Search forces Gemini built-in Google Search Grounding
    if (mentions.length === 1 && mentions[0] === 'search') {
      return { mode: 'search', declarations: [], forced: ['search'] };
    }

    // Explicit @Connector mention(s) -> force Gemini Function Calling with those connectors
    const fnMentions = mentions.filter((id) => id !== 'search' && this._declarationsMap[id]);
    if (fnMentions.length > 0) {
      // Check if user mentioned a disabled connector — politely notify and still auto-allow or inform
      const disabledNames = fnMentions
        .filter((id) => !ConnectorsStore.isEnabled(id))
        .map((id) => CONNECTOR_DEFS.find((d) => d.id === id)?.handle || id);
      if (disabledNames.length > 0) {
        App.toast(`${disabledNames.join(', ')} सध्या OFF आहे — Connectors मधून ON कर (तरीही प्रयत्न करत आहे).`);
      }
      return {
        mode: 'functions',
        declarations: fnMentions.map((id) => this._declarationsMap[id]),
        forced: fnMentions
      };
    }

    // No explicit @mention: check active function connectors
    const activeFnIds = CONNECTOR_DEFS
      .filter((d) => d.id !== 'search' && ConnectorsStore.isEnabled(d.id) && this._declarationsMap[d.id])
      .map((d) => d.id);

    if (activeFnIds.length === 0) {
      return { mode: 'search', declarations: [], forced: [] };
    }

    const searchOn = ConnectorsStore.isEnabled('search');
    if (!searchOn) {
      // Search is OFF -> hand all active function connectors to Gemini freely
      return {
        mode: 'functions',
        declarations: activeFnIds.map((id) => this._declarationsMap[id]),
        forced: []
      };
    }

    // Both Search & Connectors are ON -> avoid Gemini v1beta mixed-tool 400 error by routing on intent
    const matchedIds = activeFnIds.filter((id) => this._intentPatterns[id]?.test(userText || ''));
    if (matchedIds.length > 0) {
      return {
        mode: 'functions',
        declarations: matchedIds.map((id) => this._declarationsMap[id]),
        forced: matchedIds
      };
    }

    return { mode: 'search', declarations: [], forced: [] };
  },

  async executeTool(fnName, args = {}) {
    try {
      if (fnName === 'search_youtube') return await this._execYouTube(args);
      if (fnName === 'search_gmail') return await this._execGmail(args);
      if (fnName === 'search_drive') return await this._execDrive(args);
      if (fnName === 'list_calendar_events') return await this._execCalendar(args);
      if (fnName === 'read_google_doc') return await this._execDocs(args);
      if (fnName === 'search_maps_places') return await this._execMaps(args);
      if (fnName === 'get_weather') return await this._execWeather(args);
      if (fnName === 'search_github') return await this._execGitHub(args);
      if (fnName === 'search_notion') return await this._execNotion(args);
      return { data: { error: `Unknown tool: ${fnName}` }, cards: [] };
    } catch (err) {
      return { data: { error: err?.message || String(err) }, cards: [] };
    }
  },

  /* --- 1. YouTube Data API v3 --- */
  async _execYouTube({ query, maxResults = 4 }) {
    const key = ConnectorsStore.getKey('youtubeApiKey');
    if (!key) {
      return {
        data: { error: 'YouTube Data API v3 Key सेट केलेली नाही. Customise → Connectors → YouTube मधून API Key जोडा.' },
        cards: []
      };
    }
    const max = Math.min(6, Math.max(1, Number(maxResults) || 4));
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=${max}&q=${encodeURIComponent(query)}&key=${encodeURIComponent(key)}`;
    const res = await fetch(url);
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `YouTube HTTP ${res.status}`);

    const items = (json.items || []).map((it) => ({
      videoId: it.id?.videoId,
      title: it.snippet?.title || 'Untitled Video',
      channel: it.snippet?.channelTitle || '',
      publishedAt: (it.snippet?.publishedAt || '').slice(0, 10),
      thumbnail: it.snippet?.thumbnails?.medium?.url || it.snippet?.thumbnails?.default?.url || '',
      url: `https://www.youtube.com/watch?v=${it.id?.videoId}`
    })).filter((v) => v.videoId);

    return {
      data: { query, count: items.length, videos: items },
      cards: items.map((v) => ({ type: 'youtube', ...v }))
    };
  },

  /* --- 2. Gmail REST API (OAuth 2.0) --- */
  async _execGmail({ query = '', maxResults = 5 }) {
    const token = GoogleAuth.getToken();
    if (!token) {
      return {
        data: { error: 'Google अकाउंट लॉगिन नाही. Customise → Connectors → Google Workspace मध्ये "Sign in with Google" वर टॅप करा.' },
        cards: []
      };
    }
    const max = Math.min(8, Math.max(1, Number(maxResults) || 5));
    const listUrl = `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${max}${query ? `&q=${encodeURIComponent(query)}` : ''}`;
    const listRes = await fetch(listUrl, { headers: { Authorization: `Bearer ${token}` } });
    const listJson = await listRes.json();
    if (!listRes.ok) throw new Error(listJson?.error?.message || `Gmail HTTP ${listRes.status}`);

    const ids = (listJson.messages || []).slice(0, max).map((m) => m.id);
    const emails = [];
    for (const id of ids) {
      const mRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!mRes.ok) continue;
      const mData = await mRes.json();
      const hdrs = mData.payload?.headers || [];
      const getH = (n) => hdrs.find((h) => h.name.toLowerCase() === n.toLowerCase())?.value || '';
      emails.push({
        id,
        subject: getH('Subject') || '(No subject)',
        from: getH('From'),
        date: getH('Date'),
        snippet: mData.snippet || '',
        url: `https://mail.google.com/mail/u/0/#inbox/${id}`
      });
    }

    return {
      data: { query, count: emails.length, emails },
      cards: emails.slice(0, 4).map((e) => ({
        type: 'link',
        source: 'Gmail',
        icon: 'mail',
        color: '#ea4335',
        title: e.subject,
        sub: `${e.from.replace(/<[^>]+>/g, '').trim()} • ${e.snippet.slice(0, 75)}`,
        url: e.url
      }))
    };
  },

  /* --- 3. Google Drive REST API (OAuth 2.0) --- */
  async _execDrive({ query = '', maxResults = 6 }) {
    const token = GoogleAuth.getToken();
    if (!token) {
      return {
        data: { error: 'Google अकाउंट लॉगिन नाही. Connectors → Google Workspace मध्ये "Sign in with Google" करा.' },
        cards: []
      };
    }
    const max = Math.min(10, Math.max(1, Number(maxResults) || 6));
    const safeQ = String(query || '').replace(/'/g, "\\'");
    const qParam = safeQ ? `name contains '${safeQ}' and trashed = false` : 'trashed = false';
    const url = `https://www.googleapis.com/drive/v3/files?pageSize=${max}&q=${encodeURIComponent(qParam)}&fields=files(id,name,mimeType,modifiedTime,webViewLink)&orderBy=modifiedTime desc`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `Drive HTTP ${res.status}`);

    const files = (json.files || []).map((f) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      modified: (f.modifiedTime || '').slice(0, 10),
      url: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`
    }));

    return {
      data: { query, count: files.length, files },
      cards: files.slice(0, 4).map((f) => ({
        type: 'link',
        source: 'Drive',
        icon: 'hard-drive',
        color: '#fbbc04',
        title: f.name,
        sub: `Updated ${f.modified}`,
        url: f.url
      }))
    };
  },

  /* --- 4. Google Calendar REST API (OAuth 2.0) --- */
  async _execCalendar({ query = '', daysAhead = 7 }) {
    const token = GoogleAuth.getToken();
    if (!token) {
      return {
        data: { error: 'Google अकाउंट लॉगिन नाही. Connectors → Google Workspace मध्ये "Sign in with Google" करा.' },
        cards: []
      };
    }
    const now = new Date();
    const end = new Date(now.getTime() + Math.min(60, Math.max(1, Number(daysAhead) || 7)) * 86400000);
    let url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=10&timeMin=${encodeURIComponent(now.toISOString())}&timeMax=${encodeURIComponent(end.toISOString())}`;
    if (query) url += `&q=${encodeURIComponent(query)}`;

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error?.message || `Calendar HTTP ${res.status}`);

    const events = (json.items || []).map((ev) => ({
      summary: ev.summary || '(Untitled event)',
      start: ev.start?.dateTime || ev.start?.date || '',
      end: ev.end?.dateTime || ev.end?.date || '',
      location: ev.location || '',
      url: ev.htmlLink || 'https://calendar.google.com'
    }));

    return {
      data: { daysAhead, count: events.length, events },
      cards: events.slice(0, 4).map((ev) => ({
        type: 'link',
        source: 'Calendar',
        icon: 'calendar',
        color: '#4285f4',
        title: ev.summary,
        sub: `${ev.start.replace('T', ' ').slice(0, 16)}${ev.location ? ' • ' + ev.location : ''}`,
        url: ev.url
      }))
    };
  },

  /* --- 5. Google Docs REST API (OAuth 2.0) --- */
  async _execDocs({ queryOrDocId = '' }) {
    const token = GoogleAuth.getToken();
    if (!token) {
      return {
        data: { error: 'Google अकाउंट लॉगिन नाही. Connectors → Google Workspace मध्ये "Sign in with Google" करा.' },
        cards: []
      };
    }
    let docId = String(queryOrDocId || '').trim();
    let docTitle = docId;

    // If it doesn't look like a raw Doc ID, find it via Drive first
    if (!/^[a-zA-Z0-9_-]{25,}$/.test(docId)) {
      const safeQ = docId.replace(/'/g, "\\'");
      const qParam = `mimeType='application/vnd.google-apps.document' and name contains '${safeQ}' and trashed=false`;
      const sRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?pageSize=3&q=${encodeURIComponent(qParam)}&fields=files(id,name,webViewLink)`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const sJson = await sRes.json();
      const first = sJson.files?.[0];
      if (!first) return { data: { error: `"${docId}" नावाचं Google Doc सापडलं नाही.` }, cards: [] };
      docId = first.id;
      docTitle = first.name;
    }

    const dRes = await fetch(`https://docs.googleapis.com/v1/documents/${encodeURIComponent(docId)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const doc = await dRes.json();
    if (!dRes.ok) throw new Error(doc?.error?.message || `Docs HTTP ${dRes.status}`);

    const chunks = [];
    for (const el of (doc.body?.content || [])) {
      const elems = el.paragraph?.elements || [];
      for (const e of elems) {
        if (e.textRun?.content) chunks.push(e.textRun.content);
      }
    }
    const contentText = chunks.join('').trim().slice(0, 12000);
    const url = `https://docs.google.com/document/d/${docId}/edit`;

    return {
      data: { id: docId, title: doc.title || docTitle, url, excerpt: contentText },
      cards: [{
        type: 'link',
        source: 'Docs',
        icon: 'file-text',
        color: '#4c8df6',
        title: doc.title || docTitle,
        sub: contentText.slice(0, 85),
        url
      }]
    };
  },

  /* --- 6. Google Maps (Places API New + Free OSM Nominatim Fallback) --- */
  async _execMaps({ query }) {
    const key = ConnectorsStore.getKey('mapsApiKey');
    if (key) {
      const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.googleMapsUri'
        },
        body: JSON.stringify({ textQuery: query, maxResultCount: 5 })
      });
      const json = await res.json();
      if (res.ok && Array.isArray(json.places)) {
        const places = json.places.map((p) => ({
          name: p.displayName?.text || 'Place',
          address: p.formattedAddress || '',
          rating: p.rating || null,
          reviews: p.userRatingCount || 0,
          url: p.googleMapsUri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.formattedAddress || p.displayName?.text || query)}`
        }));
        return {
          data: { provider: 'Google Places', query, places },
          cards: places.slice(0, 4).map((p) => ({
            type: 'link',
            source: 'Maps',
            icon: 'map-pin',
            color: '#34a853',
            title: p.name,
            sub: `${p.rating ? '★ ' + p.rating + ' • ' : ''}${p.address}`,
            url: p.url
          }))
        };
      }
    }

    // Free zero-key fallback: OpenStreetMap Nominatim + clickable Google Maps links
    const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(query)}`;
    const res = await fetch(osmUrl, { headers: { Accept: 'application/json' } });
    const list = await res.json();
    const places = (Array.isArray(list) ? list : []).map((p) => ({
      name: (p.display_name || '').split(',')[0] || query,
      address: p.display_name || '',
      lat: p.lat,
      lon: p.lon,
      url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.lat},${p.lon}`)}`
    }));

    return {
      data: { provider: 'OpenStreetMap + Google Maps Links', query, count: places.length, places },
      cards: places.slice(0, 4).map((p) => ({
        type: 'link',
        source: 'Maps',
        icon: 'map-pin',
        color: '#34a853',
        title: p.name,
        sub: p.address.slice(0, 90),
        url: p.url
      }))
    };
  },

  /* --- 7. Weather (OpenWeatherMap if key set, else Free Open-Meteo API) --- */
  async _execWeather({ city = 'Nagpur' }) {
    const owmKey = ConnectorsStore.getKey('weatherApiKey');
    if (owmKey) {
      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${encodeURIComponent(owmKey)}`);
      const d = await res.json();
      if (res.ok && d.main) {
        const card = {
          type: 'weather',
          city: `${d.name}${d.sys?.country ? ', ' + d.sys.country : ''}`,
          temp: Math.round(d.main.temp),
          feelsLike: Math.round(d.main.feels_like),
          humidity: d.main.humidity,
          wind: Math.round((d.wind?.speed || 0) * 3.6),
          condition: d.weather?.[0]?.description || 'Clear',
          forecast: []
        };
        return { data: card, cards: [card] };
      }
    }

    // Free zero-key Open-Meteo Geocoding + Forecast API (CORS-friendly!)
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
    const geoJson = await geoRes.json();
    const loc = geoJson?.results?.[0];
    if (!loc) throw new Error(`"${city}" हे शहर सापडलं नाही.`);

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`
    );
    const wx = await wxRes.json();
    const codeMap = {
      0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
      45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 61: 'Light rain', 63: 'Moderate rain',
      65: 'Heavy rain', 80: 'Rain showers', 95: 'Thunderstorm'
    };
    const cur = wx.current || {};
    const daily = wx.daily || {};
    const forecast = (daily.time || []).map((dt, i) => ({
      date: dt,
      max: Math.round(daily.temperature_2m_max?.[i] ?? 0),
      min: Math.round(daily.temperature_2m_min?.[i] ?? 0),
      rainPct: daily.precipitation_probability_max?.[i] ?? 0
    }));

    const card = {
      type: 'weather',
      city: `${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}`,
      temp: Math.round(cur.temperature_2m ?? 0),
      feelsLike: Math.round(cur.apparent_temperature ?? cur.temperature_2m ?? 0),
      humidity: Math.round(cur.relative_humidity_2m ?? 0),
      wind: Math.round(cur.wind_speed_10m ?? 0),
      condition: codeMap[cur.weather_code] || 'Fair',
      forecast
    };
    return { data: card, cards: [card] };
  },

  /* --- 8. GitHub REST API v3 --- */
  async _execGitHub({ query, type = 'repositories' }) {
    const token = ConnectorsStore.getKey('githubToken');
    const headers = { Accept: 'application/vnd.github+json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const endpoint = type === 'issues'
      ? `https://api.github.com/search/issues?q=${encodeURIComponent(query)}&per_page=5`
      : `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&per_page=5`;

    const res = await fetch(endpoint, { headers });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || `GitHub HTTP ${res.status}`);

    const items = (json.items || []).slice(0, 5).map((it) => ({
      name: it.full_name || it.title,
      desc: it.description || it.state || '',
      stars: it.stargazers_count,
      url: it.html_url
    }));

    return {
      data: { query, type, count: items.length, items },
      cards: items.slice(0, 4).map((it) => ({
        type: 'link',
        source: 'GitHub',
        icon: 'git-branch',
        color: '#e8eaed',
        title: it.name,
        sub: `${typeof it.stars === 'number' ? '★ ' + it.stars + ' • ' : ''}${(it.desc || '').slice(0, 80)}`,
        url: it.url
      }))
    };
  },

  /* --- 9. Notion API (with explicit CORS Proxy support) --- */
  async _execNotion({ query }) {
    const token = ConnectorsStore.getKey('notionToken');
    const proxy = ConnectorsStore.getKey('notionProxyUrl');
    if (!token) {
      return {
        data: { error: 'Notion Integration Token सेट केलेला नाही. Connectors → Notion मधून Token जोडा.' },
        cards: []
      };
    }
    const base = proxy ? proxy.replace(/\/+$/, '') : 'https://api.notion.com';
    const url = `${base}/v1/search`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query: query || '', page_size: 5 })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || `Notion HTTP ${res.status}`);

      const pages = (json.results || []).map((p) => {
        const titleProp = Object.values(p.properties || {}).find((v) => v?.type === 'title');
        const title = titleProp?.title?.map((t) => t.plain_text).join('') || p.id;
        return { id: p.id, title, url: p.url || '' };
      });
      return {
        data: { query, count: pages.length, pages },
        cards: pages.slice(0, 4).map((p) => ({
          type: 'link',
          source: 'Notion',
          icon: 'file-text',
          color: '#ffffff',
          title: p.title,
          sub: 'Notion page',
          url: p.url
        }))
      };
    } catch (err) {
      if (!proxy) {
        throw new Error('Notion API थेट ब्राउझरमधून CORS ब्लॉक करते. Connectors → Notion मध्ये तुमचा Cloudflare Worker / CORS Proxy URL टाका.');
      }
      throw err;
    }
  },

  /* ---------- Multi-Turn Gemini Function Calling Loop ---------- */
  async runGeminiWithTools({ contents, systemInstruction = '', declarations = [], onStatus = null, signal = null }) {
    const keys = GeminiAPI.getOrderedKeys();
    if (keys.length === 0) throw new Error('NO_API_KEY');

    const model = GeminiAPI.resolveModel();
    const fullSystem = GeminiAPI.buildSystemPrompt(
      (systemInstruction ? systemInstruction + '\n\n' : '') +
      'CONNECTORS MODE: You have real external tools attached. When a tool can answer the user request (e.g. @YouTube, @Weather, @Maps, @Gmail, @Drive, @Calendar, @Docs, @GitHub, @Notion), call the appropriate function first, then summarize the tool results cleanly and concisely in the user language.'
    );

    const workingContents = JSON.parse(JSON.stringify(contents || []));
    const collectedCards = [];
    const toolsUsed = [];

    const callModelOnce = async () => {
      const payload = {
        contents: workingContents,
        tools: [{ functionDeclarations: declarations }],
        generationConfig: { temperature: 0.5 }
      };
      if (fullSystem) payload.systemInstruction = { parts: [{ text: fullSystem }] };

      let lastErr = null;
      for (let i = 0; i < keys.length; i++) {
        const { slot, key } = keys[i];
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal
        });
        const data = await res.json();
        if (!res.ok) {
          const msg = data?.error?.message || `HTTP ${res.status}`;
          if ((res.status === 429 || res.status === 403 || res.status === 503) && i + 1 < keys.length) {
            App.toast(`${slot} key limit — Backup key वापरत आहे...`);
            lastErr = new Error(msg);
            continue;
          }
          throw new Error(msg);
        }
        Store.trackUsage();
        return data;
      }
      throw lastErr || new Error('Tool call failed');
    };

    for (let round = 0; round < 3; round++) {
      const data = await callModelOnce();
      const cand = data?.candidates?.[0];
      const parts = cand?.content?.parts || [];
      const fnCalls = parts.filter((p) => p.functionCall);

      if (fnCalls.length === 0) {
        const text = parts
          .filter((p) => typeof p.text === 'string' && !p.thought)
          .map((p) => p.text)
          .join('\n')
          .trim() || 'No response text returned.';
        return { text, toolCards: collectedCards, toolsUsed: [...new Set(toolsUsed)] };
      }

      // Push model's functionCall turn verbatim
      workingContents.push({ role: 'model', parts });

      const responseParts = [];
      for (const callPart of fnCalls) {
        const { name, args } = callPart.functionCall;
        const connId = this._fnToConnectorId[name] || name;
        const def = CONNECTOR_DEFS.find((d) => d.id === connId);
        const label = def ? def.handle : name;
        toolsUsed.push(label);
        if (typeof onStatus === 'function') onStatus(`${label} वरून डेटा आणत आहे...`);

        const result = await this.executeTool(name, args || {});
        if (Array.isArray(result.cards) && result.cards.length > 0) {
          collectedCards.push(...result.cards);
        }
        responseParts.push({
          functionResponse: {
            name,
            response: { result: result.data }
          }
        });
      }

      workingContents.push({ role: 'user', parts: responseParts });
      if (typeof onStatus === 'function') onStatus('माहिती जुळवून उत्तर तयार करत आहे...');
    }

    return {
      text: 'टूल कॉल्स पूर्ण झाले, पण अंतिम उत्तर तयार होऊ शकले नाही.',
      toolCards: collectedCards,
      toolsUsed: [...new Set(toolsUsed)]
    };
  },

  /* ---------- Render Rich Tool Result Cards Inside Chat ---------- */
  renderToolCardsHtml(cards = []) {
    if (!Array.isArray(cards) || cards.length === 0) return '';

    const ytCards = cards.filter((c) => c.type === 'youtube');
    const wxCards = cards.filter((c) => c.type === 'weather');
    const linkCards = cards.filter((c) => c.type === 'link');

    let out = '<div class="tool-cards-wrap">';

    if (wxCards.length > 0) {
      out += wxCards.map((w) => `
        <div class="tc-weather-card">
          <div class="tc-wx-top">
            <div>
              <div class="tc-wx-city">${MD.escapeHtml(w.city)}</div>
              <div class="tc-wx-cond">${MD.escapeHtml(w.condition)} &bull; Feels ${w.feelsLike}&deg;C</div>
            </div>
            <div class="tc-wx-temp">${w.temp}&deg;C</div>
          </div>
          <div class="tc-wx-stats">
            <span>💧 Humidity: ${w.humidity}%</span>
            <span>💨 Wind: ${w.wind} km/h</span>
          </div>
          ${Array.isArray(w.forecast) && w.forecast.length > 0 ? `
            <div class="tc-wx-days">
              ${w.forecast.map((d) => `
                <div class="tc-wx-day">
                  <span>${MD.escapeHtml(String(d.date).slice(5))}</span>
                  <strong>${d.max}&deg; / ${d.min}&deg;</strong>
                  <span>☔ ${d.rainPct}%</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `).join('');
    }

    if (ytCards.length > 0) {
      out += `<div class="tc-yt-strip">
        ${ytCards.map((v) => `
          <a class="tc-yt-card" href="${MD.escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">
            <div class="tc-yt-thumb-wrap">
              ${v.thumbnail ? `<img src="${MD.escapeHtml(v.thumbnail)}" alt="" loading="lazy" />` : ''}
              <span class="tc-yt-play"><i data-lucide="play"></i></span>
            </div>
            <div class="tc-yt-body">
              <div class="tc-yt-title">${MD.escapeHtml(v.title)}</div>
              <div class="tc-yt-sub">${MD.escapeHtml(v.channel)}${v.publishedAt ? ' • ' + MD.escapeHtml(v.publishedAt) : ''}</div>
            </div>
          </a>
        `).join('')}
      </div>`;
    }

    if (linkCards.length > 0) {
      out += `<div class="tc-link-list">
        ${linkCards.map((l) => `
          <a class="tc-link-card" href="${MD.escapeHtml(l.url || '#')}" target="_blank" rel="noopener noreferrer">
            <div class="tc-link-icon" style="color:${MD.escapeHtml(l.color || 'var(--accent)')}">
              <i data-lucide="${MD.escapeHtml(l.icon || 'external-link')}"></i>
            </div>
            <div class="tc-link-meta">
              <div class="tc-link-title">${MD.escapeHtml(l.title)}</div>
              <div class="tc-link-sub">${MD.escapeHtml(l.source)}${l.sub ? ' • ' + MD.escapeHtml(l.sub) : ''}</div>
            </div>
            <i data-lucide="external-link" style="width:14px;height:14px;color:var(--text-muted);flex-shrink:0"></i>
          </a>
        `).join('')}
      </div>`;
    }

    out += '</div>';
    return out;
  }
};

/* ---------- Connectors Dedicated UI (Cards + Switches + OAuth + @Mentions) ---------- */
const ConnectorsUI = {
  renderPanelHtml(searchQuery = '') {
    const q = (searchQuery || '').trim().toLowerCase();
    const filterList = (grp) => CONNECTOR_DEFS.filter((d) => {
      if (d.group !== grp) return false;
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || d.handle.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q);
    });

    const gCore = filterList('google');
    const gWork = filterList('workspace');
    const gThird = filterList('thirdparty');

    const signedIn = GoogleAuth.isSignedIn();
    const hasClientId = Boolean(ConnectorsStore.getKey('googleOAuthClientId'));
    const originHint = window.location.origin || 'https://raj123sachin-arch.github.io';

    const statusTag = (d) => {
      const on = ConnectorsStore.isEnabled(d.id);
      if (!on) return `<span class="conn-badge off">OFF</span>`;
      if (d.needs === 'none') return `<span class="conn-badge ok">Ready</span>`;
      if (d.needs === 'oauth') {
        return signedIn
          ? `<span class="conn-badge ok">Signed in (${GoogleAuth.getRemainingMin()}m)</span>`
          : `<span class="conn-badge warn">Sign in needed</span>`;
      }
      if (d.needs === 'key') {
        return ConnectorsStore.getKey(d.keyField)
          ? `<span class="conn-badge ok">Key set</span>`
          : `<span class="conn-badge warn">Add API Key</span>`;
      }
      if (d.needs === 'optional_key') {
        return ConnectorsStore.getKey(d.keyField)
          ? `<span class="conn-badge ok">Key set</span>`
          : `<span class="conn-badge ok">Free Mode</span>`;
      }
      if (d.needs === 'notion') {
        const hasTok = Boolean(ConnectorsStore.getKey('notionToken'));
        const hasPrx = Boolean(ConnectorsStore.getKey('notionProxyUrl'));
        if (hasTok && hasPrx) return `<span class="conn-badge ok">Configured</span>`;
        if (hasTok) return `<span class="conn-badge warn">Proxy needed</span>`;
        return `<span class="conn-badge warn">Add Token</span>`;
      }
      return '';
    };

    const renderCard = (d) => {
      const on = ConnectorsStore.isEnabled(d.id);
      return `
        <div class="conn-card ${on ? 'is-on' : ''}">
          <div class="conn-card-top">
            <div class="conn-card-brand">
              <div class="conn-logo-box">${d.logoSvg}</div>
              <div class="conn-title-wrap">
                <div class="conn-title-line">
                  <span class="conn-name">${MD.escapeHtml(d.name)}</span>
                  <span class="conn-handle">${MD.escapeHtml(d.handle)}</span>
                </div>
                <div class="conn-status-row">${statusTag(d)}</div>
              </div>
            </div>
            <button type="button" class="switch ${on ? 'on' : ''}" aria-label="Toggle ${MD.escapeHtml(d.name)}" onclick="ConnectorsUI.toggle('${d.id}')"></button>
          </div>
          <div class="conn-card-desc">${MD.escapeHtml(d.desc)}</div>
          <div class="conn-card-actions">
            ${d.needs !== 'none' ? `
              <button type="button" class="btn btn-secondary btn-sm" onclick="ConnectorsUI.openConfigModal('${d.id}')">
                <i data-lucide="${d.needs === 'oauth' ? 'key-round' : 'sliders-horizontal'}" style="width:14px;height:14px"></i>
                <span>${d.needs === 'oauth' ? 'Workspace OAuth' : 'Setup Key'}</span>
              </button>
            ` : `<span style="font-size:12px;color:var(--text-muted)">Works with Gemini API Key</span>`}
            <button type="button" class="conn-try-btn" onclick="ConnectorsUI.tryInChat('${d.handle}')">
              Use ${MD.escapeHtml(d.handle)} &rarr;
            </button>
          </div>
        </div>
      `;
    };

    return `
      <div class="cust-page-head" style="padding-bottom:12px">
        <h1 class="cust-page-title">Connectors &amp; Extensions</h1>
        <div class="cust-page-sub">Turn tools ON/OFF and call them in chat using <code>@YouTube</code>, <code>@Gmail</code>, <code>@Weather</code> &amp; more</div>
      </div>

      ${gCore.length > 0 ? `
        <div class="conn-group-label">Google Apps &amp; Search</div>
        <div class="conn-grid">${gCore.map(renderCard).join('')}</div>
      ` : ''}

      ${gWork.length > 0 ? `
        <div class="conn-group-label" style="margin-top:20px">Google Workspace (OAuth 2.0)</div>
        <div class="conn-oauth-banner">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div>
              <div style="font-size:14.5px;font-weight:600;color:var(--text-primary)">
                ${signedIn ? '✓ Google Account Connected' : 'Google Account Sign-In (OAuth 2.0)'}
              </div>
              <div style="font-size:12px;color:var(--text-secondary);margin-top:2px">
                ${signedIn
                  ? `Session active (~${GoogleAuth.getRemainingMin()} min left) — Gmail, Drive, Calendar & Docs ready.`
                  : (hasClientId
                      ? 'Client ID set! Tap Sign in to connect Gmail, Drive, Calendar & Docs.'
                      : `Set your Google OAuth Client ID (Origin: ${originHint}) to connect Workspace apps.`)}
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-secondary btn-sm" onclick="ConnectorsUI.openWorkspaceOAuthModal()">OAuth ID</button>
              ${signedIn
                ? `<button type="button" class="btn btn-danger btn-sm" onclick="ConnectorsUI.signOutGoogle()">Disconnect</button>`
                : `<button type="button" class="btn btn-primary btn-sm" onclick="ConnectorsUI.signInGoogle()">Sign in with Google</button>`
              }
            </div>
          </div>
        </div>
        <div class="conn-grid">${gWork.map(renderCard).join('')}</div>
      ` : ''}

      ${gThird.length > 0 ? `
        <div class="conn-group-label" style="margin-top:20px">Third-Party Plugins</div>
        <div class="conn-grid">${gThird.map(renderCard).join('')}</div>
      ` : ''}

      <div class="conn-env-box">
        <div style="font-size:13px;font-weight:500;color:var(--text-primary);margin-bottom:4px">Local Key Security (GitHub Pages PWA)</div>
        <div style="font-size:12px;color:var(--text-secondary);line-height:1.5">
          तुमच्या सर्व API Keys व OAuth Client ID फक्त या डिव्हाइसच्या ब्राउझरमध्ये (localStorage) सेव्ह राहतात — GitHub वर कधीही अपलोड करू नका.
        </div>
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-secondary btn-sm" onclick="ConnectorsUI.downloadEnvTemplate()">Download .env.example</button>
        </div>
      </div>
    `;
  },

  toggle(id) {
    const next = !ConnectorsStore.isEnabled(id);
    ConnectorsStore.setEnabled(id, next);
    const def = CONNECTOR_DEFS.find((d) => d.id === id);
    if (App.currentView === 'gems') KnowledgeUI.renderGems();
    if (App.currentView === 'settings') SettingsUI.render('connectors');
    App.toast(`${def?.name || id}: ${next ? 'ON' : 'OFF'}`);
  },

  tryInChat(handle) {
    App.navigate('chat');
    setTimeout(() => {
      const inp = document.getElementById('chat-input');
      if (inp) {
        inp.value = `${handle} `;
        ChatUI.autoGrow(inp);
        inp.focus();
      }
    }, 60);
  },

  openConfigModal(id) {
    const d = CONNECTOR_DEFS.find((x) => x.id === id);
    if (!d) return;
    if (d.needs === 'oauth') {
      this.openWorkspaceOAuthModal();
      return;
    }

    const curVal = ConnectorsStore.getKey(d.keyField);
    const notionExtra = d.needs === 'notion'
      ? `<div class="field">
           <label>CORS Proxy / Cloudflare Worker URL (Notion साठी आवश्यक)</label>
           <input id="conn-notion-proxy" class="input" placeholder="https://my-notion-proxy.workers.dev" value="${MD.escapeHtml(ConnectorsStore.getKey('notionProxyUrl'))}" />
         </div>`
      : '';

    App.openModal(`${d.name} Settings`, `
      <div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;line-height:1.5">${MD.escapeHtml(d.keyHint || d.desc)}</div>
      <div class="field">
        <label>${MD.escapeHtml(d.keyLabel || 'API Key / Token')}</label>
        <input id="conn-key-input" type="password" class="input" autocomplete="off" placeholder="Paste key or token..." value="${MD.escapeHtml(curVal)}" />
      </div>
      ${notionExtra}
      <div style="display:flex;gap:8px;margin-top:8px">
        <button type="button" class="btn btn-primary" style="flex:1" onclick="ConnectorsUI.saveConfigModal('${d.id}')">Save &amp; Enable</button>
        ${curVal ? `<button type="button" class="btn btn-danger" onclick="ConnectorsUI.clearConfigKey('${d.id}')">Clear</button>` : ''}
      </div>
    `);
    setTimeout(() => document.getElementById('conn-key-input')?.focus(), 50);
  },

  saveConfigModal(id) {
    const d = CONNECTOR_DEFS.find((x) => x.id === id);
    if (!d) return;
    const val = (document.getElementById('conn-key-input')?.value || '').trim();
    ConnectorsStore.setKey(d.keyField, val);
    if (d.needs === 'notion') {
      const prx = (document.getElementById('conn-notion-proxy')?.value || '').trim();
      ConnectorsStore.setKey('notionProxyUrl', prx);
    }
    ConnectorsStore.setEnabled(d.id, true);
    App.closeModal();
    if (App.currentView === 'gems') KnowledgeUI.renderGems();
    if (App.currentView === 'settings') SettingsUI.render('connectors');
    App.toast(`${d.name} सेटिंग्ज सेव्ह झाली!`);
  },

  clearConfigKey(id) {
    const d = CONNECTOR_DEFS.find((x) => x.id === id);
    if (!d) return;
    ConnectorsStore.setKey(d.keyField, '');
    if (d.needs === 'notion') ConnectorsStore.setKey('notionProxyUrl', '');
    App.closeModal();
    if (App.currentView === 'gems') KnowledgeUI.renderGems();
    if (App.currentView === 'settings') SettingsUI.render('connectors');
    App.toast(`${d.name} key काढली`);
  },

  openWorkspaceOAuthModal() {
    const curId = ConnectorsStore.getKey('googleOAuthClientId');
    const origin = window.location.origin || 'https://raj123sachin-arch.github.io';
    App.openModal('Google Workspace OAuth 2.0', `
      <div style="font-size:13px;color:var(--text-secondary);line-height:1.55;margin-bottom:12px">
        Gmail, Drive, Calendar आणि Docs सुरक्षितरीत्या जोडण्यासाठी Google Cloud मध्ये <strong>Web Application OAuth 2.0 Client ID</strong> तयार करा आणि <strong>Authorized JavaScript origins</strong> मध्ये हा पत्ता टाका:
        <div style="margin-top:6px;padding:7px 10px;border-radius:10px;background:var(--bg-card);font-family:var(--font-mono);font-size:12px;color:var(--accent);word-break:break-all">${MD.escapeHtml(origin)}</div>
      </div>
      <div class="field">
        <label>Google OAuth 2.0 Client ID</label>
        <input id="conn-oauth-client-id" class="input" placeholder="1234567890-xxxx.apps.googleusercontent.com" value="${MD.escapeHtml(curId)}" />
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-primary" style="flex:1" onclick="ConnectorsUI.saveOAuthClientId(true)">Save &amp; Sign In</button>
        <button type="button" class="btn btn-secondary" onclick="ConnectorsUI.saveOAuthClientId(false)">Save Only</button>
      </div>
    `);
  },

  async saveOAuthClientId(andSignIn = false) {
    const val = (document.getElementById('conn-oauth-client-id')?.value || '').trim();
    ConnectorsStore.setKey('googleOAuthClientId', val);
    App.closeModal();
    if (andSignIn && val) {
      await this.signInGoogle();
    } else {
      if (App.currentView === 'gems') KnowledgeUI.renderGems();
      if (App.currentView === 'settings') SettingsUI.render('connectors');
      App.toast('OAuth Client ID सेव्ह झाला');
    }
  },

  async signInGoogle() {
    if (!ConnectorsStore.getKey('googleOAuthClientId')) {
      this.openWorkspaceOAuthModal();
      return;
    }
    App.toast('Google Sign-In उघडत आहे...');
    try {
      await GoogleAuth.signIn();
      ['gmail', 'drive', 'calendar', 'docs'].forEach((id) => ConnectorsStore.setEnabled(id, true));
      if (App.currentView === 'gems') KnowledgeUI.renderGems();
      if (App.currentView === 'settings') SettingsUI.render('connectors');
      App.toast('✓ Google Workspace (Gmail, Drive, Calendar, Docs) कनेक्ट झाले!');
    } catch (err) {
      App.toast(err.message, 4500);
    }
  },

  signOutGoogle() {
    GoogleAuth.signOut();
    if (App.currentView === 'gems') KnowledgeUI.renderGems();
    if (App.currentView === 'settings') SettingsUI.render('connectors');
    App.toast('Google Account डिस्कनेक्ट झाले');
  },

  downloadEnvTemplate() {
    const content = `# Cherry AI Connectors — Local Environment Template (.env.example)
# IMPORTANT: Never commit real API keys or tokens to a public GitHub repository!
# On GitHub Pages PWA, enter these directly inside: Cherry AI -> Settings -> Connectors

GEMINI_API_KEY=AIzaSy_your_gemini_key_here
YOUTUBE_DATA_API_KEY=AIzaSy_your_youtube_v3_key_here
GOOGLE_OAUTH_CLIENT_ID=1234567890-xxxx.apps.googleusercontent.com
GOOGLE_MAPS_API_KEY=optional_places_api_new_key
GITHUB_PERSONAL_ACCESS_TOKEN=optional_ghp_token
OPENWEATHER_API_KEY=optional_openweather_key_or_leave_blank_for_free_open_meteo
NOTION_API_TOKEN=secret_your_notion_token
NOTION_CORS_PROXY_URL=https://your-cloudflare-worker.workers.dev
`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '.env.example';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    App.toast('.env.example डाऊनलोड झाले');
  },

  /* ---------- Live @Mention Autocomplete Above Chat Input ---------- */
  updateAtMentionMenu(textarea) {
    const menu = document.getElementById('at-mention-menu');
    if (!menu || !textarea) return;
    const val = textarea.value || '';
    const pos = textarea.selectionStart ?? val.length;
    const before = val.slice(0, pos);
    const match = before.match(/(?:^|\s)@([a-zA-Z]*)$/);
    if (!match) {
      menu.classList.add('hidden');
      menu.innerHTML = '';
      return;
    }

    const q = (match[1] || '').toLowerCase();
    const list = CONNECTOR_DEFS.filter((d) => {
      const matchesQ = !q || d.name.toLowerCase().includes(q) || d.handle.toLowerCase().includes('@' + q) || d.id.includes(q);
      return matchesQ;
    });

    if (list.length === 0) {
      menu.classList.add('hidden');
      return;
    }

    // Show active connectors first
    list.sort((a, b) => Number(ConnectorsStore.isEnabled(b.id)) - Number(ConnectorsStore.isEnabled(a.id)));

    menu.innerHTML = list.slice(0, 7).map((d) => {
      const on = ConnectorsStore.isEnabled(d.id);
      return `
        <button type="button" class="at-mention-item" onclick="ConnectorsUI.insertMention('${d.handle}')">
          <span class="at-mention-logo">${d.logoSvg}</span>
          <span class="at-mention-meta">
            <strong>${MD.escapeHtml(d.handle)}</strong>
            <span>${MD.escapeHtml(d.name)}${on ? '' : ' (OFF)'}</span>
          </span>
        </button>
      `;
    }).join('');
    menu.classList.remove('hidden');
  },

  insertMention(handle) {
    const inp = document.getElementById('chat-input');
    const menu = document.getElementById('at-mention-menu');
    if (menu) menu.classList.add('hidden');
    if (!inp) return;

    const val = inp.value || '';
    const pos = inp.selectionStart ?? val.length;
    const before = val.slice(0, pos);
    const after = val.slice(pos);

    if (/(?:^|\s)@[a-zA-Z]*$/.test(before)) {
      const replaced = before.replace(/@[a-zA-Z]*$/, `${handle} `);
      inp.value = replaced + after;
      const newPos = replaced.length;
      inp.setSelectionRange(newPos, newPos);
    } else {
      const prefix = before && !/\s$/.test(before) ? before + ' ' : before;
      inp.value = `${prefix}${handle} ${after}`;
    }
    ChatUI.autoGrow(inp);
    inp.focus();
  }
};
