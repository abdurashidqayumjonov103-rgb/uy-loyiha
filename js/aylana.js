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
    return vec4(texture2D(p, vec2(at.x * 0.5 + 0.5, 0.5 - at.y * 0.5)).rgb, 1.0) * ready * smoothstep(0.05, 0.1, edge.x) * smoothstep(0.0, 0.22, edge.y);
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
  let fov = 1.6;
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

