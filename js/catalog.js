// Qo'shsa bo'ladigan buyumlar. O'lchamlar metrda: w - eni, d - chuqurligi, h - balandligi.
// place: floor - polga, flat - polga yoyiladi, wall - devorga, ceiling - shiftga,
//        window va door - devor ichiga, yard - hovliga.

export const GROUPS = [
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
  divan: { name: 'Divan', group: 'living', place: 'floor', w: 2.2, d: 0.95, h: 0.85, color: '#5b7a8c' },
  burchakDivan: { name: 'Burchak divan', group: 'living', place: 'floor', w: 2.6, d: 1.7, h: 0.85, color: '#8b7d6b' },
  kreslo: { name: 'Kreslo', group: 'living', place: 'floor', w: 0.9, d: 0.9, h: 0.85, color: '#c98b4b' },
  jurnalStoli: { name: 'Jurnal stoli', group: 'living', place: 'floor', w: 1.1, d: 0.6, h: 0.42, color: '#9a6b42' },
  tvTumba: { name: 'Televizor va tumba', group: 'living', place: 'floor', w: 1.8, d: 0.42, h: 1.4, color: '#7d5535' },
  stenka: { name: 'Stenka', group: 'living', place: 'floor', w: 2.8, d: 0.45, h: 2.2, color: '#a87c50' },
  kitobJavon: { name: 'Kitob javoni', group: 'living', place: 'floor', w: 1, d: 0.35, h: 2, color: '#8a5f3c' },
  ovqatStoli: { name: "Stol va 6 stul", group: 'living', place: 'floor', w: 2, d: 2, h: 0.95, color: '#94643c' },
  xontaxta: { name: "Xontaxta va ko'rpacha", group: 'living', place: 'floor', w: 2.4, d: 2, h: 0.38, color: '#a3203b' },

  kravat: { name: 'Ikki kishilik kravat', group: 'bedroom', place: 'floor', w: 1.75, d: 2.1, h: 1.1, color: '#6f86a6' },
  birKravat: { name: 'Bir kishilik kravat', group: 'bedroom', place: 'floor', w: 1, d: 2.05, h: 1, color: '#7ba38c' },
  tumba: { name: 'Tumba va chiroq', group: 'bedroom', place: 'floor', w: 0.48, d: 0.42, h: 0.85, color: '#9a6b42' },
  shkaf: { name: 'Shkaf', group: 'bedroom', place: 'floor', w: 1.8, d: 0.6, h: 2.2, color: '#d8c6ad' },
  tryumo: { name: "Pardoz stoli va ko'zgu", group: 'bedroom', place: 'floor', w: 1, d: 0.45, h: 1.6, color: '#c9ad88' },
  ishStoli: { name: 'Ish stoli va stul', group: 'bedroom', place: 'floor', w: 1.3, d: 1.1, h: 1.2, color: '#a87c50' },

  garnitur: { name: 'Oshxona garnituri', group: 'kitchen', place: 'floor', w: 2.4, d: 0.62, h: 2.2, color: '#dfe5e2' },
  muzlatgich: { name: 'Muzlatgich', group: 'kitchen', place: 'floor', w: 0.65, d: 0.66, h: 1.9, color: '#cfd4d8' },
  orolcha: { name: 'Orolcha va kursilar', group: 'kitchen', place: 'floor', w: 1.7, d: 1.2, h: 0.95, color: '#50625c' },
  kichikStol: { name: 'Stol va 4 stul', group: 'kitchen', place: 'floor', w: 1.2, d: 1.8, h: 0.95, color: '#b98a5c' },

  vanna: { name: 'Vanna', group: 'bath', place: 'floor', w: 1.65, d: 0.72, h: 0.6, color: '#ffffff' },
  dush: { name: 'Dush kabinasi', group: 'bath', place: 'floor', w: 0.9, d: 0.9, h: 2.05, color: '#dfe8ea' },
  unitaz: { name: 'Unitaz', group: 'bath', place: 'floor', w: 0.4, d: 0.66, h: 0.8, color: '#ffffff' },
  rakovina: { name: "Rakovina va ko'zgu", group: 'bath', place: 'floor', w: 0.6, d: 0.45, h: 1.85, color: '#8fa9ad' },
  kirMashina: { name: 'Kir yuvish mashinasi', group: 'bath', place: 'floor', w: 0.6, d: 0.55, h: 0.85, color: '#f2f4f5' },

  gilam: { name: 'Gilam', group: 'decor', place: 'flat', w: 3, d: 2, h: 0.02, color: '#9d2f3f' },
  kichikGilam: { name: 'Kichik gilam', group: 'decor', place: 'flat', w: 1.6, d: 1, h: 0.02, color: '#2f6f7a' },
  gul: { name: 'Tuvakdagi gul', group: 'decor', place: 'floor', w: 0.5, d: 0.5, h: 1.2, color: '#c96f4a' },
  torsher: { name: 'Torsher', group: 'decor', place: 'floor', w: 0.45, d: 0.45, h: 1.6, color: '#f0dcae' },
  lyustra: { name: 'Lyustra', group: 'decor', place: 'ceiling', w: 0.8, d: 0.8, h: 0.6, color: '#d9b45b' },
  poyabzal: { name: 'Poyabzal javoni', group: 'decor', place: 'floor', w: 0.9, d: 0.35, h: 0.9, color: '#a87c50' },

  oyna: { name: "Katta ko'zgu", group: 'wall', place: 'wall', w: 0.7, d: 0.05, h: 1.6, z: 0.35, color: '#c5a05a' },
  yumaloqOyna: { name: "Yumaloq ko'zgu", group: 'wall', place: 'wall', w: 0.8, d: 0.05, h: 0.8, z: 1.15, color: '#30343a' },
  rasm: { name: 'Rasm', group: 'wall', place: 'wall', w: 1, d: 0.05, h: 0.7, z: 1.3, color: '#0c747b' },
  devorTv: { name: 'Devor televizori', group: 'wall', place: 'wall', w: 1.45, d: 0.07, h: 0.84, z: 1.05, color: '#16181c' },
  javon: { name: 'Devor javoni', group: 'wall', place: 'wall', w: 1, d: 0.24, h: 0.4, z: 1.45, color: '#9a6b42' },
  konditsioner: { name: 'Konditsioner', group: 'wall', place: 'wall', w: 0.9, d: 0.22, h: 0.3, z: 2.3, color: '#f7f8f8' },
  bra: { name: 'Devor chirogi', group: 'wall', place: 'wall', w: 0.2, d: 0.2, h: 0.35, z: 1.6, color: '#f0dcae' },

  fortochka: { name: 'Kichik rom', group: 'opening', place: 'window', w: 0.6, h: 0.7, z: 1.5 },
  rom1: { name: 'Bir tavaqali rom', group: 'opening', place: 'window', w: 0.8, h: 1.4, z: 0.9 },
  rom2: { name: 'Ikki tavaqali rom', group: 'opening', place: 'window', w: 1.4, h: 1.4, z: 0.9 },
  rom3: { name: 'Uch tavaqali rom', group: 'opening', place: 'window', w: 2, h: 1.4, z: 0.9 },
  vitraj: { name: 'Poldan shiftgacha rom', group: 'opening', place: 'window', w: 2.4, h: 2.3, z: 0.1 },
  eshik: { name: 'Xona eshigi', group: 'opening', place: 'door', w: 0.9, h: 2.1, z: 0 },
  ikkiEshik: { name: 'Ikki tavaqali eshik', group: 'opening', place: 'door', w: 1.4, h: 2.1, z: 0 },

  daraxt: { name: 'Mevali daraxt', group: 'yard', place: 'yard', w: 2.4, d: 2.4, h: 3.6, color: '#5d8f3f' },
  archa: { name: 'Archa', group: 'yard', place: 'yard', w: 1.6, d: 1.6, h: 3.8, color: '#2f6b4a' },
  buta: { name: 'Buta', group: 'yard', place: 'yard', w: 0.9, d: 0.9, h: 0.8, color: '#4e8b45' },
  gulzor: { name: 'Gulzor', group: 'yard', place: 'yard', w: 2, d: 0.8, h: 0.5, color: '#d6456b' },
  sori: { name: "So'ri", group: 'yard', place: 'yard', w: 2.4, d: 2, h: 1, color: '#8a5a35' },
  ishkom: { name: 'Uzum ishkomi', group: 'yard', place: 'yard', w: 3.6, d: 2.6, h: 2.5, color: '#5b8d3c' },
  mashina: { name: 'Mashina', group: 'yard', place: 'yard', w: 1.85, d: 4.4, h: 1.45, color: '#dfe3e6' },
  hovuz: { name: 'Hovuz', group: 'yard', place: 'yard', w: 5, d: 2.8, h: 0.15, color: '#4fb3d1' },
  skameyka: { name: 'Skameyka', group: 'yard', place: 'yard', w: 1.6, d: 0.6, h: 0.85, color: '#94643c' },
  hovliChiroq: { name: "Hovli chirog'i", group: 'yard', place: 'yard', w: 0.4, d: 0.4, h: 2.4, color: '#30343a' },
};

export const FLOORS = {
  laminat: { name: 'Laminat', color: '#d0ab7c', texture: 'wood' },
  eman: { name: "To'q eman", color: '#8f6240', texture: 'wood' },
  parket: { name: 'Parket', color: '#bd8a58', texture: 'parquet' },
  oqKafel: { name: 'Oq kafel', color: '#f1f1ec', texture: 'tile' },
  kulrangKafel: { name: 'Kulrang kafel', color: '#a7adb2', texture: 'tile' },
  kovrolin: { name: 'Kovrolin', color: '#b7a996', texture: 'carpet' },
};

export const FACADES = {
  suvoq: { name: 'Suvoq', texture: 'plaster', color: '#f0e6d2' },
  gisht: { name: "G'isht", texture: 'brick', color: '#c98a62' },
  tosh: { name: 'Travertin', texture: 'stone', color: '#dccbae' },
};

export const ROOFS = { shatyor: "To'rt nishabli", ikkiNishab: 'Ikki nishabli', tekis: 'Tekis' };

export const COLORS = {
  wall: ['#f7f4ec', '#e8dcc6', '#d9c3a5', '#c9d6c4', '#a9c4c6', '#c4d2e6', '#e8c9c2', '#d5cde2', '#8fa08a', '#4f6473'],
  facade: ['#f0e6d2', '#ffffff', '#dccbae', '#c98a62', '#a85c42', '#b9c0c4', '#8b9a8a', '#5e6a72'],
  roof: ['#8c3b2e', '#5a3a2c', '#2f3d4c', '#3d5a45', '#6d7378', '#1f2429'],
  frame: ['#ffffff', '#6b4428', '#a8743f', '#4a4f55', '#1f2226'],
  door: ['#8a5a35', '#5a3a24', '#c79a68', '#f3f1ea', '#3c4a45', '#2b2d31'],
  item: ['#5b7a8c', '#2f4858', '#8b7d6b', '#c98b4b', '#a3203b', '#7ba38c', '#50625c', '#d8c6ad', '#94643c', '#f2f4f5', '#30343a'],
};
