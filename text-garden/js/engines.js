/* ==========================================================================
   TypeBloom Studio — 18 Bespoke Procedural Animation Engines
   Floral & Garden, Marvel & Heroes, Bollywood, Tollywood, Hollywood,
   Football Legends, Cricket & World Sports, Anime & Manga, Neon, Fire,
   Water, Cosmic, 3D Kinetic, Glitch, Ink, Luxury, Electric & Motion Graphics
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
        grow = easeOutCubic((t - itemProgress * 1.1) / 1.4);
        sway = Math.sin(t * 1.8 + idx * 0.7) * 0.1;
        break;
      case 'breathe':
        grow = easeOutCubic((t - itemProgress * 0.6) / 1.0);
        scale = 0.92 + Math.sin(t * 2.4 + itemProgress * 4.0) * 0.12;
        sway = Math.sin(t * 1.6 + idx) * 0.12;
        break;
      case 'gust':
        grow = easeOutCubic(t / 1.1);
        sway = Math.sin(t * 3.8 - itemProgress * 5.0) * 0.34 + 0.14;
        offsetX = Math.sin(t * 2.5 - itemProgress * 4.0) * 10;
        break;
      case 'slash': {
        const p = easeOutCubic((t - itemProgress * 0.45) / 0.45);
        grow = p;
        offsetX = (1 - p) * -45;
        offsetY = (1 - p) * 22;
        scale = 0.6 + p * 0.4;
        break;
      }
      case 'wave':
        grow = easeOutCubic(t / 1.0);
        offsetY = Math.sin(t * 3.5 - itemProgress * 6.5) * 14;
        sway = Math.cos(t * 3.5 - itemProgress * 6.5) * 0.16;
        break;
      case 'orbit':
        grow = easeOutCubic(t / 1.1);
        offsetX = Math.cos(t * 2.2 + idx * 0.9) * 8;
        offsetY = Math.sin(t * 2.2 + idx * 0.9) * 8;
        break;
      case 'scatter': {
        const s = easeOutBack((t - itemProgress * 0.4) / 1.2);
        grow = clamp01(t / 0.9);
        const angle = idx * 2.39996;
        const dist = (1 - clamp01(s)) * 120;
        offsetX = Math.cos(angle) * dist;
        offsetY = Math.sin(angle) * dist;
        break;
      }
      case 'pulse':
        grow = easeOutCubic(t / 0.9);
        scale = 1 + Math.pow(Math.max(0, Math.sin(t * 4.2 - itemProgress * 2.5)), 4) * 0.32;
        break;
      case 'vortex': {
        const p = easeOutCubic(t / 1.3);
        grow = p;
        const a = (1 - p) * 3.5 + idx * 0.5;
        offsetX = Math.cos(a) * (1 - p) * 90;
        offsetY = Math.sin(a) * (1 - p) * 90;
        break;
      }
      case 'cascade': {
        const p = easeOutCubic((t - itemProgress * 1.3) / 0.85);
        grow = p;
        offsetY = (1 - p) * -55;
        break;
      }
      case 'typegrow':
        grow = easeOutCubic((t - itemProgress * 2.0) / 0.75);
        alpha = clamp01((t - itemProgress * 2.0) / 0.35);
        break;
      case 'wither': {
        if (cycle < 2.8) {
          grow = easeOutCubic((cycle - itemProgress * 0.9) / 1.2);
        } else {
          grow = 1 - easeOutCubic((cycle - 2.8 - itemProgress * 0.6) / 1.3);
        }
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

    const cx = width * (0.5 + Math.sin(t * 0.35) * 0.06);
    const cy = height * (0.48 + Math.cos(t * 0.28) * 0.05);
    const grad = ctx.createRadialGradient(cx, cy, width * 0.04, width * 0.5, height * 0.5, width * 0.78);
    grad.addColorStop(0, palette.bg2);
    grad.addColorStop(1, palette.bg);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    if (engineId === 'neon' || engineId === 'glitch') {
      ctx.save();
      ctx.strokeStyle = palette.primary;
      ctx.globalAlpha = 0.08;
      ctx.lineWidth = 1;
      const spacing = 48;
      const shift = (t * 26) % spacing;
      for (let x = 0; x < width; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = shift; y < height; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawBaseText(ctx, layout, palette, opts, t, style) {
    ctx.save();
    ctx.font = layout.fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const glowPx = (opts.glow || 0.6) * 28;
    const motion = opts.motion;

    for (let i = 0; i < layout.lines.length; i++) {
      const l = layout.lines[i];
      const m = computeMotion(motion, t, i * 0.18, i);

      ctx.save();
      ctx.translate(l.x + m.offsetX * 0.35, l.y + m.offsetY * 0.35);
      ctx.scale(m.scale, m.scale);
      ctx.globalAlpha = Math.max(0.15, m.alpha * (0.35 + 0.65 * m.grow));

      if (style === '3d') {
        const depth = Math.round(10 + (opts.variant || 0) * 1.4);
        for (let d = depth; d > 0; d--) {
          ctx.fillStyle = d % 2 === 0 ? palette.primary : palette.secondary;
          ctx.globalAlpha = 0.25 + (1 - d / depth) * 0.5;
          ctx.fillText(l.text, d * 1.3, d * 1.3);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = palette.text;
        ctx.fillText(l.text, 0, 0);
      } else if (style === 'neon') {
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = glowPx * 1.6;
        ctx.lineWidth = Math.max(2, layout.fontSize * 0.04);
        ctx.strokeStyle = palette.primary;
        ctx.strokeText(l.text, 0, 0);
        ctx.shadowColor = palette.secondary;
        ctx.shadowBlur = glowPx * 0.6;
        ctx.fillStyle = palette.text;
        ctx.fillText(l.text, 0, 0);
      } else if (style === 'glitch') {
        const jitter = Math.sin(t * 28 + i) > 0.65 ? (Math.sin(t * 97) * 9) : 0;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = palette.primary;
        ctx.fillText(l.text, -3 - jitter, 0);
        ctx.fillStyle = palette.secondary;
        ctx.fillText(l.text, 3 + jitter, 0);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = palette.text;
        ctx.fillText(l.text, 0, 0);
      } else if (style === 'luxury' || style === 'cinema') {
        const g = ctx.createLinearGradient(-l.width / 2, -layout.fontSize / 2, l.width / 2, layout.fontSize / 2);
        const shimmer = (Math.sin(t * 2.2) + 1) * 0.5;
        g.addColorStop(0, palette.primary);
        g.addColorStop(clamp01(shimmer * 0.7 + 0.15), '#ffffff');
        g.addColorStop(1, palette.secondary);
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = glowPx * 1.1;
        ctx.fillStyle = g;
        ctx.fillText(l.text, 0, 0);
        if (style === 'cinema') {
          ctx.lineWidth = Math.max(1.2, layout.fontSize * 0.018);
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.strokeText(l.text, 0, 0);
        }
      } else {
        if (glowPx > 1) {
          ctx.shadowColor = palette.primary;
          ctx.shadowBlur = glowPx * 0.65;
        }
        ctx.fillStyle = palette.text;
        ctx.fillText(l.text, 0, 0);
        if (style === 'anime') {
          ctx.lineWidth = Math.max(1.5, layout.fontSize * 0.025);
          ctx.strokeStyle = palette.primary;
          ctx.strokeText(l.text, 0, 0);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ========================================================================
     1. FLORAL & BOTANICAL GARDEN ENGINE (Type Garden-inspired)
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

  function renderFloral(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 101);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(72 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));

    drawBaseText(ctx, sample.layout, palette, opts, t, 'default');

    ctx.save();
    if (opts.glow > 0.2) {
      ctx.shadowColor = palette.primary;
      ctx.shadowBlur = opts.glow * 14;
    }

    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const m = computeMotion(opts.motion, t, p.progress, n);
      if (m.grow <= 0.02) continue;

      const baseAngle = Math.atan2(p.ny, p.nx) + (rng() - 0.5) * 0.9;
      const stemLen = (26 + rng() * 54) * (sample.layout.fontSize / 120) * m.grow * m.scale;
      const curveSign = rng() > 0.5 ? 1 : -1;
      const angle = baseAngle + m.sway;

      const startX = p.x + m.offsetX * 0.4;
      const startY = p.y + m.offsetY * 0.4;
      const endX = startX + Math.cos(angle) * stemLen;
      const endY = startY + Math.sin(angle) * stemLen;
      const ctrlX = (startX + endX) * 0.5 + Math.cos(angle + curveSign * 1.4) * stemLen * 0.34;
      const ctrlY = (startY + endY) * 0.5 + Math.sin(angle + curveSign * 1.4) * stemLen * 0.34;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = Math.max(1.2, 2.6 * (1 - (n % 3) * 0.15));
      ctx.globalAlpha = 0.9 * m.alpha;
      ctx.stroke();

      if (m.grow > 0.35) {
        const leafScale = clamp01((m.grow - 0.35) / 0.45);
        const mx = 0.25 * startX + 0.5 * ctrlX + 0.25 * endX;
        const my = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY;
        const leafLen = (10 + rng() * 11) * leafScale * (sample.layout.fontSize / 120);
        drawLeaf(ctx, mx, my, leafLen, angle + 0.75, palette.accent);
        drawLeaf(ctx, mx, my, leafLen * 0.85, angle - 0.75, palette.accent);
      }

      if (m.grow > 0.42) {
        const bloomP = easeOutBack((m.grow - 0.42) / 0.58);
        const flowerR = (7 + rng() * 11) * bloomP * (sample.layout.fontSize / 115);
        drawFlowerHead(ctx, endX, endY, flowerR, opts.species, palette, angle + t * 0.25 * curveSign);
      }
    }

    const petalCount = Math.round(28 * (opts.density || 1));
    for (let k = 0; k < petalCount; k++) {
      const px = ((rng() * width + t * (18 + rng() * 28)) % (width + 60)) - 30;
      const py = ((rng() * height + t * (14 + rng() * 22) + Math.sin(t * 2 + k) * 18) % (height + 60)) - 30;
      const pr = 3 + rng() * 5;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 1.4 + k);
      ctx.globalAlpha = 0.45 + Math.sin(t * 3 + k) * 0.25;
      ctx.fillStyle = k % 2 === 0 ? palette.secondary : palette.primary;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr, pr * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ========================================================================
     2. MARVEL & SUPERHERO ENGINE
     Doctor Strange Eldritch Mandala Portals, Iron Man HUD Reticles,
     Thor Stormbreaker Sparks, Spider-Man Webs & Vibranium/Infinity Energy!
     ======================================================================== */
  function renderMarvel(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 3000);
    const cx = width / 2;
    const cy = height / 2;
    const baseR = Math.min(width, height) * 0.34;
    const open = easeOutCubic(t / 1.1);

    // Rotating Eldritch Portal / Stark HUD Sacred Geometry Rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = palette.primary;
    ctx.shadowBlur = 22 * (opts.glow || 0.7);

    // Outer dashed rune ring
    ctx.save();
    ctx.rotate(t * 0.65);
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 8, 4, 8]);
    ctx.globalAlpha = 0.78 * open;
    ctx.beginPath();
    ctx.arc(0, 0, baseR * open, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner counter-rotating mandala square/hex geometry
    ctx.save();
    ctx.rotate(-t * 0.9);
    ctx.strokeStyle = palette.secondary;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55 * open;
    const sides = opts.species % 2 === 0 ? 6 : 4;
    for (let layer = 0; layer < 2; layer++) {
      ctx.rotate(Math.PI / sides);
      ctx.beginPath();
      const r = baseR * 0.78 * open;
      for (let s = 0; s <= sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Flying sparks tangentially whipping off the portal ring
    const sparkCount = Math.round(54 * (opts.density || 1));
    for (let i = 0; i < sparkCount; i++) {
      const a = (i / sparkCount) * Math.PI * 2 + t * 1.9;
      const spread = ((t * 1.4 + i * 0.37) % 1);
      const r = baseR * open + spread * 34;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      const tx = sx - Math.sin(a) * (14 + rng() * 18) * (1 - spread);
      const ty = sy + Math.cos(a) * (14 + rng() * 18) * (1 - spread);
      ctx.strokeStyle = i % 2 === 0 ? palette.secondary : palette.primary;
      ctx.lineWidth = 2.2 * (1 - spread);
      ctx.globalAlpha = (1 - spread) * 0.9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');

    // Vibranium / Infinity edge pulse particles on letters
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(56 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
    ctx.save();
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const drift = ((t * 48 + n * 11) % 45);
      ctx.fillStyle = n % 3 === 0 ? palette.accent : palette.secondary;
      ctx.globalAlpha = (1 - drift / 45) * 0.8;
      ctx.beginPath();
      ctx.arc(p.x + p.nx * drift, p.y + p.ny * drift, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ========================================================================
     3. BOLLYWOOD & HINDI CINEMA ENGINE
     Premiere twin spotlights, marigold & rose petal shower, golden marquee
     lights, dramatic Shahi stardust & blockbuster reveal!
     ======================================================================== */
  function renderBollywood(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 4000);

    // Sweeping Twin Premiere Spotlights from bottom corners
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let s = 0; s < 2; s++) {
      const ox = s === 0 ? width * 0.14 : width * 0.86;
      const oy = height + 40;
      const sweep = Math.sin(t * 1.15 + s * Math.PI) * 0.32;
      const baseAngle = s === 0 ? -Math.PI * 0.34 + sweep : -Math.PI * 0.66 + sweep;
      const len = Math.max(width, height) * 1.3;
      const grad = ctx.createLinearGradient(ox, oy, ox + Math.cos(baseAngle) * len, oy + Math.sin(baseAngle) * len);
      grad.addColorStop(0, palette.primary);
      grad.addColorStop(0.65, 'rgba(255,215,100,0.08)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(baseAngle - 0.12) * len, oy + Math.sin(baseAngle - 0.12) * len);
      ctx.lineTo(ox + Math.cos(baseAngle + 0.12) * len, oy + Math.sin(baseAngle + 0.12) * len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Royal decorative cinema frame bars & glowing marquee dots
    const b = sample.layout.bounds;
    const padX = 56;
    const padY = 34;
    const p = easeOutCubic(t / 0.95);
    ctx.save();
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.65 * p;
    const lineW = (b.maxX - b.minX + padX * 2) * p;
    ctx.beginPath();
    ctx.moveTo(width / 2 - lineW / 2, b.minY - padY);
    ctx.lineTo(width / 2 + lineW / 2, b.minY - padY);
    ctx.moveTo(width / 2 - lineW / 2, b.maxY + padY);
    ctx.lineTo(width / 2 + lineW / 2, b.maxY + padY);
    ctx.stroke();

    // Marquee bulbs along bars
    const bulbs = 18;
    for (let i = 0; i <= bulbs; i++) {
      const f = i / bulbs;
      const bx = width / 2 - lineW / 2 + f * lineW;
      const blink = 0.4 + 0.6 * Math.abs(Math.sin(t * 4 + i * 0.7));
      ctx.fillStyle = i % 2 === 0 ? palette.accent : '#ffffff';
      ctx.globalAlpha = blink * p;
      ctx.beginPath();
      ctx.arc(bx, b.minY - padY, 3.2, 0, Math.PI * 2);
      ctx.arc(bx, b.maxY + padY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');

    // Falling Marigold / Rose petals & Golden Stardust
    const count = Math.round(48 * (opts.density || 1));
    ctx.save();
    for (let i = 0; i < count; i++) {
      const px = (rng() * width + Math.sin(t * 1.8 + i) * 32 + width) % width;
      const py = ((rng() * height + t * (44 + rng() * 55)) % (height + 50)) - 25;
      const r = 4 + rng() * 6;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 2.2 + i);
      ctx.fillStyle = i % 3 === 0 ? palette.secondary : i % 2 === 0 ? palette.primary : palette.accent;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ========================================================================
     4. TOLLYWOOD & SOUTH MASS CINEMA ENGINE
     RRR Dual Fire & Water Clash, Pushpa Wildfire Embers, Salaar Ash Storm,
     Baahubali Golden Sparks & Heavy Impact Title!
     ======================================================================== */
  function renderTollywood(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 5000);

    // Dual-Element Opposing Energy Vortexes (Left = Fire/Primary, Right = Water/Secondary)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const swirlCount = Math.round(70 * (opts.density || 1));
    for (let i = 0; i < swirlCount; i++) {
      const isLeft = i % 2 === 0;
      const prog = ((t * (0.55 + rng() * 0.45) + rng()) % 1);
      const sx = isLeft ? prog * width * 0.62 : width - prog * width * 0.62;
      const sy = height * 0.5 + Math.sin(prog * 7 + i + t * 3) * (height * 0.28 * (1 - prog * 0.45));
      const rad = (1 - prog) * (16 + rng() * 24);
      if (rad < 1) continue;

      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, isLeft ? palette.primary : palette.secondary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = (1 - prog) * 0.68;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Heavy 3D Mass Cinema Title
    drawBaseText(ctx, sample.layout, palette, opts, t, '3d');

    // Rising wildfire embers & charcoal ash sparks
    const embers = Math.round(52 * (opts.density || 1));
    ctx.save();
    for (let i = 0; i < embers; i++) {
      const ex = (rng() * width + Math.sin(t * 2.6 + i) * 28 + width) % width;
      const ey = height - ((rng() * height + t * (65 + rng() * 85)) % (height + 40));
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? palette.primary : palette.accent;
      ctx.shadowColor = palette.primary;
      ctx.shadowBlur = 10;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.8 + rng() * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ========================================================================
     5. HOLLYWOOD BLOCKBUSTER ENGINE
     Interstellar Black Hole Accretion Ring, Anamorphic Horizontal Lens Flare,
     Dune Spice Sand / Pandora Bioluminescent Spores!
     ======================================================================== */
  function renderHollywood(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 6000);
    const cx = width / 2;
    const cy = height / 2;

    // Gargantua / Eclipse Accretion Halo
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = Math.min(width, height) * 0.34;
    const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.18);
    halo.addColorStop(0, 'rgba(0,0,0,0)');
    halo.addColorStop(0.48, palette.primary);
    halo.addColorStop(0.62, palette.secondary);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.45 + Math.sin(t * 1.8) * 0.1;
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping Anamorphic Horizontal Lens Flare Streak
    const flareX = width * (0.2 + ((Math.sin(t * 0.9) + 1) * 0.3));
    const fg = ctx.createLinearGradient(flareX - width * 0.45, cy, flareX + width * 0.45, cy);
    fg.addColorStop(0, 'rgba(0,0,0,0)');
    fg.addColorStop(0.5, palette.accent);
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = fg;
    ctx.fillRect(0, cy - 3, width, 6);
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');

    // Drifting Dune spice sand / cinematic dust motes
    const motes = Math.round(56 * (opts.density || 1));
    ctx.save();
    for (let i = 0; i < motes; i++) {
      const mx = ((rng() * width + t * (40 + rng() * 55)) % (width + 40)) - 20;
      const my = (rng() * height + Math.sin(t * 1.5 + i) * 16 + height) % height;
      ctx.fillStyle = i % 2 === 0 ? palette.secondary : palette.accent;
      ctx.globalAlpha = 0.3 + rng() * 0.5;
      ctx.beginPath();
      ctx.arc(mx, my, 1.2 + rng() * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ========================================================================
     6. FOOTBALL LEGENDS ENGINE
     World Cup Golden Confetti Ribbons, Stadium Floodlights, SIUUU Shockwave
     Rings & Kinetic Goal Celebration Trails!
     ======================================================================== */
  function renderFootball(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 7000);
    const cx = width / 2;
    const cy = height / 2;

    // Expanding SIUUU / Goal Celebration Shockwave Rings
    ctx.save();
    for (let r = 0; r < 3; r++) {
      const prog = ((t * 0.75 + r * 0.33) % 1);
      const rad = prog * Math.max(width, height) * 0.55;
      ctx.strokeStyle = r % 2 === 0 ? palette.primary : palette.secondary;
      ctx.lineWidth = (1 - prog) * 6 + 1;
      ctx.globalAlpha = (1 - prog) * 0.55;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Stadium Top Floodlights
    ctx.globalCompositeOperation = 'lighter';
    for (let f = 0; f < 2; f++) {
      const fx = f === 0 ? width * 0.16 : width * 0.84;
      const grad = ctx.createRadialGradient(fx, 0, 10, fx, 0, height * 0.72);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, palette.secondary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, 'cinema');

    // Falling World Cup Gold & Team Confetti Ribbons
    const conf = Math.round(64 * (opts.density || 1));
    ctx.save();
    for (let i = 0; i < conf; i++) {
      const px = (rng() * width + Math.sin(t * 2.4 + i) * 30 + width) % width;
      const py = ((rng() * height + t * (55 + rng() * 70)) % (height + 40)) - 20;
      const w = 6 + rng() * 8;
      const h = 3 + rng() * 4;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(t * 3.5 + i);
      ctx.scale(1, Math.cos(t * 5 + i));
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? palette.primary : palette.accent;
      ctx.globalAlpha = 0.88;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
    ctx.restore();
  }

  /* ========================================================================
     7. CRICKET & WORLD SPORTS ENGINE
     IPL / Cricket Sixer Fireworks Pyro, F1 Apex Speed Streaks, Olympic
     Sparks & Championship Stadium Energy!
     ======================================================================== */
  function renderSports(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 8000);

    // High-speed F1 / Cricket Ball Kinetic Streaks across background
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
      ctx.lineWidth = 1.5 + rng() * 2.5;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(sx - len, sy);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    // Stadium Fireworks / Pyro Bursts behind text
    const bursts = 4;
    for (let b = 0; b < bursts; b++) {
      const bx = width * (0.18 + (b / (bursts - 1)) * 0.64);
      const by = height * (0.24 + (b % 2) * 0.5);
      const prog = ((t * 0.9 + b * 0.28) % 1);
      const rays = 14;
      for (let r = 0; r < rays; r++) {
        const a = (r / rays) * Math.PI * 2;
        const d1 = prog * 110;
        const d2 = Math.max(0, d1 - 24);
        ctx.strokeStyle = b % 2 === 0 ? palette.secondary : palette.accent;
        ctx.lineWidth = 2.2 * (1 - prog);
        ctx.globalAlpha = (1 - prog) * 0.85;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a) * d2, by + Math.sin(a) * d2);
        ctx.lineTo(bx + Math.cos(a) * d1, by + Math.sin(a) * d1);
        ctx.stroke();
      }
    }
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
  }

  /* ========================================================================
     8. ANIME & MANGA VFX ENGINE
     ======================================================================== */
  function renderAnime(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 202);
    const cx = width / 2;
    const cy = height / 2;

    ctx.save();
    const rays = Math.round(44 * (opts.density || 1));
    ctx.strokeStyle = palette.primary;
    for (let r = 0; r < rays; r++) {
      const a = (r / rays) * Math.PI * 2 + Math.sin(t * 6 + r) * 0.015;
      const inner = Math.min(width, height) * (0.28 + ((r * 37) % 10) * 0.02 + Math.sin(t * 10 + r) * 0.03);
      const outer = Math.max(width, height) * 0.85;
      ctx.globalAlpha = 0.12 + (r % 3) * 0.08;
      ctx.lineWidth = 1 + (r % 3);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }
    ctx.restore();

    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(64 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));

    ctx.save();
    ctx.shadowColor = palette.primary;
    ctx.shadowBlur = (opts.glow || 0.7) * 22;
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const m = computeMotion(opts.motion, t, p.progress, n);
      const rise = ((t * 90 + n * 17) % 68) * m.grow;
      const x = p.x + Math.sin(t * 5 + n) * 9 + m.offsetX * 0.4;
      const y = p.y - rise + m.offsetY * 0.4;
      const rad = (4 + (n % 5) * 2.2) * (1 - rise / 75) * m.scale;
      if (rad <= 0.4) continue;

      ctx.globalAlpha = (1 - rise / 72) * 0.85 * m.alpha;
      ctx.fillStyle = n % 3 === 0 ? palette.accent : n % 2 === 0 ? palette.primary : palette.secondary;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, 'anime');

    const slashPhase = (t * 0.85) % 2.4;
    if (slashPhase < 0.75) {
      const sp = easeOutCubic(slashPhase / 0.75);
      const x1 = width * (0.1 + sp * 0.8);
      const y1 = height * (0.72 - sp * 0.44);
      const x2 = x1 - 240 * (1 - sp * 0.4);
      const y2 = y1 + 115 * (1 - sp * 0.4);
      ctx.save();
      const grad = ctx.createLinearGradient(x2, y2, x1, y1);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.6, palette.secondary);
      grad.addColorStop(1, '#ffffff');
      ctx.strokeStyle = grad;
      ctx.lineWidth = (1 - sp) * 14 + 2;
      ctx.lineCap = 'round';
      ctx.shadowColor = palette.primary;
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.restore();
    }

    const sparks = Math.round(36 * (opts.density || 1));
    for (let k = 0; k < sparks; k++) {
      const sx = ((rng() * width + t * (70 + rng() * 90)) % (width + 80)) - 40;
      const sy = ((rng() * height + Math.sin(t * 3 + k) * 26 + t * 25) % (height + 80)) - 40;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(t * 2.5 + k);
      ctx.fillStyle = k % 2 === 0 ? palette.secondary : '#ffffff';
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ========================================================================
     9–18. NEON, FIRE, WATER, COSMIC, 3D, GLITCH, INK, LUXURY, ELECTRIC, MOTION
     ======================================================================== */
  function renderNeon(ctx, width, height, sample, palette, opts, t) {
    const flicker = Math.sin(t * 37) > 0.92 ? 0.55 : 1;
    ctx.save();
    ctx.globalAlpha = flicker;
    drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
    ctx.restore();

    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(80 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));

    ctx.save();
    ctx.shadowColor = palette.primary;
    ctx.shadowBlur = 18 * (opts.glow || 0.7);
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const wave = (Math.sin(t * 5 - p.progress * 10) + 1) * 0.5;
      if (wave < 0.55) continue;
      ctx.fillStyle = n % 2 === 0 ? palette.primary : palette.secondary;
      ctx.globalAlpha = wave;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }

    const scanY = (t * 140) % height;
    const lg = ctx.createLinearGradient(0, scanY - 18, 0, scanY + 18);
    lg.addColorStop(0, 'rgba(0,0,0,0)');
    lg.addColorStop(0.5, palette.primary);
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = lg;
    ctx.fillRect(0, scanY - 18, width, 36);
    ctx.restore();
  }

  function renderFire(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 404);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(95 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const m = computeMotion(opts.motion, t, p.progress, n);
      const life = (t * (1.2 + rng() * 0.8) + rng() * 5) % 1;
      const fx = p.x + Math.sin(t * 7 + n) * 14 * life + m.offsetX * 0.3;
      const fy = p.y - life * (75 + rng() * 60) * m.grow;
      const r = (1 - life) * (9 + rng() * 10) * m.scale;
      if (r <= 0.5) continue;

      const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, palette.secondary);
      grad.addColorStop(0.75, palette.primary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = (1 - life) * 0.8;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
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
    ctx.fillStyle = palette.secondary;
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const m = computeMotion(opts.motion, t, p.progress, n);
      const r = (6 + rng() * 14) * m.grow * m.scale;
      if (r < 1) continue;

      ctx.save();
      ctx.translate(p.x + m.offsetX * 0.3, p.y + m.offsetY * 0.3);
      ctx.rotate(t * 0.5 + n);
      ctx.globalAlpha = 0.72 * m.alpha;

      if (opts.species % 2 === 0) {
        ctx.lineWidth = 1.4;
        for (let b = 0; b < 6; b++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -r);
          ctx.stroke();
        }
      } else {
        const bob = (t * 42 + n * 13) % 60;
        ctx.beginPath();
        ctx.arc(Math.sin(t * 3 + n) * 6, -bob, r * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function renderCosmic(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 606);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(70 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));
    const nodes = [];

    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const m = computeMotion(opts.motion, t, p.progress, n);
      nodes.push({
        x: p.x + Math.cos(t * 1.4 + n) * 14 + m.offsetX * 0.5,
        y: p.y + Math.sin(t * 1.4 + n) * 14 + m.offsetY * 0.5,
        r: (2 + rng() * 3.5) * m.grow
      });
    }

    ctx.save();
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 0.9;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < Math.min(nodes.length, i + 7); j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < 78) {
          ctx.globalAlpha = (1 - d / 78) * 0.45;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }

    ctx.shadowColor = palette.secondary;
    ctx.shadowBlur = 12;
    for (let i = 0; i < nodes.length; i++) {
      ctx.globalAlpha = 0.6 + Math.sin(t * 4 + i) * 0.35;
      ctx.fillStyle = i % 3 === 0 ? palette.accent : '#ffffff';
      ctx.beginPath();
      ctx.arc(nodes[i].x, nodes[i].y, nodes[i].r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, 'default');
  }

  function renderKinetic3D(ctx, width, height, sample, palette, opts, t) {
    drawBaseText(ctx, sample.layout, palette, opts, t, '3d');
    const rng = mulberry32(opts.seed || 707);
    const count = Math.round(24 * (opts.density || 1));
    ctx.save();
    for (let i = 0; i < count; i++) {
      const a = t * (0.6 + rng() * 0.7) + i * 0.65;
      const rx = width * (0.28 + rng() * 0.18);
      const ry = height * (0.24 + rng() * 0.18);
      const x = width / 2 + Math.cos(a) * rx;
      const y = height / 2 + Math.sin(a) * ry;
      const sz = 7 + rng() * 12;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2 + i);
      ctx.strokeStyle = i % 2 === 0 ? palette.primary : palette.secondary;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.65;
      ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
    ctx.restore();
  }

  function renderGlitch(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 808);
    ctx.save();
    ctx.font = "600 15px 'JetBrains Mono', monospace";
    const cols = Math.round(28 * (opts.density || 1));
    const chars = '01アイウエオカキクケコTYPEBLOOM✦';
    for (let c = 0; c < cols; c++) {
      const x = ((c + 0.5) / cols) * width;
      const y = ((t * (90 + (c % 5) * 35) + rng() * height) % (height + 80)) - 40;
      ctx.fillStyle = c % 2 === 0 ? palette.primary : palette.secondary;
      ctx.globalAlpha = 0.28;
      ctx.fillText(chars[(Math.floor(t * 10) + c) % chars.length], x, y);
    }
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, 'glitch');

    if (Math.sin(t * 17) > 0.35) {
      ctx.save();
      for (let s = 0; s < 5; s++) {
        const sy = rng() * height;
        const sh = 3 + rng() * 10;
        ctx.fillStyle = s % 2 === 0 ? palette.primary : palette.secondary;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(0, sy, width, sh);
      }
      ctx.restore();
    }
  }

  function renderInk(ctx, width, height, sample, palette, opts, t) {
    const rng = mulberry32(opts.seed || 909);
    const pts = sample.edgePoints;
    const count = Math.min(pts.length, Math.round(52 * (opts.density || 1)));
    const stride = Math.max(1, Math.floor(pts.length / Math.max(1, count)));

    ctx.save();
    for (let i = 0, n = 0; i < pts.length && n < count; i += stride, n++) {
      const p = pts[i];
      const m = computeMotion(opts.motion, t, p.progress, n);
      const r = (16 + rng() * 28) * m.grow * m.scale;
      if (r < 1) continue;
      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      grad.addColorStop(0, n % 2 === 0 ? palette.primary : palette.secondary);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.22 * m.alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x + m.offsetX * 0.2, p.y + m.offsetY * 0.2, r, 0, Math.PI * 2);
      ctx.fill();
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
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(t * 0.6 + n);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = palette.primary;
      ctx.shadowBlur = 14;
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function renderElectric(ctx, width, height, sample, palette, opts, t) {
    drawBaseText(ctx, sample.layout, palette, opts, t, 'neon');
    const pts = sample.edgePoints;
    if (pts.length < 10) return;
    const boltCount = Math.round(16 * (opts.density || 1));
    const frameSeed = Math.floor(t * 18) * 977 + (opts.seed || 1111);
    const rng = mulberry32(frameSeed);

    ctx.save();
    ctx.shadowColor = palette.primary;
    ctx.shadowBlur = 20;
    for (let b = 0; b < boltCount; b++) {
      const a = pts[Math.floor(rng() * pts.length)];
      const c = pts[Math.floor(rng() * pts.length)];
      if (Math.hypot(a.x - c.x, a.y - c.y) > width * 0.35) continue;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      const segs = 6;
      for (let s = 1; s < segs; s++) {
        const f = s / segs;
        const jx = a.x + (c.x - a.x) * f + (rng() - 0.5) * 26;
        const jy = a.y + (c.y - a.y) * f + (rng() - 0.5) * 26;
        ctx.lineTo(jx, jy);
      }
      ctx.lineTo(c.x, c.y);
      ctx.strokeStyle = b % 2 === 0 ? '#ffffff' : palette.primary;
      ctx.lineWidth = b % 2 === 0 ? 1.5 : 2.6;
      ctx.globalAlpha = 0.85;
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderMotion(ctx, width, height, sample, palette, opts, t) {
    const b = sample.layout.bounds;
    const p = easeOutCubic(t / 0.9);
    const padX = 42;
    const padY = 26;

    ctx.save();
    ctx.strokeStyle = palette.primary;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.85 * p;
    const boxW = (b.maxX - b.minX + padX * 2) * p;
    const boxH = b.maxY - b.minY + padY * 2;
    ctx.strokeRect(width / 2 - boxW / 2, b.minY - padY, boxW, boxH);

    const bars = 12;
    for (let i = 0; i < bars; i++) {
      const bh = 8 + Math.abs(Math.sin(t * 4.5 + i * 0.7)) * 22;
      const bx = width / 2 - ((bars - 1) * 14) / 2 + i * 14;
      ctx.fillStyle = i % 2 === 0 ? palette.primary : palette.secondary;
      ctx.fillRect(bx - 3, b.maxY + padY + 14, 6, bh);
    }
    ctx.restore();

    drawBaseText(ctx, sample.layout, palette, opts, t, 'default');
  }

  const ENGINE_MAP = {
    floral: renderFloral,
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
