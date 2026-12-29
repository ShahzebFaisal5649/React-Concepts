import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// Shared setup for the 3D views: studio lighting from an HDR photograph, soft shadows, a loop that
// only runs while the view is on screen, reduced motion, and full clean-up.
// Textures, models and the HDR are CC0 assets from polyhaven.com, served from /public/scene.
export const asset = (path) => `${import.meta.env.BASE_URL}scene/${path}`;

export function createStage(host, { fov = 30, exposure = 1, fit, frame }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a2d35");
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer = { x: 0, y: 0 };
  let visible = true, raf = 0, last = performance.now(), elapsed = 0, dead = false;

  const draw = (now) => {
    raf = 0;
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05);
    last = now;
    elapsed += dt;
    frame?.({ t: elapsed, dt: still ? 1 : dt, still, pointer });
    renderer.render(scene, camera);
    if (!still && visible && !document.hidden && !dead) raf = requestAnimationFrame(draw);
  };
  const invalidate = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(draw); } };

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

  // Everything waits for the studio light, so the first picture shown is the finished one.
  const loader = new THREE.TextureLoader();
  const textures = [];
  const texture = (file, { repeat = 1, colour = false } = {}) => {
    const t = loader.load(asset(`tex/${file}`), invalidate);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...[repeat].flat().length === 2 ? repeat : [repeat, repeat]);
    t.anisotropy = 8;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    textures.push(t);
    return t;
  };
  const ready = new HDRLoader().loadAsync(asset("env.hdr")).then((hdr) => {
    if (dead) return hdr.dispose();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose();
    pmrem.dispose();
    invalidate();
  });

  const gltf = new GLTFLoader();
  // Places a model so it stands on `y` with the given height.
  const prop = (name, { at, height, turn = 0 }) => gltf.loadAsync(asset(`${name}/${name}.gltf`)).then(({ scene: model }) => {
    if (dead) return null;
    const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    model.scale.setScalar(height / size.y);
    model.rotation.y = turn;
    const box = new THREE.Box3().setFromObject(model);
    const centre = box.getCenter(new THREE.Vector3());
    model.position.set(at[0] - centre.x, at[1] - box.min.y, at[2] - centre.z);
    model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    scene.add(model);
    invalidate();
    return model;
  }).catch((e) => { console.warn("Model not loaded:", e.message); return null; });

  const key = (position, intensity, color, span = 12) => {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(...position);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    light.shadow.radius = 5;
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = 0.02;
    Object.assign(light.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 60 });
    scene.add(light);
    return light;
  };
  resize();

  return {
    THREE, scene, camera, renderer, still, invalidate, cast, canvas: renderer.domElement, ready, texture, prop, key,
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      host.removeEventListener("pointermove", onMove);
      scene.traverse((o) => {
        o.geometry?.dispose();
        [o.material].flat().forEach((m) => {
          if (!m) return;
          for (const v of Object.values(m)) v?.isTexture && v.dispose();
          m.dispose();
        });
      });
      textures.forEach((t) => t.dispose());
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

// Text printed on a flat surface, drawn on a canvas so the 3D engine needs no font files.
export function makeLabel(text, { width = 2, ratio = 4, color = "#06242b", font = 60, weight = 700 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = Math.round(512 / ratio);
  const g = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / ratio), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  let shown, last = [text, color];
  mesh.setText = (next, ink = color) => {
    last = [next, ink];
    if (shown === next + ink) return;
    shown = next + ink;
    g.clearRect(0, 0, canvas.width, canvas.height);
    let size = font;
    do g.font = `${weight} ${size}px "JetBrains Mono", ui-monospace, monospace`; while (g.measureText(next).width > 496 && (size -= 4) > 24);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = ink;
    g.fillText(next, 256, canvas.height / 2 + 2);
    texture.needsUpdate = true;
  };
  mesh.setText(text);
  document.fonts?.load(`${weight} 40px "JetBrains Mono"`).then(() => { shown = null; mesh.setText(...last); });
  return mesh;
}
