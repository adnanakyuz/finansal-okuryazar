// ABD Hazinesi'nin resmî günlük getiri eğrisi (kamu malı). [{gun, us2y, us10y, us30y}, ...] eskiden yeniye.
export async function hazineSerisi(gun) {
  const bugun = new Date(), bas = new Date(Date.now() - gun * 864e5);
  const yillar = [...new Set([bas.getUTCFullYear(), bugun.getUTCFullYear()])];
  const hepsi = [];
  for (const y of yillar) {
    const u = `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value=${y}`;
    const r = await fetch(u, { headers: { "User-Agent": "mr-wealth-daily/1.0" }, signal: AbortSignal.timeout(40000) });
    if (!r.ok) throw new Error(`Treasury ${y} → HTTP ${r.status}`);
    for (const [b] of (await r.text()).matchAll(/<entry>[\s\S]*?<\/entry>/g)) {
      const al = (ad) => b.match(new RegExp(`<d:${ad}[^>]*>([^<]+)<`))?.[1];
      const s = { gun: al("NEW_DATE")?.slice(0, 10), us2y: Number(al("BC_2YEAR")), us10y: Number(al("BC_10YEAR")), us30y: Number(al("BC_30YEAR")) };
      if (s.gun && isFinite(s.us10y) && isFinite(s.us2y) && isFinite(s.us30y)) hepsi.push(s);
    }
  }
  const sinir = bas.toISOString().slice(0, 10);
  const liste = hepsi.filter((x) => x.gun >= sinir).sort((a, b) => a.gun.localeCompare(b.gun));
  if (liste.length < 2) throw new Error("Treasury: yeterli gün yok");
  return liste;
}
