// Xona sirtlarining o'rtacha rangi. Kamera ko'zi shunga qarab moslashadi: to'q xona to'q,
// tanlangan rang esa devordan qaytgan sariq nursiz, o'z holicha ko'rinadi.
import { FLOORS, TILES, toneOf } from './catalog.js';
import { STEP } from './works.js';
import { WALLS } from './blocks.js';

const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const grey = (v) => [v, v, v];
const BRICK = [0.2, 0.13, 0.1];
const tileTone = (id, tone, tint) => {
  if (TILES[id].tint) return linear(tint);
  const t = TILES[id].tones[toneOf(id, tone)];
  const all = (t.colors ?? [t.color]).map(linear);
  return [0, 1, 2].map((i) => all.reduce((sum, c) => sum + c[i], 0) / all.length);
};

/** Chiziqli RGB, 0-1. */
export function roomTone(room, style, work = null, kind = 'pishiq') {
  const stage = work ?? STEP.mebel;
  const floor = FLOORS[style.floor];
  let wall = linear(style.wall);
  if (stage < STEP.suvoq) wall = WALLS[kind].photo ? BRICK : linear(WALLS[kind].tones[0]);
  else if (room.type === 'bathroom') wall = stage < STEP.kafel ? grey(0.45) : tileTone(style.tile, style.tone, style.wall);
  else if (stage < STEP.malyar) wall = grey(0.45);
  let ground = grey(0.32);
  if (stage >= (floor.wet ? STEP.kafel : STEP.pol)) ground = floor.tile ? tileTone(floor.tile, style.floorTone, style.wall) : linear(floor.color);
  const top = stage < STEP.malyar ? 0.4 : 0.85;
  return wall.map((v, i) => v * 0.6 + ground[i] * 0.2 + top * 0.2);
}
export const lightness = ([r, g, b]) => r * 0.21 + g * 0.72 + b * 0.07;
