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

/** Soya tashlaydigan chiroqlar: ko'pi bilan n ta, berilgan nuqtaga eng yaqinlari. */
export const nearest = (list, x, y, n) => [...list].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n);
