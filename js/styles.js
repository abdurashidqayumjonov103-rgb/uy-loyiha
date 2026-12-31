// Remont uslublari: rang, pol, kafel, eshik, kran va mebel turlari bir-biriga moslab tanlangan.
// rooms.dry - alohida yozilmagan quruq xonalar. swap - qaysi mebel o'rniga qaysi. tones - mebel ranglari.
export const STYLES = {
  hitek: {
    name: 'Hi-tech', about: "Tekis yuzalar, kulrang va qora, yashirin LED chiroq. Naqsh va ortiqcha bezak yo'q.",
    tips: ["Shift tekis, chetidan LED tasma o'tadi: simini oldindan chiqaring", "Eshiklar qutisiz ko'rinadi (yashirin), plintus alyumin", "Mebel tutqichsiz, mat yuzali"],
    rooms: {
      dry: { wall: '#6f7376', floor: 'kulrangLaminat', finish: 'mikrobeton' }, bedroom: { wall: '#565c63', floor: 'kulrangLaminat', finish: 'boyoq' },
      kitchen: { wall: '#8b8d8e', floor: 'granitKafel', floorTone: 'grafit', finish: 'boyoq' }, corridor: { wall: '#8b8d8e', floor: 'granitKafel', floorTone: 'grafit', finish: 'boyoq' },
      bathroom: { wall: '#4a4d50', tile: 'beton', tone: 'grafit', floor: 'granitKafel', floorTone: 'antratsit', grout: 'mos', surface: 'mat' },
    },
    house: { frame: '#1f2226', door: '#2b2d31', tap: 'qora' }, outside: { facade: 'suvoq', facadeColor: '#5e6a72', roof: 'tekis', roofColor: '#1f2429' }, stairs: { step: 'beton', rail: 'shisha', runner: 'yoq' },
    swap: { divan: 'modulDivan', burchakDivan: 'modulDivan', kreslo: 'zamonaviyKreslo', jurnalStoli: 'dizaynStol', stenka: 'tvReyka', ovqatStoli: 'marmarOvqat', kravat: 'bukleKravat', shkaf: 'kupeShkaf', tryumo: 'ledTryumo', garnitur: 'mattGarnitur', lyustra: 'halqaLyustra', osmaChiroq: 'liniyaChiroq', unitaz: 'osmaUnitaz', rakovina: 'osmaRakovina', vanna: 'shishaDush', gilam: 'oqGilam', rasm: 'abstraktRasm', muzlatgich: 'ikkiMuzlatgich' },
    tones: { soft: '#4f555b', wood: '#34383c', kitchen: '#2c3034', cloth: '#8a8f94' },
  },
  klassika: {
    name: 'Klassika', about: "Simmetriya, to'q yog'och, marmar va tilla. Og'ir pardalar va qandil.",
    tips: ["Shiftga gips karniz va qandil rozetkasi qo'yiladi", "Devorda ramka shaklidagi molding", "Tabiiy yog'och eshik, keng plintus (10-12 sm)"],
    rooms: {
      dry: { wall: '#93805f', floor: 'parket', finish: 'gulqogoz' }, bedroom: { wall: '#6c5650', floor: 'parket', finish: 'gulqogoz' },
      kitchen: { wall: '#a3937a', floor: 'marmarKafel', floorTone: 'bej', finish: 'boyoq' }, corridor: { wall: '#a3937a', floor: 'marmarKafel', floorTone: 'emperador', finish: 'dekor' },
      bathroom: { wall: '#b39a78', tile: 'marmarOq', tone: 'emperador', floor: 'marmarKafel', floorTone: 'bej', grout: 'mos', surface: 'yaltiroq' },
    },
    house: { frame: '#4a3222', door: '#3d281a', tap: 'tilla' }, outside: { facade: 'tosh', facadeColor: '#a58a63', roof: 'shatyor', roofColor: '#5a2f24' }, stairs: { step: 'yongoq', rail: 'oltin', runner: 'qizil' },
    swap: { divan: 'charmDivan', burchakDivan: 'charmDivan', kreslo: 'klassikKreslo', stenka: 'vitrina', tryumo: 'neoKomod', garnitur: 'neoGarnitur', lyustra: 'klassikLyustra', kichikStol: 'davraStol', kravat: 'karetkaKravat', rakovina: 'tulipRakovina' },
    tones: { soft: '#6b2f33', wood: '#4a2f1e', kitchen: '#6b4a30', cloth: '#6b3733' },
  },
  neoklassika: {
    name: 'Neoklassika', about: "Klassikaning yengil turi: molding va marmar bor, lekin ranglari sokin.",
    tips: ["Devorga ingichka molding, devor rangiga bo'yaladi", "Shift karnizi oddiy, naqshsiz", "Bronza yoki tilla faqat tutqich va kranda"],
    rooms: {
      dry: { wall: '#8d8a78', floor: 'eman', finish: 'boyoq' }, bedroom: { wall: '#6f7d78', floor: 'eman', finish: 'boyoq' },
      kitchen: { wall: '#9a9686', floor: 'marmarKafel', floorTone: 'kulrang', finish: 'boyoq' }, corridor: { wall: '#9a9686', floor: 'marmarKafel', floorTone: 'kulrang', finish: 'boyoq' },
      bathroom: { wall: '#8fa3a0', tile: 'marmarOq', tone: 'yashil', floor: 'marmarKafel', floorTone: 'kulrang', grout: 'mos', surface: 'asl' },
    },
    house: { frame: '#4a4f55', door: '#6b6a5e', tap: 'bronza' }, outside: { facade: 'suvoq', facadeColor: '#a88d6a', roof: 'shatyor', roofColor: '#55595d' }, stairs: { step: 'eman', rail: 'temir', runner: 'kulrang' },
    swap: { divan: 'velyurDivan', burchakDivan: 'velyurDivan', kreslo: 'velyurKreslo', jurnalStoli: 'marmarStol', stenka: 'vitrina', tryumo: 'neoKomod', garnitur: 'neoGarnitur', ovqatStoli: 'marmarOvqat', kravat: 'karetkaKravat', lyustra: 'halqaLyustra', vanna: 'erkinVanna', gilam: 'oqGilam' },
    tones: { soft: '#3f5f56', wood: '#59605a', kitchen: '#5f6f64', cloth: '#8a8272' },
  },
  minimalizm: {
    name: 'Minimalizm', about: "Narsa kam, joy ko'p. Oq devor, to'q yog'och panel, hammasi shkaf ichida.",
    tips: ["Hamma narsani yashiradigan shkafga pul ajrating", "Bitta xonada uchtadan ko'p rang ishlatmang", "Tekis devor shart: yon yorug'lik har nuqsonni ko'rsatadi"],
    rooms: {
      dry: { wall: '#ebe7df', floor: 'archa', finish: 'boyoq' }, bedroom: { wall: '#e4ded3', floor: 'archa', finish: 'boyoq' },
      kitchen: { wall: '#ebe7df', floor: 'granitKafel', floorTone: 'kulrang', finish: 'boyoq' }, corridor: { wall: '#ebe7df', floor: 'archa', finish: 'boyoq' },
      bathroom: { wall: '#b39a78', tile: 'marmarOq', tone: 'kulrang', floor: 'granitKafel', floorTone: 'moka', grout: 'mos', surface: 'asl' },
    },
    house: { frame: '#4a4f55', door: '#86684c', tap: 'grafit' }, outside: { facade: 'suvoq', facadeColor: '#c9b592', roof: 'tekis', roofColor: '#4a3024' }, stairs: { step: 'ochEman', rail: 'shisha', runner: 'yoq' },
    swap: { divan: 'bukleDivan', burchakDivan: 'bukleDivan', stenka: 'tvReyka', kitobJavon: 'katakJavon', shkaf: 'kupeShkaf', garnitur: 'mattGarnitur', kravat: 'bukleKravat', lyustra: 'liniyaChiroq', osmaChiroq: 'liniyaChiroq', unitaz: 'osmaUnitaz', rakovina: 'osmaRakovina', gilam: 'oqGilam' },
    tones: { soft: '#c4b9a6', wood: '#8a6c4c', kitchen: '#d9d4ca', cloth: '#cfc6b6' },
  },
  loft: {
    name: 'Loft', about: "G'isht, beton, qora metall va charm. Eski zavod binosidek erkin.",
    tips: ["G'isht devor bitta xonada bitta tomonda yetarli", "Quvur va simlar ochiq, qora metall quvurda ketadi", "Xiraroq xonaga chiroqni ko'proq rejalang"],
    rooms: {
      dry: { wall: '#85604f', floor: 'yongoqPol', finish: 'gisht' }, bedroom: { wall: '#5f5a55', floor: 'yongoqPol', finish: 'mikrobeton' },
      kitchen: { wall: '#6f665d', floor: 'slanes', floorTone: 'antratsit', finish: 'mikrobeton' }, corridor: { wall: '#7a6a5d', floor: 'granitKafel', floorTone: 'kulrang', finish: 'mikrobeton' },
      bathroom: { wall: '#6b6f70', tile: 'metro', tone: 'qora', floor: 'slanes', floorTone: 'antratsit', grout: 'kulrang', surface: 'asl' },
    },
    house: { frame: '#1f2226', door: '#3d281a', tap: 'qora' }, outside: { facade: 'gisht', facadeColor: '#7d4635', roof: 'ikkiNishab', roofColor: '#1f2429' }, stairs: { step: 'yongoq', rail: 'temir', runner: 'yoq' },
    swap: { divan: 'chesterfild', burchakDivan: 'chesterfild', kreslo: 'loungeKreslo', kitobJavon: 'katakJavon', garnitur: 'mattGarnitur', lyustra: 'liniyaChiroq', vanna: 'shishaDush', torsher: 'yoyTorsher', rasm: 'abstraktRasm' },
    tones: { soft: '#5b4a3c', wood: '#5b3d28', kitchen: '#2b2d2f', cloth: '#5a554e' },
  },
  skandi: {
    name: 'Skandinaviya', about: "Yorug' devor, och yog'och, yumshoq mato va ko'p gul. Kichik uyga yaxshi.",
    tips: ["Devor och, rangni mato va gul beradi", "Pol och eman, hamma xonada bir xil", "Pardalar yupqa, yorug'lik to'sqinliksiz kiradi"],
    rooms: {
      dry: { wall: '#d8d2c4', floor: 'laminat', finish: 'boyoq' }, bedroom: { wall: '#a9b3b0', floor: 'laminat', finish: 'boyoq' },
      kitchen: { wall: '#d8d2c4', floor: 'yogochKafel', floorTone: 'eman', finish: 'boyoq' }, corridor: { wall: '#d8d2c4', floor: 'laminat', finish: 'boyoq' },
      bathroom: { wall: '#cfd3cf', tile: 'metro', tone: 'oq', floor: 'olti', floorTone: 'kulrang', grout: 'kulrang', surface: 'asl' },
    },
    house: { frame: '#ffffff', door: '#c79a68', tap: 'xrom' }, outside: { facade: 'suvoq', facadeColor: '#e2d8c4', roof: 'ikkiNishab', roofColor: '#55595d' }, stairs: { step: 'ochEman', rail: 'yogoch', runner: 'yoq' },
    swap: { stenka: 'tvTumba', kitobJavon: 'katakJavon', lyustra: 'osmaChiroq', gilam: 'oqGilam', shkaf: 'shkaf' },
    tones: { soft: '#8f9a98', wood: '#b98f5f', kitchen: '#7f8f86', cloth: '#b9b1a0' },
  },
  milliy: {
    name: 'Milliy, sharqona', about: "Rishton naqshli kafel, to'q yog'och, qizil gilam va xontaxta.",
    tips: ["Shiftga yog'och o'ymakor to'sin yoki naqshli gips", "Naqshni bitta devor yoki polga bering, qolgani sokin bo'lsin", "Mehmonxonada xontaxta uchun ochiq joy qoldiring"],
    rooms: {
      dry: { wall: '#a08664', floor: 'yongoqPol', finish: 'dekor' }, bedroom: { wall: '#3f5f73', floor: 'yongoqPol', finish: 'dekor' },
      kitchen: { wall: '#ab9572', floor: 'naqsh', floorTone: 'kok', finish: 'dekor' }, corridor: { wall: '#ab9572', floor: 'naqsh', floorTone: 'bordo', finish: 'dekor' },
      bathroom: { wall: '#1f6a70', tile: 'tanga', tone: 'firuza', floor: 'naqsh', floorTone: 'kok', grout: 'mos', surface: 'asl' },
    },
    house: { frame: '#6b4428', door: '#5a3a24', tap: 'bronza' }, outside: { facade: 'gisht', facadeColor: '#a88d6a', roof: 'shatyor', roofColor: '#2f4a39' }, stairs: { step: 'yongoq', rail: 'yogoch', runner: 'qizil' },
    swap: { ovqatStoli: 'xontaxta', stenka: 'vitrina', lyustra: 'klassikLyustra', oqGilam: 'gilam' },
    tones: { soft: '#7d2b30', wood: '#5a3a24', kitchen: '#5e4029', cloth: '#8e2f2f' },
  },
};

const ROLES = {
  soft: /divan|kreslo|kravat/i, kitchen: /garnitur|^orolcha/i, cloth: /parda|gilam/i,
  wood: /stenka|javon|shkaf|stoli$|stol$|tryumo|komod|vitrina|reyka|rakovina|penal|tokcha/i,
};
/** Uslubdagi rang. Rangi o'zgarmaydigan yoki boshqa turdagi buyumga null. */
export function styleTone(id, type) {
  const role = Object.keys(ROLES).find((r) => ROLES[r].test(type));
  return (role && STYLES[id].tones[role]) ?? null;
}
