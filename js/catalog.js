// Qo'shsa bo'ladigan buyumlar. O'lchamlar metrda: w - eni, d - chuqurligi, h - balandligi.
// place: floor - polga, flat - polga yoyiladi, wall - devorga, ceiling - shiftga,
//        window va door - devor ichiga, yard - hovliga.
// trend - hozir urfda, alohida ro'yxatda ham chiqadi.
// fixed - skaner qilingan, rangi o'zgarmaydi. over - rom ustiga osiladi.

export const GROUPS = [
  { id: 'trend', name: 'Trenddagilar' },
  { id: 'living', name: 'Mehmonxona' },
  { id: 'bedroom', name: 'Yotoqxona' },
  { id: 'kitchen', name: 'Oshxona' },
  { id: 'bath', name: 'Hammom' },
  { id: 'decor', name: 'Bezak' },
  { id: 'wall', name: 'Devorga' },
  { id: 'opening', name: 'Rom va eshik' },
  { id: 'yard', name: 'Hovli' },
];

export const ITEMS = {
  divan: { name: 'Divan', group: 'living', place: 'floor', w: 2.2, d: 0.95, h: 0.94, color: '#c9c4b8' },
  charmDivan: { name: 'Naqshli charm divan', group: 'living', place: 'floor', w: 2.45, d: 0.85, h: 1, color: '#5a3d28', fixed: true },
  burchakDivan: { name: 'Burchak divan', group: 'living', place: 'floor', w: 2.6, d: 1.7, h: 0.85, color: '#8d8778' },
  kreslo: { name: 'Kreslo', group: 'living', place: 'floor', w: 0.86, d: 0.82, h: 0.95, color: '#c9c4b8' },
  zamonaviyKreslo: { name: 'Zamonaviy kreslo', group: 'living', place: 'floor', w: 0.78, d: 0.95, h: 0.95, color: '#26282a', fixed: true },
  jurnalStoli: { name: 'Jurnal stoli', group: 'living', place: 'floor', w: 1.1, d: 0.6, h: 0.6, color: '#9c9184', fixed: true },
  tvTumba: { name: 'Televizor va tumba', group: 'living', place: 'floor', w: 1.8, d: 0.42, h: 1.4, color: '#4a3524', fixed: true },
  stenka: { name: 'Stenka', group: 'living', place: 'floor', w: 2.8, d: 0.45, h: 2.2, color: '#a98a66' },
  kitobJavon: { name: 'Kitob javoni', group: 'living', place: 'floor', w: 1, d: 0.35, h: 2, color: '#8a6a49' },
  tortma: { name: 'Javon va tortmalar', group: 'living', place: 'floor', w: 1.1, d: 0.48, h: 1.81, color: '#b08a60', fixed: true },
  ovqatStoli: { name: "Stol va 6 stul", group: 'living', place: 'floor', w: 2, d: 2, h: 0.95, color: '#8d6844' },
  xontaxta: { name: "Xontaxta va ko'rpacha", group: 'living', place: 'floor', w: 2.4, d: 2, h: 0.38, color: '#8e2231' },
  velyurDivan: { name: 'Velyur divan, tilla oyoqli', group: 'living', trend: true, place: 'floor', w: 2.3, d: 0.95, h: 0.86, color: '#2f5a50' },
  velyurKreslo: { name: 'Velyur kreslo', group: 'living', trend: true, place: 'floor', w: 0.86, d: 0.84, h: 0.86, color: '#2f5a50' },
  bukleDivan: { name: 'Yumaloq bukle divan', group: 'living', trend: true, place: 'floor', w: 2.55, d: 1.3, h: 0.8, color: '#e2dccf' },
  modulDivan: { name: 'Katta modulli divan', group: 'living', trend: true, place: 'floor', w: 3.2, d: 2.1, h: 0.86, color: '#a79f92' },
  chesterfild: { name: 'Chesterfild divan', group: 'living', trend: true, place: 'floor', w: 2, d: 0.9, h: 0.8, color: '#26282a', fixed: true },
  klassikKreslo: { name: "O'ymakor kreslo", group: 'living', trend: true, place: 'floor', w: 0.71, d: 0.7, h: 1.12, color: '#5d6b5c', fixed: true },
  loungeKreslo: { name: 'Aylanma kreslo', group: 'living', trend: true, place: 'floor', w: 0.88, d: 1.04, h: 1.02, color: '#6b4a38', fixed: true },
  puf: { name: 'Charm puf', group: 'living', trend: true, place: 'floor', w: 0.72, d: 0.51, h: 0.51, color: '#33261f', fixed: true },
  marmarStol: { name: 'Marmar jurnal stoli', group: 'living', trend: true, place: 'floor', w: 1, d: 1, h: 0.6, color: '#dedede', fixed: true },
  dizaynStol: { name: 'Dizayner stol', group: 'living', trend: true, place: 'floor', w: 1.1, d: 1.1, h: 0.34, color: '#2b2a29', fixed: true },
  tvReyka: { name: 'Reykali TV zona', group: 'living', trend: true, place: 'floor', w: 3, d: 0.42, h: 2.5, color: '#9a7750' },
  vitrina: { name: 'Oynali vitrina', group: 'living', trend: true, place: 'floor', w: 1, d: 0.42, h: 2.15, color: '#efece4' },
  katakJavon: { name: 'Katakli javon', group: 'living', trend: true, place: 'floor', w: 1.11, d: 0.38, h: 1.9, color: '#c2a37c', fixed: true },

  kravat: { name: 'Ikki kishilik kravat', group: 'bedroom', place: 'floor', w: 1.75, d: 2.1, h: 1.1, color: '#7d8a99' },
  birKravat: { name: 'Bir kishilik kravat', group: 'bedroom', place: 'floor', w: 1, d: 2.05, h: 1, color: '#7f927f' },
  tumba: { name: 'Tumba va chiroq', group: 'bedroom', place: 'floor', w: 0.48, d: 0.42, h: 0.85, color: '#a87c50', fixed: true },
  shkaf: { name: 'Shkaf', group: 'bedroom', place: 'floor', w: 1.8, d: 0.6, h: 2.2, color: '#c2ad90' },
  tryumo: { name: "Pardoz stoli va ko'zgu", group: 'bedroom', place: 'floor', w: 1, d: 0.45, h: 1.6, color: '#b0906a' },
  ishStoli: { name: 'Ish stoli va stul', group: 'bedroom', place: 'floor', w: 1.3, d: 1.1, h: 1.2, color: '#a07a52' },
  karetkaKravat: { name: 'Karetka kravat', group: 'bedroom', trend: true, place: 'floor', w: 2, d: 2.2, h: 1.5, color: '#8a7f78' },
  bukleKravat: { name: 'Bukle kravat', group: 'bedroom', trend: true, place: 'floor', w: 2, d: 2.25, h: 1, color: '#ded6c8' },
  kupeShkaf: { name: "Kupe shkaf, ko'zguli", group: 'bedroom', trend: true, place: 'floor', w: 2.4, d: 0.65, h: 2.4, color: '#a98a66' },
  neoKomod: { name: 'Neoklassik komod', group: 'bedroom', trend: true, place: 'floor', w: 1.2, d: 0.46, h: 0.84, color: '#efece4' },
  ledTryumo: { name: "Chiroqli ko'zgu va pardoz stoli", group: 'bedroom', trend: true, place: 'floor', w: 1.2, d: 0.85, h: 1.65, color: '#f1efe9' },
  beshik: { name: 'Bolalar karavoti', group: 'bedroom', trend: true, place: 'floor', w: 1.25, d: 0.68, h: 0.92, color: '#f3f1ec' },

  garnitur: { name: 'Oshxona garnituri', group: 'kitchen', place: 'floor', w: 2.4, d: 0.62, h: 2.2, color: '#d5d8d3' },
  muzlatgich: { name: 'Muzlatgich', group: 'kitchen', place: 'floor', w: 0.65, d: 0.66, h: 1.9, color: '#b4b8bb' },
  orolcha: { name: 'Orolcha va kursilar', group: 'kitchen', place: 'floor', w: 1.7, d: 1.2, h: 0.95, color: '#4d5a53' },
  kichikStol: { name: 'Stol va 4 stul', group: 'kitchen', place: 'floor', w: 1.2, d: 1.8, h: 0.95, color: '#a37b52' },
  davraStol: { name: 'Davra stol va 4 stul', group: 'kitchen', place: 'floor', w: 1.8, d: 1.8, h: 0.97, color: '#4a2418', fixed: true },
  plita: { name: 'Plita', group: 'kitchen', place: 'floor', w: 0.56, d: 0.72, h: 0.94, color: '#e8e8e4', fixed: true },
  neoGarnitur: { name: 'Neoklassik garnitur', group: 'kitchen', trend: true, place: 'floor', w: 3, d: 0.62, h: 2.4, color: '#efebe0' },
  mattGarnitur: { name: 'Tutqichsiz mat garnitur', group: 'kitchen', trend: true, place: 'floor', w: 3, d: 0.62, h: 2.3, color: '#3c4440' },
  marmarOrol: { name: 'Marmar orol va 3 kursi', group: 'kitchen', trend: true, place: 'floor', w: 2.2, d: 1.35, h: 0.95, color: '#dedbd4' },
  marmarOvqat: { name: 'Marmar stol va 6 velyur stul', group: 'kitchen', trend: true, place: 'floor', w: 2, d: 2, h: 0.88, color: '#6f7f78' },
  ikkiMuzlatgich: { name: 'Ikki eshikli muzlatgich', group: 'kitchen', trend: true, place: 'floor', w: 0.92, d: 0.74, h: 1.8, color: '#6d7175' },

  vanna: { name: 'Vanna', group: 'bath', place: 'floor', w: 1.65, d: 0.72, h: 0.6, color: '#ffffff' },
  dush: { name: 'Dush kabinasi', group: 'bath', place: 'floor', w: 0.9, d: 0.9, h: 2.05, color: '#dfe8ea' },
  unitaz: { name: 'Unitaz', group: 'bath', place: 'floor', w: 0.4, d: 0.66, h: 0.8, color: '#ffffff' },
  rakovina: { name: "Rakovina va ko'zgu", group: 'bath', place: 'floor', w: 0.6, d: 0.45, h: 1.85, color: '#8a6a49' },
  kirMashina: { name: 'Kir yuvish mashinasi', group: 'bath', place: 'floor', w: 0.6, d: 0.55, h: 0.85, color: '#f2f4f5' },
  erkinVanna: { name: 'Erkin turadigan vanna', group: 'bath', trend: true, place: 'floor', w: 1.7, d: 0.8, h: 0.9, color: '#ffffff' },
  osmaUnitaz: { name: 'Osma unitaz', group: 'bath', trend: true, place: 'floor', w: 0.56, d: 0.72, h: 1.1, color: '#ffffff' },
  osmaRakovina: { name: "Osma rakovina, chiroqli ko'zgu", group: 'bath', trend: true, place: 'floor', w: 0.9, d: 0.48, h: 1.9, color: '#8a6a49' },

  gilam: { name: 'Gilam', group: 'decor', place: 'flat', w: 3, d: 2, h: 0.02, color: '#8a2530' },
  kichikGilam: { name: 'Kichik gilam', group: 'decor', place: 'flat', w: 1.6, d: 1, h: 0.02, color: '#2f5560' },
  gul: { name: 'Tuvakdagi gul', group: 'decor', place: 'floor', w: 0.56, d: 0.6, h: 1.35, color: '#c96f4a', fixed: true },
  bargliGul: { name: 'Bargli gul', group: 'decor', place: 'floor', w: 0.7, d: 0.66, h: 0.84, color: '#c96f4a', fixed: true },
  torsher: { name: 'Torsher', group: 'decor', place: 'floor', w: 0.45, d: 0.45, h: 1.6, color: '#e6d9bd' },
  lyustra: { name: 'Lyustra', group: 'decor', place: 'ceiling', w: 0.8, d: 0.8, h: 0.8, color: '#b08d45', fixed: true },
  osmaChiroq: { name: 'Osma chiroq', group: 'decor', place: 'ceiling', w: 0.43, d: 0.43, h: 0.95, color: '#e8e6e0', fixed: true },
  ventilyator: { name: 'Shift ventilyatori', group: 'decor', place: 'ceiling', w: 1.3, d: 1.3, h: 0.46, color: '#30302f', fixed: true },
  poyabzal: { name: 'Poyabzal javoni', group: 'decor', place: 'floor', w: 0.9, d: 0.35, h: 0.9, color: '#a07a52' },
  halqaLyustra: { name: 'LED halqa lyustra', group: 'decor', trend: true, place: 'ceiling', w: 0.85, d: 0.85, h: 0.75, color: '#c79f58' },
  klassikLyustra: { name: 'Klassik lyustra', group: 'decor', trend: true, place: 'ceiling', w: 0.8, d: 0.87, h: 0.85, color: '#b08d45', fixed: true },
  liniyaChiroq: { name: 'Uzun LED chiroq', group: 'decor', trend: true, place: 'ceiling', w: 1.3, d: 0.06, h: 1.05, color: '#1f2226' },
  yoyTorsher: { name: 'Yoysimon torsher', group: 'decor', trend: true, place: 'floor', w: 1.3, d: 0.4, h: 2, color: '#efe6d2' },
  oqGilam: { name: 'Paxmoq gilam', group: 'decor', trend: true, place: 'flat', w: 2.8, d: 2, h: 0.03, color: '#e6e0d3' },

  oyna: { name: "Katta ko'zgu", group: 'wall', place: 'wall', w: 1, d: 0.05, h: 1.5, z: 0.45, color: '#c5a05a', fixed: true },
  yumaloqOyna: { name: "Yumaloq ko'zgu", group: 'wall', place: 'wall', w: 0.8, d: 0.05, h: 0.8, z: 1.15, color: '#30343a' },
  rasm: { name: 'Rasm', group: 'wall', place: 'wall', w: 1, d: 0.05, h: 0.77, z: 1.3, color: '#8a6a3a', fixed: true },
  soat: { name: 'Devor soati', group: 'wall', place: 'wall', w: 0.34, d: 0.05, h: 0.34, z: 1.75, color: '#c9ced2', fixed: true },
  parda: { name: 'Parda', group: 'wall', place: 'wall', w: 2.4, d: 0.24, h: 2.55, z: 0.04, color: '#b8ab97', over: true },
  devorTv: { name: 'Devor televizori', group: 'wall', place: 'wall', w: 1.45, d: 0.07, h: 0.84, z: 1.05, color: '#16181c' },
  javon: { name: 'Devor javoni', group: 'wall', place: 'wall', w: 1, d: 0.24, h: 0.4, z: 1.45, color: '#9a6b42' },
  konditsioner: { name: 'Konditsioner', group: 'wall', place: 'wall', w: 0.9, d: 0.22, h: 0.3, z: 2.3, color: '#f7f8f8' },
  bra: { name: 'Devor chirogi', group: 'wall', place: 'wall', w: 0.2, d: 0.2, h: 0.35, z: 1.6, color: '#e6d9bd' },
  ledOyna: { name: "Arkali chiroqli ko'zgu", group: 'wall', trend: true, place: 'wall', w: 0.8, d: 0.05, h: 1.8, z: 0.3, color: '#c79f58' },
  reykaPanel: { name: 'Reykali panel', group: 'wall', trend: true, place: 'wall', w: 1.2, d: 0.05, h: 2.6, z: 0.08, color: '#9a7750' },
  abstraktRasm: { name: 'Uch bo\'lakli rasm', group: 'wall', trend: true, place: 'wall', w: 1.5, d: 0.04, h: 0.8, z: 1.3, color: '#b5674a' },

  fortochka: { name: 'Kichik rom', group: 'opening', place: 'window', w: 0.6, h: 0.7, z: 1.5 },
  rom1: { name: 'Bir tavaqali rom', group: 'opening', place: 'window', w: 0.8, h: 1.4, z: 0.9 },
  rom2: { name: 'Ikki tavaqali rom', group: 'opening', place: 'window', w: 1.4, h: 1.4, z: 0.9 },
  rom3: { name: 'Uch tavaqali rom', group: 'opening', place: 'window', w: 2, h: 1.4, z: 0.9 },
  vitraj: { name: 'Poldan shiftgacha rom', group: 'opening', place: 'window', w: 2.4, h: 2.3, z: 0.1 },
  eshik: { name: 'Xona eshigi', group: 'opening', place: 'door', w: 0.9, h: 2.1, z: 0 },
  ikkiEshik: { name: 'Ikki tavaqali eshik', group: 'opening', place: 'door', w: 1.4, h: 2.1, z: 0 },

  daraxt: { name: 'Mevali daraxt', group: 'yard', place: 'yard', w: 2.4, d: 2.4, h: 4.3, color: '#5d8f3f', fixed: true },
  keksaDaraxt: { name: 'Eman daraxti', group: 'yard', place: 'yard', w: 2.6, d: 2.6, h: 4.6, color: '#4f7a35', fixed: true },
  archa: { name: 'Archa', group: 'yard', place: 'yard', w: 1.6, d: 1.6, h: 4.6, color: '#2f6b4a', fixed: true },
  buta: { name: 'Buta', group: 'yard', place: 'yard', w: 0.9, d: 0.9, h: 1.1, color: '#4e8b45', fixed: true },
  gulzor: { name: 'Gulzor', group: 'yard', place: 'yard', w: 2, d: 0.8, h: 0.7, color: '#d6456b', fixed: true },
  sori: { name: "So'ri", group: 'yard', place: 'yard', w: 2.4, d: 2, h: 1, color: '#7a5434' },
  ishkom: { name: 'Uzum ishkomi', group: 'yard', place: 'yard', w: 3.6, d: 2.6, h: 2.6, color: '#5b8d3c', fixed: true },
  mashina: { name: 'Mashina (chexol ostida)', group: 'yard', place: 'yard', w: 1.85, d: 4.4, h: 1.42, color: '#3f473c', fixed: true },
  hovuz: { name: 'Hovuz', group: 'yard', place: 'yard', w: 5, d: 2.8, h: 0.15, color: '#3f9fb8' },
  skameyka: { name: 'Skameyka', group: 'yard', place: 'yard', w: 1.3, d: 0.56, h: 1, color: '#6b2f2c' },
  bogStoli: { name: "Bog' stoli va 2 stul", group: 'yard', place: 'yard', w: 0.8, d: 1.85, h: 0.86, color: '#a5703f', fixed: true },
  hovliChiroq: { name: "Hovli chirog'i", group: 'yard', place: 'yard', w: 0.4, d: 0.4, h: 2.4, color: '#30343a' },
  tandir: { name: 'Tandir', group: 'yard', trend: true, place: 'yard', w: 1.3, d: 1.1, h: 1.08, color: '#c39a6b' },
  belanchak: { name: 'Belanchak', group: 'yard', trend: true, place: 'yard', w: 2, d: 1.25, h: 1.95, color: '#b9b09c' },
  rotang: { name: "Rotang to'plam", group: 'yard', trend: true, place: 'yard', w: 2.7, d: 2, h: 0.75, color: '#e3dccb' },
};

// Bir-birining o'rniga qo'yiladigan buyumlar.
const KINDS = [
  ['divan', 'velyurDivan', 'bukleDivan', 'modulDivan', 'burchakDivan', 'charmDivan', 'chesterfild', 'xontaxta'],
  ['kreslo', 'velyurKreslo', 'klassikKreslo', 'zamonaviyKreslo', 'loungeKreslo', 'puf'],
  ['jurnalStoli', 'marmarStol', 'dizaynStol'],
  ['tvTumba', 'tvReyka', 'stenka'],
  ['kitobJavon', 'katakJavon', 'tortma', 'vitrina', 'poyabzal'],
  ['ovqatStoli', 'marmarOvqat', 'davraStol', 'kichikStol', 'orolcha', 'marmarOrol', 'xontaxta'],
  ['kravat', 'karetkaKravat', 'bukleKravat', 'birKravat', 'beshik'],
  ['shkaf', 'kupeShkaf', 'stenka'],
  ['tryumo', 'ledTryumo', 'neoKomod', 'ishStoli', 'tumba'],
  ['garnitur', 'neoGarnitur', 'mattGarnitur'],
  ['muzlatgich', 'ikkiMuzlatgich'],
  ['vanna', 'erkinVanna', 'dush'],
  ['unitaz', 'osmaUnitaz'],
  ['rakovina', 'osmaRakovina'],
  ['gilam', 'oqGilam', 'kichikGilam'],
  ['lyustra', 'halqaLyustra', 'klassikLyustra', 'liniyaChiroq', 'osmaChiroq', 'ventilyator'],
  ['torsher', 'yoyTorsher'],
  ['gul', 'bargliGul'],
  ['oyna', 'ledOyna', 'yumaloqOyna'],
  ['rasm', 'abstraktRasm', 'soat', 'javon', 'devorTv', 'reykaPanel'],
  ['fortochka', 'rom1', 'rom2', 'rom3', 'vitraj'],
  ['eshik', 'ikkiEshik'],
  ['daraxt', 'keksaDaraxt', 'archa', 'buta', 'gulzor'],
  ['sori', 'rotang', 'bogStoli', 'belanchak', 'skameyka', 'ishkom'],
];

/** Shu buyum o'rniga qo'ysa bo'ladigan boshqa turlar. */
export const alternatives = (type) => {
  const found = KINDS.filter((k) => k.includes(type)).flat();
  const same = Object.keys(ITEMS).filter((t) => ITEMS[t].place === ITEMS[type].place && ITEMS[t].group === ITEMS[type].group);
  return [...new Set(found.length ? found : same)].filter((t) => t !== type);
};

// ---------- Zina ----------

export const STEPS = {
  eman: { name: "To'q eman", color: '#8d6844', texture: 'yogoch' },
  ochEman: { name: 'Och eman', color: '#c9a878', texture: 'yogoch' },
  yongoq: { name: "Yong'oq", color: '#5d402b', texture: 'yongoq' },
  oqMarmar: { name: 'Oq marmar', color: '#dedbd4', texture: 'marmar', rough: 0.25 },
  granit: { name: 'Qora granit', color: '#3b3b3d', texture: 'marmar', rough: 0.2 },
  beton: { name: 'Beton', color: '#a3a19c', texture: 'beton' },
};
export const RAILS = {
  yogoch: "Yog'och panjara", shisha: 'Shisha', temir: 'Qora temir', oltin: 'Tilla naqshli',
};
export const RUNNERS = { yoq: "Yo'q", qizil: "Qizil yo'lakcha", kulrang: "Kulrang yo'lakcha", yashil: "Yashil yo'lakcha" };
export const STAIRS = { step: 'eman', rail: 'yogoch', runner: 'yoq' };

export const FLOORS = {
  laminat: { name: 'Laminat', color: '#a9825a', texture: 'laminat' },
  eman: { name: "To'q eman", color: '#7a5c3f', texture: 'eman' },
  parket: { name: 'Parket', color: '#94704e', texture: 'parket' },
  oqKafel: { name: 'Oq marmar', color: '#dcdad4', texture: 'marmar', rough: 0.35, wet: true },
  kulrangKafel: { name: 'Kulrang kafel', color: '#8b8f8d', texture: 'kafel', rough: 0.7, wet: true },
  kovrolin: { name: 'Kovrolin', color: '#a39a8c', texture: 'paxmoq' },
  granitKafel: { name: 'Granit kafel', tile: 'beton', wet: true },
  marmarKafel: { name: 'Katta marmar', tile: 'marmarOq', wet: true },
  qoraMarmar: { name: 'Qora marmar', tile: 'marmarQora', wet: true },
  shaxmat: { name: 'Shaxmat', tile: 'shaxmat', wet: true },
  olti: { name: 'Olti burchak', tile: 'olti', wet: true },
  naqsh: { name: 'Milliy naqsh', tile: 'naqsh', wet: true },
  yogochKafel: { name: "Yog'ochsimon kafel", tile: 'yogoch', wet: true },
  terrazzo: { name: 'Terrazzo', tile: 'terrazzo', wet: true },
};

/** Devor kafellari. size - naqsh takrori, metr. tint - xona rangiga bo'yaladi. */
export const TILES = {
  koshin: { name: 'Mayda koshin', tint: true },
  metro: { name: 'Kabanchik', kind: 'metro', size: [0.8, 0.8], color: '#ffffff', grout: '#c9c6bf', tint: true, rough: 0.12, bump: 2 },
  metroYashil: { name: 'Zumrad kabanchik', kind: 'metro', size: [0.8, 0.8], color: '#1a4338', grout: '#b9b39f', rough: 0.1, bump: 2 },
  marmarOq: { name: 'Katta marmar, 60x120', kind: 'marmar', size: [1.2, 2.4], tile: [0.6, 1.2], color: '#eeece7', cloud: '#b9b7b2', vein: '#85837f', grout: '#cfccc5', rough: 0.12 },
  marmarBej: { name: 'Bej marmar, 30x60', kind: 'marmar', size: [1.2, 1.2], tile: [0.6, 0.3], color: '#dccdb4', cloud: '#b99a72', vein: '#a2855f', grout: '#c4b69d', rough: 0.2 },
  marmarQora: { name: 'Qora marmar, tilla tomirli', kind: 'marmar', size: [1.2, 2.4], tile: [0.6, 1.2], color: '#1d1e21', cloud: '#3a3c42', vein: '#c39a55', grout: '#333437', rough: 0.1 },
  beton: { name: 'Beton uslubi, 60x60', kind: 'beton', size: [1.2, 1.2], color: '#a5a39e', grout: '#86847f', rough: 0.55 },
  naqsh: { name: 'Milliy naqsh', kind: 'naqsh', size: [0.8, 0.8], grout: '#d8d2c2', rough: 0.2 },
  olti: { name: 'Olti burchak', kind: 'olti', size: [0.8, 0.6928], colors: ['#efede7', '#e2dfd7', '#b9bcba', '#efede7', '#8b9391'], grout: '#cfccc5', gap: 0.003, rough: 0.3 },
  mozaika: { name: 'Moviy mozaika', kind: 'mozaika', size: [0.8, 0.8], colors: ['#2b7f93', '#3f9aa8', '#6fb7bd', '#1f5f7c', '#a9d2d2', '#2f6f9a'], grout: '#dfe5e3', rough: 0.1, bump: 1.6 },
  shaxmat: { name: 'Shaxmat', kind: 'shaxmat', size: [1.2, 1.2], grout: '#8b8a86', rough: 0.2 },
  yogoch: { name: "Yog'ochsimon", kind: 'yogoch', size: [2.4, 1.2], color: '#a9835a', grout: '#6d5238', rough: 0.5 },
  terrazzo: { name: 'Terrazzo', kind: 'terrazzo', size: [1.2, 1.2], color: '#e6e1d7', grout: '#c9c4b9', rough: 0.3 },
};

/** Devor pardozi: hammomdan boshqa xonalarda. */
export const FINISHES = {
  boyoq: { name: "Oddiy bo'yoq", texture: 'boyoq' },
  dekor: { name: 'Dekorativ suvoq', texture: 'suvoq' },
  mikrobeton: { name: 'Mikrobeton', texture: 'beton' },
  gulqogoz: { name: "Gulqog'oz", tile: 'gulqogoz' },
};

export const FACADES = {
  suvoq: { name: 'Suvoq', texture: 'suvoq', color: '#e2d8c4' },
  gisht: { name: "G'isht", texture: 'gisht', color: '#9a6a52' },
  tosh: { name: 'Travertin', texture: 'marmar', color: '#c9b592' },
};

export const ROOFS = { shatyor: "To'rt nishabli", ikkiNishab: 'Ikki nishabli', tekis: 'Tekis' };

export const COLORS = {
  wall: ['#f7f4ec', '#e6dfd0', '#d3d8dc', '#dfe0d6', '#d9c3a5', '#c9d6c4', '#a9c4c6', '#c4d2e6', '#e8c9c2', '#d5cde2', '#8fa08a', '#4f6473'],
  facade: ['#e2d8c4', '#f1efea', '#c9b592', '#9a6a52', '#7d4635', '#b9c0c4', '#8b9a8a', '#5e6a72'],
  roof: ['#7a4030', '#5a3a2c', '#2f3d4c', '#3d5a45', '#6d7378', '#1f2429'],
  frame: ['#ffffff', '#6b4428', '#a8743f', '#4a4f55', '#1f2226'],
  door: ['#86684c', '#5a3a24', '#c79a68', '#f3f1ea', '#3c4a45', '#2b2d31'],
  item: ['#c9c4b8', '#7d8a99', '#2f4858', '#8d8778', '#b07a45', '#8e2231', '#7f927f', '#4d5a53', '#c2ad90', '#8d6844', '#efeeea', '#2b2d30'],
};
