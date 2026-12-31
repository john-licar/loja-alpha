import { plusDays, plusMonths, type BICash, type BIData, type BIOrder, type BIProduct, type BIStat } from "./bi";

/**
 * Vendas inventadas para mostrar o painel cheio (/admin?exemplo=1).
 * Nada daqui vai para o banco. A semente é fixa: os números não mudam a cada visita.
 */
export function demoData(today: string, products: (BIProduct & { price: number })[]): BIData {
  let s = 20261228;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(list: [T, number][]): T => {
    let r = rnd() * list.reduce((a, [, w]) => a + w, 0);
    for (const [v, w] of list) if ((r -= w) <= 0) return v;
    return list[list.length - 1][0];
  };

  // Produto mais caro vende menos; o resto varia por produto.
  const weights = products.map((p): [BIProduct & { price: number }, number] => [p, (0.5 + rnd()) * (p.price > 30000 ? 0.18 : p.price > 7500 ? 0.6 : 1)]);
  const cities: [string, number][] = [["Santa Inês", 58], ["Pindaré-Mirim", 14], ["Bom Jardim", 8], ["Igarapé do Meio", 7], ["Monção", 6], ["Santa Luzia", 4], ["Bela Vista do Maranhão", 3]];
  const hours: [number, number][] = [[7, 2], [8, 5], [9, 9], [10, 12], [11, 11], [12, 7], [13, 6], [14, 9], [15, 11], [16, 12], [17, 10], [18, 13], [19, 17], [20, 16], [21, 9], [22, 4], [23, 1]];
  const week = [0.55, 0.95, 0.9, 1, 1.15, 1.5, 1.2];
  const season = [0.8, 0.85, 0.95, 0.95, 1.25, 1.15, 0.95, 1.05, 0.95, 1.1, 1.2, 1.45];

  const DAYS = 760;
  const orders: BIOrder[] = [];
  const stats: BIStat[] = [];
  let people = 0;
  for (let n = DAYS; n >= 0; n--) {
    const day = plusDays(today, -n);
    const date = new Date(`${day}T00:00:00Z`);
    const mood = week[date.getUTCDay()] * season[date.getUTCMonth()] * (0.55 + (1 - n / DAYS) * 1.15);
    const count = Math.floor(mood * 2.6 * (0.55 + rnd() * 0.9) + rnd() * 0.6);
    const seen = new Map<number, BIStat>();
    for (const [p, w] of weights) seen.set(p.id, { p: p.id, day, views: Math.round(w * mood * (4 + rnd() * 7)), carts: 0 });
    for (let i = 0; i < count; i++) {
      const c = people > 20 && rnd() < 0.28 ? Math.floor(rnd() * people) : people++;
      const items = Array.from({ length: rnd() < 0.24 ? 2 : 1 }, () => {
        const p = pick(weights);
        const qty = p.price < 2000 ? 5 + Math.floor(rnd() * 20) : p.price < 6000 && rnd() < 0.3 ? 2 + Math.floor(rnd() * 3) : 1;
        seen.get(p.id)!.views += 2;
        seen.get(p.id)!.carts += 1 + (rnd() < 0.7 ? 1 : 0);
        return { p: p.id, name: p.name, cat: p.cat, qty, v: p.price * qty };
      });
      const state = rnd();
      const cancelled = state < 0.05;
      orders.push({ day, hour: pick(hours), city: pick(cities), total: items.reduce((a, x) => a + x.v, 0), cancelled, sold: !cancelled && (n > 1 || state < 0.7) && state < 0.95, c, items });
    }
    stats.push(...seen.values());
  }

  const cash: BICash[] = Array.from({ length: 6 }, (_, i) => {
    const month = plusMonths(today.slice(0, 7), i - 5);
    const entrou = orders.filter((o) => o.sold && o.day.startsWith(month)).reduce((a, o) => a + o.total, 0);
    return { month, in: entrou, out: Math.round((entrou * (0.42 + rnd() * 0.2)) / 100) * 100 };
  });
  return { today, orders, stats, products: products.map(({ id, name, cat, image }) => ({ id, name, cat, image })), cash, demo: true };
}
