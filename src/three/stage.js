import * as THREE from "three";

// Shared setup for the 3D views: sizing, lights, soft shadows, a loop that only runs while the
// view is on screen, reduced motion, and full clean-up.
export function createStage(host, { fov = 32, shadows = true, fit, frame }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  if (shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight("#fff6e6", "#4a4338", 1.7));
  const sun = new THREE.DirectionalLight("#ffffff", 2.1);
  sun.position.set(6, 12, 8);
  sun.castShadow = shadows;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
  const rim = new THREE.DirectionalLight("#e8a13a", 1.1);
  rim.position.set(-8, 4, -6);
  scene.add(sun, rim);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer = { x: 0, y: 0 };
  let visible = true, raf = 0, last = performance.now(), elapsed = 0;

  const draw = (now) => {
    raf = 0;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;
    frame?.({ t: elapsed, dt: still ? 1 : dt, still, pointer });
    renderer.render(scene, camera);
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(draw);
  };
  const invalidate = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); } };

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fit?.(camera);
    invalidate();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) invalidate(); });
  io.observe(host);
  const onVisibility = () => { if (!document.hidden) invalidate(); };
  document.addEventListener("visibilitychange", onVisibility);

  const ray = new THREE.Raycaster();
  const cast = (e, objects) => {
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    return ray.intersectObjects(objects, false)[0]?.object;
  };
  const onMove = (e) => {
    const r = host.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
  };
  host.addEventListener("pointermove", onMove);
  resize();

  return {
    THREE, scene, camera, renderer, still, invalidate, cast, canvas: renderer.domElement,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      host.removeEventListener("pointermove", onMove);
      scene.traverse((o) => {
        o.geometry?.dispose();
        [o.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); });
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

// A flat text label drawn on a canvas, so no font files have to be loaded by the 3D engine.
export function makeLabel(text, { width = 2, color = "#1c1b18", font = 60 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 128;
  const g = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  let shown;
  mesh.setText = (next, ink = color) => {
    if (shown === next + ink) return;
    shown = next + ink;
    g.clearRect(0, 0, 512, 128);
    let size = font;
    do g.font = `600 ${size}px "IBM Plex Mono", ui-monospace, monospace`; while (g.measureText(next).width > 500 && (size -= 4) > 24);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ink;
    g.fillText(next, 256, 66);
    texture.needsUpdate = true;
  };
  mesh.setText(text);
  return mesh;
}
