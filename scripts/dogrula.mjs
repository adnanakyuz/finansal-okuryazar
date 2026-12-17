// Bütün sayıları ve arşiv listesini denetler. Bir hata bile varsa çıkış kodu 1 olur
// ve GitHub Actions yayını durdurur; okur hatalı sayıyı hiç görmez.
// Kullanım: node scripts/dogrula.mjs            → hepsini denetle
//           node scripts/dogrula.mjs 2026-10-18 → yalnızca o günü denetle (arşiv yine kontrol edilir)
import { access, readdir, readFile } from "node:fs/promises";
import { dogrula, reklamGecerli } from "../sema.js";
import { YERLER } from "../harita-veri.js";

const KLASOR = new URL("../sayilar/", import.meta.url);
const hedef = process.argv[2];
let dosyalar = (await readdir(KLASOR)).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
let hataVar = false;
const yaz = (isaret, m) => console.log(`${isaret} ${m}`);

const sayiNo = new Map();
const sozlukGecmisi = []; // [tarih, terim] — son 30 günde aynı terim tekrar etmesin diye
const kucuk = (s) => String(s || "").toLowerCase().trim();
const M = JSON.parse(await readFile(new URL("../mufredat.json", import.meta.url), "utf8")).dersler;
const R = await readFile(new URL("../veri/rakamlar.json", import.meta.url), "utf8").then(JSON.parse).catch(() => null);
const dersGecmisi = new Map(); // ders.id → ilk çıktığı tarih (dersler hiçbir zaman tekrar etmez)
let sonDers = 0;
const cizimGecmisi = new Map(); // karikatür dosyası → kullanıldığı tarih (aynı çizim iki kez basılmaz)
for (const f of dosyalar) {
  const tarih = f.slice(0, 10);
  let d;
  try { d = JSON.parse(await readFile(new URL(f, KLASOR), "utf8")); }
  catch (e) { yaz("✗", `${f}: JSON okunamadı (${e.message})`); hataVar = true; continue; }
  sayiNo.set(tarih, d.sayi);
  const oncekiTerimler = sozlukGecmisi.filter(([t]) => (Date.parse(tarih) - Date.parse(t)) / 864e5 <= 30).map(([, x]) => x);
  for (const s of Array.isArray(d.sozluk) ? d.sozluk : []) sozlukGecmisi.push([tarih, kucuk(s?.terim)]);
  const oncekiDers = sonDers, dersTekrar = dersGecmisi.get(d.ders?.id);
  if (d.ders?.id && !dersTekrar) dersGecmisi.set(d.ders.id, tarih);
  if (Number.isInteger(d.ders?.no)) sonDers = d.ders.no;
  const cizimTekrar = cizimGecmisi.get(d.karikatur?.gorsel);
  if (d.karikatur?.gorsel && !cizimTekrar) cizimGecmisi.set(d.karikatur.gorsel, tarih);
  if (hedef && tarih !== hedef) continue;
  const { hatalar, uyarilar } = dogrula(d);
  for (const s of Array.isArray(d.sozluk) ? d.sozluk : []) if (oncekiTerimler.includes(kucuk(s?.terim))) uyarilar.push(`sozluk: "${s.terim}" son 30 gün içinde zaten açıklandı, başka bir terim seçin`);
  // Doğruluk: "anahtar" taşıyan piyasa kalemleri, o sabah makineyle çekilen rakamla karşılaştırılır.
  // Ertesi sabah rakamlar.json yenilendiğinde eski sayı yeni rakamlarla karşılaştırılmasın diye
  // dosya, sayının gününden en çok 6 saat önce ve ertesi günün ilk çekiminden (04.37 UTC) önce alınmış olmalı.
  const yas = R ? (Date.parse(R.olusturma) - Date.parse(tarih + "T00:00:00Z")) / 36e5 : NaN;
  if (R && tarih === dosyalar.at(-1).slice(0, 10) && yas >= -6 && yas < 28.5) {
    let bakilan = 0;
    for (const m of Array.isArray(d.piyasalar) ? d.piyasalar : []) {
      if (!m?.anahtar) continue;
      const k = R.kalemler?.[m.anahtar];
      if (!k) { hatalar.push(`piyasalar "${m.ad}": veri/rakamlar.json içinde "${m.anahtar}" yok`); continue; }
      const v = Number(String(m.deger).replace(/[^\d.-]/g, ""));
      const sinir = k.birim === "%" ? 0.15 : Math.abs(k.deger) * (/^(btc|eth)/.test(m.anahtar) ? 0.06 : 0.025);
      if (!(Math.abs(v - k.deger) <= sinir)) hatalar.push(`piyasalar "${m.ad}": yazılan ${m.deger}, otomatik çekilen ${k.deger}; fark çok büyük`);
      bakilan++;
    }
    if (bakilan < 5) hatalar.push(`piyasalar: en az 5 kalem "anahtar" ile otomatik rakamlara bağlanmalı (şu an ${bakilan})`);
  } else if (!hedef || tarih === hedef) uyarilar.push("rakamlar veri/rakamlar.json ile karşılaştırılmadı (dosya bu sayının gününe ait değil)");
  if (d.ders) {
    const beklenen = M[oncekiDers];
    if (d.ders.no !== oncekiDers + 1) hatalar.push(`ders.no: sıradaki ders ${oncekiDers + 1} olmalı (şu an ${d.ders.no})`);
    if (beklenen && (d.ders.id !== beklenen.id || d.ders.seviye !== beklenen.seviye)) hatalar.push(`ders: müfredatta sıradaki ders "${beklenen.id}" (seviye ${beklenen.seviye}), bu sayıda "${d.ders.id}" var`);
    if (dersTekrar) hatalar.push(`ders: "${d.ders.id}" ${dersTekrar} sayısında zaten işlendi`);
  }
  (d.gundem || []).forEach((g, i) => { if (g?.harita && !YERLER[g.harita]) hatalar.push(`gundem[${i}].harita: "${g.harita}" haritada yok`); });
  if (cizimTekrar) hatalar.push(`karikatur.gorsel: ${d.karikatur.gorsel} ${cizimTekrar} sayısında zaten kullanıldı`);
  if (d.karikatur?.gorsel && !/^https:/.test(d.karikatur.gorsel)) {
    try { await access(new URL("../" + d.karikatur.gorsel, import.meta.url)); } catch { hatalar.push(`karikatur.gorsel: ${d.karikatur.gorsel} dosyası yok`); }
  }
  if (d.tarih !== tarih) hatalar.push(`tarih alanı (${d.tarih}) dosya adıyla (${tarih}) aynı değil`);
  for (const h of hatalar) yaz("✗", `${f}: ${h}`);
  for (const u of uyarilar) yaz("!", `${f}: ${u}`);
  if (hatalar.length) hataVar = true;
  else yaz("✓", `${f}: denetimden geçti${uyarilar.length ? ` (${uyarilar.length} uyarı)` : ""}`);
}

// Sayı numaraları her gün bir artmalı ve tekrar etmemeli.
const sirali = [...sayiNo.entries()].sort();
for (let i = 1; i < sirali.length; i++) {
  const [t0, n0] = sirali[i - 1], [t1, n1] = sirali[i];
  if (n1 <= n0) { yaz("✗", `${t1}: sayı numarası (${n1}) bir önceki sayıdan (${t0}: ${n0}) büyük olmalı`); hataVar = true; }
}

// Reklamlar (reklam.json): her biri kurallara uymalı, aynı yer ve tarihte iki reklam olmamalı.
try {
  const rk = JSON.parse(await readFile(new URL("../reklam.json", import.meta.url), "utf8")), l = Array.isArray(rk.reklamlar) ? rk.reklamlar : [];
  for (const [i, r] of l.entries()) {
    const h = reklamGecerli(r);
    if (l.some((x, j) => j < i && x.yer === r.yer && x.baslangic <= r.bitis && r.baslangic <= x.bitis)) h.push(`${r.yer} yerinde aynı tarihte başka reklam var`);
    if (r.gorsel) try { await access(new URL("../" + r.gorsel, import.meta.url)); } catch { h.push(`${r.gorsel} dosyası yok`); }
    for (const x of h) { yaz("✗", `reklam.json [${i}]: ${x}`); hataVar = true; }
  }
} catch (e) { yaz("✗", `reklam.json okunamadı (${e.message})`); hataVar = true; }

// Arşiv listesi dosyalarla birebir aynı olmalı.
try {
  const idx = JSON.parse(await readFile(new URL("index.json", KLASOR), "utf8"));
  const listede = new Set((idx.sayilar || []).map((x) => x.tarih));
  const eksik = [...sayiNo.keys()].filter((t) => !listede.has(t));
  const fazla = [...listede].filter((t) => !sayiNo.has(t));
  if (eksik.length || fazla.length) { yaz("✗", `index.json güncel değil (eksik: ${eksik.join(", ") || "-"}, fazla: ${fazla.join(", ") || "-"}). Çözüm: node scripts/arsiv.mjs`); hataVar = true; }
} catch { yaz("✗", "sayilar/index.json okunamadı. Çözüm: node scripts/arsiv.mjs"); hataVar = true; }

if (hataVar) { console.log("\nYAYIN DURDURULDU: yukarıdaki ✗ satırlarını düzeltin."); process.exit(1); }
console.log("\nHer şey yolunda: yayına hazır.");
