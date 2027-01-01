# Uychi

Yer va uy o'lchamini, xonalar sonini kiritasiz. Sayt 2-3 xil uy rejasini chizadi va uyni 3D ko'rsatadi:

- **Tashqaridan:** uy, tom, hovli, daraxtlar, yo'lak va ko'cha.
- **Tepadan:** tomsiz, hamma xonalar mebeli bilan.
- **Ichkaridan:** xonalarda yurib ko'riladi.
- **Chizma:** o'lchamlari bilan oddiy reja.

Mebel, ko'zgu, rom, eshik va hovli jihozlarini qo'shsa, sursa, bursa bo'ladi. Devor, pol, tom, akfa rom va eshik rangi tanlanadi. Hammasi brauzerning o'zida saqlanadi.

Yangi loyiha bo'sh yerdan boshlanadi. Odam uyni 14 bosqichda o'zi quradi: poydevor, devor, tom, romlar, sim, santexnika, suvoq, kafel, bo'yoq, pol, eshik, fasad, mebel, hovli. Har bosqichda tanlovlar, taxminiy material hisobi va ishni qabul qilishda nimaga qarash kerakligi bor. Xohlasa, qolganini sayt tayyor qilib beradi. "Noldan qurish" tugmasi yerni qaytadan bo'shatadi.

Har ustaning ishi 3-6 qadamga bo'lingan va 3D da ketma-ket ko'rsatiladi: qadamni bosib ko'rish yoki o'zi yurishini kutish mumkin.

Rom va eshiklarning turi va o'lchami tanlanadi: rom 0,4-5 m keng, 2,6 m gacha baland (shift 2,8 m). Batareyaning 6 turi bor, isitish "Radiator" bo'lsa rom tagiga o'zi osiladi, xona maydoniga qarab seksiya soni hisoblanadi.

Qo'shimcha xonalar formada belgilanadi: qozonxona, kirxona, kabinet, bolalar, mehmon, kiyinish, sport, namoz va kino xonasi. Hovliga garaj, basseyn va 5 xil tayyor landshaft qo'yiladi, yo'lak va maysa turi tanlanadi. "Nima yetishmaydi?" oynasi uyda nima kamligini ko'rsatadi.

Kafelning 16 turi bor, rangi, choki va yuzasi alohida tanlanadi. Santexnika mollarining har biriga joyi, ulanishi, yaxshi va yomon tomoni yozilgan.

Pol, devor va tom materiallari haqiqiy suratlardan, mebelning ko'pi haqiqiy buyumlarning skaneridan olingan (`assets/MANBALAR.md`).

Reja tanlash uchun g'oya beradi. Qurishdan oldin uni muhandis tekshirishi kerak.

## Premium

Uch tarif bor: Bepul, Loyiha paketi va Usta Pro. PDF paket (chizma, 3D rasmlar, ustalar, smeta), bir nechta loyihani saqlash, usta logotipi va mijozga havola shunga kiradi.

`js/config.js` da sozlanadi:

- `TELEGRAM`: buyurtma keladigan Telegram nomi. Bo'sh bo'lsa, sotib olish tugmalari chiqmaydi.
- `TARIFFS`: narxlar va chegaralar.
- `SHOPS`: hamkor do'konlar va ularning mahsulotlari.
- `PUBLIC_KEY`: premium kodni tekshiradigan ochiq kalit. Kod yasaydigan maxfiy kalit sotuvchida turadi, bu repoga hech qachon qo'yilmaydi.

To'lov: mijoz kartaga o'tkazib, chek rasmini qo'yadi, sotuvchiga Telegram bot orqali chek va "Tasdiqlash" va "Rad etish" tugmalari keladi, tasdiqlansa tarif o'zi ochiladi (`server/tolov.js`, `functions/api/`). Pul tushganini sotuvchi o'zi bank ilovasidan ko'radi. Buyurtmalar Cloudflare D1 bazasida (`DB`). Bot tokeni va karta bir martalik `sozlash.html` havolasi orqali kiritiladi, repoga yozilmaydi. Hammasi qo'yilgach, `/api/tolov` qaytargan `kalit` `js/config.js` dagi `PAY_KEY` ga yoziladi. Ungacha eski tartib ishlaydi: Telegramda yozishib olinadi.

Kod soxtalashtirib bo'lmaydigan qilib imzolanadi, lekin tarif brauzerda tekshiriladi: texnik odam o'z brauzerida tekshiruvni chetlab o'tishi mumkin. Avtomatik to'lov uchun Click yoki Payme shartnomasi kerak.

## Ishga tushirish

O'rnatish shart emas, oddiy veb-server yetadi:

```bash
python -m http.server 8000
```

Keyin brauzerda `http://localhost:8000` ni oching.

## Testlar

```bash
npm test
```

## Tuzilishi

- `js/layout.js`: rejani hisoblaydi: 3 ta asosiy va 8 tagacha qo'shimcha variant, uyning yerdagi o'rni, odam tuzgan rejani tekshirish
- `js/erkin.js`, `js/chizish.js`: bo'sh qog'ozga barmoq bilan chizilgan reja: qolgan joy yo'lak bo'ladi, yetishmagan eshik va romni sayt qo'yadi, xatosini aytadi
- `js/tuzish.js`, `js/own.js`: rejani qo'lda tuzish amallari va oynasi (xona qo'shish, olib tashlash, surish, kengaytirish, rom va eshik o'lchami)
- `js/catalog.js`: buyumlar, ranglar va materiallar ro'yxati
- `js/geometry.js`, `js/furnish.js`, `js/design.js`: joylash qoidalari, avtomatik mebel, saqlash
- `js/models.js`, `js/trend.js`, `js/materials.js`, `js/house3d.js`: 3D shakllar (`trend.js` - urfdagi mebellar)
- `js/bath.js`, `js/guide.js`: santexnika mollari, kafel va santexnika tushuntirishlari
- `js/garden.js`, `js/yard.js`: hovli rejasi va landshaft, garaj, basseyn shakllari
- `js/service.js`: qozonxona, kirxona, bolalar va sport xonasi jihozlari
- `js/ready.js`: "Nima yetishmaydi?" ro'yxati
- `tools/build-tom.py`: profnastil, metallocherepitsa, shifer va bitum tom teksturalarini yasaydi (`ROOF_KINDS`)
- `js/spots.js`: shiftdagi mayda chiroqlar va karnizdagi yashirin LED
- `tools/build-archa.py`: archa parket teksturasini yasaydi
- `js/tone.js`: xona rangiga qarab yorug'lik moslashuvi
- `js/works.js`: ustalar, sim va quvur yo'li
- `js/blocks.js`: devor ashyolari (g'isht, shlakoblok, penoblok, gazoblok...)
- `js/heating.js`: tyopliy pol quvurlarining yo'li, qatori va metri
- `js/cost.js`: material miqdori, narxlar, ish haqi va muddat. Narxlar taxminiy, sanasi `PRICE_DATE` da
- `js/report.js`: hisobot oynasi va chop etish
- `js/config.js`, `js/license.js`, `js/premium.js`: tariflar, premium kod va ularning oynalari
- `js/album.js`: PDF paket
- `js/share.js`: loyihani havolaga joylash
- `tur.html`, `js/tur.js`, `css/tur.css`: namuna uyning 360° sayri. Suratlar oldindan Blender Cycles da chizilgan (`assets/tur/`), mijozning o'z uyini ko'rsatmaydi
- `js/styles.js`: remont turlari, rasmlari `assets/styles/` da
- `js/site3d.js`, `js/tiles.js`: qurilish payti ko'rinishi, kafel naqshlari
- `js/assets.js`: suratlar va skaner qilingan modellarni yuklaydi
- `js/device.js`: telefon belgisi, yengil rejim shunga qaraydi
- `js/olchagich.js`: manzilga `?tezlik` qo'shilsa, tezlik va to'xtashlarni ekranda ko'rsatadi
- `js/post.js`: osmon, burchak soyalari, pol va ko'zgu aksi, to'xtaganda kadrni sayqallash
- `js/gi.js`, `js/gi-worker.js`: xonaga tushadigan nurning haqiqiy yo'li (derazadan kirgan osmon va quyosh nuri, chiroqlar, devordan qaytgan nur). Orqa fonda hisoblanadi
- `js/viewer.js`: kamera, yurish, tanlash va surish
- `js/studio.js`, `js/app.js`, `js/plan-svg.js`: ekran
- `assets/`: materiallar, modellar, osmon va kichik rasmlar
- `tools/`: `assets/` ni tayyorlaydigan skriptlar (saytga kerak emas)
- `vendor/three.js`: Three.js 0.188 dan kerakli qismi (MIT, `vendor/three.LICENSE`)

Shrift: Onest, SIL Open Font License (`fonts/LICENSE`).
