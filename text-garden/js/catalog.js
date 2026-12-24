/* ==========================================================================
   TypeBloom Studio v3.5 — 720 Handcrafted High-Quality Text Animations
   - Every single character across Marvel, Bollywood, Tollywood, Football,
     Cricket/Sports, Hollywood & Anime has their OWN dedicated Cartoon Avatar
     plus Clean/Blank no-avatar variants!
   ========================================================================== */

(function (global) {
  'use strict';

  const CATEGORIES = [
    { id: 'all', label: 'All (720)', icon: '✦' },
    { id: 'half_floral', label: 'Half Floral (Clean Text)', icon: '🌸' },
    { id: 'floral', label: 'Full Floral Garden', icon: '🌹' },
    { id: 'marvel', label: 'Spider-Man, Iron Man & Heroes', icon: '🕸️' },
    { id: 'bollywood', label: 'SRK, Salman & Hindi Stars', icon: '🎬' },
    { id: 'tollywood', label: 'Allu Arjun, Prabhas & South', icon: '🔥' },
    { id: 'football', label: 'Ronaldo, Messi & Football', icon: '⚽' },
    { id: 'sports', label: 'Kohli, Dhoni & Sports', icon: '🏏' },
    { id: 'anime', label: 'Anime & Samurai VFX', icon: '⚔️' },
    { id: 'hollywood', label: 'Hollywood & Sci-Fi', icon: '🎥' },
    { id: 'pro_vfx', label: 'Pro Motion / Neon / Fire / Gold', icon: '✨' }
  ];

  const IN_ANIMATIONS = [
    { id: 'typewriter', label: 'Typewriter (Letter by Letter)' },
    { id: 'webwrite', label: 'Stroke / Web Write-On' },
    { id: 'wordpop', label: 'Word-by-Word Elastic Pop' },
    { id: 'fade', label: 'Cinema Fade In' },
    { id: 'slideup', label: 'CapCut Masked Slide Up' },
    { id: 'slidedown', label: 'Staggered Drop Down' },
    { id: 'zoomin', label: 'Blockbuster Zoom Slam' },
    { id: 'bounce', label: 'Elastic Bounce Per Letter' },
    { id: 'blurin', label: 'Lens Focus Pull (Blur In)' },
    { id: 'flip3d', label: '3D Letter Flip In' },
    { id: 'glitchdecode', label: 'Matrix / Glitch Decode' },
    { id: 'wavein', label: 'Ocean Wave Cascade' },
    { id: 'slashin', label: 'Anime Katana Slash In' },
    { id: 'instant', label: 'Instant (Hold)' }
  ];

  const OUT_ANIMATIONS = [
    { id: 'fadeout', label: 'Smooth Fade Out' },
    { id: 'wither', label: 'Wither & Float Away' },
    { id: 'backspace', label: 'Typewriter Backspace Out' },
    { id: 'slidedown', label: 'Slide Down Exit' },
    { id: 'zoomout', label: 'Zoom Out Vanish' },
    { id: 'snapdust', label: 'Snap Dust Disintegrate' },
    { id: 'glitchout', label: 'Glitch Power-Off' },
    { id: 'none', label: 'None (Hold Till End)' }
  ];

  const FONTS = [
    "'Playfair Display', Georgia, serif",
    "'Cormorant Garamond', Georgia, serif",
    "'Cinzel', Georgia, serif",
    "'Noto Serif JP', serif",
    "'Syne', sans-serif",
    "'Outfit', sans-serif",
    "'Space Grotesk', sans-serif",
    "'JetBrains Mono', monospace"
  ];

  const PALETTES = [
    { id: 'rose-noir', name: 'Rose Noir', bg: '#0c080c', bg2: '#200d18', text: '#fff5f7', primary: '#ff3b77', secondary: '#ff9ebb', accent: '#4ade80' },
    { id: 'paper-garden', name: 'Paper Garden', bg: '#f7f3eb', bg2: '#ebe2d3', text: '#1d241e', primary: '#d9385a', secondary: '#f4a261', accent: '#2d6a4f' },
    { id: 'blush-ivory', name: 'Blush Ivory', bg: '#fff5f7', bg2: '#ffe4ea', text: '#261018', primary: '#e11d48', secondary: '#fb7185', accent: '#15803d' },
    { id: 'sakura-dusk', name: 'Sakura Dusk', bg: '#130d1e', bg2: '#2c1738', text: '#fff0f6', primary: '#ff85b3', secondary: '#ffd6e7', accent: '#a855f7' },
    { id: 'moss-ivory', name: 'Moss & Ivory', bg: '#0f1712', bg2: '#1a2e22', text: '#f0fdf4', primary: '#4ade80', secondary: '#a7f3d0', accent: '#facc15' },
    { id: 'spidey-web', name: 'Spider-Man Web', bg: '#090a14', bg2: '#220b16', text: '#ffffff', primary: '#ef4444', secondary: '#f8fafc', accent: '#3b82f6' },
    { id: 'stark-arc', name: 'Iron Man Arc HUD', bg: '#080406', bg2: '#24080c', text: '#fff7ed', primary: '#ef4444', secondary: '#38bdf8', accent: '#facc15' },
    { id: 'doom-latveria', name: 'Doctor Doom Emerald', bg: '#040d08', bg2: '#0a2618', text: '#e2e8f0', primary: '#10b981', secondary: '#94a3b8', accent: '#4ade80' },
    { id: 'thor-storm', name: 'Stormbreaker Blue', bg: '#050b16', bg2: '#0e2242', text: '#f0f9ff', primary: '#38bdf8', secondary: '#e0f2fe', accent: '#facc15' },
    { id: 'eldritch-portal', name: 'Eldritch Portal', bg: '#090604', bg2: '#261406', text: '#fffbeb', primary: '#f97316', secondary: '#fde047', accent: '#fb923c' },
    { id: 'srk-gold', name: 'SRK Golden Spotlight', bg: '#14070c', bg2: '#330e1c', text: '#fef9c3', primary: '#f59e0b', secondary: '#fb7185', accent: '#fde047' },
    { id: 'salman-steel', name: 'Steel Bracelet Blue', bg: '#060c18', bg2: '#0f2342', text: '#f8fafc', primary: '#38bdf8', secondary: '#94a3b8', accent: '#facc15' },
    { id: 'pushpa-fire', name: 'Red Sandalwood Fire', bg: '#100505', bg2: '#300b07', text: '#fff7ed', primary: '#dc2626', secondary: '#f59e0b', accent: '#fbbf24' },
    { id: 'rrr-water', name: 'Ocean Surge Cyan', bg: '#040d1a', bg2: '#0b2545', text: '#f0f9ff', primary: '#00b4ff', secondary: '#7dd3fc', accent: '#facc15' },
    { id: 'kgf-gold', name: '24K Gold Mine', bg: '#0b0905', bg2: '#241b09', text: '#fef9c3', primary: '#eab308', secondary: '#fde047', accent: '#fb923c' },
    { id: 'ronaldo-siuuu', name: 'SIUUU Gold & White', bg: '#08090e', bg2: '#1d190c', text: '#ffffff', primary: '#facc15', secondary: '#e2e8f0', accent: '#38bdf8' },
    { id: 'messi-wc', name: 'World Cup Albiceleste', bg: '#041018', bg2: '#0b2638', text: '#ffffff', primary: '#38bdf8', secondary: '#facc15', accent: '#ffffff' },
    { id: 'kohli-pyro', name: 'Team India Pyro', bg: '#050b1c', bg2: '#0e2252', text: '#ffffff', primary: '#3b82f6', secondary: '#f97316', accent: '#facc15' },
    { id: 'dhoni-cool', name: 'Captain Cool Cyan', bg: '#040e18', bg2: '#0a2540', text: '#f0f9ff', primary: '#06b6d4', secondary: '#facc15', accent: '#38bdf8' },
    { id: 'cyber-tokyo', name: 'Cyber Tokyo Neon', bg: '#070614', bg2: '#170b2e', text: '#ffffff', primary: '#00f5d4', secondary: '#ff007f', accent: '#fee440' },
    { id: 'demon-flame', name: 'Hinokami Flame', bg: '#0d0505', bg2: '#2e0a06', text: '#fff7ed', primary: '#ff4500', secondary: '#ffb703', accent: '#fb7185' },
    { id: 'matrix-code', name: 'Matrix Emerald', bg: '#020b05', bg2: '#06210f', text: '#dcfce7', primary: '#22c55e', secondary: '#86efac', accent: '#10b981' },
    { id: 'dune-spice', name: 'Arrakis Dune', bg: '#140d07', bg2: '#332011', text: '#fef3c7', primary: '#d97706', secondary: '#fbbf24', accent: '#38bdf8' },
    { id: 'obsidian-chrome', name: 'Obsidian Chrome', bg: '#07080a', bg2: '#181b22', text: '#f8fafc', primary: '#94a3b8', secondary: '#e2e8f0', accent: '#38bdf8' }
  ];

  const PALETTE_MAP = Object.create(null);
  PALETTES.forEach((p) => { PALETTE_MAP[p.id] = p; });

  const CATALOG = [];
  let nextId = 1;

  const LIGHT_ENGINES = new Set(['kinetic3d', 'motion', 'neon', 'luxury', 'cosmic', 'glitch', 'water', 'ink']);
  const RICH_VFX_ENGINES = new Set(['fire', 'electric']);
  const CHARACTER_ENGINES = new Set(['bollywood', 'tollywood', 'football', 'sports', 'anime', 'hollywood']);
  const CINEMATIC_IN_ANIMS = new Set(['webwrite', 'slashin', 'zoomin', 'flip3d']);

  function computeBaseCredits({ engine = 'motion', species = 0, hasAvatar = false, inAnim = 'typewriter' } = {}) {
    const eng = String(engine || 'motion').toLowerCase();
    const av = Boolean(hasAvatar);
    const sp = Number(species) || 0;
    const anim = String(inAnim || 'typewriter').toLowerCase();
    if (eng === 'marvel') {
      if (av && sp === 0) return 7;
      if (av) return 6;
      return 4;
    }
    if (eng === 'floral') return 5;
    if (eng === 'half_floral') return 4;
    if (CHARACTER_ENGINES.has(eng)) {
      if (av) return CINEMATIC_IN_ANIMS.has(anim) ? 6 : 5;
      return 3;
    }
    if (RICH_VFX_ENGINES.has(eng)) return 3;
    if (LIGHT_ENGINES.has(eng)) return 2;
    return 3;
  }

  function computeExportCredits({ engine = 'motion', species = 0, hasAvatar = false, inAnim = 'typewriter', format = 'mp4', resolution = 1080, fps = 30 } = {}) {
    const baseCredits = computeBaseCredits({ engine, species, hasAvatar, inAnim });
    const fmt = String(format || 'mp4').toLowerCase();
    const res = Number(resolution) || 1080;
    const frameRate = Number(fps) || 30;
    const isVideo = fmt !== 'png' && fmt !== 'svg';
    let sizeAddon = 0;
    let fpsAddon = 0;
    let alphaAddon = 0;
    if (isVideo) {
      if (res >= 2160) sizeAddon = 4;
      else if (res >= 1080) sizeAddon = 2;
      if (frameRate >= 60) fpsAddon = 2;
      if (fmt === 'webm-alpha') alphaAddon = 1;
    }
    return {
      baseCredits,
      sizeAddon,
      fpsAddon,
      alphaAddon,
      totalCredits: Math.max(2, baseCredits + sizeAddon + fpsAddon + alphaAddon)
    };
  }

  function addPreset(p) {
    const id = nextId++;
    const code = `#${String(id).padStart(3, '0')}`;
    const pal = PALETTE_MAP[p.paletteId] || PALETTES[0];
    CATALOG.push({
      id,
      code,
      name: p.name,
      subject: p.subject || p.name,
      category: p.category,
      engine: p.engine,
      species: p.species || 0,
      avatar: p.avatar || 'none',
      avatarPose: p.avatarPose || 'left',
      icon: p.icon || '✦',
      inAnim: p.inAnim || 'typewriter',
      outAnim: p.outAnim || 'fadeout',
      paletteId: p.paletteId,
      font: p.font || FONTS[0],
      density: p.density != null ? p.density : 1.0,
      speed: p.speed != null ? p.speed : 1.0,
      glow: p.glow != null ? p.glow : 0.65,
      creditCost: computeBaseCredits({ engine: p.engine, species: p.species || 0, hasAvatar: Boolean(p.avatar && p.avatar !== 'none'), inAnim: p.inAnim || 'typewriter' }),
      seed: (id * 2654435761) >>> 0,
      searchKey: `${p.name} ${p.subject || ''} ${p.category} ${p.avatar !== 'none' ? 'avatar cartoon' : 'clean blank'} ${pal.name}`.toLowerCase()
    });
  }

  // 1. HALF FLORAL (Clean Readable Text — 72 curated styles)
  const floralSpecies = ['Rose', 'Sakura', 'Lotus', 'Orchid', 'Sunflower', 'Lavender', 'Peony', 'Wisteria', 'Camellia'];
  const halfStyles = [
    { label: 'Corner Garland', inAnim: 'typewriter', outAnim: 'wither', pal: 'paper-garden' },
    { label: 'Top-Edge Sprout', inAnim: 'fade', outAnim: 'wither', pal: 'blush-ivory' },
    { label: 'Delicate Vine Trim', inAnim: 'slideup', outAnim: 'fadeout', pal: 'rose-noir' },
    { label: 'Botanical Accent', inAnim: 'blurin', outAnim: 'wither', pal: 'sakura-dusk' },
    { label: 'Clean Serif Bloom', inAnim: 'typewriter', outAnim: 'backspace', pal: 'moss-ivory' },
    { label: 'Pressed Petal Frame', inAnim: 'wavein', outAnim: 'fadeout', pal: 'paper-garden' },
    { label: 'Subtle Bud Flourish', inAnim: 'wordpop', outAnim: 'wither', pal: 'blush-ivory' },
    { label: 'Editorial Corner Stem', inAnim: 'webwrite', outAnim: 'wither', pal: 'rose-noir' }
  ];
  floralSpecies.forEach((fl, sIdx) => {
    halfStyles.forEach((st, k) => {
      addPreset({
        name: `Half-Floral ${fl} — ${st.label}`,
        subject: fl,
        category: 'half_floral',
        engine: 'half_floral',
        species: sIdx,
        icon: '🌸',
        inAnim: st.inAnim,
        outAnim: st.outAnim,
        paletteId: st.pal,
        font: FONTS[k % 2],
        density: 0.72
      });
    });
  });

  // 2. FULL FLORAL GARDEN (72 curated styles)
  const fullStyles = [
    { label: 'Lush Type Garden', inAnim: 'typewriter', outAnim: 'wither', pal: 'rose-noir' },
    { label: 'Living Vine Overgrowth', inAnim: 'webwrite', outAnim: 'wither', pal: 'paper-garden' },
    { label: 'Midnight Petal Cascade', inAnim: 'fade', outAnim: 'wither', pal: 'sakura-dusk' },
    { label: 'Wild Botanical Canopy', inAnim: 'wavein', outAnim: 'fadeout', pal: 'moss-ivory' },
    { label: 'Spring Meadow Bloom', inAnim: 'bounce', outAnim: 'wither', pal: 'blush-ivory' },
    { label: 'Enchanted Stem Swirl', inAnim: 'blurin', outAnim: 'wither', pal: 'rose-noir' },
    { label: 'Pollen Glow Garden', inAnim: 'wordpop', outAnim: 'wither', pal: 'sakura-dusk' },
    { label: 'Crown Blossom Loop', inAnim: 'slideup', outAnim: 'wither', pal: 'paper-garden' }
  ];
  floralSpecies.forEach((fl, sIdx) => {
    fullStyles.forEach((st, k) => {
      addPreset({
        name: `Full Floral ${fl} — ${st.label}`,
        subject: fl,
        category: 'floral',
        engine: 'floral',
        species: sIdx,
        icon: '🌹',
        inAnim: st.inAnim,
        outAnim: st.outAnim,
        paletteId: st.pal,
        font: FONTS[k % 3],
        density: 1.0
      });
    });
  });

  function addCharacterPack(catId, engineId, icon, roster) {
    const modes = [
      { suffix: 'Cartoon Avatar Action', pose: 'left', useAvatar: true, inAnim: 'webwrite', outAnim: 'fadeout' },
      { suffix: 'Avatar Typewriter', pose: 'left', useAvatar: true, inAnim: 'typewriter', outAnim: 'wither' },
      { suffix: 'Avatar Right-Side Pose', pose: 'right', useAvatar: true, inAnim: 'wordpop', outAnim: 'zoomout' },
      { suffix: 'Avatar Zoom Impact', pose: 'top-left', useAvatar: true, inAnim: 'zoomin', outAnim: 'snapdust' },
      { suffix: 'Clean VFX (No Avatar)', pose: 'left', useAvatar: false, inAnim: 'typewriter', outAnim: 'fadeout' },
      { suffix: 'Blank Cinema Title', pose: 'left', useAvatar: false, inAnim: 'slideup', outAnim: 'slidedown' },
      { suffix: 'Blank Slash Reveal', pose: 'left', useAvatar: false, inAnim: 'slashin', outAnim: 'snapdust' },
      { suffix: 'Blank Elastic Pop', pose: 'left', useAvatar: false, inAnim: 'bounce', outAnim: 'fadeout' }
    ];

    roster.forEach((ch) => {
      modes.forEach((m, idx) => {
        addPreset({
          name: `${ch.name} — ${ch.sig} (${m.suffix})`,
          subject: ch.name,
          category: catId,
          engine: engineId,
          species: ch.species,
          avatar: m.useAvatar ? ch.avatar : 'none',
          avatarPose: m.pose,
          icon,
          inAnim: idx === 0 && ch.defaultIn ? ch.defaultIn : m.inAnim,
          outAnim: m.outAnim,
          paletteId: ch.pal,
          font: FONTS[ch.fontIdx != null ? ch.fontIdx : 2]
        });
      });
    });
  }

  // 3. MARVEL HEROES & VILLAINS (64 styles — 8 unique avatars!)
  addCharacterPack('marvel', 'marvel', '🕸️', [
    { name: 'Spider-Man', sig: 'Web-Throw Writing', species: 0, avatar: 'Spider-Man', pal: 'spidey-web', fontIdx: 4, defaultIn: 'webwrite' },
    { name: 'Iron Man', sig: 'Arc HUD Laser Weld', species: 1, avatar: 'Iron Man', pal: 'stark-arc', fontIdx: 6, defaultIn: 'typewriter' },
    { name: 'Doctor Doom', sig: 'Latverian Emerald Magic', species: 2, avatar: 'Doctor Doom', pal: 'doom-latveria', fontIdx: 2, defaultIn: 'blurin' },
    { name: 'Thor', sig: 'Stormbreaker Lightning', species: 3, avatar: 'Thor', pal: 'thor-storm', fontIdx: 2, defaultIn: 'zoomin' },
    { name: 'Doctor Strange', sig: 'Eldritch Spark Portal', species: 4, avatar: 'Doctor Strange', pal: 'eldritch-portal', fontIdx: 2, defaultIn: 'wavein' },
    { name: 'Thanos', sig: 'Infinity Gauntlet Snap', species: 5, avatar: 'Thanos', pal: 'sakura-dusk', fontIdx: 2, defaultIn: 'fade' },
    { name: 'Black Panther', sig: 'Vibranium Claw Slash', species: 6, avatar: 'Black Panther', pal: 'cyber-tokyo', fontIdx: 4, defaultIn: 'slashin' },
    { name: 'Deadpool', sig: 'Katana Comic Burst', species: 9, avatar: 'Deadpool', pal: 'spidey-web', fontIdx: 4, defaultIn: 'bounce' }
  ]);

  // 4. BOLLYWOOD ACTORS (64 styles — 8 unique avatars!)
  addCharacterPack('bollywood', 'bollywood', '🎬', [
    { name: 'Shah Rukh Khan', sig: 'Iconic Arms Aura & Petals', species: 0, avatar: 'Shah Rukh Khan', pal: 'srk-gold', fontIdx: 0, defaultIn: 'fade' },
    { name: 'Salman Khan', sig: 'Steel Bracelet Glint', species: 1, avatar: 'Salman Khan', pal: 'salman-steel', fontIdx: 4, defaultIn: 'zoomin' },
    { name: 'Hrithik Roshan', sig: 'Chrome Wind Stream', species: 2, avatar: 'Hrithik Roshan', pal: 'obsidian-chrome', fontIdx: 6, defaultIn: 'slashin' },
    { name: 'Ranbir Kapoor', sig: 'Agni Astra Flame', species: 3, avatar: 'Ranbir Kapoor', pal: 'demon-flame', fontIdx: 2, defaultIn: 'webwrite' },
    { name: 'Akshay Kumar', sig: 'Khiladi Stunt Ring', species: 4, avatar: 'Akshay Kumar', pal: 'pushpa-fire', fontIdx: 4, defaultIn: 'bounce' },
    { name: 'Aamir Khan', sig: 'Classic Film Reel', species: 5, avatar: 'Aamir Khan', pal: 'paper-garden', fontIdx: 1, defaultIn: 'typewriter' },
    { name: 'Ranveer Singh', sig: 'Saffron Gulal Cloud', species: 6, avatar: 'Ranveer Singh', pal: 'srk-gold', fontIdx: 2, defaultIn: 'wordpop' },
    { name: 'Amitabh Bachchan', sig: '70s Retro Marquee 3D', species: 7, avatar: 'Amitabh Bachchan', pal: 'kgf-gold', fontIdx: 2, defaultIn: 'slideup' }
  ]);

  // 5. TOLLYWOOD & SOUTH STARS (64 styles — 8 unique avatars!)
  addCharacterPack('tollywood', 'tollywood', '🔥', [
    { name: 'Allu Arjun', sig: 'Pushpa Wildfire Blaze', species: 1, avatar: 'Allu Arjun', pal: 'pushpa-fire', fontIdx: 4, defaultIn: 'zoomin' },
    { name: 'Prabhas', sig: 'Baahubali Golden Arrows', species: 0, avatar: 'Prabhas', pal: 'kgf-gold', fontIdx: 2, defaultIn: 'slashin' },
    { name: 'Ram Charan', sig: 'RRR Fire Vortex', species: 2, avatar: 'Ram Charan', pal: 'demon-flame', fontIdx: 2, defaultIn: 'wavein' },
    { name: 'Jr NTR', sig: 'RRR Ocean Surge', species: 3, avatar: 'Jr NTR', pal: 'rrr-water', fontIdx: 4, defaultIn: 'webwrite' },
    { name: 'Yash', sig: 'KGF 24K Gold Mine', species: 4, avatar: 'Yash', pal: 'kgf-gold', fontIdx: 2, defaultIn: 'typewriter' },
    { name: 'Rajinikanth', sig: 'Superstar Shades Glint', species: 5, avatar: 'Rajinikanth', pal: 'ronaldo-siuuu', fontIdx: 4, defaultIn: 'bounce' },
    { name: 'Vijay', sig: 'LCU Frost & Slash', species: 6, avatar: 'Vijay', pal: 'spidey-web', fontIdx: 4, defaultIn: 'slashin' },
    { name: 'Rishab Shetty', sig: 'Kantara Sacred Fire', species: 9, avatar: 'Rishab Shetty', pal: 'eldritch-portal', fontIdx: 2, defaultIn: 'blurin' }
  ]);

  // 6. FOOTBALL LEGENDS (56 styles — 7 unique avatars!)
  addCharacterPack('football', 'football', '⚽', [
    { name: 'Cristiano Ronaldo', sig: 'SIUUU Shockwave Slam', species: 0, avatar: 'Cristiano Ronaldo', pal: 'ronaldo-siuuu', fontIdx: 4, defaultIn: 'zoomin' },
    { name: 'Lionel Messi', sig: 'World Cup Gold Kick', species: 1, avatar: 'Lionel Messi', pal: 'messi-wc', fontIdx: 5, defaultIn: 'webwrite' },
    { name: 'Neymar Jr', sig: 'Samba Carnival Trail', species: 2, avatar: 'Neymar Jr', pal: 'moss-ivory', fontIdx: 4, defaultIn: 'bounce' },
    { name: 'Kylian Mbappe', sig: 'Supersonic Speed Blur', species: 3, avatar: 'Kylian Mbappe', pal: 'kohli-pyro', fontIdx: 6, defaultIn: 'slashin' },
    { name: 'Erling Haaland', sig: 'Viking Frost Thunder', species: 4, avatar: 'Erling Haaland', pal: 'thor-storm', fontIdx: 4, defaultIn: 'zoomin' },
    { name: 'Jude Bellingham', sig: 'Bernabeu Arms Beam', species: 5, avatar: 'Jude Bellingham', pal: 'obsidian-chrome', fontIdx: 2, defaultIn: 'fade' },
    { name: 'David Beckham', sig: 'Bending Free-Kick Arc', species: 9, avatar: 'David Beckham', pal: 'spidey-web', fontIdx: 5, defaultIn: 'webwrite' }
  ]);

  // 7. CRICKET & WORLD SPORTS (56 styles — 7 unique avatars!)
  addCharacterPack('sports', 'sports', '🏏', [
    { name: 'Virat Kohli', sig: 'Chase-Master Sixer Pyro', species: 0, avatar: 'Virat Kohli', pal: 'kohli-pyro', fontIdx: 4, defaultIn: 'zoomin' },
    { name: 'MS Dhoni', sig: 'Helicopter Shot Vortex', species: 1, avatar: 'MS Dhoni', pal: 'dhoni-cool', fontIdx: 5, defaultIn: 'wavein' },
    { name: 'Rohit Sharma', sig: 'Hitman Stadium Pyro', species: 2, avatar: 'Rohit Sharma', pal: 'kohli-pyro', fontIdx: 4, defaultIn: 'wordpop' },
    { name: 'Sachin Tendulkar', sig: 'Golden Sunbeam Legacy', species: 3, avatar: 'Sachin Tendulkar', pal: 'kgf-gold', fontIdx: 2, defaultIn: 'fade' },
    { name: 'Lewis Hamilton F1', sig: 'Apex Speed Streaks', species: 5, avatar: 'Lewis Hamilton', pal: 'pushpa-fire', fontIdx: 6, defaultIn: 'slashin' },
    { name: 'LeBron James NBA', sig: 'Crown Arena Slam', species: 6, avatar: 'LeBron James', pal: 'srk-gold', fontIdx: 4, defaultIn: 'zoomin' },
    { name: 'Usain Bolt', sig: 'Lightning Track Bolt', species: 9, avatar: 'Usain Bolt', pal: 'ronaldo-siuuu', fontIdx: 4, defaultIn: 'slashin' }
  ]);

  // 8. ANIME & SAMURAI VFX (72 styles — Samurai & Cyber Ninja avatars + Clean OP modes)
  const animeNames = ['Sakura Katana', 'Hinokami Flame', 'Water Breathing', 'Thunder Clap', 'Akira Neon', 'Shonen Impact', 'Kitsune Spirit', 'Bankai Slash', 'Ghibli Wind'];
  const animeModes = [
    { label: 'Samurai Avatar Slash', avatar: 'Anime Samurai', pose: 'left', inAnim: 'slashin', outAnim: 'snapdust', pal: 'sakura-dusk' },
    { label: 'Cyber Ninja Avatar', avatar: 'Cyber Ninja', pose: 'right', inAnim: 'typewriter', outAnim: 'wither', pal: 'cyber-tokyo' },
    { label: 'Clean OP Title', avatar: 'none', pose: 'left', inAnim: 'wordpop', outAnim: 'fadeout', pal: 'rrr-water' },
    { label: 'Speed-Line Slam', avatar: 'none', pose: 'left', inAnim: 'zoomin', outAnim: 'glitchout', pal: 'cyber-tokyo' },
    { label: 'Petal Storm Fade', avatar: 'none', pose: 'left', inAnim: 'blurin', outAnim: 'wither', pal: 'sakura-dusk' },
    { label: 'Katana Write-On', avatar: 'Anime Samurai', pose: 'left', inAnim: 'webwrite', outAnim: 'fadeout', pal: 'thor-storm' },
    { label: 'Manga Bounce', avatar: 'none', pose: 'left', inAnim: 'bounce', outAnim: 'slidedown', pal: 'spidey-web' },
    { label: 'Blank Kanji Drift', avatar: 'none', pose: 'left', inAnim: 'wavein', outAnim: 'fadeout', pal: 'demon-flame' }
  ];
  animeNames.forEach((an, sIdx) => {
    animeModes.forEach((m) => {
      addPreset({
        name: `${an} — ${m.label}`,
        subject: an,
        category: 'anime',
        engine: 'anime',
        species: sIdx,
        avatar: m.avatar,
        avatarPose: m.pose,
        icon: '⚔️',
        inAnim: m.inAnim,
        outAnim: m.outAnim,
        paletteId: m.pal,
        font: FONTS[3]
      });
    });
  });

  // 9. HOLLYWOOD & SCI-FI (64 styles — Batman, Jedi Knight, John Wick avatars + Clean modes)
  const hollyIcons = [
    { name: 'Batman', sig: 'Gotham Signal Rain', species: 1, avatar: 'Batman', pal: 'obsidian-chrome' },
    { name: 'Star Wars', sig: 'Dual Lightsaber Clash', species: 4, avatar: 'Jedi Knight', pal: 'thor-storm' },
    { name: 'John Wick', sig: 'Continental Neon Rain', species: 2, avatar: 'John Wick', pal: 'cyber-tokyo' },
    { name: 'Interstellar', sig: 'Gargantua Black Hole', species: 0, avatar: 'none', pal: 'eldritch-portal' },
    { name: 'The Matrix', sig: 'Emerald Code Decode', species: 7, avatar: 'Cyber Ninja', pal: 'matrix-code' },
    { name: 'Stranger Things', sig: '80s Hollow Crimson Neon', species: 9, avatar: 'none', pal: 'spidey-web' },
    { name: 'Dune', sig: 'Arrakis Spice Storm', species: 3, avatar: 'none', pal: 'dune-spice' },
    { name: 'Avatar', sig: 'Pandora Biolume Spores', species: 5, avatar: 'none', pal: 'rrr-water' }
  ];
  const hollyIn = ['typewriter', 'blurin', 'fade', 'zoomin', 'glitchdecode', 'slideup', 'webwrite', 'wavein'];
  hollyIcons.forEach((h) => {
    hollyIn.forEach((inA, idx) => {
      const inObj = IN_ANIMATIONS.find((x) => x.id === inA);
      const useAv = idx < 3 && h.avatar !== 'none';
      addPreset({
        name: `${h.name} — ${h.sig} (${useAv ? 'Avatar ' : ''}${inObj.label.split(' ')[0]})`,
        subject: h.name,
        category: 'hollywood',
        engine: 'hollywood',
        species: h.species,
        avatar: useAv ? h.avatar : 'none',
        avatarPose: idx === 2 ? 'right' : 'left',
        icon: '🎥',
        inAnim: inA,
        outAnim: idx % 2 === 0 ? 'fadeout' : 'snapdust',
        paletteId: h.pal,
        font: FONTS[h.species === 7 ? 7 : 2]
      });
    });
  });

  // 10. PRO MOTION / NEON / FIRE / GOLD / 3D / GLITCH / INK (136 styles -> total 720!)
  const proEngines = [
    { engine: 'neon', label: 'Cyber Neon Tube', pal: 'cyber-tokyo', fontIdx: 6 },
    { engine: 'fire', label: 'Inferno Flame', pal: 'demon-flame', fontIdx: 2 },
    { engine: 'water', label: 'Glacier Frost', pal: 'rrr-water', fontIdx: 1 },
    { engine: 'cosmic', label: 'Nebula Constellation', pal: 'sakura-dusk', fontIdx: 2 },
    { engine: 'kinetic3d', label: '3D Extrude Block', pal: 'obsidian-chrome', fontIdx: 4 },
    { engine: 'glitch', label: 'VHS Glitch Decode', pal: 'matrix-code', fontIdx: 7 },
    { engine: 'ink', label: 'Sumi-e Watercolor', pal: 'paper-garden', fontIdx: 1 },
    { engine: 'luxury', label: '24K Diamond Gold', pal: 'kgf-gold', fontIdx: 2 },
    { engine: 'electric', label: 'Tesla Arc Lightning', pal: 'thor-storm', fontIdx: 4 },
    { engine: 'motion', label: 'CapCut Kinetic Box', pal: 'cyber-tokyo', fontIdx: 5 }
  ];
  const proIns = ['typewriter', 'wordpop', 'slideup', 'bounce', 'zoomin', 'blurin', 'flip3d', 'glitchdecode', 'wavein', 'slashin', 'webwrite', 'fade', 'slidedown'];
  for (let i = 0; i < 136; i++) {
    const pe = proEngines[i % proEngines.length];
    const inA = proIns[i % proIns.length];
    const outA = OUT_ANIMATIONS[i % OUT_ANIMATIONS.length].id;
    const inLabel = IN_ANIMATIONS.find((x) => x.id === inA).label.split(' ')[0];
    const outLabel = OUT_ANIMATIONS.find((x) => x.id === outA).label.split(' ')[0];
    addPreset({
      name: `${pe.label} — ${inLabel} / ${outLabel} #${Math.floor(i / 10) + 1}`,
      subject: pe.label,
      category: 'pro_vfx',
      engine: pe.engine,
      species: i % 10,
      icon: '✨',
      inAnim: inA,
      outAnim: outA,
      paletteId: pe.pal,
      font: FONTS[pe.fontIdx]
    });
  }

  global.TypeBloomCatalog = {
    CATEGORIES,
    IN_ANIMATIONS,
    OUT_ANIMATIONS,
    FONTS,
    PALETTES,
    PALETTE_MAP,
    CATALOG,
    computeBaseCredits,
    computeExportCredits
  };
})(typeof window !== 'undefined' ? window : globalThis);
