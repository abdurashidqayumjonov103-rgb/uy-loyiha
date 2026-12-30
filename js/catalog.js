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
  { id: 'bath', name: 'Hammom, santexnika' },
  { id: 'boiler', name: 'Qozonxona' },
  { id: 'special', name: 'Bolalar, sport, xizmat' },
  { id: 'decor', name: 'Bezak' },
  { id: 'wall', name: 'Devorga' },
  { id: 'opening', name: 'Rom va eshik' },
  { id: 'garage', name: 'Garaj va basseyn' },
  { id: 'yard', name: 'Hovli, landshaft' },
];

export const ITEMS = {
  divan: { name: 'Divan', group: 'living', place: 'floor', w: 2.2, d: 0.95, h: 0.94, color: '#6f6252' },
  charmDivan: { name: 'Naqshli charm divan', group: 'living', place: 'floor', w: 2.45, d: 0.85, h: 1, color: '#5a3d28', fixed: true },
  burchakDivan: { name: 'Burchak divan', group: 'living', place: 'floor', w: 2.6, d: 1.7, h: 0.85, color: '#4f5a55' },
  kreslo: { name: 'Kreslo', group: 'living', place: 'floor', w: 0.86, d: 0.82, h: 0.95, color: '#6f6252' },
  zamonaviyKreslo: { name: 'Zamonaviy kreslo', group: 'living', place: 'floor', w: 0.78, d: 0.95, h: 0.95, color: '#26282a', fixed: true },
  jurnalStoli: { name: 'Jurnal stoli', group: 'living', place: 'floor', w: 1.1, d: 0.6, h: 0.6, color: '#9c9184', fixed: true },
  tvTumba: { name: 'Televizor va tumba', group: 'living', place: 'floor', w: 1.8, d: 0.42, h: 1.4, color: '#4a3524', fixed: true },
  stenka: { name: 'Stenka', group: 'living', place: 'floor', w: 2.8, d: 0.45, h: 2.2, color: '#6b4a30' },
  kitobJavon: { name: 'Kitob javoni', group: 'living', place: 'floor', w: 1, d: 0.35, h: 2, color: '#5e4029' },
  tortma: { name: 'Javon va tortmalar', group: 'living', place: 'floor', w: 1.1, d: 0.48, h: 1.81, color: '#b08a60', fixed: true },
  ovqatStoli: { name: "Stol va 6 stul", group: 'living', place: 'floor', w: 2, d: 2, h: 0.95, color: '#6b4a30' },
  xontaxta: { name: "Xontaxta va ko'rpacha", group: 'living', place: 'floor', w: 2.4, d: 2, h: 0.38, color: '#8e2231' },
  velyurDivan: { name: 'Velyur divan, tilla oyoqli', group: 'living', trend: true, place: 'floor', w: 2.3, d: 0.95, h: 0.86, color: '#2f5a50' },
  velyurKreslo: { name: 'Velyur kreslo', group: 'living', trend: true, place: 'floor', w: 0.86, d: 0.84, h: 0.86, color: '#2f5a50' },
  bukleDivan: { name: 'Yumaloq bukle divan', group: 'living', trend: true, place: 'floor', w: 2.55, d: 1.3, h: 0.8, color: '#b8a992' },
  modulDivan: { name: 'Katta modulli divan', group: 'living', trend: true, place: 'floor', w: 3.2, d: 2.1, h: 0.86, color: '#6d6458' },
  chesterfild: { name: 'Chesterfild divan', group: 'living', trend: true, place: 'floor', w: 2, d: 0.9, h: 0.8, color: '#26282a', fixed: true },
  klassikKreslo: { name: "O'ymakor kreslo", group: 'living', trend: true, place: 'floor', w: 0.71, d: 0.7, h: 1.12, color: '#5d6b5c', fixed: true },
  loungeKreslo: { name: 'Aylanma kreslo', group: 'living', trend: true, place: 'floor', w: 0.88, d: 1.04, h: 1.02, color: '#6b4a38', fixed: true },
  puf: { name: 'Charm puf', group: 'living', trend: true, place: 'floor', w: 0.72, d: 0.51, h: 0.51, color: '#33261f', fixed: true },
  marmarStol: { name: 'Marmar jurnal stoli', group: 'living', trend: true, place: 'floor', w: 1, d: 1, h: 0.6, color: '#dedede', fixed: true },
  dizaynStol: { name: 'Dizayner stol', group: 'living', trend: true, place: 'floor', w: 1.1, d: 1.1, h: 0.34, color: '#2b2a29', fixed: true },
  tvReyka: { name: 'Reykali TV zona', group: 'living', trend: true, place: 'floor', w: 3, d: 0.42, h: 2.5, color: '#6e4c2e' },
  vitrina: { name: 'Oynali vitrina', group: 'living', trend: true, place: 'floor', w: 1, d: 0.42, h: 2.15, color: '#3d332b' },
  katakJavon: { name: 'Katakli javon', group: 'living', trend: true, place: 'floor', w: 1.11, d: 0.38, h: 1.9, color: '#c2a37c', fixed: true },

  kravat: { name: 'Ikki kishilik kravat', group: 'bedroom', place: 'floor', w: 1.75, d: 2.1, h: 1.1, color: '#4c5a68' },
  birKravat: { name: 'Bir kishilik kravat', group: 'bedroom', place: 'floor', w: 1, d: 2.05, h: 1, color: '#55684f' },
  tumba: { name: 'Tumba va chiroq', group: 'bedroom', place: 'floor', w: 0.48, d: 0.42, h: 0.85, color: '#a87c50', fixed: true },
  shkaf: { name: 'Shkaf', group: 'bedroom', place: 'floor', w: 1.8, d: 0.6, h: 2.2, color: '#6e5238' },
  tryumo: { name: "Pardoz stoli va ko'zgu", group: 'bedroom', place: 'floor', w: 1, d: 0.45, h: 1.6, color: '#6e5238' },
  ishStoli: { name: 'Ish stoli va stul', group: 'bedroom', place: 'floor', w: 1.3, d: 1.1, h: 1.2, color: '#6b4a30' },
  karetkaKravat: { name: 'Karetka kravat', group: 'bedroom', trend: true, place: 'floor', w: 2, d: 2.2, h: 1.5, color: '#5d4f49' },
  bukleKravat: { name: 'Bukle kravat', group: 'bedroom', trend: true, place: 'floor', w: 2, d: 2.25, h: 1, color: '#a89a86' },
  kupeShkaf: { name: "Kupe shkaf, ko'zguli", group: 'bedroom', trend: true, place: 'floor', w: 2.4, d: 0.65, h: 2.4, color: '#5e4029' },
  neoKomod: { name: 'Neoklassik komod', group: 'bedroom', trend: true, place: 'floor', w: 1.2, d: 0.46, h: 0.84, color: '#4c5a52' },
  ledTryumo: { name: "Chiroqli ko'zgu va pardoz stoli", group: 'bedroom', trend: true, place: 'floor', w: 1.2, d: 0.85, h: 1.65, color: '#f1efe9' },
  beshik: { name: 'Bolalar karavoti', group: 'bedroom', trend: true, place: 'floor', w: 1.25, d: 0.68, h: 0.92, color: '#f3f1ec' },

  garnitur: { name: 'Oshxona garnituri', group: 'kitchen', place: 'floor', w: 2.4, d: 0.62, h: 2.2, color: '#4f5d56' },
  muzlatgich: { name: 'Muzlatgich', group: 'kitchen', place: 'floor', w: 0.65, d: 0.66, h: 1.9, color: '#6f7478' },
  orolcha: { name: 'Orolcha va kursilar', group: 'kitchen', place: 'floor', w: 1.7, d: 1.2, h: 0.95, color: '#2f3b36' },
  kichikStol: { name: 'Stol va 4 stul', group: 'kitchen', place: 'floor', w: 1.2, d: 1.8, h: 0.95, color: '#7a5433' },
  davraStol: { name: 'Davra stol va 4 stul', group: 'kitchen', place: 'floor', w: 1.8, d: 1.8, h: 0.97, color: '#4a2418', fixed: true },
  plita: { name: 'Plita', group: 'kitchen', place: 'floor', w: 0.56, d: 0.72, h: 0.94, color: '#e8e8e4', fixed: true },
  neoGarnitur: { name: 'Neoklassik garnitur', group: 'kitchen', trend: true, place: 'floor', w: 3, d: 0.62, h: 2.4, color: '#5f6f64' },
  mattGarnitur: { name: 'Tutqichsiz mat garnitur', group: 'kitchen', trend: true, place: 'floor', w: 3, d: 0.62, h: 2.3, color: '#2c3330' },
  marmarOrol: { name: 'Marmar orol va 3 kursi', group: 'kitchen', trend: true, place: 'floor', w: 2.2, d: 1.35, h: 0.95, color: '#dedbd4' },
  marmarOvqat: { name: 'Marmar stol va 6 velyur stul', group: 'kitchen', trend: true, place: 'floor', w: 2, d: 2, h: 0.88, color: '#6f7f78' },
  ikkiMuzlatgich: { name: 'Ikki eshikli muzlatgich', group: 'kitchen', trend: true, place: 'floor', w: 0.92, d: 0.74, h: 1.8, color: '#6d7175' },

  vanna: { name: 'Vanna', group: 'bath', place: 'floor', w: 1.65, d: 0.72, h: 0.6, color: '#ffffff' },
  dush: { name: 'Dush kabinasi', group: 'bath', place: 'floor', w: 0.9, d: 0.9, h: 2.05, color: '#dfe8ea' },
  unitaz: { name: 'Unitaz', group: 'bath', place: 'floor', w: 0.4, d: 0.66, h: 0.8, color: '#ffffff' },
  rakovina: { name: "Rakovina va ko'zgu", group: 'bath', place: 'floor', w: 0.6, d: 0.45, h: 1.85, color: '#5e3f28' },
  kirMashina: { name: 'Kir yuvish mashinasi', group: 'bath', place: 'floor', w: 0.6, d: 0.55, h: 0.85, color: '#f2f4f5' },
  erkinVanna: { name: 'Erkin turadigan vanna', group: 'bath', trend: true, place: 'floor', w: 1.7, d: 0.8, h: 0.9, color: '#ffffff' },
  osmaUnitaz: { name: 'Osma unitaz', group: 'bath', trend: true, place: 'floor', w: 0.56, d: 0.72, h: 1.1, color: '#ffffff' },
  osmaRakovina: { name: "Osma rakovina, chiroqli ko'zgu", group: 'bath', trend: true, place: 'floor', w: 0.9, d: 0.48, h: 1.9, color: '#5e3f28' },
  shishaDush: { name: 'Oynali ochiq dush', group: 'bath', trend: true, place: 'floor', w: 1.2, d: 0.9, h: 2.15, color: '#3b3d40' },
  tulipRakovina: { name: 'Oyoqli rakovina', group: 'bath', place: 'floor', w: 0.56, d: 0.46, h: 0.98, color: '#ffffff' },
  ikkiRakovina: { name: 'Ikki kishilik rakovina', group: 'bath', trend: true, place: 'floor', w: 1.4, d: 0.5, h: 1.95, color: '#5e3f28' },
  bide: { name: 'Bide', group: 'bath', place: 'floor', w: 0.37, d: 0.56, h: 0.55, color: '#ffffff' },
  penal: { name: 'Hammom shkafi (penal)', group: 'bath', place: 'floor', w: 0.4, d: 0.35, h: 1.8, color: '#5e3f28' },
  kirKolonna: { name: 'Kir yuvish va quritish kolonnasi', group: 'bath', trend: true, place: 'floor', w: 0.6, d: 0.6, h: 1.75, color: '#565b60' },
  sochiqQuritgich: { name: 'Sochiq quritgich', group: 'bath', place: 'wall', w: 0.5, d: 0.1, h: 0.8, z: 0.95, color: '#c9ccce' },
  boyler: { name: 'Boyler (suv isitgich)', group: 'bath', place: 'wall', w: 0.46, d: 0.47, h: 0.85, z: 1.6, color: '#f1f2f2' },
  kotyol: { name: 'Gaz kotyol', group: 'bath', place: 'wall', w: 0.42, d: 0.3, h: 0.72, z: 1.35, color: '#f1f2f2' },
  radiator: { name: 'Isitish radiatori', group: 'bath', place: 'wall', w: 0.9, d: 0.1, h: 0.56, z: 0.12, color: '#f1f2f2' },
  chugunBatareya: { name: "Cho'yan batareya", group: 'bath', place: 'wall', w: 0.72, d: 0.14, h: 0.58, z: 0.12, color: '#e9e6de' },
  panelBatareya: { name: 'Temir panel batareya', group: 'bath', place: 'wall', w: 1, d: 0.1, h: 0.5, z: 0.14, color: '#f1f2f2' },
  tikBatareya: { name: 'Tik (baland) batareya', group: 'bath', trend: true, place: 'wall', w: 0.46, d: 0.08, h: 1.8, z: 0.2, color: '#26282b' },
  quvurBatareya: { name: 'Quvurli dizayn batareya', group: 'bath', trend: true, place: 'wall', w: 1, d: 0.12, h: 0.56, z: 0.12, color: '#2b2d30' },
  elektrBatareya: { name: 'Elektr konvektor', group: 'bath', place: 'wall', w: 0.8, d: 0.09, h: 0.42, z: 0.12, color: '#f4f4f2' },
  gigienikDush: { name: 'Gigiyenik dush', group: 'bath', place: 'wall', w: 0.14, d: 0.08, h: 0.32, z: 0.6, color: '#c9ccce', tap: true },
  hammomTokcha: { name: 'Hammom tokchasi', group: 'bath', place: 'wall', w: 0.5, d: 0.15, h: 0.42, z: 1.2, color: '#5e3f28' },
  sorgich: { name: "Havo so'rgich", group: 'bath', place: 'wall', w: 0.2, d: 0.05, h: 0.2, z: 2.35, color: '#f1f2f2' },
  kirTumba: { name: 'Moyka va shkafli kir tumbasi', group: 'bath', place: 'floor', w: 1.3, d: 0.6, h: 2.15, color: '#5f6f64' },

  polKotyol: { name: 'Polda turadigan gaz qozon', group: 'boiler', place: 'floor', w: 0.5, d: 0.62, h: 1.05, color: '#e9eaea' },
  bak: { name: 'Issiq suv baki, 200 litr', group: 'boiler', place: 'floor', w: 0.62, d: 0.62, h: 1.5, color: '#e4e6e7' },
  nasosStansiya: { name: 'Nasos stansiyasi', group: 'boiler', place: 'floor', w: 0.62, d: 0.36, h: 0.62, color: '#20407f' },
  kollektor: { name: 'Kollektor va nasoslar', group: 'boiler', place: 'wall', w: 0.95, d: 0.16, h: 0.8, z: 1.05, color: '#c9ccce' },
  kengaytmaBak: { name: 'Kengaytma bak', group: 'boiler', place: 'wall', w: 0.36, d: 0.4, h: 0.52, z: 1.75, color: '#a3231c' },
  suvFilter: { name: 'Suv filtri, 3 bosqichli', group: 'boiler', place: 'wall', w: 0.46, d: 0.2, h: 0.48, z: 0.95, color: '#2c6ea3' },
  gazDatchik: { name: 'Gaz sizishi datchigi', group: 'boiler', place: 'wall', w: 0.12, d: 0.06, h: 0.12, z: 2.4, color: '#f3f3f1' },

  ikkiQavat: { name: 'Ikki qavatli kravat', group: 'special', place: 'floor', w: 1.05, d: 2.1, h: 1.75, color: '#b98f5f' },
  bolaStoli: { name: 'Bolalar stoli va kursilari', group: 'special', place: 'floor', w: 1.3, d: 0.7, h: 0.62, color: '#c9a878' },
  oyinJavon: { name: "O'yinchoq javoni", group: 'special', place: 'floor', w: 1.2, d: 0.38, h: 1.05, color: '#e2d8c4' },
  chodir: { name: 'Bolalar chodiri', group: 'special', place: 'floor', w: 1.1, d: 1.1, h: 1.55, color: '#b7a98f' },
  yugurish: { name: "Yugurish yo'lagi", group: 'special', place: 'floor', w: 0.82, d: 1.75, h: 1.4, color: '#24272a' },
  trenajyor: { name: 'Shtanga va skameyka', group: 'special', place: 'floor', w: 1.7, d: 1.5, h: 1.25, color: '#24272a' },
  shved: { name: 'Shved devori', group: 'special', place: 'floor', w: 0.85, d: 0.55, h: 2.4, color: '#b98f5f' },
  joynamoz: { name: 'Joynamoz', group: 'special', place: 'flat', w: 0.75, d: 1.2, h: 0.015, color: '#2f5a50' },
  dazmol: { name: 'Dazmol taxtasi', group: 'special', place: 'floor', w: 0.42, d: 1.35, h: 0.95, color: '#6b7680' },

  gilam: { name: 'Gilam', group: 'decor', place: 'flat', w: 3, d: 2, h: 0.02, color: '#8a2530' },
  kichikGilam: { name: 'Kichik gilam', group: 'decor', place: 'flat', w: 1.6, d: 1, h: 0.02, color: '#2f5560' },
  gul: { name: 'Tuvakdagi gul', group: 'decor', place: 'floor', w: 0.56, d: 0.6, h: 1.35, color: '#c96f4a', fixed: true },
  bargliGul: { name: 'Bargli gul', group: 'decor', place: 'floor', w: 0.7, d: 0.66, h: 0.84, color: '#c96f4a', fixed: true },
  torsher: { name: 'Torsher', group: 'decor', place: 'floor', w: 0.45, d: 0.45, h: 1.6, color: '#e6d9bd' },
  lyustra: { name: 'Lyustra', group: 'decor', place: 'ceiling', w: 0.8, d: 0.8, h: 0.8, color: '#b08d45', fixed: true },
  osmaChiroq: { name: 'Osma chiroq', group: 'decor', place: 'ceiling', w: 0.43, d: 0.43, h: 0.95, color: '#e8e6e0', fixed: true },
  ventilyator: { name: 'Shift ventilyatori', group: 'decor', place: 'ceiling', w: 1.3, d: 1.3, h: 0.46, color: '#30302f', fixed: true },
  poyabzal: { name: 'Poyabzal javoni', group: 'decor', place: 'floor', w: 0.9, d: 0.35, h: 0.9, color: '#6b4a30' },
  halqaLyustra: { name: 'LED halqa lyustra', group: 'decor', trend: true, place: 'ceiling', w: 0.85, d: 0.85, h: 0.75, color: '#c79f58' },
  klassikLyustra: { name: 'Klassik lyustra', group: 'decor', trend: true, place: 'ceiling', w: 0.8, d: 0.87, h: 0.85, color: '#b08d45', fixed: true },
  liniyaChiroq: { name: 'Uzun LED chiroq', group: 'decor', trend: true, place: 'ceiling', w: 1.3, d: 0.06, h: 1.05, color: '#1f2226' },
  yoyTorsher: { name: 'Yoysimon torsher', group: 'decor', trend: true, place: 'floor', w: 1.3, d: 0.4, h: 2, color: '#efe6d2' },
  oqGilam: { name: 'Paxmoq gilam', group: 'decor', trend: true, place: 'flat', w: 2.8, d: 2, h: 0.03, color: '#b3a58f' },

  oyna: { name: "Katta ko'zgu", group: 'wall', place: 'wall', w: 1, d: 0.05, h: 1.5, z: 0.45, color: '#c5a05a', fixed: true },
  yumaloqOyna: { name: "Yumaloq ko'zgu", group: 'wall', place: 'wall', w: 0.8, d: 0.05, h: 0.8, z: 1.15, color: '#30343a' },
  rasm: { name: 'Rasm', group: 'wall', place: 'wall', w: 1, d: 0.05, h: 0.77, z: 1.3, color: '#8a6a3a', fixed: true },
  soat: { name: 'Devor soati', group: 'wall', place: 'wall', w: 0.34, d: 0.05, h: 0.34, z: 1.75, color: '#c9ced2', fixed: true },
  parda: { name: 'Parda', group: 'wall', place: 'wall', w: 2.4, d: 0.24, h: 2.55, z: 0.04, color: '#7a5f4a', over: true },
  devorTv: { name: 'Devor televizori', group: 'wall', place: 'wall', w: 1.45, d: 0.07, h: 0.84, z: 1.05, color: '#16181c' },
  javon: { name: 'Devor javoni', group: 'wall', place: 'wall', w: 1, d: 0.24, h: 0.4, z: 1.45, color: '#6b4327' },
  konditsioner: { name: 'Konditsioner', group: 'wall', place: 'wall', w: 0.9, d: 0.22, h: 0.3, z: 2.3, color: '#f7f8f8' },
  bra: { name: 'Devor chirogi', group: 'wall', place: 'wall', w: 0.2, d: 0.2, h: 0.35, z: 1.6, color: '#e6d9bd' },
  ledOyna: { name: "Arkali chiroqli ko'zgu", group: 'wall', trend: true, place: 'wall', w: 0.8, d: 0.05, h: 1.8, z: 0.3, color: '#c79f58' },
  reykaPanel: { name: 'Reykali panel', group: 'wall', trend: true, place: 'wall', w: 1.2, d: 0.05, h: 2.6, z: 0.08, color: '#6e4c2e' },
  abstraktRasm: { name: 'Uch bo\'lakli rasm', group: 'wall', trend: true, place: 'wall', w: 1.5, d: 0.04, h: 0.8, z: 1.3, color: '#b5674a' },

  fortochka: { name: 'Kichik rom', group: 'opening', place: 'window', w: 0.6, h: 0.7, z: 1.5 },
  rom1: { name: 'Bir tavaqali rom', group: 'opening', place: 'window', w: 0.8, h: 1.4, z: 0.9 },
  rom2: { name: 'Ikki tavaqali rom', group: 'opening', place: 'window', w: 1.4, h: 1.4, z: 0.9 },
  rom3: { name: 'Uch tavaqali rom', group: 'opening', place: 'window', w: 2, h: 1.4, z: 0.9 },
  vitraj: { name: 'Poldan shiftgacha rom', group: 'opening', place: 'window', w: 2.4, h: 2.3, z: 0.1 },
  shprosRom: { name: 'Katakli rom (shpros)', group: 'opening', place: 'window', w: 1.6, h: 1.6, z: 0.8 },
  tepaRom: { name: 'Tepadagi uzun rom', group: 'opening', place: 'window', w: 1.8, h: 0.5, z: 2 },
  surmaRom: { name: 'Surma rom', group: 'opening', trend: true, place: 'window', w: 2.4, h: 2.2, z: 0.1 },
  panorama: { name: 'Panorama oyna', group: 'opening', trend: true, place: 'window', w: 3, h: 2.5, z: 0.1 },
  eshik: { name: 'Xona eshigi', group: 'opening', place: 'door', w: 0.9, h: 2.1, z: 0 },
  ikkiEshik: { name: 'Ikki tavaqali eshik', group: 'opening', place: 'door', w: 1.4, h: 2.1, z: 0 },
  tekisEshik: { name: 'Tekis zamonaviy eshik', group: 'opening', trend: true, place: 'door', w: 0.9, h: 2.1, z: 0 },
  klassikEshik: { name: 'Klassik naqshli eshik', group: 'opening', place: 'door', w: 0.9, h: 2.1, z: 0 },
  shishaEshik: { name: 'Shishali eshik', group: 'opening', place: 'door', w: 0.9, h: 2.1, z: 0 },
  loftEshik: { name: 'Loft eshik, qora temir va shisha', group: 'opening', trend: true, place: 'door', w: 0.9, h: 2.1, z: 0 },
  surmaEshik: { name: 'Surma eshik', group: 'opening', trend: true, place: 'door', w: 0.9, h: 2.1, z: 0 },
  temirEshik: { name: 'Temir kirish eshigi', group: 'opening', place: 'door', w: 1, h: 2.1, z: 0 },
  balkonEshik: { name: 'Akfa shisha eshik', group: 'opening', place: 'door', w: 0.9, h: 2.2, z: 0 },
  arka: { name: "Eshiksiz o'tish joyi", group: 'opening', place: 'door', w: 1.2, h: 2.2, z: 0 },

  daraxt: { name: 'Mevali daraxt', group: 'yard', place: 'yard', w: 2.4, d: 2.4, h: 4.3, color: '#5d8f3f', fixed: true },
  keksaDaraxt: { name: 'Eman daraxti', group: 'yard', place: 'yard', w: 2.6, d: 2.6, h: 4.6, color: '#4f7a35', fixed: true },
  archa: { name: 'Archa', group: 'yard', place: 'yard', w: 1.6, d: 1.6, h: 4.6, color: '#2f6b4a', fixed: true },
  buta: { name: 'Buta', group: 'yard', place: 'yard', w: 0.9, d: 0.9, h: 1.1, color: '#4e8b45', fixed: true },
  gulzor: { name: 'Gulzor', group: 'yard', place: 'yard', w: 2, d: 0.8, h: 0.7, color: '#d6456b', fixed: true },
  sori: { name: "So'ri", group: 'yard', place: 'yard', w: 2.4, d: 2, h: 1, color: '#7a5434' },
  ishkom: { name: 'Uzum ishkomi', group: 'yard', place: 'yard', w: 3.6, d: 2.6, h: 2.6, color: '#5b8d3c', fixed: true },
  mashina: { name: 'Mashina (chexol ostida)', group: 'yard', place: 'yard', w: 1.85, d: 4.4, h: 1.42, color: '#3f473c', fixed: true },
  skameyka: { name: 'Skameyka', group: 'yard', place: 'yard', w: 1.3, d: 0.56, h: 1, color: '#6b2f2c' },
  bogStoli: { name: "Bog' stoli va 2 stul", group: 'yard', place: 'yard', w: 0.8, d: 1.85, h: 0.86, color: '#a5703f', fixed: true },
  hovliChiroq: { name: "Hovli chirog'i", group: 'yard', place: 'yard', w: 0.4, d: 0.4, h: 2.4, color: '#30343a' },
  tandir: { name: 'Tandir', group: 'yard', trend: true, place: 'yard', w: 1.3, d: 1.1, h: 1.08, color: '#c39a6b' },
  belanchak: { name: 'Belanchak', group: 'yard', trend: true, place: 'yard', w: 2, d: 1.25, h: 1.95, color: '#8a7f6a' },
  rotang: { name: "Rotang to'plam", group: 'yard', trend: true, place: 'yard', w: 2.7, d: 2, h: 0.75, color: '#b5a07c' },
  pergola: { name: 'Pergola, yumshoq mebeli bilan', group: 'yard', trend: true, place: 'yard', w: 3.6, d: 3, h: 2.6, color: '#5a3d28' },
  mangal: { name: "Mangal zonasi (barbekyu)", group: 'yard', trend: true, place: 'yard', w: 2.4, d: 0.85, h: 2.3, color: '#7d4635' },
  favvora: { name: 'Favvora', group: 'yard', place: 'yard', w: 1.9, d: 1.9, h: 1.5, color: '#bdb3a2' },
  yashilDevor: { name: 'Yashil devor (tekis buta)', group: 'yard', place: 'yard', w: 2, d: 0.6, h: 1.45, color: '#3f6a34', fixed: true },
  toshBog: { name: 'Tosh gulzor (alp tepaligi)', group: 'yard', place: 'yard', w: 2.2, d: 1.5, h: 0.9, color: '#8a857c', fixed: true },
  gulVaza: { name: 'Katta gultuvak', group: 'yard', place: 'yard', w: 0.55, d: 0.55, h: 1.15, color: '#3b3d40' },
  toshYolak: { name: "Tosh yo'lakcha", group: 'yard', place: 'yard', w: 0.8, d: 2.4, h: 0.05, color: '#8f8b83' },
  yerChiroq: { name: "Past bog' chirog'i", group: 'yard', place: 'yard', w: 0.2, d: 0.2, h: 0.62, color: '#26282a' },
  maydoncha: { name: 'Bolalar maydonchasi', group: 'yard', place: 'yard', w: 3.8, d: 2.6, h: 2.5, color: '#b0702f' },
  batut: { name: "Batut, to'ri bilan", group: 'yard', place: 'yard', w: 2.6, d: 2.6, h: 2.3, color: '#1f5f9a' },
  issiqxona: { name: 'Issiqxona', group: 'yard', place: 'yard', w: 3, d: 4, h: 2.2, color: '#c9ccce' },
  tomorqa: { name: "Sabzavot jo'yagi", group: 'yard', place: 'yard', w: 2.4, d: 1.2, h: 0.75, color: '#7a5434' },

  garaj: { name: 'Garaj, 1 mashina', group: 'garage', place: 'yard', w: 3.6, d: 6, h: 2.95, color: '#c7bca8' },
  ikkiGaraj: { name: 'Garaj, 2 mashina', group: 'garage', place: 'yard', w: 6.2, d: 6, h: 2.95, color: '#c7bca8' },
  navis: { name: 'Mashina ayvoni (navis)', group: 'garage', place: 'yard', w: 3.3, d: 5.4, h: 2.65, color: '#34383c' },
  kattaHovuz: { name: 'Katta basseyn, 7,5x3,5 m', group: 'garage', trend: true, place: 'yard', w: 8.4, d: 4.4, h: 0.12, color: '#3f9fb8' },
  hovuz: { name: 'Basseyn, 4x2 m', group: 'garage', place: 'yard', w: 5, d: 2.8, h: 0.12, color: '#3f9fb8' },
  spa: { name: 'Jakuzi (spa)', group: 'garage', trend: true, place: 'yard', w: 2.2, d: 2.2, h: 0.92, color: '#6b4a30' },
  shezlong: { name: 'Ikki shezlong va soyabon', group: 'garage', place: 'yard', w: 2.4, d: 2, h: 2.45, color: '#d8cbb5' },
};

// Bir-birining o'rniga qo'yiladigan buyumlar.
const KINDS = [
  ['divan', 'velyurDivan', 'bukleDivan', 'modulDivan', 'burchakDivan', 'charmDivan', 'chesterfild', 'xontaxta'],
  ['kreslo', 'velyurKreslo', 'klassikKreslo', 'zamonaviyKreslo', 'loungeKreslo', 'puf'],
  ['jurnalStoli', 'marmarStol', 'dizaynStol', 'bolaStoli'],
  ['tvTumba', 'tvReyka', 'stenka'],
  ['kitobJavon', 'katakJavon', 'tortma', 'vitrina', 'oyinJavon', 'poyabzal'],
  ['ovqatStoli', 'marmarOvqat', 'davraStol', 'kichikStol', 'orolcha', 'marmarOrol', 'xontaxta'],
  ['kravat', 'karetkaKravat', 'bukleKravat', 'birKravat', 'ikkiQavat', 'beshik'],
  ['shkaf', 'kupeShkaf', 'stenka'],
  ['tryumo', 'ledTryumo', 'neoKomod', 'ishStoli', 'tumba'],
  ['garnitur', 'neoGarnitur', 'mattGarnitur'],
  ['muzlatgich', 'ikkiMuzlatgich'],
  ['vanna', 'erkinVanna', 'dush', 'shishaDush'],
  ['unitaz', 'osmaUnitaz', 'bide'],
  ['rakovina', 'osmaRakovina', 'ikkiRakovina', 'tulipRakovina'],
  ['kirMashina', 'kirKolonna', 'penal', 'kirTumba'],
  ['boyler', 'kotyol'],
  ['polKotyol', 'bak', 'nasosStansiya'],
  ['kollektor', 'kengaytmaBak', 'suvFilter', 'gazDatchik'],
  ['yugurish', 'trenajyor', 'shved'],
  ['radiator', 'chugunBatareya', 'panelBatareya', 'tikBatareya', 'quvurBatareya', 'elektrBatareya'],
  ['sochiqQuritgich', 'hammomTokcha', 'gigienikDush', 'sorgich'],
  ['gilam', 'oqGilam', 'kichikGilam', 'joynamoz'],
  ['lyustra', 'halqaLyustra', 'klassikLyustra', 'liniyaChiroq', 'osmaChiroq', 'ventilyator'],
  ['torsher', 'yoyTorsher'],
  ['gul', 'bargliGul'],
  ['oyna', 'ledOyna', 'yumaloqOyna'],
  ['rasm', 'abstraktRasm', 'soat', 'javon', 'devorTv', 'reykaPanel'],
  ['fortochka', 'rom1', 'rom2', 'rom3', 'shprosRom', 'tepaRom', 'surmaRom', 'vitraj', 'panorama'],
  ['eshik', 'tekisEshik', 'klassikEshik', 'shishaEshik', 'loftEshik', 'surmaEshik', 'ikkiEshik', 'temirEshik', 'balkonEshik', 'arka'],
  ['daraxt', 'keksaDaraxt', 'archa', 'buta', 'gulzor', 'yashilDevor', 'toshBog', 'gulVaza'],
  ['sori', 'pergola', 'rotang', 'bogStoli', 'belanchak', 'skameyka', 'ishkom', 'shezlong'],
  ['garaj', 'ikkiGaraj', 'navis', 'mashina'],
  ['kattaHovuz', 'hovuz', 'spa', 'favvora'],
  ['maydoncha', 'batut', 'belanchak'],
  ['mangal', 'tandir'],
  ['issiqxona', 'tomorqa'],
  ['hovliChiroq', 'yerChiroq'],
];

/** Shu buyum o'rniga qo'ysa bo'ladigan boshqa turlar. */
export const alternatives = (type) => {
  const found = KINDS.filter((k) => k.includes(type)).flat();
  const same = Object.keys(ITEMS).filter((t) => ITEMS[t].place === ITEMS[type].place && ITEMS[t].group === ITEMS[type].group);
  return [...new Set(found.length ? found : same)].filter((t) => t !== type);
};

/** Isitish batareyalari. */
export const RADIATORS = ['radiator', 'chugunBatareya', 'panelBatareya', 'tikBatareya', 'quvurBatareya', 'elektrBatareya'];
/** Rom va eshikning mumkin bo'lgan o'lchamlari, metr. top - shift ostida to'singa joy qoladi. */
export const SIZES = {
  window: { width: [0.4, 5], height: [0.4, 2.6], sill: [0.05, 2.2], top: 2.7 },
  door: { width: [0.6, 3], height: [1.9, 2.6], sill: [0, 0], top: 2.7 },
};
/** Tayyor o'lchamlar: eni, bo'yi. */
export const SIZE_LIST = {
  window: [[0.6, 0.6], [0.8, 1.4], [1.4, 1.4], [2, 1.4], [2, 2], [3, 1.4], [3, 2], [4, 2], [3, 2.6], [4, 2.6]],
  door: [[0.7, 2], [0.8, 2], [0.9, 2.1], [1, 2.1], [1.2, 2.1], [1.4, 2.1], [1.6, 2.4], [2, 2.4]],
};

/** Santexnik o'rnatadigan jihozmi. */
export const isPlumbing = (type) => ['bath', 'boiler'].includes(ITEMS[type].group);

// ---------- Hovli ----------

/** Yo'lak va mashina yo'li qoplamasi. */
export const PATHS = {
  tosh: { name: 'Tabiiy tosh', texture: 'tosh_yol', color: '#958c80' },
  bruschatka: { name: 'Bruschatka', texture: 'trotuar', color: '#8a7f74' },
  gisht: { name: "Klinker g'isht", texture: 'gisht', color: '#8a5a45' },
  plitka: { name: 'Keramogranit', texture: 'kafel', color: '#8d8b86' },
  beton: { name: 'Quyma beton', texture: 'beton', color: '#9a968e' },
};
export const LAWNS = { rulon: "Tayyor rulon gazon", urug: "Urug'dan gazon", oddiy: "Oddiy o't" };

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
  laminat: { name: 'Laminat, eman', color: '#8a6240', texture: 'laminat' },
  eman: { name: "To'q eman", color: '#5e4029', texture: 'eman' },
  yongoqPol: { name: "Laminat, yong'oq", color: '#6b4327', texture: 'laminat' },
  venge: { name: 'Laminat, venge', color: '#38271d', texture: 'laminat' },
  kulrangLaminat: { name: 'Laminat, kulrang', color: '#7d766c', texture: 'laminat' },
  archa: { name: 'Archa parket', color: '#8a6a4e', texture: 'archa' },
  parket: { name: 'Parket', color: '#7a5434', texture: 'parket' },
  oqKafel: { name: 'Oq marmar', color: '#c9c4b9', texture: 'marmar', rough: 0.35, wet: true },
  kulrangKafel: { name: 'Kulrang kafel', color: '#6f7271', texture: 'kafel', rough: 0.7, wet: true },
  kovrolin: { name: 'Kovrolin', color: '#7a6f62', texture: 'paxmoq' },
  granitKafel: { name: 'Beton uslubi', tile: 'beton', wet: true },
  marmarKafel: { name: 'Marmar, 60x120', tile: 'marmarOq', wet: true },
  shaxmat: { name: 'Shaxmat', tile: 'shaxmat', wet: true },
  olti: { name: 'Olti burchak', tile: 'olti', wet: true },
  naqsh: { name: 'Milliy naqsh', tile: 'naqsh', wet: true },
  yogochKafel: { name: "Yog'ochsimon kafel", tile: 'yogoch', wet: true },
  terrazzo: { name: 'Terrazzo', tile: 'terrazzo', wet: true },
  slanes: { name: 'Slanes (tosh)', tile: 'slanes', wet: true },
  travertinPol: { name: 'Travertin', tile: 'travertin', wet: true },
  oniksPol: { name: 'Oniks', tile: 'oniks', wet: true },
};

/**
 * Kafel turlari. size - naqsh takrori, metr. tones - do'konda uchraydigan ranglari,
 * birinchisi asosiy. tint - tone o'rniga xona rangiga bo'yaladi (mayda koshin).
 */
export const TILES = {
  koshin: { name: 'Mayda koshin', tint: true, color: '#8fa3a0', tones: {} },
  metro: {
    name: 'Kabanchik, 10x20', kind: 'metro', size: [0.8, 0.8], grout: '#8f8b83', rough: 0.12, bump: 2,
    tones: {
      yashil: { name: 'Zumrad', color: '#1a4338' }, kok: { name: "To'q ko'k", color: '#1d3557' }, bordo: { name: 'Bordo', color: '#5a1f28' },
      xantal: { name: 'Xantal', color: '#a87420' }, terrakota: { name: 'Terrakota', color: '#96502f' }, kulrang: { name: 'Kulrang', color: '#6b6f70' },
      qora: { name: 'Qora', color: '#1c1d1f' }, krem: { name: 'Krem', color: '#cdbd9f' }, oq: { name: 'Oq', color: '#eceae4' },
    },
  },
  marmarOq: {
    name: 'Marmar, 60x120', kind: 'marmar', size: [1.2, 2.4], tile: [0.6, 1.2], rough: 0.12,
    tones: {
      kulrang: { name: 'Kulrang', color: '#6e6c6a', cloud: '#494848', vein: '#c9c5be', grout: '#5a5957' },
      emperador: { name: 'Emperador, jigarrang', color: '#4a3326', cloud: '#2c1d15', vein: '#c4a27c', grout: '#33231a' },
      qora: { name: 'Qora, tilla tomirli', color: '#1d1e21', cloud: '#3a3c42', vein: '#c39a55', grout: '#333437' },
      yashil: { name: 'Yashil', color: '#1f3b31', cloud: '#10231c', vein: '#a9c2b0', grout: '#182c25' },
      kok: { name: "To'q ko'k", color: '#1f3047', cloud: '#111d2d', vein: '#b9c3cf', grout: '#182434' },
      bej: { name: 'Bej', color: '#b89e7c', cloud: '#8f7350', vein: '#6f5637', grout: '#947c5e' },
      oq: { name: 'Oq, Karrara', color: '#e6e3dd', cloud: '#a9a7a2', vein: '#6d6c6a', grout: '#bab7b0' },
      kalakatta: { name: 'Oq, tilla tomirli', color: '#e9e4da', cloud: '#bfae90', vein: '#a37c3c', grout: '#bfb7a6' },
    },
  },
  marmarBej: {
    name: 'Marmar, 30x60', kind: 'marmar', size: [1.2, 1.2], tile: [0.6, 0.3], rough: 0.2,
    tones: {
      jigarrang: { name: 'Jigarrang', color: '#6b4d38', cloud: '#432d1f', vein: '#c5a684', grout: '#4d3627' },
      kulrang: { name: 'Kulrang', color: '#77746f', cloud: '#4f4d4a', vein: '#c9c5bd', grout: '#5f5d59' },
      bej: { name: 'Bej', color: '#b89e7c', cloud: '#8f7350', vein: '#6f5637', grout: '#947c5e' },
      oq: { name: 'Oq', color: '#e6e3dd', cloud: '#a9a7a2', vein: '#77756f', grout: '#bab7b0' },
    },
  },
  oniks: {
    name: 'Oniks, 60x120', kind: 'marmar', size: [1.2, 2.4], tile: [0.6, 1.2], fog: 0.3, rough: 0.05,
    tones: {
      asal: { name: 'Asal', color: '#9a6a36', cloud: '#5e3413', vein: '#ecd3a0', grout: '#6d4720' },
      yashil: { name: 'Yashil', color: '#4a7560', cloud: '#1c4033', vein: '#d3e4cf', grout: '#315445' },
      kok: { name: 'Moviy', color: '#4c7088', cloud: '#1c3a50', vein: '#dbe7ea', grout: '#34536a' },
      pushti: { name: 'Pushti', color: '#a06f66', cloud: '#6a3b36', vein: '#f0d8cd', grout: '#7c5049' },
    },
  },
  travertin: {
    name: 'Travertin, 30x60', kind: 'travertin', size: [1.2, 1.2], tile: [0.6, 0.3], rough: 0.65, bump: 1.6,
    tones: {
      yongoq: { name: "Yong'oq", color: '#957857', grout: '#6d5539' }, bej: { name: 'Bej', color: '#b39a78', grout: '#8b7455' },
      kulrang: { name: 'Kulrang', color: '#7f7b74', grout: '#5f5c56' },
    },
  },
  beton: {
    name: 'Beton uslubi, 60x60', kind: 'beton', size: [1.2, 1.2], rough: 0.55,
    tones: {
      grafit: { name: 'Grafit', color: '#55575a', grout: '#3e4042' }, antratsit: { name: 'Antratsit', color: '#2f3133', grout: '#202123' },
      kulrang: { name: 'Kulrang', color: '#85837e', grout: '#65635f' }, moka: { name: 'Moka', color: '#74614f', grout: '#54463a' },
      terrakota: { name: 'Terrakota', color: '#8a4d34', grout: '#613525' },
    },
  },
  slanes: {
    name: 'Slanes (tosh), 30x60', kind: 'slanes', size: [1.2, 1.2], tile: [0.6, 0.3], rough: 0.75, bump: 3,
    tones: {
      antratsit: { name: 'Antratsit', color: '#3d4144', grout: '#25282a' }, jigarrang: { name: 'Jigarrang', color: '#5f4a3a', grout: '#3d2f25' },
      yashil: { name: 'Yashil-kulrang', color: '#4d574e', grout: '#323a33' },
    },
  },
  naqsh: {
    name: 'Milliy naqsh, 20x20', kind: 'naqsh', size: [0.8, 0.8], rough: 0.2,
    tones: {
      kok: { name: "Rishton, ko'k", colors: ['#1f4f98', '#1d8f9c', '#e6dfcc'], grout: '#bdb59f' },
      bordo: { name: 'Bordo', colors: ['#6e1f2a', '#a8622c', '#dfd2b8'], grout: '#b3a487' },
      yashil: { name: 'Yashil', colors: ['#1c4a39', '#6d8a3c', '#dcd6bf'], grout: '#aeaa8f' },
      qora: { name: 'Qora-oq', colors: ['#222325', '#6a6c6e', '#dedad0'], grout: '#a19e95' },
      qoraTilla: { name: "To'q fonli", colors: ['#c79a4a', '#7d9c98', '#1f2a33'], grout: '#121a20' },
    },
  },
  olti: {
    name: 'Olti burchak', kind: 'olti', size: [0.8, 0.6928], gap: 0.003, rough: 0.35,
    tones: {
      kulrang: { name: 'Kulrang', colors: ['#5f6466', '#7b8081', '#3f4345', '#6d7273', '#95989a'], grout: '#2e3133' },
      yashil: { name: 'Yashil', colors: ['#28493c', '#3d6350', '#1b352b', '#54776a', '#2f5545'], grout: '#8f8c7c' },
      terrakota: { name: 'Terrakota', colors: ['#8d4c30', '#a3603d', '#74391f', '#b0784f', '#824529'], grout: '#c1ab8d' },
      kok: { name: "Ko'k", colors: ['#22405f', '#35597c', '#182e47', '#547595', '#2a4c6e'], grout: '#a5abae' },
      oq: { name: 'Oq-kulrang', colors: ['#dedbd3', '#d0ccc2', '#a5a8a6', '#dedbd3', '#777e7c'], grout: '#aaa79f' },
    },
  },
  mozaika: {
    name: 'Mozaika, 5x5', kind: 'mozaika', size: [0.8, 0.8], rough: 0.1, bump: 1.6,
    tones: {
      moviy: { name: 'Moviy', colors: ['#1f5f73', '#2f7f90', '#55a0a8', '#174a63', '#7fb5b8', '#23587f'], grout: '#9fb0b0' },
      yashil: { name: 'Zumrad', colors: ['#1d4d3b', '#2c6a50', '#4b8a6c', '#12382b', '#7aa88c', '#235945'], grout: '#97a698' },
      qoraTilla: { name: 'Qora-tilla', colors: ['#1b1c1f', '#26282c', '#34373c', '#b18a45', '#1f2023', '#2d2f34'], grout: '#0f1012' },
      jigarrang: { name: 'Jigarrang', colors: ['#5a3d2a', '#7b563b', '#3f2a1d', '#9c7652', '#6a4830', '#4c3323'], grout: '#8f7d67' },
    },
  },
  shaxmat: {
    name: 'Shaxmat, 30x30', kind: 'shaxmat', size: [1.2, 1.2], rough: 0.2,
    tones: {
      qora: { name: 'Qora-oq', colors: ['#dcd8cf', '#232527'], grout: '#77756f' }, jigarrang: { name: 'Jigarrang-krem', colors: ['#cbb592', '#4b3022'], grout: '#77624c' },
      yashil: { name: 'Yashil-oq', colors: ['#d9d8cb', '#214638'], grout: '#76806f' }, kok: { name: "Ko'k-oq", colors: ['#d9dbdb', '#1f3a5c'], grout: '#727c87' },
      bordo: { name: 'Bordo-krem', colors: ['#d3c2a3', '#5f1f28'], grout: '#7f6350' },
    },
  },
  yogoch: {
    name: "Yog'ochsimon, 20x120", kind: 'yogoch', size: [2.4, 1.2], rough: 0.5,
    tones: {
      yongoq: { name: "Yong'oq", color: '#6b4529', grout: '#3a2415' }, eman: { name: 'Eman', color: '#94683f', grout: '#5b3e24' },
      venge: { name: 'Venge', color: '#38271d', grout: '#1d130d' }, kulrang: { name: 'Kulrang', color: '#746b60', grout: '#48423b' },
    },
  },
  terrazzo: {
    name: 'Terrazzo, 60x60', kind: 'terrazzo', size: [1.2, 1.2], rough: 0.3,
    tones: {
      grafit: { name: 'Grafit', color: '#3e4143', grout: '#2b2d2f' }, krem: { name: 'Krem', color: '#cfc6b4', grout: '#a59c8a' },
      yashil: { name: 'Yashil', color: '#33493f', grout: '#22332b' }, terrakota: { name: 'Terrakota', color: '#8b5038', grout: '#5f3524' },
    },
  },
  reyka: {
    name: 'Reykali, bo\'rtma', kind: 'reyka', size: [0.6, 0.6], tile: [0.15, 0.3], rough: 0.18, bump: 5,
    tones: {
      yashil: { name: 'Zumrad', color: '#22483c' }, terrakota: { name: 'Terrakota', color: '#94532f' }, qora: { name: 'Qora', color: '#202123' },
      krem: { name: 'Krem', color: '#c9b795' }, kok: { name: "To'q ko'k", color: '#203a5a' },
    },
    grout: '#6f6a60',
  },
  tanga: {
    name: 'Baliq tangachasi', kind: 'tanga', size: [0.8, 0.8], rough: 0.12, bump: 2.5, grout: '#a59f90',
    tones: {
      firuza: { name: 'Firuza', color: '#1f6a70' }, yashil: { name: 'Zumrad', color: '#1f4a3b' }, kok: { name: "To'q ko'k", color: '#1f3b60' },
      pushti: { name: 'Pushti', color: '#a8685c' }, qora: { name: 'Qora', color: '#1f2023' },
    },
  },
};
/** Kafelning tanlangan rangi. Bu turda yo'q rang bo'lsa, asosiysi olinadi. */
export const toneOf = (tile, tone) => (Object.hasOwn(TILES[tile].tones, tone) ? tone : Object.keys(TILES[tile].tones)[0] ?? '');

export const GROUTS = {
  mos: { name: 'Kafelga mos' }, qora: { name: 'Qora', color: '#1d1e20' }, kulrang: { name: 'Kulrang', color: '#74726d' },
  jigarrang: { name: 'Jigarrang', color: '#4d3626' }, oq: { name: 'Oq', color: '#dedad0' }, tilla: { name: 'Tilla', color: '#b18a45' },
};
export const SURFACES = { asl: { name: 'Odatdagi' }, yaltiroq: { name: 'Yaltiroq', rough: 0.05 }, mat: { name: 'Mat', rough: 0.7 } };

/** Kran, dush va quritgich metalli: butun uyda bir xil. */
export const TAPS = {
  xrom: { name: 'Xrom', color: '#d5d8da', rough: 0.14, metal: 1 }, qora: { name: 'Qora mat', color: '#1b1c1e', rough: 0.5, metal: 0.55 },
  tilla: { name: 'Tilla', color: '#c79f58', rough: 0.24, metal: 1 }, bronza: { name: 'Bronza', color: '#7a5233', rough: 0.36, metal: 1 },
  grafit: { name: 'Grafit', color: '#5c5f63', rough: 0.32, metal: 1 },
};

/** Devor pardozi: hammomdan boshqa xonalarda. */
export const FINISHES = {
  boyoq: { name: "Oddiy bo'yoq", texture: 'boyoq' },
  dekor: { name: 'Dekorativ suvoq', texture: 'suvoq' },
  mikrobeton: { name: 'Mikrobeton', texture: 'beton' },
  gulqogoz: { name: "Gulqog'oz", tile: 'gulqogoz' },
  gisht: { name: "Ochiq g'isht", texture: 'gisht' },
};

export const FACADES = {
  suvoq: { name: 'Suvoq', texture: 'suvoq', color: '#a88d6a' },
  gisht: { name: "G'isht", texture: 'gisht', color: '#7d4635' },
  tosh: { name: 'Travertin', texture: 'marmar', color: '#a58a63' },
};

export const ROOFS = { shatyor: "To'rt nishabli", ikkiNishab: 'Ikki nishabli', tekis: 'Tekis' };
/** Nishabli tom nima bilan yopiladi. color - tanlanganda qo'yiladigan rang, cost - js/cost.js dagi narx. */
export const ROOF_KINDS = {
  profnastil: { name: 'Profnastil', texture: 'profnastil', metal: 0.1, color: '#5b3426', cost: 'tomProfnastil' },
  metcher: { name: 'Metallocherepitsa', texture: 'metcher', metal: 0.1, color: '#5a2f24', cost: 'tomMetcher' },
  shifer: { name: 'Shifer', texture: 'shifer', color: '#8b8d8a', cost: 'tomShifer' },
  bitum: { name: 'Yumshoq (bitum) tom', texture: 'bitum', color: '#4a3b34', cost: 'tomBitum' },
  cherepitsa: { name: 'Sopol cherepitsa', texture: 'tom', color: '#7a4030', cost: 'tomSopol' },
};

export const COLORS = {
  wall: ['#a8927a', '#8d7f6f', '#6f5d4d', '#b86f4c', '#8e4a38', '#6b2f33', '#7f8a76', '#55684f', '#2f4a3d', '#6b7680', '#3f5566', '#23384d', '#5b4a63', '#4a4d50', '#2b2d30', '#b5a48c', '#d8cbb5', '#f1ece0'],
  facade: ['#a88d6a', '#8a6f52', '#7d4635', '#5c3528', '#6f7a6c', '#5e6a72', '#3d4448', '#a58a63', '#c9b592', '#e2d8c4'],
  roof: ['#5a2f24', '#5b3426', '#7a4030', '#4a3024', '#4a3b34', '#2f3d4c', '#24507a', '#2f4a39', '#55595d', '#8b8d8a', '#1f2429'],
  frame: ['#4a3222', '#6b4428', '#a8743f', '#4a4f55', '#1f2226', '#ffffff'],
  door: ['#5a3a24', '#3d281a', '#86684c', '#3c4a45', '#2b2d31', '#6b2f2c', '#c79a68', '#f3f1ea'],
  item: ['#6f6252', '#4c5a68', '#2f4858', '#4f5a55', '#2f5a50', '#6b2f33', '#8e2231', '#b07a45', '#55684f', '#5e4029', '#8d6844', '#2b2d30', '#a89a86', '#efeeea'],
};
