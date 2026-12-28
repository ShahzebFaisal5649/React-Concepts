// Reconciliation, drawn as three layers: the previous element tree, the next one, and the real DOM.
// A change in the next tree is found by comparing the layers, and only that patch falls to the DOM.
import { createStage, makeLabel } from "./stage";

const NODES = [
  { tag: "App", x: 0, z: -1.15 },
  { tag: "header", x: -2.6, z: 0, p: 0 }, { tag: "main", x: 0, z: 0, p: 0 }, { tag: "aside", x: 2.6, z: 0, p: 0 },
  { tag: "h1", x: -2.6, z: 1.15, p: 1 }, { tag: "ul", x: -0.65, z: 1.15, p: 2 }, { tag: "button", x: 1.0, z: 1.15, p: 2 }, { tag: "p", x: 2.6, z: 1.15, p: 3 },
];
const LAYERS = [{ y: 4.1, name: "previous render" }, { y: 1.3, name: "next render" }, { y: -1.5, name: "real DOM" }];

export function create(host, emit) {
  let api;
  const stage = createStage(host, {
    fit: (camera) => {
      const half = Math.tan((camera.fov * Math.PI) / 360);
      const dist = Math.max(5 / (half * camera.aspect), 5.1 / half);
      camera.userData.dist = dist;
    },
    frame: (f) => api?.frame(f),
  });
  const { THREE, scene, camera } = stage;
  const world = new THREE.Group();
  scene.add(world);

  const pale = new THREE.Color("#e9e4d6"), amber = new THREE.Color("#e8a13a"), ghost = new THREE.Color("#8d877a");
  const box = new THREE.BoxGeometry(1.5, 0.3, 0.8);
  const layers = LAYERS.map((layer, li) => {
    const group = new THREE.Group();
    group.position.y = layer.y;
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, 0.06, 3.5),
      new THREE.MeshStandardMaterial({ color: li === 2 ? "#57503f" : "#3a362d", transparent: true, opacity: li === 2 ? 1 : 0.55, roughness: 0.9 }),
    );
    plate.position.y = -0.24;
    plate.receiveShadow = true;
    group.add(plate);
    const title = makeLabel(layer.name, { width: 3.4, color: "#e8a13a" });
    title.position.set(-2.2, 0.4, -1.9);
    title.material.depthTest = false;
    title.renderOrder = 2;
    group.add(title);
    const blocks = NODES.map((n) => {
      const mesh = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: li === 0 ? ghost : pale, roughness: 0.55, metalness: 0.05 }));
      mesh.position.set(n.x, 0, n.z);
      mesh.castShadow = true;
      mesh.userData = { index: NODES.indexOf(n), layer: li };
      const label = makeLabel(`<${n.tag}>`, { width: 1.4 });
      label.rotation.x = -Math.PI / 2;
      label.position.y = 0.16;
      mesh.add(label);
      group.add(mesh);
      return mesh;
    });
    const wire = new THREE.LineBasicMaterial({ color: "#a39c8b", transparent: true, opacity: 0.8 });
    for (const n of NODES) {
      if (n.p === undefined) continue;
      const a = NODES[n.p], mid = (a.z + n.z) / 2;
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(
        [[a.x, a.z], [a.x, mid], [n.x, mid], [n.x, n.z]].map(([x, z]) => new THREE.Vector3(x, -0.05, z))), wire));
    }
    world.add(group);
    return { group, blocks };
  });

  const scan = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.4, 3.5), new THREE.MeshBasicMaterial({ color: "#e8a13a", transparent: true, opacity: 0.28, depthWrite: false }));
  scan.position.y = 2.7;
  world.add(scan);
  const patch = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: amber, emissive: amber, emissiveIntensity: 0.35, transparent: true, opacity: 0.9 }));
  world.add(patch);

  let target = 6, clock = stage.still ? 3.4 : 0, chosen = false, version = 0;
  const DURATION = 4.6;
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const clamp = (x) => Math.min(1, Math.max(0, x));

  const onClick = (e) => {
    const hit = stage.cast(e, layers[1].blocks);
    if (!hit) return;
    target = hit.userData.index;
    chosen = true;
    clock = stage.still ? 3.4 : 0;
    stage.invalidate();
  };
  stage.canvas.addEventListener("click", onClick);

  let yaw = 0, phase = "";
  api = {
    frame({ dt, still, pointer }) {
      if (!still) clock += dt;
      if (clock > DURATION) {
        clock = 0;
        version++;
        if (!chosen) target = [6, 4, 7, 5, 1][version % 5];
        chosen = false;
      }
      const changed = clamp(clock / 0.5);
      const sweep = clamp((clock - 0.6) / 1.4);
      const fall = ease(clamp((clock - 2.1) / 1.1));
      const n = NODES[target];
      layers.forEach(({ blocks }, li) => blocks.forEach((b, i) => {
        const hot = i === target && (li === 1 || (li === 2 && fall >= 1));
        const base = li === 0 ? ghost : pale;
        b.material.color.copy(base).lerp(amber, hot ? (li === 1 ? changed : 1) : 0);
        b.position.y = hot && li === 1 ? changed * 0.22 : hot ? 0.14 : 0;
      }));
      scan.visible = !still && sweep > 0 && sweep < 1;
      scan.position.x = -4 + sweep * 8;
      patch.visible = fall > 0 && fall < 1;
      patch.position.set(n.x, LAYERS[1].y + (LAYERS[2].y - LAYERS[1].y) * fall + 0.2, n.z);
      patch.rotation.y = fall * Math.PI * 2;

      const next = clock < 0.6 ? "render" : clock < 2.1 ? "diff" : clock < 3.2 ? "commit" : "done";
      if (next + target !== phase) { phase = next + target; emit({ phase: next, tag: n.tag, total: NODES.length }); }

      yaw += ((still ? 0 : pointer.x * 0.18) - yaw) * 0.05;
      const angle = -0.48 + yaw;
      const dist = camera.userData.dist || 16;
      const height = 0.42 - (still ? 0 : pointer.y * 0.04);
      camera.position.set(Math.sin(angle) * dist * 0.86, dist * height + 1.3, Math.cos(angle) * dist * 0.86);
      camera.lookAt(0, 1.35, 0);
    },
  };
  stage.invalidate();
  return { dispose: () => { stage.canvas.removeEventListener("click", onClick); stage.dispose(); } };
}
