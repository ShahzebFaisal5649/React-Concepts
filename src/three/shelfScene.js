// Progress as a bookshelf: one cloth-bound book per topic, one set per part of the course. Books you
// have learned are bound in apricot with gilt bands and stand a little proud of the rest.
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createStage, makeLabel } from "./stage";

const CLOTH = ["#1d5560", "#27464d", "#35666b", "#203c45"];
const PER_ROW = 6;

export function create(host, emit) {
  let update;
  const bounds = { w: 12, h: 7 };
  const stage = createStage(host, {
    fov: 24,
    fit: (camera) => {
      const half = Math.tan((camera.fov * Math.PI) / 360);
      camera.userData.dist = Math.max(bounds.w / 2 / (half * camera.aspect), bounds.h / 2 / half) * 1.04 + 0.8;
    },
    frame: (f) => update?.(f),
  });
  const { THREE, scene, camera } = stage;
  scene.environmentIntensity = 0.6;
  stage.key([-5, 9, 9], 2, "#ffe2c0", 10);

  const wood = new THREE.MeshStandardMaterial({
    color: "#a98466", map: stage.texture("wood_diff.jpg", { repeat: [3, 0.5], colour: true }),
    normalMap: stage.texture("wood_nor.jpg", { repeat: [3, 0.5] }), roughnessMap: stage.texture("wood_rough.jpg", { repeat: [3, 0.5] }),
  });
  const weave = stage.texture("cloth_nor.jpg", { repeat: [2, 5] });
  const gilt = new THREE.MeshStandardMaterial({ color: "#d9b36a", metalness: 1, roughness: 0.32 });
  const paper = new THREE.MeshStandardMaterial({ color: "#e4dccb", roughness: 0.9 });
  const furniture = new THREE.Group(), shelf = new THREE.Group();
  scene.add(furniture, shelf);
  let books = [], age = 0, hover = null, built = "";

  const board = (w, h, d, x, y, z, material = wood) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    furniture.add(m);
    return m;
  };
  const rows = 3, rowH = 2.05;

  const build = (groups) => {
    for (const root of [shelf, furniture]) {
      root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.own) { o.material.map?.dispose(); o.material.dispose(); } } });
      root.clear();
    }
    books = [];
    const chunks = Array.from({ length: rows }, (_, r) => groups.slice(r * PER_ROW, (r + 1) * PER_ROW));
    const sizeOf = (g) => g.items.length * 0.27 + 0.34;
    const width = Math.max(...chunks.map((c) => c.reduce((s, g) => s + sizeOf(g), 0))) + 0.5;
    bounds.w = width + 0.7;
    bounds.h = rows * rowH + 0.7;
    board(width + 0.4, rows * rowH + 0.3, 0.12, 0, (rows * rowH) / 2, -0.75, new THREE.MeshStandardMaterial({ color: "#123b44", roughness: 0.95, normalMap: weave }));
    for (let r = 0; r <= rows; r++) board(width + 0.4, 0.14, 1.5, 0, r * rowH, 0);
    for (const x of [-1, 1]) board(0.18, rows * rowH + 0.14, 1.52, x * (width / 2 + 0.28), (rows * rowH) / 2, 0);

    let gi = 0;
    chunks.forEach((chunk, r) => {
      let x = -chunk.reduce((s, g) => s + sizeOf(g), -0.34) / 2;
      const floor = (rows - 1 - r) * rowH + 0.07;
      for (const g of chunk) {
        g.items.forEach((item, i) => {
          const seed = (gi * 7 + i * 13) % 11;
          const h = 1.28 + (seed % 5) * 0.09, w = 0.22 + (seed % 3) * 0.018;
          const cloth = new THREE.MeshStandardMaterial({ color: item.done ? "#e07a34" : CLOTH[gi % CLOTH.length], roughness: 0.82, normalMap: weave });
          const book = new THREE.Group();
          const cover = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.95, 2, 0.035), cloth);
          cover.userData = { own: true, group: gi, name: g.name, title: item.title, id: item.id, learned: item.done, done: g.items.filter((t) => t.done).length, total: g.items.length };
          const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.01, 0.82), paper);
          pages.position.y = h / 2 + 0.002;
          book.add(cover, pages);
          for (const y of item.done ? [h / 2 - 0.16, h / 2 - 0.23, -h / 2 + 0.16] : [h / 2 - 0.18]) {
            const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.004, 0.025, 0.02), gilt);
            band.position.set(0, y, 0.47);
            book.add(band);
          }
          book.position.set(x + w / 2, floor + h / 2, item.done ? 0.16 : 0);
          x += 0.27;
          cover.castShadow = cover.receiveShadow = true;
          shelf.add(book);
          books.push({ book, cover, base: book.position.z, delay: gi * 0.04 + i * 0.012 });
        });
        const plate = makeLabel(String(gi + 1), { width: 0.5, ratio: 2.4, color: "#f4d9a8", font: 140 });
        plate.material.depthTest = false;
        plate.userData.own = true;
        plate.position.set(x - (g.items.length * 0.27) / 2, floor - 0.075, 0.77);
        furniture.add(plate);
        x += 0.34;
        gi++;
      }
    });
    camera.fov && stage.renderer && camera.updateProjectionMatrix();
  };

  update = ({ dt, still, pointer }) => {
    age += dt;
    for (const b of books) {
      const k = still ? 1 : Math.min(1, Math.max(0, (age - b.delay) * 2.2));
      const out = hover === b.cover ? 0.34 : 0;
      const goal = b.base + out + (1 - (1 - (1 - k) ** 3)) * 1.1;
      b.book.position.z += (goal - b.book.position.z) * (still ? 1 : Math.min(1, dt * 12));
    }
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(bounds.w / 2 / (half * camera.aspect), bounds.h / 2 / half) * 1.04 + 0.8;
    const yaw = still ? 0 : pointer.x * 0.12;
    camera.position.set(Math.sin(yaw) * dist, bounds.h / 2 + 0.5 - (still ? 0 : pointer.y * 0.4), Math.cos(yaw) * dist);
    camera.lookAt(0, (rows * rowH) / 2, 0);
  };

  const at = (e) => stage.cast(e, books.map((b) => b.cover)) || null;
  const move = (e) => {
    const next = at(e);
    stage.canvas.style.cursor = next ? "pointer" : "default";
    if (next !== hover) { hover = next; emit({ type: "hover", info: next?.userData }); stage.invalidate(); }
  };
  const click = (e) => { const hit = at(e); if (hit) emit({ type: "open", info: hit.userData }); };
  stage.canvas.addEventListener("pointermove", move);
  stage.canvas.addEventListener("click", click);

  return {
    ready: stage.ready,
    update(groups) {
      const key = JSON.stringify(groups?.map((g) => g.items.map((i) => +i.done)));
      if (groups && key !== built) { built = key; build(groups); stage.invalidate(); }
    },
    dispose() {
      stage.canvas.removeEventListener("pointermove", move);
      stage.canvas.removeEventListener("click", click);
      stage.dispose();
    },
  };
}
