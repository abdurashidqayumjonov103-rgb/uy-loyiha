// Tushuntirishlar: santexnika mollari, quvurlar va kafel qayerga qanday qo'yiladi.
// what - bu nima, where - joyi va o'lchami, need - ulash uchun nima kerak, good va bad - yaxshi va yomon tomoni.

export const PLUMBING = [
  { name: 'Unitaz va bide', items: ['unitaz', 'osmaUnitaz', 'bide', 'gigienikDush'] },
  { name: 'Rakovina va kran', items: ['tulipRakovina', 'rakovina', 'osmaRakovina', 'ikkiRakovina'] },
  { name: 'Vanna va dush', items: ['vanna', 'erkinVanna', 'dush', 'shishaDush'] },
  { name: 'Issiq suv va isitish', items: ['boyler', 'kotyol', 'radiator', 'sochiqQuritgich'] },
  { name: 'Kir yuvish va saqlash', items: ['kirMashina', 'kirKolonna', 'penal', 'hammomTokcha', 'sorgich'] },
];

export const PRODUCTS = {
  unitaz: {
    what: "Bakchasi orqasida ochiq turadigan oddiy unitaz.",
    where: "Kanalizatsiya tik quvuriga yaqin. O'rtasidan yon devorgacha kamida 40 sm, oldida kamida 60 sm bo'sh joy.",
    need: "110 mm oqova quvur, sovuq suv va alohida jo'mrak.",
    good: "Arzon, o'rnatish va ta'mirlash oson.", bad: "Orqasi va tagini tozalash qiyinroq.",
  },
  osmaUnitaz: {
    what: "Polga tegmaydigan unitaz. Bakchasi devor ichidagi metall ramkada (installatsiya) yashirin.",
    where: "Ramka uchun devordan 12-20 sm joy ketadi. O'tirg'ich balandligi 40-43 sm.",
    need: "Ramka mustahkam devor va polga mahkamlanadi. Kafeldan oldin o'rnatiladi. Tugma ochilib, ichini ta'mirlasa bo'ladi.",
    good: "Pol ochiq, tozalash oson, ko'rinishi yengil.", bad: "Qimmatroq, sifatsiz ramka tuzatish uchun kafel buzilishi mumkin.",
  },
  bide: {
    what: "Yuvinish uchun alohida idish, o'z krani bor.",
    where: "Unitaz yonida, oralig'i kamida 20-25 sm.", need: "Issiq va sovuq suv, 40-50 mm oqova.",
    good: "Qulay va toza.", bad: "Joy oladi. Kichik hammomda gigiyenik dush ma'qul.",
  },
  gigienikDush: {
    what: "Unitaz yonidagi kichik qo'l dushi.", where: "Unitazda o'tirganda qo'l yetadigan devorda, poldan 60-80 sm.",
    need: "Issiq va sovuq suv aralashtirgichi. Ishlatib bo'lgach, jo'mragi yopiladi.",
    good: "Arzon, joy olmaydi.", bad: "Jo'mrak ochiq qolsa, shlang bosim ostida turib yorilishi mumkin.",
  },
  tulipRakovina: {
    what: "Keramika oyoqli rakovina (tyulpan). Sifoni oyoq ichida yashirin.", where: "Tor hammomga. Cheti poldan 80-85 sm.",
    need: "Issiq va sovuq suv, 40 mm oqova.", good: "Arzon va ixcham.", bad: "Tagida narsa saqlab bo'lmaydi.",
  },
  rakovina: {
    what: "Ostida shkafchasi, tepasida ko'zgusi bor rakovina (moydodir).", where: "Eshik ochilganda urilmaydigan joyda, oldida kamida 70 sm.",
    need: "Issiq va sovuq suv, 40 mm oqova, ko'zgu yonida himoyalangan rozetka.", good: "Quvur ko'rinmaydi, saqlash joyi bor.", bad: "Nam joyda arzon DSP shishadi, suvga chidamlisini so'rang.",
  },
  osmaRakovina: {
    what: "Osma tumba ustidagi kosa rakovina, chiroqli ko'zgu bilan.", where: "Tumba usti 75-80 sm, shunda kosa cheti qulay balandlikda bo'ladi.",
    need: "Mustahkam devor, baland kran, ko'zgu uchun elektr simi.", good: "Poli bo'sh, zamonaviy.", bad: "Kosa atrofiga suv sachraydi, tez-tez artiladi.",
  },
  ikkiRakovina: {
    what: "Ikki kishi bir vaqtda ishlatadigan uzun rakovina.", where: "Eni kamida 120 sm devor. Kosalar orasi 70 sm atrofida.",
    need: "Ikki kran va ikki sifon, oqovasi bitta quvurga ulanadi.", good: "Ertalab navbat bo'lmaydi.", bad: "Katta hammom kerak.",
  },
  vanna: {
    what: "Devorga taqab o'rnatiladigan vanna. Akril, po'lat va cho'yan turlari bor.", where: "Burchakda. Cheti poldan 55-60 sm. Devor bilan orasi silikonlanadi.",
    need: "Issiq va sovuq suv, 50 mm oqova, tagiga yetadigan tuynuk (lyuk).", good: "Akril yengil va iliq, cho'yan uzoq xizmat qiladi.", bad: "Akril tirnaladi, cho'yan 100 kg dan og'ir, po'lat shovqinli.",
  },
  erkinVanna: {
    what: "Devordan alohida turadigan vanna.", where: "Katta hammomda, atrofida 15-20 sm bo'sh joy qoladi.",
    need: "Quvur kafeldan oldin pol ichidan chiqariladi, keyin surib bo'lmaydi.", good: "Juda chiroyli.", bad: "Qimmat, ko'p suv oladi, kichik hammomga to'g'ri kelmaydi.",
  },
  dush: {
    what: "Tayyor dush kabinasi: poddon, oyna va eshik birga.", where: "Burchakda. O'lchami kamida 80x80, qulayi 90x90 sm.",
    need: "Issiq va sovuq suv, 50 mm oqova.", good: "Tez o'rnatiladi, suv sachramaydi.", bad: "Relslariga ohak yig'iladi.",
  },
  shishaDush: {
    what: "Poddonsiz dush: pol kafeli davom etadi, bitta qalin oyna to'sib turadi.", where: "Eni 100-120 sm. Kirish joyi 55-60 sm.",
    need: "Pol ostida suv o'tkazmaydigan qatlam, uzun trap va 1 metrda 1-2 sm nishab. Oyna 8-10 mm toblangan bo'lsin.",
    good: "Keng ko'rinadi, tozalash oson.", bad: "Gidroizolyatsiya yomon qilinsa, suv pastga o'tadi.",
  },
  boyler: {
    what: "Suvni bakda isitib turadigan elektr isitgich.", where: "Mustahkam devorda. 80 litrlisi suv bilan 100 kg dan oshadi. Tagida quvur uchun joy qoladi.",
    need: "Saqlagich klapan, alohida avtomat va UZO, yerga ulash. 2 kishiga 50 l, 3-4 kishiga 80-100 l.",
    good: "Gaz bo'lmasa ham issiq suv bor.", bad: "Suv tugasa, qayta isishini kutasiz. Yiliga bir marta tozalanadi.",
  },
  kotyol: {
    what: "Uyni ham, suvni ham isitadigan ikki konturli gaz qozon.", where: "Shamollatiladigan joyda, ko'pincha oshxonada. Hammomga qo'yish odatda mumkin emas, gaz xizmatidan so'rang.",
    need: "Gaz xizmatining loyihasi va ruxsati, tutun quvuri, elektr. Faqat litsenziyali usta ulaydi. Is gazi datchigini ham qo'ying.",
    good: "Issiq suv tugamaydi, bitta qurilma hammasiga yetadi.", bad: "Elektr o'chsa, ishlamaydi: stabilizator va UPS kerak bo'ladi.",
  },
  radiator: {
    what: "Alyuminiy yoki bimetall seksiyali batareya.", where: "Deraza tagida: poldan 10-12 sm, tokchadan 10 sm, devordan 3-5 sm.",
    need: "Ikki quvur, jo'mraklar va havo chiqargich. Taxminan har 1,5-2 m² ga bitta seksiya.",
    good: "Alyuminiy tez isiydi. Bimetall yuqori bosimga chidaydi.", bad: "Ustiga qalin parda yoki mebel yopilsa, issiqlik kamayadi.",
  },
  sochiqQuritgich: {
    what: "Sochiq quritadigan qizdirgich: suvli, elektrli yoki aralash.", where: "Vanna yoki dushdan chiqqanda qo'l yetadigan joyda. Pastki cheti poldan 90-120 sm.",
    need: "Suvlisiga isitish quvuri, elektrlisiga himoyalangan rozetka. Suvdan kamida 60 sm narida.",
    good: "Sochiq quruq, hammomda mog'or kamayadi.", bad: "Suvlisi yozda isitish o'chsa, sovuq turadi.",
  },
  kirMashina: {
    what: "Kir yuvish mashinasi, chuqurligi 40-60 sm.", where: "Tekis, qattiq polda. Orqasida 5-10 sm quvur joyi qoladi.",
    need: "Sovuq suv jo'mragi, 40-50 mm oqova, yerga ulangan alohida rozetka.", good: "Rakovina tagiga sig'adigan pastlari ham bor.", bad: "Pol notekis bo'lsa, silkinadi.",
  },
  kirKolonna: {
    what: "Pastda yuvish, tepada quritish mashinasi.", where: "Kamida 60x65 sm joy. Orasiga maxsus mahkamlagich qo'yiladi.",
    need: "Suv, oqova va ikki rozetka. Issiqlik nasoslisi tashqariga quvur talab qilmaydi.", good: "Kir osiladigan joy kerak emas.", bad: "Ikki mashina puli, elektr ko'proq ketadi.",
  },
  penal: {
    what: "Sochiq va vositalar uchun tor, baland shkaf.", where: "Dushdan uzoqroq burchakda, oyog'i yoki osmasi bilan poldan ko'tarilgan.",
    need: "Suvga chidamli material: MDF bo'yoqli yoki plastik.", good: "Kam joy oladi, ko'p narsa sig'adi.", bad: "Doim nam bo'lsa, eshigi qiyshayadi.",
  },
  hammomTokcha: {
    what: "Shampun va sochiq uchun ochiq tokcha.", where: "Dushda 110-130 sm balandlikda.",
    need: "Zanglamaydigan mahkamlagich. Kafelni maxsus parma bilan teshing.", good: "Hammasi qo'l ostida.", bad: "Tez-tez artish kerak.",
  },
  sorgich: {
    what: "Bug' va hidni tortadigan ventilyator.", where: "Shift ostida, ventilyatsiya tuynugida, eshik qarshisida.",
    need: "Elektr va eshik tagida 1-2 sm tirqish. Qaytarma klapanlisi yaxshi.", good: "Mog'orning oldini oladi.", bad: "Arzoni shovqinli.",
  },
};

/** Santexnik ishlatadigan materiallar. */
export const PIPES = [
  ['Polipropilen (PPR)', "Issiq va sovuq suvga. Arzon, joyida kavsharlanadi. Issiq suvga armaturalisini oling."],
  ['Tikilgan polietilen (PEX)', "Suv va iliq polga. Bukiladi, pol ichida ulanishi bo'lmaydi. Asbobi qimmatroq."],
  ['Metalloplastik', "Yengil bukiladi. Burama ulagichini devor ichiga yopmang, vaqti bilan suv o'tkazadi."],
  ['Kanalizatsiya, 110 mm', "Unitaz va tik quvurga. 1 metrda 2 sm nishab."],
  ['Kanalizatsiya, 40-50 mm', "Rakovina, vanna, dush va kir mashinaga. 1 metrda 3 sm nishab."],
  ['Kollektor', "Har jihozga alohida quvur. Bittasini yopsangiz, qolganida suv bor."],
];

export const TILE_NOTES = {
  koshin: "To'rga yopishtirilgan mayda bo'laklar. Dush ichi va egri joylarga qulay, choki ko'p.",
  metro: "Klassik g'ishtsimon kafel. Hammom devori va oshxona fartugiga. Ko'pi faqat devorga mo'ljallangan.",
  marmarOq: "Katta keramogranit, choki kam. Xonani keng ko'rsatadi. Devor juda tekis va usta tajribali bo'lsin.",
  marmarBej: "O'rtacha o'lcham, terish oson. Kichik hammomda isrof kam chiqadi.",
  oniks: "Ichidan nur o'tgandek yaltiroq. Bitta asosiy devorga yarashadi, polda sirpanadi.",
  travertin: "Tabiiy tosh ko'rinishi, mat. Hammom va fasadga. Haqiqiy tosh bo'lsa, suvdan himoya moyi suriladi.",
  beton: "Mat, kir bilinmaydi. Yo'lak, oshxona va hammom poliga eng qulayi.",
  slanes: "G'adir-budur, sirpanmaydi. Dush poli, ayvon va kirish joyiga.",
  naqsh: "Milliy naqshli kafel. Bitta devor yoki pol gilamidek chiroyli, qolgan joyni sokin rangda qoldiring.",
  olti: "Olti burchakli kafel. Polga va yog'och bilan ulanadigan joyga yarashadi. Kesish ko'p, zaxirani 15% oling.",
  mozaika: "Dush, hovuz va bezak chizig'iga. Choki ko'p, epoksid zatirka yaxshi.",
  shaxmat: "Klassik ikki rangli pol. Yo'lak va oshxonaga.",
  yogoch: "Yog'ochga o'xshaydi, suvdan qo'rqmaydi. Hammom va iliq polga. Yarimidan emas, uchdan biridan surib teriladi.",
  terrazzo: "Mayda tosh aralash naqsh. Kir bilinmaydi, butun uyga bitta pol bo'ladi.",
  reyka: "Bo'rtma tik chiziqli. Rakovina orqasi yoki bitta devorga. Yog' tegadigan joyga qo'ymang, tozalash qiyin.",
  tanga: "Yarim doira kafel. Rakovina yoki vanna orqasidagi bitta devorga. Terish sekin, ish haqi qimmatroq.",
};
/** Kafelni qayerga qanday tanlash. */
export const TILE_RULES = [
  ['Hammom poli', "Mat, sirpanmaydigan: R10 va undan yuqori. Dush ichiga R11 yoki mayda mozaika."],
  ['Hammom devori', "Keramika yoki keramogranit, yaltirog'i ham bo'ladi. Dush atrofiga suv o'tkazmaydigan qatlam."],
  ['Oshxona poli', "Keramogranit, yeyilishga chidami PEI 4 va undan yuqori."],
  ['Oshxona fartugi', "Silliq va yaltiroq, yog' oson artiladi."],
  ['Ayvon va hovli', "Faqat keramogranit: sovuqqa chidamli, R11."],
  ['Chok', "Tekis qirqilgan (rektifikat) kafelga 1,5-2 mm, oddiysiga 3 mm. To'q pol uchun to'q zatirka kamroq kirlanadi."],
  ['Bir partiya', "Qutidagi rang (ton) va o'lcham (kalibr) raqami hammasida bir xil bo'lsin."],
];

// ---------- Noldan qurish ----------

/** Ish boshlanishidan oldin va keyin. who - kim qiladi. Bosqichlarning o'zi works.js da. */
export const BEFORE = [
  { title: 'Yer hujjati', who: 'Notarius, kadastr', text: "Yer sizning nomingizda ekanini, chegarasini va uy-joy uchun mo'ljallanganini tekshiring. Usiz qurilgan uy noqonuniy hisoblanadi." },
  { title: 'Yer tekshiruvi', who: 'Geolog', text: "Tuproq turi va yer osti suvi aniqlanadi. Poydevor chuqurligi va turi shunga bog'liq." },
  { title: 'Loyiha', who: 'Arxitektor va konstruktor', text: "Shu yerda tanlagan rejangizni ko'rsating. Konstruktor zilzila, poydevor, ustun, belbog' va plitani hisoblab, chizmasini beradi." },
  { title: 'Ruxsat', who: "Tuman qurilish bo'limi", text: "Xususiy uyga qanday hujjat kerakligi qavati, balandligi va maydoniga bog'liq, qoidalar o'zgarib turadi. Boshlashdan oldin tuman hokimligi qurilish bo'limi yoki my.gov.uz dan aniqlang." },
  { title: 'Kommunikatsiya', who: "Suv, gaz va tok ta'minoti", text: "Suv, gaz, tok va kanalizatsiyaga ulanish sharti (texnik shart) olinadi. Kanalizatsiya yo'q bo'lsa, septik joyi rejalanadi." },
  { title: 'Pul rejasi', who: "O'zingiz", text: "Shu hisobotdagi summaga kamida 10% qo'shing. Pul yetmasa, uyni tomi va romlari bilan yopib to'xtating: ochiq devor qishda buziladi." },
  { title: 'Shartnoma', who: 'Usta yoki prorab', text: "Ish hajmi, narxi, muddati va kafolati yoziladi. Pul bosqich bitib, siz qabul qilgandan keyin bo'lib beriladi." },
  { title: 'Maydon tayyorlash', who: 'Geodezist, yordamchi ishchilar', text: "Vaqtinchalik suv va tok keltiriladi, material uchun joy va yo'l ochiladi, uy o'qlari belgilanadi." },
];
export const AFTER = [
  { title: 'Gaz va kotyolni ishga tushirish', who: 'Litsenziyali gaz ustasi', text: "Gazni faqat ruxsati bor usta ulaydi. Mo'ri tortishi va gaz sizishi tekshiriladi." },
  { title: 'Hovli', who: "Bog'bon, tosh teruvchi, payvandchi", text: "Yo'lak, darvoza, devor-to'siq, sug'orish va daraxtlar. Og'ir texnika chiqib bo'lgach boshlanadi." },
  { title: 'Kadastr', who: 'Kadastr xodimi', text: "Bitgan uy o'lchanib, ro'yxatdan o'tkaziladi va sizning nomingizga yoziladi." },
];
/** Asosiy 13 ustadan tashqari yana kimlar kerak bo'ladi. */
export const HELPERS = [
  ['Prorab (ish boshi)', "Ustalarni navbatga qo'yadi, material va sifatni tekshiradi. O'zingiz har kuni borolmasangiz, kerak."],
  ['Texnik nazoratchi', "Beton, armatura va belbog'ni yopilishidan oldin tekshiradi. Ustalardan mustaqil bo'lsin."],
  ['Ekskavator va kran', "Xandaq qazish, plita ko'tarish. Odatda soatiga yoki kuniga olinadi."],
  ['Gipsokartonchi', "Ko'p qavatli shift, tokcha va karniz. Elektrikdan keyin, malyardan oldin."],
  ['Konditsioner ustasi', "Quvurini suvoqdan oldin devor ichiga yotqizadi, keyin o'zini osadi."],
  ['Payvandchi', "Darvoza, panjara, ayvon karkasi."],
  ['Internet, kamera, signalizatsiya', "Simlari elektrik bilan bir vaqtda tortiladi."],
];
/** Ishlar ketma-ketligidagi eng qimmatga tushadigan xatolar. */
export const ORDER_RULES = [
  ["Fasl", "Beton va suvoq ishini +5 °C dan issiqda qiling. Qishda maxsus qo'shimcha va isitish kerak."],
  ["Tyopliy pol", "Ko'pincha suvoqdan keyin, styajkadan oldin yotqiziladi. Quvurlar bosim ostida sinalgach, ustidan styajka quyiladi."],
  ["Styajka", "To'liq qurishi 4 haftacha. Unga qadar laminat terilmaydi va tyopliy pol yoqilmaydi."],
  ["Mebel o'lchovi", "Oshxona loyihasini elektrik va santexnikdan oldin chizdiring, rozetka va quvur o'z joyida chiqsin."],
  ["Fasad", "Romlar o'rnatilib, devor qurigandan keyin. Aks holda namlik ichida qoladi."],
];
/** Tyopliy pol qatlamlari, pastdan tepaga. */
export const WARM_FLOOR = [
  ['1. Asos', "Beton plita tekislanadi, gidroizolyatsiya yoziladi."],
  ['2. Issiq saqlagich', "Penopleks: qavatlar orasida 2-3 sm, yerga tekkan birinchi qavatda 5-10 sm. Devor chetiga demfer lenta."],
  ['3. Quvur', "PEX yoki PERT 16 mm, oralig'i 10-20 sm. Bitta kontur 100 metrdan oshmaydi va ichida ulanadigan joyi bo'lmaydi."],
  ['4. Sinov', "Suv to'ldirib, bosim ostida kamida bir sutka ushlanadi. Styajka shu bosimda quyiladi."],
  ['5. Styajka', "Quvur ustida kamida 4-5 sm, jami 6-7 sm."],
  ['6. Pol', "Kafel issiqni eng yaxshi o'tkazadi. Laminat olsangiz, qutisida tyopliy pol belgisi bo'lsin."],
  ["Qo'yilmaydigan joy", "Vanna, oshxona garnituri va oyoqsiz shkaf tagidan quvur o'tkazilmaydi. Usta joyida aylanib o'tadi, shunda metri shu hisobdan biroz kam chiqadi."],
];
/** Narxlar olingan joylar. */
export const SOURCES = [
  ['prom.uz: blok va g\'isht', 'https://www.prom.uz/section/bloki-stenovye/'], ['prom.uz: tyopliy pol', 'https://www.prom.uz/section/teplyy-pol/'], ['24stroy.uz: sement', 'https://24stroy.uz/'],
  ['stroyka.uz: tom', 'https://stroyka.uz/offer/profnastil-11'], ['stroyka.uz: quvur', 'https://stroyka.uz/offers/truby-iz-polipropilena'], ['stroyka.uz: suvoq', 'https://stroyka.uz/offers/shtukaturka'],
  ['goldplast.uz: rom', 'https://goldplast.uz/uz/products/plastikovie-okna-i-dveri/'], ['buildex.uz: yelim', 'https://buildex.uz/ru/catalog/stroitelnye-materialy'], ['europol.uz: laminat', 'https://europol.uz/en/laminat-narxi'],
  ['kslux.uz: kafel', 'https://kslux.uz/catalog/keramogranit/'], ['service-eco.uz: usta haqi', 'https://service-eco.uz/elektrik/montazh-elektrosetej/'],
  ['ustabor.uz: uy qurish narxi', 'https://www.ustabor.uz/ru/blog/stroitelstvo-doma-v-tashkente-ceny-za-m-v-2026-godu'], ['zeromaxgroup.ae: loyiha va geologiya', 'https://zeromaxgroup.ae/ru/blog/razreshenie-na-stroitelstvo-doma'],
  ['rynokmetallov.ru: armatura', 'https://rynokmetallov.ru/news/111104'],
];
