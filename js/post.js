// Suratga o'xshatish: burchaklardagi soya (AO), osmon, xona ichidagi qaytgan yorug'lik va kamera ekspozitsiyasi.
import {
  WebGLRenderTarget, WebGLCubeRenderTarget, CubeCamera, PMREMGenerator, DepthTexture, ShaderMaterial, Mesh, PlaneGeometry,
  SphereGeometry, OrthographicCamera, Scene, Vector2, Vector3, Matrix4, HalfFloatType, UnsignedIntType, BackSide, NoToneMapping, ShaderChunk, ShaderLib,
} from '../vendor/three.js';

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
  uniform float radius;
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
    float noise = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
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
  varying vec2 vUv;
  uniform sampler2D color, ao, depth;
  uniform float strength, near, far, contrast;
  uniform vec3 haze, balance;
  uniform vec2 texel;
  uniform float sharp, edge;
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
    // Uzoqdagi narsalar havoda xiralashadi, ufq osmonga singib ketadi.
    float d = texture2D(depth, vUv).r;
    float away = near * far / (far - (far - near) * d);
    if (d < 1.0) c = mix(c, haze, 1.0 - exp(-max(0.0, away - 60.0) / 850.0));
    gl_FragColor = vec4(c * balance, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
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
  const fine = target(4);
  const quick = target(0);
  const quickSmooth = target(4);
  const a = new WebGLRenderTarget(4, 4, { type: HalfFloatType, depthBuffer: false });
  const b = a.clone();
  const ao = pass(AO, { depth: { value: null }, proj: { value: new Matrix4() }, inv: { value: new Matrix4() }, size: { value: new Vector2() }, radius: { value: 0.6 } });
  const blur = pass(BLUR, { ao: { value: null }, dir: { value: new Vector2() } });
  const final = pass(FINAL, {
    color: { value: null }, ao: { value: a.texture }, depth: { value: null }, near: { value: 0.1 }, far: { value: 100 }, strength: { value: 1 }, contrast: { value: 0.9 }, haze: { value: new Vector3(1.0, 1.28, 1.5) }, balance: { value: new Vector3(1, 1, 1) }, texel: { value: new Vector2() }, sharp: { value: 0 }, edge: { value: 0.22 },
  }, { toneMapped: true });
  const run = (material, to) => {
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(screen, flat);
  };
  let soft = 1;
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
    render(scene, camera, { scale = 1, shade = true, moving = false, smooth = true, edge = 0.22 } = {}) {
      renderer.getDrawingBufferSize(size);
      const main = moving ? (smooth ? quickSmooth : quick) : fine;
      const [W, H] = [Math.max(2, Math.round(size.x * scale)), Math.max(2, Math.round(size.y * scale))];
      if (main.width !== W || main.height !== H) main.setSize(W, H);
      renderer.setRenderTarget(main);
      renderer.render(scene, camera);
      if (shade) {
        const [w, h] = [Math.ceil(W / 1.5), Math.ceil(H / 1.5)];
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
      u.near.value = camera.near;
      u.far.value = camera.far;
      u.strength.value = shade ? soft : 0;
      u.texel.value.set(1 / W, 1 / H);
      u.sharp.value = scale < 1 ? 0.6 : 0;
      run(final, null);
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
  const px = new Uint16Array(SIDE * 4 * 4);
  const spare = [];
  let dark = null;
  const place = (position) => {
    eye.position.copy(position);
    eye.updateMatrixWorld(true);
  };
  const face = (i) => {
    const again = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false; // soya asosiy kadrda chiziladi
    renderer.setRenderTarget(cube, i);
    renderer.render(scene, eye.children[i]);
    renderer.setRenderTarget(null);
    renderer.shadowMap.needsUpdate = again;
  };
  const gather = () => pmrem.fromCubemap(cube.texture, spare.pop() ?? null);
  /** O'rtacha yorug'lik va o'rtacha rang. */
  const level = () => {
    const rgb = [0, 0, 0];
    let sum = 0;
    let n = 0;
    for (const f of [0, 1, 4, 5]) {
      for (const y of [30, 50, 70]) {
        renderer.readRenderTargetPixels(cube, 0, y, SIDE, 4, px, f);
        for (let i = 0; i < px.length; i += 32) {
          // Deraza juda yorqin, u o'rtachani buzmasin.
          sum += Math.log(0.0002 + Math.min(4, half(px[i]) * 0.21 + half(px[i + 1]) * 0.72 + half(px[i + 2]) * 0.07));
          for (let j = 0; j < 3; j++) rgb[j] += Math.min(1.5, half(px[i + j]));
          n++;
        }
      }
    }
    return { level: Math.exp(sum / n), rgb: rgb.map((v) => v / n + 1e-4) };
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
