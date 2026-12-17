// MR. WEALTH DAILY · The World bölümünün haritası.
// Her haberin numarası haritadaki yerinde durur; dokununca o habere gider. Hareket tek seferliktir.
import { ARA, KUZEY, KARA, YERLER } from "./harita-veri.js";
import { gorunce } from "./grafik.js";

const NS = "http://www.w3.org/2000/svg", EN = 360, BOY = KARA.length * ARA;
const svgEl = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };

// noktalar: [{ no, kod, baslik, git() }]
export function haritaCiz(noktalar) {
  const N = noktalar.filter((n) => YERLER[n.kod]).map((n) => ({ ...n, x: YERLER[n.kod][0] + 180, y: KUZEY - YERLER[n.kod][1] }));
  if (N.length < 3) return null;
  const kap = document.createElement("div"); kap.className = "harita";
  const svg = svgEl("svg", { viewBox: `0 0 ${EN} ${BOY}`, "aria-hidden": "true" });
  let yol = "";
  KARA.forEach((s, r) => { for (let i = 0; i < s.length; i += 2) for (let k = 0; k < s[i + 1]; k++) yol += `M${((s[i] + k + 0.5) * ARA).toFixed(1)} ${((r + 0.5) * ARA).toFixed(1)}h0`; });
  svg.append(svgEl("path", { d: yol, class: "h-kara" }));
  const cizgiler = N.map((n) => { const l = svgEl("line", { x1: n.x, y1: n.y, class: "h-cizgi" }); svg.append(l, svgEl("circle", { cx: n.x, cy: n.y, r: 1.1, class: "h-yer" })); return l; });
  const dugmeler = N.map((n, i) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = n.no; b.title = n.baslik; b.setAttribute("aria-label", `Story ${n.no}: ${n.baslik}`);
    b.style.setProperty("--sira", i); b.onclick = n.git; return b;
  });
  kap.append(svg, ...dugmeler);

  // Numaralar yerin biraz üstünde durur; birbirine yakın olanlar ayrılana kadar itilir.
  const yerlestir = () => {
    const w = kap.clientWidth; if (!w) return;
    const o = w / EN, h = BOY * o, R = 15, ARALIK = 35;
    const p = N.map((n) => ({ x: n.x * o, y: n.y * o - 26 }));
    for (let t = 0; t < 200; t++) {
      let oynadi = false;
      for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
        let dx = p[j].x - p[i].x, dy = p[j].y - p[i].y, m = Math.hypot(dx, dy);
        if (m >= ARALIK) continue;
        if (m < 0.01) { dx = 1; dy = 0.2; m = 1; }
        const it = (ARALIK - m) / 2 + 0.1; p[i].x -= (dx / m) * it; p[i].y -= (dy / m) * it; p[j].x += (dx / m) * it; p[j].y += (dy / m) * it; oynadi = true;
      }
      for (const q of p) { q.x = Math.max(R, Math.min(w - R, q.x)); q.y = Math.max(R, Math.min(h - R, q.y)); }
      if (!oynadi) break;
    }
    p.forEach((q, i) => { dugmeler[i].style.left = q.x + "px"; dugmeler[i].style.top = q.y + "px"; cizgiler[i].setAttribute("x2", q.x / o); cizgiler[i].setAttribute("y2", q.y / o); });
  };
  new ResizeObserver(yerlestir).observe(kap);
  gorunce(kap);
  return kap;
}
