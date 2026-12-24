/* ==========================================================================
   TypeBloom Studio v3.0 — Pro 3-Phase Timeline (In / Hold / Out) +
   Cartoon Avatar Interaction + Art-Grade Half-Floral & Full-Floral Engines
   ========================================================================== */

(function (global) {
  'use strict';

  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOutCubic(x) { return 1 - Math.pow(1 - clamp01(x), 3); }
  function easeOutBack(x) {
    const t = clamp01(x), c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  /* ------------------------------------------------------------------------
     Per-Character 3-Phase Timeline Evaluator (CapCut / After Effects Style)
     Computes exact animation state for each character at timestamp t
     ------------------------------------------------------------------------ */
  function evalCharTimeline(ch, totalChars, totalWords, t, state) {
    const dur = Math.max(2, state.duration || 5);
    const inDur = Math.min(dur * 0.65, Math.max(0.4, state.inDuration || 1.8));
    const outDur = state.outAnim === 'none' ? 0 : Math.min(dur * 0.4, Math.max(0.35, state.outDuration || 0.9));
    const outStart = Math.max(inDur, dur - outDur);

    const charNorm = ch.charIdx / Math.max(1, totalChars - 1);
    const wordNorm = ch.wordIdx / Math.max(1, totalWords - 1);

    // 1. ENTRANCE PHASE
    let alpha = 1, dx = 0, dy = 0, sx = 1, sy = 1, rot = 0, displayChar = ch.char;
    const inAnim = state.inAnim || 'typewriter';

    if (inAnim === 'typewriter') {
      const appearT = charNorm * (inDur * 0.88);
      if (t < appearT) return { visible: false, progress: 0 };
      const p = clamp01((t - appearT) / 0.14);
      alpha = p;
      sx = sy = 0.85 + easeOutBack(p) * 0.15;
    } else if (inAnim === 'webwrite') {
      const appearT = charNorm * (inDur * 0.85);
      if (t < appearT) return { visible: false, progress: 0 };
      const p = easeOutCubic((t - appearT) / 0.28);
      alpha = p;
      dx = (1 - p) * -18;
      sx = sy = 0.75 + p * 0.25;
    } else if (inAnim === 'wordpop') {
      const appearT = wordNorm * (inDur * 0.72);
      if (t < appearT) return { visible: false, progress: 0 };
      const p = easeOutBack((t - appearT) / 0.36);
      alpha = clamp01((t - appearT) / 0.18);
      sx = sy = p;
      dy = (1 - clamp01((t - appearT) / 0.3)) * 22;
    } else if (inAnim === 'fade') {
      const p = easeOutCubic((t - charNorm * inDur * 0.45) / (inDur * 0.55));
      if (p <= 0.01) return { visible: false, progress: 0 };
      alpha = p;
      sx = sy = 0.94 + p * 0.06;
    } else if (inAnim === 'slideup') {
      const p = easeOutCubic((t - charNorm * inDur * 0.5) / (inDur * 0.5));
      if (p <= 0.01) return { visible: false, progress: 0 };
      alpha = p;
      dy = (1 - p) * 58;
    } else if (inAnim === 'slidedown') {
      const p = easeOutBack((t - charNorm * inDur * 0.5) / (inDur * 0.5));
      if (t < charNorm * inDur * 0.5) return { visible: false, progress: 0 };
      alpha = clamp01((t - charNorm * inDur * 0.5) / 0.2);
      dy = (1 - p) * -68;
    } else if (inAnim === 'zoomin') {
      const p = easeOutBack((t - charNorm * inDur * 0.35) / (inDur * 0.55));
      if (t < charNorm * inDur * 0.35) return { visible: false, progress: 0 };
      alpha = clamp01((t - charNorm * inDur * 0.35) / 0.22);
      sx = sy = 2.4 - p * 1.4;
    } else if (inAnim === 'bounce') {
      const p = easeOutBack((t - charNorm * inDur * 0.6) / 0.42);
      if (t < charNorm * inDur * 0.6) return { visible: false, progress: 0 };
      alpha = clamp01((t - charNorm * inDur * 0.6) / 0.15);
      sx = sy = p;
      dy = -Math.sin(clamp01((t - charNorm * inDur * 0.6) / 0.42) * Math.PI) * 32;
    } else if (inAnim === 'blurin') {
      const p = easeOutCubic((t - charNorm * inDur * 0.4) / (inDur * 0.6));
      if (p <= 0.01) return { visible: false, progress: 0 };
      alpha = p;
      sx = sy = 1.25 - p * 0.25;
    } else if (inAnim === 'flip3d') {
      const p = easeOutCubic((t - charNorm * inDur * 0.55) / (inDur * 0.45));
      if (p <= 0.01) return { visible: false, progress: 0 };
      alpha = p;
      sx = Math.max(0.05, Math.abs(Math.cos((1 - p) * Math.PI * 0.5)));
    } else if (inAnim === 'glitchdecode') {
      const appearT = charNorm * inDur * 0.7;
      if (t < appearT) return { visible: false, progress: 0 };
      const p = clamp01((t - appearT) / 0.38);
      if (p < 0.85 && !ch.isSpace) {
        const glyphs = '01#@$%&*アイウXYZ';
        displayChar = glyphs[Math.floor(t * 28 + ch.charIdx * 7) % glyphs.length];
      }
      alpha = p;
    } else if (inAnim === 'wavein') {
      const p = easeOutCubic((t - charNorm * inDur * 0.55) / (inDur * 0.45));
      if (p <= 0.01) return { visible: false, progress: 0 };
      alpha = p;
      dy = Math.sin((1 - p) * Math.PI * 1.5) * 44;
    } else if (inAnim === 'slashin') {
      const p = easeOutCubic((t - charNorm * inDur * 0.45) / (inDur * 0.4));
      if (p <= 0.01) return { visible: false, progress: 0 };
      alpha = p;
      dx = (1 - p) * -48;
      dy = (1 - p) * 26;
      rot = (1 - p) * -0.22;
    }

    // 2. EXIT PHASE
    const outAnim = state.outAnim || 'fadeout';
    let outProgress = 0;
    if (outDur > 0 && t > outStart) {
      outProgress = clamp01((t - outStart) / outDur);
      if (outAnim === 'fadeout' || outAnim === 'wither') {
        const p = easeOutCubic(outProgress);
        alpha *= (1 - p);
        dy -= p * (outAnim === 'wither' ? 18 : 6);
      } else if (outAnim === 'backspace') {
        const revNorm = 1 - charNorm;
        if (outProgress > revNorm * 0.92) return { visible: false, progress: 0, outProgress };
      } else if (outAnim === 'slidedown') {
        const p = easeOutCubic(outProgress);
        alpha *= (1 - p);
        dy += p * 60;
      } else if (outAnim === 'zoomout') {
        const p = easeOutCubic(outProgress);
        alpha *= (1 - p);
        sx *= (1 - p * 0.6);
        sy *= (1 - p * 0.6);
      } else if (outAnim === 'snapdust') {
        const p = easeOutCubic(clamp01((outProgress - charNorm * 0.4) / 0.6));
        alpha *= (1 - p);
        dx += p * 65;
        dy -= p * 35;
      } else if (outAnim === 'glitchout') {
        if (outProgress > 0.65) return { visible: false, progress: 0, outProgress };
        dx += (Math.sin(t * 95 + ch.charIdx) * 16) * outProgress;
        alpha *= (1 - outProgress);
      }
    }

    return {
      visible: alpha > 0.01,
      alpha: clamp01(alpha),
      dx, dy, sx, sy, rot,
      displayChar,
      progress: clamp01(t / Math.max(0.1, inDur)),
      outProgress
    };
  }

  function drawTimelineText(ctx, layout, palette, state, t, style) {
    ctx.save();
    ctx.font = layout.fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const glowPx = (state.glow || 0.6) * 24;
    let lastVisibleChar = null;
    let visibleCount = 0;

    for (let i = 0; i < layout.chars.length; i++) {
      const ch = layout.chars[i];
      const ev = evalCharTimeline(ch, layout.totalChars, layout.totalWords, t, state);
      if (!ev.visible) continue;

      visibleCount++;
      if (!ch.isSpace) lastVisibleChar = { x: ch.x + ev.dx, y: ch.y + ev.dy, right: ch.right + ev.dx, charIdx: ch.charIdx };

      ctx.save();
      ctx.translate(ch.x + ev.dx, ch.y + ev.dy);
      ctx.rotate(ev.rot);
      ctx.scale(ev.sx, ev.sy);
      ctx.globalAlpha = ev.alpha;

      if (style === '3d') {
        for (let d = 9; d > 0; d--) {
          ctx.fillStyle = d % 2 === 0 ? palette.primary : palette.secondary;
          ctx.globalAlpha = ev.alpha * (0.3 + (1 - d / 9) * 0.45);
          ctx.fillText(ev.displayChar, d * 1.2, d * 1.2);
        }
        ctx.globalAlpha = ev.alpha;
        ctx.fillStyle = palette.text;
        ctx.fillText(ev.displayChar, 0, 0);
      } else if (style === 'neon') {
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = glowPx * 1.4;
        ctx.lineWidth = Math.max(2, layout.fontSize * 0.036);
        ctx.strokeStyle = palette.primary;
        ctx.strokeText(ev.displayChar, 0, 0);
        ctx.fillStyle = palette.text;
        ctx.fillText(ev.displayChar, 0, 0);
      } else if (style === 'hollow-neon') {
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = glowPx * 1.6;
        ctx.lineWidth = Math.max(3, layout.fontSize * 0.044);
        ctx.strokeStyle = palette.primary;
        ctx.strokeText(ev.displayChar, 0, 0);
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(ev.displayChar, 0, 0);
      } else if (style === 'glitch') {
        const j = Math.sin(t * 28 + i) > 0.65 ? Math.sin(t * 97) * 7 : 0;
        ctx.fillStyle = palette.primary; ctx.fillText(ev.displayChar, -2.5 - j, 0);
        ctx.fillStyle = palette.secondary; ctx.fillText(ev.displayChar, 2.5 + j, 0);
        ctx.fillStyle = palette.text; ctx.fillText(ev.displayChar, 0, 0);
      } else if (style === 'cinema' || style === 'luxury') {
        const g = ctx.createLinearGradient(0, -layout.fontSize * 0.5, 0, layout.fontSize * 0.5);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.5, palette.secondary);
        g.addColorStop(1, palette.primary);
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = glowPx;
        ctx.fillStyle = g;
        ctx.fillText(ev.displayChar, 0, 0);
        ctx.lineWidth = Math.max(1, layout.fontSize * 0.015);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.strokeText(ev.displayChar, 0, 0);
      } else {
        if (glowPx > 1) {
          ctx.shadowColor = palette.primary;
          ctx.shadowBlur = glowPx * 0.5;
        }
        ctx.fillStyle = palette.text;
        ctx.fillText(ev.displayChar, 0, 0);
        if (style === 'anime') {
          ctx.lineWidth = Math.max(1.4, layout.fontSize * 0.022);
          ctx.strokeStyle = palette.primary;
          ctx.strokeText(ev.displayChar, 0, 0);
        }
      }
      ctx.restore();
    }

    // Blinking Typewriter Caret during typewriter entrance
    if (state.inAnim === 'typewriter' && lastVisibleChar && t < (state.inDuration || 1.8) + 0.4) {
      if (Math.floor(t * 6) % 2 === 0) {
        ctx.fillStyle = palette.primary;
        ctx.fillRect(lastVisibleChar.right + 4, lastVisibleChar.y - layout.fontSize * 0.42, 4, layout.fontSize * 0.84);
      }
    }

    ctx.restore();
    return {
      activeTarget: lastVisibleChar || { x: layout.bounds.minX, y: (layout.bounds.minY + layout.bounds.maxY) * 0.5 },
      visibleRatio: visibleCount / Math.max(1, layout.totalChars)
    };
  }

  function drawBackground(ctx, width, height, palette, bgMode, t) {
    if (bgMode === 'transparent') { ctx.clearRect(0, 0, width, height); return; }
    if (bgMode === 'greenscreen') { ctx.fillStyle = '#00ff00'; ctx.fillRect(0, 0, width, height); return; }
    if (bgMode === 'black') { ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, width, height); return; }

    const cx = width * (0.5 + Math.sin(t * 0.35) * 0.05);
    const cy = height * (0.48 + Math.cos(t * 0.28) * 0.04);
    const grad = ctx.createRadialGradient(cx, cy, width * 0.04, width * 0.5, height * 0.5, width * 0.78);
    grad.addColorStop(0, palette.bg2);
    grad.addColorStop(1, palette.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  /* ========================================================================
     WAVY ELASTIC SPIDER-MAN WEB STRAND HELPER (Real Sine-Wave Silk Physics!)
     ======================================================================== */
  function drawWavyWebStrand(ctx, x1, y1, x2, y2, t, waveAmp, freq, widthPx, alpha) {
    ctx.save();
    ctx.beginPath();
    const steps = 26;
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const envelope = Math.sin(f * Math.PI);
      const wave = Math.sin(f * freq - t * 14) * waveAmp * envelope;
      const px = x1 + dx * f + nx * wave;
      const py = y1 + dy * f + ny * wave;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    ctx.shadowColor = 'rgba(200,235,255,0.65)';
    ctx.shadowBlur = 6;
    ctx.lineWidth = widthPx;
    ctx.stroke();
    ctx.restore();
  }

  function drawLightningBolt(ctx, x1, y1, x2, y2, rng, color, widthPx) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const segs = 7;
    for (let s = 1; s < segs; s++) {
      const f = s / segs;
      ctx.lineTo(x1 + (x2 - x1) * f + (rng() - 0.5) * 26, y1 + (y2 - y1) * f + (rng() - 0.5) * 26);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.restore();
  }

  /* ========================================================================
     BOTANICAL FLOWERS — ART-GRADE HALF-FLORAL (CLEAN TEXT) & FULL FLORAL
     ======================================================================== */
  function drawFlowerHead(ctx, x, y, r, species, palette, angle) {
    if (r < 0.8) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const petalCount = species === 0 ? 7 : species === 1 ? 5 : species === 2 ? 8 : species === 4 ? 12 : 6;
    const isRose = species === 0 || species === 6 || species === 8;
    const isSakura = species === 1 || species === 3;
    const isSunflower = species === 4;

    for (let p = 0; p < petalCount; p++) {
      const a = (p / petalCount) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      if (isSakura) {
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-r * 0.48, -r * 0.45, -r * 0.35, -r * 1.15, -r * 0.08, -r * 1.0);
        ctx.lineTo(0, -r * 0.82);
        ctx.lineTo(r * 0.08, -r * 1.0);
        ctx.bezierCurveTo(r * 0.35, -r * 1.15, r * 0.48, -r * 0.45, 0, 0);
      } else if (isSunflower) {
        ctx.ellipse(0, -r * 0.65, r * 0.24, r * 0.62, 0, 0, Math.PI * 2);
      } else {
        ctx.ellipse(0, -r * 0.55, r * 0.44, r * 0.58, 0, 0, Math.PI * 2);
      }
      ctx.fillStyle = p % 2 === 0 ? palette.primary : palette.secondary;
      ctx.fill();
      ctx.restore();
    }

    if (isRose) {
      ctx.beginPath(); ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = palette.secondary; ctx.fill();
      ctx.beginPath(); ctx.strokeStyle = palette.primary; ctx.lineWidth = Math.max(1, r * 0.14);
      for (let s = 0; s < 14; s++) {
        const ang = s * 0.55, rad = (s / 14) * r * 0.4;
        if (s === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, r * (isSunflower ? 0.36 : 0.22), 0, Math.PI * 2);
      ctx.fillStyle = isSunflower ? '#3b1f0b' : '#fef08a'; ctx.fill();
    }
    ctx.restore();
  }

  function drawVeinedLeaf(ctx, x, y, len, angle, color) {
    if (len < 1.2) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -len * 0.4, len, 0);
    ctx.quadraticCurveTo(len * 0.45, len * 0.4, 0, 0);
    ctx.fillStyle = color;
    ctx.fill();
    // Delicate center vein
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(len * 0.85, 0); ctx.stroke();
    ctx.restore();
  }

  // ART-GRADE HALF FLORAL: Sculpted twin-corner botanical garlands + delicate ascender buds!
  // Keeps 80%+ of the letters razor-sharp and completely legible while looking like a luxury poster.
  function renderHalfFloral(ctx, width, height, sample, palette, state, t) {
    const rng = mulberry32(state.seed || 77);
    const b = sample.layout.bounds;
    const dur = Math.max(2, state.duration || 5);
    const outDur = state.outAnim === 'none' ? 0 : (state.outDuration || 0.9);
    const witherFactor = t > dur - outDur && state.outAnim === 'wither'
      ? 1 - easeOutCubic((t - (dur - outDur)) / Math.max(0.2, outDur))
      : 1;

    // 1. Draw sculpted twin S-curve corner botanical garlands behind the edges of the word
    const garlandGrow = easeOutCubic(t / 1.5) * witherFactor;
    if (garlandGrow > 0.02) {
      const anchors = [
        // Bottom-left graceful garland hugging the first letter
        { sx: b.minX + 12, sy: b.maxY - 6, ex: b.minX - 68, ey: b.minY + 14, dir: -1 },
        // Top-right graceful garland hugging the last letter
        { sx: b.maxX - 12, sy: b.minY + 8, ex: b.maxX + 68, ey: b.maxY - 12, dir: 1 }
      ];

      ctx.save();
      anchors.forEach((an, idx) => {
        const sway = Math.sin(t * 1.9 + idx * 2) * 8;
        const cx1 = an.sx + an.dir * 58;
        const cy1 = an.sy + (idx === 0 ? 36 : -36) + sway;
        const cx2 = an.ex - an.dir * 20;
        const cy2 = an.ey + (idx === 0 ? -24 : 24) - sway;

        // Draw curved vine stem proportionally to garlandGrow
        ctx.beginPath();
        const steps = 22;
        const maxStep = Math.floor(steps * garlandGrow);
        const vinePts = [];
        for (let s = 0; s <= maxStep; s++) {
          const u = s / steps;
          const m = 1 - u;
          const px = m * m * m * an.sx + 3 * m * m * u * cx1 + 3 * m * u * u * cx2 + u * u * u * an.ex;
          const py = m * m * m * an.sy + 3 * m * m * u * cy1 + 3 * m * u * u * cy2 + u * u * u * an.ey;
          vinePts.push({ x: px, y: py });
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Veined leaves & layered blooms placed cleanly along the outer curve (never covering text!)
        for (let k = 3; k < vinePts.length; k += 3) {
          const pt = vinePts[k];
          const prev = vinePts[k - 1];
          const tang = Math.atan2(pt.y - prev.y, pt.x - prev.x);
          const leafP = easeOutBack(clamp01((garlandGrow - k / steps * 0.5) * 1.8));
          drawVeinedLeaf(ctx, pt.x, pt.y, 18 * leafP, tang + 0.72, palette.accent);
          drawVeinedLeaf(ctx, pt.x, pt.y, 15 * leafP, tang - 0.72, palette.accent);
          if (k % 6 === 0) {
            drawFlowerHead(ctx, pt.x + Math.cos(tang + an.dir * 1.2) * 10, pt.y + Math.sin(tang + an.dir * 1.2) * 10, (11 + (k % 5)) * leafP, state.species, palette, tang + t * 0.2);
          }
        }
        if (vinePts.length > 4) {
          const tip = vinePts[vinePts.length - 1];
          drawFlowerHead(ctx, tip.x, tip.y, 17 * garlandGrow, state.species, palette, t * 0.25 * an.dir);
        }
      });
      ctx.restore();
    }

    // 2. Render crisp, 100%-readable 3-phase timeline typography ON TOP
    const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, 'default');

    // 3. Delicate tiny buds sprouting ONLY from the top tips of every 3rd visible letter!
    ctx.save();
    for (let i = 0; i < sample.layout.chars.length; i += 2) {
      const ch = sample.layout.chars[i];
      if (ch.isSpace) continue;
      const ev = evalCharTimeline(ch, sample.layout.totalChars, sample.layout.totalWords, t, state);
      if (!ev.visible) continue;
      const sprout = easeOutBack(clamp01(ev.alpha)) * witherFactor;
      const bx = ch.x + ev.dx;
      const by = ch.y - sample.layout.fontSize * 0.44 + ev.dy;
      const sway = Math.sin(t * 2.2 + i) * 5;

      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + sway, by - 12 * sprout, bx + sway * 1.3, by - 22 * sprout);
      ctx.stroke();

      drawVeinedLeaf(ctx, bx + sway * 0.5, by - 10 * sprout, 9 * sprout, -0.7, palette.accent);
      drawFlowerHead(ctx, bx + sway * 1.3, by - 22 * sprout, 7.5 * sprout, state.species, palette, t * 0.3 + i);
    }
    ctx.restore();

    // Soft floating petals
    for (let k = 0; k < 14; k++) {
      const px = ((rng() * width + t * (16 + rng() * 20)) % (width + 40)) - 20;
      const py = ((rng() * height + t * (12 + rng() * 18)) % (height + 40)) - 20;
      ctx.save(); ctx.translate(px, py); ctx.rotate(t * 1.2 + k);
      ctx.fillStyle = k % 2 === 0 ? palette.secondary : palette.primary;
      ctx.globalAlpha = 0.38;
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    return textInfo;
  }

  // FULL FLORAL GARDEN (Lush Type Garden stems & blooms synced to letter-by-letter typing!)
  function renderFloral(ctx, width, height, sample, palette, state, t) {
    const rng = mulberry32(state.seed || 101);
    const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, 'default');
    const b = sample.layout.bounds;
    const revealX = b.minX + (b.maxX - b.minX) * textInfo.visibleRatio + 20;
    const dur = Math.max(2, state.duration || 5);
    const outDur = state.outAnim === 'none' ? 0 : (state.outDuration || 0.9);
    const witherFactor = t > dur - outDur && state.outAnim === 'wither'
      ? 1 - easeOutCubic((t - (dur - outDur)) / Math.max(0.2, outDur))
      : 1;

    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(70 * (state.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));

    ctx.save();
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      if (p.x > revealX) continue;
      const grow = easeOutCubic((t - p.progress * (state.inDuration || 1.8) * 0.75) / 0.85) * witherFactor;
      if (grow <= 0.02) continue;

      const angle = Math.atan2(p.ny, p.nx) + (rng() - 0.5) * 0.8 + Math.sin(t * 2 + n) * 0.1;
      const stemLen = (24 + rng() * 48) * (sample.layout.fontSize / 120) * grow;
      const curveSign = rng() > 0.5 ? 1 : -1;
      const endX = p.x + Math.cos(angle) * stemLen;
      const endY = p.y + Math.sin(angle) * stemLen;
      const ctrlX = (p.x + endX) * 0.5 + Math.cos(angle + curveSign * 1.4) * stemLen * 0.34;
      const ctrlY = (p.y + endY) * 0.5 + Math.sin(angle + curveSign * 1.4) * stemLen * 0.34;

      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.strokeStyle = palette.accent; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.9; ctx.stroke();

      if (grow > 0.35) {
        const mx = 0.25 * p.x + 0.5 * ctrlX + 0.25 * endX;
        const my = 0.25 * p.y + 0.5 * ctrlY + 0.25 * endY;
        drawVeinedLeaf(ctx, mx, my, 12 * grow, angle + 0.75, palette.accent);
        drawVeinedLeaf(ctx, mx, my, 10 * grow, angle - 0.75, palette.accent);
      }
      if (grow > 0.45) {
        drawFlowerHead(ctx, endX, endY, (7 + rng() * 10) * easeOutBack((grow - 0.45) / 0.55), state.species, palette, angle + t * 0.2);
      }
    }
    ctx.restore();
  }

  /* ========================================================================
     MARVEL ENGINE — SYNCED DIRECTLY TO CARTOON AVATAR'S HAND!
     Spider-Man shoots multi-strand WAVY SILK WEBS from his wrist directly
     onto each letter as it gets written!
     ======================================================================== */
  function renderMarvel(ctx, width, height, sample, palette, state, t, avatarAnchor) {
    const sp = state.species % 10;
    const rng = mulberry32(state.seed || 3000);
    const b = sample.layout.bounds;
    const handX = avatarAnchor ? avatarAnchor.handX : 28;
    const handY = avatarAnchor ? avatarAnchor.handY : height * 0.52;

    if (sp === 0) {
      // SPIDER-MAN: Corner cobwebs + Live WAVY SILK WEB STRANDS shooting from Spider-Man's hand to write every letter!
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1.2;
      for (let r = 0; r < 6; r++) {
        const a = Math.PI - 0.1 - r * 0.24;
        ctx.beginPath(); ctx.moveTo(width, 0); ctx.lineTo(width + Math.cos(a) * 240, Math.sin(a) * 240); ctx.stroke();
      }
      for (let ring = 55; ring <= 220; ring += 45) {
        ctx.beginPath(); ctx.arc(width, 0, ring, Math.PI * 0.5, Math.PI); ctx.stroke();
      }
      ctx.restore();

      const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, 'default');
      const target = textInfo.activeTarget;

      // 3 simultaneous realistic WAVY silk web strands shooting straight from Spider-Man's wrist to the active letter!
      if (textInfo.visibleRatio > 0.02 && textInfo.visibleRatio < 0.99) {
        drawWavyWebStrand(ctx, handX, handY, target.x, target.y, t, 14, 16, 3.2, 0.95);
        drawWavyWebStrand(ctx, handX, handY, target.x - 8, target.y - 16, t + 0.4, 10, 20, 1.8, 0.72);
        drawWavyWebStrand(ctx, handX, handY, target.x + 6, target.y + 16, t + 0.8, 12, 18, 1.5, 0.65);
      }

      // Anchored silk web threads holding every written letter with realistic gentle wave sway!
      for (let i = 0; i < sample.layout.chars.length; i += 2) {
        const ch = sample.layout.chars[i];
        if (ch.isSpace) continue;
        const ev = evalCharTimeline(ch, sample.layout.totalChars, sample.layout.totalWords, t, state);
        if (!ev.visible) continue;
        drawWavyWebStrand(ctx, ch.x, 0, ch.x + ev.dx, ch.y - sample.layout.fontSize * 0.4 + ev.dy, t * 0.4 + i, 5, 10, 1.1, 0.35 * ev.alpha);
      }
      return;
    }

    if (sp === 1) {
      // IRON MAN: Cyan Arc HUD + Repulsor Laser Beam from Iron Man's palm welding each letter!
      const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, 'cinema');
      const target = textInfo.activeTarget;

      // JARVIS Corner Brackets
      ctx.save();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12;
      const pad = 30;
      const x1 = b.minX - pad, x2 = b.maxX + pad, y1 = b.minY - pad, y2 = b.maxY + pad;
      [[x1, y1, 1, 1], [x2, y1, -1, 1], [x1, y2, 1, -1], [x2, y2, -1, -1]].forEach(([x, y, dx, dy]) => {
        ctx.beginPath(); ctx.moveTo(x + dx * 26, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * 26); ctx.stroke();
      });

      // Active Cyan Repulsor Welding Beam from Iron Man's palm to active letter!
      if (textInfo.visibleRatio > 0.02 && textInfo.visibleRatio < 0.99) {
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(target.x, target.y); ctx.stroke();
        // Welding sparks at impact point
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8;
        for (let k = 0; k < 8; k++) {
          const a = rng() * Math.PI * 2, d = 10 + rng() * 26;
          ctx.beginPath(); ctx.moveTo(target.x, target.y); ctx.lineTo(target.x + Math.cos(a) * d, target.y + Math.sin(a) * d); ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }

    if (sp === 2) {
      // DOCTOR DOOM: Latverian Emerald Magic Beam from Gauntlet + Arcane Lightning
      const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, '3d');
      const target = textInfo.activeTarget;
      const frameRng = mulberry32(Math.floor(t * 16) * 773 + state.seed);
      drawLightningBolt(ctx, handX, handY, target.x, target.y, frameRng, '#4ade80', 3.2);
      drawLightningBolt(ctx, handX, handY, target.x, target.y - 18, frameRng, '#ffffff', 1.4);
      return;
    }

    if (sp === 3) {
      // THOR: Stormbreaker Lightning Strikes from Hammer/Sky onto Active Letters
      const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, 'neon');
      const target = textInfo.activeTarget;
      const frameRng = mulberry32(Math.floor(t * 18) * 911 + state.seed);
      drawLightningBolt(ctx, handX, handY, target.x, target.y, frameRng, '#38bdf8', 3.4);
      drawLightningBolt(ctx, target.x + (frameRng() - 0.5) * 90, 0, target.x, target.y, frameRng, '#ffffff', 2.0);
      return;
    }

    if (sp === 4) {
      // DOCTOR STRANGE: Spinning Orange Eldritch Spark Portal behind letters
      const cx = width / 2, cy = height / 2, r = Math.min(width, height) * 0.34;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.8);
      ctx.strokeStyle = '#f97316'; ctx.shadowColor = '#f97316'; ctx.shadowBlur = 20;
      ctx.lineWidth = 3; ctx.setLineDash([14, 8, 4, 8]);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      drawTimelineText(ctx, sample.layout, palette, state, t, 'cinema');
      return;
    }

    // Thanos / Black Panther / Deadpool
    drawTimelineText(ctx, sample.layout, palette, state, t, sp === 9 ? '3d' : 'cinema');
  }

  /* ========================================================================
     BOLLYWOOD, TOLLYWOOD, FOOTBALL, SPORTS, ANIME, HOLLYWOOD & PRO VFX
     ======================================================================== */
  function renderBollywood(ctx, width, height, sample, palette, state, t) {
    const sp = state.species % 10;
    const rng = mulberry32(state.seed || 4000);
    const cx = width / 2, cy = height / 2;

    if (sp === 0) {
      // SHAH RUKH KHAN: Golden Sunburst + Falling Rose Petals
      ctx.save();
      for (let r = 0; r < 14; r++) {
        const a = (r / 14) * Math.PI * 2 + t * 0.18;
        ctx.strokeStyle = palette.primary; ctx.lineWidth = 14; ctx.globalAlpha = 0.09;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * width * 0.6, cy + Math.sin(a) * height * 0.6); ctx.stroke();
      }
      ctx.restore();
      drawTimelineText(ctx, sample.layout, palette, state, t, 'cinema');
      for (let i = 0; i < 36; i++) {
        const px = (rng() * width + Math.sin(t * 2 + i) * 30 + width) % width;
        const py = ((rng() * height + t * (40 + rng() * 40)) % (height + 40)) - 20;
        ctx.save(); ctx.translate(px, py); ctx.rotate(t * 2 + i);
        ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#facc15'; ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      return;
    }
    if (sp === 3) { renderFire(ctx, width, height, sample, palette, state, t); return; }
    drawTimelineText(ctx, sample.layout, palette, state, t, sp === 1 || sp === 7 ? '3d' : 'cinema');
  }

  function renderTollywood(ctx, width, height, sample, palette, state, t) {
    const sp = state.species % 10;
    if (sp === 1 || sp === 2) { renderFire(ctx, width, height, sample, palette, state, t); return; }
    if (sp === 3) { renderWater(ctx, width, height, sample, palette, state, t); return; }
    if (sp === 4) { renderLuxury(ctx, width, height, sample, palette, state, t); return; }
    drawTimelineText(ctx, sample.layout, palette, state, t, '3d');
  }

  function renderFootball(ctx, width, height, sample, palette, state, t, avatarAnchor) {
    const sp = state.species % 10;
    const rng = mulberry32(state.seed || 7000);
    const cx = width / 2, cy = height / 2;

    if (sp === 0) {
      // RONALDO SIUUU Shockwaves
      ctx.save();
      for (let r = 0; r < 3; r++) {
        const p = (t * 0.9 + r * 0.33) % 1;
        ctx.strokeStyle = r % 2 === 0 ? '#facc15' : '#ffffff';
        ctx.lineWidth = (1 - p) * 8 + 1; ctx.globalAlpha = (1 - p) * 0.65;
        ctx.beginPath(); ctx.arc(cx, cy, p * width * 0.48, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      drawTimelineText(ctx, sample.layout, palette, state, t, '3d');
      return;
    }

    // MESSI / NEYMAR / BECKHAM: Glowing Football Curve Trail + World Cup Gold Confetti!
    const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, 'cinema');
    if (avatarAnchor && textInfo.visibleRatio < 0.98) {
      drawWavyWebStrand(ctx, avatarAnchor.handX, avatarAnchor.handY, textInfo.activeTarget.x, textInfo.activeTarget.y, t, 12, 8, 3.5, 0.75);
    }
    ctx.save();
    for (let i = 0; i < 56; i++) {
      const px = (rng() * width + Math.sin(t * 2.4 + i) * 28 + width) % width;
      const py = ((rng() * height + t * (55 + rng() * 65)) % (height + 40)) - 20;
      ctx.save(); ctx.translate(px, py); ctx.rotate(t * 3.5 + i);
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? palette.primary : palette.secondary;
      ctx.fillRect(-5, -2.5, 10, 5); ctx.restore();
    }
    ctx.restore();
  }

  function renderSports(ctx, width, height, sample, palette, state, t, avatarAnchor) {
    const rng = mulberry32(state.seed || 8000);
    // Stadium pyro fireworks & speed streaks
    ctx.save();
    for (let b = 0; b < 4; b++) {
      const bx = width * (0.2 + (b / 3) * 0.6), by = height * (0.22 + (b % 2) * 0.54);
      const prog = (t * 0.9 + b * 0.27) % 1;
      for (let r = 0; r < 12; r++) {
        const a = (r / 12) * Math.PI * 2;
        ctx.strokeStyle = b % 2 === 0 ? palette.secondary : palette.accent;
        ctx.lineWidth = 2.2 * (1 - prog); ctx.globalAlpha = (1 - prog) * 0.8;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a) * Math.max(0, prog * 100 - 20), by + Math.sin(a) * Math.max(0, prog * 100 - 20));
        ctx.lineTo(bx + Math.cos(a) * prog * 100, by + Math.sin(a) * prog * 100);
        ctx.stroke();
      }
    }
    ctx.restore();
    const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, '3d');
    if (avatarAnchor && textInfo.visibleRatio < 0.98) {
      ctx.save();
      ctx.strokeStyle = '#facc15'; ctx.shadowColor = '#f97316'; ctx.shadowBlur = 18; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(avatarAnchor.handX, avatarAnchor.handY); ctx.lineTo(textInfo.activeTarget.x, textInfo.activeTarget.y); ctx.stroke();
      ctx.restore();
    }
  }

  function renderAnime(ctx, width, height, sample, palette, state, t, avatarAnchor) {
    const rng = mulberry32(state.seed || 202);
    const cx = width / 2, cy = height / 2;
    ctx.save();
    for (let r = 0; r < 38; r++) {
      const a = (r / 38) * Math.PI * 2;
      ctx.strokeStyle = palette.primary; ctx.globalAlpha = 0.14;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 190, cy + Math.sin(a) * 190); ctx.lineTo(cx + Math.cos(a) * width, cy + Math.sin(a) * width); ctx.stroke();
    }
    ctx.restore();
    const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, 'anime');
    if (avatarAnchor && textInfo.visibleRatio < 0.98) {
      ctx.save();
      ctx.strokeStyle = '#ffffff'; ctx.shadowColor = palette.primary; ctx.shadowBlur = 20; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(avatarAnchor.handX, avatarAnchor.handY);
      ctx.quadraticCurveTo((avatarAnchor.handX + textInfo.activeTarget.x) * 0.5, textInfo.activeTarget.y - 48, textInfo.activeTarget.x, textInfo.activeTarget.y);
      ctx.stroke();
      ctx.restore();
    }
    for (let k = 0; k < 28; k++) {
      const sx = ((rng() * width + t * (70 + rng() * 80)) % (width + 80)) - 40;
      const sy = ((rng() * height + Math.sin(t * 3 + k) * 24 + t * 22) % (height + 80)) - 40;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 2.5 + k);
      ctx.fillStyle = k % 2 === 0 ? palette.secondary : '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }

  function renderHollywood(ctx, width, height, sample, palette, state, t, avatarAnchor) {
    const sp = state.species % 10;
    if (sp === 7) { renderGlitch(ctx, width, height, sample, palette, state, t); return; }
    if (sp === 9) { drawTimelineText(ctx, sample.layout, palette, state, t, 'hollow-neon'); return; }
    const cx = width / 2, cy = height / 2, r = Math.min(width, height) * 0.34;
    ctx.save();
    const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.18);
    halo.addColorStop(0, 'rgba(0,0,0,0)'); halo.addColorStop(0.55, palette.primary); halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo; ctx.globalAlpha = 0.42;
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const textInfo = drawTimelineText(ctx, sample.layout, palette, state, t, 'cinema');
    if (avatarAnchor && textInfo.visibleRatio < 0.98) {
      ctx.save();
      ctx.strokeStyle = palette.secondary; ctx.shadowColor = palette.primary; ctx.shadowBlur = 22; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(avatarAnchor.handX, avatarAnchor.handY); ctx.lineTo(textInfo.activeTarget.x, textInfo.activeTarget.y); ctx.stroke();
      ctx.restore();
    }
  }

  function renderNeon(ctx, w, h, s, p, st, t) {
    const b = s.layout.bounds;
    ctx.save();
    const glow = ctx.createRadialGradient((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, 20, (b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2, Math.max(w, h) * 0.4);
    glow.addColorStop(0, p.primary); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.16 + Math.sin(t * 9) * 0.04;
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    ctx.restore();
    drawTimelineText(ctx, s.layout, p, st, t, 'neon');
  }
  function renderKinetic3D(ctx, w, h, s, p, st, t) { drawTimelineText(ctx, s.layout, p, st, t, '3d'); }
  function renderMotion(ctx, w, h, s, p, st, t) {
    const b = s.layout.bounds;
    ctx.save(); ctx.strokeStyle = p.primary; ctx.lineWidth = 3;
    ctx.strokeRect(b.minX - 36, b.minY - 22, (b.maxX - b.minX + 72) * easeOutCubic(t / 0.8), b.maxY - b.minY + 44);
    ctx.restore();
    drawTimelineText(ctx, s.layout, p, st, t, 'default');
  }

  function renderFire(ctx, width, height, sample, palette, state, t) {
    const rng = mulberry32(state.seed || 404);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(80 * (state.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const life = (t * (1.2 + rng() * 0.8) + rng() * 5) % 1;
      const fx = p.x + Math.sin(t * 7 + n) * 12 * life;
      const fy = p.y - life * (70 + rng() * 50);
      const r = (1 - life) * (8 + rng() * 9);
      if (r <= 0.5) continue;
      const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.4, palette.secondary); grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad; ctx.globalAlpha = (1 - life) * 0.78;
      ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawTimelineText(ctx, sample.layout, palette, state, t, 'cinema');
  }

  function renderWater(ctx, width, height, sample, palette, state, t) {
    const rng = mulberry32(state.seed || 505);
    drawTimelineText(ctx, sample.layout, palette, state, t, 'default');
    const pts = sample.edgePoints;
    const stride = Math.max(1, Math.floor(pts.length / 60));
    ctx.save(); ctx.strokeStyle = palette.primary;
    for (let i = 0, n = 0; i < pts.length && n < 60; i += stride, n++) {
      const p = pts[i];
      ctx.globalAlpha = 0.65;
      ctx.beginPath(); ctx.arc(p.x + Math.sin(t * 3 + n) * 6, p.y - ((t * 40 + n * 13) % 55), 4 + rng() * 4, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function renderCosmic(ctx, w, h, s, p, st, t) {
    const rng = mulberry32(st.seed || 707);
    ctx.save();
    for (let i = 0; i < 64; i++) {
      const sx = rng() * w, sy = rng() * h;
      const tw = 0.3 + 0.7 * Math.abs(Math.sin(t * (1.5 + rng() * 2.5) + i));
      ctx.fillStyle = i % 3 === 0 ? p.primary : i % 3 === 1 ? p.secondary : '#ffffff';
      ctx.globalAlpha = tw * 0.85;
      ctx.beginPath(); ctx.arc(sx, sy, 1.2 + rng() * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawTimelineText(ctx, s.layout, p, st, t, 'cinema');
  }
  function renderGlitch(ctx, width, height, sample, palette, state, t) {
    const rng = mulberry32(state.seed || 808);
    ctx.save(); ctx.font = "600 15px 'JetBrains Mono', monospace";
    const chars = '01アイウエオTYPEBLOOM✦';
    for (let c = 0; c < 26; c++) {
      ctx.fillStyle = c % 2 === 0 ? palette.primary : palette.secondary; ctx.globalAlpha = 0.28;
      ctx.fillText(chars[(Math.floor(t * 10) + c) % chars.length], ((c + 0.5) / 26) * width, ((t * (90 + (c % 5) * 35) + rng() * height) % (height + 60)) - 30);
    }
    ctx.restore();
    drawTimelineText(ctx, sample.layout, palette, state, t, 'glitch');
  }
  function renderInk(ctx, w, h, s, p, st, t) {
    const rng = mulberry32(st.seed || 606);
    const pts = s.edgePoints;
    const stride = Math.max(1, Math.floor(pts.length / 45));
    ctx.save();
    for (let i = 0, n = 0; i < pts.length && n < 45; i += stride, n++) {
      const pt = pts[i];
      const rad = (8 + rng() * 18) * easeOutCubic(Math.min(1, t / 1.2));
      ctx.fillStyle = n % 2 === 0 ? p.primary : p.secondary;
      ctx.globalAlpha = 0.2;
      ctx.beginPath(); ctx.arc(pt.x + (rng() - 0.5) * 24, pt.y + (rng() - 0.5) * 24, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawTimelineText(ctx, s.layout, p, st, t, 'default');
  }
  function renderLuxury(ctx, w, h, s, p, st, t) {
    const rng = mulberry32(st.seed || 909);
    drawTimelineText(ctx, s.layout, p, st, t, 'luxury');
    ctx.save();
    for (let i = 0; i < 36; i++) {
      const gx = rng() * w;
      const gy = ((rng() * h - t * (22 + rng() * 28)) % h + h) % h;
      ctx.fillStyle = i % 2 === 0 ? '#fde047' : p.primary;
      ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 4 + i));
      ctx.beginPath(); ctx.arc(gx, gy, 1.5 + rng() * 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function renderElectric(ctx, w, h, s, p, st, t) {
    drawTimelineText(ctx, s.layout, p, st, t, 'neon');
    const pts = s.edgePoints;
    if (pts.length < 8) return;
    const rng = mulberry32(Math.floor(t * 18) * 977 + (st.seed || 11));
    for (let i = 0; i < 10; i++) {
      const a = pts[Math.floor(rng() * pts.length)], c = pts[Math.floor(rng() * pts.length)];
      if (Math.hypot(a.x - c.x, a.y - c.y) < w * 0.35) drawLightningBolt(ctx, a.x, a.y, c.x, c.y, rng, p.primary, 2);
    }
  }

  const ENGINE_MAP = {
    floral: renderFloral,
    half_floral: renderHalfFloral,
    marvel: renderMarvel,
    bollywood: renderBollywood,
    tollywood: renderTollywood,
    football: renderFootball,
    sports: renderSports,
    anime: renderAnime,
    hollywood: renderHollywood,
    neon: renderNeon,
    fire: renderFire,
    water: renderWater,
    cosmic: renderCosmic,
    kinetic3d: renderKinetic3D,
    glitch: renderGlitch,
    ink: renderInk,
    luxury: renderLuxury,
    electric: renderElectric,
    motion: renderMotion
  };

  function renderFrame(ctx, width, height, text, state, t) {
    const palette = global.TypeBloomCatalog.PALETTE_MAP[state.paletteId] || global.TypeBloomCatalog.PALETTES[0];
    const sample = global.TypeBloomSampler.sampleGlyphs(text, width, height, state.font, state.sizePct);

    drawBackground(ctx, width, height, palette, state.bgMode, t);

    // Draw Animated Cartoon Avatar first (if enabled) and pass live hand anchor to the engine!
    let avatarAnchor = null;
    if (state.showAvatar && state.avatar && state.avatar !== 'none' && global.TypeBloomAvatars) {
      avatarAnchor = global.TypeBloomAvatars.drawAvatar(ctx, width, height, state.avatar, state.avatarPose, t);
    }

    const engineFn = ENGINE_MAP[state.engine] || renderHalfFloral;
    engineFn(ctx, width, height, sample, palette, state, t * (state.speed || 1), avatarAnchor);
  }

  global.TypeBloomEngines = {
    renderFrame,
    ENGINE_MAP
  };
})(typeof window !== 'undefined' ? window : globalThis);
