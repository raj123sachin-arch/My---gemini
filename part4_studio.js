/* ============================================================================
   PART 4: Creative & Productivity Studio — Images (2-Row Visual Templates),
   Library (Artifacts, Styles, 3-Col Media Gallery), Canvas (Split + Live Preview),
   Deep Research (Editable 5-Step Plan) & Scheduled Tasks (Active-Tab Runner)
   ============================================================================ */

const IMAGE_TEMPLATES = [
  {
    id: 'paint',
    label: 'Paint',
    prompt: 'Impressionist oil painting portrait in warm afternoon sunlight, textured brushwork, vivid street cafe background',
    art: `<svg class="tpl-art" viewBox="0 0 160 180" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="tp1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f6d365"/><stop offset="50%" stop-color="#d49a6a"/><stop offset="100%" stop-color="#3a5a78"/></linearGradient></defs>
      <rect width="160" height="180" fill="url(#tp1)"/>
      <circle cx="80" cy="64" r="28" fill="#f3c69f" opacity="0.9"/>
      <path d="M40 52 Q80 18 120 52 Z" fill="#c89d54"/>
      <path d="M34 180 Q80 105 126 180 Z" fill="#6b705c"/>
      <circle cx="28" cy="30" r="14" fill="#fff3b0" opacity="0.5"/>
    </svg>`
  },
  {
    id: 'bento',
    label: 'Bento',
    prompt: 'Cute 3D miniature diorama inside a wooden Japanese bento box with tiny sushi rolls and warm studio lighting',
    art: `<svg class="tpl-art" viewBox="0 0 160 180" preserveAspectRatio="xMidYMid slice">
      <rect width="160" height="180" fill="#7f4f24"/>
      <rect x="14" y="16" width="132" height="148" rx="14" fill="#b08968" stroke="#582f0e" stroke-width="6"/>
      <circle cx="52" cy="56" r="22" fill="#fff"/><circle cx="52" cy="56" r="12" fill="#e63946"/>
      <circle cx="108" cy="56" r="22" fill="#fff"/><circle cx="108" cy="56" r="12" fill="#2a9d8f"/>
      <rect x="30" y="96" width="100" height="50" rx="12" fill="#f4a261"/>
      <circle cx="80" cy="120" r="16" fill="#fff"/>
    </svg>`
  },
  {
    id: 'slide',
    label: 'Slide',
    prompt: 'Dynamic sports stadium action photography of a footballer celebrating a goal with cheering crowd bokeh and dramatic lights',
    art: `<svg class="tpl-art" viewBox="0 0 160 180" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="tp3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1d3557"/><stop offset="62%" stop-color="#457b9d"/><stop offset="63%" stop-color="#2d6a4f"/><stop offset="100%" stop-color="#1b4332"/></linearGradient></defs>
      <rect width="160" height="180" fill="url(#tp3)"/>
      <circle cx="30" cy="24" r="10" fill="#fff" opacity="0.6"/><circle cx="130" cy="24" r="10" fill="#fff" opacity="0.6"/>
      <circle cx="80" cy="70" r="16" fill="#f1faee"/>
      <path d="M54 140 L80 88 L106 140 Z" fill="#e63946"/>
    </svg>`
  },
  {
    id: 'sitcom',
    label: 'Sitcom',
    prompt: 'Retro 1990s TV sitcom kitchen set, colourful windbreaker jacket, checkered floor, warm studio television lighting',
    art: `<svg class="tpl-art" viewBox="0 0 160 180" preserveAspectRatio="xMidYMid slice">
      <rect width="160" height="115" fill="#d9c589"/>
      <rect y="115" width="160" height="65" fill="#222"/>
      <g fill="#f1f1f1" opacity="0.85">
        <rect x="0" y="115" width="26" height="22"/><rect x="52" y="115" width="26" height="22"/><rect x="104" y="115" width="26" height="22"/>
        <rect x="26" y="137" width="26" height="22"/><rect x="78" y="137" width="26" height="22"/><rect x="130" y="137" width="30" height="22"/>
      </g>
      <path d="M46 115 L80 42 L114 115 Z" fill="#ff006e"/>
      <path d="M56 115 L80 65 L104 115 Z" fill="#3a86ff"/>
      <circle cx="80" cy="40" r="16" fill="#ffbe0b"/>
    </svg>`
  },
  {
    id: 'yogi',
    label: 'Yogi',
    prompt: 'Serene sunrise yoga meditation silhouette on a misty mountain terrace, golden soft glow, peaceful minimal aesthetic',
    art: `<svg class="tpl-art" viewBox="0 0 160 180" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="tp5" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffd166"/><stop offset="55%" stop-color="#ef476f"/><stop offset="100%" stop-color="#5e60ce"/></linearGradient></defs>
      <rect width="160" height="180" fill="url(#tp5)"/>
      <circle cx="80" cy="68" r="34" fill="#fff3b0" opacity="0.65"/>
      <path d="M0 155 Q80 115 160 155 L160 180 L0 180 Z" fill="#240046" opacity="0.7"/>
      <circle cx="80" cy="86" r="10" fill="#10002b"/>
      <path d="M52 130 Q80 96 108 130 Z" fill="#10002b"/>
    </svg>`
  },
  {
    id: 'pastel',
    label: 'Pastel',
    prompt: 'Dreamy soft pastel illustration, whimsical clouds, gentle lavender and peach palette, storybook watercolor feel',
    art: `<svg class="tpl-art" viewBox="0 0 160 180" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="tp6" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffcfd2"/><stop offset="50%" stop-color="#fbf8cc"/><stop offset="100%" stop-color="#a3c4f3"/></linearGradient></defs>
      <rect width="160" height="180" fill="url(#tp6)"/>
      <circle cx="48" cy="70" r="34" fill="#ffffff" opacity="0.55"/>
      <circle cx="110" cy="88" r="42" fill="#f1c0e8" opacity="0.55"/>
      <circle cx="76" cy="120" r="30" fill="#cfbaf0" opacity="0.6"/>
    </svg>`
  },
  {
    id: 'mural',
    label: 'Mural',
    prompt: 'Vibrant urban street art brick wall mural with tropical birds, botanical leaves, and rich teal and orange spray paint',
    art: `<svg class="tpl-art" viewBox="0 0 160 180" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="tp7" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#006d77"/><stop offset="60%" stop-color="#2a9d8f"/><stop offset="100%" stop-color="#e76f51"/></linearGradient></defs>
      <rect width="160" height="180" fill="url(#tp7)"/>
      <path d="M18 110 Q60 30 135 55 Q95 110 18 110 Z" fill="#e9c46a" opacity="0.9"/>
      <circle cx="105" cy="64" r="14" fill="#f4a261"/>
      <circle cx="44" cy="134" r="24" fill="#264653" opacity="0.6"/>
    </svg>`
  },
  {
    id: 'clay',
    label: 'Clay',
    prompt: 'Charming stop-motion claymation 3D character scene, handcrafted polymer clay texture, soft studio rim light',
    art: `<svg class="tpl-art" viewBox="0 0 160 180" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="tp8" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9b5de5"/><stop offset="55%" stop-color="#f15bb5"/><stop offset="100%" stop-color="#fee440"/></linearGradient></defs>
      <rect width="160" height="180" fill="url(#tp8)"/>
      <rect x="40" y="54" width="80" height="72" rx="28" fill="#ffffff" opacity="0.88"/>
      <circle cx="66" cy="86" r="7" fill="#222"/><circle cx="94" cy="86" r="7" fill="#222"/>
      <path d="M68 104 Q80 114 92 104" stroke="#222" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>`
  }
];

const StudioUI = {
  libTab: 'artifacts', // artifacts | styles | media
  canvasState: {
    id: null,
    title: 'Untitled Canvas',
    type: 'html', // html | markdown | code
    content: '<!DOCTYPE html>\n<html>\n<head>\n<style>\n  body { font-family: sans-serif; background: #0d1117; color: #f0f6fc; display: grid; place-items: center; min-height: 100vh; margin: 0; }\n  .box { padding: 24px 32px; border-radius: 16px; background: #161b22; border: 1px solid #30363d; text-align: center; }\n</style>\n</head>\n<body>\n  <div class="box">\n    <h2>Gemini Live Canvas</h2>\n    <p>Edit code or ask Gemini below to build interactive pages.</p>\n  </div>\n</body>\n</html>',
    mobileTab: 'editor', // editor | preview
    busy: false
  },
  researchState: {
    topic: '',
    steps: [],
    report: '',
    phase: 'idle', // idle | plan | running | done
    progressText: ''
  },
  imgGenerating: false,
  lastGeneratedImg: null,
  schedulerTimer: null,

  init() {
    this.startSchedulerLoop();
  },

  /* =========================================================================
     1. IMAGES STUDIO (2-Row Scrollable Visual Templates + Live Generation)
     ========================================================================= */
  renderImages() {
    const pane = document.getElementById('view-images');
    if (!pane) return;

    const previewBox = this.imgGenerating
      ? `<div class="card" style="text-align:center;padding:26px">
           <div style="font-size:15px;font-weight:500;margin-bottom:8px">Creating your image...</div>
           <div class="typing-dots"><span></span><span></span><span></span></div>
         </div>`
      : this.lastGeneratedImg
        ? `<div class="card">
             <img src="${this.lastGeneratedImg.dataUrl}" style="width:100%;border-radius:14px;display:block" onclick="StudioUI.openLightbox('${this.lastGeneratedImg.id}', this.src)" />
             <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;gap:8px">
               <span style="font-size:12.5px;color:var(--text-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${MD.escapeHtml(this.lastGeneratedImg.name)}</span>
               <a class="btn btn-secondary btn-sm" href="${this.lastGeneratedImg.dataUrl}" download="gemini-image.png">Download</a>
             </div>
           </div>`
        : '';

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
          <span class="top-bar-title">Images</span>
        </div>
        <div class="top-bar-right">
          <button class="icon-btn" title="Open Media Gallery" onclick="App.navigate('library','media')"><i data-lucide="images"></i></button>
        </div>
      </header>

      <div class="page-scroll">
        <div style="text-align:center;padding:8px 4px 16px">
          <div style="font-size:21px;font-weight:500;line-height:1.3">Try a template<br>or describe an idea</div>
          <div style="font-size:13px;color:var(--text-secondary);margin-top:6px">Create with Nano Banana &bull; Auto-saved to Library</div>
        </div>

        <div class="template-scroll-grid">
          ${IMAGE_TEMPLATES.map((t) => `
            <button class="template-card" onclick="StudioUI.pickImageTemplate('${t.id}')">
              ${t.art}
              <span>${MD.escapeHtml(t.label)}</span>
            </button>
          `).join('')}
        </div>

        ${previewBox}
      </div>

      <div class="prompt-dock">
        <div class="prompt-capsule">
          <textarea id="img-studio-prompt" class="prompt-textarea" rows="1" placeholder="Describe your image..." oninput="ChatUI.autoGrow(this)" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&window.innerWidth>=768){event.preventDefault();StudioUI.runImageGen();}"></textarea>
          <button class="prompt-send-btn ${this.imgGenerating ? 'muted' : ''}" onclick="StudioUI.runImageGen()">
            <i data-lucide="${this.imgGenerating ? 'loader-2' : 'arrow-up'}"></i>
          </button>
        </div>
      </div>
    `;
    App.refreshIcons();
  },

  pickImageTemplate(id) {
    const t = IMAGE_TEMPLATES.find((x) => x.id === id);
    const inp = document.getElementById('img-studio-prompt');
    if (t && inp) {
      inp.value = t.prompt;
      ChatUI.autoGrow(inp);
      inp.focus();
      App.toast(`Template "${t.label}" loaded — tweak or tap Send!`);
    }
  },

  async runImageGen() {
    if (this.imgGenerating) return;
    const inp = document.getElementById('img-studio-prompt');
    const prompt = inp?.value.trim();
    if (!prompt) return App.toast('Describe an image first.');

    this.imgGenerating = true;
    this.renderImages();
    try {
      const res = await GeminiAPI.generateImage(prompt);
      const id = Store.uid('img');
      const item = { id, name: prompt.slice(0, 50), dataUrl: res.dataUrl, createdAt: Date.now(), source: 'generated' };
      await MediaDB.put('media', item);
      this.lastGeneratedImg = item;
      App.toast('Image created & saved to Library!');
    } catch (err) {
      App.toast(err.message === 'NO_API_KEY' ? 'Add API Key in Settings first.' : `Image error: ${err.message}`, 4500);
    } finally {
      this.imgGenerating = false;
      this.renderImages();
    }
  },

  /* =========================================================================
     2. LIBRARY (Artifacts, Reusable Styles, 3-Column Media Gallery)
     ========================================================================= */
  renderLibrary(tab = null) {
    if (tab) this.libTab = tab;
    const pane = document.getElementById('view-library');
    if (!pane) return;

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
          <span class="top-bar-title">Library</span>
        </div>
        <div class="top-bar-right">
          ${this.libTab === 'styles' ? `<button class="btn btn-primary btn-sm" onclick="StudioUI.openStyleModal()">+ Style</button>` : ''}
          ${this.libTab === 'artifacts' ? `<button class="btn btn-primary btn-sm" onclick="App.navigate('canvas')">+ Canvas</button>` : ''}
        </div>
      </header>

      <div class="tab-bar">
        <button class="tab-btn ${this.libTab === 'artifacts' ? 'active' : ''}" onclick="StudioUI.renderLibrary('artifacts')">Artifacts</button>
        <button class="tab-btn ${this.libTab === 'styles' ? 'active' : ''}" onclick="StudioUI.renderLibrary('styles')">Styles</button>
        <button class="tab-btn ${this.libTab === 'media' ? 'active' : ''}" onclick="StudioUI.renderLibrary('media')">Media</button>
      </div>

      <div id="library-body" class="page-scroll"></div>
    `;

    const body = document.getElementById('library-body');
    if (this.libTab === 'artifacts') this._renderLibArtifacts(body);
    else if (this.libTab === 'styles') this._renderLibStyles(body);
    else this._renderLibMedia(body);

    App.refreshIcons();
  },

  _renderLibArtifacts(body) {
    const list = [...(Store.state.artifacts || [])].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (list.length === 0) {
      body.innerHTML = `<div class="card" style="text-align:center;color:var(--text-secondary);padding:28px">No saved Canvas or Research artifacts yet.</div>`;
      return;
    }
    body.innerHTML = list.map((a) => `
      <div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <div style="min-width:0;flex:1;cursor:pointer" onclick="StudioUI.openArtifactInCanvas('${a.id}')">
          <div style="font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${MD.escapeHtml(a.title)}</div>
          <div style="font-size:12px;color:var(--text-secondary);margin-top:2px">${(a.type || 'html').toUpperCase()} &bull; ${new Date(a.updatedAt).toLocaleDateString()}</div>
        </div>
        <button class="btn btn-secondary btn-sm" onclick="StudioUI.openArtifactInCanvas('${a.id}')">Open</button>
        <button class="icon-btn sm" onclick="StudioUI.deleteArtifact('${a.id}')"><i data-lucide="trash-2" style="color:var(--danger)"></i></button>
      </div>
    `).join('');
  },

  openArtifactInCanvas(id) {
    const a = Store.state.artifacts.find((x) => x.id === id);
    if (!a) return;
    this.canvasState = { id: a.id, title: a.title, type: a.type || 'html', content: a.content, mobileTab: 'preview', busy: false };
    App.navigate('canvas');
  },

  deleteArtifact(id) {
    Store.state.artifacts = Store.state.artifacts.filter((x) => x.id !== id);
    Store.save();
    this.renderLibrary('artifacts');
  },

  _renderLibStyles(body) {
    const styles = Store.state.styles || [];
    body.innerHTML = styles.map((s) => `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <strong style="font-size:15px">${MD.escapeHtml(s.name)}</strong>
          <div style="display:flex;gap:6px">
            <button class="btn btn-primary btn-sm" onclick="StudioUI.applyStyleToChat('${s.id}')">Use</button>
            <button class="icon-btn sm" onclick="StudioUI.deleteStyle('${s.id}')"><i data-lucide="trash-2" style="color:var(--danger)"></i></button>
          </div>
        </div>
        <div style="font-size:13px;color:var(--text-secondary)">${MD.escapeHtml(s.prompt)}</div>
      </div>
    `).join('') || `<div class="card" style="text-align:center;color:var(--text-secondary)">No reusable styles yet.</div>`;
  },

  openStyleModal() {
    App.openModal('New Reusable Style', `
      <div class="field"><label>Style name</label><input id="style-name" class="input" placeholder="e.g. Concise Marathi Table" /></div>
      <div class="field"><label>Style prompt instruction</label><textarea id="style-prompt" class="textarea" placeholder="Describe exact tone, structure, or formatting..."></textarea></div>
      <button class="btn btn-primary btn-block" onclick="StudioUI.saveStyle()">Save Style</button>
    `);
  },

  saveStyle() {
    const name = document.getElementById('style-name')?.value.trim();
    const prompt = document.getElementById('style-prompt')?.value.trim();
    if (!name || !prompt) return App.toast('Fill both fields.');
    Store.state.styles.unshift({ id: Store.uid('style'), name, prompt });
    Store.save();
    App.closeModal();
    this.renderLibrary('styles');
  },

  applyStyleToChat(id) {
    const s = Store.state.styles.find((x) => x.id === id);
    if (!s) return;
    App.newChat({ stylePrompt: s.prompt });
    App.toast(`Style "${s.name}" active in new chat`);
  },

  deleteStyle(id) {
    Store.state.styles = Store.state.styles.filter((x) => x.id !== id);
    Store.save();
    this.renderLibrary('styles');
  },

  async _renderLibMedia(body) {
    body.innerHTML = `<div style="text-align:center;color:var(--text-secondary);padding:20px">Loading media gallery...</div>`;
    const items = (await MediaDB.getAll('media')).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    if (items.length === 0) {
      body.innerHTML = `<div class="card" style="text-align:center;color:var(--text-secondary);padding:28px">No images in gallery yet. Generate one in Images or upload in Chat.</div>`;
      return;
    }
    body.innerHTML = `
      <div class="media-grid">
        ${items.map((m) => `
          <div class="media-tile" onclick="StudioUI.openLightbox('${m.id}', this.querySelector('img').src)">
            <img src="${m.dataUrl}" alt="${MD.escapeHtml(m.name)}" loading="lazy" />
          </div>
        `).join('')}
      </div>
    `;
  },

  openLightbox(mediaId, dataUrl) {
    App.openModal('Media Preview', `
      <img src="${dataUrl}" style="width:100%;border-radius:14px;display:block;margin-bottom:12px" />
      <div style="display:flex;gap:8px">
        <a class="btn btn-primary" style="flex:1;text-decoration:none" href="${dataUrl}" download="gemini-media.png">Download</a>
        ${mediaId ? `<button class="btn btn-danger" onclick="StudioUI.deleteMediaItem('${mediaId}')">Delete</button>` : ''}
      </div>
    `);
  },

  async deleteMediaItem(id) {
    await MediaDB.del('media', id);
    App.closeModal();
    if (App.currentView === 'library') this.renderLibrary('media');
    App.toast('Image removed');
  },

  /* =========================================================================
     3. CANVAS (Split-Screen Code/Doc Editor + Live Preview + AI Edit)
     ========================================================================= */
  openTextInCanvas(text) {
    const htmlMatch = text.match(/```html\n([\s\S]*?)```/i);
    if (htmlMatch) {
      this.canvasState = { id: null, title: 'Chat HTML Canvas', type: 'html', content: htmlMatch[1].trim(), mobileTab: 'preview', busy: false };
    } else {
      this.canvasState = { id: null, title: 'Chat Document', type: 'markdown', content: text, mobileTab: 'preview', busy: false };
    }
    App.navigate('canvas');
  },

  renderCanvas() {
    const pane = document.getElementById('view-canvas');
    if (!pane) return;
    const c = this.canvasState;
    const isMobile = window.innerWidth < 820;

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="App.navigate('chat')"><i data-lucide="arrow-left"></i></button>
          <input id="canvas-title-input" value="${MD.escapeHtml(c.title)}" onchange="StudioUI.canvasState.title=this.value" style="background:transparent;border:none;outline:none;font-size:16px;font-weight:600;width:100%;min-width:0" />
        </div>
        <div class="top-bar-right">
          <select class="select" style="width:auto;padding:5px 8px;font-size:12px" onchange="StudioUI.setCanvasType(this.value)">
            <option value="html" ${c.type === 'html' ? 'selected' : ''}>HTML Live</option>
            <option value="markdown" ${c.type === 'markdown' ? 'selected' : ''}>Document</option>
          </select>
          <button class="icon-btn sm" title="Save to Library" onclick="StudioUI.saveCanvasArtifact()"><i data-lucide="save"></i></button>
          <button class="icon-btn sm" title="Download" onclick="StudioUI.downloadCanvas()"><i data-lucide="download"></i></button>
        </div>
      </header>

      ${isMobile ? `
        <div class="tab-bar">
          <button class="tab-btn ${c.mobileTab === 'editor' ? 'active' : ''}" onclick="StudioUI.setCanvasMobileTab('editor')">Editor</button>
          <button class="tab-btn ${c.mobileTab === 'preview' ? 'active' : ''}" onclick="StudioUI.setCanvasMobileTab('preview')">Live Preview</button>
        </div>
      ` : ''}

      <div class="canvas-split">
        <div class="canvas-pane ${isMobile && c.mobileTab !== 'editor' ? 'hidden' : ''}">
          <textarea id="canvas-editor" class="canvas-code-editor" oninput="StudioUI.onCanvasEdit(this.value)">${MD.escapeHtml(c.content)}</textarea>
        </div>
        <div class="canvas-pane ${isMobile && c.mobileTab !== 'preview' ? 'hidden' : ''}" style="border-right:none">
          ${c.type === 'html'
            ? `<iframe id="canvas-iframe" class="canvas-preview-frame" sandbox="allow-scripts allow-forms allow-modals"></iframe>`
            : `<div id="canvas-md-preview" class="page-scroll ai-body" style="padding:16px">${MD.render(c.content)}</div>`
          }
        </div>
      </div>

      <div class="prompt-dock">
        <div class="prompt-capsule">
          <input id="canvas-ai-prompt" class="prompt-textarea" style="min-height:38px;padding:8px 10px" placeholder="Ask Gemini to build or edit this Canvas..." onkeydown="if(event.key==='Enter')StudioUI.runCanvasAiEdit()" />
          <button class="prompt-send-btn ${c.busy ? 'muted' : ''}" onclick="StudioUI.runCanvasAiEdit()">
            <i data-lucide="${c.busy ? 'loader-2' : 'sparkles'}"></i>
          </button>
        </div>
      </div>
    `;

    this._syncCanvasPreview();
    App.refreshIcons();
  },

  setCanvasType(t) {
    this.canvasState.type = t;
    this.renderCanvas();
  },

  setCanvasMobileTab(t) {
    this.canvasState.mobileTab = t;
    this.renderCanvas();
  },

  onCanvasEdit(val) {
    this.canvasState.content = val;
    this._syncCanvasPreview();
  },

  _syncCanvasPreview() {
    if (this.canvasState.type === 'html') {
      const fr = document.getElementById('canvas-iframe');
      if (fr) fr.srcdoc = this.canvasState.content;
    } else {
      const md = document.getElementById('canvas-md-preview');
      if (md) md.innerHTML = MD.render(this.canvasState.content);
    }
  },

  async runCanvasAiEdit() {
    if (this.canvasState.busy) return;
    const inp = document.getElementById('canvas-ai-prompt');
    const instruction = inp?.value.trim();
    if (!instruction) return;

    this.canvasState.busy = true;
    this.renderCanvas();
    try {
      const sys = this.canvasState.type === 'html'
        ? 'You are a Canvas HTML/CSS/JS builder. Return ONLY the complete updated standalone HTML code (no markdown fences or commentary).'
        : 'You are a Canvas document editor. Return ONLY the clean updated Markdown document.';
      const reply = await GeminiAPI.generateContent({
        contents: [{ role: 'user', parts: [{ text: `CURRENT CANVAS:\n${this.canvasState.content}\n\nUSER REQUEST:\n${instruction}` }] }],
        systemInstruction: sys,
        presetOverride: 'code'
      });
      const cleaned = reply.replace(/^```[a-z]*\n/i, '').replace(/\n```$/, '').trim();
      this.canvasState.content = cleaned;
      this.canvasState.mobileTab = 'preview';
      App.toast('Canvas updated!');
    } catch (err) {
      App.toast(err.message === 'NO_API_KEY' ? 'Add API Key in Settings first.' : `Canvas error: ${err.message}`, 4000);
    } finally {
      this.canvasState.busy = false;
      this.renderCanvas();
    }
  },

  saveCanvasArtifact() {
    const c = this.canvasState;
    if (c.id) {
      const ex = Store.state.artifacts.find((a) => a.id === c.id);
      if (ex) {
        ex.title = c.title;
        ex.type = c.type;
        ex.content = c.content;
        ex.updatedAt = Date.now();
      }
    } else {
      c.id = Store.uid('art');
      Store.state.artifacts.unshift({ id: c.id, title: c.title, type: c.type, content: c.content, updatedAt: Date.now() });
    }
    Store.save();
    App.toast('Saved to Library -> Artifacts');
  },

  downloadCanvas() {
    const ext = this.canvasState.type === 'html' ? 'html' : 'md';
    const blob = new Blob([this.canvasState.content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(this.canvasState.title || 'canvas').replace(/[^a-z0-9_-]/gi, '_')}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  },

  /* =========================================================================
     4. DEEP RESEARCH (Editable 5-Step Plan + Structured Report)
     ========================================================================= */
  renderResearch() {
    const pane = document.getElementById('view-research');
    if (!pane) return;
    const r = this.researchState;

    let body = '';
    if (r.phase === 'idle') {
      body = `
        <div class="card">
          <div style="font-size:17px;font-weight:600;margin-bottom:6px">Deep Research Planner</div>
          <div style="font-size:13.5px;color:var(--text-secondary);margin-bottom:14px">
            Enter a complex topic. Gemini builds a 5-step research plan you can edit before generating a thorough multi-section report.
          </div>
          <div class="field">
            <label>Research topic or question</label>
            <textarea id="res-topic-input" class="textarea" placeholder="e.g. Compare DWC vs Media Bed Aquaponics for Nagpur summer climate (45°C)...">${MD.escapeHtml(r.topic)}</textarea>
          </div>
          <button class="btn btn-primary btn-block" onclick="StudioUI.generateResearchPlan()">Generate 5-Step Research Plan</button>
        </div>`;
    } else if (r.phase === 'plan') {
      body = `
        <div class="card">
          <div style="font-size:16px;font-weight:600;margin-bottom:4px">Edit Research Plan</div>
          <div style="font-size:13px;color:var(--text-secondary);margin-bottom:12px">Topic: <strong>${MD.escapeHtml(r.topic)}</strong></div>
          ${r.steps.map((st, idx) => `
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
              <span style="font-weight:600;color:var(--accent);width:20px">${idx + 1}.</span>
              <input class="input" value="${MD.escapeHtml(st)}" onchange="StudioUI.researchState.steps[${idx}]=this.value" />
              <button class="icon-btn sm" onclick="StudioUI.removeResearchStep(${idx})"><i data-lucide="x"></i></button>
            </div>
          `).join('')}
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button class="btn btn-secondary btn-sm" onclick="StudioUI.addResearchStep()">+ Add Step</button>
            <button class="btn btn-secondary btn-sm" onclick="StudioUI.resetResearch()">Start Over</button>
            <button class="btn btn-primary btn-sm" style="flex:1" onclick="StudioUI.executeResearchPlan()">Start Deep Research</button>
          </div>
        </div>`;
    } else if (r.phase === 'running') {
      body = `
        <div class="card" style="text-align:center;padding:30px 16px">
          <div style="font-size:16px;font-weight:600;margin-bottom:8px">${MD.escapeHtml(r.progressText || 'Researching...')}</div>
          <div class="typing-dots"><span></span><span></span><span></span></div>
        </div>`;
    } else {
      body = `
        <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" onclick="StudioUI.saveResearchToLibrary()">Save to Library</button>
          <button class="btn btn-secondary btn-sm" onclick="ChatUI.copyMsg('${encodeURIComponent(r.report)}')">Copy Report</button>
          <button class="btn btn-secondary btn-sm tts-btn" onclick="Voice.speak(decodeURIComponent('${encodeURIComponent(r.report)}'), 'deep_res', this)">Read Aloud</button>
          <button class="btn btn-secondary btn-sm" onclick="StudioUI.resetResearch()">New Research</button>
        </div>
        <div class="card ai-body">${MD.render(r.report)}</div>`;
    }

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="App.navigate('chat')"><i data-lucide="arrow-left"></i></button>
          <span class="top-bar-title">Deep Research</span>
        </div>
      </header>
      <div class="page-scroll">${body}</div>
    `;
    App.refreshIcons();
  },

  async generateResearchPlan() {
    const topic = document.getElementById('res-topic-input')?.value.trim();
    if (!topic) return App.toast('Enter a research topic.');
    this.researchState.topic = topic;
    this.researchState.phase = 'running';
    this.researchState.progressText = 'Creating 5-step research plan...';
    this.renderResearch();

    try {
      const reply = await GeminiAPI.generateContent({
        contents: [{ role: 'user', parts: [{ text: `Create exactly 5 concise, actionable research steps to thoroughly investigate: "${topic}". Output ONLY a numbered list of 5 lines.` }] }],
        presetOverride: 'deeper'
      });
      const lines = reply.split('\n').map((l) => l.replace(/^\d+[.)]\s*/, '').trim()).filter(Boolean).slice(0, 5);
      this.researchState.steps = lines.length ? lines : ['Core principles & mechanism', 'Key parameters & data', 'Indian/local conditions', 'Trade-offs & failure modes', 'Actionable roadmap'];
      this.researchState.phase = 'plan';
    } catch (err) {
      this.researchState.phase = 'idle';
      App.toast(err.message === 'NO_API_KEY' ? 'Add API Key in Settings first.' : `Error: ${err.message}`, 4000);
    }
    this.renderResearch();
  },

  addResearchStep() {
    this.researchState.steps.push('Additional angle to verify');
    this.renderResearch();
  },

  removeResearchStep(idx) {
    this.researchState.steps.splice(idx, 1);
    this.renderResearch();
  },

  resetResearch() {
    this.researchState = { topic: '', steps: [], report: '', phase: 'idle', progressText: '' };
    this.renderResearch();
  },

  async executeResearchPlan() {
    const r = this.researchState;
    r.phase = 'running';
    r.progressText = `Analyzing ${r.steps.length} research steps with Deeper Analysis...`;
    this.renderResearch();

    try {
      const planStr = r.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
      const report = await GeminiAPI.generateContent({
        contents: [{ role: 'user', parts: [{ text: `Conduct a comprehensive, first-principles Deep Research Report on:\n"${r.topic}"\n\nFollow these exact sections:\n${planStr}\n\nInclude concrete numbers, comparison tables where helpful, practical caveats/failure modes, and an actionable checklist.` }] }],
        presetOverride: 'deeper'
      });
      r.report = report;
      r.phase = 'done';
      App.notify('Deep Research Complete', r.topic, 'responses');
    } catch (err) {
      r.phase = 'plan';
      App.toast(`Research failed: ${err.message}`, 4000);
    }
    this.renderResearch();
  },

  saveResearchToLibrary() {
    const r = this.researchState;
    if (!r.report) return;
    Store.state.artifacts.unshift({
      id: Store.uid('art'),
      title: `Research: ${r.topic.slice(0, 36)}`,
      type: 'markdown',
      content: r.report,
      updatedAt: Date.now()
    });
    Store.save();
    App.toast('Report saved to Library -> Artifacts');
  },

  /* =========================================================================
     5. SCHEDULED TASKS (Run Now + Active-Tab 60s Runner)
     ========================================================================= */
  renderScheduled() {
    const pane = document.getElementById('view-scheduled');
    if (!pane) return;

    const tasks = Store.state.scheduled || [];
    const starters = [
      { title: 'Daily 5 Oxford Words', prompt: 'Give me 5 useful everyday Oxford 3000 English words with natural Marathi meaning, memory hook, and 1 daily-life sentence each.', intervalMin: 1440 },
      { title: 'Evening 3-Min Review', prompt: 'Ask me 3 sharp reflective questions to review today’s productivity and plan tomorrow’s top 1 priority.', intervalMin: 1440 }
    ];

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="icon-btn" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
          <span class="top-bar-title">Scheduled</span>
        </div>
        <div class="top-bar-right">
          <button class="btn btn-primary btn-sm" onclick="StudioUI.openNewTaskModal()">+ New Task</button>
        </div>
      </header>
      <div class="page-scroll">
        <div class="card" style="font-size:13px;color:var(--text-secondary)">
          Auto-run is <strong>${Store.state.settings.tasks.autoRun ? 'ON' : 'OFF'}</strong> (runs automatically while this PWA is open, or tap <strong>Run Now</strong> anytime).
        </div>

        ${tasks.length === 0
          ? `<div class="section-heading">Suggested Quick Tasks</div>
             ${starters.map((s) => `
               <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px">
                 <div>
                   <div style="font-weight:600;font-size:15px">${MD.escapeHtml(s.title)}</div>
                   <div style="font-size:12.5px;color:var(--text-secondary)">${MD.escapeHtml(s.prompt.slice(0, 80))}...</div>
                 </div>
                 <button class="btn btn-secondary btn-sm" onclick="StudioUI.addStarterTask('${MD.escapeHtml(s.title)}', decodeURIComponent('${encodeURIComponent(s.prompt)}'), ${s.intervalMin})">Add</button>
               </div>
             `).join('')}`
          : tasks.map((t) => `
              <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
                  <div style="font-weight:600;font-size:15px">${MD.escapeHtml(t.title)}</div>
                  <button class="switch ${t.enabled ? 'on' : ''}" onclick="StudioUI.toggleTask('${t.id}')"></button>
                </div>
                <div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px">${MD.escapeHtml(t.prompt)}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
                  <span style="font-size:12px;color:var(--text-muted)">Every ${t.intervalMin >= 60 ? (t.intervalMin / 60) + ' hr(s)' : t.intervalMin + ' min'} &bull; ${t.lastRunAt ? 'Last: ' + new Date(t.lastRunAt).toLocaleTimeString() : 'Never run'}</span>
                  <div style="display:flex;gap:6px">
                    <button class="btn btn-primary btn-sm" onclick="StudioUI.runTaskNow('${t.id}')">Run Now</button>
                    <button class="icon-btn sm" onclick="StudioUI.deleteTask('${t.id}')"><i data-lucide="trash-2" style="color:var(--danger)"></i></button>
                  </div>
                </div>
              </div>
            `).join('')
        }
      </div>
    `;
    App.refreshIcons();
  },

  openNewTaskModal() {
    App.openModal('New Scheduled Task', `
      <div class="field"><label>Task title</label><input id="task-title" class="input" placeholder="e.g. Morning Vocab Drill" /></div>
      <div class="field"><label>Prompt to run</label><textarea id="task-prompt" class="textarea" placeholder="Exact prompt Gemini should run..."></textarea></div>
      <div class="field">
        <label>Repeat interval</label>
        <select id="task-interval" class="select">
          <option value="15">Every 15 minutes (testing)</option>
          <option value="60">Every 1 hour</option>
          <option value="360">Every 6 hours</option>
          <option value="1440" selected>Daily (24 hours)</option>
        </select>
      </div>
      <button class="btn btn-primary btn-block" onclick="StudioUI.saveNewTask()">Create Task</button>
    `);
  },

  saveNewTask() {
    const title = document.getElementById('task-title')?.value.trim();
    const prompt = document.getElementById('task-prompt')?.value.trim();
    const intervalMin = Number(document.getElementById('task-interval')?.value) || 1440;
    if (!title || !prompt) return App.toast('Fill title and prompt.');
    this.addStarterTask(title, prompt, intervalMin);
    App.closeModal();
  },

  addStarterTask(title, prompt, intervalMin) {
    Store.state.scheduled.unshift({
      id: Store.uid('task'),
      title,
      prompt,
      intervalMin,
      enabled: true,
      lastRunAt: null,
      nextRunAt: Date.now() + intervalMin * 60000
    });
    Store.save();
    this.renderScheduled();
    App.toast('Scheduled task added');
  },

  toggleTask(id) {
    const t = Store.state.scheduled.find((x) => x.id === id);
    if (t) {
      t.enabled = !t.enabled;
      Store.save();
      this.renderScheduled();
    }
  },

  deleteTask(id) {
    Store.state.scheduled = Store.state.scheduled.filter((x) => x.id !== id);
    Store.save();
    this.renderScheduled();
  },

  async runTaskNow(id, silent = false) {
    const t = Store.state.scheduled.find((x) => x.id === id);
    if (!t) return;
    if (!silent) App.toast(`Running "${t.title}"...`);
    try {
      const reply = await GeminiAPI.generateContent({
        contents: [{ role: 'user', parts: [{ text: t.prompt }] }],
        presetOverride: Store.state.settings.tasks.defaultModel || 'everyday'
      });
      t.lastRunAt = Date.now();
      t.nextRunAt = Date.now() + t.intervalMin * 60000;

      const chat = {
        id: Store.uid('chat'),
        title: `⏰ ${t.title}`,
        pinned: false,
        unread: true,
        updatedAt: Date.now(),
        messages: [
          { id: Store.uid('m'), role: 'user', text: t.prompt, ts: Date.now() },
          { id: Store.uid('m'), role: 'model', text: reply, modelLabel: 'Scheduled', ts: Date.now() }
        ]
      };
      Store.state.chats.unshift(chat);
      Store.save();
      ChatUI.renderSidebarChats();
      if (App.currentView === 'scheduled') this.renderScheduled();
      App.notify(`Task Done: ${t.title}`, reply.slice(0, 90), 'scheduled');
      if (!silent) ChatUI.openChat(chat.id);
    } catch (err) {
      if (!silent) App.toast(err.message === 'NO_API_KEY' ? 'Add API Key in Settings first.' : `Task error: ${err.message}`, 4000);
    }
  },

  startSchedulerLoop() {
    if (this.schedulerTimer) clearInterval(this.schedulerTimer);
    this.schedulerTimer = setInterval(() => {
      if (!Store.state.settings.tasks.autoRun) return;
      if (GeminiAPI.getOrderedKeys().length === 0) return;
      const now = Date.now();
      for (const t of Store.state.scheduled) {
        if (t.enabled && t.nextRunAt && now >= t.nextRunAt) {
          t.nextRunAt = now + t.intervalMin * 60000;
          Store.save();
          this.runTaskNow(t.id, true);
        }
      }
    }, 60000);
  }
};
