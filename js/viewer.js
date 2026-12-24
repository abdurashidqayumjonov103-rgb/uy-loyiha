// 3D oyna: kamera, yurish, buyumni tanlash va surish.
import {
  WebGLRenderer, Scene, Group, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight,
  Raycaster, Vector2, Vector3, Plane, Box3, BoxGeometry, EdgesGeometry, LineSegments, LineBasicMaterial,
  SRGBColorSpace, PCFShadowMap, OrbitControls,
} from '../vendor/three.js';
import { ITEMS } from './catalog.js';
import {
  clampToRoom, roomAt, fitOpening, footprint, wallPoint, SIDES, sideSpan, clamp, overlaps,
} from './geometry.js';
import { clampToYard } from './furnish.js';
import { fitOnWall } from './design.js';
import { buildHouse, buildLand, buildItem, placeItem, disposeTree, floorY, CUT } from './house3d.js';
import { buildModel, buildWindow, buildDoor } from './models.js';

const EYE = 1.6;
const SKY = '#cfe3f1';

/**
 * hooks: onSelect(id|null), onRoom(roomId), onStart() - o'zgarishdan oldin, onChange() - o'zgarishdan keyin
 */
export function createViewer(box, hooks) {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', "Uyning 3D ko'rinishi. Strelkalar bilan yuriladi, R buradi, Delete o'chiradi.");
  box.append(canvas);

  const scene = new Scene();
  scene.background = new Color(SKY);
  scene.fog = new Fog(SKY, 60, 190);
  const hemi = new HemisphereLight('#ffffff', '#b9ad98', 2.1);
  const sun = new DirectionalLight('#fff1d8', 2.6);
  const fill = new DirectionalLight('#dfe9ff', 0.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  fill.position.set(-6, 5, -9);
  scene.add(hemi, sun, sun.target, fill);

  const camera = new PerspectiveCamera(45, 1, 0.08, 400);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = false;
  orbit.screenSpacePanning = false;
  orbit.addEventListener('change', () => draw());

  const clipPlane = new Plane(new Vector3(0, -1, 0), 0);
  const outline = new LineSegments(new EdgesGeometry(new BoxGeometry(1, 1, 1)), new LineBasicMaterial({ color: '#00a2ad', depthTest: false }));
  outline.renderOrder = 10;
  outline.visible = false;
  scene.add(outline);

  // Uy burchagi (0, 0) bo'lgan guruh, yer markazi sahna markazida.
  const home = new Group();
  const landRoot = new Group();
  scene.add(home, landRoot);

  const view = { mode: 'outside', floor: 0, selected: null };
  let plan;
  let input;
  let design;
  let house = null;
  let items = new Map();
  const walk = { x: 0, y: 0, yaw: 0, pitch: 0 };
  const held = new Set();

  // ---------- Chizish ----------

  let frame = 0;
  let last = 0;
  function draw() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function render(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (view.mode === 'walk' && held.size) {
      stepWalk(dt);
      draw();
    }
    if (canvas.clientWidth) renderer.render(scene, camera);
  }
  const shadows = () => {
    renderer.shadowMap.needsUpdate = true;
    draw();
  };

  function resize() {
    const { clientWidth: w, clientHeight: h } = box;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    setLens();
    draw();
  }
  function setLens() {
    // Tik ekranda ko'rish kengroq bo'ladi.
    const wide = view.mode === 'walk' ? 82 : 52;
    const h = (wide * Math.PI) / 180;
    camera.fov = clamp((2 * Math.atan(Math.tan(h / 2) / camera.aspect) * 180) / Math.PI, 38, view.mode === 'walk' ? 82 : 66);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(box);

  // ---------- Sahna ----------

  function rebuildHouse() {
    if (house) {
      home.remove(house.group);
      disposeTree(house.group);
    }
    house = buildHouse(plan, design);
    home.add(house.group);
    home.updateMatrixWorld(true); // tanlov ramkasi va kamera yangi o'rinni darrov ko'rsin
    applyMode();
  }

  function rebuildItems() {
    for (const g of items.values()) {
      home.remove(g);
      disposeTree(g);
    }
    items = new Map();
    for (const item of design.items) {
      const g = buildItem(item);
      items.set(item.id, g);
      home.add(g);
    }
    home.updateMatrixWorld(true);
    applyMode();
  }

  function applyMode() {
    if (!house) return;
    const top = view.mode === 'top';
    house.roof.visible = !top;
    house.floors.forEach((f, k) => {
      f.group.visible = !top || k <= view.floor;
      f.full.visible = !top || k < view.floor;
      f.cut.visible = top && k === view.floor;
      f.ceilings.visible = !top || k < view.floor;
    });
    for (const g of items.values()) {
      const { floor, type } = g.userData.item;
      const def = ITEMS[type];
      const high = def.place === 'ceiling' || (def.place === 'wall' && def.z > CUT - 0.3);
      g.visible = floor < 0 || !top || (floor === view.floor && !high);
    }
    clipPlane.constant = floorY(view.floor) + CUT;
    home.traverse((o) => {
      if (o.isMesh && house.floors.some((f) => o.parent?.parent === f.cut) && o.parent.userData.pick) o.material.clippingPlanes = [clipPlane];
    });
    hemi.intensity = view.mode === 'walk' ? 3 : 2.1;
    hemi.groundColor.set(view.mode === 'walk' ? '#e6dfd2' : '#b9ad98');
    scene.fog.near = view.mode === 'walk' ? 30 : 60;
    mark();
    shadows();
  }

  function mark() {
    const target = view.selected && find(view.selected);
    outline.visible = Boolean(target?.object.visible);
    if (!outline.visible) return;
    const b = new Box3().setFromObject(target.object);
    if (target.opening && view.mode === 'top') b.max.y = Math.min(b.max.y, floorY(view.floor) + CUT);
    b.expandByScalar(0.03);
    b.getCenter(outline.position);
    b.getSize(outline.scale);
  }

  /** Tanlangan buyum yoki romning obyekti. */
  function find(id) {
    const item = design.items.find((i) => i.id === id);
    if (item) return { item, object: items.get(id) };
    const opening = design.openings.find((o) => o.id === id);
    if (!opening) return null;
    const f = house.floors[opening.floor];
    const list = view.mode === 'top' ? f.cut : f.full;
    const object = list.children.find((g) => g.userData.pick?.id === id);
    return object ? { opening, object } : null;
  }

  function load(next) {
    ({ plan, input, design } = next);
    disposeTree(landRoot);
    landRoot.clear();
    landRoot.add(buildLand(plan, input));
    const cx = input.lotW / 2;
    const cz = input.lotD / 2;
    landRoot.position.set(-cx, 0, -cz);
    home.position.set(plan.house.x - cx, 0, plan.house.y - cz);
    const r = Math.hypot(cx, cz) + 3;
    sun.position.set(-r * 0.75, r * 1.25, r * 0.8);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 4 });
    sun.shadow.camera.updateProjectionMatrix();
    view.selected = null;
    view.floor = Math.min(view.floor, plan.floors.length - 1);
    rebuildHouse();
    rebuildItems();
    const room = roomAt(plan.floors[view.floor], walk.x, walk.y);
    if (view.mode === 'walk') enter((room && room.type !== 'stairs' ? room : defaultRoom()).id);
    else aim();
  }

  const defaultRoom = () => plan.floors[view.floor].rooms.find((r) => r.type === 'living')
    ?? plan.floors[view.floor].rooms.find((r) => r.type === 'bedroom') ?? plan.floors[view.floor].rooms[0];

  // ---------- Kamera ----------

  function aim() {
    const { house: h } = plan;
    const cx = home.position.x + h.w / 2;
    const cz = home.position.z + h.d / 2;
    orbit.enabled = true;
    setLens();
    const spread = Math.tan((camera.fov * Math.PI) / 360);
    if (view.mode === 'outside') {
      const size = Math.max(Math.hypot(input.lotW, input.lotD) * 0.5, 9);
      const dist = size / Math.min(spread, spread * camera.aspect) * 0.95;
      orbit.target.set(cx * 0.5, 1.6 * plan.floors.length, cz * 0.5);
      const entry = plan.floors[0].doors.find((d) => d.a === 'outside');
      const side = entry.dir === 'h' || entry.x < h.w / 2 ? -1 : 1;
      camera.position.copy(orbit.target).add(new Vector3(side * 0.62, 0.42, 0.85).normalize().multiplyScalar(dist));
      orbit.maxPolarAngle = 1.5;
      orbit.minDistance = 4;
      orbit.maxDistance = dist * 2;
    } else {
      const y = floorY(view.floor);
      const need = Math.max(h.d / 2 / spread, h.w / 2 / (spread * camera.aspect)) * 1.22 + 1;
      orbit.target.set(cx, y, cz);
      camera.position.set(cx, y + need * 0.86, cz + need * 0.5);
      orbit.maxPolarAngle = 1.15;
      orbit.minDistance = 2.5;
      orbit.maxDistance = need * 2.2;
    }
    orbit.update();
    draw();
  }

  function placeWalker() {
    const indoor = roomNow() || overlaps({ x: walk.x, y: walk.y, w: 0.01, d: 0.01 }, { x: 0, y: 0, w: plan.house.w, d: plan.house.d });
    const y = (indoor ? floorY(view.floor) : 0) + EYE;
    camera.position.set(home.position.x + walk.x, y, home.position.z + walk.y);
    const c = Math.cos(walk.pitch);
    camera.lookAt(
      camera.position.x + Math.sin(walk.yaw) * c,
      camera.position.y + Math.sin(walk.pitch),
      camera.position.z - Math.cos(walk.yaw) * c,
    );
    draw();
  }

  const roomNow = () => roomAt(plan.floors[view.floor], walk.x, walk.y);

  function free(x, y) {
    const pad = 0.24;
    const point = (r, p) => x > r.x + p && x < r.x + r.w - p && y > r.y + p && y < r.y + r.d - p;
    const door = design.openings.some((o) => {
      if (o.kind !== 'door' || o.floor !== view.floor) return false;
      const rooms = plan.floors[o.floor].rooms;
      if ([o.a, o.b].some((id) => rooms.find((r) => r.id === id)?.type === 'stairs')) return false;
      const [w, d] = o.dir === 'h' ? [o.width, o.thick + 2 * pad + 0.1] : [o.thick + 2 * pad + 0.1, o.width];
      const p = 0.17;
      return point({ x: o.x - w / 2 - (o.dir === 'h' ? 0 : p), y: o.y - d / 2 - (o.dir === 'h' ? p : 0), w: w + (o.dir === 'h' ? 0 : 2 * p), d: d + (o.dir === 'h' ? 2 * p : 0) }, p);
    });
    if (door) return true;
    const inRoom = plan.floors[view.floor].rooms.some((r) => r.type !== 'stairs' && point(r, pad));
    const { house: h } = plan;
    const inYard = view.floor === 0
      && point({ x: -h.x, y: -h.y, w: input.lotW, d: input.lotD }, 0.4)
      && !(x > -pad && x < h.w + pad && y > -pad && y < h.d + pad);
    if (!inRoom && !inYard) return false;
    return !design.items.some((i) => {
      if (ITEMS[i.type].place !== 'floor' || i.floor !== view.floor) return false;
      const f = footprint(i);
      return x > f.x - 0.1 && x < f.x + f.w + 0.1 && y > f.y - 0.1 && y < f.y + f.d + 0.1;
    });
  }

  function stepWalk(dt) {
    const on = (k) => (held.has(k) ? 1 : 0);
    walk.yaw += (on('right') - on('left')) * dt * 1.7;
    const go = (on('forward') - on('back')) * dt * 2.3;
    if (go) {
      const dx = Math.sin(walk.yaw) * go;
      const dy = -Math.cos(walk.yaw) * go;
      const before = roomNow();
      // Buyum ustida qolib ketgan bo'lsa ham chiqib ketsa bo'ladi.
      const stuck = !free(walk.x, walk.y);
      if (stuck ? before && roomAt(plan.floors[view.floor], walk.x + dx, walk.y + dy) === before : free(walk.x + dx, walk.y + dy)) {
        walk.x += dx;
        walk.y += dy;
      } else if (free(walk.x + dx, walk.y)) walk.x += dx;
      else if (free(walk.x, walk.y + dy)) walk.y += dy;
      const now = roomNow();
      if (now && now !== before) hooks.onRoom(now.id);
    }
    placeWalker();
  }

  /** Xonaga eshigidan kiradi va ichkariga qaraydi. */
  function enter(roomId) {
    const floor = plan.floors.findIndex((f) => f.rooms.some((r) => r.id === roomId));
    const room = plan.floors[floor].rooms.find((r) => r.id === roomId);
    view.mode = 'walk';
    view.floor = floor;
    orbit.enabled = false;
    camera.near = 0.08;
    const cx = room.x + room.w / 2;
    const cy = room.y + room.d / 2;
    const long = Math.hypot(room.w, room.d);
    let best = { score: -Infinity, x: cx, y: cy };
    // Xona eng yaxshi ko'rinadigan bo'sh nuqta: chetroqda, lekin mebel ichida emas.
    for (let i = 0; i <= 12; i++) {
      for (let j = 0; j <= 12; j++) {
        const x = room.x + 0.35 + ((room.w - 0.7) * i) / 12;
        const y = room.y + 0.35 + ((room.d - 0.7) * j) / 12;
        if (!free(x, y)) continue;
        const near = Math.min(...design.items.filter((v) => v.floor === floor && ITEMS[v.type].place === 'floor' && ITEMS[v.type].h > 0.9).map((v) => {
          const f = footprint(v);
          return Math.hypot(Math.max(f.x - x, 0, x - f.x - f.w), Math.max(f.y - y, 0, y - f.y - f.d));
        }), 1);
        const score = Math.hypot(x - cx, y - cy) + near * 1.6;
        if (score > best.score) best = { score, x, y };
      }
    }
    walk.x = best.x;
    walk.y = best.y;
    walk.yaw = Math.atan2(cx - best.x, -(cy - best.y));
    walk.pitch = long > 4 ? -0.12 : -0.28;
    setLens();
    applyMode();
    placeWalker();
    hooks.onRoom(roomId);
  }

  function setMode(mode, floor = view.floor) {
    // Boshqa ko'rinishda ko'rinmaydigan buyum tanlangan holda qolmaydi.
    const chosen = view.selected && (design.items.find((i) => i.id === view.selected) ?? design.openings.find((o) => o.id === view.selected));
    if (chosen && (mode === 'outside' ? chosen.floor >= 0 : chosen.floor !== floor)) select(null);
    view.floor = floor;
    held.clear();
    if (mode === 'walk') {
      const room = roomNow();
      enter((view.mode === 'walk' && room && room.type !== 'stairs' ? room : defaultRoom()).id);
      return;
    }
    view.mode = mode;
    applyMode();
    aim();
  }

  // ---------- Sichqoncha va barmoq ----------

  const ray = new Raycaster();
  const pointer = new Vector2();
  function cast(e) {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
  }
  const shown = (o) => {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  };
  function pick() {
    for (const hit of ray.intersectObjects([home, landRoot], true)) {
      if (!shown(hit.object)) continue;
      let p = hit.object;
      while (p && !p.userData.pick) p = p.parent;
      if (view.mode === 'top' && p?.userData.pick.kind === 'opening' && hit.point.y > floorY(view.floor) + CUT) continue;
      return { point: hit.point, data: p?.userData.pick ?? null };
    }
    return null;
  }
  /** Nur berilgan balandlikdagi tekislikni qayerda kesadi (uy koordinatasida). */
  function groundPoint(y) {
    const p = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -y), new Vector3());
    return p && { x: p.x - home.position.x, y: p.z - home.position.z };
  }
  /** Nur yo'nalishidagi devor: xona, tomoni va o'rni. */
  function wallHit(floor) {
    for (const hit of ray.intersectObject(house.floors[floor].group, true)) {
      const d = hit.object.userData.pick;
      if (d?.kind !== 'wall' || !shown(hit.object)) continue;
      const local = { x: hit.point.x - home.position.x, y: hit.point.z - home.position.z };
      return { room: plan.floors[floor].rooms.find((r) => r.id === d.room), side: d.side, t: SIDES[d.side].dir === 'h' ? local.x : local.y };
    }
    return null;
  }
  /** Tepadan ko'rinishda devorni topish: polga eng yaqin xona tomoni. */
  function nearestWall(floor, p) {
    let best = null;
    for (const room of plan.floors[floor].rooms) {
      for (const side of Object.keys(SIDES)) {
        const [lo, hi] = sideSpan(room, side);
        const raw = SIDES[side].dir === 'h' ? p.x : p.y;
        const t = clamp(raw, lo, hi);
        const q = wallPoint(room, side, t, 0);
        const dist = Math.hypot(q.x - p.x, q.y - p.y);
        if (!best || dist < best.dist) best = { dist, room, side, t };
      }
    }
    return best;
  }

  const touches = new Map();
  let drag = null;

  box.addEventListener('pointerdown', (e) => {
    if (e.target !== canvas) return;
    canvas.focus({ preventScroll: true });
    touches.set(e.pointerId, e);
    if (touches.size > 1) {
      endDrag();
      orbit.enabled = view.mode !== 'walk';
      return;
    }
    cast(e);
    const hit = pick();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, hit, moved: false, target: null };
    const id = hit?.data?.id;
    // Tanlangan buyum birinchi bosishdayoq suriladi, tanlanmagani avval tanlanadi.
    const target = id && id === view.selected && find(id);
    if (target && !target.opening?.base) {
      orbit.enabled = false;
      drag.target = target;
      if (target.item) {
        const p = groundPoint(hit.point.y);
        drag.dx = target.item.x - (p?.x ?? target.item.x);
        drag.dy = target.item.y - (p?.y ?? target.item.y);
        drag.height = hit.point.y;
      }
    }
    canvas.setPointerCapture(e.pointerId);
  }, true);

  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
    if (!drag.moved) return;
    if (drag.target) {
      if (!drag.started) {
        drag.started = true;
        hooks.onStart();
      }
      cast(e);
      moveTarget(drag);
    } else if (view.mode === 'walk') {
      const k = 0.0045;
      walk.yaw -= (e.clientX - drag.lx) * k;
      walk.pitch = clamp(walk.pitch + (e.clientY - drag.ly) * k, -1.2, 1.2);
      placeWalker();
    }
    drag.lx = e.clientX;
    drag.ly = e.clientY;
  }, true);

  function endDrag() {
    if (drag?.started) {
      if (drag.target.opening) rebuildHouse();
      shadows();
      hooks.onChange();
    }
    drag = null;
  }

  function release(e) {
    touches.delete(e.pointerId);
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, hit } = drag;
    const cancelled = e.type === 'pointercancel';
    endDrag();
    orbit.enabled = view.mode !== 'walk';
    if (moved || cancelled) return;
    let data = hit?.data;
    const item = data?.kind === 'item' && design.items.find((i) => i.id === data.id);
    // Tashqaridan faqat hovli jihozlanadi, deraza ortidagi mebel tanlanmaydi.
    if (item && view.mode === 'outside' && item.floor >= 0) data = null;
    select(data?.id ?? null);
    const room = data?.room ?? (item && item.floor >= 0 && data ? roomAt(plan.floors[item.floor], item.x, item.y)?.id : null);
    if (room && !room.startsWith('stairs')) hooks.onRoom(room);
  }
  box.addEventListener('pointerup', release, true);
  box.addEventListener('pointercancel', release, true);

  function moveTarget({ target, dx, dy, height }) {
    if (target.opening) {
      const o = target.opening;
      const p = view.mode === 'top' ? groundPoint(floorY(o.floor) + 0.6) : null;
      const w = view.mode === 'top' ? p && nearestWall(o.floor, p) : wallHit(o.floor);
      const fit = w && fitOpening(plan, design.openings, { type: o.type, floor: o.floor, ...w, ignore: o.id });
      if (!fit || (fit.x === o.x && fit.y === o.y && fit.dir === o.dir)) return;
      Object.assign(o, fit);
      rebuildHouse();
      return;
    }
    const { item, object } = target;
    const { place } = ITEMS[item.type];
    if (place === 'wall') {
      const p = view.mode === 'top' ? groundPoint(floorY(item.floor) + 0.6) : null;
      const w = view.mode === 'top' ? p && nearestWall(item.floor, p) : wallHit(item.floor);
      const fit = w && fitOnWall(plan, design, { type: item.type, floor: item.floor, ...w, ignore: item.id });
      if (!fit) return;
      Object.assign(item, fit);
    } else {
      const p = groundPoint(height);
      if (!p) return;
      const to = { ...item, x: p.x + dx, y: p.y + dy };
      if (item.floor < 0) {
        const pos = clampToYard(to, plan, input);
        if (!pos) return;
        Object.assign(item, pos);
      } else {
        const floor = plan.floors[item.floor];
        const room = roomAt(floor, to.x, to.y) ?? roomAt(floor, item.x, item.y);
        const f = footprint(to);
        if (room.type === 'stairs' || f.w > room.w || f.d > room.d) return;
        Object.assign(item, clampToRoom(to, room, place === 'floor' ? 0.18 : 0));
      }
    }
    placeItem(object, item);
    mark();
    shadows();
  }

  function select(id) {
    view.selected = id && find(id) ? id : null;
    mark();
    draw();
    hooks.onSelect(view.selected);
  }

  // ---------- Klaviatura ----------

  const KEYS = {
    ArrowUp: 'forward', KeyW: 'forward', ArrowDown: 'back', KeyS: 'back',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  };
  canvas.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const move = KEYS[e.code];
    if (move && view.mode === 'walk') {
      e.preventDefault();
      hold(move, true);
    } else hooks.onKey(e);
  });
  canvas.addEventListener('keyup', (e) => KEYS[e.code] && hold(KEYS[e.code], false));
  const letGo = () => held.clear();
  canvas.addEventListener('blur', letGo);
  window.addEventListener('blur', letGo);

  function hold(move, on) {
    if (on) held.add(move);
    else held.delete(move);
    if (on) {
      last = performance.now();
      draw();
    }
  }

  return {
    view,
    load,
    setMode,
    enter,
    select,
    hold,
    resize,
    refresh(what) {
      if (what !== 'items') rebuildHouse();
      if (what !== 'house') rebuildItems();
      if (view.selected && !find(view.selected)) select(null);
    },
    /** Yangi buyum qayerga qo'yilsin: qaralayotgan devor va xona. */
    focus() {
      ray.setFromCamera(new Vector2(0, view.mode === 'walk' ? -0.15 : 0), camera);
      const w = view.mode === 'walk' && roomNow() ? wallHit(view.floor) : null;
      const hint = view.mode === 'walk' && roomNow()
        ? { x: walk.x + Math.sin(walk.yaw) * 2, y: walk.y - Math.cos(walk.yaw) * 2 }
        : null;
      return { wall: w, hint, room: view.mode === 'walk' ? roomNow() ?? null : null };
    },
    /** Tanlangan buyum ko'rinadigan qilib qaraydi (yurish rejimida). */
    lookAt(id) {
      const t = find(id);
      if (!t || view.mode !== 'walk') return;
      const c = new Box3().setFromObject(t.object).getCenter(new Vector3()).sub(camera.position);
      if (Math.hypot(c.x, c.z) < 0.3) return;
      walk.yaw = Math.atan2(c.x, -c.z);
      walk.pitch = clamp(Math.atan2(c.y, Math.hypot(c.x, c.z)), -0.7, 0.4);
      placeWalker();
    },
    picture() {
      const was = outline.visible;
      outline.visible = false;
      renderer.render(scene, camera);
      const url = canvas.toDataURL('image/png');
      outline.visible = was;
      draw();
      return url;
    },
    /** Buyumlarning kichik rasmlari, menyu uchun. */
    thumbnails(types) {
      const out = {};
      const s = new Scene();
      const key = new DirectionalLight('#ffffff', 2.4);
      key.position.set(2, 4, 5);
      s.add(new HemisphereLight('#ffffff', '#b9ad98', 2.4), key);
      const cam = new PerspectiveCamera(28, 4 / 3, 0.05, 60);
      const size = renderer.getSize(new Vector2());
      const ratio = renderer.getPixelRatio();
      s.background = new Color('#f2f5f8');
      renderer.setPixelRatio(1);
      renderer.setSize(200, 150, false);
      for (const type of types) {
        const def = ITEMS[type];
        const g = def.place === 'window' || def.place === 'door'
          ? thumbOpening(type)
          : buildModel(type, def.color);
        s.add(g);
        const b = new Box3().setFromObject(g);
        const c = b.getCenter(new Vector3());
        const r = b.getSize(new Vector3()).length() / 2;
        const front = def.place === 'wall' || def.place === 'window' || def.place === 'door';
        cam.position.copy(c).add(new Vector3(front ? 0.35 : 0.6, front ? 0.12 : 0.55, 1).normalize().multiplyScalar(r * 4.1));
        cam.lookAt(c);
        renderer.render(s, cam);
        out[type] = canvas.toDataURL('image/webp', 0.8);
        s.remove(g);
        disposeTree(g);
      }
      renderer.setPixelRatio(ratio);
      renderer.setSize(size.x, size.y, false);
      if (canvas.clientWidth) renderer.render(scene, camera);
      return out;
    },
  };
}

function thumbOpening(type) {
  const def = ITEMS[type];
  const o = { type, width: def.w, height: def.h, thick: 0.2 };
  return def.place === 'window' ? buildWindow(o, '#6b4428', '') : buildDoor(o, '#8a5a35', 0.5, '');
}
