/* ==========================================================================
   TypeBloom Studio v3.0 — Per-Character & Glyph Contour Sampler
   Computes exact per-character coordinates (for Typewriter, Word-by-Word,
   Elastic Bounce, Spider-Man Web-Writing, and AE/CapCut In/Out timelines)
   plus sampled glyph contour points with outward normals.
   ========================================================================== */

(function (global) {
  'use strict';

  const offCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const offCtx = offCanvas ? offCanvas.getContext('2d', { willReadFrequently: true }) : null;

  let lastCacheKey = '';
  let lastResult = null;

  function computeLayout(ctx, text, width, height, fontFamily, sizePct) {
    const clean = (text && text.trim().length > 0) ? text : 'TypeBloom';
    const lines = clean.split('\n').slice(0, 4);
    const maxLineChars = Math.max(...lines.map((l) => Math.max(l.length, 1)));
    const scaleFactor = (sizePct || 100) / 100;

    const baseByWidth = (width * 0.74) / Math.max(maxLineChars * 0.62, 2.4);
    const baseByHeight = (height * 0.58) / Math.max(lines.length * 1.18, 1.15);
    const fontSize = Math.max(36, Math.min(220, Math.min(baseByWidth, baseByHeight) * scaleFactor));
    const lineHeight = fontSize * 1.18;

    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const totalH = lines.length * lineHeight;
    const startY = height / 2 - totalH / 2 + lineHeight / 2;

    const chars = [];
    let globalCharIdx = 0;
    let globalWordIdx = 0;

    const lineLayouts = lines.map((line, lineIdx) => {
      const y = startY + lineIdx * lineHeight;
      const fullWidth = ctx.measureText(line).width;
      const startX = width / 2 - fullWidth / 2;

      // Measure each character's exact center X for per-character animations
      let cursorX = startX;
      const glyphs = Array.from(line);
      let inWord = false;

      for (let g = 0; g < glyphs.length; g++) {
        const ch = glyphs[g];
        const cw = ctx.measureText(ch).width;
        const isSpace = ch === ' ';
        if (!isSpace && !inWord) {
          inWord = true;
          globalWordIdx++;
        } else if (isSpace) {
          inWord = false;
        }
        chars.push({
          char: ch,
          isSpace,
          x: cursorX + cw / 2,
          left: cursorX,
          right: cursorX + cw,
          y,
          width: cw,
          lineIdx,
          charIdx: globalCharIdx,
          wordIdx: Math.max(0, globalWordIdx - 1)
        });
        cursorX += cw;
        globalCharIdx++;
      }

      return {
        text: line,
        x: width / 2,
        y,
        width: fullWidth,
        left: startX,
        right: startX + fullWidth
      };
    });

    const totalChars = Math.max(1, chars.length);
    const totalWords = Math.max(1, globalWordIdx);
    const maxLineW = Math.max(...lineLayouts.map((l) => l.width), 80);

    return {
      lines: lineLayouts,
      chars,
      totalChars,
      totalWords,
      fontSize,
      lineHeight,
      fontSpec: `700 ${fontSize}px ${fontFamily}`,
      bounds: {
        minX: width / 2 - maxLineW / 2,
        maxX: width / 2 + maxLineW / 2,
        minY: startY - fontSize * 0.54,
        maxY: startY + (lines.length - 1) * lineHeight + fontSize * 0.54
      }
    };
  }

  function sampleGlyphs(text, width, height, fontFamily, sizePct) {
    const key = `${text}|${width}x${height}|${fontFamily}|${sizePct}`;
    if (key === lastCacheKey && lastResult) return lastResult;

    const sampleW = 480;
    const sampleH = Math.max(200, Math.round((height / width) * sampleW));
    offCanvas.width = sampleW;
    offCanvas.height = sampleH;

    offCtx.clearRect(0, 0, sampleW, sampleH);
    const layout = computeLayout(offCtx, text, width, height, fontFamily, sizePct);

    const sx = sampleW / width;
    const sy = sampleH / height;
    offCtx.save();
    offCtx.scale(sx, sy);
    offCtx.font = layout.fontSpec;
    offCtx.textAlign = 'center';
    offCtx.textBaseline = 'middle';
    offCtx.fillStyle = '#ffffff';
    for (let i = 0; i < layout.lines.length; i++) {
      const l = layout.lines[i];
      offCtx.fillText(l.text, l.x, l.y);
    }
    offCtx.restore();

    const img = offCtx.getImageData(0, 0, sampleW, sampleH).data;
    const edgePoints = [];
    const step = 3;

    for (let y = step; y < sampleH - step; y += step) {
      for (let x = step; x < sampleW - step; x += step) {
        const idx = (y * sampleW + x) * 4 + 3;
        if (img[idx] > 128) {
          const left = img[(y * sampleW + (x - step)) * 4 + 3];
          const right = img[(y * sampleW + (x + step)) * 4 + 3];
          const up = img[((y - step) * sampleW + x) * 4 + 3];
          const down = img[((y + step) * sampleW + x) * 4 + 3];

          if (left < 128 || right < 128 || up < 128 || down < 128) {
            const worldX = x / sx;
            const worldY = y / sy;
            let nx = (left < 128 ? -1 : 0) + (right < 128 ? 1 : 0);
            let ny = (up < 128 ? -1 : 0) + (down < 128 ? 1 : 0);
            const len = Math.hypot(nx, ny) || 1;
            const progress = Math.max(0, Math.min(1, (worldX - layout.bounds.minX) / Math.max(1, layout.bounds.maxX - layout.bounds.minX)));
            edgePoints.push({
              x: worldX,
              y: worldY,
              nx: nx / len,
              ny: ny / len,
              progress
            });
          }
        }
      }
    }

    lastCacheKey = key;
    lastResult = { layout, edgePoints };
    return lastResult;
  }

  global.TypeBloomSampler = {
    sampleGlyphs,
    computeLayout
  };
})(typeof window !== 'undefined' ? window : globalThis);
