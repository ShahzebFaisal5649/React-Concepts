import * as THREE from "three";
import { NODES } from "./tree";

// Draws the component tree as blocks on a board. Rendering blocks rise and change colour.
export function createScene(host, onPick) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight("#ffffff", "#7a786f", 2));
  const sun = new THREE.DirectionalLight("#ffffff", 1.4);
  sun.position.set(3, 8, 5);
  scene.add(sun);

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const leaves = NODES.filter((n) => !NODES.some((c) => c.parent === n.id));
  const pos = {};
  const place = (n) => {
    if (pos[n.id]) return pos[n.id];
    const kids = NODES.filter((c) => c.parent === n.id);
    const x = kids.length ? kids.reduce((s, k) => s + place(k).x, 0) / kids.length : (leaves.findIndex((l) => l.id === n.id) - (leaves.length - 1) / 2) * 2;
    return (pos[n.id] = { x, z: (n.depth - 1) * 2.3 });
  };
  NODES.forEach(place);

  const label = (text) => {
    const canvas = document.createElement("canvas");
    canvas.width = 256; canvas.height = 64;
    const g = canvas.getContext("2d");
    g.font = "600 30px 'IBM Plex Mono', monospace";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1c1b18";
    g.fillText(text, 128, 32);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.475), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };

  const lineMat = new THREE.MeshStandardMaterial({ color: "#8d897c" });
  const bar = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), lineMat);
    m.position.set(x, 0, z);
    scene.add(m);
  };
  for (const n of NODES) {
    if (!n.parent) continue;
    const a = pos[n.parent], b = pos[n.id], mid = (a.z + b.z) / 2;
    bar(0.04, mid - a.z, a.x, (a.z + mid) / 2);
    bar(Math.abs(b.x - a.x) + 0.04, 0.04, (a.x + b.x) / 2, mid);
    bar(0.04, b.z - mid, b.x, (mid + b.z) / 2);
  }

  const blocks = NODES.map((n) => {
    const group = new THREE.Group();
    group.position.set(pos[n.id].x, 0, pos[n.id].z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.9), new THREE.MeshStandardMaterial({ color: "#d9d5c8", roughness: 0.7 }));
    body.position.y = 0.2;
    body.userData.id = n.id;
    const memoRim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.76, 0.52, 1.06)), new THREE.LineBasicMaterial({ color: "#1c1b18" }));
    memoRim.position.y = 0.2;
    const text = label(n.id);
    text.position.y = 0.42;
    group.add(body, memoRim, text);
    scene.add(group);
    return { id: n.id, group, body, memoRim, lift: 0, goal: 0 };
  });

  let frame = 0;
  const draw = () => renderer.render(scene, camera);
  const animate = () => {
    cancelAnimationFrame(frame);
    let moving = false;
    for (const b of blocks) {
      b.lift = still ? b.goal : b.lift + (b.goal - b.lift) * 0.18;
      if (Math.abs(b.goal - b.lift) > 0.005) moving = true;
      b.group.position.y = b.lift;
    }
    draw();
    if (moving) frame = requestAnimationFrame(animate);
  };

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const half = Math.tan(THREE.MathUtils.degToRad(15));
    const dist = Math.max(6.1 / (half * camera.aspect), 3.6 / half);
    camera.position.set(0, dist * 0.86, dist * 0.52 + 1.1);
    camera.lookAt(0, 0, 1.15);
    draw();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const ray = new THREE.Raycaster();
  const onClick = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(blocks.map((b) => b.body))[0];
    if (hit) onPick(hit.object.userData.id);
  };
  renderer.domElement.addEventListener("click", onClick);

  return {
    update(active, memo) {
      for (const b of blocks) {
        const on = active.has(b.id);
        b.goal = on ? 0.55 : 0;
        b.body.material.color.set(on ? "#e8a13a" : "#d9d5c8");
        b.memoRim.visible = memo.has(b.id);
      }
      animate();
    },
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
