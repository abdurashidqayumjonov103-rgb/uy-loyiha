// Haqiqiy buyumlardan skaner qilingan modellar va suratdan olingan osmon.
import {
  TextureLoader, GLTFLoader, HDRLoader, MeshoptDecoder, Mesh, Group, Matrix4, BufferGeometry, Float32BufferAttribute,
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

/** Suratdan olingan tekstura. meters: bitta takror necha metr. */
export function photo(file, meters, color, anisotropy = 8) {
  let done;
  track(new Promise((ok) => { done = ok; }));
  const t = textureLoader.load(`${ROOT}textures/${file}.webp`, () => done(), undefined, () => done());
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(1 / meters, 1 / meters);
  if (color) t.colorSpace = SRGBColorSpace;
  t.anisotropy = anisotropy;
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

/** Model bo'laklari: [{geometry, material, matrix}]. Hali yuklanmagan bo'lsa null. */
export function model(name) {
  if (!models.has(name)) {
    models.set(name, null);
    track(gltf.loadAsync(`${ROOT}models/${name}.glb`)).then(({ scene }) => {
      scene.updateMatrixWorld(true);
      const parts = [];
      scene.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.userData.shared = true;
        parts.push({ geometry: o.geometry, material: o.material, matrix: o.matrixWorld.clone() });
      });
      models.set(name, parts);
    }).catch(() => models.set(name, false));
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

/** Uzoqdagi daraxt uchun yengil nusxa: barglari kamroq va yirikroq, mayda novdalarsiz. */
export function thin(geometry, { leaves }) {
  geometry.userData.thin ??= build(geometry, leaves);
  return geometry.userData.thin;
}

function build(source, leaves) {
  const { index, attributes: { position: p } } = source;
  // Bir-biriga ulangan uchburchaklar - bitta barg yoki bitta novda.
  const root = Int32Array.from({ length: p.count }, (_, i) => i);
  const find = (i) => {
    while (root[i] !== i) {
      root[i] = root[root[i]];
      i = root[i];
    }
    return i;
  };
  for (let i = 0; i < index.count; i += 3) {
    const a = find(index.getX(i));
    root[find(index.getX(i + 1))] = a;
    root[find(index.getX(i + 2))] = a;
  }
  const pieces = new Map();
  for (let i = 0; i < p.count; i++) {
    const r = find(i);
    if (!pieces.has(r)) pieces.set(r, { n: 0, mid: [0, 0, 0], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] });
    const c = pieces.get(r);
    c.n++;
    [p.getX(i), p.getY(i), p.getZ(i)].forEach((v, k) => {
      c.mid[k] += v;
      c.lo[k] = Math.min(c.lo[k], v);
      c.hi[k] = Math.max(c.hi[k], v);
    });
  }
  const list = [...pieces.values()];
  for (const c of list) c.size = Math.hypot(...c.hi.map((v, k) => v - c.lo[k]));
  const edge = list.map((c) => c.size).sort((a, b) => b - a)[Math.floor(list.length * 0.2)] ?? 0;
  list.forEach((c, i) => { c.keep = leaves ? i % 4 === 0 : c.size >= edge; });
  const grow = leaves ? 1.75 : 1;
  const out = { position: [], normal: [], uv: [] };
  for (let i = 0; i < index.count; i++) {
    const v = index.getX(i);
    const c = pieces.get(find(v));
    if (!c.keep) continue;
    [p.getX(v), p.getY(v), p.getZ(v)].forEach((x, k) => {
      const mid = c.mid[k] / c.n;
      out.position.push(mid + (x - mid) * grow);
    });
    const { normal, uv } = source.attributes;
    out.normal.push(normal.getX(v), normal.getY(v), normal.getZ(v));
    out.uv.push(uv.getX(v), uv.getY(v));
  }
  const g = new BufferGeometry();
  for (const [name, data] of Object.entries(out)) g.setAttribute(name, new Float32BufferAttribute(data, name === 'uv' ? 2 : 3));
  g.userData.shared = true;
  return g;
}
