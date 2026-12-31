// Suratga o'xshatish: burchaklardagi soya (AO), osmon, xona ichidagi qaytgan yorug'lik va kamera ekspozitsiyasi.
import {
  WebGLRenderTarget, WebGLCubeRenderTarget, CubeCamera, PMREMGenerator, DepthTexture, ShaderMaterial, Mesh, PlaneGeometry,
  SphereGeometry, OrthographicCamera, Scene, Vector2, Vector3, Vector4, Matrix4, Plane, PerspectiveCamera, LinearMipmapLinearFilter, HalfFloatType, UnsignedIntType, BackSide, NoToneMapping, ShaderChunk, ShaderLib,
} from '../vendor/three.js';
import { PHONE } from './device.js';

// Silliqlashda (MSAA) qirradan tashqaridagi nuqta hisoblanib, oq uchqun chiqmasin.
for (const [box, key, name] of [
  [ShaderChunk, 'normal_pars_vertex', 'vec3 vNormal'], [ShaderChunk, 'normal_pars_fragment', 'vec3 vNormal'],
  [ShaderLib.physical, 'vertexShader', 'vec3 vViewPosition'], [ShaderLib.physical, 'fragmentShader', 'vec3 vViewPosition'],
]) box[key] = box[key].replace(`varying ${name}`, `centroid varying ${name}`);

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const AO = `
  varying vec2 vUv;
  uniform sampler2D depth;
  uniform mat4 proj, inv;
  uniform vec2 size;
  uniform float radius, shift;
  vec3 at(vec2 uv) {
    vec4 p = inv * vec4(vec3(uv, texture2D(depth, uv).r) * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
  void main() {
    float d = texture2D(depth, vUv).r;
    if (d >= 1.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
    vec3 p = at(vUv);
    vec2 e = 1.0 / size;
    // Normal chuqurlikdan: har o'qda yaqinroq qo'shni olinadi, qirralar toza chiqadi.
    vec3 l = p - at(vUv - vec2(e.x, 0.0)), r = at(vUv + vec2(e.x, 0.0)) - p;
    vec3 b = p - at(vUv - vec2(0.0, e.y)), t = at(vUv + vec2(0.0, e.y)) - p;
    vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(b.z) < abs(t.z) ? b : t));
    float noise = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)) + shift));
    float reach = min(radius * proj[1][1] * 0.5 / -p.z, 0.22);
    float sum = 0.0;
    for (int i = 0; i < 20; i++) {
      float k = (float(i) + noise) / 20.0;
      float a = (float(i) + noise) * 2.39996;
      vec2 o = vec2(cos(a) * size.y / size.x, sin(a)) * reach * (0.04 + 0.96 * k * k);
      vec3 v = at(clamp(vUv + o, 0.001, 0.999)) - p;
      float len2 = dot(v, v);
      float len = sqrt(len2) + 1e-5;
      float fall = max(0.0, 1.0 - len2 / (radius * radius));
      sum += fall * max(0.0, dot(n, v) / len - 0.06 - 0.004 * -p.z / len * 0.2);
    }
    gl_FragColor = vec4(clamp(1.0 - sum / 20.0 * 2.4, 0.0, 1.0), -p.z / 100.0, 0.0, 1.0);
  }`;

const BLUR = `
  varying vec2 vUv;
  uniform sampler2D ao;
  uniform vec2 dir;
  void main() {
    vec2 c = texture2D(ao, vUv).rg;
    float sum = c.r, w = 1.0;
    for (int i = -4; i <= 4; i++) {
      if (i == 0) continue;
      vec2 s = texture2D(ao, vUv + dir * float(i)).rg;
      float k = exp(-float(i * i) / 10.0) * step(abs(s.g - c.g), 0.012 * c.g + 0.0004);
      sum += s.r * k;
      w += k;
    }
    gl_FragColor = vec4(sum / w, c.g, 0.0, 1.0);
  }`;

const FINAL = `
  #define TAPS ${PHONE ? 4 : 10}
  #include <tonemapping_pars_fragment>
  varying vec2 vUv;
  uniform sampler2D color, ao, depth;
  uniform float strength, near, far, contrast;
  uniform vec3 haze, balance;
  uniform vec2 texel;
  uniform float sharp, edge, shift;
  // Poldagi aks: xona pol ostidan qaragandek alohida chizilgan
  uniform sampler2D mirror;
  uniform mat4 world, mirrorAt;
  uniform vec4 gloss; // x - pol balandligi, y - kuchi, z - xiraligi, w - yoqilgan
  uniform vec3 eye;
  uniform sampler2D looking;
  uniform mat4 lookingAt;
  uniform vec3 paneLo, paneHi;
  uniform float pane;
  uniform vec4 walls; // uy chegarasi: x, z kichik va katta
  uniform float indoors;
  vec3 place(vec2 uv, float z) {
    vec4 p = world * vec4(vec3(uv, z) * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
  void main() {
    vec3 c = texture2D(color, vUv).rgb;
    if (sharp > 0.0) {
      // Kichikroq chizilgan kadr kattalashtirilganda qirralar tiniqlashtiriladi, qo'shnilar chegarasidan chiqmaydi.
      vec3 n = texture2D(color, vUv + vec2(0.0, texel.y)).rgb, s = texture2D(color, vUv - vec2(0.0, texel.y)).rgb;
      vec3 e = texture2D(color, vUv + vec2(texel.x, 0.0)).rgb, w = texture2D(color, vUv - vec2(texel.x, 0.0)).rgb;
      vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
      c = clamp(c + (c - (n + s + e + w) * 0.25) * sharp, lo, hi);
    }
    float a = strength > 0.0 ? mix(1.0, texture2D(ao, vUv).r, strength) : 0.97;
    // Soyada rang yo'qolmaydi: och sirtlarda soya yumshoqroq.
    vec3 albedo = clamp(c / (max(max(c.r, c.g), c.b) + 1e-4), 0.0, 1.0) * 0.55;
    vec3 k = max(vec3(a), ((a * (2.0404 * albedo - 0.3324) - (4.7951 * albedo - 0.6417)) * a + (2.7552 * albedo + 0.6903)) * a);
    c *= k;
    vec3 p = place(vUv, texture2D(depth, vUv).r);
    if (indoors > 0.0 && (p.x < walls.x || p.z < walls.y || p.x > walls.z || p.z > walls.w)) c *= 2.6;
    if (pane > 0.0 && all(greaterThan(p, paneLo)) && all(lessThan(p, paneHi))) {
      vec4 q = lookingAt * vec4(p, 1.0);
      c = textureLod(looking, q.xy / q.w, 0.0).rgb * vec3(0.93, 0.95, 0.94);
    }
    if (gloss.w > 0.0) {
      if (abs(p.y - gloss.x) < 0.007) {
        vec3 to = normalize(eye - p);
        float f = (0.035 + 0.75 * pow(1.0 - clamp(to.y, 0.0, 1.0), 4.0)) * gloss.y;
        vec4 q = mirrorAt * vec4(p.x, gloss.x, p.z, 1.0);
        vec2 at = q.xy / q.w;
        // Pol g'adir-budir: yog'och tomirlari bo'ylab aks sinadi, uzoqlashgan sari yoyiladi
        float grain = dot(c, vec3(0.21, 0.72, 0.07));
        float turn = fract(sin(dot(gl_FragCoord.xy + shift * 61.0, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
        vec3 sum = vec3(0.0);
        for (int i = 0; i < TAPS; i++) {
          float a = turn + float(i) * 2.39996, r = sqrt((float(i) + 0.5) / float(TAPS)) * gloss.z;
          sum += min(textureLod(mirror, at + vec2(cos(a) * 0.7, sin(a) * 1.7) * r, 1.0).rgb, vec3(4.0));
        }
        c = c * (1.0 - f) + sum / float(TAPS) * f * (0.75 + 0.5 * smoothstep(0.02, 0.35, grain));
      }
    }
    // Uzoqdagi narsalar havoda xiralashadi, ufq osmonga singib ketadi.
    float d = texture2D(depth, vUv).r;
    float away = near * far / (far - (far - near) * d);
    if (d < 1.0) c = mix(c, haze, 1.0 - exp(-max(0.0, away - 60.0) / 850.0));
    gl_FragColor = vec4(c * balance, 1.0);
    // Tus moslash shu yerda: kadr ekranga emas, sayqallash uchun yig'iladigan joyga ham chiziladi
    gl_FragColor.rgb = AgXToneMapping(gl_FragColor.rgb);
    gl_FragColor = sRGBTransferOETF(gl_FragColor);
    vec2 q = vUv - 0.5;
    vec3 s = gl_FragColor.rgb;
    s = mix(vec3(dot(s, vec3(0.2126, 0.7152, 0.0722))), s, 1.2);
    s = clamp(s, 0.0, 1.0);
    // Kontrast faqat yorug'likka beriladi, aks holda ranglar bo'yalib ketadi.
    float g = dot(s, vec3(0.2126, 0.7152, 0.0722));
    s = clamp(s * mix(1.0, g * (3.0 - 2.0 * g), contrast), 0.0, 1.0);
    gl_FragColor.rgb = s * (1.0 - dot(q, q) * edge);
    gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  }`;

const pass = (fragmentShader, uniforms, extra = {}) => new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });

export function createPipeline(renderer) {
  const size = new Vector2();
  const screen = new Scene();
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(new PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  screen.add(quad);
  const target = (samples) => {
    const t = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples });
    t.depthTexture = new DepthTexture(4, 4, UnsignedIntType);
    return t;
  };
  // Tiniq kadr (to'xtaganda) va tez kadr (harakatda) alohida, har safar qayta yaratilmaydi.
  const fine = target(PHONE ? 2 : 4);
  const quick = target(0);
  const quickSmooth = target(PHONE ? 2 : 4);
  const a = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
  const b = a.clone();
  const ao = pass(AO, { depth: { value: null }, proj: { value: new Matrix4() }, inv: { value: new Matrix4() }, size: { value: new Vector2() }, radius: { value: 0.6 }, shift: { value: 0 } });
  const blur = pass(BLUR, { ao: { value: null }, dir: { value: new Vector2() } });
  const final = pass(FINAL, {
    color: { value: null }, ao: { value: a.texture }, depth: { value: null }, near: { value: 0.1 }, far: { value: 100 }, strength: { value: 1 }, contrast: { value: 0.9 }, haze: { value: new Vector3(1.0, 1.28, 1.5) }, balance: { value: new Vector3(1, 1, 1) }, texel: { value: new Vector2() }, sharp: { value: 0 }, edge: { value: 0.22 }, shift: { value: 0 }, mirror: { value: null }, world: { value: new Matrix4() }, mirrorAt: { value: new Matrix4() }, gloss: { value: new Vector4() }, looking: { value: null }, lookingAt: { value: new Matrix4() }, paneLo: { value: new Vector3() }, paneHi: { value: new Vector3() }, pane: { value: 0 }, walls: { value: new Vector4() }, indoors: { value: 0 }, eye: { value: new Vector3() },
    toneMappingExposure: { value: 1 },
  });
  const run = (material, to) => {
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(screen, flat);
  };
  let soft = 1;

  // ---------- Pol aksi ----------
  const under = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 2, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const twin = new PerspectiveCamera();
  const flip = new Matrix4();
  const plane = new Plane();
  const cut = new Vector4();
  const near = new Vector4();
  const beyond = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: PHONE ? 0 : 4 });
  const UP = new Vector3(0, 1, 0);
  const over = (v, n, at) => v.addScaledVector(n, -2 * (v.dot(n) - at));
  /** Sahnani normal va at bilan berilgan tekislikka nisbatan teskari kameradan chizadi. matrix - natija qayerdan o'qilishi. */
  function reflect(scene, camera, normal, at, scale, target, matrix) {
    const ahead = new Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const top = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    twin.position.copy(over(camera.position.clone(), normal, at));
    twin.up.copy(over(top, normal, 0));
    twin.lookAt(over(ahead, normal, 0).add(twin.position));
    twin.near = camera.near;
    twin.far = camera.far;
    twin.updateMatrixWorld(true);
    twin.projectionMatrix.copy(camera.projectionMatrix);
    flip.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    matrix.copy(flip).multiply(twin.projectionMatrix).multiply(twin.matrixWorldInverse);
    // Tekislik orqasidagi narsalar kadrga tushmasin: yaqin tekislik unga qiyshaytiriladi (Lengyel usuli)
    plane.setComponents(normal.x, normal.y, normal.z, -at - 0.004).applyMatrix4(twin.matrixWorldInverse);
    cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const m = twin.projectionMatrix.elements;
    near.set((Math.sign(cut.x) + m[8]) / m[0], (Math.sign(cut.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]);
    cut.multiplyScalar(2 / cut.dot(near));
    [m[2], m[6], m[10], m[14]] = [cut.x, cut.y, cut.z + 1, cut.w];
    twin.projectionMatrixInverse.copy(twin.projectionMatrix).invert();
    const [w, h] = [Math.max(2, Math.round(size.x * scale)), Math.max(2, Math.round(size.y * scale))];
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    const again = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, twin);
    renderer.shadowMap.needsUpdate = again;
  }

  // ---------- To'xtaganda sayqallash ----------
  // Kadr bir necha marta yarim nuqtaga surib chizilib, o'rtachasi olinadi: qirralar silliq, soyalar yumshoq.
  const pile = [0, 1, 2].map(() => new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false }));
  const add = pass(`
    varying vec2 vUv;
    uniform sampler2D old, fresh;
    uniform float k;
    void main() { gl_FragColor = mix(texture2D(old, vUv), texture2D(fresh, vUv), k); }`, { old: { value: null }, fresh: { value: null }, k: { value: 1 } });
  const HALTON = Array.from({ length: 64 }, (_, i) => [2, 3].map((b) => {
    let [f, r, n] = [1, 0, i + 1];
    while (n > 0) {
      f /= b;
      r += f * (n % b);
      n = Math.floor(n / b);
    }
    return r - 0.5;
  }));
  return {
    /** Kontrast va burchak soyasining kuchi: nuri hisoblangan xonada ikkalasi ham kam kerak. */
    grade(contrast, shade) {
      final.uniforms.contrast.value = contrast;
      soft = shade;
    },
    /** Oq rang muvozanati (chiziqli RGB ko'paytma). */
    balance: final.uniforms.balance.value,
    /** Hamma shaderlarni oldindan tayyorlaydi, birinchi harakatda qotmaydi. */
    async compile(scene, camera) {
      renderer.setRenderTarget(fine);
      const wait = renderer.compileAsync(scene, camera);
      renderer.setRenderTarget(null);
      await Promise.race([wait, new Promise((ok) => { setTimeout(ok, 8000); })]);
    },
    /** scale: ekran aniqligining ulushi. shade: burchak soyalari chizilsinmi. */
    render(scene, camera, { scale = 1, shade = true, moving = false, smooth = true, edge = 0.22, floor = null, glass = null, walls = null, turn = 0 } = {}) {
      renderer.getDrawingBufferSize(size);
      const main = moving ? (smooth ? quickSmooth : quick) : fine;
      const [W, H] = [Math.max(2, Math.round(size.x * scale)), Math.max(2, Math.round(size.y * scale))];
      if (main.width !== W || main.height !== H) main.setSize(W, H);
      const [jx, jy] = turn ? HALTON[turn % 64] : [0, 0];
      if (turn) camera.setViewOffset(W, H, jx, jy, W, H);
      camera.updateMatrixWorld();
      if (floor) reflect(scene, camera, UP, floor.y, floor.scale, under, final.uniforms.mirrorAt.value);
      if (glass) reflect(scene, camera, glass.normal, glass.at, glass.scale, beyond, final.uniforms.lookingAt.value);
      renderer.setRenderTarget(main);
      renderer.render(scene, camera);
      ao.uniforms.shift.value = (turn * 0.618) % 1;
      if (shade) {
        const [w, h] = [Math.ceil(W / (PHONE ? 2.5 : 1.5)), Math.ceil(H / (PHONE ? 2.5 : 1.5))];
        if (a.width !== w || a.height !== h) {
          a.setSize(w, h);
          b.setSize(w, h);
        }
        ao.uniforms.depth.value = main.depthTexture;
        ao.uniforms.proj.value.copy(camera.projectionMatrix);
        ao.uniforms.inv.value.copy(camera.projectionMatrixInverse);
        ao.uniforms.size.value.set(w, h);
        run(ao, a);
        blur.uniforms.ao.value = a.texture;
        blur.uniforms.dir.value.set(1 / w, 0);
        run(blur, b);
        blur.uniforms.ao.value = b.texture;
        blur.uniforms.dir.value.set(0, 1 / h);
        run(blur, a);
      }
      const u = final.uniforms;
      u.color.value = main.texture;
      u.depth.value = main.depthTexture;
      u.edge.value = edge;
      u.toneMappingExposure.value = renderer.toneMappingExposure;
      u.near.value = camera.near;
      u.far.value = camera.far;
      u.strength.value = shade ? soft : 0;
      u.texel.value.set(1 / W, 1 / H);
      u.sharp.value = scale < 1 ? 0.6 : 0;
      u.shift.value = (turn * 0.618) % 1;
      u.gloss.value.set(floor?.y ?? 0, floor?.gloss ?? 0, floor?.blur ?? 0, floor ? 1 : 0);
      u.pane.value = glass ? 1 : 0;
      if (glass) {
        u.looking.value = beyond.texture;
        u.paneLo.value.copy(glass.lo).subScalar(0.004);
        u.paneHi.value.copy(glass.hi).addScalar(0.004);
      }
      u.indoors.value = walls ? 1 : 0;
      if (walls) u.walls.value.set(...walls.lo, ...walls.hi);
      if (floor || glass || walls) {
        u.mirror.value = under.texture;
        u.world.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
        u.eye.value.copy(camera.position);
      }
      if (turn === null || moving) run(final, null);
      else {
        for (const t of pile) if (t.width !== size.x || t.height !== size.y) t.setSize(size.x, size.y);
        run(final, pile[2]);
        add.uniforms.old.value = pile[0].texture;
        add.uniforms.fresh.value = pile[2].texture;
        add.uniforms.k.value = 1 / (turn + 1);
        run(add, pile[1]);
        add.uniforms.fresh.value = pile[1].texture;
        add.uniforms.k.value = 1;
        run(add, null);
        [pile[0], pile[1]] = [pile[1], pile[0]];
      }
      if (turn) camera.clearViewOffset();
    },
  };
}

/** Suratdan olingan osmon gumbazi. */
export function createDome(texture, turn = 0) {
  const m = new ShaderMaterial({
    uniforms: { sky: { value: texture }, turn: { value: turn } },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: `
      varying vec3 vDir;
      uniform sampler2D sky;
      uniform float turn;
      void main() {
        vec3 d = normalize(vDir);
        vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5 + turn, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        vec3 c = textureLod(sky, uv, 0.0).rgb; // choksiz, webp ichida c / (1 + c)
        c = c / max(1.0 - c, 0.02);
        float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
        gl_FragColor = vec4(max(vec3(0.0), mix(vec3(g), c, 1.6)) * vec3(1.55, 1.95, 2.15), 1.0);
      }`,
    side: BackSide,
    depthWrite: false,
  });
  const dome = new Mesh(new SphereGeometry(1, 48, 24), m);
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  return dome;
}

const half = (v) => {
  const e = (v >> 10) & 31;
  const f = v & 1023;
  return (v & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024));
};

const SIDE = 128; // osmon bilan bir xil o'lcham: shaderlar qayta tuzilmaydi

/**
 * Xona nuri: xona o'rtasidan 6 tomonga surat olinadi va shu surat devor hamda mebelni yoritadi.
 * Bir necha marta takrorlanadi, nur devordan devorga qaytadi.
 */
export function createProbe(renderer, scene) {
  const cube = new WebGLCubeRenderTarget(SIDE, { type: HalfFloatType });
  const eye = new CubeCamera(0.05, 300, cube);
  eye.coordinateSystem = renderer.coordinateSystem;
  eye.updateCoordinateSystem();
  const pmrem = new PMREMGenerator(renderer);
  const FROM = 30;
  const ROWS = 44;
  const px = new Uint16Array(SIDE * ROWS * 4);
  let known = null; // o'lchov natijasi: videokartadan o'qish kadrni to'xtatadi, bir suratga bir marta yetadi
  const spare = [];
  let dark = null;
  const place = (position) => {
    eye.position.copy(position);
    eye.updateMatrixWorld(true);
  };
  const face = (i) => {
    const again = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false; // soya asosiy kadrda chiziladi
    known = null;
    renderer.setRenderTarget(cube, i);
    renderer.render(scene, eye.children[i]);
    renderer.setRenderTarget(null);
    renderer.shadowMap.needsUpdate = again;
  };
  const gather = () => pmrem.fromCubemap(cube.texture, spare.pop() ?? null);
  /** O'rtacha yorug'lik va o'rtacha rang. */
  const level = () => {
    if (known) return known;
    const rgb = [0, 0, 0];
    let sum = 0;
    let n = 0;
    for (const f of [0, 1, 4, 5]) {
      renderer.readRenderTargetPixels(cube, 0, FROM, SIDE, ROWS, px, f);
      for (const y of [30, 50, 70]) {
        const start = (y - FROM) * SIDE * 4;
        for (let i = start; i < start + SIDE * 16; i += 32) {
          // Deraza juda yorqin, u o'rtachani buzmasin.
          sum += Math.log(0.0002 + Math.min(4, half(px[i]) * 0.21 + half(px[i + 1]) * 0.72 + half(px[i + 2]) * 0.07));
          for (let j = 0; j < 3; j++) rgb[j] += Math.min(1.5, half(px[i + j]));
          n++;
        }
      }
    }
    known = { level: Math.exp(sum / n), rgb: rgb.map((v) => v / n + 1e-4) };
    return known;
  };
  const free = (target) => { if (target) spare.push(target); };
  return {
    free,
    level,
    /** Birdaniga hisoblaydi. from: avvalgi nur, bo'lsa kam takror yetadi. */
    capture(position, bounces, from = null) {
      dark ??= pmrem.fromScene(new Scene(), 0, 0.1, 10, { size: SIDE });
      place(position);
      let target = from;
      for (let i = 0; i < bounces; i++) {
        scene.environment = (target ?? dark).texture;
        for (let f = 0; f < 6; f++) face(f);
        const next = gather();
        free(target);
        target = next;
      }
      return target;
    },
    /** Bitta tomonini chizadi (0-5). from: shu paytgacha yig'ilgan nur. */
    side(position, i, from) {
      dark ??= pmrem.fromScene(new Scene(), 0, 0.1, 10, { size: SIDE });
      scene.environment = (from ?? dark).texture;
      place(position);
      face(i);
    },
    gather,
  };
}
