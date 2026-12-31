// Aylana (360 daraja) suratni ko'rsatadi: barmoq, sichqoncha va strelkalar bilan qaraladi.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const VERT = 'attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0.0, 1.0); }';
const FRAG = `
  precision highp float;
  varying vec2 v;
  uniform sampler2D t;
  uniform vec2 lens, turn;
  uniform vec2 size;
  vec3 at(vec2 p) { return texture2D(t, vec2(fract(p.x), clamp(p.y, 0.001, 0.999))).rgb; }
  /** Kattalashtirilganda xira chiqmasin: Catmull-Rom va yengil tiniqlash. */
  vec3 clear(vec2 uv) {
    vec2 p = uv * size - 0.5, f = fract(p), c = (floor(p) + 0.5) / size, e = 1.0 / size;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
    vec2 m = w1 + w2, a = c - e, b = c + e * w2 / m, d = c + 2.0 * e;
    vec3 s = at(vec2(b.x, a.y)) * m.x * w0.y + at(vec2(a.x, b.y)) * w0.x * m.y + at(b) * m.x * m.y + at(vec2(d.x, b.y)) * w3.x * m.y + at(vec2(b.x, d.y)) * m.x * w3.y;
    s /= m.x * w0.y + w0.x * m.y + m.x * m.y + w3.x * m.y + m.x * w3.y;
    vec3 soft = (at(uv + vec2(e.x, 0.0) * 1.3) + at(uv - vec2(e.x, 0.0) * 1.3) + at(uv + vec2(0.0, e.y) * 1.3) + at(uv - vec2(0.0, e.y) * 1.3)) * 0.25;
    return clamp(s + clamp((s - soft) * 0.4, -0.05, 0.05), 0.0, 1.0);
  }
  uniform sampler2D p0, p1, p2, p3, p4, p5;
  uniform float on[6];
  uniform vec2 half_;
  /** Tiniqlangan bo'lak: i-tomonga qarab olingan oddiy surat. a - og'irligi, chetlarida so'nadi. */
  vec4 part(sampler2D p, float i, float ready, vec3 d) {
    if (ready <= 0.0) return vec4(0.0);
    float a = i * 1.04719755, c = cos(a), s = sin(a);
    vec3 q = vec3(d.x * c - d.z * s, d.y, d.x * s + d.z * c);
    if (q.z < 0.2) return vec4(0.0);
    vec2 at = q.xy / q.z / half_;
    vec2 edge = 1.0 - abs(at);
    if (edge.x <= 0.0 || edge.y <= 0.0) return vec4(0.0);
    return vec4(texture2D(p, vec2(at.x * 0.5 + 0.5, 0.5 - at.y * 0.5)).rgb, 1.0) * ready * smoothstep(0.0, 0.13, edge.x) * smoothstep(0.0, 0.22, edge.y);
  }
  void main() {
    vec3 d = normalize(vec3(v * lens, 1.0));
    float c = cos(turn.y), s = sin(turn.y);
    d = vec3(d.x, c * d.y + s * d.z, c * d.z - s * d.y);
    float a = atan(d.x, d.z) + turn.x;
    vec3 base = clear(vec2(fract(a / 6.2831853 + 0.5), 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265));
    vec3 w = vec3(sin(a) * length(d.xz), d.y, cos(a) * length(d.xz));
    vec4 sum = part(p0, 0.0, on[0], w) + part(p1, 1.0, on[1], w) + part(p2, 2.0, on[2], w) + part(p3, 3.0, on[3], w) + part(p4, 4.0, on[4], w) + part(p5, 5.0, on[5], w);
    gl_FragColor = vec4(mix(base, sum.rgb / max(sum.a, 1e-4), min(1.0, sum.a)), 1.0);
  }`;


/** Tiniqlanadigan bo'lak: eni 74 daraja, oltitasi xonani aylanib chiqadi. */
export const PART = { w: 1408, h: 1088, tan: Math.tan((37 * Math.PI) / 180) };

/** canvas ustida aylana surat. onTouch - odam birinchi marta tegdi. WebGL bo'lmasa null. */
export function createSphere(canvas, onTouch = () => {}) {
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  const lens = gl.getUniformLocation(program, 'lens');
  const turn = gl.getUniformLocation(program, 'turn');
  const PARTS = 6;
  const textures = Array.from({ length: PARTS + 1 }, (_, i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
    gl.uniform1i(gl.getUniformLocation(program, i ? `p${i - 1}` : 't'), i);
    return t;
  });
  const onAt = gl.getUniformLocation(program, 'on');
  gl.uniform2f(gl.getUniformLocation(program, 'half_'), PART.tan, (PART.tan * PART.h) / PART.w);
  const parts = new Float32Array(PARTS); // 0 - yo'q, 1 - to'liq ko'rinadi
  const goal = new Float32Array(PARTS);
  const put = (i, image) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, textures[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  };
  for (let i = 0; i <= PARTS; i++) for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.texParameteri(gl.TEXTURE_2D, k, x);
  }
  const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const size = gl.getUniformLocation(program, 'size');

  let yaw = 0;
  let pitch = -0.06;
  let fov = 1.45;
  let speed = [0, 0];
  let frame = 0;
  let shown = false;
  const fingers = new Map();
  let gap = 0;

  function draw() {
    frame = 0;
    if (!shown) return;
    const k = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * k);
    const h = Math.round(canvas.clientHeight * k);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    if (!fingers.size) {
      yaw += speed[0];
      pitch += speed[1];
      speed = speed.map((x) => (Math.abs(x) < 1e-4 ? 0 : x * 0.92));
    }
    pitch = clamp(pitch, -1.35, 1.35);
    const y = Math.tan(fov / 2) / Math.max(w, h);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(lens, y * w, y * h);
    gl.uniform2f(turn, yaw, pitch);
    let fading = false;
    for (let i = 0; i < PARTS; i++) {
      if (parts[i] < goal[i]) parts[i] = Math.min(goal[i], parts[i] + 0.06);
      fading ||= parts[i] < goal[i];
    }
    gl.uniform1fv(onAt, parts);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (fading || (!fingers.size && (speed[0] || speed[1]))) ask();
  }
  const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };

  const zoom = (k) => { fov = clamp(fov * k, 0.6, 1.9); ask(); };
  canvas.addEventListener('pointerdown', (e) => {
    onTouch();
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    gap = 0;
    speed = [0, 0];
  });
  canvas.addEventListener('pointermove', (e) => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    if (fingers.size === 1) {
      const k = fov / Math.max(canvas.clientWidth, canvas.clientHeight);
      speed = [(old[0] - e.clientX) * k, (e.clientY - old[1]) * k];
      yaw += speed[0];
      pitch += speed[1];
    }
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()];
      const now = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap && now) zoom(gap / now);
      gap = now;
      speed = [0, 0];
    }
    ask();
  });
  const lift = (e) => { fingers.delete(e.pointerId); gap = 0; ask(); };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); onTouch(); zoom(e.deltaY > 0 ? 1.06 : 0.94); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, 0.03], ArrowDown: [0, -0.03] }[e.key];
    if (step) speed = step;
    else if (e.key === '+' || e.key === '=') zoom(0.9);
    else if (e.key === '-') zoom(1.1);
    else return;
    e.preventDefault();
    onTouch();
    ask();
  });
  window.addEventListener('resize', ask);

  return {
    /** Suratni qo'yadi va shu tomonga qaraydi. */
    set(source, to = 0, down = -0.06) {
      let image = source;
      if (image.width > limit) {
        image = Object.assign(document.createElement('canvas'), { width: limit, height: limit / 2 });
        image.getContext('2d').drawImage(source, 0, 0, limit, limit / 2);
      }
      put(0, image);
      parts.fill(0);
      goal.fill(0);
      gl.uniform2f(size, image.width, image.height);
      [yaw, pitch, speed, shown] = [to, down, [0, 0], true];
      ask();
    },
    /** i-bo'lakning tiniq surati tayyor: asta ustiga chiqadi. */
    detail(i, image, at = 0) {
      put(i + 1, image);
      parts[i] = at;
      goal[i] = 1;
      ask();
    },
    /** Hozir ko'rinib turgan bo'laklar, o'rtadagisi birinchi. */
    looking() {
      const wide = Math.atan((Math.tan(fov / 2) * canvas.clientWidth) / Math.max(canvas.clientWidth, canvas.clientHeight));
      return Array.from({ length: PARTS }, (_, i) => {
        const d = yaw - (i * Math.PI) / 3;
        return { i, off: Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) };
      }).filter((p) => p.off < wide + 0.35 && Math.abs(pitch) < 0.75).sort((a, b) => a.off - b.off).map((p) => p.i);
    },
    still: () => shown && !fingers.size && !speed[0] && !speed[1],
    redraw: ask,
  };
}

// ---------- Aylana surat tayyorlash ----------

/** Kub tomonlari: old, o'ng, orqa, chap, tepa, past. */
export const CUBE = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];

/** Oltita kvadrat kadrni (RGBA) bitta 2:1 aylana suratga yoyadi. O'rtasi - oldinga (-z). */
export function sample(faces, side, lon, lat) {
  const [x, y, z] = [Math.sin(lon) * Math.cos(lat), Math.sin(lat), -Math.cos(lon) * Math.cos(lat)];
  const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  let f, u, v, d;
  if (ay >= ax && ay >= az) [f, u, v, d] = y > 0 ? [4, x, z, ay] : [5, x, -z, ay];
  else if (az >= ax) [f, u, v, d] = z < 0 ? [0, x, y, az] : [2, -x, y, az];
  else [f, u, v, d] = x > 0 ? [1, z, y, ax] : [3, -z, y, ax];
  const px = clamp(Math.floor(((u / d + 1) / 2) * side), 0, side - 1);
  const py = clamp(Math.floor(((1 - v / d) / 2) * side), 0, side - 1);
  return [f, (py * side + px) * 4];
}
export function unwrap(faces, side, width) {
  const height = width / 2;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const c = canvas.getContext('2d');
  const out = c.createImageData(width, height);
  for (let j = 0; j < height; j++) {
    const lat = (0.5 - (j + 0.5) / height) * Math.PI;
    for (let i = 0; i < width; i++) {
      const [f, at] = sample(faces, side, ((i + 0.5) / width - 0.5) * 2 * Math.PI, lat);
      const o = (j * width + i) * 4;
      for (let a = 0; a < 3; a++) out.data[o + a] = faces[f][at + a];
      out.data[o + 3] = 255;
    }
  }
  c.putImageData(out, 0, 0);
  return canvas;
}

/** Eng bo'sh ustun: aylananing cheti shu yerga keltiriladi, chok stol yoki eshik ustiga tushmaydi. */
export function calmColumn({ data, width, height }, wide = 9) {
  const busy = new Float64Array(width);
  for (let i = 0; i < width; i++) {
    const next = (i + 1) % width;
    for (let j = Math.floor(height * 0.2); j < height * 0.85; j++) {
      for (let a = 0; a < 3; a++) busy[i] += Math.abs(data[(j * width + i) * 4 + a] - data[(j * width + next) * 4 + a]);
    }
  }
  let best = [Infinity, 0];
  for (let i = 0; i < width; i++) {
    let sum = 0;
    for (let k = -wide; k <= wide; k++) sum += busy[(i + k + width) % width];
    if (sum < best[0]) best = [sum, i];
  }
  return best[1];
}
const copy = (from, w, h) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  c.getContext('2d', { willReadFrequently: true }).drawImage(from, 0, 0, w, h);
  return c;
};
/** Aylanani by ustunga chapga buradi. */
export function roll(canvas, by) {
  const c = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
  const x = c.getContext('2d');
  x.drawImage(canvas, -by, 0);
  x.drawImage(canvas, canvas.width - by, 0);
  return c;
}
/** 3D aylanani AI ga tayyorlaydi: {canvas, turn}, turn - o'rtasi qaysi tomonga qaragani. */
export function prepare(canvas) {
  const small = copy(canvas, 256, 128);
  const column = calmColumn(small.getContext('2d').getImageData(0, 0, 256, 128)) / 256;
  return { canvas: roll(canvas, Math.round(column * canvas.width)), turn: column * 2 * Math.PI };
}

/**
 * AI suratini uyga qaytaradi: devor va mebel rangi 3D dagi rangga yaqinlashadi,
 * chap va o'ng chetining farqi ikki tomonga silliq yoyiladi.
 */
export function finish(photo, source) {
  const [W, H, w, h] = [photo.width, photo.height, 32, 16];
  const canvas = copy(photo, W, H);
  const c = canvas.getContext('2d');
  const img = c.getImageData(0, 0, W, H);
  const { data } = img;
  const pixels = (from) => copy(copy(from, w * 4, h * 4), w, h).getContext('2d').getImageData(0, 0, w, h).data;
  const [want, got] = [pixels(source), pixels(photo)];
  const gain = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    const tone = (p) => {
      const l = p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11 + 8;
      return [0, 1, 2].map((a) => (p[i * 4 + a] + 8) / l);
    };
    const [t, g] = [tone(want), tone(got)];
    for (let a = 0; a < 3; a++) gain[i * 3 + a] = clamp((t[a] / g[a]) ** 0.6, 0.8, 1.25);
  }
  const seam = Math.round(W / 14);
  for (let j = 0; j < H; j++) {
    const gy = clamp(((j + 0.5) / H) * h - 0.5, 0, h - 1.001);
    const [y0, fy] = [Math.floor(gy), gy % 1];
    const edge = [0, 1, 2].map((a) => {
      let d = 0;
      for (let k = 0; k < 4; k++) d += data[(j * W + k) * 4 + a] - data[(j * W + W - 1 - k) * 4 + a];
      return clamp(d / 8, -26, 26);
    });
    for (let i = 0; i < W; i++) {
      const gx = ((i + 0.5) / W) * w - 0.5 + w;
      const [x0, fx] = [Math.floor(gx) % w, gx % 1];
      const x1 = (x0 + 1) % w;
      const o = (j * W + i) * 4;
      const left = i < seam ? 1 - i / seam : 0;
      const right = i >= W - seam ? 1 - (W - 1 - i) / seam : 0;
      for (let a = 0; a < 3; a++) {
        const top = gain[(y0 * w + x0) * 3 + a] * (1 - fx) + gain[(y0 * w + x1) * 3 + a] * fx;
        const low = gain[((y0 + 1) * w + x0) * 3 + a] * (1 - fx) + gain[((y0 + 1) * w + x1) * 3 + a] * fx;
        data[o + a] = (data[o + a] - edge[a] * left + edge[a] * right) * (top * (1 - fy) + low * fy);
      }
    }
  }
  c.putImageData(img, 0, 0);
  return canvas;
}

/** Aylana suratdan i-bo'lakni oddiy surat qilib oladi. */
export function cutPart(photo, i) {
  const [W, H] = [photo.width, photo.height];
  const from = photo.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const canvas = Object.assign(document.createElement('canvas'), { width: PART.w, height: PART.h });
  const c = canvas.getContext('2d');
  const out = c.createImageData(PART.w, PART.h);
  const tall = (PART.tan * PART.h) / PART.w;
  for (let y = 0; y < PART.h; y++) {
    const v = (1 - ((y + 0.5) / PART.h) * 2) * tall;
    for (let x = 0; x < PART.w; x++) {
      const u = (((x + 0.5) / PART.w) * 2 - 1) * PART.tan;
      const px = (((Math.atan(u) + (i * Math.PI) / 3) / (2 * Math.PI) + 0.5 + 1) % 1) * W - 0.5;
      const py = clamp((0.5 - Math.atan(v / Math.hypot(u, 1)) / Math.PI) * H - 0.5, 0, H - 1.001);
      const [x0, y0] = [Math.floor(px), Math.floor(py)];
      const [fx, fy] = [px - x0, py - y0];
      const [l, q] = [(x0 + W) % W, (x0 + 1 + W) % W];
      const o = (y * PART.w + x) * 4;
      for (let a = 0; a < 3; a++) {
        const top = from[(y0 * W + l) * 4 + a] * (1 - fx) + from[(y0 * W + q) * 4 + a] * fx;
        const low = from[((y0 + 1) * W + l) * 4 + a] * (1 - fx) + from[((y0 + 1) * W + q) * 4 + a] * fx;
        out.data[o + a] = top * (1 - fy) + low * fy;
      }
      out.data[o + 3] = 255;
    }
  }
  c.putImageData(out, 0, 0);
  return canvas;
}

/** Tiniqlangan bo'lakning yorug'ligi va rangini asl suratga tenglaydi: bo'laklar orasida chegara bilinmaydi. */
export function matchPart(sharp, soft) {
  const [w, h] = [6, 5]; // yirik to'r: buyum chetlarida rangli dog' chiqmaydi
  const canvas = copy(sharp, PART.w, PART.h);
  const c = canvas.getContext('2d');
  const img = c.getImageData(0, 0, PART.w, PART.h);
  const { data } = img;
  /** Katakning haqiqiy o'rtachasi: brauzer kichraytirganda nuqtalarni tashlab ketmasin. */
  const pixels = (from) => {
    const [W, H] = [w * 16, h * 16];
    const src = copy(copy(from, W * 4, H * 4), W, H).getContext('2d').getImageData(0, 0, W, H).data;
    const out = new Float32Array(w * h * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let a = 0; a < 3; a++) out[((y >> 4) * w + (x >> 4)) * 4 + a] += src[(y * W + x) * 4 + a] / 256;
    return out;
  };
  const [want, got] = [pixels(soft), pixels(sharp)];
  const gain = Float32Array.from({ length: w * h * 3 }, (_, i) => {
    const at = Math.floor(i / 3) * 4 + (i % 3);
    return clamp((want[at] + 14) / (got[at] + 14), 0.72, 1.4);
  });
  for (let y = 0; y < PART.h; y++) {
    const gy = clamp(((y + 0.5) / PART.h) * h - 0.5, 0, h - 1.001);
    const [y0, fy] = [Math.floor(gy), gy % 1];
    for (let x = 0; x < PART.w; x++) {
      const gx = clamp(((x + 0.5) / PART.w) * w - 0.5, 0, w - 1.001);
      const [x0, fx] = [Math.floor(gx), gx % 1];
      const o = (y * PART.w + x) * 4;
      for (let a = 0; a < 3; a++) {
        const k = (gx0, gy0) => gain[(gy0 * w + gx0) * 3 + a];
        data[o + a] *= (k(x0, y0) * (1 - fx) + k(x0 + 1, y0) * fx) * (1 - fy) + (k(x0, y0 + 1) * (1 - fx) + k(x0 + 1, y0 + 1) * fx) * fy;
      }
    }
  }
  c.putImageData(img, 0, 0);
  return canvas;
}
