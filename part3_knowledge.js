/* ============================================================================
   PART 3: Knowledge Modules — Notebooks (NotebookLM 3-Tab Workspace),
   Customise / Gems (Skills Manager) & Students (Guided Learning Hub)
   ============================================================================ */

const KnowledgeUI = {
  nbTab: 'sources', // sources | chat | studio
  nbGenerating: false,
  gemTab: 'all', // all | yours | google

  init() {
    this.renderSidebarNotebooks();
  },

  /* ---------- SIDEBAR NOTEBOOKS LIST ---------- */
  renderSidebarNotebooks() {
    const list = document.getElementById('sidebar-notebooks-list');
    if (!list) return;
    const nbs = [...Store.state.notebooks].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (nbs.length === 0) {
      list.innerHTML = `<div style="padding:6px 12px;font-size:12.5px;color:var(--text-muted)">No notebooks yet</div>`;
      return;
    }
    list.innerHTML = nbs.map((nb) => `
      <button class="nav-item ${App.currentView === 'notebooks' && Store.state.activeNotebookId === nb.id ? 'active' : ''}" onclick="KnowledgeUI.openNotebook('${nb.id}')">
        <i data-lucide="book-open"></i><span>${MD.escapeHtml(nb.title)}</span>
      </button>
    `).join('');
    App.refreshIcons();
  },

  openNewNotebookModal() {
    App.closeSidebar();
    App.openModal('What are you working on?', `
      <div class="field">
        <label>Notebook name</label>
        <input id="new-nb-title" class="input" placeholder="e.g. Spoken English, Hydroponics Notes, Exam Prep..." onkeydown="if(event.key==='Enter')KnowledgeUI.createNotebook()" />
      </div>
      <div class="field">
        <label>Optional initial source text</label>
        <textarea id="new-nb-text" class="textarea" placeholder="Paste notes or leave blank to upload PDFs/files inside..."></textarea>
      </div>
      <button class="btn btn-primary btn-block" onclick="KnowledgeUI.createNotebook()">Create Notebook</button>
    `);
  },

  async createNotebook() {
    const title = document.getElementById('new-nb-title')?.value.trim();
    const initText = document.getElementById('new-nb-text')?.value.trim();
    if (!title) return App.toast('Enter a notebook name');

    const nb = {
      id: Store.uid('nb'),
      title,
      updatedAt: Date.now(),
      sources: [],
      messages: [],
      studio: {}
    };

    if (initText) {
      const blobId = Store.uid('blob');
      await MediaDB.put('blobs', { id: blobId, text: initText, mimeType: 'text/plain' });
      nb.sources.push({
        id: Store.uid('src'),
        name: 'Initial Notes',
        type: 'text',
        preview: initText.slice(0, 120),
        blobId,
        selected: true
      });
    }

    Store.state.notebooks.unshift(nb);
    Store.state.activeNotebookId = nb.id;
    Store.save();
    App.closeModal();
    this.renderSidebarNotebooks();
    this.nbTab = 'sources';
    App.navigate('notebooks', nb.id);
  },

  openNotebook(id) {
    Store.state.activeNotebookId = id;
    Store.save();
    this.nbTab = 'sources';
    this.renderSidebarNotebooks();
    App.navigate('notebooks', id);
  },

  openNotebookPicker() {
    if (Store.state.notebooks.length === 0) {
      this.openNewNotebookModal();
      return;
    }
    const rows = Store.state.notebooks.map((nb) => `
      <button class="sheet-row" onclick="App.closeModal();KnowledgeUI.openNotebook('${nb.id}')">
        <div class="sheet-row-left">
          <i data-lucide="book-open"></i>
          <div>
            <div class="sheet-row-title">${MD.escapeHtml(nb.title)}</div>
            <div class="sheet-row-sub">${nb.sources.length} source(s)</div>
          </div>
        </div>
      </button>
    `).join('');
    App.openModal('Open a Notebook', `
      <div class="sheet-list">${rows}</div>
      <button class="btn btn-primary btn-block" style="margin-top:12px" onclick="App.closeModal();KnowledgeUI.openNewNotebookModal()">+ New Notebook</button>
    `);
  },

  /* ---------- NOTEBOOKLM 3-TAB WORKSPACE ---------- */
  renderNotebook(nbId = null) {
    if (nbId) Store.state.activeNotebookId = nbId;
    const pane = document.getElementById('view-notebooks');
    if (!pane) return;

    const nb = Store.state.notebooks.find((n) => n.id === Store.state.activeNotebookId);
    if (!nb) {
      pane.innerHTML = `
        <header class="top-bar">
          <div class="top-bar-left">
            <button class="icon-btn" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
            <span class="top-bar-title">Notebooks</span>
          </div>
        </header>
        <div class="page-scroll" style="text-align:center;padding-top:48px">
          <p style="color:var(--text-secondary)">Create a notebook to chat strictly from your PDFs and notes.</p>
          <button class="btn btn-primary" onclick="KnowledgeUI.openNewNotebookModal()">+ New Notebook</button>
        </div>`;
      App.refreshIcons();
      return;
    }

    let bodyHtml = '';
    if (this.nbTab === 'sources') bodyHtml = this._renderNbSources(nb);
    else if (this.nbTab === 'chat') bodyHtml = this._renderNbChat(nb);
    else bodyHtml = this._renderNbStudio(nb);

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
          <span class="top-bar-title">${MD.escapeHtml(nb.title)}</span>
        </div>
        <div class="top-bar-right">
          <button class="icon-btn" title="Delete notebook" onclick="KnowledgeUI.deleteNotebook('${nb.id}')">
            <i data-lucide="trash-2" style="color:var(--danger)"></i>
          </button>
        </div>
      </header>

      <div class="tab-bar">
        <button class="tab-btn ${this.nbTab === 'sources' ? 'active' : ''}" onclick="KnowledgeUI.setNbTab('sources')">Sources (${nb.sources.length})</button>
        <button class="tab-btn ${this.nbTab === 'chat' ? 'active' : ''}" onclick="KnowledgeUI.setNbTab('chat')">Chat</button>
        <button class="tab-btn ${this.nbTab === 'studio' ? 'active' : ''}" onclick="KnowledgeUI.setNbTab('studio')">Studio</button>
      </div>

      ${bodyHtml}
    `;
    App.refreshIcons();

    if (this.nbTab === 'chat') {
      const f = document.getElementById('nb-chat-feed');
      if (f) f.scrollTop = f.scrollHeight;
    }
  },

  setNbTab(tab) {
    this.nbTab = tab;
    this.renderNotebook();
  },

  deleteNotebook(id) {
    if (!confirm('Delete this notebook and its sources?')) return;
    Store.state.notebooks = Store.state.notebooks.filter((n) => n.id !== id);
    Store.state.activeNotebookId = Store.state.notebooks[0]?.id || null;
    Store.save();
    this.renderSidebarNotebooks();
    App.navigate('chat');
    App.toast('Notebook deleted');
  },

  _renderNbSources(nb) {
    const srcList = nb.sources.length === 0
      ? `<div class="card" style="text-align:center;color:var(--text-secondary);padding:28px 16px">
           No sources yet. Upload PDF/TXT/CSV files or paste notes below.
         </div>`
      : nb.sources.map((s) => `
          <div class="card" style="display:flex;align-items:flex-start;gap:10px">
            <input type="checkbox" ${s.selected ? 'checked' : ''} onchange="KnowledgeUI.toggleNbSource('${s.id}')" style="margin-top:4px;accent-color:var(--accent);width:17px;height:17px" />
            <div style="flex:1;min-width:0">
              <div style="font-size:14.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${MD.escapeHtml(s.name)}</div>
              <div style="font-size:12px;color:var(--text-secondary);margin-top:2px">${s.type.toUpperCase()} &bull; ${MD.escapeHtml(s.preview || 'Document stored in IndexedDB')}</div>
            </div>
            <button class="icon-btn sm" onclick="KnowledgeUI.removeNbSource('${s.id}')"><i data-lucide="trash-2" style="color:var(--danger)"></i></button>
          </div>
        `).join('');

    return `
      <div class="page-scroll">
        <div style="display:flex;gap:8px;margin-bottom:14px">
          <button class="btn btn-primary btn-sm" style="flex:1" onclick="KnowledgeUI.triggerNbFileUpload()">
            <i data-lucide="upload" style="width:15px;height:15px"></i> Upload PDF / Text
          </button>
          <button class="btn btn-secondary btn-sm" style="flex:1" onclick="KnowledgeUI.openPasteSourceModal()">
            <i data-lucide="file-plus" style="width:15px;height:15px"></i> Paste Notes
          </button>
        </div>
        <input type="file" id="nb-source-file-input" class="hidden" accept=".pdf,.txt,.md,.csv,.json,application/pdf,text/plain" multiple onchange="KnowledgeUI.handleNbFiles(this.files, this)" />
        ${srcList}
      </div>
    `;
  },

  triggerNbFileUpload() {
    document.getElementById('nb-source-file-input')?.click();
  },

  handleNbFiles(files, inputEl) {
    const nb = Store.state.notebooks.find((n) => n.id === Store.state.activeNotebookId);
    if (!nb || !files?.length) return;

    Array.from(files).forEach((file) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const reader = new FileReader();
      if (isPdf) {
        reader.onload = async () => {
          const base64 = reader.result.split(',')[1];
          const blobId = Store.uid('blob');
          await MediaDB.put('blobs', { id: blobId, base64, mimeType: 'application/pdf' });
          nb.sources.push({
            id: Store.uid('src'),
            name: file.name,
            type: 'pdf',
            preview: `${(file.size / 1024).toFixed(1)} KB PDF document`,
            blobId,
            selected: true
          });
          nb.updatedAt = Date.now();
          Store.save();
          this.renderNotebook();
          App.toast(`Added PDF: ${file.name}`);
        };
        reader.readAsDataURL(file);
      } else {
        reader.onload = async () => {
          const text = String(reader.result || '').slice(0, 100000);
          const blobId = Store.uid('blob');
          await MediaDB.put('blobs', { id: blobId, text, mimeType: 'text/plain' });
          nb.sources.push({
            id: Store.uid('src'),
            name: file.name,
            type: 'text',
            preview: text.slice(0, 110),
            blobId,
            selected: true
          });
          nb.updatedAt = Date.now();
          Store.save();
          this.renderNotebook();
          App.toast(`Added source: ${file.name}`);
        };
        reader.readAsText(file);
      }
    });
    if (inputEl) inputEl.value = '';
  },

  openPasteSourceModal() {
    App.openModal('Paste Source Text', `
      <div class="field">
        <label>Source title</label>
        <input id="nb-paste-title" class="input" placeholder="e.g. Chapter 1 Notes" />
      </div>
      <div class="field">
        <label>Content</label>
        <textarea id="nb-paste-body" class="textarea" style="min-height:160px" placeholder="Paste article, study notes, or reference text..."></textarea>
      </div>
      <button class="btn btn-primary btn-block" onclick="KnowledgeUI.savePastedSource()">Add Source</button>
    `);
  },

  async savePastedSource() {
    const nb = Store.state.notebooks.find((n) => n.id === Store.state.activeNotebookId);
    const title = document.getElementById('nb-paste-title')?.value.trim() || 'Pasted Note';
    const text = document.getElementById('nb-paste-body')?.value.trim();
    if (!nb || !text) return App.toast('Paste some content first.');

    const blobId = Store.uid('blob');
    await MediaDB.put('blobs', { id: blobId, text, mimeType: 'text/plain' });
    nb.sources.push({
      id: Store.uid('src'),
      name: title,
      type: 'text',
      preview: text.slice(0, 110),
      blobId,
      selected: true
    });
    nb.updatedAt = Date.now();
    Store.save();
    App.closeModal();
    this.renderNotebook();
    App.toast('Source added');
  },

  toggleNbSource(srcId) {
    const nb = Store.state.notebooks.find((n) => n.id === Store.state.activeNotebookId);
    const s = nb?.sources.find((x) => x.id === srcId);
    if (s) {
      s.selected = !s.selected;
      Store.save();
    }
  },

  async removeNbSource(srcId) {
    const nb = Store.state.notebooks.find((n) => n.id === Store.state.activeNotebookId);
    if (!nb) return;
    const s = nb.sources.find((x) => x.id === srcId);
    if (s?.blobId) await MediaDB.del('blobs', s.blobId);
    nb.sources = nb.sources.filter((x) => x.id !== srcId);
    Store.save();
    this.renderNotebook();
  },

  _renderNbChat(nb) {
    const selectedCount = nb.sources.filter((s) => s.selected).length;
    const feed = nb.messages.length === 0
      ? `<div class="empty-state" style="text-align:center">
           <div style="font-size:18px;font-weight:600">Source-Grounded Chat</div>
           <div style="font-size:13.5px;color:var(--text-secondary)">
             Answers strictly using your ${selectedCount} selected source(s) with source references.
           </div>
         </div>`
      : nb.messages.map((m, i) => m.role === 'user'
          ? `<div class="msg-row-user"><div class="user-bubble">${MD.escapeHtml(m.text)}</div></div>`
          : `<div class="msg-row-ai">
               <div class="ai-meta"><span class="sparkle-dot" style="width:10px;height:10px"></span><span>Notebook Grounded</span></div>
               <div class="ai-body">${MD.render(m.text)}</div>
               <div class="ai-actions">
                 <button class="ai-action-btn tts-btn" onclick="Voice.speak(decodeURIComponent('${encodeURIComponent(m.text)}'), 'nb_${i}', this)"><i data-lucide="volume-2"></i><span>Read</span></button>
                 <button class="ai-action-btn" onclick="ChatUI.copyMsg('${encodeURIComponent(m.text)}')"><i data-lucide="copy"></i><span>Copy</span></button>
               </div>
             </div>`
        ).join('') + (this.nbGenerating ? `<div class="typing-dots"><span></span><span></span><span></span></div>` : '');

    return `
      <div id="nb-chat-feed" class="chat-feed">${feed}</div>
      <div class="prompt-dock">
        <div class="prompt-capsule">
          <textarea id="nb-chat-input" class="prompt-textarea" rows="1" placeholder="Ask about your ${selectedCount} selected source(s)..." oninput="ChatUI.autoGrow(this)" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&window.innerWidth>=768){event.preventDefault();KnowledgeUI.sendNbChat();}"></textarea>
          <button class="prompt-send-btn ${this.nbGenerating ? 'muted' : ''}" onclick="KnowledgeUI.sendNbChat()">
            <i data-lucide="${this.nbGenerating ? 'loader-2' : 'arrow-up'}"></i>
          </button>
        </div>
      </div>
    `;
  },

  async _collectSelectedSourceParts(nb) {
    const selected = nb.sources.filter((s) => s.selected);
    const parts = [];
    for (const s of selected) {
      const blob = await MediaDB.get('blobs', s.blobId);
      if (!blob) continue;
      if (s.type === 'pdf' && blob.base64) {
        parts.push({ text: `[SOURCE PDF: ${s.name}]` });
        parts.push({ inlineData: { mimeType: 'application/pdf', data: blob.base64 } });
      } else if (blob.text) {
        parts.push({ text: `[SOURCE DOCUMENT: ${s.name}]\n${blob.text}` });
      }
    }
    return parts;
  },

  async sendNbChat() {
    if (this.nbGenerating) return;
    const nb = Store.state.notebooks.find((n) => n.id === Store.state.activeNotebookId);
    const inp = document.getElementById('nb-chat-input');
    const q = inp?.value.trim();
    if (!nb || !q) return;

    const srcParts = await this._collectSelectedSourceParts(nb);
    if (srcParts.length === 0) return App.toast('Add and select at least one source first.');

    nb.messages.push({ role: 'user', text: q, ts: Date.now() });
    this.nbGenerating = true;
    Store.save();
    this.renderNotebook();

    try {
      const contents = [
        { role: 'user', parts: [...srcParts, { text: `Question based strictly on the provided sources above: ${q}` }] }
      ];
      const sys = `You are NotebookLM Grounded Assistant. Answer ONLY using facts present in the attached sources. Cite the exact source name in square brackets like [Source Name]. If the sources do not contain the answer, state clearly that it is not found in the selected sources.`;
      const reply = await GeminiAPI.generateContent({ contents, systemInstruction: sys });
      nb.messages.push({ role: 'model', text: reply, ts: Date.now() });
    } catch (err) {
      nb.messages.push({ role: 'model', text: `**Error:** ${err.message}`, ts: Date.now() });
    } finally {
      this.nbGenerating = false;
      nb.updatedAt = Date.now();
      Store.save();
      this.renderNotebook();
    }
  },

  _renderNbStudio(nb) {
    const lang = Store.state.settings.notebook.defaultLang || 'Marathi';
    const studioTypes = [
      { id: 'study_guide', title: 'Study Guide', desc: 'Key concepts, quiz questions & glossary', icon: 'book-marked' },
      { id: 'faq', title: 'FAQ', desc: 'Most important Q&A from your sources', icon: 'help-circle' },
      { id: 'briefing', title: 'Briefing Doc', desc: 'Executive summary & key takeaways', icon: 'file-text' },
      { id: 'audio', title: 'Audio Overview', desc: '2-host podcast script with voice playback', icon: 'headphones' }
    ];

    const outputs = Object.entries(nb.studio || {}).map(([key, item]) => `
      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <div style="font-size:15px;font-weight:600;color:var(--accent)">${MD.escapeHtml(item.title)}</div>
          <div style="display:flex;gap:6px">
            <button class="btn btn-secondary btn-sm tts-btn" onclick="Voice.speak(decodeURIComponent('${encodeURIComponent(item.content)}'), 'studio_${key}', this)">Play Audio</button>
            <button class="btn btn-secondary btn-sm" onclick="ChatUI.copyMsg('${encodeURIComponent(item.content)}')">Copy</button>
          </div>
        </div>
        <div class="ai-body" style="font-size:14px">${MD.render(item.content)}</div>
      </div>
    `).join('');

    return `
      <div class="page-scroll">
        <div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px">
          Output language: <strong>${MD.escapeHtml(lang)}</strong> (change in Settings &rarr; Gemini Notebook)
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:16px">
          ${studioTypes.map((st) => `
            <button class="card" style="margin:0;text-align:left;cursor:pointer" onclick="KnowledgeUI.generateStudio('${st.id}','${st.title}')">
              <i data-lucide="${st.icon}" style="width:20px;height:20px;color:var(--accent);margin-bottom:8px"></i>
              <div style="font-size:14.5px;font-weight:600">${st.title}</div>
              <div style="font-size:12px;color:var(--text-secondary);margin-top:3px">${st.desc}</div>
            </button>
          `).join('')}
        </div>
        ${this.nbGenerating ? `<div class="card" style="text-align:center">Generating Studio output... <div class="typing-dots"><span></span><span></span><span></span></div></div>` : ''}
        ${outputs}
      </div>
    `;
  },

  async generateStudio(type, title) {
    if (this.nbGenerating) return;
    const nb = Store.state.notebooks.find((n) => n.id === Store.state.activeNotebookId);
    if (!nb) return;
    const srcParts = await this._collectSelectedSourceParts(nb);
    if (srcParts.length === 0) return App.toast('Select at least one source in Sources tab first.');

    const lang = Store.state.settings.notebook.defaultLang || 'Marathi';
    const prompts = {
      study_guide: `Create a well-structured Study Guide in ${lang} based strictly on the sources: 1) Core Concepts, 2) 5 Short Quiz Questions with Answers, 3) Key Terms Glossary.`,
      faq: `Create a clear FAQ (Frequently Asked Questions) document in ${lang} with 6-8 sharp Q&As strictly grounded in these sources.`,
      briefing: `Create an Executive Briefing Doc in ${lang}: Main Theme, Key Insights (bullets), Practical Implications, and Action Items strictly from these sources.`,
      audio: `Write an engaging, natural 2-host Audio Overview podcast script (Host A and Host B having a warm, conversational discussion) in ${lang} explaining the core insights from these sources so it sounds great when read aloud.`
    };

    this.nbGenerating = true;
    this.renderNotebook();
    try {
      const reply = await GeminiAPI.generateContent({
        contents: [{ role: 'user', parts: [...srcParts, { text: prompts[type] }] }],
        systemInstruction: 'Stay strictly grounded in the attached sources.'
      });
      if (!nb.studio) nb.studio = {};
      nb.studio[type] = { title, content: reply, updatedAt: Date.now() };
      Store.save();
    } catch (err) {
      App.toast(`Studio error: ${err.message}`, 4000);
    } finally {
      this.nbGenerating = false;
      this.renderNotebook();
    }
  },

  /* ---------- GEMS / CUSTOMISE SKILLS MANAGER ---------- */
  renderGems() {
    const pane = document.getElementById('view-gems');
    if (!pane) return;

    let gems = Store.state.gems || [];
    if (this.gemTab === 'yours') gems = gems.filter((g) => !g.builtin);
    if (this.gemTab === 'google') gems = gems.filter((g) => g.builtin);

    const listHtml = gems.length === 0
      ? `<div class="card" style="text-align:center;color:var(--text-secondary);padding:26px">No Gems here yet. Tap <strong>+ New Gem</strong> to build your own custom AI skill.</div>`
      : gems.map((g) => `
          <div class="card" style="display:flex;align-items:center;gap:12px">
            <div class="avatar-circle" style="background:${g.color || '#1a73e8'};border:none;width:40px;height:40px">
              ${MD.escapeHtml((g.name || 'G')[0].toUpperCase())}
            </div>
            <div style="flex:1;min-width:0;cursor:pointer" onclick="KnowledgeUI.launchGem('${g.id}')">
              <div style="font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${MD.escapeHtml(g.name)}</div>
              <div style="font-size:12.5px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${MD.escapeHtml(g.description || g.instructions)}</div>
            </div>
            <div style="display:flex;gap:2px">
              <button class="icon-btn sm" title="Edit" onclick="KnowledgeUI.openGemEditor('${g.id}')"><i data-lucide="pencil"></i></button>
              ${!g.builtin ? `<button class="icon-btn sm" title="Delete" onclick="KnowledgeUI.deleteGem('${g.id}')"><i data-lucide="trash-2" style="color:var(--danger)"></i></button>` : ''}
            </div>
          </div>
        `).join('');

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
          <span class="top-bar-title">Gems &amp; Custom Skills</span>
        </div>
        <div class="top-bar-right">
          <button class="btn btn-primary btn-sm" onclick="KnowledgeUI.openGemEditor()">+ New Gem</button>
        </div>
      </header>

      <div class="tab-bar">
        <button class="tab-btn ${this.gemTab === 'all' ? 'active' : ''}" onclick="KnowledgeUI.setGemTab('all')">All</button>
        <button class="tab-btn ${this.gemTab === 'yours' ? 'active' : ''}" onclick="KnowledgeUI.setGemTab('yours')">Your Gems</button>
        <button class="tab-btn ${this.gemTab === 'google' ? 'active' : ''}" onclick="KnowledgeUI.setGemTab('google')">By Google</button>
      </div>

      <div class="page-scroll">
        <div class="card" style="background:var(--bg-elevated)">
          <div style="font-size:14.5px;font-weight:600;margin-bottom:4px">Custom Gems &amp; Skills</div>
          <div style="font-size:13px;color:var(--text-secondary)">
            Create reusable specialist personas (e.g. Oxford 3000 Coach, Marathi Dictionary, Plant Care Mentor). Tap any Gem to start a focused chat immediately.
          </div>
        </div>
        ${listHtml}
      </div>
    `;
    App.refreshIcons();
  },

  setGemTab(tab) {
    this.gemTab = tab;
    this.renderGems();
  },

  openGemEditor(gemId = null) {
    const existing = gemId ? Store.state.gems.find((g) => g.id === gemId) : null;
    const colors = ['#1a73e8', '#0f9d58', '#9334e6', '#d93025', '#e37400', '#00897b'];
    const curColor = existing?.color || '#1a73e8';

    App.openModal(existing ? 'Edit Gem' : 'Create New Gem', `
      <div class="field">
        <label>Gem name</label>
        <input id="gem-name" class="input" value="${MD.escapeHtml(existing?.name || '')}" placeholder="e.g. Oxford 3000 Coach" />
      </div>
      <div class="field">
        <label>Short description</label>
        <input id="gem-desc" class="input" value="${MD.escapeHtml(existing?.description || '')}" placeholder="e.g. Daily English vocabulary with Marathi hooks" />
      </div>
      <div class="field">
        <label>System instructions (How this Gem behaves)</label>
        <textarea id="gem-inst" class="textarea" style="min-height:140px" placeholder="Write the exact role, rules, tone, and step-by-step workflow...">${MD.escapeHtml(existing?.instructions || '')}</textarea>
      </div>
      <div class="field">
        <label>Badge colour</label>
        <input type="hidden" id="gem-color" value="${curColor}" />
        <div style="display:flex;gap:8px">
          ${colors.map((c) => `
            <button type="button" onclick="document.getElementById('gem-color').value='${c}';this.parentNode.querySelectorAll('button').forEach(b=>b.style.borderColor='transparent');this.style.borderColor='#fff'" style="width:28px;height:28px;border-radius:50%;background:${c};border:3px solid ${curColor === c ? '#fff' : 'transparent'}"></button>
          `).join('')}
        </div>
      </div>
      <button class="btn btn-primary btn-block" onclick="KnowledgeUI.saveGem('${gemId || ''}')">Save Gem</button>
    `);
  },

  saveGem(gemId) {
    const name = document.getElementById('gem-name')?.value.trim();
    const description = document.getElementById('gem-desc')?.value.trim();
    const instructions = document.getElementById('gem-inst')?.value.trim();
    const color = document.getElementById('gem-color')?.value || '#1a73e8';

    if (!name || !instructions) return App.toast('Name and instructions are required.');

    if (gemId) {
      const g = Store.state.gems.find((x) => x.id === gemId);
      if (g) {
        g.name = name;
        g.description = description;
        g.instructions = instructions;
        g.color = color;
      }
    } else {
      Store.state.gems.unshift({
        id: Store.uid('gem'),
        name,
        description,
        instructions,
        color,
        author: 'You',
        builtin: false
      });
    }
    Store.save();
    App.closeModal();
    this.renderGems();
    App.toast('Gem saved');
  },

  deleteGem(gemId) {
    if (!confirm('Delete this Gem?')) return;
    Store.state.gems = Store.state.gems.filter((g) => g.id !== gemId);
    Store.save();
    this.renderGems();
    App.toast('Gem deleted');
  },

  launchGem(gemId) {
    App.newChat({ gemId });
    const g = Store.state.gems.find((x) => x.id === gemId);
    if (g) App.toast(`Launched Gem: ${g.name}`);
  },

  /* ---------- STUDENTS / GUIDED LEARNING HUB ---------- */
  renderStudents() {
    const pane = document.getElementById('view-students');
    if (!pane) return;

    const starters = [
      { title: 'English Vocabulary & Grammar', desc: 'Learn 1 rule or 5 words with memory hooks and quick quizzes', prompt: 'Start a Guided Learning session for practical daily English speaking & grammar. Teach me just 1 core rule first with simple examples, then give me a 3-question quiz.' },
      { title: 'First-Principles Science', desc: 'Understand underlying physics, chemistry & biology mechanisms', prompt: 'Start a First-Principles Guided Learning session. Ask me which scientific mechanism I want to understand deeply today, and teach it step-by-step.' },
      { title: 'Electronics & Circuits', desc: 'Ohm’s law, sensors, MOSFETs, and ESP32/Arduino projects', prompt: 'Act as a practical electronics mentor in Guided Learning mode. Ask me what circuit or component I want to master today and walk me through with real numbers.' },
      { title: 'Interactive Quiz Mode', desc: 'Test your knowledge on any topic with instant feedback', prompt: 'Start an interactive quiz session! Ask me for my topic and difficulty level, then ask 1 question at a time and explain why each answer is right or wrong.' }
    ];

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
          <span class="top-bar-title">Students &amp; Guided Study</span>
        </div>
      </header>
      <div class="page-scroll">
        <div class="card" style="background:linear-gradient(135deg, rgba(66,133,244,0.16), rgba(155,114,203,0.14))">
          <div style="font-size:18px;font-weight:600;margin-bottom:6px">Learn step-by-step without info overload</div>
          <div style="font-size:13.5px;color:var(--text-secondary);margin-bottom:12px">
            Type any topic below to start a Socratic Guided Learning session that teaches one concept at a time and tests your mastery.
          </div>
          <div style="display:flex;gap:8px">
            <input id="student-topic-input" class="input" placeholder="What do you want to master today?" onkeydown="if(event.key==='Enter')KnowledgeUI.startGuidedTopic()" />
            <button class="btn btn-primary btn-sm" onclick="KnowledgeUI.startGuidedTopic()">Start</button>
          </div>
        </div>

        <div class="section-heading">Quick Guided Tracks</div>
        ${starters.map((s) => `
          <button class="card" style="width:100%;text-align:left;cursor:pointer" onclick="KnowledgeUI.launchGuidedPrompt(decodeURIComponent('${encodeURIComponent(s.prompt)}'))">
            <div style="font-size:15px;font-weight:600;margin-bottom:4px">${MD.escapeHtml(s.title)}</div>
            <div style="font-size:13px;color:var(--text-secondary)">${MD.escapeHtml(s.desc)}</div>
          </button>
        `).join('')}
      </div>
    `;
    App.refreshIcons();
  },

  startGuidedTopic() {
    const topic = document.getElementById('student-topic-input')?.value.trim();
    if (!topic) return App.toast('Enter a topic first.');
    this.launchGuidedPrompt(`Teach me "${topic}" in Guided Learning mode: break it into a short structured roadmap, explain Step 1 clearly with a simple everyday example, and check my understanding before moving to Step 2.`);
  },

  launchGuidedPrompt(prompt) {
    App.newChat({ mode: 'guided' });
    setTimeout(() => ChatUI.sendMessage(prompt), 80);
  }
};
