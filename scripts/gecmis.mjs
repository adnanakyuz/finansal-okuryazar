// Son 90 günün fiyat geçmişini çeker, veri/gecmis.json'a yazar; Markets bölümündeki grafikler bunu çizer.
// Kaynaklar (anahtarsız, ücretsiz):
//   Altın              CoinGecko'daki PAX Gold (1 token = 1 ons altın); gold-api.com anlık ons fiyatına ölçeklenir.
//   Bitcoin, Ethereum  CoinGecko
//   ABD 10 yıllık      ABD Hazinesi
//   EUR/USD, USD/JPY   ECB referans kurları (Frankfurter, iş günleri)
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { hazineSerisi } from "./hazine.mjs";

const GUN = 90;
const DOSYA = new URL("../veri/gecmis.json", import.meta.url);
const gun = (t) => new Date(t).toISOString().slice(0, 10);
const bas = gun(Date.now() - GUN * 864e5);
const sonuc = { olusturma: new Date().toISOString(), gun: GUN, seriler: {}, hatalar: [] };

async function getir(url) {
  const r = await fetch(url, { headers: { "User-Agent": "mr-wealth-daily/1.0" }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`);
  return r.json();
}
async function dene(ad, is) { try { await is(); } catch (e) { sonuc.hatalar.push(`${ad}: ${e.message}`); } }
const yuvarla = (v, b) => Number(v.toFixed(b));
const ECB = "European Central Bank (via Frankfurter)";
const cg = async (id) => [...new Map((await getir(`https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=usd&days=${GUN}&interval=daily`)).prices.map(([t, v]) => [gun(t), v])).entries()].sort();

await dene("Gold", async () => {
  const n = await cg("pax-gold");
  const spot = (await getir("https://api.gold-api.com/price/XAU")).price, carpan = spot / n.at(-1)[1];
  if (!(Math.abs(carpan - 1) < 0.05)) throw new Error(`PAX Gold ile anlık ons fiyatı uyuşmuyor (oran ${carpan})`);
  sonuc.seriler.gold = { ad: "Gold, per ounce", birim: "$", ondalik: 0, kaynak: "CoinGecko PAX Gold, scaled to gold-api.com spot", noktalar: n.map(([t, v]) => [t, yuvarla(v * carpan, 1)]) };
});
await dene("Bitcoin", async () => { sonuc.seriler.bitcoin = { ad: "Bitcoin", birim: "$", ondalik: 0, kaynak: "CoinGecko", noktalar: (await cg("bitcoin")).map(([t, v]) => [t, yuvarla(v, 0)]) }; });
await dene("Ethereum", async () => { sonuc.seriler.ethereum = { ad: "Ethereum", birim: "$", ondalik: 0, kaynak: "CoinGecko", noktalar: (await cg("ethereum")).map(([t, v]) => [t, yuvarla(v, 0)]) }; });
await dene("US 10-year", async () => { sonuc.seriler.us10y = { ad: "US 10-year yield", birim: "%", ondalik: 2, kaynak: "US Treasury", noktalar: (await hazineSerisi(GUN)).map((x) => [x.gun, x.us10y]) }; });
await dene("Frankfurter", async () => {
  const g = Object.entries((await getir(`https://api.frankfurter.dev/v1/${bas}..?base=USD&symbols=EUR,JPY`)).rates).sort();
  sonuc.seriler.eurusd = { ad: "Euro in dollars", birim: "$", ondalik: 3, kaynak: ECB, noktalar: g.map(([t, r]) => [t, yuvarla(1 / r.EUR, 4)]) };
  sonuc.seriler.usdjpy = { ad: "Dollar in yen", birim: "", ondalik: 1, kaynak: ECB, noktalar: g.map(([t, r]) => [t, yuvarla(r.JPY, 2)]) };
});

// Bugün çekilemeyen seri, son başarılı halinden (en fazla 5 günlük) tamamlanır.
try {
  const eski = JSON.parse((await readFile(DOSYA, "utf8")).replace(/^\uFEFF/, ""));
  for (const [k, v] of Object.entries(eski.seriler)) if (!sonuc.seriler[k] && Date.now() - Date.parse(v.noktalar.at(-1)[0]) < 5 * 864e5) sonuc.seriler[k] = v;
} catch {}
const SIRA = ["gold", "bitcoin", "ethereum", "us10y", "eurusd", "usdjpy"];
sonuc.seriler = Object.fromEntries(SIRA.filter((k) => sonuc.seriler[k]).map((k) => [k, sonuc.seriler[k]]));

for (const h of sonuc.hatalar) console.log("! " + h);
if (!Object.keys(sonuc.seriler).length) process.exit(1);
await mkdir(new URL("../veri/", import.meta.url), { recursive: true });
await writeFile(DOSYA, JSON.stringify(sonuc) + "\n");
console.log(`${Object.keys(sonuc.seriler).length} seri → veri/gecmis.json (${Object.values(sonuc.seriler).map((s) => `${s.ad}: ${s.noktalar.length}, son ${s.noktalar.at(-1)}`).join(" | ")})`);
