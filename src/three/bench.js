// A writing desk with the component tree built on it: machined blocks joined by cables. A render
// travels down the cables, blocks lift in the order React reaches them, and memo is a glass cover.
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createStage, makeLabel } from "./stage";
import { NODES } from "../lab/tree";

const APRICOT = "#f28c45", BONE = "#e9e4d8";

export function createBench(host, { onPick, onFrame, counts = true } = {}) {
  let update, pick;
  let yaw = 0, goalYaw = 0;
  const stage = createStage(host, {
    fov: 28,
    exposure: 1.05,
    fit: (camera) => {
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.userData.dist = Math.max(7.05 / (half * camera.aspect), 4.4 / half);
    },
    frame: (f) => update?.(f),
  });
  const { THREE, scene, camera } = stage;
  scene.environmentIntensity = 0.55;
  const lamp = stage.key([-7, 10, 4], 2.2, "#ffdcb4");
  lamp.shadow.radius = 6;
  stage.key([8, 6, -3], 0.5, "#a9d4e0").castShadow = false;

  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.5, 15),
    new THREE.MeshStandardMaterial({
      color: "#a89684", map: stage.texture("wood_diff.jpg", { repeat: [4, 1.5], colour: true }),
      normalMap: stage.texture("wood_nor.jpg", { repeat: [4, 1.5] }), roughnessMap: stage.texture("wood_rough.jpg", { repeat: [4, 1.5] }),
    }),
  );
  desk.position.set(0, -0.25, 1.6);
  desk.receiveShadow = true;
  scene.add(desk);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), new THREE.MeshStandardMaterial({
    color: "#123f49", roughness: 0.95, normalMap: stage.texture("cloth_nor.jpg", { repeat: [20, 8] }),
  }));
  wall.position.set(0, 8, -5.9);
  wall.receiveShadow = true;
  scene.add(wall);

  // Things that live on a desk, kept to the back edge so they never cover the tree.
  stage.prop("desk_lamp_arm_01", { at: [-4.9, 0, -3.7], height: 2.7, turn: 0.7 });
  stage.prop("potted_plant_04", { at: [4.9, 0, -3.7], height: 2 });
  stage.prop("book_encyclopedia_set_01", { at: [1.9, 0, -4.4], height: 1.3 });
  stage.prop("magnifying_glass_01", { at: [5.5, 0, 2.2], height: 0.2, turn: -0.9 });

  const leaves = NODES.filter((n) => !NODES.some((c) => c.parent === n.id));
  const pos = {};
  const place = (n) => {
    if (pos[n.id]) return pos[n.id];
    const kids = NODES.filter((c) => c.parent === n.id);
    const x = kids.length ? kids.reduce((s, k) => s + place(k).x, 0) / kids.length : (leaves.findIndex((l) => l.id === n.id) - (leaves.length - 1) / 2) * 1.95;
    return (pos[n.id] = { x, z: (n.depth - 1) * 2.25 });
  };
  NODES.forEach(place);

  const rubber = new THREE.MeshStandardMaterial({ color: "#14191b", roughness: 0.55 });
  const spark = new THREE.MeshStandardMaterial({ color: APRICOT, emissive: APRICOT, emissiveIntensity: 2.4 });
  const wires = {};
  for (const n of NODES) {
    if (!n.parent) continue;
    const a = pos[n.parent], b = pos[n.id];
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(a.x, 0.09, a.z + 0.45), new THREE.Vector3(a.x, 0.02, a.z + 1.5),
      new THREE.Vector3(b.x, 0.02, b.z - 1.5), new THREE.Vector3(b.x, 0.09, b.z - 0.45));
    const mat = rubber.clone();
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.055, 10), mat);
    cable.castShadow = cable.receiveShadow = true;
    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 12), spark);
    pulse.visible = false;
    scene.add(cable, pulse);
    wires[n.id] = { mat, pulse, curve };
  }

  const shell = new RoundedBoxGeometry(1.72, 0.42, 1.02, 4, 0.1);
  const lens = new THREE.CylinderGeometry(0.075, 0.075, 0.05, 24);
  const glass = new RoundedBoxGeometry(1.9, 0.78, 1.2, 5, 0.26);
  const brass = new THREE.MeshStandardMaterial({ color: "#c79a52", metalness: 1, roughness: 0.3 });
  const blocks = NODES.map((n) => {
    const group = new THREE.Group();
    group.position.set(pos[n.id].x, 0, pos[n.id].z);
    const body = new THREE.Mesh(shell, new THREE.MeshPhysicalMaterial({ color: BONE, roughness: 0.42, metalness: 0.15, clearcoat: 0.4, clearcoatRoughness: 0.35 }));
    body.position.y = 0.23;
    body.castShadow = body.receiveShadow = true;
    body.userData.id = n.id;
    const led = new THREE.Mesh(lens, new THREE.MeshStandardMaterial({ color: "#4a3426", emissive: APRICOT, emissiveIntensity: 0, roughness: 0.15 }));
    led.position.set(0.66, 0.45, 0.3);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 10, 32), brass);
    collar.rotation.x = Math.PI / 2;
    collar.position.copy(led.position);
    const name = makeLabel(n.id, { width: 1.62, ratio: 4, font: 88 });
    name.rotation.x = -Math.PI / 2;
    name.position.set(-0.04, 0.446, -0.06);
    const cover = new THREE.Group();
    const dome = new THREE.Mesh(glass, new THREE.MeshPhysicalMaterial({ color: "#cfeaf2", transparent: true, opacity: 0.3, roughness: 0.03, metalness: 0, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false }));
    dome.position.y = 0.4;
    const rim = new THREE.Mesh(new RoundedBoxGeometry(2, 0.07, 1.3, 3, 0.03), brass);
    rim.position.y = 0.035;
    rim.receiveShadow = true;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), brass);
    knob.position.y = 0.84;
    cover.add(dome, rim, knob);
    cover.visible = false;
    const count = makeLabel("", { width: 1.5, ratio: 5, color: BONE, font: 60, weight: 700 });
    count.rotation.x = -Math.PI / 2;
    count.position.set(0, 0.02, 0.84);
    group.add(body, led, collar, name, cover, count);
    scene.add(group);
    return { ...n, group, body, led, cover, count, lift: 0, heat: 0 };
  });

  let active = new Set(), since = 10, commit = 0, hover = null;
  const off = new THREE.Color(BONE), on = new THREE.Color("#ffbf8a");
  update = (f) => {
    const { dt, still, pointer } = f;
    since += dt;
    onFrame?.(f);
    let top = 0;
    while (top < 4 && !blocks.some((b) => active.has(b.id) && b.depth === top)) top++;
    for (const b of blocks) {
      const delay = (b.depth - top) * 0.36;
      const live = active.has(b.id) && (still || since >= delay);
      const goal = live ? 0.42 : hover === b.id ? 0.12 : 0;
      b.lift = still ? goal : b.lift + (goal - b.lift) * Math.min(1, dt * 10);
      b.heat = still ? +live : b.heat + (+live - b.heat) * Math.min(1, dt * 9);
      b.group.position.y = b.lift;
      b.body.material.color.copy(off).lerp(on, b.heat);
      b.led.material.emissiveIntensity = b.heat * 2.6;
      const wire = wires[b.id];
      if (!wire) continue;
      const k = (since - delay + 0.36) / 0.36;
      const flowing = active.has(b.id) && active.has(b.parent);
      wire.pulse.visible = !still && flowing && k >= 0 && k <= 1;
      if (wire.pulse.visible) wire.curve.getPointAt(k, wire.pulse.position);
      wire.mat.color.set(flowing && (still || k >= 1) ? APRICOT : "#14191b");
    }
    yaw += (goalYaw - yaw) * (still ? 1 : 0.1);
    const sway = still ? 0 : pointer.x * 0.05;
    const lean = still ? 0 : pointer.y * 0.015;
    const dist = camera.userData.dist || 20;
    const flat = Math.cos(0.72 + lean) * dist;
    camera.position.set(Math.sin(yaw + sway) * flat, Math.sin(0.72 + lean) * dist, Math.cos(yaw + sway) * flat - 0.25);
    camera.lookAt(0, 0, -0.35);
  };

  let drag = null;
  const hit = (e) => stage.cast(e, blocks.map((b) => b.body))?.userData.id || null;
  const down = (e) => { drag = { x: e.clientX, yaw: goalYaw, moved: false }; };
  const move = (e) => {
    if (drag) {
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) drag.moved = true;
      if (drag.moved) goalYaw = Math.max(-0.6, Math.min(0.6, drag.yaw - dx / 320));
    }
    hover = hit(e);
    stage.canvas.style.cursor = hover ? "pointer" : "grab";
    stage.invalidate();
  };
  pick = (e) => {
    if (drag && !drag.moved) { const id = hit(e); if (id) onPick?.(id); }
    drag = null;
  };
  const leave = () => { drag = null; hover = null; stage.invalidate(); };
  const events = { pointerdown: down, pointermove: move, pointerup: pick, pointerleave: leave, pointercancel: leave };
  for (const [name, fn] of Object.entries(events)) stage.canvas.addEventListener(name, fn);
  stage.canvas.style.touchAction = "pan-y";

  return {
    ready: stage.ready,
    invalidate: stage.invalidate,
    set(data) {
      if (!data) return;
      active = data.active;
      if (data.commit !== commit) { commit = data.commit; since = 0; for (const b of blocks) if (data.active.has(b.id)) b.lift = b.heat = 0; }
      for (const b of blocks) {
        b.cover.visible = data.memo.has(b.id);
        const n = data.counts[b.id] || 0;
        b.count.setText(counts && n ? `renders ${n}` : "");
      }
      stage.invalidate();
    },
    dispose() {
      for (const [name, fn] of Object.entries(events)) stage.canvas.removeEventListener(name, fn);
      stage.dispose();
    },
  };
}
