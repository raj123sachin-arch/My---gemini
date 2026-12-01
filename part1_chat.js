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
  cameraStream: null,
  cameraFacing: 'environment',
  activeToolMode: null, // null | 'images' | 'guided' | 'canvas'

  init() {
    const photoIn = document.getElementById('input-photos');
    const camIn = document.getElementById('input-camera-fallback');
    const fileIn = document.getElementById('input-files');

    if (photoIn) photoIn.addEventListener('change', (e) => this.handleImageFiles(e.target.files, e.target));
    if (camIn) camIn.addEventListener('change', (e) => this.handleImageFiles(e.target.files, e.target));
    if (fileIn) fileIn.addEventListener('change', (e) => this.handleDocFiles(e.target.files, e.target));

    this.renderSidebarChats();
  },

  getActiveChat() {
    if (!Store.state.activeChatId) return null;
    return Store.state.chats.find((c) => c.id === Store.state.activeChatId) || null;
  },

  startNewChat(opts = {}) {
    Store.state.activeChatId = null;
    this.pendingAttachments = [];
    this.activeToolMode = opts.mode || null;
    this._pendingGemId = opts.gemId || null;
    this._pendingStylePrompt = opts.stylePrompt || null;
    this.render();
    this.renderSidebarChats();
  },

  openChat(chatId) {
    const chat = Store.state.chats.find((c) => c.id === chatId);
    if (!chat) return;
    chat.unread = false;
    Store.state.activeChatId = chatId;
    this.pendingAttachments = [];
    this.activeToolMode = chat.mode || null;
    this._pendingGemId = chat.gemId || null;
    Store.save();
    this.renderSidebarChats();
    App.navigate('chat');
  },

  toggleSidebarSearch() {
    const wrap = document.getElementById('sidebar-search-wrap');
    const inp = document.getElementById('sidebar-search-input');
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden')) inp.focus();
    else {
      inp.value = '';
      this.renderSidebarChats();
    }
  },

  cycleChatFilter() {
    const order = ['all', 'pinned', 'unread'];
    this.chatFilter = order[(order.indexOf(this.chatFilter) + 1) % order.length];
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

    list.innerHTML = chats.map((c) => `
      <div class="chat-list-item ${c.id === Store.state.activeChatId ? 'active' : ''}" onclick="ChatUI.openChat('${c.id}')">
        <span class="chat-list-title">${MD.escapeHtml(c.title || 'Untitled chat')}</span>
        ${c.unread ? '<span class="blue-dot" title="Updated"></span>' : ''}
        ${c.pinned ? '<i data-lucide="pin" class="pin-icon"></i>' : ''}
      </div>
    `).join('');
    App.refreshIcons();
  },

  render() {
    const pane = document.getElementById('view-chat');
    if (!pane) return;

    const chat = this.getActiveChat();
    const preset = MODEL_PRESETS[Store.state.api.modelPreset] || MODEL_PRESETS.auto;
    const thinkLvl = (Store.state.api.thinkingLevel || 'medium');
    const thinkCap = thinkLvl.charAt(0).toUpperCase() + thinkLvl.slice(1);
    const activeGemId = chat?.gemId || this._pendingGemId;
    const activeGem = activeGemId ? Store.state.gems.find((g) => g.id === activeGemId) : null;

    let bannerHtml = '';
    if (activeGem) {
      bannerHtml = `
        <div class="active-mode-banner">
          <span>Gem active: ${MD.escapeHtml(activeGem.name)}</span>
          <button onclick="ChatUI.clearMode()" style="font-weight:700">&times;</button>
        </div>`;
    } else if (this.activeToolMode === 'guided') {
      bannerHtml = `
        <div class="active-mode-banner">
          <span>Guided Learning mode (Step-by-step tutor)</span>
          <button onclick="ChatUI.clearMode()" style="font-weight:700">&times;</button>
        </div>`;
    } else if (this.activeToolMode === 'images') {
      bannerHtml = `
        <div class="active-mode-banner">
          <span>Image Creation mode active</span>
          <button onclick="ChatUI.clearMode()" style="font-weight:700">&times;</button>
        </div>`;
    } else if (this._pendingStylePrompt) {
      bannerHtml = `
        <div class="active-mode-banner">
          <span>Custom Style applied</span>
          <button onclick="ChatUI.clearMode()" style="font-weight:700">&times;</button>
        </div>`;
    }

    let feedHtml = '';
    if (!chat || !chat.messages || chat.messages.length === 0) {
      const firstName = (Store.state.profile.name || '').split(' ')[0];
      const greet = firstName && firstName !== 'Personal' ? `Hello, ${MD.escapeHtml(firstName)}` : 'How can I help today?';
      const hasActiveKey = Store.state.api.provider === 'openrouter'
        ? !!(Store.state.api.openRouterKey || '').trim()
        : GeminiAPI.getOrderedKeys().length > 0;
      const noKeyHint = !hasActiveKey
        ? `<div class="card" style="border-color:var(--accent);display:flex;align-items:center;justify-content:space-between;gap:10px">
             <div>
               <div style="font-weight:600;font-size:14px">Add your Gemini API Key</div>
               <div style="font-size:12.5px;color:var(--text-secondary)">Saved locally on your device only. Supports Primary + Backup key.</div>
             </div>
             <button class="btn btn-primary btn-sm" onclick="App.navigate('settings','account')">Setup</button>
           </div>`
        : '';

      feedHtml = `
        <div class="empty-state">
          <div class="greeting-title">${greet}</div>
          <div class="greeting-sub">AMOLED Personal Workspace &bull; ${preset.label} (${thinkCap})</div>
          ${noKeyHint}
          <div class="quick-chips">
            <button class="chip-btn" onclick="App.navigate('canvas')"><i data-lucide="code-2" style="width:15px;height:15px"></i>Open Canvas</button>
            <button class="chip-btn" onclick="App.navigate('research')"><i data-lucide="globe" style="width:15px;height:15px"></i>Deep Research</button>
            <button class="chip-btn" onclick="App.navigate('images')"><i data-lucide="image" style="width:15px;height:15px"></i>Create Image</button>
            <button class="chip-btn" onclick="App.navigate('students')"><i data-lucide="graduation-cap" style="width:15px;height:15px"></i>Guided Study</button>
          </div>
        </div>
      `;
    } else {
      feedHtml = chat.messages.map((m, idx) => this._renderMessage(m, idx)).join('');
      if (this.isGenerating && !this.streamingMsgId) {
        feedHtml += `
          <div class="msg-row-ai">
            <div class="ai-meta"><span class="sparkle-dot" style="width:10px;height:10px"></span><span>Thinking...</span></div>
            <div class="typing-dots"><span></span><span></span><span></span></div>
          </div>`;
      }
    }

    const attStrip = this.pendingAttachments.length > 0
      ? `<div class="pending-attachments">
          ${this.pendingAttachments.map((a) => `
            <div class="pending-chip">
              ${a.kind === 'image' ? `<img src="${a.dataUrl}" alt="">` : `<i data-lucide="file-text" style="width:16px;height:16px;flex-shrink:0"></i>`}
              <span>${MD.escapeHtml(a.name)}</span>
              <button class="pending-remove" onclick="ChatUI.removeAttachment('${a.id}')">&times;</button>
            </div>
          `).join('')}
        </div>`
      : '';

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" title="Menu" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
          <button class="model-pill" onclick="ChatUI.openModelSelector()">
            <span>${MD.escapeHtml(preset.shortLabel)}</span>
            <span class="model-sub">${thinkCap}</span>
            <i data-lucide="chevron-down"></i>
          </button>
        </div>
        <div class="top-bar-right">
          <button class="icon-btn" title="New chat" onclick="App.newChat()"><i data-lucide="square-pen"></i></button>
          <button class="icon-btn" title="Chat options" onclick="ChatUI.openChatMenu(event)"><i data-lucide="more-vertical"></i></button>
        </div>
      </header>

      <div id="chat-feed" class="chat-feed">${feedHtml}</div>

      <div class="prompt-dock">
        ${bannerHtml}
        ${attStrip}
        <div class="prompt-capsule">
          <button class="icon-btn sm" title="Add tools & files" onclick="ChatUI.openToolsSheet()"><i data-lucide="plus"></i></button>
          <textarea id="chat-input" class="prompt-textarea" rows="1" placeholder="${this.activeToolMode === 'images' ? 'Describe your image...' : 'Ask Gemini'}" oninput="ChatUI.autoGrow(this)" onkeydown="ChatUI.handleKeydown(event)"></textarea>
          <button class="icon-btn sm mic-btn ${this.isRecording ? 'recording' : ''}" id="btn-mic" title="Voice input" onclick="ChatUI.toggleVoiceInput()"><i data-lucide="mic"></i></button>
          <button class="prompt-send-btn ${this.isGenerating ? (this.abortController ? 'stopping' : 'muted') : ''}" id="btn-send" title="${this.isGenerating && this.abortController ? 'Stop' : 'Send'}" onclick="${this.isGenerating && this.abortController ? 'ChatUI.stopGeneration()' : 'ChatUI.sendMessage()'}">
            <i data-lucide="${this.isGenerating ? (this.abortController ? 'square' : 'loader-2') : 'arrow-up'}"></i>
          </button>
        </div>
      </div>
    `;

    App.refreshIcons();
    const feed = document.getElementById('chat-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  },

  _renderMessage(m, idx) {
    if (m.role === 'user') {
      const atts = (m.attachments || []).length > 0
        ? `<div class="msg-attachments">
            ${m.attachments.map((a) => a.kind === 'image' && a.previewUrl
              ? `<img class="att-thumb" src="${a.previewUrl}" alt="${MD.escapeHtml(a.name)}">`
              : `<span class="att-file-badge"><i data-lucide="file-text" style="width:14px;height:14px"></i>${MD.escapeHtml(a.name)}</span>`
            ).join('')}
          </div>`
        : '';
      return `
        <div class="msg-row-user">
          ${atts}
          ${m.text ? `<div class="user-bubble">${MD.escapeHtml(m.text)}</div>` : ''}
        </div>
      `;
    }

    const msgId = m.id || `msg_${idx}`;
    const isStreamingThis = this.isGenerating && this.streamingMsgId === msgId;
    const imgHtml = m.imageDataUrl
      ? `<img class="ai-generated-img" src="${m.imageDataUrl}" alt="Generated image" onclick="StudioUI.openLightbox('${m.mediaId || ''}', this.src)">`
      : '';

    const bodyContent = isStreamingThis
      ? (m.text ? `${MD.render(m.text)}<span class="stream-cursor"></span>` : `<div class="typing-dots"><span></span><span></span><span></span></div>`)
      : `${MD.render(m.text || '')}${imgHtml}`;

    const actionsHtml = isStreamingThis
      ? ''
      : `<div class="ai-actions">
          <button class="ai-action-btn tts-btn" onclick="Voice.speak(decodeURIComponent('${encodeURIComponent(m.text || '')}'), '${msgId}', this)">
            <i data-lucide="volume-2"></i><span>Read</span>
          </button>
          <button class="ai-action-btn" onclick="ChatUI.copyMsg('${encodeURIComponent(m.text || '')}')">
            <i data-lucide="copy"></i><span>Copy</span>
          </button>
          <button class="ai-action-btn" onclick="StudioUI.openTextInCanvas(decodeURIComponent('${encodeURIComponent(m.text || '')}'))">
            <i data-lucide="layout-panel-left"></i><span>Canvas</span>
          </button>
        </div>`;

    return `
      <div class="msg-row-ai">
        <div class="ai-meta">
          <span class="sparkle-dot" style="width:10px;height:10px"></span>
          <span>${MD.escapeHtml(m.modelLabel || 'Gemini')}${isStreamingThis ? ' • live' : ''}</span>
        </div>
        <div class="ai-body" id="stream-body-${msgId}">${bodyContent}</div>
        ${actionsHtml}
      </div>
    `;
  },

  copyMsg(encoded) {
    navigator.clipboard.writeText(decodeURIComponent(encoded)).then(() => App.toast('Copied to clipboard'));
  },

  clearMode() {
    this.activeToolMode = null;
    this._pendingGemId = null;
    this._pendingStylePrompt = null;
    const chat = this.getActiveChat();
    if (chat) {
      chat.mode = null;
      chat.gemId = null;
      Store.save();
    }
    this.render();
  },

  autoGrow(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 132) + 'px';
  },

  handleKeydown(e) {
    if (e.key === 'Enter' && !e.shiftKey && window.innerWidth >= 768) {
      e.preventDefault();
      this.sendMessage();
    }
  },

  /* ---------- Model Selector Sheet ---------- */
  openModelSelector() {
    const curPreset = Store.state.api.modelPreset || 'auto';
    const curThink = Store.state.api.thinkingLevel || 'medium';

    const presetRows = Object.values(MODEL_PRESETS).map((p) => `
      <button class="sheet-row" onclick="ChatUI.selectModelPreset('${p.id}')">
        <div class="sheet-row-left">
          <i data-lucide="${p.id === curPreset ? 'check-circle-2' : 'circle'}" style="color:${p.id === curPreset ? 'var(--accent)' : 'var(--text-muted)'}"></i>
          <div>
            <div class="sheet-row-title">${p.label}</div>
            <div class="sheet-row-sub">${p.desc}</div>
          </div>
        </div>
      </button>
    `).join('');

    const levels = ['low', 'medium', 'high'].map((lvl) => `
      <button class="btn ${curThink === lvl ? 'btn-primary' : 'btn-secondary'} btn-sm" style="flex:1" onclick="ChatUI.selectThinkingLevel('${lvl}')">
        ${lvl.charAt(0).toUpperCase() + lvl.slice(1)}
      </button>
    `).join('');

    App.openSheet(`
      <div style="font-size:16px;font-weight:600;margin-bottom:8px">Choose model</div>
      <div class="sheet-list">${presetRows}</div>
      <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border-subtle)">
        <div style="font-size:13px;color:var(--text-secondary);margin-bottom:8px">Thinking level</div>
        <div style="display:flex;gap:8px">${levels}</div>
      </div>
    `);
  },

  selectModelPreset(id) {
    Store.state.api.modelPreset = id;
    Store.save();
    App.closeAllSheets();
    this.render();
  },

  selectThinkingLevel(lvl) {
    Store.state.api.thinkingLevel = lvl;
    Store.save();
    this.openModelSelector();
    this.render();
  },

  /* ---------- Exact 7-Item Three-Dots Chat Options Menu ---------- */
  openChatMenu(e) {
    e.stopPropagation();
    App.closeAllSheets();
    const chat = this.getActiveChat();
    const menu = document.createElement('div');
    menu.className = 'dropdown-menu';
    menu.innerHTML = `
      <button class="dropdown-item" onclick="ChatUI.actionShare()"><i data-lucide="share-2"></i><span>Share conversation</span></button>
      <button class="dropdown-item" onclick="ChatUI.actionPin()"><i data-lucide="pin"></i><span>${chat?.pinned ? 'Unpin' : 'Pin'}</span></button>
      <button class="dropdown-item" onclick="ChatUI.actionAddToNotebook()"><i data-lucide="book-open"></i><span>Add to notebook</span></button>
      <button class="dropdown-item" onclick="ChatUI.actionRename()"><i data-lucide="pencil"></i><span>Rename</span></button>
      <button class="dropdown-item" onclick="ChatUI.actionHelp()"><i data-lucide="help-circle"></i><span>Help</span></button>
      <button class="dropdown-item" onclick="ChatUI.actionFeedback()"><i data-lucide="message-square-warning"></i><span>Feedback</span></button>
      <button class="dropdown-item danger" onclick="ChatUI.actionDelete()"><i data-lucide="trash-2"></i><span>Delete</span></button>
    `;
    document.body.appendChild(menu);
    document.getElementById('sheet-backdrop').classList.remove('hidden');
    App.refreshIcons();
  },

  actionShare() {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    if (!chat || !chat.messages.length) return App.toast('Nothing to share in this chat.');
    const transcript = `# ${chat.title}\n\n` + chat.messages.map((m) => `**${m.role === 'user' ? 'You' : 'Gemini'}:**\n${m.text}`).join('\n\n---\n\n');
    if (navigator.share) {
      navigator.share({ title: chat.title, text: transcript }).catch(() => {});
    } else {
      navigator.clipboard.writeText(transcript).then(() => App.toast('Conversation copied to share!'));
    }
  },

  actionPin() {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    if (!chat) return App.toast('Start a chat first to pin it.');
    chat.pinned = !chat.pinned;
    Store.save();
    this.renderSidebarChats();
    App.toast(chat.pinned ? 'Chat pinned' : 'Chat unpinned');
  },

  actionAddToNotebook() {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    if (!chat || !chat.messages.length) return App.toast('Send at least one message first.');
    if (Store.state.notebooks.length === 0) {
      App.toast('Create a notebook first.');
      KnowledgeUI.openNewNotebookModal();
      return;
    }
    const items = Store.state.notebooks.map((nb) => `
      <button class="sheet-row" onclick="ChatUI.confirmAddToNotebook('${nb.id}')">
        <div class="sheet-row-left">
          <i data-lucide="book-open"></i>
          <div class="sheet-row-title">${MD.escapeHtml(nb.title)}</div>
        </div>
      </button>
    `).join('');
    App.openModal('Add chat to notebook', `<div class="sheet-list">${items}</div>`);
  },

  async confirmAddToNotebook(nbId) {
    const chat = this.getActiveChat();
    const nb = Store.state.notebooks.find((n) => n.id === nbId);
    if (!chat || !nb) return;
    const content = chat.messages.map((m) => `${m.role === 'user' ? 'User' : 'Gemini'}: ${m.text}`).join('\n\n');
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

  actionRename() {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    if (!chat) return App.toast('No active chat to rename.');
    App.openModal('Rename chat', `
      <div class="field">
        <label>Chat title</label>
        <input id="rename-chat-input" class="input" value="${MD.escapeHtml(chat.title)}" />
      </div>
      <button class="btn btn-primary btn-block" onclick="ChatUI.confirmRename()">Save title</button>
    `);
  },

  confirmRename() {
    const chat = this.getActiveChat();
    const val = document.getElementById('rename-chat-input')?.value.trim();
    if (chat && val) {
      chat.title = val;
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

  actionDelete() {
    App.closeAllSheets();
    const chat = this.getActiveChat();
    if (!chat) return App.toast('Nothing to delete.');
    Store.state.chats = Store.state.chats.filter((c) => c.id !== chat.id);
    Store.state.activeChatId = null;
    Store.save();
    this.renderSidebarChats();
    this.render();
    App.toast('Chat deleted');
  },

  /* ---------- + Tools Bottom Sheet ---------- */
  openToolsSheet() {
    const memOn = Store.state.settings.memoryEnabled;
    App.openSheet(`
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

      <div class="sheet-list">
        <button class="sheet-row" onclick="ChatUI.activateTool('images')">
          <div class="sheet-row-left">
            <i data-lucide="palette" style="color:#fbbc04"></i>
            <div>
              <div class="sheet-row-title">Create images</div>
              <div class="sheet-row-sub">Generate artwork directly in chat or Images studio</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="App.closeAllSheets();App.navigate('canvas')">
          <div class="sheet-row-left">
            <i data-lucide="layout-panel-left" style="color:#4c8df6"></i>
            <div>
              <div class="sheet-row-title">Canvas</div>
              <div class="sheet-row-sub">Split-screen code &amp; document workspace with Live Preview</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="App.closeAllSheets();App.navigate('research')">
          <div class="sheet-row-left">
            <i data-lucide="globe" style="color:#81c995"></i>
            <div>
              <div class="sheet-row-title">Deep Research</div>
              <div class="sheet-row-sub">Editable 5-step plan &amp; detailed multi-section report</div>
            </div>
          </div>
        </button>
        <button class="sheet-row" onclick="ChatUI.activateTool('guided')">
          <div class="sheet-row-left">
            <i data-lucide="graduation-cap" style="color:#c58af9"></i>
            <div>
              <div class="sheet-row-title">Guided Learning</div>
              <div class="sheet-row-sub">Step-by-step tutor with checks and quizzes</div>
            </div>
          </div>
        </button>
      </div>

      <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-subtle);display:flex;align-items:center;justify-content:space-between;gap:12px">
        <div>
          <div style="font-size:14.5px;font-weight:500">Personal Intelligence</div>
          <div style="font-size:12px;color:var(--text-secondary)">Use your saved instructions &amp; memory summary</div>
        </div>
        <button class="switch ${memOn ? 'on' : ''}" onclick="ChatUI.toggleMemoryFromSheet(this)"></button>
      </div>
    `);
  },

  activateTool(mode) {
    App.closeAllSheets();
    this.activeToolMode = mode;
    this.render();
    document.getElementById('chat-input')?.focus();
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

  async openLiveCamera() {
    App.closeAllSheets();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      document.getElementById('input-camera-fallback')?.click();
      return;
    }

    App.openModal('Live Camera', `
      <div class="camera-box">
        <video id="live-cam-video" autoplay playsinline muted></video>
      </div>
      <div class="camera-controls">
        <button class="btn btn-secondary btn-sm" onclick="ChatUI.flipCamera()">Flip</button>
        <button class="shutter-btn" title="Capture photo" onclick="ChatUI.captureCameraPhoto()"></button>
        <button class="btn btn-secondary btn-sm" onclick="ChatUI.useNativeCameraFallback()">Device Cam</button>
      </div>
    `);

    await this._startCameraStream();
  },

  async _startCameraStream() {
    this.stopCameraStream();
    try {
      this.cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.cameraFacing },
        audio: false
      });
      const vid = document.getElementById('live-cam-video');
      if (vid) vid.srcObject = this.cameraStream;
    } catch (err) {
      App.closeModal();
      App.toast('Opening native camera...');
      document.getElementById('input-camera-fallback')?.click();
    }
  },

  stopCameraStream() {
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
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    canvas.getContext('2d').drawImage(vid, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const base64 = dataUrl.split(',')[1];

    this.pendingAttachments.push({
      id: Store.uid('att'),
      name: `Camera_${new Date().toLocaleTimeString().replace(/[: ]/g, '-')}.jpg`,
      kind: 'image',
      mimeType: 'image/jpeg',
      dataUrl,
      base64
    });
    App.closeModal();
    this.render();
    App.toast('Photo captured');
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
        this.render();
      };
      reader.readAsDataURL(file);
    });
    if (inputEl) inputEl.value = '';
  },

  handleDocFiles(files, inputEl) {
    if (!files || !files.length) return;
    Array.from(files).forEach((file) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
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
      } else {
        reader.onload = () => {
          this.pendingAttachments.push({
            id: Store.uid('att'),
            name: file.name,
            kind: 'text',
            mimeType: 'text/plain',
            textContent: String(reader.result || '').slice(0, 80000)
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

  /* ---------- Voice Input (Speech-to-Text) ---------- */
  toggleVoiceInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return App.toast('Voice input not supported in this browser.');

    if (this.isRecording && this.recognition) {
      this.recognition.stop();
      return;
    }

    const rec = new SR();
    rec.lang = Store.state.settings.voice.sttLang || 'mr-IN';
    rec.interimResults = false;
    rec.onstart = () => {
      this.isRecording = true;
      document.getElementById('btn-mic')?.classList.add('recording');
      App.toast('Listening...');
    };
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      const inp = document.getElementById('chat-input');
      if (inp && text) {
        inp.value = (inp.value ? inp.value + ' ' : '') + text;
        this.autoGrow(inp);
      }
    };
    rec.onerror = () => App.toast('Mic error — check browser microphone permission.');
    rec.onend = () => {
      this.isRecording = false;
      document.getElementById('btn-mic')?.classList.remove('recording');
    };
    this.recognition = rec;
    rec.start();
  },

  /* ---------- Send Message ---------- */
  async sendMessage(forcedPrompt = null) {
    if (this.isGenerating) return;
    const inp = document.getElementById('chat-input');
    const text = (forcedPrompt !== null ? forcedPrompt : (inp?.value || '')).trim();
    if (!text && this.pendingAttachments.length === 0) return;

    let chat = this.getActiveChat();
    if (!chat) {
      chat = {
        id: Store.uid('chat'),
        title: (text || this.pendingAttachments[0]?.name || 'New chat').slice(0, 42),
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

    // Store thumbnails/images safely in IndexedDB if attached
    const attCopies = [...this.pendingAttachments];
    const msgAttMeta = [];
    for (const a of attCopies) {
      if (a.kind === 'image') {
        const mediaId = Store.uid('img');
        await MediaDB.put('media', { id: mediaId, name: a.name, dataUrl: a.dataUrl, createdAt: Date.now(), source: 'upload' });
        msgAttMeta.push({ name: a.name, kind: 'image', mediaId, previewUrl: a.dataUrl });
      } else {
        msgAttMeta.push({ name: a.name, kind: a.kind });
      }
    }

    chat.messages.push({
      id: Store.uid('m'),
      role: 'user',
      text,
      attachments: msgAttMeta,
      ts: Date.now()
    });
    chat.updatedAt = Date.now();
    this.pendingAttachments = [];
    this.isGenerating = true;
    Store.save();
    this.renderSidebarChats();
    this.render();

    try {
      // Branch 1: Direct Image Generation Mode
      if (this.activeToolMode === 'images') {
        const imgRes = await GeminiAPI.generateImage(text);
        const mediaId = Store.uid('img');
        await MediaDB.put('media', {
          id: mediaId,
          name: text.slice(0, 40),
          dataUrl: imgRes.dataUrl,
          createdAt: Date.now(),
          source: 'generated'
        });
        chat.messages.push({
          id: Store.uid('m'),
          role: 'model',
          text: imgRes.caption || `Generated image for: **${text}**`,
          imageDataUrl: imgRes.dataUrl,
          mediaId,
          modelLabel: 'Gemini Image',
          ts: Date.now()
        });
      } else {
        // Branch 2: Standard / Gem / Guided Learning Multimodal Chat
        const history = chat.messages.slice(-14, -1).map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text || '(attachment)' }]
        }));

        const userParts = [];
        for (const a of attCopies) {
          if (a.kind === 'image' || a.kind === 'pdf') {
            userParts.push({ inlineData: { mimeType: a.mimeType, data: a.base64 } });
          } else if (a.kind === 'text') {
            userParts.push({ text: `[Attached Document: ${a.name}]\n${a.textContent}` });
          }
        }
        if (text) userParts.push({ text });
        history.push({ role: 'user', parts: userParts });

        let extraSystem = '';
        if (chat.gemId) {
          const gem = Store.state.gems.find((g) => g.id === chat.gemId);
          if (gem) extraSystem += `ACTIVE GEM (${gem.name}):\n${gem.instructions}\n\n`;
        }
        if (this.activeToolMode === 'guided') {
          extraSystem += `GUIDED LEARNING MODE: Teach step-by-step. Explain one clear idea at a time with simple everyday examples, avoid dumping long walls of text, and end with one short check-in question.\n\n`;
        }
        if (this._pendingStylePrompt) {
          extraSystem += `RESPONSE STYLE:\n${this._pendingStylePrompt}\n\n`;
        }

        const preset = MODEL_PRESETS[Store.state.api.modelPreset] || MODEL_PRESETS.auto;
        const isOR = Store.state.api.provider === 'openrouter';
        const activeLabel = isOR
          ? `OR: ${(Store.state.api.openRouterModel || 'openrouter/free').split('/').pop().replace(':free', '')}`
          : preset.shortLabel;

        const aiMsg = {
          id: Store.uid('m'),
          role: 'model',
          text: '',
          modelLabel: activeLabel,
          ts: Date.now()
        };
        chat.messages.push(aiMsg);
        this.streamingMsgId = aiMsg.id;
        this.abortController = new AbortController();
        this.render();

        let lastPaint = 0;
        let pendingTimer = null;
        const paintStream = () => {
          pendingTimer = null;
          lastPaint = Date.now();
          const bodyEl = document.getElementById(`stream-body-${aiMsg.id}`);
          if (!bodyEl) return;
          const feed = document.getElementById('chat-feed');
          const nearBottom = !feed || (feed.scrollHeight - feed.scrollTop - feed.clientHeight < 140);
          bodyEl.innerHTML = `${MD.render(aiMsg.text)}<span class="stream-cursor"></span>`;
          if (feed && nearBottom) feed.scrollTop = feed.scrollHeight;
        };

        const onChunk = (partialText) => {
          aiMsg.text = partialText;
          const now = Date.now();
          if (now - lastPaint >= 45) {
            if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
            paintStream();
          } else if (!pendingTimer) {
            pendingTimer = setTimeout(paintStream, 45 - (now - lastPaint));
          }
        };

        const useStream = typeof GeminiAPI.streamGenerateContent === 'function';
        const reply = useStream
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

        if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
        aiMsg.text = reply;
        App.notify('Gemini Response Ready', reply.slice(0, 90), 'responses');
      }
    } catch (err) {
      const activeStreamMsg = this.streamingMsgId
        ? chat.messages.find((m) => m.id === this.streamingMsgId)
        : null;

      if (err?.name === 'AbortError') {
        if (activeStreamMsg && !activeStreamMsg.text.trim()) {
          activeStreamMsg.text = '*(थांबवले / Stopped)*';
        }
      } else {
        const msg = err.message === 'NO_API_KEY'
          ? 'API Key not configured yet. Tap **Settings → Manage account** to add your Gemini API key.'
          : `**API Error:** ${err.message}`;
        if (activeStreamMsg && !activeStreamMsg.text.trim()) {
          activeStreamMsg.text = msg;
          activeStreamMsg.modelLabel = 'System';
        } else {
          chat.messages.push({
            id: Store.uid('m'),
            role: 'model',
            text: msg,
            modelLabel: 'System',
            ts: Date.now()
          });
        }
      }
    } finally {
      this.isGenerating = false;
      this.streamingMsgId = null;
      this.abortController = null;
      chat.updatedAt = Date.now();
      Store.save();
      this.renderSidebarChats();
      this.render();
    }
  },

  stopGeneration() {
    if (this.abortController) {
      try { this.abortController.abort(); } catch (_) {}
      App.toast('उत्तर थांबवले (Stopped)');
    }
  }
};
