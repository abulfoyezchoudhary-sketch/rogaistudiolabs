// Server-Side Owner-Only Plugin Catalog Endpoint (requires is_owner = 1)
import { requireOwner } from '../../_lib/auth.js';
import { jsonResponse } from '../../_lib/security.js';

export async function onRequestGet({ request, env }) {
  const { auth, error } = await requireOwner(request, env);
  if (error) return error;

  let rivalfxCatalog = null;
  try {
    if (env && env.ASSETS) {
      const url = new URL(request.url);
      const res = await env.ASSETS.fetch(new Request(new URL('/private-assets/rivalfx/catalog.json', url.origin)));
      if (res.ok) rivalfxCatalog = await res.json();
    }
  } catch {}

  return jsonResponse({
    ok: true,
    ownerVerified: true,
    is_owner: auth.user.is_owner,
    plugins: [
      {
        id: 'rivalfx-jsx',
        name: 'RivalFX Studio',
        version: 'v1.0.0',
        filename: 'RivalFX Studio.jsx',
        sizeLabel: '54 KB · ScriptUI Panel',
        downloadUrl: '/api/plugins/download?id=rivalfx-jsx',
        compatibility: ['EffectCraft', 'Adobe After Effects'],
        effectCount: rivalfxCatalog && Array.isArray(rivalfxCatalog.effects) ? rivalfxCatalog.effects.length : 350,
        highlights: [
          '350+ built-in presets across 9 categories (Shakes, Twixtor, Deep Glow, Transitions, CC, Glitch, Text, Camera, Graph Curves)',
          'Live Value & Speed Graph Editor with 49 curated curves + Flow CSS cubic-bezier',
          'Universal .FFX / .XML / .AEP / .ECPROJ preset & batch folder importer'
        ]
      },
      {
        id: 'effectcraft-ffx',
        name: 'EffectCraft FFX Edition',
        version: 'v0.27.1 Fork',
        filename: 'effectcraft-ffx-edition.zip',
        sizeLabel: '18.88 MB · Full FFX Edition Package',
        downloadUrl: '/api/plugins/download?id=effectcraft-ffx',
        compatibility: ['Windows 10/11 x64', 'After Effects .ffx Presets'],
        highlights: [
          'Native binary RIFX/Egg! .ffx preset importer with CTI retiming',
          'Smart Third-Party Effect Mapper (S_Shake, Deep Glow, Trapcode Shine, RSMB)',
          'Recursive .ffx + .ecpreset scanning & OS drag-and-drop + bundled Pro Graph Presets.jsx'
        ]
      }
    ],
    rivalfxCatalog
  });
}
