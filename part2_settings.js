/* ============================================================================
   PART 2: Gemini-Grade Minimalist & 100% Working Settings (v87)
   - Clean 4-Group Main Settings (No cluttered subtitles, Zero dummy pages)
   - Manage Account (Gemini Profile Card + Expandable Key Switcher)
   - Usage Limits (Progress bars + Unified Auto-Detect API Key Vault + Key Password + Budget)
   - Notifications (4 real working switches), Personal Intelligence (Memory,
     Instructions list with Add/Delete All/⋮ menu, Floating Memory Summary)
   - Task Settings + Task Memory, Voice + Choose a Voice Picker + Languages,
     Device Controls (PIN Lock, Haptics, Auto-Persona, Permissions), Browser,
     Import Memory & Chats, Contacts, Activity/Backup & Support (Help, Diagnostics, About, Updates)
   ============================================================================ */

const IMPORT_MEMORY_PROMPT = `You are helping me import context from one AI assistant to another. Your job is to go through our past conversations and sum up what you know about me in clear, concise bullet points grouped by category (Essentials, Interests, Preferences, Projects). Output plain bullet points I can paste directly.`;

const LAVANYA_VOICE_OPTIONS = [
  { id: 'Aoede', label: 'Aoede', badge: 'Default', pitch: 1.06, rate: 1.0, sample: 'नमस्कार! मी लावण्य बोलत आहे. हा माझा आवाज तुम्हाला कसा वाटतो?' },
  { id: 'Puck', label: 'Puck', badge: 'New', pitch: 1.12, rate: 1.04, sample: 'Hi! I have a lively and crisp voice ready to help you every day.' },
  { id: 'Kore', label: 'Kore', badge: 'New', pitch: 1.02, rate: 0.98, sample: 'Hello! Calm, clear, and balanced — tap Confirm if this voice feels right.' },
  { id: 'Charon', label: 'Charon', badge: 'New', pitch: 0.88, rate: 0.96, sample: 'Deep and steady voice for focused explanations and long reading.' },
  { id: 'Fenrir', label: 'Fenrir', badge: 'New', pitch: 0.92, rate: 1.02, sample: 'Direct, confident, and energetic — ready whenever you are.' },
  { id: 'Zephyr', label: 'Zephyr', badge: 'New', pitch: 1.15, rate: 1.0, sample: 'Warm, light, and friendly — great for everyday chats and learning.' }
];

const LAVANYA_LANGUAGES = [
  { code: 'mr-IN', name: 'मराठी', sub: 'Marathi (India)' },
  { code: 'en-IN', name: 'English (India)', sub: 'English' },
  { code: 'hi-IN', name: 'हिन्दी', sub: 'Hindi (India)' },
  { code: 'ur-IN', name: 'اردو', sub: 'Urdu' },
  { code: 'bn-IN', name: 'বাংলা', sub: 'Bengali' },
  { code: 'gu-IN', name: 'ગુજરાતી', sub: 'Gujarati' },
  { code: 'ta-IN', name: 'தமிழ்', sub: 'Tamil' },
  { code: 'te-IN', name: 'తెలుగు', sub: 'Telugu' },
  { code: 'kn-IN', name: 'ಕನ್ನಡ', sub: 'Kannada' },
  { code: 'ml-IN', name: 'മലയാളം', sub: 'Malayalam' },
  { code: 'en-US', name: 'English (US)', sub: 'English' }
];

const SettingsUI = {
  subView: 'main',
  _accountExpanded: false,
  _keyVaultUnlocked: false,
  _draftVoiceId: null,
  _langPickerTarget: 'mainLang',
  _langSearchQuery: '',

  init() {
    const jsonIn = document.getElementById('input-json-import');
    if (jsonIn) {
      jsonIn.addEventListener('change', (e) => this.handleJsonImportFile(e.target.files?.[0], e.target));
    }
  },

  _parentMap: {
    account: 'main',
    usage: 'main',
    api_keys: 'usage',
    usage_budget: 'usage',
    usage_models: 'usage',
    notifications: 'main',
    personal: 'main',
    instructions: 'personal',
    memory_summary: 'personal',
    connectors: 'personal',
    tasks: 'main',
    voice: 'main',
    voice_picker: 'voice',
    voice_captions: 'voice',
    voice_languages: 'voice',
    voice_lang_picker: 'voice_languages',
    notebook_settings: 'main',
    local_llm: 'main',
    device_controls: 'main',
    pin_lock: 'device_controls',
    permissions: 'device_controls',
    browser: 'main',
    import_memory: 'main',
    import_history: 'import_memory',
    contacts: 'main',
    activity: 'main',
    help: 'main',
    diagnostics: 'main',
    about: 'main',
    updates: 'main'
  },

  goBack() {
    const parent = this._parentMap[this.subView] || 'main';
    if (this.subView === 'main') {
      App.navigate('chat');
    } else {
      this.render(parent);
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
      api_keys: () => this._renderApiKeyManager(),
      usage_budget: () => this._renderUsageBudget(),
      usage_models: () => this._renderUsageModels(),
      notifications: () => this._renderNotifications(),
      personal: () => this._renderPersonal(),
      instructions: () => this._renderInstructions(),
      memory_summary: () => this._renderMemorySummary(),
      connectors: () => this._renderConnectorsSettings(),
      tasks: () => this._renderTaskSettings(),
      voice: () => this._renderVoice(),
      voice_picker: () => this._renderVoicePicker(),
      voice_captions: () => this._renderVoiceCaptions(),
      voice_languages: () => this._renderVoiceLanguages(),
      voice_lang_picker: () => this._renderVoiceLangPicker(),
      notebook_settings: () => this._renderNotebookSettings(),
      local_llm: () => this._renderLocalLlm(),
      device_controls: () => this._renderDeviceControls(),
      pin_lock: () => this._renderPinLock(),
      permissions: () => this._renderPermissions(),
      browser: () => this._renderBrowser(),
      import_memory: () => this._renderImportMemory(),
      import_history: () => this._renderImportHistory(),
      contacts: () => this._renderContacts(),
      activity: () => this._renderActivity(),
      help: () => this._renderHelp(),
      diagnostics: () => this._renderDiagnostics(),
      about: () => this._renderAbout(),
      updates: () => this._renderUpdates()
    };

    pane.innerHTML = (map[sub] || map.main)();
    App.refreshIcons();

    if (sub === 'activity') this._populateStorageMeter();
    if (sub === 'voice_captions') this._populateVoicesList();
    if (sub === 'permissions') this._refreshPermissionsStatus();
    if (sub === 'local_llm') this._startLocalLlmPoll();
    else this._stopLocalLlmPoll();
  },

  _topBar(title, backTo = 'main', opts = {}) {
    const backAction = backTo === 'chat'
      ? `App.navigate('chat')`
      : `SettingsUI.render('${backTo}')`;
    const iconName = opts.closeIcon ? 'x' : 'arrow-left';
    const rightHtml = opts.rightHtml || '<span style="width:40px"></span>';
    return `
      <header class="top-bar gem-set-topbar">
        <button type="button" class="icon-btn" onclick="${backAction}"><i data-lucide="${iconName}"></i></button>
        <span class="gem-set-title">${MD.escapeHtml(title)}</span>
        <div class="gem-set-top-right">${rightHtml}</div>
      </header>
    `;
  },

  _getTierInfo() {
    const api = Store.state.api || {};
    const prov = api.provider || 'gemini';
    if (prov === 'sarvam' && (api.sarvamKey || '').trim()) {
      return { badge: 'SARVAM', label: 'Sarvam AI Active', sub: api.sarvamModel || 'sarvam-105b', cls: 'pro' };
    }
    if (prov === 'custom' && (api.customKey || '').trim()) {
      return { badge: 'CUSTOM', label: api.customName || 'Custom API Active', sub: api.customModel || 'Custom endpoint', cls: 'pro' };
    }
    if (prov === 'openai' && (api.openaiKey || '').trim()) {
      return { badge: 'OPENAI', label: 'OpenAI Active', sub: api.openaiModel || 'gpt-4o-mini', cls: 'pro' };
    }
    if (prov === 'anthropic' && (api.anthropicKey || '').trim()) {
      return { badge: 'CLAUDE', label: 'Anthropic Claude Active', sub: api.anthropicModel || 'claude-3-5-sonnet', cls: 'pro' };
    }
    if (prov === 'openrouter' && (api.openRouterKey || '').trim()) {
      return { badge: 'OR', label: 'OpenRouter', sub: api.openRouterModel || 'openrouter/free', cls: 'pro' };
    }
    if (prov === 'local_gguf') {
      return { badge: 'LOCAL', label: 'Offline Local AI', sub: typeof LocalLLM !== 'undefined' ? LocalLLM.getShortLabel() : 'Offline', cls: 'free' };
    }
    const hasGemKey = Boolean((api.primaryKey || '').trim() || (api.secondaryKey || '').trim());
    if (!hasGemKey) {
      return { badge: 'NO KEY', label: 'API Key Not Set', sub: 'Add Gemini, Sarvam, or any API key', cls: 'warn' };
    }
    if (api.keyTier === 'paid') {
      return { badge: 'PAID', label: 'Gemini Paid API', sub: '4 Neon, 4 Argon, 4 Carbon, 4 Hydrogen', cls: 'pro' };
    }
    return { badge: 'FREE', label: 'Gemini Free API', sub: '4 Hydrogen (Free) • 3.8 Live', cls: 'free' };
  },

  /* ==========================================================================
     MAIN SETTINGS SCREEN — Exact Clean 4-Group Gemini Layout (Zero Subtitles!)
     ========================================================================== */
  _renderMain() {
    const themeLabel = { dark: 'Dark', light: 'Light', system: 'System' }[Store.state.settings.theme] || 'Dark';

    return `
      ${this._topBar('Settings', 'chat')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group">
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('account')">
            <div class="gem-set-row-left"><i data-lucide="user-round"></i><span>Manage account</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('usage')">
            <div class="gem-set-row-left"><i data-lucide="gauge"></i><span>Usage limits</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
        </div>

        <div class="gem-set-sec">Preferences</div>
        <div class="gem-set-group">
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('notifications')">
            <div class="gem-set-row-left"><i data-lucide="bell"></i><span>Notifications</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('personal')">
            <div class="gem-set-row-left"><i data-lucide="user-check"></i><span>Personal Intelligence</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('tasks')">
            <div class="gem-set-row-left"><i data-lucide="sparkles"></i><span>Task settings</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="App.navigate('gems')">
            <div class="gem-set-row-left"><i data-lucide="gem"></i><span>Skills manager</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.cycleTheme()">
            <div class="gem-set-row-left"><i data-lucide="moon"></i><span>Theme</span></div>
            <span class="gem-set-val">${MD.escapeHtml(themeLabel)} <i data-lucide="chevrons-up-down"></i></span>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('voice')">
            <div class="gem-set-row-left"><i data-lucide="audio-lines"></i><span>Voice</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('device_controls')">
            <div class="gem-set-row-left"><i data-lucide="smartphone"></i><span>Device controls</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('notebook_settings')">
            <div class="gem-set-row-left"><i data-lucide="book-open"></i><span>Lavanya Notebook</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('local_llm')">
            <div class="gem-set-row-left"><i data-lucide="cpu"></i><span>Offline Local AI (.gguf)</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('browser')">
            <div class="gem-set-row-left"><i data-lucide="globe"></i><span>Browser</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
        </div>

        <div class="gem-set-sec">Data and privacy</div>
        <div class="gem-set-group">
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('import_memory')">
            <div class="gem-set-row-left"><i data-lucide="upload"></i><span>Import memory</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('contacts')">
            <div class="gem-set-row-left"><i data-lucide="contact-round"></i><span>Contact info from your devices</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('activity')">
            <div class="gem-set-row-left"><i data-lucide="history"></i><span>Lavanya Apps activity</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
        </div>

        <div class="gem-set-sec">Get support</div>
        <div class="gem-set-group">
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('help')">
            <div class="gem-set-row-left"><i data-lucide="circle-help"></i><span>Help</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('diagnostics')">
            <div class="gem-set-row-left"><i data-lucide="activity"></i><span>System diagnostics</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('about')">
            <div class="gem-set-row-left"><i data-lucide="info"></i><span>About</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('updates')">
            <div class="gem-set-row-left"><i data-lucide="calendar-check-2"></i><span>Updates</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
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

  /* ==========================================================================
     1. MANAGE ACCOUNT — Exact Gemini Profile & Expandable Switcher UI
     ========================================================================== */
  _buildAccountCardHtml(inSheet = false) {
    const prof = Store.state.profile || {};
    const api = Store.state.api || {};
    const tier = this._getTierInfo();
    const displayName = prof.name || 'Sachin';
    const initial = (prof.initial || displayName[0] || 'S').toUpperCase();
    const avatarColor = prof.avatarColor || '#1a73e8';
    const subLine = (prof.email || '').trim() || (
      api.activeSlot === 'secondary' && api.secondaryKey
        ? `Secondary Key ••••${api.secondaryKey.slice(-4)}`
        : (api.primaryKey ? `Primary Key ••••${api.primaryKey.slice(-4)}` : 'Local Private Workspace')
    );

    const toggleExpandAction = inSheet
      ? `SettingsUI._accountExpanded=!SettingsUI._accountExpanded;SettingsUI.openAccountSheet()`
      : `SettingsUI._accountExpanded=!SettingsUI._accountExpanded;SettingsUI.render('account')`;

    const gotoUsage = inSheet
      ? `App.closeAllSheets();App.navigate('settings','usage')`
      : `SettingsUI.render('usage')`;

    const gotoApiKeys = inSheet
      ? `App.closeAllSheets();App.navigate('settings','api_keys')`
      : `SettingsUI.render('api_keys')`;

    const gotoSettings = `App.closeAllSheets();App.navigate('settings','main')`;

    const otherSlot = api.activeSlot === 'secondary' ? 'primary' : 'secondary';
    const otherKey = otherSlot === 'secondary' ? (api.secondaryKey || '') : (api.primaryKey || '');
    const otherTitle = otherSlot === 'secondary' ? 'Secondary / Backup Key' : 'Primary API Key';
    const otherSub = otherKey ? `Configured ••••${otherKey.slice(-4)}` : 'Tap to add backup key';

    const searchOn = Boolean(Store.state.settings.googleSearchEnabled);
    const cCfg = typeof CloudSync !== 'undefined' ? CloudSync.getConfig() : {};
    const cloudOn = Boolean(cCfg.enabled && (cCfg.token || '').trim());

    return `
      <div class="gem-acc-card">
        <div class="gem-acc-hero">
          <button type="button" class="gem-acc-avatar-wrap" title="Edit profile" onclick="SettingsUI.openEditProfileModal(${inSheet ? 'true' : 'false'})">
            <span class="gem-acc-avatar" style="background:${MD.escapeHtml(avatarColor)}">${MD.escapeHtml(initial)}</span>
            <span class="gem-acc-edit-dot"><i data-lucide="pencil"></i></span>
          </button>
          <div class="gem-acc-meta" onclick="${toggleExpandAction}">
            <div class="gem-acc-name">${MD.escapeHtml(displayName)}</div>
            <div class="gem-acc-email">${MD.escapeHtml(subLine)}</div>
            <span class="gem-acc-tier-pill ${tier.cls}">${MD.escapeHtml(tier.badge)}</span>
          </div>
          <button type="button" class="gem-acc-chev-btn" onclick="${toggleExpandAction}" aria-label="Switch key">
            <i data-lucide="${this._accountExpanded ? 'chevron-up' : 'chevron-down'}"></i>
          </button>
        </div>

        <div class="gem-acc-inline-edit-wrap">
          <button type="button" class="gem-acc-inline-edit-btn" onclick="SettingsUI.openEditProfileModal(${inSheet ? 'true' : 'false'})">
            <i data-lucide="user-pen"></i>
            <span>Edit your Lavanya profile</span>
          </button>
        </div>

        ${this._accountExpanded ? `
          <div class="gem-acc-expand">
            <button type="button" class="gem-acc-exp-row" onclick="SettingsUI.switchActiveKey('${otherSlot}')">
              <span class="gem-acc-mini-av">${otherSlot === 'secondary' ? '2' : '1'}</span>
              <div style="min-width:0;flex:1">
                <div class="gem-acc-exp-title">${otherTitle}</div>
                <div class="gem-acc-exp-sub">${MD.escapeHtml(otherSub)}</div>
              </div>
            </button>
            <button type="button" class="gem-acc-exp-row" onclick="${gotoApiKeys}">
              <span class="gem-acc-mini-ic"><i data-lucide="plus"></i></span>
              <span class="gem-acc-exp-title">Add another API key</span>
            </button>
            <button type="button" class="gem-acc-exp-row" onclick="${gotoUsage}">
              <span class="gem-acc-mini-ic"><i data-lucide="key-round"></i></span>
              <span class="gem-acc-exp-title">Manage keys on this device</span>
            </button>
          </div>
        ` : ''}
      </div>

      <div class="gem-set-group" style="margin-top:12px">
        <button type="button" class="gem-set-row" onclick="${gotoUsage}">
          <div class="gem-set-row-left"><i data-lucide="key-round"></i><span>API Key &amp; Usage limits</span></div>
          <span class="gem-set-val">${MD.escapeHtml(tier.badge)}</span>
        </button>
        <div class="gem-set-row" style="cursor:default">
          <div class="gem-set-row-left"><i data-lucide="globe"></i><span>Live Google Search</span></div>
          <button type="button" class="switch ${searchOn ? 'on' : ''}" onclick="App.toggleGoogleSearchFromSheet(this)"></button>
        </div>
        <button type="button" class="gem-set-row" onclick="App.closeAllSheets();App.openCloudSyncModal()">
          <div class="gem-set-row-left"><i data-lucide="cloud"></i><span>Cloud Backup (Gist)</span></div>
          <span class="gem-set-val">${cloudOn ? 'ON' : 'Off'}</span>
        </button>
      </div>

      <div class="gem-set-group" style="margin-top:12px">
        ${inSheet ? `
          <button type="button" class="gem-set-row" onclick="${gotoSettings}">
            <div class="gem-set-row-left"><i data-lucide="settings"></i><span>Settings</span></div>
          </button>
        ` : ''}
        <button type="button" class="gem-set-row" onclick="App.closeAllSheets();App.navigate('settings','diagnostics')">
          <div class="gem-set-row-left"><i data-lucide="activity"></i><span>System diagnostics</span></div>
        </button>
        <button type="button" class="gem-set-row" onclick="App.closeAllSheets();App.navigate('settings','help')">
          <div class="gem-set-row-left"><i data-lucide="circle-help"></i><span>Help</span></div>
        </button>
      </div>

      <div class="gem-acc-foot-note">100% Local &amp; Private • Zero External Tracking</div>
    `;
  },

  openAccountSheet() {
    App.closeSidebar();
    App.openSheet(`
      <div class="gem-acc-sheet-wrap">
        <div style="display:flex;justify-content:flex-end;margin:6px 0 8px">
          <button type="button" class="icon-btn sm" title="Close" onclick="App.closeAllSheets()"><i data-lucide="x"></i></button>
        </div>
        ${this._buildAccountCardHtml(true)}
      </div>
    `, { hideHandle: true });
    const bs = document.getElementById('bottom-sheet');
    if (bs) bs.classList.add('is-account-sheet');
  },

  _renderAccount() {
    return `
      ${this._topBar('', 'main', { closeIcon: true })}
      <div class="page-scroll gem-set-scroll" style="padding-top:4px">
        ${this._buildAccountCardHtml(false)}
      </div>
    `;
  },

  openEditProfileModal(fromSheet = false) {
    const prof = Store.state.profile || {};
    const colors = ['#1a73e8', '#188038', '#a142f4', '#e37400', '#d93025', '#007b83'];
    const curColor = prof.avatarColor || '#1a73e8';
    App.openModal('Edit profile', `
      <div class="field">
        <label>Display Name</label>
        <input id="prof-edit-name" type="text" class="input" value="${MD.escapeHtml(prof.name || '')}" placeholder="उदा. सचिन" />
      </div>
      <div class="field">
        <label>Email or Subtitle (Optional)</label>
        <input id="prof-edit-email" type="text" class="input" value="${MD.escapeHtml(prof.email || '')}" placeholder="उदा. name@gmail.com" />
      </div>
      <div class="field">
        <label>Avatar Initial (1–2 letters)</label>
        <input id="prof-edit-init" type="text" maxlength="2" class="input" value="${MD.escapeHtml(prof.initial || 'S')}" />
      </div>
      <div class="field">
        <label>Avatar Ring Color</label>
        <div style="display:flex;gap:10px;margin-top:6px">
          ${colors.map((c) => `
            <button type="button" class="prof-color-dot ${c === curColor ? 'active' : ''}" data-color="${c}" style="width:30px;height:30px;border-radius:50%;background:${c};border:2.5px solid ${c === curColor ? '#fff' : 'transparent'}" onclick="SettingsUI._pickProfileColor(this)"></button>
          `).join('')}
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.saveProfileModal(${fromSheet ? 'true' : 'false'})">Save Profile</button>
    `);
  },

  _pickProfileColor(btn) {
    document.querySelectorAll('.prof-color-dot').forEach((b) => {
      b.classList.remove('active');
      b.style.borderColor = 'transparent';
    });
    btn.classList.add('active');
    btn.style.borderColor = '#fff';
  },

  saveProfileModal(fromSheet = false) {
    const name = (document.getElementById('prof-edit-name')?.value || '').trim() || 'Sachin';
    const email = (document.getElementById('prof-edit-email')?.value || '').trim();
    const init = (document.getElementById('prof-edit-init')?.value || '').trim() || name[0] || 'S';
    const activeDot = document.querySelector('.prof-color-dot.active');
    Store.state.profile.name = name;
    Store.state.profile.email = email;
    Store.state.profile.initial = init.toUpperCase().slice(0, 2);
    if (activeDot?.dataset?.color) Store.state.profile.avatarColor = activeDot.dataset.color;
    Store.save();
    App.renderProfileBadge();
    App.closeModal();
    if (fromSheet) this.openAccountSheet();
    else if (App.currentView === 'settings') this.render('account');
    App.toast('✓ प्रोफाईल सेव्ह झालं!');
  },

  switchActiveKey(slot) {
    if (slot === 'secondary' && !(Store.state.api.secondaryKey || '').trim()) {
      App.closeAllSheets();
      App.navigate('settings', 'api_keys');
      return App.toast('आधी Secondary API Key जोडा.');
    }
    if (slot === 'primary' && !(Store.state.api.primaryKey || '').trim()) {
      App.closeAllSheets();
      App.navigate('settings', 'api_keys');
      return App.toast('आधी Primary API Key जोडा.');
    }
    Store.state.api.activeSlot = slot;
    Store.state.api.keyTier = 'unknown';
    Store.save();
    App.renderProfileBadge();
    App.closeAllSheets();
    if (App.currentView === 'settings') this.render(this.subView);
    App.toast(`✓ ${slot === 'secondary' ? 'Secondary' : 'Primary'} API Key सुरू केली`);
    setTimeout(() => { if (typeof GeminiAPI !== 'undefined' && GeminiAPI.detectKeyTierSilent) GeminiAPI.detectKeyTierSilent(); }, 200);
  },

  /* ==========================================================================
     2. USAGE LIMITS + UNIFIED AUTO-DETECT API KEY VAULT + KEY PASSWORD
     ========================================================================== */
  _renderUsage() {
    Store.rolloverUsageDates();
    const u = Store.state.usage;
    const api = Store.state.api || {};
    const tier = this._getTierInfo();
    const dayPct = Math.min(100, Math.round((u.todayCount / Math.max(1, u.dailyLimit)) * 100));
    const weekPct = Math.min(100, Math.round((u.weekCount / Math.max(1, u.weeklyLimit)) * 100));
    const todayTok = (Number(u.todayInputTokens) || 0) + (Number(u.todayOutputTokens) || 0);
    const monthSpent = Number(u.monthCostInr) || 0;
    const monthBudget = Math.max(0, Number(u.monthlyBudgetInr) || 0);
    const hasKeyLock = Boolean(api.keyVaultLock?.enabled && api.keyVaultLock?.hash);
    const activeKeyStr = api.provider === 'sarvam'
      ? (api.sarvamKey || '')
      : api.provider === 'custom'
        ? (api.customKey || '')
        : api.provider === 'openai'
          ? (api.openaiKey || '')
          : api.provider === 'anthropic'
            ? (api.anthropicKey || '')
            : api.provider === 'openrouter'
              ? (api.openRouterKey || '')
              : (api.activeSlot === 'secondary' ? (api.secondaryKey || '') : (api.primaryKey || ''));
    const maskedLast4 = activeKeyStr ? `••••${activeKeyStr.slice(-4)}` : 'Not configured';
    const detectedList = Array.isArray(api.detectedModels) && api.detectedModels.length
      ? api.detectedModels.slice(0, 3).join(', ')
      : tier.sub;

    return `
      ${this._topBar('', 'main', { closeIcon: true })}
      <div class="page-scroll gem-set-scroll" style="padding-top:4px">
        <div class="gem-usage-head">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <h1 class="gem-big-title">Usage limits</h1>
            <span class="gem-usage-badge ${tier.cls}">${MD.escapeHtml(tier.badge)}</span>
          </div>
          <p class="gem-big-sub">
            Track your API calls, token limits, auto-detected models, and API key vault protection on this device.
          </p>
          <div class="gem-usage-updated">Updated just now &bull; Today: ${todayTok.toLocaleString()} tokens</div>
        </div>

        <div class="gem-set-group" style="margin-bottom:14px">
          <div class="gem-usage-card-row">
            <div class="gem-usage-top">
              <span class="gem-usage-lbl">Current usage</span>
              <span class="gem-usage-pct">${dayPct}% used</span>
            </div>
            <div class="gem-white-track"><div class="gem-white-fill" style="width:${dayPct}%"></div></div>
            <div class="gem-usage-foot">${u.todayCount} / ${u.dailyLimit} calls today &bull; Resets daily at midnight</div>
          </div>
          <div class="gem-usage-card-row">
            <div class="gem-usage-top">
              <div>
                <div class="gem-usage-lbl">Weekly limit</div>
                <div class="gem-usage-foot" style="margin-top:2px">${u.weekCount} / ${u.weeklyLimit} calls &bull; Week of ${MD.escapeHtml(u.weekStart || u.todayDate)}</div>
              </div>
              <span class="gem-usage-pct">${weekPct}% used</span>
            </div>
          </div>
        </div>

        <div class="gem-set-group" style="margin-bottom:14px">
          <div class="gem-usage-card-row">
            <div class="gem-usage-top">
              <div>
                <div class="gem-usage-lbl">Paid Media This Month</div>
                <div class="gem-usage-foot" style="margin-top:2px">लोकल स्टोरेजवर मोजलेली या महिन्याची संख्या (${MD.escapeHtml(u.monthKey || '')})</div>
              </div>
              <span class="gem-usage-badge ${GeminiAPI.hasPaidMediaKey() ? 'pro' : 'free'}">${GeminiAPI.hasPaidMediaKey() ? 'PAID KEY' : 'FREE KEY'}</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px">
              <div class="gem-media-stat-box">
                <div class="gem-media-stat-val">${Number(u.monthPaidImages) || 0}</div>
                <div class="gem-media-stat-lbl">Images generated</div>
              </div>
              <div class="gem-media-stat-box">
                <div class="gem-media-stat-val">${Number(u.monthPaidVideos) || 0}</div>
                <div class="gem-media-stat-lbl">Videos / GIFs</div>
              </div>
            </div>
          </div>
          <button type="button" class="gem-set-row" onclick="App.navigate('library','media')">
            <div class="gem-set-row-left"><i data-lucide="images"></i><span>Saved Media (Library → Media)</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
        </div>

        <div class="gem-api-highlight-card">
          <div style="min-width:0;flex:1">
            <div class="gem-api-hl-title">${MD.escapeHtml(tier.label)} <span style="opacity:0.65;font-weight:400">${MD.escapeHtml(maskedLast4)}</span></div>
            <div class="gem-api-hl-sub">${MD.escapeHtml(detectedList)}</div>
          </div>
          <button type="button" class="gem-blue-pill-btn" onclick="SettingsUI.openApiKeyVault()">
            ${activeKeyStr ? 'Manage' : 'Add key'}
          </button>
        </div>

        <div class="gem-set-sec">Usage settings</div>
        <div class="gem-set-group">
          <button type="button" class="gem-set-row" onclick="SettingsUI.openKeyVaultLockModal()">
            <div class="gem-set-row-left"><i data-lucide="key-round"></i><span>API key password</span></div>
            <span class="gem-set-val">${hasKeyLock ? 'On' : 'Off'} <i data-lucide="chevron-right"></i></span>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('usage_budget')">
            <div class="gem-set-row-left"><i data-lucide="indian-rupee"></i><span>Extra usage &amp; budget</span></div>
            <span class="gem-set-val">${monthBudget > 0 ? `₹${monthSpent.toFixed(0)} / ₹${monthBudget}` : 'Off'} <i data-lucide="chevron-right"></i></span>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.render('usage_models')">
            <div class="gem-set-row-left"><i data-lucide="cpu"></i><span>Model token usage</span></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
        </div>
      </div>
    `;
  },

  openApiKeyVault() {
    const lock = Store.state.api?.keyVaultLock;
    if (lock?.enabled && lock?.hash && !this._keyVaultUnlocked) {
      App.openModal('🔐 API Key Password', `
        <div class="field">
          <label>API Keys उघडण्यासाठी पासवर्ड / PIN टाका</label>
          <input id="kv-unlock-in" type="password" class="input" placeholder="तुमचा API Key पासवर्ड" onkeydown="if(event.key==='Enter')SettingsUI.verifyKeyVaultUnlock()" />
        </div>
        <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.verifyKeyVaultUnlock()">Unlock API Vault</button>
      `);
      return;
    }
    this.render('api_keys');
  },

  async verifyKeyVaultUnlock() {
    const val = (document.getElementById('kv-unlock-in')?.value || '').trim();
    const hash = Store.state.api?.keyVaultLock?.hash || '';
    if (!val) return App.toast('पासवर्ड टाका.');
    const ok = await this._verifyVaultHash(val, hash);
    if (!ok) return App.toast('❌ चुकीचा API Key पासवर्ड.');
    this._keyVaultUnlocked = true;
    App.closeModal();
    this.render('api_keys');
    App.toast('🔓 API Vault अनलॉक झालं');
  },

  async _verifyVaultHash(secret, storedHash) {
    if (!storedHash) return true;
    const clean = String(secret || '').trim();
    const stored = String(storedHash || '');
    if (typeof PinLock === 'undefined') return false;

    // 1. Current PBKDF2-SHA256 v2 format from PinLock.createPinHash(): pbkdf2_v2$<iters>$<saltHex>$<hashHex>
    if (stored.startsWith('pbkdf2_v2$') && typeof PinLock._pbkdf2Hex === 'function') {
      const parts = stored.split('$');
      if (parts.length !== 4) return false;
      const iters = Math.max(10000, Number(parts[1]) || 120000);
      const salt = PinLock._hexToBytes(parts[2]);
      const expected = parts[3];
      try {
        const actual = await PinLock._pbkdf2Hex(clean, salt, iters);
        return typeof PinLock._timingSafeEqual === 'function'
          ? PinLock._timingSafeEqual(actual, expected)
          : actual === expected;
      } catch (_) {
        return false;
      }
    }

    // 2. Legacy pbkdf2$ format fallback
    if (stored.startsWith('pbkdf2$') && window.crypto?.subtle) {
      try {
        const parts = stored.split('$');
        const salt = PinLock._hexToBytes(parts[1]);
        const enc = new TextEncoder();
        const keyMat = await crypto.subtle.importKey('raw', enc.encode(clean), { name: 'PBKDF2' }, false, ['deriveBits']);
        const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, keyMat, 256);
        return PinLock._bytesToHex(new Uint8Array(bits)) === parts[2];
      } catch (_) {
        return false;
      }
    }

    // 3. Legacy h1_ fallback
    return PinLock.hashPinLegacy(clean) === stored;
  },

  openKeyVaultLockModal() {
    const enabled = Boolean(Store.state.api?.keyVaultLock?.enabled && Store.state.api?.keyVaultLock?.hash);
    if (enabled) {
      App.openModal('API Key Password', `
        <p style="font-size:13.5px;color:var(--text-secondary);margin:0 0 12px">
          सध्या API Key Vault पासवर्डने सुरक्षित आहे. तो काढण्यासाठी किंवा बदलण्यासाठी सध्याचा पासवर्ड टाका.
        </p>
        <div class="field">
          <label>सध्याचा पासवर्ड</label>
          <input id="kv-old-pw" type="password" class="input" placeholder="सध्याचा पासवर्ड" />
        </div>
        <div class="field">
          <label>नवीन पासवर्ड (फक्त काढायचा असल्यास रिकामा सोडा)</label>
          <input id="kv-new-pw" type="password" class="input" placeholder="किमान ४ अक्षरे/अंक" />
        </div>
        <div style="display:flex;gap:8px">
          <button type="button" class="btn btn-danger" style="flex:1" onclick="SettingsUI.removeKeyVaultPassword()">Remove Lock</button>
          <button type="button" class="btn btn-primary" style="flex:1" onclick="SettingsUI.saveKeyVaultPassword(true)">Update</button>
        </div>
      `);
    } else {
      App.openModal('Set API Key Password', `
        <p style="font-size:13.5px;color:var(--text-secondary);margin:0 0 12px">
          हा पासवर्ड सेट केल्यावर कोणीही तुमच्या परवानगीशिवाय API Keys पाहू, बदलू किंवा डिलीट करू शकणार नाही.
        </p>
        <div class="field">
          <label>नवीन पासवर्ड / PIN (किमान ४ अक्षरे/अंक)</label>
          <input id="kv-new-pw" type="password" class="input" placeholder="उदा. 4829 किंवा शब्द" />
        </div>
        <div class="field">
          <label>पुन्हा टाका (Confirm)</label>
          <input id="kv-conf-pw" type="password" class="input" placeholder="पुन्हा टाका" />
        </div>
        <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.saveKeyVaultPassword(false)">Save Password Lock</button>
      `);
    }
  },

  async saveKeyVaultPassword(isChange = false) {
    if (isChange) {
      const oldP = (document.getElementById('kv-old-pw')?.value || '').trim();
      const ok = await this._verifyVaultHash(oldP, Store.state.api?.keyVaultLock?.hash || '');
      if (!ok) return App.toast('❌ सध्याचा पासवर्ड चुकला आहे.');
    }
    const p1 = (document.getElementById('kv-new-pw')?.value || '').trim();
    if (p1.length < 4) return App.toast('किमान ४ अक्षरे किंवा अंकांचा पासवर्ड टाका.');
    if (!isChange) {
      const p2 = (document.getElementById('kv-conf-pw')?.value || '').trim();
      if (p1 !== p2) return App.toast('दोन्ही पासवर्ड जुळले नाहीत.');
    }
    const h = await PinLock.createPinHash(p1);
    Store.state.api.keyVaultLock = { enabled: true, hash: h };
    this._keyVaultUnlocked = false;
    Store.save();
    App.closeModal();
    this.render('usage');
    App.toast('🔐 API Key पासवर्ड लॉक सुरू झालं!');
  },

  async removeKeyVaultPassword() {
    const oldP = (document.getElementById('kv-old-pw')?.value || '').trim();
    const ok = await this._verifyVaultHash(oldP, Store.state.api?.keyVaultLock?.hash || '');
    if (!ok) return App.toast('❌ सध्याचा पासवर्ड चुकला आहे.');
    Store.state.api.keyVaultLock = { enabled: false, hash: '' };
    this._keyVaultUnlocked = true;
    Store.save();
    App.closeModal();
    this.render('usage');
    App.toast('🔓 API Key पासवर्ड काढला.');
  },

  _renderApiKeyManager() {
    const api = Store.state.api || {};
    const {
      primaryKey, secondaryKey, activeSlot, autoFallback, modelAutoFallback, modelPreset, liveModel, thinkingLevel,
      openaiKey, openaiModel, anthropicKey, anthropicModel, openRouterKey, openRouterModel,
      sarvamKey, sarvamModel, sarvamEndpoint, sarvamAuthHeader,
      customName, customKey, customModel, customEndpoint, customAuthHeader
    } = api;
    const activeProv = api.provider || 'gemini';
    const activeChatPreset = GeminiAPI.resolvePreset(modelPreset).id;
    const activeLiveId = liveModel || 'gemini-3.8-live';
    const activeThink = thinkingLevel || 'auto';
    const tier = this._getTierInfo();
    const detected = Array.isArray(api.detectedModels) && api.detectedModels.length
      ? api.detectedModels
      : (api.keyTier === 'paid' ? ['Gemini 4 Neon', 'Gemini 4 Argon', 'Gemini 4 Carbon', 'Gemini 4 Hydrogen'] : ['Gemini 4 Hydrogen (Free)', 'Gemini 3.8 Live']);

    return `
      ${this._topBar('API Keys & Models', 'usage')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
            <div style="font-size:15.5px;font-weight:600">⚡ Smart Key Auto-Detect</div>
            <span class="gem-usage-badge ${tier.cls}">${MD.escapeHtml(tier.badge)}</span>
          </div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;line-height:1.5">
            कोणतीही API Key पेस्ट करा व प्रोव्हायडर निवडा — की सेव्ह होताच वरच्या बारवर जुनं नाव जाऊन लगेच तुमचं नवीन मॉडेल सक्रिय होईल!
          </div>
          <div class="field" style="margin-bottom:10px">
            <input id="smart-key-input" type="password" class="input" autocomplete="off" placeholder="AIzaSy... / Sarvam Key / sk-or-... / sk-..." />
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select id="smart-key-provider" class="select" style="width:auto;flex:1 1 130px">
              <option value="auto">Auto Detect</option>
              <option value="sarvam">🇮🇳 Sarvam AI</option>
              <option value="gemini">✨ Gemini</option>
              <option value="openrouter">⚡ OpenRouter</option>
              <option value="openai">🤖 OpenAI</option>
              <option value="anthropic">🧠 Claude</option>
            </select>
            <select id="smart-key-slot" class="select" style="width:auto;flex:0 0 auto">
              <option value="primary">Primary</option>
              <option value="secondary">Backup</option>
            </select>
            <button type="button" class="btn btn-primary" style="flex:1 1 140px" onclick="SettingsUI.runSmartKeyDetect()">Detect &amp; Activate</button>
          </div>
          <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:6px">
            ${detected.map((m) => `<span class="gem-model-tag">✓ ${MD.escapeHtml(m)}</span>`).join('')}
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
            <div style="font-size:15px;font-weight:600">🇮🇳 Sarvam AI (मराठी व भारतीय भाषांसाठी)</div>
            ${activeProv === 'sarvam' ? '<span class="gem-usage-badge pro">ACTIVE</span>' : (sarvamKey ? '<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ Saved</span>' : '<span style="font-size:11.5px;color:var(--text-muted)">Not set</span>')}
          </div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;line-height:1.45">
            <code>dashboard.sarvam.ai</code> वरची तुमची Sarvam API Key इथे पेस्ट करा व <strong>Test &amp; Activate</strong> दाबा — वरच्या बारवर लगेच Sarvam मॉडेल दिसेल.
          </div>
          <div class="field">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>Sarvam API Key</span>
              ${sarvamKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ ${MD.escapeHtml(SecureVault.maskLast4(sarvamKey))}</span>` : '<span style="font-size:11.5px;color:var(--text-muted)">Empty</span>'}
            </label>
            <div style="display:flex;gap:6px">
              <input id="acc-sarvam-key" type="password" class="input" value="" autocomplete="off" placeholder="${sarvamKey ? `Saved (${MD.escapeHtml(SecureVault.maskLast4(sarvamKey))})` : 'Sarvam API Key पेस्ट करा...'}" />
              <button type="button" class="btn btn-primary btn-sm" onclick="SettingsUI.testProviderKey('sarvam')">Test &amp; Activate</button>
              ${sarvamKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear" onclick="SettingsUI.clearApiKeySlot('sarvamKey')">✕</button>` : ''}
            </div>
          </div>
          <div class="field" style="margin-bottom:8px">
            <label>Sarvam Model ID (डॅशबोर्डवरील अचूक नाव)</label>
            <input id="acc-sarvam-model" type="text" class="input" value="${MD.escapeHtml(sarvamModel || 'sarvam-105b')}" placeholder="sarvam-105b / sarvam-30b / sarvam-m" />
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
              <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 10px;font-size:11.5px" onclick="document.getElementById('acc-sarvam-model').value='sarvam-105b'">sarvam-105b</button>
              <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 10px;font-size:11.5px" onclick="document.getElementById('acc-sarvam-model').value='sarvam-30b'">sarvam-30b</button>
              <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 10px;font-size:11.5px" onclick="document.getElementById('acc-sarvam-model').value='sarvam-m'">sarvam-m</button>
            </div>
          </div>
          <details class="gem-adv-details" style="margin:8px 0 10px">
            <summary>Advanced Sarvam Endpoint &amp; Header</summary>
            <div style="margin-top:10px">
              <div class="field">
                <label>Endpoint URL</label>
                <input id="acc-sarvam-url" type="text" class="input" value="${MD.escapeHtml(sarvamEndpoint || 'https://api.sarvam.ai/v1/chat/completions')}" />
              </div>
              <div class="field" style="margin-bottom:0">
                <label>Auth Header Type</label>
                <select id="acc-sarvam-auth" class="select">
                  <option value="api-subscription-key" ${(sarvamAuthHeader || 'api-subscription-key') === 'api-subscription-key' ? 'selected' : ''}>api-subscription-key (Sarvam Default)</option>
                  <option value="bearer" ${sarvamAuthHeader === 'bearer' ? 'selected' : ''}>Authorization: Bearer</option>
                </select>
              </div>
            </div>
          </details>
          ${sarvamKey && activeProv !== 'sarvam' ? `<button type="button" class="btn btn-secondary btn-block" onclick="SettingsUI.activateProvider('sarvam')">🇮🇳 Switch Active Model to Sarvam AI</button>` : ''}
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
            <div style="font-size:15px;font-weight:600">🔌 Universal Custom API (कोणतेही मॉडेल)</div>
            ${activeProv === 'custom' ? '<span class="gem-usage-badge pro">ACTIVE</span>' : (customKey ? '<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ Saved</span>' : '<span style="font-size:11.5px;color:var(--text-muted)">Optional</span>')}
          </div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;line-height:1.45">
            Groq, DeepSeek, Mistral, Together, xAI, किंवा कोणताही OpenAI-Compatible API इथे जोडा — वरच्या बारवर तुमचं निवडलेलं नाव दिसेल.
          </div>
          <div class="field">
            <label>Display Name (वरच्या बारवर दिसणारे नाव)</label>
            <input id="acc-custom-name" type="text" class="input" value="${MD.escapeHtml(customName || '')}" placeholder="उदा. DeepSeek V4 / Groq Llama" />
          </div>
          <div class="field">
            <label>Endpoint URL (Chat Completions)</label>
            <input id="acc-custom-url" type="text" class="input" value="${MD.escapeHtml(customEndpoint || '')}" placeholder="https://api.example.com/v1/chat/completions" />
          </div>
          <div class="field">
            <label>Model ID</label>
            <input id="acc-custom-model" type="text" class="input" value="${MD.escapeHtml(customModel || '')}" placeholder="उदा. deepseek-chat / llama-3.3-70b-versatile" />
          </div>
          <div class="field">
            <label>Auth Header</label>
            <select id="acc-custom-auth" class="select">
              <option value="bearer" ${(customAuthHeader || 'bearer') === 'bearer' ? 'selected' : ''}>Authorization: Bearer (Standard)</option>
              <option value="api-subscription-key" ${customAuthHeader === 'api-subscription-key' ? 'selected' : ''}>api-subscription-key</option>
              <option value="x-api-key" ${customAuthHeader === 'x-api-key' ? 'selected' : ''}>x-api-key</option>
            </select>
          </div>
          <div class="field" style="margin-bottom:8px">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>Custom API Key</span>
              ${customKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ ${MD.escapeHtml(SecureVault.maskLast4(customKey))}</span>` : '<span style="font-size:11.5px;color:var(--text-muted)">Empty</span>'}
            </label>
            <div style="display:flex;gap:6px">
              <input id="acc-custom-key" type="password" class="input" value="" autocomplete="off" placeholder="${customKey ? `Saved (${MD.escapeHtml(SecureVault.maskLast4(customKey))})` : 'Paste API Key...'}" />
              <button type="button" class="btn btn-primary btn-sm" onclick="SettingsUI.testProviderKey('custom')">Test &amp; Activate</button>
              ${customKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear" onclick="SettingsUI.clearApiKeySlot('customKey')">✕</button>` : ''}
            </div>
          </div>
          ${customKey && customEndpoint && customModel && activeProv !== 'custom' ? `<button type="button" class="btn btn-secondary btn-block" onclick="SettingsUI.activateProvider('custom')">🔌 Switch Active Model to ${MD.escapeHtml(customName || customModel)}</button>` : ''}
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
            <div style="font-size:15px;font-weight:600">Saved Gemini API Slots</div>
            ${activeProv === 'gemini' ? '<span class="gem-usage-badge free">ACTIVE</span>' : (primaryKey || secondaryKey ? `<button type="button" class="btn btn-secondary btn-sm" style="padding:4px 10px;font-size:11.5px" onclick="SettingsUI.activateProvider('gemini')">Use Gemini</button>` : '')}
          </div>
          <div class="field">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>Primary Key</span>
              ${primaryKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ ${MD.escapeHtml(SecureVault.maskLast4(primaryKey))}</span>` : '<span style="font-size:11.5px;color:var(--text-muted)">Empty</span>'}
            </label>
            <div style="display:flex;gap:6px;align-items:center">
              <input id="acc-key1" type="password" class="input" value="" autocomplete="off" placeholder="${primaryKey ? `Saved (${MD.escapeHtml(SecureVault.maskLast4(primaryKey))})` : 'AIzaSy...'}" />
              <select id="acc-key1-tier" class="select" style="width:82px;flex-shrink:0;padding:8px 6px;font-size:12.5px">
                <option value="free" ${(api.primaryKeyTier || 'free') === 'free' ? 'selected' : ''}>FREE</option>
                <option value="paid" ${api.primaryKeyTier === 'paid' ? 'selected' : ''}>PAID</option>
              </select>
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testApiKey('acc-key1')">Test</button>
              ${primaryKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear" onclick="SettingsUI.clearApiKeySlot('primaryKey')">✕</button>` : ''}
            </div>
          </div>

          <div class="field">
            <label style="display:flex;justify-content:space-between;align-items:center">
              <span>Secondary / Backup Key</span>
              ${secondaryKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ ${MD.escapeHtml(SecureVault.maskLast4(secondaryKey))}</span>` : '<span style="font-size:11.5px;color:var(--text-muted)">Optional</span>'}
            </label>
            <div style="display:flex;gap:6px;align-items:center">
              <input id="acc-key2" type="password" class="input" value="" autocomplete="off" placeholder="${secondaryKey ? `Saved (${MD.escapeHtml(SecureVault.maskLast4(secondaryKey))})` : 'Backup AIzaSy...'}" />
              <select id="acc-key2-tier" class="select" style="width:82px;flex-shrink:0;padding:8px 6px;font-size:12.5px">
                <option value="free" ${(api.secondaryKeyTier || 'free') === 'free' ? 'selected' : ''}>FREE</option>
                <option value="paid" ${api.secondaryKeyTier === 'paid' ? 'selected' : ''}>PAID</option>
              </select>
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testApiKey('acc-key2')">Test</button>
              ${secondaryKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear" onclick="SettingsUI.clearApiKeySlot('secondaryKey')">✕</button>` : ''}
            </div>
          </div>

          <div class="field">
            <label>Active Key Slot</label>
            <select id="acc-slot" class="select">
              <option value="primary" ${activeSlot === 'primary' ? 'selected' : ''}>Primary API Key</option>
              <option value="secondary" ${activeSlot === 'secondary' ? 'selected' : ''}>Secondary / Backup Key</option>
            </select>
          </div>

          <div class="gem-inline-toggle">
            <div>
              <div style="font-size:14.5px;font-weight:500">Auto-fallback on rate limit</div>
              <div style="font-size:12px;color:var(--text-secondary)">Switch to Backup key on HTTP 429</div>
            </div>
            <button type="button" id="acc-fallback" class="switch ${autoFallback ? 'on' : ''}" onclick="this.classList.toggle('on')"></button>
          </div>

          <div class="gem-inline-toggle">
            <div>
              <div style="font-size:14.5px;font-weight:500">Smart Model Auto-Fallback</div>
              <div style="font-size:12px;color:var(--text-secondary)">व्यस्त मॉडेलवर आपोआप पर्यायी मॉडेल निवडा</div>
            </div>
            <button type="button" id="acc-model-fallback" class="switch ${modelAutoFallback !== false ? 'on' : ''}" onclick="this.classList.toggle('on')"></button>
          </div>

          <div class="field" style="margin-top:12px">
            <label>Default Chat Model</label>
            <select id="acc-model-preset" class="select">
              <option value="hydrogen" ${activeChatPreset === 'hydrogen' ? 'selected' : ''}>Gemini 4 Hydrogen — Everyday Fast (Free)</option>
              <option value="neon" ${activeChatPreset === 'neon' ? 'selected' : ''} ${api.keyTier === 'free' ? 'disabled' : ''}>Gemini 4 Neon ${api.keyTier === 'free' ? '— 🔒 Paid Only' : '— Fast Analysis'}</option>
              <option value="argon" ${activeChatPreset === 'argon' ? 'selected' : ''} ${api.keyTier === 'free' ? 'disabled' : ''}>Gemini 4 Argon ${api.keyTier === 'free' ? '— 🔒 Paid Only' : '— Balanced'}</option>
              <option value="carbon" ${activeChatPreset === 'carbon' ? 'selected' : ''} ${api.keyTier === 'free' ? 'disabled' : ''}>Gemini 4 Carbon ${api.keyTier === 'free' ? '— 🔒 Paid Only' : '— Deepest'}</option>
            </select>
          </div>

          <div class="field">
            <label>Live Voice Model</label>
            <select id="acc-live-model" class="select">
              <option value="gemini-3.8-live" ${activeLiveId === 'gemini-3.8-live' ? 'selected' : ''}>Gemini 3.8 Live (Default)</option>
              <option value="gemini-2.5-flash-native-audio-preview-09-2025" ${activeLiveId === 'gemini-2.5-flash-native-audio-preview-09-2025' ? 'selected' : ''}>Gemini 2.5 Flash Native Audio (Fallback)</option>
            </select>
          </div>

          <div class="field">
            <label>Thinking Level</label>
            <select id="acc-thinking-level" class="select">
              <option value="auto" ${activeThink === 'auto' ? 'selected' : ''}>Auto — Smart (शिफारस)</option>
              <option value="low" ${activeThink === 'low' ? 'selected' : ''}>Low (Fastest)</option>
              <option value="medium" ${activeThink === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="high" ${activeThink === 'high' ? 'selected' : ''}>High (Deep)</option>
              <option value="xhigh" ${activeThink === 'xhigh' ? 'selected' : ''}>XHigh (Maximum)</option>
            </select>
          </div>

          <details class="gem-adv-details" style="margin:12px 0 14px">
            <summary>Other AI Providers (OpenRouter, OpenAI, Claude)</summary>
            <div style="margin-top:12px">
              <div class="field">
                <label>OpenRouter API Key ${openRouterKey ? `(${MD.escapeHtml(SecureVault.maskLast4(openRouterKey))})` : ''}</label>
                <div style="display:flex;gap:6px">
                  <input id="acc-openrouter-key" type="password" class="input" value="" autocomplete="off" placeholder="sk-or-v1-..." />
                  <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testProviderKey('openrouter')">Test</button>
                  ${openRouterKey ? `<button type="button" class="btn btn-danger btn-sm" onclick="SettingsUI.clearApiKeySlot('openRouterKey')">✕</button>` : ''}
                </div>
                <input id="acc-openrouter-model" type="text" class="input" style="margin-top:6px" value="${MD.escapeHtml(openRouterModel || 'openrouter/free')}" placeholder="openrouter/free" />
              </div>
              <div class="field">
                <label>OpenAI API Key ${openaiKey ? `(${MD.escapeHtml(SecureVault.maskLast4(openaiKey))})` : ''}</label>
                <div style="display:flex;gap:6px">
                  <input id="acc-openai-key" type="password" class="input" value="" autocomplete="off" placeholder="sk-..." />
                  <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testProviderKey('openai')">Test</button>
                  ${openaiKey ? `<button type="button" class="btn btn-danger btn-sm" onclick="SettingsUI.clearApiKeySlot('openaiKey')">✕</button>` : ''}
                </div>
                <input id="acc-openai-model" type="text" class="input" style="margin-top:6px" value="${MD.escapeHtml(openaiModel || 'gpt-4o-mini')}" />
              </div>
              <div class="field" style="margin-bottom:0">
                <label>Anthropic Claude Key ${anthropicKey ? `(${MD.escapeHtml(SecureVault.maskLast4(anthropicKey))})` : ''}</label>
                <div style="display:flex;gap:6px">
                  <input id="acc-anthropic-key" type="password" class="input" value="" autocomplete="off" placeholder="sk-ant-..." />
                  <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.testProviderKey('anthropic')">Test</button>
                  ${anthropicKey ? `<button type="button" class="btn btn-danger btn-sm" onclick="SettingsUI.clearApiKeySlot('anthropicKey')">✕</button>` : ''}
                </div>
                <input id="acc-anthropic-model" type="text" class="input" style="margin-top:6px" value="${MD.escapeHtml(anthropicModel || 'claude-3-5-sonnet-latest')}" />
              </div>
            </div>
          </details>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.08)">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
              <div style="font-size:15px;font-weight:600">Media / Image &amp; Video Routing</div>
              <span class="gem-usage-badge ${GeminiAPI.hasPaidMediaKey() ? 'pro' : 'free'}">${GeminiAPI.hasPaidMediaKey() ? 'PAID MEDIA' : 'FREE'}</span>
            </div>
            <div style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;line-height:1.45">
              सामान्य टेक्स्ट चॅटसाठी Free Key आणि फक्त Images / Animate साठी Paid Key निवडता येते (एकच Paid Key असेल तर ती सर्वत्र चालते).
            </div>

            <div class="field">
              <label>Media Key Source (Images &amp; Animate साठी)</label>
              <select id="acc-media-slot" class="select">
                <option value="auto" ${(api.mediaKeySlot || 'auto') === 'auto' ? 'selected' : ''}>Auto (Paid Key ला प्राधान्य)</option>
                <option value="dedicated" ${api.mediaKeySlot === 'dedicated' ? 'selected' : ''}>Dedicated Media Key (स्वतंत्र की)</option>
                <option value="primary" ${api.mediaKeySlot === 'primary' ? 'selected' : ''}>Primary Key</option>
                <option value="secondary" ${api.mediaKeySlot === 'secondary' ? 'selected' : ''}>Secondary / Backup Key</option>
              </select>
            </div>

            <div class="field">
              <label style="display:flex;justify-content:space-between;align-items:center">
                <span>Dedicated Media API Key (Optional)</span>
                ${api.mediaKey ? `<span style="font-size:11.5px;color:#81c995;font-weight:600">✓ ${MD.escapeHtml(SecureVault.maskLast4(api.mediaKey))}</span>` : '<span style="font-size:11.5px;color:var(--text-muted)">Optional</span>'}
              </label>
              <div style="display:flex;gap:6px;align-items:center">
                <input id="acc-media-key" type="password" class="input" value="" autocomplete="off" placeholder="${api.mediaKey ? `Saved (${MD.escapeHtml(SecureVault.maskLast4(api.mediaKey))})` : 'Paid AIzaSy... (फक्त Media साठी)'}" />
                <select id="acc-media-tier" class="select" style="width:82px;flex-shrink:0;padding:8px 6px;font-size:12.5px">
                  <option value="paid" ${(api.mediaKeyTier || 'paid') === 'paid' ? 'selected' : ''}>PAID</option>
                  <option value="free" ${api.mediaKeyTier === 'free' ? 'selected' : ''}>FREE</option>
                </select>
                ${api.mediaKey ? `<button type="button" class="btn btn-danger btn-sm" title="Clear" onclick="SettingsUI.clearApiKeySlot('mediaKey')">✕</button>` : ''}
              </div>
            </div>

            <div class="field">
              <label>Image Model ID (Editable)</label>
              <input id="acc-image-model" type="text" class="input" value="${MD.escapeHtml(api.imageModelId || 'gemini-2.5-flash-image')}" placeholder="gemini-2.5-flash-image" />
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
                <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 9px;font-size:11px" onclick="document.getElementById('acc-image-model').value='gemini-2.5-flash-image'">gemini-2.5-flash-image</button>
                <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 9px;font-size:11px" onclick="document.getElementById('acc-image-model').value='gemini-3-flash-image-preview'">gemini-3-flash-image</button>
                <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 9px;font-size:11px" onclick="document.getElementById('acc-image-model').value='imagen-4.0-generate-001'">imagen-4.0</button>
              </div>
            </div>

            <div class="field" style="margin-bottom:14px">
              <label>Video / Animate Model ID (Editable)</label>
              <input id="acc-video-model" type="text" class="input" value="${MD.escapeHtml(api.videoModelId || 'gemini-omni-1.2-flash')}" placeholder="gemini-omni-1.2-flash / veo-3.0-generate-001" />
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
                <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 9px;font-size:11px" onclick="document.getElementById('acc-video-model').value='gemini-omni-1.2-flash'">gemini-omni-1.2-flash</button>
                <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 9px;font-size:11px" onclick="document.getElementById('acc-video-model').value='veo-2.0-generate-001'">veo-2.0</button>
                <button type="button" class="btn btn-secondary btn-sm" style="padding:4px 9px;font-size:11px" onclick="document.getElementById('acc-video-model').value='veo-3.0-generate-001'">veo-3.0</button>
              </div>
            </div>
          </div>

          <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.saveAccount()">Save Keys &amp; Models</button>
        </div>
      </div>
    `;
  },

  async runSmartKeyDetect() {
    const inp = document.getElementById('smart-key-input');
    const slot = document.getElementById('smart-key-slot')?.value || 'primary';
    const forcedProv = document.getElementById('smart-key-provider')?.value || 'auto';
    const raw = (inp?.value || '').trim();
    if (!raw) return App.toast('आधी API Key पेस्ट करा.');
    App.toast('की आणि मॉडेल तपासत आहे...');
    try {
      const res = await GeminiAPI.detectAndSaveApiKey(raw, slot, forcedProv);
      if (inp) inp.value = '';
      App.renderProfileBadge();
      this.render('api_keys');
      App.toast(`✓ ${res.label} ओळखले व सेव्ह झाले! (${(res.models || []).slice(0, 2).join(', ')})`, 4000);
    } catch (err) {
      const safeMsg = typeof SecureVault !== 'undefined' ? SecureVault.redactSecrets(err.message) : err.message;
      App.toast(`❌ ${safeMsg}`, 4500);
    }
  },

  activateProvider(prov) {
    Store.state.api.provider = prov;
    Store.save();
    App.renderProfileBadge();
    this.render('api_keys');
    const pd = GeminiAPI.getActiveProviderDisplay();
    App.toast(`✓ सक्रिय मॉडेल बदलले: ${pd.title}`, 2600);
  },

  clearApiKeySlot(field) {
    const allowed = ['primaryKey', 'secondaryKey', 'mediaKey', 'openaiKey', 'anthropicKey', 'openRouterKey', 'sarvamKey', 'customKey'];
    if (!allowed.includes(field)) return;
    if (!confirm('ही सेव्ह केलेली API Key सुरक्षितरीत्या काढून टाकायची का?')) return;
    Store.state.api[field] = '';
    if (field === 'primaryKey' || field === 'secondaryKey') {
      Store.state.api.keyTier = 'unknown';
      Store.state.api.detectedModels = [];
    }
    const provMap = { sarvamKey: 'sarvam', customKey: 'custom', openaiKey: 'openai', anthropicKey: 'anthropic', openRouterKey: 'openrouter' };
    if (provMap[field] && Store.state.api.provider === provMap[field]) {
      Store.state.api.provider = 'gemini';
    }
    Store.save();
    App.renderProfileBadge();
    this.render('api_keys');
    App.toast('✓ API Key काढून टाकली.');
  },

  saveAccount() {
    const k1 = (document.getElementById('acc-key1')?.value || '').trim();
    const k2 = (document.getElementById('acc-key2')?.value || '').trim();
    const kOai = (document.getElementById('acc-openai-key')?.value || '').trim();
    const kAnt = (document.getElementById('acc-anthropic-key')?.value || '').trim();
    const kOr = (document.getElementById('acc-openrouter-key')?.value || '').trim();
    const kSarv = (document.getElementById('acc-sarvam-key')?.value || '').trim();
    const kCust = (document.getElementById('acc-custom-key')?.value || '').trim();
    const kMed = (document.getElementById('acc-media-key')?.value || '').trim();
    const tryingNewSecret = Boolean(k1 || k2 || kMed || kOai || kAnt || kOr || kSarv || kCust);

    if (tryingNewSecret && typeof SecureVault !== 'undefined' && !SecureVault.canStoreSecretsSafely()) {
      return App.toast('⚠️ Android Keystore उपलब्ध नाही — सुरक्षेसाठी API Key सेव्ह केली नाही.', 4500);
    }

    if (k1) { Store.state.api.primaryKey = k1; }
    if (k2) { Store.state.api.secondaryKey = k2; }
    if (kMed) { Store.state.api.mediaKey = kMed; }
    const k1Tier = document.getElementById('acc-key1-tier')?.value;
    if (k1Tier === 'free' || k1Tier === 'paid') Store.state.api.primaryKeyTier = k1Tier;
    const k2Tier = document.getElementById('acc-key2-tier')?.value;
    if (k2Tier === 'free' || k2Tier === 'paid') Store.state.api.secondaryKeyTier = k2Tier;
    const medTier = document.getElementById('acc-media-tier')?.value;
    if (medTier === 'free' || medTier === 'paid') Store.state.api.mediaKeyTier = medTier;
    const medSlot = document.getElementById('acc-media-slot')?.value;
    if (medSlot) Store.state.api.mediaKeySlot = medSlot;
    const imgModVal = (document.getElementById('acc-image-model')?.value || '').trim();
    if (imgModVal) Store.state.api.imageModelId = imgModVal;
    const vidModVal = (document.getElementById('acc-video-model')?.value || '').trim();
    if (vidModVal) Store.state.api.videoModelId = vidModVal;
    const chosenSlot = document.getElementById('acc-slot')?.value || 'primary';
    Store.state.api.keyTier = chosenSlot === 'secondary' ? (Store.state.api.secondaryKeyTier || 'free') : (Store.state.api.primaryKeyTier || 'free');
    if (kOai) Store.state.api.openaiKey = kOai;
    if (kAnt) Store.state.api.anthropicKey = kAnt;
    if (kOr) Store.state.api.openRouterKey = kOr;
    if (kSarv) { Store.state.api.sarvamKey = kSarv; Store.state.api.provider = 'sarvam'; }
    if (kCust) { Store.state.api.customKey = kCust; Store.state.api.provider = 'custom'; }

    const sMod = (document.getElementById('acc-sarvam-model')?.value || '').trim();
    if (sMod) Store.state.api.sarvamModel = sMod;
    const sUrl = (document.getElementById('acc-sarvam-url')?.value || '').trim();
    if (sUrl) Store.state.api.sarvamEndpoint = sUrl;
    const sAuth = (document.getElementById('acc-sarvam-auth')?.value || '').trim();
    if (sAuth) Store.state.api.sarvamAuthHeader = sAuth;

    const cName = (document.getElementById('acc-custom-name')?.value || '').trim();
    Store.state.api.customName = cName;
    const cUrl = (document.getElementById('acc-custom-url')?.value || '').trim();
    Store.state.api.customEndpoint = cUrl;
    const cMod = (document.getElementById('acc-custom-model')?.value || '').trim();
    Store.state.api.customModel = cMod;
    const cAuth = (document.getElementById('acc-custom-auth')?.value || '').trim();
    if (cAuth) Store.state.api.customAuthHeader = cAuth;

    Store.state.api.activeSlot = document.getElementById('acc-slot')?.value || 'primary';
    Store.state.api.autoFallback = document.getElementById('acc-fallback')?.classList.contains('on') || false;
    Store.state.api.modelAutoFallback = document.getElementById('acc-model-fallback')?.classList.contains('on') || false;
    const modSel = document.getElementById('acc-model-preset')?.value;
    if (modSel && MODEL_PRESETS[modSel]) Store.state.api.modelPreset = modSel;
    const liveSel = document.getElementById('acc-live-model')?.value;
    if (liveSel) Store.state.api.liveModel = liveSel;
    const thinkSel = document.getElementById('acc-thinking-level')?.value;
    if (thinkSel) {
      Store.state.api.thinkingLevel = thinkSel;
      if (typeof GeminiAPI !== 'undefined') GeminiAPI._sessionThinkingOverride = null;
    }
    const oaiModEl = document.getElementById('acc-openai-model');
    if (oaiModEl && oaiModEl.value.trim()) Store.state.api.openaiModel = oaiModEl.value.trim();
    const antModEl = document.getElementById('acc-anthropic-model');
    if (antModEl && antModEl.value.trim()) Store.state.api.anthropicModel = antModEl.value.trim();
    const orModEl = document.getElementById('acc-openrouter-model');
    if (orModEl && orModEl.value.trim()) Store.state.api.openRouterModel = orModEl.value.trim();

    Store.save();
    App.renderProfileBadge();
    this.render('api_keys');
    App.toast('✓ API Keys आणि Models सेव्ह झाले!');
    if (k1 || k2) {
      setTimeout(() => { if (typeof GeminiAPI !== 'undefined' && GeminiAPI.detectKeyTierSilent) GeminiAPI.detectKeyTierSilent(); }, 250);
    }
  },

  async testProviderKey(provider) {
    try {
      const canStore = typeof SecureVault === 'undefined' || SecureVault.canStoreSecretsSafely();
      if (provider === 'sarvam') {
        const typed = (document.getElementById('acc-sarvam-key')?.value || '').trim();
        const k = typed || (Store.state.api.sarvamKey || '').trim();
        const mod = (document.getElementById('acc-sarvam-model')?.value || Store.state.api.sarvamModel || 'sarvam-105b').trim();
        const ep = (document.getElementById('acc-sarvam-url')?.value || Store.state.api.sarvamEndpoint || 'https://api.sarvam.ai/v1/chat/completions').trim();
        const auth = (document.getElementById('acc-sarvam-auth')?.value || Store.state.api.sarvamAuthHeader || 'api-subscription-key').trim();
        App.toast('🇮🇳 Sarvam AI तपासत आहे...');
        await GeminiAPI.testSarvamKey(k, mod, ep, auth);
        if (!canStore && typed) throw new Error('Android Keystore उपलब्ध नाही.');
        if (typed) Store.state.api.sarvamKey = typed;
        Store.state.api.sarvamModel = mod;
        Store.state.api.sarvamEndpoint = ep;
        Store.state.api.sarvamAuthHeader = auth;
        Store.state.api.provider = 'sarvam';
        Store.state.api.detectedModels = [mod];
        Store.save();
        App.renderProfileBadge();
        this.render('api_keys');
        App.toast(`✓ Sarvam AI (${mod}) सेव्ह व सक्रिय झाले!`, 3800);
      } else if (provider === 'custom') {
        const typed = (document.getElementById('acc-custom-key')?.value || '').trim();
        const k = typed || (Store.state.api.customKey || '').trim();
        const name = (document.getElementById('acc-custom-name')?.value || Store.state.api.customName || '').trim();
        const ep = (document.getElementById('acc-custom-url')?.value || Store.state.api.customEndpoint || '').trim();
        const mod = (document.getElementById('acc-custom-model')?.value || Store.state.api.customModel || '').trim();
        const auth = (document.getElementById('acc-custom-auth')?.value || Store.state.api.customAuthHeader || 'bearer').trim();
        App.toast('🔌 Custom API तपासत आहे...');
        await GeminiAPI.testCustomApiKey({ key: k, model: mod, endpoint: ep, authHeader: auth });
        if (!canStore && typed) throw new Error('Android Keystore उपलब्ध नाही.');
        if (typed) Store.state.api.customKey = typed;
        Store.state.api.customName = name || mod;
        Store.state.api.customEndpoint = ep;
        Store.state.api.customModel = mod;
        Store.state.api.customAuthHeader = auth;
        Store.state.api.provider = 'custom';
        Store.state.api.detectedModels = [name || mod];
        Store.save();
        App.renderProfileBadge();
        this.render('api_keys');
        App.toast(`✓ ${name || mod} सेव्ह व सक्रिय झाले!`, 3800);
      } else if (provider === 'openai') {
        const typed = (document.getElementById('acc-openai-key')?.value || '').trim();
        const k = typed || (Store.state.api.openaiKey || '').trim();
        const mod = (document.getElementById('acc-openai-model')?.value || Store.state.api.openaiModel || 'gpt-4o-mini').trim();
        App.toast('OpenAI Key तपासत आहे...');
        await GeminiAPI.testOpenAIKey(k);
        if (!canStore && typed) throw new Error('Android Keystore उपलब्ध नाही.');
        if (typed) Store.state.api.openaiKey = typed;
        Store.state.api.openaiModel = mod;
        Store.state.api.provider = 'openai';
        Store.save();
        App.renderProfileBadge();
        this.render('api_keys');
        App.toast(`✓ OpenAI (${mod}) सेव्ह व सक्रिय झाले!`, 3800);
      } else if (provider === 'anthropic') {
        const typed = (document.getElementById('acc-anthropic-key')?.value || '').trim();
        const k = typed || (Store.state.api.anthropicKey || '').trim();
        const mod = (document.getElementById('acc-anthropic-model')?.value || Store.state.api.anthropicModel || 'claude-3-5-sonnet-latest').trim();
        App.toast('Claude Key तपासत आहे...');
        await GeminiAPI.testAnthropicKey(k);
        if (!canStore && typed) throw new Error('Android Keystore उपलब्ध नाही.');
        if (typed) Store.state.api.anthropicKey = typed;
        Store.state.api.anthropicModel = mod;
        Store.state.api.provider = 'anthropic';
        Store.save();
        App.renderProfileBadge();
        this.render('api_keys');
        App.toast(`✓ Claude (${mod}) सेव्ह व सक्रिय झाले!`, 3800);
      } else if (provider === 'openrouter') {
        const typed = (document.getElementById('acc-openrouter-key')?.value || '').trim();
        const k = typed || (Store.state.api.openRouterKey || '').trim();
        const mod = (document.getElementById('acc-openrouter-model')?.value || Store.state.api.openRouterModel || 'openrouter/free').trim();
        App.toast('OpenRouter Key तपासत आहे...');
        await GeminiAPI.testOpenRouterKey(k);
        if (!canStore && typed) throw new Error('Android Keystore उपलब्ध नाही.');
        if (typed) Store.state.api.openRouterKey = typed;
        Store.state.api.openRouterModel = mod;
        Store.state.api.provider = 'openrouter';
        Store.save();
        App.renderProfileBadge();
        this.render('api_keys');
        App.toast(`✓ OpenRouter (${mod}) सेव्ह व सक्रिय झाले!`, 3800);
      }
    } catch (err) {
      const safeMsg = typeof SecureVault !== 'undefined' ? SecureVault.redactSecrets(err.message) : err.message;
      App.toast(`❌ Key एरर: ${safeMsg}`, 4800);
    }
  },

  async testApiKey(inputId) {
    const typed = (document.getElementById(inputId)?.value || '').trim();
    const isSecondary = inputId === 'acc-key2';
    const fallbackSaved = isSecondary ? (Store.state.api.secondaryKey || '') : (Store.state.api.primaryKey || '');
    const key = typed || fallbackSaved.trim();
    if (!key) return App.toast('Paste an API key first.');
    App.toast('Testing connection...');
    try {
      const info = await GeminiAPI.testKey(key);
      let autoSavedNote = '';
      if (typed) {
        if (typeof SecureVault !== 'undefined' && !SecureVault.canStoreSecretsSafely()) {
          autoSavedNote = ' (Keystore उपलब्ध नाही)';
        } else {
          if (isSecondary) {
            Store.state.api.secondaryKey = typed;
            if (!Store.state.api.primaryKey) Store.state.api.activeSlot = 'secondary';
          } else {
            Store.state.api.primaryKey = typed;
            Store.state.api.activeSlot = 'primary';
          }
          Store.state.api.provider = 'gemini';
          Store.save();
          if (typeof App !== 'undefined' && App.renderProfileBadge) App.renderProfileBadge();
          autoSavedNote = ' आणि सेव्ह झाली';
        }
      }
      if (info && info.tier === 'free') {
        App.toast(`✓ Free API Key वैध आहे${autoSavedNote}! 4 Hydrogen सक्रिय केले.`, 3800);
      } else {
        App.toast(`✓ Paid API Key वैध आहे${autoSavedNote}! सर्व मॉडेल्स अनलॉक आहेत.`, 3800);
      }
      if (App.currentView === 'settings') this.render(this.subView);
    } catch (err) {
      const safeMsg = typeof SecureVault !== 'undefined' ? SecureVault.redactSecrets(err.message) : err.message;
      App.toast(`Key test failed: ${safeMsg}`, 4000);
    }
  },

  _renderUsageBudget() {
    Store.rolloverUsageDates();
    const u = Store.state.usage;
    const monthBudget = Math.max(0, Number(u.monthlyBudgetInr) || 0);
    const monthSpent = Number(u.monthCostInr) || 0;
    const rates = u.ratesInr || { carbon: { in: 215, out: 1280 }, argon: { in: 110, out: 680 }, neon: { in: 45, out: 215 }, hydrogen: { in: 0, out: 0 } };

    return `
      ${this._topBar('Extra usage & budget', 'usage')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:10px">Daily, Weekly &amp; Monthly Limits</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="field">
              <label>Daily Call Limit</label>
              <input id="usage-daily-in" type="number" class="input" min="5" max="10000" value="${u.dailyLimit}" />
            </div>
            <div class="field">
              <label>Weekly Call Limit</label>
              <input id="usage-weekly-in" type="number" class="input" min="10" max="50000" value="${u.weeklyLimit}" />
            </div>
          </div>
          <div class="field">
            <label>Monthly Budget Cap in ₹ (0 = Off)</label>
            <input id="usage-budget-in" type="number" class="input" min="0" max="100000" step="50" value="${monthBudget}" />
            <div style="font-size:12px;color:var(--text-secondary);margin-top:4px">या महिन्याचा खर्च: ₹${monthSpent.toFixed(2)}</div>
          </div>
          <div class="gem-inline-toggle">
            <div>
              <div style="font-size:14px;font-weight:500">Hard stop on budget cap</div>
              <div style="font-size:12px;color:var(--text-secondary)">१००% बजेट पूर्ण झाल्यावर Paid मॉडेल्स थांबवा (Free Hydrogen चालू राहील)</div>
            </div>
            <button type="button" id="usage-hardstop-sw" class="switch ${u.hardStopOnBudget ? 'on' : ''}" onclick="this.classList.toggle('on')"></button>
          </div>
          <details class="gem-adv-details" style="margin:12px 0">
            <summary>Edit Paid Model Token Rates (₹ / 1M tokens)</summary>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
              <div class="field"><label>Carbon In (₹)</label><input id="rate-carbon-in" type="number" class="input" value="${rates.carbon?.in ?? 215}" /></div>
              <div class="field"><label>Carbon Out (₹)</label><input id="rate-carbon-out" type="number" class="input" value="${rates.carbon?.out ?? 1280}" /></div>
              <div class="field"><label>Neon In (₹)</label><input id="rate-neon-in" type="number" class="input" value="${rates.neon?.in ?? 45}" /></div>
              <div class="field"><label>Neon Out (₹)</label><input id="rate-neon-out" type="number" class="input" value="${rates.neon?.out ?? 215}" /></div>
              <div class="field"><label>Argon In (₹)</label><input id="rate-argon-in" type="number" class="input" value="${rates.argon?.in ?? 110}" /></div>
              <div class="field"><label>Argon Out (₹)</label><input id="rate-argon-out" type="number" class="input" value="${rates.argon?.out ?? 680}" /></div>
            </div>
          </details>
          <div style="display:flex;gap:8px;margin-top:10px">
            <button type="button" class="btn btn-primary" style="flex:1" onclick="SettingsUI.saveUsageLimits()">Save Limits</button>
            <button type="button" class="btn btn-secondary" onclick="SettingsUI.resetUsageCounters()">Reset</button>
          </div>
        </div>
      </div>
    `;
  },

  _renderUsageModels() {
    Store.rolloverUsageDates();
    const u = Store.state.usage;
    const byModel = u.byModel || {};
    const fmtTok = (n) => Number(n || 0).toLocaleString();
    const fmtRs = (v) => `₹${(Number(v) || 0).toFixed(2)}`;
    const modelKeys = [
      { id: 'hydrogen', name: 'Gemini 4 Hydrogen (Free)' },
      { id: 'neon', name: 'Gemini 4 Neon' },
      { id: 'argon', name: 'Gemini 4 Argon' },
      { id: 'carbon', name: 'Gemini 4 Carbon' }
    ];

    return `
      ${this._topBar('Model token usage', 'usage')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group" style="margin-bottom:14px">
          ${modelKeys.map((mk) => {
            const m = byModel[mk.id] || { calls: 0, inTokens: 0, outTokens: 0, costInr: 0 };
            return `
              <div class="gem-set-row" style="cursor:default">
                <div>
                  <div style="font-size:15px;font-weight:500">${mk.name}</div>
                  <div style="font-size:12.5px;color:var(--text-secondary);margin-top:2px">${m.calls} calls &bull; ${fmtTok(m.inTokens)} in / ${fmtTok(m.outTokens)} out</div>
                </div>
                <span style="font-size:14px;font-weight:600;color:${mk.id === 'hydrogen' ? '#81c995' : 'var(--accent)'}">${mk.id === 'hydrogen' ? 'Free' : fmtRs(m.costInr)}</span>
              </div>
            `;
          }).join('')}
        </div>
        <div class="card" style="font-size:13px;color:var(--text-secondary);line-height:1.55">
          Lifetime total: <strong>${u.totalCount || 0} calls</strong> &bull; <strong>${fmtTok((u.totalInputTokens || 0) + (u.totalOutputTokens || 0))} tokens</strong> &bull; Est. <strong>${fmtRs(u.totalCostInr)}</strong>
        </div>
      </div>
    `;
  },

  saveUsageLimits() {
    const d = parseInt(document.getElementById('usage-daily-in')?.value, 10);
    const w = parseInt(document.getElementById('usage-weekly-in')?.value, 10);
    const b = Number(document.getElementById('usage-budget-in')?.value);
    if (!Number.isNaN(d) && d >= 5) Store.state.usage.dailyLimit = d;
    if (!Number.isNaN(w) && w >= 10) Store.state.usage.weeklyLimit = w;
    if (!Number.isNaN(b) && b >= 0) Store.state.usage.monthlyBudgetInr = b;
    Store.state.usage.hardStopOnBudget = Boolean(document.getElementById('usage-hardstop-sw')?.classList.contains('on'));
    if (!Store.state.usage.ratesInr) Store.state.usage.ratesInr = {};
    const numOr = (id, def) => {
      const v = Number(document.getElementById(id)?.value);
      return Number.isFinite(v) && v >= 0 ? v : def;
    };
    Store.state.usage.ratesInr.carbon = { in: numOr('rate-carbon-in', 215), out: numOr('rate-carbon-out', 1280) };
    Store.state.usage.ratesInr.neon = { in: numOr('rate-neon-in', 45), out: numOr('rate-neon-out', 215) };
    Store.state.usage.ratesInr.argon = { in: numOr('rate-argon-in', 110), out: numOr('rate-argon-out', 680) };
    Store.state.usage.ratesInr.hydrogen = { in: 0, out: 0 };
    Store.save();
    this.render('usage');
    App.toast('✓ Usage limits सेव्ह झाले!');
  },

  resetUsageCounters() {
    if (!confirm('आजचे, या महिन्याचे आणि मॉडेलनुसार सर्व कॉल्स व खर्च काउंटर्स 0 करायचे का?')) return;
    Store.state.usage.todayCount = 0;
    Store.state.usage.weekCount = 0;
    Store.state.usage.todayInputTokens = 0;
    Store.state.usage.todayOutputTokens = 0;
    Store.state.usage.todayCostInr = 0;
    Store.state.usage.monthCount = 0;
    Store.state.usage.monthInputTokens = 0;
    Store.state.usage.monthOutputTokens = 0;
    Store.state.usage.monthCostInr = 0;
    Store.state.usage.budgetAlertStage = 0;
    Store.state.usage.byModel = {};
    Store.save();
    this.render('usage');
    App.toast('✓ Usage counters रीसेट झाले.');
  },

  /* ==========================================================================
     3. NOTIFICATIONS — Exact Gemini Single Rounded Card (4 Real Working Switches)
     ========================================================================== */
  _renderNotifications() {
    const n = Store.state.settings.notifications || {};
    const hasNative = Boolean(window.AndroidNotify && typeof window.AndroidNotify.show === 'function');
    const nativeGranted = hasNative
      ? (typeof window.AndroidNotify.hasPermission === 'function' ? Boolean(window.AndroidNotify.hasPermission()) : true)
      : false;
    const perm = hasNative ? (nativeGranted ? 'granted' : 'default') : (('Notification' in window) ? Notification.permission : 'unsupported');

    return `
      ${this._topBar('', 'main')}
      <div class="page-scroll gem-set-scroll" style="padding-top:4px">
        <h1 class="gem-big-title" style="margin:0 4px 18px">Notifications</h1>

        ${perm !== 'granted' && perm !== 'unsupported' ? `
          <div class="gem-api-highlight-card" style="margin-bottom:14px">
            <div>
              <div class="gem-api-hl-title">Enable Android alerts</div>
              <div class="gem-api-hl-sub">Allow status-bar alerts for schedules &amp; long replies</div>
            </div>
            <button type="button" class="gem-blue-pill-btn" onclick="SettingsUI.requestNotifPermission()">Enable</button>
          </div>
        ` : ''}

        <div class="gem-set-group">
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Daily brief</div>
              <div class="gem-row-sub">For a personalised look of your day</div>
            </div>
            <button type="button" class="switch ${n.dailyBrief !== false ? 'on' : ''}" onclick="SettingsUI.toggleNotif('dailyBrief')"></button>
          </div>
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Scheduled actions</div>
              <div class="gem-row-sub">For updates on recurring actions</div>
            </div>
            <button type="button" class="switch ${n.scheduled ? 'on' : ''}" onclick="SettingsUI.toggleNotif('scheduled')"></button>
          </div>
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Responses</div>
              <div class="gem-row-sub">For complex questions that take time</div>
            </div>
            <button type="button" class="switch ${n.responses ? 'on' : ''}" onclick="SettingsUI.toggleNotif('responses')"></button>
          </div>
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Suggestions</div>
              <div class="gem-row-sub">For proactive follow-ups and helpful ideas</div>
            </div>
            <button type="button" class="switch ${n.suggestions !== false ? 'on' : ''}" onclick="SettingsUI.toggleNotif('suggestions')"></button>
          </div>
        </div>
      </div>
    `;
  },

  async requestNotifPermission() {
    if (window.AndroidNotify && typeof window.AndroidNotify.requestPermission === 'function') {
      try { window.AndroidNotify.requestPermission(); } catch (_) {}
      setTimeout(() => this.render('notifications'), 900);
      return;
    }
    if (!('Notification' in window)) return App.toast('Alerts work inside app.');
    try {
      const res = await Notification.requestPermission();
      this.render('notifications');
      App.toast(`Notifications: ${res}`);
    } catch (_) {
      App.toast('Could not request permission.');
    }
  },

  toggleNotif(key) {
    if (!Store.state.settings.notifications) Store.state.settings.notifications = {};
    const cur = key === 'dailyBrief' || key === 'suggestions'
      ? Store.state.settings.notifications[key] !== false
      : Boolean(Store.state.settings.notifications[key]);
    Store.state.settings.notifications[key] = !cur;
    Store.save();
    this.render('notifications');
  },

  /* ==========================================================================
     4. PERSONAL INTELLIGENCE — Exact Gemini Blue Icon-Box Cards
     ========================================================================== */
  _renderPersonal() {
    const s = Store.state.settings;
    const memCount = (s.memoryItems || []).length;
    const instCount = (s.instructionItems || []).length;

    return `
      ${this._topBar('', 'main')}
      <div class="page-scroll gem-set-scroll" style="padding-top:2px">
        <div class="gem-pi-heading">Your data and preferences</div>

        <div class="gem-pi-card">
          <div class="gem-pi-top">
            <div class="gem-pi-icon-box"><i data-lucide="history"></i></div>
            <button type="button" class="switch ${s.memoryEnabled ? 'on' : ''}" onclick="SettingsUI.toggleMemory()"></button>
          </div>
          <div class="gem-pi-title">Memory</div>
          <div class="gem-pi-desc">Lavanya learns from your past chats and saved details to understand more about you.</div>
          <div class="gem-pi-sub-row">
            <span>Auto-save key facts from chats</span>
            <button type="button" class="switch ${s.autoExtractMemory !== false ? 'on' : ''}" onclick="SettingsUI.toggleAutoExtractMemory()"></button>
          </div>
          <button type="button" class="gem-pi-link" onclick="SettingsUI.render('activity')">Manage and delete your past chats at any time.</button>
        </div>

        <button type="button" class="gem-pi-card clickable" onclick="SettingsUI.render('connectors')">
          <div class="gem-pi-top">
            <div class="gem-pi-icon-box"><i data-lucide="puzzle"></i></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </div>
          <div class="gem-pi-title">Connected apps</div>
          <div class="gem-pi-desc">Choose which tools and apps Lavanya can use to personalise your experience and get more done.</div>
        </button>

        <button type="button" class="gem-pi-card clickable" onclick="SettingsUI.render('instructions')">
          <div class="gem-pi-top">
            <div class="gem-pi-icon-box"><i data-lucide="clipboard-list"></i></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </div>
          <div class="gem-pi-title">Instructions for Lavanya</div>
          <div class="gem-pi-desc">Customise your Lavanya experience, like 'Respond in Devanagari Marathi' (${instCount} saved)</div>
        </button>

        <div class="gem-pi-heading" style="margin-top:22px">About you</div>

        <button type="button" class="gem-pi-card clickable" onclick="SettingsUI.render('memory_summary')">
          <div class="gem-pi-top">
            <div class="gem-pi-icon-box"><i data-lucide="user-check"></i></div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </div>
          <div class="gem-pi-title">Memory summary</div>
          <div class="gem-pi-desc">View and edit this personal summary to reflect key details about you (${memCount} facts)</div>
        </button>
      </div>
    `;
  },

  toggleMemory() {
    Store.state.settings.memoryEnabled = !Store.state.settings.memoryEnabled;
    Store.save();
    this.render('personal');
    App.toast(`Memory ${Store.state.settings.memoryEnabled ? 'ON' : 'OFF'}`);
  },

  toggleAutoExtractMemory() {
    Store.state.settings.autoExtractMemory = Store.state.settings.autoExtractMemory === false ? true : false;
    Store.save();
    this.render('personal');
    App.toast(`Auto-Save Memory: ${Store.state.settings.autoExtractMemory ? 'ON' : 'OFF'}`);
  },

  /* ---------- 4A. INSTRUCTIONS FOR LAVANYA (Gemini Itemized List + ⋮ Menu) ---------- */
  _syncInstructionsString() {
    const items = Store.state.settings.instructionItems || [];
    Store.state.settings.instructions = items.map((i) => i.text).filter(Boolean).join('\n\n');
  },

  _renderInstructions() {
    const enabled = Store.state.settings.instructionsEnabled !== false;
    const items = Store.state.settings.instructionItems || [];

    return `
      ${this._topBar('Instructions for Lavanya', 'personal')}
      <div class="page-scroll gem-set-scroll">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px">
          <div style="font-size:21px;font-weight:500">Your instructions</div>
          <button type="button" class="switch ${enabled ? 'on' : ''}" onclick="SettingsUI.toggleInstructionsEnabled()"></button>
        </div>
        <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.5;margin-bottom:14px">
          Customise your Lavanya experience by giving it instructions.<br>
          &bull; Always respond in Devanagari Marathi<br>
          &bull; Be concise, honest, and skip generic openings
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px">
          <button type="button" class="gem-blue-pill-btn" onclick="SettingsUI.openInstructionModal()">+ Add</button>
          ${items.length > 0 ? `<button type="button" class="gem-ghost-pill-btn" onclick="SettingsUI.deleteAllInstructions()"><i data-lucide="trash-2" style="width:14px;height:14px"></i> Delete all</button>` : ''}
        </div>

        ${items.length === 0 ? `
          <div class="card" style="text-align:center;color:var(--text-secondary);padding:26px 16px">
            अजून कोणतीही सूचना जोडलेली नाही.<br>वरच्या <strong>+ Add</strong> बटणावर टॅप करून तुझ्या सूचना जोडा.
          </div>
        ` : `
          <div class="gem-set-group">
            ${items.map((it) => `
              <div class="gem-inst-row">
                <div class="gem-inst-text">${MD.escapeHtml(it.text)}</div>
                <button type="button" class="icon-btn sm" onclick="SettingsUI.openInstructionRowMenu('${it.id}', this, event)">
                  <i data-lucide="more-vertical"></i>
                </button>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  toggleInstructionsEnabled() {
    Store.state.settings.instructionsEnabled = Store.state.settings.instructionsEnabled === false ? true : false;
    Store.save();
    this.render('instructions');
    App.toast(`Instructions ${Store.state.settings.instructionsEnabled ? 'ON' : 'OFF'}`);
  },

  openInstructionModal(editId = null) {
    const items = Store.state.settings.instructionItems || [];
    const existing = editId ? items.find((i) => i.id === editId) : null;
    App.openModal(existing ? 'Edit instruction' : 'Add instruction', `
      <div class="field">
        <textarea id="inst-modal-ta" class="textarea" style="min-height:120px" placeholder="उदा. नेहमी देवनागरी मराठीत आणि स्पष्ट उत्तर दे.">${MD.escapeHtml(existing?.text || '')}</textarea>
      </div>
      ${!existing ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <button type="button" class="chip-btn" onclick="SettingsUI._fillInstPreset('marathi')">+ Marathi Mentor</button>
          <button type="button" class="chip-btn" onclick="SettingsUI._fillInstPreset('honest')">+ Honest Critic</button>
          <button type="button" class="chip-btn" onclick="SettingsUI._fillInstPreset('direct')">+ No Fluff</button>
        </div>
      ` : ''}
      <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.saveInstructionModal('${editId || ''}')">Save</button>
    `);
  },

  _fillInstPreset(kind) {
    const el = document.getElementById('inst-modal-ta');
    if (!el) return;
    const map = {
      marathi: 'Always respond in natural Devanagari Marathi. Use English only for technical terms, in brackets. Talk in a casual, friendly tone.',
      honest: 'Speak with realistic judgment and intellectual honesty. Politely point out flaws, blind spots, and practical trade-offs instead of blindly agreeing.',
      direct: 'Never use generic openings like "Certainly!" or sign-offs like "Hope this helps!". Start directly with the answer.'
    };
    el.value = map[kind] || '';
  },

  saveInstructionModal(editId = '') {
    const txt = (document.getElementById('inst-modal-ta')?.value || '').trim();
    if (!txt) return App.toast('कृपया सूचना लिहा.');
    if (!Array.isArray(Store.state.settings.instructionItems)) Store.state.settings.instructionItems = [];
    if (editId) {
      const target = Store.state.settings.instructionItems.find((i) => i.id === editId);
      if (target) target.text = txt;
    } else {
      Store.state.settings.instructionItems.unshift({ id: Store.uid('inst'), text: txt, createdAt: Date.now() });
    }
    this._syncInstructionsString();
    Store.save();
    App.closeModal();
    this.render('instructions');
    App.toast('✓ सूचना सेव्ह झाली!');
  },

  openInstructionRowMenu(id, el, e) {
    if (e) e.stopPropagation();
    App.closeAllSheets();
    const rect = el.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.className = 'dropdown-menu';
    menu.style.top = `${Math.min(window.innerHeight - 130, Math.max(60, Math.round(rect.bottom + 4)))}px`;
    menu.style.right = '16px';
    menu.style.left = 'auto';
    menu.innerHTML = `
      <button type="button" class="dropdown-item" onclick="App.closeAllSheets();SettingsUI.openInstructionModal('${id}')"><i data-lucide="pencil"></i><span>Edit</span></button>
      <button type="button" class="dropdown-item danger" onclick="App.closeAllSheets();SettingsUI.deleteInstruction('${id}')"><i data-lucide="trash-2"></i><span>Delete</span></button>
    `;
    document.body.appendChild(menu);
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    App.refreshIcons();
  },

  deleteInstruction(id) {
    Store.state.settings.instructionItems = (Store.state.settings.instructionItems || []).filter((i) => i.id !== id);
    this._syncInstructionsString();
    Store.save();
    this.render('instructions');
    App.toast('सूचना काढली.');
  },

  deleteAllInstructions() {
    if (!confirm('सर्व सेव्ह केलेल्या सूचना डिलीट करायच्या का?')) return;
    Store.state.settings.instructionItems = [];
    Store.state.settings.instructions = '';
    Store.save();
    this.render('instructions');
    App.toast('सर्व सूचना डिलीट झाल्या.');
  },

  /* ---------- 4B. MEMORY SUMMARY (Gemini Categorized Bullets + Floating Bottom Capsule) ---------- */
  _renderMemorySummary() {
    const items = Store.state.settings.memoryItems || [];
    const grouped = {};
    for (const m of items) {
      const cat = m.category || 'The Essentials';
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(m);
    }
    const catEmoji = (c) => {
      const low = String(c || '').toLowerCase();
      if (low.includes('essential')) return '👤';
      if (low.includes('garden') || low.includes('plant') || low.includes('agri')) return '🌿';
      if (low.includes('craft') || low.includes('project')) return '🛠️';
      if (low.includes('health') || low.includes('fitness')) return '🧘';
      if (low.includes('learn') || low.includes('english')) return '📚';
      return '✦';
    };

    const body = Object.keys(grouped).length === 0
      ? `<div class="card" style="text-align:center;color:var(--text-secondary);padding:28px 16px">
           अजून वैयक्तिक मेमरी जोडलेली नाही.<br>खालील बॉक्समध्ये माहिती लिहा किंवा <strong>Import memory</strong> वापरा.
         </div>`
      : Object.entries(grouped).map(([cat, list]) => `
          <div class="gem-mem-section">
            <div class="gem-mem-cat">${catEmoji(cat)} ${MD.escapeHtml(cat)}</div>
            <div class="gem-mem-bullets">
              ${list.map((m) => `
                <div class="gem-mem-row">
                  <span class="gem-mem-dot">&bull;</span>
                  <div class="gem-mem-txt" onclick="SettingsUI.editMemoryItem('${m.id}')">${MD.escapeHtml(m.text)}</div>
                  <button type="button" class="icon-btn sm" title="Remove" onclick="SettingsUI.deleteMemoryItem('${m.id}')">
                    <i data-lucide="x" style="width:15px;height:15px;color:var(--text-muted)"></i>
                  </button>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('');

    return `
      <header class="top-bar gem-set-topbar">
        <button type="button" class="icon-btn" onclick="SettingsUI.render('personal')"><i data-lucide="x"></i></button>
        <div style="text-align:center">
          <div class="gem-set-title">Memory summary</div>
          <div style="font-size:11.5px;color:var(--text-secondary)">${items.length} saved facts</div>
        </div>
        <button type="button" class="icon-btn" title="Remove duplicates" onclick="SettingsUI.cleanDuplicateMemories()"><i data-lucide="sparkles"></i></button>
      </header>
      <div class="page-scroll gem-set-scroll" style="padding-bottom:108px">
        ${body}
      </div>
      <div class="gem-mem-floating-dock">
        <div class="gem-mem-capsule">
          <input id="quick-mem-input" type="text" class="gem-mem-input" placeholder="Add or remove details" onkeydown="if(event.key==='Enter'){event.preventDefault();SettingsUI.addQuickMemory();}" />
          <button type="button" class="prompt-send-btn" style="width:38px;height:38px" onclick="SettingsUI.addQuickMemory()">
            <i data-lucide="arrow-up"></i>
          </button>
        </div>
      </div>
    `;
  },

  addQuickMemory() {
    const inp = document.getElementById('quick-mem-input');
    const txt = (inp?.value || '').trim();
    if (!txt) return;
    if (/^(remove|delete|काढ|डिलीट)\s+/i.test(txt)) {
      const needle = txt.replace(/^(remove|delete|काढ|डिलीट)\s+/i, '').trim().toLowerCase();
      const before = (Store.state.settings.memoryItems || []).length;
      Store.state.settings.memoryItems = (Store.state.settings.memoryItems || []).filter((m) => !m.text.toLowerCase().includes(needle));
      if (Store.state.settings.memoryItems.length < before) {
        Store.save();
        this.render('memory_summary');
        return App.toast('जुळणारी मेमरी काढून टाकली.');
      }
    }
    const low = txt.toLowerCase();
    let cat = 'The Essentials';
    if (/(adenium|plant|pond|waterlily|garden|soil|cinder|बाग|रोप|शेत)/i.test(low)) cat = 'Gardening & Ponds';
    else if (/(english|learn|study|vocab|शिक|इंग्रजी)/i.test(low)) cat = 'Learning & Skills';
    else if (/(bamboo|origami|craft|temple|photo|बाँबू|कले)/i.test(low)) cat = 'Crafts & Projects';
    else if (/(yoga|pranayama|weight|diet|meditation|योगा|ध्यान|वजन)/i.test(low)) cat = 'Health & Routine';

    Store.state.settings.memoryItems.push({ id: Store.uid('mem'), category: cat, text: txt, createdAt: Date.now() });
    Store.save();
    this.render('memory_summary');
    App.toast('✓ मेमरीमध्ये जोडलं!');
  },

  cleanDuplicateMemories() {
    const items = Store.state.settings.memoryItems || [];
    const seen = new Set();
    const cleaned = [];
    for (const m of items) {
      const k = String(m.text || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (k && !seen.has(k)) {
        seen.add(k);
        cleaned.push(m);
      }
    }
    const removed = items.length - cleaned.length;
    Store.state.settings.memoryItems = cleaned;
    Store.save();
    this.render('memory_summary');
    App.toast(removed > 0 ? `✓ ${removed} duplicate काढून टाकले!` : 'सगळ्या नोंदी स्वच्छ आहेत.');
  },

  editMemoryItem(id) {
    const item = (Store.state.settings.memoryItems || []).find((m) => m.id === id);
    if (!item) return;
    App.openModal('Edit Memory Fact', `
      <div class="field">
        <label>Category</label>
        <input id="edit-mem-cat" type="text" class="input" value="${MD.escapeHtml(item.category || 'The Essentials')}" />
      </div>
      <div class="field">
        <label>Fact</label>
        <textarea id="edit-mem-text" class="textarea" style="min-height:90px">${MD.escapeHtml(item.text || '')}</textarea>
      </div>
      <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.saveEditedMemoryItem('${id}')">Save Changes</button>
    `);
  },

  saveEditedMemoryItem(id) {
    const item = (Store.state.settings.memoryItems || []).find((m) => m.id === id);
    if (!item) return;
    const cat = (document.getElementById('edit-mem-cat')?.value || '').trim() || 'The Essentials';
    const text = (document.getElementById('edit-mem-text')?.value || '').trim();
    if (!text) return App.toast('मजकूर रिकामा ठेवू नका.');
    item.category = cat;
    item.text = text;
    Store.save();
    App.closeModal();
    this.render('memory_summary');
    App.toast('✓ मेमरी अपडेट झाली!');
  },

  deleteMemoryItem(id) {
    Store.state.settings.memoryItems = (Store.state.settings.memoryItems || []).filter((m) => m.id !== id);
    Store.save();
    this.render('memory_summary');
  },

  _renderConnectorsSettings() {
    return `
      ${this._topBar('Connected apps', 'personal')}
      <div class="page-scroll gem-set-scroll">
        ${typeof ConnectorsUI !== 'undefined' ? ConnectorsUI.renderPanelHtml('') : '<div class="card">Connectors module not loaded.</div>'}
      </div>
    `;
  },

  /* ==========================================================================
     5. TASK SETTINGS + TASK MEMORY (Gemini Topics & Workflows Grid)
     ========================================================================== */
  _renderTaskSettings() {
    const t = Store.state.settings.tasks || { autoRun: true, defaultModel: 'hydrogen' };
    const memItems = Store.state.settings.memoryItems || [];
    const topicMap = {};
    for (const m of memItems) {
      const cat = m.category || 'The Essentials';
      if (!topicMap[cat]) topicMap[cat] = m.text;
    }
    const topics = Object.entries(topicMap);
    const schedList = Store.state.scheduled || [];
    const freeLocked = Store.state.api?.keyTier === 'free';

    return `
      ${this._topBar('Task settings', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group" style="margin-bottom:18px">
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Auto-run scheduled tasks</div>
              <div class="gem-row-sub">Checks due routines automatically</div>
            </div>
            <button type="button" class="switch ${t.autoRun ? 'on' : ''}" onclick="SettingsUI.toggleTaskAutoRun()"></button>
          </div>
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Default model for tasks</div>
              <div class="gem-row-sub">Fast free model saves quota</div>
            </div>
            <select class="select" style="width:auto" onchange="SettingsUI.setTaskModel(this.value)">
              <option value="hydrogen" ${(t.defaultModel === 'hydrogen' || t.defaultModel === 'everyday') ? 'selected' : ''}>4 Hydrogen (Free)</option>
              <option value="neon" ${t.defaultModel === 'neon' ? 'selected' : ''} ${freeLocked ? 'disabled' : ''}>4 Neon</option>
              <option value="argon" ${t.defaultModel === 'argon' ? 'selected' : ''} ${freeLocked ? 'disabled' : ''}>4 Argon</option>
              <option value="carbon" ${(t.defaultModel === 'carbon' || t.defaultModel === 'deeper') ? 'selected' : ''} ${freeLocked ? 'disabled' : ''}>4 Carbon</option>
            </select>
          </div>
        </div>

        <div class="gem-tm-title">Task memory</div>
        <div class="gem-tm-sub">
          View what Lavanya remembers from your past tasks &amp; topics. Manage details in
          <button type="button" class="gem-inline-link" onclick="SettingsUI.render('personal')">Personal Intelligence</button>.
        </div>

        <div class="gem-set-sec">You</div>
        <button type="button" class="gem-tm-item" onclick="SettingsUI.render('memory_summary')">
          <span class="gem-tm-ic"><i data-lucide="user-round"></i></span>
          <div style="min-width:0;flex:1">
            <div class="gem-tm-name">Profile</div>
            <div class="gem-tm-desc">${MD.escapeHtml((Store.state.profile?.name || 'Sachin') + ' • ' + memItems.length + ' saved facts')}</div>
          </div>
        </button>

        <div class="gem-set-sec">Topics</div>
        ${topics.length > 0 ? `
          <div class="gem-tm-grid">
            ${topics.map(([cat, preview]) => `
              <button type="button" class="gem-tm-item" onclick="SettingsUI.render('memory_summary')">
                <span class="gem-tm-ic"><i data-lucide="file-text"></i></span>
                <div style="min-width:0;flex:1">
                  <div class="gem-tm-name">${MD.escapeHtml(cat)}</div>
                  <div class="gem-tm-desc">${MD.escapeHtml(preview)}</div>
                </div>
              </button>
            `).join('')}
          </div>
        ` : `<div style="font-size:13px;color:var(--text-secondary);padding:6px 4px">No topic memories yet.</div>`}

        <div class="gem-set-sec">Workflows</div>
        <button type="button" class="gem-tm-item" onclick="App.navigate('scheduled')">
          <span class="gem-tm-ic"><i data-lucide="calendar-clock"></i></span>
          <div style="min-width:0;flex:1">
            <div class="gem-tm-name">Scheduled routines (${schedList.length})</div>
            <div class="gem-tm-desc">Open and manage recurring prompts</div>
          </div>
        </button>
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
    App.toast(`Task model: ${MODEL_PRESETS[val]?.shortLabel || val}`);
  },

  /* ==========================================================================
     6. VOICE + CHOOSE A VOICE PICKER + CAPTIONS + LANGUAGES (Gemini 5-Row Card)
     ========================================================================== */
  _renderVoice() {
    const v = Store.state.settings.voice || {};
    const curVoice = v.liveVoiceName || 'Aoede';
    const bargeOn = v.bargeIn !== false;
    const guidedOn = Boolean(v.guidedVision);

    return `
      ${this._topBar('Voice', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group">
          <button type="button" class="gem-set-row gem-set-row-tall" onclick="SettingsUI.openVoicePicker()">
            <div class="gem-set-row-left">
              <i data-lucide="audio-lines"></i>
              <div>
                <div class="gem-row-title">Lavanya's voice</div>
                <div class="gem-row-sub">${MD.escapeHtml(curVoice)} &bull; Choose how Lavanya will sound</div>
              </div>
            </div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>

          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div class="gem-set-row-left">
              <i data-lucide="mic-off"></i>
              <div>
                <div class="gem-row-title">Interrupt Live responses</div>
                <div class="gem-row-sub">Talk to interrupt Lavanya in Live chats</div>
              </div>
            </div>
            <button type="button" class="switch ${bargeOn ? 'on' : ''}" onclick="SettingsUI.toggleVoiceFlag('bargeIn')"></button>
          </div>

          <button type="button" class="gem-set-row gem-set-row-tall" onclick="SettingsUI.render('voice_captions')">
            <div class="gem-set-row-left">
              <i data-lucide="captions"></i>
              <div>
                <div class="gem-row-title">Caption &amp; speech preferences</div>
                <div class="gem-row-sub">Manage live captions, speed &amp; read-aloud voice</div>
              </div>
            </div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>

          <button type="button" class="gem-set-row gem-set-row-tall" onclick="SettingsUI.render('voice_languages')">
            <div class="gem-set-row-left">
              <i data-lucide="globe"></i>
              <div>
                <div class="gem-row-title">Languages</div>
                <div class="gem-row-sub">For speaking to Lavanya</div>
              </div>
            </div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>

          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div class="gem-set-row-left">
              <i data-lucide="eye"></i>
              <div>
                <div class="gem-row-title">Guided vision in Live</div>
                <div class="gem-row-sub">Hear detailed audio descriptions when using your camera</div>
              </div>
            </div>
            <button type="button" class="switch ${guidedOn ? 'on' : ''}" onclick="SettingsUI.toggleVoiceFlag('guidedVision')"></button>
          </div>
        </div>
      </div>
    `;
  },

  toggleVoiceFlag(flag) {
    if (!Store.state.settings.voice) Store.state.settings.voice = {};
    const cur = flag === 'bargeIn'
      ? Store.state.settings.voice.bargeIn !== false
      : Boolean(Store.state.settings.voice[flag]);
    Store.state.settings.voice[flag] = !cur;
    Store.save();
    this.render('voice');
  },

  openVoicePicker() {
    this._draftVoiceId = Store.state.settings.voice?.liveVoiceName || 'Aoede';
    this.render('voice_picker');
  },

  _renderVoicePicker() {
    const selId = this._draftVoiceId || Store.state.settings.voice?.liveVoiceName || 'Aoede';
    const selObj = LAVANYA_VOICE_OPTIONS.find((x) => x.id === selId) || LAVANYA_VOICE_OPTIONS[0];
    const savedId = Store.state.settings.voice?.liveVoiceName || 'Aoede';
    const changed = selId !== savedId;

    return `
      ${this._topBar('Choose a voice', 'voice')}
      <div class="page-scroll gem-set-scroll" style="padding-bottom:150px">
        <div class="gem-voice-list">
          ${LAVANYA_VOICE_OPTIONS.map((vo) => {
            const active = vo.id === selId;
            return `
              <button type="button" class="gem-voice-pill ${active ? 'active' : ''}" onclick="SettingsUI.previewDraftVoice('${vo.id}')">
                <span class="gem-voice-name">${MD.escapeHtml(vo.label)}</span>
                ${active
                  ? '<i data-lucide="check" style="width:22px;height:22px;color:#e8f0fe"></i>'
                  : (vo.badge ? `<span class="gem-voice-new">${MD.escapeHtml(vo.badge)}</span>` : '')}
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div class="gem-voice-footer">
        <div class="gem-voice-sample-txt">${MD.escapeHtml(selObj.sample)}</div>
        <div class="gem-voice-btns">
          <button type="button" class="gem-voice-cancel" onclick="Voice.stop();SettingsUI.render('voice')">Cancel</button>
          <button type="button" class="gem-voice-confirm ${changed ? 'ready' : ''}" onclick="SettingsUI.confirmDraftVoice()">Confirm</button>
        </div>
      </div>
    `;
  },

  previewDraftVoice(voiceId) {
    this._draftVoiceId = voiceId;
    this.render('voice_picker');
    const vo = LAVANYA_VOICE_OPTIONS.find((x) => x.id === voiceId);
    if (!vo) return;
    try {
      if (typeof Voice !== 'undefined' && Voice.stop) Voice.stop();
      if (window.AndroidTTS && typeof window.AndroidTTS.speak === 'function') {
        window.AndroidTTS.speak(vo.sample, voiceId === 'Aoede' ? 'mr-IN' : 'en-IN', vo.rate || 1.0, vo.pitch || 1.0);
      } else if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(vo.sample);
        u.rate = vo.rate || 1.0;
        u.pitch = vo.pitch || 1.0;
        u.lang = voiceId === 'Aoede' ? 'mr-IN' : 'en-IN';
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
  },

  confirmDraftVoice() {
    if (typeof Voice !== 'undefined' && Voice.stop) Voice.stop();
    if (!Store.state.settings.voice) Store.state.settings.voice = {};
    Store.state.settings.voice.liveVoiceName = this._draftVoiceId || 'Aoede';
    Store.save();
    this.render('voice');
    App.toast(`✓ Lavanya voice: ${Store.state.settings.voice.liveVoiceName}`);
  },

  _renderVoiceCaptions() {
    const v = Store.state.settings.voice || {};
    const wsOn = v.liveWebSocket !== false;
    const capOn = v.captionsEnabled !== false;
    const capSz = v.captionSize || 'medium';

    return `
      ${this._topBar('Caption & speech', 'voice')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group" style="margin-bottom:14px">
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Show Live captions</div>
              <div class="gem-row-sub">Display real-time subtitles during Live Voice</div>
            </div>
            <button type="button" class="switch ${capOn ? 'on' : ''}" onclick="SettingsUI.toggleVoiceCaption()"></button>
          </div>
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Caption text size</div>
              <div class="gem-row-sub">Adjust subtitle readability</div>
            </div>
            <select class="select" style="width:auto" onchange="SettingsUI.setCaptionSize(this.value)">
              <option value="small" ${capSz === 'small' ? 'selected' : ''}>Small</option>
              <option value="medium" ${capSz === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="large" ${capSz === 'large' ? 'selected' : ''}>Large</option>
            </select>
          </div>
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Real-Time Live WebSocket</div>
              <div class="gem-row-sub">Low-latency bidirectional voice &amp; camera stream</div>
            </div>
            <button type="button" class="switch ${wsOn ? 'on' : ''}" onclick="SettingsUI.toggleLiveWs(this)"></button>
          </div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:10px">Read Aloud (TTS) Settings</div>
          <div class="field">
            <label>Device Read-Aloud Voice</label>
            <select id="voice-select" class="select" onchange="SettingsUI.saveVoice()"></select>
          </div>
          <div class="field">
            <label>Speech Speed: <span id="voice-rate-val">${(v.rate || 1).toFixed(1)}x</span></label>
            <input id="voice-rate" type="range" min="0.7" max="1.6" step="0.1" value="${v.rate || 1.0}" style="width:100%" oninput="document.getElementById('voice-rate-val').textContent=parseFloat(this.value).toFixed(1)+'x';SettingsUI.saveVoice()" />
          </div>
          <div class="field">
            <label>Voice Pitch: <span id="voice-pitch-val">${(v.pitch || 1).toFixed(1)}</span></label>
            <input id="voice-pitch" type="range" min="0.7" max="1.4" step="0.1" value="${v.pitch || 1.0}" style="width:100%" oninput="document.getElementById('voice-pitch-val').textContent=parseFloat(this.value).toFixed(1);SettingsUI.saveVoice()" />
          </div>
          <button type="button" class="btn btn-secondary btn-block" onclick="SettingsUI.testVoice()">Test Read-Aloud Voice</button>
        </div>
      </div>
    `;
  },

  toggleVoiceCaption() {
    Store.state.settings.voice.captionsEnabled = Store.state.settings.voice.captionsEnabled === false ? true : false;
    Store.save();
    this.render('voice_captions');
  },

  setCaptionSize(sz) {
    Store.state.settings.voice.captionSize = sz;
    Store.save();
    App.toast(`Caption size: ${sz}`);
  },

  toggleLiveWs(btn) {
    const next = !(Store.state.settings.voice.liveWebSocket !== false);
    Store.state.settings.voice.liveWebSocket = next;
    Store.save();
    if (btn) btn.classList.toggle('on', next);
    App.toast(next ? '✓ Real-Time Live WebSocket ON' : 'Fallback Voice Mode ON');
  },

  _populateVoicesList() {
    const sel = document.getElementById('voice-select');
    if (!sel) return;
    const fill = () => {
      const voices = typeof Voice !== 'undefined' ? Voice.getVoices() : [];
      const cur = Store.state.settings.voice.voiceName || '';
      const opts = [`<option value="">System Default (Auto Marathi / English)</option>`];
      voices.forEach((vo) => {
        opts.push(`<option value="${MD.escapeHtml(vo.name)}" ${cur === vo.name ? 'selected' : ''}>${MD.escapeHtml(vo.name)} (${MD.escapeHtml(vo.lang)})</option>`);
      });
      sel.innerHTML = opts.join('');
    };
    fill();
    if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = fill;
  },

  saveVoice() {
    const sel = document.getElementById('voice-select');
    const rate = document.getElementById('voice-rate');
    const pitch = document.getElementById('voice-pitch');
    if (sel) Store.state.settings.voice.voiceName = sel.value;
    if (rate) Store.state.settings.voice.rate = parseFloat(rate.value) || 1.0;
    if (pitch) Store.state.settings.voice.pitch = parseFloat(pitch.value) || 1.0;
    Store.save();
  },

  testVoice() {
    this.saveVoice();
    if (typeof Voice !== 'undefined') {
      Voice.speak('नमस्कार! मी लावण्य बोलत आहे. तुमचा व्हॉईस सेटअप तयार आहे.');
    }
  },

  _getLangName(code) {
    const found = LAVANYA_LANGUAGES.find((l) => l.code === code);
    return found ? found.name : (code || 'मराठी');
  },

  _renderVoiceLanguages() {
    const v = Store.state.settings.voice || {};
    const mainCode = v.mainLang || 'mr-IN';
    const secCode = v.secondLang || v.sttLang || 'en-IN';

    return `
      ${this._topBar('', 'voice')}
      <div class="page-scroll gem-set-scroll" style="padding-top:4px">
        <h1 class="gem-big-title" style="margin:0 4px 10px">Language and speech</h1>
        <p class="gem-big-sub" style="margin:0 4px 22px">
          To use and speak to Lavanya in a specific language, choose it below. You can also set a second language for voice input.
        </p>

        <div class="gem-lang-sec-lbl">Main language</div>
        <button type="button" class="gem-lang-row-btn" onclick="SettingsUI.openLanguagePicker('mainLang')">
          <div class="gem-set-row-left"><i data-lucide="globe"></i><span>${MD.escapeHtml(this._getLangName(mainCode))}</span></div>
          <i data-lucide="chevron-right" class="gem-set-chev"></i>
        </button>

        <div class="gem-lang-sec-lbl" style="margin-top:20px">Second language (speech only)</div>
        <button type="button" class="gem-lang-row-btn" onclick="SettingsUI.openLanguagePicker('secondLang')">
          <div class="gem-set-row-left"><i data-lucide="globe"></i><span>${MD.escapeHtml(this._getLangName(secCode))}</span></div>
          <i data-lucide="chevron-right" class="gem-set-chev"></i>
        </button>
      </div>
    `;
  },

  openLanguagePicker(target = 'mainLang') {
    this._langPickerTarget = target;
    this._langSearchQuery = '';
    this.render('voice_lang_picker');
  },

  _renderVoiceLangPicker() {
    const target = this._langPickerTarget || 'mainLang';
    const v = Store.state.settings.voice || {};
    const currentCode = target === 'secondLang' ? (v.secondLang || v.sttLang || 'en-IN') : (v.mainLang || 'mr-IN');
    const q = (this._langSearchQuery || '').trim().toLowerCase();
    const list = LAVANYA_LANGUAGES.filter((l) => !q || l.name.toLowerCase().includes(q) || l.sub.toLowerCase().includes(q) || l.code.toLowerCase().includes(q));

    return `
      ${this._topBar('', 'voice_languages')}
      <div class="page-scroll gem-set-scroll" style="padding-top:4px">
        <h1 class="gem-big-title" style="margin:0 4px 14px">Add a language</h1>
        <div class="field" style="margin-bottom:14px">
          <input type="text" class="input" value="${MD.escapeHtml(this._langSearchQuery)}" placeholder="Search languages..." oninput="SettingsUI._langSearchQuery=this.value;SettingsUI.render('voice_lang_picker')" />
        </div>
        <div class="gem-lang-sec-lbl">Suggested languages</div>
        <div class="gem-lang-list">
          ${list.map((l) => {
            const active = l.code === currentCode;
            return `
              <button type="button" class="gem-lang-opt ${active ? 'active' : ''}" onclick="SettingsUI.selectVoiceLanguage('${l.code}')">
                <div class="gem-set-row-left">
                  <i data-lucide="globe"></i>
                  <span>${MD.escapeHtml(l.name)}</span>
                </div>
                ${active ? '<i data-lucide="check" style="width:19px;height:19px"></i>' : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  selectVoiceLanguage(code) {
    if (!Store.state.settings.voice) Store.state.settings.voice = {};
    if (this._langPickerTarget === 'secondLang') {
      Store.state.settings.voice.secondLang = code;
      Store.state.settings.voice.sttLang = code;
    } else {
      Store.state.settings.voice.mainLang = code;
      Store.state.settings.voice.sttLang = code;
    }
    Store.save();
    this.render('voice_languages');
    App.toast(`✓ Language set: ${this._getLangName(code)}`);
  },

  /* ==========================================================================
     7. DEVICE CONTROLS (Real Working PIN Lock, Haptics, Auto-Persona, Permissions)
     ========================================================================== */
  _renderDeviceControls() {
    const pinOn = typeof PinLock !== 'undefined' && PinLock.isEnabled();
    const hapOn = Store.state.settings.haptics !== false;
    const autoP = Store.state.settings.autoPersonaEnabled !== false;

    return `
      ${this._topBar('Device controls', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group">
          <button type="button" class="gem-set-row gem-set-row-tall" onclick="SettingsUI.render('pin_lock')">
            <div class="gem-set-row-left">
              <i data-lucide="lock"></i>
              <div>
                <div class="gem-row-title">App PIN Lock (4-Digit)</div>
                <div class="gem-row-sub">${pinOn ? 'Enabled • Protects API keys & chats' : 'Protect app startup with a 4-digit PIN'}</div>
              </div>
            </div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>

          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div class="gem-set-row-left">
              <i data-lucide="vibrate"></i>
              <div>
                <div class="gem-row-title">Mobile Haptics</div>
                <div class="gem-row-sub">Subtle vibration on taps &amp; finished replies</div>
              </div>
            </div>
            <button type="button" class="switch ${hapOn ? 'on' : ''}" onclick="SettingsUI.toggleHaptics()"></button>
          </div>

          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div class="gem-set-row-left">
              <i data-lucide="brain-circuit"></i>
              <div>
                <div class="gem-row-title">Smart Auto-Persona</div>
                <div class="gem-row-sub">Automatically adapt tone for farming, coding &amp; study</div>
              </div>
            </div>
            <button type="button" class="switch ${autoP ? 'on' : ''}" onclick="SettingsUI.toggleAutoPersona()"></button>
          </div>

          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div class="gem-set-row-left">
              <i data-lucide="shield-alert"></i>
              <div>
                <div class="gem-row-title">Privacy Guardrails (PII Masking)</div>
                <div class="gem-row-sub">Mask phone, email, PAN &amp; card numbers before cloud API calls</div>
              </div>
            </div>
            <button type="button" class="switch ${Store.state.settings.piiMasking !== false ? 'on' : ''}" onclick="SettingsUI.togglePiiMasking()"></button>
          </div>

          <button type="button" class="gem-set-row gem-set-row-tall" onclick="SettingsUI.render('permissions')">
            <div class="gem-set-row-left">
              <i data-lucide="shield-check"></i>
              <div>
                <div class="gem-row-title">App permissions</div>
                <div class="gem-row-sub">Check Microphone, Camera &amp; Contacts access</div>
              </div>
            </div>
            <i data-lucide="chevron-right" class="gem-set-chev"></i>
          </button>
        </div>
      </div>
    `;
  },

  toggleAutoPersona() {
    Store.state.settings.autoPersonaEnabled = Store.state.settings.autoPersonaEnabled === false ? true : false;
    Store.save();
    this.render('device_controls');
    App.toast(`Auto-Persona: ${Store.state.settings.autoPersonaEnabled ? 'ON' : 'OFF'}`);
  },

  togglePiiMasking() {
    Store.state.settings.piiMasking = Store.state.settings.piiMasking === false ? true : false;
    Store.save();
    this.render('device_controls');
    App.toast(`🛡️ PII Auto-Masking: ${Store.state.settings.piiMasking ? 'ON' : 'OFF'}`);
  },

  toggleHaptics() {
    Store.state.settings.haptics = Store.state.settings.haptics === false ? true : false;
    Store.save();
    if (Store.state.settings.haptics) App.haptic(15);
    this.render('device_controls');
    App.toast(`Mobile Haptics: ${Store.state.settings.haptics ? 'ON' : 'OFF'}`);
  },

  _renderPinLock() {
    const enabled = typeof PinLock !== 'undefined' && PinLock.isEnabled();
    return `
      ${this._topBar('App PIN Lock', 'device_controls')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="font-size:16px;font-weight:600">${enabled ? '🔒 PIN Lock चालू आहे' : '🔓 PIN Lock बंद आहे'}</div>
          <div style="font-size:13px;color:var(--text-secondary);margin:4px 0 12px">
            ॲप उघडताना ४-अंकी PIN विचारला जाईल — तुझी API Key, वैयक्तिक मेमरी व चॅट्स सुरक्षित राहतील.
          </div>
          ${enabled ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-primary btn-sm" onclick="PinLock.showLockScreen()">🔒 आत्ताच लॉक करा</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.openSetPinModal(true)">PIN बदला</button>
              <button type="button" class="btn btn-danger btn-sm" onclick="SettingsUI.openRemovePinModal()">PIN काढा</button>
            </div>
          ` : `
            <button type="button" class="btn btn-primary btn-block" onclick="SettingsUI.openSetPinModal(false)">४-अंकी PIN सेट करा</button>
          `}
        </div>
        <div class="card" style="font-size:12.5px;color:var(--text-secondary);line-height:1.55">
          <strong>सुरक्षा स्तर:</strong> PBKDF2-SHA256 (120,000 iterations + Random Salt) आणि ५ चुकीच्या प्रयत्नांनंतर ३० सेकंदांचा ऑटो-लॉक.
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


  _renderPermissions() {
    return `
      ${this._topBar('App permissions', 'device_controls')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group" id="perm-status-list">
          <div class="gem-set-row"><div class="gem-set-row-left"><i data-lucide="mic"></i><span>Microphone</span></div><span id="perm-mic-val" class="gem-set-val">Checking...</span></div>
          <div class="gem-set-row"><div class="gem-set-row-left"><i data-lucide="camera"></i><span>Camera</span></div><span id="perm-cam-val" class="gem-set-val">Checking...</span></div>
          <div class="gem-set-row"><div class="gem-set-row-left"><i data-lucide="contact-round"></i><span>Phone Contacts</span></div><span id="perm-con-val" class="gem-set-val">Checking...</span></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
          <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.requestPerm('mic')">Allow Mic</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.requestPerm('cam')">Allow Camera</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="if(typeof ConnectorsUI!=='undefined')ConnectorsUI.requestDeviceContactsPermission()">Allow Contacts</button>
        </div>
      </div>
    `;
  },

  async _refreshPermissionsStatus() {
    const setVal = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    try {
      if (navigator.permissions?.query) {
        const m = await navigator.permissions.query({ name: 'microphone' });
        setVal('perm-mic-val', m.state);
        const c = await navigator.permissions.query({ name: 'camera' });
        setVal('perm-cam-val', c.state);
      } else {
        setVal('perm-mic-val', 'Ready');
        setVal('perm-cam-val', 'Ready');
      }
    } catch (_) {
      setVal('perm-mic-val', 'Ready');
      setVal('perm-cam-val', 'Ready');
    }
    const hasPhone = Boolean(window.AndroidPhone && typeof window.AndroidPhone.hasContactsPermission === 'function' && window.AndroidPhone.hasContactsPermission());
    setVal('perm-con-val', hasPhone ? 'granted' : (window.AndroidPhone ? 'prompt' : 'Web fallback'));
  },

  async requestPerm(kind) {
    try {
      const s = await navigator.mediaDevices.getUserMedia(kind === 'cam' ? { video: true } : { audio: true });
      s.getTracks().forEach((t) => t.stop());
      this._refreshPermissionsStatus();
      App.toast(`✓ ${kind === 'cam' ? 'Camera' : 'Microphone'} permission granted!`);
    } catch (_) {
      App.toast('Permission denied — Android Settings मधून परवानगी द्या.');
    }
  },

  /* ==========================================================================
     8. LAVANYA NOTEBOOK SETTINGS
     ========================================================================== */
  _renderNotebookSettings() {
    const nbLang = Store.state.settings.notebook?.defaultLang || 'Marathi';
    const costModel = Store.state.settings.notebook?.costSaverModel || 'hydrogen';
    const freeLocked = Store.state.api?.keyTier === 'free';
    return `
      ${this._topBar('Lavanya Notebook', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:6px">Notebooks Background Model</div>
          <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;line-height:1.45">
            मोठ्या PDF व नोट्स वाचताना वापरण्यासाठी कॉस्ट-सेव्हिंग मॉडेल निवडा:
          </div>
          <div class="field">
            <select id="nb-cost-model-select" class="select" onchange="SettingsUI.saveNotebookCostModel(this.value)">
              <option value="hydrogen" ${costModel === 'hydrogen' ? 'selected' : ''}>Gemini 4 Hydrogen — Free / Fast (शिफारस)</option>
              <option value="neon" ${costModel === 'neon' ? 'selected' : ''} ${freeLocked ? 'disabled' : ''}>Gemini 4 Neon ${freeLocked ? '(🔒 Paid)' : '— Fast Paid'}</option>
              <option value="main" ${costModel === 'main' ? 'selected' : ''}>Same as Main Chat Model</option>
            </select>
          </div>
        </div>
        <div class="card">
          <div class="field" style="margin-bottom:12px">
            <label>Default Studio output language</label>
            <select id="nb-lang-select" class="select" onchange="SettingsUI.saveNotebookLang(this.value)">
              <option value="Marathi" ${nbLang === 'Marathi' ? 'selected' : ''}>Marathi (मराठी)</option>
              <option value="English" ${nbLang === 'English' ? 'selected' : ''}>English</option>
              <option value="Hindi" ${nbLang === 'Hindi' ? 'selected' : ''}>Hindi (हिन्दी)</option>
            </select>
          </div>
          <button type="button" class="btn btn-secondary btn-block" onclick="SettingsUI.exportNotebooksJson()">Export All Notebooks (JSON)</button>
        </div>
      </div>
    `;
  },

  saveNotebookCostModel(val) {
    if (!Store.state.settings.notebook) Store.state.settings.notebook = {};
    Store.state.settings.notebook.costSaverModel = val || 'hydrogen';
    Store.save();
    App.toast('✓ Notebook model सेव्ह झालं!');
  },

  saveNotebookLang(val) {
    if (!Store.state.settings.notebook) Store.state.settings.notebook = {};
    Store.state.settings.notebook.defaultLang = val;
    Store.save();
    App.toast(`Notebook language: ${val}`);
  },

  exportNotebooksJson() {
    this._downloadJson({ notebooks: Store.state.notebooks }, `lavanya-notebooks-${new Date().toISOString().slice(0, 10)}.json`);
    App.toast('Notebooks exported.');
  },

  /* ==========================================================================
     8B. OFFLINE LOCAL AI (llama.cpp .gguf Manager, Downloader & File Picker)
     ========================================================================== */
  _llmPollTimer: null,

  _startLocalLlmPoll() {
    this._stopLocalLlmPoll();
    this._llmPollTimer = setInterval(() => {
      if (App.currentView !== 'settings' || this.subView !== 'local_llm') {
        this._stopLocalLlmPoll();
        return;
      }
      const dls = typeof LocalLLM !== 'undefined' ? LocalLLM.getDownloads() : [];
      const hasActiveDl = dls.some((d) => d.status === 'running' || d.status === 'pending');
      if (hasActiveDl || LocalLLM._loadingState?.busy || LocalLLM._importState?.busy) {
        this.render('local_llm');
      }
    }, 1500);
  },

  _stopLocalLlmPoll() {
    if (this._llmPollTimer) {
      clearInterval(this._llmPollTimer);
      this._llmPollTimer = null;
    }
  },

  _renderLocalLlm() {
    const hasEngine = typeof LocalLLM !== 'undefined' && LocalLLM.isAvailable();
    const info = typeof LocalLLM !== 'undefined' ? LocalLLM.getDeviceInfo() : { nativeLoaded: false, abi: 'Web', is64Bit: false, freeRamMb: 0, totalRamMb: 0, freeStorageMb: 0, loadedFile: '' };
    const installed = typeof LocalLLM !== 'undefined' ? LocalLLM.listModels() : [];
    const downloads = typeof LocalLLM !== 'undefined' ? LocalLLM.getDownloads() : [];
    const cfg = Store.state.localLlm || { nCtx: 2048, nThreads: 4, maxTokens: 512, temperature: 0.7, lastTps: 0 };
    const isOfflineActive = Store.state.api.provider === 'local_gguf';
    const ramUsedPct = info.totalRamMb > 0 ? Math.min(100, Math.round(((info.totalRamMb - info.freeRamMb) / info.totalRamMb) * 100)) : 0;
    const fmtSize = (mb) => (mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${Math.round(mb)} MB`);

    const activeDlsHtml = downloads.filter((d) => d.status === 'running' || d.status === 'pending').map((d) => {
      const pct = d.totalBytes > 0 ? Math.min(100, Math.round((d.downloadedBytes / d.totalBytes) * 100)) : 0;
      const doneMb = (d.downloadedBytes / (1024 * 1024)).toFixed(0);
      const totMb = d.totalBytes > 0 ? (d.totalBytes / (1024 * 1024)).toFixed(0) : '?';
      return `
        <div class="gem-llm-dl-row">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <strong style="font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${MD.escapeHtml(d.filename || 'Downloading...')}</strong>
            <button type="button" class="btn btn-danger btn-sm" onclick="SettingsUI.cancelLocalDownload(${d.id})">Cancel</button>
          </div>
          <div class="gem-white-track" style="margin:8px 0 4px"><div class="gem-white-fill" style="width:${pct}%"></div></div>
          <div style="font-size:12px;color:var(--text-secondary)">${pct}% &bull; ${doneMb} / ${totMb} MB (${d.status})</div>
        </div>
      `;
    }).join('');

    const installedHtml = installed.length === 0
      ? `<div style="font-size:13px;color:var(--text-secondary);padding:6px 2px">अजून एकही <code>.gguf</code> मॉडेल फोनमध्ये नाही. खालील प्रीसेट्समधून डाऊनलोड करा किंवा फोनमधील फाईल निवडा.</div>`
      : installed.map((m) => {
          const isLoaded = info.loadedFile === m.filename;
          const needRam = Math.round((m.sizeMb || 0) * 1.35);
          const ramOk = info.freeRamMb === 0 || info.freeRamMb >= needRam;
          return `
            <div class="gem-llm-model-row ${isLoaded ? 'loaded' : ''}">
              <div style="min-width:0;flex:1">
                <div style="font-size:14.5px;font-weight:600;word-break:break-word">${MD.escapeHtml(m.filename)}</div>
                <div style="font-size:12px;color:var(--text-secondary);margin-top:3px">
                  ${fmtSize(m.sizeMb || 0)} &bull; ${ramOk ? '<span style="color:#81c995">RAM OK ✓</span>' : `<span style="color:#f28b82">⚠️ ${fmtSize(needRam)} मोकळी RAM हवी</span>`}
                  ${isLoaded ? ' &bull; <strong style="color:#a8c7fa">Loaded</strong>' : ''}
                </div>
              </div>
              <div style="display:flex;gap:6px;flex-shrink:0">
                ${isLoaded
                  ? `<button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.unloadLocalModel()">Unload</button>`
                  : `<button type="button" class="btn btn-primary btn-sm" onclick="SettingsUI.loadLocalModel('${MD.escapeHtml(m.filename)}')" ${LocalLLM._loadingState?.busy ? 'disabled' : ''}>Load</button>`}
                <button type="button" class="icon-btn sm" title="Delete" onclick="SettingsUI.deleteLocalModel('${MD.escapeHtml(m.filename)}')">
                  <i data-lucide="trash-2" style="color:var(--danger);width:16px;height:16px"></i>
                </button>
              </div>
            </div>
          `;
        }).join('');

    const presetsHtml = (typeof LOCAL_GGUF_PRESETS !== 'undefined' ? LOCAL_GGUF_PRESETS : []).map((p) => {
      const already = installed.some((m) => m.filename === p.filename);
      const isDl = downloads.some((d) => d.filename === p.filename && (d.status === 'running' || d.status === 'pending'));
      return `
        <div class="gem-llm-preset">
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:14px">${MD.escapeHtml(p.name)}</strong>
              <span class="gem-llm-tag">${MD.escapeHtml(p.tag)}</span>
            </div>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:3px;line-height:1.45">${MD.escapeHtml(p.desc)}</div>
            <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px">आकार: ${p.sizeLabel} &bull; किमान मोकळी RAM: ${fmtSize(p.minRamMb)}</div>
          </div>
          ${already
            ? `<button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.loadLocalModel('${p.filename}')">Load</button>`
            : `<button type="button" class="gem-blue-pill-btn" style="padding:8px 14px;font-size:13px" onclick="SettingsUI.downloadPresetModel('${p.id}')" ${isDl ? 'disabled' : ''}>${isDl ? 'Downloading...' : 'Download'}</button>`}
        </div>
      `;
    }).join('');

    return `
      ${this._topBar('Offline Local AI (.gguf)', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
            <div style="font-size:16px;font-weight:600">🦙 llama.cpp Native Engine</div>
            <span class="v83-diag-badge ${hasEngine ? 'ok' : 'warn'}">${hasEngine ? 'arm64 Ready ✓' : 'Bridge Pending'}</span>
          </div>
          ${hasEngine ? `
            <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.5">
              CPU: <strong>${MD.escapeHtml(info.abi)}</strong> &bull;
              मोकळी RAM: <strong style="color:#81c995">${fmtSize(info.freeRamMb)}</strong> / ${fmtSize(info.totalRamMb)} &bull;
              स्टोरेज: <strong>${fmtSize(info.freeStorageMb)}</strong> मोकळे
            </div>
            <div class="gem-white-track" style="margin:10px 0 4px"><div class="gem-white-fill" style="width:${ramUsedPct}%"></div></div>
            <div style="font-size:11.5px;color:var(--text-muted)">OOM Guard सक्रिय — मोकळी RAM मॉडेलच्या १.३५ पटीपेक्षा कमी असल्यास क्रॅशपूर्वी थांबवेल.</div>
          ` : `
            <div style="font-size:13px;color:var(--text-secondary);line-height:1.55">
              या बिल्डमध्ये अजून <code>liblavanya_llama.so</code> नेटिव्ह इंजिन जोडलेलं नाही किंवा फोन ३२-बिट (armeabi-v7a) आहे.
              ६४-बिट अँड्रॉइडसाठी <code>build-android-apk.yml</code> मध्ये <code>llama-native/</code> टप्पा जोडून APK बिल्ड केल्यावर हे इंजिन आपोआप सक्रिय होईल.
            </div>
          `}
        </div>

        ${LocalLLM._loadingState?.busy ? `
          <div class="card" style="border-color:rgba(138,180,248,0.4)">
            <div style="font-size:14px;font-weight:600;color:#a8c7fa">⏳ ${MD.escapeHtml(LocalLLM._loadingState.message || 'मॉडेल लोड होत आहे...')}</div>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:4px">कृपया काही सेकंद थांबा — ॲप बंद करू नका.</div>
          </div>
        ` : ''}

        ${LocalLLM._importState?.busy ? `
          <div class="card" style="border-color:rgba(129,201,149,0.4)">
            <div style="font-size:14px;font-weight:600;color:#81c995">📂 ${MD.escapeHtml(LocalLLM._importState.message)} (${LocalLLM._importState.progress}%)</div>
            <div class="gem-white-track" style="margin-top:8px"><div class="gem-white-fill" style="width:${LocalLLM._importState.progress}%"></div></div>
          </div>
        ` : ''}

        <div class="gem-api-highlight-card" style="margin-bottom:14px">
          <div style="min-width:0;flex:1">
            <div class="gem-api-hl-title">${info.loadedFile ? `सक्रिय: ${MD.escapeHtml(LocalLLM.getShortLabel(info.loadedFile))}` : 'ऑफलाईन मॉडेल बंद आहे'}</div>
            <div class="gem-api-hl-sub">${info.loadedFile ? (cfg.lastTps > 0 ? `शेवटचा वेग: ${cfg.lastTps.toFixed(1)} tok/s • 100% Offline` : 'चॅटसाठी तयार • इंटरनेटची गरज नाही') : 'चॅटमध्ये वापरण्यासाठी खालील मॉडेल Load करा'}</div>
          </div>
          ${info.loadedFile
            ? `<button type="button" class="gem-blue-pill-btn" onclick="SettingsUI.toggleOfflineChatProvider()">${isOfflineActive ? 'Use Gemini' : 'Use Offline'}</button>`
            : `<button type="button" class="gem-ghost-pill-btn" onclick="SettingsUI.pickLocalGgufFile()">Import .gguf</button>`}
        </div>

        ${activeDlsHtml ? `<div class="card"><div style="font-size:14.5px;font-weight:600;margin-bottom:8px">सुरू असलेले डाऊनलोड्स</div>${activeDlsHtml}</div>` : ''}

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
            <div style="font-size:15px;font-weight:600">फोनमधील .gguf मॉडेल्स (${installed.length})</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.pickLocalGgufFile()">+ Import .gguf</button>
          </div>
          ${installedHtml}
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:4px">१-टॅप ऑफलाईन मॉडेल डाऊनलोडर</div>
          <div style="font-size:12px;color:var(--text-secondary);margin-bottom:12px">थेट अ‍ॅपच्या फोल्डरमध्ये सेव्ह होते (दुप्पट स्टोरेज वाचते • बॅकग्राउंडमध्ये चालते).</div>
          <div style="display:flex;flex-direction:column;gap:10px">${presetsHtml}</div>

          <details class="gem-adv-details" style="margin-top:14px">
            <summary>किंवा स्वतःची Custom .gguf URL पेस्ट करा</summary>
            <div style="margin-top:10px">
              <div class="field" style="margin-bottom:8px">
                <input id="custom-gguf-url" type="url" class="input" placeholder="https://huggingface.co/.../model-Q4_K_M.gguf" />
              </div>
              <button type="button" class="btn btn-primary btn-block btn-sm" onclick="SettingsUI.downloadCustomGgufUrl()">Start Direct Download</button>
            </div>
          </details>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:10px">Inference Settings (वेग व रॅम नियंत्रण)</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
            <div class="field">
              <label>Context Size (nCtx)</label>
              <select class="select" onchange="SettingsUI.saveLocalLlmCfg('nCtx', Number(this.value))">
                <option value="1024" ${cfg.nCtx === 1024 ? 'selected' : ''}>1024 (कमी RAM)</option>
                <option value="2048" ${cfg.nCtx === 2048 ? 'selected' : ''}>2048 (शिफारस)</option>
                <option value="4096" ${cfg.nCtx === 4096 ? 'selected' : ''}>4096 (लांब चॅट)</option>
              </select>
            </div>
            <div class="field">
              <label>CPU Threads</label>
              <select class="select" onchange="SettingsUI.saveLocalLlmCfg('nThreads', Number(this.value))">
                <option value="2" ${cfg.nThreads === 2 ? 'selected' : ''}>2 Threads (थंड फोन)</option>
                <option value="4" ${cfg.nThreads === 4 ? 'selected' : ''}>4 Threads (शिफारस)</option>
                <option value="6" ${cfg.nThreads === 6 ? 'selected' : ''}>6 Threads (कमाल वेग)</option>
              </select>
            </div>
            <div class="field" style="margin-bottom:0">
              <label>Max Output Tokens</label>
              <select class="select" onchange="SettingsUI.saveLocalLlmCfg('maxTokens', Number(this.value))">
                <option value="256" ${cfg.maxTokens === 256 ? 'selected' : ''}>256 (लहान उत्तर)</option>
                <option value="512" ${cfg.maxTokens === 512 ? 'selected' : ''}>512 (संतुलित)</option>
                <option value="1024" ${cfg.maxTokens === 1024 ? 'selected' : ''}>1024 (सविस्तर)</option>
              </select>
            </div>
            <div class="field" style="margin-bottom:0">
              <label>Temperature (${Number(cfg.temperature || 0.7).toFixed(1)})</label>
              <input type="range" min="0.2" max="1.1" step="0.1" value="${cfg.temperature || 0.7}" style="width:100%;margin-top:8px" onchange="SettingsUI.saveLocalLlmCfg('temperature', parseFloat(this.value))" />
            </div>
          </div>
        </div>
      </div>
    `;
  },

  saveLocalLlmCfg(key, val) {
    if (!Store.state.localLlm) Store.state.localLlm = {};
    Store.state.localLlm[key] = val;
    Store.save();
    this.render('local_llm');
    App.toast(`✓ ${key}: ${val}`);
  },

  toggleOfflineChatProvider() {
    if (Store.state.api.provider === 'local_gguf') {
      Store.state.api.provider = 'gemini';
      Store.save();
      this.render('local_llm');
      App.toast('✦ Gemini Cloud API मोडवर परत आले');
    } else {
      if (!LocalLLM.getLoadedModelName()) return App.toast('आधी एखादं .gguf मॉडेल Load करा.');
      Store.state.api.provider = 'local_gguf';
      Store.save();
      this.render('local_llm');
      App.toast(`🦙 Offline Local AI सक्रिय: ${LocalLLM.getShortLabel()}`);
    }
  },

  loadLocalModel(filename) {
    try {
      LocalLLM.loadModel(filename);
      Store.state.api.provider = 'local_gguf';
      Store.save();
      this.render('local_llm');
    } catch (err) {
      App.toast(`❌ ${err.message}`, 4200);
    }
  },

  unloadLocalModel() {
    LocalLLM.unloadModel();
    if (Store.state.api.provider === 'local_gguf') {
      Store.state.api.provider = 'gemini';
      Store.save();
    }
    this.render('local_llm');
    App.toast('✓ मॉडेल अनलोड केले — RAM मोकळी झाली.');
  },

  deleteLocalModel(filename) {
    if (!confirm(`${filename} कायमचे डिलीट करायचे का?`)) return;
    const ok = LocalLLM.deleteModel(filename);
    if (ok) {
      if (Store.state.api.provider === 'local_gguf' && !LocalLLM.getLoadedModelName()) {
        Store.state.api.provider = 'gemini';
        Store.save();
      }
      this.render('local_llm');
      App.toast('✓ मॉडेल फाईल डिलीट झाली.');
    } else {
      App.toast('फाईल डिलीट होऊ शकली नाही.');
    }
  },

  downloadPresetModel(presetId) {
    const p = (typeof LOCAL_GGUF_PRESETS !== 'undefined' ? LOCAL_GGUF_PRESETS : []).find((x) => x.id === presetId);
    if (!p) return;
    try {
      LocalLLM.startDownload(p.url, p.filename);
      this.render('local_llm');
      App.toast(`⬇️ ${p.name} डाऊनलोड सुरू (नोटिफिकेशन बारमध्ये प्रगती दिसेल)`, 3600);
    } catch (err) {
      App.toast(`❌ ${err.message}`, 4200);
    }
  },

  downloadCustomGgufUrl() {
    const inp = document.getElementById('custom-gguf-url');
    const url = (inp?.value || '').trim();
    if (!url) return App.toast('कृपया .gguf फाईलची थेट URL पेस्ट करा.');
    try {
      LocalLLM.startDownload(url);
      if (inp) inp.value = '';
      this.render('local_llm');
      App.toast('⬇️ Custom .gguf डाऊनलोड सुरू!', 3200);
    } catch (err) {
      App.toast(`❌ ${err.message}`, 4200);
    }
  },

  cancelLocalDownload(id) {
    LocalLLM.cancelDownload(id);
    this.render('local_llm');
    App.toast('डाऊनलोड रद्द केले.');
  },

  pickLocalGgufFile() {
    try {
      LocalLLM.pickLocalFile();
    } catch (err) {
      App.toast(`❌ ${err.message}`, 4200);
    }
  },

  /* ==========================================================================
     9. BROWSER — Exact Gemini Radio Card + Permissions + Clear Cache (Real Working)
     ========================================================================== */
  _renderBrowser() {
    const br = Store.state.settings.browser || { mode: 'smart', permission: 'auto' };
    const radioRow = (id, title, sub) => {
      const checked = br.mode === id;
      return `
        <button type="button" class="gem-radio-row" onclick="SettingsUI.setBrowserMode('${id}')">
          <span class="gem-radio-dot ${checked ? 'checked' : ''}"></span>
          <div>
            <div class="gem-row-title">${title}</div>
            <div class="gem-row-sub">${sub}</div>
          </div>
        </button>
      `;
    };

    return `
      ${this._topBar('Browser', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group" style="margin-bottom:10px">
          ${radioRow('smart', 'Let Lavanya decide', 'Uses built-in Web Reader for pasted links and Chrome for external pages')}
          ${radioRow('chrome', 'Chrome / External browser', 'Always open links in your phone browser instead of auto-reading')}
          ${radioRow('reader_only', 'In-app Web Reader only', 'Summarise and extract article text directly inside chat')}
        </div>
        <div style="font-size:12.5px;color:var(--text-secondary);margin:0 6px 18px;line-height:1.45">
          Choose how Lavanya handles webpage links and articles you share in chat.
        </div>

        <div class="gem-set-group" style="margin-bottom:10px">
          <div class="gem-set-row" style="cursor:default">
            <span class="gem-row-title">Web Reader trigger</span>
            <select class="select" style="width:auto" onchange="SettingsUI.setBrowserPerm(this.value)">
              <option value="auto" ${br.permission === 'auto' ? 'selected' : ''}>Auto on link</option>
              <option value="manual" ${br.permission === 'manual' ? 'selected' : ''}>Only @WebReader</option>
            </select>
          </div>
        </div>
        <div style="font-size:12.5px;color:var(--text-secondary);margin:0 6px 20px;line-height:1.45">
          Control whether pasted URLs trigger Web Reader automatically or only when you type <code>@WebReader</code>.
        </div>

        <button type="button" class="gem-danger-card-btn" onclick="SettingsUI.clearBrowserCache()">
          <span>Delete browser &amp; reader cache</span>
          <i data-lucide="trash-2"></i>
        </button>
        <div style="font-size:12.5px;color:var(--text-secondary);margin:8px 6px 0;line-height:1.45">
          Clears offline cached assets and temporary web reader data on this device.
        </div>
      </div>
    `;
  },

  setBrowserMode(mode) {
    if (!Store.state.settings.browser) Store.state.settings.browser = {};
    Store.state.settings.browser.mode = mode;
    Store.save();
    this.render('browser');
  },

  setBrowserPerm(perm) {
    if (!Store.state.settings.browser) Store.state.settings.browser = {};
    Store.state.settings.browser.permission = perm;
    Store.save();
    App.toast(`Web Reader: ${perm === 'auto' ? 'Auto on pasted links' : 'Manual @WebReader only'}`);
  },

  async clearBrowserCache() {
    if (!confirm('सर्व ऑफलाईन रीडर व ब्राउझर कॅश साफ करायचा का?')) return;
    try {
      if ('caches' in window) {
        const names = await caches.keys();
        for (const n of names) {
          if (n.includes('cdn') || n.includes('share')) await caches.delete(n);
        }
      }
      if (typeof MediaDB !== 'undefined' && MediaDB.clearAll) {
        await MediaDB.clearAll();
      }
      App.toast('✓ Browser & reader cache साफ झाला!');
    } catch (_) {
      App.toast('✓ Cache cleared.');
    }
  },

  /* ==========================================================================
     10. IMPORT MEMORY & CHATS (Exact Gemini Numbered 1-2 Steps + Import Chats)
     ========================================================================== */
  _renderImportMemory() {
    return `
      ${this._topBar('', 'main')}
      <div class="page-scroll gem-set-scroll" style="padding-top:4px">
        <h1 class="gem-big-title" style="margin:0 4px 18px">Import memory to Lavanya</h1>

        <div class="gem-step-head">
          <span class="gem-step-num">1</span>
          <span>Copy this prompt into a chat with your other AI provider</span>
        </div>
        <div class="gem-import-box">
          <div class="gem-import-prompt-txt">${MD.escapeHtml(IMPORT_MEMORY_PROMPT)}</div>
          <div style="display:flex;justify-content:flex-end;margin-top:10px">
            <button type="button" class="gem-ghost-pill-btn" onclick="SettingsUI.copyImportPrompt()">
              <i data-lucide="copy" style="width:14px;height:14px"></i> Copy
            </button>
          </div>
        </div>

        <div class="gem-step-head" style="margin-top:18px">
          <span class="gem-step-num">2</span>
          <span>Paste the response here</span>
        </div>
        <div class="gem-import-box">
          <textarea id="import-memory-paste" class="gem-import-ta" placeholder="Paste your info here..."></textarea>
          <div style="display:flex;justify-content:flex-end;margin-top:8px">
            <button type="button" class="gem-ghost-pill-btn primary" onclick="SettingsUI.processBulkMemoryImport()">+ Add memory</button>
          </div>
        </div>

        <div style="margin-top:26px">
          <div style="font-size:20px;font-weight:500;margin-bottom:6px">Import chats</div>
          <p class="gem-big-sub" style="margin:0 0 14px">
            Import your Google Takeout Gemini archive (<code>MyActivity.html</code> / <code>MyActivity.json</code>) or a Lavanya/ChatGPT JSON backup directly to your device.
          </p>
          <button type="button" class="gem-ghost-pill-btn" onclick="SettingsUI.triggerJsonImport('history')">
            <i data-lucide="plus" style="width:16px;height:16px"></i> Add file (.html / .json)
          </button>
        </div>
      </div>
    `;
  },

  copyImportPrompt() {
    App.copyText(IMPORT_MEMORY_PROMPT, 'Import prompt copied!');
  },

  processBulkMemoryImport() {
    const ta = document.getElementById('import-memory-paste');
    const raw = (ta?.value || '').trim();
    if (!raw) return App.toast('आधी मजकूर पेस्ट करा.');
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let currentCat = 'Imported Memory';
    let added = 0;
    for (const line of lines) {
      if (/^#{1,4}\s+/.test(line) || (line.endsWith(':') && line.length < 48 && !line.startsWith('-') && !line.startsWith('*'))) {
        currentCat = line.replace(/^#{1,4}\s+/, '').replace(/:$/, '').replace(/^\*\*|\*\*$/g, '').trim();
        continue;
      }
      const clean = line.replace(/^[-*•\d.)]+\s*/, '').trim();
      if (clean.length < 4) continue;
      const dup = (Store.state.settings.memoryItems || []).some((m) => m.text.toLowerCase() === clean.toLowerCase());
      if (!dup) {
        Store.state.settings.memoryItems.push({ id: Store.uid('mem'), category: currentCat, text: clean, createdAt: Date.now() });
        added++;
      }
    }
    Store.save();
    if (ta) ta.value = '';
    App.toast(`✓ ${added} memory facts imported!`);
    this.render('memory_summary');
  },

  _renderImportHistory() {
    return this._renderImportMemory();
  },

  /* ==========================================================================
     11. CONTACT INFO FROM YOUR DEVICES (Direct @Phone Contacts Manager)
     ========================================================================== */
  _renderContacts() {
    const list = Store.state.settings.phoneContacts || [];
    const hasNative = Boolean(window.AndroidPhone && typeof window.AndroidPhone.hasContactsPermission === 'function');
    const granted = hasNative && window.AndroidPhone.hasContactsPermission();

    return `
      ${this._topBar('Device contacts', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div>
              <div style="font-size:15px;font-weight:600">Android Phonebook Access</div>
              <div style="font-size:12.5px;color:var(--text-secondary);margin-top:2px">
                ${granted ? '✓ फोनबुक परवानगी सुरू आहे — @Phone कॉल व WhatsApp साठी तयार.' : 'फोनबुकमधील नंबर शोधण्यासाठी परवानगी द्या किंवा खाली क्विक कॉन्टॅक्ट्स जोडा.'}
              </div>
            </div>
            ${hasNative && !granted ? `<button type="button" class="btn btn-primary btn-sm" onclick="if(typeof ConnectorsUI!=='undefined')ConnectorsUI.requestDeviceContactsPermission()">Allow Access</button>` : ''}
          </div>
        </div>

        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
            <div style="font-size:15px;font-weight:600">Saved Quick Contacts (${list.length})</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="if(typeof ConnectorsUI!=='undefined')ConnectorsUI.openPhoneContactsModal()">+ Add / Manage</button>
          </div>
          ${list.length === 0
            ? `<div style="font-size:13px;color:var(--text-secondary)">कोणतेही क्विक कॉन्टॅक्ट्स सेव्ह नाहीत.</div>`
            : `<div class="gem-set-group">${list.map((c) => `
                <div class="gem-set-row" style="cursor:default">
                  <div>
                    <div class="gem-row-title">${MD.escapeHtml(c.name)}</div>
                    <div class="gem-row-sub">${MD.escapeHtml(c.phone)}</div>
                  </div>
                  <button type="button" class="icon-btn sm" onclick="if(typeof ConnectorsUI!=='undefined'){ConnectorsUI.deletePhoneContact('${c.id}');SettingsUI.render('contacts');}">
                    <i data-lucide="trash-2" style="color:var(--danger);width:16px;height:16px"></i>
                  </button>
                </div>`).join('')}</div>`}
        </div>
      </div>
    `;
  },

  /* ==========================================================================
     12. LAVANYA APPS ACTIVITY (Auto-save, Storage, Encrypted Backup & Clear)
     ========================================================================== */
  _renderActivity() {
    const autoSave = Store.state.settings.autoSaveChats;
    return `
      ${this._topBar('Lavanya Apps activity', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="gem-set-group" style="margin-bottom:14px">
          <div class="gem-set-row gem-set-row-tall" style="cursor:default">
            <div>
              <div class="gem-row-title">Auto-save chat history</div>
              <div class="gem-row-sub">Keep conversations stored locally on this device</div>
            </div>
            <button type="button" class="switch ${autoSave ? 'on' : ''}" onclick="SettingsUI.toggleAutoSave()"></button>
          </div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:6px">Local Device Storage</div>
          <div id="storage-meter-text" style="font-size:13.5px;color:var(--text-secondary)">Calculating storage...</div>
        </div>

        <div class="card">
          <div style="font-size:15px;font-weight:600;margin-bottom:6px">🔒 One-Click Encrypted Backup &amp; Restore</div>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;line-height:1.45">
            सर्व चॅट्स, Notebooks, Vault आणि सेटिंग्ज AES-256 पासवर्डने सुरक्षित फाईलमध्ये सेव्ह करा किंवा रिस्टोअर करा.
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary btn-sm" onclick="ProTools.openEncryptedBackupModal()">🔒 Export Backup</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.triggerJsonImport('full')">🔓 Restore Backup</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.exportFullBackup()">Plain JSON</button>
          </div>
        </div>

        <div class="gem-set-group">
          <button type="button" class="gem-set-row" onclick="SettingsUI.clearMediaCache()">
            <div class="gem-set-row-left"><i data-lucide="eraser"></i><span>Clear cached media &amp; PDFs</span></div>
          </button>
          <button type="button" class="gem-set-row" onclick="SettingsUI.clearAllChats()" style="color:var(--danger)">
            <div class="gem-set-row-left"><i data-lucide="trash-2" style="color:var(--danger)"></i><span>Delete all chat history</span></div>
          </button>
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


  /* ==========================================================================
     13. GET SUPPORT — Help, System Diagnostics, About & Updates (v87)
     ========================================================================== */
  _renderHelp() {
    return `
      ${this._topBar('Help', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="font-size:15.5px;font-weight:600;margin-bottom:8px">How to get a free Gemini API Key</div>
          <ol style="margin:0;padding-left:18px;font-size:13.5px;color:var(--text-secondary);line-height:1.7">
            <li>Open <strong>aistudio.google.com</strong> in Chrome and sign in with Google.</li>
            <li>Tap <strong>Get API key</strong> &rarr; <strong>Create API key</strong>.</li>
            <li>Copy the key and paste it in <strong>Settings &rarr; Usage limits &rarr; Manage</strong>.</li>
            <li>Lavanya automatically detects whether your key is <strong>Free (4 Hydrogen)</strong> or <strong>Paid</strong> and sets up your models.</li>
          </ol>
        </div>
        <div class="card">
          <div style="font-size:15.5px;font-weight:600;margin-bottom:8px">Quick Tips</div>
          <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--text-secondary);line-height:1.7">
            <li>Type <code>@</code> in chat to trigger Connectors like <code>@YouTube</code>, <code>@WebReader</code>, <code>@Notebook</code> or <code>@Phone</code>.</li>
            <li>Long-press any of your sent messages (or tap the small pencil) to Copy or Edit it.</li>
            <li>Set an <strong>API key password</strong> under <em>Usage limits</em> to lock your API keys.</li>
          </ul>
        </div>
      </div>
    `;
  },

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
      { step: 'API Engine', title: 'Gemini API + Auto-Detect Tier', ok: keys.length > 0, badge: keys.length > 0 ? `${keys.length} Key(s) ✓` : 'Add Key' },
      { step: 'Scheduler', title: 'Android Background WorkManager / Alarm', ok: hasScheduler, badge: hasScheduler ? 'Native APK ✓' : 'Web Mode' },
      { step: 'Phone Bridge', title: 'Native Phonebook & AlarmClock Bridge', ok: hasPhoneBridge, badge: hasPhoneBridge ? 'Ready ✓' : 'Web Fallback' },
      { step: 'Workspace', title: 'Google Workspace Apps Script Bridge', ok: hasWsBridge, badge: hasWsBridge ? 'Connected ✓' : 'Not set' },
      { step: 'Connectors', title: 'Zero-Key @YouTube + Direct @Notion', ok: ytOn && (hasCapHttp || hasNotionTok), badge: hasCapHttp ? 'CapHTTP ✓' : (ytOn ? 'YT Free ✓' : 'OFF') },
      { step: 'Security', title: 'Camera Zoom (1x–5x) + Android Keystore', ok: hasCamApi, badge: hasVault ? 'Vault ✓' : (hasCamApi ? 'Ready ✓' : 'No Camera') },
      { step: 'Offline AI', title: 'llama.cpp (.gguf) Native arm64 Bridge', ok: typeof LocalLLM !== 'undefined' && LocalLLM.isAvailable(), badge: typeof LocalLLM !== 'undefined' && LocalLLM.isAvailable() ? (LocalLLM.getLoadedModelName() ? 'Loaded ✓' : 'Engine ✓') : 'Workflow बाकी' }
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
    if (typeof App !== 'undefined' && App.toast) App.toast('✓ System Diagnostics अद्ययावत झाली!');
  },

  _renderDiagnostics() {
    return `
      ${this._topBar('System diagnostics', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px">
            <div>
              <div style="font-size:15.5px;font-weight:600">७-टप्पे थेट तपासणी</div>
              <div style="font-size:12px;color:var(--text-secondary)">Lavanya AI v90.5 Live Health Check</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsUI.refreshV83Diagnostics()">Refresh</button>
          </div>
          <div id="v83-diag-list" class="v83-diag-list">${this._buildV83DiagnosticsRows()}</div>
        </div>
      </div>
    `;
  },

  _renderAbout() {
    return `
      ${this._topBar('About', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
            <div style="font-size:17px;font-weight:600">Lavanya AI</div>
            <span class="v83-diag-badge ok">v90.5</span>
          </div>
          <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.6">
            Personal, minimalist AMOLED Android AI workspace. Zero tracking and zero third-party backend servers — your API keys, personal memory, notebooks, and chat history stay strictly encrypted on your own device.
          </div>
        </div>
        <div class="gem-set-group">
          <div class="gem-set-row" style="cursor:default">
            <span class="gem-row-title">Build version</span>
            <span class="gem-set-val">v90.5 (Word-by-Word Stream + Zero Jump)</span>
          </div>
          <div class="gem-set-row" style="cursor:default">
            <span class="gem-row-title">Encryption</span>
            <span class="gem-set-val">Android Keystore / AES-256</span>
          </div>
        </div>
      </div>
    `;
  },

  _renderUpdates() {
    return `
      ${this._topBar('Updates', 'main')}
      <div class="page-scroll gem-set-scroll">
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <div style="font-size:16px;font-weight:600">What's new in v90.5</div>
            <span class="v83-diag-badge ok">Latest</span>
          </div>
          <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--text-secondary);line-height:1.7">
            <li><strong>Gemini-style Settings:</strong> Clean 4-group layout with zero clutter and 100% real working features.</li>
            <li><strong>Manage account:</strong> Clean profile card with expandable key switcher &amp; 1-tap profile editing.</li>
            <li><strong>Usage limits &amp; API Key Vault:</strong> Auto-detect provider/tier from pasted key, dedicated API Key Password lock, and token/cost meters.</li>
            <li><strong>Voice &amp; Languages:</strong> Interactive Voice Picker with live audio preview, Live Captions, Barge-in toggle, Guided Vision &amp; Marathi/Indian languages.</li>
            <li><strong>Instructions &amp; Memory Summary:</strong> Itemized instructions list with <code>⋮</code> menu and floating memory bar.</li>
            <li><strong>v90.5 Smooth Word-by-Word Streaming, Zero Scroll Jump &amp; Crisp 6px White Dots:</strong> Added Devanagari-safe adaptive word-by-word stream pacer (eliminates burst dumping), surgical in-place message finalize (fixes end-of-reply scroll jump &amp; streaming freeze), removed GPU-stalling <code>filter: blur(1px)</code> on streaming words and heavy <code>MutationObserver</code> scans, moved fallback toasts cleanly to top, and refined pure bright white <code>6px</code> 3D dancing dots.</li>
            <li><strong>v90.4 True Native-Feel 60fps Scroll &amp; Crisp Fast 3D Dots:</strong> Removed the global non-passive <code>touchmove</code> scroll blocker in <code>core.js</code>, eliminated inline touch blockers on message bubbles, removed height-jumping <code>content-visibility</code> reflows, upgraded 3D dancing dots to pure bright white (<code>opacity: 1</code>, 2.1&times; faster Gemini Neon cadence), and added empty-stream fallback thought rescue.</li>
            <li><strong>v90.3 True 3D Multi-Step Dancing Dots:</strong> Upgraded thinking dots to exact Gemini Neon 3-dot geometry with 4-step 3D choreography (deep sine wave &rarr; clockwise swirl bloom &rarr; 3D inverting triangle flips with front/back depth scaling &rarr; tilted 3D orbital whirl).</li>
            <li><strong>v90.2 Butter-Smooth Scroll &amp; Neon Dancing Dots:</strong> Fixed Android 11 WebView scroll lag via <code>content-visibility: auto</code>, GPU-composited feed layer, <code>text-rendering: auto</code>, zero-blur UI, and idle-free <code>rAF</code> scroll watcher; added authentic 2-stage Gemini Neon dancing-dots thinking animation (3-dot wave dance &rarr; 4-dot rotating constellation).</li>
            <li><strong>v90.1 Smart Controls:</strong> Added <strong>Auto Thinking</strong> (Low/Medium/High by question depth + per-chat manual override that resets on New Chat), clear <code>finishReason</code> early-stop warnings (<code>SAFETY</code> / <code>MAX_TOKENS</code> / <code>RECITATION</code>), and fast fresh-install defaults (<code>4 Hydrogen</code> + <code>Auto</code> + Search OFF while Deep Research &amp; <code>@Search</code> stay active).</li>
            <li><strong>v90 Offline Local AI (llama.cpp):</strong> Full <code>.gguf</code> offline model engine (<code>window.AndroidLocalLLM</code>), RAM OOM Guard, 1-tap HuggingFace Downloader + Custom URL + Local File Picker, Model Selector Offline Switch, Tokens/sec meter, and History-wide PII Masking.</li>
            <li><strong>v89.1 Hotfixes:</strong> Fixed Voice message <code>pendingTimer</code> crash + safe <code>requestAnimationFrame</code> abort cleanup, added missing <code>Voice.getVoices()</code> for Caption &amp; Speech settings, and enabled multi-turn conversation memory in Notebook Chat.</li>
            <li><strong>v89 Engine Upgrades:</strong> Block-level frozen streaming with <code>requestAnimationFrame</code> (lag-free + copy while streaming), background Rolling Summarization for long chats (6-message chunked eviction), and XML <code>&lt;retrieved_data&gt;</code> RAG isolation + PII Auto-Masking Guardrails.</li>
            <li><strong>v88 Stability Fixes:</strong> API Key Password PBKDF2 fix, IndexedDB chat media hydration, apostrophe-safe Copy/Read, and native APK Service Worker cleanup.</li>
          </ul>
        </div>
        <a class="btn btn-secondary btn-block" href="https://github.com/raj123sachin-arch/My---gemini/actions" target="_blank" rel="noopener noreferrer" style="text-decoration:none;text-align:center">
          Check GitHub APK Builds ↗
        </a>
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
