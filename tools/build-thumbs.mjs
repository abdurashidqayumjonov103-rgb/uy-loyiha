// Buyumlar ro'yxatidagi kichik rasmlar: node tools/build-thumbs.mjs [tur ...]
// Sayt http://localhost:8123 da ochiq turishi va playwright o'rnatilgan bo'lishi kerak.
import fs from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../assets/thumbs/', import.meta.url);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e.message));
await page.goto('http://localhost:8123/tools/');
const thumbs = await page.evaluate(async (only) => {
  const at = (f) => import(`/js/${f}.js`);
  const T = await import('/vendor/three.js');
  const [{ ITEMS }, { buildModel, buildWindow, buildDoor, preload }, { loadSky, settled, setGpu }, { setSky }] = await Promise.all(['catalog', 'models', 'assets', 'materials'].map(at));
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  setGpu(renderer);
  renderer.setSize(400, 300);
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 1.5;
  renderer.shadowMap.enabled = true;
  const { light } = await loadSky();
  const env = new T.PMREMGenerator(renderer).fromEquirectangular(light).texture;
  setSky(env);
  const scene = new T.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.75;
  const sun = new T.DirectionalLight('#ffe9cc', 4);
  sun.position.set(-3, 5, 4);
  scene.add(sun);
  const types = only.length ? only : Object.keys(ITEMS);
  preload(types);
  await settled();
  const cam = new T.PerspectiveCamera(24, 4 / 3, 0.05, 100);
  const flat = document.createElement('canvas');
  flat.width = 400;
  flat.height = 300;
  const g = flat.getContext('2d');
  const result = {};
  const make = async (type) => {
    const { place, w, h, color } = ITEMS[type];
    const m = place === 'window' ? buildWindow({ width: w, height: h, thick: 0.2, type }, '#f4f4f1')
      : place === 'door' ? buildDoor({ width: w, height: h, thick: 0.2, a: 'x', type }, type === 'tekisEshik' ? '#d8d2c6' : '#86684c', 0) : buildModel(type, color);
    scene.add(m);
    const box = new T.Box3().setFromObject(m);
    const mid = box.getCenter(new T.Vector3());
    const dir = new T.Vector3(...(ITEMS[type].place === 'wall' ? [0.35, 0.18, 1] : ITEMS[type].h < 0.05 ? [0.3, 1.1, 1] : [0.62, 0.48, 1])).normalize();
    // Hamma burchagi kadrga sig'adigan eng yaqin masofa.
    let r = 0.2;
    for (;; r *= 1.03) {
      cam.position.copy(mid).addScaledVector(dir, r);
      cam.lookAt(mid);
      cam.updateMatrixWorld();
      const inside = [0, 1, 2, 3, 4, 5, 6, 7].every((i) => {
        const p = new T.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(cam);
        return Math.abs(p.x) < 0.93 && Math.abs(p.y) < 0.9 && p.z < 1;
      });
      if (inside) break;
    }
    renderer.render(scene, cam);
    const bg = g.createLinearGradient(0, 0, 0, 300);
    bg.addColorStop(0, '#f3f3f1');
    bg.addColorStop(1, '#dddcd8');
    g.fillStyle = bg;
    g.fillRect(0, 0, 400, 300);
    g.drawImage(renderer.domElement, 0, 0);
    result[type] = flat.toDataURL('image/webp', 0.82);
    scene.remove(m);
  };
  // Birinchi aylanishda teksturalar so'raladi, ikkinchisida tayyor bo'ladi.
  for (const t of types) await make(t);
  await new Promise((r) => setTimeout(r, 4000));
  for (const t of types) await make(t);
  return result;
}, process.argv.slice(2));
for (const [type, url] of Object.entries(thumbs)) fs.writeFileSync(new URL(`${type}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
console.log(Object.keys(thumbs).length, 'ta rasm');
await browser.close();
