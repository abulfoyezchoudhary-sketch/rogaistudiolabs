/* ==========================================================================
   Rogaistudio AI — Interactive 3D WebGL Engine (v7.0 · Full Designed by Russ Edition)
   Implements every single technique from Build-3D-Websites-Designed-by-Russ-v3.pdf:
   - Ch. 04 & 07: Fixed <canvas id="webgl">, 35° product FOV, near=0.1, pixelRatio cap,
     ACESFilmicToneMapping, Sky-Studio PMREMGenerator environment + 1 Key Light + Fake Blob Shadow
   - Ch. 05: Frame-rate-independent Cursor Parallax (THREE.MathUtils.damp + dt),
     Hover Raycaster glow, GSAP ScrollTrigger scrubbed 3D camera & model choreography
   - Ch. 06 & 12: Smooth Loading Screen progress curtain (.loader + .bar)
   - Ch. 07 & Project 03 (p.44): Live Interactive 3D Material & Shape Configurator
     (Glossy Tangerine, Chrome Mirror, Crystal Glass, Iridescent Holo, Matte Clay ×
      TorusKnot, Sphere, Prism Cube, Icosahedron)
   - Ch. 10 & 11: Reduced motion, WebGL fallback (.no-webgl), visibility pause, zero scroll-trap
   ========================================================================== */
(function () {
  'use strict';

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
      setTimeout(() => loader.classList.add('done'), 260);
    }
  }

  function buildSkyStudioEnvTexture(THREE, renderer) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x1d70d8);

      const panelGeo = new THREE.PlaneGeometry(16, 12);
      const addPanel = (color, x, y, z) => {
        const m = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        envScene.add(m);
      };
      addPanel(0xffffff, 7, 7, 5);      // Overhead bright sun softbox
      addPanel(0xdbeafe, -7, 6, 4);     // Cool sky-cloud fill
      addPanel(0xff8a4c, -7, -2, -4);   // Warm tangerine bounce
      addPanel(0x60a5fa, 0, -8, 2);     // Horizon sky bounce

      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      panelGeo.dispose();
      return rt.texture;
    } catch {
      return null;
    }
  }

  function createFakeBlobShadow(THREE) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
    g.addColorStop(0, 'rgba(8, 35, 92, 0.36)');
    g.addColorStop(0.55, 'rgba(8, 35, 92, 0.14)');
    g.addColorStop(1, 'rgba(8, 35, 92, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -1.65;
    return plane;
  }

  function init3DScene() {
    const bar = document.getElementById('rogLoaderBar');
    if (bar) bar.style.width = '45%';

    const canvas = document.getElementById('webgl');
    if (!canvas || !hasWebGL() || typeof window.THREE === 'undefined') {
      document.documentElement.classList.add('no-webgl');
      if (canvas) canvas.style.display = 'none';
      finishLoader();
      return;
    }

    const THREE = window.THREE;
    const isMobile = window.matchMedia('(max-width: 768px)').matches || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      document.documentElement.classList.add('no-webgl');
      canvas.style.display = 'none';
      finishLoader();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if ('toneMapping' in renderer && THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
    }

    const scene = new THREE.Scene();
    const envTex = buildSkyStudioEnvTexture(THREE, renderer);
    if (envTex) scene.environment = envTex;

    if (bar) bar.style.width = '75%';

    // Narrow 35° product-photography camera FOV (Ch. 7 & Cheat Sheet)
    const camera = new THREE.PerspectiveCamera(35, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
    camera.position.set(0, 0.12, isMobile ? 8.2 : 6.4);

    // One Key Directional Light + Hemisphere Sky Fill + Warm Rim
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff7b39, 2.6, 18);
    rimLight.position.set(-4.5, -1.5, 3);
    scene.add(rimLight);

    const skyFill = new THREE.HemisphereLight(0xe0f2fe, 0x1d4ed8, 0.8);
    scene.add(skyFill);

    // Rig Group (cursor parallax) -> Hero Group (ScrollTrigger choreography)
    const rig = new THREE.Group();
    scene.add(rig);

    const heroGroup = new THREE.Group();
    heroGroup.position.set(isMobile ? 0 : 1.75, isMobile ? 0.5 : 0.05, 0);
    rig.add(heroGroup);

    // Fake Blob Shadow underneath hero (Ch. 7 p.27 — cheapest, cleanest grounding)
    const blobShadow = createFakeBlobShadow(THREE);
    heroGroup.add(blobShadow);

    // Geometries for Live Configurator (Ch. 4 p.14 & Project 03 p.44)
    const geometries = {
      knot: new THREE.TorusKnotGeometry(isMobile ? 0.84 : 1.08, isMobile ? 0.28 : 0.34, isMobile ? 90 : 170, isMobile ? 20 : 30),
      sphere: new THREE.SphereGeometry(isMobile ? 1.05 : 1.32, isMobile ? 36 : 64, isMobile ? 36 : 64),
      cube: new THREE.BoxGeometry(isMobile ? 1.5 : 1.85, isMobile ? 1.5 : 1.85, isMobile ? 1.5 : 1.85),
      ico: new THREE.IcosahedronGeometry(isMobile ? 1.15 : 1.42, 0)
    };

    // Materials from Ch. 7 Material Cheat Sheet (p.27)
    const makePhysical = (opts) => (typeof THREE.MeshPhysicalMaterial === 'function'
      ? new THREE.MeshPhysicalMaterial(opts)
      : new THREE.MeshStandardMaterial({
          color: opts.color,
          metalness: opts.metalness || 0.3,
          roughness: opts.roughness || 0.2,
          transparent: Boolean(opts.transparent),
          opacity: opts.opacity != null ? opts.opacity : 1
        }));

    const materials = {
      tangerine: makePhysical({
        color: 0xff6b2b, metalness: 0.16, roughness: 0.12,
        clearcoat: 1.0, clearcoatRoughness: 0.06,
        emissive: 0x3b1200, emissiveIntensity: 0.32
      }),
      chrome: new THREE.MeshStandardMaterial({
        color: 0xffffff, metalness: 1.0, roughness: 0.04,
        emissive: 0x0a1c36, emissiveIntensity: 0.12
      }),
      glass: makePhysical({
        color: 0xdbeafe, metalness: 0.1, roughness: 0.05,
        clearcoat: 1.0, clearcoatRoughness: 0.04,
        transparent: true, opacity: 0.68,
        emissive: 0x0f2d5e, emissiveIntensity: 0.18
      }),
      holo: makePhysical({
        color: 0xc4b5fd, metalness: 0.45, roughness: 0.14,
        iridescence: 1.0, clearcoat: 1.0,
        emissive: 0x2e1065, emissiveIntensity: 0.25
      }),
      clay: new THREE.MeshStandardMaterial({
        color: 0xfef3c7, metalness: 0.0, roughness: 0.85,
        emissive: 0x1c1408, emissiveIntensity: 0.05
      })
    };

    const heroMesh = new THREE.Mesh(geometries.knot, materials.tangerine);
    heroGroup.add(heroMesh);

    // 4 Chapter-01 Companion 3D Material Sculptures (Glass Cube, Chrome Sphere, Orange Wireframe Ico, Pastel Torus)
    const companions = new THREE.Group();
    heroGroup.add(companions);

    const glassCube = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, metalness: 0.25, roughness: 0.06, transparent: true, opacity: 0.72 })
    );
    glassCube.position.set(-1.8, 1.1, 0.45);
    companions.add(glassCube);

    const chromeSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 28, 28),
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.04 })
    );
    chromeSphere.position.set(1.75, 1.18, -0.3);
    companions.add(chromeSphere);

    const wireIco = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.34, 0),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f, wireframe: true })
    );
    wireIco.position.set(-1.6, -1.1, 0.5);
    companions.add(wireIco);

    const pastelTorus = new THREE.Mesh(
      new THREE.TorusGeometry(0.25, 0.1, 16, 36),
      new THREE.MeshStandardMaterial({ color: 0xfbcfe8, metalness: 0.32, roughness: 0.22, emissive: 0x3b1834, emissiveIntensity: 0.15 })
    );
    pastelTorus.position.set(1.6, -1.0, 0.4);
    companions.add(pastelTorus);

    // Floating Sky-Light Particles
    const starCount = isMobile ? 55 : 115;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 15;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 9.5;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: isMobile ? 0.036 : 0.046, transparent: true, opacity: 0.58 })
    );
    scene.add(stars);

    // Public Configurator API (wired to Hero Swatches!)
    let targetScale = 1.0;
    // Contained Drag-to-Spin state (Ch. 05 p.16 — never traps page scroll!)
    let dragActive = false;
    let dragLastX = 0;
    let dragLastY = 0;
    let dragVelX = 0;
    let dragVelY = 0;
    let customGlbWrapper = null;

    const dragZone = document.getElementById('hero3dDragZone');
    if (dragZone) {
      dragZone.addEventListener('pointerdown', (e) => {
        dragActive = true;
        dragLastX = e.clientX;
        dragLastY = e.clientY;
        dragZone.classList.add('dragging');
      });
      window.addEventListener('pointermove', (e) => {
        if (!dragActive) return;
        const dx = e.clientX - dragLastX;
        const dy = e.clientY - dragLastY;
        dragLastX = e.clientX;
        dragLastY = e.clientY;
        dragVelY += dx * 0.008;
        dragVelX += dy * 0.006;
      }, { passive: true });
      window.addEventListener('pointerup', () => {
        dragActive = false;
        dragZone.classList.remove('dragging');
      }, { passive: true });
    }

    const lightingPresets = {
      sky: { key: 0xffffff, rim: 0xff7b39, skyTop: 0xe0f2fe, skyBot: 0x1d4ed8, exp: 1.12 },
      sunset: { key: 0xffedd5, rim: 0xf43f5e, skyTop: 0xfde68a, skyBot: 0x7c2d12, exp: 1.18 },
      studio: { key: 0xf8fafc, rim: 0x38bdf8, skyTop: 0xffffff, skyBot: 0x0f172a, exp: 1.08 }
    };

    window.ROG3D = {
      setMaterial(key) {
        if (!materials[key]) return;
        if (customGlbWrapper) { heroGroup.remove(customGlbWrapper); customGlbWrapper = null; heroMesh.visible = true; }
        heroMesh.material = materials[key];
        targetScale = 1.12;
        setTimeout(() => { targetScale = 1.0; }, 160);
      },
      setShape(key) {
        if (!geometries[key]) return;
        if (customGlbWrapper) { heroGroup.remove(customGlbWrapper); customGlbWrapper = null; heroMesh.visible = true; }
        heroMesh.geometry = geometries[key];
        targetScale = 1.14;
        setTimeout(() => { targetScale = 1.0; }, 170);
      },
      setLighting(key) {
        const p = lightingPresets[key];
        if (!p) return;
        keyLight.color.setHex(p.key);
        rimLight.color.setHex(p.rim);
        skyFill.color.setHex(p.skyTop);
        skyFill.groundColor.setHex(p.skyBot);
        if ('toneMappingExposure' in renderer) renderer.toneMappingExposure = p.exp;
      },
      async loadGlbFile(file) {
        if (!file) return;
        const statusEl = document.getElementById('hero3dPerfHud');
        if (statusEl) statusEl.textContent = 'Loading .glb model…';
        try {
          const mod = await import('https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/GLTFLoader.js');
          const loader = new mod.GLTFLoader();
          const url = URL.createObjectURL(file);
          loader.load(url, (gltf) => {
            URL.revokeObjectURL(url);
            if (customGlbWrapper) heroGroup.remove(customGlbWrapper);
            const model = gltf.scene;
            // Ch. 06 p.24 Box3 Auto-Center & Auto-Scale to ~3 units
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3()).length() || 1;
            model.position.sub(box.getCenter(new THREE.Vector3()));
            customGlbWrapper = new THREE.Group();
            customGlbWrapper.add(model);
            customGlbWrapper.scale.setScalar(2.8 / size);
            heroMesh.visible = false;
            heroGroup.add(customGlbWrapper);
            if (statusEl) statusEl.textContent = 'Loaded ' + file.name;
          }, undefined, () => {
            URL.revokeObjectURL(url);
            if (statusEl) statusEl.textContent = 'Invalid .glb file';
          });
        } catch {
          if (statusEl) statusEl.textContent = 'GLB loader unavailable offline';
        }
      }
    };

    // Bind Hero Configurator Buttons
    document.querySelectorAll('[data-3d-mat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-3d-mat]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        window.ROG3D.setMaterial(btn.getAttribute('data-3d-mat'));
      });
    });
    document.querySelectorAll('[data-3d-light]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-3d-light]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        window.ROG3D.setLighting(btn.getAttribute('data-3d-light'));
      });
    });
    const glbInput = document.getElementById('heroGlbInput');
    if (glbInput) {
      glbInput.addEventListener('change', (e) => {
        const f = e.target.files && e.target.files[0];
        if (f) window.ROG3D.loadGlbFile(f);
      });
    }
    document.querySelectorAll('[data-3d-shape]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-3d-shape]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        window.ROG3D.setShape(btn.getAttribute('data-3d-shape'));
      });
    });

    // Cursor Parallax + Hover Raycaster (Ch. 5 p.17–18)
    const pointer = { x: 0, y: 0 };
    const mouseVec = new THREE.Vector2(10, 10);
    const raycaster = new THREE.Raycaster();
    const hoverables = [heroMesh, glassCube, chromeSphere, pastelTorus];
    let hoveredObj = null;

    if (!isMobile) {
      window.addEventListener('pointermove', (e) => {
        pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        pointer.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
        mouseVec.x = pointer.x;
        mouseVec.y = pointer.y;
      }, { passive: true });
    }

    // GSAP ScrollTrigger Scrubbed 3D Choreography across Page Chapters (Ch. 5 p.19–20)
    if (!reducedMotion && window.gsap && window.ScrollTrigger) {
      try {
        window.gsap.registerPlugin(window.ScrollTrigger);
        const tl = window.gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: document.body,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1
          }
        });
        tl.to(heroGroup.position, { x: isMobile ? 0 : -1.85, y: -0.1, z: -0.6 }, 0)
          .to(heroGroup.rotation, { x: Math.PI * 0.42, y: Math.PI * 1.0 }, 0)
          .to(heroGroup.position, { x: isMobile ? 0 : 1.75, y: 0.25, z: -1.25 }, 0.48)
          .to(heroGroup.rotation, { x: Math.PI * 1.05, y: Math.PI * 2.05 }, 0.48)
          .to(camera.position, { z: isMobile ? 8.8 : 7.3 }, 0.35);

        const studioEl = document.getElementById('studio');
        if (studioEl) {
          window.ScrollTrigger.create({
            trigger: studioEl,
            start: 'top 68%',
            end: 'bottom 32%',
            onEnter: () => canvas.classList.add('in-studio'),
            onLeave: () => canvas.classList.remove('in-studio'),
            onEnterBack: () => canvas.classList.add('in-studio'),
            onLeaveBack: () => canvas.classList.remove('in-studio')
          });
        }
      } catch {}
    }

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w <= 768 ? 1.5 : 2));
      renderer.setSize(w, h, false);
    });

    if (reducedMotion) {
      renderer.render(scene, camera);
      finishLoader();
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function animate(now) {
      if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) {
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        } else if (!rafId && !document.hidden) {
          lastTime = performance.now();
          rafId = requestAnimationFrame(animate);
        }
      });
      io.observe(canvas);
    }
    rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      heroMesh.rotation.z += dt * 0.22;
      heroMesh.rotation.y += dragVelY;
      heroMesh.rotation.x = Math.max(-0.9, Math.min(0.9, heroMesh.rotation.x + dragVelX));
      if (customGlbWrapper) {
        customGlbWrapper.rotation.y += dt * 0.35 + dragVelY;
        customGlbWrapper.rotation.x = Math.max(-0.8, Math.min(0.8, customGlbWrapper.rotation.x + dragVelX));
      }
      dragVelY *= Math.pow(0.04, dt);
      dragVelX *= Math.pow(0.04, dt);
      heroMesh.position.y = Math.sin(elapsed * 1.15) * 0.08;
      if (THREE.MathUtils && THREE.MathUtils.damp) {
        const s = THREE.MathUtils.damp(heroMesh.scale.x, targetScale, 8, dt);
        heroMesh.scale.setScalar(s);
        rig.rotation.y = THREE.MathUtils.damp(rig.rotation.y, pointer.x * 0.44, 4, dt);
        rig.rotation.x = THREE.MathUtils.damp(rig.rotation.x, -pointer.y * 0.26, 4, dt);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.28, 3, dt);
      }

      glassCube.rotation.x += dt * 0.45;
      glassCube.rotation.y += dt * 0.35;
      wireIco.rotation.y -= dt * 0.55;
      wireIco.rotation.x += dt * 0.25;
      pastelTorus.rotation.x += dt * 0.48;
      pastelTorus.rotation.z += dt * 0.3;
      companions.rotation.y += dt * 0.18;
      stars.rotation.y += dt * 0.02;

      if (!isMobile) {
        raycaster.setFromCamera(mouseVec, camera);
        const hit = raycaster.intersectObjects(hoverables, false)[0];
        const obj = hit ? hit.object : null;
        if (obj !== hoveredObj) {
          if (hoveredObj && hoveredObj.material && hoveredObj.material.emissive) {
            hoveredObj.material.emissiveIntensity = hoveredObj === heroMesh ? 0.32 : 0.15;
          }
          if (obj && obj.material && obj.material.emissive) {
            obj.material.emissiveIntensity = 0.72;
          }
          hoveredObj = obj;
        }
      }

      renderer.render(scene, camera);
      if (Math.floor(elapsed * 2) !== Math.floor((elapsed - dt) * 2)) {
        const hud = document.getElementById('hero3dPerfHud');
        if (hud && renderer.info && renderer.info.render) {
          const fps = Math.min(120, Math.max(15, Math.round(1 / Math.max(0.008, dt))));
          const calls = renderer.info.render.calls;
          const tris = Math.round(renderer.info.render.triangles / 1000 * 10) / 10;
          hud.textContent = `${fps} FPS · ${calls} draws · ${tris}k tris`;
        }
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      } else if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(animate);
      }
    });

    rafId = requestAnimationFrame(animate);
    finishLoader();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init3DScene);
  } else {
    init3DScene();
  }
})();
