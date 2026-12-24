/* ==========================================================================
   TypeBloom Studio — Character-Specific & Half/Full Floral Procedural Engines
   Every individual character, actor, hero & athlete (species 0..9) has its
   own distinct procedural effect directly attached to the typed letters:
   - Spider-Man shoots silk webs from corners that stitch & write the text!
   - Iron Man builds letters with Arc Reactor HUD & laser-welding sparks!
   - Doctor Doom wraps text in Latverian emerald runes & arcane lightning!
   - Full Floral & Half Floral (clean readable text with subtle edge blooms!)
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

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - clamp01(x), 3);
  }

  function easeOutBack(x) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const t = clamp01(x);
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function computeMotion(motion, t, itemProgress, idx) {
    const cycle = t % 5.0;
    let grow = 1;
    let sway = Math.sin(t * 2.1 + idx * 0.6) * 0.08;
    let offsetX = 0;
    let offsetY = 0;
    let scale = 1;
    let alpha = 1;

    switch (motion) {
      case 'grow':
        grow = easeOutCubic((t - itemProgress * 1.0) / 1.3);
        sway = Math.sin(t * 1.8 + idx * 0.7) * 0.1;
        break;
      case 'breathe':
        grow = easeOutCubic((t - itemProgress * 0.5) / 1.0);
        scale = 0.93 + Math.sin(t * 2.4 + itemProgress * 4.0) * 0.11;
        sway = Math.sin(t * 1.6 + idx) * 0.11;
        break;
      case 'gust':
        grow = easeOutCubic(t / 1.1);
        sway = Math.sin(t * 3.8 - itemProgress * 5.0) * 0.32 + 0.12;
        offsetX = Math.sin(t * 2.5 - itemProgress * 4.0) * 9;
        break;
      case 'slash': {
        const p = easeOutCubic((t - itemProgress * 0.45) / 0.45);
        grow = p;
        offsetX = (1 - p) * -42;
        offsetY = (1 - p) * 20;
        scale = 0.65 + p * 0.35;
        break;
      }
      case 'wave':
        grow = easeOutCubic(t / 1.0);
        offsetY = Math.sin(t * 3.5 - itemProgress * 6.5) * 13;
        sway = Math.cos(t * 3.5 - itemProgress * 6.5) * 0.15;
        break;
      case 'orbit':
        grow = easeOutCubic(t / 1.1);
        offsetX = Math.cos(t * 2.2 + idx * 0.9) * 7;
        offsetY = Math.sin(t * 2.2 + idx * 0.9) * 7;
        break;
      case 'scatter': {
        const s = easeOutBack((t - itemProgress * 0.4) / 1.2);
        grow = clamp01(t / 0.9);
        const angle = idx * 2.39996;
        const dist = (1 - clamp01(s)) * 110;
        offsetX = Math.cos(angle) * dist;
        offsetY = Math.sin(angle) * dist;
        break;
      }
      case 'pulse':
        grow = easeOutCubic(t / 0.9);
        scale = 1 + Math.pow(Math.max(0, Math.sin(t * 4.2 - itemProgress * 2.5)), 4) * 0.28;
        break;
      case 'vortex': {
        const p = easeOutCubic(t / 1.3);
        grow = p;
        const a = (1 - p) * 3.5 + idx * 0.5;
        offsetX = Math.cos(a) * (1 - p) * 85;
        offsetY = Math.sin(a) * (1 - p) * 85;
        break;
      }
      case 'cascade': {
        const p = easeOutCubic((t - itemProgress * 1.3) / 0.85);
        grow = p;
        offsetY = (1 - p) * -50;
        break;
      }
      case 'typegrow':
        grow = easeOutCubic((t - itemProgress * 1.8) / 0.7);
        alpha = clamp01((t - itemProgress * 1.8) / 0.35);
        break;
      case 'wither': {
        if (cycle < 2.8) grow = easeOutCubic((cycle - itemProgress * 0.9) / 1.2);
        else grow = 1 - easeOutCubic((cycle - 2.8 - itemProgress * 0.6) / 1.3);
        sway = Math.sin(t * 2.0 + idx) * 0.12;
        break;
      }
      default:
        grow = easeOutCubic((t - itemProgress * 0.9) / 1.2);
    }

    return { grow: clamp01(grow), sway, offsetX, offsetY, scale, alpha: clamp01(alpha) };
  }

  function drawBackground(ctx, width, height, palette, bgMode, engineId, t) {
    if (bgMode === 'transparent') {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    if (bgMode === 'greenscreen') {
      ctx.fillStyle = '#00ff00';
      ctx.fillRect(0, 0, width, height);
      return;
    }
    if (bgMode === 'black') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
      return;
    }

    const cx = width * (0.5 + Math.sin(t * 0.35) * 0.05);
    const cy = height * (0.48 + Math.cos(t * 0.28) * 0.04);
    const grad = ctx.createRadialGradient(cx, cy, width * 0.04, width * 0.5, height * 0.5, width * 0.78);
    grad.addColorStop(0, palette.bg2);
    grad.addColorStop(1, palette.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawBaseText(ctx, layout, palette, opts, t, style, revealClipX) {
    ctx.save();
    if (typeof revealClipX === 'number') {
      ctx.beginPath();
      ctx.rect(0, 0, revealClipX, 9999);
      ctx.clip();
    }

    ctx.font = layout.fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const glowPx = (opts.glow || 0.6) * 26;
    const motion = opts.motion;

    for (let i = 0; i < layout.lines.length; i++) {
      const l = layout.lines[i];
      const m = computeMotion(motion, t, i * 0.18, i);

      ctx.save();
      ctx.translate(l.x + m.offsetX * 0.3, l.y + m.offsetY * 0.3);
      ctx.scale(m.scale, m.scale);
      ctx.globalAlpha = Math.max(0.2, m.alpha * (0.4 + 0.6 * m.grow));

      if (style === '3d') {
        const depth = 11;
        for (let d = depth; d > 0; d--) {
          ctx.fillStyle = d % 2 === 0 ? palette.primary : palette.secondary;
          ctx.globalAlpha = 0.28 + (1 - d / depth) * 0.45;
          ctx.fillText(l.text, d * 1.25, d * 1.25);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = palette.text;
        ctx.fillText(l.text, 0, 0);
      } else if (style === 'neon') {
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = glowPx * 1.5;
        ctx.lineWidth = Math.max(2, layout.fontSize * 0.038);
        ctx.strokeStyle = palette.primary;
        ctx.strokeText(l.text, 0, 0);
        ctx.shadowColor = palette.secondary;
        ctx.shadowBlur = glowPx * 0.5;
        ctx.fillStyle = palette.text;
        ctx.fillText(l.text, 0, 0);
      } else if (style === 'hollow-neon') {
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = glowPx * 1.8;
        ctx.lineWidth = Math.max(3, layout.fontSize * 0.045);
        ctx.strokeStyle = palette.primary;
        ctx.strokeText(l.text, 0, 0);
        ctx.lineWidth = Math.max(1.2, layout.fontSize * 0.014);
        ctx.strokeStyle = '#ffffff';
        ctx.strokeText(l.text, 0, 0);
      } else if (style === 'glitch') {
        const jitter = Math.sin(t * 28 + i) > 0.65 ? Math.sin(t * 97) * 9 : 0;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = palette.primary;
        ctx.fillText(l.text, -3 - jitter, 0);
        ctx.fillStyle = palette.secondary;
        ctx.fillText(l.text, 3 + jitter, 0);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = palette.text;
        ctx.fillText(l.text, 0, 0);
      } else if (style === 'cinema' || style === 'luxury') {
        const g = ctx.createLinearGradient(-l.width / 2, -layout.fontSize / 2, l.width / 2, layout.fontSize / 2);
        const shimmer = (Math.sin(t * 2.2) + 1) * 0.5;
        g.addColorStop(0, palette.primary);
        g.addColorStop(clamp01(shimmer * 0.65 + 0.18), '#ffffff');
        g.addColorStop(1, palette.secondary);
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = glowPx;
        ctx.fillStyle = g;
        ctx.fillText(l.text, 0, 0);
        ctx.lineWidth = Math.max(1.1, layout.fontSize * 0.016);
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.strokeText(l.text, 0, 0);
      } else {
        if (glowPx > 1) {
          ctx.shadowColor = palette.primary;
          ctx.shadowBlur = glowPx * 0.55;
        }
        ctx.fillStyle = palette.text;
        ctx.fillText(l.text, 0, 0);
        if (style === 'anime') {
          ctx.lineWidth = Math.max(1.5, layout.fontSize * 0.024);
          ctx.strokeStyle = palette.primary;
          ctx.strokeText(l.text, 0, 0);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawLightningBolt(ctx, x1, y1, x2, y2, rng, color, widthPx) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const segs = 7;
    for (let s = 1; s < segs; s++) {
      const f = s / segs;
      ctx.lineTo(
        x1 + (x2 - x1) * f + (rng() - 0.5) * 28,
        y1 + (y2 - y1) * f + (rng() - 0.5) * 28
      );
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.stroke();
    ctx.restore();
  }

  /* ========================================================================
     1 & 2. FULL FLORAL & HALF-FLORAL (CLEAN TEXT) ENGINES
     ======================================================================== */
  function drawFlowerHead(ctx, x, y, r, species, palette, angle) {
    if (r < 0.8) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const petalCount = species === 0 ? 7 : species === 1 ? 5 : species === 2 ? 8 : species === 4 ? 12 : 6;
    const isRose = species === 0 || species === 6 || species === 9;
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
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
      ctx.fillStyle = palette.secondary;
      ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = palette.primary;
      ctx.lineWidth = Math.max(1, r * 0.14);
      for (let s = 0; s < 14; s++) {
        const ang = s * 0.55;
        const rad = (s / 14) * r * 0.42;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r * (isSunflower ? 0.38 : 0.22), 0, Math.PI * 2);
      ctx.fillStyle = isSunflower ? '#3b1f0b' : '#fef08a';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLeaf(ctx, x, y, len, angle, color) {
    if (len < 1) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -len * 0.38, len, 0);
    ctx.quadraticCurveTo(len * 0.45, len * 0.38, 0, 0);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function renderFloralCore(ctx, width, height, sample, palette, opts, t, isHalf) {
    const rng = mulberry32(opts.seed || 101);
    const b = sample.layout.bounds;
    const midY = (b.minY + b.maxY) * 0.5;

    // For Half Floral: keep only outer top/bottom-corner points so the letters stay crystal clear!
    let pts = sample.edgePoints;
    if (isHalf) {
      pts = pts.filter((p) => {
        const nearTop = p.y < b.minY + (b.maxY - b.minY) * 0.26 && p.ny < -0.15;
        const nearCorners = (p.progress < 0.22 || p.progress > 0.78) && Math.abs(p.nx) > 0.25;
        const nearBottomEdge = p.y > midY + (b.maxY - b.minY) * 0.28 && p.ny > 0.25 && (p.progress < 0.35 || p.progress > 0.65);
        return nearTop || nearCorners || nearBottomEdge;
      });
      if (pts.length < 8) pts = sample.edgePoints;
    }

    const baseCount = isHalf ? 26 : 72;
    const count = Math.min(pts.length, Math.round(baseCount * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));

    // In Half Floral, draw stems behind the crisp letters so letters are 100% readable!
    if (!isHalf) drawBaseText(ctx, sample.layout, palette, opts, t, 'default');

    ctx.save();
    if (opts.glow > 0.2) {
      ctx.shadowColor = palette.primary;
      ctx.shadowBlur = opts.glow * 12;
    }

    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const m = computeMotion(opts.motion, t, p.progress, n);
      if (m.grow <= 0.02) continue;

      const baseAngle = Math.atan2(p.ny, p.nx) + (rng() - 0.5) * 0.7;
      const stemLen = (isHalf ? (24 + rng() * 44) : (26 + rng() * 54)) * (sample.layout.fontSize / 120) * m.grow * m.scale;
      const curveSign = rng() > 0.5 ? 1 : -1;
      const angle = baseAngle + m.sway;

      const startX = p.x + m.offsetX * 0.35;
      const startY = p.y + m.offsetY * 0.35;
      const endX = startX + Math.cos(angle) * stemLen;
      const endY = startY + Math.sin(angle) * stemLen;
      const ctrlX = (startX + endX) * 0.5 + Math.cos(angle + curveSign * 1.4) * stemLen * 0.34;
      const ctrlY = (startY + endY) * 0.5 + Math.sin(angle + curveSign * 1.4) * stemLen * 0.34;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = Math.max(1.2, (isHalf ? 2.1 : 2.6) * (1 - (n % 3) * 0.14));
      ctx.globalAlpha = 0.92 * m.alpha;
      ctx.stroke();

      if (m.grow > 0.35) {
        const leafScale = clamp01((m.grow - 0.35) / 0.45);
        const mx = 0.25 * startX + 0.5 * ctrlX + 0.25 * endX;
        const my = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY;
        const leafLen = (9 + rng() * 10) * leafScale * (sample.layout.fontSize / 120);
        drawLeaf(ctx, mx, my, leafLen, angle + 0.75, palette.accent);
        drawLeaf(ctx, mx, my, leafLen * 0.85, angle - 0.75, palette.accent);
      }

      if (m.grow > 0.42) {
        const bloomP = easeOutBack((m.grow - 0.42) / 0.58);
        const flowerR = (isHalf ? (6 + rng() * 9) : (7 + rng() * 11)) * bloomP * (sample.layout.fontSize / 115);
        drawFlowerHead(ctx, endX, endY, flowerR, opts.species, palette, angle + t * 0.25 * curveSign);
      }
    }
    ctx.restore();

    if (isHalf) drawBaseText(ctx, sample.layout, palette, opts, t, 'default');

    // Drifting ambient petals
    const petalCount = Math.round((isHalf ? 16 : 28) * (opts.density || 1));
    ctx.save();
    for (let k = 0; k < petalCount; k++) {
      const px = ((rng() * width + t * (18 + rng() * 28)) % (width + 60)) - 30;
      const py = ((rng() * height + t * (14 + rng() * 22) + Math.sin(t * 2 + k) * 18) % (height + 60)) - 30;
      const pr = 3 + rng() * 4.5;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 1.4 + k);
      ctx.globalAlpha = 0.42 + Math.sin(t * 3 + k) * 0.22;
      ctx.fillStyle = k % 2 === 0 ? palette.secondary : palette.primary;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr, pr * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function renderFloral(ctx, w, h, s, p, o, t) { renderFloralCore(ctx, w, h, s, p, o, t, false); }
  function renderHalfFloral(ctx, w, h, s, p, o, t) { renderFloralCore(ctx, w, h, s, p, o, t, true); }

  /* ========================================================================
     3. MARVEL HEROES & VILLAINS — 10 TOTALLY DISTINCT CHARACTER ENGINES!
     0: Spider-Man (shoots silk webs from corners that write & stitch the text!)
     1: Iron Man (Arc Reactor + JARVIS HUD brackets + laser-weld sparks!)
     2: Doctor Doom (Latverian emerald runes + green arcane lightning + smoke!)
     3: Thor (Sky-to-letter Mjolnir/Stormbreaker lightning strikes!)
     4: Doctor Strange (Spinning orange Eldritch spark portal mandalas!)
     5: Thanos (6 Infinity Stone orbs + Snap dust disintegration/reform!)
     6: Black Panther (Vibranium purple triple claw-slashes + kinetic pulse!)
     7: Scarlet Witch (Swirling crimson Chaos Magic hex tendrils & hex grid!)
     8: Loki (Golden-emerald TVA branching timelines & green illusion doubles!)
     9: Deadpool (Crossed katana slashes + comic halftone dots & ink burst!)
     ======================================================================== */
  function renderMarvel(ctx, width, height, sample, palette, opts, t) {
    const sp = opts.species % 10;
    const rng = mulberry32(opts.seed || 3000);
    const pts = sample.edgePoints;
    const b = sample.layout.bounds;
    const cx = width / 2;
    const cy = height / 2;

    if (sp === 0) {
      // SPIDER-MAN: Shoots animated white silk web strands from corners that stitch & write the text left-to-right!
      const writeProg = easeOutCubic(t / 2.0);
      const revealX = b.minX - 20 + (b.maxX - b.minX + 60) * writeProg;

      // Draw corner radial spiderwebs
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      const corners = [[0, 0], [width, 0]];
      for (const [ox, oy] of corners) {
        const dir = ox === 0 ? 1 : -1;
        for (let r = 0; r < 7; r++) {
          const ang = (ox === 0 ? 0.1 : Math.PI - 0.1) + dir * (r * 0.21);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + Math.cos(ang) * 230, oy + Math.sin(ang) * 230);
          ctx.stroke();
        }
        for (let ring = 45; ring <= 210; ring += 42) {
          ctx.beginPath();
          ctx.arc(ox, oy, ring, ox === 0 ? 0 : Math.PI * 0.5, ox === 0 ? Math.PI * 0.5 : Math.PI);
          ctx.stroke();
        }
      }

      // Active web-shooter lines firing from top corners to the live writing edge of the letters!
      const sorted = pts.filter((p) => p.x <= revealX);
      const webCount = Math.min(sorted.length, Math.round(36 * (opts.density || 1)));
      const stride = Math.max(1, Math.floor(sorted.length / Math.max(1, webCount)));

      for (let i = 0, n = 0; i < sorted.length && n < webCount; i += stride, n++) {
        const p = sorted[i];
        const shooterX = n % 2 === 0 ? 0 : width;
        const shooterY = n % 3 === 0 ? 0 : height * 0.22;
        const sway = Math.sin(t * 3 + n) * 8;
        ctx.beginPath();
        ctx.moveTo(shooterX, shooterY);
        ctx.quadraticCurveTo((shooterX + p.x) * 0.5, (shooterY + p.y) * 0.5 + sway, p.x, p.y);
        ctx.strokeStyle = n % 4 === 0 ? palette.primary : 'rgba(255,255,255,0.55)';
        ctx.lineWidth = n % 4 === 0 ? 1.8 : 1.1;
        ctx.stroke();

        // Silk anchor droplet on letter edge
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live web-shooting tip beam at the exact writing cursor!
      if (writeProg < 0.99 && sorted.length > 0) {
        const tip = sorted[sorted.length - 1];
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.2;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(0, height * 0.15);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();
      }
      ctx.restore();

      drawBaseText(ctx, sample.layout, palette, opts, t, 'default', revealX);
      return;
    }

    if (sp === 1) {
      // IRON MAN: Cyan Arc Reactor Core + Rotating JARVIS HUD Brackets + Laser-Weld Letter Trace
      const open = easeOutCubic(t / 1.0);
      ctx.save();
      ctx.translate(cx, cy);
      const r = Math.min(width, height) * 0.34 * open;
      ctx.strokeStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

      // Rotating segmented HUD ticks
      ctx.rotate(t * 0.8);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (r * 0.84), Math.sin(a) * (r * 0.84));
        ctx.lineTo(Math.cos(a) * (r * 0.96), Math.sin(a) * (r * 0.96));
        ctx.stroke();
      }
      ctx.restore();

      // Corner HUD targeting brackets around text bounds
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      const pad = 34;
      const x1 = b.minX - pad, x2 = b.maxX + pad, y1 = b.minY - pad, y2 = b.maxY + pad;
      const len = 28;
      [[x1, y1, 1, 1], [x2, y1, -1, 1], [x1, y2, 1, -1], [x2, y2, -1, -1]].forEach(([x, y, dx, dy]) => {
        ctx.beginPath(); ctx.moveTo(x + dx * len, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * len); ctx.stroke();
      });
      ctx.restore();

      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');

      // Laser-welding repulsor sparks tracing letter contours
      const idx = Math.floor((t * 140) % Math.max(1, pts.length));
      if (pts[idx]) {
        const p = pts[idx];
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 16;
        for (let k = 0; k < 10; k++) {
          const a = rng() * Math.PI * 2;
          const d = 8 + rng() * 26;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); ctx.stroke();
        }
        ctx.restore();
      }
      return;
    }

    if (sp === 2) {
      // DOCTOR DOOM: Latverian Emerald Mystic Smoke + Green Arcane Lightning + Orbiting Runes
      ctx.save();
      const clouds = Math.round(36 * (opts.density || 1));
      for (let i = 0; i < clouds; i++) {
        const x = b.minX + rng() * (b.maxX - b.minX);
        const y = b.maxY - ((t * 50 + rng() * 140) % 160);
        const r = 24 + rng() * 34;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(16,185,129,0.28)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      drawBaseText(ctx, sample.layout, palette, opts, t, '3d');

      // Green arcane lightning cracking between letter edges
      const frameRng = mulberry32(Math.floor(t * 14) * 773 + opts.seed);
      for (let k = 0; k < 7; k++) {
        if (pts.length < 4) break;
        const p1 = pts[Math.floor(frameRng() * pts.length)];
        const p2 = pts[Math.floor(frameRng() * pts.length)];
        if (Math.hypot(p1.x - p2.x, p1.y - p2.y) < width * 0.32) {
          drawLightningBolt(ctx, p1.x, p1.y, p2.x, p2.y, frameRng, '#4ade80', 2.2);
        }
      }
      return;
    }

    if (sp === 3) {
      // THOR: Sky-to-Letter Stormbreaker/Mjolnir Thunder Strikes!
      drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
      const frameRng = mulberry32(Math.floor(t * 16) * 911 + opts.seed);
      const strikes = Math.round(6 * (opts.density || 1));
      for (let k = 0; k < strikes; k++) {
        if (!pts.length) break;
        const target = pts[Math.floor(frameRng() * pts.length)];
        drawLightningBolt(ctx, target.x + (frameRng() - 0.5) * 140, 0, target.x, target.y, frameRng, '#7dd3fc', 2.8);
        drawLightningBolt(ctx, target.x + (frameRng() - 0.5) * 80, 0, target.x, target.y, frameRng, '#ffffff', 1.3);
      }
      return;
    }

    if (sp === 4) {
      // DOCTOR STRANGE: Spinning Orange Eldritch Spark Portals
      const baseR = Math.min(width, height) * 0.35;
      const open = easeOutCubic(t / 1.1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 22;
      ctx.rotate(t * 0.7);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.setLineDash([16, 8, 4, 8]);
      ctx.beginPath(); ctx.arc(0, 0, baseR * open, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      const sparks = Math.round(52 * (opts.density || 1));
      for (let i = 0; i < sparks; i++) {
        const a = (i / sparks) * Math.PI * 2 + t * 2.1;
        const spread = (t * 1.4 + i * 0.37) % 1;
        const r = baseR * open + spread * 34;
        const sx = Math.cos(a) * r, sy = Math.sin(a) * r;
        ctx.strokeStyle = i % 2 === 0 ? '#fde047' : '#f97316';
        ctx.lineWidth = 2.2 * (1 - spread);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - Math.sin(a) * 18, sy + Math.cos(a) * 18); ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      return;
    }

    if (sp === 5) {
      // THANOS: 6 Infinity Stones Orbiting + Snap Dust Drift off Letter Edges
      const stones = ['#a855f7', '#3b82f6', '#ef4444', '#f97316', '#22c55e', '#facc15'];
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      ctx.save();
      for (let s = 0; s < 6; s++) {
        const a = t * 1.4 + (s / 6) * Math.PI * 2;
        const sx = cx + Math.cos(a) * (width * 0.32);
        const sy = cy + Math.sin(a) * (height * 0.28);
        ctx.fillStyle = stones[s];
        ctx.shadowColor = stones[s];
        ctx.shadowBlur = 22;
        ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill();
      }
      // Snap ash drifting rightwards from letter edges
      const dust = Math.min(pts.length, Math.round(70 * (opts.density || 1)));
      const stride = Math.max(1, Math.floor(pts.length / Math.max(1, dust)));
      for (let i = 0, n = 0; i < pts.length && n < dust; i += stride, n++) {
        const p = pts[i];
        const life = (t * 0.9 + rng()) % 1;
        ctx.fillStyle = stones[n % 6];
        ctx.globalAlpha = (1 - life) * 0.85;
        ctx.fillRect(p.x + life * 95, p.y - life * 45 + Math.sin(t * 4 + n) * 8, 3.2, 3.2);
      }
      ctx.restore();
      return;
    }

    if (sp === 6) {
      // BLACK PANTHER: Triple Vibranium Purple Claw Slashes + Kinetic Pulse
      drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
      const slashP = easeOutCubic((t % 2.2) / 0.7);
      ctx.save();
      ctx.strokeStyle = '#c084fc';
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 22;
      for (let claw = -1; claw <= 1; claw++) {
        const off = claw * 28;
        ctx.lineWidth = (1 - slashP * 0.5) * 8;
        ctx.beginPath();
        ctx.moveTo(width * 0.18 + off, height * 0.78);
        ctx.lineTo(width * 0.18 + off + width * 0.62 * slashP, height * 0.78 - height * 0.56 * slashP);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (sp === 7) {
      // SCARLET WITCH: Crimson Chaos Magic Hex Tendrils around Letter Edges
      const count = Math.min(pts.length, Math.round(58 * (opts.density || 1)));
      const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
      ctx.save();
      ctx.strokeStyle = '#ff1e42';
      ctx.shadowColor = '#ff1e42';
      ctx.shadowBlur = 18;
      for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
        const p = pts[i];
        const ang = t * 2.6 + n;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.bezierCurveTo(p.x + Math.cos(ang) * 35, p.y + Math.sin(ang) * 35, p.x - Math.sin(ang) * 45, p.y + Math.cos(ang) * 45, p.x + p.nx * 55, p.y + p.ny * 55);
        ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
      return;
    }

    if (sp === 8) {
      // LOKI: Sacred Timeline Branching Golden-Green Streams + Illusion Echo
      ctx.save();
      for (let br = -3; br <= 3; br++) {
        ctx.beginPath();
        ctx.moveTo(0, cy);
        ctx.bezierCurveTo(width * 0.35, cy, width * 0.6, cy + br * 45 * Math.sin(t + br), width, cy + br * 65);
        ctx.strokeStyle = br === 0 ? '#facc15' : '#10b981';
        ctx.lineWidth = br === 0 ? 3 : 1.5;
        ctx.globalAlpha = 0.55;
        ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'glitch');
      return;
    }

    // sp === 9: DEADPOOL — Crossed Katana Slashes + Comic Halftone Dots & Ink Splatter
    ctx.save();
    ctx.fillStyle = 'rgba(239,68,68,0.16)';
    for (let x = 24; x < width; x += 38) {
      for (let y = 24; y < height; y += 38) {
        const r = 2 + Math.abs(Math.sin(t * 2 + x * 0.01)) * 3;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
    const spP = easeOutCubic((t % 2.0) / 0.55);
    ctx.save();
    ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 20;
    ctx.lineWidth = 6 * (1 - spP * 0.4);
    ctx.beginPath(); ctx.moveTo(width * 0.2, height * 0.2); ctx.lineTo(width * 0.2 + width * 0.6 * spP, height * 0.2 + height * 0.6 * spP); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(width * 0.8, height * 0.2); ctx.lineTo(width * 0.8 - width * 0.6 * spP, height * 0.2 + height * 0.6 * spP); ctx.stroke();
    ctx.restore();
  }

  /* ========================================================================
     4. BOLLYWOOD STARS — 10 DISTINCT ACTOR-SPECIFIC SIGNATURE EFFECTS!
     ======================================================================== */
  function renderBollywood(ctx, width, height, sample, palette, opts, t) {
    const sp = opts.species % 10;
    const rng = mulberry32(opts.seed || 4000);
    const pts = sample.edgePoints;
    const cx = width / 2;
    const cy = height / 2;

    if (sp === 0) {
      // SHAH RUKH KHAN: Golden Outstretched-Arms Sunburst + Floating Rose Petals
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let r = 0; r < 18; r++) {
        const a = (r / 18) * Math.PI * 2 + t * 0.2;
        const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * width * 0.55, cy + Math.sin(a) * height * 0.55);
        g.addColorStop(0, palette.primary);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 18;
        ctx.globalAlpha = 0.14;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * width * 0.6, cy + Math.sin(a) * height * 0.6); ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      // Floating rose petals
      for (let i = 0; i < 42; i++) {
        const px = (rng() * width + Math.sin(t * 2 + i) * 35 + width) % width;
        const py = ((rng() * height + t * (38 + rng() * 42)) % (height + 40)) - 20;
        ctx.save();
        ctx.translate(px, py); ctx.rotate(t * 2 + i);
        ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#facc15';
        ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      return;
    }

    if (sp === 1) {
      // SALMAN KHAN: Iconic Turquoise Bracelet Glint + Heavy Steel Shockwave
      const p = (t * 0.8) % 1;
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = (1 - p) * 10 + 1;
      ctx.globalAlpha = (1 - p) * 0.7;
      ctx.beginPath(); ctx.arc(cx, cy, p * width * 0.48, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
      // Sweeping metallic glint bar
      const gx = ((t * 420) % (width + 240)) - 120;
      ctx.save();
      ctx.strokeStyle = '#7dd3fc';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 24;
      ctx.lineWidth = 5;
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.moveTo(gx - 50, height * 0.2); ctx.lineTo(gx + 50, height * 0.8); ctx.stroke();
      ctx.restore();
      return;
    }

    if (sp === 2) {
      // HRITHIK ROSHAN: Sleek Aerodynamic Silver-Blue Kinetic Wind Ribbons
      ctx.save();
      for (let w = 0; w < 9; w++) {
        const y = height * (0.2 + w * 0.075);
        ctx.beginPath();
        for (let x = 0; x <= width; x += 30) {
          const wy = y + Math.sin(x * 0.012 - t * 6 + w) * 18;
          if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
        }
        ctx.strokeStyle = w % 2 === 0 ? '#38bdf8' : '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.globalAlpha = 0.35;
        ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      return;
    }

    if (sp === 3) {
      // RANBIR KAPOOR: Brahmastra Agni-Astra Fire Ribbons curling around letter contours!
      renderFire(ctx, width, height, sample, palette, opts, t);
      return;
    }

    if (sp === 4) {
      // AKSHAY KUMAR: Khiladi Stunt Fire-Ring + Golden Action Sparks
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#fb923c';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 25;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, Math.min(width, height) * 0.36, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
      return;
    }

    if (sp === 5) {
      // AAMIR KHAN: Classic Cinema Film-Reel Sprocket Borders & Projector Beam
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      const shift = (t * 70) % 36;
      for (let x = -36 + shift; x < width + 36; x += 36) {
        ctx.fillRect(x, 18, 18, 12);
        ctx.fillRect(x, height - 30, 18, 12);
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'default');
      return;
    }

    if (sp === 6) {
      // RANVEER SINGH: Saffron & Crimson Gulal Color-Powder Clouds exploding from letters!
      const count = Math.min(pts.length, Math.round(62 * (opts.density || 1)));
      const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
      ctx.save();
      for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
        const p = pts[i];
        const life = (t * 0.8 + rng()) % 1;
        const r = 10 + life * 34;
        const g = ctx.createRadialGradient(p.x + p.nx * life * 60, p.y + p.ny * life * 60, 0, p.x + p.nx * life * 60, p.y + p.ny * life * 60, r);
        g.addColorStop(0, n % 2 === 0 ? '#fb923c' : '#e11d48');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = (1 - life) * 0.55;
        ctx.beginPath(); ctx.arc(p.x + p.nx * life * 60, p.y + p.ny * life * 60, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      return;
    }

    if (sp === 7) {
      // AMITABH BACHCHAN: Classic 70s/80s Retro Gold Marquee + Deep 3D Extrusion
      const b = sample.layout.bounds;
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.strokeRect(b.minX - 44, b.minY - 28, b.maxX - b.minX + 88, b.maxY - b.minY + 56);
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
      return;
    }

    if (sp === 8) {
      // VICKY KAUSHAL: Tactical Radar Sweep + Battlefield Embers
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 1.4);
      const g = ctx.createLinearGradient(0, 0, 260, 0);
      g.addColorStop(0, 'rgba(74,222,128,0.45)');
      g.addColorStop(1, 'rgba(74,222,128,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 280, 0, 0.55); ctx.closePath(); ctx.fill();
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
      return;
    }

    // sp === 9: KARTIK AARYAN — Haunted Emerald/Amber Candlelight Mist
    renderInk(ctx, width, height, sample, palette, opts, t);
  }

  /* ========================================================================
     5. TOLLYWOOD & SOUTH STARS — 10 DISTINCT STAR SIGNATURE EFFECTS!
     ======================================================================== */
  function renderTollywood(ctx, width, height, sample, palette, opts, t) {
    const sp = opts.species % 10;
    const rng = mulberry32(opts.seed || 5000);
    const cx = width / 2;
    const cy = height / 2;

    if (sp === 0) {
      // PRABHAS: Flying Golden War Arrows + Molten Ash Storm
      ctx.save();
      for (let a = 0; a < 14; a++) {
        const prog = (t * (1.2 + rng() * 0.6) + rng()) % 1;
        const x = -100 + prog * (width + 200);
        const y = height * 0.8 - prog * height * 0.55 + (a - 7) * 32;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(x - 45, y + 18); ctx.lineTo(x, y); ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
      return;
    }

    if (sp === 1 || sp === 2) {
      // ALLU ARJUN (Pushpa Wildfire) / RAM CHARAN (RRR Fire Vortex)
      renderFire(ctx, width, height, sample, palette, opts, t);
      return;
    }

    if (sp === 3) {
      // JR NTR: RRR Crashing Cyan Water Wave + Spray
      renderWater(ctx, width, height, sample, palette, opts, t);
      return;
    }

    if (sp === 4) {
      // YASH: KGF 24K Molten Gold Dust & Bullion Sparkles
      renderLuxury(ctx, width, height, sample, palette, opts, t);
      return;
    }

    if (sp === 5) {
      // RAJINIKANTH: Superstar Shades Glint + Exploding Golden Stars
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      ctx.save();
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + t;
        const d = ((t * 120 + i * 23) % 240);
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#ffffff';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (sp === 6) {
      // VIJAY: Leo/LCU Icy-Crimson Smoke & Glass Shards
      renderAnime(ctx, width, height, sample, palette, opts, t);
      return;
    }

    if (sp === 7) {
      // KAMAL HAASAN: Vikram Red Laser Crosshairs
      ctx.save();
      ctx.strokeStyle = 'rgba(239,68,68,0.5)';
      ctx.lineWidth = 1.5;
      const rx = cx + Math.sin(t * 2) * 180;
      const ry = cy + Math.cos(t * 1.5) * 70;
      ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx, height); ctx.moveTo(0, ry); ctx.lineTo(width, ry); ctx.stroke();
      ctx.beginPath(); ctx.arc(rx, ry, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
      return;
    }

    if (sp === 8) {
      // MAHESH BABU: Storm Lightning Aura
      renderElectric(ctx, width, height, sample, palette, opts, t);
      return;
    }

    // sp === 9: RISHAB SHETTY — Kantara Divine Sacred Fire Ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#f97316';
    ctx.shadowColor = '#f97316';
    ctx.shadowBlur = 32;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, Math.min(width, height) * 0.37 + Math.sin(t * 8) * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
  }

  /* ========================================================================
     6. HOLLYWOOD ICONS — 10 DISTINCT CINEMA ENGINES!
     ======================================================================== */
  function renderHollywood(ctx, width, height, sample, palette, opts, t) {
    const sp = opts.species % 10;
    const rng = mulberry32(opts.seed || 6000);
    const cx = width / 2;
    const cy = height / 2;

    if (sp === 0) {
      // INTERSTELLAR: Gargantua Black Hole Accretion Halo + Anamorphic Flare
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const r = Math.min(width, height) * 0.35;
      const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.18);
      halo.addColorStop(0, 'rgba(0,0,0,0)');
      halo.addColorStop(0.5, palette.primary);
      halo.addColorStop(0.65, palette.secondary);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.globalAlpha = 0.52;
      ctx.beginPath(); ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      return;
    }

    if (sp === 1) {
      // BATMAN: Gotham Rain + Sweeping Bat-Signal Searchlight
      ctx.save();
      const angle = -Math.PI * 0.5 + Math.sin(t * 0.8) * 0.45;
      const g = ctx.createLinearGradient(cx, height, cx + Math.cos(angle) * height, 0);
      g.addColorStop(0, 'rgba(250,204,21,0.28)');
      g.addColorStop(1, 'rgba(250,204,21,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, height + 30);
      ctx.lineTo(cx + Math.cos(angle - 0.16) * height * 1.3, -40);
      ctx.lineTo(cx + Math.cos(angle + 0.16) * height * 1.3, -40);
      ctx.closePath(); ctx.fill();
      // Rain streaks
      ctx.strokeStyle = 'rgba(203,213,225,0.28)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 60; i++) {
        const rx = rng() * width;
        const ry = ((rng() * height + t * 520) % (height + 40)) - 20;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 18); ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
      return;
    }

    if (sp === 4) {
      // STAR WARS: Dual Crossed Glowing Lightsabers + Hyperdrive Stars
      ctx.save();
      for (let i = 0; i < 50; i++) {
        const a = rng() * Math.PI * 2;
        const d = ((t * 280 + rng() * 400) % 520);
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = d / 520;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); ctx.lineTo(cx + Math.cos(a) * (d + 20), cy + Math.sin(a) * (d + 20)); ctx.stroke();
      }
      const ignite = easeOutCubic(t / 0.8);
      ctx.lineCap = 'round';
      ctx.shadowBlur = 24;
      ctx.shadowColor = '#38bdf8'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(width * 0.18, height * 0.82); ctx.lineTo(width * 0.18 + width * 0.64 * ignite, height * 0.82 - height * 0.64 * ignite); ctx.stroke();
      ctx.shadowColor = '#ef4444'; ctx.strokeStyle = '#ef4444';
      ctx.beginPath(); ctx.moveTo(width * 0.82, height * 0.82); ctx.lineTo(width * 0.82 - width * 0.64 * ignite, height * 0.82 - height * 0.64 * ignite); ctx.stroke();
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      return;
    }

    if (sp === 7) {
      // THE MATRIX: Emerald Digital Rain
      renderGlitch(ctx, width, height, sample, palette, opts, t);
      return;
    }

    if (sp === 9) {
      // STRANGER THINGS: Retro 80s Hollow Crimson Neon Tubes + Upside-Down Ash
      drawBaseText(ctx, sample.layout, palette, opts, t, 'hollow-neon');
      ctx.save();
      for (let i = 0; i < 45; i++) {
        const x = (rng() * width + Math.sin(t + i) * 24 + width) % width;
        const y = (rng() * height + t * 18) % height;
        ctx.fillStyle = 'rgba(226,232,240,0.45)';
        ctx.beginPath(); ctx.arc(x, y, 1.5 + rng() * 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Dune / John Wick / Avatar / Oppenheimer / Inception
    renderCosmic(ctx, width, height, sample, palette, opts, t);
  }

  /* ========================================================================
     7. FOOTBALLERS — 10 PLAYER-SPECIFIC SIGNATURE CELEBRATIONS!
     ======================================================================== */
  function renderFootball(ctx, width, height, sample, palette, opts, t) {
    const sp = opts.species % 10;
    const rng = mulberry32(opts.seed || 7000);
    const cx = width / 2;
    const cy = height / 2;

    if (sp === 0) {
      // CRISTIANO RONALDO: SIUUU Explosive Shockwave + Golden Lightning Strike!
      ctx.save();
      for (let r = 0; r < 3; r++) {
        const p = (t * 0.9 + r * 0.33) % 1;
        ctx.strokeStyle = r % 2 === 0 ? '#facc15' : '#ffffff';
        ctx.lineWidth = (1 - p) * 9 + 1;
        ctx.globalAlpha = (1 - p) * 0.7;
        ctx.beginPath(); ctx.arc(cx, cy, p * width * 0.5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
      return;
    }

    if (sp === 1) {
      // LIONEL MESSI: World Cup Sky-Blue & Gold Confetti + GOAT Star Sparkles
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      ctx.save();
      for (let i = 0; i < 68; i++) {
        const px = (rng() * width + Math.sin(t * 2.4 + i) * 28 + width) % width;
        const py = ((rng() * height + t * (55 + rng() * 68)) % (height + 40)) - 20;
        ctx.save();
        ctx.translate(px, py); ctx.rotate(t * 3.5 + i); ctx.scale(1, Math.cos(t * 5 + i));
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#38bdf8' : '#facc15';
        ctx.fillRect(-5, -2.5, 10, 5);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    if (sp === 9) {
      // DAVID BECKHAM: Iconic Bending Free-Kick Parabolic Curve Arc!
      ctx.save();
      const p = (t * 0.9) % 1;
      ctx.strokeStyle = '#facc15';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 20;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(width * 0.1, height * 0.8);
      ctx.quadraticCurveTo(cx, height * 0.12, width * 0.9, height * 0.32);
      ctx.stroke();
      // Glowing football comet riding the bend
      const u = 1 - p;
      const bx = u * u * width * 0.1 + 2 * u * p * cx + p * p * width * 0.9;
      const by = u * u * height * 0.8 + 2 * u * p * height * 0.12 + p * p * height * 0.32;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      return;
    }

    // Neymar, Mbappe, Haaland, Bellingham, Yamal, Pele, Maradona
    renderSports(ctx, width, height, sample, palette, opts, t);
  }

  /* ========================================================================
     8. CRICKET & WORLD SPORTS — KOHLI, DHONI, ROHIT, F1, NBA, BOLT!
     ======================================================================== */
  function renderSports(ctx, width, height, sample, palette, opts, t) {
    const sp = opts.species % 10;
    const rng = mulberry32(opts.seed || 8000);
    const cx = width / 2;
    const cy = height / 2;

    if (sp === 1) {
      // MS DHONI: Iconic Helicopter-Shot Spinning Golden Vortex Trail!
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 3.8);
      for (let arm = 0; arm < 3; arm++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.strokeStyle = arm === 0 ? '#facc15' : '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(width, height) * 0.34, 0, 1.3);
        ctx.stroke();
      }
      ctx.restore();
      drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');
      return;
    }

    // Kohli Sixer Pyro, Rohit Fireworks, F1 Speed Streaks, NBA Slam, Bolt Lightning
    ctx.save();
    const streaks = Math.round(24 * (opts.density || 1));
    for (let i = 0; i < streaks; i++) {
      const sy = rng() * height;
      const speed = 420 + rng() * 520;
      const len = 90 + rng() * 190;
      const sx = ((t * speed + rng() * width) % (width + len * 2)) - len;
      const g = ctx.createLinearGradient(sx - len, sy, sx, sy);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, i % 2 === 0 ? palette.primary : palette.secondary);
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6 + rng() * 2.4;
      ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(sx - len, sy); ctx.lineTo(sx, sy); ctx.stroke();
    }
    const bursts = 4;
    for (let b = 0; b < bursts; b++) {
      const bx = width * (0.18 + (b / (bursts - 1)) * 0.64);
      const by = height * (0.24 + (b % 2) * 0.5);
      const prog = (t * 0.9 + b * 0.28) % 1;
      for (let r = 0; r < 14; r++) {
        const a = (r / 14) * Math.PI * 2;
        const d1 = prog * 110;
        const d2 = Math.max(0, d1 - 24);
        ctx.strokeStyle = b % 2 === 0 ? palette.secondary : palette.accent;
        ctx.lineWidth = 2.2 * (1 - prog);
        ctx.globalAlpha = (1 - prog) * 0.85;
        ctx.beginPath(); ctx.moveTo(bx + Math.cos(a) * d2, by + Math.sin(a) * d2); ctx.lineTo(bx + Math.cos(a) * d1, by + Math.sin(a) * d1); ctx.stroke();
      }
    }
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
  }

  /* ========================================================================
     9–19. ANIME, NEON, FIRE, WATER, COSMIC, 3D, GLITCH, INK, LUXURY, ELECTRIC, MOTION
     ======================================================================== */
  function renderAnime(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 202);
    const cx = width / 2, cy = height / 2;
    ctx.save();
    const rays = Math.round(44 * (opts.density || 1));
    ctx.strokeStyle = palette.primary;
    for (let r = 0; r < rays; r++) {
      const a = (r / rays) * Math.PI * 2 + Math.sin(t * 6 + r) * 0.015;
      const inner = Math.min(width, height) * (0.28 + ((r * 37) % 10) * 0.02);
      const outer = Math.max(width, height) * 0.85;
      ctx.globalAlpha = 0.14 + (r % 3) * 0.07;
      ctx.lineWidth = 1 + (r % 3);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner); ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer); ctx.stroke();
    }
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, 'anime');
    const slashPhase = (t * 0.85) % 2.4;
    if (slashPhase < 0.75) {
      const sp = easeOutCubic(slashPhase / 0.75);
      const x1 = width * (0.1 + sp * 0.8), y1 = height * (0.72 - sp * 0.44);
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = (1 - sp) * 14 + 2;
      ctx.shadowColor = palette.primary; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.moveTo(x1 - 240, y1 + 115); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.restore();
    }
    for (let k = 0; k < 32; k++) {
      const sx = ((rng() * width + t * (70 + rng() * 90)) % (width + 80)) - 40;
      const sy = ((rng() * height + Math.sin(t * 3 + k) * 26 + t * 25) % (height + 80)) - 40;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 2.5 + k);
      ctx.fillStyle = k % 2 === 0 ? palette.secondary : '#ffffff';
      ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function renderNeon(ctx, width, height, sample, palette, opts, t) {
    drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
    const scanY = (t * 140) % height;
    ctx.save();
    ctx.fillStyle = palette.primary;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(0, scanY - 12, width, 24);
    ctx.restore();
  }

  function renderFire(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 404);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(90 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const life = (t * (1.2 + rng() * 0.8) + rng() * 5) % 1;
      const fx = p.x + Math.sin(t * 7 + n) * 14 * life;
      const fy = p.y - life * (75 + rng() * 60);
      const r = (1 - life) * (9 + rng() * 10);
      if (r <= 0.5) continue;
      const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, palette.secondary);
      grad.addColorStop(0.75, palette.primary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad; ctx.globalAlpha = (1 - life) * 0.82;
      ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, 'luxury');
  }

  function renderWater(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 505);
    drawBaseText(ctx, sample.layout, palette, opts, t, 'default');
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(68 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
    ctx.save();
    ctx.strokeStyle = palette.primary;
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const bob = (t * 42 + n * 13) % 60;
      ctx.globalAlpha = 0.72;
      ctx.beginPath(); ctx.arc(p.x + Math.sin(t * 3 + n) * 6, p.y - bob, 4 + rng() * 5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function renderCosmic(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 606);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(66 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
    const nodes = [];
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      nodes.push({ x: p.x + Math.cos(t * 1.4 + n) * 14, y: p.y + Math.sin(t * 1.4 + n) * 14, r: 2 + rng() * 3 });
    }
    ctx.save();
    ctx.strokeStyle = palette.primary;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < Math.min(nodes.length, i + 6); j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < 78) { ctx.globalAlpha = (1 - d / 78) * 0.45; ctx.beginPath(); ctx.moveTo(nodes[i].x, nodes[i].y); ctx.lineTo(nodes[j].x, nodes[j].y); ctx.stroke(); }
      }
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(nodes[i].x, nodes[i].y, nodes[i].r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, 'default');
  }

  function renderKinetic3D(ctx, width, height, sample, palette, opts, t) {
    drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
  }

  function renderGlitch(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 808);
    ctx.save();
    ctx.font = "600 15px 'JetBrains Mono', monospace";
    const chars = '01アイウエオカキクケコTYPEBLOOM✦';
    for (let c = 0; c < 28; c++) {
      const x = ((c + 0.5) / 28) * width;
      const y = ((t * (90 + (c % 5) * 35) + rng() * height) % (height + 80)) - 40;
      ctx.fillStyle = c % 2 === 0 ? palette.primary : palette.secondary;
      ctx.globalAlpha = 0.3;
      ctx.fillText(chars[(Math.floor(t * 10) + c) % chars.length], x, y);
    }
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, 'glitch');
  }

  function renderInk(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 909);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(52 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
    ctx.save();
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const r = 16 + rng() * 26;
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      grad.addColorStop(0, n % 2 === 0 ? palette.primary : palette.secondary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.24; ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, 'default');
  }

  function renderLuxury(ctx, width, height, sample, palette, opts, t) {
    drawBaseText(ctx, sample.layout, palette, opts, t, 'luxury');
    const rng = mulberry32(opts.seed || 1010);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(38 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
    ctx.save();
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const twinkle = Math.pow((Math.sin(t * 4.5 + n * 1.7) + 1) * 0.5, 3);
      if (twinkle < 0.12) continue;
      const r = (8 + rng() * 14) * twinkle;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * 0.6 + n);
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = palette.primary; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0); ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  function renderElectric(ctx, width, height, sample, palette, opts, t) {
    drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
    const pts = sample.edgePoints;
    if (pts.length < 10) return;
    const frameRng = mulberry32(Math.floor(t * 18) * 977 + (opts.seed || 1111));
    for (let b = 0; b < 14; b++) {
      const a = pts[Math.floor(frameRng() * pts.length)];
      const c = pts[Math.floor(frameRng() * pts.length)];
      if (Math.hypot(a.x - c.x, a.y - c.y) < width * 0.35) {
        drawLightningBolt(ctx, a.x, a.y, c.x, c.y, frameRng, b % 2 === 0 ? '#ffffff' : palette.primary, 2.2);
      }
    }
  }

  function renderMotion(ctx, width, height, sample, palette, opts, t) {
    const b = sample.layout.bounds;
    const p = easeOutCubic(t / 0.9);
    ctx.save();
    ctx.strokeStyle = palette.primary; ctx.lineWidth = 3; ctx.globalAlpha = 0.85 * p;
    const boxW = (b.maxX - b.minX + 84) * p;
    ctx.strokeRect(width / 2 - boxW / 2, b.minY - 26, boxW, b.maxY - b.minY + 52);
    ctx.restore();
    drawBaseText(ctx, sample.layout, palette, opts, t, 'default');
  }

  const ENGINE_MAP = {
    floral: renderFloral,
    half_floral: renderHalfFloral,
    marvel: renderMarvel,
    bollywood: renderBollywood,
    tollywood: renderTollywood,
    hollywood: renderHollywood,
    football: renderFootball,
    sports: renderSports,
    anime: renderAnime,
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
    drawBackground(ctx, width, height, palette, state.bgMode, state.engine, t);
    const engineFn = ENGINE_MAP[state.engine] || renderFloral;
    engineFn(ctx, width, height, sample, palette, state, t * (state.speed || 1));
  }

  global.TypeBloomEngines = {
    renderFrame,
    ENGINE_MAP
  };
})(typeof window !== 'undefined' ? window : globalThis);
