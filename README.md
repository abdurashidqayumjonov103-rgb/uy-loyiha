# Uy loyiha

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

- `js/layout.js`: rejani hisoblaydi
- `js/catalog.js`: buyumlar, ranglar va materiallar ro'yxati
- `js/geometry.js`, `js/furnish.js`, `js/design.js`: joylash qoidalari, avtomatik mebel, saqlash
- `js/models.js`, `js/trend.js`, `js/materials.js`, `js/house3d.js`: 3D shakllar (`trend.js` - urfdagi mebellar)
- `js/bath.js`, `js/guide.js`: santexnika mollari, kafel va santexnika tushuntirishlari
- `js/garden.js`, `js/yard.js`: hovli rejasi va landshaft, garaj, basseyn shakllari
- `js/service.js`: qozonxona, kirxona, bolalar va sport xonasi jihozlari
- `js/ready.js`: "Nima yetishmaydi?" ro'yxati
- `js/tone.js`: xona rangiga qarab yorug'lik moslashuvi
- `js/works.js`: ustalar, sim va quvur yo'li
- `js/blocks.js`: devor ashyolari (g'isht, shlakoblok, penoblok, gazoblok...)
- `js/heating.js`: tyopliy pol quvurlarining yo'li, qatori va metri
- `js/cost.js`: material miqdori, narxlar, ish haqi va muddat. Narxlar taxminiy, sanasi `PRICE_DATE` da
- `js/report.js`: hisobot oynasi va chop etish
- `js/styles.js`: remont turlari, rasmlari `assets/styles/` da
- `js/site3d.js`, `js/tiles.js`: qurilish payti ko'rinishi, kafel naqshlari
- `js/assets.js`: suratlar va skaner qilingan modellarni yuklaydi
- `js/post.js`: osmon, burchak soyalari, xona nuri
- `js/gi.js`, `js/gi-worker.js`: xonaga tushadigan nurning haqiqiy yo'li (derazadan kirgan osmon va quyosh nuri, chiroqlar, devordan qaytgan nur). Orqa fonda hisoblanadi
- `js/viewer.js`: kamera, yurish, tanlash va surish
- `js/studio.js`, `js/app.js`, `js/plan-svg.js`: ekran
- `assets/`: materiallar, modellar, osmon va kichik rasmlar
- `tools/`: `assets/` ni tayyorlaydigan skriptlar (saytga kerak emas)
- `vendor/three.js`: Three.js 0.188 dan kerakli qismi (MIT, `vendor/three.LICENSE`)

Shrift: Onest, SIL Open Font License (`fonts/LICENSE`).
