// "Nima yetishmaydi?": uyda bo'lishi kerak narsalar ro'yxati, bor-yo'qligi va bir bosishda qo'shish.
import { ITEMS, RADIATORS } from './catalog.js';
import { roomAt } from './geometry.js';
import { USES } from './layout.js';

const BEDS = ['kravat', 'birKravat', 'karetkaKravat', 'bukleKravat', 'ikkiQavat', 'beshik'];
const WARDROBES = ['shkaf', 'kupeShkaf', 'tortma', 'neoKomod'];
const SINKS = ['rakovina', 'osmaRakovina', 'tulipRakovina', 'ikkiRakovina'];
const WASH = ['dush', 'shishaDush', 'vanna', 'erkinVanna'];
const LIGHTS = Object.keys(ITEMS).filter((t) => ITEMS[t].place === 'ceiling' && t !== 'ventilyator');
const CURTAINS = Object.keys(ITEMS).filter((t) => /parda|jalyuzi|shtora/i.test(t));

/** Har qatorda nomi, nega kerakligi, bormi va qo'shish yo'li: want - reja tanlovi, add - buyum. optional - bo'lmasa ham mayli. */
export function audit(plan, input, design) {
  const rooms = plan.floors.flatMap((f, floor) => f.rooms.map((room) => ({ floor, room, name: plan.floors.length > 1 ? `${room.name}, ${floor + 1}-qavat` : room.name })));
  const of = ({ floor, room }) => design.items.filter((i) => i.floor === floor && roomAt(plan.floors[floor], i.x, i.y) === room).map((i) => i.type);
  const inside = design.items.filter((i) => i.floor >= 0).map((i) => i.type);
  const yard = design.items.filter((i) => i.floor < 0).map((i) => i.type);
  const any = (list, types) => types.some((t) => list.includes(t));
  const type = (t) => rooms.filter((r) => r.room.type === t);
  const windows = (r) => design.openings.some((o) => o.kind === 'window' && o.floor === r.floor && (o.a === r.room.id || o.b === r.room.id));

  /** Bir xil narsa kerak bo'lgan xonalar: yetishmagani bittadan ko'rsatiladi. */
  const each = (list, name, why, types) => {
    if (!list.length) return [];
    const bad = list.filter((r) => !any(of(r), types));
    if (!bad.length) return [{ name, why, ok: true }];
    return bad.map((r) => ({ name: `${name}: ${r.name}`, why, ok: false, add: { types, room: r.room.id } }));
  };
  const wet = type('bathroom');
  const boiler = type('boiler');
  const gas = any(inside, ['kotyol', 'polKotyol']);
  const spot = boiler[0] ?? type('kitchen')[0];
  const lit = rooms.filter((r) => ['living', 'bedroom'].includes(r.room.type));
  const uses = rooms.map((r) => r.room.use);
  const row = (name, why, ok, fix) => ({ name, why, ok, ...fix });

  return [
    { name: 'Xonalar', rows: [
      row('Qozonxona', "Gaz qozon, bak va kollektor shovqini hamda xavfi alohida xonada qoladi.", boiler.length > 0, { want: ['boiler', true] }),
      row('Kirxona', "Kir mashinasi, dazmol va kukunlar hammomni band qilmaydi.", type('laundry').length > 0, { want: ['laundry', true], optional: true }),
      ...['mehmon', 'kabinet'].map((u) => row(USES[u].name, u === 'mehmon' ? 'Mehmon kelsa, alohida yotadigan joy.' : 'Ish yoki dars uchun tinch joy.', uses.includes(u), { want: ['rooms', u], optional: true })),
    ] },
    { name: 'Suv, gaz va isitish', rows: [
      ...each(wet, 'Unitaz', "Har hammomda bittadan.", ['unitaz', 'osmaUnitaz']),
      ...each(wet, 'Rakovina', "Har hammomda bittadan.", SINKS),
      row('Dush yoki vanna', "Uyda kamida bittasi kerak.", any(inside, WASH), { add: { types: WASH, room: (wet.find((r) => r.room.area > 3.4) ?? wet[0]).room.id } }),
      row('Issiq suv', "Qozon yoki boyler.", gas || inside.includes('boyler'), { add: { types: boiler.length ? ['polKotyol', 'kotyol', 'boyler'] : ['boyler', 'kotyol'], room: boiler.length ? spot.room.id : wet[0].room.id } }),
      row('Isitish', "Tyopliy pol yoki radiator.", design.house.heat === 'suvli' || design.house.heat === 'elektr' || RADIATORS.some((t) => inside.includes(t)), { heat: true }),
      ...(gas ? [row('Gaz datchigi', "Gaz sizsa ovoz chiqaradi.", inside.includes('gazDatchik'), { add: { types: ['gazDatchik'], room: spot.room.id } })] : []),
      row('Suv filtri', "Qum va zang kran hamda mashinalarni buzmasin.", inside.includes('suvFilter'), { add: { types: ['suvFilter'], room: spot.room.id } }),
      ...each(wet, "Havo so'rgich", "Namlik va mog'orga qarshi.", ['sorgich']),
    ] },
    { name: 'Mebel va yorug\'lik', rows: [
      ...each(type('kitchen'), 'Oshxona garnituri', "Moyka, stol usti va shkaflar.", ['garnitur', 'neoGarnitur', 'mattGarnitur']),
      ...each(type('kitchen'), 'Muzlatgich', "Rozetkasi alohida bo'lsin.", ['muzlatgich', 'ikkiMuzlatgich']),
      ...each(type('bedroom'), 'Kravat', 'Har yotoqxonada.', BEDS),
      ...each(type('bedroom'), 'Shkaf', 'Kiyim uchun joy.', WARDROBES),
      row('Kir yuvish mashinasi', "Suvi va oqovasi chiqarilgan joyda.", any(inside, ['kirMashina', 'kirKolonna']), { add: { types: ['kirMashina', 'kirKolonna'], room: (type('laundry')[0] ?? wet[0]).room.id } }),
      ...each(lit, 'Shift chirog\'i', "Mehmonxona va yotoqxonada kamida bittadan.", LIGHTS),
      ...(CURTAINS.length ? each([...type('living'), ...type('bedroom')].filter(windows), 'Parda', "Quyosh va begona ko'zdan.", CURTAINS) : []),
    ] },
    { name: 'Hovli', rows: [
      row('Garaj yoki navis', "Mashina qor, do'l va quyoshdan saqlanadi.", any(yard, ['garaj', 'ikkiGaraj', 'navis']), { add: { types: ['garaj', 'navis'] } }),
      row('Basseyn', "Joyiga qarab katta, kichik yoki jakuzi.", any(yard, ['kattaHovuz', 'hovuz', 'spa']), { add: { types: ['kattaHovuz', 'hovuz', 'spa'] } }),
      row('Dam olish joyi', "So'ri, pergola yoki stol.", any(yard, ['sori', 'pergola', 'rotang', 'bogStoli']), { add: { types: ['sori', 'pergola', 'rotang', 'bogStoli'] } }),
      row('Mangal yoki tandir', "Uydan 3-4 m narida.", any(yard, ['mangal', 'tandir']), { add: { types: ['mangal', 'tandir'] } }),
      row("Hovli chirog'i", "Yo'lak va darvoza kechasi yorug' bo'ladi.", any(yard, ['hovliChiroq', 'yerChiroq']), { add: { types: ['hovliChiroq'] } }),
      row("Ko'kat va gullar", "Soya beradi va changni ushlaydi.", any(yard, ['daraxt', 'keksaDaraxt', 'archa', 'buta', 'gulzor', 'yashilDevor']), { add: { types: ['daraxt', 'gulzor'] } }),
    ] },
  ];
}
export const missing = (groups) => groups.reduce((n, g) => n + g.rows.filter((r) => !r.ok && !r.optional).length, 0);
