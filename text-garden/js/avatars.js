/* ==========================================================================
   TypeBloom Studio v3.5 — 43 Handcrafted Cartoon Avatar Vector Engine
   Every Marvel hero, Bollywood & Tollywood star, Football & Cricket legend,
   Hollywood icon, and Anime warrior has a distinct stylized cartoon avatar.
   Supports proper Left & Right mirrored poses and returns exact live
   { handX, handY } anchor coordinates so webs, beams, portals, blades,
   footballs, and sixers launch directly from their hands!
   ========================================================================== */

(function (global) {
  'use strict';

  function easeOutBack(x) {
    const t = Math.max(0, Math.min(1, x));
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function drawShadow(ctx, x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     DEDICATED BESPOKE HERO AVATARS (Each drawn in local space facing RIGHT;
     automatically mirrored horizontally when pose === 'right')
     ------------------------------------------------------------------------ */

  // 1. SPIDER-MAN
  function drawSpiderManLocal(ctx, t) {
    const swing = Math.sin(t * 2.6) * 0.08;
    const bob = Math.sin(t * 3.2) * 8;

    // Overhead silk line
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-34, -260);
    ctx.quadraticCurveTo(-14, -120, -18, -42 + bob);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(swing);

    // Back leg + red boot
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.roundRect(-34, 22, 22, 42, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(-36, 48, 26, 20, 8); ctx.fill(); ctx.stroke();

    // Torso
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(-26, -16, 52, 54, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath(); ctx.roundRect(-26, 4, 12, 32, 6); ctx.roundRect(14, 4, 12, 32, 6); ctx.fill();

    // Chest spider emblem
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.ellipse(0, 8, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
    for (let leg = -1; leg <= 1; leg++) {
      ctx.beginPath();
      ctx.moveTo(-4, 8 + leg * 3); ctx.lineTo(-12, 6 + leg * 6);
      ctx.moveTo(4, 8 + leg * 3); ctx.lineTo(12, 6 + leg * 6);
      ctx.stroke();
    }

    // Back arm holding swing line
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(-36, -44, 16, 40, 8); ctx.fill(); ctx.stroke();

    // Front web-shooting arm
    const armAngle = -0.15 + Math.sin(t * 4.5) * 0.08;
    ctx.save();
    ctx.translate(18, -2);
    ctx.rotate(armAngle);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(0, -9, 54, 18, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(46, -6, 9, 12);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(58, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Head mask + web lines + angular white eyes
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.ellipse(2, -40, 26, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.2;
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(2, -40); ctx.lineTo(2 + Math.cos(a) * 25, -40 + Math.sin(a) * 28); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-16, -48); ctx.quadraticCurveTo(-5, -46, -2, -36); ctx.quadraticCurveTo(-13, -32, -16, -48); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -48); ctx.quadraticCurveTo(11, -46, 8, -36); ctx.quadraticCurveTo(19, -32, 22, -48); ctx.fill(); ctx.stroke();
    ctx.restore();

    return { lx: 18 + Math.cos(armAngle) * 62, ly: bob - 2 + Math.sin(armAngle) * 62 };
  }

  // 2. IRON MAN
  function drawIronManLocal(ctx, t) {
    const hover = Math.sin(t * 3.5) * 10;
    ctx.save();
    ctx.translate(0, hover);

    const flameH = 28 + Math.sin(t * 28) * 10;
    const fg = ctx.createLinearGradient(0, 52, 0, 52 + flameH);
    fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.4, '#38bdf8'); fg.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-22, 52); ctx.lineTo(-12, 52 + flameH); ctx.lineTo(-2, 52); ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, 52); ctx.lineTo(14, 52 + flameH); ctx.lineTo(24, 52); ctx.fill();

    ctx.fillStyle = '#b91c1c'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(-28, -16, 56, 68, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eab308'; ctx.fillRect(-18, -10, 36, 16);

    ctx.fillStyle = '#e0f2fe'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(0, 8, 9, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

    ctx.fillStyle = '#b91c1c';
    ctx.beginPath(); ctx.roundRect(20, -10, 52, 18, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0f2fe'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(74, -1, 10, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

    ctx.fillStyle = '#b91c1c';
    ctx.beginPath(); ctx.roundRect(-23, -68, 46, 52, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.roundRect(-16, -60, 32, 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0f2fe'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12;
    ctx.fillRect(-12, -46, 10, 5); ctx.fillRect(3, -46, 10, 5);
    ctx.restore();

    return { lx: 76, ly: hover - 1 };
  }

  // 3. DOCTOR DOOM
  function drawDoctorDoomLocal(ctx, t) {
    const hover = Math.sin(t * 2.2) * 6;
    ctx.save();
    ctx.translate(0, hover);

    ctx.fillStyle = '#065f46'; ctx.strokeStyle = '#022c22'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-36, -24); ctx.lineTo(36, -24); ctx.lineTo(46, 70); ctx.lineTo(-46, 70); ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.beginPath(); ctx.roundRect(-22, -14, 44, 54, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(-18, -12, 6, 0, Math.PI * 2); ctx.arc(18, -12, 6, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.roundRect(18, -12, 50, 16, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4ade80'; ctx.shadowColor = '#10b981'; ctx.shadowBlur = 24;
    ctx.beginPath(); ctx.arc(72, -4, 12 + Math.sin(t * 8) * 2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

    ctx.fillStyle = '#047857';
    ctx.beginPath(); ctx.arc(0, -42, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath(); ctx.roundRect(-17, -60, 34, 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4ade80'; ctx.shadowColor = '#4ade80'; ctx.shadowBlur = 10;
    ctx.fillRect(-11, -46, 8, 4); ctx.fillRect(3, -46, 8, 4);
    ctx.restore();

    return { lx: 74, ly: hover - 4 };
  }

  // 4. THANOS (Purple Titan + Gold Armor + 6-Stone Infinity Gauntlet!)
  function drawThanosLocal(ctx, t) {
    const bob = Math.sin(t * 2.1) * 5;
    ctx.save();
    ctx.translate(0, bob);
    drawShadow(ctx, 0, 76, 40, 11);

    ctx.fillStyle = '#1e1b4b'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.roundRect(-34, -18, 68, 72, 16); ctx.fill(); ctx.stroke();
    // Gold shoulder pauldrons & chest trim
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.roundRect(-38, -22, 24, 20, 8); ctx.roundRect(14, -22, 24, 20, 8); ctx.fill(); ctx.stroke();
    ctx.fillRect(-20, -4, 40, 14);

    // Infinity Gauntlet raised!
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.roundRect(22, -14, 52, 20, 9); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(76, -4, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 6 Infinity Stones glowing!
    const stones = ['#ef4444', '#3b82f6', '#a855f7', '#f97316', '#22c55e', '#fef08a'];
    stones.forEach((col, i) => {
      const a = (i / 6) * Math.PI * 2 + t * 1.5;
      ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(76 + Math.cos(a) * 7, -4 + Math.sin(a) * 7, 3.2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.shadowBlur = 0;

    // Purple Head + Gold Helmet + Chin grooves
    ctx.fillStyle = '#7e22ce';
    ctx.beginPath(); ctx.roundRect(-24, -68, 48, 52, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.arc(0, -54, 25, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-13, -48, 9, 4); ctx.fillRect(4, -48, 9, 4);
    ctx.strokeStyle = '#581c87'; ctx.lineWidth = 1.6;
    for (let g = -8; g <= 8; g += 4) {
      ctx.beginPath(); ctx.moveTo(g, -28); ctx.lineTo(g, -18); ctx.stroke();
    }
    ctx.restore();

    return { lx: 80, ly: bob - 4 };
  }

  // 5. BLACK PANTHER (Vibranium Suit + Cat Ears + Glowing Purple Claws!)
  function drawBlackPantherLocal(ctx, t) {
    const bob = Math.sin(t * 3.4) * 6;
    ctx.save();
    ctx.translate(0, bob);
    drawShadow(ctx, 0, 74, 34, 9);

    ctx.fillStyle = '#111827'; ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-26, -14, 52, 62, 15); ctx.fill(); ctx.stroke();

    // Silver-purple Vibranium necklace
    ctx.fillStyle = '#e2e8f0';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.moveTo(i * 6, -12); ctx.lineTo(i * 6 + 3, -2); ctx.lineTo(i * 6 - 3, -2); ctx.closePath(); ctx.fill();
    }

    // Slashing Claw Arm
    const ang = -0.25 + Math.sin(t * 5) * 0.14;
    ctx.save();
    ctx.translate(20, -4); ctx.rotate(ang);
    ctx.fillStyle = '#111827'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(0, -8, 48, 16, 8); ctx.fill(); ctx.stroke();
    // Glowing vibranium claws
    ctx.strokeStyle = '#c084fc'; ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 14; ctx.lineWidth = 2.6;
    for (let c = -6; c <= 6; c += 4) {
      ctx.beginPath(); ctx.moveTo(48, c); ctx.lineTo(66, c - 3); ctx.stroke();
    }
    ctx.restore();

    // Panther Mask + Cat Ears
    ctx.fillStyle = '#111827'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-20, -52); ctx.lineTo(-24, -74); ctx.lineTo(-6, -60); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -52); ctx.lineTo(24, -74); ctx.lineTo(6, -60); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -42, 23, 27, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Glowing violet eyes
    ctx.fillStyle = '#e9d5ff'; ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 12;
    ctx.fillRect(-13, -46, 10, 4); ctx.fillRect(3, -46, 10, 4);
    ctx.restore();

    return { lx: 20 + Math.cos(ang) * 64, ly: bob - 4 + Math.sin(ang) * 64 };
  }

  // 6. DEADPOOL (Crimson-Black Mask + Twin Back Katanas!)
  function drawDeadpoolLocal(ctx, t) {
    const bob = Math.sin(t * 4.0) * 6;
    ctx.save();
    ctx.translate(0, bob);
    drawShadow(ctx, 0, 74, 34, 9);

    // Crossed Katanas behind back
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-34, -58); ctx.lineTo(34, 24); ctx.moveTo(34, -58); ctx.lineTo(-34, 24); ctx.stroke();

    // Red & Black Suit
    ctx.fillStyle = '#b91c1c'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(-26, -14, 52, 62, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#18181b'; ctx.fillRect(-26, 26, 52, 10);
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, 31, 6, 0, Math.PI * 2); ctx.fill();

    // Sword Arm
    const ang = -0.2 + Math.sin(t * 5.2) * 0.14;
    ctx.save();
    ctx.translate(20, -4); ctx.rotate(ang);
    ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.roundRect(0, -8, 46, 16, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f8fafc'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 14; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(96, -24); ctx.stroke();
    ctx.restore();

    // Iconic Mask with Black Eye Patches + White Eyes
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.ellipse(0, -42, 24, 27, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.ellipse(-10, -43, 8, 12, -0.15, 0, Math.PI * 2); ctx.ellipse(10, -43, 8, 12, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(-10, -43, 4, 2.5, 0, 0, Math.PI * 2); ctx.ellipse(10, -43, 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    return { lx: 20 + Math.cos(ang) * 86, ly: bob - 4 + Math.sin(ang) * 86 };
  }

  // 7. BATMAN (Dark Cowl + Scalloped Cape + Yellow Emblem + Batarang!)
  function drawBatmanLocal(ctx, t) {
    const hover = Math.sin(t * 2.4) * 5;
    ctx.save();
    ctx.translate(0, hover);

    // Wide Bat Cape
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, -18); ctx.lineTo(-56, 68); ctx.quadraticCurveTo(-24, 52, 0, 68);
    ctx.quadraticCurveTo(24, 52, 48, 68); ctx.lineTo(24, -18); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Charcoal Armor + Gold Utility Belt + Bat Logo
    ctx.fillStyle = '#334155'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-25, -14, 50, 58, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(0, 4, 13, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.ellipse(0, 4, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eab308'; ctx.fillRect(-25, 28, 50, 8);

    // Batarang Throw Arm
    const ang = -0.18 + Math.sin(t * 4) * 0.12;
    ctx.save();
    ctx.translate(20, -4); ctx.rotate(ang);
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(0, -8, 46, 16, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(46, 0); ctx.lineTo(66, -12); ctx.lineTo(58, 0); ctx.lineTo(66, 12); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Bat Cowl + Tall Ears
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-20, -54); ctx.lineTo(-22, -80); ctx.lineTo(-8, -62); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, -54); ctx.lineTo(22, -80); ctx.lineTo(8, -62); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-22, -64, 44, 48, 16); ctx.fill(); ctx.stroke();
    // Chin
    ctx.fillStyle = '#f1c27d'; ctx.beginPath(); ctx.roundRect(-12, -32, 24, 16, 6); ctx.fill();
    // White Eyes
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-13, -46, 9, 4); ctx.fillRect(4, -46, 9, 4);
    ctx.restore();

    return { lx: 20 + Math.cos(ang) * 64, ly: hover - 4 + Math.sin(ang) * 64 };
  }

  // 8. LEWIS HAMILTON F1 (Racing Suit + Glossy F1 Helmet + Gold Visor!)
  function drawF1RacerLocal(ctx, t) {
    const bob = Math.sin(t * 6) * 3;
    ctx.save();
    ctx.translate(0, bob);
    drawShadow(ctx, 0, 74, 34, 9);

    ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(-26, -14, 52, 62, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.fillRect(-26, 6, 52, 8);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 16px Outfit, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('44', 0, 34);

    // Steering / Trophy Fist Arm
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(20, -10, 48, 16, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(70, -2, 10, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;

    // F1 Helmet + Glowing Gold Visor
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, -42, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-16, -50, 36, 15, 6); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();

    return { lx: 72, ly: bob - 2 };
  }

  /* ------------------------------------------------------------------------
     9. STYLIZED SUPERSTAR / ATHLETE / HERO AVATAR (Bespoke Outfit, Hair,
        Beard, Crown, Shades, Props, Numbers & Action Pose per Star)
     ------------------------------------------------------------------------ */
  function drawStylizedStarLocal(ctx, t, cfg) {
    const bob = Math.sin(t * 3.0) * 6;
    ctx.save();
    ctx.translate(0, bob);

    drawShadow(ctx, 0, 74, 36, 10);

    // Optional Flowing Cape
    if (cfg.capeColor) {
      ctx.fillStyle = cfg.capeColor;
      ctx.beginPath();
      ctx.moveTo(-26, -16);
      ctx.lineTo(-52 - Math.sin(t * 4) * 8, 66);
      ctx.lineTo(38, 66);
      ctx.lineTo(26, -16);
      ctx.closePath();
      ctx.fill();
    }

    // Body / Jersey / Jacket
    ctx.fillStyle = cfg.outfitColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-28, -14, 56, 62, 16);
    ctx.fill(); ctx.stroke();

    // Optional collar / lapel accent
    if (cfg.lapelColor) {
      ctx.fillStyle = cfg.lapelColor;
      ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(0, 12); ctx.lineTo(10, -14); ctx.closePath(); ctx.fill();
    }

    // Optional jersey stripes & number
    if (cfg.stripeColor) {
      ctx.fillStyle = cfg.stripeColor;
      ctx.fillRect(-14, -14, 10, 62);
      ctx.fillRect(6, -14, 10, 62);
    }
    if (cfg.number) {
      ctx.fillStyle = cfg.numColor || '#ffffff';
      ctx.font = '800 20px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.number, 0, 18);
    }

    // Left arm
    ctx.fillStyle = cfg.outfitColor;
    if (cfg.pose === 'spread') {
      ctx.save(); ctx.translate(-26, -4); ctx.rotate(0.28);
      ctx.beginPath(); ctx.roundRect(-48, -8, 48, 16, 8); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (cfg.pose === 'bolt') {
      ctx.save(); ctx.translate(-24, -6); ctx.rotate(-0.65);
      ctx.beginPath(); ctx.roundRect(-48, -8, 48, 16, 8); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.roundRect(-42, -6, 16, 38, 8); ctx.fill(); ctx.stroke();
    }

    // Action Right Arm + Prop
    const swingA = cfg.pose === 'bat'
      ? -0.78 + Math.sin(t * 5) * 0.45
      : cfg.pose === 'spread'
      ? -0.28
      : cfg.pose === 'bolt'
      ? -0.58
      : -0.15 + Math.sin(t * 3.5) * 0.12;

    ctx.save();
    ctx.translate(22, -4);
    ctx.rotate(swingA);
    ctx.fillStyle = cfg.outfitColor;
    ctx.beginPath(); ctx.roundRect(0, -8, 48, 16, 8); ctx.fill(); ctx.stroke();

    // Optional Salman Bracelet glint
    if (cfg.bracelet) {
      ctx.fillStyle = '#38bdf8'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14;
      ctx.fillRect(36, -9, 8, 18); ctx.shadowBlur = 0;
    }

    // Hand
    ctx.fillStyle = cfg.skinColor || '#f1c27d';
    ctx.beginPath(); ctx.arc(52, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Signature Props
    if (cfg.prop === 'bat') {
      ctx.fillStyle = '#eab308';
      ctx.beginPath(); ctx.roundRect(50, -52, 12, 54, 4); ctx.fill(); ctx.stroke();
    } else if (cfg.prop === 'hammer') {
      ctx.fillStyle = '#78350f'; ctx.fillRect(50, -34, 6, 38);
      ctx.fillStyle = '#94a3b8'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.roundRect(38, -50, 30, 18, 4); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (cfg.prop === 'katana' || cfg.prop === 'lightsaber') {
      ctx.strokeStyle = '#ffffff';
      ctx.shadowColor = cfg.accent || '#38bdf8'; ctx.shadowBlur = 20;
      ctx.lineWidth = cfg.prop === 'lightsaber' ? 6 : 4;
      ctx.beginPath(); ctx.moveTo(52, 0); ctx.lineTo(110, -34); ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (cfg.prop === 'portal' || cfg.prop === 'fire') {
      const col = cfg.prop === 'fire' ? '#ef4444' : '#f97316';
      ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(66, 0, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (cfg.prop === 'ball') {
      ctx.fillStyle = cfg.ballColor || '#facc15';
      ctx.shadowColor = cfg.ballColor || '#facc15'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(66, 10, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (cfg.prop === 'torch') {
      ctx.fillStyle = '#78350f'; ctx.fillRect(48, -24, 6, 30);
      ctx.fillStyle = '#f97316'; ctx.shadowColor = '#f97316'; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.arc(51, -30, 11 + Math.sin(t * 14) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    // Head
    ctx.fillStyle = cfg.skinColor || '#f1c27d';
    ctx.beginPath(); ctx.arc(0, -40, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Optional Crown (LeBron / Yash KGF)
    if (cfg.crown) {
      ctx.fillStyle = '#facc15'; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(-16, -64); ctx.lineTo(-12, -80); ctx.lineTo(-4, -70);
      ctx.lineTo(0, -84); ctx.lineTo(4, -70); ctx.lineTo(12, -80); ctx.lineTo(16, -64);
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    }

    // Hair
    ctx.fillStyle = cfg.hairColor || '#111827';
    ctx.beginPath();
    ctx.arc(0, -45, 25, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineTo(24, -44); ctx.lineTo(-24, -44); ctx.closePath();
    ctx.fill();

    // Optional Cricket Cap (Sachin)
    if (cfg.capColor) {
      ctx.fillStyle = cfg.capColor;
      ctx.beginPath(); ctx.arc(0, -48, 25, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillRect(0, -52, 32, 6);
    }

    // Optional Sacred Tilak (Rishab Shetty Kantara)
    if (cfg.tilak) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-2, -52, 4, 10);
    }

    // Beard
    if (cfg.beard) {
      ctx.fillStyle = cfg.beardColor || cfg.hairColor || '#111827';
      ctx.beginPath();
      ctx.arc(0, -34, 19, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.fill();
    }

    // Shades or Eyes
    if (cfg.shades) {
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.roundRect(-17, -46, 15, 9, 3); ctx.roundRect(2, -46, 15, 9, 3); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.arc(-8, -42, 3, 0, Math.PI * 2); ctx.arc(8, -42, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Smile
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -33, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    ctx.restore();

    return {
      lx: 22 + Math.cos(swingA) * 58,
      ly: bob - 4 + Math.sin(swingA) * 58
    };
  }

  const STAR_PROFILES = {
    // Marvel
    'Thor': { outfitColor: '#1e293b', capeColor: '#dc2626', hairColor: '#facc15', beard: true, prop: 'hammer' },
    'Doctor Strange': { outfitColor: '#1d4ed8', capeColor: '#dc2626', hairColor: '#1f2937', beard: true, prop: 'portal' },

    // Bollywood
    'Shah Rukh Khan': { outfitColor: '#111827', lapelColor: '#f59e0b', hairColor: '#111827', shades: true, pose: 'spread' },
    'Salman Khan': { outfitColor: '#1e3a8a', hairColor: '#111827', shades: true, bracelet: true },
    'Hrithik Roshan': { outfitColor: '#334155', lapelColor: '#38bdf8', hairColor: '#451a03', shades: true },
    'Ranbir Kapoor': { outfitColor: '#7f1d1d', hairColor: '#111827', beard: true, prop: 'fire' },
    'Akshay Kumar': { outfitColor: '#3f3f46', lapelColor: '#f97316', hairColor: '#18181b', shades: true, prop: 'fire' },
    'Aamir Khan': { outfitColor: '#44403c', lapelColor: '#f5f5f4', hairColor: '#1c1917' },
    'Ranveer Singh': { outfitColor: '#c2410c', lapelColor: '#facc15', hairColor: '#111827', beard: true, shades: true, pose: 'spread' },
    'Amitabh Bachchan': { outfitColor: '#18181b', lapelColor: '#facc15', hairColor: '#e2e8f0', beard: true, beardColor: '#f8fafc', shades: true },

    // Tollywood & South
    'Allu Arjun': { outfitColor: '#991b1b', hairColor: '#1c1917', beard: true, shades: true, prop: 'fire' },
    'Prabhas': { outfitColor: '#78350f', capeColor: '#b45309', hairColor: '#111827', beard: true, prop: 'katana', accent: '#facc15' },
    'Ram Charan': { outfitColor: '#c2410c', hairColor: '#111827', beard: true, prop: 'fire' },
    'Jr NTR': { outfitColor: '#0369a1', hairColor: '#111827', beard: true, prop: 'portal' },
    'Yash': { outfitColor: '#1c1917', lapelColor: '#eab308', hairColor: '#111827', beard: true, shades: true, crown: true },
    'Rajinikanth': { outfitColor: '#18181b', lapelColor: '#facc15', hairColor: '#3f3f46', shades: true },
    'Vijay': { outfitColor: '#7f1d1d', lapelColor: '#38bdf8', hairColor: '#111827', beard: true, prop: 'katana', accent: '#38bdf8' },
    'Rishab Shetty': { outfitColor: '#9a3412', hairColor: '#111827', beard: true, tilak: true, prop: 'torch' },

    // Football Legends
    'Cristiano Ronaldo': { outfitColor: '#f8fafc', numColor: '#111827', number: '7', hairColor: '#111827', pose: 'spread', prop: 'ball' },
    'Lionel Messi': { outfitColor: '#ffffff', stripeColor: '#38bdf8', numColor: '#0f172a', number: '10', hairColor: '#292524', beard: true, prop: 'ball' },
    'Neymar Jr': { outfitColor: '#facc15', numColor: '#15803d', number: '10', hairColor: '#111827', prop: 'ball' },
    'Kylian Mbappe': { outfitColor: '#1d4ed8', number: '9', hairColor: '#111827', prop: 'ball', skinColor: '#8d5524' },
    'Erling Haaland': { outfitColor: '#38bdf8', numColor: '#0f172a', number: '9', hairColor: '#fef08a', prop: 'ball' },
    'Jude Bellingham': { outfitColor: '#f8fafc', numColor: '#111827', number: '5', hairColor: '#111827', pose: 'spread', skinColor: '#c68642' },
    'David Beckham': { outfitColor: '#dc2626', number: '7', hairColor: '#fde047', beard: true, prop: 'ball' },

    // Cricket & World Sports
    'Virat Kohli': { outfitColor: '#1d4ed8', number: '18', hairColor: '#111827', beard: true, pose: 'bat', prop: 'bat' },
    'MS Dhoni': { outfitColor: '#0284c7', number: '7', hairColor: '#111827', pose: 'bat', prop: 'bat' },
    'Rohit Sharma': { outfitColor: '#1d4ed8', number: '45', hairColor: '#111827', beard: true, pose: 'bat', prop: 'bat' },
    'Sachin Tendulkar': { outfitColor: '#2563eb', number: '10', hairColor: '#111827', capColor: '#1d4ed8', pose: 'bat', prop: 'bat' },
    'LeBron James': { outfitColor: '#7e22ce', numColor: '#facc15', number: '23', hairColor: '#111827', beard: true, crown: true, prop: 'ball', ballColor: '#f97316', skinColor: '#8d5524' },
    'Usain Bolt': { outfitColor: '#facc15', stripeColor: '#16a34a', numColor: '#111827', hairColor: '#111827', pose: 'bolt', skinColor: '#7c4724' },

    // Hollywood & Anime
    'Jedi Knight': { outfitColor: '#78350f', capeColor: '#451a03', hairColor: '#451a03', beard: true, prop: 'lightsaber', accent: '#38bdf8' },
    'John Wick': { outfitColor: '#09090b', lapelColor: '#e2e8f0', hairColor: '#09090b', beard: true, prop: 'portal' },
    'Anime Samurai': { outfitColor: '#10b981', capeColor: '#111827', hairColor: '#450a0a', prop: 'katana', accent: '#38bdf8' },
    'Cyber Ninja': { outfitColor: '#0f172a', lapelColor: '#00f5d4', hairColor: '#1e1b4b', shades: true, prop: 'katana', accent: '#ff007f' }
  };

  const AVATAR_GROUPS = [
    { group: 'Marvel Heroes', items: ['Spider-Man', 'Iron Man', 'Doctor Doom', 'Thor', 'Doctor Strange', 'Thanos', 'Black Panther', 'Deadpool'] },
    { group: 'Bollywood Stars', items: ['Shah Rukh Khan', 'Salman Khan', 'Hrithik Roshan', 'Ranbir Kapoor', 'Akshay Kumar', 'Aamir Khan', 'Ranveer Singh', 'Amitabh Bachchan'] },
    { group: 'Tollywood & South', items: ['Allu Arjun', 'Prabhas', 'Ram Charan', 'Jr NTR', 'Yash', 'Rajinikanth', 'Vijay', 'Rishab Shetty'] },
    { group: 'Football Legends', items: ['Cristiano Ronaldo', 'Lionel Messi', 'Neymar Jr', 'Kylian Mbappe', 'Erling Haaland', 'Jude Bellingham', 'David Beckham'] },
    { group: 'Cricket & World Sports', items: ['Virat Kohli', 'MS Dhoni', 'Rohit Sharma', 'Sachin Tendulkar', 'Lewis Hamilton', 'LeBron James', 'Usain Bolt'] },
    { group: 'Hollywood & Anime', items: ['Batman', 'Jedi Knight', 'John Wick', 'Anime Samurai', 'Cyber Ninja'] }
  ];

  function drawAvatar(ctx, width, height, avatarId, pose, t) {
    if (!avatarId || avatarId === 'none') return null;

    const enter = easeOutBack(t / 0.72);
    const scale = Math.min(width, height) / 560;
    const isRight = pose === 'right';
    const dir = isRight ? -1 : 1;

    const baseX = isRight
      ? width - 112 * scale + (1 - enter) * 170 * scale
      : 112 * scale - (1 - enter) * 170 * scale;
    const baseY = pose === 'top-left' ? height * 0.34 : height * 0.56;

    ctx.save();
    ctx.translate(baseX, baseY);
    ctx.scale(dir * scale, scale);

    let localHand = { lx: 64, ly: 0 };
    if (avatarId === 'Spider-Man') localHand = drawSpiderManLocal(ctx, t);
    else if (avatarId === 'Iron Man') localHand = drawIronManLocal(ctx, t);
    else if (avatarId === 'Doctor Doom') localHand = drawDoctorDoomLocal(ctx, t);
    else if (avatarId === 'Thanos') localHand = drawThanosLocal(ctx, t);
    else if (avatarId === 'Black Panther') localHand = drawBlackPantherLocal(ctx, t);
    else if (avatarId === 'Deadpool') localHand = drawDeadpoolLocal(ctx, t);
    else if (avatarId === 'Batman') localHand = drawBatmanLocal(ctx, t);
    else if (avatarId === 'Lewis Hamilton') localHand = drawF1RacerLocal(ctx, t);
    else {
      const cfg = STAR_PROFILES[avatarId] || STAR_PROFILES['Anime Samurai'];
      localHand = drawStylizedStarLocal(ctx, t, cfg);
    }

    ctx.restore();

    return {
      handX: baseX + dir * localHand.lx * scale,
      handY: baseY + localHand.ly * scale
    };
  }

  global.TypeBloomAvatars = {
    drawAvatar,
    STAR_PROFILES,
    AVATAR_GROUPS
  };
})(typeof window !== 'undefined' ? window : globalThis);
