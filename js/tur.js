// 360 daraja sayr: har xona oldindan chizilgan bitta aylana surat (assets/tur/<id>.webp).
export const ROOMS = [
  { id: 'mehmonxona', name: 'Mehmonxona' },
  { id: 'oshxona', name: 'Oshxona' },
  { id: 'yotoqxona', name: 'Yotoqxona' },
  { id: 'hammom', name: 'Hammom' },
  { id: 'yolak', name: "Yo'lak" },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const VERT = 'attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0.0, 1.0); }';
const FRAG = `
  precision highp float;
  varying vec2 v;
  uniform sampler2D t;
  uniform vec2 lens, turn;
  void main() {
    vec3 d = normalize(vec3(v * lens, 1.0));
    float c = cos(turn.y), s = sin(turn.y);
    d = vec3(d.x, c * d.y + s * d.z, c * d.z - s * d.y);
    float a = atan(d.x, d.z) + turn.x;
    gl_FragColor = vec4(texture2D(t, vec2(fract(a / 6.2831853 + 0.5), 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265)).rgb, 1.0);
  }`;

function start() {
  const canvas = document.getElementById('look');
  const say = document.getElementById('say');
  const nav = document.getElementById('rooms');
  const gl = canvas.getContext('webgl');
  if (!gl) {
    say.textContent = "Bu brauzerda sayr ochilmadi. Chrome'da ochib ko'ring.";
    return;
  }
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
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE);

  let yaw = 0;
  let pitch = -0.06;
  let fov = 1.45;
  let speed = [0, 0];
  let frame = 0;
  let shown = false;
  let hinted = false;
  let wanted = null;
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
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!fingers.size && (speed[0] || speed[1])) ask();
  }
  const ask = () => { if (!frame) frame = requestAnimationFrame(draw); };

  async function open(room) {
    wanted = room.id;
    for (const b of nav.children) b.setAttribute('aria-pressed', String(b.dataset.id === room.id));
    say.textContent = 'Yuklanmoqda…';
    try {
      const img = new Image();
      img.src = `assets/tur/${room.id}.webp`;
      await img.decode();
      if (wanted !== room.id) return; // shu orada boshqa xona tanlandi
      let source = img;
      if (img.width > limit) {
        source = Object.assign(document.createElement('canvas'), { width: limit, height: limit / 2 });
        source.getContext('2d').drawImage(img, 0, 0, limit, limit / 2);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
      [yaw, pitch, speed, shown] = [0, -0.06, [0, 0], true];
      say.textContent = hinted ? '' : 'Atrofga qarash uchun suring';
      history.replaceState(null, '', `#${room.id}`);
      ask();
    } catch {
      if (wanted === room.id) say.textContent = "Xona yuklanmadi. Internetni tekshirib, xona nomini qayta bosing.";
    }
  }

  const touch = () => {
    if (!shown) return;
    hinted = true;
    if (say.textContent.startsWith('Atrofga')) say.textContent = '';
  };
  const zoom = (k) => { fov = clamp(fov * k, 0.6, 1.9); ask(); };
  canvas.addEventListener('pointerdown', (e) => {
    touch();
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
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); touch(); zoom(e.deltaY > 0 ? 1.06 : 0.94); }, { passive: false });
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, 0.03], ArrowDown: [0, -0.03] }[e.key];
    if (step) speed = step;
    else if (e.key === '+' || e.key === '=') zoom(0.9);
    else if (e.key === '-') zoom(1.1);
    else return;
    e.preventDefault();
    touch();
    ask();
  });
  window.addEventListener('resize', ask);

  for (const room of ROOMS) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: room.name });
    b.dataset.id = room.id;
    b.addEventListener('click', () => open(room));
    nav.append(b);
  }
  open(ROOMS.find((r) => `#${r.id}` === location.hash) ?? ROOMS[0]);
}
if (typeof document !== 'undefined') start();
