# MR. WEALTH DAILY

A free daily money paper in plain English, covering the whole world. New issue every morning. Nothing in it is investment advice.

(Aşağısı Türkçe kullanım notu.)

## Her sabah ne oluyor? (hepsi otomatik)

| Saat (Türkiye) | Ne olur | Kim yapar |
|---|---|---|
| 07.37 – 12.23 | Kur, altın, kripto, faiz ve dünya haberleri çekilir (birkaç kez denenir, çünkü GitHub gecikebiliyor) | GitHub |
| 13.00 | Claude araştırır, her rakamı iki kaynaktan doğrular, sayıyı yazar. Veri gelmemişse kendisi ister | Claude (bulutta, bilgisayar kapalı olabilir) |
| ~13.15 | Sayı denetimden geçer. Hatalı, tek kaynaklı ya da tavsiye gibi duran bir şey varsa yayınlanmaz | GitHub |
| ~13.20 | Gazete yayında | GitHub Pages |

Saat 13.00, New York'ta sabah 05.00 demek: Amerika uyandığında gazete hazır olur. Aylık maliyet 0.

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `PROMPT.md` | Claude'un sabah talimatı: içerik, üslup, doğruluk kuralları |
| `sema.js`, `scripts/dogrula.mjs` | Denetleyici. Kurala uymayan sayı yayınlanmaz |
| `mufredat.json` | Daily Lesson sırası: 120 ders, kolaydan zora |
| `karikatur/stok.json` | Önceden çizilmiş kara mizah karikatürleri. Her gün biri kullanılır |
| `index.html`, `grafik.js`, `coin*` | Görünüm, grafikler, altın para |
| `sayilar/` | Günlük sayılar |
| `veri/`, `scripts/` | Otomatik çekilen rakamlar, haberler ve bunları çeken programlar |
| `.github/workflows/` | GitHub'ın sabah işleri |

Veri kaynakları ücretsizdir ve anahtar istemez: ABD Hazinesi, New York Fed, ECB, BLS, Frankfurter, CoinGecko, Coinbase, gold-api.com, 36 haber akışı.

Denemek için: bu klasörde `py -m http.server 8770`, sonra http://127.0.0.1:8770/
