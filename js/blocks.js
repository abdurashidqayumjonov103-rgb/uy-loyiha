// Devor ashyolari: g'isht va blok turlari. Uy shulardan biridan ko'tariladi.
// size - uzunligi, qalinligi, balandligi (metr). perM3 - 1 m³ devorga nechta ketadi (choki bilan).
// bond: qorishma, yelim yoki loy. share - 1 m³ devordagi qorishma ulushi. lambda - issiqlik o'tkazishi, weight - t/m³.
export const WALLS = {
  pishiq: {
    name: "Pishiq g'isht", size: [0.25, 0.12, 0.065], perM3: 394, bond: 'qorishma', share: 0.24, lambda: 0.7, weight: 1.8, photo: '#a5644a', inner: '#86766c',
    what: "Loydan pishirilgan qizil g'isht. Eng ko'p tarqalgan, sinalgan ashyo.",
    good: "Mustahkam, namga va olovga chidamli, har qanday usta tera oladi.", bad: "Og'ir, terish uzoq, issiqni o'zidan tez o'tkazadi: fasadga issiq saqlagich kerak.",
    use: "Hamma devorga, poydevor ustidagi birinchi qatorlarga va hammomga ham.",
  },
  yarimtalik: {
    name: "Bir yarimtalik g'isht", size: [0.25, 0.12, 0.088], perM3: 302, bond: 'qorishma', share: 0.21, lambda: 0.65, weight: 1.7, tones: ['#a4583c', '#b0664a', '#97503a'], mortar: '#a9a196',
    what: "Oddiy g'ishtdan 2,3 sm baland, ko'pincha ichi teshikli.",
    good: "Soni va qorishmasi kamroq ketadi, terish tezroq.", bad: "Teshiklisi poydevorga va yer ostiga qo'yilmaydi.",
    use: "Tashqi va ichki devorlarga.",
  },
  silikat: {
    name: "Silikat (oq) g'isht", size: [0.25, 0.12, 0.088], perM3: 302, bond: 'qorishma', share: 0.21, lambda: 0.8, weight: 1.85, tones: ['#d3cfc4', '#c6c2b7', '#dad7cd'], mortar: '#9d9a93',
    what: "Ohak va qumdan bug'da qotirilgan oq g'isht.",
    good: "Tekis va mustahkam, tovushni yaxshi to'sadi.", bad: "Namni shimadi, juda og'ir, issiqni kam ushlaydi.",
    use: "Yer ustidagi quruq devorlarga. Poydevor, hammom va pechka mo'risiga yaramaydi.",
  },
  xom: {
    name: "Xom g'isht", size: [0.25, 0.12, 0.065], perM3: 394, bond: 'loy', share: 0.24, lambda: 0.6, weight: 1.6, tones: ['#a68a63', '#98794f', '#b3976f'], mortar: '#8b7049',
    what: "Pishirilmagan loy g'isht, xom loy bilan teriladi.",
    good: "Eng arzoni, yozda salqin.", bad: "Suvdan yemiriladi, zilzilaga zaif.",
    use: "Bir qavatli yordamchi xona, omborga. Yashaydigan uyga muhandis ruxsatisiz ishlatmang.",
  },
  shlakoblok: {
    name: 'Shlakoblok', size: [0.39, 0.19, 0.19], perM3: 62.5, bond: 'qorishma', share: 0.13, lambda: 0.5, weight: 1.2, tones: ['#7d7b77', '#878580', '#73716d'], mortar: '#a09d96', coarse: true,
    what: "Shlak yoki mayda tosh va sementdan quyilgan, ichi bo'sh blok.",
    good: "Arzon, tez teriladi: bitta blok 7 ta g'isht o'rnini bosadi.", bad: "Sifati har xil: ushalmasligini tekshiring. Tovush va namni o'tkazadi.",
    use: "Garaj, ombor, devor-to'siq va bir qavatli uyga. Katta uyda beton ustunlar shart.",
  },
  keramzitoblok: {
    name: 'Keramzit blok', size: [0.39, 0.19, 0.19], perM3: 62.5, bond: 'qorishma', share: 0.13, lambda: 0.35, weight: 1, tones: ['#8f8377', '#9a8e81', '#85796e'], mortar: '#a9a59c', coarse: true,
    what: "Yengil pishgan loy donalari (keramzit) va sementdan qilingan blok.",
    good: "Shlakoblokdan yengil va issiq, ekologik toza.", bad: "Narxi balandroq, kesish qiyin.",
    use: "Bir-ikki qavatli uyning tashqi va ichki devoriga.",
  },
  penoblok: {
    name: 'Penoblok', size: [0.6, 0.2, 0.3], perM3: 27.8, bond: 'yelim', share: 0, lambda: 0.2, weight: 0.65, tones: ['#b3b1ab', '#a9a7a1', '#bcbab4'], mortar: '#8f8d88', fine: true,
    what: "Ko'pikli beton blok. Ko'pincha kichik sexlarda quyiladi.",
    good: "Yengil va issiq, arra bilan kesiladi, terish juda tez.", bad: "O'lchami va sifati har xil bo'ladi, quriganda kichrayib, yorilishi mumkin.",
    use: "Bir-ikki qavatli uyga beton karkas bilan. Qurigan va sertifikatlisini oling.",
  },
  gazoblok: {
    name: 'Gazoblok', size: [0.6, 0.2, 0.3], perM3: 27.8, bond: 'yelim', share: 0, lambda: 0.15, weight: 0.55, tones: ['#d8d7d2', '#d0cfca', '#dfded9'], mortar: '#b4b2ac', fine: true,
    what: "Zavodda bug' bosimi ostida qotirilgan, mayda g'ovakli oq blok.",
    good: "Eng issig'i va yengili, o'lchami aniq, yupqa yelimda tez teriladi.", bad: "Namdan himoya kerak. Og'ir shkaf va boylerga maxsus ankor ishlatiladi.",
    use: "Bir-ikki qavatli uyning hamma devoriga. Birinchi qatori g'ishtdan, har qavatda beton belbog' bilan.",
  },
};
export const WALL_KIND = 'pishiq';

/** 40 sm devor pishiq g'ishtnikidan necha marta issiqroq. */
export const warmth = (kind) => WALLS.pishiq.lambda / WALLS[kind].lambda;

/** Zilzila uchun beton belbog' va ustunlar: hamma turda kerak. */
export const FRAME_NOTE = "O'zbekiston zilzila bo'ladigan hudud. Qaysi ashyodan qursangiz ham, burchaklarga beton ustun va har qavat tepasiga beton belbog' (armopoyas) quyiladi. Uning o'lchami va armaturasini muhandis hisoblaydi.";
