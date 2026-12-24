/* ==========================================================================
   TypeBloom Studio v3.5 — Main Application Controller (PC + Mobile)
   - 720 Curated Styles + 43 Unique Cartoon Avatars
   - Dedicated Animations Panel (Quick Pro Presets + Phase Visualizer)
   - Mobile-First Drawers & Touch Backdrop
   - Export Modal with Side Arcade (Tic-Tac-Toe & Neon Snake)
   ========================================================================== */

(function () {
  'use strict';

  const {
    CATEGORIES,
    IN_ANIMATIONS,
    OUT_ANIMATIONS,
    PALETTES,
    PALETTE_MAP,
    CATALOG,
    computeBaseCredits,
    computeExportCredits
  } = window.TypeBloomCatalog;

  const { AVATAR_GROUPS } = window.TypeBloomAvatars;

  const FAV_KEY = 'typebloom_v35_favorites';
  const ITEM_HEIGHT = 64;

  // DOM References
  const canvas = document.getElementById('mainCanvas');
  const ctx = canvas.getContext('2d');
  const canvasFrame = document.getElementById('canvasFrame');
  const drawerBackdrop = document.getElementById('drawerBackdrop');

  // Topbar
  const btnToggleLibrary = document.getElementById('btnToggleLibrary');
  const btnToggleInspector = document.getElementById('btnToggleInspector');
  const btnCloseLibrary = document.getElementById('btnCloseLibrary');
  const btnCloseInspector = document.getElementById('btnCloseInspector');
  const totalCountBadge = document.getElementById('totalCountBadge');
  const aspectBtns = Array.from(document.querySelectorAll('.aspect-btn, .aspect-sync'));
  const btnBgQuickToggle = document.getElementById('btnBgQuickToggle');
  const btnAvatarQuickToggle = document.getElementById('btnAvatarQuickToggle');
  const btnUnlimitedMix = document.getElementById('btnUnlimitedMix');
  const btnOpenExport = document.getElementById('btnOpenExport');

  // Left Drawer
  const libraryDrawer = document.getElementById('libraryDrawer');
  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const categoryStrip = document.getElementById('categoryStrip');
  const filteredCountEl = document.getElementById('filteredCount');
  const favOnlyCheck = document.getElementById('favOnlyCheck');
  const virtualViewport = document.getElementById('virtualViewport');
  const virtualSpacer = document.getElementById('virtualSpacer');
  const virtualList = document.getElementById('virtualList');

  // Right Drawer (Animations & Style/Avatar)
  const inspectorDrawer = document.getElementById('inspectorDrawer');
  const tabBtns = Array.from(document.querySelectorAll('.inspector-tabs .tab-btn'));
  const tabAnim = document.getElementById('tabAnim');
  const tabStyle = document.getElementById('tabStyle');

  const animPresetChips = Array.from(document.querySelectorAll('.anim-preset-chip'));
  const phaseInBar = document.getElementById('phaseInBar');
  const phaseHoldBar = document.getElementById('phaseHoldBar');
  const phaseOutBar = document.getElementById('phaseOutBar');

  const inAnimSelect = document.getElementById('inAnimSelect');
  const sliderInDur = document.getElementById('sliderInDur');
  const valInDur = document.getElementById('valInDur');
  const outAnimSelect = document.getElementById('outAnimSelect');
  const sliderOutDur = document.getElementById('sliderOutDur');
  const valOutDur = document.getElementById('valOutDur');
  const sliderTotalDur = document.getElementById('sliderTotalDur');
  const valTotalDur = document.getElementById('valTotalDur');
  const sliderSpeed = document.getElementById('sliderSpeed');
  const valSpeed = document.getElementById('valSpeed');
  const btnQuickPNG = document.getElementById('btnQuickPNG');
  const btnQuickSVG = document.getElementById('btnQuickSVG');

  const avatarSelect = document.getElementById('avatarSelect');
  const avatarPoseBtns = Array.from(document.querySelectorAll('#avatarPoseControl .seg-btn'));
  const bgModeBtns = Array.from(document.querySelectorAll('#bgModeControl .seg-btn'));
  const fontSelect = document.getElementById('fontSelect');
  const paletteSelect = document.getElementById('paletteSelect');
  const paletteSwatches = document.getElementById('paletteSwatches');
  const sliderSize = document.getElementById('sliderSize');
  const valSize = document.getElementById('valSize');
  const sliderDensity = document.getElementById('sliderDensity');
  const valDensity = document.getElementById('valDensity');
  const sliderGlow = document.getElementById('sliderGlow');
  const valGlow = document.getElementById('valGlow');

  // Bottom Dock & Timeline
  const btnPlayPause = document.getElementById('btnPlayPause');
  const btnReplay = document.getElementById('btnReplay');
  const timelineScrubber = document.getElementById('timelineScrubber');
  const timecodeLabel = document.getElementById('timecodeLabel');
  const activeCategoryTag = document.getElementById('activeCategoryTag');
  const activePresetName = document.getElementById('activePresetName');
  const activePresetSub = document.getElementById('activePresetSub');
  const btnFavoriteActive = document.getElementById('btnFavoriteActive');
  const userTextInput = document.getElementById('userTextInput');
  const sampleChips = Array.from(document.querySelectorAll('.dock-chips .sample-chip'));

  // Export Modal
  const exportModal = document.getElementById('exportModal');
  const btnCloseExport = document.getElementById('btnCloseExport');
  const btnCancelExport = document.getElementById('btnCancelExport');
  const btnStartExport = document.getElementById('btnStartExport');
  const btnCreditBalance = document.getElementById('btnCreditBalance');
  const creditBalanceVal = document.getElementById('creditBalanceVal');
  const exportCreditCost = document.getElementById('exportCreditCost');
  const exportCreditBreakdown = document.getElementById('exportCreditBreakdown');
  const exportCreditErr = document.getElementById('exportCreditErr');
  const promoModal = document.getElementById('promoModal');
  const btnClosePromo = document.getElementById('btnClosePromo');
  const btnCancelPromo = document.getElementById('btnCancelPromo');
  const btnSubmitPromo = document.getElementById('btnSubmitPromo');
  const promoCodeInput = document.getElementById('promoCodeInput');
  const promoCurrentBal = document.getElementById('promoCurrentBal');
  const promoStatusMsg = document.getElementById('promoStatusMsg');
  let userCreditBalance = null;
  const exportFormat = document.getElementById('exportFormat');
  const exportBg = document.getElementById('exportBg');
  const exportRes = document.getElementById('exportRes');
  const exportFps = document.getElementById('exportFps');
  const exportDurSummary = document.getElementById('exportDurSummary');
  const exportProgressWrap = document.getElementById('exportProgressWrap');
  const exportProgressFill = document.getElementById('exportProgressFill');
  const exportProgressLabel = document.getElementById('exportProgressLabel');

  const arcade = window.TypeBloomGames ? window.TypeBloomGames.initArcade() : null;

  // Application State
  let favorites = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
    if (Array.isArray(saved)) favorites = new Set(saved);
  } catch (_) {}

  let activeCategory = 'all';
  let searchQuery = '';
  let favOnly = false;
  let filteredPresets = CATALOG.slice();
  let activePreset = CATALOG[0];
  let currentAspect = '16:9';

  let isPlaying = true;
  let isScrubbing = false;
  let playbackTime = 0;
  let lastRafTs = 0;
  let isExporting = false;

  const state = {
    engine: activePreset.engine,
    species: activePreset.species,
    avatar: activePreset.avatar || 'none',
    avatarPose: activePreset.avatarPose || 'left',
    showAvatar: true,
    inAnim: activePreset.inAnim || 'typewriter',
    outAnim: activePreset.outAnim || 'fadeout',
    inDuration: 1.8,
    outDuration: 0.9,
    duration: 5.0,
    paletteId: activePreset.paletteId,
    font: activePreset.font,
    bgMode: 'theme',
    sizePct: 100,
    density: activePreset.density || 1.0,
    speed: activePreset.speed || 1.0,
    glow: activePreset.glow != null ? activePreset.glow : 0.65,
    seed: activePreset.seed || 101
  };

  function isMobileViewport() {
    return window.innerWidth <= 1120;
  }

  function updateBackdrop() {
    const anyOpen = libraryDrawer.classList.contains('open') || inspectorDrawer.classList.contains('open');
    drawerBackdrop.hidden = !(isMobileViewport() && anyOpen);
  }

  function closeAllDrawers() {
    libraryDrawer.classList.remove('open');
    inspectorDrawer.classList.remove('open');
    btnToggleLibrary.classList.remove('active');
    btnToggleInspector.classList.remove('active');
    updateBackdrop();
  }

  function saveFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(favorites))); } catch (_) {}
  }

  function getCategoryLabel(catId) {
    const c = CATEGORIES.find((x) => x.id === catId);
    return c ? c.label.split('(')[0].trim() : catId;
  }

  function getInAnimShort(id) {
    const found = IN_ANIMATIONS.find((x) => x.id === id);
    return found ? found.label.split('(')[0].trim() : id;
  }

  function getOutAnimShort(id) {
    const found = OUT_ANIMATIONS.find((x) => x.id === id);
    return found ? found.label.split('(')[0].trim() : id;
  }

  function updatePhaseVisualizer() {
    const dur = Math.max(2, state.duration);
    const inPct = Math.min(65, Math.round((state.inDuration / dur) * 100));
    const outPct = state.outAnim === 'none' ? 0 : Math.min(35, Math.round((state.outDuration / dur) * 100));
    const holdPct = Math.max(10, 100 - inPct - outPct);
    phaseInBar.style.width = `${inPct}%`;
    phaseHoldBar.style.width = `${holdPct}%`;
    phaseOutBar.style.width = `${outPct}%`;
    phaseOutBar.style.display = outPct > 0 ? 'grid' : 'none';
  }

  /* ------------------------------------------------------------------------
     Populate Dropdowns, 43 Grouped Avatars & Category Pills
     ------------------------------------------------------------------------ */
  function populateStaticControls() {
    totalCountBadge.textContent = `${CATALOG.length} Pro Styles`;

    // Category Pills
    categoryStrip.innerHTML = '';
    CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.className = 'cat-pill' + (cat.id === activeCategory ? ' active' : '');
      btn.dataset.cat = cat.id;
      btn.textContent = `${cat.icon} ${cat.label}`;
      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        categoryStrip.querySelectorAll('.cat-pill').forEach((el) => {
          el.classList.toggle('active', el.dataset.cat === activeCategory);
        });
        applyFilters();
      });
      categoryStrip.appendChild(btn);
    });

    // In / Out Animations
    inAnimSelect.innerHTML = '';
    IN_ANIMATIONS.forEach((anim) => {
      const opt = document.createElement('option');
      opt.value = anim.id;
      opt.textContent = anim.label;
      inAnimSelect.appendChild(opt);
    });

    outAnimSelect.innerHTML = '';
    OUT_ANIMATIONS.forEach((anim) => {
      const opt = document.createElement('option');
      opt.value = anim.id;
      opt.textContent = anim.label;
      outAnimSelect.appendChild(opt);
    });

    // 43 Grouped Cartoon Avatars
    avatarSelect.innerHTML = '';
    const noneOpt = document.createElement('option');
    noneOpt.value = 'none';
    noneOpt.textContent = 'None (Clean / Blank)';
    avatarSelect.appendChild(noneOpt);

    AVATAR_GROUPS.forEach((grp) => {
      const og = document.createElement('optgroup');
      og.label = grp.group;
      grp.items.forEach((name) => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        og.appendChild(opt);
      });
      avatarSelect.appendChild(og);
    });

    // Palettes
    paletteSelect.innerHTML = '';
    PALETTES.forEach((pal) => {
      const opt = document.createElement('option');
      opt.value = pal.id;
      opt.textContent = pal.name;
      paletteSelect.appendChild(opt);
    });
  }

  function renderPaletteSwatches(paletteId) {
    const pal = PALETTE_MAP[paletteId] || PALETTES[0];
    paletteSwatches.innerHTML = '';
    [pal.bg, pal.text, pal.primary, pal.secondary, pal.accent].forEach((hex) => {
      const dot = document.createElement('span');
      dot.className = 'swatch-dot';
      dot.style.background = hex;
      dot.title = hex;
      paletteSwatches.appendChild(dot);
    });
  }

  function setAspect(aspect) {
    currentAspect = aspect;
    aspectBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.aspect === aspect));

    if (aspect === '16:9') {
      canvas.width = 1280; canvas.height = 720;
      canvasFrame.style.aspectRatio = '16 / 9';
    } else if (aspect === '9:16') {
      canvas.width = 720; canvas.height = 1280;
      canvasFrame.style.aspectRatio = '9 / 16';
    } else {
      canvas.width = 1080; canvas.height = 1080;
      canvasFrame.style.aspectRatio = '1 / 1';
    }
    canvasFrame.classList.toggle('checkerboard', state.bgMode === 'transparent');
  }

  function selectPreset(preset, resetTimeline = true) {
    if (!preset) return;
    activePreset = preset;

    state.engine = preset.engine;
    state.species = preset.species || 0;
    state.avatar = preset.avatar || 'none';
    state.avatarPose = preset.avatarPose || 'left';
    state.inAnim = preset.inAnim || 'typewriter';
    state.outAnim = preset.outAnim || 'fadeout';
    state.paletteId = preset.paletteId;
    state.font = preset.font;
    state.density = preset.density != null ? preset.density : 1.0;
    state.speed = preset.speed != null ? preset.speed : 1.0;
    state.glow = preset.glow != null ? preset.glow : 0.65;
    state.seed = preset.seed || preset.id * 97;

    if (preset.avatar && preset.avatar !== 'none') {
      state.showAvatar = true;
    }

    syncUIFromState();
    if (resetTimeline) {
      playbackTime = 0;
      isPlaying = true;
      btnPlayPause.textContent = '⏸';
    }
    renderVirtualList();
  }

  function syncUIFromState() {
    activeCategoryTag.textContent = getCategoryLabel(activePreset.category);
    activePresetName.textContent = activePreset.name;
    const avatarBadge = state.showAvatar && state.avatar !== 'none' ? ` • 🧑 ${state.avatar}` : '';
    const liveBaseCr = computeBaseCredits({ engine: state.engine, species: state.species, hasAvatar: Boolean(state.showAvatar && state.avatar !== 'none'), inAnim: state.inAnim });
    activePresetSub.textContent = `${activePreset.code} • ${getInAnimShort(state.inAnim)} → ${getOutAnimShort(state.outAnim)}${avatarBadge} • ⚡ ${liveBaseCr} cr`;

    const isFav = favorites.has(activePreset.id);
    btnFavoriteActive.textContent = isFav ? '★' : '☆';
    btnFavoriteActive.classList.toggle('is-fav', isFav);

    inAnimSelect.value = state.inAnim;
    outAnimSelect.value = state.outAnim;
    sliderInDur.value = Math.round(state.inDuration * 10);
    valInDur.textContent = `${state.inDuration.toFixed(1)}s`;
    sliderOutDur.value = Math.round(state.outDuration * 10);
    valOutDur.textContent = `${state.outDuration.toFixed(1)}s`;
    sliderTotalDur.value = Math.round(state.duration);
    valTotalDur.textContent = `${state.duration.toFixed(1)}s`;
    timelineScrubber.max = String(Math.round(state.duration * 100));
    exportDurSummary.textContent = `${state.duration.toFixed(1)}s`;
    sliderSpeed.value = Math.round(state.speed * 100);
    valSpeed.textContent = `${state.speed.toFixed(1)}×`;
    updatePhaseVisualizer();

    avatarSelect.value = state.avatar || 'none';
    avatarPoseBtns.forEach((b) => b.classList.toggle('active', b.dataset.pose === state.avatarPose));
    bgModeBtns.forEach((b) => b.classList.toggle('active', b.dataset.bg === state.bgMode));
    fontSelect.value = state.font;
    paletteSelect.value = state.paletteId;
    renderPaletteSwatches(state.paletteId);

    sliderSize.value = state.sizePct;
    valSize.textContent = `${state.sizePct}%`;
    sliderDensity.value = Math.round(state.density * 100);
    valDensity.textContent = `${Math.round(state.density * 100)}%`;
    sliderGlow.value = Math.round(state.glow * 100);
    valGlow.textContent = `${Math.round(state.glow * 100)}%`;

    btnBgQuickToggle.textContent = state.bgMode === 'transparent' ? '◩ Transparent' : '◩ With BG';
    btnBgQuickToggle.classList.toggle('active', state.bgMode === 'transparent');
    canvasFrame.classList.toggle('checkerboard', state.bgMode === 'transparent');

    const avatarActive = state.showAvatar && state.avatar !== 'none';
    btnAvatarQuickToggle.textContent = avatarActive ? '🧑 Avatar ON' : '🧑 Avatar OFF';
    btnAvatarQuickToggle.classList.toggle('active', avatarActive);
  }

  /* ------------------------------------------------------------------------
     Filtering & Virtualized List (Matches styles.css .preset-row!)
     ------------------------------------------------------------------------ */
  function applyFilters() {
    const q = searchQuery.trim().toLowerCase();
    clearSearchBtn.hidden = q.length === 0;

    filteredPresets = CATALOG.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (favOnly && !favorites.has(p.id)) return false;
      if (q) {
        const hay = `${p.name} ${p.subject} ${p.category} ${p.avatar} ${p.inAnim} ${p.outAnim} ${p.code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filteredCountEl.textContent = `${filteredPresets.length} style${filteredPresets.length === 1 ? '' : 's'}`;
    virtualSpacer.style.height = `${filteredPresets.length * ITEM_HEIGHT}px`;
    virtualViewport.scrollTop = 0;
    renderVirtualList();
  }

  function renderVirtualList() {
    const scrollTop = virtualViewport.scrollTop;
    const viewHeight = virtualViewport.clientHeight || 520;
    const startIdx = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - 4);
    const endIdx = Math.min(filteredPresets.length, Math.ceil((scrollTop + viewHeight) / ITEM_HEIGHT) + 5);

    virtualList.style.transform = `translateY(${startIdx * ITEM_HEIGHT}px)`;
    const frag = document.createDocumentFragment();

    for (let i = startIdx; i < endIdx; i++) {
      const p = filteredPresets[i];
      const pal = PALETTE_MAP[p.paletteId] || PALETTES[0];
      const item = document.createElement('div');
      item.className = 'preset-row' + (p.id === activePreset.id ? ' active' : '');

      const hasAvatar = p.avatar && p.avatar !== 'none';
      const avatarTag = hasAvatar ? `🧑 ${p.avatar}` : 'Clean';
      item.innerHTML = `
        <span class="preset-swatch" style="background: linear-gradient(135deg, ${pal.bg}, ${pal.primary}, ${pal.secondary});">${p.icon || '✦'}</span>
        <div class="preset-text">
          <div class="preset-name">${escapeHtml(p.name)}</div>
          <div class="preset-meta">${p.code} • ${avatarTag} • ${getInAnimShort(p.inAnim)}</div>
        </div>
        <span class="preset-credit-badge ${p.creditCost >= 6 ? 'tier-pro' : p.creditCost >= 4 ? 'tier-mid' : ''}" title="Base export cost">⚡ ${p.creditCost} cr</span>
        <button type="button" class="preset-fav ${favorites.has(p.id) ? 'is-fav' : ''}" title="Favorite">${favorites.has(p.id) ? '★' : '☆'}</button>
      `;

      item.addEventListener('click', (e) => {
        if (e.target.closest('.preset-fav')) {
          e.stopPropagation();
          toggleFavorite(p.id);
          return;
        }
        selectPreset(p, true);
        if (isMobileViewport()) closeAllDrawers();
      });

      frag.appendChild(item);
    }

    virtualList.innerHTML = '';
    virtualList.appendChild(frag);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[m]);
  }

  function toggleFavorite(id) {
    if (favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    saveFavorites();
    syncUIFromState();
    if (favOnly) applyFilters();
    else renderVirtualList();
  }

  /* ------------------------------------------------------------------------
     Event Bindings
     ------------------------------------------------------------------------ */
  function bindEvents() {
    btnToggleLibrary.addEventListener('click', () => {
      const willOpen = !libraryDrawer.classList.contains('open');
      if (isMobileViewport() && willOpen) {
        inspectorDrawer.classList.remove('open');
        btnToggleInspector.classList.remove('active');
      }
      libraryDrawer.classList.toggle('open', willOpen);
      btnToggleLibrary.classList.toggle('active', willOpen);
      updateBackdrop();
    });

    btnToggleInspector.addEventListener('click', () => {
      const willOpen = !inspectorDrawer.classList.contains('open');
      if (isMobileViewport() && willOpen) {
        libraryDrawer.classList.remove('open');
        btnToggleLibrary.classList.remove('active');
      }
      inspectorDrawer.classList.toggle('open', willOpen);
      btnToggleInspector.classList.toggle('active', willOpen);
      updateBackdrop();
    });

    btnCloseLibrary.addEventListener('click', closeAllDrawers);
    btnCloseInspector.addEventListener('click', closeAllDrawers);
    drawerBackdrop.addEventListener('click', closeAllDrawers);

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;
        tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === target));
        tabAnim.hidden = target !== 'anim';
        tabStyle.hidden = target !== 'style';
      });
    });

    // Quick Pro Animation Presets
    animPresetChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        state.inAnim = chip.dataset.in;
        state.outAnim = chip.dataset.out;
        state.inDuration = Number(chip.dataset.indur) || 1.8;
        state.outDuration = Number(chip.dataset.outdur) || 0.9;
        playbackTime = 0;
        isPlaying = true;
        btnPlayPause.textContent = '⏸';
        syncUIFromState();
      });
    });

    aspectBtns.forEach((btn) => {
      btn.addEventListener('click', () => setAspect(btn.dataset.aspect));
    });

    btnBgQuickToggle.addEventListener('click', () => {
      state.bgMode = state.bgMode === 'transparent' ? 'theme' : 'transparent';
      syncUIFromState();
    });

    btnAvatarQuickToggle.addEventListener('click', () => {
      if (state.avatar === 'none') {
        state.avatar = 'Spider-Man';
        state.showAvatar = true;
      } else {
        state.showAvatar = !state.showAvatar;
      }
      syncUIFromState();
    });

    btnUnlimitedMix.addEventListener('click', () => {
      const pool = filteredPresets.length ? filteredPresets : CATALOG;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      selectPreset(pick, true);
    });

    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      applyFilters();
    });

    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      applyFilters();
      searchInput.focus();
    });

    favOnlyCheck.addEventListener('change', () => {
      favOnly = favOnlyCheck.checked;
      applyFilters();
    });

    btnFavoriteActive.addEventListener('click', () => toggleFavorite(activePreset.id));
    virtualViewport.addEventListener('scroll', renderVirtualList, { passive: true });

    // Animations Tab Controls
    inAnimSelect.addEventListener('change', () => {
      state.inAnim = inAnimSelect.value;
      playbackTime = 0;
      syncUIFromState();
    });

    outAnimSelect.addEventListener('change', () => {
      state.outAnim = outAnimSelect.value;
      syncUIFromState();
    });

    sliderInDur.addEventListener('input', () => {
      state.inDuration = Number(sliderInDur.value) / 10;
      valInDur.textContent = `${state.inDuration.toFixed(1)}s`;
      updatePhaseVisualizer();
    });

    sliderOutDur.addEventListener('input', () => {
      state.outDuration = Number(sliderOutDur.value) / 10;
      valOutDur.textContent = `${state.outDuration.toFixed(1)}s`;
      updatePhaseVisualizer();
    });

    sliderTotalDur.addEventListener('input', () => {
      state.duration = Number(sliderTotalDur.value);
      valTotalDur.textContent = `${state.duration.toFixed(1)}s`;
      timelineScrubber.max = String(Math.round(state.duration * 100));
      exportDurSummary.textContent = `${state.duration.toFixed(1)}s`;
      if (playbackTime > state.duration) playbackTime = 0;
      updatePhaseVisualizer();
    });

    sliderSpeed.addEventListener('input', () => {
      state.speed = Number(sliderSpeed.value) / 100;
      valSpeed.textContent = `${state.speed.toFixed(1)}×`;
    });

    // Style & Avatar Tab Controls
    avatarSelect.addEventListener('change', () => {
      state.avatar = avatarSelect.value;
      state.showAvatar = state.avatar !== 'none';
      syncUIFromState();
    });

    avatarPoseBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.avatarPose = btn.dataset.pose;
        syncUIFromState();
      });
    });

    bgModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bgMode = btn.dataset.bg;
        syncUIFromState();
      });
    });

    fontSelect.addEventListener('change', () => { state.font = fontSelect.value; });
    paletteSelect.addEventListener('change', () => {
      state.paletteId = paletteSelect.value;
      renderPaletteSwatches(state.paletteId);
    });

    sliderSize.addEventListener('input', () => {
      state.sizePct = Number(sliderSize.value);
      valSize.textContent = `${state.sizePct}%`;
    });

    sliderDensity.addEventListener('input', () => {
      state.density = Number(sliderDensity.value) / 100;
      valDensity.textContent = `${Math.round(state.density * 100)}%`;
    });

    sliderGlow.addEventListener('input', () => {
      state.glow = Number(sliderGlow.value) / 100;
      valGlow.textContent = `${Math.round(state.glow * 100)}%`;
    });

    // Timeline Controls
    btnPlayPause.addEventListener('click', () => {
      isPlaying = !isPlaying;
      btnPlayPause.textContent = isPlaying ? '⏸' : '▶';
    });

    btnReplay.addEventListener('click', () => {
      playbackTime = 0;
      isPlaying = true;
      btnPlayPause.textContent = '⏸';
    });

    timelineScrubber.addEventListener('pointerdown', () => { isScrubbing = true; });
    timelineScrubber.addEventListener('pointerup', () => { isScrubbing = false; });
    timelineScrubber.addEventListener('input', () => {
      playbackTime = Number(timelineScrubber.value) / 100;
      timecodeLabel.textContent = `${playbackTime.toFixed(1)}s / ${state.duration.toFixed(1)}s`;
    });

    userTextInput.addEventListener('input', () => {
      if (playbackTime < 0.25) {
        playbackTime = Math.min(state.duration * 0.45, state.inDuration);
      }
    });

    sampleChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        userTextInput.value = chip.dataset.sample || 'TypeBloom';
        const targetSubject = chip.dataset.subject;
        const targetCat = chip.dataset.cat;
        let match = null;

        if (targetSubject) {
          match = CATALOG.find((p) => p.subject === targetSubject && p.avatar && p.avatar !== 'none')
            || CATALOG.find((p) => p.subject === targetSubject);
        } else if (targetCat) {
          match = CATALOG.find((p) => p.category === targetCat);
        }

        if (match) selectPreset(match, true);
        else playbackTime = 0;
      });
    });

    btnQuickPNG.addEventListener('click', async () => {
      const ch = await chargeCreditsForExport('png', canvas.height, 30);
      if (!ch.ok) { alert(ch.error); openPromoModal(); return; }
      window.TypeBloomExporter.exportAnimation({
        format: 'png',
        width: canvas.width,
        height: canvas.height,
        text: userTextInput.value || 'TypeBloom',
        presetName: activePreset.name,
        previewTime: playbackTime,
        state: { ...state }
      });
    });

    btnQuickSVG.addEventListener('click', async () => {
      const ch = await chargeCreditsForExport('svg', canvas.height, 30);
      if (!ch.ok) { alert(ch.error); openPromoModal(); return; }
      window.TypeBloomExporter.exportSVG(canvas, userTextInput.value || 'TypeBloom', state, activePreset.name);
    });

    btnOpenExport.addEventListener('click', openExportModal);
    btnCloseExport.addEventListener('click', closeExportModal);
    btnCancelExport.addEventListener('click', closeExportModal);
    exportModal.addEventListener('click', (e) => {
      if (e.target === exportModal && !isExporting) closeExportModal();
    });

    exportFormat.addEventListener('change', () => {
      const fmt = exportFormat.value;
      if (fmt === 'webm-alpha') exportBg.value = 'transparent';
      else if (fmt === 'mp4-green') exportBg.value = 'greenscreen';
      else if (fmt === 'mp4-black') exportBg.value = 'black';
      else if (fmt === 'mp4') exportBg.value = 'theme';
    });

    exportFormat.addEventListener('change', updateExportCreditUI);
    exportRes.addEventListener('change', updateExportCreditUI);
    exportFps.addEventListener('change', updateExportCreditUI);
    if (btnCreditBalance) btnCreditBalance.addEventListener('click', openPromoModal);
    if (btnClosePromo) btnClosePromo.addEventListener('click', closePromoModal);
    if (btnCancelPromo) btnCancelPromo.addEventListener('click', closePromoModal);
    if (btnSubmitPromo) btnSubmitPromo.addEventListener('click', handleSubmitPromo);
    if (promoModal) promoModal.addEventListener('click', (e) => { if (e.target === promoModal) closePromoModal(); });
    btnStartExport.addEventListener('click', handleStartExport);

    window.addEventListener('resize', updateBackdrop);
  }

  async function refreshCreditBalance() {
    if (window.location.protocol === 'file:') {
      if (creditBalanceVal) creditBalanceVal.textContent = 'Local';
      return;
    }
    try {
      const res = await fetch('/api/credits/balance', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.creditBalance === 'number') {
        userCreditBalance = data.creditBalance;
        if (creditBalanceVal) creditBalanceVal.textContent = String(userCreditBalance);
        if (promoCurrentBal) promoCurrentBal.textContent = String(userCreditBalance);
      }
    } catch {
      // ignore offline
    }
  }

  function getCurrentExportPricing(overrideFmt) {
    const fmt = overrideFmt || (exportFormat ? exportFormat.value : 'mp4');
    const res = exportRes ? Number(exportRes.value) || 1080 : 1080;
    const fps = exportFps ? Number(exportFps.value) || 30 : 30;
    return computeExportCredits({
      engine: state.engine,
      species: state.species,
      hasAvatar: Boolean(state.showAvatar && state.avatar !== 'none'),
      inAnim: state.inAnim,
      format: fmt,
      resolution: res,
      fps
    });
  }

  function updateExportCreditUI() {
    const p = getCurrentExportPricing();
    if (exportCreditCost) exportCreditCost.textContent = `⚡ ${p.totalCredits} Credits`;
    if (exportCreditBreakdown) {
      const parts = [`Base animation: ${p.baseCredits} cr`];
      if (p.sizeAddon) parts.push(`${exportRes.value}p HD: +${p.sizeAddon} cr`);
      if (p.fpsAddon) parts.push(`${exportFps.value}fps: +${p.fpsAddon} cr`);
      if (p.alphaAddon) parts.push(`Transparent Alpha: +${p.alphaAddon} cr`);
      exportCreditBreakdown.textContent = parts.join(' • ');
    }
    if (btnStartExport && !isExporting) {
      btnStartExport.textContent = `⬇ Export (${p.totalCredits} Credits)`;
    }
  }

  async function chargeCreditsForExport(fmt, res, fps) {
    if (window.location.protocol === 'file:') {
      return { ok: true };
    }
    const idem = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const resp = await fetch('/api/text-garden/charge', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engine: state.engine,
          species: state.species,
          hasAvatar: Boolean(state.showAvatar && state.avatar !== 'none'),
          inAnim: state.inAnim,
          format: fmt,
          resolution: res,
          fps,
          presetName: activePreset ? activePreset.name : 'TypeBloom Animation',
          idempotencyKey: idem
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return { ok: false, error: data.error || 'Could not deduct credits for this export.' };
      }
      if (typeof data.creditBalance === 'number') {
        userCreditBalance = data.creditBalance;
        if (creditBalanceVal) creditBalanceVal.textContent = String(userCreditBalance);
        if (promoCurrentBal) promoCurrentBal.textContent = String(userCreditBalance);
      }
      return { ok: true, creditsCharged: data.creditsCharged };
    } catch {
      return { ok: false, error: 'Network error while verifying credits. Please try again.' };
    }
  }

  function openPromoModal() {
    if (!promoModal) return;
    if (promoCurrentBal) promoCurrentBal.textContent = userCreditBalance != null ? String(userCreditBalance) : '--';
    if (promoStatusMsg) {
      promoStatusMsg.hidden = true;
      promoStatusMsg.classList.remove('ok');
      promoStatusMsg.textContent = '';
    }
    if (promoCodeInput) promoCodeInput.value = '';
    promoModal.hidden = false;
  }

  function closePromoModal() {
    if (promoModal) promoModal.hidden = true;
  }

  async function handleSubmitPromo() {
    if (!promoCodeInput || !promoStatusMsg) return;
    const code = promoCodeInput.value.trim();
    if (!code) {
      promoStatusMsg.textContent = 'Please enter a promo code.';
      promoStatusMsg.classList.remove('ok');
      promoStatusMsg.hidden = false;
      return;
    }
    btnSubmitPromo.disabled = true;
    try {
      const resp = await fetch('/api/promo/redeem', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        promoStatusMsg.textContent = data.error || 'Promo code could not be redeemed.';
        promoStatusMsg.classList.remove('ok');
        promoStatusMsg.hidden = false;
      } else {
        userCreditBalance = data.creditBalance;
        if (creditBalanceVal) creditBalanceVal.textContent = String(userCreditBalance);
        if (promoCurrentBal) promoCurrentBal.textContent = String(userCreditBalance);
        promoStatusMsg.textContent = `Success! +${data.creditsAwarded} credits added. New balance: ${data.creditBalance} credits.`;
        promoStatusMsg.classList.add('ok');
        promoStatusMsg.hidden = false;
        promoCodeInput.value = '';
      }
    } catch {
      promoStatusMsg.textContent = 'Network error redeeming promo code.';
      promoStatusMsg.classList.remove('ok');
      promoStatusMsg.hidden = false;
    } finally {
      btnSubmitPromo.disabled = false;
    }
  }

  function openExportModal() {
    exportDurSummary.textContent = `${state.duration.toFixed(1)}s`;
    exportProgressWrap.hidden = true;
    exportProgressFill.style.width = '0%';
    btnStartExport.disabled = false;
    if (exportCreditErr) exportCreditErr.hidden = true;
    updateExportCreditUI();
    exportModal.hidden = false;
    if (arcade) arcade.onModalOpen();
  }

  function closeExportModal() {
    if (isExporting) return;
    exportModal.hidden = true;
    if (arcade) arcade.onModalClose();
  }

  async function handleStartExport() {
    if (isExporting) return;
    isExporting = true;
    btnStartExport.disabled = true;
    exportProgressWrap.hidden = false;
    exportProgressFill.style.width = '2%';
    exportProgressLabel.textContent = 'Preparing render...';

    const fmt = exportFormat.value;
    const res = Number(exportRes.value) || 1080;
    const fps = Number(exportFps.value) || 30;

    if (exportCreditErr) exportCreditErr.hidden = true;
    const chargeResult = await chargeCreditsForExport(fmt, res, fps);
    if (!chargeResult.ok) {
      isExporting = false;
      btnStartExport.disabled = false;
      exportProgressWrap.hidden = true;
      if (exportCreditErr) {
        exportCreditErr.textContent = chargeResult.error;
        exportCreditErr.hidden = false;
      }
      return;
    }
    let bgMode = exportBg.value;

    if (fmt === 'webm-alpha') bgMode = 'transparent';
    else if (fmt === 'mp4-green') bgMode = 'greenscreen';
    else if (fmt === 'mp4-black') bgMode = 'black';

    let width = 1920, height = 1080;
    if (currentAspect === '16:9') {
      width = res === 1080 ? 1920 : 1280;
      height = res === 1080 ? 1080 : 720;
    } else if (currentAspect === '9:16') {
      width = res === 1080 ? 1080 : 720;
      height = res === 1080 ? 1920 : 1280;
    } else {
      width = res === 1080 ? 1080 : 720;
      height = res === 1080 ? 1080 : 720;
    }

    try {
      await window.TypeBloomExporter.exportAnimation(
        {
          format: fmt,
          width,
          height,
          fps,
          duration: state.duration,
          text: userTextInput.value || 'TypeBloom',
          presetName: activePreset.name,
          previewTime: playbackTime,
          state: { ...state, bgMode }
        },
        (progress, label) => {
          exportProgressFill.style.width = `${Math.max(2, Math.round(progress * 100))}%`;
          exportProgressLabel.textContent = label || `Rendering ${Math.round(progress * 100)}%...`;
        }
      );
      exportProgressFill.style.width = '100%';
      exportProgressLabel.textContent = 'Download started!';
      setTimeout(() => {
        isExporting = false;
        btnStartExport.disabled = false;
      }, 900);
    } catch (err) {
      console.error('Export failed:', err);
      exportProgressLabel.textContent = `Export error: ${err && err.message ? err.message : 'Try 720p or WebM'}`;
      isExporting = false;
      btnStartExport.disabled = false;
    }
  }

  function tick(ts) {
    if (!lastRafTs) lastRafTs = ts;
    const dt = Math.min(0.08, (ts - lastRafTs) / 1000);
    lastRafTs = ts;

    if (isPlaying && !isScrubbing && !isExporting) {
      playbackTime += dt;
      if (playbackTime >= state.duration) playbackTime = 0;
      timelineScrubber.value = String(Math.round(playbackTime * 100));
      timecodeLabel.textContent = `${playbackTime.toFixed(1)}s / ${state.duration.toFixed(1)}s`;
    }

    const text = (userTextInput.value || 'TypeBloom').trim() || 'TypeBloom';
    window.TypeBloomEngines.renderFrame(ctx, canvas.width, canvas.height, text, state, playbackTime);

    requestAnimationFrame(tick);
  }

  function init() {
    populateStaticControls();
    setAspect(window.innerWidth <= 680 ? '9:16' : '16:9');
    if (isMobileViewport()) closeAllDrawers();
    bindEvents();
    applyFilters();
    selectPreset(CATALOG[0], true);
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  refreshCreditBalance();
  }
})();
