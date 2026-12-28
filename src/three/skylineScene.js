// Progress as a small city: one tower per topic group, one floor per topic, lit when learned.
import { createStage, makeLabel } from "./stage";

export function create(host, emit) {
  let api;
  const stage = createStage(host, {
    fov: 28,
    fit: (camera) => {
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.userData.dist = Math.max(8 / (half * camera.aspect), 5.6 / half);
    },
    frame: (f) => api?.frame(f),
  });
  const { THREE, scene, camera } = stage;
  const city = new THREE.Group();
  scene.add(city);
  const ground = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.3, 7.6), new THREE.MeshStandardMaterial({ color: "#3a362d", roughness: 0.95 }));
  ground.position.y = -0.17;
  ground.receiveShadow = true;
  city.add(ground);

  const floor = new THREE.BoxGeometry(1.2, 0.27, 1.2);
  const done = new THREE.Color("#e8a13a"), todo = new THREE.Color("#e9e4d6");
  let floors = [], towers = 0, age = 0, hover = null;

  const build = (groups) => {
    floors.forEach((f) => { city.remove(f); f.material.dispose(); });
    floors = [];
    towers = groups.length;
    groups.forEach((g, gi) => {
      const x = ((gi % 6) - 2.5) * 2.15, z = (Math.floor(gi / 6) - 1) * 2.3;
      g.items.forEach((item, i) => {
        const mesh = new THREE.Mesh(floor, new THREE.MeshStandardMaterial({ color: item.done ? done : todo, roughness: 0.5 }));
        mesh.position.set(x, 0.14 + i * 0.31, z);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.userData = { group: gi, floor: i, name: g.name, done: g.items.filter((t) => t.done).length, total: g.items.length, next: (g.items.find((t) => !t.done) || g.items[0]).id };
        city.add(mesh);
        floors.push(mesh);
      });
    });
  };
  const numbers = [];
  for (let i = 0; i < 18; i++) {
    const n = makeLabel(String(i + 1), { width: 2.2, color: "#f2eee2", font: 100 });
    n.rotation.x = -Math.PI / 2;
    n.position.set(((i % 6) - 2.5) * 2.15, 0.01, (Math.floor(i / 6) - 1) * 2.3 + 0.9);
    n.visible = false;
    city.add(n);
    numbers.push(n);
  }

  let yaw = 0;
  api = {
    frame({ t, dt, still, pointer }) {
      age += dt;
      for (const f of floors) {
        const k = still ? 1 : Math.min(1, Math.max(0, age * 2.2 - f.userData.group * 0.07 - f.userData.floor * 0.09));
        const s = 1 - (1 - k) ** 3;
        const base = 0.14 + f.userData.floor * 0.31;
        f.position.y = base + (1 - s) * 2.5 + (hover === f.userData.group ? 0.12 : 0);
        f.scale.setScalar(Math.max(0.001, s));
      }
      numbers.forEach((n, i) => { n.visible = i < towers; });
      yaw += ((still ? -0.35 : -0.35 + Math.sin(t * 0.18) * 0.14 + pointer.x * 0.25) - yaw) * (still ? 1 : 0.06);
      const dist = camera.userData.dist || 22;
      camera.position.set(Math.sin(yaw) * dist * 0.72, dist * 0.66, Math.cos(yaw) * dist * 0.72);
      camera.lookAt(0, 0.5, 0.3);
    },
  };
  const move = (e) => {
    const hit = stage.cast(e, floors);
    const next = hit ? hit.userData.group : null;
    stage.canvas.style.cursor = hit ? "pointer" : "default";
    if (next !== hover) { hover = next; emit({ type: "hover", info: hit?.userData }); stage.invalidate(); }
  };
  const click = (e) => { const hit = stage.cast(e, floors); if (hit) emit({ type: "open", info: hit.userData }); };
  stage.canvas.addEventListener("pointermove", move);
  stage.canvas.addEventListener("click", click);

  return {
    update(groups) { if (groups) { build(groups); stage.invalidate(); } },
    dispose() {
      stage.canvas.removeEventListener("pointermove", move);
      stage.canvas.removeEventListener("click", click);
      stage.dispose();
      floor.dispose();
    },
  };
}
