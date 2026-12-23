(function () {
  'use strict';

  let MODELS = [];

  const PRESETS = {
    video: [
      { label: 'Misty Forest Drone', prompt: 'Slow cinematic aerial glide over a quiet misty pine forest at dawn, warm golden light filtering through fog, smooth camera movement' },
      { label: 'Calm Ocean Waves', prompt: 'Macro slow-motion shot of gentle turquoise ocean waves rolling across pale sand at sunset, soft golden reflections, 35mm film grain' },
      { label: 'Animate Portrait', prompt: 'Subtle natural breeze moving hair and soft warm window light shifting slowly across the scene, steady tripod shot' }
    ],
    image: [
      { label: 'Minimalist Poster', prompt: 'Calm editorial poster on warm linen paper reading "ROGAISTUDIO" in refined serif typography, soft sage botanical shadows, studio lighting' },
      { label: 'Architectural Light', prompt: 'Serene minimalist concrete and oak courtyard bathed in afternoon sunlight, quiet reflecting pool, soft shadows, architectural photography' },
      { label: 'Edit Background', prompt: 'Replace the background with a calm sunlit stone terrace overlooking misty hills, preserving natural lighting on the subject' }
    ]
  };

  const state = {
    authenticated: false,
    oauthConfigured: false,
    user: null,
    recentRuns: [],
    section: 'chat',
    mode: 't2v',
    modelId: 'rog-flash-t2v',
    refFile: null,
    refImageName: '',
    isGenerating: false,
    lenis: null,
    showcaseFilter: 'all',
    showcaseQuery: '',
    dropdownQuery: '',
    zeroGpuPaused: false
  };

  let toastTimer = null;

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }

  // Client-side binary magic-byte validation matching server rules (PNG, JPEG, WebP only; max 10 MB)
  async function validateSelectedImage(file) {
    if (!file) return { ok: false, error: 'No file selected.' };
    if (file.size > 10 * 1024 * 1024) return { ok: false, error: 'Image exceeds the 10 MB limit.' };
    const buf = await file.slice(0, 12).arrayBuffer();
    const b = new Uint8Array(buf);
    const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    const isJpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    const isWebp = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
    if (!isPng && !isJpg && !isWebp) {
      return { ok: false, error: 'Only PNG, JPEG, and WebP images are permitted (SVG/HTML blocked).' };
    }
    return { ok: true };
  }

  async function apiJson(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Request failed (HTTP ' + res.status + ').');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function isModelVisible(m) {
    if (state.zeroGpuPaused && m.provider === 'hf') return false;
    return true;
  }

  function getModelsForCurrentSelection() {
    return MODELS.filter((m) => isModelVisible(m) && m.section === state.section && m.mode === state.mode);
  }

  function getActiveModel() {
    const list = getModelsForCurrentSelection();
    return list.find((m) => m.id === state.modelId) || list[0] || MODELS[0] || null;
  }

  function scrollToStudio() {
    const target = document.getElementById('studio');
    if (!target) return;
    if (state.lenis && typeof state.lenis.scrollTo === 'function') {
      state.lenis.scrollTo(target, { offset: -70, duration: 1.15 });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      const input = document.getElementById('promptInput');
      if (input) input.focus({ preventScroll: true });
    }, 650);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('open');
    if (id === 'creditsModal') renderCreditsModal();
    if (id === 'adminModal') loadAdminDashboard();
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }

  function renderAccountUI() {
    const u = state.user;
    const headerCreditsText = document.getElementById('headerCreditsText');
    const headerAdminBtn = document.getElementById('headerAdminBtn');
    const studioCreditsLabel = document.getElementById('studioCreditsLabel');
    const studioAuthLabel = document.getElementById('studioAuthLabel');
    const lockedHeading = document.getElementById('lockedHeading');
    const lockedSubtext = document.getElementById('lockedSubtext');
    const lockedAuthBtn = document.getElementById('lockedAuthBtn');

    if (state.authenticated && u) {
      headerCreditsText.textContent = u.isOwner ? 'Owner • ' + u.creditBalance + ' cr' : u.creditBalance + ' Credits';
      headerAdminBtn.style.display = u.isOwner ? 'inline-flex' : 'none';
      studioCreditsLabel.textContent = u.isOwner ? 'Owner • Unlimited' : u.creditBalance + ' Credits';
      studioAuthLabel.textContent = u.displayName || u.email;
      lockedHeading.textContent = u.isOwner ? 'Owner Studio Ready' : 'Ready to generate';
      lockedSubtext.textContent = 'Signed in as ' + u.email + '. Enter your prompt above and press Generate.';
      lockedAuthBtn.style.display = 'none';
    } else {
      headerCreditsText.textContent = 'Sign in • 200 Free';
      headerAdminBtn.style.display = 'none';
      studioCreditsLabel.textContent = 'Sign in • 200 Free';
      studioAuthLabel.textContent = 'Sign in with Google';
      lockedHeading.textContent = 'Sign in with Google to start generating';
      lockedSubtext.textContent = 'First-time Google accounts receive 200 free starter credits once. Enter your prompt above and click Generate.';
      lockedAuthBtn.style.display = 'inline-flex';
    }
    renderHistory();
    if (typeof renderOwnerVaultUI === 'function') renderOwnerVaultUI();
  }

  function renderCreditsModal() {
    const u = state.user;
    const accountLine = document.getElementById('creditsAccountLine');
    const balanceEl = document.getElementById('modalCreditBalance');
    const signOutBtn = document.getElementById('signOutBtn');
    const signOutAllBtn = document.getElementById('signOutAllBtn');
    const msgEl = document.getElementById('promoFormMsg');
    msgEl.className = 'form-msg';
    msgEl.textContent = '';

    if (state.authenticated && u) {
      accountLine.textContent = 'Verified Google account: ' + u.displayName + ' (' + u.email + ')';
      balanceEl.textContent = u.isOwner ? 'Owner (' + u.creditBalance + ' cr)' : u.creditBalance + ' Credits';
      signOutBtn.style.display = 'inline-flex';
      signOutAllBtn.style.display = 'inline-flex';
    } else {
      accountLine.textContent = 'Sign in with Google first to view your server-managed credit balance and redeem promo codes.';
      balanceEl.textContent = '0 Credits';
      signOutBtn.style.display = 'none';
      signOutAllBtn.style.display = 'none';
    }
  }

  function renderHistory() {
    const wrap = document.getElementById('sessionHistory');
    const list = document.getElementById('historyList');
    list.innerHTML = '';
    if (!state.authenticated || !state.recentRuns.length) {
      wrap.classList.remove('has-items');
      return;
    }
    wrap.classList.add('has-items');
    state.recentRuns.slice(0, 8).forEach((item) => {
      const pill = document.createElement('div');
      pill.className = 'history-pill';
      pill.textContent = item.model_id + ' (' + item.status + ' • -' + item.credits_charged + ' cr)';
      list.appendChild(pill);
    });
  }

  function renderShowcaseCards() {
    const grid = document.getElementById('showcaseGrid');
    if (!grid) return;
    const q = state.showcaseQuery.trim().toLowerCase();
    const items = MODELS.filter((m) => {
      if (!isModelVisible(m)) return false;
      const catOk = state.showcaseFilter === 'all' || m.mode === state.showcaseFilter;
      const qOk = !q || m.name.toLowerCase().includes(q) || m.summary.toLowerCase().includes(q) || (m.license || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
    grid.innerHTML = '';
    if (!items.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;padding:28px;text-align:center;color:#9db5b0;">No models match your search.</div>';
      return;
    }

    items.forEach((m) => {
      const card = document.createElement('article');
      card.className = 'model-showcase-card';
      const badgeClass = m.section === 'video' ? 'badge-video' : 'badge-image';
      card.innerHTML = `
        <div>
          <div class="card-badges">
            <span class="badge ${badgeClass}">${escapeHtml(m.mode.toUpperCase())} • ${escapeHtml(m.tier)}</span>
            <span class="badge badge-license">${escapeHtml(m.license)}</span>
          </div>
          <h3 class="card-title">${escapeHtml(m.name)}</h3>
          <p class="card-text">${escapeHtml(m.summary)}</p>
        </div>
        <div class="card-footer">
          <span class="credit-price">${m.credits} Credits</span>
          <button type="button" class="btn btn-secondary btn-sm launch-model-btn">Use in Studio &rarr;</button>
        </div>
      `;
      card.querySelector('.launch-model-btn').addEventListener('click', () => {
        state.section = m.section;
        state.mode = m.mode;
        state.modelId = m.id;
        renderStudio();
        scrollToStudio();
      });
      grid.appendChild(card);
    });
  }

  function renderDropdownOptions(dropdown, availableModels, activeId) {
    const container = dropdown.querySelector('#dropdownOptionsList');
    if (!container) return;
    container.innerHTML = '';
    const q = state.dropdownQuery.trim().toLowerCase();
    const sourceList = q
      ? MODELS.filter((m) => isModelVisible(m) && (m.name.toLowerCase().includes(q) || (m.tier || '').toLowerCase().includes(q) || m.mode.includes(q)))
      : availableModels;

    if (!sourceList.length) {
      const empty = document.createElement('div');
      empty.style.cssText = 'padding:16px;text-align:center;font-size:0.8rem;color:#9db5b0;';
      empty.textContent = 'No models found.';
      container.appendChild(empty);
      return;
    }

    sourceList.forEach((m) => {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'model-option' + (m.id === activeId ? ' selected' : '');
      opt.innerHTML = `
        <div>
          <div class="model-opt-name">${escapeHtml(m.name)}</div>
          <div class="model-opt-meta">${escapeHtml(m.mode.toUpperCase())} • ${escapeHtml(m.tier)} • ${escapeHtml(m.license)}</div>
        </div>
        <span class="model-cost-tag">${m.credits} cr</span>
      `;
      opt.addEventListener('click', () => {
        state.section = m.section;
        state.mode = m.mode;
        state.modelId = m.id;
        state.dropdownQuery = '';
        dropdown.classList.remove('open');
        document.getElementById('modelPickerBtn').setAttribute('aria-expanded', 'false');
        renderStudio();
      });
      container.appendChild(opt);
    });
  }

  function renderZeroGpuBanner() {
    let banner = document.getElementById('zeroGpuPausedBanner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'zeroGpuPausedBanner';
      banner.style.cssText = 'display:none;padding:12px 16px;border-radius:14px;background:rgba(217,179,140,0.14);border:1px solid rgba(217,179,140,0.35);color:#f3dfc8;font-size:0.82rem;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;';
      const studioBody = document.querySelector('.studio-body');
      if (studioBody) studioBody.prepend(banner);
    }
    if (state.zeroGpuPaused) {
      const availCount = MODELS.filter(isModelVisible).length;
      banner.style.display = 'flex';
      banner.innerHTML = '<span><strong>Daily ZeroGPU quota reached:</strong> Hugging Face ZeroGPU models are hidden for now so you won\'t hit errors. Showing <strong>' + availCount + ' available models</strong> (ROG Flash 15s Video &amp; Cloudflare Workers AI).</span><button type="button" id="restoreZeroGpuBtn" class="studio-chip" style="padding:5px 12px;font-size:0.74rem;">Show ZeroGPU Again</button>';
      const btn = document.getElementById('restoreZeroGpuBtn');
      if (btn) {
        btn.addEventListener('click', () => {
          state.zeroGpuPaused = false;
          renderShowcaseCards();
          renderStudio();
          showToast('ZeroGPU models restored');
        });
      }
    } else {
      banner.style.display = 'none';
    }
  }

  function renderStudio() {
    const isChat = state.section === 'chat';
    const tabChat = document.getElementById('tabChat');
    const tabVideo = document.getElementById('tabVideo');
    const tabImage = document.getElementById('tabImage');
    if (tabChat) { tabChat.classList.toggle('active', isChat); tabChat.setAttribute('aria-selected', isChat ? 'true' : 'false'); }
    if (tabVideo) { tabVideo.classList.toggle('active', state.section === 'video'); tabVideo.setAttribute('aria-selected', state.section === 'video' ? 'true' : 'false'); }
    if (tabImage) { tabImage.classList.toggle('active', state.section === 'image'); tabImage.setAttribute('aria-selected', state.section === 'image' ? 'true' : 'false'); }
    const chatBody = document.getElementById('chatStudioBody');
    const mediaBody = document.getElementById('mediaStudioBody');
    if (chatBody) chatBody.style.display = isChat ? 'flex' : 'none';
    if (mediaBody) mediaBody.style.display = isChat ? 'none' : '';
    if (isChat || !MODELS.length) return;
    renderZeroGpuBanner();

    const modePills = document.getElementById('modePills');
    const modes = state.section === 'video'
      ? [{ id: 't2v', label: 'Text to Video' }, { id: 'i2v', label: 'Image to Video' }]
      : [{ id: 't2i', label: 'Text to Image' }, { id: 'i2i', label: 'Image to Image' }];
    if (!modes.some((m) => m.id === state.mode)) state.mode = modes[0].id;

    modePills.innerHTML = '';
    modes.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mode-pill' + (state.mode === m.id ? ' active' : '');
      btn.textContent = m.label;
      btn.addEventListener('click', () => {
        state.mode = m.id;
        const avail = getModelsForCurrentSelection();
        if (avail.length && !avail.some((x) => x.id === state.modelId)) state.modelId = avail[0].id;
        renderStudio();
      });
      modePills.appendChild(btn);
    });

    document.getElementById('refUploadBox').classList.toggle('visible', state.mode === 'i2v' || state.mode === 'i2i');

    const availableModels = getModelsForCurrentSelection();
    const activeModel = getActiveModel();
    if (!activeModel) return;
    state.modelId = activeModel.id;

    const ownerMode = Boolean(state.user && state.user.isOwner);
    document.getElementById('selectedModelName').textContent = activeModel.name;
    document.getElementById('selectedModelCost').textContent = activeModel.provider === 'hub' ? 'Free Hub' : (ownerMode ? 'Owner Free' : activeModel.credits + ' credits');
    document.getElementById('generateBtnText').textContent = activeModel.provider === 'hub'
      ? 'Launch on Hub / Colab • 0 credits'
      : (ownerMode ? 'Generate • Owner' : 'Generate • ' + activeModel.credits + ' credits');
    document.getElementById('openSpaceDirectLink').href = activeModel.spaceUrl;

    const dropdown = document.getElementById('modelDropdown');
    dropdown.innerHTML = '';
    const searchWrap = document.createElement('div');
    searchWrap.className = 'dropdown-search-wrap';
    const searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'dropdown-search-input';
    searchInput.placeholder = 'Type model name to search...';
    searchInput.value = state.dropdownQuery;
    searchInput.addEventListener('click', (e) => e.stopPropagation());
    searchInput.addEventListener('input', (e) => {
      state.dropdownQuery = e.target.value;
      renderDropdownOptions(dropdown, availableModels, activeModel.id);
    });
    searchWrap.appendChild(searchInput);
    dropdown.appendChild(searchWrap);

    const listContainer = document.createElement('div');
    listContainer.id = 'dropdownOptionsList';
    dropdown.appendChild(listContainer);
    renderDropdownOptions(dropdown, availableModels, activeModel.id);

    const chipsWrap = document.getElementById('presetChips');
    chipsWrap.innerHTML = '';
    (PRESETS[state.section] || []).forEach((p) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'preset-chip';
      chip.textContent = p.label;
      chip.addEventListener('click', () => {
        document.getElementById('promptInput').value = p.prompt;
        showToast('Filled "' + p.label + '" prompt');
      });
      chipsWrap.appendChild(chip);
    });
  }

  // External Provider Runners (only invoked AFTER server-side /api/generate authorizes & reserves credits)
  function resolveGradioMediaUrl(base, obj) {
    if (!obj) return null;
    if (typeof obj === 'string') return obj.startsWith('http') ? obj : base + (obj.startsWith('/') ? obj : '/gradio_api/file=' + obj);
    if (Array.isArray(obj)) {
      for (const item of obj) {
        const found = resolveGradioMediaUrl(base, item);
        if (found) return found;
      }
      return null;
    }
    if (typeof obj === 'object') {
      if (obj.video) return resolveGradioMediaUrl(base, obj.video);
      if (obj.image) return resolveGradioMediaUrl(base, obj.image);
      if (obj.url) return obj.url.startsWith('http') ? obj.url : base + obj.url;
      if (obj.path) return obj.path.startsWith('http') ? obj.path : base + '/gradio_api/file=' + obj.path;
    }
    return null;
  }

  async function runGradioDirect(model, promptText, refFile, onStatus) {
    const base = model.embedUrl;
    onStatus('Connecting to Hugging Face ZeroGPU (' + model.name + ')...');
    const infoRes = await fetch(base + '/gradio_api/info');
    if (!infoRes.ok) throw new Error('Engine unavailable (HTTP ' + infoRes.status + ').');
    const info = await infoRes.json();
    const endpoints = info.named_endpoints || {};
    let epKey = model.apiEndpoint;
    if (!epKey || epKey === 'AUTO' || !endpoints[epKey]) {
      epKey = Object.keys(endpoints).find((k) => /infer|gen|predict|video|image|edit|enhance|run/i.test(k)) || Object.keys(endpoints)[0];
    }
    const epMeta = epKey ? endpoints[epKey] : null;
    if (!epMeta) throw new Error('No compatible API endpoint found on this Space.');

    let uploadedFileData = null;
    if (refFile && (model.mode === 'i2v' || model.mode === 'i2i')) {
      onStatus('Uploading image to Hugging Face...');
      const fd = new FormData();
      fd.append('files', refFile);
      const upRes = await fetch(base + '/gradio_api/upload', { method: 'POST', body: fd });
      if (!upRes.ok) throw new Error('Image upload failed.');
      const paths = await upRes.json();
      uploadedFileData = { path: Array.isArray(paths) ? paths[0] : paths, orig_name: refFile.name, mime_type: refFile.type || 'image/png', meta: { _type: 'gradio.FileData' } };
    }

    let promptUsed = false;
    let imageUsed = false;
    const payload = (epMeta.parameters || []).map((p) => {
      const pname = String(p.parameter_name || p.label || '').toLowerCase();
      const comp = String(p.component || '').toLowerCase();
      const defVal = p.parameter_default !== undefined ? p.parameter_default : null;
      if ((comp === 'image' || comp === 'imageeditor') && !imageUsed) {
        if (uploadedFileData) { imageUsed = true; return uploadedFileData; }
        return null;
      }
      if (comp === 'gallery') {
        if (uploadedFileData && !imageUsed) { imageUsed = true; return [{ image: uploadedFileData, caption: null }]; }
        return [];
      }
      if (comp === 'textbox' && !promptUsed && !pname.includes('negative') && !pname.includes('log_dir') && !pname.includes('filepath')) {
        promptUsed = true;
        return promptText;
      }
      if (pname === 'mode' || pname === 'generation_mode') {
        if (model.mode === 't2v') return comp.includes('radio') ? 'Text-to-Video' : 'text-to-video';
        if (model.mode === 'i2v') return comp.includes('radio') ? 'Image-to-Video' : 'image-to-video';
      }
      return defVal;
    });

    const cleanEp = epKey.startsWith('/') ? epKey.slice(1) : epKey;
    onStatus('Submitting job to ZeroGPU...');
    const callRes = await fetch(base + '/gradio_api/call/' + cleanEp, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: payload })
    });
    if (!callRes.ok) throw new Error('Could not start generation (HTTP ' + callRes.status + ').');
    const { event_id: eventId } = await callRes.json();
    if (!eventId) throw new Error('No job ID returned.');

    onStatus('Rendering on ZeroGPU...');
    const sseRes = await fetch(base + '/gradio_api/call/' + cleanEp + '/' + eventId);
    if (!sseRes.ok) throw new Error('Stream interrupted.');
    const rawSse = await sseRes.text();
    let finalData = null;
    let errMessage = null;
    for (const block of rawSse.split(/\r?\n\r?\n/)) {
      let evType = '';
      let evData = '';
      for (const line of block.split(/\r?\n/)) {
        if (line.startsWith('event:')) evType = line.slice(6).trim();
        if (line.startsWith('data:')) evData += line.slice(5).trim();
      }
      if (evType === 'error') errMessage = evData || 'ZeroGPU quota reached or engine busy.';
      if (evType === 'complete' && evData) {
        try { finalData = JSON.parse(evData); } catch { finalData = evData; }
      }
    }
    if (errMessage) throw new Error(String(errMessage));
    const mediaUrl = resolveGradioMediaUrl(base, finalData);
    if (!mediaUrl) throw new Error('No output media returned by provider.');
    return mediaUrl;
  }

  async function executeGeneration() {
    if (state.isGenerating) return;
    if (!state.authenticated) {
      openModal('authModal');
      return;
    }

    const model = getActiveModel();
    if (!model) return;
    const promptText = document.getElementById('promptInput').value.trim();

    if (!promptText && model.id !== 'kandinsky-imagesr-2' && model.id !== 'realesrgan-upscaler') {
      showToast('Please enter a prompt first');
      return;
    }
    if ((model.mode === 'i2v' || model.mode === 'i2i') && !state.refFile) {
      showToast('Please upload a valid PNG, JPEG, or WebP image first');
      return;
    }

    state.isGenerating = true;
    const genBtn = document.getElementById('generateBtn');
    genBtn.disabled = true;
    genBtn.style.opacity = '0.65';

    const resultCanvas = document.getElementById('resultCanvas');
    const dlBtn = document.getElementById('downloadResultBtn');
    dlBtn.style.display = 'none';
    document.getElementById('outputLockedState').style.display = 'none';
    document.getElementById('liveFrameWrap').classList.add('active');
    document.getElementById('statusDot').style.background = '#facc15';
    document.getElementById('outputStageTitle').textContent = 'Authorizing & reserving credits on server...';

    const updateStatus = (text) => {
      document.getElementById('livePromptSummary').textContent = text;
      resultCanvas.innerHTML = '<div class="gen-spinner"></div><p style="font-size:0.88rem;color:#dce8e4;">' + escapeHtml(text) + '</p>';
    };

    let jobId = null;
    try {
      const idempotencyKey = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random().toString(36).slice(2);
      const authz = await apiJson('/api/generate', {
        method: 'POST',
        body: JSON.stringify({ modelId: model.id, prompt: promptText, idempotencyKey })
      });
      jobId = authz.jobId;
      state.user.creditBalance = authz.creditBalance;
      renderAccountUI();

      let mediaUrl;
      if (model.provider === 'cf') {
        mediaUrl = authz.image;
      } else if (model.provider === 'rog_canvas') {
        if (!window.RogVideoEngine || !window.RogVideoEngine.renderTextToVideo) {
          throw new Error('ROG Flash Video Engine failed to load. Please hard-refresh the page.');
        }
        resultCanvas.innerHTML = '';
        const liveCanvas = document.createElement('canvas');
        liveCanvas.className = 'result-media-video';
        liveCanvas.style.cssText = 'width:100%;max-height:420px;border-radius:14px;background:#040708;';
        const statusLine = document.createElement('p');
        statusLine.style.cssText = 'font-size:0.84rem;color:#dce8e4;margin-top:8px;';
        statusLine.textContent = 'Initializing 15-second HD studio render...';
        resultCanvas.appendChild(liveCanvas);
        resultCanvas.appendChild(statusLine);
        const rogRes = await window.RogVideoEngine.renderTextToVideo({
          prompt: promptText,
          keyframes: Array.isArray(authz.keyframes) ? authz.keyframes : [],
          durationSec: authz.durationSec || 15,
          width: 1280,
          height: 720,
          fps: 30,
          previewCanvas: liveCanvas,
          onProgress: (msg) => {
            document.getElementById('livePromptSummary').textContent = msg;
            statusLine.textContent = msg;
          }
        });
        mediaUrl = rogRes.url;
        dlBtn.download = 'rog-flash-15s-video.webm';
      } else {
        mediaUrl = await runGradioDirect(model, promptText || 'Enhance image clarity', state.refFile, updateStatus);
      }

      if (model.provider !== 'cf' && jobId) {
        const done = await apiJson('/api/generate/complete', {
          method: 'POST',
          body: JSON.stringify({ jobId, outcome: 'completed' })
        });
        state.user.creditBalance = done.creditBalance;
      }

      document.getElementById('statusDot').style.background = '#4ade80';
      document.getElementById('outputStageTitle').textContent = 'Done • ' + model.name;
      document.getElementById('livePromptSummary').textContent = 'Generated securely via ' + model.provider.toUpperCase() + '.';
      dlBtn.href = mediaUrl;
      dlBtn.style.display = 'inline-flex';
      resultCanvas.innerHTML = model.section === 'video'
        ? `<video class="result-media-video" controls autoplay loop playsinline src="${escapeHtml(mediaUrl)}"></video>`
        : `<img class="result-media-img" src="${escapeHtml(mediaUrl)}" alt="Generated output" />`;
      await refreshSession();
      showToast('Generation complete!');
    } catch (err) {
      if (jobId && model.provider !== 'cf') {
        try {
          const ref = await apiJson('/api/generate/complete', {
            method: 'POST',
            body: JSON.stringify({ jobId, outcome: 'failed' })
          });
          state.user.creditBalance = ref.creditBalance;
          renderAccountUI();
        } catch {}
      }
      const errMsg = String((err && err.message) || 'Provider busy.');
      const isZeroQuota = /zerogpu|quota exceeded|runs limit/i.test(errMsg);
      if (isZeroQuota && model.provider === 'hf') {
        state.zeroGpuPaused = true;
        // Automatically switch to the next available working model (prefer Cloudflare Workers AI T2I if no video left)
        const nextSameMode = getModelsForCurrentSelection()[0];
        if (nextSameMode) {
          state.modelId = nextSameMode.id;
        } else {
          state.section = 'image';
          state.mode = 't2i';
          const fallbackImg = getModelsForCurrentSelection()[0];
          if (fallbackImg) state.modelId = fallbackImg.id;
        }
        renderShowcaseCards();
        renderStudio();
      }
      document.getElementById('statusDot').style.background = '#f87171';
      document.getElementById('outputStageTitle').textContent = isZeroQuota
        ? 'Daily ZeroGPU quota reached — switched to available models'
        : 'Generation did not complete';
      document.getElementById('livePromptSummary').textContent = isZeroQuota
        ? 'Hugging Face ZeroGPU models have been hidden for now so you can keep generating smoothly with the remaining available models.'
        : errMsg;
      resultCanvas.innerHTML = isZeroQuota
        ? '<p style="font-size:0.92rem;color:#f3dfc8;max-width:500px;line-height:1.55;">Your free daily Hugging Face ZeroGPU limit is reached (0 credits lost). We automatically hid ZeroGPU models and switched your Studio to the remaining available models—just click <strong>Generate</strong> again!</p>'
        : `<p style="font-size:0.9rem;color:#f8b4b4;max-width:460px;">${escapeHtml(errMsg)}</p>`;
      showToast(err.message || 'Generation failed');
    } finally {
      state.isGenerating = false;
      genBtn.disabled = false;
      genBtn.style.opacity = '';
    }
  }

  async function loadAdminDashboard() {
    if (!state.user || !state.user.isOwner) return;
    const statsGrid = document.getElementById('adminStatsGrid');
    const listEl = document.getElementById('adminPromosList');
    try {
      const [stats, promosData] = await Promise.all([apiJson('/api/admin/stats'), apiJson('/api/admin/promos')]);
      statsGrid.innerHTML = `
        <div style="padding:12px;border-radius:12px;background:#0e191b;border:1px solid var(--border-light);"><div style="font-size:0.72rem;color:var(--ink-muted);">Users</div><div style="font-size:1.3rem;font-weight:700;">${escapeHtml(stats.users)}</div></div>
        <div style="padding:12px;border-radius:12px;background:#0e191b;border:1px solid var(--border-light);"><div style="font-size:0.72rem;color:var(--ink-muted);">Generations</div><div style="font-size:1.3rem;font-weight:700;">${escapeHtml(stats.totalGenerations)}</div></div>
        <div style="padding:12px;border-radius:12px;background:#0e191b;border:1px solid var(--border-light);"><div style="font-size:0.72rem;color:var(--ink-muted);">Promo Redemptions</div><div style="font-size:1.3rem;font-weight:700;">${escapeHtml(stats.totalRedemptions)}</div></div>
      `;
      listEl.innerHTML = '';
      (promosData.promos || []).forEach((p) => {
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:#0e191b;border:1px solid var(--border-light);font-size:0.8rem;';
        row.innerHTML = `
          <div><strong>${escapeHtml(p.campaign_name || p.code_hint)}</strong><div style="color:#9db5b0;font-size:0.74rem;">+${escapeHtml(p.credit_amount)} cr • ${escapeHtml(p.redemption_count)}/${escapeHtml(p.max_redemptions)} used • ${p.is_active ? 'Active' : 'Inactive'}</div></div>
          <button type="button" class="btn btn-secondary btn-sm toggle-promo-btn">${p.is_active ? 'Deactivate' : 'Activate'}</button>
        `;
        row.querySelector('.toggle-promo-btn').addEventListener('click', async () => {
          await apiJson('/api/admin/promos', { method: 'PATCH', body: JSON.stringify({ promoId: p.id, isActive: !p.is_active }) });
          loadAdminDashboard();
        });
        listEl.appendChild(row);
      });
    } catch (err) {
      statsGrid.innerHTML = `<p style="color:#f8b4b4;font-size:0.82rem;">${escapeHtml(err.message)}</p>`;
    }
  }

  async function refreshSession() {
    try {
      const data = await apiJson('/api/auth/session');
      state.authenticated = Boolean(data.authenticated);
      state.oauthConfigured = Boolean(data.oauthConfigured);
      state.user = data.user || null;
      state.recentRuns = data.recentRuns || [];
    } catch {
      state.authenticated = false;
      state.user = null;
    }
    renderAccountUI();
  }

  async function refreshModels() {
    try {
      const data = await apiJson('/api/models');
      MODELS = data.models || [];
    } catch {
      MODELS = [];
    }
    renderShowcaseCards();
    renderStudio();
  }

  function bindEvents() {
    document.querySelectorAll('[data-scroll-studio]').forEach((b) => b.addEventListener('click', scrollToStudio));
    document.getElementById('mobileMenuBtn')?.addEventListener('click', () => document.getElementById('mobileDrawer').classList.toggle('open'));
    document.querySelectorAll('.mobile-nav-link').forEach((a) => a.addEventListener('click', () => document.getElementById('mobileDrawer').classList.remove('open')));

    const openAccountOrAuth = () => openModal(state.authenticated ? 'creditsModal' : 'authModal');
    document.getElementById('headerCreditsBtn')?.addEventListener('click', openAccountOrAuth);
    document.getElementById('studioCreditsBtn')?.addEventListener('click', openAccountOrAuth);
    document.getElementById('studioAuthBtn')?.addEventListener('click', openAccountOrAuth);
    document.getElementById('mobileCreditsBtn')?.addEventListener('click', () => { document.getElementById('mobileDrawer').classList.remove('open'); openAccountOrAuth(); });
    document.getElementById('footerPromoBtn')?.addEventListener('click', openAccountOrAuth);
    document.getElementById('headerAdminBtn')?.addEventListener('click', () => openModal('adminModal'));
    document.querySelectorAll('.open-auth-trigger').forEach((b) => b.addEventListener('click', () => openModal('authModal')));

    document.querySelectorAll('[data-close-modal]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.closeModal)));
    document.querySelectorAll('.modal-backdrop').forEach((bg) => bg.addEventListener('click', (e) => { if (e.target === bg) bg.classList.remove('open'); }));

    // Official Google OAuth Start (requires Terms checkbox)
    document.getElementById('authForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('authFormMsg');
      const checked = document.getElementById('acceptTermsCheckbox').checked;
      if (!checked) {
        msg.className = 'form-msg error';
        msg.textContent = 'Please accept the Terms of Service and Privacy Policy first.';
        return;
      }
      try {
        const res = await apiJson('/api/auth/google/start', { method: 'POST', body: JSON.stringify({ acceptedTerms: true }) });
        window.location.href = res.authUrl;
      } catch (err) {
        msg.className = 'form-msg error';
        msg.textContent = err.message;
      }
    });

    // Promo Redemption (server-side D1 atomic)
    document.getElementById('promoForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('promoFormMsg');
      const input = document.getElementById('promoInput');
      try {
        const res = await apiJson('/api/promo/redeem', { method: 'POST', body: JSON.stringify({ code: input.value.trim() }) });
        input.value = '';
        state.user.creditBalance = res.creditBalance;
        renderAccountUI();
        renderCreditsModal();
        msg.className = 'form-msg success';
        msg.textContent = 'Success! +' + res.creditsAwarded + ' credits added. New balance: ' + res.creditBalance + ' credits.';
      } catch (err) {
        msg.className = 'form-msg error';
        msg.textContent = err.message;
      }
    });

    // Sign out & Sign out all sessions
    document.getElementById('signOutBtn')?.addEventListener('click', async () => {
      await apiJson('/api/auth/logout', { method: 'POST' }).catch(() => {});
      await refreshSession();
      closeModal('creditsModal');
      showToast('Signed out');
    });
    document.getElementById('signOutAllBtn')?.addEventListener('click', async () => {
      await apiJson('/api/auth/logout-all', { method: 'POST' }).catch(() => {});
      await refreshSession();
      closeModal('creditsModal');
      showToast('All sessions revoked');
    });
    // Owner Admin Promo Creation
    document.getElementById('adminCreatePromoForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('adminPromoMsg');
      try {
        const res = await apiJson('/api/admin/promos', {
          method: 'POST',
          body: JSON.stringify({
            campaignName: document.getElementById('adminCampaignInput').value.trim(),
            creditAmount: Number(document.getElementById('adminCreditsInput').value),
            maxRedemptions: Number(document.getElementById('adminMaxRedeemInput').value),
            expiresAt: document.getElementById('adminExpiryInput').value || null
          })
        });
        document.getElementById('newPromoCodeText').textContent = res.promo.code;
        document.getElementById('newPromoReveal').style.display = 'block';
        msg.className = 'form-msg success';
        msg.textContent = 'Promo created! Copy it above before closing.';
        loadAdminDashboard();
      } catch (err) {
        msg.className = 'form-msg error';
        msg.textContent = err.message;
      }
    });
    document.getElementById('copyNewPromoBtn')?.addEventListener('click', () => {
      copyToClipboard(document.getElementById('newPromoCodeText').textContent);
      showToast('Promo code copied!');
    });

    // Custom Hugging Face Space (Server-validated & Private to User)
    document.getElementById('openCustomSpaceBtn')?.addEventListener('click', () => {
      if (!state.authenticated) { openModal('authModal'); return; }
      openModal('customSpaceModal');
    });
    document.getElementById('customSpaceForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('csFormMsg');
      try {
        await apiJson('/api/spaces/custom', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('csName').value.trim(),
            spaceId: document.getElementById('csSpace').value.trim(),
            mode: document.getElementById('csMode').value
          })
        });
        document.getElementById('customSpaceForm').reset();
        closeModal('customSpaceModal');
        await refreshModels();
        showToast('Private Space saved to your account');
      } catch (err) {
        msg.className = 'form-msg error';
        msg.textContent = err.message;
      }
    });

    // Showcase filters & search
    document.getElementById('showcaseSearchInput')?.addEventListener('input', (e) => { state.showcaseQuery = e.target.value; renderShowcaseCards(); });
    document.querySelectorAll('.showcase-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.showcaseFilter = btn.dataset.scFilter;
        document.querySelectorAll('.showcase-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderShowcaseCards();
      });
    });

    // Section tabs & dropdown
    document.querySelectorAll('.switch-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.section = tab.dataset.section;
        if (state.section !== 'chat') {
          state.mode = state.section === 'video' ? 't2v' : 't2i';
          const avail = getModelsForCurrentSelection();
          if (avail.length) state.modelId = avail[0].id;
        }
        renderStudio();
      });
    });
    const pickerBtn = document.getElementById('modelPickerBtn');
    const dropdown = document.getElementById('modelDropdown');
    pickerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.toggle('open');
      pickerBtn.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) {
        const inp = dropdown.querySelector('.dropdown-search-input');
        if (inp) setTimeout(() => inp.focus(), 40);
      }
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.model-picker-wrap')) {
        dropdown.classList.remove('open');
        pickerBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Image upload with binary magic-byte verification
    const refInput = document.getElementById('refFileInput');
    const refThumb = document.getElementById('refThumb');
    const refName = document.getElementById('refFileName');
    const clearRefBtn = document.getElementById('clearRefBtn');
    refInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const check = await validateSelectedImage(file);
      if (!check.ok) {
        refInput.value = '';
        showToast(check.error);
        return;
      }
      state.refFile = file;
      state.refImageName = file.name;
      refName.textContent = 'Verified: ' + file.name;
      clearRefBtn.style.display = 'inline-flex';
      const reader = new FileReader();
      reader.onload = (ev) => { refThumb.src = ev.target.result; refThumb.classList.add('visible'); };
      reader.readAsDataURL(file);
    });
    clearRefBtn.addEventListener('click', () => {
      refInput.value = '';
      state.refFile = null;
      refThumb.src = '';
      refThumb.classList.remove('visible');
      refName.textContent = 'Reference image for Image-to-Video / Image-to-Image';
      clearRefBtn.style.display = 'none';
    });

    document.getElementById('generateBtn')?.addEventListener('click', executeGeneration);
    document.querySelectorAll('.faq-btn').forEach((btn) => btn.addEventListener('click', () => btn.parentElement.classList.toggle('open')));
  }

  function splitElementText(el, mode) {
    const nodes = Array.from(el.childNodes);
    el.innerHTML = '';
    nodes.forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parts = mode === 'chars' ? node.textContent.split('') : node.textContent.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            el.appendChild(document.createTextNode(part));
          } else {
            const wrap = document.createElement('span');
            wrap.className = 'split-wrap';
            const inner = document.createElement('span');
            inner.className = 'split-inner';
            inner.textContent = part;
            wrap.appendChild(inner);
            el.appendChild(wrap);
          }
        });
      } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'BR') {
        el.appendChild(document.createElement('br'));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const clone = node.cloneNode(false);
        splitElementText(node, mode);
        while (node.firstChild) clone.appendChild(node.firstChild);
        el.appendChild(clone);
      }
    });
  }

  function initMotion() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

    const header = document.getElementById('siteHeader');
    if (header) {
      window.addEventListener('scroll', () => header.classList.toggle('scrolled', window.scrollY > 60), { passive: true });
    }

    // Wrap storyParagraph words into .story-word spans for scroll light-up
    const storyP = document.getElementById('storyParagraph');
    if (storyP && !storyP.querySelector('.story-word')) {
      const words = (storyP.textContent || '').trim().split(/\s+/);
      storyP.innerHTML = words.map((w) => `<span class="story-word">${w}</span>`).join(' ');
    }

    if (reduced) {
      document.querySelectorAll('.story-word').forEach((w) => w.classList.add('lit'));
      return;
    }

    // Custom smooth desktop cursor + magnetic buttons + 3D card hover tilt
    if (!isTouch && window.matchMedia('(pointer: fine)').matches) {
      const dot = document.getElementById('cursorDot');
      if (dot) {
        let mx = -100, my = -100, cx = -100, cy = -100;
        window.addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; dot.style.opacity = '1'; }, { passive: true });
        window.addEventListener('mouseleave', () => { dot.style.opacity = '0'; });
        const animateCursor = () => {
          cx += (mx - cx) * 0.18;
          cy += (my - cy) * 0.18;
          dot.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
          requestAnimationFrame(animateCursor);
        };
        requestAnimationFrame(animateCursor);

        document.addEventListener('mouseover', (e) => {
          if (e.target && e.target.closest('a, button, .model-showcase-card, .chat-starter-btn, .stack-card')) {
            dot.classList.add('hovering');
          }
        });
        document.addEventListener('mouseout', (e) => {
          if (e.target && e.target.closest('a, button, .model-showcase-card, .chat-starter-btn, .stack-card')) {
            dot.classList.remove('hovering');
          }
        });
      }

      document.querySelectorAll('.magnetic').forEach((btn) => {
        btn.addEventListener('mousemove', (e) => {
          const r = btn.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) * 0.2;
          const dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
          btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
        btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
      });

      // Delegated 3D hover tilt on model showcase cards
      document.addEventListener('mousemove', (e) => {
        const card = e.target && e.target.closest('.model-showcase-card');
        if (!card) return;
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-4px)`;
      });
      document.addEventListener('mouseout', (e) => {
        const card = e.target && e.target.closest('.model-showcase-card');
        if (card && (!e.relatedTarget || !card.contains(e.relatedTarget))) {
          card.style.transform = '';
        }
      });
    }

    // Lenis + GSAP ScrollTrigger (Full Original Signature Motion Suite)
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);

      if (window.Lenis) {
        const lenis = window.__ROG_LENIS__ || (window.__ROG_LENIS__ = new Lenis({ duration: 1.15, smoothWheel: true, syncTouch: false }));
        state.lenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add((time) => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
      }

      // 1. Split-text character & word kinetic reveals
      document.querySelectorAll('[data-split]').forEach((el) => {
        const mode = el.dataset.split;
        splitElementText(el, mode);
        const inners = el.querySelectorAll('.split-inner');
        if (mode === 'chars') {
          gsap.from(inners, {
            yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.018, ease: 'expo.out', clearProps: 'transform,opacity'
          });
        } else {
          gsap.from(inners, {
            yPercent: 105, opacity: 0, duration: 0.85, stagger: 0.04, ease: 'expo.out', clearProps: 'transform,opacity',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true }
          });
        }
      });

      // 2. Hero visual float & entrance
      const heroVis = document.querySelector('.hero-visual');
      if (heroVis) {
        gsap.from(heroVis, { y: 34, opacity: 0, scale: 0.96, duration: 1.0, delay: 0.16, ease: 'expo.out', clearProps: 'transform,opacity' });
      }

      // 3. Velocity-reactive infinite marquee with dynamic scroll skew
      const track = document.getElementById('marqueeTrack');
      if (track) {
        let xPos = 0;
        let vel = 0;
        ScrollTrigger.create({
          onUpdate: (self) => { vel = self.getVelocity() / 450; }
        });
        gsap.ticker.add(() => {
          xPos -= 0.75 + Math.min(Math.abs(vel), 8);
          const half = track.scrollWidth / 2;
          if (half > 0 && Math.abs(xPos) >= half) xPos = 0;
          const skew = Math.max(-8, Math.min(8, vel * 0.8));
          track.style.transform = `translate3d(${xPos.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
          vel *= 0.92;
        });
      }

      // 4. Word-by-word story light-up on scroll
      const storyWords = document.querySelectorAll('.story-word');
      if (storyWords.length) {
        ScrollTrigger.create({
          trigger: '#storyParagraph',
          start: 'top 80%',
          end: 'bottom 45%',
          scrub: true,
          onUpdate: (self) => {
            const litCount = Math.round(self.progress * storyWords.length);
            storyWords.forEach((w, idx) => w.classList.toggle('lit', idx <= litCount));
          }
        });
      }

      // 5. Animated count-up metrics
      document.querySelectorAll('[data-count]').forEach((el) => {
        const target = parseInt(el.dataset.count, 10) || 0;
        const obj = { val: 0 };
        gsap.to(obj, {
          val: target, duration: 1.4, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
          onUpdate: () => { el.textContent = String(Math.round(obj.val)); }
        });
      });

      // 6. Scroll parallax frames
      document.querySelectorAll('[data-parallax-scroll]').forEach((el) => {
        const dist = parseFloat(el.dataset.parallaxScroll) || 30;
        gsap.to(el, {
          y: -dist, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });

      // 7. Sticky stacked cards subtle scale & darken
      const stackCards = window.innerWidth > 768 ? document.querySelectorAll('.stack-card') : [];
      stackCards.forEach((card, i) => {
        if (i < stackCards.length - 1) {
          gsap.to(card, {
            scale: 0.94, filter: 'brightness(0.92)', ease: 'none',
            scrollTrigger: { trigger: stackCards[i + 1], start: 'top 85%', end: 'top 25%', scrub: true }
          });
        }
      });

      // 8. Top scroll progress bar
      const progressBar = document.getElementById('scrollProgress');
      if (progressBar) {
        gsap.to(progressBar, {
          scaleX: 1, ease: 'none',
          scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.15 }
        });
      }

      // 9. Smooth Clip-Path Reveal on Studio Shell
      const studioShell = document.querySelector('.studio-shell');
      if (studioShell) {
        gsap.from(studioShell, {
          clipPath: 'inset(6% 3% 6% 3% round 36px)', opacity: 0.72, duration: 1.0, ease: 'expo.out', clearProps: 'clipPath,opacity',
          scrollTrigger: { trigger: studioShell, start: 'top 86%', once: true }
        });
      }

      // 10. Staggered Scroll-Reveal on Testimonial Cards
      const quoteCards = document.querySelectorAll('.quote-card');
      if (quoteCards.length) {
        gsap.from(quoteCards, {
          y: 36, opacity: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out', clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '.testimonials-grid', start: 'top 84%', once: true }
        });
      }

      // 11. Rising Footer Watermark
      const fw = document.getElementById('footerWatermark');
      if (fw) {
        gsap.from(fw, {
          yPercent: 95, opacity: 0, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '.site-footer', start: 'top 85%', once: true }
        });
      }
    } else {
      document.querySelectorAll('.story-word').forEach((w) => w.classList.add('lit'));
    }
  }

  async function init() {
    if (window.__rogaiInit) return;
    window.__rogaiInit = true;
    const yearEl = document.getElementById('yearSpan');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    // Start all GSAP/Lenis/Marquee/SplitText/Cursor animations IMMEDIATELY before network fetches
    try { initMotion(); } catch {}
    bindEvents();
    bindV9VaultEvents();
    await Promise.all([refreshSession(), refreshModels()]);
    if (window.ScrollTrigger) {
      try { ScrollTrigger.refresh(); } catch {}
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('auth_error')) showToast('Sign-in failed (' + params.get('auth_error') + '). Please try again.');
  }


  // =========================================================================
  // v9.0 OWNER-ONLY PLUGINS VAULT, ANIMATED EFFECTCRAFT GUIDE & TEXT GARDEN
  // =========================================================================
  let rivalfxCatalogCache = null;
  let rivalfxActiveCategory = 'All';
  let installStepIndex = 1;
  let installStepTimer = null;

  function isVerifiedOwner() {
    return Boolean(
      state.authenticated &&
      state.user &&
      (state.user.isOwner === true || Number(state.user.is_owner) === 1)
    );
  }

  function renderOwnerVaultUI() {
    const owner = isVerifiedOwner();

    const pBadge = document.getElementById('pluginsAccessBadge');
    const pLocked = document.getElementById('pluginsVaultLocked');
    const pUnlocked = document.getElementById('pluginsVaultUnlocked');
    const pReason = document.getElementById('pluginsLockedReason');

    const tgBadge = document.getElementById('textGardenAccessBadge');
    const tgLocked = document.getElementById('textGardenLocked');
    const tgUnlocked = document.getElementById('textGardenUnlocked');
    const tgReason = document.getElementById('textGardenLockedReason');
    const tgFrame = document.getElementById('textGardenFrame');

    if (owner) {
      if (pBadge) { pBadge.textContent = '✓ Owner Verified (is_owner = 1)'; pBadge.className = 'vault-lock-pill is-unlocked'; }
      if (pLocked) pLocked.hidden = true;
      if (pUnlocked) pUnlocked.hidden = false;

      if (tgBadge) { tgBadge.textContent = '✓ Owner Verified (is_owner = 1)'; tgBadge.className = 'vault-lock-pill is-unlocked'; }
      if (tgLocked) tgLocked.hidden = true;
      if (tgUnlocked) tgUnlocked.hidden = false;
      if (tgFrame && !tgFrame.getAttribute('src')) {
        tgFrame.setAttribute('src', '/text-garden/');
      }
    } else {
      const signedInNonOwner = Boolean(state.authenticated && state.user && !owner);
      if (pBadge) { pBadge.textContent = signedInNonOwner ? '⛔ 403 Owner-Only' : '🔒 Owner Locked'; pBadge.className = 'vault-lock-pill is-locked'; }
      if (pLocked) pLocked.hidden = false;
      if (pUnlocked) pUnlocked.hidden = true;
      if (pReason) {
        pReason.textContent = signedInNonOwner
          ? 'Signed in as ' + state.user.email + ' (standard user). Only the verified Owner account (is_owner = 1) can download RivalFX Studio or EffectCraft FFX Edition.'
          : 'Plugin downloads are strictly enforced on the server (is_owner = 1 via Google OIDC + D1 HttpOnly session). Sign in with the Owner Google account to unlock.';
      }

      if (tgBadge) { tgBadge.textContent = signedInNonOwner ? '⛔ 403 Owner-Only' : '🔒 Owner Locked'; tgBadge.className = 'vault-lock-pill is-locked'; }
      if (tgLocked) tgLocked.hidden = false;
      if (tgUnlocked) tgUnlocked.hidden = true;
      if (tgFrame && tgFrame.getAttribute('src')) {
        tgFrame.removeAttribute('src');
      }
      if (tgReason) {
        tgReason.textContent = signedInNonOwner
          ? 'Signed in as ' + state.user.email + ' (standard user). Text Garden (TypeBloom Studio) is strictly locked server-side to is_owner = 1.'
          : 'Both the embedded workspace and direct /text-garden/ routes are protected server-side by Cloudflare Pages Functions (is_owner = 1). Sign in as Owner to open TypeBloom Studio.';
      }
    }
  }

  async function triggerOwnerPluginDownload(pluginId) {
    if (!isVerifiedOwner()) {
      showToast('Owner-only access (is_owner = 1) required.');
      openModal('authModal');
      return;
    }
    const isRival = pluginId === 'rivalfx-jsx';
    const bar = document.getElementById(isRival ? 'dlBarRivalfx' : 'dlBarEffectcraft');
    const statusEl = document.getElementById(isRival ? 'dlStatusRivalfx' : 'dlStatusEffectcraft');
    if (bar) bar.style.width = '24%';
    if (statusEl) statusEl.textContent = 'Verifying Owner session (is_owner = 1)...';

    const dlUrl = '/api/plugins/download?id=' + encodeURIComponent(pluginId);

    if (isRival) {
      try {
        const res = await fetch(dlUrl, { credentials: 'same-origin' });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          if (bar) bar.style.width = '0%';
          if (statusEl) statusEl.textContent = 'Blocked (HTTP ' + res.status + ')';
          showToast(err.error || 'Download blocked by server (' + res.status + ').');
          return;
        }
        if (bar) bar.style.width = '78%';
        if (statusEl) statusEl.textContent = 'Streaming RivalFX Studio.jsx...';
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = 'RivalFX Studio.jsx';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
        if (bar) bar.style.width = '100%';
        if (statusEl) statusEl.textContent = '✓ Downloaded RivalFX Studio.jsx';
        showToast('RivalFX Studio.jsx downloaded!');
      } catch (e) {
        if (bar) bar.style.width = '0%';
        if (statusEl) statusEl.textContent = 'Download failed — retry';
        showToast('Download error: ' + (e.message || 'Network issue'));
      }
    } else {
      // EffectCraft FFX Edition (18.88 MB) — server verifies is_owner = 1 then streams or redirects
      if (bar) bar.style.width = '68%';
      if (statusEl) statusEl.textContent = 'Starting verified EffectCraft FFX Edition download...';
      window.location.href = dlUrl;
      setTimeout(() => {
        if (bar) bar.style.width = '100%';
        if (statusEl) statusEl.textContent = '✓ Download started (effectcraft-ffx-edition.zip)';
      }, 900);
    }
  }

  function renderRivalfxCatalog() {
    const grid = document.getElementById('rivalfxEffectsGrid');
    const pills = document.getElementById('rivalfxCategoryPills');
    const countEl = document.getElementById('rivalfxCatCount');
    const searchEl = document.getElementById('rivalfxSearchInput');
    if (!grid || !rivalfxCatalogCache) return;

    const effects = Array.isArray(rivalfxCatalogCache.effects) ? rivalfxCatalogCache.effects : [];
    const cats = ['All', ...Array.from(new Set(effects.map((e) => e.category || 'General')))];

    if (pills && !pills.childElementCount) {
      pills.innerHTML = cats
        .map((c) => '<button type="button" class="rivalfx-pill-btn' + (c === rivalfxActiveCategory ? ' active' : '') + '" data-rfx-cat="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>')
        .join('');
      pills.querySelectorAll('.rivalfx-pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          rivalfxActiveCategory = btn.getAttribute('data-rfx-cat') || 'All';
          pills.querySelectorAll('.rivalfx-pill-btn').forEach((b) => b.classList.toggle('active', b === btn));
          renderRivalfxCatalog();
        });
      });
    }

    const q = (searchEl ? searchEl.value : '').trim().toLowerCase();
    const filtered = effects.filter((fx) => {
      if (rivalfxActiveCategory !== 'All' && (fx.category || 'General') !== rivalfxActiveCategory) return false;
      if (!q) return true;
      return (
        String(fx.name || '').toLowerCase().includes(q) ||
        String(fx.category || '').toLowerCase().includes(q) ||
        String(fx.description || '').toLowerCase().includes(q)
      );
    });

    if (countEl) countEl.textContent = 'Showing ' + filtered.length + ' of ' + effects.length + ' built-in effects';
    grid.innerHTML = filtered
      .slice(0, 60)
      .map((fx) => '<div class="rivalfx-fx-item"><strong>' + escapeHtml(fx.name) + '</strong><span>' + escapeHtml(fx.category || '') + (fx.description ? ' — ' + escapeHtml(fx.description) : '') + '</span></div>')
      .join('');
  }

  function setInstallStep(step) {
    installStepIndex = ((step - 1 + 4) % 4) + 1;
    document.querySelectorAll('.install-step-card').forEach((card) => {
      const s = Number(card.getAttribute('data-anim-step'));
      card.classList.toggle('is-active', s === installStepIndex);
    });
    const ind = document.getElementById('stepIndicatorText');
    if (ind) ind.textContent = 'Step ' + installStepIndex + ' of 4 · EffectCraft Install Flow';
  }

  function bindV9VaultEvents() {
    document.getElementById('pluginsOwnerSignInBtn')?.addEventListener('click', () => openModal('authModal'));
    document.getElementById('textGardenOwnerSignInBtn')?.addEventListener('click', () => openModal('authModal'));

    document.querySelectorAll('[data-plugin-download]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerOwnerPluginDownload(btn.getAttribute('data-plugin-download'));
      });
    });

    document.getElementById('openRivalfxCatalogBtn')?.addEventListener('click', async () => {
      const panel = document.getElementById('rivalfxCatalogPanel');
      if (!panel) return;
      panel.hidden = false;
      if (!rivalfxCatalogCache) {
        try {
          const data = await apiJson('/api/plugins/catalog');
          rivalfxCatalogCache = data.rivalfxCatalog || { effects: [] };
          renderRivalfxCatalog();
        } catch (err) {
          showToast(err.message || 'Owner access required to view catalog.');
        }
      } else {
        renderRivalfxCatalog();
      }
    });

    document.getElementById('closeRivalfxCatalogBtn')?.addEventListener('click', () => {
      const panel = document.getElementById('rivalfxCatalogPanel');
      if (panel) panel.hidden = true;
    });

    document.getElementById('rivalfxSearchInput')?.addEventListener('input', renderRivalfxCatalog);

    // Install tabs (EffectCraft / AE Win / AE Mac)
    document.querySelectorAll('.install-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-install-target');
        document.querySelectorAll('.install-tab-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', String(b === btn));
        });
        document.querySelectorAll('.install-panel-body').forEach((p) => {
          p.classList.toggle('active', p.id === 'installPanel-' + target);
        });
      });
    });

    // Animated EffectCraft steps controls
    document.querySelectorAll('.install-step-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (installStepTimer) { clearInterval(installStepTimer); installStepTimer = null; }
        setInstallStep(Number(card.getAttribute('data-anim-step')) || 1);
      });
    });
    document.getElementById('stepPrevBtn')?.addEventListener('click', () => {
      if (installStepTimer) { clearInterval(installStepTimer); installStepTimer = null; }
      setInstallStep(installStepIndex - 1);
    });
    document.getElementById('stepNextBtn')?.addEventListener('click', () => {
      if (installStepTimer) { clearInterval(installStepTimer); installStepTimer = null; }
      setInstallStep(installStepIndex + 1);
    });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      installStepTimer = setInterval(() => setInstallStep(installStepIndex + 1), 3800);
    }

    // Copy path buttons
    document.querySelectorAll('.btn-copy-path').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = btn.getAttribute('data-copy-path') || '';
        copyToClipboard(p);
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
        showToast('Install path copied to clipboard');
      });
    });

    // Text Garden reload button
    document.getElementById('tgReloadBtn')?.addEventListener('click', () => {
      const f = document.getElementById('textGardenFrame');
      if (f && isVerifiedOwner()) f.setAttribute('src', '/text-garden/?t=' + Date.now());
    });

    // Mobile chat sidebar drawer toggle
    document.getElementById('chatSidebarToggle')?.addEventListener('click', () => {
      const shell = document.getElementById('chatWorkspaceShell');
      if (shell && window.innerWidth <= 768) {
        shell.classList.toggle('sidebar-open-mobile');
      }
    });

    // GSAP reveal animations for Plugins & Text Garden sections
    if (window.gsap && window.ScrollTrigger && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.from('.plugin-card', {
        y: 30, opacity: 0, duration: 0.75, stagger: 0.14, ease: 'power3.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#plugins', start: 'top 82%', once: true }
      });
      gsap.from('.install-step-card', {
        y: 24, opacity: 0, duration: 0.65, stagger: 0.1, ease: 'power2.out', clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#installGuideSection', start: 'top 86%', once: true }
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
