/* ==========================================================================
   TypeBloom Studio — Glyph Contour & Anchor Point Sampler
   Samples any typed text (multi-line, Unicode, Emoji, CJK, Indic) into
   exact edge points and interior points so stems, petals, flames, and
   anime VFX grow directly out of the letterforms.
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

    // Fit font size dynamically to canvas width and line count
    const baseByWidth = (width * 0.78) / Math.max(maxLineChars * 0.62, 2.4);
    const baseByHeight = (height * 0.62) / Math.max(lines.length * 1.18, 1.15);
    const fontSize = Math.max(36, Math.min(240, Math.min(baseByWidth, baseByHeight) * scaleFactor));
    const lineHeight = fontSize * 1.16;

    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const totalH = lines.length * lineHeight;
    const startY = height / 2 - totalH / 2 + lineHeight / 2;

    const lineLayouts = lines.map((line, idx) => {
      const y = startY + idx * lineHeight;
      const metrics = ctx.measureText(line);
      return {
        text: line,
        x: width / 2,
        y,
        width: metrics.width
      };
    });

    return {
      lines: lineLayouts,
      fontSize,
      lineHeight,
      fontSpec: `700 ${fontSize}px ${fontFamily}`,
      bounds: {
        minX: width / 2 - Math.max(...lineLayouts.map((l) => l.width)) / 2,
        maxX: width / 2 + Math.max(...lineLayouts.map((l) => l.width)) / 2,
        minY: startY - fontSize * 0.55,
        maxY: startY + (lines.length - 1) * lineHeight + fontSize * 0.55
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

    // Draw scaled text onto offscreen sampler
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
    const fillPoints = [];
    const step = 3;

    for (let y = step; y < sampleH - step; y += step) {
      for (let x = step; x < sampleW - step; x += step) {
        const idx = (y * sampleW + x) * 4 + 3;
        if (img[idx] > 128) {
          const left = img[(y * sampleW + (x - step)) * 4 + 3];
          const right = img[(y * sampleW + (x + step)) * 4 + 3];
          const up = img[((y - step) * sampleW + x) * 4 + 3];
          const down = img[((y + step) * sampleW + x) * 4 + 3];

          const worldX = x / sx;
          const worldY = y / sy;
          const progress = Math.max(0, Math.min(1, (worldX - layout.bounds.minX) / Math.max(1, layout.bounds.maxX - layout.bounds.minX)));

          if (left < 128 || right < 128 || up < 128 || down < 128) {
            // Compute outward normal for natural stem/petal/flame direction
            let nx = (left < 128 ? -1 : 0) + (right < 128 ? 1 : 0);
            let ny = (up < 128 ? -1 : 0) + (down < 128 ? 1 : 0);
            const len = Math.hypot(nx, ny) || 1;
            edgePoints.push({
              x: worldX,
              y: worldY,
              nx: nx / len,
              ny: ny / len,
              progress
            });
          } else if (((x + y) % 9) === 0) {
            fillPoints.push({ x: worldX, y: worldY, progress });
          }
        }
      }
    }

    lastCacheKey = key;
    lastResult = {
      layout,
      edgePoints,
      fillPoints
    };
    return lastResult;
  }

  global.TypeBloomSampler = {
    sampleGlyphs,
    computeLayout
  };
})(typeof window !== 'undefined' ? window : globalThis);
