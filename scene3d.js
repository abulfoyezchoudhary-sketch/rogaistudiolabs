/* ==========================================================================
   Rogaistudio AI — Interactive 3D WebGL Engine (v6.0 · Designed by Russ Edition)
   Implements every pillar of Build 3D Websites (2026 Edition):
   - Fixed <canvas id="webgl"> behind real HTML sections (zero scroll-trap)
   - Sky-Studio PMREMGenerator environment + ACESFilmicToneMapping + 1 Key Light
   - Signature Glossy Tangerine TorusKnot + 4 Chapter-01 Material Sculptures
     (Glass Prism Cube, Chrome Mirror Sphere, Tangerine Wireframe Icosahedron, Pastel Torus)
   - Frame-rate-independent Cursor Parallax via THREE.MathUtils.damp(val, target, 4, dt)
   - Hover Raycaster subtle glow + GSAP ScrollTrigger scrubbed 3D choreography
   - Mobile & 4GB RAM safety nets (pixelRatio cap, visibility pause, reduced-motion, WebGL fallback)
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

  function buildSkyStudioEnvTexture(THREE, renderer) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x1d70d8);

      const panelGeo = new THREE.PlaneGeometry(14, 10);
      // Bright sun softbox (top-right)
      const sunBox = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xfff7ed, side: THREE.DoubleSide }));
      sunBox.position.set(7, 6, 5);
      sunBox.lookAt(0, 0, 0);
      envScene.add(sunBox);

      // Cloud white overhead fill
      const cloudBox = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide }));
      cloudBox.position.set(-6, 7, 3);
      cloudBox.lookAt(0, 0, 0);
      envScene.add(cloudBox);

      // Warm tangerine rim bounce (left)
      const warmBox = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0xff8a4c, side: THREE.DoubleSide }));
      warmBox.position.set(-7, -2, -4);
      warmBox.lookAt(0, 0, 0);
      envScene.add(warmBox);

      // Meadow/azure ground bounce (bottom)
      const groundBox = new THREE.Mesh(panelGeo, new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.DoubleSide }));
      groundBox.position.set(0, -7, 2);
      groundBox.lookAt(0, 0, 0);
      envScene.add(groundBox);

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
      renderer.toneMappingExposure = 1.12;
    }

    const scene = new THREE.Scene();
    const envTex = buildSkyStudioEnvTexture(THREE, renderer);
    if (envTex) scene.environment = envTex;

    // Narrow 35° product-photography camera FOV (Ch. 7 & Cheat Sheet)
    const camera = new THREE.PerspectiveCamera(35, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
    camera.position.set(0, 0.15, isMobile ? 8.0 : 6.6);

    // One Key Directional Light + subtle sky/warm fill (Ch. 7: zero expensive shadow maps for 60fps)
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.35);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff7b39, 2.8, 18);
    rimLight.position.set(-4, -1.5, 3);
    scene.add(rimLight);

    const skyFill = new THREE.HemisphereLight(0xdbeafe, 0x1d4ed8, 0.75);
    scene.add(skyFill);

    // Rig Group for cursor parallax (separate from ScrollTrigger choreography)
    const rig = new THREE.Group();
    scene.add(rig);

    const heroGroup = new THREE.Group();
    heroGroup.position.set(isMobile ? 0 : 1.85, isMobile ? 0.35 : 0.05, 0);
    rig.add(heroGroup);

    // 1. Centerpiece Glossy Tangerine-Orange TorusKnot (Iconic Cover Sculpture!)
    const knotGeo = new THREE.TorusKnotGeometry(
      isMobile ? 0.82 : 1.04,
      isMobile ? 0.27 : 0.33,
      isMobile ? 84 : 156,
      isMobile ? 18 : 28
    );
    const knotMat = typeof THREE.MeshPhysicalMaterial === 'function'
      ? new THREE.MeshPhysicalMaterial({
          color: 0xff6b2b,
          metalness: 0.18,
          roughness: 0.14,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
          emissive: 0x3b1200,
          emissiveIntensity: 0.35
        })
      : new THREE.MeshStandardMaterial({
          color: 0xff6b2b,
          metalness: 0.35,
          roughness: 0.15,
          emissive: 0x3b1200,
          emissiveIntensity: 0.35
        });
    const knot = new THREE.Mesh(knotGeo, knotMat);
    heroGroup.add(knot);

    // 2. Chapter-01 Companion 3D Material Sculptures (Glass Cube, Chrome Sphere, Orange Wireframe Icosahedron, Pastel Torus)
    const companions = new THREE.Group();
    heroGroup.add(companions);

    // A: Crystal Glass Prism Cube
    const cubeGeo = new THREE.BoxGeometry(0.46, 0.46, 0.46);
    const cubeMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      metalness: 0.25,
      roughness: 0.06,
      transparent: true,
      opacity: 0.72
    });
    const glassCube = new THREE.Mesh(cubeGeo, cubeMat);
    glassCube.position.set(-1.75, 1.05, 0.45);
    companions.add(glassCube);

    // B: Mirror Chrome Sphere
    const sphereGeo = new THREE.SphereGeometry(0.28, 28, 28);
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 1.0,
      roughness: 0.04
    });
    const chromeSphere = new THREE.Mesh(sphereGeo, chromeMat);
    chromeSphere.position.set(1.65, 1.15, -0.35);
    companions.add(chromeSphere);

    // C: Tangerine Wireframe Icosahedron
    const icoGeo = new THREE.IcosahedronGeometry(0.36, 0);
    const icoMat = new THREE.MeshBasicMaterial({
      color: 0xff5a1f,
      wireframe: true
    });
    const wireIco = new THREE.Mesh(icoGeo, icoMat);
    wireIco.position.set(-1.55, -1.15, 0.55);
    companions.add(wireIco);

    // D: Pastel Iridescent Torus
    const torusGeo = new THREE.TorusGeometry(0.27, 0.11, 16, 36);
    const pastelMat = new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      metalness: 0.35,
      roughness: 0.22,
      emissive: 0x3b2a54,
      emissiveIntensity: 0.18
    });
    const pastelTorus = new THREE.Mesh(torusGeo, pastelMat);
    pastelTorus.position.set(1.55, -1.05, 0.4);
    companions.add(pastelTorus);

    // 3. Subtle Floating Sky-Light Particles
    const starCount = isMobile ? 60 : 120;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 14;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: isMobile ? 0.035 : 0.045,
      transparent: true,
      opacity: 0.55
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Cursor Parallax & Hover Raycaster (Ch. 5, Pages 17–18)
    const pointer = { x: 0, y: 0 };
    const mouseVec = new THREE.Vector2(10, 10);
    const raycaster = new THREE.Raycaster();
    const hoverables = [knot, glassCube, chromeSphere, pastelTorus];
    let hoveredObj = null;

    if (!isMobile) {
      window.addEventListener('pointermove', (e) => {
        pointer.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        pointer.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
        mouseVec.x = pointer.x;
        mouseVec.y = pointer.y;
      }, { passive: true });
    }

    // GSAP ScrollTrigger Scrubbed 3D Choreography across Page Sections (Ch. 5, Pages 19–20)
    if (!reducedMotion && window.gsap && window.ScrollTrigger) {
      try {
        window.gsap.registerPlugin(window.ScrollTrigger);
        const tl = window.gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: document.body,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.05
          }
        });
        tl.to(heroGroup.position, { x: isMobile ? 0 : -1.85, y: -0.15, z: -0.7 }, 0)
          .to(heroGroup.rotation, { x: Math.PI * 0.45, y: Math.PI * 1.05 }, 0)
          .to(heroGroup.position, { x: isMobile ? 0 : 1.75, y: 0.25, z: -1.35 }, 0.45)
          .to(heroGroup.rotation, { x: Math.PI * 1.1, y: Math.PI * 2.15 }, 0.45)
          .to(camera.position, { z: isMobile ? 8.7 : 7.4 }, 0.35);

        // Gently recede 3D canvas behind the dense Chat Studio so text & tools stay crystal clear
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
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function animate(now) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;

      // Smooth organic motion on individual meshes (never fighting ScrollTrigger on heroGroup)
      knot.rotation.z += dt * 0.22;
      knot.position.y = Math.sin(elapsed * 1.1) * 0.08;
      glassCube.rotation.x += dt * 0.45;
      glassCube.rotation.y += dt * 0.35;
      wireIco.rotation.y -= dt * 0.55;
      wireIco.rotation.x += dt * 0.25;
      pastelTorus.rotation.x += dt * 0.5;
      pastelTorus.rotation.z += dt * 0.3;
      companions.rotation.y += dt * 0.18;
      stars.rotation.y += dt * 0.02;

      // Damped cursor parallax on rig + subtle camera x nudge for true parallax depth
      if (THREE.MathUtils && THREE.MathUtils.damp) {
        rig.rotation.y = THREE.MathUtils.damp(rig.rotation.y, pointer.x * 0.42, 4, dt);
        rig.rotation.x = THREE.MathUtils.damp(rig.rotation.x, -pointer.y * 0.25, 4, dt);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.25, 3, dt);
      }

      // Lightweight hover raycaster glow on desktop
      if (!isMobile) {
        raycaster.setFromCamera(mouseVec, camera);
        const hit = raycaster.intersectObjects(hoverables, false)[0];
        const obj = hit ? hit.object : null;
        if (obj !== hoveredObj) {
          if (hoveredObj && hoveredObj.material && hoveredObj.material.emissive) {
            hoveredObj.material.emissiveIntensity = hoveredObj === knot ? 0.35 : 0.15;
          }
          if (obj && obj.material && obj.material.emissive) {
            obj.material.emissiveIntensity = 0.75;
          }
          hoveredObj = obj;
        }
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
