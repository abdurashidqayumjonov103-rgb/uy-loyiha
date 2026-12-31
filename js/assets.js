// Haqiqiy buyumlardan skaner qilingan modellar va suratdan olingan osmon.
import {
  Texture, TextureLoader, GLTFLoader, HDRLoader, MeshoptDecoder, Mesh, Group, Matrix4,
  RepeatWrapping, SRGBColorSpace, DataUtils, EquirectangularReflectionMapping,
} from '../vendor/three.js';
import { PHONE } from './device.js';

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

// Telefon xotirasi kichik: 1024 lik surat videokartada 5 MB dan ortiq joy oladi, yuzlab surat uni to'ldirib qotiradi.
const NEAR = /^(laminat|eman|parket|archa|yogoch|marmar|kafel)$/; // yaqindan ko'rinadigan sirtlar tiniq qoladi
const small = (blob, width, most, options = {}) => (PHONE && width > most
  ? createImageBitmap(blob, { ...options, resizeWidth: most, resizeHeight: most, resizeQuality: 'high' }).catch(() => createImageBitmap(blob, options))
  : createImageBitmap(blob, options));

/** Suratdan olingan tekstura. meters: bitta takror necha metr. */
export function photo(file, meters, color, anisotropy = PHONE ? 4 : 8) {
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
    t.image = await small(await res.blob(), 2048, NEAR.test(file) ? 1024 : file.endsWith('_r') ? 256 : 512, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    t.needsUpdate = true;
    await upload(t);
  })().catch(() => {}));
  return t;
}

/** Osmonning kichik nusxasi (32 x 16): xona nurini hisoblash uchun. */
function shrink({ data, width, height }) {
  const [w, h] = [32, 16];
  const out = new Float32Array(w * h * 3);
  const [kx, ky] = [width / w, height / h];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (Math.floor(y / ky) * w + Math.floor(x / kx)) * 3;
      for (let a = 0; a < 3; a++) out[o + a] += DataUtils.fromHalfFloat(data[(y * width + x) * 4 + a]) / (kx * ky);
    }
  }
  // Fotoapparat oq rangni moslaydi: derazadan tushgan osmon nuri ko'm-ko'k chiqmaydi.
  for (let i = 0; i < out.length; i += 3) {
    const g = out[i] * 0.2126 + out[i + 1] * 0.7152 + out[i + 2] * 0.0722;
    for (let a = 0; a < 3; a++) out[i + a] += (g - out[i + a]) * 0.6;
  }
  return { data: out, w, h };
}

export const SKY_TURN = 0.229; // aylananing ulushi
export const loadSky = () => track(Promise.all([
  textureLoader.loadAsync(`${ROOT}sky.webp`),
  new HDRLoader().loadAsync(`${ROOT}sky.hdr`),
])).then(([dome, light]) => {
  dome.colorSpace = SRGBColorSpace;
  dome.wrapS = RepeatWrapping;
  // Suratdagi quyosh sahnadagi quyosh tomonga buriladi.
  const { data, width, height } = light.image;
  const shift = Math.round(width * SKY_TURN) * 4;
  for (let y = 0; y < height; y++) {
    const row = data.subarray(y * width * 4, (y + 1) * width * 4);
    const old = row.slice();
    row.set(old.subarray(shift), 0);
    row.set(old.subarray(0, shift), old.length - shift);
  }
  light.mapping = EquirectangularReflectionMapping;
  return { dome, light, small: shrink(light.image) };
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
        if (o.material.map) o.material.map.anisotropy = PHONE ? 2 : 8;
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (o.material[k]) maps.add(o.material[k]);
      });
      if (PHONE) {
        const color = new Set(parts.map((p) => p.material.map));
        const made = new Map(); // bitta surat bir necha joyda ishlatilishi mumkin
        await Promise.all([...maps].map(async (t) => {
          const from = t.image;
          const most = color.has(t) ? 512 : 256;
          if (!from?.width || from.width <= most) return;
          const key = `${t.source.uuid}|${most}`;
          if (!made.has(key)) {
            made.set(key, createImageBitmap(from, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', resizeWidth: most, resizeHeight: Math.max(1, Math.round((from.height * most) / from.width)), resizeQuality: 'high' }).then((image) => new t.source.constructor(image)).catch(() => null));
          }
          const source = await made.get(key);
          if (!source) return;
          t.source = source;
          t.needsUpdate = true;
        }));
      }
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

