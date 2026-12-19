/* ============================================================================
   PART 1: Main Chat Engine, Model Selector, 7-Item Options Menu, Sidebar Chats,
   Live Camera (getUserMedia + Fallback), Strict Document Picker & Voice Input
   ============================================================================ */

const ChatUI = {
  pendingAttachments: [], // { id, name, kind: 'image'|'pdf'|'text', mimeType, dataUrl?, base64?, textContent? }
  isGenerating: false,
  streamingMsgId: null,
  abortController: null,
  chatFilter: 'all', // all | pinned | unread
  recognition: null,
  isRecording: false,
  mediaRecorder: null,
  audioStream: null,
  audioChunks: [],
  recStartTime: 0,
  recTimerId: null,
  recCancelled: false,
  cameraStream: null,
  cameraFacing: 'environment',
  activeToolMode: null, // null | 'images' | 'guided' | 'canvas'
  _imgStudioCategory: 'All',
  _imgStudioStyleId: null,
  _imgStudioAspect: '1:1',
  _imgStudioFormat: 'PNG',
  _imgStudioGenerating: false,
  _imgStudioResult: null, // { dataUrl, mimeType, ext, prompt, styleName, aspectRatio, mediaId }
  _imgThumbCache: {},
  _lavanyaSymbolUrl: null,
  _lavanyaSymbolLoading: false,
  _researchSourcesOn: true,
  _videoDuration: '5s',
  _videoAspect: '16:9',
  _videoResolution: '720p',
  _musicMode: 'clip',
  _musicFormat: 'mp3',
  _blobUrlCache: {},

  IMAGE_STUDIO_CATEGORIES: ['All', 'Style', 'Imagine', 'Creators', 'Portrait', 'Product'],

  IMAGE_STUDIO_STYLES: [
    { id: 'violet-edge', name: 'Violet edge', cat: 'Portrait', anim: 'violet-aura', prompt: 'moody dark studio portrait accented with vibrant neon violet and ultraviolet edge rim lighting, deep velvety shadows, sleek cyberpunk fashion vibe' },
    { id: 'steampunk', name: 'Steampunk', cat: 'Imagine', anim: 'warm-glow', prompt: 'intricate Victorian steampunk aesthetic, polished brass gears, copper clockwork mechanisms, warm tungsten glow, steam pipes, rich leather and mahogany textures' },
    { id: 'cinematic', name: 'Cinematic', cat: 'Creators', anim: '', prompt: 'widescreen cinematic film still, anamorphic lens flare, teal and orange color grading, dramatic atmospheric depth, 35mm Kodak film grain, movie director framing' },
    { id: 'laser-eyes', name: 'Laser eyes', cat: 'Imagine', anim: 'laser-sweep', prompt: 'dramatic portrait with glowing crimson energy laser beams radiating from eyes, cinematic dark atmosphere, electric sparks and rim light' },
    { id: 'enamel-pin', name: 'Enamel pin', cat: 'Product', anim: '', prompt: 'collectible hard enamel lapel pin badge design, glossy raised gold metal outlines, vibrant smooth enamel color fills, isolated on a clean dark felt display card' },
    { id: 'cyborg', name: 'Cyborg', cat: 'Imagine', anim: 'cyan-aura', prompt: 'sleek futuristic cyborg portrait, intricate brushed titanium mechanical plating, glowing cyan optical HUD lens, micro-circuitry details, sci-fi concept art' },
    { id: 'close-up', name: 'Close-up', cat: 'Portrait', anim: '', prompt: 'intimate macro close-up photography, razor-sharp focus on fine textures and eyes, soft creamy blurred background, natural catchlight, 100mm macro lens' },
    { id: 'lineup', name: 'Lineup', cat: 'Creators', anim: '', prompt: 'clean symmetrical lineup composition, neatly arranged subjects standing side-by-side in balanced spacing, crisp studio backdrop, editorial lookbook photography' },
    { id: 'sunrise', name: 'Sunrise', cat: 'Imagine', anim: 'warm-glow', prompt: 'bathed in golden hour sunrise light, warm amber and rose horizon rays, soft morning mist, luminous atmospheric glow, ultra-detailed photography' },
    { id: 'mythic-fighter', name: 'Mythic fighter', cat: 'Imagine', anim: '', prompt: 'epic mythic warrior hero in ornate ancient armor, glowing runes, dramatic rim lighting, volumetric embers and storm clouds, fantasy concept art masterpiece' },
    { id: 'soft-portrait', name: 'Soft portrait', cat: 'Portrait', anim: '', prompt: 'soft dreamy editorial portrait, gentle diffused window light, creamy shallow depth of field bokeh, natural skin tones, 85mm f/1.4 lens aesthetic' },
    { id: 'clones', name: 'Clones', cat: 'Creators', anim: '', prompt: 'creative multiple clones composition, same subject duplicated in dynamic synchronized poses across a clean architectural scene, seamless surreal photography' },
    { id: 'kaleidoscope', name: 'Kaleidoscope', cat: 'Style', anim: 'prism-sheen', prompt: 'hypnotic symmetrical kaleidoscope fractal art, intricate stained-glass geometry, iridescent jewel tones, radial mirror reflections, ultra crisp detail' },
    { id: 'hero-shot', name: 'Hero shot', cat: 'Product', anim: '', prompt: 'dramatic commercial product hero shot, low-angle monumental perspective, crisp studio rim lighting, subtle volumetric haze, sleek dark pedestal, 8k advertising photography' },
    { id: 'surreal', name: 'Surreal', cat: 'Imagine', anim: '', prompt: 'dreamlike surrealism fine art, impossible floating architecture, gravity-defying clouds and mirrors, poetic Salvador Dali inspired atmosphere, vivid clarity' },
    { id: 'colour-block', name: 'Colour block', cat: 'Style', anim: '', prompt: 'bold modern colour block graphic art, vibrant contrasting geometric planes in cobalt blue, vermilion red, ochre yellow and cream, crisp hard-edge studio lighting' },
    { id: 'zoom-out', name: 'Zoom out', cat: 'Creators', anim: '', prompt: 'expansive wide-angle zoom-out perspective revealing vast surrounding landscape and environment around the central subject, epic scale, ultra-wide 14mm lens' },
    { id: 'cross-stitch', name: 'Cross-stitch', cat: 'Style', anim: '', prompt: 'handcrafted cross-stitch embroidery textile art on woven Aida linen fabric, tactile colorful cotton thread X-stitches, cozy handmade craft aesthetic' },
    { id: 'salon', name: 'Salon', cat: 'Portrait', anim: '', prompt: 'high-end luxury hair and beauty salon editorial look, glossy styled hair, soft ring-light glow, clean modern salon mirror backdrop, magazine beauty photography' },
    { id: 'scale', name: 'Scale', cat: 'Imagine', anim: '', prompt: 'mind-bending giant vs miniature scale contrast, tiny human silhouette standing before colossal towering objects, dramatic atmospheric perspective, awe-inspiring composition' },
    { id: 'gothic-clay', name: 'Gothic clay', cat: 'Style', anim: '', prompt: 'dark whimsical Gothic stop-motion claymation sculpture, handcrafted polymer clay textures with subtle fingerprints, moody Tim Burton inspired shadows and moonlight' },
    { id: 'clean', name: 'Clean', cat: 'Product', anim: '', prompt: 'ultra-clean minimalist studio aesthetic, soft seamless off-white backdrop, gentle natural shadows, balanced negative space, Apple-style industrial product photography' },
    { id: 'technicolour', name: 'Technicolour', cat: 'Style', anim: '', prompt: '1950s classic three-strip Technicolour cinema aesthetic, hyper-saturated emerald greens, ruby reds and sapphire blues, rich vintage Hollywood studio lighting' },
    { id: 'dynamite', name: 'Dynamite', cat: 'Creators', anim: 'warm-glow', prompt: 'high-energy explosive action shot, dynamic flying sparks, shockwave dust particles, dramatic freeze-frame motion, intense backlight and bold contrast' },
    { id: 'flat-lay', name: 'Flat lay', cat: 'Product', anim: '', prompt: 'overhead 90-degree flat lay photography, neatly organized curated items arranged in a harmonious grid on a matte textured surface, crisp soft daylight shadows' },
    { id: 'light-beams', name: 'Light beams', cat: 'Portrait', anim: 'prism-sheen', prompt: 'dramatic diagonal volumetric sunbeams and god rays cutting through atmospheric haze, glowing dust motes, chiaroscuro lighting, poetic fine art photography' },
    { id: 'oil-painting', name: 'Oil painting', cat: 'Style', anim: '', prompt: 'classic museum-grade oil painting on canvas, rich expressive impasto brushstrokes, luminous chiaroscuro lighting, warm gallery varnish texture, fine art masterpiece' },
    { id: 'runway', name: 'Runway', cat: 'Portrait', anim: '', prompt: 'Paris haute couture fashion runway photography, dramatic overhead spotlights, sleek reflective catwalk floor, editorial high-fashion pose, crisp 70-200mm telephoto lens' },
    { id: 'monochrome', name: 'Monochrome', cat: 'Portrait', anim: '', prompt: 'timeless black and white monochrome fine art photography, rich silver gelatin tonal range, deep blacks, luminous highlights, classic Leica M11 aesthetic' },
    { id: 'sketch', name: 'Sketch', cat: 'Style', anim: '', prompt: 'expressive hand-drawn graphite pencil and charcoal sketch on textured cream sketchbook paper, fine cross-hatching shading, architectural artist linework' },
    { id: 'moody', name: 'Moody', cat: 'Portrait', anim: '', prompt: 'atmospheric moody low-key photography, deep shadows, muted desaturated slate and amber tones, rain-slicked reflections, introspective emotional cinema feel' },
    { id: 'scrapbook', name: 'Scrapbook', cat: 'Creators', anim: '', prompt: 'creative mixed-media aesthetic scrapbook collage, Polaroid instant photo frames, torn kraft paper edges, washi tape strips, handwritten doodle stickers' },
    { id: 'materials', name: 'Materials', cat: 'Product', anim: '', prompt: 'tactile industrial material study showcase, brushed anodized aluminum, frosted glass, matte ceramic and natural walnut wood textures, crisp architectural studio light' },
    { id: 'lifestyle-shot', name: 'Lifestyle shot', cat: 'Product', anim: '', prompt: 'authentic sunlit lifestyle product photography in a warm modern living space, natural morning sunlight streaming across wooden table, organic lived-in editorial feel' },
    { id: 'old-cartoon', name: 'Old cartoon', cat: 'Style', anim: '', prompt: '1930s vintage rubber-hose ink-and-paint cartoon illustration, classic cel-shaded animation style, warm sepia cream paper background, expressive retro charm' },
    { id: 'film-burn', name: 'Film burn', cat: 'Creators', anim: 'warm-glow', prompt: 'analog 35mm film photography with authentic warm amber and crimson light leaks, organic film burn edge glow, nostalgic Kodak Portra 400 grain' }
  ],
  editingMsgIdx: null,
  homeTab: 'chat', // 'chat' | 'task'
  isTempChat: false,
  tempChat: null,
  _quickChips: [
    { id: 'translate', icon: '🌐', label: 'मराठीत भाषांतर करा', mode: 'prefix', prompt: 'याचा नैसर्गिक मराठीत भाषांतर कर:\n' },
    { id: 'letter', icon: '📝', label: 'अर्ज लिहा', mode: 'prefix', prompt: 'या विषयावर औपचारिक मराठी अर्ज लिहून दे: ' },
    { id: 'hisob', icon: '📒', label: 'आजचा हिशोब', mode: 'send', prompt: '@Hisob आजचा आणि या महिन्याचा पूर्ण हिशोब व चार्ट दाखव' },
    { id: 'summary', icon: '✨', label: 'सारांश द्या', mode: 'prefix', prompt: 'खालील मजकुराचा मुद्देसूद मराठी सारांश दे:\n' },
    { id: 'weather', icon: '☀️', label: 'नागपूर हवामान', mode: 'send', prompt: '@Weather नागपूरचं आजचं हवामान आणि पुढील ३ दिवसांचा अंदाज सांग' },
    { id: 'english', icon: '🗣️', label: 'इंग्रजी सुधारा', mode: 'prefix', prompt: 'हे इंग्रजी वाक्य नैसर्गिक आणि अचूक करून मराठीत समजावून सांग:\n' }
  ],
  _holdTimer: null,
  _suppressNextClick: false,

  init() {
    const photoIn = document.getElementById('input-photos');
    const camIn = document.getElementById('input-camera-fallback');
    const fileIn = document.getElementById('input-files');

    if (photoIn) photoIn.addEventListener('change', (e) => this.handleImageFiles(e.target.files, e.target));
    if (camIn) camIn.addEventListener('change', (e) => this.handleImageFiles(e.target.files, e.target));
    if (fileIn) fileIn.addEventListener('change', (e) => this.handleDocFiles(e.target.files, e.target));
    this._ensureLavanyaSymbol();

    this.renderSidebarChats();
  },

  getActiveChat() {
    if (this.isTempChat) return this.tempChat;
    if (!Store.state.activeChatId) return null;
    return Store.state.chats.find((c) => c.id === Store.state.activeChatId) || null;
  },

  getChatById(chatId = null) {
    if (chatId) return Store.state.chats.find((c) => c.id === chatId) || null;
    return this.getActiveChat();
  },

  toggleTempChat() {
    if (this.isGenerating) return App.toast('आधी चालू उत्तर पूर्ण होऊ दे.');
    this.isTempChat = !this.isTempChat;
    this.tempChat = null;
    this.pendingAttachments = [];
    this.activeToolMode = null;
    if (typeof ProTools !== 'undefined') ProTools.dismissEnhanceBar();
    this.editingMsgIdx = null;
    this._pinnedTurn = null;
    if (this.isTempChat) {
      Store.state.activeChatId = null;
    }
    this.render();
    this.renderSidebarChats();
  },

  useQuickChip(chipId) {
    const chip = (this._quickChips || []).find((c) => c.id === chipId);
    if (!chip) return;
    const inp = document.getElementById('chat-input');
    const existing = (inp?.value || '').trim();
    if (chip.mode === 'send') {
      this.sendMessage(chip.prompt);
      return;
    }
    if (existing) {
      this.sendMessage(chip.prompt + existing);
    } else if (inp) {
      inp.value = chip.prompt;
      this.autoGrow(inp);
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  },

  startNewChat(opts = {}) {
    if (this.abortController) {
      try { this.abortController.abort(); } catch (_) {}
      this.abortController = null;
    }
    this.isGenerating = false;
    this.streamingMsgId = null;
    this._liveThoughtHeadline = '';
    this._pinnedTurn = null;
    this.isTempChat = Boolean(opts.temp);
    this.tempChat = null;
    Store.state.activeChatId = null;
    this.pendingAttachments = [];
    this.editingMsgIdx = null;
    this.activeToolMode = opts.mode || null;
    this._pendingGemId = opts.gemId || null;
    this._pendingStylePrompt = opts.stylePrompt || null;
    this._homeGreeting = null;
    this._visibleMsgLimit = 30;
    if (typeof GeminiAPI !== 'undefined') GeminiAPI._sessionThinkingOverride = null;
    this.render();
    this.renderSidebarChats();
  },

  openChat(chatId) {
    const chat = Store.state.chats.find((c) => c.id === chatId);
    if (!chat) return;
    this.isTempChat = false;
    this.tempChat = null;
    chat.unread = false;
    Store.state.activeChatId = chatId;
    this.pendingAttachments = [];
    this.editingMsgIdx = null;
    this._pinnedTurn = null;
    this.isAutoScrollEnabled = true;
    this._userScrolledUp = false;
    this._isUserTouchingFeed = false;
    this._clearScrollTimers();
    this._visibleMsgLimit = 30;
    if (typeof GeminiAPI !== 'undefined') GeminiAPI._sessionThinkingOverride = null;
    this.activeToolMode = chat.mode || null;
    this._pendingGemId = chat.gemId || null;
    Store.save();
    this.renderSidebarChats();
    if (typeof App !== 'undefined' && App._pushHistory) App._pushHistory(`chat:${chatId}`);
    App.navigate('chat', null, { fromBack: true });
  },

  showMoreMessages() {
    const feed = document.getElementById('chat-feed');
    const prevHeight = feed ? feed.scrollHeight : 0;
    this._visibleMsgLimit = (this._visibleMsgLimit || 30) + 30;
    this.render();
    const feedAfter = document.getElementById('chat-feed');
    if (feedAfter && prevHeight > 0) {
      feedAfter.scrollTop = Math.max(0, feedAfter.scrollHeight - prevHeight);
    }
  },

  toggleSidebarSearch() {
    const wrap = document.getElementById('sidebar-search-wrap');
    const inp = document.getElementById('sidebar-search-input');
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden')) {
      if (Store.state.settings.sidebarChatsCollapsed) {
        Store.state.settings.sidebarChatsCollapsed = false;
        Store.save();
        this.renderSidebarChats();
      }
      inp.focus();
    } else {
      inp.value = '';
      this.renderSidebarChats();
    }
  },

  toggleSidebarChatsCollapse() {
    Store.state.settings.sidebarChatsCollapsed = !Store.state.settings.sidebarChatsCollapsed;
    Store.save();
    this.renderSidebarChats();
  },

  cycleChatFilter() {
    const order = ['all', 'pinned', 'unread'];
    this.chatFilter = order[(order.indexOf(this.chatFilter) + 1) % order.length];
    if (Store.state.settings.sidebarChatsCollapsed) {
      Store.state.settings.sidebarChatsCollapsed = false;
      Store.save();
    }
    const badge = document.getElementById('sidebar-filter-badge');
    if (this.chatFilter === 'all') {
      badge.classList.add('hidden');
    } else {
      badge.textContent = `Filter: ${this.chatFilter === 'pinned' ? 'Pinned' : 'Updated'}`;
      badge.classList.remove('hidden');
    }
    this.renderSidebarChats();
  },

  renderSidebarChats() {
    const list = document.getElementById('sidebar-chats-list');
    if (!list) return;
    const query = (document.getElementById('sidebar-search-input')?.value || '').trim().toLowerCase();
    const isCollapsed = Boolean(Store.state.settings.sidebarChatsCollapsed) && !query;
    const toggleBtn = document.getElementById('btn-sidebar-all-toggle');
    const badge = document.getElementById('sidebar-filter-badge');

    if (toggleBtn) {
      toggleBtn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
      toggleBtn.innerHTML = `<span>All</span><i data-lucide="${isCollapsed ? 'chevron-right' : 'chevron-down'}"></i>`;
    }
    if (isCollapsed) {
      list.classList.add('hidden');
      if (badge) badge.classList.add('hidden');
      App.refreshIcons();
      return;
    }
    list.classList.remove('hidden');
    if (badge && this.chatFilter !== 'all') badge.classList.remove('hidden');

    let chats = [...Store.state.chats];
    if (this.chatFilter === 'pinned') chats = chats.filter((c) => c.pinned);
    if (this.chatFilter === 'unread') chats = chats.filter((c) => c.unread);
    if (query) {
      chats = chats.filter((c) =>
        (c.title || '').toLowerCase().includes(query) ||
        (c.messages || []).some((m) => (m.text || '').toLowerCase().includes(query))
      );
    }

    chats.sort((a, b) => {
      if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

    if (chats.length === 0) {
      list.innerHTML = `<div style="padding:10px 12px;font-size:13px;color:var(--text-muted)">No chats yet</div>`;
      return;
    }

    if (!list._passiveHoldBound) {
      list._passiveHoldBound = true;
      list.addEventListener('touchstart', (ev) => {
        const item = ev.target && ev.target.closest ? ev.target.closest('.chat-list-item[data-chat-id]') : null;
        if (item) ChatUI._startChatHold(item.getAttribute('data-chat-id'), ev);
      }, { passive: true });
      const endHold = () => ChatUI._endChatHold();
      list.addEventListener('touchmove', endHold, { passive: true });
      list.addEventListener('touchend', endHold, { passive: true });
      list.addEventListener('touchcancel', endHold, { passive: true });
    }
    list.innerHTML = chats.map((c) => `
      <div class="chat-list-item ${c.id === Store.state.activeChatId ? 'active' : ''}"
           data-chat-id="${c.id}"
           onclick="ChatUI._handleSidebarChatClick('${c.id}')"
           oncontextmenu="ChatUI.openSidebarChatMenu('${c.id}', event)">
        <span class="chat-list-title">${MD.escapeHtml(c.title || 'Untitled chat')}</span>
        ${c.unread ? '<span class="blue-dot" title="Updated"></span>' : ''}
        ${c.pinned ? '<i data-lucide="pin" class="pin-icon"></i>' : ''}
      </div>
    `).join('');
    App.refreshIcons();
  },

  _startChatHold(chatId, e) {
    if (e?.target?.closest?.('.chat-item-more')) return;
    this._endChatHold();
    this._holdTimer = setTimeout(() => {
      this._holdTimer = null;
      this._suppressNextClick = true;
      try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) {}
      this.openSidebarChatMenu(chatId, null);
    }, 450);
  },

  _endChatHold() {
    if (this._holdTimer) {
      clearTimeout(this._holdTimer);
      this._holdTimer = null;
    }
  },

  _handleSidebarChatClick(chatId) {
    if (this._suppressNextClick) {
      this._suppressNextClick = false;
      return;
    }
    this.openChat(chatId);
  },

  openSidebarChatMenu(chatId, e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    this._endChatHold();
    const chat = this.getChatById(chatId);
    if (!chat) return;
    App.openSheet(`
      <div style="font-size:14.5px;font-weight:600;margin-bottom:10px;opacity:0.88;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
        ${MD.escapeHtml(chat.title || 'Untitled chat')}
      </div>
      <div class="sheet-list">
        <button class="sheet-row" onclick="ChatUI.actionShare('${chat.id}')">
          <div class="sheet-row-left">
            <i data-lucide="share-2"></i>
            <div class="sheet-row-title">Share conversation</div>
          </div>
        </button>
        <button class="sheet-row" onclick="ChatUI.actionPin('${chat.id}')">
          <div class="sheet-row-left">
            <i data-lucide="pin"></i>
            <div class="sheet-row-title">${chat.pinned ? 'Unpin' : 'Pin'}</div>
          </div>
        </button>
        <button class="sheet-row" onclick="ChatUI.actionRename('${chat.id}')">
          <div class="sheet-row-left">
            <i data-lucide="pencil"></i>
            <div class="sheet-row-title">Rename</div>
          </div>
        </button>
        <button class="sheet-row" onclick="ChatUI.actionAddToNotebook('${chat.id}')">
          <div class="sheet-row-left">
            <i data-lucide="book-open"></i>
            <div class="sheet-row-title">Add to notebook</div>
          </div>
        </button>
        <button class="sheet-row danger" onclick="ChatUI.actionDelete('${chat.id}')">
          <div class="sheet-row-left">
            <i data-lucide="trash-2"></i>
            <div class="sheet-row-title">Delete</div>
          </div>
        </button>
      </div>
    `);
  },

  setHomeTab(tab) {
    this.homeTab = tab === 'task' ? 'task' : 'chat';
    this.render();
  },

  handlePrimaryAction() {
    if (this.isGenerating) {
      this.stopGeneration();
      return;
    }
    const inp = document.getElementById('chat-input');
    const hasText = Boolean((inp && inp.value || '').trim());
    const isToolCard = ['images', 'canvas', 'research', 'guided', 'video', 'music'].includes(this.activeToolMode);
    if (hasText || this.pendingAttachments.length > 0) {
      this.sendMessage();
    } else if (isToolCard) {
      document.getElementById('chat-input')?.focus();
    } else {
      this.openLiveVoice();
    }
  },

  _stopOutlineSvg() {
    return '<svg class="stop-outline-svg" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="15" rx="3.5"/></svg>';
  },

  _syncUserBubbleShapes(scopeEl = null) {
    const root = scopeEl || document.getElementById('chat-feed');
    if (!root) return;
    const bubbles = root.querySelectorAll('.user-bubble');
    bubbles.forEach((b) => {
      const txt = b.textContent || '';
      const hasBreak = txt.includes('\n');
      const h = b.offsetHeight || 0;
      // 1-line bubble (17px * 1.52 ~ 26px + 20-24px padding = 46-50px); 2-line is ~72px+
      const isSingle = !hasBreak && (h > 0 ? h <= 56 : txt.trim().length <= 28);
      b.classList.toggle('is-single-line', isSingle);
    });
  },

  syncSendButton() {
    const btn = document.getElementById('btn-send');
    if (!btn || this.isGenerating) return;
    const micBtn = document.getElementById('btn-mic');
    if (micBtn) micBtn.classList.remove('is-hidden');
    const inp = document.getElementById('chat-input');
    const typedText = (inp && inp.value || '').trim();
    const magicBtn = document.getElementById('btn-magic-enhance');
    if (magicBtn) {
      magicBtn.classList.toggle('is-hidden', typedText.length < 2);
    }
    const hasContent = Boolean(typedText) || this.pendingAttachments.length > 0;
    const isToolCard = ['images', 'canvas', 'research', 'guided', 'video', 'music'].includes(this.activeToolMode);
    if (isToolCard) {
      btn.dataset.mode = 'send';
      btn.className = hasContent ? 'prompt-send-btn tool-send-active' : 'prompt-send-btn tool-send-idle';
      btn.title = 'Send';
      if (!btn.querySelector('[data-lucide="arrow-up"]')) {
        btn.innerHTML = '<i data-lucide="arrow-up"></i>';
        App.refreshIcons();
      }
      return;
    }
    const nextMode = hasContent ? 'send' : 'live';
    if (btn.dataset.mode === nextMode) return;
    btn.dataset.mode = nextMode;
    if (hasContent) {
      btn.className = 'prompt-send-btn';
      btn.title = 'Send';
      btn.innerHTML = '<i data-lucide="arrow-up"></i>';
    } else {
      btn.className = 'prompt-send-btn live-idle';
      btn.title = 'Live Voice Mode (Hands-Free)';
      btn.innerHTML = '<i data-lucide="audio-lines"></i>';
    }
    App.refreshIcons();
  },

  _setSendButtonGenerating(canStop = false) {
    const btn = document.getElementById('btn-send');
    const micBtn = document.getElementById('btn-mic');
    const magicBtn = document.getElementById('btn-magic-enhance');
    if (micBtn) micBtn.classList.add('is-hidden');
    if (magicBtn) magicBtn.classList.add('is-hidden');
    if (!btn) return;
    btn.dataset.mode = 'stop';
    btn.title = 'Stop';
    btn.className = 'prompt-send-btn stopping';
    btn.innerHTML = this._stopOutlineSvg();
  },

  toggleResearchSources() {
    this._researchSourcesOn = !this._researchSourcesOn;
    this.render();
    App.toast(this._researchSourcesOn ? 'Web sources ON' : 'Web sources OFF', 1800);
  },

  cycleVideoDuration() {
    const order = ['5s', '10s', '15s'];
    this._videoDuration = order[(order.indexOf(this._videoDuration) + 1) % order.length];
    this.render();
  },

  cycleVideoAspect() {
    this._videoAspect = this._videoAspect === '16:9' ? '9:16' : '16:9';
    this.render();
  },

  cycleVideoResolution() {
    const order = ['360p', '720p', '1080p'];
    this._videoResolution = order[(order.indexOf(this._videoResolution) + 1) % order.length];
    this.render();
  },

  toggleMusicMode() {
    this._musicMode = this._musicMode === 'clip' ? 'full' : 'clip';
    this.render();
  },

  toggleMusicFormat() {
    this._musicFormat = this._musicFormat === 'mp3' ? 'wav' : 'mp3';
    this.render();
  },

  async _getBlobUrl(blobId) {
    if (!blobId) return '';
    if (this._blobUrlCache[blobId]) return this._blobUrlCache[blobId];
    try {
      const rec = await MediaDB.get('blobs', blobId);
      if (!rec) return '';
      let blob = rec.blob instanceof Blob ? rec.blob : null;
      if (!blob && rec.base64) {
        blob = GeminiAPI._base64ToBlob(rec.base64, rec.mimeType || 'application/octet-stream');
      }
      if (!blob) return '';
      const url = URL.createObjectURL(blob);
      this._blobUrlCache[blobId] = url;
      return url;
    } catch (_) {
      return '';
    }
  },

  _mediaDataUrlCache: {},

  async _getMediaImageUrl(mediaId) {
    if (!mediaId) return '';
    if (this._mediaDataUrlCache[mediaId]) return this._mediaDataUrlCache[mediaId];
    try {
      const rec = await MediaDB.get('media', mediaId);
      if (rec && rec.dataUrl) {
        this._mediaDataUrlCache[mediaId] = rec.dataUrl;
        return rec.dataUrl;
      }
    } catch (_) {}
    return '';
  },

  async openChatImageLightbox(mediaId, fallbackSrc = '') {
    const src = (mediaId ? await this._getMediaImageUrl(mediaId) : '') || fallbackSrc;
    if (!src) return App.toast('इमेज लोकल कॅशमध्ये सापडली नाही.');
    if (typeof StudioUI !== 'undefined' && StudioUI.openLightbox) {
      StudioUI.openLightbox(mediaId || '', src);
    }
  },

  async downloadChatImage(mediaId, filename = 'lavanya-ai-image.png', fallbackSrc = '') {
    const src = (mediaId ? await this._getMediaImageUrl(mediaId) : '') || fallbackSrc;
    if (!src) return App.toast('इमेज लोकल कॅशमध्ये सापडली नाही.');
    const a = document.createElement('a');
    a.href = src;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    App.toast(`Downloading ${filename}`);
  },

  _hydrateChatMedia() {
    const els = document.querySelectorAll('[data-media-blob-id]');
    els.forEach((el) => {
      const bid = el.getAttribute('data-media-blob-id');
      if (!bid || el.dataset.hydrated === bid) return;
      el.dataset.hydrated = bid;
      this._getBlobUrl(bid).then((url) => {
        if (!url) return;
        if (el.tagName === 'VIDEO' || el.tagName === 'AUDIO') {
          el.src = url;
        }
      });
    });

    const imgEls = document.querySelectorAll('img[data-media-id]');
    imgEls.forEach((img) => {
      const mid = img.getAttribute('data-media-id');
      if (!mid || img.dataset.hydratedImg === mid) return;
      img.dataset.hydratedImg = mid;
      this._getMediaImageUrl(mid).then((dataUrl) => {
        if (dataUrl) img.src = dataUrl;
      });
    });
  },

  async downloadChatMediaBlob(blobId, filename = 'lavanya-media') {
    const url = await this._getBlobUrl(blobId);
    if (!url) return App.toast('Media file not found in local cache');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    App.toast(`Downloading ${filename}`);
  },

  _getStudioThumbUrl(styleId) {
    if (this._imgThumbCache[styleId]) return this._imgThumbCache[styleId];
    try {
      const c = document.createElement('canvas');
      c.width = 300;
      c.height = 320;
      const ctx = c.getContext('2d');
      const W = 300, H = 320;

      const rRect = (x, y, w, h, r) => {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
      };
      const grad = (x0, y0, x1, y1, stops) => {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        for (const [p, col] of stops) g.addColorStop(p, col);
        return g;
      };
      const rad = (x0, y0, r0, x1, y1, r1, stops) => {
        const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
        for (const [p, col] of stops) g.addColorStop(p, col);
        return g;
      };
      const drawPerson = (cx, cy, scale, fill, rimCol = null) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        if (rimCol) {
          ctx.shadowColor = rimCol;
          ctx.shadowBlur = 18;
        }
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(0, -44, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-48, 56);
        ctx.bezierCurveTo(-48, 6, 48, 6, 48, 56);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };

      switch (styleId) {
        case 'sunrise': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#1e163b'], [0.38, '#7c2d56'], [0.7, '#e86f3a'], [1, '#ffd166']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = rad(150, 165, 8, 150, 165, 115, [[0, '#fff7cc'], [0.42, '#ffd166'], [0.75, 'rgba(255,140,66,0.28)'], [1, 'transparent']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#171026';
          ctx.beginPath(); ctx.moveTo(0, 198); ctx.quadraticCurveTo(85, 172, 160, 192); ctx.quadraticCurveTo(235, 210, W, 184); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
          ctx.fillStyle = '#0c0814';
          ctx.beginPath(); ctx.moveTo(0, 224); ctx.quadraticCurveTo(115, 206, 205, 224); ctx.quadraticCurveTo(260, 234, W, 218); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
          break;
        }
        case 'mythic-fighter': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#12151f'], [0.5, '#3b1d2e'], [1, '#b84a27']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = rad(150, 120, 10, 150, 120, 130, [[0, 'rgba(255,158,68,0.55)'], [1, 'transparent']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(150, 178, 1.35, '#1a121c', '#ff9e44');
          ctx.strokeStyle = '#ffbe76'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(212, 42); ctx.lineTo(186, 236); ctx.stroke();
          for (let k = 0; k < 18; k++) {
            ctx.fillStyle = 'rgba(255,200,110,0.75)';
            ctx.beginPath(); ctx.arc((k * 47) % W, (k * 73) % (H - 40), (k % 3) + 1.5, 0, Math.PI * 2); ctx.fill();
          }
          break;
        }
        case 'soft-portrait': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#4a353d'], [0.52, '#9e767c'], [1, '#e8c5bc']]);
          ctx.fillRect(0, 0, W, H);
          const bokeh = [[62, 74, 34], [234, 66, 44], [220, 170, 28], [52, 180, 24]];
          for (const [bx, by, br] of bokeh) {
            ctx.fillStyle = 'rgba(255, 236, 228, 0.22)';
            ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
          }
          drawPerson(150, 182, 1.45, '#f5d6ce', 'rgba(255,235,225,0.6)');
          break;
        }
        case 'clones': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#182638'], [0.6, '#32547a'], [1, '#6896c4']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(76, 182, 0.92, 'rgba(186,218,255,0.45)');
          drawPerson(126, 184, 1.08, 'rgba(218,236,255,0.72)');
          drawPerson(184, 188, 1.25, '#f8fbff');
          break;
        }
        case 'kaleidoscope': {
          ctx.fillStyle = '#140c2b';
          ctx.fillRect(0, 0, W, H);
          ctx.save();
          ctx.translate(150, 152);
          const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#c77dff', '#ff70a6'];
          for (let i = 0; i < 12; i++) {
            ctx.rotate(Math.PI / 6);
            ctx.fillStyle = cols[i % cols.length];
            ctx.globalAlpha = 0.65;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -118); ctx.lineTo(-26, -118); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case 'hero-shot': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#090d14'], [0.55, '#19283d'], [1, '#2f4e78']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = rad(150, 110, 10, 150, 110, 140, [[0, 'rgba(138,180,248,0.42)'], [1, 'transparent']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#1d2633';
          ctx.beginPath(); ctx.ellipse(150, 224, 96, 22, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = grad(96, 62, 204, 212, [[0, '#e2e8f0'], [0.5, '#94a3b8'], [1, '#334155']]);
          rRect(102, 64, 96, 150, 22); ctx.fill();
          ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 2; ctx.stroke();
          break;
        }
        case 'steampunk': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#1c120b'], [0.5, '#4f2f17'], [1, '#b87632']]);
          ctx.fillRect(0, 0, W, H);
          const drawGear = (gx, gy, r, teeth, col) => {
            ctx.save(); ctx.translate(gx, gy); ctx.strokeStyle = col; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.stroke();
            for (let t = 0; t < teeth; t++) {
              const a = (t / teeth) * Math.PI * 2;
              ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
              ctx.lineTo(Math.cos(a) * (r + 9), Math.sin(a) * (r + 9)); ctx.stroke();
            }
            ctx.restore();
          };
          drawGear(118, 126, 48, 12, '#f6bd60');
          drawGear(194, 174, 34, 10, '#e09f3e');
          drawGear(178, 86, 24, 8, '#ffd166');
          break;
        }
        case 'lineup': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#1e2229'], [1, '#4a5568']]);
          ctx.fillRect(0, 0, W, H);
          const xs = [54, 118, 182, 246];
          xs.forEach((x, idx) => {
            drawPerson(x, 186, 0.86 + (idx % 2) * 0.08, idx === 1 ? '#ffffff' : 'rgba(226,232,240,0.75)');
          });
          break;
        }
        case 'surreal': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#1a1b41'], [0.55, '#5c4d9a'], [1, '#e09f7d']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#fff1e6';
          ctx.beginPath(); ctx.arc(150, 104, 38, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ffd6ba'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(150, 152, 88, 22, -0.15, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath(); ctx.arc(76, 174, 26, 0, Math.PI * 2); ctx.arc(104, 170, 32, 0, Math.PI * 2); ctx.arc(134, 176, 22, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'colour-block': {
          ctx.fillStyle = '#e63946'; ctx.fillRect(0, 0, 155, 165);
          ctx.fillStyle = '#ffb703'; ctx.fillRect(155, 0, 145, 130);
          ctx.fillStyle = '#1d3557'; ctx.fillRect(0, 165, 130, 155);
          ctx.fillStyle = '#2a9d8f'; ctx.fillRect(130, 130, 170, 190);
          ctx.fillStyle = '#f1faee'; ctx.beginPath(); ctx.arc(150, 150, 44, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'cinematic': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#091921'], [0.5, '#133b47'], [1, '#9e532b']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#05080a'; ctx.fillRect(0, 0, W, 36); ctx.fillRect(0, H - 36, W, 36);
          ctx.fillStyle = rad(195, 134, 4, 195, 134, 95, [[0, '#ffd166'], [0.4, 'rgba(247,127,0,0.45)'], [1, 'transparent']]);
          ctx.fillRect(0, 36, W, H - 72);
          drawPerson(112, 194, 1.15, '#0c151c', '#38bdf8');
          break;
        }
        case 'laser-eyes': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#0c0b10'], [0.6, '#26141c'], [1, '#4a151b']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(142, 186, 1.38, '#2b2429', '#ff4d6d');
          ctx.save();
          ctx.strokeStyle = '#ffccd5'; ctx.shadowColor = '#ff1e42'; ctx.shadowBlur = 18; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(128, 124); ctx.lineTo(295, 76); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(154, 124); ctx.lineTo(295, 114); ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(128, 124, 5, 0, Math.PI * 2); ctx.arc(154, 124, 5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }
        case 'close-up': {
          ctx.fillStyle = rad(150, 148, 16, 150, 148, 175, [[0, '#d8b4a0'], [0.45, '#7f5a58'], [1, '#261c21']]);
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = 'rgba(255,235,225,0.75)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(150, 146, 86, 50, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#3d2c2e'; ctx.beginPath(); ctx.arc(150, 146, 36, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0f0c0d'; ctx.beginPath(); ctx.arc(150, 146, 16, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(138, 134, 7, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'zoom-out': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#102030'], [0.55, '#2b5876'], [1, '#76a5af']]);
          ctx.fillRect(0, 0, W, H);
          for (let r = 0; r < 4; r++) {
            const pad = 22 + r * 26;
            ctx.strokeStyle = `rgba(224, 242, 254, ${0.28 + r * 0.18})`;
            ctx.lineWidth = 2;
            ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2 - 14);
          }
          drawPerson(150, 176, 0.55, '#ffffff');
          break;
        }
        case 'cross-stitch': {
          ctx.fillStyle = '#3b2d26';
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
          for (let x = 0; x < W; x += 18) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let y = 0; y < H; y += 18) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          const heart = [[4,2],[5,2],[8,2],[9,2],[3,3],[4,3],[5,3],[6,3],[7,3],[8,3],[9,3],[10,3],[3,4],[4,4],[5,4],[6,4],[7,4],[8,4],[9,4],[10,4],[4,5],[5,5],[6,5],[7,5],[8,5],[9,5],[5,6],[6,6],[7,6],[8,6],[6,7],[7,7]];
          ctx.strokeStyle = '#ff758f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
          for (const [gx, gy] of heart) {
            const px = 28 + gx * 18, py = 46 + gy * 18;
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 12, py + 12); ctx.moveTo(px + 12, py); ctx.lineTo(px, py + 12); ctx.stroke();
          }
          break;
        }
        case 'salon': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#2a1a27'], [0.55, '#6e4260'], [1, '#d496ba']]);
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = '#ffe5f4'; ctx.lineWidth = 3.5;
          rRect(78, 34, 144, 212, 72); ctx.stroke();
          drawPerson(150, 184, 1.18, '#f7d1e6', '#ffffff');
          break;
        }
        case 'scale': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#132230'], [0.6, '#2d5773'], [1, '#84b6d1']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = 'rgba(219,234,254,0.34)';
          rRect(156, 32, 92, 232, 18); ctx.fill();
          ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2; ctx.stroke();
          drawPerson(86, 224, 0.42, '#ffffff');
          break;
        }
        case 'gothic-clay': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#120f1c'], [0.55, '#2e2547'], [1, '#5e5082']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(216, 68, 24, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#473d63';
          ctx.beginPath(); ctx.moveTo(96, 244); ctx.lineTo(108, 102); ctx.lineTo(150, 56); ctx.lineTo(192, 102); ctx.lineTo(204, 244); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(150, 128, 10, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'clean': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#3a404a'], [0.55, '#7c8594'], [1, '#cfd6e0']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = 'rgba(0,0,0,0.22)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 12;
          rRect(82, 68, 136, 136, 32); ctx.fill();
          ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(150, 136, 32, 0, Math.PI * 2); ctx.stroke();
          break;
        }
        case 'technicolour': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#d90429'], [0.5, '#ffb703'], [1, '#0077b6']]);
          ctx.fillRect(0, 0, W, H);
          ctx.globalCompositeOperation = 'screen';
          ctx.fillStyle = '#ff0055'; ctx.beginPath(); ctx.arc(118, 144, 62, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#00e5ff'; ctx.beginPath(); ctx.arc(182, 144, 62, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffe600'; ctx.beginPath(); ctx.arc(150, 102, 56, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case 'dynamite': {
          ctx.fillStyle = rad(150, 142, 10, 150, 142, 170, [[0, '#fff3b0'], [0.35, '#ff9f1c'], [0.7, '#9e2a2b'], [1, '#1f0909']]);
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3;
          for (let a = 0; a < 16; a++) {
            const ang = (a / 16) * Math.PI * 2;
            ctx.beginPath(); ctx.moveTo(150 + Math.cos(ang) * 26, 142 + Math.sin(ang) * 26);
            ctx.lineTo(150 + Math.cos(ang) * (75 + (a % 3) * 24), 142 + Math.sin(ang) * (75 + (a % 3) * 24)); ctx.stroke();
          }
          break;
        }
        case 'flat-lay': {
          ctx.fillStyle = '#2d3238'; ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#e2e8f0'; rRect(42, 42, 92, 124, 14); ctx.fill();
          ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(204, 96, 44, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#cbd5e1'; rRect(156, 162, 102, 72, 14); ctx.fill();
          ctx.fillStyle = '#64748b'; rRect(42, 184, 92, 50, 12); ctx.fill();
          break;
        }
        case 'violet-edge': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#090612'], [0.55, '#1e1038'], [1, '#4c1d95']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = rad(150, 140, 10, 150, 140, 130, [[0, 'rgba(168,85,247,0.48)'], [1, 'transparent']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(150, 184, 1.38, '#120d1d', '#c084fc');
          break;
        }
        case 'light-beams': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#0f141c'], [1, '#2a3545']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(118, 0); ctx.lineTo(246, H); ctx.lineTo(154, H); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(226,232,240,0.14)';
          ctx.beginPath(); ctx.moveTo(140, 0); ctx.lineTo(192, 0); ctx.lineTo(294, H); ctx.lineTo(234, H); ctx.closePath(); ctx.fill();
          break;
        }
        case 'oil-painting': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#262118'], [0.5, '#6b532e'], [1, '#c99e48']]);
          ctx.fillRect(0, 0, W, H);
          const strokes = [
            ['#f4d35e', 34, 110, 120, 62, 266, 98, 16],
            ['#ee964b', 28, 156, 154, 114, 274, 148, 14],
            ['#3d5a80', 30, 198, 140, 174, 270, 194, 16],
            ['#e07a5f', 44, 134, 162, 92, 252, 126, 11]
          ];
          for (const [col, x0, y0, cx1, cy1, x1, y1, lw] of strokes) {
            ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx1, cy1, x1, y1); ctx.stroke();
          }
          break;
        }
        case 'enamel-pin': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#1c1f26'], [1, '#3b4252']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(150, 182, 1.32, '#eab69f', '#ffd166');
          ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(150, 124, 34, 0, Math.PI * 2); ctx.stroke();
          break;
        }
        case 'runway': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#0e1015'], [0.6, '#232733'], [1, '#4b5263']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.beginPath(); ctx.moveTo(114, 0); ctx.lineTo(186, 0); ctx.lineTo(254, H); ctx.lineTo(46, H); ctx.closePath(); ctx.fill();
          drawPerson(150, 172, 1.05, '#f8fafc');
          break;
        }
        case 'monochrome': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#0a0a0a'], [0.55, '#3b3b3b'], [1, '#a3a3a3']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(150, 184, 1.38, '#e5e5e5');
          break;
        }
        case 'cyborg': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#091520'], [0.55, '#16384f'], [1, '#2694ab']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(150, 184, 1.36, '#94a3b8', '#38bdf8');
          ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(150, 92); ctx.lineTo(150, 174); ctx.stroke();
          ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(166, 122, 6, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'sketch': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#3a3632'], [1, '#8c8377']]);
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = '#f5f0e6'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(150, 124, 34, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(86, 224); ctx.bezierCurveTo(86, 162, 214, 162, 214, 224); ctx.stroke();
          for (let h = 0; h < 7; h++) {
            ctx.beginPath(); ctx.moveTo(96 + h * 16, 186); ctx.lineTo(108 + h * 16, 216); ctx.stroke();
          }
          break;
        }
        case 'moody': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#0b0f14'], [0.55, '#1d2938'], [1, '#44566c']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(150, 186, 1.32, '#1e293b', '#94a3b8');
          break;
        }
        case 'scrapbook': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#2e241d'], [1, '#7a624f']]);
          ctx.fillRect(0, 0, W, H);
          ctx.save(); ctx.translate(122, 134); ctx.rotate(-0.14);
          ctx.fillStyle = '#f8f5f0'; ctx.fillRect(-52, -62, 104, 124);
          ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-42, -50, 84, 82);
          ctx.restore();
          ctx.save(); ctx.translate(182, 154); ctx.rotate(0.12);
          ctx.fillStyle = '#fffbeb'; ctx.fillRect(-52, -62, 104, 124);
          ctx.fillStyle = '#fca5a5'; ctx.fillRect(-42, -50, 84, 82);
          ctx.restore();
          break;
        }
        case 'materials': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#1e2024'], [0.5, '#464d56'], [1, '#8c96a3']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = grad(60, 70, 160, 170, [[0, '#f8fafc'], [1, '#64748b']]);
          ctx.beginPath(); ctx.arc(114, 136, 48, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(148,163,184,0.45)';
          ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
          rRect(142, 98, 88, 88, 18); ctx.fill(); ctx.stroke();
          break;
        }
        case 'lifestyle-shot': {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#2e251d'], [0.55, '#6e5844'], [1, '#c7ab8e']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = 'rgba(254,240,138,0.28)';
          ctx.beginPath(); ctx.arc(216, 68, 42, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f5ebe0';
          rRect(92, 108, 116, 86, 20); ctx.fill();
          ctx.strokeStyle = '#e6ccb2'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(34, 198); ctx.lineTo(266, 198); ctx.stroke();
          break;
        }
        case 'old-cartoon': {
          ctx.fillStyle = grad(0, 0, 0, H, [[0, '#332a1d'], [1, '#9c8663']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#f4ebd9'; ctx.strokeStyle = '#1f1912'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(150, 138, 56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1f1912';
          ctx.beginPath(); ctx.ellipse(132, 128, 7, 14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(168, 128, 7, 14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(150, 148, 24, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
          break;
        }
        case 'film-burn':
        default: {
          ctx.fillStyle = grad(0, 0, W, H, [[0, '#140f12'], [0.48, '#54191b'], [1, '#f77f00']]);
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = rad(235, 120, 8, 235, 120, 135, [[0, '#fff3b0'], [0.35, '#ff7b00'], [0.75, 'rgba(214,40,40,0.35)'], [1, 'transparent']]);
          ctx.fillRect(0, 0, W, H);
          drawPerson(122, 184, 1.24, '#1b1316', '#ff9f1c');
          break;
        }
      }

      const url = c.toDataURL('image/png');
      this._imgThumbCache[styleId] = url;
      return url;
    } catch (_) {
      return '';
    }
  },

  setImageStudioCategory(cat) {
    this._imgStudioCategory = cat || 'All';
    this.render();
  },

  selectImageStudioStyle(styleId) {
    this._imgStudioStyleId = (this._imgStudioStyleId === styleId) ? null : styleId;
    this.render();
  },

  clearImageStudioStyle(e = null) {
    if (e) e.stopPropagation();
    this._imgStudioStyleId = null;
    this.render();
  },

  openImageStudioPhotoSheet() {
    App.openSheet(`
      <div class="sheet-list tools-sheet-list">
        <button class="sheet-row" onclick="ChatUI.triggerPhotos()">
          <div class="sheet-row-left">
            <i data-lucide="image"></i>
            <div class="sheet-row-text">
              <div class="sheet-row-title">Upload from Gallery</div>
              <div class="sheet-row-sub">Choose a reference photo to edit</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="ChatUI.openLiveCamera()">
          <div class="sheet-row-left">
            <i data-lucide="camera"></i>
            <div class="sheet-row-text">
              <div class="sheet-row-title">Take Photo</div>
              <div class="sheet-row-sub">Capture with camera</div>
            </div>
          </div>
        </button>
      </div>
    `);
  },

  openAspectDropdown(e) {
    if (e) e.stopPropagation();
    const existing = document.getElementById('img-studio-dropdown');
    if (existing && existing.dataset.kind === 'aspect') {
      App.closeAllSheets();
      return;
    }
    App.closeAllSheets();
    const ratios = [
      { id: '1:1', desc: 'Square' },
      { id: '16:9', desc: 'Widescreen' },
      { id: '9:16', desc: 'Vertical story' },
      { id: '4:3', desc: 'Classic landscape' },
      { id: '3:4', desc: 'Portrait frame' }
    ];
    const menu = document.createElement('div');
    menu.id = 'img-studio-dropdown';
    menu.dataset.kind = 'aspect';
    menu.className = 'dropdown-menu img-studio-pop';
    menu.onclick = (ev) => ev.stopPropagation();
    menu.innerHTML = ratios.map((r) => `
      <button type="button" class="md-think-opt ${this._imgStudioAspect === r.id ? 'selected' : ''}" onclick="ChatUI.setImageStudioAspect('${r.id}')">
        <span>${r.id} <span style="color:var(--text-secondary);font-size:12.5px;margin-left:6px">${r.desc}</span></span>
        ${this._imgStudioAspect === r.id ? '<i data-lucide="check" class="md-check-icon sm"></i>' : ''}
      </button>
    `).join('');

    const trigger = document.getElementById('btn-studio-aspect');
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      menu.style.left = `${Math.max(14, Math.round(rect.left))}px`;
      menu.style.right = 'auto';
      menu.style.top = 'auto';
      menu.style.bottom = `${Math.max(76, Math.round(window.innerHeight - rect.top + 8))}px`;
    }
    document.body.appendChild(menu);
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    App.refreshIcons();
  },

  setImageStudioAspect(ratio) {
    this._imgStudioAspect = ratio;
    App.closeAllSheets();
    this.render();
  },

  openFormatDropdown(e) {
    if (e) e.stopPropagation();
    const existing = document.getElementById('img-studio-dropdown');
    if (existing && existing.dataset.kind === 'format') {
      App.closeAllSheets();
      return;
    }
    App.closeAllSheets();
    const formats = [
      { id: 'PNG', desc: 'Lossless quality' },
      { id: 'JPEG', desc: 'Compact photo' },
      { id: 'WebP', desc: 'Modern web' }
    ];
    const menu = document.createElement('div');
    menu.id = 'img-studio-dropdown';
    menu.dataset.kind = 'format';
    menu.className = 'dropdown-menu img-studio-pop';
    menu.onclick = (ev) => ev.stopPropagation();
    menu.innerHTML = formats.map((f) => `
      <button type="button" class="md-think-opt ${this._imgStudioFormat === f.id ? 'selected' : ''}" onclick="ChatUI.setImageStudioFormat('${f.id}')">
        <span>${f.id} <span style="color:var(--text-secondary);font-size:12.5px;margin-left:6px">${f.desc}</span></span>
        ${this._imgStudioFormat === f.id ? '<i data-lucide="check" class="md-check-icon sm"></i>' : ''}
      </button>
    `).join('');

    const trigger = document.getElementById('btn-studio-format');
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      menu.style.right = `${Math.max(14, Math.round(window.innerWidth - rect.right))}px`;
      menu.style.left = 'auto';
      menu.style.top = 'auto';
      menu.style.bottom = `${Math.max(76, Math.round(window.innerHeight - rect.top + 8))}px`;
    }
    document.body.appendChild(menu);
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    App.refreshIcons();
  },

  setImageStudioFormat(fmt) {
    this._imgStudioFormat = fmt;
    App.closeAllSheets();
    this.render();
  },

  convertImageDataUrl(dataUrl, format = 'PNG') {
    const fmt = String(format || 'PNG').toUpperCase();
    const mime = fmt === 'JPEG' ? 'image/jpeg' : (fmt === 'WEBP' ? 'image/webp' : 'image/png');
    const ext = fmt === 'JPEG' ? 'jpg' : (fmt === 'WEBP' ? 'webp' : 'png');
    return new Promise((resolve) => {
      try {
        const img = new Image();
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth || img.width || 1024;
            canvas.height = img.naturalHeight || img.height || 1024;
            const ctx = canvas.getContext('2d');
            if (mime === 'image/jpeg') {
              ctx.fillStyle = '#000000';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0);
            const converted = canvas.toDataURL(mime, 0.92);
            if (converted && converted.startsWith(`data:${mime}`)) {
              resolve({ dataUrl: converted, mimeType: mime, ext });
            } else {
              resolve({ dataUrl, mimeType: 'image/png', ext: 'png' });
            }
          } catch (_) {
            resolve({ dataUrl, mimeType: 'image/png', ext: 'png' });
          }
        };
        img.onerror = () => resolve({ dataUrl, mimeType: 'image/png', ext: 'png' });
        img.src = dataUrl;
      } catch (_) {
        resolve({ dataUrl, mimeType: 'image/png', ext: 'png' });
      }
    });
  },

  async downloadStudioResult() {
    const res = this._imgStudioResult;
    if (!res || !res.dataUrl) return;
    const conv = await this.convertImageDataUrl(res.dataUrl, this._imgStudioFormat);
    const a = document.createElement('a');
    a.href = conv.dataUrl;
    a.download = `lavanya-image-${Date.now()}.${conv.ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    App.toast(`Downloaded as ${this._imgStudioFormat}`);
  },

  dismissStudioResult() {
    this._imgStudioResult = null;
    this.render();
  },

  /* ==========================================================================
     IMAGES STUDIO (v107 — Ground-Up Single-Row Snap Carousel + Dynamic Chips)
     100% Preserves v106 Backend (Editable Models, 1:1/Standard, Paid Routing,
     Async Video Polling, Zero Silent Auto-Retry, Library -> Media Local Save)
     ========================================================================== */
  _imsActiveTab: 'featured', // 'featured' | 'restyle' | 'design' | 'visualise' | 'creators' | 'animate'
  _imsCardIdx: 0,
  _imsCustomDetails: '',
  _imsDetailsEditing: false,
  _imsChipValues: {}, // { cardKey_slotKey: value }
  _imsOpenDropdown: null, // { slotKey, title, options }
  _imsShowControls: false,
  _imgStudioQuality: 'Standard', // 'Standard' | 'HD' | '2K'
  _imsAnimFormat: 'MP4', // 'MP4' | 'GIF'
  _sidebarMediaJob: null,
  _sidebarMediaResult: null,
  _sidebarMediaError: null,
  _imsScrollRaf: 0,

  IMS_TABS: [
    { id: 'featured',  label: 'Featured' },
    { id: 'restyle',   label: 'Restyle' },
    { id: 'design',    label: 'Design' },
    { id: 'visualise', label: 'Visualise' },
    { id: 'creators',  label: 'By creators' },
    { id: 'animate',   label: 'Animate' }
  ],

  IMS_DROPDOWN_PRESETS: {
    designFormat: [
      { value: 'a card', label: 'a card' },
      { value: 'a poster', label: 'a poster' },
      { value: 'an invitation', label: 'an invitation' },
      { value: 'a sticker pack', label: 'a sticker pack' },
      { value: 'a flyer', label: 'a flyer' },
      { value: 'a logo', label: 'a logo' }
    ],
    cameraAngle: [
      { value: '@lowangle', label: '@lowangle', sub: 'Dramatic low hero angle' },
      { value: '@closeup', label: '@closeup', sub: 'Intimate cinematic close-up' },
      { value: '@wideangle', label: '@wideangle', sub: 'Expansive 24mm wide frame' },
      { value: '@aerial', label: '@aerial', sub: 'High bird-eye perspective' },
      { value: '@overtheshoulder', label: '@overtheshoulder', sub: 'Storytelling depth frame' }
    ],
    characterRole: [
      { value: 'The Professional', label: 'The Professional' },
      { value: 'The Eccentric', label: 'The Eccentric' },
      { value: 'The Wildcard', label: 'The Wildcard' },
      { value: 'The Familiar', label: 'The Familiar' },
      { value: 'The Adventurer', label: 'The Adventurer' },
      { value: 'The Visionary', label: 'The Visionary' }
    ]
  },

  IMS_CATALOG: {
    featured: [
      {
        id: 'evergreenfable',
        handle: '@evergreenfable',
        name: 'Evergreen fable',
        badge: 'Holiday',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(74, 118, 128, 0.56) 0%, rgba(28, 46, 54, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #4b7985, #223842)',
        art: 'evergreen',
        promptDesc: 'storybook gouache winter folklore illustration with soft evergreen pine wreath, vintage painterly grain, warm fairy-tale light',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@evergreenfable' }
        ]
      },
      {
        id: 'wrappedup',
        handle: '@wrappedup',
        name: 'Wrapped up',
        badge: 'Holiday',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(164, 58, 52, 0.52) 0%, rgba(56, 32, 34, 0.32) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #c9463e, #2f7a53)',
        art: 'wrapped',
        promptDesc: 'playful cozy festive gift-wrap portrait wrapped in crisp striped red, green and cream wrapping paper, editorial studio lighting',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@wrappedup' }
        ]
      },
      {
        id: 'midnightgrain',
        handle: '@midnightgrain',
        name: 'Midnight grain',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(44, 102, 118, 0.58) 0%, rgba(18, 34, 46, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #1b4d5c, #d97a4a)',
        art: 'midnight',
        promptDesc: 'atmospheric 35mm midnight film photography, deep teal shadows, warm amber rim backlight, fine analog film grain',
        segments: [
          { t: 'text', v: 'Change the camera angle of ' },
          { t: 'photo' },
          { t: 'text', v: ' to ' },
          { t: 'dropdown', key: 'angle', preset: 'cameraAngle', default: '@lowangle' }
        ]
      },
      {
        id: 'stippled-feat',
        handle: '@stippled',
        name: 'Diagonal poster',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(184, 62, 82, 0.54) 0%, rgba(46, 28, 38, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #e14964, #1b2838)',
        art: 'diagonal',
        promptDesc: 'bold Swiss modernist graphic poster design, sharp diagonal geometry, stippled halftone texture, crisp editorial typography',
        segments: [
          { t: 'text', v: 'Create ' },
          { t: 'dropdown', key: 'format', preset: 'designFormat', default: 'a poster' },
          { t: 'text', v: ' in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@stippled' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'softfable-feat',
        handle: '@softfable',
        name: 'Soft fable',
        badge: 'Creator',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(176, 118, 58, 0.54) 0%, rgba(56, 38, 22, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #df9444, #5c3e26)',
        art: 'softfable',
        promptDesc: 'warm sunlit animated feature illustration, expressive soft brushwork, golden hour dappled foliage light, charming storytelling palette',
        segments: [
          { t: 'text', v: 'Create an image in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@softfable' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'customstyle',
        handle: '@customstyle',
        name: 'Create your own style',
        isCustomOwn: true,
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(56, 78, 138, 0.44) 0%, rgba(20, 26, 46, 0.30) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #2d3448, #161a24)',
        art: 'ownstyle',
        promptDesc: 'custom user-defined artistic style',
        segments: [
          { t: 'text', v: 'Create a style with ' },
          { t: 'photo' },
          { t: 'text', v: ' and ' },
          { t: 'details' }
        ]
      }
    ],
    restyle: [
      {
        id: 'removebg',
        handle: '@removebg',
        name: 'Remove background',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(92, 106, 128, 0.42) 0%, rgba(26, 30, 38, 0.30) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #cfd6e0, #687385)',
        art: 'checkerboard',
        promptDesc: 'cleanly remove the entire background from the uploaded photo, keep only the main subject with crisp hair and edge cutouts on a pure clean transparent or solid white backdrop',
        segments: [
          { t: 'text', v: 'Remove the background from ' },
          { t: 'photo' }
        ]
      },
      {
        id: 'studiophoto',
        handle: '@studiophoto',
        name: 'Studio photoshoot',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(102, 114, 96, 0.52) 0%, rgba(34, 38, 34, 0.32) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #7b8a76, #313830)',
        art: 'studio',
        promptDesc: 'clean editorial studio portrait on soft neutral backdrop, commercial softbox key lighting, crisp 85mm lens sharpness',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@studiophoto' }
        ]
      },
      {
        id: 'midnightgrain-r',
        handle: '@midnightgrain',
        name: 'Midnight grain',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(44, 102, 118, 0.58) 0%, rgba(18, 34, 46, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #1b4d5c, #d97a4a)',
        art: 'midnight',
        promptDesc: 'cinematic low-light film frame with subtle film grain and directional rim light',
        segments: [
          { t: 'text', v: 'Change the camera angle of ' },
          { t: 'photo' },
          { t: 'text', v: ' to ' },
          { t: 'dropdown', key: 'angle', preset: 'cameraAngle', default: '@lowangle' }
        ]
      },
      {
        id: 'tarotcard',
        handle: '@illustration',
        name: 'Tarot card',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(164, 128, 56, 0.54) 0%, rgba(48, 38, 20, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #d8ad4c, #2f5b4f)',
        art: 'tarot',
        promptDesc: 'ornate vintage hand-inked tarot card illustration on cream parchment with gold sun motif, botanical frame, fine linework',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@illustration' }
        ]
      },
      {
        id: 'tinyfigures',
        handle: '@tinyfigures',
        name: 'Tiny figures',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(182, 114, 72, 0.52) 0%, rgba(48, 32, 24, 0.32) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #e09160, #5b4032)',
        art: 'tiny',
        promptDesc: 'miniature tilt-shift collectible figurine aesthetic with soft studio depth of field, charming tactile matte finish',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@tinyfigures' }
        ]
      },
      {
        id: 'cyanotype',
        handle: '@cyanotype',
        name: 'Cyanotype',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(36, 92, 152, 0.58) 0%, rgba(14, 34, 62, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #1b5c9e, #0a2548)',
        art: 'cyanotype',
        promptDesc: 'Prussian blue botanical cyanotype sun-print on handmade cotton paper, delicate ivory silhouettes and organic exposure texture',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@cyanotype' }
        ]
      }
    ],
    design: [
      {
        id: 'stippled',
        handle: '@stippled',
        name: 'Diagonal',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(184, 62, 82, 0.54) 0%, rgba(46, 28, 38, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #e14964, #1b2838)',
        art: 'diagonal',
        promptDesc: 'modern Swiss graphic poster with crisp diagonal red and navy blocks, stippled ink grain, bold geometric wireframe motif',
        segments: [
          { t: 'text', v: 'Create ' },
          { t: 'dropdown', key: 'format', preset: 'designFormat', default: 'a card' },
          { t: 'text', v: ' in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@stippled' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'typetree',
        handle: '@typetree',
        name: 'Elastic type',
        badge: 'Holiday',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(62, 92, 188, 0.56) 0%, rgba(28, 34, 64, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #2758d8, #e5e8ef)',
        art: 'typetree',
        promptDesc: 'bold stretched editorial typography graphic design in royal cobalt blue on textured warm off-white stock with crisp accent lines',
        segments: [
          { t: 'text', v: 'Create ' },
          { t: 'dropdown', key: 'format', preset: 'designFormat', default: 'a card' },
          { t: 'text', v: ' in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@typetree' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'risostack',
        handle: '@risostack',
        name: 'Silver brutalist',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(146, 152, 54, 0.52) 0%, rgba(44, 46, 20, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #b8cf36, #7a807c)',
        art: 'brutalist',
        promptDesc: 'acid-lime and metallic silver brutalist exhibition poster, bold condensed display type, layered risograph ink overprint',
        segments: [
          { t: 'text', v: 'Create ' },
          { t: 'dropdown', key: 'format', preset: 'designFormat', default: 'a poster' },
          { t: 'text', v: ' in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@risostack' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'rubyshadow',
        handle: '@rubyshadow',
        name: 'Punk comic',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(42, 146, 168, 0.56) 0%, rgba(62, 26, 56, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #1ac4df, #f23c8c)',
        art: 'punkcomic',
        promptDesc: 'vibrant pop-art punk comic poster with electric cyan sunburst rays, magenta accents, bold halftone dots and black ink outlines',
        segments: [
          { t: 'text', v: 'Create ' },
          { t: 'dropdown', key: 'format', preset: 'designFormat', default: 'a card' },
          { t: 'text', v: ' in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@rubyshadow' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'whisperpress',
        handle: '@whisperpress',
        name: 'Ledger gold',
        badge: 'Holiday',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(164, 126, 62, 0.54) 0%, rgba(52, 40, 22, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #caa04a, #f2ede0)',
        art: 'ledgergold',
        promptDesc: 'refined luxury letterpress stationery on fine cream ledger grid paper with embossed antique gold serif typography and delicate botanical accents',
        segments: [
          { t: 'text', v: 'Create ' },
          { t: 'dropdown', key: 'format', preset: 'designFormat', default: 'an invitation' },
          { t: 'text', v: ' in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@whisperpress' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'evergreen-des',
        handle: '@evergreenfable',
        name: 'Evergreen fable',
        badge: 'Holiday',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(74, 118, 128, 0.56) 0%, rgba(28, 46, 54, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #4b7985, #223842)',
        art: 'evergreen',
        promptDesc: 'charming gouache storybook greeting card design with winter foliage border and cozy painterly palette',
        segments: [
          { t: 'text', v: 'Create ' },
          { t: 'dropdown', key: 'format', preset: 'designFormat', default: 'a card' },
          { t: 'text', v: ' in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@evergreenfable' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      }
    ],
    visualise: [
      {
        id: 'createchar',
        handle: '@character',
        name: 'Create character',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(148, 122, 92, 0.54) 0%, rgba(44, 36, 28, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #b89872, #5e4b38)',
        art: 'character',
        promptDesc: 'clean multi-angle character design turnaround sheet (front, three-quarter, and back views) on warm neutral studio backdrop, consistent outfit and facial likeness',
        segments: [
          { t: 'text', v: 'Create a character named ' },
          { t: 'dropdown', key: 'role', preset: 'characterRole', default: 'The Professional' },
          { t: 'text', v: ' from ' },
          { t: 'photo' }
        ]
      },
      {
        id: 'beadedpatch',
        handle: '@beadedpatch',
        name: 'Beaded patch',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(144, 72, 96, 0.52) 0%, rgba(36, 20, 28, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #e07b42, #22a884)',
        art: 'beaded',
        promptDesc: 'intricate handcrafted glass-bead embroidered couture patch with metallic thread edging and sparkling tactile bead texture on deep matte charcoal fabric',
        segments: [
          { t: 'text', v: 'Visualise ' },
          { t: 'photo' },
          { t: 'text', v: ' as ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@beadedpatch' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'assemblage',
        handle: '@assemblage',
        name: 'Assemblage',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(92, 134, 132, 0.52) 0%, rgba(28, 42, 44, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #74b3a7, #d6dce0)',
        art: 'assemblage',
        promptDesc: 'playful sculptural studio assemblage art piece combining soft plush, glossy acrylic blocks, and tactile everyday objects on clean gallery pedestal',
        segments: [
          { t: 'text', v: 'Visualise ' },
          { t: 'photo' },
          { t: 'text', v: ' as ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@assemblage' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'claymini',
        handle: '@claymini',
        name: 'Clay miniature',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(168, 108, 78, 0.54) 0%, rgba(46, 30, 24, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #d88356, #6e4536)',
        art: 'clay',
        promptDesc: 'hand-sculpted stop-motion polymer clay diorama with soft fingerprint texture, warm miniature studio lighting, shallow macro focus',
        segments: [
          { t: 'text', v: 'Visualise ' },
          { t: 'photo' },
          { t: 'text', v: ' as ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@claymini' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'isometric',
        handle: '@isometric',
        name: 'Isometric diorama',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(72, 114, 184, 0.54) 0%, rgba(24, 34, 58, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #4b86e8, #2d3e6e)',
        art: 'isometric',
        promptDesc: 'clean 3D isometric cutaway miniature room diorama, crisp architectural geometry, soft global illumination and pastel studio palette',
        segments: [
          { t: 'text', v: 'Visualise ' },
          { t: 'photo' },
          { t: 'text', v: ' as ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@isometric' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      }
    ],
    creators: [
      {
        id: 'softfable',
        handle: '@softfable',
        name: 'Soft fable',
        badge: 'Creator style',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(176, 118, 58, 0.54) 0%, rgba(56, 38, 22, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #df9444, #5c3e26)',
        art: 'softfable',
        promptDesc: 'warm sunlit animated illustration with expressive painterly lighting, golden hour shadows, soft storybook warmth',
        segments: [
          { t: 'text', v: 'Create an image in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@softfable' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'bloomaura',
        handle: '@bloomaura',
        name: 'Bloom aura',
        badge: 'Creator style',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(154, 72, 168, 0.56) 0%, rgba(44, 24, 62, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #ff7a3d, #6842f5)',
        art: 'bloom',
        promptDesc: 'luminous radiant silhouette portrait with vibrant electric orange and cobalt radial light rays on deep velvet midnight background',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@bloomaura' }
        ]
      },
      {
        id: 'shadowplay',
        handle: '@shadowplay',
        name: 'Shadow play',
        badge: 'Creator style',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(146, 134, 78, 0.52) 0%, rgba(44, 42, 26, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #c2b470, #3e4532)',
        art: 'shadowplay',
        promptDesc: 'clever conceptual sunlight shadow photography interacting with real physical props on textured urban pavement, sharp midday sun',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@shadowplay' }
        ]
      },
      {
        id: 'inversiongrid',
        handle: '@inversiongrid',
        name: 'Inversion grid',
        badge: 'Creator style',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(110, 118, 128, 0.50) 0%, rgba(34, 38, 44, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #dfe4ec, #232730)',
        art: 'inversion',
        promptDesc: 'avant-garde monochrome 2x2 photographic grid with crisp white architectural hairline overlay and subtle motion blur energy',
        segments: [
          { t: 'text', v: 'Restyle ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@inversiongrid' }
        ]
      },
      {
        id: 'whimsical',
        handle: '@whimsical',
        name: 'Whimsical peaks',
        badge: 'Creator style',
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(114, 88, 146, 0.56) 0%, rgba(36, 28, 52, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #e08ea0, #3b3564)',
        art: 'whimsical',
        promptDesc: 'dreamlike twilight alpine landscape with rose-gold mountain peaks, crescent moon, starry violet sky and painterly clouds',
        segments: [
          { t: 'text', v: 'Create an image in ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@whimsical' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      }
    ],
    animate: [
      {
        id: 'bringtolife',
        handle: '@bringtolife',
        name: 'Bring to life',
        isAnim: true,
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(62, 118, 168, 0.56) 0%, rgba(22, 38, 58, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #3294e6, #183a64)',
        art: 'bringlife',
        promptDesc: 'smoothly bring this photo to life with natural subtle movement, soft cinematic camera push-in, realistic lighting continuity',
        segments: [
          { t: 'text', v: 'Animate ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'filmburn',
        handle: '@filmburn',
        name: 'Film burn',
        isAnim: true,
        isGif: true,
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(164, 62, 34, 0.58) 0%, rgba(54, 18, 14, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #df4c22, #38110c)',
        art: 'filmburn',
        promptDesc: 'warm analogue 35mm film burn GIF animation with glowing crimson-amber light leaks, gentle nostalgic flicker and organic motion',
        segments: [
          { t: 'text', v: 'Turn ' },
          { t: 'photo' },
          { t: 'text', v: ' into an analogue film GIF with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'kaleidoscope',
        handle: '@kaleidoscope',
        name: 'Kaleidoscope',
        isAnim: true,
        isGif: true,
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(118, 128, 102, 0.54) 0%, rgba(36, 42, 32, 0.34) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #98a882, #3c4634)',
        art: 'kaleidoscope',
        promptDesc: 'nostalgic early-2000s layered motion-echo looping GIF with dreamy mist, repeating ghosted frames and rhythmic camera drift',
        segments: [
          { t: 'text', v: 'Create a GIF like ' },
          { t: 'photo' },
          { t: 'text', v: ' was taken in 2004 with ' },
          { t: 'details' }
        ]
      },
      {
        id: 'cinematicpan',
        handle: '@cinematicpan',
        name: 'Cinematic pan',
        isAnim: true,
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(52, 122, 134, 0.56) 0%, rgba(20, 42, 48, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #2ca4b5, #173c46)',
        art: 'cinematicpan',
        promptDesc: 'ultra-smooth slow cinematic dolly pan across the scene with atmospheric depth and subtle ambient motion',
        segments: [
          { t: 'text', v: 'Animate ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@cinematicpan' },
          { t: 'text', v: ' and ' },
          { t: 'details' }
        ]
      },
      {
        id: 'parallax3d',
        handle: '@parallax3d',
        name: '3D Parallax',
        isAnim: true,
        glow: 'radial-gradient(120% 72% at 50% 34%, rgba(118, 72, 178, 0.56) 0%, rgba(34, 22, 58, 0.36) 54%, #090b0f 100%)',
        swatch: 'linear-gradient(135deg, #8b5cf6, #281a4a)',
        art: 'parallax',
        promptDesc: 'smooth 3D depth-parallax zoom animation separating foreground and background layers with gentle atmospheric particles',
        segments: [
          { t: 'text', v: 'Animate ' },
          { t: 'photo' },
          { t: 'text', v: ' with ' },
          { t: 'dropdown', key: 'style', mode: 'tabStyles', default: '@parallax3d' },
          { t: 'text', v: ' and ' },
          { t: 'details' }
        ]
      }
    ]
  },

  _imsGetTabCards(tabId = null) {
    const t = tabId || this._imsActiveTab || 'featured';
    return this.IMS_CATALOG[t] || this.IMS_CATALOG.featured;
  },

  _imsGetActiveCard() {
    const cards = this._imsGetTabCards();
    const idx = Math.max(0, Math.min(this._imsCardIdx || 0, cards.length - 1));
    this._imsCardIdx = idx;
    return cards[idx] || cards[0];
  },

  _imsRenderCardArtwork(card) {
    if (card.isCustomOwn) {
      return `
        <div class="ims-art ims-art-own">
          <div class="ims-own-icon"><i data-lucide="image-plus"></i></div>
          <div class="ims-own-title">Create your own style</div>
          <div class="ims-own-sub">Describe your style or drop in a reference photo</div>
        </div>`;
    }
    if (card.art === 'checkerboard') {
      return `
        <div class="ims-art ims-art-checker">
          <svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <pattern id="imsChkPat" width="24" height="24" patternUnits="userSpaceOnUse">
                <rect width="24" height="24" fill="#d9dee6"/>
                <rect width="12" height="12" fill="#aeb6c2"/>
                <rect x="12" y="12" width="12" height="12" fill="#aeb6c2"/>
              </pattern>
              <linearGradient id="imsCutSubj" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#3b82f6"/>
                <stop offset="100%" stop-color="#1d4ed8"/>
              </linearGradient>
            </defs>
            <rect width="240" height="320" fill="url(#imsChkPat)"/>
            <circle cx="120" cy="112" r="38" fill="url(#imsCutSubj)" stroke="#ffffff" stroke-width="3" stroke-dasharray="6 4"/>
            <path d="M58 240 C58 186 182 186 182 240 Z" fill="url(#imsCutSubj)" stroke="#ffffff" stroke-width="3" stroke-dasharray="6 4"/>
          </svg>
        </div>`;
    }
    const artSvgs = {
      evergreen: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gEv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4e7580"/><stop offset="100%" stop-color="#22363e"/></linearGradient></defs><rect width="240" height="320" fill="url(#gEv)"/><circle cx="120" cy="148" r="76" fill="none" stroke="#9fc0b0" stroke-width="18" stroke-dasharray="10 7" opacity="0.82"/><circle cx="120" cy="148" r="52" fill="#dfe8e6" opacity="0.18"/><circle cx="120" cy="148" r="30" fill="#f3eee2" opacity="0.92"/><circle cx="88" cy="84" r="6" fill="#d9534f"/><circle cx="156" cy="96" r="5" fill="#d9534f"/><circle cx="152" cy="198" r="6" fill="#e8c26b"/></svg>`,
      wrapped: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><pattern id="gWrap" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(34)"><rect width="32" height="32" fill="#f4efe4"/><rect width="12" height="32" fill="#c93d35"/><rect x="18" width="6" height="32" fill="#2e7d52"/></pattern></defs><rect width="240" height="320" fill="url(#gWrap)"/><circle cx="120" cy="154" r="58" fill="#181c22" opacity="0.82"/><circle cx="120" cy="154" r="46" fill="#f5efe3" opacity="0.95"/><circle cx="104" cy="148" r="6" fill="#1c2229"/><circle cx="136" cy="148" r="6" fill="#1c2229"/></svg>`,
      midnight: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="gMid" cx="72%" cy="32%" r="68%"><stop offset="0%" stop-color="#ef925c" stop-opacity="0.72"/><stop offset="42%" stop-color="#1f5868" stop-opacity="0.88"/><stop offset="100%" stop-color="#0a141c"/></radialGradient></defs><rect width="240" height="320" fill="url(#gMid)"/><circle cx="144" cy="112" r="44" fill="#ffe1c4" opacity="0.22"/><path d="M40 320 C68 205 178 188 214 320 Z" fill="#091118" opacity="0.78"/><circle cx="132" cy="128" r="28" fill="#0c1822" stroke="#f2a26b" stroke-width="2.5" opacity="0.92"/></svg>`,
      diagonal: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#edece6"/><polygon points="0,0 184,0 76,320 0,320" fill="#192432"/><polygon points="240,124 240,320 112,320" fill="#e14660"/><ellipse cx="122" cy="166" rx="74" ry="44" transform="rotate(-24 122 166)" fill="none" stroke="#18202c" stroke-width="2.5"/><ellipse cx="122" cy="166" rx="56" ry="32" transform="rotate(-24 122 166)" fill="none" stroke="#18202c" stroke-width="1.5"/><text x="20" y="62" fill="#f3f4f6" font-size="22" font-weight="700" font-family="sans-serif">MODERN</text><text x="20" y="88" fill="#f3f4f6" font-size="22" font-weight="700" font-family="sans-serif">POSTER</text></svg>`,
      softfable: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gSf" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f2b969"/><stop offset="55%" stop-color="#c97938"/><stop offset="100%" stop-color="#4d2f1e"/></linearGradient></defs><rect width="240" height="320" fill="url(#gSf)"/><circle cx="176" cy="72" r="52" fill="#fff1c4" opacity="0.34"/><circle cx="112" cy="148" r="56" fill="#fff6e6" opacity="0.22"/><path d="M0 245 Q120 198 240 240 L240 320 L0 320 Z" fill="#3a2316" opacity="0.62"/></svg>`,
      studio: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="gSt" cx="50%" cy="35%" r="72%"><stop offset="0%" stop-color="#a2aa9e"/><stop offset="65%" stop-color="#5a6357"/><stop offset="100%" stop-color="#2a3029"/></radialGradient></defs><rect width="240" height="320" fill="url(#gSt)"/><circle cx="120" cy="116" r="36" fill="#232824" opacity="0.72"/><path d="M52 280 C52 204 188 204 188 280 Z" fill="#1d221e" opacity="0.82"/></svg>`,
      tarot: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#141310"/><rect x="26" y="24" width="188" height="272" rx="16" fill="#e9dfc7" stroke="#c89e46" stroke-width="3"/><rect x="36" y="34" width="168" height="252" rx="10" fill="none" stroke="#315447" stroke-width="1.8"/><circle cx="120" cy="96" r="26" fill="#d9a53b"/><path d="M84 226 L120 132 L156 226 Z" fill="#31614c" opacity="0.9"/></svg>`,
      tiny: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gTn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f2c49b"/><stop offset="100%" stop-color="#8f5438"/></linearGradient></defs><rect width="240" height="320" fill="url(#gTn)"/><ellipse cx="120" cy="242" rx="72" ry="18" fill="#3d2216" opacity="0.34"/><circle cx="120" cy="126" r="32" fill="#ffe7cf"/><rect x="92" y="162" width="56" height="72" rx="22" fill="#3a6ea5"/></svg>`,
      cyanotype: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gCy" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#194e8a"/><stop offset="100%" stop-color="#0b2342"/></linearGradient></defs><rect width="240" height="320" fill="url(#gCy)"/><path d="M120 278 C118 205 104 162 84 110 M120 248 C134 196 154 162 172 126" stroke="#e4f0fb" stroke-width="2.5" fill="none" opacity="0.88"/><circle cx="84" cy="108" r="18" fill="#e4f0fb" opacity="0.85"/><circle cx="172" cy="124" r="14" fill="#e4f0fb" opacity="0.78"/><circle cx="124" cy="84" r="11" fill="#e4f0fb" opacity="0.72"/></svg>`,
      typetree: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#eef1f6"/><text x="20" y="198" fill="#1d4ed8" font-size="146" font-weight="800" font-family="sans-serif" letter-spacing="-8">27</text><rect x="20" y="232" width="200" height="8" rx="4" fill="#d9483b"/></svg>`,
      brutalist: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#8f948e"/><path d="M24 220 L118 52 L216 220 Z" fill="#c7e62e" opacity="0.88"/><text x="22" y="84" fill="#111315" font-size="36" font-weight="800" font-family="sans-serif">DESIGN</text><text x="22" y="122" fill="#111315" font-size="36" font-weight="800" font-family="sans-serif">STUDIO</text></svg>`,
      punkcomic: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#1ac4df"/><polygon points="120,160 0,0 72,0" fill="#ffe44d"/><polygon points="120,160 240,0 168,0" fill="#ffe44d"/><polygon points="120,160 240,210 240,120" fill="#f23c8c"/><polygon points="120,160 0,240 0,150" fill="#f23c8c"/><circle cx="120" cy="160" r="56" fill="#ffffff" stroke="#111315" stroke-width="5"/><text x="80" y="170" fill="#111315" font-size="28" font-weight="900" font-family="sans-serif">POP!</text></svg>`,
      ledgergold: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#f3eee2"/><path d="M40 0 V320 M80 0 V320 M120 0 V320 M160 0 V320 M200 0 V320 M0 80 H240 M0 160 H240 M0 240 H240" stroke="#dfd6c2" stroke-width="1"/><text x="48" y="142" fill="#b48938" font-size="76" font-family="Georgia,serif" font-weight="600">AI</text><text x="52" y="218" fill="#b48938" font-size="44" font-family="Georgia,serif">GOLD</text></svg>`,
      character: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gCh" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c2a786"/><stop offset="100%" stop-color="#7c664e"/></linearGradient></defs><rect width="240" height="320" fill="url(#gCh)"/><rect x="16" y="160" width="64" height="118" rx="10" fill="#f0ece4" opacity="0.22"/><rect x="88" y="160" width="64" height="118" rx="10" fill="#f0ece4" opacity="0.34"/><rect x="160" y="160" width="64" height="118" rx="10" fill="#f0ece4" opacity="0.22"/><circle cx="120" cy="94" r="34" fill="#2c241d" opacity="0.72"/></svg>`,
      beaded: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#171416"/><circle cx="84" cy="112" r="34" fill="#22a884" stroke="#f5c65c" stroke-width="5" stroke-dasharray="4 4"/><circle cx="158" cy="126" r="30" fill="#e05844" stroke="#ffd88a" stroke-width="5" stroke-dasharray="4 4"/><circle cx="122" cy="196" r="38" fill="#d94b8c" stroke="#f7d58b" stroke-width="5" stroke-dasharray="4 4"/></svg>`,
      assemblage: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gAs" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#92c2bd"/><stop offset="100%" stop-color="#d8dee3"/></linearGradient></defs><rect width="240" height="320" fill="url(#gAs)"/><rect x="66" y="176" width="108" height="64" rx="28" fill="#3a7a5c"/><rect x="96" y="102" width="48" height="72" rx="10" fill="#e86f3a"/><circle cx="120" cy="84" r="22" fill="#f5e6cc"/></svg>`,
      clay: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gCl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#df976c"/><stop offset="100%" stop-color="#6b3d2b"/></linearGradient></defs><rect width="240" height="320" fill="url(#gCl)"/><rect x="52" y="96" width="136" height="136" rx="44" fill="#f7dec8" opacity="0.88"/><circle cx="100" cy="154" r="8" fill="#3b2218"/><circle cx="140" cy="154" r="8" fill="#3b2218"/></svg>`,
      isometric: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gIso" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3c6fd6"/><stop offset="100%" stop-color="#19274a"/></linearGradient></defs><rect width="240" height="320" fill="url(#gIso)"/><polygon points="120,76 196,120 120,164 44,120" fill="#9cc2ff"/><polygon points="44,120 120,164 120,248 44,204" fill="#5b8def"/><polygon points="196,120 120,164 120,248 196,204" fill="#315bc4"/></svg>`,
      bloom: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="gBl" cx="50%" cy="46%" r="58%"><stop offset="0%" stop-color="#ff8533"/><stop offset="48%" stop-color="#5c42e8"/><stop offset="100%" stop-color="#0b0c14"/></radialGradient></defs><rect width="240" height="320" fill="url(#gBl)"/><circle cx="120" cy="146" r="46" fill="#0d0e16" stroke="#ff9d4d" stroke-width="3"/></svg>`,
      shadowplay: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#c7bc8e"/><ellipse cx="122" cy="186" rx="64" ry="88" fill="#2b2d26" opacity="0.72"/><circle cx="136" cy="96" r="24" fill="#2c92b8"/><path d="M98 164 Q122 184 146 164" stroke="#f5d142" stroke-width="10" stroke-linecap="round" fill="none"/></svg>`,
      inversion: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><rect width="240" height="320" fill="#20242b"/><rect x="14" y="24" width="100" height="128" rx="10" fill="#cfd6df"/><rect x="126" y="24" width="100" height="128" rx="10" fill="#9ea8b8"/><rect x="14" y="164" width="100" height="128" rx="10" fill="#9ea8b8"/><rect x="126" y="164" width="100" height="128" rx="10" fill="#cfd6df"/></svg>`,
      whimsical: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gWh" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#35315c"/><stop offset="52%" stop-color="#a56c8a"/><stop offset="100%" stop-color="#221f30"/></linearGradient></defs><rect width="240" height="320" fill="url(#gWh)"/><circle cx="64" cy="78" r="14" fill="#ffe9c7" opacity="0.88"/><polygon points="0,240 84,132 162,240" fill="#5e4362"/><polygon points="88,248 164,116 240,248" fill="#e89ca0" opacity="0.78"/></svg>`,
      bringlife: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gBr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2e8ce0"/><stop offset="100%" stop-color="#132642"/></linearGradient></defs><rect width="240" height="320" fill="url(#gBr)"/><circle cx="120" cy="148" r="62" fill="none" stroke="#a8d4ff" stroke-width="2" opacity="0.45"/><circle cx="120" cy="148" r="40" fill="#ffffff" opacity="0.16"/><polygon points="108,128 144,148 108,168" fill="#ffffff" opacity="0.92"/></svg>`,
      filmburn: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="gFb" cx="78%" cy="42%" r="72%"><stop offset="0%" stop-color="#ff6a2b"/><stop offset="46%" stop-color="#8f1e14"/><stop offset="100%" stop-color="#140707"/></radialGradient></defs><rect width="240" height="320" fill="url(#gFb)"/><rect x="20" y="28" width="200" height="264" rx="14" fill="none" stroke="#ffb380" stroke-width="1.5" opacity="0.35"/><polygon points="108,132 144,152 108,172" fill="#ffe6d4" opacity="0.88"/></svg>`,
      kaleidoscope: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gKl" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b5bfa6"/><stop offset="100%" stop-color="#4e5844"/></linearGradient></defs><rect width="240" height="320" fill="url(#gKl)"/><circle cx="78" cy="116" r="46" fill="#ffffff" opacity="0.22"/><circle cx="120" cy="156" r="46" fill="#ffffff" opacity="0.34"/><circle cx="162" cy="196" r="46" fill="#ffffff" opacity="0.22"/></svg>`,
      cinematicpan: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gCp" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#228fa3"/><stop offset="100%" stop-color="#0f2530"/></linearGradient></defs><rect width="240" height="320" fill="url(#gCp)"/><rect x="18" y="96" width="204" height="114" rx="14" fill="#ffffff" opacity="0.14" stroke="#8be0f0" stroke-width="1.5"/><path d="M58 153 H182 M162 135 L182 153 L162 171" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`,
      parallax: `<svg viewBox="0 0 240 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="gPx" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c4dff"/><stop offset="100%" stop-color="#1f143d"/></linearGradient></defs><rect width="240" height="320" fill="url(#gPx)"/><rect x="36" y="70" width="168" height="176" rx="22" fill="#ffffff" opacity="0.12"/><rect x="54" y="88" width="132" height="140" rx="18" fill="#ffffff" opacity="0.18"/><rect x="74" y="108" width="92" height="100" rx="14" fill="#ffffff" opacity="0.26"/></svg>`
    };
    return `<div class="ims-art">${artSvgs[card.art] || artSvgs.evergreen}</div>`;
  },

  cycleMainImgAspect() {
    const order = ['1:1', '3:4', '9:16', '16:9', '4:3'];
    const cur = this._imgStudioAspect || '1:1';
    this._imgStudioAspect = order[(order.indexOf(cur) + 1) % order.length];
    if (typeof App !== 'undefined' && App.currentView === 'images') this._imsRefreshComposerOnly();
    else this.render();
  },

  cycleMainImgQuality() {
    const order = ['Standard', 'HD', '2K'];
    const cur = this._imgStudioQuality || 'Standard';
    this._imgStudioQuality = order[(order.indexOf(cur) + 1) % order.length];
    if (typeof App !== 'undefined' && App.currentView === 'images') this._imsRefreshComposerOnly();
    else this.render();
  },

  setImsTab(tabId) {
    if (!this.IMS_CATALOG[tabId]) return;
    this._imsActiveTab = tabId;
    this._imsCardIdx = 0;
    this._imsOpenDropdown = null;
    this._imsShowControls = false;
    this._imsDetailsEditing = false;
    this._sidebarMediaError = null;
    this.renderSidebarImagesPage();
  },

  _imsGetChipValue(card, slotKey, defaultVal) {
    const k = `${card.id}_${slotKey}`;
    return this._imsChipValues[k] || defaultVal;
  },

  _imsSetChipValue(card, slotKey, val) {
    const k = `${card.id}_${slotKey}`;
    this._imsChipValues[k] = val;
  },

  toggleImsDropdown(slotKey, e = null) {
    if (e) e.stopPropagation();
    if (this._imsOpenDropdown && this._imsOpenDropdown.slotKey === slotKey) {
      this._imsOpenDropdown = null;
      this._imsRefreshComposerOnly();
      return;
    }
    const card = this._imsGetActiveCard();
    const seg = (card.segments || []).find((s) => s.t === 'dropdown' && s.key === slotKey);
    if (!seg) return;
    let options = [];
    if (seg.mode === 'tabStyles') {
      options = this._imsGetTabCards()
        .filter((c) => !c.isCustomOwn && c.handle)
        .map((c) => ({ value: c.handle, label: c.handle, sub: c.name, swatch: c.swatch, cardId: c.id }));
    } else if (seg.preset && this.IMS_DROPDOWN_PRESETS[seg.preset]) {
      options = this.IMS_DROPDOWN_PRESETS[seg.preset];
    }
    this._imsShowControls = false;
    this._imsDetailsEditing = false;
    this._imsOpenDropdown = { slotKey, options, current: this._imsGetChipValue(card, slotKey, seg.default) };
    this._imsRefreshComposerOnly();
  },

  selectImsDropdownOption(slotKey, value, targetCardId = '') {
    const card = this._imsGetActiveCard();
    this._imsSetChipValue(card, slotKey, value);
    this._imsOpenDropdown = null;

    if (targetCardId) {
      const cards = this._imsGetTabCards();
      const idx = cards.findIndex((c) => c.id === targetCardId);
      if (idx >= 0 && idx !== this._imsCardIdx) {
        this._imsCardIdx = idx;
        this._imsSetChipValue(cards[idx], slotKey, value);
        this._imsScrollCarouselTo(idx, true);
        this._imsSyncAmbientAndActiveCard();
      }
    }
    this._imsRefreshComposerOnly();
  },

  toggleImsControls(e = null) {
    if (e) e.stopPropagation();
    this._imsOpenDropdown = null;
    this._imsDetailsEditing = false;
    this._imsShowControls = !this._imsShowControls;
    this._imsRefreshComposerOnly();
  },

  setSidebarAspect(ratio) {
    if (this._imsActiveTab === 'animate') this._videoAspect = ratio;
    else this._imgStudioAspect = ratio;
    this._imsRefreshComposerOnly();
  },

  setSidebarQuality(val) {
    if (this._imsActiveTab === 'animate') this._videoResolution = val;
    else this._imgStudioQuality = val;
    this._imsRefreshComposerOnly();
  },

  setSidebarAnimDuration(dur) {
    this._videoDuration = dur;
    this._imsRefreshComposerOnly();
  },

  setSidebarAnimFormat(fmt) {
    this._imsAnimFormat = fmt === 'GIF' ? 'GIF' : 'MP4';
    this._imsRefreshComposerOnly();
  },

  openImsDetailsEditor(e = null) {
    if (e) e.stopPropagation();
    this._imsOpenDropdown = null;
    this._imsShowControls = false;
    this._imsDetailsEditing = true;
    this._imsRefreshComposerOnly();
    setTimeout(() => {
      const el = document.getElementById('ims-details-input');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    }, 30);
  },

  onImsDetailsInput(el) {
    this._imsCustomDetails = el ? el.value : '';
    const sendBtn = document.getElementById('ims-send-btn');
    if (sendBtn) sendBtn.classList.toggle('is-ready', this._imsCanSubmit());
  },

  closeImsDetailsEditor() {
    this._imsDetailsEditing = false;
    this._imsRefreshComposerOnly();
  },

  closeImsPopovers() {
    if (this._imsOpenDropdown || this._imsShowControls) {
      this._imsOpenDropdown = null;
      this._imsShowControls = false;
      this._imsRefreshComposerOnly();
    }
  },

  exitImagesStudio() {
    this._imsOpenDropdown = null;
    this._imsShowControls = false;
    this._imsDetailsEditing = false;
    this.activeToolMode = null;
    if (typeof App !== 'undefined') App.navigate('chat', null, { fromBack: true });
  },

  cancelSidebarMediaJob() {
    if (this._sidebarMediaJob && this._sidebarMediaJob.abortController) {
      try { this._sidebarMediaJob.abortController.abort(); } catch (_) {}
    }
  },

  dismissSidebarMediaResult() {
    if (this._sidebarMediaResult?.objectUrl) {
      try { URL.revokeObjectURL(this._sidebarMediaResult.objectUrl); } catch (_) {}
    }
    this._sidebarMediaResult = null;
    this._sidebarMediaError = null;
    this._imsRefreshComposerOnly();
  },

  async retrySidebarMediaJob() {
    const last = this._sidebarMediaError?.lastArgs;
    if (!last) return;
    this._sidebarMediaError = null;
    await this._runSidebarMediaGeneration(last);
  },

  _imsCanSubmit() {
    const card = this._imsGetActiveCard();
    if (!card) return false;
    const hasPhoto = this.pendingAttachments.some((a) => a.kind === 'image');
    const hasDetails = Boolean((this._imsCustomDetails || '').trim());
    if (card.id === 'removebg') return hasPhoto;
    return hasPhoto || hasDetails || !card.isCustomOwn;
  },

  _imsBuildPromptText(card) {
    const segs = card.segments || [];
    const details = (this._imsCustomDetails || '').trim();
    const parts = [];
    for (const s of segs) {
      if (s.t === 'text') parts.push(s.v);
      else if (s.t === 'photo') parts.push('the uploaded photo');
      else if (s.t === 'dropdown') parts.push(this._imsGetChipValue(card, s.key, s.default));
      else if (s.t === 'details') parts.push(details || 'refined aesthetic composition');
    }
    const baseSentence = parts.join('').replace(/\s+/g, ' ').trim();
    return card.promptDesc ? `${baseSentence}. Style direction: ${card.promptDesc}` : baseSentence;
  },

  async submitImsPrompt() {
    if (this._sidebarMediaJob && this._sidebarMediaJob.active) {
      App.toast('सध्याची प्रोसेस पूर्ण होऊ दे किंवा Cancel दाब.');
      return;
    }
    const card = this._imsGetActiveCard();
    if (!card) return;
    const isAnim = this._imsActiveTab === 'animate' || Boolean(card.isAnim);

    if (isAnim && !GeminiAPI.hasPaidMediaKey()) {
      this._sidebarMediaError = {
        message: 'हे फीचर वापरण्यासाठी Paid API Key निवडा.',
        isBilling: true,
        kind: 'video',
        lastArgs: null
      };
      this._imsRefreshComposerOnly();
      return;
    }

    const refPhotos = this.pendingAttachments.filter((a) => a.kind === 'image' && a.base64).map((a) => ({ ...a }));
    const details = (this._imsCustomDetails || '').trim();
    if (card.id === 'removebg' && refPhotos.length === 0) {
      App.toast('आधी + add photo वर टॅप करून फोटो निवडा.');
      return;
    }
    if (card.isCustomOwn && refPhotos.length === 0 && !details) {
      App.toast('फोटो जोडा किंवा add your details मध्ये स्टाइल लिहा.');
      return;
    }

    const finalPrompt = this._imsBuildPromptText(card);
    const jobArgs = {
      kind: isAnim ? 'video' : 'image',
      prompt: finalPrompt,
      displayTitle: details ? `${card.name} • ${details}` : card.name,
      refPhotos,
      aspectRatio: isAnim ? (this._videoAspect || '16:9') : (this._imgStudioAspect || '1:1'),
      quality: isAnim ? (this._videoResolution || '720p') : (this._imgStudioQuality || 'Standard'),
      duration: this._videoDuration || '5s',
      isGifLoop: isAnim && (this._imsAnimFormat === 'GIF' || Boolean(card.isGif))
    };

    this._imsOpenDropdown = null;
    this._imsShowControls = false;
    this._imsDetailsEditing = false;
    await this._runSidebarMediaGeneration(jobArgs);
  },

  async _runSidebarMediaGeneration(jobArgs) {
    const abortController = new AbortController();
    this._sidebarMediaError = null;
    if (this._sidebarMediaResult?.objectUrl) {
      try { URL.revokeObjectURL(this._sidebarMediaResult.objectUrl); } catch (_) {}
    }
    this._sidebarMediaResult = null;
    this._sidebarMediaJob = {
      active: true,
      kind: jobArgs.kind,
      status: jobArgs.kind === 'video' ? 'Generating animation...' : 'Creating image...',
      startedAt: Date.now(),
      abortController
    };
    this._imsRefreshComposerOnly();

    try {
      if (jobArgs.kind === 'video') {
        const vidRes = await GeminiAPI.generateVideo(jobArgs.prompt, jobArgs.refPhotos, {
          duration: jobArgs.duration,
          aspectRatio: jobArgs.aspectRatio,
          resolution: jobArgs.quality,
          signal: abortController.signal,
          onProgress: (st) => {
            if (this._sidebarMediaJob) {
              this._sidebarMediaJob.status = st;
              const el = document.getElementById('sb-media-job-status');
              if (el) el.textContent = st;
            }
          }
        });
        const blobId = Store.uid('vid');
        const mediaId = Store.uid('med');
        await MediaDB.put('blobs', { id: blobId, blob: vidRes.blob, mimeType: vidRes.mimeType });
        await MediaDB.put('media', {
          id: mediaId,
          kind: 'video',
          blobId,
          mimeType: vidRes.mimeType,
          name: jobArgs.displayTitle.slice(0, 48),
          meta: `${vidRes.duration} • ${vidRes.resolution} • ${vidRes.aspectRatio}${jobArgs.isGifLoop ? ' • GIF Loop' : ''}`,
          isGifLoop: Boolean(jobArgs.isGifLoop),
          model: vidRes.model,
          paid: Boolean(vidRes.isPaid),
          createdAt: Date.now(),
          source: 'generated'
        });
        const objectUrl = URL.createObjectURL(vidRes.blob);
        this._sidebarMediaResult = {
          kind: 'video',
          mediaId,
          blobId,
          objectUrl,
          name: jobArgs.displayTitle,
          meta: `${vidRes.duration} • ${vidRes.resolution} • ${vidRes.aspectRatio}${jobArgs.isGifLoop ? ' • GIF Loop' : ' • MP4'}`,
          isGifLoop: Boolean(jobArgs.isGifLoop),
          model: vidRes.model,
          isPaid: Boolean(vidRes.isPaid)
        };
        App.toast('✓ Animation तयार झालं आणि Library → Media मध्ये सेव्ह झालं!', 3200);
      } else {
        const refPhoto = jobArgs.refPhotos && jobArgs.refPhotos.length > 0 ? jobArgs.refPhotos[0] : null;
        const imgRes = await GeminiAPI.generateImage(jobArgs.prompt, refPhoto, {
          aspectRatio: jobArgs.aspectRatio,
          quality: jobArgs.quality,
          signal: abortController.signal
        });
        const mediaId = Store.uid('img');
        await MediaDB.put('media', {
          id: mediaId,
          kind: 'image',
          name: jobArgs.displayTitle.slice(0, 48),
          dataUrl: imgRes.dataUrl,
          aspectRatio: imgRes.aspectRatio,
          quality: imgRes.quality,
          model: imgRes.model,
          paid: Boolean(imgRes.isPaid),
          createdAt: Date.now(),
          source: 'generated'
        });
        this._mediaDataUrlCache[mediaId] = imgRes.dataUrl;
        this._sidebarMediaResult = {
          kind: 'image',
          mediaId,
          dataUrl: imgRes.dataUrl,
          name: jobArgs.displayTitle,
          meta: `${imgRes.aspectRatio} • ${imgRes.quality} • ${imgRes.model}`,
          model: imgRes.model,
          isPaid: Boolean(imgRes.isPaid)
        };
        App.toast('✓ इमेज तयार झाली आणि Library → Media मध्ये सेव्ह झाली!', 3000);
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        App.toast('जनरेशन रद्द केलं.', 2200);
      } else {
        const msg = err?.message === 'NO_API_KEY'
          ? 'कोणतीही Gemini API Key सेव्ह नाही — Settings → Add / Manage API Keys मधून की जोडा.'
          : (err?.message || 'मीडिया तयार होऊ शकलं नाही.');
        const isBilling = err?.message === 'NO_API_KEY' || /billing|paid|key|quota|permission/i.test(msg);
        this._sidebarMediaError = { message: msg, isBilling, kind: jobArgs.kind, lastArgs: jobArgs };
      }
    } finally {
      this._sidebarMediaJob = null;
      if (typeof App !== 'undefined' && App.currentView === 'images') {
        this._imsRefreshComposerOnly();
      }
    }
  },

  _imsScrollCarouselTo(idx, smooth = false) {
    const track = document.getElementById('ims-carousel-track');
    if (!track) return;
    const el = track.querySelector(`.ims-card[data-ims-idx="${idx}"]`);
    if (!el) return;
    const targetLeft = el.offsetLeft - Math.round((track.clientWidth - el.offsetWidth) / 2);
    if (smooth && track.scrollTo) {
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    } else {
      track.scrollLeft = Math.max(0, targetLeft);
    }
  },

  _imsSyncAmbientAndActiveCard() {
    const card = this._imsGetActiveCard();
    const bgEl = document.getElementById('ims-ambient-bg');
    if (bgEl && card) {
      bgEl.style.background = card.glow;
    }
    const track = document.getElementById('ims-carousel-track');
    if (track) {
      track.querySelectorAll('.ims-card').forEach((el) => {
        const i = Number(el.getAttribute('data-ims-idx'));
        el.classList.toggle('is-center', i === this._imsCardIdx);
      });
    }
  },

  _imsBindCarouselScroll() {
    const track = document.getElementById('ims-carousel-track');
    if (!track) return;
    track.addEventListener('scroll', () => {
      if (this._imsScrollRaf) return;
      this._imsScrollRaf = requestAnimationFrame(() => {
        this._imsScrollRaf = 0;
        const centerX = track.scrollLeft + track.clientWidth / 2;
        const cards = track.querySelectorAll('.ims-card');
        let bestIdx = this._imsCardIdx;
        let bestDist = Infinity;
        cards.forEach((el) => {
          const elCenter = el.offsetLeft + el.offsetWidth / 2;
          const dist = Math.abs(elCenter - centerX);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = Number(el.getAttribute('data-ims-idx'));
          }
        });
        if (bestIdx !== this._imsCardIdx) {
          this._imsCardIdx = bestIdx;
          this._imsOpenDropdown = null;
          this._imsSyncAmbientAndActiveCard();
          this._imsRefreshComposerOnly();
        }
      });
    }, { passive: true });
  },

  _imsBuildComposerHtml() {
    const card = this._imsGetActiveCard();
    const isAnim = this._imsActiveTab === 'animate' || Boolean(card?.isAnim);
    const mediaInfo = typeof GeminiAPI !== 'undefined' && GeminiAPI.getMediaRoutingSummary
      ? GeminiAPI.getMediaRoutingSummary()
      : { isPaid: false, imageModelId: 'gemini-2.5-flash-image', videoModelId: 'gemini-omni-1.2-flash' };
    const isPaidMedia = Boolean(mediaInfo.isPaid);
    const activeAspect = isAnim ? (this._videoAspect || '16:9') : (this._imgStudioAspect || '1:1');
    const activeQuality = isAnim ? (this._videoResolution || '720p') : (this._imgStudioQuality || 'Standard');
    const attachedPhoto = this.pendingAttachments.find((a) => a.kind === 'image') || null;
    const detailsTxt = (this._imsCustomDetails || '').trim();

    const sentenceHtml = (card.segments || []).map((seg) => {
      if (seg.t === 'text') {
        return `<span class="ims-txt">${MD.escapeHtml(seg.v)}</span>`;
      }
      if (seg.t === 'photo') {
        if (attachedPhoto) {
          return `
            <span class="ims-chip ims-chip-photo has-photo" onclick="ChatUI.triggerPhotos()">
              <img class="ims-chip-thumb" src="${attachedPhoto.dataUrl}" alt="" />
              <span>photo</span>
              <button type="button" class="ims-chip-clear" title="Remove photo" onclick="event.stopPropagation();ChatUI.removeAttachment('${attachedPhoto.id}');ChatUI._imsRefreshComposerOnly()">&times;</button>
            </span>`;
        }
        return `
          <button type="button" class="ims-chip ims-chip-dashed" onclick="ChatUI.triggerPhotos()">
            <i data-lucide="image-plus"></i><span>add photo</span>
          </button>`;
      }
      if (seg.t === 'dropdown') {
        const curVal = this._imsGetChipValue(card, seg.key, seg.default);
        const isOpen = this._imsOpenDropdown && this._imsOpenDropdown.slotKey === seg.key;
        return `
          <button type="button" class="ims-chip ims-chip-select ${isOpen ? 'open' : ''}" onclick="ChatUI.toggleImsDropdown('${seg.key}', event)">
            <span>${MD.escapeHtml(curVal)}</span>
            <i data-lucide="chevron-down"></i>
          </button>`;
      }
      if (seg.t === 'details') {
        return `
          <button type="button" class="ims-chip ims-chip-dashed ${detailsTxt ? 'has-val' : ''}" onclick="ChatUI.openImsDetailsEditor(event)">
            <i data-lucide="pencil"></i><span>${MD.escapeHtml(detailsTxt ? (detailsTxt.length > 24 ? detailsTxt.slice(0, 22) + '…' : detailsTxt) : 'add your details')}</span>
          </button>`;
      }
      return '';
    }).join('');

    const detailsEditorHtml = this._imsDetailsEditing ? `
      <div class="ims-details-editor" onclick="event.stopPropagation()">
        <input id="ims-details-input" type="text" class="ims-details-input" value="${MD.escapeHtml(this._imsCustomDetails || '')}" placeholder="तुमचा तपशील लिहा (उदा. sunrise over mountains, festive lights)..." oninput="ChatUI.onImsDetailsInput(this)" onkeydown="if(event.key==='Enter'){event.preventDefault();ChatUI.closeImsDetailsEditor();}" />
        <button type="button" class="ims-details-done" onclick="ChatUI.closeImsDetailsEditor()">Done</button>
      </div>
    ` : '';

    const dropdownPopupHtml = this._imsOpenDropdown ? `
      <div class="ims-popup-menu" onclick="event.stopPropagation()">
        ${this._imsOpenDropdown.options.map((opt) => {
          const isSel = opt.value === this._imsOpenDropdown.current;
          return `
            <button type="button" class="ims-popup-item ${isSel ? 'selected' : ''}" onclick="ChatUI.selectImsDropdownOption('${this._imsOpenDropdown.slotKey}', '${MD.escapeHtml(opt.value)}', '${MD.escapeHtml(opt.cardId || '')}')">
              ${opt.swatch ? `<span class="ims-popup-swatch" style="background:${opt.swatch}"></span>` : ''}
              <span class="ims-popup-meta">
                <span class="ims-popup-lbl">${MD.escapeHtml(opt.label)}</span>
                ${opt.sub ? `<span class="ims-popup-sub">${MD.escapeHtml(opt.sub)}</span>` : ''}
              </span>
              ${isSel ? '<i data-lucide="check" class="ims-popup-chk"></i>' : ''}
            </button>`;
        }).join('')}
      </div>
    ` : '';

    const controlsPopupHtml = this._imsShowControls ? `
      <div class="ims-popup-menu ims-controls-pop" onclick="event.stopPropagation()">
        <div class="sb-ctrl-group">
          <span class="sb-ctrl-lbl">Aspect Ratio</span>
          <div class="sb-ctrl-pills">
            ${['1:1', '3:4', '9:16', '16:9'].map((r) => `
              <button type="button" class="sb-ctrl-pill ${activeAspect === r ? 'active' : ''}" onclick="ChatUI.setSidebarAspect('${r}')">${r}</button>
            `).join('')}
          </div>
        </div>
        <div class="sb-ctrl-group">
          <span class="sb-ctrl-lbl">${isAnim ? 'Resolution' : 'Quality'}</span>
          <div class="sb-ctrl-pills">
            ${(isAnim ? ['360p', '720p', '1080p'] : ['Standard', 'HD', '2K']).map((q) => `
              <button type="button" class="sb-ctrl-pill ${activeQuality === q ? 'active' : ''}" onclick="ChatUI.setSidebarQuality('${q}')">${q}</button>
            `).join('')}
          </div>
        </div>
        ${isAnim ? `
          <div class="sb-ctrl-group">
            <span class="sb-ctrl-lbl">Duration &amp; Format</span>
            <div class="sb-ctrl-pills">
              ${['5s', '8s', '10s'].map((d) => `
                <button type="button" class="sb-ctrl-pill ${(this._videoDuration || '5s') === d ? 'active' : ''}" onclick="ChatUI.setSidebarAnimDuration('${d}')">${d}</button>
              `).join('')}
              <button type="button" class="sb-ctrl-pill ${this._imsAnimFormat === 'MP4' ? 'active' : ''}" onclick="ChatUI.setSidebarAnimFormat('MP4')">MP4</button>
              <button type="button" class="sb-ctrl-pill ${this._imsAnimFormat === 'GIF' ? 'active' : ''}" onclick="ChatUI.setSidebarAnimFormat('GIF')">GIF</button>
            </div>
          </div>
        ` : ''}
      </div>
    ` : '';

    const freeAnimBarHtml = (isAnim && !isPaidMedia && !this._sidebarMediaError) ? `
      <div class="ims-free-anim-row">
        <span>हे फीचर वापरण्यासाठी Paid API Key निवडा</span>
        <button type="button" class="ims-free-anim-link" onclick="App.navigate('settings','api_keys')">Add / Manage API Keys</button>
      </div>
    ` : '';

    const jobCardHtml = (this._sidebarMediaJob && this._sidebarMediaJob.active) ? `
      <div class="ims-float-card">
        <div class="sb-media-status-top">
          <div class="sb-media-status-left">
            <span class="gem-live-dots" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
            <div>
              <div id="sb-media-job-status" class="sb-media-status-title">${MD.escapeHtml(this._sidebarMediaJob.status)}</div>
              <div class="sb-media-status-sub">${isAnim ? MD.escapeHtml(mediaInfo.videoModelId) : MD.escapeHtml(mediaInfo.imageModelId)}${isPaidMedia ? ' • Paid Key' : ''}</div>
            </div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="ChatUI.cancelSidebarMediaJob()">Cancel</button>
        </div>
      </div>
    ` : '';

    const errCardHtml = this._sidebarMediaError ? `
      <div class="ims-float-card ims-err-card">
        <div class="sb-media-err-text">${MD.escapeHtml(this._sidebarMediaError.message)}</div>
        <div class="sb-media-err-actions">
          ${this._sidebarMediaError.lastArgs ? `<button type="button" class="btn btn-primary btn-sm" onclick="ChatUI.retrySidebarMediaJob()"><i data-lucide="rotate-cw" style="width:14px;height:14px"></i> Retry</button>` : ''}
          ${this._sidebarMediaError.isBilling ? `<button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('settings','api_keys')">Add / Manage API Keys</button>` : ''}
          <button type="button" class="btn btn-secondary btn-sm" onclick="ChatUI.dismissSidebarMediaResult()">Close</button>
        </div>
      </div>
    ` : '';

    const resultCardHtml = this._sidebarMediaResult ? `
      <div class="ims-float-card ims-result-card">
        ${this._sidebarMediaResult.kind === 'video'
          ? `<video class="sb-media-result-vid" src="${this._sidebarMediaResult.objectUrl}" controls autoplay ${this._sidebarMediaResult.isGifLoop ? 'loop' : ''} playsinline></video>`
          : `<img class="sb-media-result-img" src="${this._sidebarMediaResult.dataUrl}" alt="${MD.escapeHtml(this._sidebarMediaResult.name)}" onclick="StudioUI.openLightbox('${MD.escapeHtml(this._sidebarMediaResult.mediaId)}', this.src)" />`
        }
        <div class="sb-media-result-foot">
          <div style="min-width:0;flex:1">
            <div class="sb-media-result-title">${MD.escapeHtml(this._sidebarMediaResult.name)}</div>
            <div class="sb-media-result-meta">${MD.escapeHtml(this._sidebarMediaResult.meta)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-shrink:0">
            ${this._sidebarMediaResult.kind === 'video'
              ? `<button type="button" class="btn btn-primary btn-sm" onclick="ChatUI.downloadChatMediaBlob('${MD.escapeHtml(this._sidebarMediaResult.blobId)}', 'lavanya-animation-${Date.now()}.mp4')">Download</button>`
              : `<a class="btn btn-primary btn-sm" style="text-decoration:none" href="${this._sidebarMediaResult.dataUrl}" download="lavanya-image-${Date.now()}.png">Download</a>`
            }
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('library','media')">Library</button>
            <button type="button" class="icon-btn sm" title="Close" onclick="ChatUI.dismissSidebarMediaResult()"><i data-lucide="x"></i></button>
          </div>
        </div>
      </div>
    ` : '';

    return `
      ${jobCardHtml}
      ${errCardHtml}
      ${resultCardHtml}
      ${dropdownPopupHtml}
      ${controlsPopupHtml}
      <div class="ims-composer-card" onclick="event.stopPropagation()">
        ${freeAnimBarHtml}
        <div class="ims-sentence-row">
          ${sentenceHtml}
        </div>
        ${detailsEditorHtml}
        <div class="ims-composer-controls">
          <div class="ims-ctrl-left">
            <button type="button" class="icon-btn sm ims-plus-btn" title="Add photo" onclick="ChatUI.triggerPhotos()">
              <i data-lucide="plus"></i>
            </button>
            <span class="ims-mode-pill">
              <i data-lucide="${isAnim ? 'clapperboard' : 'image'}"></i>
              <span>${isAnim ? 'Animate' : 'Images'}</span>
              <button type="button" class="ims-mode-x" title="Exit Images Studio" onclick="ChatUI.exitImagesStudio()">&times;</button>
            </span>
            <button type="button" class="ims-ratio-pill ${this._imsShowControls ? 'active' : ''}" title="Aspect ratio &amp; quality" onclick="ChatUI.toggleImsControls(event)">
              <span>${MD.escapeHtml(activeAspect)} • ${MD.escapeHtml(activeQuality)}</span>
            </button>
            ${isPaidMedia ? '<span class="paid-micro-badge">PAID</span>' : ''}
          </div>
          <button type="button" id="ims-send-btn" class="ims-send-btn ${this._imsCanSubmit() ? 'is-ready' : ''}" title="${isAnim ? 'Generate Animation' : 'Generate Image'}" onclick="ChatUI.submitImsPrompt()">
            <i data-lucide="arrow-up"></i>
          </button>
        </div>
      </div>
    `;
  },

  _imsRefreshComposerOnly() {
    const slot = document.getElementById('ims-composer-slot');
    if (!slot) {
      this.renderSidebarImagesPage();
      return;
    }
    slot.innerHTML = this._imsBuildComposerHtml();
    App.refreshIcons();
  },

  renderSidebarImagesPage() {
    const pane = document.getElementById('view-images');
    if (!pane) return;

    const pDisp = GeminiAPI.getActiveProviderDisplay();
    const cards = this._imsGetTabCards();
    const activeCard = this._imsGetActiveCard();

    const tabsHtml = this.IMS_TABS.map((t) => `
      <button type="button" class="ims-tab ${this._imsActiveTab === t.id ? 'active' : ''}" onclick="ChatUI.setImsTab('${t.id}')">
        ${MD.escapeHtml(t.label)}
      </button>
    `).join('');

    const carouselCardsHtml = cards.map((c, idx) => `
      <div class="ims-card ${idx === this._imsCardIdx ? 'is-center' : ''}" data-ims-idx="${idx}" onclick="ChatUI._imsScrollCarouselTo(${idx}, true)">
        ${this._imsRenderCardArtwork(c)}
        ${c.badge ? `<span class="ims-card-badge">${MD.escapeHtml(c.badge)}</span>` : ''}
        ${!c.isCustomOwn ? `
          <div class="ims-card-scrim"></div>
          <div class="ims-card-label">${MD.escapeHtml(c.name)}</div>
        ` : ''}
      </div>
    `).join('');

    pane.innerHTML = `
      <div class="ims-shell" onclick="ChatUI.closeImsPopovers()">
        <div id="ims-ambient-bg" class="ims-ambient-bg" style="background:${activeCard.glow}"></div>

        <header class="top-bar ims-topbar">
          <div class="top-bar-left">
            <button type="button" class="icon-btn" title="Menu" onclick="App.openSidebar()">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="9.5" x2="20" y2="9.5"/><line x1="4" y1="14.5" x2="20" y2="14.5"/></svg>
            </button>
            <button type="button" class="model-pill" onclick="ChatUI.openModelSelector(event)">
              <span>${MD.escapeHtml(pDisp.title)}</span>
              ${pDisp.sub ? `<span class="model-sub">${MD.escapeHtml(pDisp.sub)}</span>` : ''}
              <i data-lucide="chevron-down"></i>
            </button>
          </div>
          <div class="top-bar-right">
            <button type="button" class="icon-btn" title="Saved Media" onclick="App.navigate('library','media')"><i data-lucide="images"></i></button>
            <button type="button" class="icon-btn top-new-chat-btn" title="New chat" onclick="App.newChat()"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/></svg></button>
          </div>
        </header>

        <nav class="ims-tabs-bar" aria-label="Image Studio Categories">
          ${tabsHtml}
        </nav>

        <div class="ims-stage">
          <div id="ims-carousel-track" class="ims-carousel-track">
            ${carouselCardsHtml}
          </div>
        </div>

        <div id="ims-composer-slot" class="ims-composer-dock">
          ${this._imsBuildComposerHtml()}
        </div>
      </div>
    `;

    App.refreshIcons();
    this._imsBindCarouselScroll();
    requestAnimationFrame(() => {
      this._imsScrollCarouselTo(this._imsCardIdx, false);
      const activeTabEl = pane.querySelector('.ims-tab.active');
      if (activeTabEl && activeTabEl.scrollIntoView) {
        activeTabEl.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' });
      }
    });
  },

  _onStudioThumbError(imgEl) {
    if (!imgEl || imgEl.dataset.fallbackDone === '1') return;
    imgEl.dataset.fallbackDone = '1';
    imgEl.onerror = null;
    const sid = imgEl.dataset.styleId || '';
    const fallbackUrl = sid ? this._getStudioThumbUrl(sid) : '';
    if (fallbackUrl) imgEl.src = fallbackUrl;
  },

  _renderImageStudioView(pane, topHeaderHtml) {
    pane.classList.remove('is-home');
    pane.classList.add('is-image-studio');

    const activeCat = this._imgStudioCategory || 'All';
    const selectedStyle = (this.IMAGE_STUDIO_STYLES || []).find((s) => s.id === this._imgStudioStyleId) || null;
    const filteredStyles = activeCat === 'All'
      ? this.IMAGE_STUDIO_STYLES
      : this.IMAGE_STUDIO_STYLES.filter((s) => s.cat === activeCat);

    const catPillsHtml = this.IMAGE_STUDIO_CATEGORIES.map((cat) => `
      <button type="button" class="img-cat-pill ${activeCat === cat ? 'active' : ''}" onclick="ChatUI.setImageStudioCategory('${cat}')">
        ${MD.escapeHtml(cat)}
      </button>
    `).join('');

    const gridCardsHtml = filteredStyles.map((st) => {
      const isSel = st.id === this._imgStudioStyleId;
      const animCls = st.anim ? `anim-${st.anim}` : '';
      const photoSrc = `./vendor/studio-thumbs/${st.id}.jpg`;
      const fxOverlay = st.anim === 'violet-aura'
        ? '<div class="img-fx-violet" aria-hidden="true"></div>'
        : (st.anim === 'laser-sweep'
            ? '<div class="img-fx-laser" aria-hidden="true"></div>'
            : (st.anim === 'cyan-aura'
                ? '<div class="img-fx-cyan" aria-hidden="true"></div>'
                : ''));
      return `
        <button type="button" class="img-style-card ${isSel ? 'selected' : ''} ${animCls}" onclick="ChatUI.selectImageStudioStyle('${st.id}')">
          <img class="img-style-thumb" src="${photoSrc}" data-style-id="${st.id}" alt="${MD.escapeHtml(st.name)}" loading="lazy" decoding="async" onerror="ChatUI._onStudioThumbError(this)">
          ${fxOverlay}
          <div class="img-style-grad"></div>
          ${isSel ? `<span class="img-style-check"><i data-lucide="check"></i></span>` : ''}
          <span class="img-style-label">${MD.escapeHtml(st.name)}</span>
        </button>
      `;
    }).join('');

    const ratioCss = (this._imgStudioAspect || '1:1').replace(':', ' / ');
    let statusAreaHtml = '';
    if (this._imgStudioGenerating) {
      statusAreaHtml = `
        <div class="img-studio-stage">
          <div class="img-shimmer-card" style="aspect-ratio:${ratioCss}">
            <div class="img-shimmer-wave"></div>
            <div class="img-shimmer-info">
              <span class="gem-live-dots" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
              <span>Creating your image (${MD.escapeHtml(this._imgStudioAspect)} • ${MD.escapeHtml(this._imgStudioFormat)})...</span>
            </div>
          </div>
        </div>
      `;
    } else if (this._imgStudioResult && this._imgStudioResult.dataUrl) {
      const r = this._imgStudioResult;
      statusAreaHtml = `
        <div class="img-studio-stage">
          <div class="img-result-card">
            <div class="img-result-top">
              <span>${MD.escapeHtml(r.styleName ? `${r.styleName} • ${r.aspectRatio}` : r.aspectRatio)}</span>
              <button type="button" class="icon-btn sm" title="Close preview" onclick="ChatUI.dismissStudioResult()"><i data-lucide="x"></i></button>
            </div>
            <img class="img-result-img" src="${r.dataUrl}" alt="Generated image" onclick="StudioUI.openLightbox('${r.mediaId || ''}', this.src)">
            <div class="img-result-actions">
              <button type="button" class="btn btn-primary btn-sm" onclick="ChatUI.downloadStudioResult()">
                <i data-lucide="download" style="width:15px;height:15px"></i> Download (${MD.escapeHtml(this._imgStudioFormat)})
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="StudioUI.openLightbox('${r.mediaId || ''}', '${r.dataUrl}')">
                <i data-lucide="maximize-2" style="width:15px;height:15px"></i> Full Preview
              </button>
            </div>
          </div>
        </div>
      `;
    }

    const firstPhoto = (this.pendingAttachments || []).find((a) => a.kind === 'image');
    const promptPlaceholder = (selectedStyle || firstPhoto)
      ? 'Add a photo and describe changes'
      : 'Describe your image';

    const primaryBtnClass = this.isGenerating
      ? (this.abortController ? 'stopping' : 'muted')
      : 'studio-send-blue';
    const primaryBtnIcon = this.isGenerating
      ? (this.abortController ? 'square' : 'loader-2')
      : 'arrow-up';
    const primaryBtnMode = this.isGenerating ? 'stop' : 'send';

    const avatarSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke-dasharray="2.4 2.4"/><circle cx="12" cy="9.5" r="2.8"/><path d="M7.2 18.2a5.5 5.5 0 0 1 9.6 0"/></svg>`;
    const ratioFrameSvg = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/></svg>`;
    const whiteXSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;

    pane.innerHTML = `
      ${topHeaderHtml}
      <div class="img-cat-bar">${catPillsHtml}</div>
      <div id="img-studio-scroll" class="img-studio-scroll">
        ${statusAreaHtml}
        <div class="img-studio-grid">${gridCardsHtml}</div>
      </div>
      <div class="img-studio-dock">
        <div class="img-studio-glow" aria-hidden="true"></div>
        <div class="img-studio-composer">
          <div class="img-comp-chips">
            <button type="button" class="img-comp-close-circle" title="Exit Images mode" onclick="ChatUI.clearMode()">
              <span class="img-white-x-dot">${whiteXSvg}</span>
            </button>
            ${selectedStyle ? `
              <span class="img-comp-chip style-chip">
                <img class="img-chip-mini-thumb" src="./vendor/studio-thumbs/${selectedStyle.id}.jpg" data-style-id="${selectedStyle.id}" alt="" onerror="ChatUI._onStudioThumbError(this)">
                <span>${MD.escapeHtml(selectedStyle.name)}</span>
                <button type="button" class="img-white-x-dot sm" title="Remove style" onclick="ChatUI.clearImageStudioStyle(event)">${whiteXSvg}</button>
              </span>
            ` : `
              <span class="img-comp-chip images-mode-pill">
                <i data-lucide="image"></i>
                <span>Images</span>
              </span>
            `}
            ${firstPhoto ? `
              <span class="img-comp-chip style-chip">
                <img class="img-chip-mini-thumb" src="${firstPhoto.dataUrl}" alt="" onclick="ProTools.openPhotoMarkup('${firstPhoto.id}')">
                <span>${MD.escapeHtml(firstPhoto.name.slice(0, 14))}</span>
                <button type="button" class="img-white-x-dot sm" title="Remove photo" onclick="ChatUI.removeAttachment('${firstPhoto.id}')">${whiteXSvg}</button>
              </span>
            ` : `
              <button type="button" class="img-comp-chip avatar-pill" onclick="ChatUI.openImageStudioPhotoSheet()">
                ${avatarSvg}
                <span>Add photo</span>
              </button>
            `}
          </div>
          <textarea id="chat-input" class="img-comp-textarea" rows="1" lang="mr" autocomplete="on" autocorrect="on" autocapitalize="sentences" placeholder="${promptPlaceholder}" oninput="ChatUI.autoGrow(this)" onkeydown="ChatUI.handleKeydown(event)"></textarea>
          <div class="img-comp-controls">
            <button type="button" class="icon-btn prompt-plus-btn" title="Add tools &amp; files" onclick="ChatUI.openToolsSheet()">
              <i data-lucide="plus"></i>
            </button>
            <div class="img-comp-right-btns">
              <button type="button" class="icon-btn sm mic-btn ${this.isRecording ? 'recording' : ''}" id="btn-mic" title="Voice input" onclick="ChatUI.toggleVoiceInput()">
                <i data-lucide="mic"></i>
              </button>
              <button type="button" class="prompt-send-btn ${primaryBtnClass}" id="btn-send" data-mode="${primaryBtnMode}" title="Generate image" onclick="ChatUI.sendMessage()">
                <i data-lucide="${primaryBtnIcon}"></i>
              </button>
            </div>
          </div>
          <div class="img-comp-bottom-pills">
            <button type="button" id="btn-studio-aspect" class="img-param-pill" onclick="ChatUI.openAspectDropdown(event)">
              ${ratioFrameSvg}
              ${this._imgStudioAspect !== '1:1' ? `<span>${MD.escapeHtml(this._imgStudioAspect)}</span>` : ''}
              <i data-lucide="chevron-down"></i>
            </button>
            <button type="button" id="btn-studio-format" class="img-param-pill" onclick="ChatUI.openFormatDropdown(event)">
              <span>${this._imgStudioFormat === 'PNG' ? 'Format' : MD.escapeHtml(this._imgStudioFormat)}</span>
              <i data-lucide="chevron-down"></i>
            </button>
          </div>
        </div>
      </div>
    `;

    App.refreshIcons();
  },

  _ensureLavanyaSymbol() {
    const existingEl = document.getElementById('gem-hero-symbol');
    if (existingEl && existingEl.tagName && existingEl.tagName.toLowerCase() === 'svg') return;
    if (this._lavanyaSymbolUrl) {
      const el = document.getElementById('gem-hero-symbol');
      if (el) {
        if (el.src !== this._lavanyaSymbolUrl) el.src = this._lavanyaSymbolUrl;
        el.classList.add('ready');
      }
      return;
    }
    if (this._lavanyaSymbolLoading) return;
    this._lavanyaSymbolLoading = true;

    const trySrcs = ['./icon-512.png', './icon.svg', './icon-192.png'];
    const tryLoad = (idx) => {
      if (idx >= trySrcs.length) {
        this._lavanyaSymbolLoading = false;
        const el = document.getElementById('gem-hero-symbol');
        if (el) el.classList.add('ready');
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const w = img.naturalWidth || 192;
          const h = img.naturalHeight || 192;
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const idata = ctx.getImageData(0, 0, w, h);
          const d = idata.data;

          // Sample 4 edge midpoints (slightly inset) to check if icon has a solid white/light bg
          const samplePts = [
            [Math.floor(w * 0.5), Math.max(1, Math.floor(h * 0.04))],
            [Math.floor(w * 0.5), Math.min(h - 2, Math.floor(h * 0.96))],
            [Math.max(1, Math.floor(w * 0.04)), Math.floor(h * 0.5)],
            [Math.min(w - 2, Math.floor(w * 0.96)), Math.floor(h * 0.5)]
          ];
          let lightCount = 0;
          for (const [sx, sy] of samplePts) {
            const o = (sy * w + sx) * 4;
            if (d[o + 3] > 180 && Math.min(d[o], d[o + 1], d[o + 2]) > 205) {
              lightCount++;
            }
          }

          if (lightCount >= 2) {
            // Color-to-Alpha: cleanly strip white background & un-premultiply edges (zero white halo on black!)
            for (let p = 0; p < d.length; p += 4) {
              const r = d[p], g = d[p + 1], b = d[p + 2], origA = d[p + 3] / 255;
              const mn = Math.min(r, g, b);
              const distW = (255 - mn) / 255;
              let a = (distW - 0.08) / (0.26 - 0.08);
              if (a < 0) a = 0;
              if (a > 1) a = 1;
              const finalA = a * origA;
              if (finalA <= 0.01) {
                d[p] = 0; d[p + 1] = 0; d[p + 2] = 0; d[p + 3] = 0;
              } else {
                const aSafe = Math.max(a, 0.08);
                d[p]     = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - a)) / aSafe)));
                d[p + 1] = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - a)) / aSafe)));
                d[p + 2] = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - a)) / aSafe)));
                d[p + 3] = Math.round(finalA * 255);
              }
            }
            ctx.putImageData(idata, 0, 0);
          }

          // Auto-crop tightly around the visible inner symbol & center in a crisp 160x160 square
          let minX = w, minY = h, maxX = 0, maxY = 0;
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              if (d[(y * w + x) * 4 + 3] > 32) {
                if (x < minX) minX = x;
                if (y < minY) minY = y;
                if (x > maxX) maxX = x;
                if (y > maxY) maxY = y;
              }
            }
          }

          let outUrl = '';
          if (maxX > minX + 6 && maxY > minY + 6) {
            const bw = maxX - minX + 1;
            const bh = maxY - minY + 1;
            const outSize = 160;
            const pad = 6;
            const scale = Math.min((outSize - pad * 2) / bw, (outSize - pad * 2) / bh);
            const dw = Math.round(bw * scale);
            const dh = Math.round(bh * scale);
            const dx = Math.round((outSize - dw) / 2);
            const dy = Math.round((outSize - dh) / 2);
            const outC = document.createElement('canvas');
            outC.width = outSize;
            outC.height = outSize;
            const octx = outC.getContext('2d');
            octx.imageSmoothingEnabled = true;
            octx.imageSmoothingQuality = 'high';
            octx.drawImage(c, minX, minY, bw, bh, dx, dy, dw, dh);
            outUrl = outC.toDataURL('image/png');
          } else {
            outUrl = c.toDataURL('image/png');
          }

          this._lavanyaSymbolUrl = outUrl;
          this._lavanyaSymbolLoading = false;
          const el = document.getElementById('gem-hero-symbol');
          if (el) {
            el.src = outUrl;
            el.classList.add('ready');
          }
        } catch (_) {
          this._lavanyaSymbolUrl = trySrcs[idx];
          this._lavanyaSymbolLoading = false;
          const el = document.getElementById('gem-hero-symbol');
          if (el) {
            el.src = trySrcs[idx];
            el.classList.add('ready');
          }
        }
      };
      img.onerror = () => tryLoad(idx + 1);
      img.src = trySrcs[idx];
    };
    tryLoad(0);
  },

  render() {
    const pane = document.getElementById('view-chat');
    if (!pane) return;

    const chat = this.getActiveChat();
    const isHome = !chat || !chat.messages || chat.messages.length === 0;
    pane.classList.toggle('is-home', isHome);
    pane.classList.toggle('is-temp-chat', Boolean(this.isTempChat));

    const pDisp = GeminiAPI.getActiveProviderDisplay();
    const pillTitle = pDisp.title;
    const pillSub = pDisp.sub;

    const prof = Store.state.profile || {};
    const avatarInitial = (prof.initial || prof.name?.[0] || 'S').toUpperCase();
    const avatarBg = prof.avatarColor || '#1a73e8';
    const hasActiveKey = pDisp.hasKey;

    const activeGemId = chat?.gemId || this._pendingGemId;
    const activeGem = activeGemId ? Store.state.gems.find((g) => g.id === activeGemId) : null;

    let bannerHtml = '';
    if (activeGem) {
      bannerHtml = `
        <div class="active-mode-banner">
          <span>Gem active: ${MD.escapeHtml(activeGem.name)}</span>
          <button onclick="ChatUI.clearMode()" style="font-weight:700">&times;</button>
        </div>`;
    } else if (chat?.mode === 'council' || this.activeToolMode === 'council') {
      const rosterNames = (typeof ProTools !== 'undefined' && ProTools.getCouncilRosterLabel) ? ProTools.getCouncilRosterLabel() : 'Gemini • Claude/Neon • ChatGPT/Hydrogen';
      bannerHtml = `
        <div class="active-mode-banner" style="background:rgba(197,138,249,0.14);border-color:rgba(197,138,249,0.35)">
          <span>👥 AI Council Group (${MD.escapeHtml(rosterNames)})</span>
          <button onclick="ChatUI.clearMode()" title="Exit Council Group Mode" style="font-weight:700">&times;</button>
        </div>`;
    } else if (this.activeToolMode === 'guided' || this.activeToolMode === 'canvas' || this.activeToolMode === 'research' || this.activeToolMode === 'images') {
      bannerHtml = '';
    } else if (this._pendingStylePrompt) {
      bannerHtml = `
        <div class="active-mode-banner">
          <span>Custom Style applied</span>
          <button onclick="ChatUI.clearMode()" style="font-weight:700">&times;</button>
        </div>`;
    }

    let feedHtml = '';
    if (isHome) {
      const rawName = (prof.name || '').trim();
      const firstName = rawName && rawName !== 'Personal Workspace' ? rawName.split(' ')[0] : '';
      const greet = MD.escapeHtml(this._getTimeBasedGreeting(firstName));

      const noKeyPill = !hasActiveKey
        ? `<button type="button" class="gem-key-pill" onclick="App.navigate('settings','account')">
             <i data-lucide="key-round" style="width:13px;height:13px"></i>
             <span>Add API Key to start</span>
           </button>`
        : '';

      const suggestionsHtml = this.homeTab === 'task'
        ? `
          <button type="button" class="gem-sugg-row" onclick="App.navigate('scheduled')">
            <span class="gem-sugg-icon"><i data-lucide="clock" style="width:20px;height:20px"></i></span>
            <span>Open Scheduled Tasks &amp; routines</span>
          </button>
          <button type="button" class="gem-sugg-row" onclick="ChatUI.activateTool('guided')">
            <span class="gem-sugg-icon"><i data-lucide="graduation-cap" style="width:20px;height:20px"></i></span>
            <span>Start Guided Learning step-by-step</span>
          </button>
          <button type="button" class="gem-sugg-row" onclick="App.navigate('notebooks')">
            <span class="gem-sugg-icon"><i data-lucide="book-open" style="width:20px;height:20px"></i></span>
            <span>Open Notebooks &amp; saved sources</span>
          </button>
        `
        : `
          <button type="button" class="gem-sugg-row" onclick="ChatUI.activateTool('images')">
            <span class="gem-sugg-icon"><i data-lucide="palette" style="width:20px;height:20px"></i></span>
            <span>Create an image or visual design</span>
          </button>
          <button type="button" class="gem-sugg-row" onclick="ChatUI.activateTool('research')">
            <span class="gem-sugg-icon"><i data-lucide="compass" style="width:20px;height:20px"></i></span>
            <span>Deep research any topic</span>
          </button>
          <button type="button" class="gem-sugg-row" onclick="ChatUI.activateTool('canvas')">
            <span class="gem-sugg-icon"><i data-lucide="code-2" style="width:20px;height:20px"></i></span>
            <span>Open Canvas for code &amp; writing</span>
          </button>
        `;

      const tempBubbleHeroSvg = `<svg class="gem-temp-hero-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" stroke-dasharray="3.2 2.8"/></svg>`;
      if (this.isTempChat) {
        feedHtml = `
          <div class="gem-home-wrap gem-temp-home">
            <div class="gem-hero">
              ${tempBubbleHeroSvg}
              <h1 class="gem-greeting">Just stopping by?</h1>
              <p class="gem-temp-sub">Temporary chats won&rsquo;t appear in your history or use your saved memory.</p>
              ${noKeyPill}
            </div>
          </div>
        `;
      } else {
        feedHtml = `
          <div class="gem-home-wrap">
            <div class="gem-hero">
              <div class="gem-brand-symbol-wrap" aria-hidden="true">
                <svg id="gem-hero-symbol" class="gem-brand-symbol gem-brand-svg ready" viewBox="0 0 256 256" fill="none" aria-hidden="true"><defs><linearGradient id="lvCyan0" x1="128" y1="10" x2="128" y2="128" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#12E5FF"/><stop offset="52%" stop-color="#05A4F5"/><stop offset="100%" stop-color="#1B56DF"/></linearGradient><linearGradient id="lvPurp0" x1="128" y1="10" x2="128" y2="128" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#D247F6"/><stop offset="52%" stop-color="#9A3EE8"/><stop offset="100%" stop-color="#4842DE"/></linearGradient></defs><g fill="url(#lvPurp0)" fill-rule="evenodd" fill-opacity="0.88"><path d="M128.000,10.000 C177.560,47.760 177.560,97.320 128.000,128.000 C78.440,97.320 78.440,47.760 128.000,10.000Z M128.000,29.470 C159.270,56.020 159.270,91.420 128.000,113.250 C96.730,91.420 96.730,56.020 128.000,29.470Z" transform="rotate(45 128 128)"/><path d="M128.000,10.000 C177.560,47.760 177.560,97.320 128.000,128.000 C78.440,97.320 78.440,47.760 128.000,10.000Z M128.000,29.470 C159.270,56.020 159.270,91.420 128.000,113.250 C96.730,91.420 96.730,56.020 128.000,29.470Z" transform="rotate(135 128 128)"/><path d="M128.000,10.000 C177.560,47.760 177.560,97.320 128.000,128.000 C78.440,97.320 78.440,47.760 128.000,10.000Z M128.000,29.470 C159.270,56.020 159.270,91.420 128.000,113.250 C96.730,91.420 96.730,56.020 128.000,29.470Z" transform="rotate(225 128 128)"/><path d="M128.000,10.000 C177.560,47.760 177.560,97.320 128.000,128.000 C78.440,97.320 78.440,47.760 128.000,10.000Z M128.000,29.470 C159.270,56.020 159.270,91.420 128.000,113.250 C96.730,91.420 96.730,56.020 128.000,29.470Z" transform="rotate(315 128 128)"/></g><g fill="url(#lvCyan0)" fill-rule="evenodd" fill-opacity="0.88"><path d="M128.000,10.000 C177.560,47.760 177.560,97.320 128.000,128.000 C78.440,97.320 78.440,47.760 128.000,10.000Z M128.000,29.470 C159.270,56.020 159.270,91.420 128.000,113.250 C96.730,91.420 96.730,56.020 128.000,29.470Z"/><path d="M128.000,10.000 C177.560,47.760 177.560,97.320 128.000,128.000 C78.440,97.320 78.440,47.760 128.000,10.000Z M128.000,29.470 C159.270,56.020 159.270,91.420 128.000,113.250 C96.730,91.420 96.730,56.020 128.000,29.470Z" transform="rotate(90 128 128)"/><path d="M128.000,10.000 C177.560,47.760 177.560,97.320 128.000,128.000 C78.440,97.320 78.440,47.760 128.000,10.000Z M128.000,29.470 C159.270,56.020 159.270,91.420 128.000,113.250 C96.730,91.420 96.730,56.020 128.000,29.470Z" transform="rotate(180 128 128)"/><path d="M128.000,10.000 C177.560,47.760 177.560,97.320 128.000,128.000 C78.440,97.320 78.440,47.760 128.000,10.000Z M128.000,29.470 C159.270,56.020 159.270,91.420 128.000,113.250 C96.730,91.420 96.730,56.020 128.000,29.470Z" transform="rotate(270 128 128)"/></g></svg>
              </div>
              <h1 class="gem-greeting">${greet}</h1>
              ${noKeyPill}
            </div>
            <div class="gem-suggestions">
              ${suggestionsHtml}
            </div>
          </div>
        `;
      }
    } else {
      const totalMsgs = chat.messages.length;
      const limit = this._visibleMsgLimit || 30;
      const startIdx = totalMsgs > limit ? totalMsgs - limit : 0;
      const loadOlderHtml = startIdx > 0
        ? `<div class="chat-load-older-wrap"><button type="button" class="chat-load-older-btn" onclick="ChatUI.showMoreMessages()">⬆️ आधीचे ${startIdx} मेसेजेस पहा (Show earlier)</button></div>`
        : '';
      feedHtml = loadOlderHtml + chat.messages.slice(startIdx).map((m, i) => this._renderMessage(m, startIdx + i)).join('');
      if (this.isGenerating && !this.streamingMsgId) {
        const tempStageAttr = (this._pinnedTurn && this._pinnedTurn.minHeightPx > 0)
          ? ` style="min-height:${this._pinnedTurn.minHeightPx}px" data-turn-stage="1"`
          : '';
        feedHtml += `
          <div class="msg-row-ai is-streaming" id="temp-gen-row"${tempStageAttr}>
            <div class="gem-live-thinking is-dots-only">
              <span class="gem-live-dots" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
              <span class="gem-live-text"></span>
            </div>
          </div>`;
      }
    }

    const attStrip = this.pendingAttachments.length > 0
      ? `<div class="pending-attachments">
          ${this.pendingAttachments.map((a) => a.kind === 'image'
            ? `<div class="pending-img-thumb ${a.annotated ? 'marked' : ''}">
                 <img src="${a.dataUrl}" alt="Photo" title="Tap to Draw / Markup" onclick="ProTools.openPhotoMarkup('${a.id}')">
                 <button type="button" class="pending-img-edit" title="Draw / Markup" onclick="ProTools.openPhotoMarkup('${a.id}')">
                   <i data-lucide="${a.annotated ? 'check' : 'pencil'}"></i>
                 </button>
                 <button type="button" class="pending-img-remove" title="Remove photo" onclick="ChatUI.removeAttachment('${a.id}')">&times;</button>
               </div>`
            : `<div class="pending-chip">
                 <i data-lucide="${a.kind === 'large' ? 'cloud-upload' : 'file-text'}" style="width:16px;height:16px;flex-shrink:0;${a.kind === 'large' ? 'color:#34a853' : ''}"></i>
                 <span>${MD.escapeHtml(a.name)}${a.sizeLabel ? ` (${a.sizeLabel})` : ''}</span>
                 <button class="pending-remove" onclick="ChatUI.removeAttachment('${a.id}')">&times;</button>
               </div>`
          ).join('')}
        </div>`
      : '';

    const isToolCard = ['images', 'canvas', 'research', 'guided', 'video', 'music'].includes(this.activeToolMode);
    const homeTabsHtml = (isHome && !this.isTempChat && !isToolCard && this.pendingAttachments.length === 0)
      ? `<div class="gem-mode-tabs">
           <button type="button" class="gem-mode-tab ${this.homeTab === 'chat' ? 'active' : ''}" onclick="ChatUI.setHomeTab('chat')">Chat</button>
           <button type="button" class="gem-mode-tab ${this.homeTab === 'task' ? 'active' : ''}" onclick="ChatUI.setHomeTab('task')">Task</button>
         </div>`
      : '';

    const primaryIsSend = this.pendingAttachments.length > 0;
    const primaryBtnClass = this.isGenerating
      ? 'stopping'
      : (primaryIsSend ? '' : 'live-idle');
    const primaryBtnContent = this.isGenerating
      ? this._stopOutlineSvg()
      : `<i data-lucide="${primaryIsSend ? 'arrow-up' : 'audio-lines'}"></i>`;
    const primaryBtnMode = this.isGenerating ? 'stop' : (primaryIsSend ? 'send' : 'live');
    const primaryBtnTitle = this.isGenerating
      ? 'Stop'
      : (primaryIsSend ? 'Send' : 'Live Voice Mode (Hands-Free)');

    const avatarDotColor = pDisp.isLocal ? (hasActiveKey ? '#81c995' : '#fbbc04') : (!hasActiveKey ? '#fbbc04' : (!pDisp.isGemini ? '#c58af9' : ''));
    const avatarDot = avatarDotColor
      ? `<span class="top-avatar-dot" style="background:${avatarDotColor}"></span>`
      : '';

    pane.classList.remove('is-image-studio');
    const topHeaderHtml = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" title="Menu" onclick="App.openSidebar()"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="9.5" x2="20" y2="9.5"/><line x1="4" y1="14.5" x2="20" y2="14.5"/></svg></button>
          <button class="model-pill" onclick="ChatUI.openModelSelector(event)">
            <span>${MD.escapeHtml(pillTitle)}</span>
            ${pillSub ? `<span class="model-sub">${MD.escapeHtml(pillSub)}</span>` : ''}
            <i data-lucide="chevron-down"></i>
          </button>
        </div>
        <div class="top-bar-right">
          ${this.isTempChat
            ? `<button class="icon-btn" title="Exit Temporary Chat" onclick="ChatUI.toggleTempChat()"><i data-lucide="x"></i></button>`
            : (isHome
                ? `<button class="icon-btn" title="Temporary Chat" onclick="ChatUI.toggleTempChat()"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" stroke-dasharray="3.2 2.8"/></svg></button>`
                : `<button class="icon-btn top-new-chat-btn" title="New chat" onclick="App.newChat()"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/></svg></button>
                   <button class="icon-btn" title="Chat options" onclick="ChatUI.openChatMenu(event)"><i data-lucide="more-horizontal"></i></button>`)}
          ${(isHome && !this.isGenerating) ? `
          <button type="button" class="top-avatar-btn calm-avatar" title="Quick Controls &amp; Profile" style="background:${MD.escapeHtml(avatarBg)}" onclick="App.openQuickControlsSheet()">
            ${MD.escapeHtml(avatarInitial)}${avatarDot}
          </button>` : ''}
        </div>
      </header>`;

    // Main screen 'Image' mode stays clean & empty with just the bottom Image tool pill (Studio lives in Left Sidebar -> Images!)

    pane.innerHTML = `
      ${topHeaderHtml}

      <div id="chat-feed" class="chat-feed">${feedHtml}</div>

      <div class="prompt-dock ${this.editingMsgIdx !== null ? 'hidden' : ''}">
        ${bannerHtml}
        <div id="voice-rec-slot"></div>
        <div id="at-mention-menu" class="at-mention-menu hidden"></div>
        <div id="magic-enhance-slot"></div>
        ${homeTabsHtml}
        ${isToolCard ? (() => {
          const isPaidMedia = typeof GeminiAPI !== 'undefined' && GeminiAPI.hasPaidMediaKey && GeminiAPI.hasPaidMediaKey();
          const toolMetaMap = {
            images:   { label: 'Image',    icon: 'image-plus',        placeholder: 'Describe an image to create or edit...', isMedia: true },
            canvas:   { label: 'Canvas',   icon: 'layout-panel-left', placeholder: "Let's write or build together" },
            research: { label: 'Research', icon: 'globe',             placeholder: 'What do you want to research?' },
            guided:   { label: 'Learn',    icon: 'book-open-text',    placeholder: 'What do you want to learn?' },
            video:    { label: 'Video',    icon: 'clapperboard',      placeholder: 'Describe a video scene or attach a photo', isMedia: true },
            music:    { label: 'Music',    icon: 'music',             placeholder: 'Describe mood, style, instruments or lyrics' }
          };
          const toolMeta = toolMetaMap[this.activeToolMode] || toolMetaMap.guided;
          const whiteXSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>`;
          const gIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.24 10.285V14.4h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.439-3.389-7.439-7.574s3.345-7.574 7.439-7.574c2.33 0 3.891.989 4.785 1.849l3.254-3.138C18.189 1.186 15.479 0 12.24 0c-6.635 0-12 5.365-12 12s5.365 12 12 12c6.926 0 11.52-4.869 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z"/></svg>`;
          const toolSendClass = this.isGenerating
            ? 'stopping'
            : (primaryIsSend ? 'tool-send-active' : 'tool-send-idle');
          const toolSendContent = this.isGenerating ? this._stopOutlineSvg() : '<i data-lucide="arrow-up"></i>';
          const researchBottom = this.activeToolMode === 'images'
            ? `<div class="img-comp-bottom-pills">
                 <button type="button" class="img-param-pill" title="Aspect ratio" onclick="ChatUI.cycleMainImgAspect()">
                   <i data-lucide="ratio"></i>
                   <span>${MD.escapeHtml(this._imgStudioAspect || '1:1')}</span>
                 </button>
                 <button type="button" class="img-param-pill" title="Image quality" onclick="ChatUI.cycleMainImgQuality()">
                   <i data-lucide="sparkles"></i>
                   <span>${MD.escapeHtml(this._imgStudioQuality || 'Standard')}</span>
                 </button>
                 <button type="button" class="img-param-pill" title="Attach photo" onclick="ChatUI.triggerPhotos()">
                   <i data-lucide="image"></i>
                   <span>Photo</span>
                 </button>
               </div>`
            : (this.activeToolMode === 'research'
            ? `<div class="img-comp-bottom-pills">
                 <button type="button" class="img-param-pill ${this._researchSourcesOn ? 'sources-on' : ''}" onclick="ChatUI.toggleResearchSources()">
                   ${gIconSvg}
                   <span>Sources</span>
                 </button>
                 <button type="button" class="img-param-pill" onclick="ChatUI.triggerFiles()">
                   <i data-lucide="upload"></i>
                   <span>Files</span>
                 </button>
               </div>`
            : (this.activeToolMode === 'video'
                ? `<div class="img-comp-bottom-pills">
                     <button type="button" class="img-param-pill" title="Clip duration" onclick="ChatUI.cycleVideoDuration()">
                       <i data-lucide="clock"></i>
                       <span>${MD.escapeHtml(this._videoDuration)}</span>
                     </button>
                     <button type="button" class="img-param-pill" title="Aspect ratio" onclick="ChatUI.cycleVideoAspect()">
                       <i data-lucide="ratio"></i>
                       <span>${MD.escapeHtml(this._videoAspect)}</span>
                     </button>
                     <button type="button" class="img-param-pill" title="Video quality" onclick="ChatUI.cycleVideoResolution()">
                       <i data-lucide="sparkles"></i>
                       <span>${MD.escapeHtml(this._videoResolution)}</span>
                     </button>
                   </div>`
                : (this.activeToolMode === 'music'
                    ? `<div class="img-comp-bottom-pills">
                         <button type="button" class="img-param-pill sources-on" title="Toggle 30s Clip / Full Song" onclick="ChatUI.toggleMusicMode()">
                           <i data-lucide="disc-3"></i>
                           <span>${this._musicMode === 'full' ? 'Full Song (Lyria 3.5)' : '30s Clip'}</span>
                         </button>
                         <button type="button" class="img-param-pill" title="Toggle MP3 / WAV" onclick="ChatUI.toggleMusicFormat()">
                           <i data-lucide="file-audio"></i>
                           <span>${this._musicFormat.toUpperCase()}</span>
                         </button>
                       </div>`
                    : '')));
          return `
            <div class="tool-mode-composer">
              <div class="tool-comp-top">
                <span class="tool-mode-pill">
                  <i data-lucide="${toolMeta.icon}"></i>
                  <span>${toolMeta.label}</span>
                  ${(toolMeta.isMedia && isPaidMedia) ? '<span class="paid-micro-badge">PAID</span>' : ''}
                  <button type="button" class="img-white-x-dot sm" title="Exit ${toolMeta.label} mode" onclick="ChatUI.clearMode()">${whiteXSvg}</button>
                </span>
              </div>
              ${attStrip}
              <textarea id="chat-input" class="img-comp-textarea" rows="1" lang="mr" autocomplete="on" autocorrect="on" autocapitalize="sentences" spellcheck="true" enterkeyhint="enter" placeholder="${toolMeta.placeholder}" oninput="ChatUI.autoGrow(this)" onkeydown="ChatUI.handleKeydown(event)"></textarea>
              <div class="img-comp-controls">
                <button type="button" class="icon-btn prompt-plus-btn" title="Add tools &amp; files" onclick="ChatUI.openToolsSheet()"><i data-lucide="plus"></i></button>
                <div class="img-comp-right-btns">
                  <button type="button" class="icon-btn sm mic-btn ${this.isRecording ? 'recording' : ''} ${this.isGenerating ? 'is-hidden' : ''}" id="btn-mic" title="Voice input" onclick="ChatUI.toggleVoiceInput()"><i data-lucide="mic"></i></button>
                  <button type="button" class="prompt-send-btn ${toolSendClass}" id="btn-send" data-mode="${this.isGenerating ? 'stop' : 'send'}" title="${this.isGenerating ? 'Stop' : 'Send'}" onclick="ChatUI.handlePrimaryAction()">
                    ${toolSendContent}
                  </button>
                </div>
              </div>
              ${researchBottom}
            </div>`;
        })() : `
        <div class="prompt-capsule single-line-pill ${this.pendingAttachments.length > 0 ? 'has-attachments' : ''}">
          ${attStrip}
          <div class="prompt-pill-row">
            <button type="button" class="icon-btn prompt-plus-btn" title="Add tools &amp; files" onclick="ChatUI.openToolsSheet()"><i data-lucide="plus"></i></button>
            <textarea id="chat-input" class="prompt-textarea" rows="1" lang="mr" autocomplete="on" autocorrect="on" autocapitalize="sentences" spellcheck="true" enterkeyhint="enter" placeholder="Ask Lavanya" oninput="ChatUI.autoGrow(this)" onkeydown="ChatUI.handleKeydown(event)"></textarea>
            <div class="prompt-pill-actions">
              <button type="button" class="icon-btn sm magic-enhance-btn is-hidden" id="btn-magic-enhance" title="Magic Prompt Enhancer" onclick="ProTools.enhancePrompt()"><i data-lucide="sparkles"></i></button>
              <button type="button" class="icon-btn sm mic-btn ${this.isRecording ? 'recording' : ''} ${this.isGenerating ? 'is-hidden' : ''}" id="btn-mic" title="Voice input" onclick="ChatUI.toggleVoiceInput()"><i data-lucide="mic"></i></button>
              <button type="button" class="prompt-send-btn ${primaryBtnClass}" id="btn-send" data-mode="${primaryBtnMode}" title="${primaryBtnTitle}" onclick="ChatUI.handlePrimaryAction()">
                ${primaryBtnContent}
              </button>
            </div>
          </div>
        </div>`}
      </div>
    `;

    App.refreshIcons();
    this._hydrateChatMedia();
    if (isHome && !this.isTempChat) {
      this._ensureLavanyaSymbol();
    }
    this._attachFeedScrollWatcher();
    if (!isHome) {
      this._syncUserBubbleShapes();
    }
    if (!isHome && this.editingMsgIdx === null) {
      this._applyPostRenderScroll();
    }
  },

  isAutoScrollEnabled: true,
  _userScrolledUp: false,
  _isUserTouchingFeed: false,
  _scrollTimers: [],
  _lastSentUserMsgId: null,
  _lastScrollLockTs: 0,
  _vvBound: false,
  _pinnedTurn: null,

  _clearTurnStages(feedEl = null) {
    const feed = feedEl || document.getElementById('chat-feed');
    if (!feed) return;
    feed.querySelectorAll('[data-turn-stage]').forEach((el) => {
      el.style.minHeight = '';
      el.removeAttribute('data-turn-stage');
    });
  },

  _applyActiveTurnStage() {
    return 0;
  },

  _clearScrollTimers() {
    if (Array.isArray(this._scrollTimers)) {
      for (const t of this._scrollTimers) clearTimeout(t);
    }
    this._scrollTimers = [];
  },

  _markUserManualScrollUp() {
    this.isAutoScrollEnabled = false;
    this._userScrolledUp = true;
    this._pinnedTurn = null;
    this._clearScrollTimers();
  },

  _attachFeedScrollWatcher() {
    const feed = document.getElementById('chat-feed');
    if (!feed) return;
    let touchStartY = 0;
    let lastScrollTop = feed.scrollTop;

    feed.addEventListener('touchstart', (ev) => {
      this._isUserTouchingFeed = true;
      this._clearScrollTimers();
      if (ev.touches && ev.touches.length > 0) {
        touchStartY = ev.touches[0].clientY;
      }
      const dist = feed.scrollHeight - feed.scrollTop - feed.clientHeight;
      if (dist > 40) {
        this._markUserManualScrollUp();
      }
      const bub = ev.target && ev.target.closest ? ev.target.closest('.user-bubble.editable[data-msg-idx]') : null;
      if (bub) {
        const bIdx = Number(bub.getAttribute('data-msg-idx'));
        if (!Number.isNaN(bIdx)) this._startBubbleHold(bIdx, bub, ev);
      }
    }, { passive: true });

    feed.addEventListener('touchmove', (ev) => {
      this._cancelBubbleHold();
      if (ev.touches && ev.touches.length > 0) {
        const dy = ev.touches[0].clientY - touchStartY;
        if (dy > 4) {
          this._markUserManualScrollUp();
        }
      }
    }, { passive: true });

    const endTouch = () => {
      this._isUserTouchingFeed = false;
      this._cancelBubbleHold();
    };
    feed.addEventListener('touchend', endTouch, { passive: true });
    feed.addEventListener('touchcancel', endTouch, { passive: true });

    feed.addEventListener('wheel', (ev) => {
      if (ev.deltaY < 0) {
        this._markUserManualScrollUp();
      }
    }, { passive: true });

    feed.addEventListener('scroll', () => {
      // NEVER mutate scrollTop inside onScroll — only observe user scroll state!
      const curTop = feed.scrollTop;
      const distFromBottom = feed.scrollHeight - curTop - feed.clientHeight;
      const movedUp = curTop < lastScrollTop - 2;
      lastScrollTop = curTop;

      if (movedUp || distFromBottom > 40) {
        this.isAutoScrollEnabled = false;
        this._userScrolledUp = true;
        this._clearScrollTimers();
      } else if (distFromBottom <= 20 && !this._isUserTouchingFeed) {
        this.isAutoScrollEnabled = true;
        this._userScrolledUp = false;
      }
    }, { passive: true });
  },

  _scrollFeedNow(anchorUserMsgId = null, preferUserTopIfTall = false, allowOneTime = false) {
    if (this._isUserTouchingFeed) return;
    if ((!this.isAutoScrollEnabled || this._userScrolledUp) && !allowOneTime) return;
    const feed = document.getElementById('chat-feed');
    if (!feed) return;
    feed.scrollTop = feed.scrollHeight;
  },

  _applyPostRenderScroll(opts = {}) {
    this._clearScrollTimers();
    if (this._isUserTouchingFeed) return;
    if ((!this.isAutoScrollEnabled || this._userScrolledUp) && !opts.force) return;
    this._lastScrollLockTs = Date.now();
    // Strictly ONE-TIME scroll to bottom — zero delayed 120ms/320ms snap-back timers!
    this._scrollFeedNow(null, false, Boolean(opts.force));
    requestAnimationFrame(() => {
      if (!this._isUserTouchingFeed && this.isAutoScrollEnabled && !this._userScrolledUp) {
        const feed = document.getElementById('chat-feed');
        if (feed) feed.scrollTop = feed.scrollHeight;
      }
    });
  },

  _renderMessage(m, idx) {
    if (m.role === 'user') {
      const atts = (m.attachments || []).length > 0
        ? `<div class="msg-attachments">
            ${m.attachments.map((a) => {
              if (a.kind === 'image' && (a.mediaId || a.previewUrl)) {
                const cached = a.mediaId ? (this._mediaDataUrlCache[a.mediaId] || '') : '';
                const initSrc = cached || a.previewUrl || '';
                const midAttr = a.mediaId ? `data-media-id="${MD.escapeHtml(a.mediaId)}"` : '';
                return `<img class="att-thumb" loading="lazy" decoding="async" ${midAttr} ${initSrc ? `src="${initSrc}"` : ''} alt="${MD.escapeHtml(a.name)}" onclick="ChatUI.openChatImageLightbox('${MD.escapeHtml(a.mediaId || '')}', this.src)">`;
              }
              return `<span class="att-file-badge"><i data-lucide="file-text" style="width:14px;height:14px"></i>${MD.escapeHtml(a.name)}</span>`;
            }).join('')}
          </div>`
        : '';

      if (this.editingMsgIdx === idx) {
        return `
          <div class="msg-row-user">
            ${atts}
            <div class="user-edit-card compact">
              <textarea id="inline-edit-textarea" class="user-edit-textarea" rows="1" lang="mr" oninput="ChatUI.autoGrowEdit(this)" onkeydown="if(event.key==='Escape'){ChatUI.cancelEditMessage();}else if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){ChatUI.submitEditMessage(${idx});}">${MD.escapeHtml(m.text || '')}</textarea>
              <div class="user-edit-footer">
                <button type="button" class="user-edit-btn cancel" onclick="ChatUI.cancelEditMessage()">Cancel</button>
                <button type="button" class="user-edit-btn save" onclick="ChatUI.submitEditMessage(${idx})">Update</button>
              </div>
            </div>
          </div>
        `;
      }

      const uId = m.id || `u_${idx}`;
      return `
        <div class="msg-row-user" id="msg-row-${uId}">
          ${atts}
          ${m.text ? `
            <div class="user-bubble-wrap">
              <button type="button" class="user-bubble-edit-trigger" title="Copy or Edit" onclick="ChatUI.openUserMsgMenu(${idx}, this, event)">
                <i data-lucide="pencil"></i>
              </button>
              <div class="user-bubble editable ${(!String(m.text || '').includes('\n') && String(m.text || '').trim().length <= 28) ? 'is-single-line' : ''}" data-msg-idx="${idx}" title="Hold to Copy or Edit" oncontextmenu="ChatUI.openUserMsgMenu(${idx}, this, event)">${MD.escapeHtml(m.text)}</div>
            </div>
          ` : ''}
        </div>
      `;
    }

    const msgId = m.id || `msg_${idx}`;
    const isStreamingThis = Boolean(this.isGenerating && this.streamingMsgId === msgId && !m.isComplete);
    const hasAiImg = Boolean(m.mediaId || m.imageDataUrl);
    const cachedAiSrc = m.mediaId ? (this._mediaDataUrlCache[m.mediaId] || '') : '';
    const initAiSrc = cachedAiSrc || m.imageDataUrl || '';
    const imgHtml = hasAiImg
      ? `<div class="ai-img-wrap" style="margin-top:8px">
           <img class="ai-generated-img" loading="lazy" decoding="async" ${m.mediaId ? `data-media-id="${MD.escapeHtml(m.mediaId)}"` : ''} ${initAiSrc ? `src="${initAiSrc}"` : ''} alt="Generated image" onclick="ChatUI.openChatImageLightbox('${MD.escapeHtml(m.mediaId || '')}', this.src)">
           <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
             <button type="button" class="btn btn-primary btn-sm" onclick="ChatUI.downloadChatImage('${MD.escapeHtml(m.mediaId || '')}', 'lavanya-ai-image-${msgId}.png')">
               <i data-lucide="download" style="width:14px;height:14px"></i> Download Image
             </button>
             <button type="button" class="btn btn-secondary btn-sm" onclick="ChatUI.openChatImageLightbox('${MD.escapeHtml(m.mediaId || '')}')">
               <i data-lucide="maximize-2" style="width:14px;height:14px"></i> Full View
             </button>
           </div>
         </div>`
      : '';

    const videoHtml = m.videoBlobId
      ? `<div class="ai-media-card">
           <video class="ai-gen-video" controls playsinline preload="metadata" data-media-blob-id="${MD.escapeHtml(m.videoBlobId)}"></video>
           <div class="ai-media-foot">
             <span class="ai-media-meta">${MD.escapeHtml(m.videoMeta || 'Gemini Omni 1.2 Flash • MP4')}</span>
             <button type="button" class="btn btn-primary btn-sm" onclick="ChatUI.downloadChatMediaBlob('${MD.escapeHtml(m.videoBlobId)}', 'lavanya-video-${msgId}.mp4')">
               <i data-lucide="download" style="width:14px;height:14px"></i> Download MP4
             </button>
           </div>
         </div>`
      : '';

    const audioHtml = m.audioBlobId
      ? `<div class="ai-media-card ai-music-card">
           <div class="ai-music-head">
             <span class="ai-music-badge"><i data-lucide="music"></i> ${MD.escapeHtml(m.audioMeta || 'Lyria Music')}</span>
             <button type="button" class="btn btn-primary btn-sm" onclick="ChatUI.downloadChatMediaBlob('${MD.escapeHtml(m.audioBlobId)}', 'lavanya-music-${msgId}.${MD.escapeHtml(m.audioExt || 'mp3')}')">
               <i data-lucide="download" style="width:14px;height:14px"></i> Download ${MD.escapeHtml((m.audioExt || 'mp3').toUpperCase())}
             </button>
           </div>
           <audio class="ai-gen-audio" controls preload="metadata" data-media-blob-id="${MD.escapeHtml(m.audioBlobId)}"></audio>
           ${m.audioLyrics ? `
             <details class="ai-lyrics-box">
               <summary>Lyrics &amp; Song Structure</summary>
               <pre class="ai-lyrics-pre">${MD.escapeHtml(m.audioLyrics)}</pre>
             </details>
           ` : ''}
         </div>`
      : '';

    const toolBadgesHtml = (!isStreamingThis && Array.isArray(m.toolsUsed) && m.toolsUsed.length > 0)
      ? `<div class="ai-tools-used">${m.toolsUsed.map((t) => `<span class="ai-tool-chip">${MD.escapeHtml(t)}</span>`).join('')}</div>`
      : '';
    const toolCardsHtml = (!isStreamingThis && Array.isArray(m.toolCards) && m.toolCards.length > 0 && typeof ConnectorsEngine !== 'undefined')
      ? ConnectorsEngine.renderToolCardsHtml(m.toolCards)
      : '';

    // Ephemeral Gemini-style live thinking (Stage 1: 3 dancing dots -> Stage 2: 4-dot constellation + headline)
    const liveHead = String(this._liveThoughtHeadline || '').trim();
    const thoughtBlockHtml = (isStreamingThis && !m.text)
      ? `<div id="stream-thought-slot-${msgId}">
           <div class="gem-live-thinking ${liveHead ? 'has-headline' : 'is-dots-only'}" id="stream-thought-row-${msgId}">
             <span class="gem-live-dots" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
             <span class="gem-live-text" id="stream-thought-text-${msgId}">${MD.escapeHtml(liveHead)}</span>
           </div>
         </div>`
      : '';

    const hasCouncilGroup = Boolean(m.councilGroup && typeof ProTools !== 'undefined' && ProTools.renderCouncilGroupHtml);
    let renderedMdHtml = '';
    if (!hasCouncilGroup && !isStreamingThis) {
      try {
        renderedMdHtml = MD.render(m.text || '');
      } catch (_) {
        renderedMdHtml = `<p>${MD.escapeHtml(m.text || '').replace(/\n/g, '<br>')}</p>`;
      }
    }
    const bodyContent = hasCouncilGroup
      ? ProTools.renderCouncilGroupHtml(m.councilGroup, idx, isStreamingThis)
      : (isStreamingThis
          ? (m.text ? `${this._renderStreamingHtml(m.text)}` : '')
          : `${toolBadgesHtml}${toolCardsHtml}${renderedMdHtml}${imgHtml}${videoHtml}${audioHtml}`);

    const fb = m.feedback || null;
    const actionsHtml = isStreamingThis
      ? ''
      : `<div class="ai-actions">
          <div class="ai-actions-left">
            <button type="button" class="ai-action-icon-btn ${fb === 'up' ? 'liked' : ''}" title="Good response" onclick="ChatUI.rateMsg(${idx}, 'up')">
              <i data-lucide="thumbs-up"></i>
            </button>
            <button type="button" class="ai-action-icon-btn ${fb === 'down' ? 'disliked' : ''}" title="Bad response" onclick="ChatUI.rateMsg(${idx}, 'down')">
              <i data-lucide="thumbs-down"></i>
            </button>
            <button type="button" class="ai-action-icon-btn" title="Share" onclick="ChatUI.shareSingleMsg(${idx})">
              <i data-lucide="share-2"></i>
            </button>
            <button type="button" class="ai-action-icon-btn" title="Copy" onclick="ChatUI.copyMsgByIdx(${idx}, this)">
              <i data-lucide="copy"></i>
            </button>
            <button type="button" class="ai-action-icon-btn" title="Regenerate" onclick="ChatUI.regenerateMessage(${idx})">
              <i data-lucide="rotate-cw"></i>
            </button>
            ${(Array.isArray(m.drafts) && m.drafts.length > 1) ? `
              <div class="draft-switcher" title="Switch between regenerated drafts">
                <button type="button" class="draft-nav-btn" ${(m.draftIndex ?? m.drafts.length - 1) <= 0 ? 'disabled' : ''} onclick="ChatUI.switchDraft(${idx}, -1)">&lsaquo;</button>
                <span class="draft-count">${(m.draftIndex ?? m.drafts.length - 1) + 1} / ${m.drafts.length}</span>
                <button type="button" class="draft-nav-btn" ${(m.draftIndex ?? m.drafts.length - 1) >= m.drafts.length - 1 ? 'disabled' : ''} onclick="ChatUI.switchDraft(${idx}, 1)">&rsaquo;</button>
              </div>
            ` : ''}
            <button type="button" class="ai-action-icon-btn" title="More options" onclick="ChatUI.openAiMsgMoreMenu(${idx})">
              <i data-lucide="more-horizontal"></i>
            </button>
          </div>
          <button type="button" class="ai-action-icon-btn tts-btn" title="Read aloud" onclick="ChatUI.speakMsgByIdx(${idx}, '${msgId}', this)">
            <i data-lucide="volume-2"></i>
          </button>
        </div>`;

    const stageAttr = (isStreamingThis && this._pinnedTurn && this._pinnedTurn.aiMsgId === msgId && this._pinnedTurn.minHeightPx > 0)
      ? ` style="min-height:${this._pinnedTurn.minHeightPx}px" data-turn-stage="1"`
      : '';
    return `
      <div class="msg-row-ai${isStreamingThis ? ' is-streaming' : ''}" id="msg-row-ai-${msgId}"${stageAttr}>
        ${thoughtBlockHtml}
        <div class="ai-body" id="stream-body-${msgId}">${bodyContent}</div>
        ${actionsHtml}
      </div>
    `;
  },

  _sparkleSvgHtml(isThinking = false) {
    return `<svg class="gem-msg-sparkle ${isThinking ? 'is-thinking' : ''}" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gSpkGrad" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#4285F4"/>
          <stop offset="52%" stop-color="#9B72CB"/>
          <stop offset="100%" stop-color="#D96570"/>
        </linearGradient>
      </defs>
      <path d="M14 2C15.1 9.1 18.9 12.9 26 14C18.9 15.1 15.1 18.9 14 26C12.9 18.9 9.1 15.1 2 14C9.1 12.9 12.9 9.1 14 2Z" fill="url(#gSpkGrad)"/>
    </svg>`;
  },

  _splitSafeStreamBlocks(fullText) {
    const raw = String(fullText || '');
    if (!raw) return { frozen: [], active: '' };
    const lines = raw.split('\n');
    const blocks = [];
    let current = [];
    let inFence = false;

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const trimmed = ln.trim();
      if (/^```/.test(trimmed)) {
        inFence = !inFence;
        current.push(ln);
        continue;
      }
      if (!inFence && trimmed === '' && current.length > 0) {
        blocks.push(current.join('\n'));
        current = [];
      } else {
        current.push(ln);
      }
    }
    const trailing = current.join('\n');
    if (inFence) {
      // Unclosed code fence must stay in active block so it never splits mid-code
      return { frozen: blocks, active: trailing };
    }
    if (trailing.trim()) {
      return { frozen: blocks, active: trailing };
    }
    if (blocks.length > 0) {
      const last = blocks.pop();
      return { frozen: blocks, active: last };
    }
    return { frozen: [], active: '' };
  },

  _paintStreamBlocks(bodyEl, fullText) {
    if (!bodyEl) return;
    const { frozen, active } = this._splitSafeStreamBlocks(fullText);

    let frozenWrap = bodyEl.querySelector(':scope > .stream-frozen-wrap');
    let activeWrap = bodyEl.querySelector(':scope > .stream-active-wrap');
    if (!frozenWrap || !activeWrap) {
      bodyEl.innerHTML = '<div class="stream-frozen-wrap"></div><div class="stream-active-wrap"></div>';
      frozenWrap = bodyEl.querySelector(':scope > .stream-frozen-wrap');
      activeWrap = bodyEl.querySelector(':scope > .stream-active-wrap');
      bodyEl.dataset.frozenCount = '0';
    }

    const prevFrozen = parseInt(bodyEl.dataset.frozenCount || '0', 10) || 0;
    if (frozen.length < prevFrozen) {
      // Text shrank/reset (e.g. fallback retry) -> rebuild frozen cleanly
      frozenWrap.innerHTML = '';
      for (let i = 0; i < frozen.length; i++) {
        const div = document.createElement('div');
        div.className = 'stream-block-frozen';
        div.innerHTML = MD.render(frozen[i]);
        frozenWrap.appendChild(div);
      }
      bodyEl.dataset.frozenCount = String(frozen.length);
    } else if (frozen.length > prevFrozen) {
      for (let i = prevFrozen; i < frozen.length; i++) {
        const div = document.createElement('div');
        div.className = 'stream-block-frozen';
        div.innerHTML = MD.render(frozen[i]);
        frozenWrap.appendChild(div);
      }
      bodyEl.dataset.frozenCount = String(frozen.length);
    }

    // Active block: avoid expensive highlight/full-doc re-render; render only trailing block
    const isUnclosedFence = ((active.match(/```/g) || []).length % 2) === 1;
    if (isUnclosedFence) {
      activeWrap.innerHTML = `<pre class="stream-raw-code"><code>${MD.escapeHtml(active)}</code></pre>`;
    } else {
      activeWrap.innerHTML = `${this._renderStreamingHtml(active)}`;
    }
  },

  _renderStreamingHtml(fullText) {
    const html = MD.render(fullText || '');
    // Softly fade-in the latest trailing word inside the final text node (pure opacity, zero blur!)
    return html.replace(/([^<>\s]+)(\s*<\/(?:p|li|strong|em|h\d)>)\s*$/i, '<span class="stream-word-in">$1</span>$2');
  },

  _activeStreamPacer: null,

  // Devanagari-safe word boundary stepper: NEVER splits inside a Marathi akshar/matra/jodakshar!
  _advanceWordBoundary(text, fromIdx, wordSteps = 1) {
    const len = text.length;
    let idx = fromIdx;
    let steps = Math.max(1, wordSteps | 0);
    while (steps > 0 && idx < len) {
      // Consume leading whitespace/newlines
      while (idx < len && /\s/.test(text[idx])) idx++;
      // Consume one complete word token (including Devanagari combining marks)
      while (idx < len && !/\s/.test(text[idx])) idx++;
      // Include trailing single space if present for natural spacing
      if (idx < len && text[idx] === ' ') idx++;
      steps--;
    }
    return Math.min(len, idx);
  },

  _createStreamPacer(aiMsg, onPaintCb) {
    let targetText = '';
    let shownLen = 0;
    let rafId = 0;
    let lastTickTs = 0;
    let draining = false;
    let stopped = false;
    let drainStartTs = 0;
    let resolveFinish = null;

    const paintNow = (txt) => {
      if (stopped) return;
      if (txt && txt.trim()) {
        ChatUI._clearLiveThought(aiMsg.id);
      }
      const bodyEl = document.getElementById(`stream-body-${aiMsg.id}`);
      if (bodyEl) {
        ChatUI._paintStreamBlocks(bodyEl, txt);
      }
      // Never forcibly pull scroll down during streaming — user scrolls freely!
      if (typeof onPaintCb === 'function') onPaintCb(txt);
    };

    const tick = (ts) => {
      rafId = 0;
      if (stopped) {
        if (resolveFinish) { const r = resolveFinish; resolveFinish = null; r(); }
        return;
      }

      const rem = targetText.length - shownLen;
      if (rem <= 0) {
        if (draining && resolveFinish) {
          const r = resolveFinish;
          resolveFinish = null;
          r();
        }
        return;
      }

      // Pace ticks at ~30ms (~33 word-steps/sec) so Android 11 WebView stays 100% lag-free
      const minInterval = draining ? 24 : 30;
      if (lastTickTs && (ts - lastTickTs) < minInterval) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      lastTickTs = ts;

      // Adaptive word-by-word reveal: silky 1 word/tick for natural Gemini feel, auto-accelerates on big bursts
      let wordsToStep = 1;
      if (draining) {
        const elapsedDrain = ts - drainStartTs;
        if (elapsedDrain > 680) {
          // Cap total post-stream drain time so long replies never stall completion
          shownLen = targetText.length;
        } else if (rem > 420) {
          wordsToStep = 8;
        } else if (rem > 220) {
          wordsToStep = 4;
        } else if (rem > 90) {
          wordsToStep = 2;
        } else {
          wordsToStep = 1;
        }
      } else {
        if (rem > 520) wordsToStep = 6;
        else if (rem > 240) wordsToStep = 3;
        else if (rem > 95) wordsToStep = 2;
        else wordsToStep = 1;
      }

      if (shownLen < targetText.length) {
        shownLen = ChatUI._advanceWordBoundary(targetText, shownLen, wordsToStep);
      }
      paintNow(targetText.slice(0, shownLen));

      if (shownLen < targetText.length) {
        rafId = requestAnimationFrame(tick);
      } else if (draining && resolveFinish) {
        const r = resolveFinish;
        resolveFinish = null;
        r();
      }
    };

    const schedule = () => {
      if (!rafId && !stopped) {
        rafId = requestAnimationFrame(tick);
      }
    };

    return {
      push(fullText) {
        if (stopped) return;
        const next = String(fullText || '');
        if (next.length < targetText.length) {
          // Stream reset (e.g. model fallback retry)
          shownLen = 0;
        }
        targetText = next;
        schedule();
      },
      finish(finalText) {
        if (stopped) return Promise.resolve();
        const cleanFinal = String(finalText || '');
        if (cleanFinal.length < targetText.length) shownLen = 0;
        targetText = cleanFinal;
        if (shownLen >= targetText.length) {
          return Promise.resolve();
        }
        draining = true;
        drainStartTs = performance.now();
        return new Promise((resolve) => {
          let guardTimer = null;
          const doneOnce = () => {
            if (guardTimer) { clearTimeout(guardTimer); guardTimer = null; }
            const r = resolveFinish;
            resolveFinish = null;
            if (r) r();
          };
          resolveFinish = resolve;
          guardTimer = setTimeout(() => {
            if (!stopped && shownLen < targetText.length) {
              shownLen = targetText.length;
              paintNow(targetText);
            }
            doneOnce();
          }, 760);
          schedule();
        });
      },
      stop() {
        stopped = true;
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        if (resolveFinish) { const r = resolveFinish; resolveFinish = null; r(); }
      }
    };
  },

  _finalizeChatTurnInPlace(chat, aiMsg) {
    try {
      if (typeof App !== 'undefined' && App.currentView !== 'chat') return false;
      if (!chat || !aiMsg || chat.id !== (this.isTempChat ? this.tempChat?.id : Store.state.activeChatId)) return false;
      const feed = document.getElementById('chat-feed');
      const rowEl = document.getElementById(`msg-row-ai-${aiMsg.id}`);
      if (!feed || !rowEl) return false;
      if (document.getElementById('view-chat')?.classList.contains('is-home') || feed.querySelector('.gem-home-wrap, .user-edit-card')) return false;
      const msgIdx = chat.messages.findIndex((m) => m.id === aiMsg.id);
      if (msgIdx < 0) return false;

      const prevScrollTop = feed.scrollTop;
      aiMsg.isStreaming = false;
      aiMsg.isComplete = true;

      const tmp = document.createElement('div');
      tmp.innerHTML = this._renderMessage(aiMsg, msgIdx).trim();
      const freshRow = tmp.firstElementChild;
      if (!freshRow || !freshRow.querySelector('.ai-actions')) return false;

      // Clear any leftover streaming min-height spacer so no empty black gap remains
      freshRow.style.minHeight = '';
      freshRow.removeAttribute('data-turn-stage');
      rowEl.replaceWith(freshRow);
      this._clearTurnStages(feed);

      App.refreshIcons();
      this._hydrateChatMedia();
      this.syncSendButton();

      // Preserve exact scroll position on stream completion (zero jump / zero snap-back!)
      feed.scrollTop = Math.min(prevScrollTop, Math.max(0, feed.scrollHeight - feed.clientHeight));
      return true;
    } catch (_) {
      return false;
    }
  },

  _summaryInFlight: {},

  async _maybeUpdateRollingSummary(chat, evictedMessages = []) {
    try {
      if (!chat || this.isTempChat || !Array.isArray(evictedMessages)) return;
      const alreadyDone = Number(chat.summarizedCount || 0);
      const pendingNew = evictedMessages.slice(alreadyDone);
      // Chunked Eviction: only summarize in batches of >= 6 evicted messages to avoid thrashing & preserve cache
      if (pendingNew.length < 6) return;
      if (this._summaryInFlight[chat.id]) return;
      if (typeof GeminiAPI === 'undefined' || GeminiAPI.getOrderedKeys().length === 0) return;

      this._summaryInFlight[chat.id] = true;
      const compactTurns = pendingNew
        .map((m) => `${m.role === 'user' ? 'User' : 'AI'}: ${String(m.text || '').slice(0, 320)}`)
        .join('\n');

      const summaryPrompt = `Update the running conversation summary concisely in under 140 words (match the conversation language).
Preserve exact names, numbers, technical terms, decisions, and user constraints; remove small talk.

PREVIOUS SUMMARY:
${chat.rollingSummary || 'None'}

NEW OLDER TURNS TO MERGE:
${compactTurns}`;

      const updated = await GeminiAPI.generateContent({
        contents: [{ role: 'user', parts: [{ text: summaryPrompt }] }],
        systemInstruction: 'You are a concise, factual conversation summarizer. Output ONLY the updated bullet-point summary.',
        presetOverride: 'hydrogen',
        useSearch: false
      });

      if (updated && updated.trim().length > 12) {
        chat.rollingSummary = updated.trim();
        chat.summarizedCount = evictedMessages.length;
        Store.save({ skipCloudSync: true });
      }
    } catch (_) {
      // Background summary is strictly non-fatal
    } finally {
      if (chat?.id) delete this._summaryInFlight[chat.id];
    }
  },

  rateMsg(idx, vote) {
    const chat = this.getActiveChat();
    const msg = chat?.messages?.[idx];
    if (!msg) return;
    msg.feedback = (msg.feedback === vote) ? null : vote;
    if (!this.isTempChat) Store.save();
    this.render();
    if (msg.feedback === 'up') App.toast('👍 आवडले — फीडबॅक नोंदवला');
    else if (msg.feedback === 'down') App.toast('👎 फीडबॅक नोंदवला — Modify किंवा Regenerate वापरू शकता');
  },

  openModifyResponseSheet(idx) {
    const chat = this.getActiveChat();
    if (!chat?.messages?.[idx]) return;
    const styles = [
      { id: 'shorter', icon: 'minimize-2', title: 'Shorter (थोडक्यांत)', sub: 'उत्तर अधिक लहान आणि मुद्देसूद करा' },
      { id: 'longer', icon: 'maximize-2', title: 'Longer (सविस्तर)', sub: 'अधिक उदाहरणांसह सखोल माहिती द्या' },
      { id: 'simpler', icon: 'sparkles', title: 'Simpler (सोप्या भाषेत)', sub: 'अतिशय सोप्या दैनंदिन भाषेत समजावून सांगा' },
      { id: 'casual', icon: 'smile', title: 'More Casual (मोकळ्या भाषेत)', sub: 'जवळच्या मित्रासारख्या सहज शैलीत लिहा' },
      { id: 'professional', icon: 'briefcase', title: 'More Professional (व्यावसायिक)', sub: 'औपचारिक, प्रभावी व नेमक्या शैलीत लिहा' }
    ];
    App.openSheet(`
      <div style="font-size:15.5px;font-weight:600;margin-bottom:10px">Modify response</div>
      <div class="sheet-list">
        ${styles.map((st) => `
          <button type="button" class="sheet-row" onclick="ChatUI.modifyResponse(${idx}, '${st.id}')">
            <div class="sheet-row-left">
              <i data-lucide="${st.icon}" style="color:var(--accent)"></i>
              <div>
                <div class="sheet-row-title">${st.title}</div>
                <div class="sheet-row-sub">${st.sub}</div>
              </div>
            </div>
          </button>
        `).join('')}
      </div>
    `);
  },

  async modifyResponse(idx, mode) {
    App.closeAllSheets();
    if (this.isGenerating) return App.toast('आधी चालू उत्तर पूर्ण होऊ दे.');
    const chat = this.getActiveChat();
    const targetMsg = chat?.messages?.[idx];
    if (!targetMsg || targetMsg.role !== 'model') return;

    const instructions = {
      shorter: 'Rewrite the previous answer to be significantly SHORTER, tighter, and crisp while keeping all essential facts. Match the exact same language.',
      longer: 'Expand the previous answer to be MORE DETAILED with practical examples, nuances, and clear structure. Match the exact same language.',
      simpler: 'Rewrite the previous answer in MUCH SIMPLER, beginner-friendly everyday language so even a 10-year-old understands it effortlessly. Match the exact same language.',
      casual: 'Rewrite the previous answer in a WARM, CASUAL, friendly conversational tone like talking to a close friend. Match the exact same language.',
      professional: 'Rewrite the previous answer in a POLISHED, PROFESSIONAL, executive tone with crisp formatting. Match the exact same language.'
    };
    const labelMap = { shorter: 'Shorter', longer: 'Longer', simpler: 'Simpler', casual: 'Casual', professional: 'Professional' };
    const prevText = targetMsg.text || '';

    this.isGenerating = true;
    this.streamingMsgId = targetMsg.id;
    this.abortController = new AbortController();
    targetMsg.text = '';
    delete targetMsg.thoughtText;
    targetMsg.modelLabel = `${GeminiAPI.resolvePreset().shortLabel} • ${labelMap[mode] || 'Modified'}`;
    this.render();

    try {
      const reply = await GeminiAPI.streamGenerateContent({
        contents: [{ role: 'user', parts: [{ text: `${instructions[mode]}

ORIGINAL ANSWER:
${prevText}` }] }],
        useSearch: false,
        onChunk: (partial) => {
          targetMsg.text = partial;
          if (partial && partial.trim()) this._clearLiveThought(targetMsg.id);
          const el = document.getElementById(`stream-body-${targetMsg.id}`);
          if (el) el.innerHTML = `${this._renderStreamingHtml(partial)}`;
        },
        onThought: (th) => {
          this._paintLiveThought(targetMsg.id, th);
        },
        signal: this.abortController.signal
      });
      targetMsg.text = reply;
      App.haptic([12, 30, 12]);
    } catch (err) {
      if (err?.name === 'AbortError') {
        if (!targetMsg.text.trim()) targetMsg.text = prevText;
      } else {
        targetMsg.text = prevText;
        App.toast(`Modify error: ${err.message}`, 3800);
      }
    } finally {
      delete targetMsg.thoughtText;
      targetMsg.isStreaming = false;
      targetMsg.isComplete = true;
      this._liveThoughtHeadline = '';
      this._pinnedTurn = null;
      this.isGenerating = false;
      this.streamingMsgId = null;
      this.abortController = null;
      if (!this.isTempChat) Store.save();
      this.render();
      this.syncSendButton();
    }
  },

  _liveThoughtHeadline: '',

  _extractLiveThoughtHeadline(thoughtText) {
    const raw = String(thoughtText || '').trim();
    if (!raw) return 'Thinking...';
    // 1. Only show clean structured bold step headings (e.g. Gemini's **Analyzing request**)
    const boldMatches = [...raw.matchAll(/\*\*([^\n*]{3,68})\*\*/g)]
      .map((m) => m[1].replace(/:+$/, '').trim())
      .filter((s) => s && !/^(?:okay|wait|let'?s|here'?s|hmm|so,|the user)/i.test(s));
    if (boldMatches.length > 0) {
      const h = boldMatches[boldMatches.length - 1];
      return h.length > 52 ? h.slice(0, 49).trim() + '…' : h;
    }
    // 2. For unstructured reasoning streams (Sarvam / DeepSeek / OpenRouter), keep a calm single-line status (zero jitter, zero raw leak!)
    return 'Thinking...';
  },

  _clearLiveThought(msgId) {
    this._liveThoughtHeadline = '';
    const slot = document.getElementById(`stream-thought-slot-${msgId}`);
    if (slot) slot.innerHTML = '';
  },

  _paintLiveThought(msgId, thoughtText) {
    if (!thoughtText) return;
    // If answer text has already started streaming, keep thinking hidden!
    const bodyEl = document.getElementById(`stream-body-${msgId}`);
    if (bodyEl && bodyEl.textContent && bodyEl.textContent.trim().length > 0) {
      this._clearLiveThought(msgId);
      return;
    }
    const headline = this._extractLiveThoughtHeadline(thoughtText);
    if (!headline) return;
    this._liveThoughtHeadline = headline;
    let textEl = document.getElementById(`stream-thought-text-${msgId}`);
    let rowEl = document.getElementById(`stream-thought-row-${msgId}`);
    if (!textEl) {
      const slot = document.getElementById(`stream-thought-slot-${msgId}`);
      if (!slot) return;
      slot.innerHTML = `
        <div class="gem-live-thinking has-headline" id="stream-thought-row-${msgId}">
          <span class="gem-live-dots" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
          <span class="gem-live-text" id="stream-thought-text-${msgId}"></span>
        </div>`;
      textEl = document.getElementById(`stream-thought-text-${msgId}`);
      rowEl = document.getElementById(`stream-thought-row-${msgId}`);
    } else if (rowEl) {
      rowEl.classList.remove('is-dots-only');
      rowEl.classList.add('has-headline');
    }
    if (textEl && textEl.textContent !== headline) {
      const wasEmpty = !textEl.textContent;
      textEl.textContent = headline;
      // Never snap scroll on live thought update
    }
  },

  copyMsg(encoded) {
    App.closeAllSheets();
    navigator.clipboard.writeText(decodeURIComponent(encoded)).then(() => App.toast('Copied to clipboard'));
  },

  copyMsgByIdx(idx, btnEl = null) {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    const text = chat?.messages?.[idx]?.text || '';
    if (!text) return App.toast('कॉपी करण्यासाठी मजकूर नाही.');
    navigator.clipboard.writeText(text).then(() => {
      App.toast('कॉपी केले (Copied)');
      if (btnEl) {
        btnEl.classList.add('active');
        setTimeout(() => btnEl.classList.remove('active'), 1100);
      }
    }).catch(() => App.toast('कॉपी होऊ शकले नाही.'));
  },

  speakMsgByIdx(idx, msgId, btnEl) {
    const chat = this.getActiveChat();
    const text = chat?.messages?.[idx]?.text || '';
    if (!text) return;
    Voice.speak(text, msgId, btnEl);
  },

  shareSingleMsg(idx) {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    const text = chat?.messages?.[idx]?.text || '';
    if (!text) return App.toast('शेअर करण्यासाठी मजकूर नाही.');
    if (navigator.share) {
      navigator.share({ title: chat?.title || 'Lavanya AI', text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text).then(() => App.toast('उत्तर कॉपी केले — कुठेही पेस्ट कर!'));
    }
  },

  _getTimeBasedGreeting(firstName = '') {
    const hr = new Date().getHours();
    let slot = 'night';
    let pool = [];
    if (hr >= 5 && hr < 12) {
      slot = 'morning';
      pool = [
        'Good morning! What’s the plan?',
        'Fresh morning, fresh ideas',
        'Ready to start the day?',
        'What should we explore today?'
      ];
    } else if (hr >= 12 && hr < 17) {
      slot = 'afternoon';
      pool = [
        'Ready when you are',
        'Where should we start?',
        'What’s on your mind today?',
        'Let’s dive into something new'
      ];
    } else if (hr >= 17 && hr < 21) {
      slot = 'evening';
      pool = [
        'Evening thoughts? Let’s dive in',
        'What’s on your mind this evening?',
        'Ready whenever you are',
        'Let’s explore something new'
      ];
    } else {
      slot = 'night';
      pool = [
        'Quiet hours, sharp thinking',
        'Late-night ideas? Let’s explore',
        'What’s on your mind tonight?',
        'Ready when you are'
      ];
    }

    if (this._homeGreeting && this._homeGreetingSlot === slot) {
      return this._homeGreeting;
    }
    const lastIdx = Number(localStorage.getItem('lavanya_greet_idx_' + slot) || '-1');
    let nextIdx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && nextIdx === lastIdx) {
      nextIdx = (nextIdx + 1) % pool.length;
    }
    try { localStorage.setItem('lavanya_greet_idx_' + slot, String(nextIdx)); } catch (_) {}
    let picked = pool[nextIdx];
    if (firstName && picked === 'Ready when you are') {
      picked = `Ready when you are, ${firstName}`;
    }
    this._homeGreeting = picked;
    this._homeGreetingSlot = slot;
    return picked;
  },

  _snapshotDraft(m) {
    return {
      text: m.text || '',
      modelLabel: m.modelLabel || 'Lavanya',
      usage: m.usage ? { ...m.usage } : null,
      toolsUsed: Array.isArray(m.toolsUsed) ? [...m.toolsUsed] : null,
      toolCards: Array.isArray(m.toolCards) ? [...m.toolCards] : null,
      councilGroup: m.councilGroup || null,
      imageDataUrl: m.imageDataUrl || null,
      mediaId: m.mediaId || null,
      autoPersona: m.autoPersona ? { ...m.autoPersona } : null,
      ts: m.ts || Date.now()
    };
  },

  switchDraft(idx, delta) {
    const chat = this.getActiveChat();
    const m = chat?.messages?.[idx];
    if (!m || !Array.isArray(m.drafts) || m.drafts.length < 2) return;
    const cur = typeof m.draftIndex === 'number' ? m.draftIndex : (m.drafts.length - 1);
    const next = Math.max(0, Math.min(m.drafts.length - 1, cur + delta));
    if (next === cur) return;
    m.drafts[cur] = this._snapshotDraft(m);
    const target = m.drafts[next];
    m.draftIndex = next;
    m.text = target.text || '';
    m.modelLabel = target.modelLabel || 'Lavanya';
    m.usage = target.usage || null;
    m.toolsUsed = target.toolsUsed || null;
    m.toolCards = target.toolCards || null;
    m.councilGroup = target.councilGroup || null;
    m.imageDataUrl = target.imageDataUrl || null;
    m.mediaId = target.mediaId || null;
    m.autoPersona = target.autoPersona || null;
    m.ts = target.ts || Date.now();
    if (!this.isTempChat) Store.save();
    this.render();
  },

  async regenerateMessage(idx) {
    App.closeAllSheets();
    if (this.isGenerating) {
      return App.toast('आधी चालू उत्तर पूर्ण होऊ दे किंवा थांबव.');
    }
    const chat = this.getActiveChat();
    if (!chat || !Array.isArray(chat.messages)) return;

    const oldAiMsg = chat.messages[idx];
    let userIdx = idx - 1;
    while (userIdx >= 0 && chat.messages[userIdx]?.role !== 'user') {
      userIdx -= 1;
    }
    if (userIdx < 0) return App.toast('पुन्हा तयार करण्यासाठी मूळ प्रश्न सापडला नाही.');

    const userMsg = chat.messages[userIdx];
    const promptText = (userMsg?.text || '').trim();
    if (!promptText || promptText.startsWith('🎤 Voice message')) {
      return App.toast('ऑडिओ मेसेज थेट रिजनरेट करता येत नाही — पुन्हा बोलून किंवा टाईप करून विचार.');
    }

    // Preserve previous response(s) as switchable drafts (< 1 / 2 >)
    let prevDrafts = [];
    if (oldAiMsg && oldAiMsg.role === 'model' && (oldAiMsg.text || oldAiMsg.mediaId || oldAiMsg.imageDataUrl)) {
      if (Array.isArray(oldAiMsg.drafts) && oldAiMsg.drafts.length > 0) {
        prevDrafts = oldAiMsg.drafts.map((d) => ({ ...d }));
        const curIdx = typeof oldAiMsg.draftIndex === 'number' ? oldAiMsg.draftIndex : (prevDrafts.length - 1);
        prevDrafts[curIdx] = this._snapshotDraft(oldAiMsg);
      } else {
        prevDrafts = [this._snapshotDraft(oldAiMsg)];
      }
    }

    chat.messages = chat.messages.slice(0, userIdx);
    this.editingMsgIdx = null;
    Store.save();
    await this.sendMessage(promptText, { existingDrafts: prevDrafts, forceRender: true });
  },

  openAiMsgMoreMenu(idx) {
    const chat = this.getActiveChat();
    const msg = chat?.messages?.[idx];
    if (!msg) return;
    App.openSheet(`
      <div class="sheet-list">
        <button class="sheet-row" onclick="ChatUI.openModifyResponseSheet(${idx})">
          <div class="sheet-row-left">
            <i data-lucide="sliders-horizontal" style="color:var(--accent)"></i>
            <div>
              <div class="sheet-row-title">Modify response</div>
              <div class="sheet-row-sub">छोटं, सविस्तर, सोपं किंवा मित्रवत शैलीत पुन्हा लिहा</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="App.closeAllSheets();ChatUI.regenerateMessage(${idx})">
          <div class="sheet-row-left">
            <i data-lucide="rotate-cw" style="color:#8ab4f8"></i>
            <div>
              <div class="sheet-row-title">Regenerate</div>
              <div class="sheet-row-sub">हे उत्तर नवीन ड्राफ्ट म्हणून पुन्हा तयार करा</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="ChatUI.openMsgInCanvasByIdx(${idx})">
          <div class="sheet-row-left">
            <i data-lucide="layout-panel-left" style="color:var(--accent)"></i>
            <div>
              <div class="sheet-row-title">Open in Canvas</div>
              <div class="sheet-row-sub">हे उत्तर कॅनव्हासमध्ये एडिट किंवा प्रिव्ह्यू करा</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="App.closeAllSheets();ProTools.saveChatMsgOffline(${idx})">
          <div class="sheet-row-left">
            <i data-lucide="bookmark-check" style="color:#fdd663"></i>
            <div>
              <div class="sheet-row-title">Save Offline (Vault)</div>
              <div class="sheet-row-sub">इंटरनेट नसतानाही वाचण्यासाठी Saved / Offline टॅबमध्ये सेव्ह करा</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="ChatUI.addSingleMsgToNotebook(${idx})">
          <div class="sheet-row-left">
            <i data-lucide="book-open" style="color:#81c995"></i>
            <div>
              <div class="sheet-row-title">Add reply to Notebook</div>
              <div class="sheet-row-sub">फक्त हे उत्तर नोटबुकमध्ये सेव्ह करा</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="ChatUI.downloadSingleMsg(${idx})">
          <div class="sheet-row-left">
            <i data-lucide="download" style="color:#c58af9"></i>
            <div>
              <div class="sheet-row-title">Save as Markdown (.md)</div>
              <div class="sheet-row-sub">फोनमध्ये टेक्स्ट/मार्कडाऊन फाईल म्हणून डाऊनलोड करा</div>
            </div>
          </div>
        </button>
      </div>
    `);
  },

  openMsgInCanvasByIdx(idx) {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    const text = chat?.messages?.[idx]?.text || '';
    if (!text) return;
    StudioUI.openTextInCanvas(text);
  },

  addSingleMsgToNotebook(idx) {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    const text = chat?.messages?.[idx]?.text || '';
    if (!text) return App.toast('सेव्ह करण्यासाठी मजकूर नाही.');
    if (!Store.state.notebooks || Store.state.notebooks.length === 0) {
      App.toast('आधी एक नोटबुक तयार कर.');
      KnowledgeUI.openNewNotebookModal();
      return;
    }
    const items = Store.state.notebooks.map((nb) => `
      <button class="sheet-row" onclick="ChatUI.confirmAddSingleMsgToNotebook('${nb.id}', ${idx})">
        <div class="sheet-row-left">
          <i data-lucide="book-open"></i>
          <div class="sheet-row-title">${MD.escapeHtml(nb.title)}</div>
        </div>
      </button>
    `).join('');
    App.openModal('Add reply to Notebook', `<div class="sheet-list">${items}</div>`);
  },

  async confirmAddSingleMsgToNotebook(nbId, idx) {
    const chat = this.getActiveChat();
    const text = chat?.messages?.[idx]?.text || '';
    const nb = Store.state.notebooks.find((n) => n.id === nbId);
    if (!text || !nb) return;
    const blobId = Store.uid('blob');
    await MediaDB.put('blobs', { id: blobId, text, mimeType: 'text/plain' });
    nb.sources.push({
      id: Store.uid('src'),
      name: `Note: ${(chat?.title || 'Lavanya Reply').slice(0, 32)}`,
      type: 'text',
      preview: text.slice(0, 120),
      blobId,
      selected: true
    });
    nb.updatedAt = Date.now();
    Store.save();
    App.closeModal();
    App.toast(`"${nb.title}" मध्ये सेव्ह केले`);
  },

  downloadSingleMsg(idx) {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    const text = chat?.messages?.[idx]?.text || '';
    if (!text) return;
    const slug = (chat?.title || 'cherry-reply').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 36) || 'cherry-reply';
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${slug}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    App.toast('फाईल डाऊनलोड झाली');
  },

  openUserMsgMenu(idx, el, e) {
    if (e) {
      if (e.type === 'click') {
        const sel = window.getSelection ? String(window.getSelection()).trim() : '';
        if (sel) return;
      }
      e.preventDefault();
      e.stopPropagation();
    }
    const chat = this.getActiveChat();
    const msg = chat?.messages?.[idx];
    if (!msg || msg.role !== 'user') return;

    App.closeAllSheets();
    if (typeof App !== 'undefined' && App._pushHistory) App._pushHistory('menu');
    const rect = el.getBoundingClientRect();
    const menu = document.createElement('div');
    menu.className = 'dropdown-menu user-msg-popover';
    const topPos = Math.min(window.innerHeight - 126, Math.max(64, rect.bottom + 6));
    menu.style.top = `${topPos}px`;
    menu.style.right = '16px';
    menu.style.left = 'auto';

    menu.innerHTML = `
      <button class="dropdown-item" onclick="ChatUI.copyMsgByIdx(${idx})">
        <i data-lucide="copy"></i><span>Copy</span>
      </button>
      <button class="dropdown-item" onclick="ChatUI.startEditMessage(${idx})">
        <i data-lucide="pencil"></i><span>Edit</span>
      </button>
    `;
    document.body.appendChild(menu);
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    App.refreshIcons();
  },

  _bubbleHoldTimer: null,

  _startBubbleHold(idx, el, ev) {
    this._cancelBubbleHold();
    this._bubbleHoldTimer = setTimeout(() => {
      this._bubbleHoldTimer = null;
      if (typeof App !== 'undefined' && App.haptic) App.haptic(15);
      this.openUserMsgMenu(idx, el, ev);
    }, 420);
  },

  _cancelBubbleHold() {
    if (this._bubbleHoldTimer) {
      clearTimeout(this._bubbleHoldTimer);
      this._bubbleHoldTimer = null;
    }
  },

  autoGrowEdit(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 150) + 'px';
  },

  startEditMessage(idx) {
    App.closeAllSheets();
    if (this.isGenerating) {
      return App.toast('आधी चालू उत्तर थांबवा किंवा पूर्ण होऊ दे.');
    }
    if (typeof App !== 'undefined' && App._pushHistory) App._pushHistory('edit');
    this._clearScrollTimers();
    this._pinnedTurn = null;
    this.editingMsgIdx = idx;
    this.render();
    const keepEditVisible = () => {
      const ta = document.getElementById('inline-edit-textarea');
      const card = ta?.closest?.('.user-edit-card') || ta;
      if (card) {
        card.scrollIntoView({ behavior: 'auto', block: 'center' });
      }
    };
    setTimeout(() => {
      const ta = document.getElementById('inline-edit-textarea');
      if (ta) {
        this.autoGrowEdit(ta);
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
        keepEditVisible();
      }
    }, 40);
    setTimeout(keepEditVisible, 280);
  },

  cancelEditMessage() {
    this.editingMsgIdx = null;
    this.render();
  },

  async submitEditMessage(idx) {
    const ta = document.getElementById('inline-edit-textarea');
    const newText = (ta?.value || '').trim();
    if (!newText) {
      App.toast('कृपया काहीतरी मेसेज लिहा.');
      return;
    }
    const chat = this.getActiveChat();
    if (!chat) return;

    // Truncate this message and all subsequent messages so conversation branches fresh
    chat.messages = chat.messages.slice(0, idx);
    if (idx === 0) {
      chat.title = newText.slice(0, 42);
    }
    this.editingMsgIdx = null;
    Store.save();
    this.renderSidebarChats();
    await this.sendMessage(newText, { forceRender: true });
  },

  clearMode() {
    this.activeToolMode = null;
    this._pendingGemId = null;
    this._pendingStylePrompt = null;
    this._imgStudioStyleId = null;
    this._imgStudioResult = null;
    this._imgStudioGenerating = false;
    const chat = this.getActiveChat();
    if (chat) {
      chat.mode = null;
      chat.gemId = null;
      Store.save();
    }
    this.render();
  },

  autoGrow(el) {
    if (!el) return;
    const val = el.value || '';
    const cap = el.closest && el.closest('.prompt-capsule.single-line-pill');
    el.style.height = 'auto';
    let nextH = Math.min(el.scrollHeight, 168);

    if (cap) {
      const wasMulti = cap.classList.contains('is-multiline');
      if (!wasMulti) {
        // Switch from Single-line Pill to Two-Row Full-Width as soon as text wraps to 2+ lines
        if (nextH > 50 || val.includes('\n')) {
          cap.classList.add('is-multiline');
          // Re-measure height at the new full width so the box fits snugly with zero extra gap
          el.style.height = 'auto';
          nextH = Math.min(el.scrollHeight, 168);
        }
      } else {
        // Stay in Two-Row until input is cleared or clearly short enough for single-line (zero ping-pong flicker!)
        const shouldCollapse = val.trim().length === 0 || (!val.includes('\n') && val.length <= 16 && nextH <= 48);
        if (shouldCollapse) {
          cap.classList.remove('is-multiline');
          el.style.height = 'auto';
          nextH = Math.min(el.scrollHeight, 168);
        }
      }
    }

    el.style.height = nextH + 'px';
    this.syncSendButton();
    if (typeof ConnectorsUI !== 'undefined' && el && el.id === 'chat-input') {
      ConnectorsUI.updateAtMentionMenu(el);
    }
  },

  handleKeydown(e) {
    // Never interrupt Android Marathi/Indic IME composition (Desh Keyboard, Gboard transliteration)
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) {
      e.preventDefault();
      this.sendMessage();
    }
  },

  /* ---------- Model Selector Sheet (Gemini 4 Series + Gemini 3.8 Live) ---------- */
  _thinkMenuExpanded: false,
  _geminiListExpanded: true,
  _geminiMoreExpanded: false,

  openModelSelector(e = null, keepThinkOpen = false) {
    if (e) e.stopPropagation();
    const existing = document.getElementById('model-dropdown-menu');
    if (existing && !keepThinkOpen) {
      App.closeAllSheets();
      return;
    }
    App.closeAllSheets();
    if (!keepThinkOpen) this._thinkMenuExpanded = false;
    if (typeof App !== 'undefined' && App._pushHistory) App._pushHistory('menu');

    const curProv = Store.state.api?.provider || 'gemini';
    const slots = typeof GeminiAPI !== 'undefined' && GeminiAPI.getPrimaryAndBackupSlots
      ? GeminiAPI.getPrimaryAndBackupSlots()
      : [];

    const slotRowsHtml = slots.map((s) => {
      const iconName = s.configured ? 'sparkles' : 'key-round';
      const rightEl = s.isActive
        ? '<i data-lucide="check" class="md-check-icon"></i>'
        : `<span class="md-subtle-pill">${s.slotRole === 'primary' ? 'Primary' : 'Backup'}</span>`;
      const clickJs = s.configured
        ? `ChatUI.selectKeySlot('${s.slotRole}')`
        : `App.closeAllSheets();App.navigate('settings','api_keys')`;
      return `
        <button type="button" class="md-item ${s.isActive ? 'selected' : ''}" onclick="${clickJs}">
          <span class="md-item-ic"><i data-lucide="${iconName}"></i></span>
          <div class="md-item-text">
            <div class="md-item-title">${MD.escapeHtml(s.title)}</div>
            <div class="md-item-sub">${MD.escapeHtml(s.sub)}</div>
          </div>
          ${rightEl}
        </button>
      `;
    }).join('');

    const curThink = (typeof GeminiAPI !== 'undefined' && GeminiAPI.getEffectiveThinkingSetting)
      ? GeminiAPI.getEffectiveThinkingSetting()
      : String(Store.state.api?.thinkingLevel || 'auto').toLowerCase();
    const levelDefs = [
      { id: 'low', lbl: 'Low' },
      { id: 'medium', lbl: 'Medium' },
      { id: 'high', lbl: 'High' },
      { id: 'xhigh', lbl: 'XHigh' },
      { id: 'auto', lbl: 'Auto' }
    ];
    const curThinkLbl = (levelDefs.find((lv) => lv.id === curThink) || levelDefs[0]).lbl;
    const thinkSubRows = levelDefs.map((lv) => {
      const active = lv.id === curThink;
      return `
        <button type="button" class="md-think-opt ${active ? 'selected' : ''}" onclick="ChatUI.selectThinkingLevel('${lv.id}', event)">
          <span>${lv.lbl}</span>
          ${active ? '<i data-lucide="check" class="md-check-icon sm"></i>' : ''}
        </button>
      `;
    }).join('');

    const localLoaded = typeof LocalLLM !== 'undefined' && LocalLLM.getLoadedModelName && LocalLLM.getLoadedModelName();
    const localSub = localLoaded
      ? `Loaded: ${LocalLLM.getShortLabel()}`
      : 'इंटरनेटशिवाय लोकल मॉडेल्स';

    const card = document.createElement('div');
    card.id = 'model-dropdown-menu';
    card.className = 'dropdown-menu model-dropdown-card';
    card.onclick = (ev) => ev.stopPropagation();

    card.innerHTML = `
      <div class="md-list">${slotRowsHtml}</div>
      <div class="md-divider"></div>
      <button type="button" class="md-think-trigger" onclick="ChatUI.toggleThinkingSubmenu(event)">
        <span class="md-think-left">
          <span class="md-item-ic"><i data-lucide="brain"></i></span>
          <span class="md-think-label">Thinking mode</span>
        </span>
        <span class="md-think-val">
          <span>${MD.escapeHtml(curThinkLbl)}</span>
          <i data-lucide="${this._thinkMenuExpanded ? 'chevron-down' : 'chevron-right'}"></i>
        </span>
      </button>
      <div id="md-think-sublist" class="md-think-sublist ${this._thinkMenuExpanded ? '' : 'hidden'}">
        ${thinkSubRows}
      </div>
      <div class="md-divider"></div>
      <div class="md-local-row">
        <button type="button" class="md-item ${curProv === 'local_gguf' ? 'selected' : ''}" style="flex:1" onclick="ChatUI.selectLocalLlmProvider()">
          <span class="md-item-ic"><i data-lucide="cpu"></i></span>
          <div class="md-item-text">
            <div class="md-item-title">Offline Local AI</div>
            <div class="md-item-sub">${MD.escapeHtml(localSub)}</div>
          </div>
          ${curProv === 'local_gguf' ? '<i data-lucide="check" class="md-check-icon"></i>' : ''}
        </button>
        <button type="button" class="icon-btn sm md-gear-btn" title="Manage Offline Models" onclick="App.closeAllSheets();App.navigate('settings','local_llm')">
          <i data-lucide="sliders-horizontal" style="width:16px;height:16px"></i>
        </button>
      </div>

    `;

    const pillEl = document.querySelector('#view-chat .model-pill') || document.querySelector('.model-pill');
    if (pillEl) {
      const r = pillEl.getBoundingClientRect();
      const topPx = Math.max(54, Math.round(r.bottom + 8));
      const leftPx = Math.max(12, Math.min(Math.round(r.left), Math.max(12, window.innerWidth - 296)));
      card.style.top = `${topPx}px`;
      card.style.left = `${leftPx}px`;
      card.style.right = 'auto';
    }

    document.body.appendChild(card);
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    App.refreshIcons();
  },

  selectKeySlot(slotRole) {
    const slots = typeof GeminiAPI !== 'undefined' && GeminiAPI.getPrimaryAndBackupSlots
      ? GeminiAPI.getPrimaryAndBackupSlots()
      : [];
    const target = slots.find((s) => s.slotRole === slotRole);
    if (!target || !target.configured) {
      App.closeAllSheets();
      App.navigate('settings', 'api_keys');
      return;
    }
    Store.state.api.provider = target.provider;
    if (target.provider === 'gemini' && target.geminiSlot) {
      Store.state.api.activeSlot = target.geminiSlot;
    }
    Store.save();
    App.closeAllSheets();
    App.renderProfileBadge();
    this.render();
    const pd = GeminiAPI.getActiveProviderDisplay();
    App.toast(`✓ सक्रिय मॉडेल: ${pd.title}`, 2200);
  },

  toggleGeminiSection(e) {
    if (e) e.stopPropagation();
    this._geminiListExpanded = !this._geminiListExpanded;
    const body = document.getElementById('md-gemini-section-body');
    if (body) body.classList.toggle('hidden', !this._geminiListExpanded);
    this.openModelSelector(null, true);
  },

  toggleGeminiMoreList(e) {
    if (e) e.stopPropagation();
    this._geminiMoreExpanded = !this._geminiMoreExpanded;
    const el = document.getElementById('md-gemini-more-list');
    if (el) el.classList.toggle('hidden', !this._geminiMoreExpanded);
    this.openModelSelector(null, true);
  },

  selectSarvamThinkingLevel(lvl, e = null) {
    if (e) e.stopPropagation();
    const clean = ['off', 'low', 'medium', 'high'].includes(String(lvl || '').toLowerCase())
      ? String(lvl).toLowerCase()
      : 'low';
    Store.state.api.sarvamReasoningEffort = clean;
    Store.save();
    App.closeAllSheets();
    this.render();
    const labels = { off: 'Off (वेगवान)', low: 'Low', medium: 'Medium', high: 'High' };
    App.toast(`🇮🇳 Sarvam Thinking: ${labels[clean] || clean}`, 2400);
  },

  toggleThinkingSubmenu(e) {
    if (e) e.stopPropagation();
    this._thinkMenuExpanded = !this._thinkMenuExpanded;
    const sub = document.getElementById('md-think-sublist');
    if (sub) sub.classList.toggle('hidden', !this._thinkMenuExpanded);
    const chev = document.querySelector('#model-dropdown-menu .md-think-val svg');
    if (chev) {
      chev.style.transform = this._thinkMenuExpanded ? 'rotate(90deg)' : '';
    }
  },

  selectModelPreset(id) {
    const p = MODEL_PRESETS[id];
    if (!p) return;
    if (p.isLiveOnly) {
      Store.state.api.liveModel = p.model;
      Store.save();
      App.closeAllSheets();
      this.openLiveVoice();
      return;
    }
    if (typeof GeminiAPI !== 'undefined' && GeminiAPI.isFreeTierLocked() && GeminiAPI.isPaidPreset(p.id)) {
      App.closeAllSheets();
      App.toast(`🔒 ${p.shortLabel} साठी Paid Billing लागते — तुमची Free Key सध्या 4 Hydrogen वर चालू आहे.`, 3800);
      return;
    }
    Store.state.api.provider = 'gemini';
    Store.state.api.modelPreset = p.id;
    Store.state.api.geminiCustomModel = '';
    Store.save();
    App.closeAllSheets();
    App.renderProfileBadge();
    this.render();
  },

  selectLiveGeminiModel(modelId) {
    const clean = String(modelId || '').replace(/^models\//i, '').trim();
    if (!clean) return;
    if (typeof GeminiAPI !== 'undefined' && GeminiAPI.isFreeTierLocked() && GeminiAPI.isPaidPreset(clean)) {
      App.closeAllSheets();
      App.toast(`🔒 ${clean} साठी Paid Billing लागते — तुमची Free Key आहे.`, 3600);
      return;
    }
    Store.state.api.provider = 'gemini';
    Store.state.api.geminiCustomModel = clean;
    Store.save();
    App.closeAllSheets();
    App.renderProfileBadge();
    this.render();
    App.toast(`✓ सक्रिय मॉडेल: ${GeminiAPI.getActiveProviderDisplay().title}`, 2400);
  },

  async refreshLiveGeminiModels(e) {
    if (e) e.stopPropagation();
    App.toast('ताजी Gemini मॉडेल यादी आणत आहे...');
    try {
      const list = await GeminiAPI.fetchLiveGeminiModels(true);
      App.toast(`✓ ${list.length} ताजी Gemini मॉडेल्स अपडेट झाली!`, 2600);
      this.openModelSelector(null, true);
    } catch (err) {
      App.toast(`❌ मॉडेल यादी त्रुटी: ${err.message}`, 3600);
    }
  },

  selectExternalProvider(prov) {
    Store.state.api.provider = prov;
    Store.save();
    App.closeAllSheets();
    App.renderProfileBadge();
    this.render();
    const pd = GeminiAPI.getActiveProviderDisplay();
    App.toast(`✓ सक्रिय मॉडेल: ${pd.title}`, 2400);
  },

  selectLocalLlmProvider() {
    App.closeAllSheets();
    if (typeof LocalLLM === 'undefined' || !LocalLLM.isAvailable() || !LocalLLM.getLoadedModelName()) {
      App.navigate('settings', 'local_llm');
      App.toast('आधी ऑफलाईन .gguf मॉडेल डाऊनलोड आणि Load करा.', 3200);
      return;
    }
    Store.state.api.provider = 'local_gguf';
    Store.save();
    this.render();
    App.toast(`🦙 Offline मोड सुरू: ${LocalLLM.getShortLabel()}`, 2600);
  },

  selectThinkingLevel(lvl, e = null) {
    if (e) e.stopPropagation();
    const cleanLvl = String(lvl || 'auto').toLowerCase();
    Store.state.api.thinkingLevel = cleanLvl;
    Store.state.api.sarvamReasoningEffort = cleanLvl === 'xhigh' ? 'high' : (cleanLvl === 'auto' ? 'low' : cleanLvl);
    if (typeof GeminiAPI !== 'undefined') GeminiAPI._sessionThinkingOverride = null;
    Store.save();
    App.closeAllSheets();
    this.render();
    const lbl = typeof GeminiAPI !== 'undefined' && GeminiAPI._formatThinkShortLabel
      ? GeminiAPI._formatThinkShortLabel(cleanLvl)
      : cleanLvl.toUpperCase();
    App.toast(`Thinking mode: ${lbl}`, 2000);
  },

  /* ---------- Exact 7-Item Three-Dots Chat Options Menu ---------- */
  openChatMenu(e) {
    e.stopPropagation();
    App.closeAllSheets();
    if (typeof App !== 'undefined' && App._pushHistory) App._pushHistory('menu');
    const chat = this.getActiveChat();
    const menu = document.createElement('div');
    menu.className = 'dropdown-menu';
    const hasChat = Boolean(chat && chat.messages && chat.messages.length > 0 && !this.isTempChat);
    menu.innerHTML = `
      <button class="dropdown-item" onclick="App.closeAllSheets();ChatUI.toggleTempChat()"><i data-lucide="${this.isTempChat ? 'eye-off' : 'ghost'}"></i><span>${this.isTempChat ? 'Exit temporary chat' : 'Temporary chat'}</span></button>
      ${hasChat ? `
        <button class="dropdown-item" onclick="ChatUI.actionShare()"><i data-lucide="share-2"></i><span>Share conversation</span></button>
        <button class="dropdown-item" onclick="ChatUI.actionPin()"><i data-lucide="pin"></i><span>${chat?.pinned ? 'Unpin' : 'Pin'}</span></button>
        <button class="dropdown-item" onclick="ChatUI.actionAddToNotebook()"><i data-lucide="book-open"></i><span>Add to notebook</span></button>
        <button class="dropdown-item" onclick="ChatUI.actionRename()"><i data-lucide="pencil"></i><span>Rename</span></button>
        <button class="dropdown-item danger" onclick="ChatUI.actionDelete()"><i data-lucide="trash-2"></i><span>Delete</span></button>
      ` : ''}
    `;
    document.body.appendChild(menu);
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    App.refreshIcons();
  },

  actionShare(chatId = null) {
    App.closeAllSheets();
    const chat = this.getChatById(chatId);
    if (!chat || !chat.messages.length) return App.toast('Nothing to share in this chat.');
    const transcript = `# ${chat.title}\n\n` + chat.messages.map((m) => `**${m.role === 'user' ? 'You' : 'Lavanya AI'}:**\n${m.text}`).join('\n\n---\n\n');
    if (navigator.share) {
      navigator.share({ title: chat.title, text: transcript }).catch(() => {});
    } else {
      navigator.clipboard.writeText(transcript).then(() => App.toast('Conversation copied to share!'));
    }
  },

  actionPin(chatId = null) {
    App.closeAllSheets();
    const chat = this.getChatById(chatId);
    if (!chat) return App.toast('Start a chat first to pin it.');
    chat.pinned = !chat.pinned;
    Store.save();
    this.renderSidebarChats();
    App.toast(chat.pinned ? 'Chat pinned' : 'Chat unpinned');
  },

  actionAddToNotebook(chatId = null) {
    App.closeAllSheets();
    const chat = this.getChatById(chatId);
    if (!chat || !chat.messages.length) return App.toast('Send at least one message first.');
    if (Store.state.notebooks.length === 0) {
      App.toast('Create a notebook first.');
      KnowledgeUI.openNewNotebookModal();
      return;
    }
    const items = Store.state.notebooks.map((nb) => `
      <button class="sheet-row" onclick="ChatUI.confirmAddToNotebook('${nb.id}', '${chat.id}')">
        <div class="sheet-row-left">
          <i data-lucide="book-open"></i>
          <div class="sheet-row-title">${MD.escapeHtml(nb.title)}</div>
        </div>
      </button>
    `).join('');
    App.openModal('Add chat to notebook', `<div class="sheet-list">${items}</div>`);
  },

  async confirmAddToNotebook(nbId, chatId = null) {
    const chat = this.getChatById(chatId);
    const nb = Store.state.notebooks.find((n) => n.id === nbId);
    if (!chat || !nb) return;
    const content = chat.messages.map((m) => `${m.role === 'user' ? 'User' : 'Lavanya AI'}: ${m.text}`).join('\n\n');
    const blobId = Store.uid('blob');
    await MediaDB.put('blobs', { id: blobId, text: content, mimeType: 'text/plain' });
    nb.sources.push({
      id: Store.uid('src'),
      name: `Chat: ${chat.title}`,
      type: 'text',
      preview: content.slice(0, 120),
      blobId,
      selected: true
    });
    nb.updatedAt = Date.now();
    Store.save();
    App.closeModal();
    App.toast(`Added to "${nb.title}"`);
  },

  actionRename(chatId = null) {
    App.closeAllSheets();
    const chat = this.getChatById(chatId);
    if (!chat) return App.toast('No chat selected to rename.');
    App.openModal('Rename chat', `
      <div class="field">
        <label>Chat title</label>
        <input id="rename-chat-input" class="input" value="${MD.escapeHtml(chat.title)}" onkeydown="if(event.key==='Enter') ChatUI.confirmRename('${chat.id}')" />
      </div>
      <button class="btn btn-primary btn-block" onclick="ChatUI.confirmRename('${chat.id}')">Save title</button>
    `);
    setTimeout(() => document.getElementById('rename-chat-input')?.focus(), 50);
  },

  confirmRename(chatId = null) {
    const chat = this.getChatById(chatId);
    const val = document.getElementById('rename-chat-input')?.value.trim();
    if (chat && val) {
      chat.title = val;
      chat.customTitle = true;
      chat.autoTitled = true;
      Store.save();
      this.renderSidebarChats();
      App.closeModal();
      App.toast('Chat renamed');
    }
  },

  actionHelp() {
    App.closeAllSheets();
    App.openModal('Quick Help', `
      <div style="font-size:14px;color:var(--text-secondary);display:flex;flex-direction:column;gap:10px">
        <p><strong>1. API Key:</strong> Go to Settings &rarr; Manage account to add your free Gemini API key (and optional Backup key for automatic rate-limit failover).</p>
        <p><strong>2. Files &amp; Drive:</strong> Tap <code>+</code> &rarr; <code>Files</code> to open Android's system file picker (includes Google Drive) for PDF, TXT, CSV, and code documents.</p>
        <p><strong>3. Personal Memory:</strong> Enable Memory in Settings &rarr; Personal Intelligence to inject your instructions &amp; facts automatically into every reply.</p>
        <button class="btn btn-secondary btn-block" onclick="App.closeModal();App.navigate('settings','about')">Open Full API &amp; PWA Guide</button>
      </div>
    `);
  },

  actionFeedback() {
    App.closeAllSheets();
    const existing = (Store.state.feedbackNotes || []).slice(-5).reverse();
    App.openModal('Local Feedback & Bug Notes', `
      <div class="field">
        <label>Write a note or improvement idea for your personal workspace</label>
        <textarea id="feedback-note-input" class="textarea" placeholder="E.g. Add shortcut for Marathi vocabulary quiz..."></textarea>
      </div>
      <button class="btn btn-primary btn-block" onclick="ChatUI.saveFeedbackNote()">Save Note Locally</button>
      ${existing.length ? `<div style="margin-top:14px"><div style="font-size:12px;color:var(--text-secondary);margin-bottom:6px">Recent notes</div>${existing.map((n) => `<div class="card" style="padding:10px;font-size:13px">${MD.escapeHtml(n.text)}</div>`).join('')}</div>` : ''}
    `);
  },

  saveFeedbackNote() {
    const val = document.getElementById('feedback-note-input')?.value.trim();
    if (!val) return;
    Store.state.feedbackNotes.push({ id: Store.uid('fb'), text: val, createdAt: Date.now() });
    Store.save();
    App.closeModal();
    App.toast('Feedback note saved locally');
  },

  actionDelete(chatId = null) {
    App.closeAllSheets();
    const chat = this.getChatById(chatId);
    if (!chat) return App.toast('Nothing to delete.');
    const wasActive = Store.state.activeChatId === chat.id;
    Store.state.chats = Store.state.chats.filter((c) => c.id !== chat.id);
    if (wasActive) {
      Store.state.activeChatId = null;
      this.editingMsgIdx = null;
    }
    Store.save();
    this.renderSidebarChats();
    if (wasActive) this.render();
    App.toast('Chat deleted');
  },

  /* ---------- + Tools Bottom Sheet ---------- */
  openToolsSheet() {
    const bs = document.getElementById('bottom-sheet');
    if (bs) bs.classList.remove('is-account-sheet');
    const memOn = Store.state.settings.memoryEnabled;
    const personalIconSvg = `<svg class="sheet-mono-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="7.5" r="3.5"/><path d="M3.5 19.5a6.5 6.5 0 0 1 11.2-4.4"/><path d="M18.5 13.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z"/></svg>`;
    App.openSheet(`
      <div class="tools-sheet-wrap">
        <div class="attach-row">
          <button class="attach-card" onclick="ChatUI.triggerPhotos()">
            <i data-lucide="image"></i><span>Photos</span>
          </button>
          <button class="attach-card" onclick="ChatUI.openLiveCamera()">
            <i data-lucide="camera"></i><span>Camera</span>
          </button>
          <button class="attach-card" onclick="ChatUI.triggerFiles()">
            <i data-lucide="file-text"></i><span>Files</span>
          </button>
          <button class="attach-card" onclick="App.closeAllSheets();KnowledgeUI.openNotebookPicker()">
            <i data-lucide="book-open"></i><span>Notebooks</span>
          </button>
        </div>

        <div class="sheet-list tools-sheet-list">
          <button class="sheet-row" onclick="${(this.activeToolMode === 'images' || (typeof App !== 'undefined' && App.currentView === 'images')) ? 'App.closeAllSheets()' : "ChatUI.activateTool('images')"}">
            <div class="sheet-row-left">
              <i data-lucide="image-plus"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Create images</div>
                <div class="sheet-row-sub">Visualise and edit</div>
              </div>
            </div>
            ${(this.activeToolMode === 'images' || (typeof App !== 'undefined' && App.currentView === 'images')) ? '<i data-lucide="check" class="sheet-row-check"></i>' : ''}
          </button>
          <button class="sheet-row" onclick="${this.activeToolMode === 'video' ? 'App.closeAllSheets()' : "ChatUI.activateTool('video')"}">
            <div class="sheet-row-left">
              <i data-lucide="clapperboard"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Create videos</div>
                <div class="sheet-row-sub">Bring ideas to life</div>
              </div>
            </div>
            ${this.activeToolMode === 'video' ? '<i data-lucide="check" class="sheet-row-check"></i>' : ''}
          </button>
          <button class="sheet-row" onclick="${this.activeToolMode === 'music' ? 'App.closeAllSheets()' : "ChatUI.activateTool('music')"}">
            <div class="sheet-row-left">
              <i data-lucide="music"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Create music</div>
                <div class="sheet-row-sub">Make audio tracks</div>
              </div>
            </div>
            ${this.activeToolMode === 'music' ? '<i data-lucide="check" class="sheet-row-check"></i>' : ''}
          </button>
          <button class="sheet-row" onclick="ChatUI.activateTool('canvas')">
            <div class="sheet-row-left">
              <i data-lucide="layout-panel-left"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Canvas</div>
                <div class="sheet-row-sub">Code, write or make slides</div>
              </div>
            </div>
          </button>
          <button class="sheet-row" onclick="ChatUI.activateTool('research')">
            <div class="sheet-row-left">
              <i data-lucide="globe"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Deep Research</div>
                <div class="sheet-row-sub">Get detailed reports</div>
              </div>
            </div>
          </button>
          <button class="sheet-row" onclick="ChatUI.activateTool('guided')">
            <div class="sheet-row-left">
              <i data-lucide="book-open-text"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Guided Learning</div>
                <div class="sheet-row-sub">Get step-by-step help</div>
              </div>
            </div>
          </button>
          <button class="sheet-row" onclick="App.closeAllSheets();App.navigate('vault')">
            <div class="sheet-row-left">
              <i data-lucide="bookmark"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Saved Vault</div>
                <div class="sheet-row-sub">Read saved chats offline</div>
              </div>
            </div>
          </button>
          <button class="sheet-row" onclick="ChatUI.triggerLargeMediaPicker()">
            <div class="sheet-row-left">
              <i data-lucide="cloud-upload"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Large File</div>
                <div class="sheet-row-sub">Upload videos, PDFs &amp; audio</div>
              </div>
            </div>
          </button>
          <button class="sheet-row" onclick="ProTools.openDocFormModal()">
            <div class="sheet-row-left">
              <i data-lucide="file-scan"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Document Helper</div>
                <div class="sheet-row-sub">Scan PDFs and forms</div>
              </div>
            </div>
          </button>
          <button class="sheet-row" onclick="ProTools.openVoiceMemoModal()">
            <div class="sheet-row-left">
              <i data-lucide="mic"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">Voice Memo</div>
                <div class="sheet-row-sub">Summarise audio recordings</div>
              </div>
            </div>
          </button>
          <button class="sheet-row" onclick="App.closeAllSheets();ConnectorsUI.insertMention('@Council')">
            <div class="sheet-row-left">
              <i data-lucide="scale"></i>
              <div class="sheet-row-text">
                <div class="sheet-row-title">AI Council</div>
                <div class="sheet-row-sub">Compare three expert views</div>
              </div>
            </div>
          </button>
        </div>

        ${typeof ConnectorsStore !== 'undefined' ? `
          <div class="tools-connectors-box">
            <div class="tools-connectors-head">
              <span>Active Connectors</span>
              <button type="button" class="tools-conn-manage" onclick="App.closeAllSheets();KnowledgeUI.setGemTab('connectors');App.navigate('gems')">Manage</button>
            </div>
            <div class="tools-connectors-strip">
              ${ConnectorsStore.getActiveDefs().map((d) => `
                <button type="button" class="tools-conn-chip" onclick="App.closeAllSheets();ConnectorsUI.insertMention('${d.handle}')">
                  <span>${MD.escapeHtml(d.handle)}</span>
                </button>
              `).join('') || `<span style="font-size:13px;color:var(--text-secondary)">No connectors active</span>`}
            </div>
          </div>
        ` : ''}

        <div class="sheet-personal-row">
          <div class="sheet-row-left">
            ${personalIconSvg}
            <div class="sheet-row-text">
              <div class="sheet-row-title">Personal Intelligence</div>
              <div class="sheet-row-sub">Personalise chat if helpful</div>
            </div>
          </div>
          <button class="switch ${memOn ? 'on' : ''}" onclick="ChatUI.toggleMemoryFromSheet(this)"></button>
        </div>
      </div>
    `);
  },

  activateTool(mode) {
    App.closeAllSheets();
    this.activeToolMode = mode;
    if (mode === 'images') {
      this._imgStudioCategory = 'All';
    }
    if (typeof App !== 'undefined' && App.currentView !== 'chat') {
      App.navigate('chat', null, { fromBack: true });
      return;
    }
    this.render();
    setTimeout(() => document.getElementById('chat-input')?.focus(), 40);
  },

  toggleMemoryFromSheet(btn) {
    Store.state.settings.memoryEnabled = !Store.state.settings.memoryEnabled;
    Store.save();
    btn.classList.toggle('on', Store.state.settings.memoryEnabled);
    App.toast(Store.state.settings.memoryEnabled ? 'Personal Memory ON' : 'Personal Memory OFF');
  },

  /* ---------- Strict Separated Pickers & Real Live Camera ---------- */
  triggerPhotos() {
    App.closeAllSheets();
    document.getElementById('input-photos')?.click();
  },

  triggerFiles() {
    App.closeAllSheets();
    document.getElementById('input-files')?.click();
  },

  triggerLargeMediaPicker() {
    App.closeAllSheets();
    let inp = document.getElementById('input-large-media-dynamic');
    if (!inp) {
      inp = document.createElement('input');
      inp.id = 'input-large-media-dynamic';
      inp.type = 'file';
      inp.multiple = true;
      inp.accept = '.pdf,audio/*,video/*,image/*,.txt,.csv,.md,.json';
      inp.style.display = 'none';
      inp.addEventListener('change', (e) => this.handleDocFiles(e.target.files, e.target));
      document.body.appendChild(inp);
    }
    inp.click();
  },

  _cameraTorchOn: false,
  _cameraExpanded: false,
  _camDragStartY: null,
  _cameraZoom: 1,
  _cameraMaxZoom: 5,
  _cameraHwZoomMin: 1,
  _cameraHwZoomMax: 1,
  _cameraHwZoomSupported: false,
  _cameraAppliedHwZoom: 1,
  _camPinchStartDist: null,
  _camPinchStartZoom: 1,

  async openLiveCamera() {
    App.closeAllSheets();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      document.getElementById('input-camera-fallback')?.click();
      return;
    }
    this._cameraTorchOn = false;
    this._cameraExpanded = false;
    this._cameraZoom = 1;
    this._cameraAppliedHwZoom = 1;
    this._cameraHwZoomSupported = false;
    this._camPinchStartDist = null;

    App.openFullscreenModal(`
      <div id="cam-sheet-overlay" class="cam-sheet-overlay" onclick="App.closeModal()">
        <div id="cam-sheet-card" class="cam-sheet-card"
             onclick="ChatUI._onCameraSurfaceTap(event)"
             ontouchstart="ChatUI._onCamPinchStart(event)"
             ontouchmove="ChatUI._onCamPinchMove(event)"
             ontouchend="ChatUI._onCamPinchEnd(event)">
          <video id="live-cam-video" class="cam-fs-video ${this.cameraFacing === 'user' ? 'mirrored' : ''}" autoplay playsinline muted></video>
          <div id="cam-focus-ring" class="cam-focus-ring" aria-hidden="true"></div>
          <div id="cam-fs-flash" class="cam-fs-flash" aria-hidden="true"></div>

          <div class="cam-sheet-handle-zone"
               onclick="ChatUI.toggleCameraExpand(event)"
               ontouchstart="ChatUI._onCamDragStart(event)"
               ontouchend="ChatUI._onCamDragEnd(event)">
            <div class="cam-sheet-pill"></div>
          </div>

          <div class="cam-right-stack">
            <button type="button" id="cam-fs-torch-btn" class="cam-fs-circle ${this.cameraFacing === 'user' ? 'hidden' : ''}" title="Flash" onclick="event.stopPropagation();ChatUI.toggleCameraTorch()">
              <i data-lucide="zap-off"></i>
            </button>
            <button type="button" class="cam-fs-circle" title="Flip camera" onclick="event.stopPropagation();ChatUI.flipCamera()">
              <i data-lucide="refresh-cw"></i>
            </button>
          </div>

          <div id="cam-more-pop" class="cam-more-pop hidden" onclick="event.stopPropagation()">
            <button type="button" class="cam-more-opt" onclick="ChatUI.useNativeCameraFallback()">
              <i data-lucide="aperture"></i><span>Device Camera</span>
            </button>
            <button type="button" class="cam-more-opt" onclick="ChatUI.openGalleryFromCamera()">
              <i data-lucide="image"></i><span>Gallery</span>
            </button>
            <button type="button" class="cam-more-opt" onclick="ChatUI.toggleCameraExpand(event);ChatUI.closeCameraMoreMenu()">
              <i data-lucide="maximize-2"></i><span id="cam-expand-lbl">Full screen</span>
            </button>
          </div>

          <div class="cam-zoom-dock" onclick="event.stopPropagation()" ontouchstart="event.stopPropagation()" ontouchmove="event.stopPropagation()">
            <div class="cam-zoom-presets">
              <button type="button" class="cam-zoom-pill active" data-zoom="1" onclick="ChatUI.setCameraZoom(1)">1x</button>
              <button type="button" class="cam-zoom-pill" data-zoom="2" onclick="ChatUI.setCameraZoom(2)">2x</button>
              <button type="button" class="cam-zoom-pill" data-zoom="3" onclick="ChatUI.setCameraZoom(3)">3x</button>
              <button type="button" class="cam-zoom-pill" data-zoom="5" onclick="ChatUI.setCameraZoom(5)">5x</button>
            </div>
            <div class="cam-zoom-slider-row">
              <span class="cam-zoom-lbl" id="cam-zoom-badge">1.0x</span>
              <input id="cam-zoom-slider" class="cam-zoom-slider" type="range" min="1" max="5" step="0.1" value="1" oninput="ChatUI.setCameraZoom(this.value)" />
              <span class="cam-zoom-mode" id="cam-zoom-mode-lbl">Digital</span>
            </div>
          </div>

          <div class="cam-fs-bottom">
            <button type="button" class="cam-fs-circle" title="Close camera" onclick="event.stopPropagation();App.closeModal()">
              <i data-lucide="chevron-left"></i>
            </button>

            <button type="button" class="cam-gem-shutter" title="Capture photo" onclick="event.stopPropagation();ChatUI.captureCameraPhoto()"></button>

            <button type="button" class="cam-fs-circle" title="More options" onclick="event.stopPropagation();ChatUI.toggleCameraMoreMenu()">
              <i data-lucide="more-horizontal"></i>
            </button>
          </div>
        </div>
      </div>
    `);

    const root = document.getElementById('modal-root');
    if (root) root.style.background = 'transparent';

    await this._startCameraStream();
  },

  _onCamDragStart(e) {
    if (e?.touches?.[0]) this._camDragStartY = e.touches[0].clientY;
  },

  _onCamDragEnd(e) {
    if (this._camDragStartY === null) return;
    const endY = e?.changedTouches?.[0]?.clientY;
    const dy = typeof endY === 'number' ? endY - this._camDragStartY : 0;
    this._camDragStartY = null;
    if (dy > 55) {
      if (this._cameraExpanded) {
        this.toggleCameraExpand();
      } else {
        App.closeModal();
      }
    } else if (dy < -45 && !this._cameraExpanded) {
      this.toggleCameraExpand();
    }
  },

  toggleCameraExpand(e = null) {
    if (e) e.stopPropagation();
    this._cameraExpanded = !this._cameraExpanded;
    const card = document.getElementById('cam-sheet-card');
    if (card) card.classList.toggle('expanded', this._cameraExpanded);
    const lbl = document.getElementById('cam-expand-lbl');
    if (lbl) lbl.textContent = this._cameraExpanded ? 'Compact view' : 'Full screen';
  },

  toggleCameraMoreMenu() {
    const pop = document.getElementById('cam-more-pop');
    if (pop) pop.classList.toggle('hidden');
  },

  closeCameraMoreMenu() {
    const pop = document.getElementById('cam-more-pop');
    if (pop) pop.classList.add('hidden');
  },

  openGalleryFromCamera() {
    App.closeModal();
    document.getElementById('input-photos')?.click();
  },

  async _startCameraStream() {
    this.stopCameraStream(false);
    try {
      try {
        this.cameraStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: this.cameraFacing },
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          },
          audio: false
        });
      } catch (_) {
        this.cameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: this.cameraFacing },
          audio: false
        });
      }

      const vid = document.getElementById('live-cam-video');
      if (vid) {
        vid.srcObject = this.cameraStream;
        vid.classList.toggle('mirrored', this.cameraFacing === 'user');
      }

      // Inspect hardware zoom capability (v83 Hybrid Optical + Digital Zoom)
      this._cameraZoom = 1;
      this._cameraAppliedHwZoom = 1;
      this._cameraHwZoomSupported = false;
      this._cameraHwZoomMin = 1;
      this._cameraHwZoomMax = 1;
      try {
        const vTrack = this.cameraStream?.getVideoTracks?.()[0];
        if (vTrack && typeof vTrack.getCapabilities === 'function') {
          const caps = vTrack.getCapabilities() || {};
          if (caps.zoom && typeof caps.zoom.max === 'number' && caps.zoom.max > 1.05) {
            this._cameraHwZoomSupported = true;
            this._cameraHwZoomMin = Math.max(1, Number(caps.zoom.min) || 1);
            this._cameraHwZoomMax = Math.min(8, Number(caps.zoom.max) || 1);
          }
        }
      } catch (_) {}
      this._cameraMaxZoom = Math.max(5, Math.min(8, Math.round(this._cameraHwZoomMax)));
      const zSlider = document.getElementById('cam-zoom-slider');
      if (zSlider) {
        zSlider.max = String(this._cameraMaxZoom);
        zSlider.value = '1';
      }
      this.setCameraZoom(1, false);

      // Always show Flash button on rear camera (matches Gemini right-side stack)
      const torchBtn = document.getElementById('cam-fs-torch-btn');
      if (torchBtn) {
        const isRear = this.cameraFacing === 'environment';
        torchBtn.classList.toggle('hidden', !isRear);
        torchBtn.classList.remove('active');
        torchBtn.innerHTML = '<i data-lucide="zap-off"></i>';
        App.refreshIcons();
      }
    } catch (err) {
      App.closeModal();
      document.getElementById('input-camera-fallback')?.click();
    }
  },

  async toggleCameraTorch() {
    if (!this.cameraStream) return;
    const track = this.cameraStream.getVideoTracks()[0];
    if (!track || typeof track.applyConstraints !== 'function') {
      App.toast('या कॅमेऱ्यात Flash समर्थित नाही');
      return;
    }
    const next = !this._cameraTorchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next }] });
      this._cameraTorchOn = next;
      const btn = document.getElementById('cam-fs-torch-btn');
      if (btn) {
        btn.classList.toggle('active', next);
        btn.innerHTML = `<i data-lucide="${next ? 'zap' : 'zap-off'}"></i>`;
        App.refreshIcons();
      }
    } catch (_) {
      App.toast('या वेब कॅमेऱ्यात Flash नाही — ... मधून Device Camera वापरा');
    }
  },

  async setCameraZoom(rawVal, haptic = false) {
    const maxZ = this._cameraMaxZoom || 5;
    const z = Math.max(1, Math.min(maxZ, Math.round((Number(rawVal) || 1) * 10) / 10));
    this._cameraZoom = z;

    let hwApplied = 1;
    let usedHw = false;
    if (this._cameraHwZoomSupported && this.cameraStream) {
      const track = this.cameraStream.getVideoTracks()[0];
      if (track && typeof track.applyConstraints === 'function') {
        const targetHw = Math.max(this._cameraHwZoomMin, Math.min(this._cameraHwZoomMax, z));
        try {
          await track.applyConstraints({ advanced: [{ zoom: targetHw }] });
          hwApplied = targetHw;
          usedHw = targetHw > 1.01;
        } catch (_) {
          this._cameraHwZoomSupported = false;
          hwApplied = 1;
        }
      }
    }
    this._cameraAppliedHwZoom = hwApplied;

    const digitalFactor = Math.max(1, z / hwApplied);
    const vid = document.getElementById('live-cam-video');
    if (vid) {
      const mirrorPrefix = this.cameraFacing === 'user' ? 'scaleX(-1) ' : '';
      vid.style.transform = digitalFactor > 1.01
        ? `${mirrorPrefix}scale(${digitalFactor.toFixed(3)})`
        : (this.cameraFacing === 'user' ? 'scaleX(-1)' : '');
    }

    const slider = document.getElementById('cam-zoom-slider');
    if (slider && Math.abs(Number(slider.value) - z) >= 0.05) slider.value = String(z);

    const badge = document.getElementById('cam-zoom-badge');
    if (badge) badge.textContent = `${z.toFixed(1)}x`;

    const modeLbl = document.getElementById('cam-zoom-mode-lbl');
    if (modeLbl) {
      if (usedHw && digitalFactor > 1.05) modeLbl.textContent = 'Hybrid';
      else if (usedHw) modeLbl.textContent = 'Optical';
      else modeLbl.textContent = 'Digital';
    }

    document.querySelectorAll('.cam-zoom-pill').forEach((btn) => {
      const pz = Number(btn.getAttribute('data-zoom') || 1);
      btn.classList.toggle('active', Math.abs(z - pz) < 0.25);
    });
    if (haptic && typeof App !== 'undefined' && App.haptic) App.haptic(8);
  },

  _onCamPinchStart(e) {
    if (e?.touches && e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      this._camPinchStartDist = Math.hypot(dx, dy) || 1;
      this._camPinchStartZoom = this._cameraZoom || 1;
    }
  },

  _onCamPinchMove(e) {
    if (e?.touches && e.touches.length === 2 && this._camPinchStartDist) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / this._camPinchStartDist;
      const nextZ = this._camPinchStartZoom * ratio;
      this.setCameraZoom(nextZ, false);
    }
  },

  _onCamPinchEnd(e) {
    if (!e?.touches || e.touches.length < 2) {
      this._camPinchStartDist = null;
    }
  },

  _onCameraSurfaceTap(e) {
    if (e) e.stopPropagation();
    this.closeCameraMoreMenu();
    if (!e || e.target?.closest('.cam-fs-bottom, .cam-right-stack, .cam-zoom-dock, .cam-sheet-handle-zone, .cam-more-pop')) return;

    const card = document.getElementById('cam-sheet-card');
    const ring = document.getElementById('cam-focus-ring');
    if (card && ring) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      ring.classList.remove('show');
      void ring.offsetWidth;
      ring.classList.add('show');
      clearTimeout(this._camFocusTimer);
      this._camFocusTimer = setTimeout(() => ring.classList.remove('show'), 750);

      // Try native focus constraint silently if browser/WebView supports it
      const track = this.cameraStream?.getVideoTracks?.()[0];
      if (track && typeof track.applyConstraints === 'function') {
        const nx = Math.max(0, Math.min(1, x / Math.max(1, rect.width)));
        const ny = Math.max(0, Math.min(1, y / Math.max(1, rect.height)));
        track.applyConstraints({
          advanced: [{ pointsOfInterest: [{ x: nx, y: ny }], focusMode: 'continuous' }]
        }).catch(() => {});
      }
    }
  },

  stopCameraStream(resetRootBg = true) {
    this._cameraTorchOn = false;
    this._cameraZoom = 1;
    this._cameraAppliedHwZoom = 1;
    this._cameraHwZoomSupported = false;
    this._camPinchStartDist = null;
    if (resetRootBg) {
      const root = document.getElementById('modal-root');
      if (root) root.style.background = '';
    }
    if (this.cameraStream) {
      this.cameraStream.getTracks().forEach((t) => t.stop());
      this.cameraStream = null;
    }
  },

  async flipCamera() {
    this.cameraFacing = this.cameraFacing === 'environment' ? 'user' : 'environment';
    await this._startCameraStream();
  },

  useNativeCameraFallback() {
    App.closeModal();
    document.getElementById('input-camera-fallback')?.click();
  },

  captureCameraPhoto() {
    const vid = document.getElementById('live-cam-video');
    if (!vid || !vid.videoWidth) return;

    const flash = document.getElementById('cam-fs-flash');
    if (flash) flash.classList.add('on');
    if (typeof App !== 'undefined' && App.haptic) App.haptic(18);

    const digitalFactor = Math.max(1, (this._cameraZoom || 1) / Math.max(1, this._cameraAppliedHwZoom || 1));
    const sw = vid.videoWidth / digitalFactor;
    const sh = vid.videoHeight / digitalFactor;
    const sx = (vid.videoWidth - sw) / 2;
    const sy = (vid.videoHeight - sh) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    const ctx = canvas.getContext('2d');
    if (this.cameraFacing === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(vid, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = dataUrl.split(',')[1];

    this.pendingAttachments.push({
      id: Store.uid('att'),
      name: `Camera_${new Date().toLocaleTimeString().replace(/[: ]/g, '-')}.jpg`,
      kind: 'image',
      mimeType: 'image/jpeg',
      dataUrl,
      base64
    });

    setTimeout(() => {
      App.closeModal();
      if (typeof App !== 'undefined' && App.currentView === 'images') this.renderSidebarImagesPage(); else this.render();
    }, 90);
  },

  handleImageFiles(files, inputEl) {
    if (!files || !files.length) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        this.pendingAttachments.push({
          id: Store.uid('att'),
          name: file.name,
          kind: 'image',
          mimeType: file.type || 'image/jpeg',
          dataUrl,
          base64: dataUrl.split(',')[1]
        });
        if (typeof App !== 'undefined' && App.currentView === 'images') {
          this.renderSidebarImagesPage();
        } else {
          this.render();
        }
      };
      reader.readAsDataURL(file);
    });
    if (inputEl) inputEl.value = '';
  },

  _formatBytes(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  },

  handleDocFiles(files, inputEl) {
    if (!files || !files.length) return;
    const LARGE_THRESHOLD = 8 * 1024 * 1024; // 8 MB -> use Gemini Files API instead of base64 RAM
    Array.from(files).forEach((file) => {
      const lower = (file.name || '').toLowerCase();
      const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
      const isVideo = (file.type || '').startsWith('video/') || /\.(mp4|mov|webm|mkv)$/.test(lower);
      const isAudio = (file.type || '').startsWith('audio/') || /\.(mp3|wav|m4a|ogg|flac)$/.test(lower);
      const isImg = (file.type || '').startsWith('image/') || /\.(png|jpg|jpeg|webp)$/.test(lower);

      if (isVideo || isAudio || file.size > LARGE_THRESHOLD) {
        this.pendingAttachments.push({
          id: Store.uid('att'),
          name: file.name,
          kind: 'large',
          mimeType: file.type || (isPdf ? 'application/pdf' : isVideo ? 'video/mp4' : isAudio ? 'audio/mpeg' : 'application/octet-stream'),
          sizeLabel: this._formatBytes(file.size),
          fileObj: file
        });
        this.render();
        App.toast(`मोठी फाईल जोडली (${this._formatBytes(file.size)}) — पाठवताना Gemini Files API ने अपलोड होईल.`);
        return;
      }

      if (isImg) {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result;
          this.pendingAttachments.push({
            id: Store.uid('att'),
            name: file.name,
            kind: 'image',
            mimeType: file.type || 'image/jpeg',
            dataUrl,
            base64: dataUrl.split(',')[1]
          });
          this.render();
        };
        reader.readAsDataURL(file);
        return;
      }

      const isExcel = /\.(xlsx|xls|ods)$/.test(lower) ||
        file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.type === 'application/vnd.ms-excel';
      const isCsv = lower.endsWith('.csv') || file.type === 'text/csv';

      const reader = new FileReader();
      if (isPdf) {
        reader.onload = () => {
          const base64 = reader.result.split(',')[1];
          this.pendingAttachments.push({
            id: Store.uid('att'),
            name: file.name,
            kind: 'pdf',
            mimeType: 'application/pdf',
            base64
          });
          this.render();
        };
        reader.readAsDataURL(file);
      } else if (isExcel) {
        reader.onload = () => {
          try {
            if (typeof window.XLSX === 'undefined') {
              throw new Error('Excel library loading — कृपया २ सेकंदांनी पुन्हा अपलोड कर.');
            }
            const data = new Uint8Array(reader.result);
            const wb = window.XLSX.read(data, { type: 'array' });
            const sheetChunks = [];
            let totalRows = 0;
            for (const sName of wb.SheetNames.slice(0, 6)) {
              const ws = wb.Sheets[sName];
              const csv = window.XLSX.utils.sheet_to_csv(ws, { blankrows: false });
              const rows = csv.split(/\r?\n/).filter((r) => r.replace(/,/g, '').trim().length > 0);
              totalRows += rows.length;
              sheetChunks.push(`### Sheet: ${sName} (${rows.length} rows)\n${rows.slice(0, 250).join('\n')}`);
            }
            const parsedText = sheetChunks.join('\n\n').slice(0, 85000);
            this.pendingAttachments.push({
              id: Store.uid('att'),
              name: file.name,
              kind: 'table',
              mimeType: 'text/csv',
              sizeLabel: `${wb.SheetNames.length} sheet(s), ${totalRows} rows`,
              textContent: parsedText
            });
            this.render();
            App.toast(`📊 Excel वाचली: ${file.name} (${wb.SheetNames.length} sheet, ${totalRows} rows)`);
          } catch (err) {
            App.toast(`Excel error: ${err.message}`, 4000);
          }
        };
        reader.readAsArrayBuffer(file);
      } else {
        reader.onload = () => {
          const rawTxt = String(reader.result || '').slice(0, 80000);
          this.pendingAttachments.push({
            id: Store.uid('att'),
            name: file.name,
            kind: isCsv ? 'table' : 'text',
            mimeType: isCsv ? 'text/csv' : 'text/plain',
            textContent: rawTxt
          });
          this.render();
        };
        reader.readAsText(file);
      }
    });
    if (inputEl) inputEl.value = '';
  },

  removeAttachment(id) {
    this.pendingAttachments = this.pendingAttachments.filter((a) => a.id !== id);
    this.render();
  },

  /* ---------- Voice Input: Direct Audio (Gemini) + Permission-Safe STT ---------- */
  openLiveVoice() {
    if (typeof LiveVoice !== 'undefined') LiveVoice.open();
  },

  _pickAudioMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (const t of candidates) {
      try { if (MediaRecorder.isTypeSupported(t)) return t; } catch (_) {}
    }
    return '';
  },

  async ensureMicPermission() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return true;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      return true;
    } catch (err) {
      App.toast('माईक परवानगी (Mic Permission) नाही — Chrome च्या Site Settings मधून Microphone Allow कर.');
      return false;
    }
  },

  async toggleVoiceInput(forceSTT = false) {
    if (this.isGenerating) return App.toast('आधी चालू उत्तर पूर्ण होऊ दे.');

    // If Direct Audio recording is active -> stop & send
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.stopDirectAudio(false);
      return;
    }
    // If SpeechRecognition is active -> stop
    if (this.isRecording && this.recognition) {
      this.recognition.stop();
      return;
    }

    const canDirectAudio =
      !forceSTT &&
      (Store.state.api.provider || 'gemini') === 'gemini' &&
      Store.state.settings.voice.directAudio !== false &&
      typeof MediaRecorder !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function';

    if (canDirectAudio) {
      await this.startDirectAudio();
      return;
    }

    await this.startBrowserSTT();
  },

  async startDirectAudio() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      this.audioStream = stream;
      this.audioChunks = [];
      this.recCancelled = false;
      const mimeType = this._pickAudioMime();
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.audioChunks.push(ev.data);
      };

      rec.onstop = async () => {
        const durSec = Math.max(1, Math.round((Date.now() - this.recStartTime) / 1000));
        const blobType = rec.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(this.audioChunks, { type: blobType });
        this._cleanupAudioRec();
        if (!this.recCancelled && blob.size > 600) {
          await this.sendAudioMessage(blob, durSec);
        } else if (!this.recCancelled) {
          App.toast('आवाज खूप लहान होता, पुन्हा बोलून बघ.');
        }
      };

      this.mediaRecorder = rec;
      this.isRecording = true;
      this.recStartTime = Date.now();
      document.getElementById('btn-mic')?.classList.add('recording');
      this._renderRecBar(0);
      this.recTimerId = setInterval(() => {
        const secs = Math.floor((Date.now() - this.recStartTime) / 1000);
        this._renderRecBar(secs);
        if (secs >= 90) this.stopDirectAudio(false);
      }, 400);

      rec.start();
    } catch (err) {
      this._cleanupAudioRec();
      App.toast('माईक सुरू झाला नाही — Chrome मध्ये Microphone परवानगी Allow कर.');
    }
  },

  _renderRecBar(secs) {
    const slot = document.getElementById('voice-rec-slot');
    if (!slot) return;
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    slot.innerHTML = `
      <div class="voice-rec-bar">
        <div style="display:flex;align-items:center;gap:8px;font-weight:600">
          <span class="voice-rec-dot"></span>
          <span>थेट आवाज रेकॉर्डिंग ${mm}:${ss}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <button type="button" class="or-btn ghost" style="padding:4px 9px;font-size:11.5px" onclick="ChatUI.stopDirectAudio(true)">Cancel</button>
          <button type="button" class="or-btn" style="padding:4px 10px;font-size:11.5px;background:#ea4335" onclick="ChatUI.stopDirectAudio(false)">Send ↑</button>
        </div>
      </div>
    `;
  },

  stopDirectAudio(cancel = false) {
    this.recCancelled = cancel;
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      try { this.mediaRecorder.stop(); } catch (_) { this._cleanupAudioRec(); }
    } else {
      this._cleanupAudioRec();
    }
  },

  _cleanupAudioRec() {
    if (this.recTimerId) { clearInterval(this.recTimerId); this.recTimerId = null; }
    if (this.audioStream) {
      this.audioStream.getTracks().forEach((t) => t.stop());
      this.audioStream = null;
    }
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.isRecording = false;
    document.getElementById('btn-mic')?.classList.remove('recording');
    const slot = document.getElementById('voice-rec-slot');
    if (slot) slot.innerHTML = '';
  },

  async startBrowserSTT() {
    const lang = Store.state.settings.voice.sttLang || 'mr-IN';
    if (typeof window !== 'undefined' && window.AndroidSTT && typeof window.AndroidSTT.startListening === 'function') {
      if (this.isRecording) {
        try { window.AndroidSTT.stopListening(); } catch (_) {}
        return;
      }
      this.isRecording = true;
      document.getElementById('btn-mic')?.classList.add('recording');
      window.__onNativeSttResult = (spoken) => {
        this.isRecording = false;
        document.getElementById('btn-mic')?.classList.remove('recording');
        const txt = String(spoken || '').trim();
        const inp = document.getElementById('chat-input');
        if (inp && txt) {
          inp.value = (inp.value ? inp.value + ' ' : '') + txt;
          this.autoGrow(inp);
          inp.focus();
        }
      };
      window.__onNativeSttError = (errMsg) => {
        this.isRecording = false;
        document.getElementById('btn-mic')?.classList.remove('recording');
        if (errMsg && errMsg !== 'cancelled') {
          App.toast('माईक एरर — फोनची Speech / Microphone परवानगी तपासा.');
        }
      };
      try {
        window.AndroidSTT.startListening(lang);
      } catch (_) {
        this.isRecording = false;
        document.getElementById('btn-mic')?.classList.remove('recording');
        App.toast('नेटिव्ह माईक सुरू झाला नाही.');
      }
      return;
    }

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return App.toast('या ब्राउझरमध्ये Speech-to-Text उपलब्ध नाही.');
    const ok = await this.ensureMicPermission();
    if (!ok) return;

    const rec = new SR();
    rec.lang = Store.state.settings.voice.sttLang || 'mr-IN';
    rec.interimResults = false;
    rec.onstart = () => {
      this.isRecording = true;
      document.getElementById('btn-mic')?.classList.add('recording');
      App.toast('ऐकत आहे (Listening)...');
    };
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      const inp = document.getElementById('chat-input');
      if (inp && text) {
        inp.value = (inp.value ? inp.value + ' ' : '') + text;
        this.autoGrow(inp);
      }
    };
    rec.onerror = () => App.toast('माईक एरर — Chrome ची Microphone परवानगी तपासा.');
    rec.onend = () => {
      this.isRecording = false;
      document.getElementById('btn-mic')?.classList.remove('recording');
    };
    this.recognition = rec;
    rec.start();
  },

  _blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  },

  async sendAudioMessage(audioBlob, durationSec = 1, opts = {}) {
    if (this.isGenerating) return '';
    if ((Store.state.api.provider || 'gemini') !== 'gemini') {
      App.toast('थेट ऑडिओ फक्त Gemini API वर चालतो. इतर मॉडेल्ससाठी साधा माईक (STT) वापरा.');
      return '';
    }

    const base64 = await this._blobToBase64(audioBlob);
    const cleanMime = (audioBlob.type || 'audio/webm').split(';')[0] || 'audio/webm';
    const voiceLabel = `🎤 Voice message (${durationSec}s)`;

    let chat = this.getActiveChat();
    if (!chat) {
      chat = {
        id: Store.uid('chat'),
        title: `Voice chat (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        pinned: false,
        unread: false,
        updatedAt: Date.now(),
        gemId: this._pendingGemId || null,
        mode: this.activeToolMode || null,
        messages: []
      };
      if (Store.state.settings.autoSaveChats) {
        Store.state.chats.unshift(chat);
      }
      Store.state.activeChatId = chat.id;
    }

    chat.messages.push({
      id: Store.uid('m'),
      role: 'user',
      text: voiceLabel,
      attachments: [],
      ts: Date.now()
    });
    chat.updatedAt = Date.now();
    this.isGenerating = true;
    Store.save();
    this.renderSidebarChats();
    this.render();

    const preset = GeminiAPI.resolvePreset();
    const aiMsg = {
      id: Store.uid('m'),
      role: 'model',
      text: '',
      modelLabel: `${preset.shortLabel} 🎙`,
      ts: Date.now()
    };
    chat.messages.push(aiMsg);
    this.streamingMsgId = aiMsg.id;
    this.abortController = new AbortController();
    this.render();

    let finalReply = '';
    try {
      const history = typeof GeminiAPI.buildSlidingHistory === 'function'
        ? GeminiAPI.buildSlidingHistory(chat.messages.slice(0, -2), 3000, 12)
        : chat.messages.slice(-12, -2).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text || '(voice)' }] }));

      const audioPrompt = opts.isLiveVoice
        ? 'Listen carefully to the user audio (which may be in Marathi, Hindi, English, or mixed). Reply naturally, clearly, and concisely in the exact language the user spoke, suitable for speaking aloud.'
        : 'Listen carefully to the user audio (which may be in Marathi, Hindi, English, or mixed) and answer directly and helpfully in the same language.';

      const gemAudioFiles = chat.gemId ? await this._collectGemFileParts(chat.gemId) : [];
      const camParts = opts.cameraBase64
        ? [{ inlineData: { mimeType: 'image/jpeg', data: opts.cameraBase64 } }]
        : [];
      history.push({
        role: 'user',
        parts: [
          ...gemAudioFiles,
          ...camParts,
          { inlineData: { mimeType: cleanMime, data: base64 } },
          { text: audioPrompt }
        ]
      });

      let extraSystem = '';
      if (chat.gemId) {
        const gem = Store.state.gems.find((g) => g.id === chat.gemId);
        if (gem) extraSystem += `ACTIVE GEM (${gem.name}):\n${gem.instructions}\n\n`;
      }
      if (opts.isLiveVoice) {
        extraSystem += 'VOICE CONVERSATION MODE: Keep answers natural, warm, and conversational (2-5 crisp sentences unless user asks for full detail). Avoid tables or raw markdown symbols.\n\n';
      }

      this._audioStreamRafId = null;
      const paintStream = () => {
        this._audioStreamRafId = null;
        const bodyEl = document.getElementById(`stream-body-${aiMsg.id}`);
        if (bodyEl) {
          const feed = document.getElementById('chat-feed');
          const nearBottom = !feed || (feed.scrollHeight - feed.scrollTop - feed.clientHeight < 140);
          this._paintStreamBlocks(bodyEl, aiMsg.text);
          if (feed && nearBottom) feed.scrollTop = feed.scrollHeight;
        }
        if (typeof opts.onStream === 'function') opts.onStream(aiMsg.text);
      };

      const onChunk = (partialText) => {
        aiMsg.text = partialText;
        if (!this._audioStreamRafId) {
          this._audioStreamRafId = requestAnimationFrame(paintStream);
        }
      };

      const reply = typeof GeminiAPI.streamGenerateContent === 'function'
        ? await GeminiAPI.streamGenerateContent({
            contents: history,
            systemInstruction: extraSystem,
            onChunk,
            signal: this.abortController.signal
          })
        : await GeminiAPI.generateContent({
            contents: history,
            systemInstruction: extraSystem
          });

      if (this._audioStreamRafId) { cancelAnimationFrame(this._audioStreamRafId); this._audioStreamRafId = null; }
      aiMsg.text = reply;
      finalReply = reply;
      if (typeof opts.onStream === 'function') opts.onStream(reply);
    } catch (err) {
      if (err?.name === 'AbortError') {
        if (!aiMsg.text.trim()) {
          chat.messages = chat.messages.filter((m) => m.id !== aiMsg.id);
          finalReply = '';
        } else {
          finalReply = aiMsg.text;
        }
      } else {
        const msg = err.message === 'NO_API_KEY'
          ? 'API Key not configured yet. Tap **Settings → Manage account** to add your Gemini API key.'
          : `**API Error:** ${err.message}`;
        aiMsg.text = msg;
        aiMsg.modelLabel = 'System';
        finalReply = '';
        if (typeof opts.onError === 'function') opts.onError(err.message);
      }
    } finally {
      if (this._audioStreamRafId) { cancelAnimationFrame(this._audioStreamRafId); this._audioStreamRafId = null; }
      this._liveThoughtHeadline = '';
      if (this.streamingMsgId) {
        const curM = chat.messages.find((m) => m.id === this.streamingMsgId);
        if (curM) {
          delete curM.thoughtText;
          curM.isStreaming = false;
          curM.isComplete = true;
        }
      }
      this._pinnedTurn = null;
      this.isGenerating = false;
      this.streamingMsgId = null;
      this.abortController = null;
      chat.updatedAt = Date.now();
      Store.save();
      this.renderSidebarChats();
      this.render();
      this.syncSendButton();
    }
    return finalReply;
  },

  /* ---------- Gem Reference Files Loader & Auto Long-Term Memory ---------- */
  async _collectGemFileParts(gemId) {
    if (!gemId) return [];
    const gem = (Store.state.gems || []).find((g) => g.id === gemId);
    if (!gem || !Array.isArray(gem.files) || gem.files.length === 0) return [];
    const parts = [];
    for (const f of gem.files) {
      if (!f?.blobId) continue;
      try {
        const blob = await MediaDB.get('blobs', f.blobId);
        if (!blob) continue;
        if (f.type === 'pdf' && blob.base64) {
          parts.push({ text: `[GEM REFERENCE PDF: ${f.name}]` });
          parts.push({ inlineData: { mimeType: 'application/pdf', data: blob.base64 } });
        } else if (blob.text) {
          parts.push({ text: `[GEM REFERENCE FILE: ${f.name}]\n${blob.text}` });
        }
      } catch (_) {}
    }
    return parts;
  },

  _stripSaveMemoryTags(text) {
    return String(text || '')
      .replace(/<SAVE_MEMORY>[\s\S]*?<\/SAVE_MEMORY>/gi, '')
      .replace(/<SAVE_MEMORY[\s\S]*$/i, '')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd();
  },

  _commitSaveMemoryTags(rawReply) {
    const raw = String(rawReply || '');
    const matches = [...raw.matchAll(/<SAVE_MEMORY>([\s\S]*?)<\/SAVE_MEMORY>/gi)];
    const cleanedReply = this._stripSaveMemoryTags(raw).trim();
    if (matches.length === 0) return { cleanedReply, savedCount: 0 };

    let savedCount = 0;
    let firstSaved = '';
    for (const m of matches.slice(0, 4)) {
      const inner = String(m[1] || '').trim();
      if (!inner) continue;
      let cat = 'The Essentials';
      let txt = '';
      try {
        const objMatch = inner.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(objMatch ? objMatch[0] : inner);
        if (parsed && typeof parsed.text === 'string') {
          txt = parsed.text.trim();
          if (parsed.category) cat = String(parsed.category).trim();
        }
      } catch (_) {
        txt = inner.replace(/^["']|["']$/g, '').trim();
      }
      if (txt.length < 3) continue;
      const resAdd = Store.addMemorySafe({ category: cat, text: txt, auto: true });
      if (resAdd && resAdd.added) {
        if (!firstSaved) firstSaved = txt;
        savedCount += 1;
      }
    }
    if (savedCount > 0) {
      Store.save();
      App.toast(`🧠 Memory Saved: ${firstSaved.slice(0, 48)}${firstSaved.length > 48 ? '…' : ''}`, 3400);
    }
    return { cleanedReply, savedCount };
  },

  _shouldAutoExtractMemory(text) {
    if (!Store.state.settings.memoryEnabled || Store.state.settings.autoExtractMemory === false) return false;
    const t = String(text || '').trim();
    if (t.length < 6 || t.length > 800) return false;
    if (t.startsWith('🎤')) return false;
    return /(माझं\s*नाव|माझे\s*नाव|माझा\s*व्यवसाय|माझं\s*काम|मी\s+.{2,30}\s+(आहे|करतो|करते|राहतो|राहते)|मला\s+.{2,35}\s+(आवडत|आवडते|आवडतो|हवं|पाहिजे)|लक्षात\s*ठेव|मेमरी(?:त|मध्ये)?\s*सेव्ह|नेहमी\s+.{2,30}\s+(उत्तर|बोल|लिही)|माझी\s*भाषा|memory(?:t|madhye|मध्ये)?\s*(?:save|सेव्ह)|save\s*(?:in|to|kar|कर)\s*(?:app\s*)?memory|app\s*chya\s*memory|lakshat\s*thev|yaad\s*rakh|याद\s*रख|\bmy\s+name\s+is\b|\bi\s+am\s+a\b|\bi\s+work\s+(?:as|in|at)\b|\bi\s+live\s+in\b|\bremember\s+(?:that|this|my)\b|\balways\s+(?:reply|respond|answer)\s+in\b|\bmy\s+(?:profession|business|job|goal|hobby)\b)/i.test(t);
  },

  _isTrivialGreeting(text) {
    const clean = String(text || '')
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:~'"()\[\]{}]+/g, '')
      .replace(/\s+/g, ' ');
    if (!clean) return true;
    const trivial = /^(hi+|hello+|hey+|hii+|helo|namaskar|namaste|good\s*(morning|afternoon|evening|night)|gm|gn|ok+|okay|yes|no|ho|nahi|thanks|thank\s*you|marathit\s*bol|marathi\s*madhye\s*bol|मराठीत\s*बोल|हॅलो|हाय|नमस्कार|नमस्ते)$/;
    return trivial.test(clean);
  },

  _buildLocalFallbackTitle(userText, replyText = '') {
    const rawUser = String(userText || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/@[A-Za-z0-9_]+/g, '')
      .replace(/[*#`_~>]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (this._isTrivialGreeting(rawUser)) {
      const hasDev = /[\u0900-\u097F]/.test(replyText || rawUser);
      return hasDev ? 'नवीन चर्चेची सुरुवात' : 'New conversation';
    }
    const words = rawUser.split(' ').filter(Boolean);
    if (words.length <= 5) return words.join(' ').slice(0, 44);
    return words.slice(0, 5).join(' ').slice(0, 44);
  },

  async _maybeAutoGenerateTitle(chat, userText, replyText = '') {
    if (!chat || chat.temporary || chat.customTitle || chat.autoTitled) return;
    if (this._titleGenInFlight && this._titleGenInFlight.has(chat.id)) return;
    if (!this._titleGenInFlight) this._titleGenInFlight = new Set();

    const isGreeting = this._isTrivialGreeting(userText);
    // If user only said "Hi", set a clean friendly starter title without locking autoTitled yet
    // so the very next real question automatically upgrades the title to the true topic!
    if (isGreeting) {
      const hasDev = /[\u0900-\u097F]/.test(replyText || userText);
      const starter = hasDev ? 'नवीन चर्चेची सुरुवात' : 'New conversation';
      if (!chat.title || this._isTrivialGreeting(chat.title) || chat.title === 'New chat') {
        chat.title = starter;
        Store.save();
        this.renderSidebarChats();
      }
      return;
    }

    this._titleGenInFlight.add(chat.id);
    const applyTitle = (rawTitle, markDone = true) => {
      if (chat.customTitle) return;
      const cleaned = String(rawTitle || '')
        .split(/\r?\n/)[0]
        .replace(/^["'“”‘’*#\-•\s]+|["'“”‘’*#\-•.:;!?\s]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 52);
      if (cleaned && cleaned.length >= 2) {
        chat.title = cleaned;
        if (markDone) chat.autoTitled = true;
        Store.save();
        this.renderSidebarChats();
      }
    };

    try {
      const snippetUser = String(userText || '').trim().slice(0, 320);
      const snippetReply = String(replyText || '').trim().slice(0, 320);
      const titlePrompt = `Create a short, meaningful 3 to 5 word title summarizing this conversation topic.
Match the language of the reply (use natural Devanagari Marathi if the reply is in Marathi, otherwise English).
Return ONLY the plain title text with no quotes, no markdown, and no trailing punctuation.

User: ${snippetUser}
Assistant: ${snippetReply}`;

      let generated = '';
      const isOR = Store.state.api.provider === 'openrouter';

      if (isOR && (Store.state.api.openRouterKey || '').trim()) {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${(Store.state.api.openRouterKey || '').trim()}`,
            'HTTP-Referer': window.location.origin || 'https://raj123sachin-arch.github.io',
            'X-Title': 'Lavanya AI'
          },
          body: JSON.stringify({
            model: (Store.state.api.openRouterModel || 'openrouter/free').trim(),
            messages: [{ role: 'user', content: titlePrompt }],
            max_tokens: 32,
            temperature: 0.2
          })
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          generated = data?.choices?.[0]?.message?.content || '';
        }
      } else {
        const keys = typeof GeminiAPI !== 'undefined' ? GeminiAPI.getOrderedKeys() : [];
        if (keys.length > 0) {
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(keys[0].key)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: titlePrompt }] }],
              generationConfig: {
                maxOutputTokens: 32,
                thinkingConfig: { thinkingLevel: 'LOW' }
              }
            })
          });
          if (res.ok) {
            const data = await res.json().catch(() => ({}));
            generated = (data?.candidates?.[0]?.content?.parts || [])
              .filter((p) => typeof p.text === 'string' && !p.thought)
              .map((p) => p.text)
              .join(' ')
              .trim();
          }
        }
      }

      if (generated && generated.trim().length >= 2) {
        applyTitle(generated, true);
      } else {
        applyTitle(this._buildLocalFallbackTitle(userText, replyText), true);
      }
    } catch (_) {
      applyTitle(this._buildLocalFallbackTitle(userText, replyText), true);
    } finally {
      this._titleGenInFlight.delete(chat.id);
    }
  },

  async _maybeAutoExtractMemory(userText, chat = null) {
    if (!this._shouldAutoExtractMemory(userText)) return;
    const prov = Store.state.api.provider || 'gemini';
    if (prov === 'local_gguf') return;
    if (typeof GeminiAPI === 'undefined') return;
    const pd = GeminiAPI.getActiveProviderDisplay ? GeminiAPI.getActiveProviderDisplay() : null;
    if (pd && !pd.hasKey) return;

    try {
      const existing = (Store.state.settings.memoryItems || []).map((m) => m.text).slice(-25).join(' | ');
      const recentTurns = (chat && Array.isArray(chat.messages))
        ? chat.messages
            .slice(-6)
            .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${String(m.text || '').slice(0, 220)}`)
            .join('\n')
        : `User: ${userText}`;

      const prompt = `Extract ONLY explicit, durable personal facts, names, preferences, or explicit "save/remember this" rules the user wants saved in app memory from the recent conversation below.
Use the conversation context to resolve references like "he/this/हे" (for example, if the user previously gave a nickname or fact and now says "He memoryt save kar").
Skip temporary questions, guesses, or facts already present in EXISTING.
Return ONLY a JSON array (empty [] if nothing new/durable):
[{"category":"The Essentials|Interests & Projects|Preferences|Learning & Goals","text":"concise 1-line fact"}]

EXISTING: ${existing || 'none'}
RECENT CONVERSATION:
${recentTurns}`;

      let raw = '';
      if (prov === 'gemini') {
        const keys = GeminiAPI.getOrderedKeys();
        if (!keys.length) return;
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(keys[0].key)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { thinkingConfig: { thinkingLevel: 'LOW' } }
          })
        });
        if (!res.ok) return;
        const data = await res.json();
        raw = (data?.candidates?.[0]?.content?.parts || [])
          .filter((p) => typeof p.text === 'string' && !p.thought)
          .map((p) => p.text)
          .join('\n')
          .trim();
      } else {
        raw = await GeminiAPI.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          systemInstruction: 'You are a strict JSON memory extractor. Return ONLY a valid JSON array with no extra text.',
          temperature: 0.1
        });
      }

      const m = String(raw || '').match(/\[[\s\S]*\]/);
      if (!m) return;
      const arr = JSON.parse(m[0]);
      if (!Array.isArray(arr) || arr.length === 0) return;

      let addedCount = 0;
      let firstAdded = '';
      for (const item of arr.slice(0, 3)) {
        const txt = String(item?.text || '').trim();
        const cat = String(item?.category || 'The Essentials').trim();
        if (txt.length < 4) continue;
        const resAdd = Store.addMemorySafe({ category: cat, text: txt, auto: true });
        if (!resAdd.added) continue;
        if (!firstAdded) firstAdded = txt;
        addedCount += 1;
      }
      if (addedCount > 0) {
        Store.save();
        App.toast(`🧠 Saved Info: ${firstAdded.slice(0, 48)}${firstAdded.length > 48 ? '…' : ''}`, 3200);
      }
    } catch (_) {}
  },

  /* ---------- Send Message ---------- */
  async sendMessage(forcedPrompt = null, opts = {}) {
    if (this.isGenerating) return '';
    this.editingMsgIdx = null;
    const inp = document.getElementById('chat-input');
    const text = (forcedPrompt !== null ? forcedPrompt : (inp?.value || '')).trim();
    const hasStudioStyle = this.activeToolMode === 'images' && Boolean(this._imgStudioStyleId);
    if (!text && this.pendingAttachments.length === 0 && !hasStudioStyle) {
      if (this.activeToolMode === 'images') {
        App.toast('Describe your image or pick a style card first.');
      }
      return;
    }

    let chat = this.getActiveChat();
    if (!chat) {
      chat = {
        id: Store.uid(this.isTempChat ? 'temp' : 'chat'),
        title: this.isTempChat ? 'Temporary Chat' : (text || this.pendingAttachments[0]?.name || 'New chat').slice(0, 42),
        pinned: false,
        unread: false,
        temporary: Boolean(this.isTempChat),
        updatedAt: Date.now(),
        gemId: this._pendingGemId || null,
        mode: this.activeToolMode || null,
        messages: []
      };
      if (this.isTempChat) {
        this.tempChat = chat;
      } else {
        if (Store.state.settings.autoSaveChats) {
          Store.state.chats.unshift(chat);
        }
        Store.state.activeChatId = chat.id;
      }
    }

    // Store thumbnails/images safely in IndexedDB if attached
    const attCopies = [...this.pendingAttachments];
    const msgAttMeta = [];
    for (const a of attCopies) {
      if (a.kind === 'image') {
        const mediaId = Store.uid('img');
        await MediaDB.put('media', { id: mediaId, name: a.name, dataUrl: a.dataUrl, createdAt: Date.now(), source: 'upload' });
        this._mediaDataUrlCache[mediaId] = a.dataUrl;
        msgAttMeta.push({ name: a.name, kind: 'image', mediaId });
      } else {
        msgAttMeta.push({ name: a.name, kind: a.kind });
      }
    }

    if (inp) {
      inp.value = '';
      inp.style.height = 'auto';
      const cap = inp.closest && inp.closest('.prompt-capsule.single-line-pill');
      if (cap) cap.classList.remove('is-multiline');
      const magicBtn = document.getElementById('btn-magic-enhance');
      if (magicBtn) magicBtn.classList.add('is-hidden');
      inp.blur();
    }
    const hadPendingAtts = this.pendingAttachments.length > 0;
    const userMsgId = Store.uid('m');
    this._lastSentUserMsgId = userMsgId;
    this.isAutoScrollEnabled = true;
    this._userScrolledUp = false;
    this._isUserTouchingFeed = false;
    this._pinnedTurn = null;
    this._clearScrollTimers();
    const userMsgObj = {
      id: userMsgId,
      role: 'user',
      text,
      attachments: msgAttMeta,
      ts: Date.now()
    };
    chat.messages.push(userMsgObj);
    chat.updatedAt = Date.now();
    this.pendingAttachments = [];
    this.isGenerating = true;
    this.abortController = new AbortController();
    if (!this.isTempChat) Store.save();
    this.renderSidebarChats();

    const existingFeed = document.getElementById('chat-feed');
    const canAppendUserInPlace = Boolean(
      existingFeed &&
      !opts.forceRender &&
      !hadPendingAtts &&
      this.activeToolMode !== 'images' &&
      chat.messages.length > 1 &&
      !document.getElementById('view-chat')?.classList.contains('is-home') &&
      !existingFeed.querySelector('.gem-home, .gem-home-wrap, .empty-state, .user-edit-card')
    );
    if (canAppendUserInPlace) {
      this._clearTurnStages(existingFeed);
      const staleTemp = document.getElementById('temp-gen-row');
      if (staleTemp) staleTemp.remove();
      const userIdx = chat.messages.length - 1;
      existingFeed.insertAdjacentHTML('beforeend', this._renderMessage(userMsgObj, userIdx) + `
        <div class="msg-row-ai is-streaming" id="temp-gen-row">
          <div class="gem-live-thinking is-dots-only">
            <span class="gem-live-dots" aria-hidden="true"><span></span><span></span><span></span><span></span></span>
            <span class="gem-live-text"></span>
          </div>
        </div>`);
      App.refreshIcons();
      this._syncUserBubbleShapes(existingFeed);
      this._setSendButtonGenerating(true);
      this._applyPostRenderScroll({ force: true });
    } else {
      this.render();
      this._applyPostRenderScroll({ force: true });
    }

    try {
      const isOREarly = (Store.state.api.provider || 'gemini') !== 'gemini';
      const explicitCouncil = /(?:^|\s)@(?:Council|Debate|Panel)\b/i.test(text || '') || chat?.mode === 'council' || this.activeToolMode === 'council';
      const preToolPlan = explicitCouncil
        ? { mode: 'council', declarations: [], forced: ['council'] }
        : ((!isOREarly && typeof ConnectorsEngine !== 'undefined')
            ? ConnectorsEngine.resolveToolPlan(text)
            : { mode: 'search', declarations: [] });

      // Branch 1: Direct Image Generation Mode OR @ImageGen Connector
      if (this.activeToolMode === 'images' || preToolPlan.mode === 'image_gen') {
        const cleanImgPrompt = String(text || '').replace(/(^|\s)@(?:ImageGen|Image|Img)\b/gi, '').trim();
        const styleObj = (this.IMAGE_STUDIO_STYLES || []).find((s) => s.id === this._imgStudioStyleId) || null;
        const refPhoto = attCopies.find((a) => a.kind === 'image' && a.base64) || null;

        if (!cleanImgPrompt && !styleObj && !refPhoto) {
          throw new Error('Describe your image or choose a style card first.');
        }

        const baseSubject = cleanImgPrompt || (refPhoto ? 'Transform and restyle the uploaded reference photo' : `Artistic ${styleObj.name} scene`);
        const finalGenPrompt = styleObj
          ? `${baseSubject}, ${styleObj.prompt}`
          : baseSubject;

        const imgRes = await GeminiAPI.generateImage(finalGenPrompt, refPhoto, {
          aspectRatio: this._imgStudioAspect || '1:1',
          quality: this._imgStudioQuality || 'Standard',
          format: this._imgStudioFormat || 'PNG',
          signal: this.abortController?.signal
        });
        const converted = await this.convertImageDataUrl(imgRes.dataUrl, this._imgStudioFormat || 'PNG');
        const mediaId = Store.uid('img');
        await MediaDB.put('media', {
          id: mediaId,
          kind: 'image',
          name: (cleanImgPrompt || styleObj?.name || 'Generated Image').slice(0, 44),
          dataUrl: converted.dataUrl,
          aspectRatio: imgRes.aspectRatio || (this._imgStudioAspect || '1:1'),
          quality: imgRes.quality || (this._imgStudioQuality || 'Standard'),
          model: imgRes.model || '',
          paid: Boolean(imgRes.isPaid),
          createdAt: Date.now(),
          source: 'generated'
        });
        this._mediaDataUrlCache[mediaId] = converted.dataUrl;
        chat.messages.push({
          id: Store.uid('m'),
          role: 'model',
          text: imgRes.caption || `Generated image${styleObj ? ` (**${styleObj.name}**)` : ''}: **${cleanImgPrompt || styleObj?.name || 'Custom artwork'}**`,
          mediaId,
          toolsUsed: [imgRes.model || 'Lavanya Image'],
          modelLabel: imgRes.model || 'Lavanya Image',
          isStreaming: false,
          isComplete: true,
          ts: Date.now()
        });
      } else if (this.activeToolMode === 'video' || /(^|\s)@Video\b/i.test(text || '')) {
        // Branch 1B: Direct Video Generation (Gemini Omni 1.2 Flash via Interactions API)
        const cleanVidPrompt = String(text || '').replace(/(^|\s)@Video\b/gi, '').trim();
        const refPhotos = attCopies.filter((a) => a.kind === 'image' && a.base64).slice(0, 6);
        if (!cleanVidPrompt && refPhotos.length === 0) {
          throw new Error('व्हिडिओची कल्पना लिहा किंवा फोटो जोडा.');
        }

        const prevVidMsg = [...chat.messages].reverse().find((m) => m.role === 'model' && m.videoInteractionId);
        const aiMsg = {
          id: Store.uid('m'),
          role: 'model',
          text: '',
          modelLabel: 'Gemini Omni 1.2 Flash',
          ts: Date.now()
        };
        chat.messages.push(aiMsg);
        this.streamingMsgId = aiMsg.id;
        this.abortController = new AbortController();
        this._liveThoughtHeadline = `Creating ${this._videoDuration} ${this._videoResolution} video...`;
        this.render();

        const setVidStatus = (st) => {
          this._liveThoughtHeadline = st;
          const el = document.getElementById(`stream-thought-text-${aiMsg.id}`);
          if (el) el.textContent = st;
        };

        const vidRes = await GeminiAPI.generateVideo(cleanVidPrompt, refPhotos, {
          duration: this._videoDuration || '5s',
          aspectRatio: this._videoAspect || '16:9',
          resolution: this._videoResolution || '720p',
          previousInteractionId: (!refPhotos.length && prevVidMsg) ? prevVidMsg.videoInteractionId : null,
          signal: this.abortController.signal,
          onProgress: setVidStatus
        });

        const blobId = Store.uid('vid');
        const vidMediaId = Store.uid('med');
        await MediaDB.put('blobs', { id: blobId, blob: vidRes.blob, mimeType: vidRes.mimeType });
        await MediaDB.put('media', {
          id: vidMediaId,
          kind: 'video',
          blobId,
          mimeType: vidRes.mimeType,
          name: (cleanVidPrompt || 'Generated Video').slice(0, 48),
          meta: `${vidRes.duration} • ${vidRes.resolution} • ${vidRes.aspectRatio}`,
          model: vidRes.model || '',
          paid: Boolean(vidRes.isPaid),
          createdAt: Date.now(),
          source: 'generated'
        });
        aiMsg.text = vidRes.caption || `Generated **${vidRes.duration}** animation (${vidRes.resolution} • ${vidRes.aspectRatio}).`;
        aiMsg.videoBlobId = blobId;
        aiMsg.videoInteractionId = vidRes.interactionId || '';
        aiMsg.videoMeta = `${vidRes.duration} • ${vidRes.resolution} • ${vidRes.aspectRatio} • MP4`;
        aiMsg.toolsUsed = [vidRes.model || 'Video AI'];
        App.notify('Video Ready', cleanVidPrompt.slice(0, 80) || 'Your AI video is ready', 'responses');
      } else if (this.activeToolMode === 'music' || /(^|\s)@Music\b/i.test(text || '')) {
        // Branch 1C: Direct Music Generation (Lyria 3.5 / Lyria 3 Clip via Interactions API)
        const cleanMusPrompt = String(text || '').replace(/(^|\s)@Music\b/gi, '').trim();
        const refPhoto = attCopies.find((a) => a.kind === 'image' && a.base64) || null;
        if (!cleanMusPrompt && !refPhoto) {
          throw new Error('गाण्याची किंवा संगीताची कल्पना लिहा.');
        }

        const aiMsg = {
          id: Store.uid('m'),
          role: 'model',
          text: '',
          modelLabel: this._musicMode === 'full' ? 'Lyria 3.5' : 'Lyria 3 Clip',
          ts: Date.now()
        };
        chat.messages.push(aiMsg);
        this.streamingMsgId = aiMsg.id;
        this.abortController = new AbortController();
        this._liveThoughtHeadline = this._musicMode === 'full' ? 'Composing full song with Lyria 3.5...' : 'Composing 30s track with Lyria...';
        this.render();

        const setMusStatus = (st) => {
          this._liveThoughtHeadline = st;
          const el = document.getElementById(`stream-thought-text-${aiMsg.id}`);
          if (el) el.textContent = st;
        };

        const musRes = await GeminiAPI.generateMusic(cleanMusPrompt, refPhoto, {
          mode: this._musicMode || 'clip',
          format: this._musicFormat || 'mp3',
          signal: this.abortController.signal,
          onProgress: setMusStatus
        });

        const blobId = Store.uid('aud');
        await MediaDB.put('blobs', { id: blobId, blob: musRes.blob, mimeType: musRes.mimeType });
        aiMsg.text = `Composed **${musRes.mode}** (${musRes.ext.toUpperCase()}) for: **${cleanMusPrompt || 'Image-inspired music'}**`;
        aiMsg.audioBlobId = blobId;
        aiMsg.audioExt = musRes.ext || 'mp3';
        aiMsg.audioLyrics = musRes.lyrics || '';
        aiMsg.audioMeta = `${musRes.model} • ${musRes.mode} • ${musRes.ext.toUpperCase()}`;
        aiMsg.toolsUsed = [musRes.model];
        App.notify('Music Ready', cleanMusPrompt.slice(0, 80) || 'Your AI music track is ready', 'responses');
      } else {
        // Branch 2: Standard / Gem / Guided Learning / Offline Local AI Chat
        const isLocalLlm = Store.state.api.provider === 'local_gguf';
        const isSarvam = Store.state.api.provider === 'sarvam';
        const winMaxTok = isLocalLlm ? 1200 : (isSarvam ? 2800 : 4500);
        const winMaxTurns = isLocalLlm ? 6 : (isSarvam ? 10 : 16);
        const hybridCtx = typeof GeminiAPI.buildHybridContext === 'function'
          ? GeminiAPI.buildHybridContext(chat, chat.messages.slice(0, -1), winMaxTok, winMaxTurns)
          : { history: chat.messages.slice(-winMaxTurns, -1).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text || '(attachment)' }] })), summaryBlock: '', evictedMessages: [] };
        const history = hybridCtx.history;

        // Optional PII Masking Guardrail across BOTH history turns and current message before cloud LLM calls
        // (Skipped for local_gguf because data never leaves the phone, and skipped for @Phone/@Gmail tool turns)
        const skipPiiTools = isLocalLlm || (preToolPlan.forced || []).some((id) => id === 'phone' || id === 'gmail');
        let piiVault = null;
        let outboundText = text;
        if (!skipPiiTools && typeof PrivacyGuard !== 'undefined' && PrivacyGuard.isPiiMaskingEnabled()) {
          let totalMasked = 0;
          const mergedVault = {};
          for (let hi = 0; hi < history.length; hi++) {
            const parts = history[hi]?.parts;
            if (!Array.isArray(parts)) continue;
            for (let pi = 0; pi < parts.length; pi++) {
              if (typeof parts[pi]?.text === 'string' && parts[pi].text) {
                const mh = PrivacyGuard.maskPII(parts[pi].text);
                if (mh.count > 0) {
                  parts[pi].text = mh.safeText;
                  Object.assign(mergedVault, mh.vault);
                }
              }
            }
          }
          if (text) {
            const masked = PrivacyGuard.maskPII(text);
            if (masked.count > 0) {
              outboundText = masked.safeText;
              Object.assign(mergedVault, masked.vault);
              totalMasked += masked.count;
            }
          }
          if (Object.keys(mergedVault).length > 0) piiVault = mergedVault;
          if (totalMasked > 0) {
            App.toast(`🛡️ ${totalMasked} खाजगी तपशील (PII) सुरक्षित लपवला`, 2400);
          }
        }

        const userParts = [];
        for (const a of attCopies) {
          if (a.kind === 'large' && a.fileObj) {
            App.toast(`अपलोड सुरू: ${a.name} (${a.sizeLabel || ''})...`);
            let lastToastPct = -25;
            const uploaded = await GeminiAPI.uploadFile(a.fileObj, (pct, phase) => {
              if (phase === 'processing') {
                App.toast(`गुगल सर्व्हरवर प्रोसेसिंग सुरू: ${a.name}...`);
              } else if (pct - lastToastPct >= 25) {
                lastToastPct = pct;
                App.toast(`अपलोडिंग ${a.name}: ${pct}%`);
              }
            });
            userParts.push({
              fileData: {
                mimeType: uploaded.mimeType,
                fileUri: uploaded.uri
              }
            });
          } else if (a.kind === 'image' || a.kind === 'pdf') {
            userParts.push({ inlineData: { mimeType: a.mimeType, data: a.base64 } });
          } else if (a.kind === 'text' || a.kind === 'table') {
            const label = a.kind === 'table' ? 'Attached Spreadsheet / CSV Data' : 'Attached Document';
            userParts.push({ text: `[${label}: ${a.name}]\n${a.textContent}` });
          }
        }
        if (chat.gemId) {
          const gemFileParts = await this._collectGemFileParts(chat.gemId);
          if (gemFileParts.length > 0) userParts.unshift(...gemFileParts);
        }
        if (outboundText) userParts.push({ text: outboundText });
        history.push({ role: 'user', parts: userParts });

        let extraSystem = '';
        if (hybridCtx.summaryBlock) {
          extraSystem += `${hybridCtx.summaryBlock}\n\n`;
        }
        if (chat.gemId) {
          const gem = Store.state.gems.find((g) => g.id === chat.gemId);
          if (gem) extraSystem += `ACTIVE GEM (${gem.name}):\n${gem.instructions}\n\n`;
        }
        if (this.activeToolMode === 'guided') {
          extraSystem += `GUIDED LEARNING MODE: Teach step-by-step. Explain one clear idea at a time with simple everyday examples, avoid dumping long walls of text, and end with one short check-in question.\n\n`;
        } else if (this.activeToolMode === 'research') {
          extraSystem += `DEEP RESEARCH MODE: Produce a thorough, well-structured, fact-checked research report with clear headings, concrete data/comparisons, practical takeaways, and citations/sources where available.\n\n`;
        } else if (this.activeToolMode === 'canvas') {
          extraSystem += `CANVAS MODE: Write clean, complete, ready-to-use code, interactive HTML/JS/CSS, or polished structured writing so it opens cleanly in the Canvas editor.\n\n`;
        }
        if (this._pendingStylePrompt) {
          extraSystem += `RESPONSE STYLE:\n${this._pendingStylePrompt}\n\n`;
        }
        const hasTableData = attCopies.some((a) => a.kind === 'table');
        const wantsChart = /\b(chart|graph|plot|visuali[sz]e|bar\s*chart|line\s*chart|pie\s*chart)\b|(चार्ट|ग्राफ|आलेख)/i.test(text || '');
        if (hasTableData || wantsChart) {
          extraSystem += `DATA VISUALIZATION CAPABILITY: Whenever numeric comparison, trends, or spreadsheet data analysis benefits from a visual chart, include a fenced \`\`\`chart code block containing ONLY valid JSON in this exact schema:
{"type":"bar","title":"Chart Title","labels":["A","B","C"],"datasets":[{"label":"Metric","data":[10,25,18]}]}
Supported types: "bar", "line", "pie", "doughnut". Keep labels concise and numbers numeric.\n\n`;
        }
        let detectedPersona = null;
        if (!chat.gemId && !opts.isLiveVoice && Store.state.settings.autoPersonaEnabled !== false && typeof ProTools !== 'undefined' && ProTools.detectAutoPersona) {
          detectedPersona = ProTools.detectAutoPersona(text || '');
          if (detectedPersona) {
            extraSystem += `SMART AUTO-PERSONA (${detectedPersona.label}):\n${detectedPersona.prompt}\n\n`;
          }
        }
        if (opts.isLiveVoice) {
          extraSystem += 'VOICE CONVERSATION MODE: Reply naturally and concisely (2-5 crisp sentences unless user asks for full detail), matching the user language.\n\n';
        }

        const activeLabel = GeminiAPI.getActiveProviderDisplay().title;

        const aiMsg = {
          id: Store.uid('m'),
          role: 'model',
          text: '',
          modelLabel: activeLabel,
          autoPersona: detectedPersona ? { id: detectedPersona.id, icon: detectedPersona.icon, label: detectedPersona.label } : null,
          isStreaming: true,
          isComplete: false,
          ts: Date.now()
        };
        if (this.abortController && this.abortController.signal && this.abortController.signal.aborted) {
          const ab = new Error('Aborted');
          ab.name = 'AbortError';
          throw ab;
        }
        chat.messages.push(aiMsg);
        this.streamingMsgId = aiMsg.id;
        if (!this.abortController) this.abortController = new AbortController();
        this._liveThoughtHeadline = '';

        // Upgrade #temp-gen-row IN-PLACE so the 3 dancing dots keep animating seamlessly with ZERO feed wipe!
        const tempRow = document.getElementById('temp-gen-row');
        if (this._pinnedTurn && this._pinnedTurn.userMsgId === userMsgId) {
          this._pinnedTurn.aiMsgId = aiMsg.id;
        }
        if (tempRow) {
          tempRow.id = `msg-row-ai-${aiMsg.id}`;
          const thinkEl = tempRow.querySelector('.gem-live-thinking');
          if (thinkEl) {
            const slotWrap = document.createElement('div');
            slotWrap.id = `stream-thought-slot-${aiMsg.id}`;
            thinkEl.id = `stream-thought-row-${aiMsg.id}`;
            const txtSpan = thinkEl.querySelector('.gem-live-text');
            if (txtSpan) txtSpan.id = `stream-thought-text-${aiMsg.id}`;
            tempRow.insertBefore(slotWrap, thinkEl);
            slotWrap.appendChild(thinkEl);
          }
          const bodyDiv = document.createElement('div');
          bodyDiv.className = 'ai-body';
          bodyDiv.id = `stream-body-${aiMsg.id}`;
          tempRow.appendChild(bodyDiv);
          this._setSendButtonGenerating(true);
        } else {
          this.render();
        }

        const pacer = this._createStreamPacer(aiMsg, (shownTxt) => {
          if (typeof opts.onStream === 'function') opts.onStream(shownTxt);
        });
        this._activeStreamPacer = pacer;

        const onThought = (partialThought) => {
          this._paintLiveThought(aiMsg.id, partialThought);
        };

        const onChunk = (partialText) => {
          const unmasked = (piiVault && typeof PrivacyGuard !== 'undefined')
            ? PrivacyGuard.unmaskPII(partialText, piiVault)
            : partialText;
          aiMsg.text = this._stripSaveMemoryTags(unmasked);
          pacer.push(aiMsg.text);
        };

        const toolPlan = isLocalLlm ? { mode: 'local', declarations: [], forced: [] } : preToolPlan;
        const setRunningPill = (statusTxt) => {
          const cleanStatus = String(statusTxt || '').trim();
          this._liveThoughtHeadline = cleanStatus;
          const rowEl = document.getElementById(`stream-thought-row-${aiMsg.id}`);
          const textEl = document.getElementById(`stream-thought-text-${aiMsg.id}`);
          if (textEl) {
            textEl.textContent = cleanStatus;
            if (rowEl) {
              rowEl.classList.toggle('has-headline', Boolean(cleanStatus));
              rowEl.classList.toggle('is-dots-only', !cleanStatus);
            }
          } else {
            const slot = document.getElementById(`stream-thought-slot-${aiMsg.id}`);
            if (slot) {
              slot.innerHTML = `<div class="gem-live-thinking ${cleanStatus ? 'has-headline' : 'is-dots-only'}" id="stream-thought-row-${aiMsg.id}"><span class="gem-live-dots" aria-hidden="true"><span></span><span></span><span></span><span></span></span><span class="gem-live-text" id="stream-thought-text-${aiMsg.id}">${MD.escapeHtml(cleanStatus)}</span></div>`;
            }
          }
        };

        let reply = '';
        let councilUsage = null;
        GeminiAPI.lastUsage = null;
        const isCouncilTurn = (
          toolPlan.mode === 'council' ||
          ((chat.mode === 'council' || this.activeToolMode === 'council') && (!toolPlan.forced || toolPlan.forced.length === 0))
        );
        if (!isLocalLlm && isCouncilTurn && typeof ProTools !== 'undefined' && ProTools.runCouncilDebate) {
          chat.mode = 'council';
          this.activeToolMode = 'council';
          const cleanQuestion = String(text || '').replace(/(^|\s)@(?:Council|Debate|Panel)\b/gi, '').trim();
          aiMsg.councilGroup = { roster: [], bubbles: [], typing: null, verdict: null };
          aiMsg.modelLabel = 'AI Council Group';
          const paintCouncilLive = (groupState) => {
            aiMsg.councilGroup = groupState;
            const bodyEl = document.getElementById(`stream-body-${aiMsg.id}`);
            if (bodyEl) {
              bodyEl.innerHTML = ProTools.renderCouncilGroupHtml(groupState, chat.messages.length - 1, true);
              const feed = document.getElementById('chat-feed');
              if (feed) feed.scrollTop = feed.scrollHeight;
            }
          };
          const cRes = await ProTools.runCouncilDebate({
            question: cleanQuestion || text,
            history,
            userParts,
            extraSystem,
            onGroupUpdate: paintCouncilLive,
            signal: this.abortController.signal
          });
          reply = cRes.text;
          aiMsg.councilGroup = cRes.groupState;
          councilUsage = cRes.usage || null;
          aiMsg.toolsUsed = ['@Council Group'];
          aiMsg.modelLabel = `AI Council • ${cRes.rosterSummary || '3 Agents'}`;
        } else if (toolPlan.mode === 'code_execution') {
          setRunningPill('🐍 Python Code Execution चालवत आहे...');
          const codeSys = extraSystem + 'CODE EXECUTION MODE: Write and execute Python code using the built-in code_execution tool to compute exact math, statistics, and CSV/table analysis. Verify every number via Python output instead of estimating in your head.\n\n';
          let plotImg = null;
          reply = await GeminiAPI.streamGenerateContent({
            contents: history,
            systemInstruction: codeSys,
            builtInTools: [{ code_execution: {} }],
            onChunk,
            onThought,
            onInlineImage: (imgObj) => { plotImg = imgObj; },
            signal: this.abortController.signal
          });
          aiMsg.toolsUsed = ['@CodeRun (Python)'];
          if (plotImg && plotImg.dataUrl) {
            const mediaId = Store.uid('img');
            await MediaDB.put('media', { id: mediaId, name: 'Python Plot', dataUrl: plotImg.dataUrl, createdAt: Date.now(), source: 'generated' });
            this._mediaDataUrlCache[mediaId] = plotImg.dataUrl;
            aiMsg.mediaId = mediaId;
          }
        } else if (toolPlan.mode === 'web_reader') {
          const wrRes = await ConnectorsEngine.runWebReader({
            urls: toolPlan.urls || [],
            userText: text,
            history,
            systemInstruction: extraSystem,
            onChunk,
            onThought,
            onStatus: setRunningPill,
            signal: this.abortController.signal
          });
          reply = wrRes.text;
          if (wrRes.toolCards?.length) aiMsg.toolCards = wrRes.toolCards;
          if (wrRes.toolsUsed?.length) aiMsg.toolsUsed = wrRes.toolsUsed;
        } else if (toolPlan.mode === 'functions' && toolPlan.declarations.length > 0) {
          const toolRes = await ConnectorsEngine.runGeminiWithTools({
            contents: history,
            systemInstruction: extraSystem,
            declarations: toolPlan.declarations,
            signal: this.abortController.signal,
            onThought,
            onStatus: setRunningPill
          });
          reply = toolRes.text;
          if (toolRes.toolCards?.length) aiMsg.toolCards = toolRes.toolCards;
          if (toolRes.toolsUsed?.length) aiMsg.toolsUsed = toolRes.toolsUsed;
        } else if (!isLocalLlm && this.activeToolMode === 'research' && (text || '').trim().length >= 3) {
          const useWeb = Boolean(this._researchSourcesOn);
          aiMsg.toolsUsed = [useWeb ? 'Deep Research (Web)' : 'Deep Research'];
          setRunningPill('Planning research angles...');

          // Stage 1: Generate 3 focused research sub-questions
          let angles = [];
          try {
            const planRaw = await GeminiAPI.generateContent({
              contents: [{ role: 'user', parts: [{ text: `Topic: ${text}\n\nCreate exactly 3 concise, distinct research sub-questions that together cover facts, data/comparisons, and practical implications of this topic. Output ONLY a JSON array of 3 strings.` }] }],
              useSearch: false,
              signal: this.abortController.signal
            });
            const mArr = String(planRaw || '').match(/\[[\s\S]*\]/);
            if (mArr) {
              const parsed = JSON.parse(mArr[0]);
              if (Array.isArray(parsed)) {
                angles = parsed.map((q) => String(q || '').trim()).filter(Boolean).slice(0, 3);
              }
            }
          } catch (planErr) {
            if (planErr?.name === 'AbortError') throw planErr;
          }
          if (angles.length === 0) {
            angles = [
              `Core facts, data, and latest verified developments on: ${text}`,
              `Key comparisons, trade-offs, pros/cons, and practical analysis of: ${text}`
            ];
          }

          // Stage 2: Execute grounded research per angle
          const findings = [];
          for (let aIdx = 0; aIdx < angles.length; aIdx++) {
            if (this.abortController?.signal?.aborted) {
              const ab = new Error('Aborted');
              ab.name = 'AbortError';
              throw ab;
            }
            setRunningPill(useWeb ? `Searching sources (${aIdx + 1}/${angles.length})...` : `Analyzing angle (${aIdx + 1}/${angles.length})...`);
            try {
              const stepNotes = await GeminiAPI.generateContent({
                contents: [{ role: 'user', parts: [{ text: `Research focus (${aIdx + 1}/${angles.length}): ${angles[aIdx]}\nMain topic: ${text}\nProvide concise, verified facts, concrete numbers, dates, and source links where available.` }] }],
                useSearch: useWeb,
                signal: this.abortController.signal
              });
              if (stepNotes && stepNotes.trim()) {
                findings.push(`### Angle ${aIdx + 1}: ${angles[aIdx]}\n${stepNotes.trim()}`);
              }
            } catch (stepErr) {
              if (stepErr?.name === 'AbortError') throw stepErr;
            }
          }

          // Stage 3: Synthesize final structured Deep Research report (streamed live)
          setRunningPill('Synthesizing final report...');
          const synthPrompt = findings.length > 0
            ? `User Research Topic: ${text}\n\nVerified Research Findings:\n${findings.join('\n\n')}\n\nNow write a comprehensive, clear, well-structured Deep Research report answering the user's request in their exact language. Include an executive summary, organized sections, concrete data/comparisons, practical takeaways, and preserve verified clickable source links at the end.`
            : text;

          const synthHistory = [...history.slice(0, -1), { role: 'user', parts: [...userParts.filter((p) => !p.text), { text: synthPrompt }] }];
          reply = typeof GeminiAPI.streamGenerateContent === 'function'
            ? await GeminiAPI.streamGenerateContent({
                contents: synthHistory,
                systemInstruction: extraSystem,
                useSearch: useWeb,
                onChunk,
                onThought,
                signal: this.abortController.signal
              })
            : await GeminiAPI.generateContent({
                contents: synthHistory,
                systemInstruction: extraSystem,
                useSearch: useWeb
              });
        } else {
          const useStream = typeof GeminiAPI.streamGenerateContent === 'function';
          const forcedSearch = toolPlan.forced?.includes('search');
          if (forcedSearch) aiMsg.toolsUsed = ['@Search'];
          reply = useStream
            ? await GeminiAPI.streamGenerateContent({
                contents: history,
                systemInstruction: extraSystem,
                useSearch: forcedSearch ? true : null,
                onChunk,
                onThought,
                signal: this.abortController.signal
              })
            : await GeminiAPI.generateContent({
                contents: history,
                systemInstruction: extraSystem,
                useSearch: forcedSearch ? true : null
              });
        }

        if (this._activeStreamRafId) { cancelAnimationFrame(this._activeStreamRafId); this._activeStreamRafId = null; }
        if (typeof PrivacyGuard !== 'undefined') {
          if (piiVault) reply = PrivacyGuard.unmaskPII(reply, piiVault);
          reply = PrivacyGuard.scrubOutputSecrets(reply);
        }
        const tagMemRes = (!this.isTempChat && Store.state.settings.memoryEnabled)
          ? this._commitSaveMemoryTags(reply)
          : { cleanedReply: this._stripSaveMemoryTags(reply).trim(), savedCount: 0 };
        reply = tagMemRes.cleanedReply || (tagMemRes.savedCount > 0 ? '✓ ही माहिती ॲपच्या मेमरीत सेव्ह केली आहे.' : reply);
        aiMsg.text = reply;
        // Let any remaining burst words finish typing smoothly word-by-word before showing action buttons!
        if (!isCouncilTurn && this._activeStreamPacer && reply && !this.abortController?.signal?.aborted) {
          await this._activeStreamPacer.finish(reply);
        }
        if (councilUsage) {
          aiMsg.usage = councilUsage;
        } else {
          if (GeminiAPI.lastUsage) aiMsg.usage = { ...GeminiAPI.lastUsage };
          if (isLocalLlm && GeminiAPI.lastModelLabel) {
            aiMsg.modelLabel = `🦙 ${GeminiAPI.lastModelLabel}`;
          } else if (GeminiAPI.lastWasFallback && GeminiAPI.lastModelLabel) {
            aiMsg.modelLabel = `${GeminiAPI.lastModelLabel} (Fallback)`;
          }
        }
        if (Array.isArray(opts.existingDrafts) && opts.existingDrafts.length > 0) {
          aiMsg.drafts = [...opts.existingDrafts, this._snapshotDraft(aiMsg)];
          aiMsg.draftIndex = aiMsg.drafts.length - 1;
        }
        if (typeof opts.onStream === 'function') opts.onStream(reply);
        App.notify('Lavanya AI Response Ready', reply.slice(0, 90), 'responses');
        this._lastReplyText = reply;

        App.haptic([12, 30, 12]);

        // Background Auto Long-Term Memory, Smart Chat Title & Rolling Summary (skip during Temporary Chat!)
        if (text && !this.isTempChat && !isLocalLlm) {
          if (!tagMemRes || tagMemRes.savedCount === 0) {
            this._maybeAutoExtractMemory(text, chat);
          }
          this._maybeAutoGenerateTitle(chat, text, reply);
          if (hybridCtx.evictedMessages && hybridCtx.evictedMessages.length > 0) {
            this._maybeUpdateRollingSummary(chat, hybridCtx.evictedMessages);
          }
        }

        // Auto-open Split-Screen Canvas if user explicitly requested Canvas or code/article in Canvas
        const wantsCanvas = this.activeToolMode === 'canvas' || /\b(?:open|in|on|use)\s+canvas\b|(कॅनव्हासमध्ये|कॅनव्हास\s*उघड)/i.test(text || '');
        if (wantsCanvas && typeof StudioUI !== 'undefined' && StudioUI.openTextInCanvas) {
          setTimeout(() => StudioUI.openTextInCanvas(reply, (chat.title || 'Canvas').slice(0, 36)), 140);
        }
      }
    } catch (err) {
      const activeStreamMsg = this.streamingMsgId
        ? chat.messages.find((m) => m.id === this.streamingMsgId)
        : null;

      if (err?.name === 'AbortError') {
        if (activeStreamMsg && !activeStreamMsg.text.trim()) {
          if (Array.isArray(opts.existingDrafts) && opts.existingDrafts.length > 0) {
            const prev = opts.existingDrafts[opts.existingDrafts.length - 1];
            activeStreamMsg.text = prev.text || '';
            activeStreamMsg.modelLabel = prev.modelLabel || activeStreamMsg.modelLabel;
            activeStreamMsg.usage = prev.usage || null;
            activeStreamMsg.drafts = [...opts.existingDrafts];
            activeStreamMsg.draftIndex = opts.existingDrafts.length - 1;
          } else {
            chat.messages = chat.messages.filter((m) => m.id !== activeStreamMsg.id);
          }
        } else if (activeStreamMsg && Array.isArray(opts.existingDrafts) && opts.existingDrafts.length > 0 && !activeStreamMsg.drafts) {
          activeStreamMsg.drafts = [...opts.existingDrafts, this._snapshotDraft(activeStreamMsg)];
          activeStreamMsg.draftIndex = activeStreamMsg.drafts.length - 1;
        }
      } else {
        const msg = err.message === 'NO_API_KEY'
          ? 'API Key not configured yet. Tap **Settings → Manage account** to add your Gemini API key.'
          : `**API Error:** ${err.message}`;
        if (activeStreamMsg && activeStreamMsg.text && activeStreamMsg.text.trim()) {
          // Stream dropped mid-reply: preserve partial reply cleanly & show inline notice so action bar still renders!
          activeStreamMsg.text = `${activeStreamMsg.text.trim()}\n\n> ⚠️ कनेक्शन मध्येच तुटल्यामुळे उत्तर येथे थांबलं — हवं असल्यास पुन्हा प्रयत्न (Regenerate) कर.`;
        } else if (activeStreamMsg) {
          activeStreamMsg.text = msg;
          activeStreamMsg.modelLabel = 'System';
        } else {
          chat.messages.push({
            id: Store.uid('m'),
            role: 'model',
            text: msg,
            modelLabel: 'System',
            isStreaming: false,
            isComplete: true,
            ts: Date.now()
          });
        }
      }
    } finally {
      if (this._activeStreamRafId) { cancelAnimationFrame(this._activeStreamRafId); this._activeStreamRafId = null; }
      if (this._activeStreamPacer) { this._activeStreamPacer.stop(); this._activeStreamPacer = null; }
      this._clearScrollTimers();
      this._liveThoughtHeadline = '';
      this._pinnedTurn = null;

      const finishedMsgId = this.streamingMsgId;
      const finishedMsg = finishedMsgId ? chat.messages.find((m) => m.id === finishedMsgId) : null;
      if (finishedMsg) {
        delete finishedMsg.thoughtText;
        finishedMsg.isStreaming = false;
        finishedMsg.isComplete = true;
      }
      const lastChatMsg = chat.messages.length > 0 ? chat.messages[chat.messages.length - 1] : null;
      if (lastChatMsg && lastChatMsg.role === 'model') {
        delete lastChatMsg.thoughtText;
        lastChatMsg.isStreaming = false;
        lastChatMsg.isComplete = true;
      }

      this.isGenerating = false;
      this.streamingMsgId = null;
      this.abortController = null;
      chat.updatedAt = Date.now();
      if (!this.isTempChat) Store.save();
      this.renderSidebarChats();

      const hasExtraPushedMsg = Boolean(lastChatMsg && finishedMsg && lastChatMsg.id !== finishedMsg.id);
      let updatedInPlace = (!hasExtraPushedMsg && finishedMsg && !finishedMsg.councilGroup)
        ? this._finalizeChatTurnInPlace(chat, finishedMsg)
        : false;

      // Double-check the finalized DOM node actually rendered .ai-actions (never allow missing action bar!)
      if (updatedInPlace && finishedMsg) {
        const finalDomRow = document.getElementById(`msg-row-ai-${finishedMsg.id}`);
        if (!finalDomRow || !finalDomRow.querySelector('.ai-actions') || finalDomRow.classList.contains('is-streaming')) {
          updatedInPlace = false;
        }
      }

      const strayTemp = document.getElementById('temp-gen-row');
      if (strayTemp) strayTemp.remove();

      if (!updatedInPlace) {
        const feedBefore = document.getElementById('chat-feed');
        const savedScrollTop = feedBefore ? feedBefore.scrollTop : 0;
        const prevAuto = this.isAutoScrollEnabled;
        const prevUp = this._userScrolledUp;
        this._userScrolledUp = true;
        this.isAutoScrollEnabled = false;
        this.render();
        this._clearTurnStages();
        const feedAfter = document.getElementById('chat-feed');
        if (feedAfter) {
          feedAfter.scrollTop = Math.min(savedScrollTop, Math.max(0, feedAfter.scrollHeight - feedAfter.clientHeight));
        }
        this.isAutoScrollEnabled = prevAuto;
        this._userScrolledUp = prevUp;
      }
      this.syncSendButton();
    }
    const out = this._lastReplyText || '';
    this._lastReplyText = '';
    return out;
  },

  stopGeneration() {
    if (this._activeStreamPacer) {
      try { this._activeStreamPacer.stop(); } catch (_) {}
      this._activeStreamPacer = null;
    }
    if (typeof LocalLLM !== 'undefined' && Store.state.api?.provider === 'local_gguf') {
      try { LocalLLM.stop(); } catch (_) {}
    }
    if (this.abortController) {
      try { this.abortController.abort(); } catch (_) {}
    } else if (this.isGenerating) {
      this.isGenerating = false;
      this.streamingMsgId = null;
      const stray = document.getElementById('temp-gen-row');
      if (stray) stray.remove();
      this.syncSendButton();
    }
  }
};


/* ============================================================================
   LIVE VOICE ENGINE (STAGE 2): Real-Time Gemini Multimodal Live WebSockets
   (16kHz PCM Mic Stream + 24kHz Audio Output + Barge-In Interrupt + Live Camera)
   ============================================================================ */
const LiveVoice = {
  isOpen: false,
  state: 'idle', // idle | connecting | live | listening | thinking | speaking
  engine: 'ws', // 'ws' (Real-Time Gemini Live WebSocket) | 'direct' (VAD Audio) | 'stt' (Browser Speech)
  autoLoop: true,

  // Real-Time WebSocket State
  ws: null,
  wsReady: false,
  wsModelIdx: 0,
  wsModels: [
    'models/gemini-3.8-live',
    'models/gemini-2.5-flash-native-audio-preview-09-2025',
    'models/gemini-2.0-flash-exp'
  ],
  micStream: null,
  inAudioCtx: null,
  scriptNode: null,
  playbackCtx: null,
  nextPlayTime: 0,
  activeSources: [],
  isAiSpeaking: false,
  _bargeFrames: 0,
  userTranscript: '',
  aiTranscript: '',

  // Live Camera Vision Feed State
  camActive: false,
  camStream: null,
  camFacing: 'environment',
  camTimer: null,
  camZoom: 1,
  camAppliedHwZoom: 1,

  // Fallback VAD / STT State
  stream: null,
  audioCtx: null,
  analyser: null,
  vadRaf: null,
  recorder: null,
  chunks: [],
  recStartAt: 0,
  sttRec: null,
  captionText: '',
  loopTimer: null,
  _cancelled: false,

  open(opts = {}) {
    if (this.isOpen) return;
    Voice.stop();
    Voice.unlock();

    if (typeof App !== 'undefined' && App._pushHistory) App._pushHistory('livevoice');
    this.isOpen = true;
    this.state = 'idle';
    this._cancelled = false;
    this.autoLoop = Store.state.settings.voice.liveAutoLoop !== false;

    const isOR = (Store.state.api.provider || 'gemini') !== 'gemini';
    const hasKeys = typeof GeminiAPI !== 'undefined' && GeminiAPI.getOrderedKeys().length > 0;
    const hasMR = typeof MediaRecorder !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
    const wsEnabled = Store.state.settings.voice.liveWebSocket !== false;

    if (!isOR && hasKeys && wsEnabled && typeof WebSocket !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      this.engine = 'ws';
    } else if (!isOR && hasKeys && hasMR) {
      this.engine = 'direct';
    } else {
      this.engine = 'stt';
    }

    this.captionText = '';
    this.userTranscript = '';
    this.aiTranscript = '';
    this._mountOverlay();

    if (opts && opts.autoStart) {
      setTimeout(() => {
        if (this.isOpen && this.state === 'idle') {
          this.onOrbTap();
        }
      }, 60);
    } else if (this.engine === 'ws') {
      this._updateUI('Tap to start', '');
    } else {
      this._updateUI('Tap to talk', '');
    }
  },

  close() {
    this.isOpen = false;
    this._cancelled = true;
    if (this.loopTimer) { clearTimeout(this.loopTimer); this.loopTimer = null; }
    this._stopCamera();
    this._closeLiveWS();
    this._stopListening(true);
    Voice.stop();
    if (ChatUI.abortController) {
      try { ChatUI.abortController.abort(); } catch (_) {}
    }
    const el = document.getElementById('live-voice-overlay');
    if (el) el.remove();
  },

  _mountOverlay() {
    const old = document.getElementById('live-voice-overlay');
    if (old) old.remove();

    const wrap = document.createElement('div');
    wrap.id = 'live-voice-overlay';
    wrap.className = 'lv-overlay';
    const hasKeysNow = typeof GeminiAPI !== 'undefined' && GeminiAPI.getOrderedKeys().length > 0;
    const keyWarnHtml = !hasKeysNow
      ? `<button type="button" class="lv-key-warn" onclick="LiveVoice.close();App.navigate('settings','account');">Add Gemini API Key →</button>`
      : '';
    wrap.innerHTML = `
      <div id="lv-cam-slot"></div>

      <div class="lv-header">
        <button type="button" id="lv-engine-btn" class="lv-pill" onclick="LiveVoice.toggleEngine()"></button>
        <button type="button" id="lv-voice-btn" class="lv-pill" onclick="LiveVoice.cycleLiveVoice()"></button>
        <button type="button" id="lv-loop-btn" class="lv-pill" onclick="LiveVoice.toggleAutoLoop()"></button>
      </div>

      <div class="lv-center">
        ${keyWarnHtml}

        <div class="lv-orb-wrap">
          <div id="lv-orb-ring" class="lv-orb-ring"></div>
          <button type="button" id="lv-orb" class="lv-orb" onclick="LiveVoice.onOrbTap()">
            <i id="lv-orb-icon" data-lucide="mic" style="width:36px;height:36px"></i>
            <span id="lv-orb-label">Tap to Talk</span>
          </button>
        </div>

        <div id="lv-status" class="lv-status">Live Voice</div>
        <div id="lv-sub" class="lv-sub"></div>
        <div id="lv-caption" class="lv-caption-box" style="display:none"></div>
      </div>

      <div class="lv-footer">
        <button type="button" id="lv-cam-btn" class="lv-pill" onclick="LiveVoice.toggleCamera()">
          <i data-lucide="camera" style="width:15px;height:15px"></i><span>Camera</span>
        </button>
        <button type="button" id="lv-flip-btn" class="lv-pill hidden" onclick="LiveVoice.flipCamera()">
          <i data-lucide="switch-camera" style="width:15px;height:15px"></i><span>Flip</span>
        </button>
        <button type="button" id="lv-zoom-btn" class="lv-pill hidden" onclick="LiveVoice.cycleCameraZoom()">
          <i data-lucide="zoom-in" style="width:15px;height:15px"></i><span id="lv-zoom-lbl">1x</span>
        </button>
        <button type="button" id="lv-barge-btn" class="lv-barge-btn hidden" onclick="LiveVoice.interruptPlayback()">
          <i data-lucide="hand" style="width:15px;height:15px"></i><span>Interrupt</span>
        </button>
        <button type="button" id="lv-lang-btn" class="lv-pill" onclick="LiveVoice.cycleLang()"></button>
        <button type="button" class="lv-end-btn" onclick="LiveVoice.close()">
          <i data-lucide="phone-off" style="width:16px;height:16px"></i><span>End</span>
        </button>
      </div>
    `;
    document.body.appendChild(wrap);
    this._syncHeaderPills();
    App.refreshIcons();
  },

  _syncHeaderPills() {
    const engBtn = document.getElementById('lv-engine-btn');
    const voiceBtn = document.getElementById('lv-voice-btn');
    const loopBtn = document.getElementById('lv-loop-btn');
    const langBtn = document.getElementById('lv-lang-btn');
    const camBtn = document.getElementById('lv-cam-btn');

    if (engBtn) {
      if (this.engine === 'ws') {
        engBtn.className = 'lv-pill on';
        engBtn.textContent = '⚡ Live WS (Real-Time)';
      } else if (this.engine === 'direct') {
        engBtn.className = 'lv-pill';
        engBtn.textContent = '✦ Direct Audio (VAD)';
      } else {
        engBtn.className = 'lv-pill';
        engBtn.textContent = '🎙 Browser Speech';
      }
    }
    if (voiceBtn) {
      if (this.engine === 'ws') {
        voiceBtn.style.display = 'inline-flex';
        voiceBtn.textContent = `🗣 ${Store.state.settings.voice.liveVoiceName || 'Aoede'}`;
      } else {
        voiceBtn.style.display = 'none';
      }
    }
    if (loopBtn) {
      loopBtn.style.display = this.engine === 'ws' ? 'none' : 'inline-flex';
      loopBtn.className = 'lv-pill' + (this.autoLoop ? ' on' : '');
      loopBtn.textContent = this.autoLoop ? '🔁 Auto-Loop: ON' : '🔁 Auto-Loop: OFF';
    }
    if (langBtn) {
      const l = Store.state.settings.voice.sttLang || 'mr-IN';
      const map = { 'mr-IN': 'मराठी', 'hi-IN': 'हिंदी', 'en-IN': 'English (IN)', 'en-US': 'English (US)' };
      langBtn.textContent = map[l] || l;
    }
    if (camBtn) {
      camBtn.className = 'lv-pill' + (this.camActive ? ' on' : '');
    }
    const flipBtn = document.getElementById('lv-flip-btn');
    if (flipBtn) {
      flipBtn.classList.toggle('hidden', !this.camActive);
    }
    const zoomBtn = document.getElementById('lv-zoom-btn');
    if (zoomBtn) {
      zoomBtn.classList.toggle('hidden', !this.camActive);
      zoomBtn.classList.toggle('on', this.camActive && (this.camZoom || 1) > 1);
      const lbl = document.getElementById('lv-zoom-lbl');
      if (lbl) lbl.textContent = `${this.camZoom || 1}x`;
    }
  },

  toggleEngine() {
    this._closeLiveWS();
    if (this.state !== 'idle') this._stopListening(true);
    Voice.stop();
    this.state = 'idle';

    const isOR = (Store.state.api.provider || 'gemini') !== 'gemini';
    const order = isOR ? ['stt'] : ['ws', 'direct', 'stt'];
    const next = order[(order.indexOf(this.engine) + 1) % order.length];
    this.engine = next;
    this._syncHeaderPills();
    const names = {
      ws: 'Live (Real-Time)',
      direct: 'Direct Audio',
      stt: 'Browser Speech'
    };
    App.toast(names[next] || next);
    this._updateUI('Tap to talk', names[next] || '');
  },

  cycleLiveVoice() {
    const voices = ['Aoede', 'Puck', 'Kore', 'Charon', 'Fenrir', 'Zephyr'];
    const cur = Store.state.settings.voice.liveVoiceName || 'Aoede';
    const next = voices[(voices.indexOf(cur) + 1) % voices.length];
    Store.state.settings.voice.liveVoiceName = next;
    Store.save();
    this._syncHeaderPills();
    App.toast(`Live Voice: ${next}`);
    if (this.ws && this.wsReady) {
      this._closeLiveWS();
      this.startLiveWS();
    }
  },

  toggleAutoLoop() {
    this.autoLoop = !this.autoLoop;
    Store.state.settings.voice.liveAutoLoop = this.autoLoop;
    Store.save();
    this._syncHeaderPills();
  },

  cycleLang() {
    const order = ['mr-IN', 'hi-IN', 'en-IN', 'en-US'];
    const cur = Store.state.settings.voice.sttLang || 'mr-IN';
    const next = order[(order.indexOf(cur) + 1) % order.length];
    Store.state.settings.voice.sttLang = next;
    Store.save();
    this._syncHeaderPills();
  },

  _updateUI(statusText, subText = '') {
    const orb = document.getElementById('lv-orb');
    const lbl = document.getElementById('lv-orb-label');
    const st = document.getElementById('lv-status');
    const sub = document.getElementById('lv-sub');
    const ring = document.getElementById('lv-orb-ring');
    const bargeBtn = document.getElementById('lv-barge-btn');

    if (orb) {
      const visualClass = (this.state === 'live' || this.state === 'listening')
        ? 'listening'
        : (this.state === 'connecting' ? 'thinking' : this.state);
      orb.className = 'lv-orb' + (visualClass !== 'idle' ? ` ${visualClass}` : '');
    }
    if (ring && this.state !== 'listening' && this.state !== 'live') {
      ring.style.setProperty('--lv-scale', '1');
    }
    if (lbl) {
      const labels = {
        idle: 'Tap',
        connecting: 'Connecting...',
        live: 'Live',
        listening: 'Listening...',
        thinking: 'Thinking...',
        speaking: 'Speaking...'
      };
      lbl.textContent = labels[this.state] || 'Tap';
    }
    if (bargeBtn) {
      if (this.isAiSpeaking || this.state === 'speaking') {
        bargeBtn.classList.remove('hidden');
      } else {
        bargeBtn.classList.add('hidden');
      }
    }
    if (st && statusText) st.textContent = statusText;
    if (sub && subText !== null) sub.textContent = subText;
  },

  _setCaption(text) {
    const box = document.getElementById('lv-caption');
    if (!box) return;
    const vCfg = Store.state.settings.voice || {};
    if (vCfg.captionsEnabled === false) {
      box.style.display = 'none';
      return;
    }
    const clean = Voice.cleanText(text || '');
    if (!clean) {
      box.style.display = 'none';
      return;
    }
    const szMap = { small: '13px', medium: '15px', large: '18px' };
    box.style.fontSize = szMap[vCfg.captionSize || 'medium'] || '15px';
    box.style.display = 'block';
    box.textContent = clean;
    box.scrollTop = box.scrollHeight;
  },

  onOrbTap() {
    Voice.unlock();
    if (this.loopTimer) { clearTimeout(this.loopTimer); this.loopTimer = null; }

    if (this.engine === 'ws') {
      if (this.state === 'idle') {
        this.wsModelIdx = 0;
        this.startLiveWS();
      } else if (this.isAiSpeaking || this.state === 'speaking') {
        // Instant Barge-In!
        this.interruptPlayback();
      } else {
        // Pause Live WS session
        this._closeLiveWS();
        this.state = 'idle';
        this._updateUI('Stopped', 'Tap to restart');
      }
      return;
    }

    if (this.state === 'idle') {
      this.startListening();
    } else if (this.state === 'listening') {
      this._stopListening(false);
    } else if (this.state === 'speaking') {
      Voice.stop();
      this.state = 'idle';
      this.startListening();
    } else if (this.state === 'thinking') {
      if (ChatUI.abortController) {
        try { ChatUI.abortController.abort(); } catch (_) {}
      }
      this.state = 'idle';
      this._updateUI('Stopped', 'Tap to talk');
    }
  },

  /* =========================================================================
     A. REAL-TIME GEMINI MULTIMODAL LIVE WEBSOCKET (BidiGenerateContent)
     ========================================================================= */
  async startLiveWS() {
    if (!this.isOpen) return;
    const keys = typeof GeminiAPI !== 'undefined' ? GeminiAPI.getOrderedKeys() : [];
    if (!keys.length) {
      this._updateUI('API Key missing', 'Add key in Settings');
      return;
    }

    this._closeLiveWS();
    this._cancelled = false;
    this.state = 'connecting';
    this.wsReady = false;
    this._updateUI('Connecting...', '');

    // Prepare Playback AudioContext (24kHz) on user gesture
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.playbackCtx = new AudioCtx({ sampleRate: 24000 });
      if (this.playbackCtx.state === 'suspended') await this.playbackCtx.resume();
      this.nextPlayTime = this.playbackCtx.currentTime;
    } catch (_) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.playbackCtx = new AudioCtx();
      this.nextPlayTime = this.playbackCtx.currentTime;
    }

    // Request Mic permission before opening WebSocket
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
    } catch (err) {
      this.state = 'idle';
      this._updateUI('Mic permission needed', 'Allow Microphone in Settings');
      return;
    }

    const apiKey = keys[0].key;
    const cfgLive = typeof GeminiAPI !== 'undefined' ? GeminiAPI.resolveLiveModel() : 'gemini-3.8-live';
    const primaryLiveId = cfgLive.startsWith('models/') ? cfgLive : `models/${cfgLive}`;
    const orderedLive = [primaryLiveId, ...this.wsModels.filter((m) => m !== primaryLiveId)];
    const modelId = orderedLive[this.wsModelIdx] || orderedLive[0];
    const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        if (!this.isOpen || this.ws !== ws) return;
        const activeChat = ChatUI.getActiveChat();
        let extraSys = 'You are Lavanya AI in a real-time hands-free voice conversation. Listen to the user (Marathi, Hindi, English, or mixed) and reply naturally, warmly, and concisely in the exact same language. Do not output raw markdown symbols or tables.';
        const gemId = activeChat?.gemId || ChatUI._pendingGemId;
        if (gemId) {
          const gem = (Store.state.gems || []).find((g) => g.id === gemId);
          if (gem) extraSys += `\n\nACTIVE GEM (${gem.name}):\n${gem.instructions}`;
        }
        const vCfg = Store.state.settings.voice || {};
        if (vCfg.guidedVision) {
          extraSys += '\n\nGUIDED VISION MODE: Whenever camera frames are visible, proactively describe key visual details, text, objects, and surroundings clearly in audio.';
        }
        if (vCfg.secondLang) {
          extraSys += `\nPREFERRED LIVE SPEECH LANGUAGE: ${vCfg.secondLang} (and main language ${vCfg.mainLang || 'mr-IN'}).`;
        }
        const sysPrompt = typeof GeminiAPI !== 'undefined' ? GeminiAPI.buildSystemPrompt(extraSys) : extraSys;
        const voiceName = vCfg.liveVoiceName || 'Aoede';

        const setupMsg = {
          setup: {
            model: modelId,
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName }
                }
              }
            },
            systemInstruction: {
              parts: [{ text: sysPrompt }]
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {}
          }
        };
        ws.send(JSON.stringify(setupMsg));
      };

      ws.onmessage = async (ev) => {
        if (!this.isOpen || this.ws !== ws) return;
        try {
          const rawStr = typeof ev.data === 'string'
            ? ev.data
            : (ev.data instanceof Blob ? await ev.data.text() : '');
          if (!rawStr) return;
          const msg = JSON.parse(rawStr);
          this._handleLiveWSMessage(msg);
        } catch (_) {}
      };

      ws.onerror = () => {
        // Handled cleanly in onclose
      };

      ws.onclose = (ev) => {
        if (!this.isOpen || this.ws !== ws) return;
        const wasReady = this.wsReady;
        this._cleanupLiveWSAudioOnly();
        this.ws = null;
        this.wsReady = false;

        if (this._cancelled) return;

        // If setup failed on preview model, automatically try next model candidate once
        if (!wasReady && this.wsModelIdx + 1 < this.wsModels.length) {
          this.wsModelIdx += 1;
          this.startLiveWS();
          return;
        }

        // If WebSocket failed completely, fall back seamlessly to Direct Audio (VAD)
        if (!wasReady) {
          App.toast('Switched to Direct Audio');
          this.engine = 'direct';
          this._syncHeaderPills();
          this.state = 'idle';
          this.startListening();
          return;
        }

        this.state = 'idle';
        this._updateUI('Disconnected', 'Tap to reconnect');
      };
    } catch (err) {
      this._closeLiveWS();
      this.engine = 'direct';
      this._syncHeaderPills();
      this.state = 'idle';
      this.startListening();
    }
  },

  _handleLiveWSMessage(msg) {
    if (msg.setupComplete) {
      this.wsReady = true;
      this.state = 'live';
      this._updateUI('Live', 'Listening...');
      this._startLiveMicStreaming();
      if (this.camActive) this._startCameraFrameLoop();
      return;
    }

    const sc = msg.serverContent;
    if (!sc) return;

    // Server confirmed user interrupted Gemini!
    if (sc.interrupted) {
      this.interruptPlayback(true);
      return;
    }

    // Live transcription of user speech
    if (sc.inputTranscription && sc.inputTranscription.text) {
      this.userTranscript += sc.inputTranscription.text;
      this._renderLiveTranscript();
    }

    // Live transcription of AI speech
    if (sc.outputTranscription && sc.outputTranscription.text) {
      this.aiTranscript += sc.outputTranscription.text;
      this._renderLiveTranscript();
    }

    // Model audio & text parts
    const parts = sc.modelTurn?.parts || [];
    for (const part of parts) {
      if (part.text && !sc.outputTranscription) {
        this.aiTranscript += part.text;
        this._renderLiveTranscript();
      }
      if (part.inlineData && part.inlineData.data && String(part.inlineData.mimeType || '').startsWith('audio/pcm')) {
        const rateMatch = String(part.inlineData.mimeType).match(/rate=(\d+)/);
        const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
        this._enqueuePcm24kAudio(part.inlineData.data, sampleRate);
      }
    }

    // Turn finished -> save conversation turn to active chat
    if (sc.turnComplete) {
      this._commitLiveTurnToChat();
    }
  },

  _renderLiveTranscript() {
    const lines = [];
    if (this.userTranscript.trim()) lines.push(`You: ${this.userTranscript.trim()}`);
    if (this.aiTranscript.trim()) lines.push(`Lavanya: ${this.aiTranscript.trim()}`);
    this._setCaption(lines.join('\n\n'));
  },

  _startLiveMicStreaming() {
    if (!this.micStream || !this.ws || !this.wsReady) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx({ sampleRate: 16000 });
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      this.inAudioCtx = ctx;

      const source = ctx.createMediaStreamSource(this.micStream);
      const processor = ctx.createScriptProcessor(2048, 1, 1);
      const muteGain = ctx.createGain();
      muteGain.gain.value = 0;

      const inRate = ctx.sampleRate || 16000;
      const targetRate = 16000;

      processor.onaudioprocess = (ev) => {
        if (!this.isOpen || !this.ws || this.ws.readyState !== WebSocket.OPEN || !this.wsReady) return;
        const input = ev.inputBuffer.getChannelData(0);

        // Compute RMS for live ring animation + local barge-in detection
        let sumSq = 0;
        for (let i = 0; i < input.length; i++) sumSq += input[i] * input[i];
        const rms = Math.sqrt(sumSq / input.length);

        const ring = document.getElementById('lv-orb-ring');
        if (ring) {
          const sc = Math.min(1.42, 1 + rms * 2.8);
          ring.style.setProperty('--lv-scale', sc.toFixed(3));
        }

        // Instant local barge-in respecting Settings -> Voice -> Interrupt Live responses
        if (Store.state.settings.voice?.bargeIn !== false && this.isAiSpeaking && rms > 0.05) {
          this._bargeFrames += 1;
          if (this._bargeFrames >= 2) {
            this._bargeFrames = 0;
            this.interruptPlayback();
          }
        } else {
          this._bargeFrames = 0;
        }

        // Resample if hardware sampleRate != 16000
        let samples = input;
        if (inRate !== targetRate) {
          const ratio = inRate / targetRate;
          const outLen = Math.floor(input.length / ratio);
          samples = new Float32Array(outLen);
          for (let i = 0; i < outLen; i++) {
            const pos = i * ratio;
            const idx = Math.floor(pos);
            const frac = pos - idx;
            const s0 = input[idx] || 0;
            const s1 = input[idx + 1] !== undefined ? input[idx + 1] : s0;
            samples[i] = s0 + (s1 - s0) * frac;
          }
        }

        // Convert Float32 [-1, 1] -> Int16 PCM -> Base64
        const pcm16 = new Int16Array(samples.length);
        for (let i = 0; i < samples.length; i++) {
          const s = Math.max(-1, Math.min(1, samples[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }
        const bytes = new Uint8Array(pcm16.buffer);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
          bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        }
        const b64 = btoa(bin);

        try {
          this.ws.send(JSON.stringify({
            realtimeInput: {
              mediaChunks: [{
                mimeType: 'audio/pcm;rate=16000',
                data: b64
              }]
            }
          }));
        } catch (_) {}
      };

      source.connect(processor);
      processor.connect(muteGain);
      muteGain.connect(ctx.destination);
      this.scriptNode = processor;
    } catch (err) {
      App.toast('Audio stream setup error: ' + err.message);
    }
  },

  _enqueuePcm24kAudio(base64Pcm, sampleRate = 24000) {
    if (!this.playbackCtx) return;
    if (this.playbackCtx.state === 'suspended') {
      this.playbackCtx.resume().catch(() => {});
    }

    const binStr = atob(base64Pcm);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);

    const sampleCount = Math.floor(bytes.byteLength / 2);
    if (sampleCount === 0) return;

    const pcm16 = new Int16Array(bytes.buffer, 0, sampleCount);
    const float32 = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i++) {
      float32[i] = pcm16[i] / 32768.0;
    }

    const audioBuf = this.playbackCtx.createBuffer(1, sampleCount, sampleRate);
    audioBuf.getChannelData(0).set(float32);

    const src = this.playbackCtx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(this.playbackCtx.destination);

    const now = this.playbackCtx.currentTime;
    if (this.nextPlayTime < now) this.nextPlayTime = now;
    src.start(this.nextPlayTime);
    this.nextPlayTime += audioBuf.duration;

    this.activeSources.push(src);
    if (!this.isAiSpeaking) {
      this.isAiSpeaking = true;
      this.state = 'speaking';
      this._updateUI('Speaking...', '');
    }

    src.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== src);
      if (this.activeSources.length === 0 && this.isOpen) {
        this.isAiSpeaking = false;
        if (this.wsReady) {
          this.state = 'live';
          this._updateUI('Live', 'Listening...');
        }
      }
    };
  },

  interruptPlayback(fromServer = false) {
    for (const src of this.activeSources) {
      try { src.stop(); } catch (_) {}
    }
    this.activeSources = [];
    if (this.playbackCtx) {
      this.nextPlayTime = this.playbackCtx.currentTime;
    }
    this.isAiSpeaking = false;
    if (this.engine === 'ws' && this.wsReady) {
      this.state = 'live';
      this._updateUI('Live', 'Listening...');
    } else {
      Voice.stop();
      this.state = 'idle';
      this.startListening();
    }
    if (!fromServer) {
      this._commitLiveTurnToChat();
    }
  },

  _commitLiveTurnToChat() {
    const uTxt = this.userTranscript.trim();
    const aTxt = this.aiTranscript.trim();
    this.userTranscript = '';
    this.aiTranscript = '';
    if (!uTxt && !aTxt) return;

    let chat = ChatUI.getActiveChat();
    if (!chat) {
      chat = {
        id: Store.uid('chat'),
        title: (uTxt || aTxt || 'Lavanya Live').slice(0, 42),
        pinned: false,
        unread: false,
        updatedAt: Date.now(),
        gemId: ChatUI._pendingGemId || null,
        mode: null,
        messages: []
      };
      if (Store.state.settings.autoSaveChats) {
        Store.state.chats.unshift(chat);
      }
      Store.state.activeChatId = chat.id;
    }
    if (uTxt) {
      chat.messages.push({ id: Store.uid('m'), role: 'user', text: `🎙 ${uTxt}`, attachments: [], ts: Date.now() });
    }
    if (aTxt) {
      chat.messages.push({ id: Store.uid('m'), role: 'model', text: aTxt, modelLabel: 'Lavanya Live ⚡', ts: Date.now() });
    }
    chat.updatedAt = Date.now();
    Store.save();
    ChatUI.renderSidebarChats();
    if (App.currentView === 'chat') ChatUI.render();
  },

  _cleanupLiveWSAudioOnly() {
    this.interruptPlayback(true);
    if (this.scriptNode) {
      try { this.scriptNode.disconnect(); } catch (_) {}
      this.scriptNode = null;
    }
    if (this.inAudioCtx) {
      try { this.inAudioCtx.close(); } catch (_) {}
      this.inAudioCtx = null;
    }
    if (this.playbackCtx) {
      try { this.playbackCtx.close(); } catch (_) {}
      this.playbackCtx = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
  },

  _closeLiveWS() {
    this._commitLiveTurnToChat();
    if (this.camTimer) { clearInterval(this.camTimer); this.camTimer = null; }
    this._cleanupLiveWSAudioOnly();
    if (this.ws) {
      const oldWs = this.ws;
      this.ws = null;
      this.wsReady = false;
      try { oldWs.close(); } catch (_) {}
    }
  },

  /* =========================================================================
     B. LIVE CAMERA VISION FEED (Works with Real-Time WS & Direct Audio)
     ========================================================================= */
  async toggleCamera() {
    if (this.camActive) {
      this._stopCamera();
    } else {
      await this._startCamera();
    }
    this._syncHeaderPills();
  },

  async _startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      App.toast('Camera not available');
      return;
    }
    try {
      this._stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.camFacing, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      if (!this.isOpen) { stream.getTracks().forEach((t) => t.stop()); return; }

      this.camStream = stream;
      this.camActive = true;

      const overlayEl = document.getElementById('live-voice-overlay');
      if (overlayEl) overlayEl.classList.add('cam-on');
      const slot = document.getElementById('lv-cam-slot');
      if (slot) {
        slot.innerHTML = `
          <div class="lv-cam-bg-wrap">
            <video id="lv-cam-video" class="lv-cam-bg-video" autoplay playsinline muted></video>
            <div class="lv-cam-scrim"></div>
          </div>
        `;
        const vid = document.getElementById('lv-cam-video');
        if (vid) vid.srcObject = stream;
      }

      if (this.engine === 'ws' && this.wsReady) {
        this._startCameraFrameLoop();
      }
      App.toast('Camera on');
    } catch (err) {
      this.camActive = false;
      App.toast('Camera permission needed');
    }
  },

  async flipCamera() {
    this.camFacing = this.camFacing === 'environment' ? 'user' : 'environment';
    this.camZoom = 1;
    this.camAppliedHwZoom = 1;
    if (this.camActive) {
      await this._startCamera();
    }
  },

  async cycleCameraZoom() {
    if (!this.camActive) return;
    const steps = [1, 2, 3];
    const idx = steps.indexOf(this.camZoom || 1);
    const nextZ = steps[(idx + 1) % steps.length];
    this.camZoom = nextZ;

    let hw = 1;
    try {
      const track = this.camStream?.getVideoTracks?.()[0];
      if (track && typeof track.getCapabilities === 'function' && typeof track.applyConstraints === 'function') {
        const caps = track.getCapabilities() || {};
        if (caps.zoom && caps.zoom.max > 1.05) {
          const target = Math.max(caps.zoom.min || 1, Math.min(caps.zoom.max, nextZ));
          await track.applyConstraints({ advanced: [{ zoom: target }] });
          hw = target;
        }
      }
    } catch (_) {
      hw = 1;
    }
    this.camAppliedHwZoom = hw;

    const digitalFactor = Math.max(1, nextZ / hw);
    const vid = document.getElementById('lv-cam-video');
    if (vid) {
      vid.style.transform = digitalFactor > 1.01 ? `scale(${digitalFactor.toFixed(3)})` : '';
    }
    this._syncHeaderPills();
    App.toast(`Live Camera Zoom: ${nextZ}x`);
  },

  _captureCameraJpegBase64() {
    const vid = document.getElementById('lv-cam-video');
    if (!vid || !vid.videoWidth || !vid.videoHeight) return null;
    const digitalFactor = Math.max(1, (this.camZoom || 1) / Math.max(1, this.camAppliedHwZoom || 1));
    const sw = vid.videoWidth / digitalFactor;
    const sh = vid.videoHeight / digitalFactor;
    const sx = (vid.videoWidth - sw) / 2;
    const sy = (vid.videoHeight - sh) / 2;

    const maxW = 512;
    const scale = Math.min(1, maxW / vid.videoWidth);
    const w = Math.round(vid.videoWidth * scale);
    const h = Math.round(vid.videoHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(vid, sx, sy, sw, sh, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    return dataUrl.split(',')[1] || null;
  },

  _startCameraFrameLoop() {
    if (this.camTimer) clearInterval(this.camTimer);
    this.camTimer = setInterval(() => {
      if (!this.isOpen || !this.camActive || !this.ws || this.ws.readyState !== WebSocket.OPEN || !this.wsReady) return;
      const b64 = this._captureCameraJpegBase64();
      if (!b64) return;
      try {
        this.ws.send(JSON.stringify({
          realtimeInput: {
            mediaChunks: [{
              mimeType: 'image/jpeg',
              data: b64
            }]
          }
        }));
      } catch (_) {}
    }, 1200);
  },

  _stopCamera() {
    if (this.camTimer) { clearInterval(this.camTimer); this.camTimer = null; }
    if (this.camStream) {
      this.camStream.getTracks().forEach((t) => t.stop());
      this.camStream = null;
    }
    this.camActive = false;
    this.camZoom = 1;
    this.camAppliedHwZoom = 1;
    const overlayEl = document.getElementById('live-voice-overlay');
    if (overlayEl) overlayEl.classList.remove('cam-on');
    const slot = document.getElementById('lv-cam-slot');
    if (slot) slot.innerHTML = '';
  },

  /* =========================================================================
     C. FALLBACK MODES: DIRECT AUDIO (VAD) & BROWSER SPEECH (STT)
     ========================================================================= */
  async startListening() {
    if (!this.isOpen) return;
    Voice.stop();
    this._cancelled = false;
    this.state = 'listening';

    if (this.engine === 'direct') {
      await this._startDirectAudioWithVAD();
    } else {
      await this._startSTTLive();
    }
  },

  async _startDirectAudioWithVAD() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      if (!this.isOpen) { stream.getTracks().forEach((t) => t.stop()); return; }

      this.stream = stream;
      this.chunks = [];
      this.recStartAt = Date.now();
      const mimeType = ChatUI._pickAudioMime();
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
      };

      rec.onstop = async () => {
        const durSec = Math.max(1, Math.round((Date.now() - this.recStartAt) / 1000));
        const blobType = rec.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(this.chunks, { type: blobType });
        this._releaseAudioHardware();

        if (!this.isOpen || this._cancelled) return;
        if (blob.size < 700) {
          this.state = 'idle';
          this._updateUI('No audio detected', 'Tap to try again');
          return;
        }
        await this._handleDirectAudioReply(blob, durSec);
      };

      this.recorder = rec;
      rec.start();
      this._updateUI('Listening...', '');

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        src.connect(analyser);
        this.audioCtx = ctx;
        this.analyser = analyser;

        const data = new Uint8Array(analyser.fftSize);
        let speechDetected = false;
        let lastSoundAt = Date.now();
        const startedAt = Date.now();

        const monitor = () => {
          if (!this.isOpen || this.state !== 'listening' || !this.analyser) return;
          analyser.getByteTimeDomainData(data);
          let sumSq = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sumSq += v * v;
          }
          const rms = Math.sqrt(sumSq / data.length);
          const ring = document.getElementById('lv-orb-ring');
          if (ring) {
            const sc = Math.min(1.38, 1 + rms * 2.6);
            ring.style.setProperty('--lv-scale', sc.toFixed(3));
          }

          const now = Date.now();
          if (rms > 0.028) {
            speechDetected = true;
            lastSoundAt = now;
          }

          if (speechDetected && (now - lastSoundAt > 1800) && (now - startedAt > 1200)) {
            this._stopListening(false);
            return;
          }
          if (!speechDetected && (now - startedAt > 9000)) {
            this._stopListening(true);
            this.state = 'idle';
            this._updateUI('No audio detected', 'Tap to try again');
            return;
          }
          if (now - startedAt > 45000) {
            this._stopListening(false);
            return;
          }
          this.vadRaf = requestAnimationFrame(monitor);
        };
        this.vadRaf = requestAnimationFrame(monitor);
      }
    } catch (err) {
      this._releaseAudioHardware();
      this.state = 'idle';
      this._updateUI('Mic permission needed', 'Allow Microphone in Settings');
    }
  },

  async _startSTTLive() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      this.state = 'idle';
      this._updateUI('Speech unavailable', '');
      return;
    }
    const ok = await ChatUI.ensureMicPermission();
    if (!ok || !this.isOpen) { this.state = 'idle'; return; }

    const rec = new SR();
    rec.lang = Store.state.settings.voice.sttLang || 'mr-IN';
    rec.interimResults = true;
    let finalTranscript = '';

    rec.onstart = () => {
      this._updateUI('Listening...', '');
    };
    rec.onresult = (ev) => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finalTranscript += t + ' ';
        else interim += t;
      }
      this._setCaption((finalTranscript + interim).trim());
    };
    rec.onerror = (ev) => {
      if (this._cancelled || !this.isOpen) return;
      this.state = 'idle';
      this._updateUI('Mic error', 'Tap to retry');
    };
    rec.onend = async () => {
      this.sttRec = null;
      if (!this.isOpen || this._cancelled) return;
      const said = finalTranscript.trim();
      if (!said) {
        this.state = 'idle';
        this._updateUI('Didn\'t catch that', 'Tap to retry');
        return;
      }
      await this._handleSTTReply(said);
    };
    this.sttRec = rec;
    try { rec.start(); } catch (_) {
      this.state = 'idle';
      this._updateUI('Mic error', 'Tap to retry');
    }
  },

  _stopListening(cancel = false) {
    this._cancelled = cancel;
    if (this.vadRaf) { cancelAnimationFrame(this.vadRaf); this.vadRaf = null; }
    if (this.recorder && this.recorder.state === 'recording') {
      try { this.recorder.stop(); } catch (_) { this._releaseAudioHardware(); }
    } else {
      this._releaseAudioHardware();
    }
    if (this.sttRec) {
      try { cancel ? this.sttRec.abort() : this.sttRec.stop(); } catch (_) {}
      this.sttRec = null;
    }
  },

  _releaseAudioHardware() {
    if (this.vadRaf) { cancelAnimationFrame(this.vadRaf); this.vadRaf = null; }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      try { this.audioCtx.close(); } catch (_) {}
      this.audioCtx = null;
    }
    this.analyser = null;
    this.recorder = null;
    this.chunks = [];
  },

  async _handleDirectAudioReply(blob, durSec) {
    this.state = 'thinking';
    this._updateUI('Thinking...', '');
    this._setCaption('');

    const camSnap = this.camActive ? this._captureCameraJpegBase64() : null;
    const reply = await ChatUI.sendAudioMessage(blob, durSec, {
      isLiveVoice: true,
      cameraBase64: camSnap,
      onStream: (txt) => {
        if (this.isOpen) this._setCaption(txt);
      },
      onError: (msg) => {
        if (this.isOpen) {
          this.state = 'idle';
          this._updateUI('Error', msg);
        }
      }
    });

    if (!this.isOpen) return;
    if (!reply) {
      this.state = 'idle';
      this._updateUI('No response', 'Check API key and retry');
      return;
    }
    this._speakAndMaybeLoop(reply);
  },

  async _handleSTTReply(text) {
    this.state = 'thinking';
    this._updateUI('Thinking...', '');

    const reply = await ChatUI.sendMessage(text, {
      isLiveVoice: true,
      onStream: (txt) => {
        if (this.isOpen) this._setCaption(txt);
      }
    });

    if (!this.isOpen) return;
    if (!reply) {
      this.state = 'idle';
      this._updateUI('No response', 'Check API key and retry');
      return;
    }
    this._speakAndMaybeLoop(reply);
  },

  _speakAndMaybeLoop(reply) {
    this.state = 'speaking';
    const lang = Voice.detectLang(reply);
    this._updateUI('Speaking...', '');
    this._setCaption(reply);

    Voice.speak(reply, 'live_voice_session', null, () => {
      if (!this.isOpen) return;
      if (this.autoLoop) {
        this.state = 'idle';
        this._updateUI('Listening...', '');
        this.loopTimer = setTimeout(() => {
          if (this.isOpen && this.autoLoop) this.startListening();
        }, 550);
      } else {
        this.state = 'idle';
        this._updateUI('Tap to talk', '');
      }
    });
  }
};
