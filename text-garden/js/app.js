/* ==========================================================================
   TypeBloom Studio — Type Garden Floating-Glass UI Controller
   18,000+ Virtualized Animations + Unlimited Mix + Offline MP4 / Transparent
   ========================================================================== */

(function () {
  'use strict';

  const { CATEGORIES, MOTIONS, PALETTES, PALETTE_MAP, CATALOG } = window.TypeBloomCatalog;
  const ROW_HEIGHT = 64;

  const state = {
    activeCategory: 'all',
    searchQuery: '',
    favOnly: false,
    favorites: new Set(JSON.parse(localStorage.getItem('tb_favorites') || '[]')),
    filtered: CATALOG,
    activePreset: CATALOG[0],

    text: 'TypeBloom',
    aspect: '16:9',
    bgMode: 'theme',
    engine: CATALOG[0].engine,
    species: CATALOG[0].species,
    variant: CATALOG[0].variant,
    motion: CATALOG[0].motion,
    font: CATALOG[0].font,
    paletteId: CATALOG[0].paletteId,
    sizePct: 100,
    speed: CATALOG[0].speed,
    density: CATALOG[0].density,
    glow: CATALOG[0].glow,
    seed: CATALOG[0].seed,

    playing: true,
    time: 0,
    lastFrameMs: performance.now()
  };

  const els = {
    totalCountBadge: document.getElementById('totalCountBadge'),
    libraryDrawer: document.getElementById('libraryDrawer'),
    inspectorDrawer: document.getElementById('inspectorDrawer'),
    btnToggleLibrary: document.getElementById('btnToggleLibrary'),
    btnToggleInspector: document.getElementById('btnToggleInspector'),
    btnCloseInspector: document.getElementById('btnCloseInspector'),

    categoryStrip: document.getElementById('categoryStrip'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    favOnlyCheck: document.getElementById('favOnlyCheck'),
    filteredCount: document.getElementById('filteredCount'),
    virtualViewport: document.getElementById('virtualViewport'),
    virtualSpacer: document.getElementById('virtualSpacer'),
    virtualList: document.getElementById('virtualList'),

    activeCategoryTag: document.getElementById('activeCategoryTag'),
    activePresetName: document.getElementById('activePresetName'),
    activePresetSub: document.getElementById('activePresetSub'),
    btnFavoriteActive: document.getElementById('btnFavoriteActive'),
    btnReplay: document.getElementById('btnReplay'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    btnBgQuickToggle: document.getElementById('btnBgQuickToggle'),

    mainCanvas: document.getElementById('mainCanvas'),
    userTextInput: document.getElementById('userTextInput'),

    engineSelect: document.getElementById('engineSelect'),
    motionSelect: document.getElementById('motionSelect'),
    fontSelect: document.getElementById('fontSelect'),
    paletteSelect: document.getElementById('paletteSelect'),
    paletteSwatches: document.getElementById('paletteSwatches'),
    bgModeControl: document.getElementById('bgModeControl'),

    sliderSize: document.getElementById('sliderSize'),
    sliderSpeed: document.getElementById('sliderSpeed'),
    sliderDensity: document.getElementById('sliderDensity'),
    sliderGlow: document.getElementById('sliderGlow'),
    sliderSeed: document.getElementById('sliderSeed'),
    valSize: document.getElementById('valSize'),
    valSpeed: document.getElementById('valSpeed'),
    valDensity: document.getElementById('valDensity'),
    valGlow: document.getElementById('valGlow'),

    btnNewSeed: document.getElementById('btnNewSeed'),
    btnResetControls: document.getElementById('btnResetControls'),
    btnUnlimitedMix: document.getElementById('btnUnlimitedMix'),
    btnQuickPNG: document.getElementById('btnQuickPNG'),
    btnQuickSVG: document.getElementById('btnQuickSVG'),

    exportModal: document.getElementById('exportModal'),
    btnOpenExport: document.getElementById('btnOpenExport'),
    btnCloseExport: document.getElementById('btnCloseExport'),
    btnCancelExport: document.getElementById('btnCancelExport'),
    btnStartExport: document.getElementById('btnStartExport'),
    exportFormat: document.getElementById('exportFormat'),
    exportBg: document.getElementById('exportBg'),
    exportRes: document.getElementById('exportRes'),
    exportDuration: document.getElementById('exportDuration'),
    exportFps: document.getElementById('exportFps'),
    exportProgressWrap: document.getElementById('exportProgressWrap'),
    exportProgressFill: document.getElementById('exportProgressFill'),
    exportProgressLabel: document.getElementById('exportProgressLabel')
  };

  const ctx = els.mainCanvas.getContext('2d');

  function getDimensions(aspect, resHeight) {
    if (aspect === '9:16') return { w: Math.round((resHeight * 9) / 16), h: resHeight };
    if (aspect === '1:1') return { w: resHeight, h: resHeight };
    return { w: Math.round((resHeight * 16) / 9), h: resHeight };
  }

  function applyAspectToCanvas() {
    const dim = getDimensions(state.aspect, 720);
    els.mainCanvas.width = dim.w;
    els.mainCanvas.height = dim.h;
  }

  function saveFavorites() {
    try {
      localStorage.setItem('tb_favorites', JSON.stringify(Array.from(state.favorites)));
    } catch (_) {}
  }

  function updatePaletteSwatches() {
    const p = PALETTE_MAP[state.paletteId] || PALETTES[0];
    els.paletteSwatches.innerHTML = [p.bg, p.text, p.primary, p.secondary, p.accent]
      .map((c) => `<span class="swatch-dot" style="background:${c}" title="${c}"></span>`)
      .join('');
  }

  function syncInspectorUI() {
    els.engineSelect.value = state.engine;
    els.motionSelect.value = state.motion;
    els.fontSelect.value = state.font;
    els.paletteSelect.value = state.paletteId;
    els.sliderSize.value = state.sizePct;
    els.sliderSpeed.value = Math.round(state.speed * 100);
    els.sliderDensity.value = Math.round(state.density * 100);
    els.sliderGlow.value = Math.round(state.glow * 100);
    els.sliderSeed.value = state.seed % 99999;

    els.valSize.textContent = `${state.sizePct}%`;
    els.valSpeed.textContent = `${state.speed.toFixed(1)}×`;
    els.valDensity.textContent = `${Math.round(state.density * 100)}%`;
    els.valGlow.textContent = `${Math.round(state.glow * 100)}%`;

    els.bgModeControl.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.bg === state.bgMode);
    });
    els.btnBgQuickToggle.textContent = state.bgMode === 'transparent' ? '◫ Transparent' : '◩ With BG';
    els.btnBgQuickToggle.classList.toggle('active', state.bgMode === 'transparent');

    updatePaletteSwatches();
  }

  function selectPreset(preset) {
    state.activePreset = preset;
    state.engine = preset.engine;
    state.species = preset.species;
    state.variant = preset.variant;
    state.motion = preset.motion;
    state.font = preset.font;
    state.paletteId = preset.paletteId;
    state.speed = preset.speed;
    state.density = preset.density;
    state.glow = preset.glow;
    state.seed = preset.seed;
    state.time = 0;

    const cat = CATEGORIES.find((c) => c.id === preset.category);
    const pal = PALETTE_MAP[preset.paletteId];
    els.activeCategoryTag.textContent = cat ? cat.label : preset.category;
    els.activePresetName.textContent = preset.name;
    els.activePresetSub.textContent = `${preset.code} • ${preset.motionLabel} • ${pal ? pal.name : preset.paletteId}`;
    els.btnFavoriteActive.textContent = state.favorites.has(preset.id) ? '★' : '☆';

    syncInspectorUI();
    renderVirtualRows();
  }

  function filterCatalog() {
    const q = state.searchQuery.trim().toLowerCase();
    const cat = state.activeCategory;
    const favOnly = state.favOnly;

    state.filtered = CATALOG.filter((item) => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (favOnly && !state.favorites.has(item.id)) return false;
      if (q && !item.searchKey.includes(q) && !item.code.includes(q)) return false;
      return true;
    });

    els.filteredCount.textContent = `${state.filtered.length.toLocaleString()} animations`;
    els.virtualSpacer.style.height = `${state.filtered.length * ROW_HEIGHT + 16}px`;
    els.virtualViewport.scrollTop = 0;
    renderVirtualRows();
  }

  function renderVirtualRows() {
    const scrollTop = els.virtualViewport.scrollTop;
    const viewportH = els.virtualViewport.clientHeight || 600;
    const startIdx = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 4);
    const visibleCount = Math.ceil(viewportH / ROW_HEIGHT) + 10;
    const endIdx = Math.min(state.filtered.length, startIdx + visibleCount);

    els.virtualList.style.transform = `translateY(${startIdx * ROW_HEIGHT}px)`;

    let html = '';
    for (let i = startIdx; i < endIdx; i++) {
      const item = state.filtered[i];
      const pal = PALETTE_MAP[item.paletteId] || PALETTES[0];
      const active = state.activePreset && state.activePreset.id === item.id ? ' active' : '';
      const fav = state.favorites.has(item.id) ? '<span class="preset-fav-dot">★</span>' : '';
      html += `
        <div class="preset-row${active}" data-id="${item.id}">
          <div class="preset-swatch" style="background:linear-gradient(135deg,${pal.bg2},${pal.primary})">${item.icon}</div>
          <div class="preset-text">
            <div class="preset-name">${item.name}</div>
            <div class="preset-meta">${item.code} · ${item.motionLabel} · ${pal.name}</div>
          </div>
          ${fav}
        </div>`;
    }
    els.virtualList.innerHTML = html;
  }

  function initControls() {
    els.totalCountBadge.textContent = `${CATALOG.length.toLocaleString()} Animations`;

    // Collapsible floating drawers (clean Type Garden Zen mode!)
    els.btnToggleLibrary.addEventListener('click', () => {
      const isOpen = els.libraryDrawer.classList.toggle('open');
      els.btnToggleLibrary.classList.toggle('active', isOpen);
    });

    els.btnToggleInspector.addEventListener('click', () => {
      const isOpen = els.inspectorDrawer.classList.toggle('open');
      els.btnToggleInspector.classList.toggle('active', isOpen);
    });

    els.btnCloseInspector.addEventListener('click', () => {
      els.inspectorDrawer.classList.remove('open');
      els.btnToggleInspector.classList.remove('active');
    });

    // Category pills
    els.categoryStrip.innerHTML = CATEGORIES.map(
      (c) => `<button class="cat-pill${c.id === 'all' ? ' active' : ''}" data-cat="${c.id}">${c.icon} ${c.label}</button>`
    ).join('');

    els.categoryStrip.addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-pill');
      if (!btn) return;
      state.activeCategory = btn.dataset.cat;
      els.categoryStrip.querySelectorAll('.cat-pill').forEach((b) => b.classList.toggle('active', b === btn));
      filterCatalog();
    });

    els.engineSelect.innerHTML = CATEGORIES.filter((c) => c.engine)
      .map((c) => `<option value="${c.engine}">${c.icon} ${c.label}</option>`)
      .join('');

    els.motionSelect.innerHTML = MOTIONS.map((m) => `<option value="${m.id}">${m.label}</option>`).join('');
    els.paletteSelect.innerHTML = PALETTES.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');

    // Search
    let searchTimer = null;
    els.searchInput.addEventListener('input', () => {
      state.searchQuery = els.searchInput.value;
      els.clearSearchBtn.hidden = !state.searchQuery;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(filterCatalog, 70);
    });
    els.clearSearchBtn.addEventListener('click', () => {
      els.searchInput.value = '';
      state.searchQuery = '';
      els.clearSearchBtn.hidden = true;
      filterCatalog();
    });
    els.favOnlyCheck.addEventListener('change', () => {
      state.favOnly = els.favOnlyCheck.checked;
      filterCatalog();
    });

    // Virtual list scroll & click
    els.virtualViewport.addEventListener('scroll', renderVirtualRows, { passive: true });
    els.virtualList.addEventListener('click', (e) => {
      const row = e.target.closest('.preset-row');
      if (!row) return;
      const id = Number(row.dataset.id);
      const found = CATALOG[id - 1];
      if (found) selectPreset(found);
    });

    // Aspect ratio buttons
    document.querySelectorAll('.aspect-group .aspect-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.aspect = btn.dataset.aspect;
        document.querySelectorAll('.aspect-group .aspect-btn').forEach((b) => b.classList.toggle('active', b === btn));
        applyAspectToCanvas();
      });
    });

    // Live text input
    els.userTextInput.addEventListener('input', () => {
      state.text = els.userTextInput.value;
      state.time = Math.min(state.time, 0.35);
    });

    // Smart sample chips that also jump to matching themed category!
    const chipCategoryMap = {
      'TypeBloom': 'floral',
      'IRON MAN': 'marvel',
      'PATHAAN': 'bollywood',
      'PUSHPA': 'tollywood',
      'MESSI 10': 'football',
      'KOHLI 18': 'sports',
      '桜 SAKURA': 'anime',
      'INTERSTELLAR': 'hollywood'
    };

    document.querySelectorAll('.dock-chips .sample-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const sample = chip.dataset.sample;
        state.text = sample;
        els.userTextInput.value = sample;
        const targetCat = chipCategoryMap[sample];
        if (targetCat) {
          const match = CATALOG.find((item) => item.category === targetCat);
          if (match) selectPreset(match);
        } else {
          state.time = 0;
        }
      });
    });

    // Stage controls
    els.btnFavoriteActive.addEventListener('click', () => {
      const id = state.activePreset.id;
      if (state.favorites.has(id)) state.favorites.delete(id);
      else state.favorites.add(id);
      saveFavorites();
      els.btnFavoriteActive.textContent = state.favorites.has(id) ? '★' : '☆';
      renderVirtualRows();
    });

    els.btnReplay.addEventListener('click', () => {
      state.time = 0;
      state.playing = true;
      els.btnPlayPause.textContent = '⏸';
    });

    els.btnPlayPause.addEventListener('click', () => {
      state.playing = !state.playing;
      els.btnPlayPause.textContent = state.playing ? '⏸' : '▶';
    });

    els.btnBgQuickToggle.addEventListener('click', () => {
      state.bgMode = state.bgMode === 'transparent' ? 'theme' : 'transparent';
      syncInspectorUI();
    });

    // Unlimited Mix
    els.btnUnlimitedMix.addEventListener('click', () => {
      const randPreset = CATALOG[Math.floor(Math.random() * CATALOG.length)];
      const randPalette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      const randMotion = MOTIONS[Math.floor(Math.random() * MOTIONS.length)];
      selectPreset(randPreset);
      state.paletteId = randPalette.id;
      state.motion = randMotion.id;
      state.seed = Math.floor(Math.random() * 999999) + 1;
      state.density = 0.7 + Math.random() * 1.1;
      els.activePresetName.textContent = `✦ Mix: ${randPreset.name}`;
      els.activePresetSub.textContent = `Unlimited Seed #${state.seed} • ${randMotion.label} • ${randPalette.name}`;
      syncInspectorUI();
    });

    // Inspector controls
    els.bgModeControl.addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.bgMode = btn.dataset.bg;
      syncInspectorUI();
    });

    els.engineSelect.addEventListener('change', () => { state.engine = els.engineSelect.value; state.time = 0; });
    els.motionSelect.addEventListener('change', () => { state.motion = els.motionSelect.value; state.time = 0; });
    els.fontSelect.addEventListener('change', () => { state.font = els.fontSelect.value; });
    els.paletteSelect.addEventListener('change', () => { state.paletteId = els.paletteSelect.value; updatePaletteSwatches(); });

    els.sliderSize.addEventListener('input', () => { state.sizePct = Number(els.sliderSize.value); els.valSize.textContent = `${state.sizePct}%`; });
    els.sliderSpeed.addEventListener('input', () => { state.speed = Number(els.sliderSpeed.value) / 100; els.valSpeed.textContent = `${state.speed.toFixed(1)}×`; });
    els.sliderDensity.addEventListener('input', () => { state.density = Number(els.sliderDensity.value) / 100; els.valDensity.textContent = `${Math.round(state.density * 100)}%`; });
    els.sliderGlow.addEventListener('input', () => { state.glow = Number(els.sliderGlow.value) / 100; els.valGlow.textContent = `${Math.round(state.glow * 100)}%`; });
    els.sliderSeed.addEventListener('input', () => { state.seed = Number(els.sliderSeed.value); });

    els.btnNewSeed.addEventListener('click', () => {
      state.seed = Math.floor(Math.random() * 99998) + 1;
      els.sliderSeed.value = state.seed;
      state.time = 0;
    });
    els.btnResetControls.addEventListener('click', () => selectPreset(state.activePreset));

    els.btnQuickPNG.addEventListener('click', () => {
      window.TypeBloomExporter.exportAnimation({
        format: 'png',
        width: els.mainCanvas.width,
        height: els.mainCanvas.height,
        text: state.text,
        state: { ...state },
        previewTime: state.time,
        presetName: state.activePreset.name
      });
    });

    els.btnQuickSVG.addEventListener('click', () => {
      window.TypeBloomExporter.exportSVG(els.mainCanvas, state.text, state, state.activePreset.name);
    });

    // Export Modal
    const openModal = () => {
      els.exportBg.value = state.bgMode;
      els.exportFormat.value = state.bgMode === 'transparent' ? 'webm-alpha' : state.bgMode === 'greenscreen' ? 'mp4-green' : state.bgMode === 'black' ? 'mp4-black' : 'mp4';
      els.exportProgressWrap.hidden = true;
      els.exportModal.hidden = false;
    };
    const closeModal = () => { els.exportModal.hidden = true; };

    els.btnOpenExport.addEventListener('click', openModal);
    els.btnCloseExport.addEventListener('click', closeModal);
    els.btnCancelExport.addEventListener('click', closeModal);

    els.exportFormat.addEventListener('change', () => {
      const f = els.exportFormat.value;
      if (f === 'webm-alpha') els.exportBg.value = 'transparent';
      else if (f === 'mp4-green') els.exportBg.value = 'greenscreen';
      else if (f === 'mp4-black') els.exportBg.value = 'black';
      else if (f === 'mp4' && els.exportBg.value === 'transparent') els.exportBg.value = 'theme';
    });

    els.btnStartExport.addEventListener('click', async () => {
      els.btnStartExport.disabled = true;
      els.exportProgressWrap.hidden = false;
      els.exportProgressFill.style.width = '2%';
      els.exportProgressLabel.textContent = 'Preparing render engine...';

      const resH = Number(els.exportRes.value);
      const dim = getDimensions(state.aspect, resH);
      const format = els.exportFormat.value;
      const bgMode = format === 'webm-alpha' ? 'transparent' : format === 'mp4-green' ? 'greenscreen' : format === 'mp4-black' ? 'black' : els.exportBg.value;

      try {
        await window.TypeBloomExporter.exportAnimation(
          {
            format,
            width: dim.w,
            height: dim.h,
            duration: Number(els.exportDuration.value),
            fps: Number(els.exportFps.value),
            text: state.text,
            presetName: state.activePreset.name,
            previewTime: state.time,
            state: { ...state, bgMode }
          },
          (pct, msg) => {
            els.exportProgressFill.style.width = `${Math.round(pct * 100)}%`;
            els.exportProgressLabel.textContent = msg;
          }
        );
        els.exportProgressFill.style.width = '100%';
        els.exportProgressLabel.textContent = 'Download complete!';
        setTimeout(closeModal, 700);
      } catch (err) {
        console.error(err);
        els.exportProgressLabel.textContent = `Export failed: ${err.message || err}`;
      } finally {
        els.btnStartExport.disabled = false;
      }
    });
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - state.lastFrameMs) / 1000);
    state.lastFrameMs = now;
    if (state.playing) state.time += dt;

    window.TypeBloomEngines.renderFrame(ctx, els.mainCanvas.width, els.mainCanvas.height, state.text, state, state.time);
    requestAnimationFrame(tick);
  }

  applyAspectToCanvas();
  initControls();
  filterCatalog();
  selectPreset(CATALOG[0]);
  requestAnimationFrame(tick);
})();

// Auto-collapse library drawer on mobile phones so the live canvas stage is immediately visible
if (typeof window !== 'undefined' && window.innerWidth <= 768) {
  const lib = document.getElementById('libraryDrawer');
  const btn = document.getElementById('btnToggleLibrary');
  if (lib) lib.classList.remove('open');
  if (btn) btn.classList.remove('active');
}
