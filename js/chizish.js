// Bo'sh qog'oz: odam xonani barmog'i bilan tortib chizadi, eshik va romni devorga bosib qo'yadi.
import { USES } from './layout.js';
import { KINDS, EDGE, ZINA, hits, outer, shared, resolve, toDraft, nameOf } from './erkin.js';

const r2 = (v) => Math.round(v * 100) / 100;
const copy = (o) => JSON.parse(JSON.stringify(o));
const n = (v) => String(r2(v));
const m = (v) => (Math.round(v * 10) / 10).toFixed(1);
const LEAST = 0.8; // bundan kichigi xona emas, adashib tegish
const TYPES = ['living', 'kitchen', 'bedroom', 'bathroom', 'hall', 'corridor', 'closet', 'boiler', 'laundry'].map((t) => [t, KINDS[t][0]])
  .concat(Object.entries(USES).map(([use, { name }]) => [`extra:${use}`, name]), [['extra:', "Boshqa xona"]]);
const split = (v) => { const [type, use] = v.split(':'); return use ? { type, use } : { type }; };
const keyOf = (r) => (r.type === 'extra' ? `extra:${r.use ?? ''}` : r.type);

/** Xonaning bitta tomonini suradi. Tegib turgan qo'shnilar joy beradi yoki ergashadi. Bo'lmasa null. */
export function moveEdge(size, rooms, i, side, value) {
  const [p, q, s, t] = side === 'w' || side === 'e' ? ['x', 'w', 'y', 'd'] : ['y', 'd', 'x', 'w'];
  const far = side === 'e' || side === 's';
  const limit = [EDGE, (q === 'w' ? size.w : size.d) - EDGE];
  const to = r2(Math.min(limit[1], Math.max(limit[0], value)));
  const next = copy(rooms);
  const me = next[i];
  const old = far ? me[p] + me[q] : me[p];
  if (me.type === 'stairs') return null;
  const put = (r, atFar, v) => {
    if (atFar) r[q] = r2(v - r[p]);
    else {
      r[q] = r2(r[p] + r[q] - v);
      r[p] = r2(v);
    }
  };
  const grows = far ? to > old : to < old;
  next.forEach((r, k) => {
    if (k === i || r.type === 'stairs') return;
    const touch = Math.abs((far ? r[p] : r[p] + r[q]) - old) < 0.005;
    const cross = r[s] < me[s] + me[t] - 1e-4 && r[s] + r[t] > me[s] + 1e-4;
    const within = r[s] > me[s] - 0.005 && r[s] + r[t] < me[s] + me[t] + 0.005;
    if (touch && cross && (grows || within)) put(r, !far, to);
  });
  put(me, far, to);
  if (next.some((r) => r.w < LEAST || r.d < LEAST) || next.some((r, a) => next.some((o, b) => a < b && hits(r, o)))) return null;
  return next;
}

/** Chizilayotgan to'rtburchakni band xonalargacha qisqartiradi. from - barmoq qo'yilgan nuqta. */
export function trim(box, rooms, from) {
  let b = { ...box };
  for (let round = 0; round < rooms.length + 1; round++) {
    const o = rooms.find((r) => hits(r, b));
    if (!o) return b;
    const cuts = [];
    if (from.x <= o.x + 1e-6) cuts.push({ ...b, w: o.x - b.x });
    if (from.x >= o.x + o.w - 1e-6) cuts.push({ ...b, x: o.x + o.w, w: b.x + b.w - o.x - o.w });
    if (from.y <= o.y + 1e-6) cuts.push({ ...b, d: o.y - b.y });
    if (from.y >= o.y + o.d - 1e-6) cuts.push({ ...b, y: o.y + o.d, d: b.y + b.d - o.y - o.d });
    if (!cuts.length) return null;
    b = cuts.sort((p, q) => q.w * q.d - p.w * p.d)[0];
  }
  return null;
}

/** app: plan(), input(), saved() -> chizma yoki null, keep(draft), apply(draft) -> xato matni yoki null. */
export function createSketch(app) {
  const box = document.createElement('dialog');
  box.className = 'sketch';
  box.setAttribute('aria-label', 'Uyni chizish');
  document.body.append(box);
  let draft;
  let level = 0;
  let tool = 'room';
  let type = 'living';
  let pick = null; // {kind: 'room' | 'door' | 'window', i}
  let past = [];
  let note = '';
  let drag = null;
  let made; // resolve natijasi

  const here = () => draft.floors[level];
  const size = () => ({ w: draft.w, d: draft.d });
  const remember = () => {
    past.push(copy(draft));
    if (past.length > 60) past.shift();
  };
  const changed = (text = '') => {
    note = text;
    app.keep(draft);
    draw();
  };
  const blank = (w, d) => ({ w, d, floors: Array.from({ length: app.input().floors }, () => ({ rooms: [], doors: [], windows: [] })) });

  // ---------- Ko'rinish ----------
  function picture() {
    const { w, d } = size();
    // Kerakli xonalar chizilmaguncha qolgan joy shunchaki bo'sh qog'oz: o'zi qo'yilgan yo'lak va eshiklar chalg'itmaydi
    const early = made.problems.some((p) => p.missing);
    const shown = (o) => !early || !o.auto;
    const cells = made.floors[level].cells.filter(shown);
    const doors = made.floors[level].doors.filter(shown);
    const windows = made.floors[level].windows.filter(shown);
    let grid = '';
    for (let x = 1; x < w - 0.3; x++) grid += `M${n(x)} .3V${n(d - 0.3)}`;
    for (let y = 1; y < d - 0.3; y++) grid += `M.3 ${n(y)}H${n(w - 0.3)}`;
    const wrong = made.problems.filter((p) => p.floor === level && p.at && !(early && /kirib bo'lmaydi|derazasiz|tor bo'sh|juda katta/.test(p.text)));
    const label = (r) => {
      const [iw, id] = [r.w - 0.2, r.d - 0.2];
      const turn = id > iw * 1.6 && iw < 1.9;
      const wide = turn ? id : iw;
      const s = Math.min(0.62, (wide - 0.1) / (r.name.length * 0.62), (turn ? iw : id) / 2.6);
      const [cx, cy] = [r.x + r.w / 2, r.y + r.d / 2];
      return `<g${turn ? ` transform="rotate(-90 ${n(cx)} ${n(cy)})"` : ''}><text x="${n(cx)}" y="${n(cy - s * 0.1)}" font-size="${n(s)}" class="room-name">${r.name}</text><text x="${n(cx)}" y="${n(cy + s)}" font-size="${n(s * 0.85)}">${m(iw)} x ${m(id)}</text></g>`;
    };
    const cut = (o, thick, cls, chosen) => {
      const [bw, bh] = o.dir === 'h' ? [o.width, thick] : [thick, o.width];
      return `<rect x="${n(o.x - bw / 2)}" y="${n(o.y - bh / 2)}" width="${n(bw)}" height="${n(bh)}" class="${cls}${o.auto ? ' auto' : ''}${chosen ? ' chosen' : ''}"/>`;
    };
    const mine = (kind) => (o) => pick?.kind === kind && o.from === pick.i;
    let body = `<rect width="${n(w)}" height="${n(d)}" class="walls"/><rect x=".4" y=".4" width="${n(w - 0.8)}" height="${n(d - 0.8)}" class="paper"/>`;
    body += cells.filter((r) => r.auto).concat(null, cells.filter((r) => !r.auto)).map((r) => (!r ? `<path d="${grid}" class="grid"/>` : `<rect x="${n(r.x)}" y="${n(r.y)}" width="${n(r.w)}" height="${n(r.d)}" class="walls"/><rect x="${n(r.x + 0.1)}" y="${n(r.y + 0.1)}" width="${n(r.w - 0.2)}" height="${n(r.d - 0.2)}" class="room room-${r.type}${r.auto ? ' auto' : ''}"/>`)).join('');
    body += wrong.map(({ at, soft }) => `<rect x="${n(at.x + 0.1)}" y="${n(at.y + 0.1)}" width="${n(Math.max(0.1, at.w - 0.2))}" height="${n(Math.max(0.1, at.d - 0.2))}" class="${soft ? 'warn' : 'wrong'}"/>`).join('');
    body += windows.map((o) => cut(o, 0.4, 'window', mine('window')(o))).join('') + doors.map((o) => cut(o, o.a === 'outside' ? 0.44 : 0.24, `door${o.a === 'outside' ? ' entry' : ''}`, mine('door')(o))).join('');
    body += cells.filter((r) => r.name).map(label).join('');
    const sel = pick?.kind === 'room' && here().rooms[pick.i];
    if (sel) {
      body += `<rect x="${n(sel.x)}" y="${n(sel.y)}" width="${n(sel.w)}" height="${n(sel.d)}" class="chosen-room"/>`;
      if (sel.type !== 'stairs') body += Object.entries(grips(sel)).map(([, [x, y]]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(grip())}" class="grip"/>`).join('');
    }
    if (drag?.box) body += `<rect x="${n(drag.box.x)}" y="${n(drag.box.y)}" width="${n(drag.box.w)}" height="${n(drag.box.d)}" class="fresh"/><text x="${n(drag.box.x + drag.box.w / 2)}" y="${n(drag.box.y + drag.box.d / 2 + 0.2)}" font-size=".6" class="room-name">${m(Math.max(0, drag.box.w - 0.2))} x ${m(Math.max(0, drag.box.d - 0.2))}</text>`;
    if (!here().rooms.length && !drag) {
      const s = Math.min(0.75, w / 17);
      body += ["Barmog'ingizni qog'ozga qo'yib,", 'tortib xona chizing'].map((t, i) => `<text x="${n(w / 2)}" y="${n(d / 2 + i * s * 1.4 - s * 0.3)}" font-size="${n(s)}" class="hint-text">${t}</text>`).join('');
    }
    body += `<text x="${n(w / 2)}" y="-.25" font-size=".55">${m(w)} m</text><text transform="rotate(-90 -.3 ${n(d / 2)})" x="-.3" y="${n(d / 2)}" font-size=".55">${m(d)} m</text><text x="${n(w / 2)}" y="${n(d + 0.75)}" font-size=".55" class="street-text">Ko'cha tomon</text>`;
    return body;
  }
  const svg = () => box.querySelector('svg');
  const unit = () => 1 / (svg()?.getScreenCTM()?.a || 30); // bitta ekran nuqtasi necha metr
  const grip = () => Math.min(0.34, 11 * unit());
  const grips = (r) => ({ w: [r.x, r.y + r.d / 2], e: [r.x + r.w, r.y + r.d / 2], n: [r.x + r.w / 2, r.y], s: [r.x + r.w / 2, r.y + r.d], nw: [r.x, r.y], ne: [r.x + r.w, r.y], sw: [r.x, r.y + r.d], se: [r.x + r.w, r.y + r.d] });
  const stepper = (act, label, value) => `<div class="own-step"><span>${label}</span><button type="button" data-sk="${act}:-1" aria-label="${label}: kamaytirish">−</button><b>${value} m</b><button type="button" data-sk="${act}:1" aria-label="${label}: oshirish">+</button></div>`;

  function bottom() {
    const hard = made.problems.filter((p) => !p.soft);
    const soft = made.problems.filter((p) => p.soft);
    const room = pick?.kind === 'room' && here().rooms[pick.i];
    const open = pick && pick.kind !== 'room' && here()[`${pick.kind}s`][pick.i];
    const tools = room ? `<div class="sk-row"><select data-sk-type aria-label="Xona turi" ${room.type === 'stairs' ? 'disabled' : ''}>${[...TYPES, ...(room.type === 'stairs' ? [['stairs', 'Zina']] : [])].map(([v, name]) => `<option value="${v}" ${v === keyOf(room) ? 'selected' : ''}>${name}</option>`).join('')}</select>
        ${room.type === 'stairs' ? '<button type="button" data-sk="turn">Burish</button>' : ''}<button type="button" class="danger" data-sk="remove">O'chirish</button></div>
        ${room.type === 'stairs' ? '' : `<div class="sk-row">${stepper('roomW', 'Eni', m(room.w - 0.2))}${stepper('roomD', "Bo'yi", m(room.d - 0.2))}</div>`}`
      : open ? `<div class="sk-row"><b>${pick.kind === 'door' ? 'Eshik' : 'Rom'}</b>${stepper('openW', 'Eni', n(open.width))}<button type="button" class="danger" data-sk="remove">O'chirish</button></div>`
        : `<div class="sk-row">${stepper('houseW', 'Uyning eni', m(draft.w))}${stepper('houseD', "Bo'yi", m(draft.d))}</div>`;
    const empty = !draft.floors.some((f) => f.rooms.length);
    const state = note || (empty ? '' : hard.length ? hard[0].text : soft.length ? soft[0].text : "Hammasi joyida, uyni yasasa bo'ladi.");
    return `${tools}<p class="sk-note ${note || empty ? '' : hard.length ? 'bad' : soft.length ? 'warn' : 'fine'}" role="status">${state}${!note && !empty && hard.length > 1 ? ` <small>Yana ${hard.length - 1} ta.</small>` : ''}</p>
      <div class="sk-row"><button type="button" data-sk="undo" ${past.length ? '' : 'disabled'}>Bekor qilish</button><button type="button" data-sk="${empty ? 'copy' : 'clear'}">${empty ? 'Tayyor rejadan boshlash' : 'Tozalash'}</button><button type="button" class="main" data-sk="build">3D uyga aylantirish</button></div>`;
  }
  function draw() {
    made = resolve(draft);
    const { w, d } = size();
    const chips = tool === 'room' ? [...TYPES, ...(draft.floors.length > 1 && !level ? [['stairs', 'Zina']] : [])].map(([v, name]) => `<button type="button" data-sk-chip="${v}" class="on-${split(v).type}" aria-pressed="${v === type}">${name}</button>`).join('') : '';
    const frame = `
      <header><b>Uyni o'zim chizaman</b>${draft.floors.length > 1 ? draft.floors.map((_, i) => `<button type="button" data-sk="floor:${i}" aria-pressed="${i === level}">${i + 1}-qavat</button>`).join('') : ''}<button type="button" data-sk="close">Yopish</button></header>
      <div class="sk-tools">${[['room', 'Xona'], ['door', 'Eshik'], ['window', 'Rom']].map(([v, name]) => `<button type="button" data-sk="tool:${v}" aria-pressed="${v === tool}">${name}</button>`).join('')}</div>
      <div class="sk-chips">${chips || `<p>${tool === 'door' ? "Ikki xona orasidagi devorni bosing. Tashqi devorni bossangiz, kirish eshigi bo'ladi." : 'Tashqi devorni bosing. Turgan romni bossangiz, eni o\'zgaradi.'}</p>`}</div>`;
    if (!box.querySelector('.sk-paper')) box.innerHTML = `<div class="sk-top"></div><div class="sk-paper"><svg class="plan"></svg></div><div class="sk-bottom own-look"></div>`;
    const scroll = box.querySelector('.sk-chips')?.scrollLeft ?? 0;
    box.querySelector('.sk-top').innerHTML = frame;
    box.querySelector('.sk-chips').scrollLeft = scroll;
    box.querySelector('.sk-bottom').innerHTML = bottom();
    svg().setAttribute('viewBox', `-.9 -.9 ${n(w + 1.5)} ${n(d + 1.9)}`);
    svg().innerHTML = picture();
  }
  const redraw = () => { svg().innerHTML = picture(); };

  // ---------- Barmoq ----------
  const point = (e) => {
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg().getScreenCTM().inverse());
    return { x: q.x, y: q.y };
  };
  /** Devorga yaqin bo'lsa unga, aks holda chorak metrga yopishadi. */
  function snap(v, axis, skip = -1) {
    const [p, q, all] = axis === 'x' ? ['x', 'w', draft.w] : ['y', 'd', draft.d];
    const pull = Math.min(0.35, 16 * unit());
    const edges = [EDGE, all - EDGE, ...here().rooms.flatMap((r, i) => (i === skip ? [] : [r[p], r[p] + r[q]]))];
    const close = edges.map((c) => [Math.abs(c - v), c]).sort((a, b) => a[0] - b[0])[0];
    const free = EDGE + Math.round((v - EDGE) / 0.25) * 0.25;
    return r2(Math.min(all - EDGE, Math.max(EDGE, close[0] < pull ? close[1] : free)));
  }
  const roomIndex = (q) => here().rooms.findIndex((r) => q.x > r.x && q.x < r.x + r.w && q.y > r.y && q.y < r.y + r.d);

  function down(e) {
    if (!svg().contains(e.target) || drag) return;
    e.preventDefault();
    const q = point(e);
    svg().setPointerCapture?.(e.pointerId);
    if (tool !== 'room') {
      drag = { mode: 'tap', q };
      return;
    }
    const sel = pick?.kind === 'room' ? here().rooms[pick.i] : null;
    if (sel && sel.type !== 'stairs') {
      const [side, far] = Object.entries(grips(sel)).map(([k, [x, y]]) => [k, Math.hypot(x - q.x, y - q.y)]).sort((a, b) => a[1] - b[1])[0];
      if (far < Math.min(0.9, 26 * unit())) {
        drag = { mode: 'edge', side, rooms: copy(here().rooms), q };
        return;
      }
    }
    const i = roomIndex(q);
    if (i >= 0) drag = { mode: 'move', i, q, was: copy(here().rooms[i]), far: false };
    else drag = { mode: 'new', q, start: { x: Math.min(draft.w - EDGE, Math.max(EDGE, q.x)), y: Math.min(draft.d - EDGE, Math.max(EDGE, q.y)) } };
  }
  function move(e) {
    if (!drag) return;
    const q = point(e);
    const gone = Math.hypot(q.x - drag.q.x, q.y - drag.q.y) > 9 * unit();
    if (drag.mode === 'new') {
      if (!gone && !drag.box) return;
      const s = drag.start;
      const [x0, x1] = [snap(Math.min(s.x, q.x), 'x'), snap(Math.max(s.x, q.x), 'x')];
      const [y0, y1] = [snap(Math.min(s.y, q.y), 'y'), snap(Math.max(s.y, q.y), 'y')];
      drag.box = trim({ x: x0, y: y0, w: r2(x1 - x0), d: r2(y1 - y0) }, here().rooms, s) ?? { x: x0, y: y0, w: 0, d: 0 };
      redraw();
    } else if (drag.mode === 'move') {
      if (!gone && !drag.far) return;
      if (!drag.far) remember();
      drag.far = true;
      pick = { kind: 'room', i: drag.i };
      const { was } = drag;
      const fit = (v, len, axis, all) => {
        const a = snap(v, axis, drag.i);
        const b = r2(snap(v + len, axis, drag.i) - len);
        return Math.min(r2(all - EDGE - len), Math.max(EDGE, Math.abs(a - v) <= Math.abs(b - v) ? a : b));
      };
      const to = { ...was, x: fit(was.x + q.x - drag.q.x, was.w, 'x', draft.w), y: fit(was.y + q.y - drag.q.y, was.d, 'y', draft.d) };
      const others = here().rooms.filter((_, k) => k !== drag.i);
      for (const t of [to, { ...to, x: here().rooms[drag.i].x }, { ...to, y: here().rooms[drag.i].y }]) {
        if (others.some((o) => hits(o, t))) continue;
        here().rooms[drag.i] = t;
        break;
      }
      made = resolve(draft);
      redraw();
    } else if (drag.mode === 'edge') {
      if (!gone && !drag.far) return;
      if (!drag.far) remember();
      drag.far = true;
      let rooms = drag.rooms;
      for (const side of drag.side) {
        const axis = side === 'w' || side === 'e' ? 'x' : 'y';
        rooms = moveEdge(size(), rooms, pick.i, side, snap(q[axis], axis, pick.i)) ?? rooms;
      }
      here().rooms = rooms;
      made = resolve(draft);
      redraw();
    }
  }
  function up(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (e.type === 'pointercancel') {
      draw();
      return;
    }
    if (d.mode === 'tap') tapWall(d.q);
    else if (d.mode === 'move' && !d.far) {
      pick = { kind: 'room', i: d.i };
      note = '';
      draw();
    } else if (d.mode === 'move' || d.mode === 'edge') changed();
    else if (!d.box) {
      if (type === 'stairs') addStairs(d.q);
      else {
        pick = null;
        note = here().rooms.length ? '' : "Bosib turib, barmog'ingizni torting: xona chiziladi.";
        draw();
      }
    } else if (type === 'stairs') addStairs(d.q);
    else if (Math.min(d.box.w, d.box.d) < LEAST) changed('Juda kichik chiqdi, kattaroq torting.');
    else {
      remember();
      here().rooms.push({ ...split(type), x: r2(d.box.x), y: r2(d.box.y), w: r2(d.box.w), d: r2(d.box.d) });
      pick = { kind: 'room', i: here().rooms.length - 1 };
      // Bittadan bo'ladigan xona chizildi: keyingi kerakligi o'zi tanlanadi
      const has = (t) => draft.floors.some((f) => f.rooms.some((r) => keyOf(r) === t));
      if (!['bedroom', 'bathroom', 'closet', 'corridor', 'extra:'].includes(type)) type = ['living', 'kitchen', 'bedroom', 'bathroom'].find((t) => !has(t)) ?? 'bedroom';
      changed();
      box.querySelector('[data-sk-chip][aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  }
  function addStairs(q) {
    if (draft.floors[0].rooms.some((r) => r.type === 'stairs')) return changed('Zina bor. Uni bosib, joyini suring.');
    for (const [w, d] of [[ZINA.w, ZINA.d], [ZINA.d, ZINA.w]]) {
      const r = { type: 'stairs', x: r2(Math.min(draft.w - EDGE - w, Math.max(EDGE, snap(q.x - w / 2, 'x')))), y: r2(Math.min(draft.d - EDGE - d, Math.max(EDGE, snap(q.y - d / 2, 'y')))), w, d };
      if (draft.floors.some((f) => f.rooms.some((o) => hits(o, r)))) continue;
      remember();
      for (const f of draft.floors) f.rooms.push(copy(r));
      pick = { kind: 'room', i: here().rooms.length - 1 };
      return changed("Zina ikkala qavatga qo'yildi.");
    }
    return changed(`Zinaga joy yetmadi: ${ZINA.w} x ${ZINA.d} m bo'sh joy kerak.`);
  }

  /** Sayt qo'ygan rom yoki eshik odamning o'zinikiga aylanadi: endi o'zgartirsa bo'ladi. */
  function adopt(kind, o) {
    const plain = ({ x, y, dir, width }) => ({ x, y, dir, width });
    const list = here()[`${kind}s`];
    if (o.from !== undefined) return o.from;
    const same = kind === 'window' ? made.floors[level].windows.filter((v) => v.auto && v.room === o.room) : [o];
    let at = -1;
    for (const v of same) {
      list.push(plain(v));
      if (v === o) at = list.length - 1;
    }
    return at;
  }
  function tapWall(q) {
    const { cells, doors, windows } = made.floors[level];
    const reach = Math.max(0.35, Math.min(0.8, 24 * unit()));
    const list = tool === 'door' ? doors : windows;
    const old = list.map((o) => {
      const along = o.dir === 'h' ? Math.abs(q.x - o.x) - o.width / 2 : Math.abs(q.y - o.y) - o.width / 2;
      return [Math.max(0, along) + Math.abs(o.dir === 'h' ? q.y - o.y : q.x - o.x), o];
    }).sort((a, b) => a[0] - b[0])[0];
    if (old && old[0] < reach) {
      remember();
      pick = { kind: tool, i: adopt(tool, old[1]) };
      changed();
      return;
    }
    const walls = cells.flatMap((r, i) => [
      ...outer(r, size()).map((s) => ({ ...s, out: true, room: r })),
      ...(tool === 'door' ? cells.slice(i + 1).map((o) => shared(r, o)).filter(Boolean) : []),
    ]);
    const hit = walls.map((s) => {
      const [t, at] = s.dir === 'h' ? [q.x, q.y] : [q.y, q.x];
      return [Math.abs(at - s.at) + Math.max(0, s.lo - t, t - s.hi), s, t];
    }).sort((a, b) => a[0] - b[0])[0];
    if (!hit || hit[0] > reach) {
      pick = null;
      note = tool === 'door' ? 'Devorning ustini bosing.' : 'Rom faqat tashqi devorga qo\'yiladi.';
      draw();
      return;
    }
    const [, s, t] = hit;
    if (tool === 'door' && s.out && level) {
      note = "2-qavatdan ko'chaga eshik bo'lmaydi.";
      draw();
      return;
    }
    if (tool === 'door' && s.out && s.side === 'n') {
      note = "Kirish eshigi ko'cha tomonda yoki yon devorda bo'lsin.";
      draw();
      return;
    }
    remember();
    const at = s.dir === 'h' ? { x: r2(t), y: r2(s.at) } : { x: r2(s.at), y: r2(t) };
    const before = copy(draft);
    if (tool === 'window') {
      const auto = made.floors[level].windows.find((v) => v.auto && v.room === s.room.id);
      if (auto) adopt('window', auto);
      if (s.room.from !== undefined) delete here().rooms[s.room.from].win;
    } else if (s.out) here().doors = here().doors.filter((o) => !outerDoor(o));
    const target = here()[`${tool}s`];
    for (const width of tool === 'door' ? [s.out ? 1.1 : 0.9, 0.8, 0.7] : [1.8, 1.4, 1, 0.6]) {
      target.push({ ...at, dir: s.dir, width });
      const got = resolve(draft).floors[level][`${tool}s`].some((o) => o.from === target.length - 1);
      if (got) {
        pick = { kind: tool, i: target.length - 1 };
        changed();
        return;
      }
      target.pop();
    }
    draft = before;
    past.pop();
    changed("Bu joyga sig'madi, devorning bo'shroq yerini bosing.");
  }
  const outerDoor = (o) => (o.dir === 'h' ? o.y < 0.35 || o.y > draft.d - 0.35 : o.x < 0.35 || o.x > draft.w - 0.35);

  // ---------- Tugmalar ----------
  function resizeRoom(axis, by) {
    const r = here().rooms[pick.i];
    const [far, close, p, q] = axis === 'w' ? ['e', 'w', 'x', 'w'] : ['s', 'n', 'y', 'd'];
    const next = moveEdge(size(), here().rooms, pick.i, far, r[p] + r[q] + by);
    const ok = next && Math.abs(next[pick.i][q] - r[q]) > 0.01 ? next : moveEdge(size(), here().rooms, pick.i, close, r[p] - by);
    if (!ok || Math.abs(ok[pick.i][q] - r[q]) < 0.01) return changed("Joy yo'q: qo'shni xona yoki devor xalaqit beryapti.");
    remember();
    here().rooms = ok;
    return changed();
  }
  function resizeHouse(key, by) {
    const next = r2(draft[key] + by);
    const { lotW, lotD } = app.input();
    if (next > (key === 'w' ? lotW : lotD) - 2) return changed("Uy yerga sig'maydi: atrofida 1 m joy qolishi kerak.");
    if (draft.floors.some((f) => f.rooms.some((r) => (key === 'w' ? r.x + r.w : r.y + r.d) > next - EDGE + 1e-4)) || next < 6) return changed("Avval chetdagi xonani kichraytiring yoki suring.");
    if (Math.round((key === 'w' ? next * draft.d : draft.w * next)) > 600) return changed("Uy ko'pi bilan 6 sotix bo'ladi.");
    remember();
    // Chetki devordagi eshik va romlar devor bilan birga suriladi
    for (const f of draft.floors) for (const o of [...f.doors, ...f.windows]) {
      if (key === 'w' && o.dir === 'v' && o.x > draft.w - 0.35) o.x = r2(next - 0.2);
      if (key === 'd' && o.dir === 'h' && o.y > draft.d - 0.35) o.y = r2(next - 0.2);
    }
    draft[key] = next;
    return changed();
  }
  box.addEventListener('change', (e) => {
    if (!e.target.matches('[data-sk-type]')) return;
    remember();
    const r = here().rooms[pick.i];
    delete r.use;
    Object.assign(r, split(e.target.value));
    changed();
  });
  box.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-sk-chip]');
    if (chip) {
      type = chip.dataset.skChip;
      pick = null;
      note = type === 'stairs' ? "Zina qo'yiladigan joyni bosing." : '';
      draw();
      return;
    }
    const b = e.target.closest('[data-sk]');
    if (!b) return;
    const [act, value] = b.dataset.sk.split(':');
    const by = Number(value);
    ({
      close: () => box.close(),
      floor: () => {
        level = by;
        pick = null;
        draw();
      },
      tool: () => {
        tool = value;
        pick = null;
        note = '';
        draw();
      },
      roomW: () => resizeRoom('w', by * 0.1),
      roomD: () => resizeRoom('d', by * 0.1),
      houseW: () => resizeHouse('w', by * 0.5),
      houseD: () => resizeHouse('d', by * 0.5),
      openW: () => {
        const o = here()[`${pick.kind}s`][pick.i];
        const before = copy(draft);
        remember();
        o.width = r2(Math.min(4, Math.max(0.6, o.width + by * 0.1)));
        if (!resolve(draft).floors[level][`${pick.kind}s`].some((v) => v.from === pick.i)) {
          draft = before;
          past.pop();
          changed("Devorga bundan kengi sig'maydi.");
        } else changed();
      },
      turn: () => {
        const r = here().rooms[pick.i];
        const t = { ...r, w: r.d, d: r.w };
        t.x = r2(Math.min(draft.w - EDGE - t.w, t.x));
        t.y = r2(Math.min(draft.d - EDGE - t.d, t.y));
        if (draft.floors.some((f) => f.rooms.some((o) => o.type !== 'stairs' && hits(o, t)))) return changed("Burishga joy yetmaydi.");
        remember();
        for (const f of draft.floors) Object.assign(f.rooms.find((o) => o.type === 'stairs'), t);
        return changed();
      },
      remove: () => {
        remember();
        if (pick.kind === 'room') {
          if (here().rooms[pick.i].type === 'stairs') for (const f of draft.floors) f.rooms = f.rooms.filter((r) => r.type !== 'stairs');
          else here().rooms.splice(pick.i, 1);
          pick = null;
          changed();
          return;
        }
        const list = here()[`${pick.kind}s`];
        const [o] = list.splice(pick.i, 1);
        let text = '';
        if (pick.kind === 'window') {
          const cell = made.floors[level].cells.find((r) => made.floors[level].windows.some((v) => v.from === pick.i && v.room === r.id));
          if (cell?.from !== undefined) here().rooms[cell.from].win = false;
        } else if (resolve(draft).floors[level].doors.some((v) => v.auto && Math.hypot(v.x - o.x, v.y - o.y) < 1.5)) text = "Bu xonaga boshqa eshik yo'q, shuning uchun sayt o'zi qo'ydi. Avval boshqa joyga eshik qo'ying.";
        pick = null;
        changed(text);
      },
      undo: () => {
        draft = past.pop() ?? draft;
        level = Math.min(level, draft.floors.length - 1);
        pick = null;
        changed();
      },
      clear: () => {
        remember();
        draft = blank(draft.w, draft.d);
        level = 0;
        pick = null;
        changed("Qog'oz tozalandi. \"Bekor qilish\" bossangiz, qaytadi.");
      },
      copy: () => {
        remember();
        draft = toDraft(app.plan());
        pick = null;
        changed("Tayyor reja chizildi. Endi xonani bosib, chetidagi nuqtalardan torting.");
      },
      build: () => {
        const hard = made.problems.find((p) => !p.soft);
        if (hard) {
          level = hard.floor;
          pick = null;
          changed(`Hali tayyor emas. ${hard.text}`);
          return;
        }
        const error = app.apply(copy(draft));
        if (error) changed(error);
        else box.close();
      },
    })[act]?.();
  });
  box.addEventListener('pointerdown', down);
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);
  window.addEventListener('resize', () => { if (box.open) redraw(); });

  return {
    open() {
      const { floors, lotW, lotD } = app.input();
      const { house } = app.plan();
      const old = app.saved();
      draft = old && old.floors.length === floors && old.w <= lotW - 2 + 1e-4 && old.d <= lotD - 2 + 1e-4 ? copy(old) : blank(house.w, house.d);
      [level, pick, past, note, tool, drag] = [0, null, [], '', 'room', null];
      box.showModal();
      draw();
      redraw(); // o'lcham oyna ochilgach ma'lum bo'ladi
    },
  };
}
