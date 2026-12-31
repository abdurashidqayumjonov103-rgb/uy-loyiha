// Materiallar. Teksturalar haqiqiy sirtlarning surati: rang, g'adir-budurlik va silliqlik.
// Rang teksturasi neytral qilib tayyorlangan, shuning uchun istalgan rangga bo'yasa bo'ladi.
import { MeshStandardMaterial, DoubleSide, Color, CanvasTexture, RepeatWrapping, SRGBColorSpace } from '../vendor/three.js';
import { PHONE } from './device.js';
import { photo } from './assets.js';

const LEVEL = 0.5; // teksturaning o'rtacha yorqinligi, tools/build-assets.mjs dagi bilan bir xil

/** Har safar bir xil chiqadigan tasodifiy son. */
export function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// nomi: [bitta takror necha metr, g'adir-budurlik kuchi]
const PHOTOS = {
  laminat: [2.1, 0.7], eman: [1.7, 0.8], parket: [3.4, 0.7], archa: [3.394, 0.8], marmar: [1.8, 0.35], kafel: [2.4, 0.5],
  koshin: [1.27, 0.8], paxmoq: [0.5, 1], suvoq: [2, 1], boyoq: [2.4, 0.5], gisht: [1.4, 1.1], tosh: [2, 1],
  tom: [3.5, 1.4], profnastil: [2, 1.3], metcher: [2.2, 1.3], shifer: [3.2, 1.2], bitum: [2, 1], maysa: [2.6, 1.2], asfalt: [2.1, 1], trotuar: [1.8, 1], tosh_yol: [2, 1.1], beton: [2.5, 0.6],
  mato: [0.46, 1.5], bukle: [0.44, 1.6], baxmal: [0.42, 1.2], jun: [0.42, 1.2], charm: [0.7, 0.8], yogoch: [0.9, 0.5], yongoq: [1.8, 0.6],
};
const sets = new Map();
function photos(name) {
  if (!sets.has(name)) {
    const [meters] = PHOTOS[name];
    sets.set(name, { map: photo(name, meters, true), normalMap: photo(`${name}_n`, meters), roughnessMap: photo(`${name}_r`, meters) });
  }
  return sets.get(name);
}

const cache = new Map();
const outdoor = new Set();
let sky = null;

/** Ko'chadagi materiallar doim osmondan yoritiladi, xonadagilar xona nuridan. */
export function setSky(texture) {
  sky = texture;
  outdoor.forEach((m) => {
    m.envMap = sky;
    m.needsUpdate = true;
  });
}
/** Rom ikki tomonlama: ko'chadan osmon, xonadan xona nuri bilan yoritiladi, aks holda ichkarida ko'karib ko'rinadi. */
const frames = new Set();
export const frameMat = (color) => {
  const m = mat(color, { rough: 0.33, yard: true });
  frames.add(m);
  return m;
};
export const framesInside = (on) => frames.forEach((m) => { m.envMap = on ? null : sky; });
export const isOutdoor = (m) => outdoor.has(m);
export function outside(m) {
  outdoor.add(m);
  m.envMap = sky;
  m.envMapIntensity = 0.78; // soya quyoshdan aniq ajralib tursin
  return m;
}

// Ko'chadagi sirt yap-yangi turmaydi: [katta dog'lar, pastdagi loy sachrashi, tik yomg'ir izi]
const WORN = {
  suvoq: [0.17, 0.42, 0.13], gisht: [0.2, 0.3, 0.12], beton: [0.3, 0.3, 0.12], tosh: [0.2, 0.25, 0.05],
  asfalt: [0.42, 0, 0], trotuar: [0.34, 0, 0], profnastil: [0.2, 0, 0.12], shifer: [0.42, 0, 0.25], metcher: [0.18, 0, 0.1],
};
/** Quyosh va yomg'ir izi. Joyi dunyo koordinatasidan olinadi, shuning uchun tekstura takrori ham bilinmaydi. */
function weather(m, [blot, mud, rain]) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vWorn;\nvoid main() {')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vWorn = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vWorn;
      float wornH(vec2 p) { p = fract(p * vec2(0.1031, 0.1097)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float wornN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(wornH(i), wornH(i + vec2(1, 0)), f.x), mix(wornH(i + vec2(0, 1)), wornH(i + vec2(1, 1)), f.x), f.y); }
      float wornF(vec2 p) { return ${PHONE ? 'wornN(p * 1.3)' : 'wornN(p) * 0.5 + wornN(p * 2.3 + 7.1) * 0.3 + wornN(p * 5.9 + 3.7) * 0.2'}; }
      void main() {`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      {
        vec3 fn = normalize(cross(dFdx(vWorn), dFdy(vWorn)) + 1e-9);
        float up = abs(fn.y);
        float along = abs(fn.x) > abs(fn.z) ? vWorn.z : vWorn.x;
        vec2 q = up > 0.7 ? vWorn.xz : vec2(along, vWorn.y + floor(vWorn.x + vWorn.z) * 0.0);
        diffuseColor.rgb *= 1.0 + (wornF(q * 0.55 + 40.0) - 0.5) * 2.0 * ${blot.toFixed(3)};
        if (up < 0.3) {
          float streak = smoothstep(0.52, 0.85, ${PHONE ? 'wornN(vec2(along * 7.0, vWorn.y * 0.3)) * 0.9' : 'wornN(vec2(along * 5.5, vWorn.y * 0.28)) * 0.7 + wornN(vec2(along * 17.0, vWorn.y * 0.5)) * 0.3'});
          diffuseColor.rgb *= 1.0 - streak * ${rain.toFixed(3)};
          float h = 0.16 + 0.42 * wornF(vec2(along * 1.7, 3.0));
          float low = (1.0 - smoothstep(0.0, h, vWorn.y)) * ${PHONE ? '0.8' : '(0.6 + 0.4 * wornN(vec2(along, vWorn.y) * 14.0))'};
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.52, 0.45, 0.37), low * ${(mud * 1.6).toFixed(3)});
        }
      }`)
      // Soyadagi yuzaga faqat ko'k osmon emas, yerdan qaytgan iliq nur ham tushadi
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      {
        float down = 0.5 - 0.5 * normalize(cross(dFdx(vWorn), dFdy(vWorn)) + 1e-9).y * (gl_FrontFacing ? 1.0 : -1.0);
        float lum = dot(irradiance, vec3(0.2126, 0.7152, 0.0722));
        irradiance = mix(irradiance, lum * vec3(1.1, 1.0, 0.86), clamp(down * 1.5, 0.0, 0.9));
      }`);
  };
  m.customProgramCacheKey = () => `worn${blot}|${mud}|${rain}`;
}

/** Bir xil rang va tekstura uchun bitta material ishlatiladi. */
export function mat(color, {
  map = null, rough = null, metal = 0, glow = 0, double = false, yard = false, grain = true, vary = false,
} = {}) {
  const key = [color, map, rough, metal, glow, double, yard, grain, vary].join('|');
  if (!cache.has(key)) {
    const m = new MeshStandardMaterial({ color, roughness: rough ?? (map ? 1 : 0.6), metalness: metal });
    if (map) {
      Object.assign(m, photos(map));
      m.color.multiplyScalar(1 / LEVEL);
      m.normalScale.setScalar(PHOTOS[map][1]);
      m.userData.metres = true; // UV metrda bo'lishi kerak
      m.userData.grain = grain;
    }
    if (vary) {
      // Katta maydonda tekstura takrori bilinmasin: yirik dog'lar qo'shiladi.
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          float big = texture2D(map, vMapUv * 0.043).g * 0.6 + texture2D(map, vMapUv.yx * 0.171 + 0.3).g * 0.4;
          diffuseColor.rgb *= clamp(0.1 + big * 1.8, 0.45, 1.7);`);
      };
      m.customProgramCacheKey = () => 'vary';
    }
    if (yard && (WORN[map] || (!map && !metal && !glow))) weather(m, WORN[map] ?? [0.05, 0.1, 0]);
    if (glow) {
      m.emissive.set(color);
      m.emissiveIntensity = glow;
    }
    if (double) m.side = DoubleSide;
    if (yard) outside(m);
    cache.set(key, m);
  }
  return cache.get(key);
}

export const wood = (c, o) => mat(c, { map: 'yogoch', ...o });
export const cloth = (c, o) => mat(c, { map: 'mato', ...o });
export const chrome = (yard = false) => mat('#d5d8da', { rough: 0.16, metal: 1, yard });
/** Kran va dush metalli: butun uyda bitta material, rangi joyida almashadi. */
const tapMat = new MeshStandardMaterial({ color: '#d5d8da', roughness: 0.14, metalness: 1 });
export const tap = () => tapMat;
export function setTap({ color, rough, metal }) {
  tapMat.color.set(color);
  tapMat.roughness = rough;
  tapMat.metalness = metal;
}
export const mirror = () => Object.assign(mat('#f2f5f5', { rough: 0.015, metal: 1 }), { userData: { mirror: true } });
export const ceramic = (c = '#ffffff') => mat(c, { rough: 0.08 });

// ---------- Oyna ----------

export const glassUniform = { value: 0.3 }; // tik qaralganda qancha aks etadi
let glassMat = null;
/** Deraza oynasi: qiya qaralsa ko'proq aks etadi, xuddi haqiqiydagidek. */
export function glass() {
  if (!glassMat) {
    glassMat = outside(new MeshStandardMaterial({ color: '#dfeaee', roughness: 0.02, metalness: 1, transparent: true, depthWrite: false }));
    glassMat.onBeforeCompile = (s) => {
      s.uniforms.glassBase = glassUniform;
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', 'uniform float glassBase;\nvoid main() {')
        .replace('#include <opaque_fragment>', `
          diffuseColor.a = mix(glassBase, 1.0, pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 4.0));
          #include <opaque_fragment>`);
    };
  }
  return glassMat;
}

// ---------- Skaner qilingan modellar ----------

const painted = new Map();
/**
 * Modelning o'z materiali. tint berilsa: {color, light} - rangi almashtiriladi.
 * light: faqat och joyi (mato) bo'yaladi, yog'och qismi o'z holicha qoladi.
 */
export function scanned(source, { tint = null, yard = false } = {}) {
  const key = [source.uuid, tint?.color, yard].join('|');
  if (!painted.has(key)) {
    const m = source.clone();
    if (m.alphaTest) m.alphaTest = 0.4;
    if (tint) {
      m.userData.tone = tint.color;
      const c = new Color(tint.color);
      const light = tint.light ? 'smoothstep(0.1, 0.32, g)' : '1.0';
      m.onBeforeCompile = (s) => {
        s.uniforms.tint = { value: c };
        s.fragmentShader = s.fragmentShader
          .replace('void main() {', 'uniform vec3 tint;\nvoid main() {')
          .replace('#include <map_fragment>', `#include <map_fragment>
            { float g = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
              diffuseColor.rgb = mix(diffuseColor.rgb, tint * g / ${tint.mean.toFixed(3)}, ${light}); }`);
      };
      m.customProgramCacheKey = () => `tint${light}${tint.mean}`;
    }
    if (yard) outside(m);
    painted.set(key, m);
  }
  return painted.get(key);
}

// ---------- Gilam naqshi ----------

const rugs = new Map();
/** Turkiy uslubdagi gilam: hoshiya va turunjlar. Rasm butun gilamga yoyiladi. */
export function rugMat(w, d, color) {
  const key = `${w}|${d}|${color}`;
  if (!rugs.has(key)) {
    const S = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = S;
    canvas.height = Math.round((S * d) / w);
    const c = canvas.getContext('2d');
    const k = S / w; // bir metr necha piksel
    const H = canvas.height;
    const tone = (v) => `#${new Color(color).multiplyScalar(v).getHexString()}`;
    const cream = '#d9c7a0';
    const navy = '#1f2b44';
    const box = (inset, fill) => {
      c.fillStyle = fill;
      c.fillRect(inset * k, inset * k, S - 2 * inset * k, H - 2 * inset * k);
    };
    const gul = (x, y, r, a, b, e) => {
      for (const [f, fill] of [[1, a], [0.82, b], [0.55, e], [0.3, a], [0.14, b]]) {
        c.fillStyle = fill;
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const t = (i * Math.PI) / 4 + Math.PI / 8;
          c.lineTo(x + Math.cos(t) * r * f, y + Math.sin(t) * r * f * 0.82);
        }
        c.fill();
      }
      c.fillStyle = b;
      for (let i = 0; i < 4; i++) {
        const t = (i * Math.PI) / 2 + Math.PI / 4;
        c.fillRect(x + Math.cos(t) * r * 0.66 - r * 0.05, y + Math.sin(t) * r * 0.55 - r * 0.05, r * 0.1, r * 0.1);
      }
    };
    box(0, tone(0.35));
    box(0.05, cream);
    box(0.065, navy);
    box(0.28, cream);
    box(0.295, tone(0.55));
    box(0.33, tone(0.8));
    const band = (n, len, at) => {
      for (let i = 0; i < n; i++) at(((i + 0.5) / n) * len);
    };
    const nx = Math.round((w - 0.35) / 0.2);
    const ny = Math.round((d - 0.35) / 0.2);
    for (const y of [0.172, d - 0.172]) band(nx, w - 0.35, (x) => gul((x + 0.175) * k, y * k, 0.078 * k, cream, tone(0.8), navy));
    for (const x of [0.172, w - 0.172]) band(ny, d - 0.35, (y) => gul(x * k, (y + 0.175) * k, 0.078 * k, cream, tone(0.8), navy));
    const cols = Math.max(2, Math.round((w - 0.7) / 0.42));
    const rows = Math.max(1, Math.round((d - 0.7) / 0.36));
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const x = (0.35 + ((i + 0.5) / cols) * (w - 0.7)) * k;
        const y = (0.35 + ((j + 0.5) / rows) * (d - 0.7)) * k;
        gul(x, y, 0.15 * k, cream, navy, tone(0.6));
        if (i < cols - 1 && j < rows - 1) gul(x + ((w - 0.7) / cols / 2) * k, y + ((d - 0.7) / rows / 2) * k, 0.05 * k, navy, cream, tone(0.6));
      }
    }
    // Ip tolalari: ranglar bir tekis bo'lmaydi.
    const rnd = random(12);
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(255,240,215,0.07)' : 'rgba(0,0,0,0.1)';
      c.fillRect(rnd() * S, rnd() * H, 2 + rnd() * 9, 1.5);
    }
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
    t.repeat.set(1 / w, 1 / d);
    t.offset.set(0.5, 0.5);
    t.anisotropy = 8;
    const m = new MeshStandardMaterial({ map: t, normalMap: photos('jun').normalMap, roughness: 1 });
    m.normalScale.setScalar(1.6);
    m.userData.metres = true;
    m.userData.flat = true; // UV markazdan, siljitilmaydi
    rugs.set(key, m);
  }
  return rugs.get(key);
}
