/* ============================================================================
   PART 2: Complete Working Settings (Zero Dummy UI)
   Manage Account (Dual API Keys), Usage Limits, Notifications, Personal
   Intelligence (Memory, Custom Instructions, Memory Summary), Task Settings,
   Theme, Voice, Notebook Settings, Import Memory, Activity/Backup & About
   ============================================================================ */

const IMPORT_MEMORY_PROMPT = `You are helping me import context from one AI assistant to another. Your job is to go through our past conversations and sum up what you know about me in clear, concise bullet points grouped by category (Essentials, Interests, Preferences, Projects). Output plain bullet points I can paste directly.`;

const SettingsUI = {
  subView: 'main',

  init() {
    const jsonIn = document.getElementById('input-json-import');
    if (jsonIn) {
      jsonIn.addEventListener('change', (e) => this.handleJsonImportFile(e.target.files?.[0], e.target));
    }
  },

  render(sub = 'main') {
    this.subView = sub;
    const pane = document.getElementById('view-settings');
    if (!pane) return;

    const map = {
      main: () => this._renderMain(),
      account: () => this._renderAccount(),
      usage: () => this._renderUsage(),
      notifications: () => this._renderNotifications(),
      personal: () => this._renderPersonal(),
      instructions: () => this._renderInstructions(),
      memory_summary: () => this._renderMemorySummary(),
      connectors: () => this._renderConnectorsSettings(),
      tasks: () => this._renderTaskSettings(),
      voice: () => this._renderVoice(),
      notebook_settings: () => this._renderNotebookSettings(),
      pin_lock: () => this._renderPinLock(),
      import_history: () => this._renderImportHistory(),
      import_memory: () => this._renderImportMemory(),
      activity: () => this._renderActivity(),
      about: () => this._renderAbout()
    };

    pane.innerHTML = (map[sub] || map.main)();
    App.refreshIcons();

    if (sub === 'activity') this._populateStorageMeter();
    if (sub === 'voice') this._populateVoicesList();
  },

  _topBar(title, backTo = 'main') {
    const backAction = backTo === 'chat'
      ? `App.navigate('chat')`
      : `SettingsUI.render('${backTo}')`;
    return `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="${backAction}"><i data-lucide="arrow-left"></i></button>
          <span class="top-bar-title">${MD.escapeHtml(title)}</span>
        </div>
      </header>
    `;
  },

  /* ---------- MAIN SETTINGS SCREEN ---------- */
  _renderMain() {
    const themeLabel = { dark: 'AMOLED Dark', light: 'Light', system: 'System' }[Store.state.settings.theme] || 'AMOLED Dark';
    const keyCount = [Store.state.api.primaryKey, Store.state.api.secondaryKey].filter((k) => k && k.trim()).length;

    return `
      ${this._topBar('Settings', 'chat')}
      <div class="page-scroll">
        <div class="settings-group">
          <button class="settings-row clickable" onclick="SettingsUI.render('account')">
            <div class="settings-row-left">
              <i data-lucide="user-round"></i>
              <div>
                <div class="settings-label">Manage account</div>
                <div class="settings-desc">${keyCount ? `${keyCount} Gemini key${keyCount > 1 ? 's' : ''}` : 'Add Gemini Key'} &bull; Multi-Provider (OpenAI, Claude, OpenRouter)</div>
              </div>
            </div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.render('usage')">
            <div class="settings-row-left">
              <i data-lucide="gauge"></i>
              <div>
                <div class="settings-label">API Usage &amp; Cost Meter (₹)</div>
                <div class="settings-desc">आजचा खर्च: ₹${(Store.state.usage.todayCostInr || 0).toFixed(2)} &bull; ${Store.state.usage.todayCount} calls today</div>
              </div>
            </div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
        </div>

        <div class="section-heading">Preferences</div>
        <div class="settings-group">
          <button class="settings-row clickable" onclick="SettingsUI.render('notifications')">
            <div class="settings-row-left"><i data-lucide="bell"></i><span class="settings-label">Notifications</span></div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.render('personal')">
            <div class="settings-row-left">
              <i data-lucide="sparkles"></i>
              <div>
                <div class="settings-label">Memory / Saved Info</div>
                <div class="settings-desc">Memory ${Store.state.settings.memoryEnabled ? 'ON' : 'OFF'} &bull; Auto-Save ${Store.state.settings.autoExtractMemory !== false ? 'ON' : 'OFF'} &bull; ${Store.state.settings.memoryItems.length} saved</div>
              </div>
            </div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.render('tasks')">
            <div class="settings-row-left"><i data-lucide="calendar-clock"></i><span class="settings-label">Task settings</span></div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.render('connectors')">
            <div class="settings-row-left">
              <i data-lucide="plug-zap"></i>
              <div>
                <div class="settings-label">Connectors &amp; Extensions</div>
                <div class="settings-desc">${typeof ConnectorsStore !== 'undefined' ? `${ConnectorsStore.getActiveCount()} active • YouTube, Workspace, Maps, Weather` : 'Connect apps & tools'}</div>
              </div>
            </div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="App.navigate('gems')">
            <div class="settings-row-left"><i data-lucide="gem"></i><span class="settings-label">Customise &amp; Skills</span></div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.cycleTheme()">
            <div class="settings-row-left"><i data-lucide="moon"></i><span class="settings-label">Theme</span></div>
            <span class="settings-val">${themeLabel} <i data-lucide="chevrons-up-down" style="width:15px;height:15px"></i></span>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.render('voice')">
            <div class="settings-row-left"><i data-lucide="audio-lines"></i><span class="settings-label">Voice</span></div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.render('notebook_settings')">
            <div class="settings-row-left">
              <i data-lucide="book-open"></i>
              <div>
                <div class="settings-label">Lavanya Notebook</div>
                <div class="settings-desc">Cost-Saver: ${(Store.state.settings.notebook?.costSaverModel || 'hydrogen') === 'main' ? 'Main Chat Model' : (MODEL_PRESETS[Store.state.settings.notebook?.costSaverModel || 'hydrogen']?.shortLabel || '4 Hydrogen')}</div>
              </div>
            </div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <div class="settings-row">
            <div class="settings-row-left">
              <i data-lucide="brain-circuit"></i>
              <div>
                <div class="settings-label">Smart Auto-Persona Detection</div>
                <div class="settings-desc">शेती, कोडिंग, शिक्षण, कायदा व व्यवसाय विषय ओळखून तज्ज्ञासारखे उत्तर</div>
              </div>
            </div>
            <button type="button" class="switch ${Store.state.settings.autoPersonaEnabled !== false ? 'on' : ''}" onclick="SettingsUI.toggleAutoPersona()"></button>
          </div>
          <button class="settings-row clickable" onclick="SettingsUI.render('pin_lock')">
            <div class="settings-row-left">
              <i data-lucide="lock"></i>
              <div>
                <div class="settings-label">App PIN Lock (4-Digit)</div>
                <div class="settings-desc">${typeof PinLock !== 'undefined' && PinLock.isEnabled() ? '🔒 चालू (API Key व चॅट्स सुरक्षित)' : 'बंद — ४-अंकी पासवर्ड लॉक लावा'}</div>
              </div>
            </div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <div class="settings-row">
            <div class="settings-row-left">
              <i data-lucide="smartphone"></i>
              <div>
                <div class="settings-label">Mobile Haptics</div>
                <div class="settings-desc">बटने दाबताना व उत्तर पूर्ण झाल्यावर हलके व्हायब्रेशन</div>
              </div>
            </div>
            <button type="button" class="switch ${Store.state.settings.haptics !== false ? 'on' : ''}" onclick="SettingsUI.toggleHaptics()"></button>
          </div>
        </div>

        <div class="section-heading">Data and privacy</div>
        <div class="settings-group">
          <button class="settings-row clickable" onclick="SettingsUI.render('import_history')">
            <div class="settings-row-left">
              <i data-lucide="file-up"></i>
              <div>
                <div class="settings-label">Import Chat History (JSON/HTML)</div>
                <div class="settings-desc">Google Takeout मधील जुनी Gemini हिस्ट्री (HTML/JSON) अपलोड करा</div>
              </div>
            </div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.render('import_memory')">
            <div class="settings-row-left"><i data-lucide="upload"></i><span class="settings-label">Import memory</span></div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
          <button class="settings-row clickable" onclick="SettingsUI.render('activity')">
            <div class="settings-row-left">
              <i data-lucide="shield-check"></i>
              <div>
                <div class="settings-label">Backup, Restore &amp; Activity</div>
                <div class="settings-desc">One-Click Encrypted Backup (AES-256), Restore &amp; Storage</div>
              </div>
            </div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
        </div>

        <div class="section-heading">About</div>
        <div class="settings-group">
          <button class="settings-row clickable" onclick="SettingsUI.render('about')">
            <div class="settings-row-left"><i data-lucide="info"></i><span class="settings-label">About &amp; API Guide</span></div>
            <i data-lucide="chevron-right" style="width:18px;height:18px;color:var(--text-secondary)"></i>
          </button>
        </div>
      </div>
    `;
  },

  cycleTheme() {
    const order = ['dark', 'light', 'system'];
    const cur = Store.state.settings.theme || 'dark';
    Store.state.settings.theme = order[(order.indexOf(cur) + 1) % order.length];
    Store.save();
    App.applyTheme();
    this.render('main');
  },

  /* ---------- QUICK ACCOUNT / KEY SWITCHER SHEET (From Sidebar Footer) ---------- */
  openAccountSheet() {
    App.closeSidebar();
    const { name, initial, avatarColor } = Store.state.profile;
    const { primaryKey, secondaryKey, activeSlot } = Store.state.api;

    App.openSheet(`
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
        <div class="avatar-circle" style="width:46px;height:46px;font-size:20px;background:${avatarColor}">${MD.escapeHtml(initial)}</div>
        <div style="min-width:0;flex:1">
          <div style="font-size:17px;font-weight:600">${MD.escapeHtml(name)}</div>
          <div style="font-size:12.5px;color:var(--text-secondary)">Active key: ${activeSlot === 'secondary' ? 'Secondary (Backup)' : 'Primary'}</div>
        </div>
      </div>
      <div class="settings-group" style="margin-bottom:12px">
        <button class="settings-row clickable" onclick="SettingsUI.switchActiveKey('primary')">
          <div class="settings-row-left">
            <i data-lucide="key-round"></i>
            <div>
              <div class="settings-label">Primary API Key</div>
              <div class="settings-desc">${primaryKey ? 'Configured (••••' + primaryKey.slice(-4) + ')' : 'Not set'}</div>
            </div>
          </div>
          ${activeSlot === 'primary' ? '<i data-lucide="check" style="color:var(--accent)"></i>' : ''}
        </button>
        <button class="settings-row clickable" onclick="SettingsUI.switchActiveKey('secondary')">
          <div class="settings-row-left">
            <i data-lucide="shield-check"></i>
            <div>
              <div class="settings-label">Secondary / Backup Key</div>
              <div class="settings-desc">${secondaryKey ? 'Configured (••••' + secondaryKey.slice(-4) + ')' : 'Optional backup key'}</div>
            </div>
          </div>
          ${activeSlot === 'secondary' ? '<i data-lucide="check" style="color:var(--accent)"></i>' : ''}
        </button>
      </div>
      <button class="btn btn-primary btn-block" onclick="App.closeAllSheets();App.navigate('settings','account')">Manage Account &amp; API Keys</button>
    `);
  },

  switchActiveKey(slot) {
    if (slot === 'secondary' && !Store.state.api.secondaryKey.trim()) {
      App.closeAllSheets();
      App.navigate('settings', 'account');
      return App.toast('Add a Secondary API Key first.');
    }
    Store.state.api.activeSlot = slot;
    Store.save();
    App.renderProfileBadge();
    App.closeAllSheets();
    App.toast(`Switched to ${slot === 'secondary' ? 'Secondary' : 'Primary'} API key`);
  },

  /* ---------- 1. MANAGE ACCOUNT & DUAL API KEYS ---------- */
  _renderAccount() {
    const { name, initial, avatarColor } = Store.state.profile;
    const { primaryKey, secondaryKey, activeSlot, autoFallback, modelAutoFallback, modelPreset, liveModel, thinkingLevel, openaiKey, openaiModel, anthropicKey, anthropicModel, openRouterKey, openRouterModel } = Store.state.api;
    const activeChatPreset = GeminiAPI.resolvePreset(modelPreset).id;
    const activeLiveId = liveModel || 'gemini-3.8-live';
    const activeThink = thinkingLevel || 'high';
    const colors = ['#1a73e8', '#0f9d58', '#9334e6', '#d93025', '#e37400', '#00897b'];

    return `
      ${this._topBar('Manage account')}
      <div class="page-scroll">
        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:12px">Profile</div>
          <div class="field">
            <label>Your name</label>
            <input id="acc-name" class="input" value="${MD.escapeHtml(name)}" placeholder="e.g. Sachin" />
          </div>
          <div class="field">
            <label>Avatar letter</label>
            <input id="acc-initial" class="input" maxlength="2" value="${MD.escapeHtml(initial)}" style="width:90px" />
          </div>
          <div class="field">
            <label>Avatar colour</label>
            <div style="display:flex;gap:10px;margin-top:4px">
              ${colors.map((c) => `
                <button onclick="SettingsUI.pickAvatarColor('${c}')" style="width:30px;height:30px;border-radius:50%;background:${c};border:${avatarColor === c ? '3px solid #fff' : '2px solid transparent'}"></button>
              `).join('')}
            </div>
          </div>
        </div>

        ${typeof SecureVault !== 'undefined' && SecureVault.isAndroidApp() && !SecureVault.isNativeActive() ? `
          <div class="card" style="border-color:rgba(242,139,130,0.55);background:rgba(242,139,130,0.08)">
            <div style="font-size:14px;font-weight:600;color:#f28b82;margin-bottom:4px">⚠️ Android Keystore उपलब्ध नाही (Fail-Closed)</div>
            <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.5">
              सुरक्षित Keystore उपलब्ध नसल्याने API Keys उघड्या storage मध्ये सेव्ह केल्या जाणार नाहीत. कृपया नवीन Release APK पुन्हा उघडून तपासा.
            </div>
          </div>
        ` : ''}
        ${typeof SecureVault !== 'undefined' && SecureVault._pendingMigration ? `
          <div class="card" style="border-color:rgba(253,214,99,0.55);background:rgba(253,214,99,0.08)">
            <div style="font-size:14px;font-weight:600;color:#fdd663;margin-bottom:4px">🔐 Secure Key Migration प्रलंबित आहे</div>
            <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:10px">जुन्या कीज Android Keystore मध्ये स्थलांतरित करताना अडचण आली (जुना डेटा सुरक्षित आहे).</div>
            <button type="button" class="btn btn-primary btn-sm" onclick="if(SecureVault.retryMigration()) SettingsUI.render('account')">🔐 पुन्हा Migration करा</button>
          </div>
        ` : ''}

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <div style="font-size:15px;font-weight:600">Dual Gemini API Keys</div>
            <span class="vault-badge" style="${typeof SecureVault !== 'undefined' && SecureVault.isNativeActive() ? 'background:rgba(52,168,83,0.18);color:#81c995;border:1px solid rgba(52,168,83,0.45)' : (typeof SecureVault !== 'undefined' && SecureVault.isAndroidApp() ? 'background:rgba(242,139,130,0.18);color:#f28b82;border:1px solid rgba(242,139,130,0.45)' : '')}">
              ${typeof SecureVault !== 'undefined' && SecureVault.isNativeActive() ? '🔐 Android Keystore (AES-256)' : (typeof SecureVault !== 'undefined' && SecureVault.isAndroidApp() ? '⚠️ Keystore Unavailable' : '🌐 Browser Storage (PWA)')}
            </span>
          </div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:14px">
            ${typeof SecureVault !== 'undefined' && SecureVault.isNativeActive()
              ? 'तुझ्या सर्व API Keys अँड्रॉइड Keystore (AES-256-GCM) ने एन्क्रिप्ट होऊन सेव्ह होतात — localStorage मध्ये उघड्या राहत नाहीत. सुरक्षेसाठी खाली फक्त शेवटची ४ अक्षरे दिसतात.'
              : 'Keys stay strictly on your device and call Google Gemini API directly. सुरक्षेसाठी फक्त शेवटची ४ अक्षरे दाखवली जातात.'}
          </div>

          <div class="field">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>Primary API Key</span>
              ${primaryKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ सेव्ह (${MD.escapeHtml(SecureVault.maskLast4(primaryKey))})</span>` : ''}
            </label>
            <div style="display:flex;gap:6px">
              <input id="acc-key1" type="password" class="input" value="" autocomplete="off" placeholder="${primaryKey ? `सेव्ह आहे (${MD.escapeHtml(SecureVault.maskLast4(primaryKey))}) — बदलण्यासाठी नवी टाका` : 'AIzaSy...'}" />
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testApiKey('acc-key1')">Test</button>
              ${primaryKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear key" onclick="SettingsUI.clearApiKeySlot('primaryKey')">✕</button>` : ''}
            </div>
          </div>

          <div class="field">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>Secondary / Backup API Key (Optional)</span>
              ${secondaryKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ सेव्ह (${MD.escapeHtml(SecureVault.maskLast4(secondaryKey))})</span>` : ''}
            </label>
            <div style="display:flex;gap:6px">
              <input id="acc-key2" type="password" class="input" value="" autocomplete="off" placeholder="${secondaryKey ? `सेव्ह आहे (${MD.escapeHtml(SecureVault.maskLast4(secondaryKey))}) — बदलण्यासाठी नवी टाका` : 'AIzaSy... (Backup key)'}" />
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testApiKey('acc-key2')">Test</button>
              ${secondaryKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear key" onclick="SettingsUI.clearApiKeySlot('secondaryKey')">✕</button>` : ''}
            </div>
          </div>

          <div class="field">
            <label>Active key slot</label>
            <select id="acc-slot" class="select">
              <option value="primary" ${activeSlot === 'primary' ? 'selected' : ''}>Primary API Key</option>
              <option value="secondary" ${activeSlot === 'secondary' ? 'selected' : ''}>Secondary / Backup Key</option>
            </select>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0 16px">
            <div>
              <div style="font-size:14px;font-weight:500">Auto-fallback on rate limit</div>
              <div style="font-size:12px;color:var(--text-secondary)">Automatically switch to Backup key on HTTP 429 error</div>
            </div>
            <button id="acc-fallback" class="switch ${autoFallback ? 'on' : ''}" onclick="this.classList.toggle('on')"></button>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px">
            <div>
              <div style="font-size:14px;font-weight:500">Smart Model Auto-Fallback</div>
              <div style="font-size:12px;color:var(--text-secondary)">प्रमुख मॉडेल फेल/ओव्हरलोड झाल्यास आपोआप पर्यायी मॉडेलवर (Carbon → Argon → Neon → Hydrogen) स्विच करा</div>
            </div>
            <button id="acc-model-fallback" class="switch ${modelAutoFallback !== false ? 'on' : ''}" onclick="this.classList.toggle('on')"></button>
          </div>

          <div style="border-top:1px solid var(--border-subtle);margin:16px 0 12px;padding-top:14px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px">
              <div style="font-size:15px;font-weight:600">Gemini 4 Official API Models</div>
              <span style="font-size:11px;font-weight:600;padding:3px 9px;border-radius:999px;background:${Store.state.api.keyTier === 'free' ? 'rgba(129,201,149,0.16)' : (Store.state.api.keyTier === 'paid' ? 'rgba(138,180,248,0.18)' : 'var(--bg-card)')};color:${Store.state.api.keyTier === 'free' ? '#81c995' : (Store.state.api.keyTier === 'paid' ? '#8ab4f8' : 'var(--text-secondary)')}">
                ${Store.state.api.keyTier === 'free' ? 'Free Key (Hydrogen Active)' : (Store.state.api.keyTier === 'paid' ? 'Paid Key (All Unlocked)' : 'Tier Auto-Detect')}
              </span>
            </div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">
              Neon / Carbon / Argon साठी Paid API Billing लागते; Free Key वर ते आपोआप लॉक राहतात आणि 4 Hydrogen थेट चालते.
            </div>

            <div class="field">
              <label>Default Chat Model ID</label>
              <select id="acc-model-preset" class="select">
                <option value="neon" ${activeChatPreset === 'neon' ? 'selected' : ''} ${Store.state.api.keyTier === 'free' ? 'disabled' : ''}>Gemini 4 Neon (gemini-4-neon) ${Store.state.api.keyTier === 'free' ? '— 🔒 Paid Only' : '— Coding & Fast Analysis'}</option>
                <option value="carbon" ${activeChatPreset === 'carbon' ? 'selected' : ''} ${Store.state.api.keyTier === 'free' ? 'disabled' : ''}>Gemini 4 Carbon (gemini-4-carbon) ${Store.state.api.keyTier === 'free' ? '— 🔒 Paid Only' : '— Deepest Reasoning'}</option>
                <option value="argon" ${activeChatPreset === 'argon' ? 'selected' : ''} ${Store.state.api.keyTier === 'free' ? 'disabled' : ''}>Gemini 4 Argon (gemini-4-argon) ${Store.state.api.keyTier === 'free' ? '— 🔒 Paid Only' : '— Balanced'}</option>
                <option value="hydrogen" ${activeChatPreset === 'hydrogen' ? 'selected' : ''}>Gemini 4 Hydrogen (gemini-4-hydrogen) — Everyday Fast (Free)</option>
              </select>
            </div>

            <div class="field">
              <label>Live Voice &amp; Camera Model ID</label>
              <select id="acc-live-model" class="select">
                <option value="gemini-3.8-live" ${activeLiveId === 'gemini-3.8-live' ? 'selected' : ''}>Gemini 3.8 Live (gemini-3.8-live) — Real-Time Voice &amp; Camera [Default]</option>
                <option value="gemini-2.5-flash-native-audio-preview-09-2025" ${activeLiveId === 'gemini-2.5-flash-native-audio-preview-09-2025' ? 'selected' : ''}>Gemini 2.5 Flash Native Audio (Legacy Fallback)</option>
              </select>
            </div>

            <div class="field">
              <label>Thinking Level (Gemini 4)</label>
              <select id="acc-thinking-level" class="select">
                <option value="low" ${activeThink === 'low' ? 'selected' : ''}>Low — सर्वात वेगवान</option>
                <option value="medium" ${activeThink === 'medium' ? 'selected' : ''}>Medium — संतुलित</option>
                <option value="high" ${activeThink === 'high' ? 'selected' : ''}>High — सखोल (Default)</option>
                <option value="xhigh" ${activeThink === 'xhigh' ? 'selected' : ''}>XHigh — कमाल खोली (Neon &amp; Hydrogen)</option>
              </select>
            </div>
          </div>

          <button class="btn btn-primary btn-block" onclick="SettingsUI.saveAccount()">Save Account, Keys &amp; Models</button>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;flex-wrap:wrap">
            <div style="font-size:15px;font-weight:600">🤝 Multi-Provider API Keys (@Council)</div>
            <span class="vault-badge">${(openaiKey || anthropicKey || openRouterKey) ? 'Multi-Company Ready' : 'Gemini Squad Mode'}</span>
          </div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:14px;line-height:1.45">
            पर्यायी (Optional) — या Keys टाकल्यास <code>@Council</code> मध्ये Gemini, Claude आणि ChatGPT आमने-सामने चर्चा करतील. न टाकल्यास Gemini चेच ३ मॉडेल्स (Carbon, Neon, Hydrogen) चर्चा करतील.
          </div>

          <div class="field">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>🟠 Anthropic (Claude) API Key (Optional)</span>
              ${anthropicKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ ${MD.escapeHtml(SecureVault.maskLast4(anthropicKey))}</span>` : ''}
            </label>
            <div style="display:flex;gap:6px">
              <input id="acc-anthropic-key" type="password" class="input" value="" autocomplete="off" placeholder="${anthropicKey ? `सेव्ह (${MD.escapeHtml(SecureVault.maskLast4(anthropicKey))}) — बदलण्यासाठी नवी टाका` : 'sk-ant-api03-...'}" />
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testProviderKey('anthropic')">Test</button>
              ${anthropicKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear key" onclick="SettingsUI.clearApiKeySlot('anthropicKey')">✕</button>` : ''}
            </div>
          </div>
          <div class="field">
            <label>Claude Model ID</label>
            <input id="acc-anthropic-model" class="input" value="${MD.escapeHtml(anthropicModel || 'claude-3-5-sonnet-latest')}" placeholder="claude-3-5-sonnet-latest किंवा claude-sonnet-4-20250514" />
          </div>

          <div class="field" style="margin-top:14px">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>🟢 OpenAI (ChatGPT) API Key (Optional)</span>
              ${openaiKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ ${MD.escapeHtml(SecureVault.maskLast4(openaiKey))}</span>` : ''}
            </label>
            <div style="display:flex;gap:6px">
              <input id="acc-openai-key" type="password" class="input" value="" autocomplete="off" placeholder="${openaiKey ? `सेव्ह (${MD.escapeHtml(SecureVault.maskLast4(openaiKey))}) — बदलण्यासाठी नवी टाका` : 'sk-proj-...'}" />
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testProviderKey('openai')">Test</button>
              ${openaiKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear key" onclick="SettingsUI.clearApiKeySlot('openaiKey')">✕</button>` : ''}
            </div>
          </div>
          <div class="field">
            <label>OpenAI Model ID</label>
            <input id="acc-openai-model" class="input" value="${MD.escapeHtml(openaiModel || 'gpt-4o-mini')}" placeholder="gpt-4o-mini किंवा gpt-4o" />
          </div>

          <div class="field" style="margin-top:14px">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>⚡ OpenRouter API Key (Optional)</span>
              ${openRouterKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ ${MD.escapeHtml(SecureVault.maskLast4(openRouterKey))}</span>` : ''}
            </label>
            <div style="display:flex;gap:6px">
              <input id="acc-openrouter-key" type="password" class="input" value="" autocomplete="off" placeholder="${openRouterKey ? `सेव्ह (${MD.escapeHtml(SecureVault.maskLast4(openRouterKey))}) — बदलण्यासाठी नवी टाका` : 'sk-or-v1-...'}" />
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testProviderKey('openrouter')">Test</button>
              ${openRouterKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear key" onclick="SettingsUI.clearApiKeySlot('openRouterKey')">✕</button>` : ''}
            </div>
          </div>
          <div class="field">
            <label>OpenRouter Model ID</label>
            <input id="acc-openrouter-model" class="input" value="${MD.escapeHtml(openRouterModel || 'openrouter/free')}" placeholder="openrouter/free, anthropic/claude-3.5-sonnet, openai/gpt-4o-mini" />
          </div>

          <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.saveAccount()">Save All Multi-Provider Keys</button>
        </div>
      </div>
    `;
  },

  pickAvatarColor(color) {
    Store.state.profile.avatarColor = color;
    Store.save();
    App.renderProfileBadge();
    this.render('account');
  },

  clearApiKeySlot(field) {
    const allowed = ['primaryKey', 'secondaryKey', 'openaiKey', 'anthropicKey', 'openRouterKey'];
    if (!allowed.includes(field)) return;
    if (!confirm('ही सेव्ह केलेली API Key काढायची का?')) return;
    Store.state.api[field] = '';
    Store.save();
    App.renderProfileBadge();
    this.render('account');
    App.toast('API Key काढली.');
  },

  saveAccount() {
    const k1 = (document.getElementById('acc-key1')?.value || '').trim();
    const k2 = (document.getElementById('acc-key2')?.value || '').trim();
    const kOai = (document.getElementById('acc-openai-key')?.value || '').trim();
    const kAnt = (document.getElementById('acc-anthropic-key')?.value || '').trim();
    const kOr = (document.getElementById('acc-openrouter-key')?.value || '').trim();
    const tryingNewSecret = Boolean(k1 || k2 || kOai || kAnt || kOr);

    if (tryingNewSecret && typeof SecureVault !== 'undefined' && !SecureVault.canStoreSecretsSafely()) {
      return App.toast('⚠️ Android Keystore उपलब्ध नाही — सुरक्षेसाठी API Key सेव्ह केली नाही.', 4500);
    }

    Store.state.profile.name = document.getElementById('acc-name')?.value.trim() || 'Personal Workspace';
    Store.state.profile.initial = (document.getElementById('acc-initial')?.value.trim() || Store.state.profile.name[0] || 'S').toUpperCase();
    // Preserve existing masked key if input was left blank!
    if (k1) { Store.state.api.primaryKey = k1; Store.state.api.keyTier = 'unknown'; }
    if (k2) { Store.state.api.secondaryKey = k2; Store.state.api.keyTier = 'unknown'; }
    if (kOai) Store.state.api.openaiKey = kOai;
    if (kAnt) Store.state.api.anthropicKey = kAnt;
    if (kOr) Store.state.api.openRouterKey = kOr;

    Store.state.api.activeSlot = document.getElementById('acc-slot')?.value || 'primary';
    Store.state.api.autoFallback = document.getElementById('acc-fallback')?.classList.contains('on') || false;
    Store.state.api.modelAutoFallback = document.getElementById('acc-model-fallback')?.classList.contains('on') || false;
    const modSel = document.getElementById('acc-model-preset')?.value;
    if (modSel && MODEL_PRESETS[modSel]) Store.state.api.modelPreset = modSel;
    const liveSel = document.getElementById('acc-live-model')?.value;
    if (liveSel) Store.state.api.liveModel = liveSel;
    const thinkSel = document.getElementById('acc-thinking-level')?.value;
    if (thinkSel) Store.state.api.thinkingLevel = thinkSel;
    const oaiModEl = document.getElementById('acc-openai-model');
    if (oaiModEl && oaiModEl.value.trim()) Store.state.api.openaiModel = oaiModEl.value.trim();
    const antModEl = document.getElementById('acc-anthropic-model');
    if (antModEl && antModEl.value.trim()) Store.state.api.anthropicModel = antModEl.value.trim();
    const orModEl = document.getElementById('acc-openrouter-model');
    if (orModEl && orModEl.value.trim()) Store.state.api.openRouterModel = orModEl.value.trim();

    Store.save();
    App.renderProfileBadge();
    this.render('account');
    App.toast('✓ Account, Keys आणि Models सुरक्षितरीत्या सेव्ह झाले!');
  },

  async testProviderKey(provider) {
    try {
      if (provider === 'openai') {
        const k = (document.getElementById('acc-openai-key')?.value || '').trim() || (Store.state.api.openaiKey || '').trim();
        App.toast('OpenAI Key तपासत आहे...');
        await GeminiAPI.testOpenAIKey(k);
        App.toast('✓ OpenAI (ChatGPT) Key वैध आहे!');
      } else if (provider === 'anthropic') {
        const k = (document.getElementById('acc-anthropic-key')?.value || '').trim() || (Store.state.api.anthropicKey || '').trim();
        App.toast('Claude Key तपासत आहे...');
        await GeminiAPI.testAnthropicKey(k);
        App.toast('✓ Anthropic (Claude) Key वैध आहे!');
      } else if (provider === 'openrouter') {
        const k = (document.getElementById('acc-openrouter-key')?.value || '').trim() || (Store.state.api.openRouterKey || '').trim();
        App.toast('OpenRouter Key तपासत आहे...');
        await GeminiAPI.testOpenRouterKey(k);
        App.toast('✓ OpenRouter Key वैध आहे!');
      }
    } catch (err) {
      const safeMsg = typeof SecureVault !== 'undefined' ? SecureVault.redactSecrets(err.message) : err.message;
      App.toast(`❌ Key एरर: ${safeMsg}`, 4500);
    }
  },

  async testApiKey(inputId) {
    const typed = (document.getElementById(inputId)?.value || '').trim();
    const fallbackSaved = inputId === 'acc-key2' ? (Store.state.api.secondaryKey || '') : (Store.state.api.primaryKey || '');
    const key = typed || fallbackSaved.trim();
    if (!key) return App.toast('Paste an API key first.');
    App.toast('Testing connection...');
    try {
      const info = await GeminiAPI.testKey(key);
      if (info && info.tier === 'free') {
        App.toast('✓ Free API Key वैध आहे! 4 Hydrogen (Free) सक्रिय केले आहे.', 3800);
      } else {
        App.toast('✓ Paid API Key वैध आहे! सर्व Gemini 4 मॉडेल्स अनलॉक आहेत.', 3800);
      }
      if (App.currentView === 'settings') this.render('account');
      if (typeof ChatUI !== 'undefined' && App.currentView === 'chat') ChatUI.render();
    } catch (err) {
      const safeMsg = typeof SecureVault !== 'undefined' ? SecureVault.redactSecrets(err.message) : err.message;
      App.toast(`Key test failed: ${safeMsg}`, 4000);
    }
  },

  /* ---------- 2. USAGE LIMITS ---------- */
  _renderUsage() {
    Store.rolloverUsageDates();
    const u = Store.state.usage;
    const dayPct = Math.min(100, Math.round((u.todayCount / Math.max(1, u.dailyLimit)) * 100));
    const weekPct = Math.min(100, Math.round((u.weekCount / Math.max(1, u.weeklyLimit)) * 100));
    const monthBudget = Math.max(0, Number(u.monthlyBudgetInr) || 0);
    const monthSpent = Number(u.monthCostInr) || 0;
    const monthPct = monthBudget > 0 ? Math.min(100, Math.round((monthSpent / monthBudget) * 100)) : 0;
    const monthBarColor = monthPct >= 100 ? '#f28b82' : (monthPct >= 80 ? '#fdd663' : '#81c995');
    const fmtTok = (n) => Number(n || 0).toLocaleString();
    const fmtRs = (v) => `₹${(Number(v) || 0).toFixed(2)}`;
    const rates = u.ratesInr || {
      carbon: { in: 215, out: 1280 },
      argon: { in: 110, out: 680 },
      neon: { in: 45, out: 215 },
      hydrogen: { in: 0, out: 0 }
    };
    const byModel = u.byModel || {};
    const modelKeys = [
      { id: 'carbon', name: '4 Carbon (Deepest)' },
      { id: 'neon', name: '4 Neon (Fast Paid)' },
      { id: 'argon', name: '4 Argon (Balanced)' },
      { id: 'hydrogen', name: '4 Hydrogen (Free)' }
    ];

    return `
      ${this._topBar('API Usage & Cost Meter (₹)')}
      <div class="page-scroll">
        <p style="font-size:13px;color:var(--text-secondary);margin:4px 4px 12px;line-height:1.45">
          प्रत्येक चॅट आणि नोटबुकसाठी वापरलेले Input/Output टोकन्स आणि अंदाजे खर्च (₹ मध्ये) येथे ट्रॅक होतो.
        </p>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">
          <div class="card" style="margin:0;padding:12px 8px;text-align:center">
            <div style="font-size:11px;color:var(--text-secondary)">आजचा खर्च</div>
            <div style="font-size:18px;font-weight:700;color:#81c995;margin:4px 0">${fmtRs(u.todayCostInr)}</div>
            <div style="font-size:10.5px;color:var(--text-muted)">${u.todayCount} calls</div>
          </div>
          <div class="card" style="margin:0;padding:12px 8px;text-align:center">
            <div style="font-size:11px;color:var(--text-secondary)">हा महिना (${MD.escapeHtml(u.monthKey || '')})</div>
            <div style="font-size:18px;font-weight:700;color:${monthBarColor};margin:4px 0">${fmtRs(monthSpent)}</div>
            <div style="font-size:10.5px;color:var(--text-muted)">${u.monthCount || 0} calls</div>
          </div>
          <div class="card" style="margin:0;padding:12px 8px;text-align:center">
            <div style="font-size:11px;color:var(--text-secondary)">एकूण खर्च</div>
            <div style="font-size:18px;font-weight:700;color:var(--accent);margin:4px 0">${fmtRs(u.totalCostInr)}</div>
            <div style="font-size:10.5px;color:var(--text-muted)">${u.totalCount || 0} calls</div>
          </div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:14px;font-weight:600;margin-bottom:4px">
            <span>💰 मासिक खर्च मर्यादा (Monthly Budget)</span>
            <span style="color:${monthBarColor}">${monthBudget > 0 ? `${monthPct}% (${fmtRs(monthSpent)} / ₹${monthBudget})` : `${fmtRs(monthSpent)} / अमर्याद`}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${monthBudget > 0 ? monthPct : 0}%;background:${monthBarColor}"></div>
          </div>
          <div style="font-size:11.5px;color:var(--text-secondary);margin-top:6px">
            ${monthBudget > 0
              ? (monthPct >= 100
                  ? (u.hardStopOnBudget ? '🛑 मर्यादा पूर्ण — Paid मॉडेल्स थांबवले आहेत (Free 4 Hydrogen चालू राहील).' : '⚠️ मर्यादा पूर्ण झाली आहे (फक्त सूचना मोड चालू).')
                  : `८०% (₹${(monthBudget * 0.8).toFixed(0)}) व १००% (₹${monthBudget}) वर आपोआप सूचना मिळेल.`)
              : 'मासिक मर्यादा बंद आहे (खाली ₹ मध्ये मर्यादा टाकून चालू करता येईल).'}
          </div>
        </div>

        <div class="card">
          <div style="font-size:14.5px;font-weight:600;margin-bottom:8px">मॉडेलनुसार वापर (Model Breakdown)</div>
          <div style="display:flex;flex-direction:column;gap:7px">
            ${modelKeys.map((mk) => {
              const m = byModel[mk.id] || { calls: 0, inTokens: 0, outTokens: 0, costInr: 0 };
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.04);font-size:12.5px">
                  <div>
                    <div style="font-weight:600">${mk.name}</div>
                    <div style="font-size:11px;color:var(--text-secondary)">${m.calls} calls &bull; ${fmtTok(m.inTokens)} in / ${fmtTok(m.outTokens)} out</div>
                  </div>
                  <strong style="color:${mk.id === 'hydrogen' ? '#81c995' : 'var(--accent)'}">${mk.id === 'hydrogen' ? '₹0.00 (Free)' : fmtRs(m.costInr)}</strong>
                </div>`;
            }).join('')}
          </div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;font-size:14.5px;font-weight:500">
            <span>Today's calls</span>
            <span>${dayPct}% (${u.todayCount} / ${u.dailyLimit})</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${dayPct}%"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:14.5px;font-weight:500;margin-top:10px">
            <span>Weekly calls</span>
            <span>${weekPct}% (${u.weekCount} / ${u.weeklyLimit})</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${weekPct}%"></div></div>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:6px">Lifetime calls: ${u.totalCount} &bull; Resets daily (${u.todayDate})</div>
        </div>

        <div class="card">
          <div style="font-size:14.5px;font-weight:600;margin-bottom:6px">अंदाजे दर (₹ per 1 Million Tokens)</div>
          <div style="font-size:11.5px;color:var(--text-secondary);margin-bottom:10px">गुगलचे दर बदलल्यास तुम्ही इथे तुमचे अचूक ₹ दर सेट करू शकता:</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">
            <div class="field" style="margin:0"><label>Carbon Input (₹/1M)</label><input id="rate-carbon-in" type="number" class="input" value="${rates.carbon?.in ?? 215}" /></div>
            <div class="field" style="margin:0"><label>Carbon Output (₹/1M)</label><input id="rate-carbon-out" type="number" class="input" value="${rates.carbon?.out ?? 1280}" /></div>
            <div class="field" style="margin:0"><label>Neon Input (₹/1M)</label><input id="rate-neon-in" type="number" class="input" value="${rates.neon?.in ?? 45}" /></div>
            <div class="field" style="margin:0"><label>Neon Output (₹/1M)</label><input id="rate-neon-out" type="number" class="input" value="${rates.neon?.out ?? 215}" /></div>
            <div class="field" style="margin:0"><label>Hydrogen Input (₹/1M)</label><input id="rate-hydrogen-in" type="number" class="input" value="${rates.hydrogen?.in ?? 0}" /></div>
            <div class="field" style="margin:0"><label>Hydrogen Output (₹/1M)</label><input id="rate-hydrogen-out" type="number" class="input" value="${rates.hydrogen?.out ?? 0}" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
            <div class="field" style="margin:0"><label>मासिक बजेट मर्यादा (₹ • 0 = अमर्याद)</label><input id="usage-monthly-budget" type="number" min="0" step="50" class="input" value="${monthBudget}" /></div>
            <div class="field" style="margin:0"><label>Daily call target</label><input id="usage-daily" type="number" min="10" class="input" value="${u.dailyLimit}" /></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr;gap:8px;margin-top:8px">
            <div class="field" style="margin:0"><label>Weekly call target</label><input id="usage-weekly" type="number" min="50" class="input" value="${u.weeklyLimit}" /></div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;padding-top:10px;border-top:1px solid var(--border-subtle)">
            <div>
              <div style="font-size:13.5px;font-weight:500">बजेट पूर्ण झाल्यावर Paid मॉडेल्स थांबवा (Hard Stop)</div>
              <div style="font-size:11.5px;color:var(--text-secondary)">चालू ठेवल्यास ₹ मर्यादा संपताच Paid कॉल थांबेल (Free Hydrogen सुरू राहील)</div>
            </div>
            <button type="button" id="usage-hard-stop" class="switch ${u.hardStopOnBudget ? 'on' : ''}" onclick="this.classList.toggle('on')"></button>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px">
            <button class="btn btn-primary" style="flex:1" onclick="SettingsUI.saveUsageLimits()">Save Rates &amp; Targets</button>
            <button class="btn btn-secondary" onclick="SettingsUI.resetUsageCounters()">Reset Meter</button>
          </div>
        </div>
      </div>
    `;
  },

  saveUsageLimits() {
    const u = Store.state.usage;
    u.dailyLimit = Math.max(10, Number(document.getElementById('usage-daily')?.value) || 100);
    u.weeklyLimit = Math.max(50, Number(document.getElementById('usage-weekly')?.value) || 500);
    const rawBudget = document.getElementById('usage-monthly-budget')?.value;
    u.monthlyBudgetInr = Math.max(0, Number(rawBudget !== undefined && rawBudget !== '' ? rawBudget : 500) || 0);
    u.hardStopOnBudget = document.getElementById('usage-hard-stop')?.classList.contains('on') || false;
    if (u.monthlyBudgetInr > 0 && (u.monthCostInr || 0) < u.monthlyBudgetInr * 0.8) {
      u.budgetAlertStage = 0;
    }
    if (!u.ratesInr) u.ratesInr = { argon: { in: 110, out: 680 } };
    u.ratesInr.carbon = {
      in: Math.max(0, Number(document.getElementById('rate-carbon-in')?.value) || 0),
      out: Math.max(0, Number(document.getElementById('rate-carbon-out')?.value) || 0)
    };
    u.ratesInr.neon = {
      in: Math.max(0, Number(document.getElementById('rate-neon-in')?.value) || 0),
      out: Math.max(0, Number(document.getElementById('rate-neon-out')?.value) || 0)
    };
    u.ratesInr.hydrogen = {
      in: Math.max(0, Number(document.getElementById('rate-hydrogen-in')?.value) || 0),
      out: Math.max(0, Number(document.getElementById('rate-hydrogen-out')?.value) || 0)
    };
    Store.save();
    this.render('usage');
    App.toast('✓ दर आणि Usage Targets सेव्ह झाले!');
  },

  resetUsageCounters() {
    if (!confirm('आजचा व एकूण Usage/Cost मीटर रीसेट करायचा का?')) return;
    const u = Store.state.usage;
    u.todayCount = 0;
    u.weekCount = 0;
    u.todayInputTokens = 0;
    u.todayOutputTokens = 0;
    u.todayCostInr = 0;
    u.monthCount = 0;
    u.monthInputTokens = 0;
    u.monthOutputTokens = 0;
    u.monthCostInr = 0;
    u.budgetAlertStage = 0;
    u.totalInputTokens = 0;
    u.totalOutputTokens = 0;
    u.totalCostInr = 0;
    u.byModel = {};
    Store.save();
    this.render('usage');
    App.toast('Usage & Cost मीटर रीसेट झाला.');
  },

  /* ---------- 3. NOTIFICATIONS ---------- */
  _renderNotifications() {
    const n = Store.state.settings.notifications;
    const hasNative = Boolean(window.AndroidNotify && typeof window.AndroidNotify.show === 'function');
    const nativeGranted = hasNative
      ? (typeof window.AndroidNotify.hasPermission === 'function' ? Boolean(window.AndroidNotify.hasPermission()) : true)
      : false;
    const perm = hasNative
      ? (nativeGranted ? 'granted' : 'default')
      : (('Notification' in window) ? Notification.permission : 'unsupported');

    return `
      ${this._topBar('Notifications')}
      <div class="page-scroll">
        <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div>
            <div style="font-size:14px;font-weight:500">${hasNative ? 'Android notification status' : 'Notification status'}: ${perm}</div>
            <div style="font-size:12px;color:var(--text-secondary)">${hasNative ? 'Native Android status-bar alerts for completed responses &amp; schedules.' : 'Alerts work while the app is active.'}</div>
          </div>
          ${perm !== 'granted' && perm !== 'unsupported'
            ? `<button class="btn btn-primary btn-sm" onclick="SettingsUI.requestNotifPermission()">Enable</button>`
            : `<span style="color:var(--success);font-size:13px">${perm === 'granted' ? 'Enabled' : 'Toast only'}</span>`
          }
        </div>

        <div class="settings-group">
          <div class="settings-row">
            <div class="settings-row-left">
              <div>
                <div class="settings-label">Scheduled actions</div>
                <div class="settings-desc">Alert when a scheduled prompt completes</div>
              </div>
            </div>
            <button class="switch ${n.scheduled ? 'on' : ''}" onclick="SettingsUI.toggleNotif('scheduled')"></button>
          </div>
          <div class="settings-row">
            <div class="settings-row-left">
              <div>
                <div class="settings-label">Responses</div>
                <div class="settings-desc">Alert when long or Deep Research answers finish</div>
              </div>
            </div>
            <button class="switch ${n.responses ? 'on' : ''}" onclick="SettingsUI.toggleNotif('responses')"></button>
          </div>
        </div>
      </div>
    `;
  },

  async requestNotifPermission() {
    if (window.AndroidNotify && typeof window.AndroidNotify.requestPermission === 'function') {
      try {
        window.AndroidNotify.requestPermission();
        setTimeout(() => this.render('notifications'), 900);
        return;
      } catch (_) {}
    }
    if (!('Notification' in window)) return App.toast('Notifications not supported');
    const res = await Notification.requestPermission();
    App.toast(`Notification permission: ${res}`);
    this.render('notifications');
  },

  toggleNotif(key) {
    Store.state.settings.notifications[key] = !Store.state.settings.notifications[key];
    Store.save();
    this.render('notifications');
  },

  /* ---------- 4. PERSONAL INTELLIGENCE, INSTRUCTIONS & MEMORY SUMMARY ---------- */
  _renderPersonal() {
    const s = Store.state.settings;
    return `
      ${this._topBar('Personal Intelligence')}
      <div class="page-scroll">
        <p style="font-size:14px;color:var(--text-secondary);margin:4px 4px 16px">
          Get more helpful responses based on your instructions and personal memory summary. Injected into every API call when ON.
        </p>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <div style="font-size:16px;font-weight:600">Long-Term Memory</div>
              <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">
                पुढील प्रत्येक नवीन चॅटमध्ये तुमची सेव्ह केलेली माहिती संदर्भासाठी (Context) आपोआप पाठवा.
              </div>
            </div>
            <button class="switch ${s.memoryEnabled ? 'on' : ''}" onclick="SettingsUI.toggleMemory()"></button>
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <div style="font-size:16px;font-weight:600">Auto-Save from Chats</div>
              <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">
                चॅटमध्ये सांगितलेलं नाव, व्यवसाय, भाषा प्राधान्य व महत्त्वाची माहिती आपोआप ओळखून सेव्ह करा.
              </div>
            </div>
            <button class="switch ${s.autoExtractMemory !== false ? 'on' : ''}" onclick="SettingsUI.toggleAutoExtractMemory()"></button>
          </div>
        </div>

        <button class="card" style="width:100%;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:12px" onclick="SettingsUI.render('instructions')">
          <div>
            <div style="font-size:16px;font-weight:600">Instructions for Lavanya AI</div>
            <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">
              ${s.instructions ? MD.escapeHtml(s.instructions.slice(0, 75)) + (s.instructions.length > 75 ? '...' : '') : 'Customise language, tone, formatting rules & teaching style'}
            </div>
          </div>
          <i data-lucide="chevron-right" style="color:var(--text-secondary);flex-shrink:0"></i>
        </button>

        <div class="section-heading">About you</div>
        <button class="card" style="width:100%;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:12px" onclick="SettingsUI.render('memory_summary')">
          <div>
            <div style="font-size:16px;font-weight:600">Memory / Saved Info</div>
            <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">
              View, add, or remove personal facts (${s.memoryItems.length} saved)
            </div>
          </div>
          <i data-lucide="chevron-right" style="color:var(--text-secondary);flex-shrink:0"></i>
        </button>
      </div>
    `;
  },

  toggleMemory() {
    Store.state.settings.memoryEnabled = !Store.state.settings.memoryEnabled;
    Store.save();
    this.render('personal');
    App.toast(Store.state.settings.memoryEnabled ? 'Memory ON' : 'Memory OFF');
  },

  toggleAutoExtractMemory() {
    const cur = Store.state.settings.autoExtractMemory !== false;
    Store.state.settings.autoExtractMemory = !cur;
    Store.save();
    this.render('personal');
    App.toast(!cur ? 'Auto-Save Memory ON' : 'Auto-Save Memory OFF');
  },

  _renderInstructions() {
    const val = Store.state.settings.instructions || '';
    return `
      ${this._topBar('Instructions for Lavanya AI', 'personal')}
      <div class="page-scroll">
        <p style="font-size:13.5px;color:var(--text-secondary);margin:4px 4px 12px">
          These rules are sent as your system instruction with every chat.
        </p>
        <div class="field">
          <textarea id="custom-inst-input" class="textarea" style="min-height:220px" placeholder="Example: Always respond in natural Devanagari Marathi with English technical terms in brackets. Be direct, practical, and honest — no fluff.">${MD.escapeHtml(val)}</textarea>
        </div>
        <div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap">
          <button class="chip-btn" onclick="SettingsUI.appendInstructionPreset('marathi')">+ Marathi Mentor Preset</button>
          <button class="chip-btn" onclick="SettingsUI.appendInstructionPreset('honest')">+ First-Principles Critic</button>
        </div>
        <button class="btn btn-primary btn-block" onclick="SettingsUI.saveInstructions()">Save Instructions</button>
      </div>
    `;
  },

  appendInstructionPreset(kind) {
    const el = document.getElementById('custom-inst-input');
    if (!el) return;
    const presets = {
      marathi: 'Always respond in natural Devanagari Marathi (use English only for technical terms in brackets). Talk like a warm, direct friend — skip robotic openings and sign-offs.',
      honest: 'Think critically from first principles. Zero hallucinations — if unsure say so clearly. Point out flaws and practical trade-offs politely instead of blindly agreeing.'
    };
    el.value = (el.value.trim() ? el.value.trim() + '\n\n' : '') + presets[kind];
  },

  saveInstructions() {
    Store.state.settings.instructions = document.getElementById('custom-inst-input')?.value.trim() || '';
    Store.save();
    App.toast('Custom instructions saved');
    this.render('personal');
  },

  _renderMemorySummary() {
    const items = Store.state.settings.memoryItems || [];
    const grouped = {};
    for (const m of items) {
      const cat = m.category || 'The Essentials';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(m);
    }

    const body = Object.keys(grouped).length === 0
      ? `<div class="card" style="text-align:center;color:var(--text-secondary);padding:28px 16px">
           No personal memory facts added yet.<br>Type a detail below or use <strong>Import memory</strong> in Settings.
         </div>`
      : Object.entries(grouped).map(([cat, list]) => `
          <div style="margin-bottom:18px">
            <div style="font-size:16px;font-weight:600;margin-bottom:8px;color:var(--accent)">${MD.escapeHtml(cat)}</div>
            <div class="settings-group">
              ${list.map((m) => `
                <div class="settings-row">
                  <div style="font-size:14px;flex:1;line-height:1.5">
                    &bull; ${MD.escapeHtml(m.text)}
                    ${m.auto ? `<span style="margin-left:6px;font-size:10.5px;padding:1px 6px;border-radius:999px;background:rgba(76,141,246,0.18);color:var(--accent)">Auto</span>` : ''}
                  </div>
                  <div style="display:flex;align-items:center;gap:2px;flex-shrink:0">
                    <button class="icon-btn sm" title="Edit" onclick="SettingsUI.editMemoryItem('${m.id}')">
                      <i data-lucide="pencil" style="width:15px;height:15px;color:var(--text-secondary)"></i>
                    </button>
                    <button class="icon-btn sm" title="Remove" onclick="SettingsUI.deleteMemoryItem('${m.id}')">
                      <i data-lucide="trash-2" style="color:var(--danger)"></i>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('');

    return `
      ${this._topBar('Memory / Saved Info', 'personal')}
      <div class="page-scroll" style="padding-bottom:96px">${body}</div>
      <div class="prompt-dock">
        <div style="display:flex;gap:6px;margin-bottom:6px">
          <select id="mem-cat-select" class="select" style="padding:7px 10px;font-size:13px;width:auto">
            <option value="The Essentials">The Essentials</option>
            <option value="Interests & Projects">Interests &amp; Projects</option>
            <option value="Preferences">Preferences</option>
            <option value="Learning & Goals">Learning &amp; Goals</option>
          </select>
          <button class="btn btn-secondary btn-sm" onclick="SettingsUI.render('import_memory')">Bulk Import</button>
          <button class="btn btn-secondary btn-sm" onclick="SettingsUI.cleanDuplicateMemories()">✨ डुप्लिकेट साफ करा</button>
        </div>
        <div class="prompt-capsule">
          <input id="mem-quick-input" class="prompt-textarea" style="min-height:38px;padding:8px 10px" placeholder="Add a detail about yourself..." onkeydown="if(event.key==='Enter')SettingsUI.addQuickMemory()" />
          <button class="prompt-send-btn" onclick="SettingsUI.addQuickMemory()"><i data-lucide="arrow-up"></i></button>
        </div>
      </div>
    `;
  },

  addQuickMemory() {
    const inp = document.getElementById('mem-quick-input');
    const cat = document.getElementById('mem-cat-select')?.value || 'The Essentials';
    const text = inp?.value.trim();
    if (!text) return;
    const res = Store.addMemorySafe({ category: cat, text, auto: false });
    if (res.duplicate) {
      return App.toast('ही माहिती आधीच मेमरीत आहे (Duplicate टाळली).');
    }
    if (!res.added) return;
    Store.save();
    this.render('memory_summary');
    App.toast('✓ मेमरीत सेव्ह झालं!');
  },

  cleanDuplicateMemories() {
    const removed = Store.deduplicateMemories();
    this.render('memory_summary');
    if (removed > 0) {
      App.toast(`✨ ${removed} डुप्लिकेट मेमरी नोंदी साफ केल्या!`);
    } else {
      App.toast('✓ मेमरी स्वच्छ आहे — एकही डुप्लिकेट सापडली नाही.');
    }
  },

  editMemoryItem(id) {
    const item = (Store.state.settings.memoryItems || []).find((m) => m.id === id);
    if (!item) return;
    App.openModal('Edit Saved Info', `
      <div class="field">
        <label>Category</label>
        <select id="edit-mem-cat" class="select">
          ${['The Essentials', 'Interests & Projects', 'Preferences', 'Learning & Goals'].map((c) => `
            <option value="${c}" ${item.category === c ? 'selected' : ''}>${c}</option>
          `).join('')}
        </select>
      </div>
      <div class="field">
        <label>Saved fact</label>
        <textarea id="edit-mem-text" class="textarea" style="min-height:90px">${MD.escapeHtml(item.text)}</textarea>
      </div>
      <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.saveEditedMemoryItem('${item.id}')">Save</button>
    `);
  },

  saveEditedMemoryItem(id) {
    const item = (Store.state.settings.memoryItems || []).find((m) => m.id === id);
    const txt = (document.getElementById('edit-mem-text')?.value || '').trim();
    const cat = document.getElementById('edit-mem-cat')?.value || 'The Essentials';
    if (!item || !txt) return App.toast('मजकूर रिकामा ठेवता येणार नाही.');
    item.text = txt;
    item.category = cat;
    Store.save();
    App.closeModal();
    this.render('memory_summary');
    App.toast('Saved info अपडेट झाली');
  },

  deleteMemoryItem(id) {
    Store.state.settings.memoryItems = Store.state.settings.memoryItems.filter((m) => m.id !== id);
    Store.save();
    this.render('memory_summary');
  },

  /* ---------- 4B. CONNECTORS & EXTENSIONS SETTINGS ---------- */
  _renderConnectorsSettings() {
    return `
      ${this._topBar('Connectors & Extensions')}
      <div class="page-scroll">
        ${typeof ConnectorsUI !== 'undefined' ? ConnectorsUI.renderPanelHtml('') : '<div class="card">Connectors module not loaded.</div>'}
      </div>
    `;
  },

  /* ---------- 5. TASK SETTINGS ---------- */
  _renderTaskSettings() {
    const t = Store.state.settings.tasks;
    return `
      ${this._topBar('Task settings')}
      <div class="page-scroll">
        <div class="settings-group">
          <div class="settings-row">
            <div class="settings-row-left">
              <div>
                <div class="settings-label">Auto-run scheduled tasks</div>
                <div class="settings-desc">Checks every 60 seconds while the app is open</div>
              </div>
            </div>
            <button class="switch ${t.autoRun ? 'on' : ''}" onclick="SettingsUI.toggleTaskAutoRun()"></button>
          </div>
          <div class="settings-row">
            <div class="settings-row-left">
              <div>
                <div class="settings-label">Default model for tasks</div>
                <div class="settings-desc">Flash uses less quota for recurring prompts</div>
              </div>
            </div>
            <select class="select" style="width:auto" onchange="SettingsUI.setTaskModel(this.value)">
              <option value="hydrogen" ${(t.defaultModel === 'hydrogen' || t.defaultModel === 'everyday') ? 'selected' : ''}>4 Hydrogen (Free/Fast)</option>
              <option value="neon" ${t.defaultModel === 'neon' ? 'selected' : ''}>4 Neon (Coding/Fast)</option>
              <option value="argon" ${t.defaultModel === 'argon' ? 'selected' : ''}>4 Argon (Balanced)</option>
              <option value="carbon" ${(t.defaultModel === 'carbon' || t.defaultModel === 'deeper') ? 'selected' : ''}>4 Carbon (Deepest)</option>
            </select>
          </div>
        </div>
      </div>
    `;
  },

  toggleTaskAutoRun() {
    Store.state.settings.tasks.autoRun = !Store.state.settings.tasks.autoRun;
    Store.save();
    this.render('tasks');
  },

  setTaskModel(val) {
    Store.state.settings.tasks.defaultModel = val;
    Store.save();
    App.toast('Task model updated');
  },

  /* ---------- 6. VOICE SETTINGS ---------- */
  _renderVoice() {
    const v = Store.state.settings.voice;
    const liveVoices = ['Aoede', 'Puck', 'Kore', 'Charon', 'Fenrir', 'Zephyr'];
    const curLiveV = v.liveVoiceName || 'Aoede';
    const wsOn = v.liveWebSocket !== false;
    return `
      ${this._topBar('Voice')}
      <div class="page-scroll">
        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:10px">Lavanya Live (Real-Time WebSocket)</div>
          <div class="settings-row" style="padding:8px 0 14px;border-bottom:1px solid var(--border-subtle);margin-bottom:12px">
            <div class="settings-row-left">
              <div>
                <div class="settings-label">Real-Time Live WebSocket</div>
                <div class="settings-desc">Bidirectional streaming audio, instant barge-in interrupt &amp; live camera feed</div>
              </div>
            </div>
            <button type="button" class="switch ${wsOn ? 'on' : ''}" onclick="SettingsUI.toggleLiveWs(this)"></button>
          </div>
          <div class="field" style="margin-bottom:4px">
            <label>Lavanya Live AI Voice</label>
            <select id="live-voice-select" class="select" onchange="SettingsUI.saveVoice()">
              ${liveVoices.map((nm) => `<option value="${nm}" ${curLiveV === nm ? 'selected' : ''}>${nm}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:6px">Read Aloud &amp; Fallback Speech</div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:12px;line-height:1.45">
            <strong>Auto (भाषेनुसार आपोआप)</strong> निवडल्यास मराठी, हिंदी आणि इंग्रजी वाक्यांसाठी आवाज आपोआप बदलतो.
          </div>
          <div class="field">
            <label>Read Aloud voice (TTS — बोलणारा आवाज)</label>
            <select id="voice-select" class="select" onchange="SettingsUI.saveVoice()"></select>
          </div>
          <div class="field">
            <label>Speaking speed: <span id="voice-rate-val">${v.rate}x</span></label>
            <input id="voice-rate" type="range" min="0.6" max="1.6" step="0.1" value="${v.rate}" oninput="document.getElementById('voice-rate-val').textContent=this.value+'x';SettingsUI.saveVoice()" />
          </div>
          <div class="field">
            <label>Pitch: <span id="voice-pitch-val">${v.pitch}</span></label>
            <input id="voice-pitch" type="range" min="0.7" max="1.4" step="0.1" value="${v.pitch}" oninput="document.getElementById('voice-pitch-val').textContent=this.value;SettingsUI.saveVoice()" />
          </div>
          <div class="field">
            <label>Language (Mic &amp; Test Voice भाषा)</label>
            <select id="voice-stt" class="select" onchange="SettingsUI.saveVoice()">
              <option value="mr-IN" ${v.sttLang === 'mr-IN' ? 'selected' : ''}>Marathi (mr-IN)</option>
              <option value="hi-IN" ${v.sttLang === 'hi-IN' ? 'selected' : ''}>Hindi (hi-IN)</option>
              <option value="en-IN" ${v.sttLang === 'en-IN' ? 'selected' : ''}>English India (en-IN)</option>
              <option value="en-US" ${v.sttLang === 'en-US' ? 'selected' : ''}>English US (en-US)</option>
            </select>
          </div>
          <button class="btn btn-primary btn-block" onclick="SettingsUI.testVoice()">🔊 Test Voice (निवडलेल्या भाषेत ऐका)</button>
        </div>
      </div>
    `;
  },

  toggleLiveWs(btn) {
    Store.state.settings.voice.liveWebSocket = !(Store.state.settings.voice.liveWebSocket !== false);
    Store.save();
    if (btn) btn.classList.toggle('on', Store.state.settings.voice.liveWebSocket);
  },

  _populateVoicesList() {
    const sel = document.getElementById('voice-select');
    if (!sel || !('speechSynthesis' in window)) return;
    const langNice = (l) => {
      const low = String(l || '').toLowerCase().replace('_', '-');
      if (low.startsWith('mr')) return 'Marathi';
      if (low.startsWith('hi')) return 'Hindi';
      if (low === 'en-in') return 'English India';
      if (low === 'en-us') return 'English US';
      if (low === 'en-gb') return 'English UK';
      return l || 'Other';
    };
    const fill = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      const sorted = [...voices].sort((a, b) => {
        const al = String(a.lang || '').toLowerCase();
        const bl = String(b.lang || '').toLowerCase();
        const prio = (l) => (l.startsWith('mr') ? 0 : l.startsWith('hi') ? 1 : l === 'en-in' ? 2 : l === 'en-us' ? 3 : 4);
        const dp = prio(al) - prio(bl);
        if (dp !== 0) return dp;
        const aLoc = a.localService === true ? 0 : 1;
        const bLoc = b.localService === true ? 0 : 1;
        if (aLoc !== bLoc) return aLoc - bLoc;
        return String(a.name || '').localeCompare(String(b.name || ''));
      });
      const savedV = Store.state.settings.voice.voiceName || '';
      sel.innerHTML = `<option value="">Auto — भाषेनुसार आपोआप बदला</option>` + sorted.map((v) => {
        const tag = v.localService === true ? 'Offline' : 'Online';
        return `<option value="${MD.escapeHtml(v.name)}" ${savedV === v.name ? 'selected' : ''}>${langNice(v.lang)} • ${MD.escapeHtml(v.name)} (${tag})</option>`;
      }).join('');
    };
    fill();
    window.speechSynthesis.onvoiceschanged = fill;
    setTimeout(fill, 600);
    setTimeout(fill, 1500);
  },

  saveVoice() {
    const lvSel = document.getElementById('live-voice-select');
    if (lvSel) Store.state.settings.voice.liveVoiceName = lvSel.value || 'Aoede';
    Store.state.settings.voice.voiceName = document.getElementById('voice-select')?.value || '';
    Store.state.settings.voice.rate = Number(document.getElementById('voice-rate')?.value) || 1.0;
    Store.state.settings.voice.pitch = Number(document.getElementById('voice-pitch')?.value) || 1.0;
    Store.state.settings.voice.sttLang = document.getElementById('voice-stt')?.value || 'mr-IN';
    Store.save();
  },

  testVoice() {
    this.saveVoice();
    const selLang = Store.state.settings.voice.sttLang || 'mr-IN';
    const selVoiceName = Store.state.settings.voice.voiceName || '';
    const samples = {
      'mr-IN': 'नमस्कार! तुमचं लावण्या एआय ॲप मराठी आवाजात व्यवस्थित चालू आहे.',
      'hi-IN': 'नमस्ते! आपका लावण्या एआई ऐप हिंदी आवाज़ में बिल्कुल सही चल रहा है।',
      'en-IN': 'Hello! Your Lavanya AI app is ready with the Indian English voice.',
      'en-US': 'Hello! Your Lavanya AI app is ready with the US English voice.'
    };

    // If user manually chose a specific voice from the top dropdown, test THAT voice in its own language
    let targetLang = selLang;
    if (selVoiceName && 'speechSynthesis' in window) {
      const mv = (window.speechSynthesis.getVoices() || []).find((x) => x.name === selVoiceName);
      if (mv && mv.lang) {
        const low = mv.lang.toLowerCase().replace('_', '-');
        if (low.startsWith('mr')) targetLang = 'mr-IN';
        else if (low.startsWith('hi')) targetLang = 'hi-IN';
        else if (low === 'en-us') targetLang = 'en-US';
        else if (low.startsWith('en')) targetLang = 'en-IN';
      }
    }

    const phrase = samples[targetLang] || samples['mr-IN'];
    App.toast(`🔊 Testing: ${targetLang}`);
    Voice.speak(phrase, 'test_voice_' + Date.now(), null, null, { forceLang: targetLang });
  },

  /* ---------- 7. GEMINI NOTEBOOK SETTINGS ---------- */
  _renderNotebookSettings() {
    const nbLang = Store.state.settings.notebook.defaultLang || 'Marathi';
    const costModel = Store.state.settings.notebook.costSaverModel || 'hydrogen';
    return `
      ${this._topBar('Lavanya Notebook')}
      <div class="page-scroll">
        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:6px">⚡ स्मार्ट कॉस्ट-सेव्हिंग मॉडेल स्विचिंग</div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;line-height:1.45">
            मुख्य चॅटमध्ये जरी तुम्ही <strong>Gemini 4 Carbon</strong> वापरत असलात, तरी Notebooks मध्ये मोठ्या PDF व नोट्स वाचताना Paid API चे पैसे वाचवण्यासाठी कोणते मॉडेल वापरायचे ते इथून निवडा:
          </div>
          <div class="field">
            <label>Notebooks Background Model</label>
            <select id="nb-cost-model-select" class="select" onchange="SettingsUI.saveNotebookCostModel(this.value)">
              <option value="hydrogen" ${costModel === 'hydrogen' ? 'selected' : ''}>Gemini 4 Hydrogen — Free / Low Cost (शिफारस)</option>
              <option value="neon" ${costModel === 'neon' ? 'selected' : ''}>Gemini 4 Neon — Fast &amp; Low Cost</option>
              <option value="main" ${costModel === 'main' ? 'selected' : ''}>Same as Main Chat Model (मुख्य चॅटप्रमाणेच)</option>
            </select>
          </div>
        </div>

        <div class="card">
          <div class="field">
            <label>Default Studio output language</label>
            <select id="nb-lang-select" class="select" onchange="SettingsUI.saveNotebookLang(this.value)">
              <option value="Marathi" ${nbLang === 'Marathi' ? 'selected' : ''}>Marathi (मराठी)</option>
              <option value="English" ${nbLang === 'English' ? 'selected' : ''}>English</option>
              <option value="Hindi" ${nbLang === 'Hindi' ? 'selected' : ''}>Hindi (हिन्दी)</option>
            </select>
          </div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:14px">
            Applies to Study Guides, FAQs, Timeline, Briefing Docs, and Audio Overviews generated inside Notebooks.
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <a class="btn btn-primary btn-block" href="https://notebooklm.google.com/" target="_blank" rel="noopener noreferrer" style="text-decoration:none;text-align:center">Open Official Google NotebookLM ↗</a>
            <button class="btn btn-secondary btn-block" onclick="SettingsUI.exportNotebooksJson()">Export All Notebooks (JSON)</button>
          </div>
        </div>
      </div>
    `;
  },

  saveNotebookCostModel(val) {
    if (!Store.state.settings.notebook) Store.state.settings.notebook = { defaultLang: 'Marathi' };
    Store.state.settings.notebook.costSaverModel = val || 'hydrogen';
    Store.save();
    const label = val === 'main' ? 'Main Chat Model' : (MODEL_PRESETS[val]?.label || val);
    App.toast(`✓ Notebooks मॉडेल सेट झालं: ${label}`);
  },

  saveNotebookLang(val) {
    Store.state.settings.notebook.defaultLang = val;
    Store.save();
    App.toast(`Notebook Studio language set to ${val}`);
  },

  exportNotebooksJson() {
    this._downloadJson({ notebooks: Store.state.notebooks, exportedAt: new Date().toISOString() }, 'lavanya-notebooks-backup.json');
  },

  /* ---------- 8. IMPORT MEMORY (EXACT 2-STEP SCREENSHOT UX) ---------- */
  _renderImportMemory() {
    return `
      ${this._topBar('Import memory to Lavanya AI')}
      <div class="page-scroll">
        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:8px">1. Copy this prompt into your other AI chat</div>
          <div style="background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:12px;padding:12px;font-size:13.5px;color:var(--text-secondary);line-height:1.5">
            ${MD.escapeHtml(IMPORT_MEMORY_PROMPT)}
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:10px">
            <button class="btn btn-secondary btn-sm" onclick="SettingsUI.copyImportPrompt()">
              <i data-lucide="copy" style="width:14px;height:14px"></i> Copy prompt
            </button>
          </div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:8px">2. Paste the response here</div>
          <textarea id="import-memory-paste" class="textarea" style="min-height:140px" placeholder="Paste bullet points or your personal info here (one fact per line)..."></textarea>
          <div style="display:flex;justify-content:flex-end;margin-top:10px">
            <button class="btn btn-primary btn-sm" onclick="SettingsUI.processBulkMemoryImport()">+ Add memory</button>
          </div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:6px">Import chats (JSON)</div>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px">
            Import a previously exported JSON backup or chat archive directly into your workspace.
          </div>
          <button class="btn btn-secondary" onclick="SettingsUI.triggerJsonImport('chats')">+ Add JSON file</button>
        </div>
      </div>
    `;
  },

  copyImportPrompt() {
    navigator.clipboard.writeText(IMPORT_MEMORY_PROMPT).then(() => App.toast('Prompt copied!'));
  },

  processBulkMemoryImport() {
    const raw = document.getElementById('import-memory-paste')?.value || '';
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return App.toast('Paste some text first.');

    let currentCat = 'Imported Memory';
    let added = 0;
    let skipped = 0;
    for (const line of lines) {
      if (/^#{1,3}\s+/.test(line) || (line.endsWith(':') && line.length < 40)) {
        currentCat = line.replace(/^#{1,3}\s+/, '').replace(/:$/, '').trim();
        continue;
      }
      const clean = line.replace(/^[-*•\d.)]+\s*/, '').trim();
      if (clean.length < 3) continue;
      const res = Store.addMemorySafe({ category: currentCat, text: clean, auto: false });
      if (res.added) added++;
      else if (res.duplicate) skipped++;
    }
    Store.save();
    document.getElementById('import-memory-paste').value = '';
    App.toast(skipped > 0
      ? `✓ ${added} नवीन माहिती जोडली (${skipped} डुप्लिकेट टाळल्या)!`
      : `✓ ${added} माहिती मेमरीत जोडली!`);
  },

  /* ---------- 9. GEMINI APPS ACTIVITY & BACKUP ---------- */
  _renderActivity() {
    const autoSave = Store.state.settings.autoSaveChats;
    return `
      ${this._topBar('Lavanya AI Activity & Backup')}
      <div class="page-scroll">
        <div class="settings-group" style="margin-bottom:14px">
          <div class="settings-row">
            <div class="settings-row-left">
              <div>
                <div class="settings-label">Auto-save chat history</div>
                <div class="settings-desc">Keep conversations stored locally on this device</div>
              </div>
            </div>
            <button class="switch ${autoSave ? 'on' : ''}" onclick="SettingsUI.toggleAutoSave()"></button>
          </div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:8px">Local Device Storage</div>
          <div id="storage-meter-text" style="font-size:13.5px;color:var(--text-secondary)">Calculating storage...</div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:6px">🔒 One-Click Encrypted Backup &amp; Restore</div>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;line-height:1.45">
            तुमची सर्व चॅट्स, Notebooks (सोर्स मजकुरासह), हिशोब, Offline Vault आणि सेटिंग्ज पासवर्डने लॉक केलेल्या (AES-256) सुरक्षित JSON फाईलमध्ये सेव्ह करा आणि कोणत्याही नवीन फोनवर एका क्लिकवर रिस्टोअर करा.
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary btn-sm" onclick="ProTools.openEncryptedBackupModal()">🔒 Export Full Backup</button>
            <button class="btn btn-secondary btn-sm" onclick="SettingsUI.triggerJsonImport('full')">🔓 Restore Backup</button>
            <button class="btn btn-secondary btn-sm" onclick="SettingsUI.exportFullBackup()">Plain JSON</button>
          </div>
        </div>

        <div class="card" style="border-color:var(--danger-bg)">
          <div style="font-size:15px;font-weight:600;color:var(--danger);margin-bottom:6px">Danger Zone</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
            <button class="btn btn-danger btn-sm" onclick="SettingsUI.clearAllChats()">Clear All Chats</button>
            <button class="btn btn-danger btn-sm" onclick="SettingsUI.clearMediaCache()">Clear Media Cache</button>
          </div>
        </div>
      </div>
    `;
  },

  async _populateStorageMeter() {
    const el = document.getElementById('storage-meter-text');
    if (!el) return;
    const lsBytes = (localStorage.getItem(STORAGE_KEY) || '').length * 2;
    const idbBytes = await MediaDB.estimateBytes();
    const fmt = (b) => b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / (1024 * 1024)).toFixed(2)} MB`;
    el.innerHTML = `
      <div>&bull; Settings, Chats &amp; Memory (localStorage): <strong>${fmt(lsBytes)}</strong></div>
      <div>&bull; Images &amp; Notebook PDFs (IndexedDB): <strong>${fmt(idbBytes)}</strong></div>
      <div style="margin-top:6px;font-size:12px">Saved: ${Store.state.chats.length} chats, ${Store.state.notebooks.length} notebooks, ${Store.state.artifacts.length} canvas files.</div>
    `;
  },

  toggleAutoSave() {
    Store.state.settings.autoSaveChats = !Store.state.settings.autoSaveChats;
    Store.save();
    this.render('activity');
  },

  exportFullBackup() {
    const rawCopy = JSON.parse(JSON.stringify(Store.state));
    const safeCopy = typeof SecureVault !== 'undefined'
      ? SecureVault.scrubStateForPlainStorage(rawCopy)
      : rawCopy;
    this._downloadJson(safeCopy, `lavanya-ai-backup-${new Date().toISOString().slice(0, 10)}.json`);
    App.toast('✓ Plain Backup JSON तयार (सर्व API Keys व Tokens वगळले आहेत)');
  },

  triggerJsonImport(mode) {
    this._jsonImportMode = mode;
    document.getElementById('input-json-import')?.click();
  },

  toggleAutoPersona() {
    Store.state.settings.autoPersonaEnabled = !(Store.state.settings.autoPersonaEnabled !== false);
    Store.save();
    this.render('main');
    App.toast(Store.state.settings.autoPersonaEnabled ? '✓ Smart Auto-Persona ON' : 'Smart Auto-Persona OFF');
  },

  toggleHaptics() {
    Store.state.settings.haptics = !(Store.state.settings.haptics !== false);
    Store.save();
    if (Store.state.settings.haptics) App.haptic(15);
    this.render('main');
  },

  /* ---------- 4-DIGIT APP PIN LOCK SETTINGS ---------- */
  _renderPinLock() {
    const enabled = typeof PinLock !== 'undefined' && PinLock.isEnabled();
    return `
      ${this._topBar('App PIN Lock (4-Digit)')}
      <div class="page-scroll">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px">
            <div>
              <div style="font-size:16px;font-weight:600">${enabled ? '🔒 PIN Lock चालू आहे' : '🔓 PIN Lock बंद आहे'}</div>
              <div style="font-size:13px;color:var(--text-secondary);margin-top:3px">
                ॲप उघडताना ४-अंकी PIN विचारला जाईल — तुझी API Key, वैयक्तिक मेमरी व चॅट्स सुरक्षित राहतील.
              </div>
            </div>
          </div>
          ${enabled ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
              <button type="button" class="btn btn-primary btn-sm" onclick="PinLock.showLockScreen()">🔒 आत्ताच लॉक करा</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.openSetPinModal(true)">PIN बदला</button>
              <button type="button" class="btn btn-danger btn-sm" onclick="SettingsUI.openRemovePinModal()">PIN काढा</button>
            </div>
          ` : `
            <button type="button" class="btn btn-primary btn-block" style="margin-top:10px" onclick="SettingsUI.openSetPinModal(false)">
              ४-अंकी PIN सेट करा
            </button>
          `}
        </div>
        <div class="card" style="font-size:12.5px;color:var(--text-secondary);line-height:1.55">
          <strong>सुरक्षा स्तर:</strong> PBKDF2-SHA256 (120,000 iterations + Random Salt) आणि ५ चुकीच्या प्रयत्नांनंतर ३० सेकंदांचा ऑटो-लॉक. लक्षात राहील असा ४-अंकी नंबर निवडा.
        </div>
      </div>
    `;
  },

  openSetPinModal(isChange = false) {
    App.openModal(isChange ? '४-अंकी PIN बदला' : 'नवीन ४-अंकी PIN सेट करा', `
      ${isChange ? `
        <div class="field">
          <label>सध्याचा जुना PIN</label>
          <input id="pin-old-in" type="password" inputmode="numeric" maxlength="4" class="input" placeholder="••••" />
        </div>
      ` : ''}
      <div class="field">
        <label>नवीन ४-अंकी PIN</label>
        <input id="pin-new-in" type="password" inputmode="numeric" maxlength="4" class="input" placeholder="उदा. 1234" />
      </div>
      <div class="field">
        <label>पुन्हा टाका (Confirm PIN)</label>
        <input id="pin-conf-in" type="password" inputmode="numeric" maxlength="4" class="input" placeholder="••••" />
      </div>
      <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.saveNewPin(${isChange ? 'true' : 'false'})">PIN सेव्ह करा</button>
    `);
  },

  async saveNewPin(isChange = false) {
    if (isChange) {
      const oldP = (document.getElementById('pin-old-in')?.value || '').trim();
      const okOld = await PinLock.verifyPin(oldP, false);
      if (!okOld) {
        return App.toast('जुना PIN चुकला आहे.');
      }
    }
    const p1 = (document.getElementById('pin-new-in')?.value || '').trim();
    const p2 = (document.getElementById('pin-conf-in')?.value || '').trim();
    if (!/^\d{4}$/.test(p1)) return App.toast('फक्त ४ अंकी (0-9) PIN टाका.');
    if (p1 !== p2) return App.toast('दोन्ही PIN जुळले नाहीत.');

    const strongHash = await PinLock.createPinHash(p1);
    Store.state.settings.pinLock = { enabled: true, hash: strongHash, failedAttempts: 0, lockoutUntil: 0 };
    Store.save();
    App.closeModal();
    this.render('pin_lock');
    App.toast('🔐 मजबूत PBKDF2 App PIN Lock सुरू झालं!');
  },

  openRemovePinModal() {
    App.openModal('PIN Lock बंद करा', `
      <div class="field">
        <label>खात्रीसाठी सध्याचा ४-अंकी PIN टाका</label>
        <input id="pin-rem-in" type="password" inputmode="numeric" maxlength="4" class="input" placeholder="••••" />
      </div>
      <button type="button" class="btn btn-danger btn-block" onclick="SettingsUI.confirmRemovePin()">PIN काढा</button>
    `);
  },

  async confirmRemovePin() {
    const p = (document.getElementById('pin-rem-in')?.value || '').trim();
    const ok = await PinLock.verifyPin(p, false);
    if (!ok) {
      return App.toast('चुकीचा PIN.');
    }
    Store.state.settings.pinLock = { enabled: false, hash: '', failedAttempts: 0, lockoutUntil: 0 };
    Store.save();
    App.closeModal();
    this.render('pin_lock');
    App.toast('🔓 App PIN Lock बंद केलं');
  },

  /* ---------- IMPORT GEMINI CHAT HISTORY (GOOGLE TAKEOUT HTML / JSON) ---------- */
  _renderImportHistory() {
    return `
      ${this._topBar('Import Chat History')}
      <div class="page-scroll">
        <div class="card">
          <div style="font-size:16px;font-weight:600;margin-bottom:6px">Google Takeout मधील जुनी Gemini हिस्ट्री आणा</div>
          <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;margin-bottom:14px">
            <strong>takeout.google.com</strong> वरून <em>My Activity &rarr; Gemini Apps</em> ची डाऊनलोड केलेली <code>MyActivity.html</code> किंवा <code>MyActivity.json</code> (किंवा Cherry / ChatGPT JSON) फाईल निवडा. सर्व जुनी संभाषणे थेट डाव्या साईडबारमध्ये सेव्ह होऊन वाचता येतील!
          </div>
          <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.triggerJsonImport('history')">
            <i data-lucide="upload" style="width:16px;height:16px"></i>
            <span>Import Chat History (JSON / HTML)</span>
          </button>
        </div>

        <div class="card" style="font-size:13px;color:var(--text-secondary);line-height:1.65">
          <div style="font-weight:600;color:var(--text-primary);margin-bottom:6px">समर्थित फाईल फॉरमॅट्स (Supported Formats):</div>
          <div>1. <strong>Google Takeout HTML:</strong> <code>MyActivity.html</code> (Gemini Apps Activity)</div>
          <div>2. <strong>Google Takeout JSON:</strong> <code>MyActivity.json</code> (Gemini Apps Activity)</div>
          <div>3. <strong>Lavanya AI / ChatGPT JSON:</strong> <code>conversations.json</code> किंवा Lavanya बॅकअप</div>
        </div>
      </div>
    `;
  },

  _parseGoogleTakeoutHtml(htmlText) {
    const doc = new DOMParser().parseFromString(htmlText, 'text/html');
    const cells = Array.from(doc.querySelectorAll('.outer-cell, .mdl-grid'));
    const imported = [];
    const seen = new Set();

    for (const cell of cells) {
      const contentCell = cell.querySelector('.content-cell') || cell;
      const rawLines = (contentCell.innerText || contentCell.textContent || '')
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (rawLines.length === 0) continue;

      const promptLine = rawLines.find((l) => /^Prompted\s+/i.test(l)) || rawLines[0];
      const promptClean = promptLine.replace(/^Prompted\s+/i, '').trim();
      if (!promptClean || promptClean.length < 2) continue;

      const dateLine = rawLines.find((l) => /\b\d{4}\b.*(?:AM|PM|GMT|IST|UTC|\d{2}:\d{2})/i.test(l)) || '';
      const ts = dateLine ? (Date.parse(dateLine) || Date.now()) : Date.now();

      const rest = rawLines.filter((l) =>
        l !== promptLine &&
        l !== dateLine &&
        !/^(Products?:|Gemini Apps|Why is this here|Details:?)/i.test(l)
      );
      const replyClean = rest.join('\n\n').trim() || '(Takeout entry imported — response text not included in this cell)';

      const dedupKey = promptClean.slice(0, 60) + '|' + dateLine;
      if (seen.has(dedupKey)) continue;
      seen.add(dedupKey);

      imported.push({
        id: Store.uid('chat'),
        title: `📜 ${promptClean.slice(0, 40)}`,
        pinned: false,
        unread: false,
        updatedAt: ts,
        messages: [
          { id: Store.uid('m'), role: 'user', text: promptClean, ts },
          { id: Store.uid('m'), role: 'model', text: replyClean, modelLabel: 'Gemini Takeout', ts: ts + 1000 }
        ]
      });
    }
    return imported;
  },

  _parseGoogleTakeoutJson(arr) {
    const imported = [];
    const stripHtml = (h) => {
      try {
        const d = new DOMParser().parseFromString(String(h || ''), 'text/html');
        return (d.body.innerText || d.body.textContent || '').trim();
      } catch (_) {
        return String(h || '').replace(/<[^>]+>/g, ' ').trim();
      }
    };

    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;

      if (Array.isArray(item.messages) && item.messages.length > 0) {
        imported.push({
          id: Store.uid('chat'),
          title: item.title || 'Imported chat',
          pinned: !!item.pinned,
          unread: false,
          updatedAt: item.updatedAt || Date.now(),
          messages: item.messages
        });
        continue;
      }

      if (item.mapping && typeof item.mapping === 'object') {
        const msgs = [];
        for (const node of Object.values(item.mapping)) {
          const m = node?.message;
          const role = m?.author?.role;
          const parts = m?.content?.parts;
          if ((role === 'user' || role === 'assistant') && Array.isArray(parts)) {
            const txt = parts.filter((p) => typeof p === 'string').join('\n').trim();
            if (txt) {
              msgs.push({
                id: Store.uid('m'),
                role: role === 'user' ? 'user' : 'model',
                text: txt,
                modelLabel: role === 'assistant' ? 'Imported' : undefined,
                ts: Math.round((m.create_time || Date.now() / 1000) * 1000)
              });
            }
          }
        }
        if (msgs.length > 0) {
          imported.push({
            id: Store.uid('chat'),
            title: `📜 ${(item.title || msgs[0].text || 'Imported chat').slice(0, 42)}`,
            pinned: false,
            unread: false,
            updatedAt: Math.round((item.update_time || Date.now() / 1000) * 1000),
            messages: msgs
          });
        }
        continue;
      }

      if (typeof item.title === 'string' && (item.time || item.safeHtmlItem || item.header)) {
        const promptClean = item.title.replace(/^Prompted\s+/i, '').trim();
        if (!promptClean) continue;
        const ts = item.time ? (Date.parse(item.time) || Date.now()) : Date.now();
        let replyText = '';
        if (Array.isArray(item.safeHtmlItem)) {
          replyText = item.safeHtmlItem.map((x) => stripHtml(x?.html || '')).filter(Boolean).join('\n\n');
        } else if (Array.isArray(item.subtitles)) {
          replyText = item.subtitles.map((s) => s?.name || '').filter(Boolean).join('\n');
        }
        imported.push({
          id: Store.uid('chat'),
          title: `📜 ${promptClean.slice(0, 40)}`,
          pinned: false,
          unread: false,
          updatedAt: ts,
          messages: [
            { id: Store.uid('m'), role: 'user', text: promptClean, ts },
            { id: Store.uid('m'), role: 'model', text: replyText || '(Response not included in Takeout JSON)', modelLabel: 'Gemini Takeout', ts: ts + 1000 }
          ]
        });
      }
    }
    return imported;
  },

  handleJsonImportFile(file, inputEl) {
    if (!file) return;
    const lowerName = (file.name || '').toLowerCase();
    const reader = new FileReader();
    reader.onload = () => {
      const rawStr = String(reader.result || '');
      try {
        // Branch 1: HTML file (Google Takeout MyActivity.html)
        if (lowerName.endsWith('.html') || lowerName.endsWith('.htm') || /^\s*<!doctype\s+html|<html[\s>]/i.test(rawStr)) {
          const importedChats = this._parseGoogleTakeoutHtml(rawStr);
          if (importedChats.length === 0) {
            App.toast('या HTML फाईलमध्ये Gemini चॅट नोंदी सापडल्या नाहीत.');
            return;
          }
          Store.state.chats = [...importedChats.slice(0, 200), ...Store.state.chats];
          Store.save();
          ChatUI.renderSidebarChats();
          App.toast(`✓ Google Takeout HTML मधून ${Math.min(importedChats.length, 200)} जुनी संभाषणे इम्पोर्ट झाली!`, 4200);
          return;
        }

        // Branch 2: JSON file (Cherry Encrypted Backup, Cherry Full Backup, ChatGPT, or Google Takeout)
        const parsed = JSON.parse(rawStr);
        if (parsed && parsed.cherryEncryptedBackup === true && typeof ProTools !== 'undefined' && ProTools.promptDecryptAndRestore) {
          ProTools.promptDecryptAndRestore(parsed);
          return;
        }
        if (this._jsonImportMode === 'full' && parsed.settings && Array.isArray(parsed.chats)) {
          const def = createDefaultState();
          const preservedSecrets = typeof SecureVault !== 'undefined' ? SecureVault.extractSecrets(Store.state) : null;
          const keepPin = Store.state.settings?.pinLock ? { ...Store.state.settings.pinLock } : def.settings.pinLock;
          Store.state = {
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
              notebook: { ...def.settings.notebook, ...(parsed.settings?.notebook || {}) },
              pinLock: keepPin,
              cloudSync: { ...def.settings.cloudSync, ...(parsed.settings?.cloudSync || {}), includeKeys: false },
              connectors: {
                enabled: { ...def.settings.connectors.enabled, ...(parsed.settings?.connectors?.enabled || {}) },
                keys: { ...def.settings.connectors.keys, ...(parsed.settings?.connectors?.keys || {}) }
              }
            },
            usage: { ...def.usage, ...(parsed.usage || {}) }
          };
          if (preservedSecrets && typeof SecureVault !== 'undefined') {
            SecureVault.applySecretsToState(Store.state, preservedSecrets, true);
          }
          Store.save();
          App.applyTheme();
          App.renderProfileBadge();
          ChatUI.renderSidebarChats();
          KnowledgeUI.renderSidebarNotebooks();
          App.toast('Full workspace restored!');
          this.render('activity');
        } else {
          const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.chats) ? parsed.chats : []);
          const importedChats = this._parseGoogleTakeoutJson(arr);
          if (importedChats.length === 0) {
            App.toast('या JSON फाईलमध्ये समर्थित चॅट हिस्ट्री सापडली नाही.');
            return;
          }
          Store.state.chats = [...importedChats.slice(0, 200), ...Store.state.chats];
          Store.save();
          ChatUI.renderSidebarChats();
          App.toast(`✓ ${Math.min(importedChats.length, 200)} जुनी संभाषणे साईडबारमध्ये इम्पोर्ट झाली!`, 4000);
        }
      } catch (err) {
        App.toast(`Import error: ${err.message || 'Invalid JSON/HTML file'}`);
      }
    };
    reader.readAsText(file);
    if (inputEl) inputEl.value = '';
  },

  clearAllChats() {
    if (!confirm('Delete all chats permanently?')) return;
    Store.state.chats = [];
    Store.state.activeChatId = null;
    Store.save();
    ChatUI.renderSidebarChats();
    this.render('activity');
    App.toast('All chats cleared');
  },

  async clearMediaCache() {
    if (!confirm('Clear all saved images from Library Media gallery?')) return;
    await MediaDB.clear('media');
    this.render('activity');
    App.toast('Media cache cleared');
  },

  /* ---------- 10. ABOUT & API GUIDE + v83 6-STEP SYSTEM DIAGNOSTICS ---------- */
  _buildV83DiagnosticsRows() {
    const keys = typeof GeminiAPI !== 'undefined' && GeminiAPI.getOrderedKeys ? GeminiAPI.getOrderedKeys() : [];
    const hasScheduler = Boolean(window.AndroidScheduler && typeof window.AndroidScheduler.syncSchedules === 'function');
    const hasPhoneBridge = Boolean(window.AndroidPhone && typeof window.AndroidPhone.setAlarm === 'function');
    const hasVault = Boolean(window.AndroidSecureVault && typeof window.AndroidSecureVault.isAvailable === 'function' && window.AndroidSecureVault.isAvailable());
    const hasCapHttp = Boolean(window.Capacitor?.Plugins?.CapacitorHttp?.request);
    const hasWsBridge = Boolean(typeof ConnectorsStore !== 'undefined' && ConnectorsStore.getKey('workspaceScriptUrl'));
    const ytOn = Boolean(typeof ConnectorsStore !== 'undefined' && ConnectorsStore.isEnabled('youtube'));
    const hasNotionTok = Boolean(typeof ConnectorsStore !== 'undefined' && ConnectorsStore.getKey('notionToken'));
    const hasCamApi = Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');

    const rows = [
      {
        step: 'टप्पा १ (v78)',
        title: 'Gemini API + Video / Music Engines',
        ok: keys.length > 0,
        badge: keys.length > 0 ? `${keys.length} Key(s) ✓` : 'Key Add करा'
      },
      {
        step: 'टप्पा २ (v79)',
        title: 'Android Background Scheduler (WorkManager / Alarm)',
        ok: hasScheduler,
        badge: hasScheduler ? 'Native APK ✓' : 'Web Mode'
      },
      {
        step: 'टप्पा ३ (v80)',
        title: 'Native Phonebook & AlarmClock Bridge',
        ok: hasPhoneBridge,
        badge: hasPhoneBridge ? 'Ready ✓' : 'Web Fallback'
      },
      {
        step: 'टप्पा ४ (v81)',
        title: 'Google Workspace Apps Script Bridge',
        ok: hasWsBridge,
        badge: hasWsBridge ? 'Connected ✓' : 'Setup बाकी'
      },
      {
        step: 'टप्पा ५ (v82)',
        title: 'Zero-Key @YouTube + Direct @Notion (CapacitorHttp)',
        ok: ytOn && (hasCapHttp || hasNotionTok),
        badge: hasCapHttp ? (hasNotionTok ? 'YT + Notion ✓' : 'YT Free + CapHTTP ✓') : (ytOn ? 'YT Free ✓' : 'OFF')
      },
      {
        step: 'टप्पा ६ (v83)',
        title: 'Hybrid Camera Zoom (1x–5x) + Keystore Vault',
        ok: hasCamApi,
        badge: hasVault ? 'Zoom + Vault ✓' : (hasCamApi ? 'Zoom Ready ✓' : 'No Camera')
      }
    ];
    return rows.map((r) => `
      <div class="v83-diag-row">
        <div>
          <div class="v83-diag-step">${r.step}</div>
          <div class="v83-diag-title">${r.title}</div>
        </div>
        <span class="v83-diag-badge ${r.ok ? 'ok' : 'warn'}">${r.badge}</span>
      </div>
    `).join('');
  },

  refreshV83Diagnostics() {
    const box = document.getElementById('v83-diag-list');
    if (box) box.innerHTML = this._buildV83DiagnosticsRows();
    if (typeof App !== 'undefined' && App.toast) App.toast('✓ System Diagnostics (v83) अद्ययावत झाली!');
  },

  _renderAbout() {
    return `
      ${this._topBar('About & API Guide')}
      <div class="page-scroll">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
            <div style="font-size:17px;font-weight:600">Lavanya AI Personal Workspace</div>
            <span class="v83-diag-badge ok">v83 Final</span>
          </div>
          <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6">
            Modular AMOLED Black web app built for personal mobile use. Zero tracking, zero third-party backend servers — your API keys, chats, and personal memory stay strictly on your own device.
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px">
            <div>
              <div style="font-size:15px;font-weight:600">System Diagnostics (६-टप्पे तपासणी)</div>
              <div style="font-size:12px;color:var(--text-secondary)">सर्व ६ टप्प्यांची थेट स्थिती तपासा</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.refreshV83Diagnostics()">Refresh</button>
          </div>
          <div id="v83-diag-list" class="v83-diag-list">
            ${this._buildV83DiagnosticsRows()}
          </div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:8px">How to get a free Gemini API Key</div>
          <ol style="margin:0;padding-left:18px;font-size:13.5px;color:var(--text-secondary);line-height:1.7">
            <li>Open <strong>aistudio.google.com</strong> in Chrome and sign in with Google.</li>
            <li>Tap <strong>Get API key</strong> &rarr; <strong>Create API key</strong>.</li>
            <li>Copy the key and paste it in <strong>Settings &rarr; Manage account</strong>.</li>
            <li>Optional: Add a second key from another Google account in the Backup slot for automatic rate-limit switching.</li>
          </ol>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px">
            <div>
              <div style="font-size:15px;font-weight:600">Install as Full-Screen App (PWA)</div>
              <div style="font-size:12px;color:var(--text-secondary)">${App._pwaInstalled ? '✓ App Installed (Standalone Mode)' : (App._deferredInstallPrompt ? 'Ready to install with one tap' : 'Install via Chrome menu -> Install app')}</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="App.promptInstallPWA()">${App._pwaInstalled ? 'Installed ✓' : 'Install App'}</button>
          </div>
          <ol style="margin:0;padding-left:18px;font-size:13.5px;color:var(--text-secondary);line-height:1.7">
            <li>Host this folder on <strong>Netlify Drop</strong> (app.netlify.com/drop) or <strong>GitHub Pages</strong>.</li>
            <li>Open your HTTPS URL in Android Chrome.</li>
            <li>Tap the Chrome menu (<code>&#8942;</code>) &rarr; <strong>Add to Home screen / Install app</strong>.</li>
            <li>Launch from your Home screen for pure full-screen AMOLED mode with working Live Camera and Android File/Drive picker.</li>
          </ol>
        </div>
      </div>
    `;
  },

  _downloadJson(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }
};
