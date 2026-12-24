# Uy loyiha

Yer va uy o'lchamini, xonalar sonini kiritasiz. Sayt 2-3 xil uy rejasini chizadi va uyni 3D ko'rsatadi:

- **Tashqaridan:** uy, tom, hovli, daraxtlar, yo'lak va ko'cha.
- **Tepadan:** tomsiz, hamma xonalar mebeli bilan.
- **Ichkaridan:** xonalarda yurib ko'riladi.
- **Chizma:** o'lchamlari bilan oddiy reja.

Mebel, ko'zgu, rom, eshik va hovli jihozlarini qo'shsa, sursa, bursa bo'ladi. Devor, pol, tom, akfa rom va eshik rangi tanlanadi. Hammasi brauzerning o'zida saqlanadi.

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
- `js/models.js`, `js/materials.js`, `js/house3d.js`: 3D shakllar
- `js/viewer.js`: kamera, yurish, tanlash va surish
- `js/studio.js`, `js/app.js`, `js/plan-svg.js`: ekran
- `vendor/three.js`: Three.js 0.188 dan kerakli qismi (MIT, `vendor/three.LICENSE`)

Shrift: Onest, SIL Open Font License (`fonts/LICENSE`).
