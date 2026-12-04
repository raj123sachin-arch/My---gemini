/* ============================================================================
   PART 6: Pro Daily Tools — Magic Prompt Enhancer, Photo Markup (Draw on Image),
   Voice Memo & Lecture Summarizer, Document & Form Helper, and Offline Vault
   ============================================================================ */

const ProTools = {
  _stylesInjected: false,
  _enhancing: false,
  _lastOriginalPrompt: null,
  _escBound: false,

  // Photo Markup state
  _markupOpen: false,
  _markupAttId: null,
  _markupImg: null,
  _markupStrokes: [],
  _markupCurrentStroke: null,
  _markupDrawing: false,
  _markupColor: '#ff3b30',
  _markupWidth: 6,

  // Voice Memo state
  _vmOpen: false,
  _vmTab: 'record', // 'record' | 'upload'
  _vmMode: 'marathi_notes', // 'marathi_notes' | 'english_notes' | 'full_transcript'
  _vmRecording: false,
  _vmPaused: false,
  _vmRecorder: null,
  _vmStream: null,
  _vmChunks: [],
  _vmElapsedSec: 0,
  _vmTimerId: null,
  _vmTotalBytes: 0,
  _vmUploadedFile: null,
  _vmBusy: false,

  // Document & Form Helper state
  _docFiles: [],
  _docMode: 'both', // 'both' | 'table' | 'form'

  // Offline Vault state
  _vaultItems: [],
  _vaultSearch: '',
  _vaultActiveId: null,
  _savedKeys: new Set(),

  init() {
    this._injectStyles();
    this._loadVaultIndex();
    if (!this._escBound) {
      this._escBound = true;
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (this._markupOpen) {
            this.closePhotoMarkup();
          } else if (this._vmOpen) {
            this.closeVoiceMemoModal();
          }
        }
      });
    }
  },

  async _loadVaultIndex() {
    try {
      const items = await MediaDB.getAll('vault');
      this._vaultItems = (items || []).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
      this._savedKeys = new Set(this._vaultItems.map((x) => x.sourceMsgKey).filter(Boolean));
    } catch (_) {
      this._vaultItems = [];
    }
  },

  isSaved(msgKey) {
    return Boolean(msgKey && this._savedKeys.has(msgKey));
  },

  hasOpenOverlay() {
    return Boolean(this._markupOpen || this._vmOpen);
  },

  closeActiveOverlay() {
    if (this._markupOpen) {
      this.closePhotoMarkup();
      return true;
    }
    if (this._vmOpen) {
      this.closeVoiceMemoModal();
      return true;
    }
    return false;
  },

  _injectStyles() {
    if (this._stylesInjected || document.getElementById('pro-tools-styles')) return;
    this._stylesInjected = true;
    const style = document.createElement('style');
    style.id = 'pro-tools-styles';
    style.textContent = `
      .magic-enhance-btn {
        color: #fdd663 !important;
        transition: transform 0.16s ease, opacity 0.16s ease;
      }
      .magic-enhance-btn:hover { transform: scale(1.08); }
      .magic-enhance-btn.loading { animation: proSpin 1s linear infinite; opacity: 0.75; pointer-events: none; }
      @keyframes proSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

      .magic-undo-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        margin: 0 2px 6px; padding: 6px 11px; border-radius: 12px;
        background: rgba(253, 214, 99, 0.12); border: 1px solid rgba(253, 214, 99, 0.28);
        font-size: 12px; color: var(--text-primary);
      }
      .magic-undo-bar button {
        background: rgba(253, 214, 99, 0.2); border: 1px solid rgba(253, 214, 99, 0.4);
        color: #fdd663; border-radius: 999px; padding: 3px 10px; font-size: 11.5px; font-weight: 600; cursor: pointer;
      }
      [data-theme="light"] .magic-undo-bar button { color: #9a6700; }

      .pending-markup-btn {
        display: inline-flex; align-items: center; gap: 3px;
        background: rgba(255, 59, 48, 0.16); color: #ff6961;
        border: 1px solid rgba(255, 59, 48, 0.35); border-radius: 999px;
        padding: 2px 7px; font-size: 11px; font-weight: 600; cursor: pointer; flex-shrink: 0;
      }
      .pending-markup-btn.marked {
        background: rgba(52, 199, 89, 0.18); color: #81c995; border-color: rgba(52, 199, 89, 0.4);
      }

      /* Fullscreen Photo Markup Overlay */
      .pro-markup-overlay {
        position: fixed; inset: 0; z-index: 10050;
        background: #0a0a0c; color: #f1f3f4;
        display: flex; flex-direction: column;
        padding-top: env(safe-area-inset-top, 0px);
        padding-bottom: env(safe-area-inset-bottom, 0px);
      }
      .pro-markup-top {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 10px 12px; border-bottom: 1px solid rgba(255,255,255,0.12);
        background: #121318;
      }
      .pro-markup-stage {
        flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center;
        overflow: hidden; padding: 10px; position: relative; background: #050507;
      }
      .pro-markup-canvas {
        max-width: 100%; max-height: 100%; border-radius: 10px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.65); touch-action: none; cursor: crosshair;
      }
      .pro-markup-bottom {
        padding: 10px 14px 14px; background: #121318;
        border-top: 1px solid rgba(255,255,255,0.12);
        display: flex; flex-direction: column; gap: 10px;
      }
      .pro-markup-controls {
        display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
      }
      .pro-color-row { display: flex; align-items: center; gap: 10px; }
      .pro-color-dot {
        width: 26px; height: 26px; border-radius: 50%; border: 2px solid rgba(255,255,255,0.28);
        cursor: pointer; transition: transform 0.15s ease;
      }
      .pro-color-dot.active { transform: scale(1.18); border-color: #ffffff; box-shadow: 0 0 0 2px #8ab4f8; }
      .pro-width-row { display: flex; align-items: center; gap: 6px; }
      .pro-width-btn {
        padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
        background: rgba(255,255,255,0.08); color: #e8eaed; border: 1px solid rgba(255,255,255,0.16); cursor: pointer;
      }
      .pro-width-btn.active { background: #8ab4f8; color: #0a0a0c; border-color: #8ab4f8; }

      /* Voice Memo Modal */
      .vm-timer-box {
        text-align: center; padding: 18px 12px; border-radius: 16px;
        background: rgba(138, 180, 248, 0.08); border: 1px solid rgba(138, 180, 248, 0.22);
        margin-bottom: 12px;
      }
      .vm-timer-digits { font-size: 36px; font-weight: 700; font-variant-numeric: tabular-nums; letter-spacing: 1px; }
      .vm-status-dot {
        display: inline-block; width: 9px; height: 9px; border-radius: 50%;
        background: #9aa0a6; margin-right: 6px; vertical-align: middle;
      }
      .vm-status-dot.live { background: #ff3b30; animation: vmPulse 1s ease-in-out infinite; }
      .vm-status-dot.paused { background: #fbbc04; }
      @keyframes vmPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.35; transform: scale(0.8); } }
      .vm-controls-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-top: 12px; }

      /* Doc & Form Helper */
      .doc-mode-grid { display: grid; grid-template-columns: 1fr; gap: 8px; margin: 10px 0 12px; }
      .doc-mode-opt {
        display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border-radius: 12px;
        border: 1px solid var(--border-subtle, rgba(255,255,255,0.14));
        background: rgba(255,255,255,0.03); text-align: left; cursor: pointer; color: inherit;
      }
      .doc-mode-opt.active {
        border-color: var(--accent, #8ab4f8); background: rgba(138, 180, 248, 0.12);
      }
      .doc-file-strip { display: flex; gap: 8px; flex-wrap: wrap; margin: 8px 0 10px; }
      .doc-file-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 5px 9px; border-radius: 10px;
        background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.14); font-size: 12px;
      }
      .doc-file-pill img { width: 24px; height: 24px; object-fit: cover; border-radius: 5px; }

      /* Offline Vault View */
      .vault-status-pill {
        display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 600; background: rgba(52, 199, 89, 0.14); color: #81c995;
        border: 1px solid rgba(52, 199, 89, 0.3);
      }
      .vault-card {
        padding: 13px 14px; border-radius: 16px; margin-bottom: 10px;
        background: var(--bg-elevated, rgba(255,255,255,0.04));
        border: 1px solid var(--border-subtle, rgba(255,255,255,0.1));
        cursor: pointer; transition: border-color 0.15s ease;
      }
      .vault-card:hover { border-color: var(--accent, #8ab4f8); }
      .vault-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
      .vault-card-title { font-size: 15px; font-weight: 600; line-height: 1.35; }
      .vault-card-meta { font-size: 11.5px; color: var(--text-secondary); margin-top: 4px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .vault-badge {
        padding: 2px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
        background: rgba(138,180,248,0.14); color: var(--accent, #8ab4f8);
      }
      .vault-card-snippet {
        font-size: 13px; color: var(--text-secondary); margin-top: 7px; line-height: 1.45;
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
      }
      .vault-card-actions { display: flex; gap: 6px; margin-top: 10px; flex-wrap: wrap; }
      .ai-action-icon-btn.bookmarked, .ai-action-btn.bookmarked { color: #fdd663 !important; }
      .nb-citation-legend {
        margin-top: 10px; padding: 8px 10px; border-radius: 10px;
        background: rgba(138, 180, 248, 0.08); border: 1px solid rgba(138, 180, 248, 0.2);
        font-size: 12px; color: var(--text-secondary); line-height: 1.5;
      }
      .nb-cite-pill {
        display: inline-block; padding: 1px 6px; border-radius: 6px; margin-right: 4px;
        background: rgba(138,180,248,0.2); color: var(--accent, #8ab4f8); font-weight: 700; font-size: 11px;
      }
    `;
    document.head.appendChild(style);
  },

  /* ==========================================================================
     1. MAGIC PROMPT ENHANCER (✨)
     ========================================================================== */
  async enhancePrompt() {
    if (this._enhancing) return;
    const inp = document.getElementById('chat-input');
    const raw = (inp?.value || '').trim();
    if (!raw) {
      App.toast('आधी बॉक्समध्ये तुमचा छोटा प्रश्न लिहा, मग ✨ दाबा.');
      inp?.focus();
      return;
    }

    const btn = document.getElementById('btn-magic-enhance');
    this._enhancing = true;
    if (btn) btn.classList.add('loading');
    App.toast('✨ प्रॉम्प्ट सविस्तर व प्रभावी करत आहे...', 2200);

    try {
      this._lastOriginalPrompt = raw;
      const sys = `You are a world-class Prompt Engineer.
Rewrite the user's brief or rough input into a clear, detailed, well-structured, high-impact prompt that will get an extraordinary answer from an AI assistant.
RULES:
1. Keep the EXACT SAME language as the user's input (if Marathi/Devanagari -> reply in natural Devanagari Marathi; if Marathish/Hinglish -> reply in natural Marathi; if English -> reply in clear English).
2. Preserve all @mentions (like @Hisob, @Notebook, @Earth, @Weather), URLs, and specific facts/numbers untouched.
3. Add helpful context, desired output structure (steps, bullets, table, or practical examples), and clarity without making it bloated (keep it 2-6 crisp lines).
4. Output ONLY the final rewritten prompt text. Do NOT add quotes, headings like "Enhanced Prompt:", or explanations.`;

      const enhanced = await GeminiAPI.generateContent({
        contents: [{ role: 'user', parts: [{ text: `Rewrite this prompt:\n${raw}` }] }],
        systemInstruction: sys,
        temperature: 0.5
      });

      const clean = String(enhanced || '').replace(/^["'“”]+|["'“”]+$/g, '').trim();
      if (!clean) throw new Error('प्रॉम्प्ट सुधारता आला नाही.');

      if (inp) {
        inp.value = clean;
        ChatUI.autoGrow(inp);
        inp.focus();
      }
      this._renderMagicUndoBar();
      App.toast('✨ प्रॉम्प्ट तयार आहे! थेट Send करा किंवा Undo करा.');
    } catch (err) {
      App.toast(`Enhance एरर: ${err.message}`, 4000);
    } finally {
      this._enhancing = false;
      if (btn) btn.classList.remove('loading');
    }
  },

  _renderMagicUndoBar() {
    const slot = document.getElementById('magic-enhance-slot');
    if (!slot) return;
    if (!this._lastOriginalPrompt) {
      slot.innerHTML = '';
      return;
    }
    slot.innerHTML = `
      <div class="magic-undo-bar">
        <span>✨ प्रॉम्प्ट सुधारला आहे</span>
        <div style="display:flex;gap:6px;align-items:center">
          <button type="button" onclick="ProTools.undoEnhance()">Undo (जुना प्रश्न)</button>
          <button type="button" style="background:transparent;border:none;padding:2px 6px;font-size:15px" onclick="ProTools.dismissEnhanceBar()">&times;</button>
        </div>
      </div>
    `;
  },

  undoEnhance() {
    const inp = document.getElementById('chat-input');
    if (inp && this._lastOriginalPrompt !== null) {
      inp.value = this._lastOriginalPrompt;
      ChatUI.autoGrow(inp);
      inp.focus();
    }
    this._lastOriginalPrompt = null;
    this._renderMagicUndoBar();
    App.toast('जुना प्रश्न परत आणला.');
  },

  dismissEnhanceBar() {
    this._lastOriginalPrompt = null;
    this._renderMagicUndoBar();
  },

  /* ==========================================================================
     2. PHOTO MARKUP / DRAW ON IMAGE
     ========================================================================== */
  openPhotoMarkup(attId) {
    this._injectStyles();
    const att = (ChatUI.pendingAttachments || []).find((a) => a.id === attId && a.kind === 'image');
    if (!att) return App.toast('फोटो सापडला नाही.');

    this._markupAttId = attId;
    this._markupStrokes = [];
    this._markupCurrentStroke = null;
    this._markupDrawing = false;
    this._markupColor = '#ff3b30';
    this._markupWidth = 6;
    this._markupOpen = true;

    const existing = document.getElementById('pro-markup-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'pro-markup-overlay';
    overlay.className = 'pro-markup-overlay';
    overlay.innerHTML = `
      <div class="pro-markup-top">
        <div style="display:flex;align-items:center;gap:8px">
          <button type="button" class="icon-btn auto-back-btn" title="Back" onclick="ProTools.closePhotoMarkup()"><i data-lucide="arrow-left"></i></button>
          <strong style="font-size:15px">Photo Markup</strong>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <button type="button" class="btn btn-secondary btn-sm" onclick="ProTools.undoMarkupStroke()">Undo</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="ProTools.clearMarkupStrokes()">Clear</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="ProTools.applyPhotoMarkup()">✓ Apply</button>
        </div>
      </div>
      <div class="pro-markup-stage" id="pro-markup-stage">
        <canvas id="pro-markup-canvas" class="pro-markup-canvas"></canvas>
      </div>
      <div class="pro-markup-bottom">
        <div class="pro-markup-controls">
          <div class="pro-color-row">
            ${['#ff3b30', '#ffcc00', '#34c759', '#00d4ff', '#ffffff'].map((c) => `
              <button type="button" class="pro-color-dot ${c === this._markupColor ? 'active' : ''}" data-color="${c}" style="background:${c}" onclick="ProTools.setMarkupColor('${c}', this)"></button>
            `).join('')}
          </div>
          <div class="pro-width-row">
            ${[{ l: 'Thin', v: 3 }, { l: 'Medium', v: 6 }, { l: 'Thick', v: 11 }].map((w) => `
              <button type="button" class="pro-width-btn ${w.v === 6 ? 'active' : ''}" data-width="${w.v}" onclick="ProTools.setMarkupWidth(${w.v}, this)">${w.l}</button>
            `).join('')}
          </div>
        </div>
        <div style="font-size:12px;color:#9aa0a6;text-align:center">
          बोटाने किंवा माऊसने लाल रंगात गोल/खूण करा — Apply केल्यावर Gemini Vision नेमक्या त्या भागाबद्दल सांगेल.
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    App.refreshIcons();

    const img = new Image();
    img.onload = () => {
      this._markupImg = img;
      this._initMarkupCanvas();
    };
    img.src = att.originalDataUrl || att.dataUrl;
  },

  _initMarkupCanvas() {
    const canvas = document.getElementById('pro-markup-canvas');
    const stage = document.getElementById('pro-markup-stage');
    const img = this._markupImg;
    if (!canvas || !stage || !img) return;

    const maxW = Math.max(240, stage.clientWidth - 20);
    const maxH = Math.max(240, stage.clientHeight - 20);
    const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
    const cssW = Math.round(img.naturalWidth * ratio);
    const cssH = Math.round(img.naturalHeight * ratio);

    canvas.width = cssW;
    canvas.height = cssH;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;

    const getPoint = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) / rect.width,
        y: (clientY - rect.top) / rect.height
      };
    };

    const startDraw = (e) => {
      e.preventDefault();
      this._markupDrawing = true;
      const pt = getPoint(e);
      this._markupCurrentStroke = {
        color: this._markupColor,
        widthRatio: this._markupWidth / canvas.width,
        points: [pt]
      };
      this._markupStrokes.push(this._markupCurrentStroke);
      this._redrawMarkupCanvas();
    };

    const moveDraw = (e) => {
      if (!this._markupDrawing || !this._markupCurrentStroke) return;
      e.preventDefault();
      this._markupCurrentStroke.points.push(getPoint(e));
      this._redrawMarkupCanvas();
    };

    const endDraw = (e) => {
      if (!this._markupDrawing) return;
      if (e) e.preventDefault();
      this._markupDrawing = false;
      this._markupCurrentStroke = null;
    };

    canvas.addEventListener('pointerdown', startDraw);
    canvas.addEventListener('pointermove', moveDraw);
    window.addEventListener('pointerup', endDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    canvas.addEventListener('touchend', endDraw, { passive: false });

    this._redrawMarkupCanvas();
  },

  _redrawMarkupCanvas(targetCanvas = null) {
    const canvas = targetCanvas || document.getElementById('pro-markup-canvas');
    const img = this._markupImg;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of this._markupStrokes) {
      if (!s.points || s.points.length === 0) continue;
      ctx.strokeStyle = s.color || '#ff3b30';
      ctx.fillStyle = s.color || '#ff3b30';
      ctx.lineWidth = Math.max(2, s.widthRatio * canvas.width);
      if (s.points.length === 1) {
        ctx.beginPath();
        ctx.arc(s.points[0].x * canvas.width, s.points[0].y * canvas.height, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.points[0].x * canvas.width, s.points[0].y * canvas.height);
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x * canvas.width, s.points[i].y * canvas.height);
        }
        ctx.stroke();
      }
    }
  },

  setMarkupColor(color, btn) {
    this._markupColor = color;
    document.querySelectorAll('.pro-color-dot').forEach((b) => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
  },

  setMarkupWidth(w, btn) {
    this._markupWidth = w;
    document.querySelectorAll('.pro-width-btn').forEach((b) => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
  },

  undoMarkupStroke() {
    this._markupStrokes.pop();
    this._redrawMarkupCanvas();
  },

  clearMarkupStrokes() {
    this._markupStrokes = [];
    this._redrawMarkupCanvas();
  },

  applyPhotoMarkup() {
    const att = (ChatUI.pendingAttachments || []).find((a) => a.id === this._markupAttId);
    const img = this._markupImg;
    if (!att || !img) return this.closePhotoMarkup();

    if (!att.originalDataUrl) att.originalDataUrl = att.dataUrl;

    const maxDim = 1600;
    const scale = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight, 1);
    const outCanvas = document.createElement('canvas');
    outCanvas.width = Math.round(img.naturalWidth * scale);
    outCanvas.height = Math.round(img.naturalHeight * scale);
    this._redrawMarkupCanvas(outCanvas);

    const outDataUrl = outCanvas.toDataURL('image/jpeg', 0.9);
    att.dataUrl = outDataUrl;
    att.base64 = outDataUrl.split(',')[1];
    att.mimeType = 'image/jpeg';
    att.annotated = this._markupStrokes.length > 0;

    this.closePhotoMarkup();
    ChatUI.render();

    const inp = document.getElementById('chat-input');
    if (inp && !inp.value.trim() && att.annotated) {
      inp.value = 'फोटोमध्ये लाल रंगाने खूण केलेल्या भागाबद्दल सविस्तर माहिती सांग.';
      ChatUI.autoGrow(inp);
    }
    App.toast(att.annotated ? '✓ फोटोवर खूण सेव्ह झाली! आता प्रश्न विचारा.' : 'फोटो अपडेट झाला.');
  },

  closePhotoMarkup() {
    this._markupOpen = false;
    this._markupDrawing = false;
    this._markupAttId = null;
    this._markupImg = null;
    document.getElementById('pro-markup-overlay')?.remove();
  },

  /* ==========================================================================
     3. VOICE MEMO & LECTURE SUMMARIZER
     ========================================================================== */
  openVoiceMemoModal() {
    App.closeAllSheets();
    this._injectStyles();
    this._vmOpen = true;
    this._vmUploadedFile = null;
    this._renderVoiceMemoModal();
  },

  _fmtSecs(total) {
    const s = Math.max(0, Math.floor(total || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  },

  _renderVoiceMemoModal() {
    if (!this._vmOpen) return;
    const sizeText = this._vmTotalBytes > 0 ? ChatUI._formatBytes(this._vmTotalBytes) : '0 KB';
    const statusLabel = this._vmRecording
      ? (this._vmPaused ? 'Paused (थांबवले आहे)' : 'Recording Live... (रेकॉर्डिंग सुरू)')
      : (this._vmChunks.length > 0 ? 'Recording Ready (तयार आहे)' : 'Ready to record long lecture or meeting');
    const dotClass = this._vmRecording ? (this._vmPaused ? 'paused' : 'live') : '';

    const recBody = `
      <div class="vm-timer-box">
        <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:6px">
          <span class="vm-status-dot ${dotClass}"></span>${statusLabel}
        </div>
        <div class="vm-timer-digits" id="vm-timer-digits">${this._fmtSecs(this._vmElapsedSec)}</div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:4px" id="vm-size-label">Audio size: ${sizeText}</div>
        <div class="vm-controls-row">
          ${!this._vmRecording ? `
            <button type="button" class="btn btn-primary" ${this._vmBusy ? 'disabled' : ''} onclick="ProTools.startVoiceMemo()">
              <i data-lucide="mic" style="width:16px;height:16px"></i> ${this._vmChunks.length > 0 ? 'Restart Recording' : 'Start Recording'}
            </button>
          ` : `
            <button type="button" class="btn btn-secondary" onclick="ProTools.togglePauseVoiceMemo()">
              <i data-lucide="${this._vmPaused ? 'play' : 'pause'}" style="width:16px;height:16px"></i> ${this._vmPaused ? 'Resume' : 'Pause'}
            </button>
            <button type="button" class="btn btn-primary" style="background:#ea4335;color:#fff" onclick="ProTools.stopAndSummarizeVoiceMemo()">
              <i data-lucide="square" style="width:15px;height:15px"></i> Stop &amp; Summarize
            </button>
          `}
        </div>
      </div>
    `;

    const uploadBody = `
      <div class="vm-timer-box" style="padding:16px">
        <div style="font-size:13px;color:var(--text-secondary);margin-bottom:10px">
          आधीच रेकॉर्ड केलेलं भाषण, मीटिंग किंवा लेक्चर ऑडिओ फाईल (MP3, M4A, WAV, OGG, WEBM) निवडा:
        </div>
        <input type="file" id="vm-audio-file-input" accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm,.aac" class="hidden" onchange="ProTools.onVoiceMemoFilePicked(this.files)" />
        <button type="button" class="btn btn-secondary" onclick="document.getElementById('vm-audio-file-input').click()">
          <i data-lucide="upload" style="width:15px;height:15px"></i> Select Audio File
        </button>
        ${this._vmUploadedFile ? `
          <div style="margin-top:10px;font-size:12.5px;color:var(--accent)">
            🎵 ${MD.escapeHtml(this._vmUploadedFile.name)} (${ChatUI._formatBytes(this._vmUploadedFile.size)})
          </div>
          <div style="margin-top:10px">
            <button type="button" class="btn btn-primary btn-block" ${this._vmBusy ? 'disabled' : ''} onclick="ProTools.summarizeUploadedAudio()">
              ✨ Summarize Audio into Notes
            </button>
          </div>
        ` : ''}
      </div>
    `;

    App.openModal('🎙️ Voice Memo & Lecture Summarizer', `
      <div class="or-seg">
        <button type="button" class="or-seg-btn ${this._vmTab === 'record' ? 'active' : ''}" onclick="ProTools.setVoiceMemoTab('record')">🎙️ Live Record</button>
        <button type="button" class="or-seg-btn ${this._vmTab === 'upload' ? 'active' : ''}" onclick="ProTools.setVoiceMemoTab('upload')">📁 Upload Audio</button>
      </div>

      ${this._vmTab === 'record' ? recBody : uploadBody}

      <div class="field">
        <label>Output Format (नोट्सचा प्रकार)</label>
        <select id="vm-mode-select" class="input" onchange="ProTools._vmMode = this.value">
          <option value="marathi_notes" ${this._vmMode === 'marathi_notes' ? 'selected' : ''}>मराठी मुद्देसूद नोट्स + Action Items (शिफारस)</option>
          <option value="english_notes" ${this._vmMode === 'english_notes' ? 'selected' : ''}>English Structured Notes + Action Items</option>
          <option value="full_transcript" ${this._vmMode === 'full_transcript' ? 'selected' : ''}>पूर्ण संभाषण (Transcript) + मराठी सारांश</option>
        </select>
      </div>
      <div style="font-size:11.5px;color:var(--text-muted);line-height:1.45">
        टीप: मोठ्या लाँग रेकॉर्डिंगसाठी (6 MB पेक्षा जास्त) Cherry आपोआप Gemini Files API वापरते, त्यामुळे लांब भाषणेही सहज प्रोसेस होतात.
      </div>
    `);
  },

  setVoiceMemoTab(tab) {
    if (this._vmRecording) return App.toast('आधी चालू रेकॉर्डिंग थांबवा.');
    this._vmTab = tab;
    this._renderVoiceMemoModal();
  },

  async startVoiceMemo() {
    if (Store.state.api.provider === 'openrouter') {
      return App.toast('ऑडिओ समरायझरसाठी वरच्या ⚡ बटणावरून Gemini API निवडा.');
    }
    const ok = await ChatUI.ensureMicPermission();
    if (!ok) return;

    try {
      this._cleanupVoiceMemoRecorder();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this._vmStream = stream;
      const mime = ChatUI._pickAudioMime();
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      this._vmRecorder = mr;
      this._vmChunks = [];
      this._vmElapsedSec = 0;
      this._vmTotalBytes = 0;
      this._vmRecording = true;
      this._vmPaused = false;

      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this._vmChunks.push(ev.data);
          this._vmTotalBytes += ev.data.size;
          const sz = document.getElementById('vm-size-label');
          if (sz) sz.textContent = `Audio size: ${ChatUI._formatBytes(this._vmTotalBytes)}`;
        }
      };

      mr.start(1000);
      this._vmTimerId = setInterval(() => {
        if (!this._vmPaused && this._vmRecording) {
          this._vmElapsedSec += 1;
          const el = document.getElementById('vm-timer-digits');
          if (el) el.textContent = this._fmtSecs(this._vmElapsedSec);
        }
      }, 1000);

      this._renderVoiceMemoModal();
    } catch (err) {
      this._cleanupVoiceMemoRecorder();
      App.toast(`रेकॉर्डिंग सुरू करता आले नाही: ${err.message}`, 4000);
    }
  },

  togglePauseVoiceMemo() {
    if (!this._vmRecorder || !this._vmRecording) return;
    try {
      if (this._vmPaused) {
        if (typeof this._vmRecorder.resume === 'function') this._vmRecorder.resume();
        this._vmPaused = false;
      } else {
        if (typeof this._vmRecorder.pause === 'function') this._vmRecorder.pause();
        this._vmPaused = true;
      }
      this._renderVoiceMemoModal();
    } catch (_) {
      App.toast('या ब्राउझरमध्ये Pause समर्थित नाही — थेट Stop & Summarize वापरा.');
    }
  },

  async stopAndSummarizeVoiceMemo() {
    if (!this._vmRecorder || !this._vmRecording) return;
    const mr = this._vmRecorder;
    const duration = Math.max(1, this._vmElapsedSec);
    this._vmBusy = true;

    const audioBlob = await new Promise((resolve) => {
      mr.onstop = () => {
        const type = mr.mimeType || this._vmChunks[0]?.type || 'audio/webm';
        resolve(new Blob(this._vmChunks, { type }));
      };
      try { mr.stop(); } catch (_) { resolve(new Blob(this._vmChunks, { type: 'audio/webm' })); }
    });

    this._cleanupVoiceMemoRecorder();
    this._vmBusy = false;

    if (!audioBlob || audioBlob.size < 800) {
      App.toast('ऑडिओ खूपच छोटा आहे. पुन्हा प्रयत्न करा.');
      this._renderVoiceMemoModal();
      return;
    }

    const ext = (audioBlob.type || '').includes('mp4') ? 'm4a' : ((audioBlob.type || '').includes('ogg') ? 'ogg' : 'webm');
    const file = new File([audioBlob], `voice-memo-${this._fmtSecs(duration).replace(/:/g, '-')}.${ext}`, {
      type: (audioBlob.type || 'audio/webm').split(';')[0]
    });
    await this._dispatchAudioSummaryToChat(file, `🎙️ Voice Memo (${this._fmtSecs(duration)})`);
  },

  onVoiceMemoFilePicked(files) {
    if (!files || !files.length) return;
    this._vmUploadedFile = files[0];
    this._renderVoiceMemoModal();
  },

  async summarizeUploadedAudio() {
    if (!this._vmUploadedFile) return;
    const file = this._vmUploadedFile;
    await this._dispatchAudioSummaryToChat(file, `🎙️ Audio Lecture: ${file.name}`);
  },

  async _dispatchAudioSummaryToChat(file, displayTitle) {
    if (Store.state.api.provider === 'openrouter') {
      return App.toast('ऑडिओ समरायझरसाठी Gemini API आवश्यक आहे.');
    }
    const mode = this._vmMode || 'marathi_notes';
    const promptMap = {
      marathi_notes: `${displayTitle}\nया संपूर्ण ऑडिओ/संभाषणाचे काळजीपूर्वक ऐकून नैसर्गिक देवनागरी मराठीत खालीलप्रमाणे मुद्देसूद नोट्स तयार कर:\n1. **📌 मुख्य सारांश (Summary)**\n2. **📝 महत्त्वाचे मुद्दे (Key Points)**\n3. **✅ कृती यादी (Action Items / पुढील कामे)**\n4. **📅 महत्त्वाच्या तारखा, रक्कम किंवा निर्णय**`,
      english_notes: `${displayTitle}\nListen carefully to this entire audio recording and produce clean, structured notes:\n1. **Executive Summary**\n2. **Key Discussion Points**\n3. **Action Items & Owners**\n4. **Important Dates, Figures & Decisions**`,
      full_transcript: `${displayTitle}\nया ऑडिओचे आधी अचूक ट्रान्सक्रिप्ट (Transcript) दे आणि त्यानंतर मराठीत मुद्देसूद सारांश व Action Items तयार कर.`
    };

    this.closeVoiceMemoModal();
    App.navigate('chat');

    const LARGE_LIMIT = 6 * 1024 * 1024;
    if (file.size > LARGE_LIMIT) {
      ChatUI.pendingAttachments.push({
        id: Store.uid('att'),
        name: file.name,
        kind: 'large',
        mimeType: file.type || 'audio/webm',
        sizeLabel: ChatUI._formatBytes(file.size),
        fileObj: file
      });
    } else {
      const b64 = await ChatUI._blobToBase64(file);
      ChatUI.pendingAttachments.push({
        id: Store.uid('att'),
        name: file.name,
        kind: 'pdf',
        mimeType: (file.type || 'audio/webm').split(';')[0],
        base64: b64,
        sizeLabel: ChatUI._formatBytes(file.size)
      });
    }

    ChatUI.render();
    await ChatUI.sendMessage(promptMap[mode] || promptMap.marathi_notes);
  },

  _cleanupVoiceMemoRecorder() {
    this._vmRecording = false;
    this._vmPaused = false;
    if (this._vmTimerId) { clearInterval(this._vmTimerId); this._vmTimerId = null; }
    if (this._vmStream) {
      try { this._vmStream.getTracks().forEach((t) => t.stop()); } catch (_) {}
      this._vmStream = null;
    }
    this._vmRecorder = null;
  },

  closeVoiceMemoModal() {
    this._cleanupVoiceMemoRecorder();
    this._vmOpen = false;
    this._vmChunks = [];
    this._vmElapsedSec = 0;
    this._vmTotalBytes = 0;
    App.closeModal();
  },

  /* ==========================================================================
     4. DOCUMENT & FORM HELPER
     ========================================================================== */
  openDocFormModal() {
    App.closeAllSheets();
    this._injectStyles();
    this._docFiles = [];
    this._docMode = 'both';
    this._renderDocFormModal();
  },

  _renderDocFormModal() {
    const filePills = this._docFiles.length === 0
      ? `<div style="font-size:12.5px;color:var(--text-muted);padding:10px;border:1px dashed var(--border-subtle);border-radius:12px;text-align:center">अजून कोणताही फोटो किंवा PDF निवडलेला नाही.</div>`
      : `<div class="doc-file-strip">
          ${this._docFiles.map((f) => `
            <span class="doc-file-pill">
              ${f.kind === 'image' && f.dataUrl ? `<img src="${f.dataUrl}" alt="">` : `<i data-lucide="file-text" style="width:15px;height:15px;color:#f28b82"></i>`}
              <span>${MD.escapeHtml(f.name)}</span>
              <button type="button" style="background:none;border:none;color:var(--danger);cursor:pointer;font-weight:700" onclick="ProTools.removeDocHelperFile('${f.id}')">&times;</button>
            </span>
          `).join('')}
        </div>`;

    App.openModal('📄 Document & Form Helper', `
      <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:10px;line-height:1.45">
        अर्ज, पावती, बिल, सरकारी फॉर्म किंवा PDF स्कॅन करा — Cherry त्यातील डेटा तक्त्यात (Table) काढेल आणि अर्ज कसा भरायचा ते सोप्या मराठीत सांगेल.
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px">
        <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('doc-helper-cam').click()">📷 Camera</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('doc-helper-img').click()">🖼️ Gallery</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('doc-helper-pdf').click()">📄 PDF / Doc</button>
      </div>
      <input type="file" id="doc-helper-cam" accept="image/*" capture="environment" class="hidden" onchange="ProTools.onDocHelperFiles(this.files)" />
      <input type="file" id="doc-helper-img" accept="image/*" multiple class="hidden" onchange="ProTools.onDocHelperFiles(this.files)" />
      <input type="file" id="doc-helper-pdf" accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*" multiple class="hidden" onchange="ProTools.onDocHelperFiles(this.files)" />

      ${filePills}

      <div class="doc-mode-grid">
        <button type="button" class="doc-mode-opt ${this._docMode === 'both' ? 'active' : ''}" onclick="ProTools.setDocHelperMode('both')">
          <span>📋</span>
          <div>
            <div style="font-size:13.5px;font-weight:600">डेटा तक्ता (Table) + अर्ज भरण्याची माहिती</div>
            <div style="font-size:11.5px;color:var(--text-secondary)">सर्व माहिती तक्त्यात काढा आणि फॉर्म भरण्याच्या स्टेप्स सांगा</div>
          </div>
        </button>
        <button type="button" class="doc-mode-opt ${this._docMode === 'table' ? 'active' : ''}" onclick="ProTools.setDocHelperMode('table')">
          <span>📊</span>
          <div>
            <div style="font-size:13.5px;font-weight:600">फक्त डेटा तक्त्यात (Table) काढा</div>
            <div style="font-size:11.5px;color:var(--text-secondary)">बिले, पावत्या, याद्या किंवा तक्त्यांचा अचूक डेटा एक्सट्रॅक्ट करा</div>
          </div>
        </button>
        <button type="button" class="doc-mode-opt ${this._docMode === 'form' ? 'active' : ''}" onclick="ProTools.setDocHelperMode('form')">
          <span>✍️</span>
          <div>
            <div style="font-size:13.5px;font-weight:600">अर्ज भरण्याची स्टेप-बाय-स्टेप मदत</div>
            <div style="font-size:11.5px;color:var(--text-secondary)">प्रत्येक रकान्यात काय लिहायचे, आवश्यक कागदपत्रे व चुका टाळण्याच्या टिप्स</div>
          </div>
        </button>
      </div>

      <div class="field">
        <label>खास सूचना / प्रश्न (ऐच्छिक)</label>
        <input id="doc-helper-note" class="input" placeholder="उदा. फक्त रक्कम व तारखा काढ, किंवा हा अर्ज कुठे जमा करायचा सांग" />
      </div>

      <button type="button" class="btn btn-primary btn-block" onclick="ProTools.runDocFormHelper()">
        ✨ Scan &amp; Analyze Document
      </button>
    `);
  },

  setDocHelperMode(mode) {
    this._docMode = mode;
    this._renderDocFormModal();
  },

  onDocHelperFiles(files) {
    if (!files || !files.length) return;
    Array.from(files).forEach((file) => {
      const lower = (file.name || '').toLowerCase();
      const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
      const isImg = (file.type || '').startsWith('image/') || /\.(png|jpg|jpeg|webp)$/.test(lower);

      if (file.size > 8 * 1024 * 1024) {
        this._docFiles.push({
          id: Store.uid('df'),
          name: file.name,
          kind: 'large',
          mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
          sizeLabel: ChatUI._formatBytes(file.size),
          fileObj: file
        });
        this._renderDocFormModal();
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        this._docFiles.push({
          id: Store.uid('df'),
          name: file.name,
          kind: isImg ? 'image' : 'pdf',
          mimeType: file.type || (isPdf ? 'application/pdf' : 'image/jpeg'),
          dataUrl: isImg ? dataUrl : null,
          base64: String(dataUrl).split(',')[1],
          sizeLabel: ChatUI._formatBytes(file.size)
        });
        this._renderDocFormModal();
      };
      reader.readAsDataURL(file);
    });
  },

  removeDocHelperFile(id) {
    this._docFiles = this._docFiles.filter((f) => f.id !== id);
    this._renderDocFormModal();
  },

  async runDocFormHelper() {
    if (this._docFiles.length === 0) {
      return App.toast('आधी किमान एक फोटो किंवा PDF निवडा.');
    }
    const extraNote = (document.getElementById('doc-helper-note')?.value || '').trim();
    const prompts = {
      both: `या दस्तऐवजाचे / अर्जाचे बारकाईने स्कॅन करून देवनागरी मराठीत खालीलप्रमाणे उत्तर दे:\n1. **📊 डेटा तक्ता (Extracted Data Table):** कागदपत्रातील सर्व महत्त्वाची माहिती, फील्ड्स, तारखा, क्रमांक आणि रकमा स्वच्छ Markdown Table मध्ये काढ (अस्पष्ट मजकूर असल्यास [अस्पष्ट] असे लिही, अंदाज बांधू नकोस).\n2. **✍️ अर्ज भरण्याची स्टेप-बाय-स्टेप मार्गदर्शिका:** प्रत्येक रकान्यात (Field) नेमके काय भरायचे, कोणती कागदपत्रे जोडावी लागतील, आणि सामान्य चुका कशा टाळाव्यात ते क्रमांकाने समजावून सांग.`,
      table: `या दस्तऐवजातील / फोटोमधील सर्व डेटा अचूकपणे वाचून स्वच्छ Markdown तक्त्यात (Table) काढ. प्रत्येक कॉलम स्पष्ट ठेव, संख्या व तारखा जशाच्या तशा अचूक घे आणि शेवटी महत्त्वाचा सारांश दे.`,
      form: `हा अर्ज / फॉर्म काळजीपूर्वक वाचून सोप्या देवनागरी मराठीत समजावून सांग:\n1. हा अर्ज कशासाठी आहे?\n2. प्रत्येक रकान्यात (Field-by-Field) नेमकी कोणती माहिती भरायची?\n3. या अर्जासोबत कोणती कागदपत्रे (Documents Checklist) जोडावी लागतील?\n4. अर्ज भरताना व जमा करताना कोणत्या चुका टाळाव्यात?`
    };

    let finalPrompt = prompts[this._docMode] || prompts.both;
    if (extraNote) finalPrompt += `\n\nविशेष सूचना: ${extraNote}`;

    const filesToAttach = [...this._docFiles];
    this._docFiles = [];
    App.closeModal();
    App.navigate('chat');

    for (const f of filesToAttach) {
      ChatUI.pendingAttachments.push({ ...f, id: Store.uid('att') });
    }
    ChatUI.render();
    await ChatUI.sendMessage(finalPrompt);
  },

  /* ==========================================================================
     5. OFFLINE VAULT (BOOKMARK & CACHE IN INDEXEDDB)
     ========================================================================== */
  async saveChatMsgOffline(idx, btnEl = null) {
    const chat = ChatUI.getActiveChat();
    const msg = chat?.messages?.[idx];
    if (!msg || !msg.text) return App.toast('सेव्ह करण्यासाठी उत्तर सापडले नाही.');

    const prevUser = idx > 0 && chat.messages[idx - 1]?.role === 'user' ? chat.messages[idx - 1].text : '';
    const msgKey = `chat_${chat.id}_${msg.id || idx}`;
    const title = (prevUser || chat.title || msg.text).replace(/[#*`>\n]+/g, ' ').trim().slice(0, 65) || 'Saved Response';

    await this._saveVaultRecord({
      id: Store.uid('vault'),
      sourceMsgKey: msgKey,
      title,
      question: prevUser,
      answer: msg.text,
      source: 'Chat',
      sourceName: chat.title || 'Cherry Chat',
      savedAt: Date.now()
    }, btnEl);
  },

  async saveNotebookMsgOffline(nbId, idx, btnEl = null) {
    const nb = (Store.state.notebooks || []).find((n) => n.id === nbId);
    const msg = nb?.messages?.[idx];
    if (!msg || !msg.text) return App.toast('सेव्ह करण्यासाठी उत्तर सापडले नाही.');

    const prevUser = idx > 0 && nb.messages[idx - 1]?.role === 'user' ? nb.messages[idx - 1].text : '';
    const msgKey = `nb_${nb.id}_${idx}`;
    const title = (prevUser || nb.title || msg.text).replace(/[#*`>\n]+/g, ' ').trim().slice(0, 65);

    await this._saveVaultRecord({
      id: Store.uid('vault'),
      sourceMsgKey: msgKey,
      title,
      question: prevUser,
      answer: msg.text,
      source: 'Notebook',
      sourceName: nb.title || 'Notebook',
      savedAt: Date.now()
    }, btnEl);
  },

  async saveStudioItemOffline(nbId, studioKey, btnEl = null) {
    const nb = (Store.state.notebooks || []).find((n) => n.id === nbId);
    const item = nb?.studio?.[studioKey];
    if (!item || !item.content) return App.toast('सेव्ह करण्यासाठी मजकूर नाही.');

    const msgKey = `studio_${nb.id}_${studioKey}`;
    await this._saveVaultRecord({
      id: Store.uid('vault'),
      sourceMsgKey: msgKey,
      title: `${item.title} — ${nb.title}`,
      question: `${item.title} generated from Notebook "${nb.title}"`,
      answer: item.content,
      source: 'Studio',
      sourceName: nb.title || 'Notebook Studio',
      savedAt: Date.now()
    }, btnEl);
  },

  async _saveVaultRecord(record, btnEl = null) {
    try {
      const existing = this._vaultItems.find((x) => x.sourceMsgKey && x.sourceMsgKey === record.sourceMsgKey);
      if (existing) {
        record.id = existing.id;
      }
      await MediaDB.put('vault', record);
      await this._loadVaultIndex();
      if (btnEl) btnEl.classList.add('bookmarked');
      App.toast('✓ Offline Vault मध्ये सेव्ह झाले — इंटरनेट नसतानाही वाचता येईल!');
    } catch (err) {
      App.toast(`Offline सेव्ह एरर: ${err.message}`, 3500);
    }
  },

  async renderVault() {
    this._injectStyles();
    const pane = document.getElementById('view-vault');
    if (!pane) return;

    await this._loadVaultIndex();

    if (this._vaultActiveId) {
      const item = this._vaultItems.find((x) => x.id === this._vaultActiveId);
      if (item) {
        this._renderVaultDetail(pane, item);
        return;
      }
      this._vaultActiveId = null;
    }

    const q = (this._vaultSearch || '').trim().toLowerCase();
    const filtered = q
      ? this._vaultItems.filter((x) =>
          (x.title || '').toLowerCase().includes(q) ||
          (x.question || '').toLowerCase().includes(q) ||
          (x.answer || '').toLowerCase().includes(q) ||
          (x.sourceName || '').toLowerCase().includes(q)
        )
      : this._vaultItems;

    const listHtml = filtered.length === 0
      ? `<div class="card" style="text-align:center;padding:30px 16px;color:var(--text-secondary)">
           <i data-lucide="bookmark-check" style="width:32px;height:32px;color:var(--accent);margin-bottom:10px"></i>
           <div style="font-size:15px;font-weight:600;color:var(--text-primary);margin-bottom:6px">
             ${q ? 'या शोधासाठी कोणतेही सेव्ह केलेले उत्तर सापडले नाही' : 'Offline Vault अजून रिकामा आहे'}
           </div>
           <div style="font-size:13px;line-height:1.5">
             चॅट किंवा नोटबुकमधील कोणत्याही उत्तराखालील <strong>Save Offline (Bookmark)</strong> बटणावर टॅप करा — ते येथे कायमचे सेव्ह होऊन इंटरनेट नसतानाही वाचता येईल.
           </div>
         </div>`
      : filtered.map((item) => {
          const dt = new Date(item.savedAt || Date.now()).toLocaleString([], {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
          });
          const snippet = (item.answer || '').replace(/[#*`>_~]+/g, ' ').replace(/\s+/g, ' ').trim();
          return `
            <div class="vault-card" onclick="ProTools.openVaultItem('${item.id}')">
              <div class="vault-card-head">
                <div class="vault-card-title">${MD.escapeHtml(item.title)}</div>
                <span class="vault-badge">${MD.escapeHtml(item.source || 'Chat')}</span>
              </div>
              <div class="vault-card-meta">
                <span>${MD.escapeHtml(dt)}</span>
                ${item.sourceName ? `<span>&bull; ${MD.escapeHtml(item.sourceName)}</span>` : ''}
              </div>
              <div class="vault-card-snippet">${MD.escapeHtml(snippet)}</div>
              <div class="vault-card-actions" onclick="event.stopPropagation()">
                <button type="button" class="btn btn-secondary btn-sm" onclick="ProTools.openVaultItem('${item.id}')">Read</button>
                <button type="button" class="btn btn-secondary btn-sm tts-btn" onclick="Voice.speak(decodeURIComponent('${encodeURIComponent(item.answer || '')}'), 'vault_${item.id}', this)">Listen</button>
                <button type="button" class="btn btn-secondary btn-sm" onclick="ChatUI.copyMsg('${encodeURIComponent(item.answer || '')}')">Copy</button>
                <button type="button" class="btn btn-secondary btn-sm" style="color:var(--danger)" onclick="ProTools.deleteVaultItem('${item.id}')">Delete</button>
              </div>
            </div>
          `;
        }).join('');

    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button type="button" class="icon-btn" onclick="App.openSidebar()"><i data-lucide="menu"></i></button>
          <button type="button" class="icon-btn auto-back-btn" title="Back" onclick="App.goBack()"><i data-lucide="arrow-left"></i></button>
          <span class="top-bar-title">Saved / Offline</span>
        </div>
        <div class="top-bar-right">
          <span class="vault-status-pill">⚡ ${this._vaultItems.length} Offline</span>
        </div>
      </header>
      <div class="page-scroll">
        <div style="margin-bottom:12px">
          <input
            type="text"
            class="input"
            placeholder="सेव्ह केलेली उत्तरे शोधा (Search offline)..."
            value="${MD.escapeHtml(this._vaultSearch)}"
            oninput="ProTools.onVaultSearch(this.value)"
          />
        </div>
        ${listHtml}
      </div>
    `;
    App.refreshIcons();
  },

  _renderVaultDetail(pane, item) {
    const dt = new Date(item.savedAt || Date.now()).toLocaleString();
    pane.innerHTML = `
      <header class="top-bar">
        <div class="top-bar-left">
          <button type="button" class="icon-btn auto-back-btn" title="Back" onclick="ProTools.closeVaultItem()"><i data-lucide="arrow-left"></i></button>
          <span class="top-bar-title" style="max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${MD.escapeHtml(item.title)}</span>
        </div>
        <div class="top-bar-right" style="display:flex;gap:4px">
          <button type="button" class="icon-btn tts-btn" title="Read aloud" onclick="Voice.speak(decodeURIComponent('${encodeURIComponent(item.answer || '')}'), 'vault_detail_${item.id}', this)">
            <i data-lucide="volume-2"></i>
          </button>
          <button type="button" class="icon-btn" title="Copy" onclick="ChatUI.copyMsg('${encodeURIComponent(item.answer || '')}')">
            <i data-lucide="copy"></i>
          </button>
          <button type="button" class="icon-btn" title="Download Markdown" onclick="ProTools.exportVaultItem('${item.id}')">
            <i data-lucide="download"></i>
          </button>
        </div>
      </header>
      <div class="page-scroll">
        <div class="card" style="margin-bottom:12px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
            <span class="vault-badge">${MD.escapeHtml(item.source || 'Chat')} • ${MD.escapeHtml(item.sourceName || '')}</span>
            <span style="font-size:11.5px;color:var(--text-secondary)">${MD.escapeHtml(dt)}</span>
          </div>
          ${item.question ? `<div style="font-size:13.5px;font-weight:600;color:var(--text-primary);padding-top:6px;border-top:1px solid var(--border-subtle)">प्रश्न: ${MD.escapeHtml(item.question)}</div>` : ''}
        </div>
        <div class="card">
          <div class="ai-body">${MD.render(item.answer || '')}</div>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">
          <button type="button" class="btn btn-secondary btn-sm" style="color:var(--danger)" onclick="ProTools.deleteVaultItem('${item.id}')">Delete from Vault</button>
        </div>
      </div>
    `;
    App.refreshIcons();
  },

  onVaultSearch(val) {
    this._vaultSearch = val || '';
    this.renderVault();
  },

  openVaultItem(id) {
    this._vaultActiveId = id;
    this.renderVault();
  },

  closeVaultItem() {
    this._vaultActiveId = null;
    this.renderVault();
  },

  async deleteVaultItem(id) {
    if (!confirm('हे सेव्ह केलेले उत्तर Offline Vault मधून काढायचे का?')) return;
    try {
      await MediaDB.del('vault', id);
      if (this._vaultActiveId === id) this._vaultActiveId = null;
      await this._loadVaultIndex();
      this.renderVault();
      App.toast('Offline Vault मधून काढले.');
    } catch (err) {
      App.toast(`Delete error: ${err.message}`);
    }
  },

  exportVaultItem(id) {
    const item = this._vaultItems.find((x) => x.id === id);
    if (!item) return;
    const md = `# ${item.title}\n\n> Saved: ${new Date(item.savedAt || Date.now()).toLocaleString()} | Source: ${item.source} (${item.sourceName || ''})\n\n${item.question ? `**Question:** ${item.question}\n\n---\n\n` : ''}${item.answer || ''}\n`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(item.title || 'offline-note').replace(/[^a-zA-Z0-9\u0900-\u097F_-]+/g, '_').slice(0, 40)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    App.toast('✓ Markdown (.md) डाऊनलोड झाले.');
  }
};
