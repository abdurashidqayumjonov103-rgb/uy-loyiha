// Haqiqiy buyumlardan skaner qilingan modellar va suratdan olingan osmon.
import {
  Texture, TextureLoader, GLTFLoader, HDRLoader, MeshoptDecoder, Mesh, Group, Matrix4,
  RepeatWrapping, SRGBColorSpace, EquirectangularReflectionMapping,
} from '../vendor/three.js';

const ROOT = new URL('../assets/', import.meta.url).href;
const textureLoader = new TextureLoader();
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

let pending = 0;
const waiting = new Set();
function track(promise) {
  pending++;
  return promise.finally(() => {
    pending--;
    if (!pending) {
      waiting.forEach((f) => f());
      waiting.clear();
    }
  });
}
export const loading = () => pending > 0;
/** Boshlangan hamma yuklashlar tugashini kutadi (xato bo'lsa ham to'xtamaydi). */
export const settled = () => (pending ? new Promise((ok) => { waiting.add(ok); }) : Promise.resolve());

// Suratlar videokartaga oz-ozdan yuboriladi, ekran qotib qolmaydi.
let gpu = null;
const queue = [];
let pumping = false;
function pump() {
  if (pumping || !gpu || !queue.length) return;
  pumping = true;
  setTimeout(() => {
    pumping = false;
    const start = performance.now();
    while (queue.length && performance.now() - start < 6) {
      const [texture, done] = queue.shift();
      gpu.initTexture(texture);
      done();
    }
    pump();
  }, 0);
}
export function setGpu(renderer) {
  gpu = renderer;
  pump();
}
const upload = (texture) => new Promise((ok) => {
  queue.push([texture, ok]);
  pump();
});

/** Suratdan olingan tekstura. meters: bitta takror necha metr. */
export function photo(file, meters, color, anisotropy = 8) {
  const t = new Texture();
  t.flipY = false; // rasm ochilayotganda ag'dariladi
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(1 / meters, 1 / meters);
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = anisotropy;
  track((async () => {
    const res = await fetch(`${ROOT}textures/${file}.webp`);
    if (!res.ok) return;
    t.image = await createImageBitmap(await res.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    t.needsUpdate = true;
    await upload(t);
  })().catch(() => {}));
  return t;
}

export const loadSky = () => track(Promise.all([
  textureLoader.loadAsync(`${ROOT}sky.webp`),
  new HDRLoader().loadAsync(`${ROOT}sky.hdr`),
])).then(([dome, light]) => {
  dome.colorSpace = SRGBColorSpace;
  dome.wrapS = RepeatWrapping;
  light.mapping = EquirectangularReflectionMapping;
  return { dome, light };
});

const models = new Map(); // nom -> null (yuklanmoqda), false (xato) yoki bo'laklar

let onModel = () => {};
/** Model yuklanib bo'lganda chaqiriladi. */
export const whenModel = (f) => { onModel = f; };

/** Model bo'laklari: [{geometry, material, matrix}]. Hali yuklanmagan bo'lsa null. */
export function model(name) {
  if (!models.has(name)) {
    models.set(name, null);
    track(gltf.loadAsync(`${ROOT}models/${name}.glb`).then(async ({ scene }) => {
      scene.updateMatrixWorld(true);
      const parts = [];
      const maps = new Set();
      scene.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.userData.shared = true;
        parts.push({ geometry: o.geometry, material: o.material, matrix: o.matrixWorld.clone() });
        if (o.material.map) o.material.map.anisotropy = 8;
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (o.material[k]) maps.add(o.material[k]);
      });
      await Promise.all([...maps].map(upload));
      models.set(name, parts);
    }).catch(() => { models.set(name, false); })).then(() => onModel());
  }
  return models.get(name);
}

/** Modeldan yangi nusxa. paint(material) har bir bo'lakka tayyor material beradi. */
export function instance(name, paint) {
  const parts = model(name);
  if (!parts) return null;
  const g = new Group();
  for (const p of parts) {
    const m = new Mesh(p.geometry, paint(p.material));
    m.applyMatrix4(new Matrix4().copy(p.matrix));
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

