/* ==========================================================================
   Rogaistudio AI — Autonomous Task Engine & Universal File Reader
   Powers: Live Website Preview • Code-Generated HD Videos (.webm export)
           Code-Generated SVG/PNG Graphics • Real Word (.docx) & ZIP Builder
           Universal File Reader (ZIP, DOCX, TXT, Code, CSV, JSON)
   ========================================================================== */
(function (global) {
  'use strict';

  // ---- CRC-32 Table for Pure-JS ZIP & DOCX Generation ----
  const CRC_TABLE = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    CRC_TABLE[n] = c >>> 0;
  }
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function encodeUtf8(str) {
    return new TextEncoder().encode(String(str || ''));
  }

  // Pure-JS valid ZIP builder (Stored method 0 — 100% compatible with Windows, Android, macOS, Word, Google Docs)
  function buildZipBytes(fileEntries) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of fileEntries) {
      const nameBytes = encodeUtf8(String(entry.path || 'file.txt').replace(/^\/+/, ''));
      const dataBytes = entry.bytes instanceof Uint8Array ? entry.bytes : encodeUtf8(entry.content || '');
      const crc = crc32(dataBytes);

      const lh = new Uint8Array(30 + nameBytes.length);
      const ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);
      ldv.setUint16(6, 0x0800, true); // UTF-8
      ldv.setUint16(8, 0, true); // Stored
      ldv.setUint16(10, 0, true);
      ldv.setUint16(12, 0x5421, true);
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, dataBytes.length, true);
      ldv.setUint32(22, dataBytes.length, true);
      ldv.setUint16(26, nameBytes.length, true);
      ldv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, dataBytes);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true);
      cdv.setUint16(10, 0, true);
      cdv.setUint16(12, 0, true);
      cdv.setUint16(14, 0x5421, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, dataBytes.length, true);
      cdv.setUint32(24, dataBytes.length, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint16(30, 0, true);
      cdv.setUint16(32, 0, true);
      cdv.setUint16(34, 0, true);
      cdv.setUint16(36, 0, true);
      cdv.setUint32(38, 0, true);
      cdv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      centralParts.push(ch);

      offset += lh.length + dataBytes.length;
    }

    const centralSize = centralParts.reduce((s, a) => s + a.length, 0);
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(4, 0, true);
    edv.setUint16(6, 0, true);
    edv.setUint16(8, fileEntries.length, true);
    edv.setUint16(10, fileEntries.length, true);
    edv.setUint32(12, centralSize, true);
    edv.setUint32(16, offset, true);
    edv.setUint16(20, 0, true);

    const totalLen = offset + centralSize + eocd.length;
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const part of localParts) { out.set(part, pos); pos += part.length; }
    for (const part of centralParts) { out.set(part, pos); pos += part.length; }
    out.set(eocd, pos);
    return out;
  }

  function escXml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // Genuine Microsoft Word (.docx) OOXML Builder
  function buildDocxBytes(markdownText, docTitle) {
    const lines = String(markdownText || '').replace(/\r\n/g, '\n').split('\n');
    const paras = [];

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        paras.push('<w:p/>');
        continue;
      }
      const h1 = line.match(/^#\s+(.+)$/);
      const h2 = line.match(/^##\s+(.+)$/);
      const h3 = line.match(/^###\s+(.+)$/);
      const bullet = line.match(/^[-*•]\s+(.+)$/);

      if (h1) {
        paras.push(`<w:p><w:pPr><w:spacing w:before="240" w:after="120"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="36"/><w:color w:val="1B4332"/></w:rPr><w:t xml:space="preserve">${escXml(h1[1].replace(/\*\*/g, ''))}</w:t></w:r></w:p>`);
      } else if (h2) {
        paras.push(`<w:p><w:pPr><w:spacing w:before="200" w:after="80"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="28"/><w:color w:val="2D6A4F"/></w:rPr><w:t xml:space="preserve">${escXml(h2[1].replace(/\*\*/g, ''))}</w:t></w:r></w:p>`);
      } else if (h3) {
        paras.push(`<w:p><w:pPr><w:spacing w:before="140" w:after="60"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t xml:space="preserve">${escXml(h3[1].replace(/\*\*/g, ''))}</w:t></w:r></w:p>`);
      } else {
        const text = bullet ? '•  ' + bullet[1] : line;
        const segments = text.split(/(\*\*[^*]+\*\*)/g);
        const runs = segments.filter(Boolean).map((seg) => {
          if (seg.startsWith('**') && seg.endsWith('**')) {
            return `<w:r><w:rPr><w:b/><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escXml(seg.slice(2, -2))}</w:t></w:r>`;
          }
          return `<w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${escXml(seg)}</w:t></w:r>`;
        }).join('');
        paras.push(`<w:p><w:pPr><w:spacing w:after="100" w:line="276" w:lineRule="auto"/>${bullet ? '<w:ind w:left="360"/>' : ''}</w:pPr>${runs}</w:p>`);
      }
    }

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paras.join('\n    ')}
    <w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>
  </w:body>
</w:document>`;

    return buildZipBytes([
      { path: '[Content_Types].xml', content: contentTypes },
      { path: '_rels/.rels', content: rootRels },
      { path: 'word/_rels/document.xml.rels', content: docRels },
      { path: 'word/document.xml', content: documentXml }
    ]);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  // ---- Pure-JS ZIP & DOCX Universal File Reader ----
  async function inflateRawBytes(compressed) {
    if (typeof DecompressionStream === 'undefined') return null;
    try {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      writer.write(compressed);
      writer.close();
      const resp = new Response(ds.readable);
      return new Uint8Array(await resp.arrayBuffer());
    } catch {
      return null;
    }
  }

  async function readZipEntries(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    // Locate EOCD signature 0x06054b50 from end
    let eocdPos = -1;
    const minStart = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minStart; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocdPos = i; break; }
    }
    if (eocdPos === -1) return [];

    const totalEntries = dv.getUint16(eocdPos + 10, true);
    let cdPos = dv.getUint32(eocdPos + 16, true);
    const out = [];
    const decoder = new TextDecoder('utf-8', { fatal: false });

    for (let idx = 0; idx < totalEntries && out.length < 30; idx++) {
      if (cdPos + 46 > bytes.length || dv.getUint32(cdPos, true) !== 0x02014b50) break;
      const method = dv.getUint16(cdPos + 10, true);
      const compSize = dv.getUint32(cdPos + 20, true);
      const nameLen = dv.getUint16(cdPos + 28, true);
      const extraLen = dv.getUint16(cdPos + 30, true);
      const commentLen = dv.getUint16(cdPos + 32, true);
      const localOff = dv.getUint32(cdPos + 42, true);
      const name = decoder.decode(bytes.subarray(cdPos + 46, cdPos + 46 + nameLen));
      cdPos += 46 + nameLen + extraLen + commentLen;

      if (name.endsWith('/') || compSize > 2 * 1024 * 1024) continue;
      if (localOff + 30 > bytes.length) continue;
      const lhNameLen = dv.getUint16(localOff + 26, true);
      const lhExtraLen = dv.getUint16(localOff + 28, true);
      const dataStart = localOff + 30 + lhNameLen + lhExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);

      let rawBytes = null;
      if (method === 0) rawBytes = slice;
      else if (method === 8) rawBytes = await inflateRawBytes(slice);
      if (rawBytes) out.push({ name, bytes: rawBytes });
    }
    return out;
  }

  async function extractUniversalFilePages(file) {
    const fname = String(file.name || 'file');
    const lower = fname.toLowerCase();
    const decoder = new TextDecoder('utf-8', { fatal: false });

    // 1. Word (.docx)
    if (lower.endsWith('.docx')) {
      const entries = await readZipEntries(await file.arrayBuffer());
      const docXml = entries.find((e) => e.name === 'word/document.xml');
      if (!docXml) return [{ filename: fname, extractedText: '[Could not read Word document XML]', status: 'unreadable' }];
      const xmlStr = decoder.decode(docXml.bytes);
      const plain = xmlStr
        .replace(/<\/w:p>/g, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      return [{ filename: fname, extractedText: plain.slice(0, 12000), status: plain ? 'ready' : 'unreadable' }];
    }

    // 2. ZIP Archive (.zip)
    if (lower.endsWith('.zip')) {
      const entries = await readZipEntries(await file.arrayBuffer());
      const textExt = /\.(txt|md|js|mjs|ts|tsx|jsx|json|html|htm|css|py|java|c|cpp|h|rs|go|sql|xml|yaml|yml|csv|sh|env|toml|ini|gradle)$/i;
      const pages = [];
      for (const e of entries) {
        if (pages.length >= 20) break;
        if (!textExt.test(e.name) && e.bytes.length > 65536) continue;
        if (textExt.test(e.name)) {
          const txt = decoder.decode(e.bytes).trim();
          if (txt) pages.push({ filename: `${fname} :: ${e.name}`, extractedText: txt.slice(0, 10000), status: 'ready' });
        }
      }
      if (!pages.length) {
        const listing = entries.map((e) => `- ${e.name} (${e.bytes.length} bytes)`).join('\n');
        pages.push({ filename: fname, extractedText: `ZIP archive contents:\n${listing || '(empty archive)'}`, status: 'ready' });
      }
      return pages;
    }

    // 3. Plain text / code / CSV / JSON / HTML / MD
    const txt = (await file.text()).trim();
    return [{ filename: fname, extractedText: txt.slice(0, 12000), status: txt ? 'ready' : 'unreadable' }];
  }

  // ---- Parse Task Artifacts from AI Markdown (including auto-playable HTML & split HTML+CSS+JS games!) ----
  function bundleSplitHtmlCssJs(htmlPart, cssParts, jsParts) {
    let doc = String(htmlPart || '').trim();
    const css = (cssParts || []).filter(Boolean).join('\n');
    const js = (jsParts || []).filter(Boolean).join('\n');
    if (!/<html[\s>]|<!doctype/i.test(doc)) {
      doc = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>ROGai Playable App</title><style>body{margin:0;background:#0b1215;color:#eef5f2;font-family:system-ui,sans-serif;}${css}</style></head><body>${doc}<script>${js}<\/script></body></html>`;
      return doc;
    }
    if (css && !doc.includes(css.slice(0, 40))) {
      if (/<\/head>/i.test(doc)) doc = doc.replace(/<\/head>/i, `<style>${css}</style></head>`);
      else doc = `<style>${css}</style>` + doc;
    }
    if (js && !doc.includes(js.slice(0, 40))) {
      if (/<\/body>/i.test(doc)) doc = doc.replace(/<\/body>/i, `<script>${js}<\/script></body>`);
      else doc = doc + `<script>${js}<\/script>`;
    }
    return doc;
  }

  function parseTaskArtifacts(mdText) {
    const raw = String(mdText || '');
    const artifacts = [];
    const re = /```task-(html|video|svg|docx|csv|md|zip)(?::([^\n`]+))?\n([\s\S]*?)```/gi;
    let m;
    while ((m = re.exec(raw)) !== null) {
      const kind = m[1].toLowerCase();
      const defaultNames = {
        html: 'rogai-app.html', video: 'rogai-video.webm', svg: 'rogai-graphic.svg',
        docx: 'rogai-document.docx', csv: 'rogai-data.csv', md: 'rogai-notes.md', zip: 'rogai-project.zip'
      };
      const filename = (m[2] || defaultNames[kind] || 'deliverable.txt').trim().replace(/[^a-zA-Z0-9._-]/g, '_');
      artifacts.push({ kind, filename, content: m[3].trim() });
    }

    // Fallback: if AI wrote standard ```html (or split ```html + ```css + ```js) for a game or app, make it PLAYABLE automatically!
    const hasHtmlArt = artifacts.some((a) => a.kind === 'html');
    if (!hasHtmlArt) {
      const genericRe = /```(html|htm|css|js|javascript)(?:[: \t]+([^\n`]+))?\n([\s\S]*?)```/gi;
      const htmlBlocks = [];
      const cssBlocks = [];
      const jsBlocks = [];
      let gm;
      while ((gm = genericRe.exec(raw)) !== null) {
        const lang = gm[1].toLowerCase();
        const code = gm[3].trim();
        if (!code) continue;
        if (lang === 'html' || lang === 'htm') htmlBlocks.push({ name: gm[2] || '', code });
        else if (lang === 'css') cssBlocks.push(code);
        else if (lang === 'js' || lang === 'javascript') jsBlocks.push(code);
      }

      if (htmlBlocks.length) {
        const primary = htmlBlocks[0];
        const looksRunnable = /<!doctype|<html|<canvas|<script|<body|<button|<input/i.test(primary.code) || jsBlocks.length > 0;
        if (looksRunnable) {
          const combined = (cssBlocks.length || jsBlocks.length)
            ? bundleSplitHtmlCssJs(primary.code, cssBlocks, jsBlocks)
            : primary.code;
          const isGame = /canvas|requestAnimationFrame|keydown|score|gameover|game over|snake|pong|flappy|racing|player/i.test(combined);
          artifacts.push({
            kind: 'html',
            filename: (primary.name || (isGame ? 'rogai-game.html' : 'rogai-app.html')).trim().replace(/[^a-zA-Z0-9._-]/g, '_'),
            content: combined
          });
        }
      }
    }

    return artifacts;
  }

  function openFullscreenHtmlRunner(htmlContent, title) {
    let modal = document.getElementById('rogTaskFullscreenModal');
    if (modal) modal.remove();
    modal = document.createElement('div');
    modal.id = 'rogTaskFullscreenModal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(4,9,10,0.94);backdrop-filter:blur(10px);display:flex;flex-direction:column;padding:12px;gap:10px;';
    modal.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 12px;border-radius:12px;background:rgba(16,28,26,0.92);border:1px solid rgba(34,197,94,0.35);">
        <span style="font-weight:700;font-size:0.9rem;color:#86efac;">🎮 Playing Live: ${String(title || 'rogai-game.html').replace(/</g, '&lt;')}</span>
        <div style="display:flex;gap:8px;">
          <button type="button" id="rogFsRestartBtn" class="task-art-btn">↻ Restart</button>
          <button type="button" id="rogFsCloseBtn" class="task-art-btn primary">✕ Close Fullscreen</button>
        </div>
      </div>
      <iframe id="rogFsIframe" sandbox="allow-scripts allow-forms allow-pointer-lock" style="flex:1;width:100%;border:1px solid rgba(34,197,94,0.28);border-radius:14px;background:#0b1215;"></iframe>
    `;
    document.body.appendChild(modal);
    const fsFrame = document.getElementById('rogFsIframe');
    if (fsFrame) {
      fsFrame.srcdoc = htmlContent;
      setTimeout(() => { try { fsFrame.contentWindow && fsFrame.contentWindow.focus(); } catch {} }, 120);
    }
    const closeBtn = document.getElementById('rogFsCloseBtn');
    const restartBtn = document.getElementById('rogFsRestartBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => modal.remove());
    if (restartBtn && fsFrame) {
      restartBtn.addEventListener('click', () => {
        fsFrame.srcdoc = '';
        setTimeout(() => {
          fsFrame.srcdoc = htmlContent;
          try { fsFrame.contentWindow && fsFrame.contentWindow.focus(); } catch {}
        }, 40);
      });
    }
  }

  // ---- Render Interactive Task Cards (Live Playable Games/Apps, Code-Generated Video Studio, SVG/PNG, DOCX, ZIP) ----
  function renderTaskArtifactsInto(containerEl, mdText) {
    const artifacts = parseTaskArtifacts(mdText);
    if (!artifacts.length || !containerEl) return;

    const wrap = document.createElement('div');
    wrap.className = 'task-artifacts-stack';

    artifacts.forEach((art) => {
      const card = document.createElement('div');
      card.className = 'task-artifact-card';

      const isGameHtml = art.kind === 'html' && /canvas|requestAnimationFrame|keydown|score|snake|pong|flappy|racing|game/i.test(art.content);
      const labels = {
        html: isGameHtml ? '🎮 Playable Game / App' : '🌐 Live Web App',
        video: '🎬 Code-Generated Video',
        svg: '🎨 Code-Generated Graphic',
        docx: '📄 Word Document (.docx)',
        csv: '📊 Spreadsheet (.csv)',
        md: '📝 Markdown Document',
        zip: '📦 Multi-File Project (.zip)'
      };

      const header = document.createElement('div');
      header.className = 'task-art-head';
      header.innerHTML = `<span class="task-art-badge">${labels[art.kind] || '⚡ Task Deliverable'}</span><span class="task-art-name">${art.filename}</span>`;
      const actions = document.createElement('div');
      actions.className = 'task-art-actions';
      header.appendChild(actions);
      card.appendChild(header);

      if (art.kind === 'html') {
        const iframe = document.createElement('iframe');
        iframe.className = 'task-html-preview';
        iframe.style.height = isGameHtml ? '460px' : '380px';
        iframe.style.background = '#0b1215';
        iframe.setAttribute('sandbox', 'allow-scripts allow-forms allow-pointer-lock');
        iframe.srcdoc = art.content;
        iframe.addEventListener('click', () => {
          try { iframe.contentWindow && iframe.contentWindow.focus(); } catch {}
        });
        card.appendChild(iframe);

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.className = 'task-art-btn';
        restartBtn.textContent = '↻ Restart';
        restartBtn.addEventListener('click', () => {
          iframe.srcdoc = '';
          setTimeout(() => { iframe.srcdoc = art.content; }, 35);
        });

        const fsBtn = document.createElement('button');
        fsBtn.type = 'button';
        fsBtn.className = 'task-art-btn primary';
        fsBtn.textContent = isGameHtml ? '⛶ Play Fullscreen' : '⛶ Fullscreen';
        fsBtn.addEventListener('click', () => openFullscreenHtmlRunner(art.content, art.filename));

        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'task-art-btn';
        dlBtn.textContent = '⬇ Download HTML';
        dlBtn.addEventListener('click', () => {
          downloadBlob(new Blob([art.content], { type: 'text/html;charset=utf-8' }), art.filename.endsWith('.html') ? art.filename : art.filename + '.html');
        });
        actions.append(restartBtn, fsBtn, dlBtn);
      } else if (art.kind === 'video') {
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        canvas.className = 'task-video-canvas';
        card.appendChild(canvas);

        const statusLine = document.createElement('div');
        statusLine.className = 'task-art-meta';
        statusLine.textContent = 'Ready — 1280×720 HD Code-Driven Video';
        card.appendChild(statusLine);

        let playing = true;
        let startTs = performance.now();
        let durationSec = 8;
        let renderFn = null;

        try {
          const factory = new Function(`${art.content}\nreturn (typeof renderFrame === 'function') ? renderFrame : null;`);
          renderFn = factory();
        } catch (err) {
          statusLine.textContent = 'Video script error: ' + err.message;
        }

        const ctx = canvas.getContext('2d');
        const loop = (now) => {
          if (!document.body.contains(canvas)) return;
          if (renderFn && playing) {
            const elapsed = ((now - startTs) / 1000) % durationSec;
            try {
              ctx.save();
              renderFn(ctx, canvas.width, canvas.height, elapsed, durationSec);
              ctx.restore();
            } catch {}
          }
          requestAnimationFrame(loop);
        };
        if (renderFn) requestAnimationFrame(loop);

        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'task-art-btn';
        playBtn.textContent = '⏸ Pause';
        playBtn.addEventListener('click', () => {
          playing = !playing;
          playBtn.textContent = playing ? '⏸ Pause' : '▶ Play';
        });

        const recBtn = document.createElement('button');
        recBtn.type = 'button';
        recBtn.className = 'task-art-btn primary';
        recBtn.textContent = '⬇ Export .webm Video';
        recBtn.addEventListener('click', () => {
          if (!renderFn || typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
            statusLine.textContent = 'Video recording is not supported in this browser.';
            return;
          }
          recBtn.disabled = true;
          recBtn.textContent = '⏺ Recording 8s HD...';
          statusLine.textContent = 'Rendering 1280×720 .webm video...';
          startTs = performance.now();
          playing = true;
          const stream = canvas.captureStream(30);
          const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
          const mr = new MediaRecorder(stream, { mimeType: mime });
          const chunks = [];
          mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
          mr.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            downloadBlob(blob, art.filename.endsWith('.webm') ? art.filename : art.filename + '.webm');
            recBtn.disabled = false;
            recBtn.textContent = '⬇ Export .webm Video';
            statusLine.textContent = `Exported ${(blob.size / 1024).toFixed(1)} KB HD video!`;
          };
          mr.start();
          setTimeout(() => { if (mr.state !== 'inactive') mr.stop(); }, durationSec * 1000);
        });
        actions.append(playBtn, recBtn);
      } else if (art.kind === 'svg') {
        const stage = document.createElement('div');
        stage.className = 'task-svg-stage';
        const svgBlob = new Blob([art.content], { type: 'image/svg+xml;charset=utf-8' });
        const imgPreview = document.createElement('img');
        imgPreview.src = URL.createObjectURL(svgBlob);
        imgPreview.alt = art.filename;
        stage.appendChild(imgPreview);
        card.appendChild(stage);

        const dlSvg = document.createElement('button');
        dlSvg.type = 'button';
        dlSvg.className = 'task-art-btn';
        dlSvg.textContent = '⬇ SVG';
        dlSvg.addEventListener('click', () => downloadBlob(svgBlob, art.filename.endsWith('.svg') ? art.filename : art.filename + '.svg'));

        const dlPng = document.createElement('button');
        dlPng.type = 'button';
        dlPng.className = 'task-art-btn primary';
        dlPng.textContent = '⬇ PNG';
        dlPng.addEventListener('click', () => {
          const c = document.createElement('canvas');
          c.width = imgPreview.naturalWidth || 1024;
          c.height = imgPreview.naturalHeight || 640;
          const cx = c.getContext('2d');
          cx.drawImage(imgPreview, 0, 0, c.width, c.height);
          c.toBlob((b) => { if (b) downloadBlob(b, art.filename.replace(/\.svg$/i, '') + '.png'); }, 'image/png');
        });
        actions.append(dlSvg, dlPng);
      } else if (art.kind === 'docx') {
        const meta = document.createElement('div');
        meta.className = 'task-art-meta';
        meta.textContent = `Ready Microsoft Word file (${art.content.split(/\s+/).length} words) — opens cleanly in Word & Google Docs.`;
        card.appendChild(meta);

        const dlDocx = document.createElement('button');
        dlDocx.type = 'button';
        dlDocx.className = 'task-art-btn primary';
        dlDocx.textContent = '⬇ Download .docx';
        dlDocx.addEventListener('click', () => {
          const bytes = buildDocxBytes(art.content, art.filename);
          downloadBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), art.filename.endsWith('.docx') ? art.filename : art.filename + '.docx');
        });
        actions.appendChild(dlDocx);
      } else if (art.kind === 'zip') {
        let filesList = [];
        try {
          const parsed = JSON.parse(art.content);
          if (Array.isArray(parsed.files)) filesList = parsed.files;
        } catch {}
        const meta = document.createElement('div');
        meta.className = 'task-art-meta';
        meta.textContent = filesList.length ? `Contains ${filesList.length} project file(s): ${filesList.map((f) => f.path).join(', ')}` : 'Multi-file ZIP archive ready.';
        card.appendChild(meta);

        const dlZip = document.createElement('button');
        dlZip.type = 'button';
        dlZip.className = 'task-art-btn primary';
        dlZip.textContent = '⬇ Download .zip';
        dlZip.addEventListener('click', () => {
          const entries = filesList.length ? filesList : [{ path: 'README.md', content: art.content }];
          const bytes = buildZipBytes(entries);
          downloadBlob(new Blob([bytes], { type: 'application/zip' }), art.filename.endsWith('.zip') ? art.filename : art.filename + '.zip');
        });
        actions.appendChild(dlZip);
      } else {
        const dlText = document.createElement('button');
        dlText.type = 'button';
        dlText.className = 'task-art-btn primary';
        dlText.textContent = `⬇ Download ${art.filename}`;
        dlText.addEventListener('click', () => {
          const mime = art.kind === 'csv' ? 'text/csv;charset=utf-8' : 'text/markdown;charset=utf-8';
          downloadBlob(new Blob([art.content], { type: mime }), art.filename);
        });
        actions.appendChild(dlText);
      }

      wrap.appendChild(card);
    });

    containerEl.appendChild(wrap);
  }

  global.ROGTaskEngine = {
    buildZipBytes,
    buildDocxBytes,
    extractUniversalFilePages,
    bundleSplitHtmlCssJs,
    parseTaskArtifacts,
    renderTaskArtifactsInto
  };
})(typeof window !== 'undefined' ? window : globalThis);
