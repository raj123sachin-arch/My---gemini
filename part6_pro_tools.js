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
        color: #c8dcff !important;
        transition: transform 0.16s ease, opacity 0.16s ease;
      }
      [data-theme="light"] .magic-enhance-btn {
        color: #1a73e8 !important;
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
      /* v35: Live Usage Strip, Auto-Persona Badge, Instant Table Chart/CSV, Official NotebookLM Pill */
      .ai-usage-strip {
        display: inline-flex; align-items: center; gap: 7px; flex-wrap: wrap;
        margin: 8px 0 4px; padding: 3px 9px; border-radius: 999px;
        background: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.09);
        font-size: 11px; color: var(--text-secondary); cursor: pointer;
      }
      [data-theme="light"] .ai-usage-strip {
        background: rgba(0,0,0,0.04); border-color: rgba(0,0,0,0.09);
      }
      .ai-usage-cost { font-weight: 700; color: var(--accent, #8ab4f8); }
      .ai-usage-cost.free { color: #81c995; }

      .auto-persona-pill {
        display: inline-flex; align-items: center; gap: 4px; margin-left: 6px;
        padding: 2px 8px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
        background: rgba(197, 138, 249, 0.14); color: #c58af9;
        border: 1px solid rgba(197, 138, 249, 0.3);
      }
      [data-theme="light"] .auto-persona-pill { color: #6a1b9a; }

      .nb-official-btn {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 5px 10px; border-radius: 999px; text-decoration: none;
        font-size: 11px; font-weight: 600; white-space: nowrap;
        background: linear-gradient(135deg, rgba(66,133,244,0.22), rgba(138,180,248,0.16));
        color: #a8c7fa; border: 1px solid rgba(138,180,248,0.42);
      }
      [data-theme="light"] .nb-official-btn { color: #1a73e8; background: rgba(26,115,232,0.1); border-color: rgba(26,115,232,0.35); }
      .nb-costsaver-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 6px 14px; font-size: 11.5px; color: var(--text-secondary);
        background: rgba(129, 201, 149, 0.09); border-bottom: 1px solid rgba(129, 201, 149, 0.22);
      }
      .nb-costsaver-bar button {
        background: rgba(129, 201, 149, 0.18); color: #81c995; border: 1px solid rgba(129, 201, 149, 0.38);
        border-radius: 999px; padding: 2px 9px; font-size: 11px; font-weight: 600; cursor: pointer;
      }
      [data-theme="light"] .nb-costsaver-bar button { color: #137333; }

      .cherry-table-wrap {
        margin: 10px 0; border-radius: 12px; overflow: hidden;
        border: 1px solid var(--border-subtle, rgba(255,255,255,0.12));
        background: rgba(255,255,255,0.02);
      }
      .cherry-table-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        padding: 7px 10px; background: rgba(138,180,248,0.08);
        border-bottom: 1px solid var(--border-subtle, rgba(255,255,255,0.1));
        font-size: 12px; font-weight: 600;
      }
      .cherry-table-actions { display: flex; gap: 6px; flex-wrap: wrap; }
      .cherry-table-scroll { overflow-x: auto; }
      .cherry-table-scroll table { margin: 0 !important; border: none !important; width: 100%; }
      .cherry-table-chart-slot { padding: 0 10px; }
      .cherry-inline-tbl-chart {
        margin: 10px 0; padding: 10px; border-radius: 12px;
        background: rgba(255,255,255,0.03); border: 1px solid rgba(138,180,248,0.25);
      }
      .cherry-inline-tbl-chart-head {
        display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; margin-bottom: 8px;
      }
      /* v37: WhatsApp Group Chat Bubble UI for @Council Multi-Agent Mode */
      .wa-council-wrap {
        display: flex; flex-direction: column; gap: 10px; margin-top: 4px;
      }
      .wa-council-header {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        padding: 7px 11px; border-radius: 12px;
        background: rgba(197, 138, 249, 0.11); border: 1px solid rgba(197, 138, 249, 0.28);
        font-size: 11.5px; color: var(--text-secondary);
      }
      .wa-council-header strong { color: var(--text-primary); font-size: 12.5px; }
      .wa-bubble {
        position: relative; padding: 11px 13px; border-radius: 4px 16px 16px 16px;
        background: rgba(255, 255, 255, 0.045);
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-left: 4px solid var(--agent-color, #4c8df6);
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.18);
        animation: waPopIn 0.22s ease-out;
      }
      [data-theme="light"] .wa-bubble {
        background: #f4f6f9; border-color: rgba(0, 0, 0, 0.08);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
      }
      @keyframes waPopIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
      .wa-bubble-head {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        margin-bottom: 6px; flex-wrap: wrap;
      }
      .wa-agent-id { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .wa-agent-name { font-size: 13.5px; font-weight: 700; color: var(--agent-color, #8ab4f8); }
      .wa-agent-role {
        font-size: 10.5px; font-weight: 600; padding: 2px 7px; border-radius: 999px;
        background: rgba(255, 255, 255, 0.07); color: var(--text-secondary);
      }
      [data-theme="light"] .wa-agent-role { background: rgba(0, 0, 0, 0.06); }
      .wa-agent-model { font-size: 10.5px; color: var(--text-muted); font-family: monospace; }
      .wa-bubble-body { font-size: 14px; line-height: 1.55; }
      .wa-bubble-body p:first-child { margin-top: 0; }
      .wa-bubble-body p:last-child { margin-bottom: 0; }
      .wa-bubble-foot {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        margin-top: 8px; padding-top: 6px; border-top: 1px dashed rgba(255, 255, 255, 0.08);
        font-size: 10.5px; color: var(--text-muted);
      }
      [data-theme="light"] .wa-bubble-foot { border-top-color: rgba(0, 0, 0, 0.08); }
      .wa-bubble-mini-btns { display: flex; gap: 6px; }
      .wa-bubble-mini-btns button {
        background: none; border: none; color: var(--text-secondary); font-size: 11px;
        cursor: pointer; padding: 2px 6px; border-radius: 6px;
      }
      .wa-bubble-mini-btns button:hover { background: rgba(255,255,255,0.08); color: var(--text-primary); }
      .wa-fallback-note {
        margin-top: 6px; font-size: 11px; color: #fbbc04; opacity: 0.9;
      }
      .wa-typing-bubble {
        display: inline-flex; align-items: center; gap: 9px; align-self: flex-start;
        padding: 9px 14px; border-radius: 4px 16px 16px 16px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-left: 4px solid var(--agent-color, #8ab4f8);
        font-size: 12.5px; font-weight: 600; color: var(--text-primary);
      }
      [data-theme="light"] .wa-typing-bubble { background: #eef2f7; border-color: rgba(0,0,0,0.08); }
      .wa-typing-dots { display: inline-flex; gap: 3px; align-items: center; }
      .wa-typing-dots span {
        width: 6px; height: 6px; border-radius: 50%; background: var(--agent-color, #8ab4f8);
        animation: waBounce 1.1s infinite ease-in-out both;
      }
      .wa-typing-dots span:nth-child(2) { animation-delay: 0.16s; }
      .wa-typing-dots span:nth-child(3) { animation-delay: 0.32s; }
      @keyframes waBounce { 0%, 80%, 100% { transform: scale(0.55); opacity: 0.4; } 40% { transform: scale(1); opacity: 1; } }

      .wa-verdict-card {
        margin-top: 4px; padding: 14px 15px; border-radius: 16px;
        background: linear-gradient(145deg, rgba(253, 214, 99, 0.13), rgba(138, 180, 248, 0.09));
        border: 1.5px solid rgba(253, 214, 99, 0.45);
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.22);
        animation: waPopIn 0.25s ease-out;
      }
      [data-theme="light"] .wa-verdict-card {
        background: linear-gradient(145deg, rgba(253, 214, 99, 0.18), rgba(26, 115, 232, 0.06));
        border-color: rgba(217, 154, 0, 0.55);
      }
      .wa-verdict-head {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        margin-bottom: 8px; padding-bottom: 7px; border-bottom: 1px solid rgba(253, 214, 99, 0.28);
        flex-wrap: wrap;
      }
      .wa-verdict-title { font-size: 14.5px; font-weight: 700; color: #fdd663; display: flex; align-items: center; gap: 6px; }
      [data-theme="light"] .wa-verdict-title { color: #9a6700; }
      .wa-verdict-foot {
        margin-top: 10px; padding-top: 7px; border-top: 1px dashed rgba(253, 214, 99, 0.25);
        font-size: 11.5px; color: var(--text-secondary);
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
          बोटाने किंवा माऊसने लाल रंगात गोल/खूण करा — Apply केल्यावर Lavanya AI नेमक्या त्या भागाबद्दल सांगेल.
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
        टीप: मोठ्या लाँग रेकॉर्डिंगसाठी (6 MB पेक्षा जास्त) Lavanya आपोआप Gemini Files API वापरते, त्यामुळे लांब भाषणेही सहज प्रोसेस होतात.
      </div>
    `);
  },

  setVoiceMemoTab(tab) {
    if (this._vmRecording) return App.toast('आधी चालू रेकॉर्डिंग थांबवा.');
    this._vmTab = tab;
    this._renderVoiceMemoModal();
  },

  async startVoiceMemo() {
    if ((Store.state.api.provider || 'gemini') !== 'gemini') {
      return App.toast('ऑडिओ समरायझरसाठी वरच्या मॉडेल बारवरून Gemini API निवडा.');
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
    if ((Store.state.api.provider || 'gemini') !== 'gemini') {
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
        अर्ज, पावती, बिल, सरकारी फॉर्म किंवा PDF स्कॅन करा — Lavanya त्यातील डेटा तक्त्यात (Table) काढेल आणि अर्ज कसा भरायचा ते सोप्या मराठीत सांगेल.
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
      sourceName: chat.title || 'Lavanya Chat',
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
          <button type="button" class="icon-btn" title="Menu" onclick="App.openSidebar()"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="9.5" x2="20" y2="9.5"/><line x1="4" y1="14.5" x2="20" y2="14.5"/></svg></button>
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
  },

  /* ==========================================================================
     6. SMART AUTO-PERSONA DETECTION
     ========================================================================== */
  detectAutoPersona(rawText = '') {
    const t = String(rawText || '').trim();
    if (t.length < 4) return null;
    const low = t.toLowerCase();

    const personas = [
      {
        id: 'agri',
        icon: '🌾',
        label: 'शेती व बागकाम तज्ज्ञ',
        re: /(\b(adenium|npk|fertilizer|compost|hydroponic|aquaponic|pesticide|fungicide|fungus|soil|ph|ec|tds|perlite|pumice|cinder|graft|pruning|crop|soybean|cotton|waterlily|lotus|cactus|succulent|anthurium|orchid|mesemb)\b|शेती|पीक|खत|फवारणी|माती|रोप|बुरशी|अडेनियम|कंपोस्ट|काळजी|मुळं|पानं|फुलं|कीड|सेंद्रिय|बागकाम)/i,
        prompt: 'Respond as a practical senior Agricultural & Horticulture Scientist. Explain root causes clearly (soil/media, water chemistry, nutrition, climate), give concrete measurable dosages/ratios, and warn about common mistakes.'
      },
      {
        id: 'coding',
        icon: '💻',
        label: 'सिनिअर सॉफ्टवेअर इंजिनिअर',
        re: /(\b(javascript|python|html|css|react|node|npm|github|apk|android|capacitor|json|api|sql|regex|bug|error|debug|function|async|await|localstorage|indexeddb|pwa|arduino|esp32|mosfet|resistor|circuit)\b|कोड|कोडिंग|प्रोग्राम|बग|एरर|गिटहब|ॲप\s*बनव|सर्किट)/i,
        prompt: 'Respond as a Senior Software & Electronics Engineer. Give clean, bug-free, production-ready steps or code, verify edge cases, and explain practical trade-offs briefly without fluff.'
      },
      {
        id: 'legal',
        icon: '⚖️',
        label: 'कायदा व अर्ज मार्गदर्शक',
        re: /(\b(rti|gst|affidavit|notice|agreement|contract|stamp\s*duty|property|registry|legal|court|complaint|application\s*form|fir|tax|itr|pan|aadhaar)\b|अर्ज|नोटीस|करार|कायदा|सातबारा|७\/१२|फेरफार|नोंदणी|तक्रार|शपथपत्र|सरकारी\s*फॉर्म|मालमत्ता|तहसील|नगरपालिका|बँक\s*अर्ज)/i,
        prompt: 'Respond as a clear Indian Legal & Official Documentation Guide. Provide exact formal wording, required documents checklist, step-by-step filing guidance, and clearly note when consulting an advocate/official is advisable.'
      },
      {
        id: 'study',
        icon: '📚',
        label: 'स्टडी कोच / शिक्षक',
        re: /(\b(explain|difference\s+between|definition|grammar|tense|preposition|vocabulary|synonym|exam|quiz|theorem|formula|physics|chemistry|biology|history|geography)\b|समजावून\s*सांग|फरक\s*काय|व्याख्या|उदाहरण\s*दे|व्याकरण|इंग्रजी\s*शिक|स्पर्धा\s*परीक्षा|नोट्स\s*दे|अभ्यास)/i,
        prompt: 'Respond as an engaging, crystal-clear Teacher. Break the concept into simple everyday analogies, structured steps, and crisp takeaways so it sticks easily.'
      },
      {
        id: 'finance',
        icon: '💼',
        label: 'व्यवसाय व आर्थिक सल्लागार',
        re: /(\b(profit|loss|margin|pricing|business\s*plan|budget|roi|emi|loan|interest|investment|sip|mutual\s*fund|invoice|quotation|inventory|turnover)\b|व्यवसाय|व्यापार|नफा|तोटा|भांडवल|गुंतवणूक|कर्ज|व्याज|बजेट|किंमत|मार्जिन|हिशोब|बाजारभाव)/i,
        prompt: 'Respond as a pragmatic Business & Finance Advisor. Focus on unit economics, realistic margins, cash flow, hidden costs, and concrete numbers/tables instead of vague theory.'
      }
    ];

    for (const p of personas) {
      if (p.re.test(t) || p.re.test(low)) return p;
    }
    return null;
  },

  /* ==========================================================================
     7. AI COUNCIL MODE (@Council — Multi-Provider WhatsApp Group Chat Debate)
     ========================================================================== */
  _buildCouncilRoster() {
    const activeSlots = this.getActiveCouncilSlots ? this.getActiveCouncilSlots() : [];
    const configured = activeSlots.length > 0
      ? activeSlots.map((sl) => ({
          provider: sl.provider,
          name: this._formatCouncilSlotDisplayName(sl),
          model: sl.model,
          modelLabel: sl.model || this._formatCouncilSlotDisplayName(sl)
        }))
      : ((typeof GeminiAPI !== 'undefined' && GeminiAPI.getConfiguredModelEntries)
          ? GeminiAPI.getConfiguredModelEntries()
          : []);

    if (configured.length === 0) {
      return { agents: [], judge: null, isMultiCompany: false, hasAnyKey: false, squadTitle: 'AI Council' };
    }

    const roles = [
      { id: 'a1', role: 'मुख्य विश्लेषक', icon: '🔵', color: '#4c8df6' },
      { id: 'a2', role: 'टीकाकार व धोके तपासणारा', icon: '🟠', color: '#ff9f43' },
      { id: 'a3', role: 'व्यावहारिक सल्लागार', icon: '🟢', color: '#34c759' }
    ];

    const pool = [...configured];
    if (pool.length === 1 && pool[0].provider === 'gemini') {
      const liveList = Array.isArray(Store.state.api?.liveGeminiModels)
        ? Store.state.api.liveGeminiModels.filter((m) => m && m.id && !/imagen|veo|embedding|aqa|tts|live|audio/i.test(m.id))
        : [];
      for (const lm of liveList) {
        if (pool.length >= 3) break;
        if (pool.some((x) => x.model === lm.id)) continue;
        const lbl = GeminiAPI._formatGeminiModelLabel ? GeminiAPI._formatGeminiModelLabel(lm.id) : lm.id;
        pool.push({
          provider: 'gemini',
          name: `Gemini ${lbl}`,
          model: lm.id,
          modelLabel: lm.id
        });
      }
    }

    const agents = roles.map((r, idx) => {
      const src = pool[idx % pool.length];
      return {
        id: r.id,
        provider: src.provider,
        model: src.model,
        name: src.name,
        role: r.role,
        icon: r.icon,
        color: r.color,
        modelLabel: src.modelLabel || src.model
      };
    });

    const lead = pool[0];
    const judge = {
      id: 'judge',
      provider: lead.provider,
      model: lead.model,
      name: lead.name,
      role: 'अंतिम न्यायाधीश (Final Verdict)',
      icon: '👑',
      color: '#fdd663',
      modelLabel: lead.modelLabel || lead.model
    };

    const distinctProviders = new Set(agents.map((a) => a.provider));
    const isMultiCompany = distinctProviders.size > 1;
    const squadTitle = isMultiCompany
      ? 'Multi-AI Council'
      : `${lead.name} • 3-Role Council`;

    return { agents, judge, isMultiCompany, hasAnyKey: true, squadTitle };
  },

  getCouncilRosterLabel() {
    const { agents, hasAnyKey } = this._buildCouncilRoster();
    if (!hasAnyKey || !agents.length) return 'API Key आवश्यक';
    const uniqNames = [...new Set(agents.map((a) => a.name))];
    return uniqNames.length === 1 ? `${uniqNames[0]} (3 Roles)` : agents.map((a) => a.name).join(' • ');
  },

  async _invokeCouncilAgent(agent, { contents, systemInstruction, signal }) {
    const callByProvider = async (target) => {
      if (target.provider === 'sarvam' || target.provider === 'custom') {
        const text = await GeminiAPI.generateViaOpenAICompat({
          provider: target.provider,
          contents,
          systemInstruction,
          temperature: 0.7,
          signal
        });
        return { text, usedModel: target.modelLabel || target.model, fallbackNote: '' };
      }
      if (target.provider === 'anthropic') {
        const text = await GeminiAPI.callAnthropic({ contents, systemInstruction, model: target.model, temperature: 0.7, signal });
        return { text, usedModel: target.modelLabel || target.model, fallbackNote: '' };
      }
      if (target.provider === 'openai') {
        const text = await GeminiAPI.callOpenAI({ contents, systemInstruction, model: target.model, temperature: 0.7, signal });
        return { text, usedModel: target.modelLabel || target.model, fallbackNote: '' };
      }
      if (target.provider === 'openrouter') {
        const text = await GeminiAPI.callOpenRouterDirect({ contents, systemInstruction, model: target.model, temperature: 0.7, signal });
        return { text, usedModel: target.modelLabel || target.model, fallbackNote: '' };
      }
      if (target.provider === 'gemini') {
        const text = await GeminiAPI.generateContent({
          contents,
          systemInstruction,
          providerOverride: 'gemini',
          modelOverride: target.model || null,
          useSearch: false,
          signal
        });
        return { text, usedModel: target.modelLabel || target.model, fallbackNote: '' };
      }
      throw new Error(`Unsupported council provider: ${target.provider}`);
    };

    try {
      return await callByProvider(agent);
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      const configured = (typeof GeminiAPI !== 'undefined' && GeminiAPI.getConfiguredModelEntries)
        ? GeminiAPI.getConfiguredModelEntries()
        : [];
      const alt = configured.find((e) => e.provider !== agent.provider);
      if (alt) {
        const fbRes = await callByProvider(alt);
        return {
          text: fbRes.text,
          usedModel: fbRes.usedModel,
          fallbackNote: `⚠️ ${agent.name} कॉल फेल (${String(err.message || 'error').slice(0, 60)}) — आपोआप ${alt.name} वरून उत्तर दिले.`
        };
      }
      throw err;
    }
  },

  renderCouncilGroupHtml(groupState, msgIdx = 0, isStreaming = false) {
    if (!groupState) return '';
    const roster = groupState.roster || [];
    const bubbles = groupState.bubbles || [];
    const typing = groupState.typing || null;
    const verdict = groupState.verdict || null;
    const modeLabel = groupState.squadTitle || (groupState.isMultiCompany ? 'Multi-AI Council' : 'AI Council');

    const headerHtml = `
      <div class="wa-council-header">
        <div>
          <strong>👥 ${MD.escapeHtml(modeLabel)}</strong>
          ${roster.length ? `<div style="margin-top:2px">${roster.map((r) => `${r.icon} ${MD.escapeHtml(r.name)}`).join(' &nbsp;&bull;&nbsp; ')}</div>` : ''}
        </div>
        <span class="vault-badge">${bubbles.length}/3 Agents${verdict ? ' • Final ✓' : ''}</span>
      </div>
    `;

    const bubblesHtml = bubbles.map((b, bi) => `
      <div class="wa-bubble" style="--agent-color:${MD.escapeHtml(b.color || '#4c8df6')}">
        <div class="wa-bubble-head">
          <div class="wa-agent-id">
            <span>${MD.escapeHtml(b.icon || '💬')}</span>
            <span class="wa-agent-name">${MD.escapeHtml(b.name)}</span>
            <span class="wa-agent-role">${MD.escapeHtml(b.role)}</span>
          </div>
          <span class="wa-agent-model">${MD.escapeHtml(b.modelLabel || '')}</span>
        </div>
        <div class="wa-bubble-body">${MD.render(b.text || '')}</div>
        ${b.fallbackNote ? `<div class="wa-fallback-note">${MD.escapeHtml(b.fallbackNote)}</div>` : ''}
        <div class="wa-bubble-foot">
          <span>${MD.escapeHtml(b.time || '')}</span>
          <div class="wa-bubble-mini-btns">
            <button type="button" onclick="Voice.speak(decodeURIComponent('${encodeURIComponent(b.text || '')}'), 'wa_${msgIdx}_${bi}', this)">🔊 ऐका</button>
            <button type="button" onclick="ChatUI.copyMsg('${encodeURIComponent(b.text || '')}')">📋 Copy</button>
          </div>
        </div>
      </div>
    `).join('');

    const typingHtml = (isStreaming && typing)
      ? `<div class="wa-typing-bubble" style="--agent-color:${MD.escapeHtml(typing.color || '#8ab4f8')}">
           <span>${MD.escapeHtml(typing.icon || '💬')} ${MD.escapeHtml(typing.name)} (${MD.escapeHtml(typing.role || '')}) विचार करत आहे...</span>
           <span class="wa-typing-dots"><span></span><span></span><span></span></span>
         </div>`
      : '';

    const verdictHtml = verdict
      ? `<div class="wa-verdict-card">
           <div class="wa-verdict-head">
             <div class="wa-verdict-title">👑 अंतिम निष्कर्ष (Final Verdict)</div>
             <span class="wa-agent-model">${MD.escapeHtml(verdict.name || 'Final Judge')} (${MD.escapeHtml(verdict.modelLabel || '')})</span>
           </div>
           <div class="wa-bubble-body">${MD.render(verdict.text || '')}</div>
           ${verdict.fallbackNote ? `<div class="wa-fallback-note">${MD.escapeHtml(verdict.fallbackNote)}</div>` : ''}
           <div class="wa-verdict-foot">
             💬 याच चॅटमध्ये पुढचा प्रश्न विचारल्यास हीच ग्रुप चर्चा संदर्भासह पुढे चालू राहील.
           </div>
         </div>`
      : '';

    return `<div class="wa-council-wrap">${headerHtml}${bubblesHtml}${typingHtml}${verdictHtml}</div>`;
  },

  async runCouncilDebate({ question, history = [], userParts = [], extraSystem = '', onGroupUpdate = null, signal = null }) {
    const q = String(question || '').trim();
    const { agents, judge, isMultiCompany, hasAnyKey, squadTitle } = this._buildCouncilRoster();

    if (!hasAnyKey || agents.length < 3 || !judge) {
      const noKeyMsg = '⚠️ **AI Council साठी किमान एक API Key आवश्यक आहे.** Settings → API Keys मध्ये Sarvam, Gemini, Claude, ChatGPT, Grok (Custom), किंवा OpenRouter की जोडा — फक्त तुमच्या अ‍ॅपमध्ये सेव्ह असलेलेच मॉडेल्स Council मध्ये दिसतील.';
      return { text: noKeyMsg, groupState: null, usage: null, rosterSummary: '' };
    }

    const [a1, a2, a3] = agents;

    const groupState = {
      isMultiCompany,
      squadTitle,
      roster: agents.map((a) => ({ name: a.name, icon: a.icon, role: a.role, color: a.color, modelLabel: a.modelLabel })),
      bubbles: [],
      typing: null,
      verdict: null
    };

    if (!q) {
      const help = 'कृपया `@Council` पुढे तुमचा प्रश्न किंवा निर्णय लिहा (उदा. `@Council नागपुरात सोलर सिस्टीम बसवणे फायदेशीर ठरेल का?`).';
      return { text: help, groupState, usage: null, rosterSummary: agents.map((a) => a.name).join(', ') };
    }

    const totalUsage = {
      model: judge.modelLabel,
      shortLabel: squadTitle,
      inputTokens: 0,
      outputTokens: 0,
      thoughtTokens: 0,
      totalTokens: 0,
      costInr: 0,
      isFree: true,
      estimated: false
    };
    const accumUsage = () => {
      const u = GeminiAPI.lastUsage;
      if (!u) return;
      totalUsage.inputTokens += u.inputTokens || 0;
      totalUsage.outputTokens += u.outputTokens || 0;
      totalUsage.thoughtTokens += u.thoughtTokens || 0;
      totalUsage.totalTokens += u.totalTokens || 0;
      totalUsage.costInr = Number((totalUsage.costInr + (u.costInr || 0)).toFixed(6));
      if (!u.isFree) totalUsage.isFree = false;
      if (u.estimated) totalUsage.estimated = true;
    };

    const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const emit = () => {
      if (typeof onGroupUpdate === 'function') {
        onGroupUpdate({
          ...groupState,
          bubbles: [...groupState.bubbles]
        });
      }
    };

    // Build compact prior group-chat context so follow-up questions continue naturally
    const priorLines = (history || [])
      .slice(-6, -1)
      .map((h) => {
        const who = h.role === 'user' ? 'User' : 'Previous Council Summary';
        const txt = (h.parts || []).filter((p) => typeof p.text === 'string').map((p) => p.text).join(' ').slice(0, 700);
        return txt ? `${who}: ${txt}` : '';
      })
      .filter(Boolean)
      .join('\n\n');
    const priorBlock = priorLines ? `PREVIOUS GROUP DISCUSSION CONTEXT:\n${priorLines}\n\n---\n` : '';

    const nonTextParts = (userParts || []).filter((p) => !p.text);
    const makeContents = (promptText) => [{ role: 'user', parts: [...nonTextParts, { text: promptText }] }];
    const langRule = 'Match the exact language of the user question (if Marathi/Marathish -> natural Devanagari Marathi; if English -> clear English). Write like a live WhatsApp group expert message: crisp, direct, 3-5 concrete bullet points, no fluff.';

    // 1. Agent 1 (Blue): Lead Analyst
    groupState.typing = { name: a1.name, icon: a1.icon, color: a1.color, role: a1.role };
    emit();
    const r1 = await this._invokeCouncilAgent(a1, {
      contents: makeContents(`${priorBlock}USER QUESTION:\n${q}\n\nYou are speaking FIRST in this 3-expert group chat. Give a sharp, structured core analysis covering key facts, main opportunities, and the central angle to consider.`),
      systemInstruction: `${extraSystem}\nYou are ${a1.name}, Expert #1 (${a1.role}) in a live group discussion. ${langRule}`,
      signal
    });
    accumUsage();
    groupState.bubbles.push({
      id: a1.id, name: a1.name, role: a1.role, icon: a1.icon, color: a1.color,
      modelLabel: r1.usedModel, text: r1.text, fallbackNote: r1.fallbackNote, time: nowTime()
    });
    emit();
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

    // 2. Agent 2 (Orange): Critic & Risk Analyst (reads Agent 1!)
    groupState.typing = { name: a2.name, icon: a2.icon, color: a2.color, role: a2.role };
    emit();
    const r2 = await this._invokeCouncilAgent(a2, {
      contents: makeContents(`${priorBlock}USER QUESTION:\n${q}\n\n${a1.name} (${a1.role}) JUST SAID:\n${r1.text}\n\nNow react directly to ${a1.name}'s message in this group chat! Point out what ${a1.name} missed, hidden risks, real-world costs, edge cases, or counter-arguments candidly.`),
      systemInstruction: `${extraSystem}\nYou are ${a2.name}, Expert #2 (${a2.role}) in a live group discussion. Directly reference and challenge ${a1.name}'s points honestly without flattery. ${langRule}`,
      signal
    });
    accumUsage();
    groupState.bubbles.push({
      id: a2.id, name: a2.name, role: a2.role, icon: a2.icon, color: a2.color,
      modelLabel: r2.usedModel, text: r2.text, fallbackNote: r2.fallbackNote, time: nowTime()
    });
    emit();
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

    // 3. Agent 3 (Green): Practical Advisor (reads Agent 1 & Agent 2!)
    groupState.typing = { name: a3.name, icon: a3.icon, color: a3.color, role: a3.role };
    emit();
    const r3 = await this._invokeCouncilAgent(a3, {
      contents: makeContents(`${priorBlock}USER QUESTION:\n${q}\n\n${a1.name} (${a1.role}) SAID:\n${r1.text}\n\n${a2.name} (${a2.role}) REPLIED:\n${r2.text}\n\nNow weigh in as the Practical Advisor in this group chat! Respond to both ${a1.name} and ${a2.name}, bridge their disagreement, and suggest realistic, actionable steps or smarter alternatives for the user.`),
      systemInstruction: `${extraSystem}\nYou are ${a3.name}, Expert #3 (${a3.role}) in a live group discussion. Reference both prior speakers naturally and focus on hands-on practical execution. ${langRule}`,
      signal
    });
    accumUsage();
    groupState.bubbles.push({
      id: a3.id, name: a3.name, role: a3.role, icon: a3.icon, color: a3.color,
      modelLabel: r3.usedModel, text: r3.text, fallbackNote: r3.fallbackNote, time: nowTime()
    });
    emit();
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

    // 4. Final Judge (Crown — Gemini 4 Carbon)
    groupState.typing = { name: `${judge.name} (Final Verdict)`, icon: judge.icon, color: judge.color, role: judge.role };
    emit();
    const rJudge = await this._invokeCouncilAgent(judge, {
      contents: makeContents(`${priorBlock}USER QUESTION:\n${q}\n\n--- ${a1.name} (${a1.role}) ---\n${r1.text}\n\n--- ${a2.name} (${a2.role}) ---\n${r2.text}\n\n--- ${a3.name} (${a3.role}) ---\n${r3.text}\n\nDeliver the FINAL SUMMARY VERDICT:\n1. Clear Decision / Recommendation (एक स्पष्ट निर्णय)\n2. Why (दोन्ही बाजूंचा समतोल सारांश)\n3. Top 3 Concrete Next Steps`),
      systemInstruction: `${extraSystem}\nYou are ${judge.name}, the Final Judge summarizing this 3-expert group debate into one crisp, balanced, decisive verdict card. ${langRule}`,
      signal
    });
    accumUsage();
    groupState.typing = null;
    groupState.verdict = {
      name: judge.name,
      modelLabel: rJudge.usedModel,
      text: rJudge.text,
      fallbackNote: rJudge.fallbackNote,
      time: nowTime()
    };
    emit();

    // Full Markdown transcript stored in aiMsg.text for Copy / Offline Vault / Notebook / Follow-up History
    const fullMarkdown = [
      `## 👥 AI Council Group Discussion`,
      `### ${a1.icon} ${a1.name} (${a1.role})\n${r1.text}`,
      `### ${a2.icon} ${a2.name} (${a2.role})\n${r2.text}`,
      `### ${a3.icon} ${a3.name} (${a3.role})\n${r3.text}`,
      `### 👑 अंतिम निष्कर्ष (Final Verdict — ${judge.name})\n${rJudge.text}`
    ].join('\n\n---\n\n');

    return {
      text: fullMarkdown,
      groupState,
      usage: totalUsage,
      rosterSummary: agents.map((a) => a.name).join(' • ')
    };
  },

  /* ==========================================================================
     8. INSTANT CHART & EXCEL (.CSV) EXPORTER FOR MARKDOWN TABLES
     ========================================================================== */
  _parseNumericCell(rawStr) {
    let s = String(rawStr || '').trim();
    if (!s) return NaN;
    // Convert Devanagari digits ०-९ to 0-9
    const devMap = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
    s = s.replace(/[०-९]/g, (d) => devMap[d] || d);
    // Strip currency symbols, commas, percent, spaces
    const cleaned = s.replace(/[₹$€£,%+]/g, '').replace(/,/g, '').trim();
    const m = cleaned.match(/^-?\d+(?:\.\d+)?/);
    if (!m) return NaN;
    return Number(m[0]);
  },

  _extractTableData(tableId) {
    const tbl = document.getElementById(tableId);
    if (!tbl) return null;
    const headers = Array.from(tbl.querySelectorAll('thead th')).map((th) => (th.innerText || '').trim());
    const rows = Array.from(tbl.querySelectorAll('tbody tr')).map((tr) =>
      Array.from(tr.querySelectorAll('td')).map((td) => (td.innerText || '').trim())
    ).filter((r) => r.length > 0);
    if (headers.length === 0 || rows.length === 0) return null;
    return { headers, rows };
  },

  plotTableChart(tableId, chartType = 'bar') {
    const data = this._extractTableData(tableId);
    const slot = document.getElementById(`slot-${tableId}`);
    if (!data || !slot) return App.toast('तक्त्याचा डेटा सापडला नाही.');

    // Find numeric columns (columns where >= 50% of rows parse as valid numbers)
    const numericCols = [];
    for (let c = 0; c < data.headers.length; c++) {
      let validCount = 0;
      for (const r of data.rows) {
        if (!isNaN(this._parseNumericCell(r[c]))) validCount++;
      }
      if (validCount >= Math.max(1, Math.ceil(data.rows.length * 0.5))) {
        numericCols.push(c);
      }
    }

    if (numericCols.length === 0) {
      return App.toast('या तक्त्यात ग्राफ बनवण्यासाठी आकडेवारी (संख्या) सापडली नाही.');
    }

    // Label column: first non-numeric column, or col 0
    let labelCol = 0;
    for (let c = 0; c < data.headers.length; c++) {
      if (!numericCols.includes(c)) { labelCol = c; break; }
    }
    const valueCols = numericCols.filter((c) => c !== labelCol);
    const activeCols = valueCols.length > 0 ? valueCols : numericCols;

    const labels = data.rows.map((r, i) => (r[labelCol] || `Row ${i + 1}`).slice(0, 24));
    const datasets = activeCols.slice(0, 4).map((colIdx) => ({
      label: data.headers[colIdx] || `Col ${colIdx + 1}`,
      data: data.rows.map((r) => {
        const v = this._parseNumericCell(r[colIdx]);
        return isNaN(v) ? 0 : v;
      })
    }));

    const spec = {
      type: chartType,
      title: `${data.headers[labelCol] || 'Data'} Chart`,
      labels,
      datasets
    };
    const chartId = `tblch_${tableId}_${chartType}`;
    const payloadB64 = btoa(unescape(encodeURIComponent(JSON.stringify(spec))));

    slot.innerHTML = `
      <div class="cherry-inline-tbl-chart">
        <div class="cherry-inline-tbl-chart-head">
          <div style="display:flex;gap:5px;flex-wrap:wrap">
            ${['bar', 'line', 'pie'].map((tp) => `
              <button type="button" class="ai-action-btn" style="${tp === chartType ? 'background:var(--accent);color:#000;font-weight:700' : ''}" onclick="ProTools.plotTableChart('${tableId}', '${tp}')">${tp.toUpperCase()}</button>
            `).join('')}
          </div>
          <div style="display:flex;gap:5px">
            <button type="button" class="ai-action-btn" onclick="ChartEngine.download('${chartId}')">PNG ↓</button>
            <button type="button" class="ai-action-btn" onclick="document.getElementById('slot-${tableId}').innerHTML=''">✕</button>
          </div>
        </div>
        <div class="cherry-chart-box" style="margin:0;border:none;background:transparent" data-chart-id="${chartId}" data-chart-b64="${payloadB64}">
          <div class="cherry-chart-body" style="height:220px">
            <canvas id="${chartId}" class="cherry-chart-canvas"></canvas>
          </div>
        </div>
      </div>
    `;
    if (typeof ChartEngine !== 'undefined' && ChartEngine.renderAll) {
      ChartEngine.renderAll(slot);
    }
  },

  exportTableCsv(tableId) {
    const data = this._extractTableData(tableId);
    if (!data) return App.toast('तक्ता सापडला नाही.');
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvLines = [
      data.headers.map(esc).join(','),
      ...data.rows.map((r) => r.map(esc).join(','))
    ];
    // UTF-8 BOM (\uFEFF) ensures Marathi Devanagari displays properly in Microsoft Excel
    const csv = '\uFEFF' + csvLines.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cherry-table-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    App.toast('✓ Excel (.csv) फाईल डाऊनलोड झाली!');
  },

  /* ==========================================================================
     9. ONE-CLICK ENCRYPTED BACKUP & RESTORE (AES-GCM 256-bit + PBKDF2)
     ========================================================================== */
  _bufToB64(buf) {
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  },

  _b64ToBuf(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  },

  async _deriveAesKey(password, saltBytes) {
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations: 120000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  },

  async _aesEncryptJson(payloadObj, password) {
    if (!window.crypto || !crypto.subtle) {
      throw new Error('या ब्राउझरमध्ये Web Crypto encryption उपलब्ध नाही (HTTPS आवश्यक).');
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await this._deriveAesKey(password, salt);
    const plainBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plainBytes);
    return {
      cherryEncryptedBackup: true,
      version: 2,
      alg: 'AES-GCM-256-PBKDF2',
      createdAt: new Date().toISOString(),
      salt: this._bufToB64(salt),
      iv: this._bufToB64(iv),
      cipherText: this._bufToB64(cipherBuf)
    };
  },

  async _aesDecryptJson(pkg, password) {
    if (!window.crypto || !crypto.subtle) {
      throw new Error('या ब्राउझरमध्ये Web Crypto decryption उपलब्ध नाही.');
    }
    const salt = this._b64ToBuf(pkg.salt);
    const iv = this._b64ToBuf(pkg.iv);
    const cipherBytes = this._b64ToBuf(pkg.cipherText);
    const key = await this._deriveAesKey(password, salt);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipherBytes);
    const text = new TextDecoder().decode(plainBuf);
    return JSON.parse(text);
  },

  openEncryptedBackupModal() {
    App.openModal('🔒 Export Encrypted Full Backup', `
      <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;line-height:1.45">
        सर्व चॅट्स, Notebooks (टेक्स्ट सोर्सेसह), हिशोब, Offline Vault आणि सेटिंग्ज एका पासवर्ड-सुरक्षित (AES-256) फाईलमध्ये डाऊनलोड करा. नवीन फोनवर हाच पासवर्ड टाकून सर्व डेटा परत मिळेल.
      </div>
      <div class="field">
        <label>Backup Password (किमान ४ अक्षरे/अंक)</label>
        <input id="enc-bak-pass" type="password" class="input" placeholder="तुमचा गुप्त पासवर्ड टाका..." />
      </div>
      <div class="field">
        <label>Confirm Password (पुन्हा टाका)</label>
        <input id="enc-bak-pass2" type="password" class="input" placeholder="पासवर्ड पुन्हा टाका..." />
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:12px;cursor:pointer">
        <input id="enc-bak-keys" type="checkbox" style="width:16px;height:16px;accent-color:var(--accent)" />
        <span>माझ्या API Keys सुद्धा एन्क्रिप्टेड बॅकअपमध्ये सेव्ह करा</span>
      </label>
      <button type="button" class="btn btn-primary btn-block" onclick="ProTools.runEncryptedExport()">🔒 Encrypt &amp; Download Backup</button>
    `);
    setTimeout(() => document.getElementById('enc-bak-pass')?.focus(), 60);
  },

  async runEncryptedExport() {
    const p1 = (document.getElementById('enc-bak-pass')?.value || '').trim();
    const p2 = (document.getElementById('enc-bak-pass2')?.value || '').trim();
    const includeKeys = Boolean(document.getElementById('enc-bak-keys')?.checked);
    if (p1.length < 4) return App.toast('पासवर्ड किमान ४ अक्षरांचा असावा.');
    if (p1 !== p2) return App.toast('दोन्ही पासवर्ड सारखे नाहीत — पुन्हा तपासा.');

    try {
      let stateCopy = JSON.parse(JSON.stringify(Store.state));
      if (!includeKeys && typeof SecureVault !== 'undefined') {
        stateCopy = SecureVault.scrubStateForPlainStorage(stateCopy);
      } else if (!includeKeys && stateCopy.api) {
        stateCopy.api.primaryKey = '';
        stateCopy.api.secondaryKey = '';
        stateCopy.api.openRouterKey = '';
        stateCopy.api.openaiKey = '';
        stateCopy.api.anthropicKey = '';
      }

      // Include Offline Vault & Notebook text sources from IndexedDB (skip huge raw binaries > 2MB per item)
      const vaultItems = await MediaDB.getAll('vault').catch(() => []);
      const rawBlobs = await MediaDB.getAll('blobs').catch(() => []);
      const safeBlobs = rawBlobs.filter((b) => {
        if (b && b.text && !b.base64) return true;
        if (b && b.base64 && b.base64.length < 1500000) return true;
        return false;
      });

      const bundle = {
        cherryFullBundle: true,
        exportedAt: new Date().toISOString(),
        state: stateCopy,
        vault: vaultItems,
        blobs: safeBlobs
      };

      const encryptedPkg = await this._aesEncryptJson(bundle, p1);
      SettingsUI._downloadJson(encryptedPkg, `lavanya-ai-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`);
      App.closeModal();
      App.toast(`🔒 Encrypted Backup तयार! (${stateCopy.chats.length} चॅट्स, ${stateCopy.notebooks.length} नोटबुक्स, ${vaultItems.length} Vault नोंदी)`, 4500);
    } catch (err) {
      App.toast(`Backup एरर: ${err.message}`, 4500);
    }
  },

  _pendingEncryptedPkg: null,

  promptDecryptAndRestore(pkg) {
    this._pendingEncryptedPkg = pkg;
    App.openModal('🔓 Restore Encrypted Backup', `
      <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;line-height:1.45">
        ही फाईल पासवर्डने सुरक्षित (AES-256 Encrypted) आहे. डेटा रिस्टोअर करण्यासाठी बॅकअप घेताना ठेवलेला पासवर्ड टाका:
      </div>
      <div class="field">
        <label>Backup Password</label>
        <input id="dec-bak-pass" type="password" class="input" placeholder="तुमचा बॅकअप पासवर्ड टाका..." onkeydown="if(event.key==='Enter')ProTools.confirmDecryptAndRestore()" />
      </div>
      <button type="button" class="btn btn-primary btn-block" onclick="ProTools.confirmDecryptAndRestore()">🔓 Unlock &amp; Restore Workspace</button>
    `);
    setTimeout(() => document.getElementById('dec-bak-pass')?.focus(), 60);
  },

  async confirmDecryptAndRestore() {
    const pkg = this._pendingEncryptedPkg;
    const pass = (document.getElementById('dec-bak-pass')?.value || '').trim();
    if (!pkg || !pass) return App.toast('आधी पासवर्ड टाका.');

    try {
      const decrypted = await this._aesDecryptJson(pkg, pass);
      const restoredState = decrypted.cherryFullBundle ? decrypted.state : decrypted;
      if (!restoredState || !restoredState.settings || !Array.isArray(restoredState.chats)) {
        throw new Error('अवैध बॅकअप डेटा.');
      }

      const def = createDefaultState();
      const preservedSecrets = typeof SecureVault !== 'undefined' ? SecureVault.extractSecrets(Store.state) : null;
      const keepPin = Store.state.settings?.pinLock ? { ...Store.state.settings.pinLock } : def.settings.pinLock;

      Store.state = {
        ...def,
        ...restoredState,
        profile: { ...def.profile, ...(restoredState.profile || {}) },
        api: { ...def.api, ...(restoredState.api || {}) },
        settings: {
          ...def.settings,
          ...(restoredState.settings || {}),
          notifications: { ...def.settings.notifications, ...(restoredState.settings?.notifications || {}) },
          tasks: { ...def.settings.tasks, ...(restoredState.settings?.tasks || {}) },
          voice: { ...def.settings.voice, ...(restoredState.settings?.voice || {}) },
          notebook: { ...def.settings.notebook, ...(restoredState.settings?.notebook || {}) },
          pinLock: keepPin,
          cloudSync: { ...def.settings.cloudSync, ...(restoredState.settings?.cloudSync || {}), includeKeys: false },
          connectors: {
            enabled: { ...def.settings.connectors.enabled, ...(restoredState.settings?.connectors?.enabled || {}) },
            keys: { ...def.settings.connectors.keys, ...(restoredState.settings?.connectors?.keys || {}) }
          }
        },
        usage: { ...def.usage, ...(restoredState.usage || {}) }
      };
      if (preservedSecrets && typeof SecureVault !== 'undefined') {
        SecureVault.applySecretsToState(Store.state, preservedSecrets, true);
      }
      Store.save();

      if (Array.isArray(decrypted.vault)) {
        for (const v of decrypted.vault) {
          if (v && v.id) await MediaDB.put('vault', v).catch(() => {});
        }
      }
      if (Array.isArray(decrypted.blobs)) {
        for (const b of decrypted.blobs) {
          if (b && b.id) await MediaDB.put('blobs', b).catch(() => {});
        }
      }

      this._pendingEncryptedPkg = null;
      await this._loadVaultIndex();
      App.closeModal();
      App.applyTheme();
      App.renderProfileBadge();
      ChatUI.renderSidebarChats();
      KnowledgeUI.renderSidebarNotebooks();
      SettingsUI.render('activity');
      App.toast('✓ Encrypted Backup मधून संपूर्ण डेटा यशस्वीरीत्या रिस्टोअर झाला!', 4500);
    } catch (err) {
      App.toast('❌ पासवर्ड चुकीचा आहे किंवा फाईल खराब झाली आहे.', 4200);
    }
  },

  /* ==========================================================================
     v122: DEDICATED WHATSAPP-GROUP AI COUNCIL ROOM + 5 INDEPENDENT API KEY SLOTS
     ========================================================================== */
  _councilBusy: false,
  _councilAbort: null,
  _councilTyping: null,

  COUNCIL_PROVIDER_META: {
    auto:       { label: 'Auto Detect',            defaultModel: '',                           endpoint: '',                                               authHeader: 'bearer' },
    sarvam:     { label: 'Sarvam AI',              defaultModel: 'sarvam-105b',                endpoint: 'https://api.sarvam.ai/v1/chat/completions',      authHeader: 'api-subscription-key' },
    gemini:     { label: 'Google Gemini',          defaultModel: 'gemini-2.5-flash',           endpoint: '',                                               authHeader: 'gemini' },
    openai:     { label: 'ChatGPT (OpenAI)',       defaultModel: 'gpt-4o-mini',                endpoint: 'https://api.openai.com/v1/chat/completions',     authHeader: 'bearer' },
    anthropic:  { label: 'Claude (Anthropic)',     defaultModel: 'claude-3-5-sonnet-latest',   endpoint: 'https://api.anthropic.com/v1/messages',          authHeader: 'anthropic' },
    xai:        { label: 'Grok (xAI)',             defaultModel: 'grok-3-mini',                endpoint: 'https://api.x.ai/v1/chat/completions',           authHeader: 'bearer' },
    groq:       { label: 'Groq (Llama/Mixtral)',   defaultModel: 'llama-3.3-70b-versatile',    endpoint: 'https://api.groq.com/openai/v1/chat/completions', authHeader: 'bearer' },
    openrouter: { label: 'OpenRouter',             defaultModel: 'openrouter/free',            endpoint: 'https://openrouter.ai/api/v1/chat/completions',  authHeader: 'bearer' },
    custom:     { label: 'Custom OpenAI API',      defaultModel: '',                           endpoint: '',                                               authHeader: 'bearer' }
  },

  _ensureCouncilState() {
    const defSlots = [
      { slot: 1, enabled: true,  provider: 'auto', apiKey: '', model: '', modelName: '', endpoint: '', authHeader: 'bearer', role: 'मुख्य विश्लेषक', color: '#4c8df6', icon: '🔵', verified: false },
      { slot: 2, enabled: true,  provider: 'auto', apiKey: '', model: '', modelName: '', endpoint: '', authHeader: 'bearer', role: 'टीकाकार व धोके तपासणारा', color: '#ff9f43', icon: '🟠', verified: false },
      { slot: 3, enabled: true,  provider: 'auto', apiKey: '', model: '', modelName: '', endpoint: '', authHeader: 'bearer', role: 'व्यावहारिक सल्लागार', color: '#34c759', icon: '🟢', verified: false },
      { slot: 4, enabled: false, provider: 'auto', apiKey: '', model: '', modelName: '', endpoint: '', authHeader: 'bearer', role: 'तथ्य व डेटा संशोधक', color: '#c58af9', icon: '🟣', verified: false },
      { slot: 5, enabled: false, provider: 'auto', apiKey: '', model: '', modelName: '', endpoint: '', authHeader: 'bearer', role: 'रणनीती व अंतिम दृष्टी', color: '#f28b82', icon: '🔴', verified: false }
    ];
    if (!Store.state.council || typeof Store.state.council !== 'object') {
      Store.state.council = { groupName: 'AI Council Group', includeVerdict: true, slots: defSlots, messages: [] };
    }
    if (!Array.isArray(Store.state.council.messages)) Store.state.council.messages = [];
    const cur = Array.isArray(Store.state.council.slots) ? Store.state.council.slots : [];
    Store.state.council.slots = defSlots.map((d, idx) => {
      const found = cur.find((s) => Number(s?.slot) === d.slot) || cur[idx] || {};
      return { ...d, ...found, slot: d.slot };
    });
    return Store.state.council;
  },

  _detectCouncilProviderFromKey(rawKey, currentProv = 'auto') {
    const k = String(rawKey || '').trim();
    if (currentProv && currentProv !== 'auto') return currentProv;
    if (!k) return 'auto';
    if (/^AIza[0-9A-Za-z_-]{20,}/.test(k)) return 'gemini';
    if (/^sk-ant-/i.test(k)) return 'anthropic';
    if (/^sk-or-/i.test(k)) return 'openrouter';
    if (/^xai-/i.test(k)) return 'xai';
    if (/^gsk_/i.test(k)) return 'groq';
    if (/^sk-proj-|^sk-[A-Za-z0-9]{20,}/.test(k)) return 'openai';
    if (/^sk_/.test(k)) return 'sarvam';
    return 'sarvam';
  },

  _formatCouncilSlotDisplayName(sl) {
    if (!sl) return '';
    if (sl.modelName && sl.modelName.trim()) return sl.modelName.trim();
    const prov = sl.provider && sl.provider !== 'auto' ? sl.provider : this._detectCouncilProviderFromKey(sl.apiKey, 'auto');
    const mod = String(sl.model || '').trim();
    if (prov === 'gemini') {
      if (mod && typeof GeminiAPI !== 'undefined' && GeminiAPI._formatGeminiModelLabel) {
        return `Gemini ${GeminiAPI._formatGeminiModelLabel(mod)}`;
      }
      return mod || 'Gemini';
    }
    if (prov === 'sarvam') {
      const m = mod || 'sarvam-105b';
      const suf = m.replace(/^sarvam[-_\s]*/i, '').trim().toUpperCase();
      return suf ? `Sarvam ${suf}` : 'Sarvam AI';
    }
    if (prov === 'openai') return mod || 'ChatGPT';
    if (prov === 'anthropic') return (mod || 'Claude').replace(/-latest$/i, '');
    if (prov === 'xai') return mod || 'Grok';
    if (prov === 'groq') return mod ? `Groq • ${mod.split('/').pop()}` : 'Groq';
    if (prov === 'openrouter') return mod ? mod.split('/').pop().replace(':free', '') : 'OpenRouter';
    return mod || 'Custom AI';
  },

  getActiveCouncilSlots() {
    const c = this._ensureCouncilState();
    return c.slots.filter((sl) => sl.enabled && String(sl.apiKey || '').trim().length > 0);
  },

  async _fetchWithTimeoutCouncil(url, options = {}, timeoutMs = 65000) {
    const extSignal = options.signal || null;
    if (extSignal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (!ctrl) return fetch(url, options);
    let timedOut = false;
    const onExt = () => { try { ctrl.abort(); } catch (_) {} };
    if (extSignal) extSignal.addEventListener('abort', onExt, { once: true });
    const tid = setTimeout(() => { timedOut = true; try { ctrl.abort(); } catch (_) {} }, timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } catch (err) {
      if (timedOut) throw new Error('Server response timed out (65s).');
      throw err;
    } finally {
      clearTimeout(tid);
      if (extSignal) { try { extSignal.removeEventListener('abort', onExt); } catch (_) {} }
    }
  },

  async verifyAndDetectCouncilSlot(slotNum) {
    const c = this._ensureCouncilState();
    const sl = c.slots.find((s) => s.slot === Number(slotNum));
    if (!sl) return;

    const keyInput = document.getElementById(`cslot-key-${sl.slot}`);
    const provSel = document.getElementById(`cslot-prov-${sl.slot}`);
    const modInput = document.getElementById(`cslot-mod-${sl.slot}`);
    const epInput = document.getElementById(`cslot-ep-${sl.slot}`);
    const roleInput = document.getElementById(`cslot-role-${sl.slot}`);
    const statusEl = document.getElementById(`cslot-status-${sl.slot}`);

    const typedKey = (keyInput?.value || '').trim();
    const finalKey = typedKey || String(sl.apiKey || '').trim();
    if (!finalKey) {
      App.toast(`API Key ${sl.slot} रिकामी आहे — आधी की पेस्ट कर.`);
      return;
    }

    const chosenProv = (provSel?.value || 'auto').trim();
    const prov = this._detectCouncilProviderFromKey(finalKey, chosenProv);
    const meta = this.COUNCIL_PROVIDER_META[prov] || this.COUNCIL_PROVIDER_META.custom;
    let modelId = (modInput?.value || '').trim() || meta.defaultModel || '';
    const endpoint = (epInput?.value || '').trim() || meta.endpoint || '';
    const roleTxt = (roleInput?.value || sl.role || 'तज्ज्ञ सदस्य').trim();

    if (statusEl) statusEl.textContent = '⏳ API Key व मॉडेल तपासत आहे...';

    try {
      let detectedName = '';
      if (prov === 'gemini') {
        const mRes = await this._fetchWithTimeoutCouncil(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(finalKey)}`,
          { method: 'GET' },
          25000
        );
        const mData = await mRes.json().catch(() => ({}));
        if (!mRes.ok) {
          throw new Error(mData?.error?.message || `Gemini HTTP ${mRes.status}`);
        }
        const genModels = (Array.isArray(mData.models) ? mData.models : [])
          .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
          .map((m) => String(m.name || '').replace(/^models\//i, '').trim())
          .filter((id) => id && !/embedding|aqa|imagen|veo|tts|audio|live|vision-only/i.test(id));
        if (!modelId || (genModels.length > 0 && !genModels.includes(modelId))) {
          const prefOrder = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash', 'gemini-1.5-flash'];
          modelId = prefOrder.find((p) => genModels.includes(p)) || genModels[0] || modelId || 'gemini-2.5-flash';
        }
        const nice = (typeof GeminiAPI !== 'undefined' && GeminiAPI._formatGeminiModelLabel)
          ? GeminiAPI._formatGeminiModelLabel(modelId)
          : modelId;
        detectedName = `Gemini ${nice}`;
      } else if (prov === 'anthropic') {
        if (!modelId) modelId = 'claude-3-5-sonnet-latest';
        const res = await this._fetchWithTimeoutCouncil('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': finalKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
          },
          body: JSON.stringify({ model: modelId, max_tokens: 12, messages: [{ role: 'user', content: 'Hi' }] })
        }, 25000);
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d?.error?.message || `Claude HTTP ${res.status}`);
        const realModel = d?.model || modelId;
        modelId = realModel;
        detectedName = `Claude (${realModel.replace(/-latest$/i, '')})`;
      } else {
        if (!endpoint) throw new Error('Custom API साठी Endpoint URL टाकणं आवश्यक आहे.');
        if (!modelId) throw new Error('Model ID रिकामा आहे — कृपया अचूक Model ID लिहा.');
        const headers = { 'Content-Type': 'application/json' };
        if (meta.authHeader === 'api-subscription-key') {
          headers['api-subscription-key'] = finalKey;
        } else {
          headers['Authorization'] = `Bearer ${finalKey}`;
        }
        if (prov === 'openrouter') {
          headers['HTTP-Referer'] = window.location.origin || 'https://lavanya.ai';
          headers['X-Title'] = 'Lavanya AI Council';
        }
        const res = await this._fetchWithTimeoutCouncil(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: modelId,
            messages: [{ role: 'user', content: 'Hi' }],
            max_tokens: 16
          })
        }, 25000);
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(d?.error?.message || d?.detail || d?.message || `${meta.label} HTTP ${res.status}`);
        }
        const returnedModel = String(d?.model || modelId).trim();
        if (prov === 'sarvam') {
          const suf = returnedModel.replace(/^sarvam[-_\s]*/i, '').trim().toUpperCase();
          detectedName = suf ? `Sarvam ${suf}` : 'Sarvam AI';
        } else if (prov === 'openai') {
          detectedName = `ChatGPT (${returnedModel})`;
        } else if (prov === 'xai') {
          detectedName = `Grok (${returnedModel})`;
        } else if (prov === 'groq') {
          detectedName = `Groq (${returnedModel.split('/').pop()})`;
        } else if (prov === 'openrouter') {
          detectedName = returnedModel.split('/').pop().replace(':free', '') || 'OpenRouter';
        } else {
          detectedName = returnedModel;
        }
      }

      sl.provider = prov;
      sl.apiKey = finalKey;
      sl.model = modelId;
      sl.modelName = detectedName;
      sl.endpoint = endpoint;
      sl.authHeader = meta.authHeader || 'bearer';
      sl.role = roleTxt;
      sl.enabled = true;
      sl.verified = true;
      Store.save();

      App.toast(`✓ API Key ${sl.slot} सेव्ह: ${detectedName}`, 3200);
      this.openCouncilKeysSheet();
      if (App.currentView === 'council') this.renderCouncilRoom();
    } catch (err) {
      if (statusEl) statusEl.textContent = `❌ ${err.message}`;
      App.toast(`❌ Key ${sl.slot} त्रुटी: ${err.message}`, 4200);
    }
  },

  toggleCouncilSlotEnabled(slotNum, isChecked) {
    const c = this._ensureCouncilState();
    const sl = c.slots.find((s) => s.slot === Number(slotNum));
    if (!sl) return;
    sl.enabled = Boolean(isChecked);
    Store.save();
    if (App.currentView === 'council') this.renderCouncilRoom();
  },

  clearCouncilSlot(slotNum) {
    const c = this._ensureCouncilState();
    const sl = c.slots.find((s) => s.slot === Number(slotNum));
    if (!sl) return;
    sl.apiKey = '';
    sl.model = '';
    sl.modelName = '';
    sl.provider = 'auto';
    sl.endpoint = '';
    sl.verified = false;
    sl.enabled = false;
    Store.save();
    App.toast(`API Key ${sl.slot} काढली.`);
    this.openCouncilKeysSheet();
    if (App.currentView === 'council') this.renderCouncilRoom();
  },

  importMainKeysToCouncil() {
    const c = this._ensureCouncilState();
    const api = Store.state.api || {};
    const candidates = [];
    if ((api.sarvamKey || '').trim()) {
      const m = (api.sarvamModel || 'sarvam-105b').trim();
      const suf = m.replace(/^sarvam[-_\s]*/i, '').trim().toUpperCase();
      candidates.push({ provider: 'sarvam', apiKey: api.sarvamKey.trim(), model: m, modelName: suf ? `Sarvam ${suf}` : 'Sarvam AI', endpoint: (api.sarvamEndpoint || 'https://api.sarvam.ai/v1/chat/completions').trim(), authHeader: api.sarvamAuthHeader || 'api-subscription-key' });
    }
    if ((api.anthropicKey || '').trim()) {
      const m = (api.anthropicModel || 'claude-3-5-sonnet-latest').trim();
      candidates.push({ provider: 'anthropic', apiKey: api.anthropicKey.trim(), model: m, modelName: `Claude (${m.replace(/-latest$/i, '')})`, endpoint: 'https://api.anthropic.com/v1/messages', authHeader: 'anthropic' });
    }
    if ((api.openaiKey || '').trim()) {
      const m = (api.openaiModel || 'gpt-4o-mini').trim();
      candidates.push({ provider: 'openai', apiKey: api.openaiKey.trim(), model: m, modelName: `ChatGPT (${m})`, endpoint: 'https://api.openai.com/v1/chat/completions', authHeader: 'bearer' });
    }
    if ((api.customKey || '').trim() && (api.customEndpoint || '').trim() && (api.customModel || '').trim()) {
      candidates.push({ provider: 'custom', apiKey: api.customKey.trim(), model: api.customModel.trim(), modelName: (api.customName || api.customModel).trim(), endpoint: api.customEndpoint.trim(), authHeader: api.customAuthHeader || 'bearer' });
    }
    if ((api.openRouterKey || '').trim()) {
      const m = (api.openRouterModel || 'openrouter/free').trim();
      candidates.push({ provider: 'openrouter', apiKey: api.openRouterKey.trim(), model: m, modelName: m.split('/').pop().replace(':free', '') || 'OpenRouter', endpoint: 'https://openrouter.ai/api/v1/chat/completions', authHeader: 'bearer' });
    }
    if ((api.primaryKey || '').trim()) {
      const liveList = Array.isArray(api.liveGeminiModels) ? api.liveGeminiModels.filter((x) => x && x.id && !/imagen|veo|embedding|aqa|tts|live|audio/i.test(x.id)) : [];
      const m = (api.geminiCustomModel || '').trim() || (liveList[0]?.id) || 'gemini-2.5-flash';
      const nice = GeminiAPI._formatGeminiModelLabel ? GeminiAPI._formatGeminiModelLabel(m) : m;
      candidates.push({ provider: 'gemini', apiKey: api.primaryKey.trim(), model: m, modelName: `Gemini ${nice}`, endpoint: '', authHeader: 'gemini' });
    }
    if ((api.secondaryKey || '').trim() && api.secondaryKey.trim() !== (api.primaryKey || '').trim()) {
      const liveList = Array.isArray(api.liveGeminiModels) ? api.liveGeminiModels.filter((x) => x && x.id && !/imagen|veo|embedding|aqa|tts|live|audio/i.test(x.id)) : [];
      const m = (liveList[1]?.id) || (liveList[0]?.id) || 'gemini-2.5-flash';
      const nice = GeminiAPI._formatGeminiModelLabel ? GeminiAPI._formatGeminiModelLabel(m) : m;
      candidates.push({ provider: 'gemini', apiKey: api.secondaryKey.trim(), model: m, modelName: `Gemini ${nice}`, endpoint: '', authHeader: 'gemini' });
    }

    if (candidates.length === 0) {
      App.toast('अ‍ॅप सेटिंग्जमध्ये कोणतीही सेव्ह API Key सापडली नाही.');
      return;
    }

    let imported = 0;
    for (const cand of candidates) {
      const already = c.slots.some((s) => String(s.apiKey || '').trim() === cand.apiKey && s.model === cand.model);
      if (already) continue;
      const emptySlot = c.slots.find((s) => !String(s.apiKey || '').trim());
      if (!emptySlot) break;
      emptySlot.provider = cand.provider;
      emptySlot.apiKey = cand.apiKey;
      emptySlot.model = cand.model;
      emptySlot.modelName = cand.modelName;
      emptySlot.endpoint = cand.endpoint;
      emptySlot.authHeader = cand.authHeader;
      emptySlot.enabled = true;
      emptySlot.verified = true;
      imported++;
    }
    Store.save();
    App.toast(imported > 0 ? `✓ ${imported} API Key(s) Council मध्ये जोडल्या!` : 'सर्व सेव्ह केलेल्या की आधीच Council मध्ये आहेत.');
    this.openCouncilKeysSheet();
    if (App.currentView === 'council') this.renderCouncilRoom();
  },

  toggleCouncilVerdict(checked) {
    const c = this._ensureCouncilState();
    c.includeVerdict = Boolean(checked);
    Store.save();
  },

  onCouncilSlotProvChange(slotNum) {
    const provSel = document.getElementById(`cslot-prov-${slotNum}`);
    const modInput = document.getElementById(`cslot-mod-${slotNum}`);
    const epWrap = document.getElementById(`cslot-ep-wrap-${slotNum}`);
    const epInput = document.getElementById(`cslot-ep-${slotNum}`);
    const prov = provSel?.value || 'auto';
    const meta = this.COUNCIL_PROVIDER_META[prov] || this.COUNCIL_PROVIDER_META.custom;
    if (modInput && meta.defaultModel && !modInput.value.trim()) {
      modInput.placeholder = meta.defaultModel;
    }
    if (epWrap) epWrap.classList.toggle('hidden', prov !== 'custom');
    if (epInput && meta.endpoint && prov !== 'custom') epInput.value = meta.endpoint;
  },

  onCouncilSlotKeyInput(slotNum) {
    const keyInput = document.getElementById(`cslot-key-${slotNum}`);
    const provSel = document.getElementById(`cslot-prov-${slotNum}`);
    if (!keyInput || !provSel || provSel.value !== 'auto') return;
    const guessed = this._detectCouncilProviderFromKey(keyInput.value, 'auto');
    if (guessed && guessed !== 'auto') {
      const hintEl = document.getElementById(`cslot-status-${slotNum}`);
      const meta = this.COUNCIL_PROVIDER_META[guessed];
      if (hintEl && meta) hintEl.textContent = `ओळखलेलं प्रोव्हायडर: ${meta.label} — आता 'Verify & Save' दाबा.`;
    }
  },

  openCouncilKeysSheet() {
    const c = this._ensureCouncilState();
    const provOptions = Object.entries(this.COUNCIL_PROVIDER_META)
      .map(([k, v]) => ({ id: k, label: v.label }));

    const slotsHtml = c.slots.map((sl) => {
      const hasKey = Boolean(String(sl.apiKey || '').trim());
      const dispName = hasKey ? this._formatCouncilSlotDisplayName(sl) : 'Not configured';
      const masked = hasKey && typeof SecureVault !== 'undefined' && SecureVault.maskLast4
        ? SecureVault.maskLast4(sl.apiKey)
        : (hasKey ? '••••' + sl.apiKey.slice(-4) : '');
      const optsHtml = provOptions.map((o) =>
        `<option value="${o.id}" ${(sl.provider || 'auto') === o.id ? 'selected' : ''}>${MD.escapeHtml(o.label)}</option>`
      ).join('');

      return `
        <div class="wac-key-card ${hasKey && sl.enabled ? 'is-active' : ''}" style="--slot-color:${MD.escapeHtml(sl.color)}">
          <div class="wac-key-head">
            <div class="wac-key-title">
              <span>${sl.icon}</span>
              <div>
                <div class="wac-key-num">API Key ${sl.slot} ${hasKey ? `<span class="wac-model-pill">${MD.escapeHtml(dispName)}</span>` : ''}</div>
                <div class="wac-key-sub">${hasKey ? `Saved (${MD.escapeHtml(masked)}) • ${MD.escapeHtml(sl.role)}` : 'की टाकून Verify करा — मॉडेलचं नाव आपोआप दिसेल'}</div>
              </div>
            </div>
            <label class="wac-switch" title="Enable/Disable member">
              <input type="checkbox" ${sl.enabled && hasKey ? 'checked' : ''} ${!hasKey ? 'disabled' : ''} onchange="ProTools.toggleCouncilSlotEnabled(${sl.slot}, this.checked)" />
              <span class="wac-slider"></span>
            </label>
          </div>

          <div class="wac-key-fields">
            <input id="cslot-key-${sl.slot}" type="password" class="input" autocomplete="off"
              value="" placeholder="${hasKey ? `Saved (${MD.escapeHtml(masked)}) — बदलण्यासाठी नवी की पेस्ट करा` : `API Key ${sl.slot} इथे पेस्ट करा...`}"
              oninput="ProTools.onCouncilSlotKeyInput(${sl.slot})" />

            <div class="wac-key-grid">
              <select id="cslot-prov-${sl.slot}" class="select" onchange="ProTools.onCouncilSlotProvChange(${sl.slot})">
                ${optsHtml}
              </select>
              <input id="cslot-mod-${sl.slot}" type="text" class="input"
                value="${MD.escapeHtml(sl.model || '')}"
                placeholder="Model ID (Auto)" />
            </div>

            <div id="cslot-ep-wrap-${sl.slot}" class="${sl.provider === 'custom' ? '' : 'hidden'}">
              <input id="cslot-ep-${sl.slot}" type="text" class="input"
                value="${MD.escapeHtml(sl.endpoint || '')}"
                placeholder="https://.../v1/chat/completions" />
            </div>

            <input id="cslot-role-${sl.slot}" type="text" class="input"
              value="${MD.escapeHtml(sl.role || '')}"
              placeholder="भूमिका (उदा. मुख्य विश्लेषक / टीकाकार)" />

            <div id="cslot-status-${sl.slot}" class="wac-slot-status">
              ${hasKey ? `✓ सक्रिय मॉडेल: ${MD.escapeHtml(dispName)} (${MD.escapeHtml(sl.model || 'auto')})` : ''}
            </div>

            <div class="wac-key-actions">
              <button type="button" class="btn btn-primary btn-sm" onclick="ProTools.verifyAndDetectCouncilSlot(${sl.slot})">Verify &amp; Save</button>
              ${hasKey ? `<button type="button" class="btn btn-danger btn-sm" onclick="ProTools.clearCouncilSlot(${sl.slot})">Clear</button>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    App.openFullscreenModal(`
      <div class="wac-keys-modal" onclick="event.stopPropagation()">
        <header class="top-bar">
          <div class="top-bar-left">
            <button type="button" class="icon-btn" onclick="App.closeModal()"><i data-lucide="arrow-left"></i></button>
            <span class="top-bar-title">AI Council Keys (1–5)</span>
          </div>
          <div class="top-bar-right">
            <button type="button" class="btn btn-secondary btn-sm" onclick="ProTools.importMainKeysToCouncil()">Import Keys</button>
          </div>
        </header>
        <div class="wac-keys-scroll">
          <div class="wac-keys-note">
            इथे <strong>API Key 1 ते 5</strong> पैकी कितीही (१ ते ५) की टाका — <strong>Sarvam, Gemini, ChatGPT, Claude, Grok, Groq, OpenRouter</strong> किंवा Custom API. जी की टाकाल फक्त त्याचं खरं मॉडेल नाव ग्रुपमध्ये दिसेल.
          </div>
          <label class="wac-verdict-toggle">
            <input type="checkbox" ${c.includeVerdict ? 'checked' : ''} onchange="ProTools.toggleCouncilVerdict(this.checked)" />
            <span>👑 सर्व सदस्यांनंतर अंतिम निष्कर्ष (Final Verdict) दाखवा</span>
          </label>
          ${slotsHtml}
        </div>
      </div>
    `);
  },

  async _invokeCouncilSlot(sl, { promptText, systemInstruction, signal }) {
    const key = String(sl.apiKey || '').trim();
    if (!key) throw new Error(`API Key ${sl.slot} रिकामी आहे.`);
    const prov = sl.provider && sl.provider !== 'auto' ? sl.provider : this._detectCouncilProviderFromKey(key, 'auto');
    const meta = this.COUNCIL_PROVIDER_META[prov] || this.COUNCIL_PROVIDER_META.custom;
    const modelId = String(sl.model || meta.defaultModel || '').trim();
    const endpoint = String(sl.endpoint || meta.endpoint || '').trim();

    if (prov === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(key)}`;
      const body = {
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        generationConfig: { temperature: 0.7 }
      };
      if (systemInstruction) {
        body.systemInstruction = { parts: [{ text: systemInstruction }] };
      }
      const res = await this._fetchWithTimeoutCouncil(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal
      }, 65000);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts.filter((p) => !p.thought && typeof p.text === 'string').map((p) => p.text).join('\n').trim();
      if (!text) throw new Error('Gemini कडून रिकामा प्रतिसाद आला.');
      return text;
    }

    if (prov === 'anthropic') {
      const res = await this._fetchWithTimeoutCouncil('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: modelId || 'claude-3-5-sonnet-latest',
          max_tokens: 2048,
          temperature: 0.7,
          ...(systemInstruction ? { system: systemInstruction } : {}),
          messages: [{ role: 'user', content: promptText }]
        }),
        signal
      }, 65000);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || `Claude HTTP ${res.status}`);
      const text = (data?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      if (!text) throw new Error('Claude कडून रिकामा प्रतिसाद आला.');
      return text;
    }

    // OpenAI-compatible (Sarvam, OpenAI, Grok xAI, Groq, OpenRouter, Custom)
    if (!endpoint) throw new Error('Endpoint URL सेट नाही.');
    const headers = { 'Content-Type': 'application/json' };
    if (sl.authHeader === 'api-subscription-key' || prov === 'sarvam') {
      headers['api-subscription-key'] = key;
    } else {
      headers['Authorization'] = `Bearer ${key}`;
    }
    if (prov === 'openrouter') {
      headers['HTTP-Referer'] = window.location.origin || 'https://lavanya.ai';
      headers['X-Title'] = 'Lavanya AI Council';
    }
    const messages = [];
    if (systemInstruction) messages.push({ role: 'system', content: systemInstruction });
    messages.push({ role: 'user', content: promptText });

    const bodyObj = {
      model: modelId,
      messages,
      temperature: 0.7,
      max_tokens: prov === 'sarvam' ? 4096 : 2048
    };
    if (prov === 'sarvam') {
      bodyObj.reasoning_effort = 'low';
    }

    const res = await this._fetchWithTimeoutCouncil(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyObj),
      signal
    }, 65000);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || data?.detail || data?.message || `${meta.label} HTTP ${res.status}`);
    const msgContent = data?.choices?.[0]?.message?.content;
    let raw = '';
    if (typeof msgContent === 'string') raw = msgContent;
    else if (Array.isArray(msgContent)) raw = msgContent.map((c) => c?.text || '').join('\n');
    const clean = typeof GeminiAPI !== 'undefined' && GeminiAPI._splitInlineThinkTags
      ? GeminiAPI._splitInlineThinkTags(raw).visible.trim()
      : raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
    if (!clean) throw new Error(`${this._formatCouncilSlotDisplayName(sl)} कडून रिकामा प्रतिसाद आला.`);
    return clean;
  },

  clearCouncilMessages() {
    if (this._councilBusy) this.stopCouncilRun();
    const c = this._ensureCouncilState();
    c.messages = [];
    Store.save();
    this.renderCouncilRoom();
    App.toast('AI Council ग्रुप चॅट स्वच्छ झाली.');
  },

  stopCouncilRun() {
    if (this._councilAbort) {
      try { this._councilAbort.abort(); } catch (_) {}
      this._councilAbort = null;
    }
    this._councilBusy = false;
    this._councilTyping = null;
    this._paintCouncilFeed();
  },

  _paintCouncilFeed() {
    const feed = document.getElementById('wac-feed');
    const sendBtn = document.getElementById('wac-send-btn');
    if (sendBtn) {
      sendBtn.classList.toggle('is-stop', this._councilBusy);
      sendBtn.innerHTML = this._councilBusy
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="5" width="14" height="14" rx="3"/></svg>'
        : '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';
    }
    if (!feed) return;
    const c = this._ensureCouncilState();
    const activeSlots = this.getActiveCouncilSlots();

    if (c.messages.length === 0 && !this._councilTyping) {
      feed.innerHTML = `
        <div class="wac-empty">
          <div class="wac-empty-ic">👥</div>
          <h3>AI Council WhatsApp Group</h3>
          <p>
            ${activeSlots.length > 0
              ? `सध्या <strong>${activeSlots.length} सदस्य</strong> सक्रिय आहेत: ${activeSlots.map((s) => MD.escapeHtml(this._formatCouncilSlotDisplayName(s))).join(', ')}. खाली कोणताही प्रश्न विचार — प्रत्येक सदस्य एकामागून एक आपलं मत मांडेल.`
              : `सुरू करण्यासाठी वरच्या <strong>Keys (0/5)</strong> बटणावर टॅप करून <strong>API Key 1 ते 5</strong> जोडा. जी की टाकाल त्या मॉडेलचं खरं नाव आपोआप ग्रुप सदस्य म्हणून दिसेल.`}
          </p>
          ${activeSlots.length === 0 ? `
            <button type="button" class="btn btn-primary" onclick="ProTools.openCouncilKeysSheet()">⚙️ API Keys (1–5) सेट करा</button>
          ` : ''}
        </div>
      `;
      return;
    }

    const msgsHtml = c.messages.map((m, idx) => {
      if (m.role === 'user') {
        return `
          <div class="wac-row wac-row-me">
            <div class="wac-bubble wac-bubble-me">
              <div class="wac-msg-text">${MD.escapeHtml(m.text || '')}</div>
              <div class="wac-meta"><span>${MD.escapeHtml(m.time || '')}</span><span class="wac-ticks">✓✓</span></div>
            </div>
          </div>
        `;
      }
      const isVerdict = Boolean(m.isVerdict);
      const isError = Boolean(m.isError);
      return `
        <div class="wac-row wac-row-ai">
          <div class="wac-bubble ${isVerdict ? 'wac-bubble-verdict' : 'wac-bubble-ai'} ${isError ? 'wac-bubble-err' : ''}" style="--m-color:${MD.escapeHtml(m.color || '#4c8df6')}">
            <div class="wac-sender-line">
              <span class="wac-sender-name">${MD.escapeHtml(m.icon || '🤖')} ${MD.escapeHtml(m.senderName || 'AI')}</span>
              <span class="wac-sender-role">${MD.escapeHtml(m.senderRole || '')}</span>
            </div>
            <div class="wac-body ai-body">${MD.render(m.text || '')}</div>
            <div class="wac-foot">
              <div class="wac-mini-acts">
                <button type="button" onclick="Voice.speak(decodeURIComponent('${encodeURIComponent(m.text || '')}'), 'wac_${idx}', this)">🔊 ऐका</button>
                <button type="button" onclick="ChatUI.copyMsg('${encodeURIComponent(m.text || '')}')">📋 Copy</button>
              </div>
              <span class="wac-time">${MD.escapeHtml(m.time || '')}</span>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const typingHtml = this._councilTyping
      ? `
        <div class="wac-row wac-row-ai">
          <div class="wac-typing-pill" style="--m-color:${MD.escapeHtml(this._councilTyping.color || '#4c8df6')}">
            <span>${MD.escapeHtml(this._councilTyping.icon || '💬')} <strong>${MD.escapeHtml(this._councilTyping.name)}</strong> (${MD.escapeHtml(this._councilTyping.role)}) typing...</span>
            <span class="wa-typing-dots"><span></span><span></span><span></span></span>
          </div>
        </div>`
      : '';

    feed.innerHTML = msgsHtml + typingHtml;
    requestAnimationFrame(() => {
      feed.scrollTop = feed.scrollHeight;
    });
  },

  async sendCouncilMessage(forcedQuestion = null) {
    if (this._councilBusy) {
      this.stopCouncilRun();
      return;
    }
    const inp = document.getElementById('wac-input');
    const q = String(forcedQuestion !== null ? forcedQuestion : (inp?.value || '')).trim();
    if (!q) return;

    const activeSlots = this.getActiveCouncilSlots();
    if (activeSlots.length === 0) {
      App.toast('आधी किमान १ API Key जोडा (API Keys 1–5).', 3000);
      this.openCouncilKeysSheet();
      return;
    }

    if (inp) {
      inp.value = '';
      inp.style.height = 'auto';
      inp.blur();
    }

    const c = this._ensureCouncilState();
    const nowTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    c.messages.push({
      id: Store.uid('wac'),
      role: 'user',
      text: q,
      time: nowTime()
    });
    Store.save();

    this._councilBusy = true;
    this._councilAbort = new AbortController();
    const signal = this._councilAbort.signal;
    this._paintCouncilFeed();

    const priorContext = c.messages.slice(-10, -1).map((m) => {
      if (m.role === 'user') return `User: ${String(m.text || '').slice(0, 500)}`;
      return `${m.senderName} (${m.senderRole}): ${String(m.text || '').slice(0, 450)}`;
    }).join('\n\n');
    const priorBlock = priorContext ? `PREVIOUS GROUP CHAT CONTEXT:\n${priorContext}\n\n---\n` : '';
    const langRule = 'Match the exact language of the user (if Marathi/Marathish -> natural Devanagari Marathi; if English -> clear English). Write like a sharp WhatsApp group expert message: 3-5 concrete bullet points, direct, zero fluff.';

    const roundReplies = [];

    try {
      for (let i = 0; i < activeSlots.length; i++) {
        if (signal.aborted) break;
        const sl = activeSlots[i];
        const dispName = this._formatCouncilSlotDisplayName(sl);
        const roleLabel = sl.role || `Member ${sl.slot}`;

        this._councilTyping = { name: dispName, role: roleLabel, icon: sl.icon, color: sl.color };
        this._paintCouncilFeed();

        const othersSoFar = roundReplies.map((r) => `${r.senderName} (${r.senderRole}) SAID:\n${r.text}`).join('\n\n');
        const promptText = i === 0
          ? `${priorBlock}USER QUESTION:\n${q}\n\nYou are speaking FIRST in this WhatsApp-style AI Council group (${activeSlots.length} members). Give a clear, concrete core analysis from your role (${roleLabel}).`
          : `${priorBlock}USER QUESTION:\n${q}\n\n${othersSoFar}\n\nNow reply directly in this group chat as ${dispName} (${roleLabel}). Reference previous members candidly — add what they missed, point out risks or smarter practical steps without repeating them.`;

        const sysPrompt = `You are ${dispName}, Slot #${sl.slot} (${roleLabel}) in a live multi-AI WhatsApp group discussion. ${langRule}`;

        try {
          const replyText = await this._invokeCouncilSlot(sl, { promptText, systemInstruction: sysPrompt, signal });
          const msgObj = {
            id: Store.uid('wac'),
            role: 'model',
            slot: sl.slot,
            senderName: dispName,
            senderRole: `Key ${sl.slot} • ${roleLabel}`,
            icon: sl.icon,
            color: sl.color,
            text: replyText,
            time: nowTime()
          };
          roundReplies.push(msgObj);
          c.messages.push(msgObj);
          Store.save();
          this._paintCouncilFeed();
        } catch (slotErr) {
          if (slotErr?.name === 'AbortError' || signal.aborted) break;
          c.messages.push({
            id: Store.uid('wac'),
            role: 'model',
            slot: sl.slot,
            senderName: dispName,
            senderRole: `Key ${sl.slot} • Error`,
            icon: '⚠️',
            color: '#f28b82',
            isError: true,
            text: `**${dispName} त्रुटी:** ${slotErr.message}`,
            time: nowTime()
          });
          Store.save();
          this._paintCouncilFeed();
        }
      }

      if (!signal.aborted && c.includeVerdict && roundReplies.length >= 2) {
        const judgeSlot = activeSlots[0];
        const judgeName = this._formatCouncilSlotDisplayName(judgeSlot);
        this._councilTyping = { name: judgeName, role: 'अंतिम निष्कर्ष', icon: '👑', color: '#fdd663' };
        this._paintCouncilFeed();
        try {
          const debateTranscript = roundReplies.map((r) => `--- ${r.senderName} (${r.senderRole}) ---\n${r.text}`).join('\n\n');
          const verdictText = await this._invokeCouncilSlot(judgeSlot, {
            promptText: `${priorBlock}USER QUESTION:\n${q}\n\n${debateTranscript}\n\nDeliver one crisp FINAL VERDICT for this group:\n1. स्पष्ट निर्णय (Clear Decision)\n2. दोन्ही बाजूंचा समतोल सारांश\n3. पुढची ३ ठोस पावले`,
            systemInstruction: `You are summarizing a multi-AI group debate into one decisive Final Verdict. ${langRule}`,
            signal
          });
          c.messages.push({
            id: Store.uid('wac'),
            role: 'model',
            slot: judgeSlot.slot,
            senderName: `अंतिम निष्कर्ष • ${judgeName}`,
            senderRole: 'Final Verdict',
            icon: '👑',
            color: '#fdd663',
            isVerdict: true,
            text: verdictText,
            time: nowTime()
          });
          Store.save();
        } catch (vErr) {
          if (vErr?.name !== 'AbortError' && !signal.aborted) {
            App.toast(`Verdict त्रुटी: ${vErr.message}`, 3200);
          }
        }
      }
    } finally {
      this._councilBusy = false;
      this._councilTyping = null;
      this._councilAbort = null;
      this._paintCouncilFeed();
    }
  },

  renderCouncilRoom(initialQuestion = null) {
    const pane = document.getElementById('view-council');
    if (!pane) return;
    const c = this._ensureCouncilState();
    const activeSlots = this.getActiveCouncilSlots();
    const subtitle = activeSlots.length > 0
      ? activeSlots.map((s) => this._formatCouncilSlotDisplayName(s)).join(', ')
      : 'Tap Keys (0/5) to add API Keys 1–5';

    const chipsHtml = activeSlots.length > 0
      ? `<div class="wac-members-bar">
           ${activeSlots.map((s) => `
             <button type="button" class="wac-member-chip" style="--m-color:${MD.escapeHtml(s.color)}" onclick="ProTools.openCouncilKeysSheet()">
               <span>${s.icon}</span>
               <span>${MD.escapeHtml(this._formatCouncilSlotDisplayName(s))}</span>
             </button>
           `).join('')}
         </div>`
      : '';

    pane.innerHTML = `
      <div class="wac-shell">
        <header class="wac-header">
          <div class="wac-header-left">
            <button type="button" class="icon-btn" title="Back to Chat" onclick="App.navigate('chat')">
              <i data-lucide="arrow-left"></i>
            </button>
            <div class="wac-group-avatar" onclick="ProTools.openCouncilKeysSheet()">👥</div>
            <div class="wac-group-meta" onclick="ProTools.openCouncilKeysSheet()">
              <div class="wac-group-title">AI Council Group</div>
              <div class="wac-group-sub">${MD.escapeHtml(subtitle)}</div>
            </div>
          </div>
          <div class="wac-header-right">
            <button type="button" class="wac-keys-btn" onclick="ProTools.openCouncilKeysSheet()">
              <i data-lucide="key-round"></i>
              <span>Keys (${activeSlots.length}/5)</span>
            </button>
            <button type="button" class="icon-btn" title="Clear group chat" onclick="ProTools.clearCouncilMessages()">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </header>

        ${chipsHtml}

        <div id="wac-feed" class="wac-feed"></div>

        <div class="wac-composer-wrap">
          <div class="wac-composer">
            <textarea id="wac-input" class="wac-input" rows="1" lang="mr"
              placeholder="ग्रुपमध्ये प्रश्न विचारा..."
              oninput="this.style.height='auto';this.style.height=Math.min(this.scrollHeight,120)+'px'"
              onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();ProTools.sendCouncilMessage();}"></textarea>
            <button type="button" id="wac-send-btn" class="wac-send-btn" title="Send" onclick="ProTools.sendCouncilMessage()"></button>
          </div>
        </div>
      </div>
    `;

    App.refreshIcons();
    this._paintCouncilFeed();

    if (initialQuestion && typeof initialQuestion === 'string' && initialQuestion.trim()) {
      setTimeout(() => this.sendCouncilMessage(initialQuestion.trim()), 80);
    }
  }

};
