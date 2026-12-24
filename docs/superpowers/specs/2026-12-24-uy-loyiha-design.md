# Uy loyiha: 1-versiya dizayni

Holati: **tasdiqlangan** (A yo'l, 2026-12-24)

## Maqsad

Uy qurmoqchi bo'lgan odam yer va uy o'lchamini, xonalar sonini kiritadi.
Ilova unga uy rejasini chizib beradi va ichini ko'rsatadi. Odam rang va
materiallarni o'zi tanlaydi.

Misol: 4 sotix (400 m²) yerga 2 sotix (200 m²) joy egallaydigan uy.

## Bosqichlar

1. **Uy rejasi**: o'lchamlar kiritiladi, tayyor rejalar chiqadi.
2. **Ichki ko'rinish**: xona 3D ko'rinadi, rang va materiallar almashadi.
3. **Ustalar**: quruvchi, malyar, santexnik va boshqalar ro'yxati.

1-versiyaga 1 va 2-bosqich kiradi. 3-bosqich alohida loyihalanadi, chunki
unga haqiqiy ustalar, ro'yxatdan o'tish va ma'lumotlar bazasi kerak.

## Ekranlar

### 1. Kiritish

- Yerning eni va bo'yi, metrda. Sotix avtomatik hisoblanadi.
- Uy yerda egallaydigan maydon, sotixda.
- Qavatlar: 1 yoki 2.
- Yotoqxonalar va hammomlar soni.
- Mehmonxona, oshxona va koridor har doim bor.

Uy yerga sig'masa yoki xonalar juda kichik chiqsa, ilova sababini va nimani
o'zgartirish kerakligini aytadi.

### 2. Rejalar

```
+-----------+--------+-----------+
| Mehmonxona| Oshxona| Yotoqxona |
|   30 m²   | 18 m²  |   20 m²   |
+-----------+--------+-----------+
|            Koridor             |
+-----------+--------+-----------+
| Yotoqxona | Hammom | Yotoqxona |
+-----------+--------+-----------+
```

- 2-3 xil reja, tepadan ko'rinishda. Uyning yerdagi o'rni ham chiziladi.
- Har bir xonaning nomi, eni, bo'yi va maydoni yoziladi.
- Eshik va derazalar belgilanadi. 2 qavatli uyda zina bo'ladi.

### 3. Ichki ko'rinish

- Rejadagi xona bosiladi va 3D ochiladi, barmoq bilan aylantiriladi.
- Devor rangi, pol, eshik va akfa rom rangi almashtiriladi.
- Xona turiga mos oddiy mebel turadi.
- Tanlov telefonda saqlanadi.

## Yondashuvlar

| Yo'l | Yaxshi tomoni | Kamchiligi |
|---|---|---|
| **A. Sayt, rejani qoidalar chizadi (tanlandi)** | Bepul ishlaydi, o'lchamlar bir-biriga mos, telefonda ochiladi | Rejalar shakli oddiyroq |
| B. Rejani AI rasm qilib chizadi | Rasmlar chiroyli | O'lchamlar noto'g'ri chiqishi mumkin, har rasm pul turadi |
| C. Android ilova | Play Market'da turadi | Qurish va yangilash qiyinroq, iPhone'da ishlamaydi |

## Texnik qarorlar

- HTML, CSS va JavaScript. Yig'ish (build) bosqichi yo'q.
- Reja SVG'da, 3D ko'rinish Three.js'da chiziladi.
- 1-versiyada server va ro'yxatdan o'tish yo'q.
- Reja hisoblash kodi ekrandan alohida turadi va testlar bilan tekshiriladi:
  xonalar ustma-ust tushmaydi, uydan chiqmaydi, har biriga kirish bor.

## Keyingi maqsad: ilova

Sayt keyin telefon ilovasiga aylantiriladi. Shuning uchun hamma fayllar
loyihaning o'zida turadi va sayt internetsiz ham ishlay oladigan qilib yoziladi.

## 1-versiyaga kirmaydi

- Poydevor, devor mustahkamligi, elektr va suv chizmalari.
- Narx hisobi va to'lov.
- Ustalar bo'limi.

Reja tanlov uchun g'oya beradi, qurilish hujjati emas. Bu ilovada ham
yoziladi: qurishdan oldin muhandis tekshirishi kerak.
