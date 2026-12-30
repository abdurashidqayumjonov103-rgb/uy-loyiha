// 360 daraja sayr: har xona oldindan chizilgan bitta aylana surat (assets/tur/<id>.webp).
import { createSphere } from './aylana.js';

export const ROOMS = [
  { id: 'mehmonxona', name: 'Mehmonxona' },
  { id: 'oshxona', name: 'Oshxona' },
  { id: 'yotoqxona', name: 'Yotoqxona' },
  { id: 'hammom', name: 'Hammom' },
  { id: 'yolak', name: "Yo'lak" },
];

function start() {
  const say = document.getElementById('say');
  const nav = document.getElementById('rooms');
  let hinted = false;
  const sphere = createSphere(document.getElementById('look'), () => {
    hinted = true;
    if (say.textContent.startsWith('Atrofga')) say.textContent = '';
  });
  if (!sphere) {
    say.textContent = "Bu brauzerda sayr ochilmadi. Chrome'da ochib ko'ring.";
    return;
  }
  let wanted = null;
  async function open(room) {
    wanted = room.id;
    for (const b of nav.children) b.setAttribute('aria-pressed', String(b.dataset.id === room.id));
    say.textContent = 'Yuklanmoqda…';
    try {
      const img = new Image();
      img.src = `assets/tur/${room.id}.webp`;
      await img.decode();
      if (wanted !== room.id) return; // shu orada boshqa xona tanlandi
      sphere.set(img);
      say.textContent = hinted ? '' : 'Atrofga qarash uchun suring';
      history.replaceState(null, '', `#${room.id}`);
    } catch {
      if (wanted === room.id) say.textContent = "Xona yuklanmadi. Internetni tekshirib, xona nomini qayta bosing.";
    }
  }
  for (const room of ROOMS) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: room.name });
    b.dataset.id = room.id;
    b.addEventListener('click', () => open(room));
    nav.append(b);
  }
  open(ROOMS.find((r) => `#${r.id}` === location.hash) ?? ROOMS[0]);
}
if (typeof document !== 'undefined') start();
