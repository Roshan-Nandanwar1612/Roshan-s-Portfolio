/* Interactive 3D hero — Three.js loaded on demand from CDN.
   - Crystal core, wireframe shell, orbit rings and a starfield.
   - Reacts to pointer movement with smooth parallax.
   - Pauses rendering when off-screen or when the tab is hidden.
   - Falls back to a CSS cube when WebGL is unavailable.
   - Respects prefers-reduced-motion (renders one static frame).
   Never blocks the rest of the page if the CDN or WebGL fails. */

const canvas = document.getElementById("hero-canvas");
const stage = canvas ? canvas.parentElement : null;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useFallback() {
  if (stage) stage.classList.add("no-webgl");
}

function hasWebGL() {
  try {
    const probe = document.createElement("canvas");
    return Boolean(window.WebGLRenderingContext && (probe.getContext("webgl2") || probe.getContext("webgl")));
  } catch {
    return false;
  }
}

if (canvas && stage && hasWebGL()) {
  try {
    const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
    init(THREE);
  } catch {
    useFallback();
  }
} else {
  useFallback();
}

function init(THREE) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0, 6.4);

  const group = new THREE.Group();
  scene.add(group);

  /* --- Crystal core --- */
  const coreGeometry = new THREE.IcosahedronGeometry(1.5, 0);
  const coreMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x0f1e3d,
    metalness: 0.85,
    roughness: 0.18,
    flatShading: true,
    emissive: 0x0b2a4a,
    emissiveIntensity: 0.55,
    clearcoat: 1
  });
  const core = new THREE.Mesh(coreGeometry, coreMaterial);
  group.add(core);

  const coreEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(coreGeometry),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
  );
  core.add(coreEdges);

  /* --- Wireframe shell --- */
  const shell = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.3, 1)),
    new THREE.LineBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.26 })
  );
  group.add(shell);

  /* --- Orbit rings --- */
  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, 0.012, 8, 140),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42 })
  );
  ringA.rotation.x = Math.PI / 2.15;
  group.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.008, 8, 140),
    new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.32 })
  );
  ringB.rotation.x = Math.PI / 1.65;
  ringB.rotation.y = 0.5;
  group.add(ringB);

  /* --- Starfield --- */
  const starCount = window.innerWidth < 700 ? 260 : 520;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const radius = 2.7 + Math.random() * 2.8;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    starPositions[i * 3 + 2] = radius * Math.cos(phi);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
      color: 0x9bd8ff,
      size: 0.04,
      transparent: true,
      opacity: 0.8,
      depthWrite: false
    })
  );
  group.add(stars);

  /* --- Lights --- */
  scene.add(new THREE.HemisphereLight(0x9bd8ff, 0x1e1b4b, 1.3));
  const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.4);
  keyLight.position.set(3, 4, 5);
  scene.add(keyLight);
  const violetLight = new THREE.PointLight(0xc084fc, 26, 14, 2);
  violetLight.position.set(-4, -2, 3);
  scene.add(violetLight);
  const blueLight = new THREE.PointLight(0x38bdf8, 18, 12, 2);
  blueLight.position.set(4, -3, -2);
  scene.add(blueLight);

  /* --- Sizing --- */
  const resize = () => {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    if (reduceMotion) renderer.render(scene, camera);
  };

  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(stage);
  } else {
    window.addEventListener("resize", resize, { passive: true });
  }

  /* --- Pointer parallax --- */
  let targetX = 0;
  let targetY = 0;
  let rotX = 0;
  let rotY = 0;

  if (!reduceMotion) {
    window.addEventListener("pointermove", (event) => {
      targetX = (event.clientX / window.innerWidth) * 2 - 1;
      targetY = (event.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  /* --- Animation loop with visibility control --- */
  const clock = new THREE.Clock();
  let frame = 0;
  let onScreen = true;
  let pageVisible = !document.hidden;

  const renderFrame = () => {
    const t = clock.getElapsedTime();

    rotX += (targetX - rotX) * 0.055;
    rotY += (targetY - rotY) * 0.055;

    group.rotation.y = t * 0.14 + rotX * 0.55;
    group.rotation.x = rotY * 0.4 + Math.sin(t * 0.5) * 0.06;
    group.position.y = Math.sin(t * 1.1) * 0.07;

    core.rotation.y = -t * 0.35;
    core.rotation.z = t * 0.12;
    shell.rotation.y = t * 0.22;
    shell.rotation.x = t * 0.1;
    ringA.rotation.z = t * 0.25;
    ringB.rotation.z = -t * 0.18;
    stars.rotation.y = t * 0.03;

    renderer.render(scene, camera);
  };

  const loop = () => {
    frame = window.requestAnimationFrame(loop);
    if (onScreen && pageVisible) renderFrame();
  };

  const start = () => {
    if (reduceMotion || frame) return;
    clock.start();
    frame = window.requestAnimationFrame(loop);
  };

  const stop = () => {
    if (!frame) return;
    window.cancelAnimationFrame(frame);
    frame = 0;
    clock.stop();
  };

  resize();

  if (reduceMotion) {
    renderFrame();
    return;
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
    }, { threshold: 0.02 }).observe(stage);
  }

  document.addEventListener("visibilitychange", () => {
    pageVisible = !document.hidden;
    if (pageVisible) start();
    else stop();
  });

  start();
}
