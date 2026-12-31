// Poly Haven'dan olingan asl fayllarni sayt uchun yengillashtiradi.
// Ishlatish: node build-assets.mjs <asl fayllar papkasi> <assets papkasi> [textures|sky|models]
// Kerakli paketlar: sharp, meshoptimizer, @gltf-transform/{core,extensions,functions}
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const [, , SRC, OUT, only] = process.argv;
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const srgb = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const LEVEL = 0.5; // tekstura o'rtacha yorqinligi, js/materials.js dagi bilan bir xil

// nomi: [Poly Haven nomi, rang tafovuti 0..1, kontrast, o'lchami, [tepadan, balandligi] - kesib olinadigan qismi]
const TEXTURES = {
  laminat: ['laminate_floor_03', 1, 0.9, 1024],
  eman: ['wood_floor', 1, 1, 1024],
  parket: ['herringbone_parquet', 1, 1, 1024],
  marmar: ['marble_01', 1, 0.75, 1024],
  kafel: ['large_floor_tiles_02', 0.7, 0.9, 1024],
  koshin: ['long_white_tiles', 0.5, 0.8, 512],
  paxmoq: ['terry_cloth', 0, 1, 512],
  suvoq: ['white_stucco', 0.5, 1, 1024],
  boyoq: ['painted_plaster_wall', 0, 0.3, 1024],
  gisht: ['red_brick', 0.8, 1, 1024],
  tosh: ['stacked_stone_wall', 0.5, 0.8, 1024],
  tom: ['ceramic_roof_01', 0.15, 0.7, 1024, [0.1125, 0.825]], // chetidagi qiyshiq qatorsiz
  maysa: ['sparse_grass', 0.45, 0.6, 1024],
  asfalt: ['clean_asphalt', 0.5, 1, 1024],
  trotuar: ['concrete_pavement', 0.6, 1, 1024],
  tosh_yol: ['patterned_paving', 0.6, 0.9, 1024],
  beton: ['concrete_floor_02', 0.4, 0.45, 1024],
  mato: ['rough_linen', 0.2, 1.7, 1024],
  bukle: ['curly_teddy_natural', 0.1, 1.25, 1024],
  baxmal: ['velour_velvet', 0.2, 1.3, 1024],
  jun: ['poly_wool_herringbone', 0.3, 0.8, 512],
  charm: ['fabric_leather_02', 0.3, 0.8, 512],
  yogoch: ['white_oak_veneer', 0.8, 1.05, 2048], // archa.webp oldingisidan (oak_veneer_01) yasalgan
  yongoq: ['walnut_veneer', 1, 1, 1024],
};

/** Rangni "neytral" qiladi: o'rtachasi LEVEL, shunda istalgan rangga bo'yasa bo'ladi. */
async function texture(name, [src, chroma, contrast, size, crop = [0, 1]]) {
  const dir = path.join(SRC, 't', src);
  const open = async (file) => {
    const { width, height } = await sharp(path.join(dir, file)).metadata();
    return sharp(path.join(dir, file)).extract({ left: 0, top: Math.round(height * crop[0]), width, height: Math.round(height * crop[1]) });
  };
  const { data, info } = await (await open('Diffuse.jpg')).resize(size, size).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = new Float32Array(data.length);
  const mean = [0, 0, 0];
  for (let i = 0; i < data.length; i++) {
    px[i] = lin(data[i] / 255);
    mean[i % 3] += px[i];
  }
  const n = data.length / 3;
  mean.forEach((v, i) => { mean[i] = v / n; });
  const out = Buffer.alloc(data.length);
  const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const all = luma(...mean);
  for (let i = 0; i < data.length; i += 3) {
    const gray = luma(px[i], px[i + 1], px[i + 2]) / all;
    for (let k = 0; k < 3; k++) {
      const v = gray + (px[i + k] / mean[k] - gray) * chroma;
      out[i + k] = Math.round(255 * srgb(Math.min(1, Math.max(0, LEVEL * (1 + (v - 1) * contrast)))));
    }
  }
  const to = path.join(OUT, 'textures');
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } }).webp({ quality: 80 }).toFile(path.join(to, `${name}.webp`));
  await (await open('nor_gl.jpg')).resize(size, size).webp({ quality: 82 }).toFile(path.join(to, `${name}_n.webp`));
  await (await open('Rough.jpg')).resize(512, 512).webp({ quality: 75 }).toFile(path.join(to, `${name}_r.webp`));
  console.log(name, mean.map((v) => Math.round(srgb(v) * 255).toString(16).padStart(2, '0')).join(''));
}

function readHdr(file) {
  const b = fs.readFileSync(file);
  let at = 0;
  const line = () => { const e = b.indexOf(10, at); const s = b.toString('latin1', at, e); at = e + 1; return s; };
  while (line() !== '');
  const [, h, , w] = line().split(' ').map(Number);
  const px = new Float32Array(w * h * 3);
  const row = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    at += 4;
    for (let c = 0; c < 4; c++) {
      for (let x = 0; x < w;) {
        let n = b[at++];
        if (n > 128) { n -= 128; row.fill(b[at++], c * w + x, c * w + x + n); } else { row.set(b.subarray(at, at + n), c * w + x); at += n; }
        x += n;
      }
    }
    for (let x = 0; x < w; x++) {
      const f = 2 ** (row[3 * w + x] - 136);
      for (let c = 0; c < 3; c++) px[(y * w + x) * 3 + c] = row[c * w + x] * f;
    }
  }
  return { w, h, px };
}

/** Osmon: fon uchun webp (c / (1 + c)) va yorug'lik uchun kichik hdr (quyosh diskisiz). */
async function sky() {
  const { w, h, px: raw } = readHdr(path.join(SRC, 'h', 'kloofendal_48d_partly_cloudy_puresky.hdr'));
  // Quyosh sahnadagi quyosh tomonida bo'lsin (old tomon, chapda).
  const turn = Math.round(w * 0.3487);
  const px = new Float32Array(raw.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) px[(y * w + ((x + turn) % w)) * 3 + c] = raw[(y * w + x) * 3 + c];
  let best = 0;
  let sun = 0;
  const out = Buffer.alloc(px.length);
  for (let i = 0; i < px.length; i++) {
    if (px[i] > best) { best = px[i]; sun = Math.floor(i / 3); }
    out[i] = Math.round(255 * srgb(px[i] / (1 + px[i])));
  }
  await sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 86 }).toFile(path.join(OUT, 'sky.webp'));
  const W = 512;
  const H = 256;
  const k = w / W;
  const rgbe = Buffer.alloc(W * H * 4);
  let sum = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = [0, 0, 0];
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) for (let q = 0; q < 3; q++) c[q] += Math.min(6, px[((y * k + j) * w + x * k + i) * 3 + q]) / (k * k);
      sum += (c[0] + c[1] + c[2]) / 3;
      const m = Math.max(...c);
      const e = Math.ceil(Math.log2(m + 1e-9));
      const at = (y * W + x) * 4;
      c.forEach((v, q) => { rgbe[at + q] = Math.min(255, Math.floor((v / 2 ** e) * 256)); });
      rgbe[at + 3] = e + 128;
    }
  }
  fs.writeFileSync(path.join(OUT, 'sky.hdr'), Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${H} +X ${W}\n`), rgbe]));
  console.log('quyosh', ((sun % w) / w).toFixed(4), (Math.floor(sun / w) / h).toFixed(4), 'eng yorqin', best, "o'rtacha", sum / (W * H));
}

// nomi: [Poly Haven nomi, {w,h,d} dan biri bo'yicha masshtab yoki aniq o'lcham, burish, tekstura o'lchami, uchburchaklar soni]
const MODELS = {
  divan: ['Sofa_01', { w: 2.15, d: 0.92, h: 0.96 }, 0, 1024],
  charmDivan: ['sofa_03', { w: 2.45 }, 0, 1024, 6000],
  kreslo: ['ArmChair_01', { w: 0.84, d: 0.8, h: 0.98 }, 0, 1024, 4500],
  zamonaviyKreslo: ['modern_arm_chair_01', { w: 0.78 }, 0, 1024, 5000],
  jurnalStoli: ['modern_coffee_table_01', { w: 1.1 }, 90, 1024, 2000],
  tumbaPast: ['modern_wooden_cabinet', { w: 1.8, d: 0.42, h: 0.5 }, 0, 1024, 7000],
  stul: ['dining_chair_02', { h: 0.97 }, 0, 1024, 3500],
  davraStol: ['round_wooden_table_01', { w: 1.1, d: 1.1, h: 0.76 }, 0, 1024, 3000],
  tungiStol: ['side_table_01', { w: 0.46, d: 0.4, h: 0.5 }, 0, 512],
  tortma: ['drawer_cabinet', { w: 1.1 }, 0, 1024, 6000],
  kitoblar: ['book_encyclopedia_set_01', { w: 0.5 }, 0, 512, 3000],
  kursi: ['bar_chair_round_01', { h: 0.76 }, 0, 512, 3500],
  yostiq: ['throw_pillows_01', { w: 0.95 }, 0, 512, 2500],
  gul: ['potted_plant_01', { h: 1.35 }, 0, 1024, 15000],
  bargliGul: ['potted_plant_02', { h: 0.84 }, 0, 1024, 15000],
  kaktus: ['potted_plant_04', { h: 0.27 }, 0, 512, 2500],
  lyustra: ['Chandelier_02', { h: 0.8 }, 0, 1024, 7000],
  osmaChiroq: ['modern_ceiling_lamp_01', { h: 0.95 }, 0, 512, 2500],
  ventilyator: ['ceiling_fan', { w: 1.3 }, 0, 512, 4000],
  rasm: ['fancy_picture_frame_01', { w: 1 }, 0, 1024],
  oyna: ['ornate_mirror_01', { h: 1.5 }, 0, 1024, 4000],
  soat: ['wall_clock', { w: 0.34 }, 0, 512],
  vaza: ['ceramic_vase_02', { h: 0.28 }, 0, 512, 1800],
  uzunVaza: ['ceramic_vase_01', { h: 0.36 }, 0, 512, 1600],
  plita: ['electric_stove', { w: 0.55 }, 0, 1024, 5000],
  skameyka: ['painted_wooden_bench', { w: 1.3 }, 0, 1024],
  bogStoli: ['outdoor_table_chair_set_01', { d: 1.83 }, 0, 1024, 5000],
  chesterfild: ['sofa_02', { w: 2 }, 0, 1024, 6000],
  klassikKreslo: ['GreenChair_01', { h: 1.12 }, 0, 1024, 5000],
  loungeKreslo: ['mid_century_lounge_chair', { w: 0.88 }, 0, 1024, 5000],
  puf: ['Ottoman_01', { w: 0.72 }, 0, 512, 2500],
  marmarStol: ['coffee_table_round_01', { w: 1 }, 0, 512, 2500],
  dizaynStol: ['modern_coffee_table_02', { w: 1.1 }, 0, 1024, 4000],
  klassikLyustra: ['Chandelier_01', { h: 0.85 }, 0, 1024, 8000],
  katakJavon: ['wooden_display_shelves_01', { h: 1.6 }, 90, 1024, 3000],
  yashik: ['planter_box_01', { w: 1 }, 0, 512, 2000],
  binafsha: ['periwinkle_plant', { h: 0.36 }, 0, 512, 5000],
  gazaniya: ['flower_gazania', { h: 0.36 }, 0, 512, 4000],
  mashina: ['covered_car', { d: 4.4 }, 0, 1024, 6000],
  tosh: ['namaqualand_boulder_05', { w: 1.1 }, 0, 512, 2200],
  tosh2: ['namaqualand_boulder_06', { h: 0.65 }, 0, 512, 2200],
  temirJavon: ['steel_frame_shelves_01', { h: 1.95 }, 0, 512, 2500],
  asbobQuti: ['metal_tool_chest', { w: 0.7 }, 0, 512, 3500],
  shina: ['old_tyre', { w: 0.62 }, 0, 512, 1800],
  // Daraxtlar @dgreenheck/ez-tree bilan yasalgan
  daraxt: ['trees/daraxt.glb', { h: 4.3 }, 0, 512],
  daraxt2: ['trees/daraxt2.glb', { h: 4.6 }, 0, 512],
  archa: ['trees/archa.glb', { h: 4.6 }, 0, 512, 16000],
  buta: ['trees/gulbuta.glb', { h: 1.1 }, 0, 512, 9000],
  daraxtUzoq: ['trees/daraxt.glb', { h: 4.3 }, 0, 256, 0, true],
  daraxt2Uzoq: ['trees/daraxt2.glb', { h: 4.6 }, 0, 256, 0, true],
  archaUzoq: ['trees/archa.glb', { h: 4.6 }, 0, 256, 0, true],
};

/** Uzoqdan ko'rinadigan daraxt: barglari siyrak va yirik, novdalari soddalashtirilgan. */
function farTree(root, simplifier) {
  for (const prim of root.listMeshes().flatMap((m) => m.listPrimitives())) {
    const index = prim.getIndices();
    const pos = prim.getAttribute('POSITION');
    const ids = index.getArray();
    if (prim.getMaterial().getAlphaMode() === 'OPAQUE') {
      const [less] = simplifier.simplify(new Uint32Array(ids), new Float32Array(pos.getArray()), 3, 900 * 3, 0.08, ['Prune']);
      index.setArray(less);
      continue;
    }
    // Har bir barg alohida bo'lak: har uchinchisi qoladi va biroz kattalashadi.
    const up = Int32Array.from({ length: pos.getCount() }, (_, i) => i);
    const find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < ids.length; i += 3) for (const k of [1, 2]) up[find(ids[i + k])] = find(ids[i]);
    const leaves = new Map();
    up.forEach((_, i) => { const r = find(i); leaves.set(r, [...(leaves.get(r) ?? []), i]); });
    const keep = new Set();
    let n = 0;
    for (const [r, list] of leaves) {
      if (n++ % 3) continue;
      keep.add(r);
      const at = list.map((i) => pos.getElement(i, []));
      const mid = [0, 1, 2].map((k) => at.reduce((q, v) => q + v[k], 0) / at.length);
      list.forEach((i, j) => pos.setElement(i, at[j].map((v, k) => mid[k] + (v - mid[k]) * 1.45)));
    }
    index.setArray(new Uint32Array([...ids].filter((v) => keep.has(find(v)))));
  }
}

async function models(filter) {
  const { NodeIO, getBounds } = await import('@gltf-transform/core');
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
  const F = await import('@gltf-transform/functions');
  const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await import('meshoptimizer');
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  for (const [name, [src, fit, turn, tex, max, far]] of Object.entries(MODELS)) {
    if (filter && !filter.includes(name)) continue;
    const doc = await io.read(src.endsWith('.glb') ? path.join(SRC, src) : path.join(SRC, 'm', src, `${src}.gltf`));
    const root = doc.getRoot();
    root.listAnimations().forEach((a) => a.dispose());
    root.listSkins().forEach((s) => s.dispose());
    const scene = root.listScenes()[0];
    // Burish, masshtab va markaz: past nuqta y = 0, o'rtasi x = z = 0.
    const outer = doc.createNode('o');
    for (const n of scene.listChildren()) outer.addChild(n);
    scene.addChild(outer);
    outer.setRotation([0, Math.sin((turn * Math.PI) / 360), 0, Math.cos((turn * Math.PI) / 360)]);
    const top = doc.createNode('t');
    scene.removeChild(outer);
    top.addChild(outer);
    scene.addChild(top);
    let { min, max: hi } = getBounds(scene);
    const size = { w: hi[0] - min[0], h: hi[1] - min[1], d: hi[2] - min[2] };
    const keys = Object.keys(fit);
    const one = fit[keys[0]] / size[keys[0]];
    top.setScale(['w', 'h', 'd'].map((k) => (keys.length > 1 && fit[k] ? fit[k] / size[k] : one)));
    ({ min, max: hi } = getBounds(scene));
    top.setTranslation([-(min[0] + hi[0]) / 2, -min[1], -(min[2] + hi[2]) / 2]);
    // Kitoblarda har bir yuza alohida: normalsiz ulanadi, keyin tekis normal beriladi.
    if (name === 'kitoblar') for (const p of root.listMeshes().flatMap((m) => m.listPrimitives())) p.setAttribute('NORMAL', null).setAttribute('TANGENT', null);
    await doc.transform(F.dedup(), F.flatten(), F.join({ keepNamed: false }), F.weld());
    const count = () => root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
    const before = count();
    if (far) farTree(root, MeshoptSimplifier);
    if (max && before > max) await doc.transform(F.simplify({ simplifier: MeshoptSimplifier, ratio: max / before, error: 0.12 }));
    if (name === 'kitoblar') await doc.transform(F.unweld(), F.normals({ overwrite: true }), F.weld());
    await doc.transform(
      F.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 80 }),
      F.prune(),
      F.meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    );
    const file = path.join(OUT, 'models', `${name}.glb`);
    await io.write(file, doc);
    ({ min, max: hi } = getBounds(scene));
    console.log(name, Math.round(before), '->', Math.round(count()), (fs.statSync(file).size / 1024).toFixed(0) + 'KB', hi.map((v, i) => (v - min[i]).toFixed(2)).join(' x '), root.listMaterials().map((m) => `${m.getName()}:${m.getAlphaMode()}`).join(','));
  }
}

for (const d of ['textures', 'models']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
if (!only || only === 'textures') await Promise.all(Object.entries(TEXTURES).map(([n, t]) => texture(n, t)));
if (!only || only === 'sky') await sky();
if (!only || only === 'models') await models(process.argv[5]?.split(','));
