// 3D oyna: kamera, yurish, buyumni tanlash va surish.
import {
  Color, WebGLRenderer, Scene, Group, PerspectiveCamera, DirectionalLight, AmbientLight, PointLight, SpotLight, PMREMGenerator, AgXToneMapping,
  Raycaster, Vector2, Vector3, Plane, Box3, BoxGeometry, EdgesGeometry, LineSegments, LineBasicMaterial,
  SRGBColorSpace, PCFShadowMap, OrbitControls,
} from '../vendor/three.js';
import { ITEMS, TAPS, FLOORS } from './catalog.js';
import { roomTone, lightness } from './tone.js';
import {
  clampToRoom, roomAt, fitOpening, stairRoute, footprint, wallPoint, SIDES, sideSpan, clamp, overlaps, STOREY,
} from './geometry.js';
import { clampToYard } from './furnish.js';
import { fitOnWall } from './design.js';
import { buildHouse, buildLand, trimGrass, warmRoofs, buildItem, placeItem, disposeTree, floorY, CUT } from './house3d.js';
import { preload } from './models.js';
import { present, STEP } from './works.js';
import { SKY_TURN, loadSky, settled, loading, setGpu, whenModel } from './assets.js';
import { framesInside, setTap, setSky, glassUniform, isOutdoor } from './materials.js';
import { createLight, giUniforms, lit as teach } from './gi.js';
import { downlights, coveLights, COVE, nearest } from './spots.js';
import { createPipeline, createDome, createProbe } from './post.js';
import { PHONE } from './device.js';
import { olchagich } from './olchagich.js';

const EYE = 1.6;
const EXPOSURE = 0.98; // tashqarida
// Spot nuri xonaning o'rtacha yorug'ligidan necha marta kuchli (1 m masofada)
const SPOT_DAY = 12;
const SPOT_DARK = 8;
const POLISH = 24; // to'xtaganda shuncha kadr ustma-ust yig'iladi
const SETTLE = PHONE ? 6 : POLISH; // telefonda kam: to'xtagandan keyin barmoq tegsa darrov javob bersin

/** Harakatdagi sifat videokartaga qarab boshlanadi, keyin o'zi moslashadi. */
function firstLevel(renderer) {
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|basic render/i.test(name)) return 5;
  if (PHONE) return 2;
  return /intel|uhd|iris|vega|radeon\(tm\) graphics|mali|adreno|powervr/i.test(name) ? 2 : 1;
}

/**
 * hooks: onSelect(id|null), onRoom(roomId), onStart() - o'zgarishdan oldin, onChange() - o'zgarishdan keyin
 */
export function createViewer(box, hooks) {
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.toneMapping = AgXToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.debug.checkShaderErrors = window.location.hostname === '127.0.0.1'; // tekshiruv har shaderda videokartani kutib turadi
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, PHONE ? 1.5 : 2));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', "Uyning 3D ko'rinishi. Strelkalar bilan yuriladi, R buradi, Delete o'chiradi.");
  box.append(canvas);

  const scene = new Scene();
  const sun = new DirectionalLight('#ffeed6', 6.2);
  sun.castShadow = true;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  sun.shadow.mapSize.setScalar(PHONE ? 1024 : small ? 1536 : 3072);
  sun.shadow.radius = 2;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const fill = new AmbientLight('#ffffff', 0); // xona ichida ko'p marta qaytgan nur
  const lamp = new PointLight('#ffeed8', 0, 12, 1.6); // derazasiz xonaning chirog'i
  scene.add(sun, sun.target, fill, lamp);
  // Turgan xonadagi spotlar: aniq soya va yuzalardagi yaltirash. Soni o'zgarmaydi, shaderlar qayta tuzilmaydi.
  const beams = Array.from({ length: PHONE ? 1 : firstLevel(renderer) > 1 ? 2 : 4 }, () => {
    const b = new SpotLight('#ffe9cf', 0, 9, 1.02, 0.85, 2);
    b.castShadow = !PHONE;
    b.shadow.mapSize.setScalar(small || PHONE ? 512 : 1024);
    b.shadow.radius = 5;
    b.shadow.bias = -0.0006;
    b.shadow.normalBias = 0.02;
    b.shadow.camera.near = 0.1;
    scene.add(b, b.target);
    return b;
  });
  // Chiroq nuqta emas, kichik doira: to'xtaganda joyi ozgina siljitib chiziladi, soya cheti haqiqiydek yoyiladi
  const rest = new Map();
  function wobble(n) {
    const a = n * 2.39996;
    const r = Math.sqrt(((n * 0.618) % 1) + 0.02);
    beams.forEach((b, i) => {
      if (!n) {
        if (rest.has(b)) b.position.copy(rest.get(b));
        rest.delete(b);
      } else {
        rest.set(b, b.position.clone());
        b.position.x += Math.cos(a + i) * r * 0.075;
        b.position.z += Math.sin(a + i) * r * 0.075;
      }
    });
    if (!n) {
      if (rest.has(sun)) sun.position.copy(rest.get(sun));
      rest.delete(sun);
    } else {
      rest.set(sun, sun.position.clone());
      const far = sun.position.length() * 0.0075;
      sun.position.x += Math.cos(a) * r * far;
      sun.position.y += Math.sin(a) * r * far;
    }
    if (n) renderer.shadowMap.needsUpdate = true;
    else if (polish >= POLISH - 1) renderer.shadowMap.needsUpdate = true; // asl joyiga qaytadi
  }
  /** Ichkaridan qaralganda uy chegarasi: undan tashqarisi (deraza orti) suratdagidek yorug' chiqadi. */
  const walls = () => (view.mode !== 'walk' || !roomNow() ? null : { lo: [home.position.x - 0.05, home.position.z - 0.05], hi: [home.position.x + plan.house.w + 0.05, home.position.z + plan.house.d + 0.05] });
  /** Turgan xona polining yaltirashi: parket va kafelda aks, gilam qoplamada yo'q. */
  function shine(scale) {
    const room = view.mode === 'walk' && !climb && roomNow();
    if (!room || room.type === 'stairs' || (work !== null && work <= STEP.pol)) return null;
    const floor = FLOORS[design.rooms[room.id].floor];
    if (floor.texture === 'paxmoq') return null;
    return { y: floorY(view.floor), scale, gloss: floor.wet ? 1.25 : 1.05, blur: floor.wet ? 0.005 : 0.009 };
  }
  /** Kadrdagi eng katta ko'zgu: aksi alohida, haqiqiy joyidan chiziladi. */
  const glassBox = new Box3();
  function mirrorAhead() {
    if (view.mode !== 'walk') return null;
    let best = null;
    const look = new Vector3();
    camera.getWorldDirection(look);
    for (const g of items.values()) {
      if (!g.visible) continue;
      g.traverse((o) => {
        if (!o.isMesh || !o.material.userData.mirror) return;
        glassBox.setFromObject(o);
        const wide = glassBox.getSize(new Vector3());
        const axis = wide.x < wide.z ? 'x' : 'z';
        if (Math.min(wide.x, wide.z) > 0.09 || wide.y < 0.2) return; // qiya turgani hisobga kirmaydi
        const middle = glassBox.getCenter(new Vector3());
        const to = middle.clone().sub(camera.position);
        const far = to.length();
        if (to.dot(look) < 0.2 * far) return;
        const sign = Math.sign(camera.position[axis] - middle[axis]) || 1;
        const score = (Math.max(wide.x, wide.z) * wide.y) / (far * far);
        if (!best || score > best.score) best = { score, axis, sign, lo: glassBox.min.clone(), hi: glassBox.max.clone() };
      });
    }
    if (!best) return null;
    const normal = new Vector3();
    normal[best.axis] = best.sign;
    return { normal, at: best.sign > 0 ? best.hi[best.axis] : -best.lo[best.axis], lo: best.lo, hi: best.hi, scale: 0.8 };
  }
  let beamsAt = '';
  /** Spotlarni odam qarab turgan joyga ko'chiradi, kuchi xonaning o'rtacha yorug'ligiga moslanadi. */
  function aimBeams(r) {
    const list = r?.spots?.length ? nearest(r.spots, walk.x + Math.sin(walk.yaw) * 1.8, walk.y - Math.cos(walk.yaw) * 1.8, beams.length) : [];
    // Bir xil chiroqlar o'z joyida qoladi, soya bekorga qayta chizilmaydi
    const key = list.map((s) => `${s.x}|${s.y}`).sort().join(';') + (r?.key ?? '');
    const power = r ? giUniforms.giMean.value * (r.day ? SPOT_DAY : SPOT_DARK) * (rays.get(r.key) ? 1 : 0) : 0;
    list.sort((a, b) => a.x - b.x || a.y - b.y);
    beams.forEach((b, i) => {
      const s = list[i];
      b.intensity = s ? power : 0;
      if (s && key !== beamsAt) {
        b.position.set(home.position.x + s.x, r.box[1].y - 0.03, home.position.z + s.y);
        b.target.position.set(b.position.x, r.box[0].y, b.position.z);
        b.target.updateMatrixWorld();
      }
    });
    if (key !== beamsAt && !PHONE) shadows(); // telefonda spot soyasiz: quyosh soyasi har qadamda qayta chizilmasin
    beamsAt = key;
  }

  const pipeline = createPipeline(renderer);
  const probe = createProbe(renderer, scene);
  let sky = null; // osmondan keladigan yorug'lik
  let skyMap = null; // uning kichik nusxasi, nur hisobi uchun
  setGpu(renderer);
  const skyReady = loadSky().then(({ dome, light: hdr, small: tiny }) => {
    skyMap = tiny;
    const pmrem = new PMREMGenerator(renderer);
    sky = pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose();
    setSky(sky);
    scene.add(createDome(dome, SKY_TURN));
    lit = undefined;
  }).catch(() => {});

  const camera = new PerspectiveCamera(45, 1, 0.08, 400);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = false;
  orbit.screenSpacePanning = false;
  orbit.addEventListener('change', () => {
    if (view.mode === 'outside' && behind(camera) !== wasBehind) {
      wasBehind = behind(camera);
      across();
      shadows();
    }
    motion();
  });
  /** Ko'chaning qaysi tomoni ko'rinadi. */
  function across() {
    for (const g of landRoot.children) for (const o of g.children) if (o.userData.only) o.visible = (o.userData.only === 'walk') === (view.mode === 'walk') || (o.userData.only === 'walk' && view.mode === 'outside' && behind(camera));
  }
  /** Kamera uyning orqasida: ko'cha narigi tomonidagi uylar ham kadrga tushadi. */
  const behind = (eye) => eye.position.z < Math.max(orbit.target.z + 4, (input?.lotD ?? 0) / 2 + 8); // ko'chaning o'zida turganda ham narigi tomon ko'rinadi
  let wasBehind = false;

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
  let route = null; // zina yo'li
  let work = null; // qurilish bosqichi, null - uy bitgan
  let workStep = null; // shu ishning ichidagi qadam, null - oddiy ko'rinish
  const here = (type) => present(type, work, workStep);
  let climb = null; // zinada: {s, up, auto}
  const speed = { go: 0, turn: 0 };
  let items = new Map();
  const walk = { x: 0, y: 0, yaw: 0, pitch: 0 };
  const held = new Set();

  // ---------- Chizish ----------

  // Harakatda ham kadr to'xtagandagidek tiniq: aniqlik pasaytirilmaydi, sekin videokartada avval aks va soya soddalashadi.
  // move: harakatda bitta CSS pikselga to'g'ri keladigan nuqta, smooth: qirralar silliqlanadi, mirror: pol aksining aniqligi.
  // Telefonda to'xtagan kadr ham shu darajada chiziladi: qo'l tekkanda ko'rinish o'zgarib qolmaydi.
  const LEVELS = PHONE ? [
    { move: 1.5, smooth: true, shade: true, grass: true, mirror: 0.35 },
    { move: 1.5, smooth: true, shade: true, grass: true },
    { move: 1.5, smooth: true, shade: false, grass: true },
    { move: 1.3, smooth: true, shade: false, grass: false },
    { move: 1.1, smooth: true, shade: false, grass: false },
    { move: 0.9, smooth: false, shade: false, grass: false },
  ] : [
    { move: 3, smooth: true, shade: true, grass: true, mirror: 0.6, glass: true },
    { move: 3, smooth: true, shade: true, grass: true, mirror: 0.45, glass: true },
    { move: 2, smooth: true, shade: true, grass: true, mirror: 0.3 },
    { move: 1.5, smooth: true, shade: false, grass: true },
    { move: 1.25, smooth: true, shade: false, grass: false },
    { move: 0.75, smooth: false, shade: false, grass: false }, // faqat videokartasiz kompyuterda
  ];
  const quality = { level: firstLevel(renderer), slow: 0, fast: 0, need: 90 };
  const REST = 160; // ms: shuncha vaqt qimirlamasa, tiniq kadr chiziladi
  let ready = false; // birinchi yuklash tugaguncha chizilmaydi
  let frame = 0;
  let last = 0;
  let busyUntil = 0; // shu paytgacha harakat davom etyapti
  let wasMoving = false;
  let restTimer;
  let shadowDirty = true;
  let shadowAt = 0;
  const fences = []; // videokarta hali chizayotgan kadrlar
  const gl = renderer.getContext();
  let polish = 0; // to'xtagandan beri nechta kadr ustma-ust yig'ildi
  function draw() {
    polish = 0;
    if (!frame) frame = requestAnimationFrame(render);
  }
  /** Harakat: tez kadrlar chiziladi, to'xtagach bitta tiniq kadr. */
  function motion() {
    busyUntil = performance.now() + REST;
    draw();
  }
  function render(now) {
    frame = 0;
    // Navbatda ko'pi bilan bitta kadr kutadi: ko'proq to'plansa kursor va yurish kechikadi.
    while (fences.length && (now - last > 1000 || gl.clientWaitSync(fences[0], 0, 0) !== gl.TIMEOUT_EXPIRED)) gl.deleteSync(fences.shift());
    if (fences.length > (quality.level > 3 ? 0 : 1)) {
      draw();
      return;
    }
    const gap = now - last;
    last = now;
    followDrag();
    if (view.mode === 'walk' && (held.size || climb?.auto || Math.abs(speed.go) + Math.abs(speed.turn) > 0.02)) {
      motion();
      // Kadr sekin bo'lsa ham yurish tezligi o'zgarmaydi, qadam bo'laklarga bo'linadi.
      const time = Math.min(0.2, gap / 1000);
      const parts = Math.ceil(time / 0.04);
      for (let i = 0; i < parts; i++) stepWalk(time / parts);
      placeWalker();
    }
    if (!ready || !canvas.clientWidth) return;
    const moving = performance.now() < busyUntil;
    rays.pause(moving && (PHONE || quality.level > 1)); // sekin kompyuterda avval yurish ravon bo'lsin
    const calm = lit;
    light(moving);
    const busy = !lit || calm !== lit || (ahead && ahead.key !== lit && moving); // xona nuri hisoblangan kadr sekin, u o'lchovga kirmaydi
    if (shadowDirty && (!moving || (drag?.target && quality.level < 2 && now - shadowAt > 120))) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
      shadowAt = now;
    }
    const q = LEVELS[quality.level];
    if (moving) pipeline.render(scene, camera, { moving, scale: Math.min(1, q.move / renderer.getPixelRatio()), smooth: q.smooth, shade: q.shade, floor: q.mirror ? shine(q.mirror) : null, glass: q.glass ? mirrorAhead() : null, walls: walls() });
    else {
      if (polish && !PHONE) wobble(polish); // har safar soyalarni qayta chizadi, telefonga og'ir
      if (PHONE) pipeline.render(scene, camera, { shade: q.shade, floor: q.mirror ? shine(q.mirror) : null, glass: quality.level < 3 ? mirrorAhead() : null, walls: walls(), turn: polish });
      else pipeline.render(scene, camera, { floor: shine(0.6), glass: mirrorAhead(), walls: walls(), turn: polish });
      if (polish && !PHONE) wobble(0);
      if (++polish < (quality.level > 4 ? 1 : quality.level > 2 && PHONE ? 2 : SETTLE) && !frame) frame = requestAnimationFrame(render);
    }
    frames++;
    fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0));
    gl.flush();
    if (moving) {
      if (wasMoving && !busy) pace(gap);
      clearTimeout(restTimer);
      restTimer = setTimeout(draw, REST + 20);
    } else schedule();
    wasMoving = moving;
  }
  /** Kompyuter ulgurmasa sifat tushadi, bemalol ulgursa bir pog'ona ko'tariladi. */
  function pace(gap) {
    if (gap > (PHONE ? 38 : 48)) {
      quality.fast = 0;
      quality.slow += gap > 90 ? 3 : 1;
    } else {
      quality.slow = Math.max(0, quality.slow - 0.5);
      quality.fast = gap < 25 ? quality.fast + 1 : 0;
    }
    if (quality.slow >= 12 && quality.level < LEVELS.length - (gap > 160 ? 1 : 2)) {
      quality.level++;
      quality.need = Math.min(1500, quality.need * 2); // darrov qaytib ko'tarilib, yana qotmasin
    } else if (quality.fast >= quality.need && quality.level > 0) quality.level--;
    else return;
    quality.slow = 0;
    quality.fast = 0;
    reveal();
  }
  let frames = 0;
  olchagich(box, renderer, () => ({ frames, level: quality.level, phase: loading() ? 'yuklash' : `${view.mode === 'walk' ? 'ichkari' : 'tashqari'}${performance.now() < busyUntil ? ' harakat' : ''}` }));
  const shadows = () => {
    shadowDirty = true;
    draw();
  };

  // ---------- Yorug'lik ----------

  // Har bir xonaning nuri bir marta hisoblanib, eslab qolinadi.
  const rooms = new Map();
  let lit; // hozir qo'yilgan nur: xona id si yoki rejim nomi
  let stale = false; // uy o'zgargan, nurlar eskirgan
  let staleAt = 0;
  const relight = () => {
    stale = true;
    staleAt = performance.now();
    setTimeout(draw, 320);
    draw();
  };
  /** Spotlar shift bo'yalgandan keyin o'rnatiladi. */
  const spotsOn = () => work === null || work > STEP.malyar;
  const keyOf = (room) => (room.type === 'stairs' ? 'stairs' : `${view.floor}|${room.id}`);
  const record = (room) => {
    const r = { key: keyOf(room), at: new Vector3(home.position.x + room.x + room.w / 2, floorY(view.floor) + 1.45, home.position.z + room.y + room.d / 2), lamp: 0, side: -1, step: 0, pass: 0, env: null, tone: roomTone(room, design.rooms[room.id], work, design.house.wallKind) };
    r.lampY = floorY(view.floor) + 2.45;
    if (room.type !== 'stairs') {
      const [x, y, z] = [home.position.x + room.x, floorY(view.floor), home.position.z + room.y];
      r.box = [new Vector3(x, y, z), new Vector3(x + room.w, y + 2.8, z + room.d)];
      if (spotsOn()) r.spots = downlights(room);
      r.day = design.openings.some((o) => o.kind === 'window' && o.floor === view.floor && (o.a === room.id || o.b === room.id));
    }
    if (room.type === 'stairs') {
      // Zinaxona ikki qavatga bitta: maydoncha chetidan qaraladi.
      const { shape } = route;
      const p = shape.at(0, shape.start + shape.run * 0.55);
      r.lamp = 1.2; // derazasi kichik, osmon nuri ko'kish: chiroq yoqilgan
      r.at.set(home.position.x + p.x, floorY(1) + 1.1, home.position.z + p.y);
      r.lampY = floorY(1) + 2.45;
    }
    return r;
  };

  /** Berilgan narsalarni yashirib, ish tugagach qaytaradi. */
  function without(list, job) {
    const off = list.filter((o) => o.visible);
    off.forEach((o) => { o.visible = false; });
    const result = job();
    off.forEach((o) => { o.visible = true; });
    return result;
  }
  const plants = () => landRoot.children.flatMap((g) => g.children).filter((o) => o.isInstancedMesh);

  function light(moving) {
    if (stale && !drag?.started && !moving && performance.now() - staleAt > 300) {
      stale = false;
      drop();
      rooms.forEach((r) => { r.old = true; });
      lit = null;
    }
    const room = view.mode === 'walk' ? roomNow() : null;
    const key = room ? keyOf(room) : view.mode;
    if (key === lit) return;
    if (room && !rooms.has(key) && rooms.has(lit)) {
      // Yurib kirilgan yangi xona: har kadrda bitta tomoni hisoblanadi, yurish to'xtab qolmaydi.
      if (ahead?.key !== key) {
        drop();
        ahead = record(room);
      }
      prepare(ahead);
      use(rooms.get(lit));
      if (!rooms.has(key)) {
        draw();
        return;
      }
    }
    lit = key;
    glassUniform.value = view.mode === 'walk' ? 0.05 : 0.32;
    giUniforms.giOn.value = view.mode === 'top' ? 0 : 1;
    giUniforms.giEye.value.w = 0;
    giUniforms.giSoft.value = room ? 0.12 : 0;
    if (!room) {
      giUniforms.giGain.value = 1;
      fill.intensity = 0;
      lamp.intensity = 0;
      aimBeams(null);
      framesInside(false);
      scene.environment = sky;
      // Tashqaridan qaralganda xona ichi qorong'iroq bo'ladi.
      scene.environmentIntensity = view.mode === 'outside' ? 0.35 : 1;
      pipeline.balance.set(1, 1, 1);
      pipeline.grade(view.mode === 'top' ? 0.35 : 0.8, 1);
      renderer.toneMappingExposure = EXPOSURE * 1.3;
      return;
    }
    const known = rooms.get(key);
    if (known && !known.old && !known.dim) {
      use(known);
      return;
    }
    // Avval bo'sh xona: devor, pol, shift va derazalar. Bu juda tez.
    drop();
    const r = record(room);
    bare(() => {
      expose(r);
      r.env = probe.capture(r.at, known || (PHONE && rays.get(key)) ? 1 : 2, known?.env);
      if (tooDark(r)) {
        expose(r);
        r.env = probe.capture(r.at, 2, r.env);
      }
      balance(r);
    });
    rooms.set(key, r);
    use(r);
  }

  // ---------- Xonaga tushgan nur ----------

  const rays = createLight((key) => {
    const r = rooms.get(key);
    if (r) r.dim = true; // yangi nur keldi, ekspozitsiya qayta o'lchanadi
    if (key === lit) lit = null;
    draw();
  });
  let wallsNew = true;
  let bakeTimer;
  /** Uy yoki mebel o'zgardi: nur qayta hisoblanadi. */
  function rebake(walls) {
    wallsNew ||= walls;
    clearTimeout(bakeTimer);
    bakeTimer = setTimeout(bake, 250);
  }
  const LAMP = ['#ffd9a6', '#ffe2ba'].map((c) => new Color(c));
  function bake() {
    dirtyLight = true;
    // Uy bitgan bo'lsa, tashqaridan qaralayotgandayoq boshlanadi: xonaga kirganda kutilmaydi
    if (!ready || !skyMap || drag || !(view.mode === 'walk' || (view.mode === 'outside' && work === null))) return;
    dirtyLight = false;
    const inverse = home.matrixWorld.clone().invert();
    const list = (roots) => {
      const all = [];
      for (const root of roots) {
        root.traverse((o) => {
          if (!o.isMesh || !o.geometry?.attributes.position || o.parent?.userData.far) return;
          o.userData.home = o.matrixWorld.clone().premultiply(inverse);
          all.push(o);
        });
      }
      return all;
    };
    const wallRoots = [...house.group.children.filter((g) => !house.floors.some((f) => f.group === g)), ...house.floors.flatMap((f) => f.group.children.filter((g) => g !== f.cut))];
    const lamps = new Map();
    const windows = new Map();
    plan.floors.forEach((f, floor) => {
      for (const room of f.rooms) {
        const id = `${floor}|${room.id}`;
        const y = floorY(floor);
        const glassy = [];
        for (const o of design.openings) {
          if (o.kind !== 'window' || o.floor !== floor) continue;
          const near = o.dir === 'h' ? o.x > room.x && o.x < room.x + room.w && (Math.abs(o.y - room.y) < 0.45 || Math.abs(o.y - room.y - room.d) < 0.45)
            : o.y > room.y && o.y < room.y + room.d && (Math.abs(o.x - room.x) < 0.45 || Math.abs(o.x - room.x - room.w) < 0.45);
          if (near) glassy.push({ dir: o.dir, x: o.x, z: o.y, y: y + o.sill, width: o.width, height: o.height });
        }
        windows.set(id, glassy);
        const bright = glassy.reduce((s, w) => s + w.width * w.height, 0) / (room.w * room.d);
        const power = bright > 0.05 ? 0.035 : 0.3;
        const bulbs = [];
        const lamp = (x, z, h, r, share) => bulbs.push({ x, z, y: y + h, r, color: LAMP[0].toArray().map((v) => v * power * share) });
        for (const it of design.items) {
          if (it.floor === floor && ITEMS[it.type].place === 'ceiling' && it.type !== 'ventilyator' && here(it.type) && roomAt(f, it.x, it.y) === room) {
            // Spotlar bor xonada osma chiroq faqat pastga yoritadi: shiftda dog' qolmaydi
            if (spotsOn()) bulbs.push({ x: it.x, z: it.y, y: y + 2.76 - ITEMS[it.type].h, r: 0.08, cone: 0.05, color: LAMP[0].toArray().map((v) => v * power * 0.8) });
            else lamp(it.x, it.y, 2.8 - ITEMS[it.type].h * 0.75, 0.2, 1);
          }
        }
        if (spotsOn()) {
          const spots = downlights(room);
          for (const s of spots) bulbs.push({ x: s.x, z: s.y, y: y + 2.76, r: 0.03, cone: 0.42, color: LAMP[1].toArray().map((v) => v * power * 0.9) });
          for (const s of coveLights(room)) bulbs.push({ x: s.x, z: s.y, y: y + 2.8 - COVE.low + 0.05, r: 0.02, up: true, color: LAMP[0].toArray().map((v) => v * power * 0.16) });
        } else if (!bulbs.length && room.type !== 'living' && room.type !== 'bedroom') lamp(room.x + room.w / 2, room.y + room.d / 2, 2.66, 0.12, 0.8);
        lamps.set(id, bulbs);
      }
    });
    const sunE = sun.color.toArray().map((v) => v * sun.intensity);
    const skyE = [0, 0, 0];
    for (let y = 0; y < skyMap.h / 2; y++) {
      const t = ((y + 0.5) / skyMap.h) * Math.PI;
      const area = Math.sin(t) * (Math.PI / skyMap.h) * ((2 * Math.PI) / skyMap.w);
      for (let x = 0; x < skyMap.w; x++) for (let a = 0; a < 3; a++) skyE[a] += skyMap.data[(y * skyMap.w + x) * 3 + a] * Math.cos(t) * area;
    }
    giUniforms.giAt.value.set(home.position.x, floorY(0), home.position.z);
    rays.update({
      plan,
      walls: wallsNew ? list([...wallRoots, yardWalls()]) : null,
      items: list([...items.values()].filter((g) => here(g.userData.item.type) && g.userData.item.floor >= 0)),
      lamps,
      env: { windows, sky: skyMap, skyE, sunE, sun: inside.toArray() },
    });
    wallsNew = false;
    rays.sort(wanted());
  }
  /** Ichkaridagi materiallar xona nurini o'qiydi, ko'chadagilar osmondan yoritiladi. */
  function indoorLight() {
    home.traverse((o) => { if (o.isMesh && !isOutdoor(o.material)) teach(o.material); });
  }
  function focusLight() {
    placeSun();
    if (dirtyLight) rebake(false);
    else rays.sort(wanted());
  }

  // Quyosh: ko'chadan qaralganda old tomonni, ichkarida esa mehmonxona derazasini yoritadi.
  const OUT = new Vector3(0.62, 0.55, 0.56).normalize(); // qiya nur: devor bo'rtiqlari soya beradi
  let inside = OUT;
  let reach = 20;
  function indoorSun() {
    const weight = { living: 3, kitchen: 1.4, bedroom: 1 };
    let best = { score: -1, dir: OUT };
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI) / 18;
      const [x, z] = [Math.cos(a), Math.sin(a)];
      let score = 0;
      for (const o of design.openings) {
        if (o.kind !== 'window') continue;
        const room = plan.floors[o.floor].rooms.find((r) => r.id === o.b) ?? plan.floors[o.floor].rooms.find((r) => r.id === o.a);
        const out = o.dir === 'h' ? [0, o.y > plan.house.d / 2 ? 1 : -1] : [o.x > plan.house.w / 2 ? 1 : -1, 0];
        // 35-40 gradus yondan tushgan quyosh polda eng chiroyli iz qoldiradi
        const face = out[0] * x + out[1] * z;
        if (face > 0) score += (weight[room?.type] ?? 0.2) * o.width * o.height * Math.sin(Math.min(1, face * 1.15) * Math.PI * 0.62);
      }
      if (score > best.score) best = { score, dir: new Vector3(x, 0.62, z).normalize() };
    }
    return best.dir;
  }
  function placeSun() {
    const to = (view.mode === 'walk' ? inside : OUT).clone().multiplyScalar(reach * 1.9);
    if (to.distanceTo(sun.position) < 1e-3) return;
    sun.position.copy(to);
    // Ko'chadan qaralganda qo'shni uy va daraxtlar ham soya tashlaydi.
    const r = view.mode === 'walk' ? reach : reach * 1.7;
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: -reach * 2, far: reach * 6 });
    sun.shadow.camera.updateProjectionMatrix();
    shadows();
  }
  let dirtyLight = true;
  const yardWalls = () => landRoot;
  /** Avval turgan xona, keyin qo'shnilar. */
  function wanted() {
    const room = roomNow();
    return room ? [...new Set([room.id, ...near])].map((id) => `${view.floor}|${id}`) : [];
  }

  const farAway = () => (PHONE ? landRoot.children.flatMap((g) => g.children).filter((o) => o.userData.far) : []); // qo'shni uylar 128 nuqtali suratda bilinmaydi
  const bare = (job) => without([...items.values(), ...plants(), ...farAway(), outline], job);
  /** Derazasiz xonada chiroq yoqiladi. */
  function tooDark(r) {
    if (r.lamp || rays.get(r.key) || probe.level().level >= 0.008) return false;
    r.lamp = 1.5;
    return true;
  }
  /** Ko'zimiz xonaga moslashgandek: xona yorug', deraza ortidagi hovli esa butunlay oqarib ketmaydi. */
  function balance(r) {
    const { level, rgb } = probe.level();
    // To'q xona to'q ko'rinsin: moslashish devor va pol rangiga qarab to'xtaydi.
    const gain = clamp(((rays.get(r.key) ? 1.02 * lightness(r.tone) ** 0.55 : 0.8 * lightness(r.tone) ** 0.9)) / level, 0.6, 900);
    // Nurning rangi: o'lchangan rang / sirtlar rangi. Shu tus olib tashlanadi, ozgina iliqligi qoladi.
    const tint = rgb.map((v, i) => v / r.tone[i]);
    const mid = lightness(tint);
    // Kun nuri ham, chiroq ham oq devorni oq ko'rsatsin: sarg'ish tus olib tashlanadi, ko'kish tus qo'shilmaydi
    r.white = tint.map((v, i) => clamp((mid / v) ** 0.8, i === 2 ? 0.97 : 0.8, i === 0 ? 1.03 : 1.3));
    r.exposure = Math.min(gain, 2.8);
    r.env2 = gain / r.exposure;
    r.fill = (Math.PI * level * gain * 0.26) / r.exposure;
  }
  /** Xonani suratga olish uchun sozlash. */
  function expose(r) {
    scene.environmentIntensity = 1.25;
    fill.intensity = 0;
    lamp.intensity = r.lamp;
    lamp.position.set(r.at.x, r.lampY, r.at.z);
    const known = rays.get(r.key);
    if (known) {
      lamp.intensity = 0; // chiroq nuri hisobning ichida
      scene.environmentIntensity = 1;
    }
    giUniforms.giGain.value = 1;
    giUniforms.giMean.value = known?.mean ?? 1;
    giUniforms.giKnown.value = known ? 1 : 0;
    giUniforms.giEye.value.w = 0;
    for (const b of beams) b.intensity = 0; // o'lchov spotlarsiz
  }
  function use(r) {
    expose(r);
    framesInside(true);
    scene.environment = r.env.texture;
    scene.environmentIntensity = r.env2;
    fill.intensity = r.fill * (rays.get(r.key) ? 0.35 : 1);
    giUniforms.giGain.value = r.env2;
    giUniforms.giMean.value *= r.env2;
    if (r.box) {
      giUniforms.giEye.value.set(r.at.x, r.at.y, r.at.z, 1);
      giUniforms.giLo.value.copy(r.box[0]);
      giUniforms.giHi.value.copy(r.box[1]);
    }
    renderer.toneMappingExposure = r.exposure * (rays.get(r.key) && r.spots ? (r.day ? 0.74 : 0.6) : 1); // spotlar o'zi yoritadi, aks holda kadr oqarib ketadi
    pipeline.balance.set(...r.white);
    aimBeams(r);
    if (rays.get(r.key)) pipeline.grade(0.85, 0.95);
    else pipeline.grade(0.9, 1);
  }

  // Bo'sh paytda, har safar faqat bitta tomoni suratga olinadi: avval shu xona mebeli bilan
  // (ko'zguda ko'rinishi uchun), keyin qo'shni xonalar - ularga kirganda kutilmaydi.
  let job;
  let ahead = null; // tayyorlanayotgan qo'shni xona
  function drop() {
    if (ahead) probe.free(ahead.env);
    ahead = null;
  }
  function neighbour() {
    if (ahead) return ahead;
    const wanted = (r) => {
      const known = rooms.get(keyOf(r));
      return !known || known.old;
    };
    const list = plan.floors[view.floor].rooms.filter((r) => (r.type !== 'stairs' || route) && wanted(r));
    const room = list.find((r) => near.has(r.id)) ?? (PHONE ? null : list[0]); // telefon faqat yonidagi xonalarni tayyorlaydi
    if (room) ahead = record(room);
    return ahead;
  }
  function schedule(wait = 700) {
    clearTimeout(job);
    const r = view.mode === 'walk' && rooms.get(lit);
    if (!r || drag || quality.level > 3 || (r.side > 5 && !neighbour())) return;
    job = setTimeout(() => {
      if (rooms.get(lit) !== r || performance.now() < busyUntil || drag || stale) return;
      const own = r.side <= 5;
      if (own) {
        drop();
        furnished(r);
      } else if (neighbour()) prepare(ahead);
      use(r);
      if (own && r.side > 5) draw();
      else schedule(60);
    }, wait);
  }
  function furnished(r) {
    r.side = Math.max(0, r.side);
    without([...plants(), ...farAway(), outline], () => {
      expose(r);
      probe.side(r.at, r.side++, r.env);
    });
    if (r.side <= 5) return;
    const env = probe.gather();
    probe.free(r.env);
    r.env = env;
  }
  function prepare(r) {
    bare(() => {
      expose(r);
      probe.side(r.at, r.step++, r.env);
    });
    if (r.step <= 5) return;
    r.step = 0;
    const env = probe.gather();
    probe.free(r.env);
    r.env = env;
    if (++r.pass < 2) return;
    if (tooDark(r)) {
      r.pass = 0;
      return;
    }
    balance(r);
    const old = rooms.get(r.key);
    if (old) probe.free(old.env);
    rooms.set(r.key, r);
    ahead = null;
  }
  /** Mebel o'zgardi: ko'zgudagi aks yangilansin. */
  const refurnish = () => rooms.forEach((r) => { r.side = -1; });

  let shooting = null; // albom rasmlari ekrandan katta olinadi
  function resize() {
    const { clientWidth: w, clientHeight: h } = shooting ? { clientWidth: shooting.w, clientHeight: shooting.h } : box;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    setLens();
    draw();
  }
  function setLens() {
    // Tik ekranda ko'rish kengroq bo'ladi.
    const wide = view.mode === 'walk' ? 68 : 50; // keng burchak o'yinga, tor burchak suratga o'xshaydi
    const h = (wide * Math.PI) / 180;
    camera.fov = clamp((2 * Math.atan(Math.tan(h / 2) / camera.aspect) * 180) / Math.PI, 38, view.mode === 'walk' ? 82 : 66);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(box);

  // ---------- Sahna ----------

  /** Hovlining qaysi qismi ko'rinadi: gazon va yo'lak hovli ishlarida navbat bilan paydo bo'ladi. */
  function around() {
    const yard = work === STEP.hovli && workStep;
    // Bog'bon kelguncha hovli - ochiq tuproq
    const bare = (work !== null && work < STEP.hovli) || ['tekislash', 'qurilish', 'quvur'].includes(yard || '');
    return { porch: work === null || work > 0, roads: work === null || (work >= STEP.hovli && !bare), soil: bare || yard === 'yolak', grass: !(bare || yard === 'yolak') };
  }
  /** Uy atrofidagi beton yo'lak va zinapoya bo'sh yerda ko'rinmaydi. */
  function showPorch() {
    const on = around();
    landRoot.traverse((o) => {
      if (Object.hasOwn(on, o.name)) o.visible = on[o.name];
    });
    mow(on);
  }
  let mowed = '';
  /** Maysa basseyn, garaj va yo'lak ustidan chiqib turmaydi. */
  function mow({ porch, roads } = around()) {
    const on = { porch, roads };
    const lawn = plants().find((o) => o.userData.grass);
    if (!lawn) return;
    const mine = design.items.filter((i) => i.floor < 0 && here(i.type));
    const key = JSON.stringify([lawn.uuid, on, mine.map((i) => [i.type, i.x, i.y, i.rot])]);
    if (key === mowed) return;
    mowed = key;
    trimGrass(lawn, plan, input, mine, on);
  }

  function rebuildHouse(quiet = false) {
    if (house) {
      home.remove(house.group);
      disposeTree(house.group);
    }
    wallsNew = true;
    setTap(TAPS[design.house.tap]);
    showPorch();
    house = buildHouse(plan, design, work !== null && { stage: work, step: workStep, lot: { w: input.lotW, d: input.lotD } });
    home.add(house.group);
    home.updateMatrixWorld(true); // tanlov ramkasi va kamera yangi o'rinni darrov ko'rsin
    // Ish qadamlari ketayotganda nur qayta hisoblanmaydi: ko'rinish to'xtab qolmaydi
    if (!quiet) {
      indoorLight();
      rebake(true);
    }
    applyMode();
  }

  /** Faqat o'zgargan buyumlar qayta yig'iladi. */
  function rebuildItems() {
    const next = new Map();
    for (const item of design.items) {
      const key = `${item.type}|${item.color}`;
      let g = items.get(item.id);
      if (g && g.userData.key === key && !g.userData.partial) {
        items.delete(item.id);
        g.userData.item = item;
        placeItem(g, item);
      } else {
        g = buildItem(item);
        g.userData.key = key;
        home.add(g);
      }
      next.set(item.id, g);
    }
    for (const g of items.values()) {
      home.remove(g);
      disposeTree(g);
    }
    items = next;
    mow();
    home.updateMatrixWorld(true);
    indoorLight();
    rebake(false);
    refurnish();
    applyMode();
  }

  /** Ko'cha narigi tomoni tashqi ko'rinishda uyni to'sib qo'yadi, faqat ichkaridan ko'rinadi. */
  function showStreet() {
    across();
  }
  function applyMode() {
    if (!house) return;
    const top = view.mode === 'top';
    house.roof.visible = !top;
    showStreet();
    house.floors.forEach((f, k) => {
      f.group.visible = !top || k <= view.floor;
      f.full.visible = !top || k < view.floor;
      f.cut.visible = top && k === view.floor;
      f.ceilings.visible = !top || k < view.floor;
    });
    reveal();
    mark();
    shadows();
  }

  let near = new Set(); // shu xona va unga eshigi bor xonalar
  /** Faqat ko'rinishi mumkin bo'lgan narsalar chiziladi: shu xona va eshik ortidagi xonalar. */
  function reveal() {
    const { mode, floor } = view;
    const room = mode === 'walk' ? roomNow() : null;
    near = new Set(room ? [room.id] : []);
    if (room) {
      for (const o of design.openings) {
        if (o.kind !== 'door' || o.floor !== floor) continue;
        if (o.a === room.id) near.add(o.b);
        if (o.b === room.id) near.add(o.a);
      }
    }
    for (const g of items.values()) {
      const it = g.userData.item;
      const def = ITEMS[it.type];
      if (!here(it.type)) g.visible = false;
      else if (it.floor < 0) g.visible = true;
      else if (mode === 'top') {
        const high = def.place === 'ceiling' || (def.place === 'wall' && (def.over || def.z > CUT - 0.3));
        g.visible = it.floor === floor && !high;
      } else if (def.over) g.visible = true; // parda ko'chadan ham ko'rinadi
      else g.visible = Boolean(room) && it.floor === floor && near.has(roomAt(plan.floors[floor], it.x, it.y)?.id);
    }
    for (const o of plants()) if (o.userData.grass) o.visible = !room && LEVELS[quality.level].grass && around().grass;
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

  let version = 0;
  const wake = (mine) => {
    if (mine !== version) return;
    ready = true;
    if (dirtyLight) rebake(false);
    hooks.onBusy(null);
    setTimeout(warmRoofs, 3000);
    draw();
  };
  function load(next, stage = null) {
    ({ plan, input, design } = next);
    work = stage;
    workStep = null;
    route = stairRoute(plan);
    climb = null;
    preload(['daraxt', 'keksaDaraxt', 'archa', ...design.items.map((i) => i.type)]);
    const mine = ++version;
    buildYardOnce();
    const wait = loading();
    if (wait) hooks.onBusy('Haqiqiy mebel va materiallar yuklanmoqda…');
    Promise.all([skyReady, settled()]).then(async () => {
      if (mine !== version) return;
      if (wait) buildYard();
      rebuildItems();
      if (!ready) {
        hooks.onBusy('Uy tayyorlanmoqda…');
        await pipeline.compile(scene, camera);
      }
      wake(mine);
    });
    drop();
    rooms.forEach((r) => probe.free(r.env));
    rooms.clear();
    lit = undefined;
    const cx = input.lotW / 2;
    const cz = input.lotD / 2;
    landRoot.position.set(-cx, 0, -cz);
    home.position.set(plan.house.x - cx, 0, plan.house.y - cz);
    const r = Math.hypot(cx, cz) + 3;
    reach = r;
    inside = indoorSun();
    placeSun();
    view.selected = null;
    view.floor = Math.min(view.floor, plan.floors.length - 1);
    rebuildHouse();
    rebuildItems();
    const room = roomAt(plan.floors[view.floor], walk.x, walk.y);
    if (view.mode === 'walk') enter((room && room.type !== 'stairs' ? room : defaultRoom()).id);
    else aim();
  }

  // Keyin qo'shilgan buyumning modeli yuklangach, o'rniga qo'yiladi.
  function arrived() {
    if (!ready || !plan) return;
    rebuildItems();
    waiting();
  }
  whenModel(() => {
    clearTimeout(arrival);
    arrival = setTimeout(arrived, 30);
  });
  let arrival;
  function waiting() {
    const late = [...items.values()].find((g) => g.userData.partial);
    hooks.onBusy(late ? `${ITEMS[late.userData.item.type].name} yuklanmoqda…` : null);
  }

  const buildYardOnce = () => { if (yardOf !== plan || yardLook !== `${design.house.path}|${design.house.lawn}`) buildYard(); };
  let yardLook = '';
  let yardOf = null; // hovli qaysi reja uchun chizilgan
  function buildYard() {
    yardOf = plan;
    yardLook = `${design.house.path}|${design.house.lawn}`;
    disposeTree(landRoot);
    landRoot.clear();
    landRoot.add(buildLand(plan, input, design.house));
    showPorch();
    showStreet();
    // Minglab maysa va daraxt sichqoncha ostida tekshirilmaydi.
    landRoot.traverse((o) => { if (o.isInstancedMesh) o.raycast = () => {}; });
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
      camera.position.copy(orbit.target).add(new Vector3(side * 0.62, work === null ? 0.3 : work <= STEP.tom ? 0.55 : work === STEP.hovli ? 0.8 : 0.3, 0.85).normalize().multiplyScalar(dist));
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
    const y = (climb ? floorY(0) + route.point(climb.s).h : indoor ? floorY(view.floor) : 0) + EYE;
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
      if (ITEMS[i.type].place !== 'floor' || i.floor !== view.floor || !here(i.type)) return false;
      const f = footprint(i);
      return x > f.x - 0.1 && x < f.x + f.w + 0.1 && y > f.y - 0.1 && y < f.y + f.d + 0.1;
    });
  }

  function stepWalk(dt) {
    const on = (k) => (held.has(k) ? 1 : 0);
    // Tezlik birdan emas, silliq oshadi va kamayadi.
    const ease = 1 - Math.exp(-dt * 14);
    speed.go += (on('forward') - on('back') - speed.go) * ease;
    speed.turn += (on('right') - on('left') - speed.turn) * ease;
    if (!held.size && Math.abs(speed.go) + Math.abs(speed.turn) < 0.02) Object.assign(speed, { go: 0, turn: 0 });
    walk.yaw += speed.turn * dt * 1.9;
    if (climb) {
      stepStairs(dt);
      return;
    }
    const go = speed.go * dt * 2.4;
    if (Math.abs(go) < 1e-5) return;
    const dx = Math.sin(walk.yaw) * go;
    const dy = -Math.cos(walk.yaw) * go;
    if (on('forward') && atStairs(dx, dy)) {
      climb = { s: view.floor ? route.length : 0, up: view.floor === 0, auto: false };
      hooks.onClimb?.(true);
      return;
    }
    const before = roomNow();
    // Buyum ustida qolib ketgan bo'lsa ham chiqib ketsa bo'ladi.
    const stuck = !free(walk.x, walk.y);
    if (stuck ? before && roomAt(plan.floors[view.floor], walk.x + dx, walk.y + dy) === before : free(walk.x + dx, walk.y + dy)) {
      walk.x += dx;
      walk.y += dy;
    } else if (free(walk.x + dx, walk.y)) walk.x += dx;
    else if (free(walk.x, walk.y + dy)) walk.y += dy;
    moved(before);
  }
  function moved(before) {
    const now = roomNow();
    if (now === before) return;
    reveal();
    focusLight();
    shadows();
    if (now && now.type !== 'stairs') hooks.onRoom(now.id);
  }

  // ---------- Zinadan chiqish ----------

  /** Zina eshigiga qarab yurildimi. */
  function atStairs(dx, dy) {
    if (!route) return false;
    const a = route.shape.local(walk.x, walk.y);
    const b = route.shape.local(walk.x + dx, walk.y + dy);
    return Math.abs(b.u) < 0.62 && b.v > -0.52 && b.v < 0.3 && (b.v - a.v) / Math.hypot(dx, dy) > 0.45;
  }
  function stepStairs(dt) {
    const way = climb.up ? 1 : -1;
    const rate = climb.auto ? 1.9 : speed.go * 1.7;
    const before = roomNow();
    climb.s += rate * way * dt;
    const done = climb.s <= 0 || climb.s >= route.length;
    const p = route.point(climb.s);
    walk.x = p.x;
    walk.y = p.y;
    // Boshni yo'l bo'ylab buradi, foydalanuvchi o'zi qarayotgan bo'lsa tegmaydi.
    if (!drag?.moved && Math.abs(rate) > 0.05) {
      const a = route.point(climb.s - 0.1 * way);
      const b = route.point(climb.s + 0.75 * way);
      if (Math.hypot(b.x - a.x, b.y - a.y) > 0.05) {
        let want = Math.atan2(b.x - a.x, -(b.y - a.y));
        if (climb.auto && (climb.up ? route.length - climb.s : climb.s) < 1.3) {
          // Yo'lakka chiqqanda devorga emas, uzunroq tomoniga qaraydi.
          const hall = roomAt(plan.floors[climb.up ? 1 : 0], ...Object.values(route.point(climb.up ? route.length : 0)).slice(0, 2));
          if (hall.w > hall.d) want = walk.x < hall.x + hall.w / 2 ? Math.PI / 2 : -Math.PI / 2;
          else want = walk.y < hall.y + hall.d / 2 ? Math.PI : 0;
        }
        const diff = Math.atan2(Math.sin(want - walk.yaw), Math.cos(want - walk.yaw));
        const k = 1 - Math.exp(-dt * 4.5);
        walk.yaw += diff * k;
        walk.pitch += ((climb.up ? 0.12 : -0.3) - walk.pitch) * k;
      }
    }
    const floor = climb.s > route.length / 2 ? 1 : 0;
    if (floor !== view.floor) {
      view.floor = floor;
      hooks.onFloor?.(floor);
      reveal();
    }
    if (done) {
      climb = null;
      walk.pitch = clamp(walk.pitch, -0.12, 0.1);
      hooks.onClimb?.(false);
    }
    moved(before);
  }
  /** Tugma bosilganda: zinadan o'zi yurib chiqadi yoki tushadi. */
  function takeStairs() {
    if (!route || climb) return;
    const up = view.floor === 0;
    const { shape } = route;
    if (view.mode !== 'walk') enter(shape.door.a);
    select(null);
    climb = { s: up ? 0 : route.length, up, auto: true };
    hooks.onRoom(shape.door.a);
    const [a, b] = [route.point(climb.s), route.point(up ? 0.9 : route.length - 0.9)];
    walk.x = a.x;
    walk.y = a.y;
    walk.yaw = Math.atan2(b.x - a.x, -(b.y - a.y));
    walk.pitch = 0;
    last = performance.now();
    hooks.onClimb?.(true);
    reveal();
    placeWalker();
  }

  /** Xonaga eshigidan kiradi va ichkariga qaraydi. */
  function enter(roomId) {
    const floor = plan.floors.findIndex((f) => f.rooms.some((r) => r.id === roomId));
    const room = plan.floors[floor].rooms.find((r) => r.id === roomId);
    view.mode = 'walk';
    view.floor = floor;
    if (climb) hooks.onClimb?.(false);
    climb = null;
    lit = undefined; // boshqa xonaga birdan o'tildi
    orbit.enabled = false;
    camera.near = 0.08;
    const cx = room.x + room.w / 2;
    const cy = room.y + room.d / 2;
    const long = Math.hypot(room.w, room.d);
    const doors = design.openings.filter((o) => o.kind === 'door' && o.floor === floor && (o.a === roomId || o.b === roomId));
    let best = { score: -Infinity, x: cx, y: cy };
    // Xona eng yaxshi ko'rinadigan bo'sh nuqta: chetroqda, lekin mebel ichida emas.
    for (let i = 0; i <= 12; i++) {
      for (let j = 0; j <= 12; j++) {
        const x = room.x + 0.35 + ((room.w - 0.7) * i) / 12;
        const y = room.y + 0.35 + ((room.d - 0.7) * j) / 12;
        if (!free(x, y)) continue;
        const near = Math.min(...design.items.filter((v) => v.floor === floor && ITEMS[v.type].place === 'floor' && ITEMS[v.type].h > 0.9 && here(v.type)).map((v) => {
          const f = footprint(v);
          return Math.hypot(Math.max(f.x - x, 0, x - f.x - f.w), Math.max(f.y - y, 0, y - f.y - f.d));
        }), 1);
        // Tor xonada eshik o'rniga devorlar ko'rinsin
        const facing = long < 4 && doors.some((o) => Math.hypot(2 * cx - x - o.x, 2 * cy - y - o.y) < 1.1);
        const score = Math.hypot(x - cx, y - cy) + near * 1.6 - (facing ? 0.9 : 0);
        if (score > best.score) best = { score, x, y };
      }
    }
    walk.x = best.x;
    walk.y = best.y;
    walk.yaw = Math.atan2(cx - best.x, -(cy - best.y));
    walk.pitch = long > 4 ? -0.12 : -0.36;
    setLens();
    applyMode();
    placeWalker();
    focusLight();
    hooks.onRoom(roomId);
  }

  function setMode(mode, floor = view.floor) {
    // Boshqa ko'rinishda ko'rinmaydigan buyum tanlangan holda qolmaydi.
    const chosen = view.selected && (design.items.find((i) => i.id === view.selected) ?? design.openings.find((o) => o.id === view.selected));
    if (chosen && (mode === 'outside' ? chosen.floor >= 0 : chosen.floor !== floor)) select(null);
    view.floor = floor;
    held.clear();
    Object.assign(speed, { go: 0, turn: 0 });
    if (climb && mode !== 'walk') {
      climb = null;
      hooks.onClimb?.(false);
    }
    if (mode === 'walk') {
      const room = roomNow();
      enter((view.mode === 'walk' && room && room.type !== 'stairs' ? room : defaultRoom()).id);
      return;
    }
    view.mode = mode;
    placeSun();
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
    // Nima bosilgani og'ir hisob: tanlangan narsa bo'lsagina hozir, aks holda qo'yib yuborilganda.
    let hit = null;
    if (view.selected) {
      cast(e);
      hit = pick();
    }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, now: null, moved: false, target: null };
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
    // Sichqoncha kadrdan tezroq xabar beradi: oxirgi joyi eslab qolinadi, hisob kadrda bir marta.
    drag.now = { clientX: e.clientX, clientY: e.clientY };
    if (drag.target || view.mode === 'walk') motion();
  }, true);

  function followDrag() {
    if (!drag?.now) return;
    const e = drag.now;
    drag.now = null;
    if (drag.target) {
      if (!drag.started) {
        drag.started = true;
        hooks.onStart();
      }
      cast(e);
      moveTarget(drag);
    } else if (view.mode === 'walk') {
      // Sichqoncha qayoqqa yursa, ko'z o'sha tomonga buriladi.
      const k = 0.0042;
      walk.yaw += (e.clientX - drag.lx) * k;
      walk.pitch = clamp(walk.pitch - (e.clientY - drag.ly) * k, -1.2, 1.2);
      placeWalker();
    }
    drag.lx = e.clientX;
    drag.ly = e.clientY;
  }

  function endDrag() {
    if (drag?.started) {
      if (drag.target.opening) {
        rebuildHouse();
        relight();
      } else refurnish();
      rebake(Boolean(drag.target.opening));
      reveal();
      shadows();
      hooks.onChange();
    }
    drag = null;
  }

  function release(e) {
    touches.delete(e.pointerId);
    if (!drag || e.pointerId !== drag.id) return;
    followDrag();
    const { moved: slid } = drag;
    const cancelled = e.type === 'pointercancel';
    endDrag();
    orbit.enabled = view.mode !== 'walk';
    if (slid || cancelled) return;
    cast(e);
    let data = pick()?.data;
    if (data?.kind === 'stairs') hooks.onStairs?.();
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
      const fit = w && fitOpening(plan, design.openings, { type: o.type, floor: o.floor, ...w, ignore: o.id, size: o });
      if (!fit || (fit.x === o.x && fit.y === o.y && fit.dir === o.dir)) return;
      Object.assign(o, fit);
      rebuildHouse();
      motion();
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
    motion();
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
    if (!(KEYS[e.code] && view.mode === 'walk')) hooks.onKey(e);
  });
  // Tugma bosilgandan keyin ham strelkalar ishlayversin, 3D oynani qayta bosish shart emas.
  window.addEventListener('keydown', (e) => {
    const move = KEYS[e.code];
    if (!move || view.mode !== 'walk' || !canvas.clientWidth || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input, select, textarea')) return;
    e.preventDefault();
    if (!e.repeat) hold(move, true);
  });
  window.addEventListener('keyup', (e) => KEYS[e.code] && hold(KEYS[e.code], false));
  const letGo = () => held.clear();
  window.addEventListener('blur', letGo);

  function hold(move, on) {
    if (on) held.add(move);
    else held.delete(move);
    if (on && climb?.auto) climb.auto = false; // o'zi yurishni xohladi
    if (on && !frame) last = performance.now();
    draw();
  }

  return {
    view,
    load,
    setMode,
    enter,
    select,
    hold,
    takeStairs,
    resize,
    /** Qurilishning shu bosqichini ko'rsatadi. null - uy bitgan. */
    setWork(stage, step = null, quiet = false) {
      if (work === stage && workStep === step) return;
      work = stage;
      workStep = step;
      select(null);
      rebuildHouse(quiet);
      if (quiet) {
        draw();
        return;
      }
      relight();
      if (loading()) settled().then(relight);
    },
    /** Uy bitdi deb belgilaydi, chizishni keyingi refresh bajaradi. */
    finished() {
      work = null;
      workStep = null;
      select(null);
    },
    /** Buyumlar guruhi ochilganda modellarini oldindan yuklab qo'yadi. */
    warm(types) {
      settled().then(() => preload(types));
    },
    refresh(what) {
      buildYardOnce();
      if (what !== 'items') {
        rebuildHouse();
        relight();
        if (loading()) settled().then(relight); // yangi material surati keldi
      }
      if (what !== 'house') {
        rebuildItems();
        waiting();
      }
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
    /** Zina ustasi ishlayotganda zinaga qaraladi. */
    faceStairs() {
      if (!route || climb || view.mode !== 'walk' || view.floor) return;
      const [a, b] = [route.point(0), route.point(0.9)];
      const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const back = [1.6, 1.1, 0.6, 0.2].find((q) => free(a.x - ((b.x - a.x) / far) * q, a.y - ((b.y - a.y) / far) * q));
      if (!back) return;
      walk.x = a.x - ((b.x - a.x) / far) * back;
      walk.y = a.y - ((b.y - a.y) / far) * back;
      walk.yaw = Math.atan2(b.x - a.x, -(b.y - a.y));
      walk.pitch = -0.05;
      applyMode();
      placeWalker();
    },
    lookAt(id) {
      const t = find(id);
      if (!t || view.mode !== 'walk') return;
      const bounds = new Box3().setFromObject(t.object);
      const middle = bounds.getCenter(new Vector3());
      const ideal = 1.2 + bounds.getSize(new Vector3()).length() * 0.75; // butunlay ko'rinadigan masofa
      // Eshik yoki shkaf to'sib tursa, ko'rinadigan joyga o'tib qaraydi.
      const clear = (x, y) => {
        const from = new Vector3(home.position.x + x, camera.position.y, home.position.z + y);
        const to = middle.clone().sub(from);
        const reach = to.length();
        const probeRay = new Raycaster(from, to.normalize(), 0.05, reach);
        for (const hit of probeRay.intersectObject(home, true)) {
          if (!shown(hit.object)) continue;
          for (let o = hit.object; o; o = o.parent) if (o === t.object) return true;
          return false;
        }
        return true;
      };
      const room = roomNow();
      const now = Math.hypot(camera.position.x - middle.x, camera.position.z - middle.z);
      if (room && (now < ideal * 0.7 || !clear(walk.x, walk.y))) {
        const spots = [];
        for (let i = 0; i <= 6; i++) {
          for (let j = 0; j <= 6; j++) {
            const x = room.x + 0.4 + ((room.w - 0.8) * i) / 6;
            const y = room.y + 0.4 + ((room.d - 0.8) * j) / 6;
            const far = Math.hypot(home.position.x + x - middle.x, home.position.z + y - middle.z);
            spots.push({ x, y, score: Math.abs(far - ideal) });
          }
        }
        const spot = spots.sort((a, b) => a.score - b.score).find((p) => free(p.x, p.y) && clear(p.x, p.y));
        if (spot) {
          walk.x = spot.x;
          walk.y = spot.y;
          placeWalker();
        }
      }
      const c = middle.sub(camera.position);
      if (Math.hypot(c.x, c.z) < 0.3) return;
      walk.yaw = Math.atan2(c.x, -c.z);
      walk.pitch = clamp(Math.atan2(c.y, Math.hypot(c.x, c.z)), -0.7, 0.4);
      placeWalker();
    },
    /** Bir nechta joyni bitgan holida suratga oladi. onStep(n, jami) har rasmdan oldin; stop() true bo'lsa to'xtaydi. */
    async shoot(list, { w = 1600, h = 1000, onStep = () => {}, stop = () => false, patience = 9000 } = {}) {
      const nap = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
      const until = async (test, limit) => {
        for (const end = performance.now() + limit; !stop() && !test() && performance.now() < end;) await nap(80);
      };
      const keep = { mode: view.mode, floor: view.floor, room: view.mode === 'walk' ? roomNow()?.id : null, walk: { ...walk }, at: camera.position.clone(), to: orbit.target.clone(), ratio: renderer.getPixelRatio(), work, workStep };
      const done = [];
      select(null);
      try {
        shooting = { w, h };
        renderer.setPixelRatio(1);
        this.setWork(null);
        resize();
        for (const shot of list) {
          if (stop()) break;
          onStep(done.length + 1, list.length);
          if (shot.mode === 'walk') enter(shot.room);
          else setMode(shot.mode, shot.floor ?? 0);
          if (shot.mode === 'outside') {
            const off = camera.position.clone().sub(orbit.target).multiplyScalar(0.78);
            if (shot.back) off.applyAxisAngle(new Vector3(0, 1, 0), Math.PI * 0.85);
            camera.position.copy(orbit.target).add(off);
            orbit.update();
          }
          await until(() => ready && !loading(), 20000);
          await nap(500);
          // Xona nuri orqa fonda hisoblanadi, tayyor bo'lguncha kutiladi
          if (shot.mode === 'walk') await until(() => rays.get(lit) && !rays.busy(), patience);
          if (stop()) break;
          shadows();
          await nap(250);
          done.push({ ...shot, src: this.picture('image/jpeg', 0.88) });
        }
      } finally {
        shooting = null;
        renderer.setPixelRatio(keep.ratio);
        this.setWork(keep.work, keep.workStep);
        resize();
        if (keep.mode === 'walk') {
          enter(keep.room ?? defaultRoom().id);
          Object.assign(walk, keep.walk);
          placeWalker();
        } else {
          setMode(keep.mode, keep.floor);
          camera.position.copy(keep.at);
          orbit.target.copy(keep.to);
          orbit.update();
        }
        draw();
      }
      return done;
    },
    picture(type = 'image/png', quality = 1) {
      const was = outline.visible;
      outline.visible = false;
      light(false);
      if (shadowDirty) {
        renderer.shadowMap.needsUpdate = true;
        shadowDirty = false;
      }
      const many = shooting ? POLISH : Math.max(1, polish);
      for (let i = 0; i < many; i++) {
        if (i) wobble(i);
        pipeline.render(scene, camera, { floor: shine(0.6), glass: mirrorAhead(), walls: walls(), turn: i });
        if (i) wobble(0);
      }
      renderer.shadowMap.needsUpdate = true;
      const url = canvas.toDataURL(type, quality);
      outline.visible = was;
      draw();
      return url;
    },
  };
}
