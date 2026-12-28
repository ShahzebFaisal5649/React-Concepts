// The component tree as blocks on a board. When state changes, the render travels down the wires,
// blocks rise in the order React would reach them, and each keeps a count of its renders.
import { createStage, makeLabel } from "../three/stage";
import { NODES } from "./tree";

export function create(host, emit) {
  let api;
  let yaw = 0, goalYaw = 0;
  const stage = createStage(host, {
    fov: 30,
    fit: (camera) => {
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.userData.dist = Math.max(6.2 / (half * camera.aspect), 3.8 / half);
    },
    frame: (f) => api?.frame(f),
  });
  const { THREE, scene, camera } = stage;

  const leaves = NODES.filter((n) => !NODES.some((c) => c.parent === n.id));
  const pos = {};
  const place = (n) => {
    if (pos[n.id]) return pos[n.id];
    const kids = NODES.filter((c) => c.parent === n.id);
    const x = kids.length ? kids.reduce((s, k) => s + place(k).x, 0) / kids.length : (leaves.findIndex((l) => l.id === n.id) - (leaves.length - 1) / 2) * 2;
    return (pos[n.id] = { x, z: (n.depth - 1) * 2.4 });
  };
  NODES.forEach(place);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.03;
  floor.receiveShadow = true;
  scene.add(floor);

  const wires = {};
  const wireGeo = (w, d, x, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mat);
    m.position.set(x, 0, z);
    scene.add(m);
  };
  for (const n of NODES) {
    if (!n.parent) continue;
    const a = pos[n.parent], b = pos[n.id], mid = (a.z + b.z) / 2;
    const mat = new THREE.MeshStandardMaterial({ color: "#8d897c" });
    wireGeo(0.05, mid - a.z, a.x, (a.z + mid) / 2, mat);
    wireGeo(Math.abs(b.x - a.x) + 0.05, 0.05, (a.x + b.x) / 2, mid, mat);
    wireGeo(0.05, b.z - mid, b.x, (mid + b.z) / 2, mat);
    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 12), new THREE.MeshStandardMaterial({ color: "#e8a13a", emissive: "#e8a13a", emissiveIntensity: 0.8 }));
    pulse.visible = false;
    scene.add(pulse);
    const path = [[a.x, a.z], [a.x, mid], [b.x, mid], [b.x, b.z]].map(([x, z]) => new THREE.Vector3(x, 0.12, z));
    const lengths = path.slice(1).map((p, i) => p.distanceTo(path[i]));
    wires[n.id] = { mat, pulse, path, lengths, total: lengths.reduce((s, l) => s + l, 0) };
  }
  const along = ({ path, lengths, total }, k, target) => {
    let d = k * total, i = 0;
    while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
    target.lerpVectors(path[i], path[i + 1], lengths[i] ? d / lengths[i] : 0);
  };

  const blocks = NODES.map((n) => {
    const group = new THREE.Group();
    group.position.set(pos[n.id].x, 0, pos[n.id].z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 1), new THREE.MeshStandardMaterial({ color: "#d9d5c8", roughness: 0.6 }));
    body.position.y = 0.22;
    body.castShadow = true;
    body.userData.id = n.id;
    const shield = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.6, 1.14), new THREE.MeshPhysicalMaterial({ color: "#5d7f96", transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false }));
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(shield.geometry), new THREE.LineBasicMaterial({ color: "#3f6480" }));
    shield.add(edges);
    shield.position.y = 0.3;
    shield.visible = false;
    const text = makeLabel(n.id, { width: 1.66 });
    text.rotation.x = -Math.PI / 2;
    text.position.y = 0.44;
    const count = makeLabel("", { width: 1.5 });
    count.rotation.x = -Math.PI / 2;
    count.position.set(0, 0.02, 0.82);
    group.add(body, shield, text, count);
    scene.add(group);
    return { ...n, group, body, shield, count, lift: 0 };
  });

  let active = new Set(), since = 10, commit = 0, hover = null;
  const off = new THREE.Color("#d9d5c8"), on = new THREE.Color("#e8a13a");
  api = {
    frame({ dt, still, pointer }) {
      since += dt;
      let top = 0;
      while (top < 4 && !blocks.some((b) => active.has(b.id) && b.depth === top)) top++;
      for (const b of blocks) {
        const delay = (b.depth - top) * 0.34;
        const live = active.has(b.id) && (still || since >= delay);
        const goal = live ? 0.6 : hover === b.id ? 0.16 : 0;
        b.lift = still ? goal : b.lift + (goal - b.lift) * Math.min(1, dt * 12);
        b.group.position.y = b.lift;
        b.body.material.color.lerp(live ? on : off, still ? 1 : Math.min(1, dt * 14));
        const wire = wires[b.id];
        if (!wire) continue;
        const k = (since - delay + 0.34) / 0.34;
        const flowing = active.has(b.id) && active.has(b.parent);
        wire.pulse.visible = !still && flowing && k >= 0 && k <= 1;
        if (wire.pulse.visible) along(wire, k, wire.pulse.position);
        wire.mat.color.set(flowing && (still || k >= 1) ? "#c4841f" : "#8d897c");
      }
      yaw += (goalYaw - yaw) * (still ? 1 : 0.12);
      const sway = still ? 0 : pointer.x * 0.04;
      const dist = camera.userData.dist || 18;
      camera.position.set(Math.sin(yaw + sway) * dist * 0.56, dist * 0.8, Math.cos(yaw + sway) * dist * 0.56 + 1.2);
      camera.lookAt(0, 0, 1);
    },
  };

  let drag = null;
  const down = (e) => { drag = { x: e.clientX, yaw: goalYaw, moved: false }; };
  const move = (e) => {
    if (drag) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) drag.moved = true;
      if (drag.moved) goalYaw = Math.max(-0.9, Math.min(0.9, drag.yaw - dx / 260));
    }
    const hit = stage.cast(e, blocks.map((b) => b.body));
    hover = hit?.userData.id || null;
    stage.canvas.style.cursor = hover ? "pointer" : "grab";
    stage.invalidate();
  };
  const up = (e) => {
    if (drag && !drag.moved) {
      const hit = stage.cast(e, blocks.map((b) => b.body));
      if (hit) emit(hit.userData.id);
    }
    drag = null;
  };
  const leave = () => { drag = null; hover = null; stage.invalidate(); };
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointerleave: leave, pointercancel: leave };
  for (const [name, fn] of Object.entries(events)) stage.canvas.addEventListener(name, fn);
  stage.canvas.style.touchAction = "pan-y";

  return {
    update(data) {
      if (!data) return;
      active = data.active;
      if (data.commit !== commit) { commit = data.commit; since = 0; for (const b of blocks) if (data.active.has(b.id)) b.lift = 0; }
      for (const b of blocks) {
        b.shield.visible = data.memo.has(b.id);
        const n = data.counts[b.id] || 0;
        b.count.setText(n ? `renders: ${n}` : "", "#6b665a");
      }
      stage.invalidate();
    },
    dispose() {
      for (const [name, fn] of Object.entries(events)) stage.canvas.removeEventListener(name, fn);
      stage.dispose();
    },
  };
}
