// Authoritative Server-Side Credit Pricing for TypeBloom Studio v3.5 (Text Garden)
// Pricing reflects actual canvas engine complexity, Cartoon Avatar rendering, and export render size.

const LIGHT_ENGINES = new Set(['kinetic3d', 'motion', 'neon', 'luxury', 'cosmic', 'glitch', 'water', 'ink']);
const RICH_VFX_ENGINES = new Set(['fire', 'electric']);
const CHARACTER_ENGINES = new Set(['bollywood', 'tollywood', 'football', 'sports', 'anime', 'hollywood']);
const CINEMATIC_IN_ANIMS = new Set(['webwrite', 'slashin', 'zoomin', 'flip3d']);

export function computeBaseAnimationCredits({ engine = 'motion', species = 0, hasAvatar = false, inAnim = 'typewriter' } = {}) {
  const eng = String(engine || 'motion').toLowerCase();
  const av = Boolean(hasAvatar);
  const sp = Number(species) || 0;
  const anim = String(inAnim || 'typewriter').toLowerCase();

  // Flagship Marvel engine (largest multi-pass FX & Spider-Man 3-strand elastic web writer)
  if (eng === 'marvel') {
    if (av && sp === 0) return 7; // Spider-Man Web-Throw Writing (Avatar)
    if (av) return 6;             // Iron Man Arc HUD, Thor, Doom, Strange, Thanos, Panther, Deadpool (Avatar)
    return 4;                     // Clean Marvel VFX (No Avatar)
  }

  // Lush Botanical Gardens
  if (eng === 'floral') return 5;      // Full Floral Garden (dense multi-species letterform bloom)
  if (eng === 'half_floral') return 4; // Half-Floral Sculpted Corner Garlands

  // Character / Star / Sports / Anime / Hollywood Engines
  if (CHARACTER_ENGINES.has(eng)) {
    if (av) {
      return CINEMATIC_IN_ANIMS.has(anim) ? 6 : 5;
    }
    return 3;
  }

  // Heavy Procedural Flame & Tesla Lightning VFX
  if (RICH_VFX_ENGINES.has(eng)) return 3;

  // Lightweight Clean Pro Motion / Neon / Gold / Glitch / Ink / Water / Cosmic
  if (LIGHT_ENGINES.has(eng)) return 2;

  return 3;
}

export function computeTextGardenExportCredits({
  engine = 'motion',
  species = 0,
  hasAvatar = false,
  inAnim = 'typewriter',
  format = 'mp4',
  resolution = 1080,
  fps = 30
} = {}) {
  const baseCredits = computeBaseAnimationCredits({ engine, species, hasAvatar, inAnim });
  const fmt = String(format || 'mp4').toLowerCase();
  const res = Number(resolution) || 1080;
  const frameRate = Number(fps) || 30;

  let sizeAddon = 0;
  let fpsAddon = 0;
  let alphaAddon = 0;

  const isVideo = fmt !== 'png' && fmt !== 'svg';
  if (isVideo) {
    if (res >= 2160) sizeAddon = 4;
    else if (res >= 1080) sizeAddon = 2;

    if (frameRate >= 60) fpsAddon = 2;
    if (fmt === 'webm-alpha') alphaAddon = 1;
  }

  const totalCredits = Math.max(2, baseCredits + sizeAddon + fpsAddon + alphaAddon);
  return {
    baseCredits,
    sizeAddon,
    fpsAddon,
    alphaAddon,
    totalCredits
  };
}
