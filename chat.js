/* ==========================================================================
   Rogaistudio AI — Premium Multi-Model ChatGPT/Gemini-Inspired Assistant
   Models: ROG Flash 1.1 • ROG Hydrogen • ROG Argon (Cloudflare Workers AI)
   Features: Thinking Modes • Live Web Research • 20-Page Photo & PDF Pipeline
             D1 Persistent Conversations • Dark/Light Theme • Camera Scanner
   ========================================================================== */
(function () {
  'use strict';

  const MAX_PAGES = 20;

  const CHAT_STATE = {
    model: 'rog-flash-1.1',
    appMode: 'chat',
    memories: [],
    thinkingMode: 'auto',
    webSearch: true,
    theme: 'dark',
    fullscreen: false,
    sidebarCollapsed: false,
    busy: false,
    abortCtrl: null,
    authenticated: false,
    user: null,
    conversations: [],
    activeConversationId: null,
    activeFolder: '',
    searchQuery: '',
    messages: [], // [{ id, role, content, modelName, engineModel, fallbackUsed, thinkingMode, sources, researchSteps, attachments, secs }]
    pendingPages: [], // [{ id, filename, dataUrl, extractedPdfText, mimeType, status }]
    cameraStream: null,
    health: null
  };

  const MODEL_META = {
    'rog-flash-1.1': { name: 'ROG Flash 1.1', short: '⚡ Flash 1.1', badge: 'Fast' },
    'rog-hydrogen': { name: 'ROG Hydrogen', short: '🧪 Hydrogen', badge: 'Balanced Research' },
    'rog-argon': { name: 'ROG Argon', short: '🔬 Argon', badge: 'Deep Research' }
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(raw) {
    try {
      const u = new URL(raw);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
    } catch {}
    return '';
  }

  async function apiFetch(url, opts = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      ...opts
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status})`);
    return data;
  }

  // Rich XSS-safe Markdown Renderer: headings, lists, tables, math blocks, blockquotes, citations, copyable code
  function renderMarkdown(mdText) {
    const codeBlocks = [];
    let text = String(mdText || '').replace(/\r\n/g, '\n');

    // Fenced code blocks
    text = text.replace(/```([a-zA-Z0-9_+#.-]*)\n([\s\S]*?)```/g, (_, lang, code) => {
      const idx = codeBlocks.length;
      const safeLang = esc(lang || 'code');
      const safeCode = esc(code.replace(/\n$/, ''));
      codeBlocks.push(
        `<div class="chat-code-block"><div class="chat-code-head"><span>${safeLang}</span><button type="button" class="chat-copy-code-btn">Copy code</button></div><pre><code>${safeCode}</code></pre></div>`
      );
      return `@@CODEBLOCK_${idx}@@`;
    });

    // Display math blocks $$...$$
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<div class="chat-math-block">${esc(expr.trim())}</div>`);
      return `@@CODEBLOCK_${idx}@@`;
    });

    function formatInline(raw) {
      let s = esc(raw);
      s = s.replace(/`([^`]+)`/g, '<code class="chat-inline-code">$1</code>');
      s = s.replace(/\$([^$\n]+)\$/g, '<span class="chat-inline-math">$1</span>');
      s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
        const clean = safeUrl(url.replace(/&amp;/g, '&'));
        if (!clean) return label;
        return `<a href="${esc(clean)}" target="_blank" rel="noopener noreferrer" class="chat-link">${label}</a>`;
      });
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      return s;
    }

    const lines = text.split('\n');
    const out = [];
    let inUl = false;
    let inOl = false;

    function closeLists() {
      if (inUl) { out.push('</ul>'); inUl = false; }
      if (inOl) { out.push('</ol>'); inOl = false; }
    }

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();

      if (/^@@CODEBLOCK_\d+@@$/.test(trimmed)) {
        closeLists();
        out.push(codeBlocks[Number(trimmed.match(/\d+/)[0])]);
        continue;
      }
      if (!trimmed) {
        closeLists();
        continue;
      }

      // Markdown tables
      if (trimmed.startsWith('|') && trimmed.endsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
        closeLists();
        const headerCells = trimmed.slice(1, -1).split('|').map((c) => `<th>${formatInline(c.trim())}</th>`).join('');
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
          const cells = lines[i].trim().slice(1, -1).split('|').map((c) => `<td>${formatInline(c.trim())}</td>`).join('');
          rows.push(`<tr>${cells}</tr>`);
          i++;
        }
        i--;
        out.push(`<div class="chat-table-wrap"><table class="chat-table"><thead><tr>${headerCells}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`);
        continue;
      }

      const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        closeLists();
        const lvl = Math.min(4, hMatch[1].length + 1);
        out.push(`<h${lvl} class="chat-h">${formatInline(hMatch[2])}</h${lvl}>`);
        continue;
      }
      const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
      if (ulMatch) {
        if (inOl) { out.push('</ol>'); inOl = false; }
        if (!inUl) { out.push('<ul class="chat-list">'); inUl = true; }
        out.push(`<li>${formatInline(ulMatch[1])}</li>`);
        continue;
      }
      const olMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
      if (olMatch) {
        if (inUl) { out.push('</ul>'); inUl = false; }
        if (!inOl) { out.push('<ol class="chat-list">'); inOl = true; }
        out.push(`<li>${formatInline(olMatch[1])}</li>`);
        continue;
      }
      if (trimmed.startsWith('> ')) {
        closeLists();
        out.push(`<blockquote class="chat-quote">${formatInline(trimmed.slice(2))}</blockquote>`);
        continue;
      }
      closeLists();
      out.push(`<p class="chat-p">${formatInline(trimmed)}</p>`);
    }
    closeLists();
    return out.join('');
  }

  function compressImageToDataUrl(fileOrBlob, maxDim = 1200, quality = 0.85) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(fileOrBlob);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('Invalid or unsupported image file.'));
      };
      img.src = objUrl;
    });
  }

  async function processPdfIntoPages(file) {
    const remaining = MAX_PAGES - CHAT_STATE.pendingPages.length;
    if (remaining <= 0) {
      setAttachmentProgress(`Maximum ${MAX_PAGES} pages already attached.`, true);
      return;
    }
    if (!window.pdfjsLib) {
      setAttachmentProgress('PDF engine is still loading. Please try again in a moment.', true);
      return;
    }
    setAttachmentProgress(`Reading PDF "${file.name}"...`);
    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
    const totalToRead = Math.min(pdf.numPages, remaining);
    if (pdf.numPages > remaining) {
      setAttachmentProgress(`Loading first ${totalToRead} pages of "${file.name}"...`);
    }

    for (let p = 1; p <= totalToRead; p++) {
      setAttachmentProgress(`Rendering PDF page ${p} of ${totalToRead}...`);
      const page = await pdf.getPage(p);
      let extractedPdfText = '';
      try {
        const tc = await page.getTextContent();
        extractedPdfText = (tc.items || []).map((it) => it.str || '').join(' ').replace(/\s+/g, ' ').trim();
      } catch {}

      const vp = page.getViewport({ scale: 1.35 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(1200, Math.round(vp.width));
      const scaleFix = canvas.width / vp.width;
      canvas.height = Math.round(vp.height * scaleFix);
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: page.getViewport({ scale: 1.35 * scaleFix }) }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);

      CHAT_STATE.pendingPages.push({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
        filename: `${file.name} (p.${p})`,
        dataUrl,
        extractedPdfText,
        mimeType: 'image/jpeg',
        status: 'pending'
      });
    }
    setAttachmentProgress(`Ready: ${CHAT_STATE.pendingPages.length} item(s) attached.`);
    renderPendingPagesTray();
  }

  function setAttachmentProgress(msg, isError = false) {
    const el = document.getElementById('chatAttachProgress');
    if (!el) return;
    if (!msg) { el.style.display = 'none'; el.textContent = ''; return; }
    el.style.display = 'block';
    el.style.color = isError ? '#f8b4b4' : 'var(--chat-accent)';
    el.textContent = msg;
  }

  function renderPendingPagesTray() {
    const tray = document.getElementById('chatPagesTray');
    const clearBtn = document.getElementById('chatClearPagesBtn');
    const countEl = document.getElementById('chatPagesCount');
    if (!tray) return;

    if (!CHAT_STATE.pendingPages.length) {
      tray.style.display = 'none';
      tray.innerHTML = '';
      if (clearBtn) clearBtn.style.display = 'none';
      if (countEl) countEl.textContent = '';
      setAttachmentProgress('');
      return;
    }

    tray.style.display = 'flex';
    if (clearBtn) clearBtn.style.display = 'inline-flex';
    if (countEl) countEl.textContent = `${CHAT_STATE.pendingPages.length} attached`;

    tray.innerHTML = CHAT_STATE.pendingPages.map((pg, idx) => `
      <div class="chat-page-card" data-idx="${idx}">
        <span class="chat-page-num">P.${idx + 1}</span>
        <img src="${esc(pg.dataUrl)}" alt="Page ${idx + 1}" />
        <div class="chat-page-controls">
          <button type="button" class="chat-pg-move-left" title="Move left" ${idx === 0 ? 'disabled' : ''}>←</button>
          <button type="button" class="chat-pg-remove" title="Remove page">×</button>
          <button type="button" class="chat-pg-move-right" title="Move right" ${idx === CHAT_STATE.pendingPages.length - 1 ? 'disabled' : ''}>→</button>
        </div>
      </div>
    `).join('');

    tray.querySelectorAll('.chat-pg-move-left').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.closest('.chat-page-card').dataset.idx);
        if (idx > 0) {
          const tmp = CHAT_STATE.pendingPages[idx - 1];
          CHAT_STATE.pendingPages[idx - 1] = CHAT_STATE.pendingPages[idx];
          CHAT_STATE.pendingPages[idx] = tmp;
          renderPendingPagesTray();
        }
      });
    });
    tray.querySelectorAll('.chat-pg-move-right').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.closest('.chat-page-card').dataset.idx);
        if (idx < CHAT_STATE.pendingPages.length - 1) {
          const tmp = CHAT_STATE.pendingPages[idx + 1];
          CHAT_STATE.pendingPages[idx + 1] = CHAT_STATE.pendingPages[idx];
          CHAT_STATE.pendingPages[idx] = tmp;
          renderPendingPagesTray();
        }
      });
    });
    tray.querySelectorAll('.chat-pg-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.closest('.chat-page-card').dataset.idx);
        CHAT_STATE.pendingPages.splice(idx, 1);
        renderPendingPagesTray();
      });
    });
  }

  function applyTheme(theme) {
    CHAT_STATE.theme = theme === 'light' ? 'light' : 'dark';
    const shell = document.getElementById('chatWorkspaceShell');
    if (shell) shell.classList.toggle('chat-theme-light', CHAT_STATE.theme === 'light');
    const btn = document.getElementById('chatThemeToggle');
    if (btn) btn.textContent = CHAT_STATE.theme === 'light' ? '🌙 Dark' : '☀️ Light';
  }

  function scrollChatBottom(smooth = true) {
    const list = document.getElementById('chatMessages');
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
  }

  function renderMessages() {
    const list = document.getElementById('chatMessages');
    const empty = document.getElementById('chatEmptyState');
    if (!list) return;
    Array.from(list.children).forEach((ch) => { if (ch !== empty) ch.remove(); });

    if (!CHAT_STATE.messages.length) {
      if (empty) empty.style.display = '';
      return;
    }
    if (empty) empty.style.display = 'none';

    CHAT_STATE.messages.forEach((m, idx) => {
      const row = document.createElement('div');
      row.className = 'chat-msg chat-msg-enter ' + (m.role === 'user' ? 'chat-msg-user' : 'chat-msg-ai');

      if (m.role === 'user') {
        const attBadges = Array.isArray(m.attachments) && m.attachments.length
          ? `<div class="chat-att-pills">${m.attachments.map((a) => `<span class="chat-att-pill">📄 P.${esc(a.pageNumber)} ${esc(a.filename)}</span>`).join('')}</div>`
          : '';
        row.innerHTML = `
          <div class="chat-bubble-user">
            ${attBadges}
            <div>${esc(m.content).replace(/\n/g, '<br/>')}</div>
            <div class="chat-msg-actions">
              <button type="button" class="chat-act-btn chat-edit-btn" data-idx="${idx}">Edit</button>
              <button type="button" class="chat-act-btn chat-copy-msg-btn" data-idx="${idx}">Copy</button>
            </div>
          </div>
        `;
      } else {
        const sources = Array.isArray(m.sources) ? m.sources : [];
        const steps = Array.isArray(m.researchSteps) ? m.researchSteps : [];
        const liveCount = sources.filter((s) => s.readLive).length;
        let researchHtml = '';
        if (steps.length || sources.length) {
          const summary = sources.length
            ? `Researched ${sources.length} sources${liveCount ? ` (${liveCount} read live)` : ''}${m.secs ? ` • ${m.secs}` : ''}`
            : `Verified (${m.thinkingMode || 'auto'})${m.secs ? ` • ${m.secs}` : ''}`;
          const chips = sources.map((s) => {
            const clean = safeUrl(s.url);
            if (!clean) return '';
            const label = (s.siteName || s.title) + (s.publishedDate ? ` (${s.publishedDate})` : '');
            return `<a href="${esc(clean)}" target="_blank" rel="noopener noreferrer" class="chat-source-chip" title="${esc(s.title)}">${s.readLive ? '● ' : ''}${esc(label)} ↗</a>`;
          }).join('');
          researchHtml = `
            <details class="chat-research-box">
              <summary>${esc(summary)}</summary>
              ${steps.length ? `<ul class="chat-steps-list">${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
              ${chips ? `<div class="chat-sources-row">${chips}</div>` : ''}
            </details>
          `;
        }

        const engineBadge = m.engineModel
          ? `<span class="chat-engine-tag" title="Underlying Cloudflare Workers AI engine">${esc(m.engineModel.split('/').pop())}${m.fallbackUsed ? ' (Fallback)' : ''}</span>`
          : '';

        row.innerHTML = `
          <div class="chat-bubble-ai">
            <div class="chat-ai-header">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="chat-model-badge">${esc(m.modelName || 'ROG AI')}</span>
                ${m.thinkingMode ? `<span class="chat-mode-tag">${esc(m.thinkingMode)}</span>` : ''}
                ${engineBadge}
              </div>
              <span style="font-size:0.74rem;color:var(--chat-muted);">${esc(m.secs || '')}</span>
            </div>
            ${researchHtml}
            <div class="chat-markdown">${renderMarkdown(m.content)}</div>
            ${Array.isArray(m.generatedImages) && m.generatedImages.length ? m.generatedImages.map((img, gi) => `
              <div class="chat-gen-img-wrap">
                <img src="${esc(img.dataUrl)}" alt="${esc(img.prompt || 'Generated image')}" />
                <div class="chat-gen-img-bar">
                  <span>✨ Generated Image</span>
                  <a href="${esc(img.dataUrl)}" download="rogai-image-${gi + 1}.jpg" class="task-art-btn primary" style="text-decoration:none;">⬇ Download</a>
                </div>
              </div>
            `).join('') : ''}
            <div class="chat-msg-actions">
              <button type="button" class="chat-act-btn chat-copy-msg-btn" data-idx="${idx}">Copy</button>
              <button type="button" class="chat-act-btn chat-regen-btn" data-idx="${idx}">Regenerate</button>
              ${m.id && CHAT_STATE.activeConversationId ? `<button type="button" class="chat-act-btn chat-del-msg-btn" data-id="${esc(m.id)}">Delete</button>` : ''}
            </div>
          </div>
        `;
      }

      // Mount interactive Task Mode deliverables (Live HTML, HD .webm Video, SVG/PNG, Word .docx, ZIP)
      if (m.role !== 'user' && window.ROGTaskEngine && typeof window.ROGTaskEngine.renderTaskArtifactsInto === 'function') {
        const bubble = row.querySelector('.chat-bubble-ai');
        if (bubble) window.ROGTaskEngine.renderTaskArtifactsInto(bubble, m.content);
      }

      // Bind copy code buttons
      row.querySelectorAll('.chat-copy-code-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const code = btn.closest('.chat-code-block').querySelector('code').textContent || '';
          try { await navigator.clipboard.writeText(code); btn.textContent = 'Copied!'; setTimeout(() => { btn.textContent = 'Copy code'; }, 1400); } catch {}
        });
      });
      // Bind copy message button
      row.querySelectorAll('.chat-copy-msg-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const msg = CHAT_STATE.messages[Number(btn.dataset.idx)];
          try { await navigator.clipboard.writeText(msg ? msg.content : ''); btn.textContent = 'Copied!'; setTimeout(() => { btn.textContent = 'Copy'; }, 1400); } catch {}
        });
      });
      // Bind edit & resend
      row.querySelectorAll('.chat-edit-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idxNum = Number(btn.dataset.idx);
          const msg = CHAT_STATE.messages[idxNum];
          if (!msg) return;
          const inp = document.getElementById('chatInput');
          if (inp) { inp.value = msg.content; inp.focus(); }
          CHAT_STATE.messages = CHAT_STATE.messages.slice(0, idxNum);
          renderMessages();
        });
      });
      // Bind regenerate
      row.querySelectorAll('.chat-regen-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idxNum = Number(btn.dataset.idx);
          for (let j = idxNum - 1; j >= 0; j--) {
            if (CHAT_STATE.messages[j].role === 'user') {
              const promptToRetry = CHAT_STATE.messages[j].content;
              CHAT_STATE.messages = CHAT_STATE.messages.slice(0, j);
              renderMessages();
              sendChatMessage(promptToRetry);
              break;
            }
          }
        });
      });
      // Bind delete message
      row.querySelectorAll('.chat-del-msg-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const msgId = btn.dataset.id;
          if (!msgId || !CHAT_STATE.activeConversationId) return;
          try {
            await apiFetch(`/api/conversations/${encodeURIComponent(CHAT_STATE.activeConversationId)}?messageId=${encodeURIComponent(msgId)}`, { method: 'DELETE' });
            CHAT_STATE.messages = CHAT_STATE.messages.filter((x) => x.id !== msgId);
            renderMessages();
          } catch {}
        });
      });

      list.appendChild(row);
    });
    scrollChatBottom(false);
  }


  const LOCAL_CONVS_KEY = 'rogai_local_convs_v1';

  function loadLocalConversations() {
    try {
      const arr = JSON.parse(localStorage.getItem(LOCAL_CONVS_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveLocalConversations(list) {
    try { localStorage.setItem(LOCAL_CONVS_KEY, JSON.stringify((list || []).slice(0, 60))); } catch {}
  }

  function upsertCurrentLocalConversation(titleHint) {
    const list = loadLocalConversations();
    const now = new Date().toISOString();
    let id = CHAT_STATE.activeConversationId;
    if (!id) {
      id = 'local_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      CHAT_STATE.activeConversationId = id;
    }
    const existingIdx = list.findIndex((c) => c.id === id);
    const title = (existingIdx >= 0 && list[existingIdx].title)
      ? list[existingIdx].title
      : String(titleHint || 'New Chat').trim().slice(0, 60) || 'New Chat';
    const record = {
      id,
      title,
      model_id: CHAT_STATE.model,
      folder_name: existingIdx >= 0 ? (list[existingIdx].folder_name || '') : '',
      is_pinned: existingIdx >= 0 ? (list[existingIdx].is_pinned || 0) : 0,
      updated_at: now,
      messages: CHAT_STATE.messages.slice(-50)
    };
    if (existingIdx >= 0) list.splice(existingIdx, 1);
    list.unshift(record);
    saveLocalConversations(list);
    const memIdx = CHAT_STATE.conversations.findIndex((c) => c.id === id);
    if (memIdx >= 0) CHAT_STATE.conversations.splice(memIdx, 1);
    CHAT_STATE.conversations.unshift(record);
    renderConversationsSidebar();
  }

  function renderConversationsSidebar() {
    const listEl = document.getElementById('chatConvList');
    if (!listEl) return;

    const filtered = CHAT_STATE.conversations.filter((c) => {
      if (CHAT_STATE.activeFolder && (c.folder_name || '') !== CHAT_STATE.activeFolder) return false;
      if (CHAT_STATE.searchQuery && !(c.title || '').toLowerCase().includes(CHAT_STATE.searchQuery)) return false;
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div style="padding:12px 10px;font-size:0.78rem;color:var(--chat-muted);">No matching conversations yet.</div>';
      return;
    }

    listEl.innerHTML = filtered.map((c) => `
      <div class="chat-conv-item ${c.id === CHAT_STATE.activeConversationId ? 'active' : ''}" data-conv-id="${esc(c.id)}">
        <div class="chat-conv-main">
          <div class="chat-conv-title">${c.is_pinned ? '📌 ' : ''}${esc(c.title || 'New Chat')}</div>
          <div class="chat-conv-sub">${esc(c.folder_name || c.model_id || 'rog-flash-1.1')}</div>
        </div>
        <div class="chat-conv-btns">
          <button type="button" class="chat-conv-act pin-btn" title="${c.is_pinned ? 'Unpin' : 'Pin'}">📌</button>
          <button type="button" class="chat-conv-act rename-btn" title="Rename">✎</button>
          <button type="button" class="chat-conv-act del-btn" title="Delete">✕</button>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('.chat-conv-item').forEach((el) => {
      const id = el.dataset.convId;
      el.addEventListener('click', (e) => {
        if (e.target.closest('.chat-conv-act')) return;
        loadConversation(id);
      });
      el.querySelector('.pin-btn').addEventListener('click', async () => {
        const conv = CHAT_STATE.conversations.find((x) => x.id === id);
        if (!conv) return;
        await apiFetch(`/api/conversations/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ isPinned: !conv.is_pinned })
        });
        await refreshConversations();
      });
      el.querySelector('.rename-btn').addEventListener('click', async () => {
        const conv = CHAT_STATE.conversations.find((x) => x.id === id);
        const nextTitle = window.prompt('Rename conversation:', conv ? conv.title : '');
        if (!nextTitle || !nextTitle.trim()) return;
        const nextFolder = window.prompt('Folder (optional: Work, Study, Code, Research):', conv ? conv.folder_name : '');
        await apiFetch(`/api/conversations/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ title: nextTitle.trim(), folderName: nextFolder != null ? nextFolder.trim() : undefined })
        });
        await refreshConversations();
      });
      el.querySelector('.del-btn').addEventListener('click', async () => {
        if (CHAT_STATE.authenticated && !String(id).startsWith('local_')) { try { await apiFetch(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch {} }
        saveLocalConversations(loadLocalConversations().filter((c) => c.id !== id));
        if (CHAT_STATE.activeConversationId === id) {
          CHAT_STATE.activeConversationId = null;
          CHAT_STATE.messages = [];
          renderMessages();
        }
        await refreshConversations();
      });
    });
  }

  async function refreshConversations() {
    if (!CHAT_STATE.authenticated) {
      CHAT_STATE.conversations = [];
      renderConversationsSidebar();
      return;
    }
    try {
      const data = await apiFetch('/api/conversations');
      CHAT_STATE.conversations = data.conversations || [];
    } catch {
      CHAT_STATE.conversations = [];
    }
    renderConversationsSidebar();
  }

  async function loadConversation(convId) {
    const localMatch = loadLocalConversations().find((c) => c.id === convId);
    if (localMatch && (!CHAT_STATE.authenticated || String(convId).startsWith('local_'))) {
      CHAT_STATE.activeConversationId = localMatch.id;
      CHAT_STATE.messages = Array.isArray(localMatch.messages) ? localMatch.messages : [];
      if (localMatch.model_id) setActiveModel(localMatch.model_id);
      renderConversationsSidebar();
      renderMessages();
      return;
    }
    try {
      const data = await apiFetch(`/api/conversations/${encodeURIComponent(convId)}`);
      CHAT_STATE.activeConversationId = convId;
      if (data.conversation && data.conversation.model_id) setActiveModel(data.conversation.model_id);
      if (data.conversation && data.conversation.thinking_mode) setThinkingMode(data.conversation.thinking_mode);
      CHAT_STATE.messages = (data.messages || []).map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        modelName: (MODEL_META[m.modelId] && MODEL_META[m.modelId].name) || m.modelId || 'ROG AI',
        engineModel: m.engineModel,
        fallbackUsed: m.fallbackUsed,
        thinkingMode: m.thinkingMode,
        sources: m.sources || [],
        researchSteps: m.researchSteps || [],
        attachments: m.attachments || []
      }));
      renderConversationsSidebar();
      renderMessages();
    } catch {}
  }

  function exportCurrentConversation() {
    if (!CHAT_STATE.messages.length) return;
    const md = CHAT_STATE.messages.map((m) => (
      `## ${m.role === 'user' ? 'User' : (m.modelName || 'Rogaistudio AI')}\n\n${m.content}\n`
    )).join('\n---\n\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rogaistudio-conversation.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function setActiveModel(modelId) {
    CHAT_STATE.model = MODEL_META[modelId] ? modelId : 'rog-flash-1.1';
    const sel = document.getElementById('chatModelSelect');
    if (sel) sel.value = CHAT_STATE.model;
  }

  function setThinkingMode(modeId) {
    CHAT_STATE.thinkingMode = ['auto', 'quick', 'think', 'deep', 'research'].includes(modeId) ? modeId : 'auto';
    const sel = document.getElementById('chatThinkingSelect');
    if (sel) sel.value = CHAT_STATE.thinkingMode;
  }

  async function sendChatMessage(overrideText) {
    if (CHAT_STATE.busy) return;
    const input = document.getElementById('chatInput');
    const text = typeof overrideText === 'string' ? overrideText.trim() : input.value.trim();
    const pagesToSend = CHAT_STATE.pendingPages.slice(0, MAX_PAGES);
    if (!text && !pagesToSend.length) return;

    CHAT_STATE.busy = true;
    CHAT_STATE.abortCtrl = new AbortController();
    const sendBtn = document.getElementById('chatSendBtn');
    const stopBtn = document.getElementById('chatStopBtn');
    if (sendBtn) sendBtn.style.display = 'none';
    if (stopBtn) stopBtn.style.display = 'inline-flex';

    if (typeof overrideText !== 'string' && input) {
      input.value = '';
      input.style.height = 'auto';
    }

    const userDisplayMsg = {
      role: 'user',
      content: text || `Analyze ${pagesToSend.length} uploaded page(s) in order.`,
      attachments: pagesToSend.map((p, i) => ({ pageNumber: i + 1, filename: p.filename }))
    };
    CHAT_STATE.messages.push(userDisplayMsg);
    renderMessages();

    // Append live progress bubble
    const list = document.getElementById('chatMessages');
    const loadRow = document.createElement('div');
    loadRow.className = 'chat-msg chat-msg-ai';
    const meta = MODEL_META[CHAT_STATE.model] || MODEL_META['rog-flash-1.1'];
    loadRow.innerHTML = `
      <div class="chat-bubble-ai">
        <div class="chat-ai-header"><span class="chat-model-badge">${esc(meta.name)}</span><span class="chat-mode-tag">${esc(CHAT_STATE.thinkingMode)}</span></div>
        <div class="chat-thinking-row"><span class="chat-gemini-spark"></span><span id="chatLiveProgressText" class="chat-shimmer-text">Thinking &amp; preparing response...</span></div>
      </div>
    `;
    list.appendChild(loadRow);
    scrollChatBottom();

    const setLiveStatus = (s) => {
      const el = document.getElementById('chatLiveProgressText');
      if (el) el.textContent = s;
    };

    try {
      // Step 1: Process each attached page (up to 20 pages) via /api/attachments in order
      let attachmentBatchId = '';
      const analyzedInlinePages = [];
      if (pagesToSend.length) {
        attachmentBatchId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
        for (let i = 0; i < pagesToSend.length; i++) {
          const pg = pagesToSend[i];
          setLiveStatus(`Scanning & analyzing Page ${i + 1} of ${pagesToSend.length} (${pg.filename})...`);
          const res = await apiFetch('/api/attachments', {
            method: 'POST',
            signal: CHAT_STATE.abortCtrl.signal,
            body: JSON.stringify({
              batchId: attachmentBatchId,
              conversationId: CHAT_STATE.activeConversationId || '',
              pageNumber: i + 1,
              totalPages: pagesToSend.length,
              filename: pg.filename,
              imageBase64: pg.dataUrl,
              extractedPdfText: pg.extractedPdfText || '',
              userHint: text.slice(0, 200)
            })
          });
          analyzedInlinePages.push({
            pageNumber: res.pageNumber,
            filename: res.filename,
            extractedText: res.extractedText,
            status: res.status
          });
        }
        CHAT_STATE.pendingPages = [];
        renderPendingPagesTray();
      }

      // Step 2: Send to /api/chat with model, thinkingMode, webSearch, and analyzed pages
      setLiveStatus(
        CHAT_STATE.thinkingMode === 'research' || CHAT_STATE.model === 'rog-argon'
          ? `${meta.name} is researching independent websites & cross-verifying evidence...`
          : `${meta.name} is thinking (${CHAT_STATE.thinkingMode})...`
      );

      const historyPayload = CHAT_STATE.messages
        .slice(0, -1)
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content }));

      const data = await apiFetch('/api/chat', {
        method: 'POST',
        signal: CHAT_STATE.abortCtrl.signal,
        body: JSON.stringify({
          model: CHAT_STATE.model,
          appMode: CHAT_STATE.appMode,
          thinkingMode: CHAT_STATE.thinkingMode,
          webSearch: CHAT_STATE.webSearch,
          conversationId: CHAT_STATE.activeConversationId || undefined,
          attachmentBatchId: attachmentBatchId || undefined,
          pages: analyzedInlinePages.length ? analyzedInlinePages : undefined,
          clientMemories: CHAT_STATE.memories.map((m) => m.fact).slice(0, 25),
          message: text,
          history: historyPayload
        })
      });

      if (data.conversationId) CHAT_STATE.activeConversationId = data.conversationId;
      userDisplayMsg.id = data.userMessageId;

      const finalMsg = {
        id: data.assistantMessageId,
        role: 'assistant',
        content: data.answer || 'No response.',
        modelName: data.modelName || meta.name,
        engineModel: data.engineModel,
        fallbackUsed: Boolean(data.fallbackUsed),
        thinkingMode: data.thinkingModeUsed || CHAT_STATE.thinkingMode,
        sources: data.sources || [],
        researchSteps: data.researchSteps || [],
        generatedImages: Array.isArray(data.generatedImages) ? data.generatedImages : [],
        secs: data.elapsedMs ? `${(data.elapsedMs / 1000).toFixed(1)}s` : ''
      };
      if (Array.isArray(data.savedMemories) && data.savedMemories.length) {
        data.savedMemories.forEach((f) => saveClientMemoryFact(f));
      }

      // Smooth ChatGPT/Gemini-style progressive reveal animation
      const fullText = finalMsg.content;
      const streamContainer = loadRow.querySelector('.chat-bubble-ai');
      if (streamContainer && fullText.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        streamContainer.innerHTML = `<div class="chat-ai-header"><span class="chat-model-badge">${esc(finalMsg.modelName)}</span><span class="chat-mode-tag">${esc(finalMsg.thinkingMode)}</span></div><div class="chat-markdown" id="chatStreamTarget"></div>`;
        const targetEl = document.getElementById('chatStreamTarget');
        const stepSize = Math.max(6, Math.ceil(fullText.length / 45));
        let cursor = 0;
        await new Promise((resolve) => {
          function step() {
            if (!CHAT_STATE.abortCtrl || CHAT_STATE.abortCtrl.signal.aborted) {
              resolve();
              return;
            }
            cursor = Math.min(fullText.length, cursor + stepSize);
            if (targetEl) {
              targetEl.innerHTML = renderMarkdown(fullText.slice(0, cursor)) + (cursor < fullText.length ? '<span class="chat-stream-cursor"></span>' : '');
            }
            scrollChatBottom(false);
            if (cursor < fullText.length) requestAnimationFrame(step);
            else resolve();
          }
          requestAnimationFrame(step);
        });
      }

      CHAT_STATE.messages.push(finalMsg);
      loadRow.remove();
      renderMessages();
      upsertCurrentLocalConversation(text || 'New Chat');
      if (CHAT_STATE.authenticated) refreshConversations();
    } catch (err) {
      if (err && err.name === 'AbortError') {
        loadRow.innerHTML = '<div class="chat-bubble-ai"><div style="color:var(--chat-muted);font-size:0.86rem;">Generation stopped by user.</div></div>';
      } else {
        loadRow.innerHTML = `<div class="chat-bubble-ai" style="border-color:rgba(248,113,113,0.45);"><div style="color:#f8b4b4;font-size:0.88rem;line-height:1.55;">${esc((err && err.message) || 'Could not reach Rogaistudio AI.')}</div></div>`;
      }
    } finally {
      CHAT_STATE.busy = false;
      CHAT_STATE.abortCtrl = null;
      if (sendBtn) sendBtn.style.display = 'inline-flex';
      if (stopBtn) stopBtn.style.display = 'none';
    }
  }

  function stopCamera() {
    if (CHAT_STATE.cameraStream) {
      CHAT_STATE.cameraStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      CHAT_STATE.cameraStream = null;
    }
    const modal = document.getElementById('cameraModal');
    if (modal) modal.classList.remove('open');
  }

  async function openCameraScanner() {
    const modal = document.getElementById('cameraModal');
    const video = document.getElementById('cameraVideo');
    const status = document.getElementById('cameraStatusMsg');
    if (!modal || !video) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const fb = document.getElementById('chatCameraFallbackInput');
      if (fb) fb.click();
      return;
    }
    modal.classList.add('open');
    if (status) status.textContent = 'Starting camera... Point at your book page or question.';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      CHAT_STATE.cameraStream = stream;
      video.srcObject = stream;
      await video.play();
      if (status) status.textContent = 'Hold steady over the page, then click Capture Photo.';
    } catch {
      stopCamera();
      const fb = document.getElementById('chatCameraFallbackInput');
      if (fb) fb.click();
    }
  }

  function captureCameraFrame() {
    const video = document.getElementById('cameraVideo');
    if (!video || !video.videoWidth) return;
    if (CHAT_STATE.pendingPages.length >= MAX_PAGES) {
      setAttachmentProgress(`Maximum ${MAX_PAGES} pages reached.`, true);
      stopCamera();
      return;
    }
    const maxDim = 1200;
    let w = video.videoWidth;
    let h = video.videoHeight;
    if (w > maxDim || h > maxDim) {
      if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
      else { w = Math.round((w * maxDim) / h); h = maxDim; }
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(video, 0, 0, w, h);
    CHAT_STATE.pendingPages.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      filename: `camera-page-${CHAT_STATE.pendingPages.length + 1}.jpg`,
      dataUrl: c.toDataURL('image/jpeg', 0.88),
      extractedPdfText: '',
      mimeType: 'image/jpeg',
      status: 'pending'
    });
    renderPendingPagesTray();
    stopCamera();
  }

  async function syncAccountAndHealth() {
    try {
      const [sess, health] = await Promise.all([
        apiFetch('/api/auth/session').catch(() => ({ authenticated: false })),
        apiFetch('/api/health').catch(() => null)
      ]);
      CHAT_STATE.health = health;
      CHAT_STATE.authenticated = Boolean(sess.authenticated);
      CHAT_STATE.user = sess.user || null;

      if (sess.preferences) {
        if (sess.preferences.theme) applyTheme(sess.preferences.theme);
        if (sess.preferences.defaultModel) setActiveModel(sess.preferences.defaultModel);
        if (sess.preferences.defaultThinkingMode) setThinkingMode(sess.preferences.defaultThinkingMode);
      }

      const profEl = document.getElementById('chatSidebarProfile');
      if (profEl) {
        if (CHAT_STATE.authenticated && CHAT_STATE.user) {
          profEl.innerHTML = `
            <div style="display:flex;align-items:center;gap:9px;min-width:0;">
              ${CHAT_STATE.user.profileImage ? `<img src="${esc(CHAT_STATE.user.profileImage)}" alt="Avatar" style="width:30px;height:30px;border-radius:50%;object-fit:cover;"/>` : '<div style="width:30px;height:30px;border-radius:50%;background:rgba(127,179,168,0.3);display:flex;align-items:center;justify-content:center;font-weight:700;">R</div>'}
              <div style="min-width:0;">
                <div style="font-size:0.8rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(CHAT_STATE.user.displayName)}</div>
                <div style="font-size:0.68rem;color:var(--chat-muted);">Synced Account</div>
              </div>
            </div>
            <button type="button" id="chatOpenSettingsBtn" class="chat-toggle-chip" style="padding:5px 9px;font-size:0.72rem;">⚙️</button>
          `;
          const setBtn = document.getElementById('chatOpenSettingsBtn');
          if (setBtn) {
            setBtn.addEventListener('click', () => {
              const nameInp = document.getElementById('prefDisplayName');
              if (nameInp && CHAT_STATE.user) nameInp.value = CHAT_STATE.user.displayName || '';
              const themeSel = document.getElementById('prefTheme');
              if (themeSel) themeSel.value = CHAT_STATE.theme;
              const modSel = document.getElementById('prefDefaultModel');
              if (modSel) modSel.value = CHAT_STATE.model;
              const tmSel = document.getElementById('prefDefaultThinking');
              if (tmSel) tmSel.value = CHAT_STATE.thinkingMode;
              const modal = document.getElementById('chatSettingsModal');
              if (modal) modal.classList.add('open');
            });
          }
        } else {
          profEl.innerHTML = '<button type="button" class="chat-toggle-chip open-auth-trigger" style="width:100%;">Sign in with Google to Sync</button>';
          profEl.querySelector('.open-auth-trigger').addEventListener('click', () => {
            const am = document.getElementById('authModal');
            if (am) am.classList.add('open');
          });
        }
      }

      const healthBadge = document.getElementById('chatHealthStatus');
      if (healthBadge && health && health.bindings) {
        healthBadge.textContent = health.bindings.aiConfigured ? '● Edge AI Online' : '○ Connect AI Binding';
        healthBadge.style.color = health.bindings.aiConfigured ? '#4ade80' : '#fbbf24';
      }

      await refreshConversations();
    } catch {}
  }


  /* ==========================================================================
     Voice Dictation (Mic Button) & Live Voice Call Mode (Gemini Live / ChatGPT Voice)
     ========================================================================== */
  const VOICE_STATE = {
    dictating: false,
    dictRec: null,
    dictMediaRec: null,
    dictAudioChunks: [],
    dictBaseText: '',
    dictFinalText: '',
    liveOpen: false,
    liveMuted: false,
    autoBargeIn: false,
    livePhase: 'idle', // listening | thinking | speaking | muted
    liveLang: 'auto',
    liveRec: null,
    liveAbort: null,
    liveStream: null,
    liveAudioCtx: null,
    liveAnalyser: null,
    liveRaf: 0,
    liveMediaRec: null,
    liveAudioChunks: []
  };

  function getSpeechRecognitionCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function resolveRecognitionLang(pref) {
    if (!pref || pref === 'auto') {
      const navLang = (navigator.language || 'en-IN').trim();
      return navLang || 'en-IN';
    }
    if (pref === 'hinglish') return 'en-IN';
    return pref;
  }

  function cleanTextForSpeech(raw) {
    return String(raw || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[*_#`>~|]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function pickBestBrowserVoice(langTag) {
    if (!window.speechSynthesis || !window.speechSynthesis.getVoices) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const target = String(langTag || 'en-US').toLowerCase();
    const base = target.split('-')[0];
    return (
      voices.find((v) => v.lang && v.lang.toLowerCase() === target && /google|natural|neural|samantha|aria|lekha/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase() === target) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(base + '-') && /google|natural|neural/i.test(v.name)) ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(base)) ||
      voices.find((v) => v.default) ||
      voices[0]
    );
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ''));
      fr.onerror = () => reject(new Error('Failed to read recorded audio.'));
      fr.readAsDataURL(blob);
    });
  }

  async function transcribeBlobViaWhisper(blob, langHint) {
    const audioBase64 = await blobToBase64(blob);
    const data = await apiFetch('/api/transcribe', {
      method: 'POST',
      body: JSON.stringify({ audioBase64, mimeType: blob.type || 'audio/webm', language: langHint || 'auto' })
    });
    return String(data.text || '').trim();
  }

  // ---- 1. Composer Mic Dictation (Speak -> Transcribe -> Auto-Send) ----
  function setMicBtnState(active, labelText) {
    const btn = document.getElementById('chatMicBtn');
    const lbl = document.getElementById('chatMicLabel');
    if (btn) btn.classList.toggle('recording', Boolean(active));
    if (lbl) lbl.textContent = labelText || (active ? 'Listening…' : 'Mic');
  }

  function stopDictation(autoSendAfter = false) {
    VOICE_STATE.dictating = false;
    setMicBtnState(false, 'Mic');

    if (VOICE_STATE.dictRec) {
      try { VOICE_STATE.dictRec.onend = null; VOICE_STATE.dictRec.stop(); } catch {}
      VOICE_STATE.dictRec = null;
    }
    if (VOICE_STATE.dictMediaRec && VOICE_STATE.dictMediaRec.state !== 'inactive') {
      try { VOICE_STATE.dictMediaRec.stop(); } catch {}
    }

    if (autoSendAfter) {
      const input = document.getElementById('chatInput');
      if (input && input.value.trim() && !CHAT_STATE.busy) {
        sendChatMessage();
      }
    }
  }

  async function toggleDictation() {
    if (VOICE_STATE.dictating) {
      stopDictation(true);
      return;
    }
    if (VOICE_STATE.liveOpen) closeLiveVoiceCall();

    const input = document.getElementById('chatInput');
    const SR = getSpeechRecognitionCtor();

    if (SR) {
      VOICE_STATE.dictating = true;
      VOICE_STATE.dictBaseText = input ? input.value.trim() : '';
      VOICE_STATE.dictFinalText = '';
      setMicBtnState(true, 'Listening…');

      const rec = new SR();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = resolveRecognitionLang(VOICE_STATE.liveLang);
      VOICE_STATE.dictRec = rec;

      let silenceTimer = null;
      const resetSilenceAutoSend = () => {
        if (silenceTimer) clearTimeout(silenceTimer);
        silenceTimer = setTimeout(() => {
          if (VOICE_STATE.dictating && VOICE_STATE.dictFinalText.trim()) {
            stopDictation(true);
          }
        }, 2100);
      };

      rec.onresult = (event) => {
        let interim = '';
        let finals = '';
        for (let i = 0; i < event.results.length; i++) {
          const r = event.results[i];
          const txt = r[0] ? r[0].transcript : '';
          if (r.isFinal) finals += txt + ' ';
          else interim += txt;
        }
        VOICE_STATE.dictFinalText = finals.trim();
        const combined = [VOICE_STATE.dictBaseText, finals.trim(), interim.trim()].filter(Boolean).join(' ');
        if (input) {
          input.value = combined;
          input.style.height = 'auto';
          input.style.height = Math.min(180, input.scrollHeight) + 'px';
        }
        if (finals.trim()) resetSilenceAutoSend();
      };

      rec.onerror = (ev) => {
        if (silenceTimer) clearTimeout(silenceTimer);
        const msg = ev && ev.error === 'not-allowed'
          ? 'Microphone permission blocked. Please allow microphone access in your browser.'
          : (ev && ev.error === 'no-speech' ? '' : `Voice input error: ${(ev && ev.error) || 'unavailable'}`);
        if (msg) setAttachmentProgress(msg, true);
        stopDictation(false);
      };

      rec.onend = () => {
        if (silenceTimer) clearTimeout(silenceTimer);
        if (VOICE_STATE.dictating) {
          const hasText = Boolean(VOICE_STATE.dictFinalText.trim() || (input && input.value.trim()));
          stopDictation(hasText);
        }
      };

      try {
        rec.start();
      } catch (err) {
        stopDictation(false);
        setAttachmentProgress('Could not start microphone dictation.', true);
      }
      return;
    }

    // Fallback: MediaRecorder -> Cloudflare Workers AI Whisper (/api/transcribe)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setAttachmentProgress('Voice dictation is not supported in this browser.', true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      VOICE_STATE.dictating = true;
      VOICE_STATE.dictAudioChunks = [];
      setMicBtnState(true, 'Recording…');
      const mr = new MediaRecorder(stream);
      VOICE_STATE.dictMediaRec = mr;
      mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) VOICE_STATE.dictAudioChunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(VOICE_STATE.dictAudioChunks, { type: mr.mimeType || 'audio/webm' });
        VOICE_STATE.dictAudioChunks = [];
        if (blob.size < 200) return;
        setMicBtnState(false, 'Transcribing…');
        try {
          const text = await transcribeBlobViaWhisper(blob, VOICE_STATE.liveLang);
          if (text && input) {
            input.value = [input.value.trim(), text].filter(Boolean).join(' ');
            input.style.height = 'auto';
            input.style.height = Math.min(180, input.scrollHeight) + 'px';
            if (!CHAT_STATE.busy) sendChatMessage();
          }
        } catch (err) {
          setAttachmentProgress(err.message || 'Audio transcription failed.', true);
        } finally {
          setMicBtnState(false, 'Mic');
        }
      };
      mr.start();
    } catch {
      setMicBtnState(false, 'Mic');
      setAttachmentProgress('Microphone permission denied.', true);
    }
  }

  // ---- 2. Live Voice Call Mode (Hands-Free Phone Call Loop) ----
  function setLivePhase(phase, statusLabel) {
    VOICE_STATE.livePhase = phase;
    const ov = document.getElementById('liveVoiceOverlay');
    const lbl = document.getElementById('liveStateLabel');
    const dot = document.getElementById('liveStatusDot');
    if (ov) ov.setAttribute('data-state', phase);
    if (lbl && statusLabel) lbl.textContent = statusLabel;
    if (dot) {
      const colors = { listening: '#34d399', thinking: '#a78bfa', speaking: '#2dd4bf', muted: '#94a3b8' };
      const c = colors[phase] || '#34d399';
      dot.style.background = c;
      dot.style.boxShadow = `0 0 10px ${c}`;
    }
  }

  function stopLiveAudioVisualizer() {
    if (VOICE_STATE.liveRaf) { cancelAnimationFrame(VOICE_STATE.liveRaf); VOICE_STATE.liveRaf = 0; }
    if (VOICE_STATE.liveStream) {
      VOICE_STATE.liveStream.getTracks().forEach((t) => t.stop());
      VOICE_STATE.liveStream = null;
    }
    if (VOICE_STATE.liveAudioCtx) {
      try { VOICE_STATE.liveAudioCtx.close(); } catch {}
      VOICE_STATE.liveAudioCtx = null;
      VOICE_STATE.liveAnalyser = null;
    }
  }

  async function startLiveAudioVisualizer() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      VOICE_STATE.liveStream = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      VOICE_STATE.liveAudioCtx = ctx;
      VOICE_STATE.liveAnalyser = analyser;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const core = document.getElementById('liveOrbCore');
      const r1 = document.getElementById('liveOrbRing1');
      const r2 = document.getElementById('liveOrbRing2');

      const tick = () => {
        if (!VOICE_STATE.liveOpen) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length / 255;
        if (VOICE_STATE.livePhase === 'listening' && !VOICE_STATE.liveMuted) {
          const s = 1 + Math.min(0.28, avg * 0.9);
          if (core) core.style.transform = `scale(${s.toFixed(3)})`;
          if (r1) r1.style.transform = `scale(${(1 + avg * 1.1).toFixed(3)})`;
          if (r2) r2.style.transform = `scale(${(1 + avg * 1.45).toFixed(3)})`;
          VOICE_STATE.bargeFrames = 0;
        } else if (VOICE_STATE.livePhase === 'speaking' && !VOICE_STATE.liveMuted && VOICE_STATE.autoBargeIn) {
          const nowMs = performance.now();
          const gracePassed = (nowMs - (VOICE_STATE.speakStartedAt || 0)) > 650;
          let speechSum = 0;
          const startBin = 2, endBin = Math.min(data.length, 32);
          for (let bi = startBin; bi < endBin; bi++) speechSum += data[bi];
          const speechLvl = speechSum / Math.max(1, endBin - startBin) / 255;
          if (gracePassed && speechLvl > 0.24) {
            VOICE_STATE.bargeFrames = (VOICE_STATE.bargeFrames || 0) + 1;
            if (VOICE_STATE.bargeFrames >= 7) {
              VOICE_STATE.bargeFrames = 0;
              stopLiveSpeaking();
              startLiveListeningTurn();
            }
          } else {
            VOICE_STATE.bargeFrames = Math.max(0, (VOICE_STATE.bargeFrames || 0) - 1);
          }
          if (core) core.style.transform = '';
          if (r1) r1.style.transform = '';
          if (r2) r2.style.transform = '';
        } else {
          VOICE_STATE.bargeFrames = 0;
          if (core) core.style.transform = '';
          if (r1) r1.style.transform = '';
          if (r2) r2.style.transform = '';
        }
        VOICE_STATE.liveRaf = requestAnimationFrame(tick);
      };
      VOICE_STATE.liveRaf = requestAnimationFrame(tick);
    } catch {}
  }

  function stopLiveRecognition() {
    if (VOICE_STATE.liveRec) {
      try { VOICE_STATE.liveRec.onend = null; VOICE_STATE.liveRec.stop(); } catch {}
      VOICE_STATE.liveRec = null;
    }
  }

  function stopLiveSpeaking() {
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  }

  function startLiveListeningTurn() {
    if (!VOICE_STATE.liveOpen) return;
    if (VOICE_STATE.liveMuted) {
      setLivePhase('muted', 'Microphone muted — tap Unmute to talk');
      return;
    }
    stopLiveSpeaking();
    stopLiveRecognition();

    const SR = getSpeechRecognitionCtor();
    if (!SR) {
      setLivePhase('listening', 'Tap "Speak Now" to record a voice message');
      return;
    }

    setLivePhase('listening', 'Listening… speak naturally');
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = resolveRecognitionLang(VOICE_STATE.liveLang);
    VOICE_STATE.liveRec = rec;

    let finalSpoken = '';
    const youEl = document.getElementById('liveTranscriptYou');

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0] ? event.results[i][0].transcript : '';
        if (event.results[i].isFinal) finalSpoken += t + ' ';
        else interim += t;
      }
      const preview = (finalSpoken + interim).trim();
      if (youEl && preview) youEl.textContent = `You: ${preview}`;
    };

    rec.onerror = (ev) => {
      if (!VOICE_STATE.liveOpen || VOICE_STATE.liveMuted) return;
      if (ev && ev.error === 'not-allowed') {
        setLivePhase('muted', 'Microphone blocked — allow mic permission in browser');
        return;
      }
      if (VOICE_STATE.livePhase === 'listening') {
        setTimeout(() => {
          if (VOICE_STATE.liveOpen && !VOICE_STATE.liveMuted && VOICE_STATE.livePhase === 'listening') {
            startLiveListeningTurn();
          }
        }, 450);
      }
    };

    rec.onend = () => {
      if (!VOICE_STATE.liveOpen || VOICE_STATE.liveMuted) return;
      const text = finalSpoken.trim();
      if (text) {
        sendLiveVoiceTurn(text);
      } else if (VOICE_STATE.livePhase === 'listening') {
        setTimeout(() => {
          if (VOICE_STATE.liveOpen && !VOICE_STATE.liveMuted && VOICE_STATE.livePhase === 'listening') {
            startLiveListeningTurn();
          }
        }, 300);
      }
    };

    try {
      rec.start();
    } catch {
      setTimeout(() => {
        if (VOICE_STATE.liveOpen && !VOICE_STATE.liveMuted && VOICE_STATE.livePhase === 'listening') {
          startLiveListeningTurn();
        }
      }, 600);
    }
  }

  async function sendLiveVoiceTurn(spokenText) {
    if (!VOICE_STATE.liveOpen || !spokenText) return;
    stopLiveRecognition();
    setLivePhase('thinking', `${(MODEL_META[CHAT_STATE.model] || MODEL_META['rog-flash-1.1']).name} is thinking…`);

    const youEl = document.getElementById('liveTranscriptYou');
    const aiEl = document.getElementById('liveTranscriptAi');
    if (youEl) youEl.textContent = `You: ${spokenText}`;

    // Mirror user turn into main chat transcript
    CHAT_STATE.messages.push({ role: 'user', content: spokenText, attachments: [] });
    renderMessages();

    const ctrl = new AbortController();
    VOICE_STATE.liveAbort = ctrl;

    try {
      const history = CHAT_STATE.messages.slice(-10).map((m) => ({ role: m.role, content: m.content }));
      const data = await apiFetch('/api/chat', {
        method: 'POST',
        signal: ctrl.signal,
        body: JSON.stringify({
          model: CHAT_STATE.model,
          thinkingMode: 'quick',
          webSearch: CHAT_STATE.webSearch,
          conversationId: CHAT_STATE.activeConversationId,
          message: spokenText,
          history,
          voiceMode: true,
          preferredLanguage: VOICE_STATE.liveLang
        })
      });

      if (!VOICE_STATE.liveOpen) return;
      if (data.conversationId) CHAT_STATE.activeConversationId = data.conversationId;

      const replyText = String(data.answer || 'Sorry, I did not catch that.');
      CHAT_STATE.messages.push({
        role: 'assistant',
        content: replyText,
        modelName: data.modelName || (MODEL_META[CHAT_STATE.model] || {}).name || 'ROG Flash 1.1',
        engineModel: data.engineModel,
        fallbackUsed: data.fallbackUsed,
        thinkingMode: data.thinkingModeUsed || 'quick',
        sources: data.sources || [],
        researchSteps: data.researchSteps || []
      });
      renderMessages();

      if (aiEl) aiEl.textContent = `Assistant: ${replyText}`;
      speakLiveReply(replyText, data.spokenLanguage || VOICE_STATE.liveLang);
    } catch (err) {
      if (!VOICE_STATE.liveOpen || (err && err.name === 'AbortError')) return;
      if (aiEl) aiEl.textContent = `Assistant: ${(err && err.message) || 'Connection issue. Please try speaking again.'}`;
      setTimeout(() => {
        if (VOICE_STATE.liveOpen && !VOICE_STATE.liveMuted) startLiveListeningTurn();
      }, 1200);
    }
  }

  function speakLiveReply(rawText, langTag) {
    if (!VOICE_STATE.liveOpen) return;
    const spoken = cleanTextForSpeech(rawText);
    if (!spoken || !window.speechSynthesis) {
      setTimeout(() => { if (VOICE_STATE.liveOpen && !VOICE_STATE.liveMuted) startLiveListeningTurn(); }, 500);
      return;
    }

    stopLiveSpeaking();
    VOICE_STATE.speakStartedAt = performance.now();
    VOICE_STATE.bargeFrames = 0;
    setLivePhase('speaking', VOICE_STATE.autoBargeIn ? 'Speaking… talk or tap orb to interrupt' : 'Speaking… tap orb to interrupt');

    const utter = new SpeechSynthesisUtterance(spoken);
    const resolvedLang = langTag && langTag !== 'auto' ? langTag : 'en-US';
    utter.lang = resolvedLang;
    const voice = pickBestBrowserVoice(resolvedLang);
    if (voice) utter.voice = voice;
    utter.rate = 1.02;
    utter.pitch = 1.0;

    utter.onend = () => {
      if (VOICE_STATE.liveOpen && VOICE_STATE.livePhase === 'speaking') {
        setTimeout(() => {
          if (VOICE_STATE.liveOpen && VOICE_STATE.livePhase === 'speaking') {
            startLiveListeningTurn();
          }
        }, 400); // 400ms echo-tail cooldown so speaker audio never leaks into mic
      }
    };
    utter.onerror = () => {
      if (VOICE_STATE.liveOpen && VOICE_STATE.livePhase === 'speaking') {
        startLiveListeningTurn();
      }
    };

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      startLiveListeningTurn();
    }
  }

  function openLiveVoiceCall() {
    if (VOICE_STATE.dictating) stopDictation(false);
    VOICE_STATE.liveOpen = true;
    VOICE_STATE.liveMuted = false;

    const ov = document.getElementById('liveVoiceOverlay');
    const modelLbl = document.getElementById('liveModelLabel');
    const muteBtn = document.getElementById('liveMuteBtn');
    const youEl = document.getElementById('liveTranscriptYou');
    const aiEl = document.getElementById('liveTranscriptAi');

    if (modelLbl) modelLbl.textContent = `${(MODEL_META[CHAT_STATE.model] || MODEL_META['rog-flash-1.1']).name} • Live`;
    if (muteBtn) { muteBtn.classList.remove('active'); muteBtn.textContent = '🎙️ Mute'; }
    if (youEl) youEl.textContent = 'You: —';
    if (aiEl) aiEl.textContent = 'Assistant: Live voice connected. Go ahead and speak in any language!';
    if (ov) ov.classList.add('open');

    // Warm up browser voices list
    if (window.speechSynthesis && window.speechSynthesis.getVoices) {
      window.speechSynthesis.getVoices();
    }

    startLiveAudioVisualizer();
    startLiveListeningTurn();
  }

  function closeLiveVoiceCall() {
    VOICE_STATE.liveOpen = false;
    VOICE_STATE.liveMuted = false;
    if (VOICE_STATE.liveAbort) { try { VOICE_STATE.liveAbort.abort(); } catch {} VOICE_STATE.liveAbort = null; }
    stopLiveRecognition();
    stopLiveSpeaking();
    stopLiveAudioVisualizer();
    const ov = document.getElementById('liveVoiceOverlay');
    if (ov) ov.classList.remove('open');
  }


  const GUEST_MEM_KEY = 'rogai_guest_memories_v1';

  function loadGuestMemories() {
    try {
      const raw = JSON.parse(localStorage.getItem(GUEST_MEM_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }

  function persistGuestMemories(list) {
    try { localStorage.setItem(GUEST_MEM_KEY, JSON.stringify(list.slice(0, 30))); } catch {}
  }

  function saveClientMemoryFact(fact) {
    const clean = String(fact || '').trim().slice(0, 300);
    if (!clean) return;
    if (CHAT_STATE.memories.some((m) => m.fact.toLowerCase() === clean.toLowerCase())) return;
    CHAT_STATE.memories.unshift({ id: 'm_' + Date.now(), category: 'auto', fact: clean });
    if (!CHAT_STATE.authenticated) persistGuestMemories(CHAT_STATE.memories);
    renderMemoryList();
  }

  async function refreshMemories() {
    if (CHAT_STATE.authenticated) {
      try {
        const res = await apiFetch('/api/memory', { method: 'GET' });
        if (res.ok && Array.isArray(res.memories)) {
          CHAT_STATE.memories = res.memories;
          renderMemoryList();
          return;
        }
      } catch {}
    }
    CHAT_STATE.memories = loadGuestMemories();
    renderMemoryList();
  }

  function renderMemoryList() {
    const box = document.getElementById('memoryListBox');
    const btn = document.getElementById('chatMemoryBtn');
    if (btn) btn.textContent = CHAT_STATE.memories.length ? `🧠 Memory (${CHAT_STATE.memories.length})` : '🧠 Memory';
    if (!box) return;
    if (!CHAT_STATE.memories.length) {
      box.innerHTML = '<div style="font-size:0.84rem;color:#9fb1ad;padding:12px 0;">No saved memories yet. Share preferences or say "remember that..." in any chat!</div>';
      return;
    }
    box.innerHTML = CHAT_STATE.memories.map((m, idx) => `
      <div class="mem-item">
        <span>${esc(m.fact)}</span>
        <button type="button" class="chat-act-btn mem-del-btn" data-id="${esc(m.id || '')}" data-idx="${idx}">✕</button>
      </div>
    `).join('');
    box.querySelectorAll('.mem-del-btn').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.id;
        const idxNum = Number(b.dataset.idx);
        if (CHAT_STATE.authenticated && id && !id.startsWith('m_')) {
          try { await apiFetch('/api/memory?id=' + encodeURIComponent(id), { method: 'DELETE' }); } catch {}
        }
        CHAT_STATE.memories.splice(idxNum, 1);
        if (!CHAT_STATE.authenticated) persistGuestMemories(CHAT_STATE.memories);
        renderMemoryList();
      });
    });
  }

  function initChat() {
    const shell = document.getElementById('chatWorkspaceShell');
    if (!shell) return;

    // Register PWA Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Configure pdf.js worker if available
    if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    const modelSel = document.getElementById('chatModelSelect');
    if (modelSel) modelSel.addEventListener('change', (e) => setActiveModel(e.target.value));

    const thinkSel = document.getElementById('chatThinkingSelect');
    if (thinkSel) thinkSel.addEventListener('change', (e) => setThinkingMode(e.target.value));

    const wsBtn = document.getElementById('chatWebSearchToggle');
    if (wsBtn) {
      wsBtn.addEventListener('click', () => {
        CHAT_STATE.webSearch = !CHAT_STATE.webSearch;
        wsBtn.classList.toggle('active', CHAT_STATE.webSearch);
        wsBtn.textContent = CHAT_STATE.webSearch ? '🌐 Web: ON' : '🌐 Web: OFF';
      });
    }

    const themeBtn = document.getElementById('chatThemeToggle');
    if (themeBtn) themeBtn.addEventListener('click', () => applyTheme(CHAT_STATE.theme === 'dark' ? 'light' : 'dark'));

    const fsBtn = document.getElementById('chatFullscreenBtn');
    if (fsBtn) {
      fsBtn.addEventListener('click', () => {
        CHAT_STATE.fullscreen = !CHAT_STATE.fullscreen;
        shell.classList.toggle('chat-fullscreen', CHAT_STATE.fullscreen);
        fsBtn.textContent = CHAT_STATE.fullscreen ? '↙ Exit Full' : '↗ Expand';
      });
    }

    const sbBtn = document.getElementById('chatSidebarToggle');
    if (sbBtn) {
      sbBtn.addEventListener('click', () => {
        CHAT_STATE.sidebarCollapsed = !CHAT_STATE.sidebarCollapsed;
        shell.classList.toggle('sidebar-collapsed', CHAT_STATE.sidebarCollapsed);
      });
    }

    const newBtn = document.getElementById('chatNewBtn');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        CHAT_STATE.activeConversationId = null;
        CHAT_STATE.messages = [];
        CHAT_STATE.pendingPages = [];
        renderPendingPagesTray();
        renderConversationsSidebar();
        renderMessages();
      });
    }

    const exportBtn = document.getElementById('chatExportBtn');
    if (exportBtn) exportBtn.addEventListener('click', exportCurrentConversation);

    const searchInp = document.getElementById('chatConvSearch');
    if (searchInp) {
      searchInp.addEventListener('input', (e) => {
        CHAT_STATE.searchQuery = e.target.value.trim().toLowerCase();
        renderConversationsSidebar();
      });
    }

    document.querySelectorAll('.chat-folder-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        CHAT_STATE.activeFolder = btn.dataset.folder || '';
        document.querySelectorAll('.chat-folder-pill').forEach((b) => b.classList.toggle('active', b === btn));
        renderConversationsSidebar();
      });
    });

    // Scroll-to-latest button visibility
    const msgList = document.getElementById('chatMessages');
    const scrollBtn = document.getElementById('chatScrollLatestBtn');
    if (msgList && scrollBtn) {
      msgList.addEventListener('scroll', () => {
        const gap = msgList.scrollHeight - msgList.scrollTop - msgList.clientHeight;
        scrollBtn.style.display = gap > 140 ? 'inline-flex' : 'none';
      });
      scrollBtn.addEventListener('click', () => scrollChatBottom(true));
    }

    // Starter prompts
    document.querySelectorAll('.chat-starter-btn').forEach((btn) => {
      btn.addEventListener('click', () => sendChatMessage(btn.dataset.prompt || btn.textContent));
    });

    // Send & Stop
    const sendBtn = document.getElementById('chatSendBtn');
    const stopBtn = document.getElementById('chatStopBtn');
    const input = document.getElementById('chatInput');
    if (sendBtn) sendBtn.addEventListener('click', () => sendChatMessage());
    if (stopBtn) stopBtn.addEventListener('click', () => { if (CHAT_STATE.abortCtrl) CHAT_STATE.abortCtrl.abort(); });
    if (input) {
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); }
      });
      input.addEventListener('input', () => {
        input.style.height = 'auto';
        input.style.height = Math.min(180, input.scrollHeight) + 'px';
      });
    }

    // Keyboard shortcut Ctrl/Cmd + K for conversation search
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        const s = document.getElementById('chatConvSearch');
        if (s && document.getElementById('chatStudioBody').style.display !== 'none') {
          e.preventDefault();
          s.focus();
        }
      }
    });

    // Multi-Photo upload (up to 20 pages)
    async function handleImagesSelected(files) {
      const arr = Array.from(files || []);
      for (const f of arr) {
        if (CHAT_STATE.pendingPages.length >= MAX_PAGES) {
          setAttachmentProgress(`Reached maximum of ${MAX_PAGES} pages.`, true);
          break;
        }
        try {
          setAttachmentProgress(`Optimizing "${f.name}"...`);
          const dataUrl = await compressImageToDataUrl(f, 1200, 0.85);
          CHAT_STATE.pendingPages.push({
            id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
            filename: f.name || `photo-${CHAT_STATE.pendingPages.length + 1}.jpg`,
            dataUrl,
            extractedPdfText: '',
            mimeType: 'image/jpeg',
            status: 'pending'
          });
        } catch (err) {
          setAttachmentProgress(err.message || 'Skipped invalid image.', true);
        }
      }
      setAttachmentProgress(`Ready: ${CHAT_STATE.pendingPages.length} item(s) attached.`);
      renderPendingPagesTray();
    }

    const photoInput = document.getElementById('chatPhotoInput');
    const camFallback = document.getElementById('chatCameraFallbackInput');
    if (photoInput) photoInput.addEventListener('change', (e) => { handleImagesSelected(e.target.files); e.target.value = ''; });
    if (camFallback) camFallback.addEventListener('change', (e) => { handleImagesSelected(e.target.files); e.target.value = ''; });

    const pdfInput = document.getElementById('chatPdfInput');
    if (pdfInput) {
      pdfInput.addEventListener('change', async (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) {
          if (f.name.toLowerCase().endsWith('.pdf') || f.type === 'application/pdf') {
            await processPdfIntoPages(f);
          } else if (window.ROGTaskEngine && typeof window.ROGTaskEngine.extractUniversalFilePages === 'function') {
            try {
              setAttachmentProgress(`Reading "${f.name}"...`);
              const pages = await window.ROGTaskEngine.extractUniversalFilePages(f);
              for (const pg of pages) {
                if (CHAT_STATE.pendingPages.length >= MAX_PAGES) break;
                CHAT_STATE.pendingPages.push({
                  id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
                  filename: pg.filename,
                  dataUrl: '',
                  extractedPdfText: pg.extractedText,
                  mimeType: 'text/plain',
                  status: pg.status || 'ready'
                });
              }
              setAttachmentProgress(`Ready: ${CHAT_STATE.pendingPages.length} item(s) attached.`);
              renderPendingPagesTray();
            } catch (err) {
              setAttachmentProgress(err.message || 'Could not read file.', true);
            }
          }
        }
        e.target.value = '';
      });
    }

    const clearPagesBtn = document.getElementById('chatClearPagesBtn');
    if (clearPagesBtn) {
      clearPagesBtn.addEventListener('click', () => {
        CHAT_STATE.pendingPages = [];
        renderPendingPagesTray();
      });
    }

    // Camera modal
    const camBtn = document.getElementById('chatCameraBtn');
    const capBtn = document.getElementById('cameraCaptureBtn');
    const closeCamBtn = document.getElementById('cameraCloseBtn');
    if (camBtn) camBtn.addEventListener('click', openCameraScanner);
    if (capBtn) capBtn.addEventListener('click', captureCameraFrame);
    if (closeCamBtn) closeCamBtn.addEventListener('click', stopCamera);

    // Settings Modal Save & Clear History
    const settingsForm = document.getElementById('chatSettingsForm');
    if (settingsForm) {
      settingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const msgEl = document.getElementById('chatSettingsMsg');
        try {
          const payload = {
            displayName: document.getElementById('prefDisplayName').value.trim(),
            theme: document.getElementById('prefTheme').value,
            defaultModel: document.getElementById('prefDefaultModel').value,
            defaultThinkingMode: document.getElementById('prefDefaultThinking').value
          };
          await apiFetch('/api/auth/session', { method: 'PATCH', body: JSON.stringify(payload) });
          applyTheme(payload.theme);
          setActiveModel(payload.defaultModel);
          setThinkingMode(payload.defaultThinkingMode);
          if (msgEl) { msgEl.className = 'form-msg success'; msgEl.textContent = 'Preferences saved!'; }
          await syncAccountAndHealth();
        } catch (err) {
          if (msgEl) { msgEl.className = 'form-msg error'; msgEl.textContent = err.message; }
        }
      });
    }
    const clearAllChatsBtn = document.getElementById('chatClearAllHistoryBtn');
    if (clearAllChatsBtn) {
      clearAllChatsBtn.addEventListener('click', async () => {
        if (!window.confirm('Delete all your saved conversations permanently?')) return;
        try {
          await apiFetch('/api/conversations', { method: 'DELETE' });
          CHAT_STATE.conversations = [];
          CHAT_STATE.activeConversationId = null;
          CHAT_STATE.messages = [];
          renderConversationsSidebar();
          renderMessages();
        } catch {}
      });
    }


    // Voice Dictation (Mic) & Live Voice Call Controls
    const micBtn = document.getElementById('chatMicBtn');
    if (micBtn) micBtn.addEventListener('click', toggleDictation);

    const liveBtn = document.getElementById('chatLiveVoiceBtn');
    if (liveBtn) liveBtn.addEventListener('click', openLiveVoiceCall);

    const liveEndBtn = document.getElementById('liveEndCallBtn');
    if (liveEndBtn) liveEndBtn.addEventListener('click', closeLiveVoiceCall);

    const liveLangSel = document.getElementById('liveLangSelect');
    if (liveLangSel) {
      liveLangSel.addEventListener('change', (e) => {
        VOICE_STATE.liveLang = e.target.value || 'auto';
        if (VOICE_STATE.liveOpen && VOICE_STATE.livePhase === 'listening' && !VOICE_STATE.liveMuted) {
          startLiveListeningTurn();
        }
      });
    }

    const liveAutoBargeBtn = document.getElementById('liveAutoBargeBtn');
    if (liveAutoBargeBtn) {
      liveAutoBargeBtn.addEventListener('click', () => {
        VOICE_STATE.autoBargeIn = !VOICE_STATE.autoBargeIn;
        liveAutoBargeBtn.classList.toggle('active', VOICE_STATE.autoBargeIn);
        liveAutoBargeBtn.textContent = VOICE_STATE.autoBargeIn ? '🎧 Auto-Interrupt: ON' : '🎧 Auto-Interrupt: OFF';
      });
    }
    const liveMuteBtn = document.getElementById('liveMuteBtn');
    if (liveMuteBtn) {
      liveMuteBtn.addEventListener('click', () => {
        VOICE_STATE.liveMuted = !VOICE_STATE.liveMuted;
        liveMuteBtn.classList.toggle('active', VOICE_STATE.liveMuted);
        liveMuteBtn.textContent = VOICE_STATE.liveMuted ? '🔇 Unmute' : '🎙️ Mute';
        if (VOICE_STATE.liveMuted) {
          stopLiveRecognition();
          setLivePhase('muted', 'Microphone muted — tap Unmute to talk');
        } else {
          startLiveListeningTurn();
        }
      });
    }

    const handleInterrupt = () => {
      if (!VOICE_STATE.liveOpen) return;
      if (VOICE_STATE.liveAbort) { try { VOICE_STATE.liveAbort.abort(); } catch {} }
      stopLiveSpeaking();
      if (VOICE_STATE.liveMuted) {
        VOICE_STATE.liveMuted = false;
        if (liveMuteBtn) { liveMuteBtn.classList.remove('active'); liveMuteBtn.textContent = '🎙️ Mute'; }
      }
      startLiveListeningTurn();
    };
    const liveInterruptBtn = document.getElementById('liveInterruptBtn');
    const liveOrbWrap = document.getElementById('liveOrbWrap');
    if (liveInterruptBtn) liveInterruptBtn.addEventListener('click', handleInterrupt);
    if (liveOrbWrap) liveOrbWrap.addEventListener('click', handleInterrupt);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && VOICE_STATE.liveOpen) closeLiveVoiceCall();
    });


    // Chat Mode vs Task Mode switcher
    const modeChatBtn = document.getElementById('modeChatBtn');
    const modeTaskBtn = document.getElementById('modeTaskBtn');
    const emptyModeChatCard = document.getElementById('emptyModeChatCard');
    const emptyModeTaskCard = document.getElementById('emptyModeTaskCard');
    const setAppMode = (mode) => {
      CHAT_STATE.appMode = mode === 'task' ? 'task' : 'chat';
      if (modeChatBtn) {
        modeChatBtn.classList.toggle('active', CHAT_STATE.appMode === 'chat');
        modeChatBtn.setAttribute('aria-selected', String(CHAT_STATE.appMode === 'chat'));
      }
      if (modeTaskBtn) {
        modeTaskBtn.classList.toggle('active', CHAT_STATE.appMode === 'task');
        modeTaskBtn.setAttribute('aria-selected', String(CHAT_STATE.appMode === 'task'));
      }
      if (emptyModeChatCard) emptyModeChatCard.classList.toggle('active', CHAT_STATE.appMode === 'chat');
      if (emptyModeTaskCard) emptyModeTaskCard.classList.toggle('active', CHAT_STATE.appMode === 'task');
      const inp = document.getElementById('chatInput');
      if (inp) {
        inp.placeholder = CHAT_STATE.appMode === 'task'
          ? 'Task Mode: Build a website, code-generated HD video, SVG graphic, Word .docx, or ZIP project...'
          : 'Ask anything, generate images, upload files, or tap Mic / Live...';
      }
    };
    if (modeChatBtn) modeChatBtn.addEventListener('click', () => setAppMode('chat'));
    if (modeTaskBtn) modeTaskBtn.addEventListener('click', () => setAppMode('task'));
    if (emptyModeChatCard) emptyModeChatCard.addEventListener('click', () => setAppMode('chat'));
    if (emptyModeTaskCard) emptyModeTaskCard.addEventListener('click', () => setAppMode('task'));

    // Cross-Chat Memory Drawer
    const memBtn = document.getElementById('chatMemoryBtn');
    const memModal = document.getElementById('memoryModalBackdrop');
    const memClose = document.getElementById('memoryCloseBtn');
    const memAddBtn = document.getElementById('memoryAddBtn');
    const memAddInp = document.getElementById('memoryAddInput');
    if (memBtn && memModal) {
      memBtn.addEventListener('click', () => { memModal.classList.add('open'); refreshMemories(); });
    }
    if (memClose && memModal) {
      memClose.addEventListener('click', () => memModal.classList.remove('open'));
    }
    if (memAddBtn && memAddInp) {
      memAddBtn.addEventListener('click', async () => {
        const fact = memAddInp.value.trim();
        if (fact.length < 3) return;
        memAddInp.value = '';
        if (CHAT_STATE.authenticated) {
          try {
            const res = await apiFetch('/api/memory', { method: 'POST', body: JSON.stringify({ fact, category: 'manual' }) });
            if (res.ok && res.memory) {
              CHAT_STATE.memories.unshift(res.memory);
              renderMemoryList();
              return;
            }
          } catch {}
        }
        saveClientMemoryFact(fact);
      });
    }
    refreshMemories();
    refreshConversations();

    syncAccountAndHealth();
  }

  document.addEventListener('DOMContentLoaded', initChat);
})();
