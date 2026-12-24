/* ==========================================================================
   TypeBloom Studio — 19,000+ Unique Named Text Animation Catalog
   Every character, actor, hero, and sports legend leads the preset name
   (e.g. "Spider-Man — ...", "Shah Rukh Khan — ...", "Cristiano Ronaldo — ...")
   and maps to its own bespoke procedural Canvas2D visual effect!
   ========================================================================== */

(function (global) {
  'use strict';

  const CATEGORIES = [
    { id: 'all', label: 'All (19,000)', icon: '✦', engine: null },
    { id: 'floral', label: 'Full Floral', icon: '🌹', engine: 'floral' },
    { id: 'half_floral', label: 'Half Floral (Clean Text)', icon: '🌸', engine: 'half_floral' },
    { id: 'marvel', label: 'Iron Man, Spider-Man & Heroes', icon: '🕸️', engine: 'marvel' },
    { id: 'bollywood', label: 'SRK, Salman & Hindi Stars', icon: '🎬', engine: 'bollywood' },
    { id: 'tollywood', label: 'Prabhas, Allu Arjun & South', icon: '🔥', engine: 'tollywood' },
    { id: 'hollywood', label: 'Interstellar, Batman & Cinema', icon: '🎥', engine: 'hollywood' },
    { id: 'football', label: 'Ronaldo, Messi & Football', icon: '⚽', engine: 'football' },
    { id: 'sports', label: 'Kohli, Dhoni & World Sports', icon: '🏏', engine: 'sports' },
    { id: 'anime', label: 'Anime & Manga', icon: '⚔️', engine: 'anime' },
    { id: 'neon', label: 'Neon & Cyber', icon: '⚡', engine: 'neon' },
    { id: 'fire', label: 'Fire & Magma', icon: '🌋', engine: 'fire' },
    { id: 'water', label: 'Water & Frost', icon: '❄️', engine: 'water' },
    { id: 'cosmic', label: 'Cosmic & Galaxy', icon: '🌌', engine: 'cosmic' },
    { id: 'kinetic3d', label: '3D & Kinetic', icon: '🧊', engine: 'kinetic3d' },
    { id: 'glitch', label: 'Glitch & Retro', icon: '👾', engine: 'glitch' },
    { id: 'ink', label: 'Ink & Watercolor', icon: '🖌️', engine: 'ink' },
    { id: 'luxury', label: 'Luxury & Gold', icon: '💎', engine: 'luxury' },
    { id: 'electric', label: 'Electric & Storm', icon: '🌩️', engine: 'electric' },
    { id: 'motion', label: 'Motion Graphics', icon: '🎞️', engine: 'motion' }
  ];

  const MOTIONS = [
    { id: 'grow', label: 'Grow & Bloom' },
    { id: 'breathe', label: 'Living Breathe' },
    { id: 'gust', label: 'Wind Gust Drift' },
    { id: 'slash', label: 'Cinema Slash Reveal' },
    { id: 'wave', label: 'Kinetic Wave' },
    { id: 'orbit', label: 'Orbital Halo' },
    { id: 'scatter', label: 'Scatter & Reform' },
    { id: 'pulse', label: 'Heartbeat Pulse' },
    { id: 'vortex', label: 'Spiral Vortex' },
    { id: 'cascade', label: 'Waterfall Cascade' },
    { id: 'typegrow', label: 'Typewriter Grow' },
    { id: 'wither', label: 'Bloom & Wither Loop' }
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
    { id: 'rose-noir', name: 'Rose Noir', bg: '#0c080c', bg2: '#1f0d18', text: '#fff5f7', primary: '#ff3b77', secondary: '#ff9ebb', accent: '#4ade80' },
    { id: 'paper-garden', name: 'Paper Garden', bg: '#f7f3eb', bg2: '#ebe2d3', text: '#1d241e', primary: '#d9385a', secondary: '#f4a261', accent: '#2d6a4f' },
    { id: 'sakura-dusk', name: 'Sakura Dusk', bg: '#130d1e', bg2: '#2c1738', text: '#fff0f6', primary: '#ff85b3', secondary: '#ffd6e7', accent: '#a855f7' },
    { id: 'midnight-orchid', name: 'Midnight Orchid', bg: '#09091a', bg2: '#1d1438', text: '#f5f3ff', primary: '#c084fc', secondary: '#f472b6', accent: '#38bdf8' },
    { id: 'moss-ivory', name: 'Moss & Ivory', bg: '#0f1712', bg2: '#1a2e22', text: '#f0fdf4', primary: '#4ade80', secondary: '#a7f3d0', accent: '#facc15' },
    { id: 'citrus-bloom', name: 'Citrus Bloom', bg: '#1a1106', bg2: '#331d08', text: '#fffbeb', primary: '#fb923c', secondary: '#facc15', accent: '#84cc16' },
    { id: 'demon-flame', name: 'Hinokami Flame', bg: '#0d0505', bg2: '#2e0a06', text: '#fff7ed', primary: '#ff4500', secondary: '#ffb703', accent: '#fb7185' },
    { id: 'water-breathing', name: 'Water Breathing', bg: '#040d1a', bg2: '#0b2545', text: '#f0f9ff', primary: '#38bdf8', secondary: '#7dd3fc', accent: '#e0f2fe' },
    { id: 'cyber-tokyo', name: 'Cyber Tokyo', bg: '#070614', bg2: '#170b2e', text: '#ffffff', primary: '#00f5d4', secondary: '#ff007f', accent: '#fee440' },
    { id: 'akira-red', name: 'Neo-Tokyo Red', bg: '#0c0406', bg2: '#26080f', text: '#fff1f2', primary: '#ff1e42', secondary: '#ff6b6b', accent: '#38bdf8' },
    { id: 'thunder-zenitsu', name: 'Thunder Clap', bg: '#0b0a14', bg2: '#211c08', text: '#fefce8', primary: '#facc15', secondary: '#fef08a', accent: '#38bdf8' },
    { id: 'imperial-gold', name: 'Imperial 24K Gold', bg: '#0b0905', bg2: '#1f180a', text: '#fef9c3', primary: '#eab308', secondary: '#fde047', accent: '#fb923c' },
    { id: 'ice-crystal', name: 'Glacier Frost', bg: '#06111c', bg2: '#0f2840', text: '#f0f9ff', primary: '#67e8f9', secondary: '#bae6fd', accent: '#818cf8' },
    { id: 'aurora-borealis', name: 'Aurora Borealis', bg: '#050b14', bg2: '#0d262b', text: '#ecfdf5', primary: '#34d399', secondary: '#a78bfa', accent: '#38bdf8' },
    { id: 'matrix-code', name: 'Matrix Emerald', bg: '#020b05', bg2: '#06210f', text: '#dcfce7', primary: '#22c55e', secondary: '#86efac', accent: '#10b981' },
    { id: 'sumi-paper', name: 'Sumi-e Parchment', bg: '#f2ece1', bg2: '#e2d6c3', text: '#171412', primary: '#1f1d1a', secondary: '#991b1b', accent: '#b45309' },
    { id: 'lavender-mist', name: 'Lavender Mist', bg: '#120e1c', bg2: '#251d3a', text: '#f5f3ff', primary: '#a78bfa', secondary: '#ddd6fe', accent: '#f9a8d4' },
    { id: 'sunflower-field', name: 'Sunflower Field', bg: '#141108', bg2: '#2a220b', text: '#fefce8', primary: '#fbbf24', secondary: '#fde68a', accent: '#4ade80' },
    { id: 'lotus-pond', name: 'Lotus Pond', bg: '#071414', bg2: '#0e2929', text: '#f0fdfa', primary: '#f472b6', secondary: '#fbcfe8', accent: '#2dd4bf' },
    { id: 'vapor-sunset', name: 'Vaporwave Sunset', bg: '#120624', bg2: '#2e0d4d', text: '#fdf4ff', primary: '#f43f5e', secondary: '#fb923c', accent: '#22d3ee' },
    { id: 'diamond-prism', name: 'Diamond Prism', bg: '#090b12', bg2: '#171d2e', text: '#ffffff', primary: '#e2e8f0', secondary: '#38bdf8', accent: '#f472b6' },
    { id: 'crimson-ink', name: 'Crimson Calligraphy', bg: '#170709', bg2: '#330d13', text: '#fff1f2', primary: '#e11d48', secondary: '#fda4af', accent: '#fbbf24' },
    { id: 'emerald-velvet', name: 'Emerald Velvet', bg: '#04120d', bg2: '#092b1f', text: '#ecfdf5', primary: '#10b981', secondary: '#6ee7b7', accent: '#f59e0b' },
    { id: 'solar-eclipse', name: 'Solar Eclipse', bg: '#050508', bg2: '#1a1008', text: '#fff7ed', primary: '#f97316', secondary: '#fdba74', accent: '#a855f7' },
    { id: 'blush-editorial', name: 'Blush Editorial', bg: '#fff1f2', bg2: '#ffe4e6', text: '#2a0f18', primary: '#e11d48', secondary: '#fb7185', accent: '#15803d' },
    { id: 'cobalt-plasma', name: 'Cobalt Plasma', bg: '#05081a', bg2: '#0f1742', text: '#eff6ff', primary: '#3b82f6', secondary: '#93c5fd', accent: '#f43f5e' },
    { id: 'jade-bamboo', name: 'Jade Bamboo', bg: '#08140e', bg2: '#132e20', text: '#f0fdf4', primary: '#22c55e', secondary: '#bbf7d0', accent: '#eab308' },
    { id: 'ghibli-meadow', name: 'Meadow Daylight', bg: '#e8f4f8', bg2: '#d5ebd6', text: '#1b3022', primary: '#2b9348', secondary: '#ff758f', accent: '#f4a261' },
    { id: 'obsidian-chrome', name: 'Obsidian Chrome', bg: '#07080a', bg2: '#181b22', text: '#f8fafc', primary: '#94a3b8', secondary: '#e2e8f0', accent: '#38bdf8' },
    { id: 'amethyst-dream', name: 'Amethyst Dream', bg: '#0f071c', bg2: '#241042', text: '#faf5ff', primary: '#d946ef', secondary: '#f0abfc', accent: '#22d3ee' },
    // Character, Cinema & Sports Palettes
    { id: 'spidey-web', name: 'Spider-Man Web', bg: '#0b0a14', bg2: '#240b18', text: '#ffffff', primary: '#ef4444', secondary: '#e2e8f0', accent: '#3b82f6' },
    { id: 'stark-arc', name: 'Iron Man Arc HUD', bg: '#080406', bg2: '#24080c', text: '#fff7ed', primary: '#ef4444', secondary: '#38bdf8', accent: '#facc15' },
    { id: 'doom-latveria', name: 'Doctor Doom Emerald', bg: '#040d08', bg2: '#0a2618', text: '#e2e8f0', primary: '#10b981', secondary: '#94a3b8', accent: '#4ade80' },
    { id: 'eldritch-portal', name: 'Eldritch Portal', bg: '#090604', bg2: '#261406', text: '#fffbeb', primary: '#f97316', secondary: '#fde047', accent: '#fb923c' },
    { id: 'vibranium-pulse', name: 'Wakanda Vibranium', bg: '#080512', bg2: '#1e0e38', text: '#f5f3ff', primary: '#a855f7', secondary: '#e879f9', accent: '#38bdf8' },
    { id: 'bollywood-royal', name: 'Shahi Gold', bg: '#16060b', bg2: '#360c19', text: '#fef9c3', primary: '#f59e0b', secondary: '#fb7185', accent: '#fde047' },
    { id: 'marigold-cinema', name: 'Marigold Bloom', bg: '#140b04', bg2: '#2e1906', text: '#fffbeb', primary: '#fb923c', secondary: '#facc15', accent: '#e11d48' },
    { id: 'rrr-clash', name: 'Fire & Water', bg: '#070912', bg2: '#1f1210', text: '#ffffff', primary: '#ff4d00', secondary: '#00b4ff', accent: '#ffd166' },
    { id: 'pushpa-sandal', name: 'Red Sandalwood', bg: '#0f0605', bg2: '#2e0d08', text: '#fff7ed', primary: '#dc2626', secondary: '#f59e0b', accent: '#fbbf24' },
    { id: 'dune-spice', name: 'Arrakis Spice', bg: '#140d07', bg2: '#332011', text: '#fef3c7', primary: '#d97706', secondary: '#fbbf24', accent: '#38bdf8' },
    { id: 'pandora-bio', name: 'Pandora Biolume', bg: '#040a14', bg2: '#091f38', text: '#ecfeff', primary: '#06b6d4', secondary: '#c084fc', accent: '#34d399' },
    { id: 'worldcup-gold', name: 'World Cup Gold', bg: '#04120c', bg2: '#0c2e1f', text: '#fefce8', primary: '#facc15', secondary: '#38bdf8', accent: '#4ade80' },
    { id: 'stadium-pyro', name: 'Stadium Floodlight', bg: '#060a14', bg2: '#0f1c38', text: '#ffffff', primary: '#3b82f6', secondary: '#facc15', accent: '#ef4444' },
    { id: 'f1-apex', name: 'F1 Apex Red', bg: '#09090b', bg2: '#24080b', text: '#ffffff', primary: '#ef4444', secondary: '#f8fafc', accent: '#f59e0b' }
  ];

  // For character/actor/player categories, `leadWithSubject: true` puts the person/character FIRST!
  // Example: "Spider-Man — Crimson Web Stitch", "Shah Rukh Khan — Golden Arms Aura", "Cristiano Ronaldo — SIUUU Shockwave"
  const TAXONOMY = {
    floral: {
      adjectives: ['Crimson', 'Velvet', 'Dewdrop', 'Moonlit', 'Wild', 'Botanical', 'Gilded', 'Spring', 'Enchanted', 'Ivory'],
      subjects: ['Rose', 'Sakura', 'Lotus', 'Orchid', 'Sunflower', 'Lavender', 'Peony', 'Wisteria', 'Ivy', 'Camellia'],
      styles: ['Full Vine Bloom', 'Lush Stem Garden', 'Petal Drift', 'Thorn Crown', 'Leaf Canopy', 'Bud Sprout', 'Pollen Glow', 'Meadow Swirl', 'Garland Weave', 'Blossom Cascade'],
      palettes: ['rose-noir', 'paper-garden', 'sakura-dusk', 'moss-ivory', 'citrus-bloom', 'lavender-mist', 'sunflower-field', 'lotus-pond', 'blush-editorial', 'ghibli-meadow'],
      fonts: [0, 1, 2, 3],
      icon: '🌹'
    },
    half_floral: {
      adjectives: ['Subtle', 'Delicate', 'Minimal', 'Corner', 'Light', 'Airy', 'Pastel', 'Clean', 'Soft', 'Botanical'],
      subjects: ['Rose', 'Sakura', 'Lotus', 'Orchid', 'Sunflower', 'Lavender', 'Peony', 'Wisteria', 'Fern', 'Camellia'],
      styles: ['Half-Floral Trim', 'Edge Accent', 'Corner Vine', 'Top-Tip Bloom', 'Light Stem', 'Clear-Text Garland', 'Pressed Petal', 'Side Sprout', 'Delicate Bud', 'Whisper Leaf'],
      palettes: ['paper-garden', 'blush-editorial', 'ghibli-meadow', 'rose-noir', 'sakura-dusk', 'lavender-mist', 'moss-ivory', 'lotus-pond'],
      fonts: [0, 1, 5, 2],
      icon: '🌸'
    },
    marvel: {
      leadWithSubject: true,
      subjects: ['Spider-Man', 'Iron Man', 'Doctor Doom', 'Thor', 'Doctor Strange', 'Thanos', 'Black Panther', 'Scarlet Witch', 'Loki', 'Deadpool'],
      adjectives: ['Web-Sling', 'Mark-85', 'Latverian', 'Stormbreaker', 'Eldritch', 'Infinity', 'Vibranium', 'Chaos Hex', 'TVA Time', 'Katana'],
      styles: ['Text Stitch', 'Arc HUD', 'Emerald Rune', 'Thunder Strike', 'Portal Sparks', 'Snap Dust', 'Claw Slash', 'Magic Tendril', 'Glitch Illusion', 'Comic Burst'],
      subjectPalettes: ['spidey-web', 'stark-arc', 'doom-latveria', 'thunder-zenitsu', 'eldritch-portal', 'amethyst-dream', 'vibranium-pulse', 'akira-red', 'emerald-velvet', 'akira-red'],
      fonts: [2, 4, 6, 7],
      icon: '🕸️'
    },
    bollywood: {
      leadWithSubject: true,
      subjects: ['Shah Rukh Khan', 'Salman Khan', 'Hrithik Roshan', 'Ranbir Kapoor', 'Akshay Kumar', 'Aamir Khan', 'Ranveer Singh', 'Amitabh Bachchan', 'Vicky Kaushal', 'Kartik Aaryan'],
      adjectives: ['Iconic', 'Royal', 'Golden', 'Agni', 'Khiladi', 'Classic', 'Saffron', '70s Retro', 'Tactical', 'Haunted'],
      styles: ['Arms Aura', 'Bracelet Glint', 'Chrome Wind', 'Astra Flame', 'Stunt Ring', 'Film Reel', 'Gulal Cloud', 'Marquee 3D', 'Radar Ember', 'Candle Mist'],
      subjectPalettes: ['bollywood-royal', 'cobalt-plasma', 'obsidian-chrome', 'demon-flame', 'citrus-bloom', 'sumi-paper', 'marigold-cinema', 'imperial-gold', 'jade-bamboo', 'emerald-velvet'],
      fonts: [2, 0, 4, 5],
      icon: '🎬'
    },
    tollywood: {
      leadWithSubject: true,
      subjects: ['Prabhas', 'Allu Arjun', 'Ram Charan', 'Jr NTR', 'Yash', 'Rajinikanth', 'Vijay', 'Kamal Haasan', 'Mahesh Babu', 'Rishab Shetty'],
      adjectives: ['Colossal', 'Wildfire', 'Blazing', 'Tidal', '24K Gold', 'Superstar', 'LCU Frost', 'Tactical', 'Storm', 'Divine'],
      styles: ['War Ash', 'Sandalwood Blaze', 'Fire Vortex', 'Ocean Surge', 'Mine Dust', 'Shades Glint', 'Smoke Shatter', 'Laser Grid', 'Lightning Aura', 'Fire Torch'],
      subjectPalettes: ['obsidian-chrome', 'pushpa-sandal', 'demon-flame', 'water-breathing', 'imperial-gold', 'thunder-zenitsu', 'akira-red', 'crimson-ink', 'cobalt-plasma', 'solar-eclipse'],
      fonts: [2, 4, 5, 6],
      icon: '🔥'
    },
    hollywood: {
      leadWithSubject: true,
      subjects: ['Interstellar', 'Batman', 'John Wick', 'Dune', 'Star Wars', 'Avatar', 'Oppenheimer', 'The Matrix', 'Inception', 'Stranger Things'],
      adjectives: ['Gargantua', 'Gotham', 'Continental', 'Arrakis', 'Lightsaber', 'Pandora', 'Trinity', 'Digital', 'Folding', 'Upside-Down'],
      styles: ['Black Hole Ring', 'Signal Rain', 'Neon Tracer', 'Spice Storm', 'Plasma Clash', 'Biolume Spores', 'Atomic Flash', 'Code Decode', 'Blueprint Grid', '80s Neon Tube'],
      subjectPalettes: ['solar-eclipse', 'obsidian-chrome', 'cyber-tokyo', 'dune-spice', 'cobalt-plasma', 'pandora-bio', 'demon-flame', 'matrix-code', 'ice-crystal', 'akira-red'],
      fonts: [2, 6, 4, 7],
      icon: '🎥'
    },
    football: {
      leadWithSubject: true,
      subjects: ['Cristiano Ronaldo', 'Lionel Messi', 'Neymar Jr', 'Kylian Mbappe', 'Erling Haaland', 'Jude Bellingham', 'Lamine Yamal', 'Pele', 'Diego Maradona', 'David Beckham'],
      adjectives: ['SIUUU', 'World Cup', 'Samba', 'Supersonic', 'Viking', 'Bernabeu', 'Prodigy', '1970 Gold', 'Celestial', 'Free-Kick'],
      styles: ['Shockwave Slam', 'Gold Confetti', 'Carnival Trail', 'Speed Blur', 'Frost Thunder', 'Spotlight Beam', 'Neon Dribble', 'Trophy Flare', 'Stadium Smoke', 'Curve Arc'],
      subjectPalettes: ['imperial-gold', 'worldcup-gold', 'moss-ivory', 'stadium-pyro', 'ice-crystal', 'diamond-prism', 'f1-apex', 'sunflower-field', 'water-breathing', 'akira-red'],
      fonts: [4, 5, 6, 2],
      icon: '⚽'
    },
    sports: {
      leadWithSubject: true,
      subjects: ['Virat Kohli', 'MS Dhoni', 'Rohit Sharma', 'Sachin Tendulkar', 'Jasprit Bumrah', 'Lewis Hamilton', 'LeBron James', 'Roger Federer', 'Conor McGregor', 'Usain Bolt'],
      adjectives: ['Chase-Master', 'Captain Cool', 'Hitman', 'Timeless', 'Yorker', 'Apex F1', 'King NBA', 'Wimbledon', 'Octagon', 'Lightning'],
      styles: ['Sixer Pyro', 'Helicopter Spin', 'Pull-Shot Wave', 'Golden Sunbeam', 'Laser Stumps', 'Speed Streaks', 'Crown Slam', 'Grass Arc', 'Cage Sparks', 'Track Bolt'],
      subjectPalettes: ['akira-red', 'stadium-pyro', 'cobalt-plasma', 'imperial-gold', 'cyber-tokyo', 'f1-apex', 'bollywood-royal', 'emerald-velvet', 'jade-bamboo', 'thunder-zenitsu'],
      fonts: [4, 5, 6, 2],
      icon: '🏏'
    },
    anime: {
      adjectives: ['Hinokami', 'Shonen', 'Kitsune', 'Ronin', 'Celestial', 'Akira', 'Shogun', 'Kawaii', 'Shinobi', 'Valkyrie'],
      subjects: ['Sakura', 'Katana', 'Chakra', 'Dragon', 'Spirit', 'Mecha', 'Manga', 'Ki-Aura', 'Kagura', 'Bankai'],
      styles: ['Slash Reveal', 'Speed Lines', 'Petal Storm', 'Impact Frame', 'Aura Burst', 'Water Wave', 'Flame Dance', 'Thunder Flash', 'Soot Drift', 'OP Title'],
      palettes: ['sakura-dusk', 'demon-flame', 'water-breathing', 'akira-red', 'thunder-zenitsu', 'cyber-tokyo', 'crimson-ink', 'amethyst-dream'],
      fonts: [3, 4, 2, 5],
      icon: '⚔️'
    },
    neon: {
      adjectives: ['Cyber', 'Synth', 'Hyper', 'Laser', 'Ultraviolet', 'Vapor', 'Tokyo', 'Arcade', 'Electro', 'Chroma'],
      subjects: ['Tube', 'Grid', 'Sign', 'Pulse', 'Beam', 'Horizon', 'Circuit', 'Prism', 'Holo', 'Diode'],
      styles: ['Flicker Glow', 'Trace Sweep', 'Overdrive', 'Scanline', 'RGB Split', 'Mirror Flare', 'Wireframe', 'Flux Wave', 'Surge Pop', 'Afterglow'],
      palettes: ['cyber-tokyo', 'vapor-sunset', 'akira-red', 'cobalt-plasma', 'amethyst-dream', 'midnight-orchid'],
      fonts: [4, 5, 6, 7],
      icon: '⚡'
    },
    fire: {
      adjectives: ['Inferno', 'Molten', 'Phoenix', 'Solar', 'Volcanic', 'Blazing', 'Cinder', 'Dragon', 'Scorched', 'Radiant'],
      subjects: ['Flame', 'Ember', 'Magma', 'Flare', 'Spark', 'Ash', 'Torch', 'Pyre', 'Furnace', 'Comet'],
      styles: ['Rise Up', 'Lick Trail', 'Heat Shimmer', 'Burn Reveal', 'Ash Reform', 'Eruption', 'Wildfire', 'Forge Glow', 'Firestorm', 'Ignition'],
      palettes: ['demon-flame', 'solar-eclipse', 'citrus-bloom', 'imperial-gold', 'akira-red'],
      fonts: [2, 4, 5, 0],
      icon: '🌋'
    },
    water: {
      adjectives: ['Glacier', 'Abyssal', 'Crystal', 'Monsoon', 'Arctic', 'Tidal', 'Misty', 'Liquid', 'Frosted', 'Coral'],
      subjects: ['Wave', 'Frost', 'Ripple', 'Icicle', 'Bubble', 'Rain', 'Stream', 'Snowfall', 'Current', 'Mist'],
      styles: ['Freeze Over', 'Splash Bloom', 'Caustic Flow', 'Drift Tide', 'Cryo Shatter', 'Dew Shimmer', 'Waterfall', 'Ice Lace', 'Foam Surge', 'Submerge'],
      palettes: ['water-breathing', 'ice-crystal', 'aurora-borealis', 'lotus-pond', 'cobalt-plasma'],
      fonts: [1, 0, 5, 6],
      icon: '❄️'
    },
    cosmic: {
      adjectives: ['Nebula', 'Astral', 'Galactic', 'Quantum', 'Lunar', 'Supernova', 'Ethereal', 'Starlit', 'Eclipse', 'Celestial'],
      subjects: ['Stardust', 'Constellation', 'Meteor', 'Aurora', 'Quasar', 'Orbit', 'Cosmos', 'Comet', 'Pulsar', 'Singularity'],
      styles: ['Swirl Drift', 'Star Connect', 'Gravity Pull', 'Shower Trail', 'Corona Halo', 'Warp Jump', 'Ribbon Flow', 'Nova Burst', 'Void Echo', 'Horizon'],
      palettes: ['midnight-orchid', 'aurora-borealis', 'solar-eclipse', 'cobalt-plasma', 'amethyst-dream', 'diamond-prism'],
      fonts: [2, 1, 4, 6],
      icon: '🌌'
    },
    kinetic3d: {
      adjectives: ['Isometric', 'Elastic', 'Magnetic', 'Origami', 'Kinetic', 'Chrome', 'Sculpted', 'Floating', 'Dynamic', 'Modular'],
      subjects: ['Extrude', 'Ribbon', 'Block', 'Prism', 'Stack', 'Tile', 'Slab', 'Monolith', 'Arc', 'Layer'],
      styles: ['Depth Swing', 'Flip Cascade', 'Spring Bounce', 'Shadow Shift', 'Tilt Orbit', 'Accordion', 'Pop Stack', 'Slide Lock', 'Twist Wave', 'Levitate'],
      palettes: ['obsidian-chrome', 'cyber-tokyo', 'imperial-gold', 'vapor-sunset', 'paper-garden', 'emerald-velvet'],
      fonts: [4, 5, 6, 2],
      icon: '🧊'
    },
    glitch: {
      adjectives: ['Corrupt', 'Matrix', 'VHS', 'Pixel', 'Terminal', 'Bitcrush', 'Signal', 'Static', 'Arcade', 'Cipher'],
      subjects: ['Byte', 'Scan', 'Code', 'Frame', 'Datastream', 'Raster', 'Sprite', 'Hex', 'Vector', 'Noise'],
      styles: ['Slice Tear', 'Rain Decode', 'Tracking Warp', 'Shatter Pop', 'RGB Jitter', 'ASCII Boot', 'Signal Loss', 'Sync Snap', 'Block Scramble', 'Overclock'],
      palettes: ['matrix-code', 'cyber-tokyo', 'akira-red', 'obsidian-chrome', 'cobalt-plasma'],
      fonts: [7, 6, 4, 5],
      icon: '👾'
    },
    ink: {
      adjectives: ['Sumi-e', 'Kintsugi', 'Aquarelle', 'Calligraphy', 'Parchment', 'Brush', 'Indigo', 'Crimson', 'Zen', 'Artisan'],
      subjects: ['Ink', 'Wash', 'Stroke', 'Pigment', 'Gold-Vein', 'Feather', 'Scroll', 'Bamboo', 'Seal', 'Mist'],
      styles: ['Bleed Bloom', 'Write-On', 'Splash Drip', 'Crack Repair', 'Paper Soak', 'Dry Brush', 'Swirl Cloud', 'Stamp Press', 'Ribbon Flow', 'Poetic Fade'],
      palettes: ['sumi-paper', 'crimson-ink', 'paper-garden', 'jade-bamboo', 'blush-editorial', 'imperial-gold'],
      fonts: [1, 0, 3, 2],
      icon: '🖌️'
    },
    luxury: {
      adjectives: ['Royal', '24K', 'Diamond', 'Velvet', 'Imperial', 'Champagne', 'Platinum', 'Opulent', 'Sovereign', 'Gilded'],
      subjects: ['Gold', 'Crystal', 'Luster', 'Crown', 'Sparkle', 'Jewel', 'Silk', 'Prism', 'Satin', 'Pearl'],
      styles: ['Light Sweep', 'Facet Glint', 'Bokeh Drift', 'Liquid Shine', 'Foil Emboss', 'Starlight', 'Spotlight', 'Glamour Halo', 'Shimmer Veil', 'Gala Title'],
      palettes: ['imperial-gold', 'diamond-prism', 'emerald-velvet', 'rose-noir', 'obsidian-chrome', 'amethyst-dream'],
      fonts: [2, 0, 1, 5],
      icon: '💎'
    },
    electric: {
      adjectives: ['Tesla', 'Volt', 'Plasma', 'Storm', 'Arc', 'Static', 'Ion', 'Thunder', 'Surge', 'Magnetic'],
      subjects: ['Bolt', 'Spark', 'Coil', 'Current', 'Flash', 'Charge', 'Conduit', 'Pulse', 'Field', 'Shock'],
      styles: ['Bridge Arc', 'Chain Strike', 'Overload', 'Crackling Web', 'Shockwave', 'Zap Reveal', 'Ionize', 'Surge Flicker', 'Storm Core', 'Discharge'],
      palettes: ['thunder-zenitsu', 'cobalt-plasma', 'cyber-tokyo', 'ice-crystal', 'amethyst-dream'],
      fonts: [4, 6, 5, 7],
      icon: '🌩️'
    },
    motion: {
      adjectives: ['Editorial', 'Cinema', 'Broadcast', 'Minimal', 'Kinetic', 'Studio', 'Headline', 'Trailer', 'Swiss', 'Modern'],
      subjects: ['Title', 'Lower-Third', 'Caption', 'Opener', 'Reveal', 'Banner', 'Stamp', 'Stinger', 'Slide', 'Pulse'],
      styles: ['Mask Wipe', 'Split Reveal', 'Bounce Pop', 'Track Expand', 'Curtain Drop', 'Soundwave', 'Beat Sync', 'Focus Pull', 'Whip Pan', 'Clean Fade'],
      palettes: ['paper-garden', 'obsidian-chrome', 'cyber-tokyo', 'blush-editorial', 'emerald-velvet', 'vapor-sunset', 'imperial-gold'],
      fonts: [5, 6, 4, 0],
      icon: '🎞️'
    }
  };

  const PALETTE_MAP = Object.create(null);
  PALETTES.forEach((p) => { PALETTE_MAP[p.id] = p; });

  function buildCatalog() {
    const list = [];
    let globalIndex = 1;
    const catKeys = Object.keys(TAXONOMY);

    for (let c = 0; c < catKeys.length; c++) {
      const catId = catKeys[c];
      const tax = TAXONOMY[catId];
      const subLen = tax.subjects.length;
      const adjLen = tax.adjectives.length;
      const styLen = tax.styles.length;

      for (let s = 0; s < subLen; s++) {
        for (let a = 0; a < adjLen; a++) {
          for (let k = 0; k < styLen; k++) {
            const paletteId = tax.subjectPalettes
              ? tax.subjectPalettes[s % tax.subjectPalettes.length]
              : tax.palettes[(a * 7 + s * 3 + k) % tax.palettes.length];
            const motionIdx = (a * 3 + s * 5 + k) % MOTIONS.length;
            const fontIdx = tax.fonts[(a + s + k) % tax.fonts.length];

            // Put character/actor/player name FIRST when leadWithSubject is set!
            const name = tax.leadWithSubject
              ? `${tax.subjects[s]} — ${tax.adjectives[a]} ${tax.styles[k]}`
              : `${tax.adjectives[a]} ${tax.subjects[s]} ${tax.styles[k]}`;

            list.push({
              id: globalIndex,
              code: `#${String(globalIndex).padStart(5, '0')}`,
              name,
              subject: tax.subjects[s],
              searchKey: `${name} ${tax.subjects[s]} ${catId} ${MOTIONS[motionIdx].label} ${PALETTE_MAP[paletteId].name}`.toLowerCase(),
              category: catId,
              engine: catId,
              icon: tax.icon,
              species: s,        // Maps directly to bespoke character/actor/player/flower sub-engine!
              variant: k,
              intensity: a,
              motion: MOTIONS[motionIdx].id,
              motionLabel: MOTIONS[motionIdx].label,
              paletteId,
              font: FONTS[fontIdx],
              density: catId === 'half_floral' ? 0.45 + (a % 4) * 0.08 : 0.78 + ((a + s) % 5) * 0.14,
              speed: 0.85 + ((k + a) % 5) * 0.12,
              glow: 0.42 + ((s + k) % 6) * 0.13,
              seed: (globalIndex * 2654435761) >>> 0
            });
            globalIndex++;
          }
        }
      }
    }
    return list;
  }

  const CATALOG = buildCatalog();

  global.TypeBloomCatalog = {
    CATEGORIES,
    MOTIONS,
    FONTS,
    PALETTES,
    PALETTE_MAP,
    CATALOG
  };
})(typeof window !== 'undefined' ? window : globalThis);
