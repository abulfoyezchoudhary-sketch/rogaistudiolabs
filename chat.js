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
            <div class="chat-msg-actions">
              <button type="button" class="chat-act-btn chat-copy-msg-btn" data-idx="${idx}">Copy</button>
              <button type="button" class="chat-act-btn chat-regen-btn" data-idx="${idx}">Regenerate</button>
              ${m.id && CHAT_STATE.activeConversationId ? `<button type="button" class="chat-act-btn chat-del-msg-btn" data-id="${esc(m.id)}">Delete</button>` : ''}
            </div>
          </div>
        `;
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

  function renderConversationsSidebar() {
    const listEl = document.getElementById('chatConvList');
    if (!listEl) return;
    if (!CHAT_STATE.authenticated) {
      listEl.innerHTML = '<div style="padding:12px 10px;font-size:0.78rem;color:var(--chat-muted);line-height:1.5;">Sign in with Google to save, pin, search, and sync conversations across PC &amp; Android.</div>';
      return;
    }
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
        await apiFetch(`/api/conversations/${encodeURIComponent(id)}`, { method: 'DELETE' });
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
          thinkingMode: CHAT_STATE.thinkingMode,
          webSearch: CHAT_STATE.webSearch,
          conversationId: CHAT_STATE.activeConversationId || undefined,
          attachmentBatchId: attachmentBatchId || undefined,
          pages: analyzedInlinePages.length ? analyzedInlinePages : undefined,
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
        secs: data.elapsedMs ? `${(data.elapsedMs / 1000).toFixed(1)}s` : ''
      };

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
        if (f) await processPdfIntoPages(f);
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

    syncAccountAndHealth();
  }

  document.addEventListener('DOMContentLoaded', initChat);
})();
