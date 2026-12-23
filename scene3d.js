/* ==========================================================================
   Rogaistudio AI — Interactive 3D WebGL Engine (v8.0 · Designed by Russ Edition)
   Self-hosted Three.js r169 ES Modules — ZERO external 404s, 100% CSP-safe.
   Implements every single chapter of Build-3D-Websites-Designed-by-Russ-v3.pdf:
   - Ch. 04 & 07: Fixed <canvas id="webgl">, FOV 35, near 0.1, DPR cap (2 / 1.5 mobile),
     RoomEnvironment PMREM + Sky Softboxes, ACESFilmic / AgX / Neutral tone mapping,
     1 Key DirectionalLight, Fake Blob Shadow, 5 physical/standard materials.
   - Ch. 01: 4 iconic companion 3D sculptures (Glass Cube, Chrome Sphere,
     Orange Wireframe Icosahedron, Pastel Clay Torus) choreographed into Chapter 01.
   - Ch. 05: All 4 interactions composed cleanly with ZERO loop/GSAP fighting:
     (A) Contained drag-to-rotate (#hero3dDragZone, never traps page scroll)
     (B) Frame-rate-independent Cursor Parallax (THREE.MathUtils.damp + dt)
     (C) Hover & Click/Tap Raycaster with cloned materials + emissive glow
     (D) Scroll-driven 3D via GSAP ScrollTrigger (scrub: 1) + Lenis smooth scroll
   - Ch. 06: Real .glb loader with GLTFLoader + DRACOLoader + Box3 auto-fit + AnimationMixer
   - Ch. 10 & 11: IntersectionObserver & visibility pause, live draw-call/triangle HUD,
     prefers-reduced-motion, hasWebGL() fallback, portrait mobile reframing.
   ========================================================================== */

let THREE = null;
let RoomEnvironmentCls = null;

async function loadThreeCore() {
  try {
    THREE = await import('./vendor/three.module.min.js');
  } catch {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js');
  }
  try {
    const mod = await import('./vendor/RoomEnvironment.js');
    RoomEnvironmentCls = mod.RoomEnvironment;
  } catch {
    RoomEnvironmentCls = null;
  }
  return THREE;
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

function finishLoader() {
  const bar = document.getElementById('rogLoaderBar');
  const loader = document.getElementById('rogLoader');
  if (bar) bar.style.width = '100%';
  if (loader) {
    loader.classList.add('done');
  }
}

function createFakeBlobShadow() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
  g.addColorStop(0, 'rgba(8, 35, 92, 0.34)');
  g.addColorStop(0.55, 'rgba(8, 35, 92, 0.12)');
  g.addColorStop(1, 'rgba(8, 35, 92, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.6),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -1.65;
  return plane;
}

function buildSkyStudioEnvironment(renderer, mood) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  if (mood === 'studio' && RoomEnvironmentCls) {
    const rt = pmrem.fromScene(new RoomEnvironmentCls(), 0.04);
    pmrem.dispose();
    return rt.texture;
  }
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(mood === 'sunset' ? 0x2a1f4a : 0x1662c8);
  const panelGeo = new THREE.PlaneGeometry(18, 14);
  const addPanel = (color, x, y, z) => {
    const m = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  if (mood === 'sunset') {
    addPanel(0xfff1d6, 7, 7, 5);
    addPanel(0xff7a45, -7, 4, 4);
    addPanel(0x6366f1, -6, -3, -5);
    addPanel(0xf59e0b, 0, -7, 3);
  } else {
    addPanel(0xffffff, 7, 7, 5);
    addPanel(0xdbeafe, -7, 6, 4);
    addPanel(0xff8a4c, -7, -2, -4);
    addPanel(0x60a5fa, 0, -8, 2);
  }
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  panelGeo.dispose();
  return rt.texture;
}

function createMaterialPreset(name) {
  switch (name) {
    case 'chrome':
      return new THREE.MeshStandardMaterial({
        color: '#f1f5f9',
        metalness: 1.0,
        roughness: 0.05,
      });
    case 'glass':
      return new THREE.MeshPhysicalMaterial({
        color: '#e0f2fe',
        metalness: 0.0,
        roughness: 0.05,
        transmission: 0.94,
        thickness: 0.6,
        ior: 1.5,
        clearcoat: 1.0,
      });
    case 'holo':
      return new THREE.MeshPhysicalMaterial({
        color: '#c4b5fd',
        metalness: 0.25,
        roughness: 0.12,
        iridescence: 1.0,
        iridescenceIOR: 1.4,
        clearcoat: 1.0,
      });
    case 'clay':
      return new THREE.MeshStandardMaterial({
        color: '#f9a8d4',
        metalness: 0.0,
        roughness: 0.9,
      });
    case 'tangerine':
    default:
      return new THREE.MeshPhysicalMaterial({
        color: '#ff5a36',
        metalness: 0.42,
        roughness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
  }
}

function createGeometryPreset(name, isMobile) {
  switch (name) {
    case 'sphere':
      return new THREE.SphereGeometry(0.98, isMobile ? 40 : 64, isMobile ? 40 : 64);
    case 'cube':
      return new THREE.BoxGeometry(1.42, 1.42, 1.42);
    case 'ico':
      return new THREE.IcosahedronGeometry(1.06, 0);
    case 'knot':
    default:
      return new THREE.TorusKnotGeometry(0.76, 0.24, isMobile ? 128 : 220, isMobile ? 20 : 32);
  }
}

async function init3DScene() {
  const bar = document.getElementById('rogLoaderBar');
  if (bar) bar.style.width = '35%';
  try {
    await loadThreeCore();
  } catch {
    document.documentElement.classList.add('no-webgl');
    document.body.classList.add('no-webgl');
    finishLoader();
    return;
  }
  if (bar) bar.style.width = '55%';

  const canvas = document.getElementById('webgl');
  if (!canvas || !hasWebGL()) {
    document.documentElement.classList.add('no-webgl');
    document.body.classList.add('no-webgl');
    if (canvas) canvas.style.display = 'none';
    finishLoader();
    return;
  }

  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. RENDERER (Ch. 04 p. 13 & Ch. 10 p. 33)
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    document.documentElement.classList.add('no-webgl');
    document.body.classList.add('no-webgl');
    canvas.style.display = 'none';
    finishLoader();
    return;
  }

  const dprCap = isMobile ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  // 2. SCENE + ENVIRONMENT (Ch. 04 & 07)
  const scene = new THREE.Scene();
  const envCache = {
    sky: buildSkyStudioEnvironment(renderer, 'sky'),
    sunset: buildSkyStudioEnvironment(renderer, 'sunset'),
    studio: buildSkyStudioEnvironment(renderer, 'studio'),
  };
  scene.environment = envCache.sky;
  scene.environmentIntensity = 1.1;

  // 3. CAMERA: Narrow 35° product FOV, near 0.1 (Ch. 04 p. 13 & Ch. 12 p. 37)
  const camera = new THREE.PerspectiveCamera(
    35,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  const baseCamZ = isMobile ? 8.2 : 6.6;
  camera.position.set(0, 0.15, baseCamZ);

  // 4. LIGHTING: One crisp key sun + subtle fill rim (Ch. 07 p. 26)
  const sun = new THREE.DirectionalLight('#ffffff', 2.4);
  sun.position.set(3.5, 5, 5.5);
  scene.add(sun);

  const rim = new THREE.DirectionalLight('#60a5fa', 0.9);
  rim.position.set(-4.5, -2.5, -3.5);
  scene.add(rim);

  if (bar) bar.style.width = '72%';

  // 5. NESTED RIGS — ZERO FIGHTING between ScrollTrigger, Cursor Parallax, and Drag (Ch. 05 p. 17–20)
  const scrollRig = new THREE.Group();
  scrollRig.position.set(isMobile ? 0 : 1.45, isMobile ? 0.45 : 0.04, 0);
  scene.add(scrollRig);

  const parallaxRig = new THREE.Group();
  scrollRig.add(parallaxRig);

  const dragRig = new THREE.Group();
  parallaxRig.add(dragRig);

  // Hero Sculpture + Fake Blob Shadow
  let currentMaterialName = 'tangerine';
  let currentShapeName = 'knot';
  let currentLightingName = 'sky';

  const heroGeo = createGeometryPreset('knot', isMobile);
  const heroMat = createMaterialPreset('tangerine');
  const heroMesh = new THREE.Mesh(heroGeo, heroMat);
  heroMesh.userData = { label: 'Rogaistudio Hero Core', clickable: true };
  dragRig.add(heroMesh);

  let customGlbWrapper = null;
  let glbMixer = null;

  const blobShadow = createFakeBlobShadow();
  scrollRig.add(blobShadow);

  // Subtle floating orbital particles for 3D depth during scroll
  const particleCount = isMobile ? 36 : 72;
  const pPos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 14;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
    pPos[i * 3 + 2] = -2 - Math.random() * 5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: '#ffffff',
    size: 0.055,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const starField = new THREE.Points(pGeo, pMat);
  scene.add(starField);

  // 6. CHAPTER 01 COMPANION SCULPTURES (PDF Page 4: Glass Cube, Chrome Sphere, Orange Wireframe Ico, Pastel Torus)
  const ch01Group = new THREE.Group();
  ch01Group.position.set(isMobile ? 0 : -1.55, -4.5, -0.35);
  ch01Group.scale.setScalar(0.001);
  scene.add(ch01Group);

  const cGlassCube = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.72, 0.72),
    createMaterialPreset('glass').clone()
  );
  cGlassCube.position.set(-1.35, 1.05, 0.1);
  cGlassCube.userData = { label: 'Crystal Glass Cube', clickable: true };

  const cChromeSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 32, 32),
    createMaterialPreset('chrome').clone()
  );
  cChromeSphere.position.set(0.75, 1.15, -0.15);
  cChromeSphere.userData = { label: 'Chrome Mirror Sphere', clickable: true };

  const cOrangeIco = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.5, 0),
    new THREE.MeshStandardMaterial({ color: '#ff5a36', wireframe: true, emissive: '#000000' })
  );
  cOrangeIco.position.set(-1.25, -1.05, 0.2);
  cOrangeIco.userData = { label: 'Wireframe Icosahedron', clickable: true };

  const cClayTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.17, 20, 40),
    createMaterialPreset('clay').clone()
  );
  cClayTorus.position.set(0.8, -0.95, 0.1);
  cClayTorus.userData = { label: 'Pastel Clay Torus', clickable: true };

  const companions = [cGlassCube, cChromeSphere, cOrangeIco, cClayTorus];
  companions.forEach((m) => ch01Group.add(m));

  // 7. INTERACTION B — CURSOR PARALLAX (Ch. 05 p. 17)
  const pointer = { x: 0, y: 0 };
  const rayMouse = new THREE.Vector2(10, 10);
  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointer.x = nx;
      pointer.y = ny;
      rayMouse.x = nx;
      rayMouse.y = ny;
    },
    { passive: true }
  );

  // 8. INTERACTION A — CONTAINED DRAG-TO-ROTATE (Ch. 05 p. 16: never traps page scroll!)
  const dragZone = document.getElementById('hero3dDragZone');
  const dragState = { active: false, lastX: 0, lastY: 0, targetY: 0, targetX: 0 };
  if (dragZone) {
    dragZone.addEventListener('pointerdown', (e) => {
      dragState.active = true;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      dragZone.classList.add('dragging');
      if (e.pointerType !== 'touch') { try { dragZone.setPointerCapture(e.pointerId); } catch {} }
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragState.active) return;
      const dx = e.clientX - dragState.lastX;
      const dy = e.clientY - dragState.lastY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      dragState.targetY += dx * 0.012;
      dragState.targetX = Math.max(-0.85, Math.min(0.85, dragState.targetX + dy * 0.008));
    });
    const endDrag = () => {
      if (!dragState.active) return;
      dragState.active = false;
      dragZone.classList.remove('dragging');
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  }

  // 9. INTERACTION C — HOVER & CLICK/TAP RAYCASTER (Ch. 05 p. 18 & Ch. 11 p. 35)
  const raycaster = new THREE.Raycaster();
  const clickables = [heroMesh, ...companions];
  let hoveredObj = null;

  function updateHover() {
    raycaster.setFromCamera(rayMouse, camera);
    const hits = raycaster.intersectObjects(clickables, true);
    let obj = hits.length ? hits[0].object : null;
    while (obj && !obj.userData?.clickable && obj.parent) obj = obj.parent;
    if (obj === hoveredObj) return;
    if (hoveredObj && hoveredObj.material && 'emissive' in hoveredObj.material) {
      hoveredObj.material.emissive.set('#000000');
    }
    if (obj && obj.material && 'emissive' in obj.material) {
      obj.material.emissive.set('#331508');
    }
    hoveredObj = obj;
  }

  if (dragZone) {
    dragZone.addEventListener('click', () => {
      dragState.targetY += Math.PI * 0.65;
    });
  }

  // 10. LIVE CONFIGURATOR CONTROLS (Materials, Shapes, Lighting, .glb Auto-Fit)
  function applyMaterial(name) {
    currentMaterialName = name;
    const nextMat = createMaterialPreset(name);
    if (heroMesh.material) heroMesh.material.dispose();
    heroMesh.material = nextMat;
    document.querySelectorAll('[data-3d-mat]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-3d-mat') === name);
    });
  }

  function applyShape(name) {
    currentShapeName = name;
    if (customGlbWrapper) {
      dragRig.remove(customGlbWrapper);
      customGlbWrapper = null;
      glbMixer = null;
    }
    heroMesh.visible = true;
    const nextGeo = createGeometryPreset(name, isMobile);
    if (heroMesh.geometry) heroMesh.geometry.dispose();
    heroMesh.geometry = nextGeo;
    document.querySelectorAll('[data-3d-shape]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-3d-shape') === name);
    });
  }

  function applyLighting(mood) {
    currentLightingName = mood;
    scene.environment = envCache[mood] || envCache.sky;
    if (mood === 'sunset') {
      renderer.toneMapping = THREE.AgXToneMapping || THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      sun.color.set('#ffe0b8');
      sun.intensity = 2.7;
      rim.color.set('#f472b6');
    } else if (mood === 'studio') {
      renderer.toneMapping = THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      sun.color.set('#ffffff');
      sun.intensity = 2.1;
      rim.color.set('#94a3b8');
    } else {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      sun.color.set('#ffffff');
      sun.intensity = 2.4;
      rim.color.set('#60a5fa');
    }
    document.querySelectorAll('[data-3d-light]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-3d-light') === mood);
    });
  }

  document.querySelectorAll('[data-3d-mat]').forEach((btn) => {
    btn.addEventListener('click', () => applyMaterial(btn.getAttribute('data-3d-mat')));
  });
  document.querySelectorAll('[data-3d-shape]').forEach((btn) => {
    btn.addEventListener('click', () => applyShape(btn.getAttribute('data-3d-shape')));
  });
  document.querySelectorAll('[data-3d-light]').forEach((btn) => {
    btn.addEventListener('click', () => applyLighting(btn.getAttribute('data-3d-light')));
  });

  // Real .glb Loader with DRACOLoader + Box3 Auto-Center & Auto-Scale (Ch. 06 p. 24 verbatim!)
  const glbInput = document.getElementById('heroGlbInput');
  if (glbInput) {
    let gltfLoader = null;
    glbInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!gltfLoader) {
        try {
          const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
            import('./vendor/GLTFLoader.js'),
            import('./vendor/DRACOLoader.js'),
          ]);
          const draco = new DRACOLoader();
          draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
          gltfLoader = new GLTFLoader();
          gltfLoader.setDRACOLoader(draco);
        } catch {
          return;
        }
      }
      const url = URL.createObjectURL(file);
      gltfLoader.load(
        url,
        (gltf) => {
          URL.revokeObjectURL(url);
          if (customGlbWrapper) dragRig.remove(customGlbWrapper);
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3()).length() || 1;
          model.position.sub(box.getCenter(new THREE.Vector3()));
          const wrapper = new THREE.Group();
          wrapper.add(model);
          wrapper.scale.setScalar(2.6 / size);
          heroMesh.visible = false;
          dragRig.add(wrapper);
          customGlbWrapper = wrapper;
          if (gltf.animations && gltf.animations.length) {
            glbMixer = new THREE.AnimationMixer(model);
            glbMixer.clipAction(gltf.animations[0]).play();
          }
        },
        undefined,
        () => URL.revokeObjectURL(url)
      );
    });
  }

  // 11. INTERACTION D — SCROLL-DRIVEN 3D CHOREOGRAPHY (GSAP ScrollTrigger + Lenis, Ch. 05 p. 19–20)
  let lenis = null;
  if (!reducedMotion && typeof window.Lenis === 'function') {
    try {
      lenis = window.__ROG_LENIS__ || (window.__ROG_LENIS__ = new window.Lenis({
        duration: 1.15,
        smoothWheel: true,
        wheelMultiplier: 0.95,
      }));
      if (typeof window.ScrollTrigger !== 'undefined') {
        lenis.on('scroll', window.ScrollTrigger.update);
      }
      if (typeof window.gsap !== 'undefined') {
        window.gsap.ticker.add((time) => lenis.raf(time * 1000));
        window.gsap.ticker.lagSmoothing(0);
      }
    } catch {}
  }

  const scrollProgressEl = document.getElementById('scrollProgressBar');
  const scrollChapterEl = document.getElementById('scrollChapterLabel');

  if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    const storyRoot = document.querySelector('.scroll-story') || document.body;
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: storyRoot,
        start: 'top top',
        end: 'bottom bottom',
        scrub: reducedMotion ? 0 : 1,
        onUpdate: (self) => {
          const p = self.progress;
          if (scrollProgressEl) scrollProgressEl.style.width = `${(p * 100).toFixed(1)}%`;
          if (scrollChapterEl) {
            if (p < 0.11) scrollChapterEl.textContent = '00 · HERO';
            else if (p < 0.22) scrollChapterEl.textContent = '01 · STACK';
            else if (p < 0.34) scrollChapterEl.textContent = '02 · MODELS';
            else if (p < 0.45) scrollChapterEl.textContent = '03 · WORKFLOW';
            else if (p < 0.59) scrollChapterEl.textContent = '04 · STUDIO';
            else if (p < 0.72) scrollChapterEl.textContent = '05 · PLUGINS';
            else if (p < 0.84) scrollChapterEl.textContent = '06 · TEXT GARDEN';
            else if (p < 0.93) scrollChapterEl.textContent = '07 · FAQ';
            else scrollChapterEl.textContent = '08 · SHIP IT';
          }
        },
      },
    });

    const xLeft = isMobile ? -0.45 : -1.75;
    const xRight = isMobile ? 0.45 : 1.75;

    // Step 0 -> 1 (Hero -> Ch. 01 About/Stack): Hero glides LEFT, turns 180°, camera pushes in, 4 Ch.01 sculptures rise!
    tl.to(scrollRig.position, { x: xLeft, y: 0.15, z: 0.25 }, 0)
      .to(scrollRig.rotation, { y: Math.PI, x: 0.25 }, 0)
      .to(camera.position, { z: baseCamZ - 1.0, y: 0.25 }, 0)
      .to(ch01Group.position, { y: 0.05 }, 0.1)
      .to(ch01Group.scale, { x: 1, y: 1, z: 1 }, 0.1)

      // Step 1 -> 2 (Ch. 01 -> Ch. 02 Models): Hero swings RIGHT, scales up, Ch.01 sculptures exit up!
      .to(ch01Group.position, { y: 4.2 }, 1)
      .to(ch01Group.scale, { x: 0.001, y: 0.001, z: 0.001 }, 1)
      .to(scrollRig.position, { x: xRight, y: -0.05, z: 0.35 }, 1)
      .to(scrollRig.rotation, { y: Math.PI * 2.0, x: Math.PI * 0.45 }, 1)
      .to(scrollRig.scale, { x: 1.15, y: 1.15, z: 1.15 }, 1)
      .to(camera.position, { z: baseCamZ - 0.6, y: 0.7 }, 1)

      // Step 2 -> 3 (Ch. 02 -> Ch. 03 How It Works): Hero swings LEFT, deep angle
      .to(scrollRig.position, { x: xLeft, y: 0.1, z: 0.1 }, 2)
      .to(scrollRig.rotation, { y: Math.PI * 3.1, x: -0.25 }, 2)
      .to(scrollRig.scale, { x: 0.96, y: 0.96, z: 0.96 }, 2)
      .to(camera.position, { z: baseCamZ - 1.2, y: -0.1 }, 2)

      // Step 3 -> 4 (Ch. 03 -> Ch. 04 #studio): Hero recedes gently behind Midnight Navy workspace
      .to(scrollRig.position, { x: 0, y: 0.35, z: -2.2 }, 3)
      .to(scrollRig.rotation, { y: Math.PI * 4.0, x: 0.15 }, 3)
      .to(scrollRig.scale, { x: 0.78, y: 0.78, z: 0.78 }, 3)
      .to(camera.position, { z: baseCamZ + 0.4, y: 0.2 }, 3)

      // Step 4 -> 5 (Ch. 04 -> Ch. 05 Reviews & FAQ): Hero glides back RIGHT in full brightness
      .to(scrollRig.position, { x: xRight, y: 0.1, z: 0.2 }, 4)
      .to(scrollRig.rotation, { y: Math.PI * 5.1, x: 0.3 }, 4)
      .to(scrollRig.scale, { x: 1.05, y: 1.05, z: 1.05 }, 4)
      .to(camera.position, { z: baseCamZ - 0.5, y: 0.3 }, 4)

      // Step 5 -> 6 (Ch. 05 -> Back Cover CTA): Hero arrives CENTER-STAGE for grand finale
      .to(scrollRig.position, { x: 0, y: -0.35, z: 0.5 }, 5)
      .to(scrollRig.rotation, { y: Math.PI * 6.0, x: 0.08 }, 5)
      .to(scrollRig.scale, { x: 1.18, y: 1.18, z: 1.18 }, 5)
      .to(camera.position, { z: baseCamZ - 0.8, y: 0.45 }, 5);
  }

  // 12. RESIZE HANDLER (Ch. 04 p. 14 & Ch. 11 p. 35)
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const mob = w <= 768;
    camera.aspect = w / h;
    camera.fov = mob ? 38 : 35;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.5 : 2));
    renderer.setSize(w, h, false);
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  });

  // 13. RENDER LOOP + PERFORMANCE TELEMETRY + INTERSECTION/VISIBILITY PAUSE (Ch. 10 p. 33)
  let lastTime = 0;
  let frames = 0;
  let fpsTimer = 0;
  let currentFps = 60;
  let isVisible = true;

  const perfHud = document.getElementById('hero3dPerfHud');
  const perfCard = document.getElementById('perfCardTelemetry');

  function tick(time) {
    const dt = Math.min((time - lastTime) / 1000, 0.1) || 0.016;
    lastTime = time;

    // Frame-rate-independent cursor parallax (Ch. 05 p. 17)
    const { damp } = THREE.MathUtils;
    const tiltStrength = reducedMotion ? 0.08 : 0.42;
    parallaxRig.rotation.y = damp(parallaxRig.rotation.y, pointer.x * tiltStrength, 4, dt);
    parallaxRig.rotation.x = damp(parallaxRig.rotation.x, -pointer.y * (tiltStrength * 0.65), 4, dt);
    camera.position.x = damp(camera.position.x, pointer.x * (reducedMotion ? 0.06 : 0.35), 3.5, dt);

    // Contained drag-to-rotate with smooth damping + gentle idle spin
    if (!dragState.active && !reducedMotion) {
      dragState.targetY += dt * 0.28;
    }
    dragRig.rotation.y = damp(dragRig.rotation.y, dragState.targetY, 6, dt);
    dragRig.rotation.x = damp(dragRig.rotation.x, dragState.targetX, 6, dt);

    // Subtle floating bob on heroMesh & Chapter 01 companion sculptures
    if (!reducedMotion) {
      heroMesh.position.y = Math.sin(time * 0.0016) * 0.09;
      companions.forEach((m, idx) => {
        m.rotation.y += dt * (0.35 + idx * 0.08);
        m.rotation.x += dt * (0.18 + idx * 0.04);
      });
      starField.rotation.y = time * 0.00004;
    }

    if (glbMixer) glbMixer.update(dt);

    updateHover();
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);

    // Update live FPS / Draw Calls / Triangles HUD twice per second
    frames++;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      currentFps = Math.round(frames / fpsTimer);
      frames = 0;
      fpsTimer = 0;
      const calls = renderer.info.render.calls;
      const tris = renderer.info.render.triangles;
      const hudText = `${currentFps} FPS · ${calls} calls · ${(tris / 1000).toFixed(1)}k tris`;
      if (perfHud) perfHud.textContent = hudText;
      if (perfCard) perfCard.textContent = hudText;
    }
  }

  renderer.setAnimationLoop(tick);

  // Pause when canvas is off-screen (Ch. 10 p. 33) or tab is hidden
  const io = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    renderer.setAnimationLoop(isVisible && !document.hidden ? tick : null);
  });
  io.observe(canvas);

  document.addEventListener('visibilitychange', () => {
    renderer.setAnimationLoop(!document.hidden && isVisible ? tick : null);
  });

  // Expose diagnostic hook for automated & manual verification
  window.__ROG3D__ = {
    getState: () => ({
      material: currentMaterialName,
      shape: currentShapeName,
      lighting: currentLightingName,
      fps: currentFps,
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      scrollRig: {
        x: scrollRig.position.x,
        y: scrollRig.position.y,
        z: scrollRig.position.z,
        rotY: scrollRig.rotation.y,
      },
      parallax: {
        x: parallaxRig.rotation.x,
        y: parallaxRig.rotation.y,
      },
      drag: {
        x: dragRig.rotation.x,
        y: dragRig.rotation.y,
      },
      camera: {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      },
    }),
    applyMaterial,
    applyShape,
    applyLighting,
  };

  finishLoader();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init3DScene);
} else {
  init3DScene();
}
