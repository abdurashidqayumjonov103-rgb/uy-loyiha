// 3D oyna atrofidagi tugmalar: buyum qo'shish, ranglar, bekor qilish, rasm saqlash.
import {
  ITEMS, GROUPS, FLOORS, FACADES, ROOFS, COLORS, STEPS, RAILS, RUNNERS, alternatives,
} from './catalog.js';
import { addItem, removeItem, rotateItem, replaceItem, createDesign } from './design.js';
import { clampToRoom, roomAt } from './geometry.js';
import { clampToYard } from './furnish.js';
import { createViewer } from './viewer.js';

const PANELS = [
  { id: 'add', name: "Narsa qo'shish" },
  { id: 'room', name: 'Xona ranglari' },
  { id: 'house', name: "Uy ko'rinishi" },
  { id: 'stairs', name: 'Zina' },
];
const ICONS = {
  forward: 'M12 5l7 9H5z', back: 'M12 19l7-9H5z', left: 'M5 12l9-7v14z', right: 'M19 12l-9-7v14z',
};

const swatches = (name, list, current, label) => `
  <div class="swatches" role="group" aria-label="${label}">
    ${list.map((c) => `<button type="button" class="dot" style="background:${c}" data-color="${name}" data-value="${c}" aria-label="${c}" aria-pressed="${c.toLowerCase() === current.toLowerCase()}"></button>`).join('')}
    <label class="dot any" title="Boshqa rang"><input type="color" data-color="${name}" value="${current}" aria-label="${label}: boshqa rang"></label>
  </div>`;

const choices = (name, options, current) => `
  <div class="chips">${Object.entries(options).map(([id, o]) => `
    <button type="button" data-choice="${name}" data-value="${id}" aria-pressed="${id === current}">${o.name ?? o}</button>`).join('')}</div>`;

/** hooks: onChange(design), onView(mode, floor), onRoom(id) */
export function createStudio(root, hooks) {
  root.innerHTML = `
    <div class="stage" id="stage">
      <p class="busy" id="busy" role="status" hidden>Haqiqiy mebel va materiallar yuklanmoqda…</p>
      <div class="overlay top-left"><select id="room-select" aria-label="Xona tanlash"></select></div>
      <div class="overlay top-right">
        <button type="button" data-act="undo">Bekor qilish</button>
        <button type="button" data-act="photo">Rasm saqlash</button>
        <button type="button" data-act="full">Katta ekran</button>
      </div>
      <div class="overlay pad" id="pad" hidden>
        ${Object.entries({ forward: 'Oldinga', left: 'Chapga', back: 'Orqaga', right: "O'ngga" }).map(([k, label]) => `
          <button type="button" class="pad-${k}" data-move="${k}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg></button>`).join('')}
      </div>
      <button type="button" class="overlay climb" id="climb" data-act="climb" hidden></button>
      <div class="overlay selection" id="selection" hidden></div>
      <p class="overlay toast" id="toast" role="status" hidden></p>
    </div>
    <p class="hint" id="tip"></p>
    <div class="tools">
      <div class="tabs" role="group" aria-label="Asboblar">
        ${PANELS.map((p) => `<button type="button" data-panel="${p.id}">${p.name}</button>`).join('')}
      </div>
      <div class="panel-body" id="panel-body"></div>
    </div>`;

  const $ = (id) => root.querySelector(`#${id}`);
  const stage = $('stage');
  const state = { panel: 'add', group: 'trend', room: null, history: [], swap: false, climbing: false };
  let plan;
  let input;
  let design;

  const viewer = createViewer(stage, {
    onSelect: () => {
      state.swap = false;
      drawSelection();
    },
    onStairs: () => {
      state.panel = 'stairs';
      drawPanel();
    },
    onFloor: (floor) => hooks.onFloor(floor),
    onClimb: (on) => {
      state.climbing = on;
      drawClimb();
    },
    onRoom: (id) => setRoom(id),
    onStart: () => remember(),
    onChange: () => changed(),
    onKey,
    onBusy: (message) => {
      $('busy').hidden = !message;
      $('busy').textContent = message ?? '';
    },
  });

  const allRooms = () => plan.floors.flatMap((f, floor) => f.rooms.map((room) => ({ floor, room })));
  const current = () => allRooms().find((r) => r.room.id === state.room);

  // ---------- O'zgarishlar tarixi ----------

  function remember() {
    state.history.push(JSON.stringify(design));
    if (state.history.length > 40) state.history.shift();
    syncUndo();
  }
  const syncUndo = () => { root.querySelector('[data-act="undo"]').disabled = !state.history.length; };

  function changed() {
    hooks.onChange(design);
    drawSelection();
  }

  function replaceDesign(next) {
    // Tashqaridagi havola saqlanib qolishi uchun ichi almashtiriladi.
    for (const k of Object.keys(design)) delete design[k];
    Object.assign(design, next);
    viewer.select(null);
    viewer.refresh('all');
    changed();
    drawPanel();
  }

  function undo() {
    if (!state.history.length) return;
    replaceDesign(JSON.parse(state.history.pop()));
    syncUndo();
  }

  /** O'zgarish bo'lmasa tarixga yozilmaydi. */
  function edit(action, what) {
    const before = JSON.stringify(design);
    const result = action();
    if (!result) return result;
    state.history.push(before);
    if (state.history.length > 40) state.history.shift();
    syncUndo();
    viewer.refresh(what);
    changed();
    return result;
  }

  let toastTimer;
  function toast(message) {
    const el = $('toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
  }

  // ---------- Buyum qo'shish ----------

  function add(type) {
    const def = ITEMS[type];
    const yard = def.place === 'yard';
    if (yard && viewer.view.mode !== 'outside') hooks.onView('outside', 0);
    const onWall = ['wall', 'window', 'door', 'ceiling'].includes(def.place);
    // Devorga osiladigan narsa ichkaridan yaxshi ko'rinadi.
    if (!yard && (viewer.view.mode === 'outside' || (onWall && viewer.view.mode === 'top'))) {
      const id = state.room;
      hooks.onView('walk', current().floor);
      viewer.enter(id);
    }
    let { floor, room } = current();
    const look = viewer.focus();
    if (look.room) room = look.room;
    if (!yard && room.type === 'stairs') {
      toast('Zinaga narsa qo\'yilmaydi. Boshqa xonani tanlang.');
      return;
    }
    const wall = look.wall?.room.id === room.id ? look.wall : null;
    const added = edit(() => addItem(plan, input, design, type, {
      floor, room, hint: look.hint, side: wall?.side ?? null, t: wall?.t ?? 0,
    }), ['window', 'door'].includes(def.place) ? 'house' : 'items');
    if (!added) {
      const why = {
        window: 'rom uchun tashqi devorda bo\'sh joy yo\'q',
        door: 'eshik uchun devorda bo\'sh joy yo\'q',
        wall: 'devorda bo\'sh joy yo\'q',
        yard: 'hovlida bo\'sh joy yo\'q',
      }[def.place] ?? 'bu buyum xonaga sig\'maydi';
      toast(`${def.name} qo'shilmadi: ${why}.`);
      return;
    }
    viewer.select(added.id);
    viewer.lookAt(added.id);
    toast(`${def.name} qo'shildi. Surib, joyini o'zgartiring.`);
  }

  // ---------- Tanlangan buyum ----------

  const selected = () => {
    const id = viewer.view.selected;
    return id && (design.items.find((i) => i.id === id) ?? design.openings.find((o) => o.id === id));
  };

  function drawSelection() {
    const it = selected();
    const el = $('selection');
    el.hidden = !it;
    stage.classList.toggle('has-selection', Boolean(it));
    if (!it) return;
    const def = ITEMS[it.type];
    const opening = Boolean(it.kind);
    const turn = !opening && def.place !== 'wall';
    el.innerHTML = `
      <strong>${it.base ? 'Rejadagi eshik' : def.name}</strong>
      <span class="actions">
        <button type="button" data-act="swap" aria-expanded="${state.swap}">Almashtirish</button>
        ${turn ? '<button type="button" data-act="rotate">Burish</button>' : ''}
        ${opening ? '' : '<button type="button" data-act="copy">Nusxa</button>'}
        ${it.base ? '' : '<button type="button" data-act="remove" class="danger">O\'chirish</button>'}
        <button type="button" data-act="close">Yopish</button>
      </span>
      ${state.swap ? `<div class="swap" role="group" aria-label="O'rniga qo'yish">${alternatives(it.type).map((t) => ware(t, 'swap')).join('')}</div>` : ''}
      ${state.swap || opening || ITEMS[it.type].fixed ? '' : swatches('item', COLORS.item, it.color, 'Buyum rangi')}`;
  }

  const ware = (t, what) => `
          <button type="button" class="ware" data-${what}="${t}"><img src="assets/thumbs/${t}.webp" alt="" width="200" height="150" loading="lazy"><span>${ITEMS[t].name}</span></button>`;

  function swap(type) {
    const it = selected();
    if (!it) return;
    const { id } = it;
    if (!edit(() => replaceItem(plan, input, design, id, type), it.kind ? 'house' : 'items')) {
      toast(`${ITEMS[type].name} bu joyga sig'maydi.`);
      return;
    }
    viewer.select(id);
    // Ro'yxat ochiq qoladi: ketma-ket bir nechtasini kiyib ko'rsa bo'ladi.
    state.swap = true;
    drawSelection();
    $('selection').querySelector('.ware')?.focus({ preventScroll: true });
    toast(`${ITEMS[type].name} qo'yildi.`);
  }

  /** Zinadan chiqish tugmasi faqat ikki qavatli uy ichida. */
  function drawClimb() {
    const el = $('climb');
    el.hidden = viewer.view.mode !== 'walk' || plan.floors.length < 2 || state.climbing;
    el.textContent = viewer.view.floor === 0 ? '2-qavatga chiqish' : '1-qavatga tushish';
  }

  function onKey(e) {
    const it = selected();
    if (e.key === 'Escape') viewer.select(null);
    else if (it && (e.key === 'Delete' || e.key === 'Backspace')) act('remove');
    else if (it && e.code === 'KeyR') act('rotate');
    else return;
    e.preventDefault();
  }

  function act(name) {
    const it = selected();
    if (name === 'undo') undo();
    else if (name === 'climb') viewer.takeStairs();
    else if (name === 'stairs') {
      hooks.onView('walk', current().floor);
      viewer.takeStairs();
    }
    else if (name === 'close') viewer.select(null);
    else if (name === 'photo') {
      const a = document.createElement('a');
      a.href = viewer.picture();
      a.download = 'uy-loyiha.png';
      a.click();
    } else if (name === 'full') {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => toast('Katta ekran ochilmadi.'));
      else toast('Bu brauzerda katta ekran yo\'q.');
    } else if (name === 'reset') {
      remember();
      replaceDesign(createDesign(plan, input));
      toast('Hammasi boshidagi holatga qaytdi. "Bekor qilish" bilan qaytarsa bo\'ladi.');
    } else if (name === 'enter') {
      const id = state.room;
      hooks.onView('walk', current().floor);
      viewer.enter(id);
    } else if (!it) return;
    else if (name === 'swap') {
      state.swap = !state.swap;
      drawSelection();
      if (state.swap) viewer.warm(alternatives(it.type).filter((t) => !['window', 'door'].includes(ITEMS[t].place)));
      $('selection').querySelector('[data-act="swap"]').focus({ preventScroll: true });
    } else if (name === 'rotate') {
      if (it.kind || ITEMS[it.type].place === 'wall') return;
      if (!edit(() => rotateItem(plan, input, design, it.id), 'items')) toast('Burishga joy yetmaydi.');
      else viewer.select(it.id);
    } else if (name === 'remove') {
      if (!edit(() => removeItem(design, it.id), it.kind ? 'house' : 'items')) toast("Rejadagi eshik o'chirilmaydi: xonaga kirib bo'lmay qoladi.");
      viewer.select(null);
    } else if (name === 'copy' && !it.kind) {
      const copy = edit(() => duplicate(it), 'items');
      if (copy) viewer.select(copy.id);
      else toast('Nusxa uchun joy yetmaydi.');
    }
  }

  function duplicate(it) {
    const def = ITEMS[it.type];
    if (def.place === 'wall') {
      const room = roomAt(plan.floors[it.floor], it.x, it.y);
      const side = { 0: 'n', 90: 'w', 180: 's', 270: 'e' }[it.rot];
      const made = addItem(plan, input, design, it.type, { floor: it.floor, room, side, t: side === 'n' || side === 's' ? it.x : it.y });
      if (made) made.color = it.color;
      return made;
    }
    const moved = { ...it, id: `in${design.next++}`, x: it.x + 0.5, y: it.y + 0.5 };
    const pos = it.floor < 0
      ? clampToYard(moved, plan, input) ?? clampToYard({ ...moved, x: it.x - 0.5, y: it.y - 0.5 }, plan, input)
      : clampToRoom(moved, roomAt(plan.floors[it.floor], it.x, it.y));
    if (!pos) return null;
    Object.assign(moved, pos);
    design.items.push(moved);
    return moved;
  }

  // ---------- Panellar ----------

  function drawPanel() {
    if (state.panel === 'stairs' && plan.floors.length < 2) state.panel = 'add';
    for (const b of root.querySelectorAll('[data-panel]')) {
      b.setAttribute('aria-pressed', String(b.dataset.panel === state.panel));
      if (b.dataset.panel === 'stairs') b.hidden = plan.floors.length < 2;
    }
    const body = $('panel-body');
    if (state.panel === 'add') {
      const types = Object.keys(ITEMS).filter((t) => (state.group === 'trend' ? ITEMS[t].trend : ITEMS[t].group === state.group));
      viewer.warm(types.filter((t) => !['window', 'door'].includes(ITEMS[t].place)));
      body.innerHTML = `
        <div class="chips">${GROUPS.map((g) => `<button type="button" data-group="${g.id}" aria-pressed="${g.id === state.group}">${g.name}</button>`).join('')}</div>
        <div class="shelf">${types.map((t) => ware(t, 'add')).join('')}</div>`;
    } else if (state.panel === 'room') {
      const { room } = current();
      const style = design.rooms[room.id];
      body.innerHTML = `
        <h3>${room.name}</h3>
        <div class="options">
          <div><h4>Devor rangi</h4>${swatches('wall', COLORS.wall, style.wall, 'Devor rangi')}</div>
          <div><h4>Pol</h4>${choices('floor', FLOORS, style.floor)}</div>
        </div>
        <div class="actions"><button type="button" data-act="enter">Shu xonaga kirish</button></div>`;
    } else if (state.panel === 'stairs') {
      const st = design.stairs;
      body.innerHTML = `
        <div class="options">
          <div><h4>Zinapoyalar</h4>${choices('step', STEPS, st.step)}</div>
          <div><h4>Tutqich va panjara</h4>${choices('rail', RAILS, st.rail)}</div>
          <div><h4>Yo'lakcha gilam</h4>${choices('runner', RUNNERS, st.runner)}</div>
        </div>
        <div class="actions"><button type="button" data-act="stairs">Zinadan yurib ko'rish</button></div>`;
    } else {
      const h = design.house;
      body.innerHTML = `
        <div class="options">
          <div><h4>Tashqi devor</h4>${choices('facade', FACADES, h.facade)}${swatches('facadeColor', COLORS.facade, h.facadeColor, 'Tashqi devor rangi')}</div>
          <div><h4>Tom</h4>${choices('roof', ROOFS, h.roof)}${swatches('roofColor', COLORS.roof, h.roofColor, 'Tom rangi')}</div>
          <div><h4>Akfa romlar</h4>${swatches('frame', COLORS.frame, h.frame, 'Rom rangi')}</div>
          <div><h4>Eshiklar</h4>${swatches('door', COLORS.door, h.door, 'Eshik rangi')}</div>
        </div>
        <div class="actions"><button type="button" data-act="reset">Boshidagi holatga qaytarish</button></div>`;
    }
  }

  function setColor(name, value) {
    const it = selected();
    if (name === 'item') {
      if (!it || it.kind) return;
      const { id } = it;
      edit(() => { it.color = value; return true; }, 'items');
      viewer.select(id);
    } else if (name === 'wall') {
      edit(() => { design.rooms[state.room].wall = value; return true; }, 'house');
    } else {
      edit(() => { design.house[name] = value; return true; }, 'house');
    }
    if (name !== 'item') drawPanel();
  }

  function setChoice(name, value) {
    edit(() => {
      if (name === 'floor') design.rooms[state.room].floor = value;
      else if (Object.hasOwn(design.stairs, name)) design.stairs[name] = value;
      else {
        design.house[name] = value;
        if (name === 'facade') design.house.facadeColor = FACADES[value].color;
      }
      return true;
    }, 'house');
    drawPanel();
  }

  function setRoom(id) {
    if (state.room === id) return;
    state.room = id;
    $('room-select').value = id;
    if (state.panel === 'room') drawPanel();
  }

  function drawRooms() {
    const many = plan.floors.length > 1;
    const option = ({ room }) => `<option value="${room.id}">${room.name}</option>`;
    $('room-select').innerHTML = plan.floors.map((f, i) => {
      const list = allRooms().filter((r) => r.floor === i && r.room.type !== 'stairs').map(option).join('');
      return many ? `<optgroup label="${i + 1}-qavat">${list}</optgroup>` : list;
    }).join('');
    $('room-select').value = state.room;
  }

  // ---------- Hodisalar ----------

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.act) act(d.act);
    else if (d.add) add(d.add);
    else if (d.swap) swap(d.swap);
    else if (d.panel) {
      state.panel = d.panel;
      drawPanel();
    } else if (d.group) {
      state.group = d.group;
      drawPanel();
      root.querySelector(`[data-group="${d.group}"]`).focus({ preventScroll: true });
    } else if (d.color) setColor(d.color, d.value);
    else if (d.choice) setChoice(d.choice, d.value);
  });
  // Rang oynasi yopilganda bir marta yoziladi, shunda "Bekor qilish" bitta qadam bo'ladi.
  root.addEventListener('change', (e) => {
    if (e.target.matches('input[type="color"]')) setColor(e.target.dataset.color, e.target.value);
    if (e.target.id === 'room-select') {
      const { floor } = allRooms().find((r) => r.room.id === e.target.value);
      hooks.onView('walk', floor);
      viewer.enter(e.target.value);
    }
  });
  for (const b of root.querySelectorAll('[data-move]')) {
    const off = () => viewer.hold(b.dataset.move, false);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      viewer.hold(b.dataset.move, true);
    });
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && viewer.hold(b.dataset.move, true));
    b.addEventListener('keyup', off);
    b.addEventListener('blur', off);
  }

  const TIPS = {
    outside: "Aylantirish uchun suring, yaqinlashtirish uchun g'ildirakni yoki ikki barmoqni ishlating. Hovlidagi narsani bosib tanlang.",
    top: "Narsani bosib tanlang, keyin surib joyini o'zgartiring. Xonani bossangiz, ranglari ochiladi.",
    walk: "Atrofga qarash uchun suring, yurish uchun strelkalarni bosing. Narsani bosib tanlang, keyin suring yoki almashtiring.",
  };

  return {
    viewer,
    load(next) {
      ({ plan, input, design } = next);
      state.history = [];
      syncUndo();
      const rooms = plan.floors[0].rooms;
      state.room = rooms.find((r) => r.type === 'living').id;
      viewer.load(next);
      drawRooms();
      drawSelection();
      drawPanel();
    },
    show(mode, floor) {
      viewer.setMode(mode, floor);
      const here = plan.floors[floor].rooms;
      if (!here.some((r) => r.id === state.room)) setRoom((here.find((r) => r.type === 'living') ?? here.find((r) => r.type === 'bedroom') ?? here[0]).id);
      $('pad').hidden = mode !== 'walk';
      drawClimb();
      $('tip').textContent = TIPS[mode];
      drawSelection();
    },
  };
}
