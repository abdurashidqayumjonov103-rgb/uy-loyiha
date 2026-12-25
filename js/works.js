// Ustalar: ish tartibi, har birining vazifasi, simlar va quvurlar yo'li, taxminiy hisob.
import { ITEMS, RADIATORS, isPlumbing } from './catalog.js';
import { WALLS } from './blocks.js';
import {
  WALL_H, SIDES, sideSpan, openingsOn, roomAt,
} from './geometry.js';

/** Tartibi qurilishdagi navbat. view: qayerdan ko'rinadi, room: qaysi xonada yaxshi ko'rinadi. */
export const WORKS = [
  {
    id: 'poydevor', name: 'Betonchi', job: 'Poydevor', view: 'outside',
    does: ["Uy o'rnini belgilab, xandaq qazadi", "Armatura to'qib, taxta qolip quradi", 'Beton quyib, zichlaydi'],
    check: ['Burchaklar 90°, ikki diagonal teng', "Armatura yerga tegib turmagan", "Beton kamida bir hafta nam saqlanadi, to'liq quvvatini 28 kunda oladi"],
  },
  {
    id: 'gisht', name: "Devor ustasi", job: 'Devorlar', view: 'outside',
    does: ["Tashqi devorni 40 sm, ichkisini 20 sm qalinlikda teradi", "Burchaklarga beton ustun, har qavat tepasiga beton belbog' quyadi", "Rom va eshik ustiga beton to'sin qo'yadi", 'Qavat orasiga plita yotqizadi'],
    check: ["Devor tik: shoqul bilan o'lchanadi", 'Choklar bir xil, taxminan 1 sm', "Qatorlar bog'lab terilgan: chok ustiga chok tushmaydi"],
  },
  {
    id: 'tom', name: 'Tom yopuvchi', job: 'Tom', view: 'outside',
    does: ["Yog'och stropila va reykalarni o'rnatadi", "Suv o'tkazmaydigan plyonka tortadi", "Tom qoplamasi va mo'ri atrofini yopadi"],
    check: ["Yog'och quruq, chirishga qarshi ishlov berilgan", "Mo'ri atrofi zich yopilgan", "Birinchi yomg'irdan keyin chordoqni ko'ring"],
  },
  {
    id: 'akfa', name: 'Akfa ustasi', job: 'Romlar', view: 'outside',
    does: ["Har bir o'rinni o'lchab, rom yasaydi", "Romni tekislab mahkamlaydi, atrofiga ko'pik uradi", "Tokcha va suv otgichni qo'yadi"],
    check: ["Tavaqa o'zi yopilib yoki ochilib ketmaydi", 'Rezinasi zich, shamol kirmaydi', "Ko'pik ustidan yopilgan, ochiq qolmagan"],
  },
  {
    id: 'elektrik', name: 'Elektrik', job: 'Simlar', view: 'walk', room: 'living',
    does: ['Suvoqdan oldin simlarni tortadi', "Rozetka, o'chirgich va lyustra joyini chiqaradi", 'Shchitga avtomat va UZO qo\'yadi'],
    check: ['Rozetka simi 2,5 mm², chiroqniki 1,5 mm² mis', "Yerga ulash (zazemleniye) bor", "Suvashdan oldin simlarni rasmga olib qo'ying"],
  },
  {
    id: 'santexnik', name: 'Santexnik', job: 'Suv va kanalizatsiya', view: 'walk', room: 'bathroom',
    does: ["Sovuq va issiq suv quvurini tortadi", 'Kanalizatsiyani qiya qilib ulaydi', "Kafeldan keyin vanna, unitaz va rakovinani o'rnatadi"],
    check: ['Yopishdan oldin quvurlar bosim bilan sinaladi', 'Kanalizatsiya 1 metrda 2-3 sm qiya', 'Har bir jihoz oldida alohida jo\'mrak bor'],
  },
  {
    id: 'suvoq', name: 'Suvoqchi', job: 'Suvoq', view: 'walk', room: 'living',
    does: ["Devorga gruntovka suradi, mayoq reykalarni o'rnatadi", 'Suvoqni mayoq bo\'ylab tekislaydi', "Burchaklarni to'g'rilab, silliqlaydi"],
    check: ["2 metrli reyka devorga zich yotadi", 'Burchaklar 90°, ayniqsa oshxona va hammomda', "Bo'yashdan oldin suvoq to'liq qurigan"],
  },
  {
    id: 'kafel', name: 'Kafelchi', job: 'Kafel', view: 'walk', room: 'bathroom',
    does: ['Pol va devorga suv o\'tkazmaydigan qatlam suradi', "Kafelni krestik bilan bir xil chokda teradi", "Choklarni to'ldirib, burchakni silikonlaydi"],
    check: ["Taqillatganda bo'sh ovoz chiqmaydi", 'Choklar bir chiziqda', "Pol suvi teshikka qarab oqadi"],
  },
  {
    id: 'malyar', name: 'Malyar', job: "Bo'yoq", view: 'walk', room: 'living',
    does: ["Shpaklyovka qilib, jilvirlaydi", 'Gruntovka suradi', "Shift va devorni ikki qavat bo'yaydi"],
    check: ["Yonidan chiroq tushirsangiz, chiziq va dog' ko'rinmaydi", 'Shift bilan devor chegarasi tekis', "Rangni avval devorda sinab ko'ring: quriganda o'zgaradi"],
  },
  {
    id: 'pol', name: 'Pol ustasi', job: 'Pol', view: 'walk', room: 'living',
    does: ['Pol tekisligini tekshiradi', "Tagiga yumshoq qatlam yozib, laminat yoki parket teradi", 'Plintus qoqadi'],
    check: ["Devor yonida 1 sm atrofida bo'sh joy qoldirilgan", "Yurganda g'ijirlamaydi", 'Laminat terishdan oldin xonada ikki kun turgan'],
  },
  {
    id: 'eshik', name: 'Eshik ustasi', job: 'Eshik va zina', view: 'walk', room: 'corridor',
    does: ["Eshik qutisini tekislab o'rnatadi", 'Tavaqa, qulf va nalichnikni qo\'yadi', "Zinapoya va tutqichni yog'och yoki tosh bilan qoplaydi"],
    check: ["Eshik yarim ochiq holda o'z joyida turadi", 'Tirqish hamma tomonda bir xil', "Zina tutqichi qimirlamaydi"],
  },
  {
    id: 'fasad', name: 'Fasadchi', job: 'Tashqi bezak', view: 'outside',
    does: ["Havoza quradi, devorni tozalab gruntlaydi", 'Kerak bo\'lsa, issiq saqlagich yopishtiradi', "Suvoq, g'isht yoki tosh bilan qoplaydi"],
    check: ["Issiq saqlagich plitalari orasida tirqish yo'q", 'Rang bir tekis, ulangan joyi bilinmaydi', "Suv devorga emas, tashqariga oqadi"],
  },
  {
    id: 'mebel', name: 'Mebel ustasi', job: 'Mebel', view: 'walk', room: 'kitchen',
    does: ["Tayyor xonani o'lchab, loyiha chizadi", 'Oshxona, shkaf va stenkani yasaydi', "Joyida yig'ib, tekislaydi"],
    check: ["Eshikchalar bir chiziqda, zich yopiladi", "Rozetka va quvurlar uchun joy ochilgan", 'Kesilgan qirralarning hammasi yopishtirilgan'],
  },
  {
    id: 'hovli', name: "Bog'bon va hovli ustalari", job: 'Hovli: garaj, basseyn, landshaft', view: 'outside',
    does: ["Garaj, basseyn va yo'lak o'rnini belgilaydi, suv qochadigan nishab beradi", "Sug'orish quvuri va chiroq kabelini yo'lakdan oldin yotqizadi", "Basseyn kosasini quyib, gidroizolyatsiya va mozaika qiladi", "Yo'lak teradi, oxirida gazon, buta va daraxt ekadi"],
    check: ["Yomg'ir suvi uydan tashqariga oqadi, 1 metrda 1-2 sm nishab", 'Basseyn mozaikadan oldin 3-7 kun suv bilan sinalgan', "Hovli rozetka va chiroqlari UZO orqali ulangan", "Daraxt uydan kamida 3 m, basseyndan 2 m uzoqda"],
  },
];
export const STEP = Object.fromEntries(WORKS.map((w, i) => [w.id, i]));
export const PLANTS = ['daraxt', 'keksaDaraxt', 'archa', 'buta', 'gulzor', 'yashilDevor'];

/**
 * Har bir ish qadamma-qadam: [id, nomi, tushuntirishi, qachon kerak]. id null - ish bitgan holat.
 * id ga qarab 3D sahna o'zgaradi (house3d.js va site3d.js).
 */
export const STEPS_OF = {
  poydevor: [
    ["belgi", "O'rnini belgilash", "Qoziq qoqib, arqon tortadi. Xonalar o'rnini ohak bilan chizadi, diagonallarni o'lchab burchakni tekshiradi."],
    ["xandaq", "Xandaq qazish", "Devorlar tagini 1 m atrofida qazib, tubiga qum va shag'al to'kib zichlaydi."],
    ["armatura", "Qolip va armatura", "Taxtadan qolip quradi, ichiga temir karkas to'qib qo'yadi. Temir yerga tegmasligi uchun tagiga tirgak qo'yiladi."],
    ["beton", "Beton quyish", "Betonni to'xtamasdan, qatlam-qatlam quyadi va vibrator bilan havosini chiqaradi."],
    ["qotish", "Qotishi", "Qolipni oladi. Beton bir hafta davomida suv sepib nam saqlanadi, to'liq quvvatini 28 kunda oladi."],
  ],
  gisht: [
    ["qator", "Birinchi qatorlar", "Poydevor ustiga suv o'tkazmaydigan qora qatlam yotqizib, burchakdan boshlab birinchi qatorlarni teradi."],
    ["tokcha", "Rom tokchasigacha", "Devorni arqon bo'ylab ko'taradi. Rom o'rinlari shu balandlikdan boshlanadi."],
    ["tosin", "To'sin va havoza", "Havoza quradi, rom va eshik ustiga beton to'sin qo'yib, devorni davom ettiradi."],
    ["plita", "Belbog' va plita", "Devor tepasiga beton belbog' quyib, plita yotqizadi."],
    [null, "Devor tayyor", "Hamma qavatning devori va plitasi bitdi, endi tomchi keladi."],
  ],
  tom: [
    ["stropila", "Stropila", "Yog'och oyoqlarni har 60-80 sm ga o'rnatib, tepada bir-biriga ulaydi.", "nishab"],
    ["reyka", "Plyonka va reyka", "Suv o'tkazmaydigan plyonka tortadi, ustidan ko'ndalang reyka qoqadi.", "nishab"],
    ["qoplama", "Qoplama yopish", "Qoplamani pastdan tepaga, ustma-ust qilib burab chiqadi.", "nishab"],
    ["bug", "Bug' to'siq", "Plita ustiga bug' o'tkazmaydigan qatlam yopishtiradi, chetini devorchaga chiqaradi.", "tekis"],
    ["issiq", "Issiq saqlagich", "Qattiq plitalarni choklarini siljitib teradi, suv ketishi uchun nishab beradi.", "tekis"],
    ["rulon", "Rulon qoplama", "Ikki qavat rulon qoplamani qizdirib yopishtiradi, choklari ustma-ust tushadi.", "tekis"],
    [null, "Tom yopildi", "Qirra, mo'ri atrofi va chetlari yopiladi. Endi yomg'ir ichkariga kirmaydi."],
  ],
  akfa: [
    ["olchash", "O'lchash", "Har bir o'rinni uch joyidan o'lchaydi: devor tayyor bo'lmasdan rom buyurtma qilinmaydi."],
    ["ornatish", "Romni o'rnatish", "Romni o'rniga qo'yib, sathlagich bilan tekislaydi va devorga ankerlar bilan mahkamlaydi."],
    ["kopik", "Ko'pik urish", "Rom bilan devor orasiga ko'pik uradi. U bir sutkada qotadi, ortiqchasi kesiladi."],
    [null, "Tokcha va sozlash", "Tokcha va suv otgichni qo'yadi, tavaqalarni sozlab, rezinasini tekshiradi."],
  ],
  elektrik: [
    ["chizma", "Belgilash", "Rozetka, o'chirgich va sim yo'llarini devorga chizib chiqadi. Joyini o'zgartirishning eng arzon payti shu."],
    ["shtroba", "Shtroba ochish", "Devorda chizilgan yo'l bo'ylab ariqcha va quticha o'rinlarini kesadi."],
    ["kabel", "Kabel tortish", "Rozetkaga 2,5 mm², chiroqqa 1,5 mm² mis kabel tortib, ariqchaga mahkamlaydi."],
    ["rozetka", "Qutichalar", "Rozetka va o'chirgich qutichalarini gipsga o'tqazadi, uchlarini ulaydi."],
    [null, "Shchit va tekshirish", "Shchitga avtomat va UZO qo'yib, har bir liniyani tekshiradi. Suvashdan oldin simlarni rasmga oling."],
  ],
  santexnik: [
    ["oqova", "Kanalizatsiya", "Avval kulrang oqova quvurlarini 1 metrda 2-3 sm qiya qilib yotqizadi."],
    ["suv", "Suv quvurlari", "Sovuq (ko'k) va issiq (qizil) suv quvurini har bir jihozgacha olib boradi."],
    ["sinov", "Bosim bilan sinash", "Quvurlarga ish bosimidan yuqori bosim beradi. Manometr tushmasa, yopishga ruxsat."],
    ["isitish", "Isitish", "Tyopliy pol quvurini yotqizadi yoki batareyalarni osadi va kollektorga ulaydi.", "isitish"],
    [null, "Jihozlarni ulash", "Bu qismi kafeldan keyin bo'ladi: unitaz, rakovina, vanna va kranlarni o'rnatib ulaydi."],
  ],
  suvoq: [
    ["grunt", "Gruntovka", "Changni tozalab, devorni gruntlaydi: suvoq yaxshi yopishadi."],
    ["mayoq", "Mayoq reykalar", "Temir reykalarni bir tekislikda tik o'rnatadi. Devor shularga qarab tekislanadi."],
    ["suvash", "Suvash", "Qorishmani tashlab, uzun reyka bilan mayoq bo'ylab tortib tekislaydi."],
    ["styajka", "Pol styajkasi", "Quvur va simlar ustidan polga qorishma quyib, tekis qilib tortadi."],
    [null, "Silliqlash", "Oxirgi marta silliqlaydi. Bo'yoqqa o'tishdan oldin 2-4 hafta quriydi."],
  ],
  kafel: [
    ["gidro", "Gidroizolyatsiya", "Pol va devorga suv o'tkazmaydigan rezinasimon qatlamni ikki marta suradi."],
    ["past", "Birinchi qatorlar", "Yelimni tishli shpatel bilan surtib, tekis reykadan boshlab pastki qatorlarni teradi."],
    ["devor", "Devor", "Krestiklar bilan bir xil chokda tepaga chiqadi, chetlarini kesib moslaydi."],
    ["pol", "Pol", "Devordan keyin polni teradi, trapga qarab nishab beradi."],
    [null, "Zatirka", "Bir kundan keyin choklarni to'ldiradi, burchak va vanna chetini silikonlaydi."],
  ],
  malyar: [
    ["shpak", "Shpaklyovka", "Devorga oq shpaklyovkani ikki qavat surib, mayda chuqurchalarni yopadi."],
    ["jilvir", "Jilvirlash", "Qurigach yonidan chiroq tushirib jilvirlaydi, changini artib gruntlaydi."],
    ["shift", "Shiftni bo'yash", "Avval shift bo'yaladi: tomchisi tayyor devorga tushmaydi."],
    ["rang", "Devorga rang", "Birinchi qavatni valik bilan bir tomonga bo'yaydi yoki gulqog'oz yopishtiradi."],
    [null, "Ikkinchi qavat", "Birinchisi qurigach ikkinchi qavat beriladi, rang tekis va to'q chiqadi."],
  ],
  pol: [
    ["podlojka", "Tag qatlami", "Polni supurib, ustiga yumshoq podlojka yozadi, choklarini skotch qiladi."],
    ["lam1", "Birinchi qatorlar", "Deraza tomondan boshlaydi, devordan 1 sm qochirib, taxtalarni qulfiga urib kiritadi."],
    ["lam2", "Terish", "Har qatorni kesilgan bo'lakdan boshlaydi, choklar yonma-yon tushmaydi."],
    [null, "Plintus", "Chetidagi bo'sh joyni plintus bilan yopadi, eshik tagiga ulagich qo'yadi."],
  ],
  eshik: [
    ["quti", "Quti o'rnatish", "Eshik qutisini tik qilib o'rnatadi, orasini ko'pik bilan to'ldiradi."],
    ["tavaqa", "Tavaqa va qulf", "Tavaqani oshiqqa osadi, qulf va tutqichni o'yib o'rnatadi."],
    ["zina", "Zinapoyani qoplash", "Beton zinani tanlangan material bilan qoplaydi, pastdan tepaga qarab.", "qavat"],
    [null, "Yakunlash", "Nalichnik qoqadi, tirqishlarni tekshiradi. Zina bo'lsa, tutqich va panjarasini o'rnatadi."],
  ],
  fasad: [
    ["havoza", "Havoza va tozalash", "Havoza qurib, devorni tozalaydi va gruntlaydi."],
    ["penoplast", "Issiq saqlagich", "Plitalarni pastdan tepaga yelimlab, dyubel bilan mahkamlaydi.", "issiqlik"],
    ["asos", "To'r va asos qatlami", "Yelim ichiga setka botirib, tekis asos qatlam qiladi."],
    ["pardoz", "Qoplama", "Oxirgi qoplamani tepadan pastga qarab qiladi, tayyor joyi iflos bo'lmaydi."],
    [null, "Havoza olinadi", "Suv quvuri va chetlari o'rnatiladi, havoza yig'ishtiriladi."],
  ],
  mebel: [
    ["razmer", "O'lchash va loyiha", "Tayyor xonani o'lchab, rozetka va quvur joyini belgilaydi."],
    ["karkas", "Detallarni kesish", "Plitalar sexda kesilib, qirralari yopishtiriladi va qutilarda keltiriladi."],
    ["ornatma", "O'rnatma mebel", "Oshxona, shkaf va stenkani devorga mahkamlab, eshikchalarini tekislaydi."],
    [null, "Qolgan mebel", "Divan, kravat, stol, gilam va bezaklar joyiga qo'yiladi."],
  ],
  hovli: [
    ["tekislash", "Tekislash va belgilash", "Yerni tekislab, yo'lak, garaj va basseyn o'rnini belgilaydi. Suv uydan tashqariga oqsin."],
    ["qurilish", "Garaj va basseyn", "Garajni quradi, basseyn kosasini quyib, gidroizolyatsiya va mozaika qiladi.", "katta"],
    ["quvur", "Quvur va kabel", "Sug'orish quvuri va chiroq kabelini yo'lak va gazondan oldin ko'madi."],
    ["yolak", "Yo'lak terish", "Shag'al va qumni zichlab, ustidan yo'lak va mashina yo'lini teradi."],
    ["gazon", "Gazon", "Unumdor tuproq to'kib, gazon yozadi yoki urug' sepadi."],
    [null, "Daraxt va bezak", "Daraxt, buta va gul ekadi, chiroq va o'tirish joylarini o'rnatadi."],
  ],
};
const BIG = ['garaj', 'ikkiGaraj', 'navis', 'kattaHovuz', 'hovuz', 'spa'];
const BUILT_IN = /garnitur|shkaf|stenka|tvReyka|vitrina|orol/i;
/** Shu uyda usta bosib o'tadigan qadamlar: [{id, name, text}]. */
export function stepsOf(plan, design, index) {
  const h = design.house;
  const need = {
    nishab: h.roof !== 'tekis', tekis: h.roof === 'tekis', qavat: plan.floors.length > 1, issiqlik: WALLS[h.wallKind].lambda > 0.3,
    isitish: h.heat !== 'yoq', katta: design.items.some((i) => BIG.includes(i.type)),
  };
  return STEPS_OF[WORKS[index].id].filter((s) => !s[3] || need[s[3]]).map(([id, name, text]) => ({ id, name, text }));
}
/** Yarim qolgan ishda buyum ko'rinadimi: elektrikda chiroq yo'q, hovlida avval garaj, oxirida gul. */
function placed(type, stage, step) {
  const { place } = ITEMS[type];
  if (stage === STEP.hovli) return place !== 'yard' || (step !== 'tekislash' && BIG.includes(type)) || (type === 'toshYolak' && ['yolak', 'gazon'].includes(step));
  if (place === 'yard') return PLANTS.includes(type);
  if (stage === STEP.elektrik) return false;
  if (stage === STEP.santexnik) return step === 'isitish' && RADIATORS.includes(type);
  if (stage === STEP.mebel) return isPlumbing(type) || place === 'ceiling' || (step === 'ornatma' && BUILT_IN.test(type));
  return null;
}

/** Shu bosqichda buyum uyda bormi. stage null - uy bitgan, 5.5 - 5-bosqich tugagan, keyingisi boshlanmagan. step - ish ichidagi qadam. */
export function present(type, exact, step = null) {
  const { place } = ITEMS[type];
  if (exact === null) return true;
  const half = step === null ? null : placed(type, exact, step);
  if (half !== null) return half;
  if (place === 'yard') return PLANTS.includes(type) || exact >= STEP.hovli;
  if (exact >= STEP.mebel) return true;
  const stage = Math.floor(exact);
  if (place === 'ceiling') return stage === STEP.elektrik || stage > STEP.pol;
  return isPlumbing(type) && (stage === STEP.santexnik || stage >= STEP.malyar);
}

// ---------- Xona devori bo'ylab yo'l ----------

/** Devordan `off` ichkarida aylana yo'l: s - shimoli-g'arb burchakdan soat bo'yicha masofa. */
export function ring(room, off) {
  const [x, y, w, d] = [room.x + off, room.y + off, room.w - 2 * off, room.d - 2 * off];
  const length = 2 * (w + d);
  const corners = [0, w, w + d, 2 * w + d, length];
  const at = (s) => {
    const q = ((s % length) + length) % length;
    if (q <= w) return [x + q, y];
    if (q <= w + d) return [x + w, y + q - w];
    if (q <= 2 * w + d) return [x + w - (q - w - d), y + d];
    return [x, y + d - (q - 2 * w - d)];
  };
  return {
    length,
    at,
    corners,
    /** Devordagi joyning s qiymati. */
    s(side, t) {
      const lim = (v, m) => Math.min(m, Math.max(0, v));
      if (side === 'n') return lim(t - x, w);
      if (side === 'e') return w + lim(t - y, d);
      if (side === 's') return w + d + lim(x + w - t, w);
      return 2 * w + d + lim(y + d - t, d);
    },
    /** a dan b gacha nuqtalar. way: 1 soat bo'yicha, -1 teskari. */
    path(a, b, way) {
      let to = b;
      while ((to - a) * way < 0) to += way * length;
      const stops = [];
      for (let n = -2; n <= 2; n++) for (const c of corners.slice(0, 4)) stops.push(c + n * length);
      const mid = stops.filter((c) => (c - a) * way > 1e-6 && (to - c) * way > 1e-6).sort((p, q) => (p - q) * way);
      return { points: [a, ...mid, to].map(at), length: Math.abs(to - a), covers: (s) => [-1, 0, 1].some((n) => (s + n * length - a) * way > 0 && (to - s - n * length) * way > 0) };
    },
  };
}

export const far = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.hypot(...p.map((v, j) => v - points[i][j])), 0);

/** Simlar: {floor, lines: [{kind, points}], sockets, switches, lamps}. Nuqtalar [x, balandlik, y]. */
export function wiring(plan, design) {
  return plan.floors.map((f, floor) => {
    const out = { lines: [], sockets: [], switches: [], lamps: [], panel: null };
    const top = WALL_H - 0.16;
    const line = (kind, points) => out.lines.push({ kind, points });
    for (const room of f.rooms) {
      if (room.type === 'stairs') continue;
      const r = ring(room, 0.02);
      const holes = Object.keys(SIDES).flatMap((side) => openingsOn(design.openings, floor, plan.house, room, side)
        .map((o) => ({ o, side, t: SIDES[side].dir === 'h' ? o.x : o.y })));
      // Rozetkalar: har devorning bo'sh joyida
      for (const side of Object.keys(SIDES)) {
        const [lo, hi] = sideSpan(room, side);
        const spots = hi - lo > 3.4 ? [0.22, 0.78] : hi - lo > 1.6 ? [0.5] : [];
        for (const q of spots) {
          const want = lo + (hi - lo) * q;
          const clear = (t) => t > lo + 0.2 && t < hi - 0.2 && !holes.some((h) => h.side === side && Math.abs(h.t - t) < h.o.width / 2 + 0.2);
          const t = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9].map((v) => want + v).find(clear);
          if (t === undefined) continue;
          const [x, y] = r.at(r.s(side, t));
          out.sockets.push({ x, y, side, h: 0.3, room: room.id });
          line('kuch', [[x, top, y], [x, 0.3, y]]);
        }
      }
      for (let i = 0; i < 4; i++) {
        const [a, b] = [r.at(r.corners[i]), r.at(r.corners[i + 1])];
        line('kuch', [[a[0], top, a[1]], [b[0], top, b[1]]]);
      }
      // O'chirgich eshik yonida, undan shift o'rtasiga
      const door = holes.find((h) => h.o.kind === 'door' && h.o.b === room.id) ?? holes.find((h) => h.o.kind === 'door');
      const [cx, cy] = [room.x + room.w / 2, room.y + room.d / 2];
      out.lamps.push({ x: cx, y: cy, room: room.id });
      if (door) {
        const [lo, hi] = sideSpan(room, door.side);
        const right = door.t + door.o.width / 2 + 0.18;
        const t = right < hi - 0.1 ? right : Math.max(lo + 0.05, door.t - door.o.width / 2 - 0.18);
        const [x, y] = r.at(r.s(door.side, t));
        out.switches.push({ x, y, side: door.side, h: 0.9, room: room.id });
        const c = WALL_H - 0.03;
        const bend = SIDES[door.side].dir === 'h' ? [x, c, cy] : [cx, c, y];
        line('chiroq', [[x, 0.9, y], [x, c, y], bend, [cx, c, cy]]);
      }
    }
    const main = f.rooms.find((r) => r.type === 'corridor');
    const s = out.switches.find((v) => v.room === main.id);
    if (s) out.panel = s;
    out.length = out.lines.reduce((sum, l) => sum + far(l.points), 0);
    return out;
  });
}

const HOT = ['shishaDush', 'ikkiRakovina', 'tulipRakovina', 'bide', 'rakovina', 'osmaRakovina', 'vanna', 'erkinVanna', 'dush', 'garnitur', 'neoGarnitur', 'mattGarnitur', 'kirTumba', 'polKotyol', 'bak'];
const COLD = ['unitaz', 'osmaUnitaz', 'kirMashina', 'kirKolonna', 'nasosStansiya'];

/** Quvurlar: har hammom va oshxonada bitta tik quvur, undan devor bo'ylab jihozlargacha. */
export function piping(plan, design) {
  return plan.floors.map((f, floor) => {
    const out = { lines: [], risers: [], taps: [] };
    for (const room of f.rooms) {
      const mine = design.items.filter((i) => i.floor === floor && [...HOT, ...COLD].includes(i.type) && roomAt(f, i.x, i.y) === room);
      if (!mine.length) continue;
      const r = ring(room, 0.045);
      const points = mine.map((i) => {
        const side = Object.keys(SIDES).find((k) => SIDES[k].rot === i.rot);
        return { item: i, side, s: r.s(side, SIDES[side].dir === 'h' ? i.x : i.y) };
      });
      const doors = Object.keys(SIDES).flatMap((side) => openingsOn(design.openings, floor, plan.house, room, side)
        .filter((o) => o.sill < 0.6).map((o) => r.s(side, SIDES[side].dir === 'h' ? o.x : o.y)));
      const route = (from, to) => [1, -1].map((way) => r.path(from, to, way))
        .map((p) => ({ ...p, cost: p.length + 50 * doors.filter(p.covers).length })).sort((a, b) => a.cost - b.cost)[0];
      const riser = r.corners.slice(0, 4).map((c) => ({ c, cost: points.reduce((sum, p) => sum + route(c, p.s).cost, 0) }))
        .sort((a, b) => a.cost - b.cost)[0].c;
      const [rx, ry] = r.at(riser);
      out.risers.push({ x: rx, y: ry, room: room.id });
      for (const { item, s } of points) {
        const way = route(riser, s);
        const end = way.points.at(-1);
        const toilet = item.type.toLowerCase().includes('unitaz');
        const run = (kind, h, thick = 0) => out.lines.push({
          kind, room: room.id, thick, points: [...way.points.map(([x, y]) => [x, h, y]), ...(kind === 'oqova' ? [] : [[end[0], 0.62, end[1]]])],
        });
        run('sovuq', 0.42);
        if (HOT.includes(item.type)) run('issiq', 0.5);
        run('oqova', toilet ? 0.07 : 0.06, toilet ? 0.055 : 0.025);
        out.taps.push({ room: room.id, type: item.type });
      }
    }
    out.length = Object.fromEntries(['sovuq', 'issiq', 'oqova'].map((k) => [k, out.lines.filter((l) => l.kind === k).reduce((sum, l) => sum + far(l.points), 0)]));
    return out;
  });
}
