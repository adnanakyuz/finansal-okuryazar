// Çevrimdışı okuma: her dosya önce internetten istenir, gelen kopya cihaza kaydedilir;
// internet yoksa cihazdaki son kopya okunur. Sürüm değişince eski önbellek silinir
// (Türkçe gazeteden kalan "fo-v9" dahil).
const SURUM = "mwd-v1";
const ISKELET = ["./", "index.html", "sema.js", "grafik.js", "manifest.webmanifest", "coin.webp", "ikonlar/ikon-64.png", "ikonlar/ikon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(ISKELET)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SURUM).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function onceAg(req) {
  const c = await caches.open(SURUM);
  try {
    // no-cache: tarayıcının 10 dakikalık kopyasına güvenme, sunucuya "yeni sürüm var mı?" diye sor.
    const r = await fetch(req.mode === "navigate" ? req.url : req, { cache: "no-cache" });
    if (r.status === 200) c.put(req, r.clone()).catch(() => {});
    return r;
  } catch {
    return (await c.match(req, { ignoreSearch: true })) || Response.error();
  }
}

async function onceOnbellek(req) {
  const c = await caches.open(SURUM);
  const eski = await c.match(req);
  const yeni = fetch(req).then((r) => { if (r.status === 200 || r.type === "opaque") c.put(req, r.clone()).catch(() => {}); return r; }).catch(() => eski);
  return eski || yeni;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  // Para videosu parça parça istenir (Range); ona dokunma, tarayıcı kendi halletsin.
  if (req.method !== "GET" || req.headers.has("range")) return;
  const u = new URL(req.url);
  if (u.origin === location.origin) { e.respondWith(onceAg(req)); return; }
  if (u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") e.respondWith(onceOnbellek(req));
});
