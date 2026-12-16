/* ==========================================================================
   Rogaistudio AI — Interactive 3D WebGL Engine (v5.0)
   Built on the 6-part Three.js + GSAP ScrollTrigger architecture:
   Fixed <canvas id="webgl"> behind HTML • Studio PMREM Lighting •
   Frame-rate-independent Cursor Parallax • Scrubbed Scroll Choreography •
   Mobile & Low-RAM Safety Nets (pixelRatio cap, visibility pause, reduced motion)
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

  function buildStudioEnvTexture(THREE, renderer) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x0b1517);

      const panelGeo = new THREE.PlaneGeometry(10, 6);
      const softbox1 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x7fe3cb, side: THREE.DoubleSide }));
      softbox1.position.set(6, 5, 4);
      softbox1.lookAt(0, 0, 0);
      envScene.add(softbox1);

      const softbox2 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xe6c39c, side: THREE.DoubleSide }));
      softbox2.position.set(-7, 2, -3);
      softbox2.lookAt(0, 0, 0);
      envScene.add(softbox2);

      const softbox3 = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide }));
      softbox3.position.set(0, -6, 3);
      softbox3.lookAt(0, 0, 0);
      envScene.add(softbox3);

      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      panelGeo.dispose();
      return rt.texture;
    } catch {
      return null;
    }
  }

  function init3DScene() {
    const canvas = document.getElementById('webgl');
    if (!canvas) return;

    if (!hasWebGL() || typeof window.THREE === 'undefined') {
      document.documentElement.classList.add('no-webgl');
      canvas.style.display = 'none';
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
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if ('toneMapping' in renderer && THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
    }

    const scene = new THREE.Scene();
    const envTex = buildStudioEnvTexture(THREE, renderer);
    if (envTex) scene.environment = envTex;

    // Narrow 35° product-photography camera FOV (avoids fish-eye distortion)
    const camera = new THREE.PerspectiveCamera(35, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
    camera.position.set(0, 0.1, isMobile ? 7.6 : 6.4);

    // Lightweight 3-point studio lighting (zero shadow-map overhead for 60fps on 4GB RAM)
    const keyLight = new THREE.DirectionalLight(0xdffbf2, 2.2);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x22c55e, 3.2, 18);
    rimLight.position.set(-4, 2.5, 2.5);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xd9b38c, 2.4, 18);
    warmFill.position.set(4, -2.5, 2);
    scene.add(warmFill);

    // Rig Group for cursor parallax (separate from ScrollTrigger choreography so they never fight)
    const rig = new THREE.Group();
    scene.add(rig);

    const heroGroup = new THREE.Group();
    heroGroup.position.set(isMobile ? 0 : 1.75, isMobile ? 0.35 : 0.05, 0);
    rig.add(heroGroup);

    // 1. Centerpiece Sculptural TorusKnot (Emerald-Chrome Metallic)
    const knotGeo = new THREE.TorusKnotGeometry(
      isMobile ? 0.85 : 1.05,
      isMobile ? 0.25 : 0.30,
      isMobile ? 84 : 150,
      isMobile ? 18 : 28
    );
    const knotMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      metalness: 0.84,
      roughness: 0.18,
      emissive: 0x062b22,
      emissiveIntensity: 0.45
    });
    const knot = new THREE.Mesh(knotGeo, knotMat);
    heroGroup.add(knot);

    // 2. Translucent Wireframe Crystal Halo
    const haloGeo = new THREE.IcosahedronGeometry(isMobile ? 1.55 : 1.92, 1);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x7fb3a8,
      wireframe: true,
      transparent: true,
      opacity: 0.16
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    heroGroup.add(halo);

    // 3. Orbiting Metallic Accent Spheres
    const orbitGroup = new THREE.Group();
    heroGroup.add(orbitGroup);
    const orbGeo = new THREE.SphereGeometry(0.14, 24, 24);
    const orbSpecs = [
      { pos: [1.85, 0.55, 0.4], color: 0x22c55e, scale: 1.0 },
      { pos: [-1.75, -0.65, 0.7], color: 0xd9b38c, scale: 0.85 },
      { pos: [0.35, 1.7, -0.6], color: 0x99f6e4, scale: 0.65 }
    ];
    orbSpecs.forEach((spec) => {
      const mat = new THREE.MeshStandardMaterial({
        color: spec.color,
        metalness: 0.9,
        roughness: 0.14,
        emissive: spec.color,
        emissiveIntensity: 0.22
      });
      const sphere = new THREE.Mesh(orbGeo, mat);
      sphere.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      sphere.scale.setScalar(spec.scale);
      orbitGroup.add(sphere);
    });

    // 4. Floating Ambient Depth Particles
    const starCount = isMobile ? 75 : 140;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 14;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 1.5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x86efac,
      size: isMobile ? 0.035 : 0.042,
      transparent: true,
      opacity: 0.48
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Cursor Parallax (normalized -1..1)
    const pointer = { x: 0, y: 0 };
    if (!isMobile) {
      window.addEventListener('pointermove', (e) => {
        pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        pointer.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      }, { passive: true });
    }

    // GSAP ScrollTrigger Scrubbed 3D Choreography across Page Sections
    if (!reducedMotion && window.gsap && window.ScrollTrigger) {
      try {
        window.gsap.registerPlugin(window.ScrollTrigger);
        const tl = window.gsap.timeline({
          scrollTrigger: {
            trigger: document.body,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.1
          }
        });
        tl.to(heroGroup.position, { x: isMobile ? 0 : -1.7, y: -0.25, z: -0.8, ease: 'none' }, 0)
          .to(heroGroup.rotation, { x: Math.PI * 0.55, y: Math.PI * 1.1, ease: 'none' }, 0)
          .to(heroGroup.position, { x: isMobile ? 0 : 1.55, y: 0.2, z: -1.4, ease: 'none' }, 0.45)
          .to(heroGroup.rotation, { x: Math.PI * 1.15, y: Math.PI * 2.1, ease: 'none' }, 0.45)
          .to(camera.position, { z: isMobile ? 8.4 : 7.3, ease: 'none' }, 0.35);

        // Gently dim 3D canvas behind the dense Chat workspace so text stays razor sharp
        const studioEl = document.getElementById('studio');
        if (studioEl) {
          window.ScrollTrigger.create({
            trigger: studioEl,
            start: 'top 65%',
            end: 'bottom 35%',
            onEnter: () => canvas.classList.add('in-studio'),
            onLeave: () => canvas.classList.remove('in-studio'),
            onEnterBack: () => canvas.classList.add('in-studio'),
            onLeaveBack: () => canvas.classList.remove('in-studio')
          });
        }
      } catch {}
    }

    // Resize handler
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w <= 768 ? 1.5 : 2));
      renderer.setSize(w, h, false);
    });

    // Reduced motion: render one crisp static frame and stop
    if (reducedMotion) {
      renderer.render(scene, camera);
      return;
    }

    // Frame-rate-independent Render Loop with automatic background-tab pause
    let rafId = 0;
    let lastTime = performance.now();

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // Idle organic rotation on child meshes (does not conflict with ScrollTrigger on heroGroup)
      knot.rotation.z += dt * 0.22;
      knot.rotation.x += dt * 0.08;
      halo.rotation.y -= dt * 0.14;
      halo.rotation.x += dt * 0.06;
      orbitGroup.rotation.y += dt * 0.35;
      orbitGroup.rotation.z += dt * 0.12;
      stars.rotation.y += dt * 0.025;

      // Damped cursor parallax on rig
      if (THREE.MathUtils && THREE.MathUtils.damp) {
        rig.rotation.y = THREE.MathUtils.damp(rig.rotation.y, pointer.x * 0.38, 4, dt);
        rig.rotation.x = THREE.MathUtils.damp(rig.rotation.x, -pointer.y * 0.22, 4, dt);
      }

      renderer.render(scene, camera);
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init3DScene);
  } else {
    init3DScene();
  }
})();
