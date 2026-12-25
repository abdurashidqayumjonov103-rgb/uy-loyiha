// 3D oyna atrofidagi tugmalar: buyum qo'shish, ranglar, bekor qilish, rasm saqlash.
import {
  ITEMS, GROUPS, FLOORS, FACADES, ROOFS, COLORS, STEPS, RAILS, RUNNERS, TILES, FINISHES, alternatives,
} from './catalog.js';
import { addItem, removeItem, rotateItem, replaceItem, createDesign } from './design.js';
import { clampToRoom, roomAt } from './geometry.js';
import { clampToYard } from './furnish.js';
import { createViewer } from './viewer.js';
import { WORKS, estimate } from './works.js';
import { tileIcon } from './tiles.js';

const PANELS = [
  { id: 'add', name: "Narsa qo'shish" },
  { id: 'room', name: 'Xona ranglari' },
  { id: 'house', name: "Uy ko'rinishi" },
  { id: 'stairs', name: 'Zina' },
  { id: 'crew', name: 'Ustalar' },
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
      <div class="overlay crew" id="crew" hidden>
        <button type="button" data-act="prev-work" aria-label="Oldingi usta">‹</button>
        <span id="crew-name"></span>
        <button type="button" data-act="next-work" aria-label="Keyingi usta">›</button>
        <button type="button" class="wide" data-act="finished" aria-pressed="false">Bitgan holini ko'rish</button>
      </div>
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
  const state = { panel: 'add', group: 'trend', room: null, history: [], swap: false, climbing: false, work: 0, finished: false };
  let plan;
  let input;
  let design;

  const viewer = createViewer(stage, {
    onSelect: () => {
      state.swap = false;
      drawSelection();
    },
    onStairs: () => {
      if (state.panel !== 'crew') openPanel('stairs');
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

  const ware = (value, what, t = value) => `
          <button type="button" class="ware" data-${what}="${value}"><img src="assets/thumbs/${t}.webp" alt="" width="200" height="150" loading="lazy"><span>${ITEMS[t].name}</span></button>`;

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
    else if (name === 'prev-work') showWork(state.work - 1);
    else if (name === 'next-work') showWork(state.work + 1);
    else if (name === 'finished') {
      state.finished = !state.finished;
      viewer.setWork(state.finished ? null : state.work);
      drawCrew();
    } else if (name === 'spread') {
      const { wall, finish } = design.rooms[state.room];
      edit(() => {
        for (const { room } of allRooms()) if (room.type !== 'bathroom') Object.assign(design.rooms[room.id], { wall, finish });
        return true;
      }, 'house');
      toast("Hammomdan boshqa hamma xona bo'yaldi.");
    }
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

  // ---------- Ustalar ----------

  const crewRoom = () => {
    const { room: type } = WORKS[state.work];
    const now = current();
    const fits = (r) => (type === 'living' ? !['bathroom', 'closet', 'stairs'].includes(r.type) : r.type === type);
    return fits(now.room) ? now : allRooms().find((r) => r.room.type === type) ?? now;
  };
  /** Uyni shu usta ishlayotgan paytiga o'tkazadi va ishi ko'rinadigan joyga olib boradi. */
  function showWork(index) {
    state.work = Math.min(WORKS.length - 1, Math.max(0, index));
    const w = WORKS[state.work];
    state.finished = false;
    viewer.setWork(state.work);
    if (w.view === 'outside') hooks.onView('outside', 0);
    else {
      const { floor, room } = crewRoom();
      hooks.onView('walk', floor);
      viewer.enter(room.id);
    }
    drawPanel();
  }
  function drawCrew() {
    const on = state.panel === 'crew';
    $('crew').hidden = !on;
    stage.classList.toggle('has-crew', on);
    if (!on) return;
    $('crew-name').innerHTML = `<b>${state.work + 1}. ${WORKS[state.work].name}</b><small>${WORKS[state.work].job}</small>`;
    const look = root.querySelector('[data-act="finished"]');
    look.setAttribute('aria-pressed', state.finished);
    look.textContent = state.finished ? 'Ish paytini ko\'rish' : 'Bitgan holini ko\'rish';
    root.querySelector('[data-act="prev-work"]').disabled = state.work === 0;
    root.querySelector('[data-act="next-work"]').disabled = state.work === WORKS.length - 1;
  }

  const strip = (name, list, current) => `<div class="shelf small">${Object.entries(list).map(([id, o]) => `
    <button type="button" class="ware" data-choice="${name}" data-value="${id}" aria-pressed="${id === current}"><img src="${tileIcon(id)}" alt="" width="200" height="150"><span>${o.name}</span></button>`).join('')}</div>`;
  const wet = Object.fromEntries(Object.entries(FLOORS).filter(([, f]) => f.wet));
  const dry = Object.fromEntries(Object.entries(FLOORS).filter(([, f]) => !f.wet));
  /** Kafel polning kichik rasmi. */
  const floorStrip = (current) => `<div class="shelf small">${Object.entries(wet).map(([id, f]) => `
    <button type="button" class="ware" data-choice="floor" data-value="${id}" aria-pressed="${id === current}">${f.tile ? `<img src="${tileIcon(f.tile)}" alt="" width="200" height="150">` : `<i class="photo" style="background-color:${f.color};background-image:url(assets/textures/${f.texture}.webp)"></i>`}<span>${f.name}</span></button>`).join('')}</div>`;

  /** Xonadagi jihozlar va ularning o'rniga qo'yiladiganlari. */
  function fittings(test) {
    const { floor, room } = current();
    const list = design.items.filter((i) => i.floor === floor && roomAt(plan.floors[floor], i.x, i.y) === room && test(i.type));
    return list.map((i) => `<div class="wide"><h4>${ITEMS[i.type].name} o'rniga</h4>
      <div class="shelf small">${alternatives(i.type).map((t) => ware(`${i.id}:${t}`, 'fit', t)).join('')}</div></div>`).join('');
  }
  function fit(value) {
    const [id, type] = value.split(':');
    if (!edit(() => replaceItem(plan, input, design, id, type), 'items')) toast(`${ITEMS[type].name} bu joyga sig'maydi.`);
    else {
      toast(`${ITEMS[type].name} qo'yildi.`);
      drawPanel();
    }
  }

  /** Usta bilan kelishiladigan tanlovlar. */
  function crewChoices() {
    const { room } = current();
    const style = design.rooms[room.id];
    const h = design.house;
    const bath = room.type === 'bathroom';
    const same = "<div class=\"actions\"><button type=\"button\" data-act=\"spread\">Hamma xonani shunday bo'yash</button></div>";
    return {
      tom: () => `<div><h4>Tom shakli</h4>${choices('roof', ROOFS, h.roof)}</div><div><h4>Tom rangi</h4>${swatches('roofColor', COLORS.roof, h.roofColor, 'Tom rangi')}</div>`,
      akfa: () => `<div><h4>Rom rangi</h4>${swatches('frame', COLORS.frame, h.frame, 'Rom rangi')}</div>`,
      elektrik: () => fittings((t) => ITEMS[t].place === 'ceiling'),
      santexnik: () => fittings((t) => ITEMS[t].group === 'bath' && ITEMS[t].place === 'floor' && t !== 'kirMashina'),
      kafel: () => `${bath ? `<div class="wide"><h4>Devor kafeli</h4>${strip('tile', TILES, style.tile)}</div>` : ''}
        ${bath && TILES[style.tile].tint ? `<div class="wide"><h4>Kafel rangi</h4>${swatches('wall', COLORS.wall, style.wall, 'Kafel rangi')}</div>` : ''}
        <div class="wide"><h4>Pol kafeli</h4>${floorStrip(style.floor)}</div>`,
      malyar: () => (bath ? "<p>Hammom devori kafel bo'ladi. Boshqa xonani tanlang.</p>"
        : `<div><h4>Devor rangi</h4>${swatches('wall', COLORS.wall, style.wall, 'Devor rangi')}</div><div><h4>Pardoz turi</h4>${choices('finish', FINISHES, style.finish)}</div>${same}`),
      pol: () => `<div><h4>Pol turi</h4>${choices('floor', dry, style.floor)}</div>`,
      eshik: () => `<div><h4>Eshik rangi</h4>${swatches('door', COLORS.door, h.door, 'Eshik rangi')}</div>
        ${plan.floors.length > 1 ? `<div><h4>Zinapoyalar</h4>${choices('step', STEPS, design.stairs.step)}</div><div><h4>Tutqich va panjara</h4>${choices('rail', RAILS, design.stairs.rail)}</div>` : ''}`,
      fasad: () => `<div><h4>Qoplama</h4>${choices('facade', FACADES, h.facade)}</div><div><h4>Rangi</h4>${swatches('facadeColor', COLORS.facade, h.facadeColor, 'Tashqi devor rangi')}</div>`,
      mebel: () => fittings((t) => /garnitur|shkaf|stenka|tvTumba|tvReyka|vitrina|javon/i.test(t) && ITEMS[t].place === 'floor'),
    }[WORKS[state.work].id]?.() ?? '';
  }

  function crewPanel() {
    const w = WORKS[state.work];
    const picks = crewChoices();
    const list = (items) => `<ul>${items.map((t) => `<li>${t}</li>`).join('')}</ul>`;
    return `
      <ol class="works">${WORKS.map((v, i) => `<li><button type="button" data-work="${i}" aria-pressed="${i === state.work}"><b>${i + 1}</b>${v.name}</button></li>`).join('')}</ol>
      <h3>${w.name}<span>${w.job}</span></h3>
      ${picks ? `<div class="crew-picks">${w.view === 'walk' ? `<p class="hint">Xona: ${current().room.name}. Boshqasini 3D oynaning chap tepasidan tanlang.</p>` : ''}<div class="options">${picks}</div></div>` : ''}
      <div class="options crew-info">
        <div><h4>Nima ish qiladi</h4>${list(w.does)}</div>
        <div><h4>Sizning uyingizga</h4><table><tbody>${estimate(plan, design, w.id, FLOORS).map(([n, v]) => `<tr><th scope="row">${n}</th><td>${v}</td></tr>`).join('')}</tbody></table>
          <p class="hint">Taxminiy hisob. Aniq miqdorni usta joyida o'lchaydi.</p></div>
        <div><h4>Ishni qabul qilishda qarang</h4>${list(w.check)}</div>
      </div>`;
  }

  // ---------- Panellar ----------

  /** Ustalardan chiqilsa, uy yana bitgan holda ko'rinadi. */
  function openPanel(id) {
    state.panel = id;
    if (id !== 'crew') viewer.setWork(null);
    drawPanel();
  }

  function drawPanel() {
    if (state.panel === 'stairs' && plan.floors.length < 2) state.panel = 'add';
    for (const b of root.querySelectorAll('[data-panel]')) {
      b.setAttribute('aria-pressed', String(b.dataset.panel === state.panel));
      if (b.dataset.panel === 'stairs') b.hidden = plan.floors.length < 2;
    }
    const body = $('panel-body');
    drawCrew();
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
          <div><h4>${room.type === 'bathroom' ? 'Devor kafeli' : 'Devor pardozi'}</h4>${room.type === 'bathroom' ? choices('tile', TILES, style.tile) : choices('finish', FINISHES, style.finish)}</div>
          <div><h4>Pol</h4>${choices('floor', FLOORS, style.floor)}</div>
        </div>
        <div class="actions"><button type="button" data-act="enter">Shu xonaga kirish</button></div>`;
    } else if (state.panel === 'crew') {
      body.innerHTML = crewPanel();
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
      if (['floor', 'tile', 'finish'].includes(name)) design.rooms[state.room][name] = value;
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
    if (['room', 'crew'].includes(state.panel)) drawPanel();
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
    else if (d.fit) fit(d.fit);
    else if (d.work) {
      showWork(Number(d.work));
      root.querySelector(`[data-work="${state.work}"]`).focus({ preventScroll: true });
    } else if (d.panel) {
      if (d.panel === 'crew' && state.panel !== 'crew') {
        state.panel = 'crew';
        showWork(state.work);
      } else openPanel(d.panel);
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
