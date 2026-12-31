// Shiftdagi mayda chiroqlar (spotlar): joylashuvi bitta, ko'rinishi va nuri shu ro'yxatdan olinadi.
const STEP = 1.6; // chiroqlar orasi, metr

/** Xona shiftidagi chiroqlar, reja koordinatasida: [{x, y}]. */
export function downlights(room) {
  if (room.type === 'stairs') return [];
  const nx = Math.max(1, Math.round(room.w / STEP));
  const ny = Math.max(1, Math.round(room.d / STEP));
  const list = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) list.push({ x: room.x + (room.w * (i + 0.5)) / nx, y: room.y + (room.d * (j + 0.5)) / ny });
  return list;
}

const BARE = ['bathroom', 'closet', 'boiler', 'laundry', 'stairs'];
export const COVE = { wide: 0.32, low: 0.13 }; // karnizning eni va shiftdan pastligi, metr
/** Shift chetidagi yashirin yorug'lik: xona torroq yoki xo'jalik xonasi bo'lsa yo'q. */
export const hasCove = (room) => !BARE.includes(room.type) && Math.min(room.w, room.d) > 2.2;
/** LED tasmaning nur nuqtalari: [{x, y}]. */
export function coveLights(room) {
  if (!hasCove(room)) return [];
  const in_ = COVE.wide - 0.1;
  const [x0, y0, x1, y1] = [room.x + in_, room.y + in_, room.x + room.w - in_, room.y + room.d - in_];
  const list = [];
  const nx = Math.max(2, Math.round((x1 - x0) / 0.7));
  const ny = Math.max(2, Math.round((y1 - y0) / 0.7));
  for (let i = 0; i < nx; i++) for (const y of [y0, y1]) list.push({ x: x0 + ((x1 - x0) * (i + 0.5)) / nx, y });
  for (let i = 0; i < ny; i++) for (const x of [x0, x1]) list.push({ x, y: y0 + ((y1 - y0) * (i + 0.5)) / ny });
  return list;
}

/** Soya tashlaydigan chiroqlar: ko'pi bilan n ta, berilgan nuqtaga eng yaqinlari. */
export const nearest = (list, x, y, n) => [...list].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n);
