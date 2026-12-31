/* Contas do painel (sem banco e sem tela): recebe linhas simples e devolve o que cada quadro mostra. */

export type BIItem = { p: number; name: string; cat: string; qty: number; v: number };
export type BIOrder = {
  day: string; // 2026-12-28, no horário da loja
  hour: number;
  city: string;
  total: number; // centavos
  sold: boolean; // confirmado, enviado ou entregue
  cancelled: boolean;
  c: number; // número do cliente, sem dado pessoal
  items: BIItem[];
};
export type BIStat = { p: number; day: string; views: number; carts: number };
export type BIProduct = { id: number; name: string; cat: string; image: string | null };
export type BICash = { month: string; in: number; out: number };
export type BIData = { today: string; orders: BIOrder[]; stats: BIStat[]; products: BIProduct[]; cash: BICash[]; demo: boolean };

export type Period = "7" | "30" | "90" | "365";
export const PERIODS: { id: Period; label: string; name: string }[] = [
  { id: "7", label: "7 dias", name: "últimos 7 dias" },
  { id: "30", label: "30 dias", name: "últimos 30 dias" },
  { id: "90", label: "90 dias", name: "últimos 90 dias" },
  { id: "365", label: "12 meses", name: "últimos 12 meses" },
];
export type Filters = { period: Period; cat: string; city: string };

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const WEEKDAY_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const HOURS = ["0–6h", "6–9h", "9–12h", "12–15h", "15–18h", "18–21h", "21–24h"];
const slot = (h: number) => (h < 6 ? 0 : Math.floor(h / 3) - 1);

const utc = (day: string) => new Date(`${day}T00:00:00Z`);
export const plusDays = (day: string, n: number) => new Date(utc(day).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const weekday = (day: string) => utc(day).getUTCDay();
export const plusMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
export const shortDay = (day: string) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
export const shortMonth = (month: string) => `${MONTHS[Number(month.slice(5, 7)) - 1]}/${month.slice(2, 4)}`;

type Bucket = { from: string; to: string; label: string };

/** Fatias do período: dias, semanas ou meses. O período anterior tem o mesmo tamanho. */
function buckets(today: string, period: Period): { now: Bucket[]; before: Bucket[] } {
  if (period === "365") {
    const month = today.slice(0, 7);
    const one = (m: string, end?: string): Bucket => ({ from: `${m}-01`, to: end ?? plusDays(`${plusMonths(m, 1)}-01`, -1), label: shortMonth(m) });
    const list = Array.from({ length: 12 }, (_, i) => plusMonths(month, i - 11));
    const lastYear = plusMonths(month, -12);
    const monthEnd = plusDays(`${plusMonths(lastYear, 1)}-01`, -1);
    const same = `${lastYear}-${today.slice(8)}`;
    return {
      now: list.map((m) => one(m, m === month ? today : undefined)),
      before: list.map((m) => plusMonths(m, -12)).map((m) => one(m, m === lastYear ? (same < monthEnd ? same : monthEnd) : undefined)),
    };
  }
  const size = period === "90" ? 7 : 1;
  const count = period === "90" ? 13 : Number(period);
  const make = (end: string) =>
    Array.from({ length: count }, (_, i): Bucket => {
      const to = plusDays(end, -(count - 1 - i) * size);
      const from = plusDays(to, 1 - size);
      return { from, to, label: size === 1 ? shortDay(to) : `${shortDay(from)} a ${shortDay(to)}` };
    });
  return { now: make(today), before: make(plusDays(today, -count * size)) };
}

const sum = (l: number[]) => l.reduce((a, n) => a + n, 0);

export type Point = { label: string; before: string; now: number; prev: number };
export type Bar = { name: string; value: number; orders: number };
export type ProductRow = { id: number; name: string; cat: string; image: string | null; value: number; qty: number; views: number; rate: number | null };

export function compute(d: BIData, f: Filters) {
  const b = buckets(d.today, f.period);
  const range = { from: b.now[0].from, to: b.now[b.now.length - 1].to };
  const prevRange = { from: b.before[0].from, to: b.before[b.before.length - 1].to };
  const within = (day: string, r: { from: string; to: string }) => day >= r.from && day <= r.to;

  // Com categoria escolhida, vale só o valor dos itens dela (sem entrega nem desconto).
  const value = (o: BIOrder, cat = f.cat) => (cat ? sum(o.items.filter((i) => i.cat === cat).map((i) => i.v)) : o.total);
  const match = (o: BIOrder, cat: string, city: string) => (!cat || o.items.some((i) => i.cat === cat)) && (!city || o.city === city);

  const scoped = d.orders.filter((o) => match(o, f.cat, f.city));
  const all = scoped.filter((o) => within(o.day, range));
  const sold = all.filter((o) => o.sold);
  const allBefore = scoped.filter((o) => within(o.day, prevRange));
  const soldBefore = allBefore.filter((o) => o.sold);

  const cats = new Map(d.products.map((p) => [p.id, p.cat]));
  const statsIn = (r: { from: string; to: string }) => d.stats.filter((s) => within(s.day, r) && cats.has(s.p) && (!f.cat || cats.get(s.p) === f.cat));
  const stats = statsIn(range);
  const statsBefore = statsIn(prevRange);

  const series: Point[] = b.now.map((n, i) => ({
    label: n.label,
    before: b.before[i].label,
    now: sum(sold.filter((o) => within(o.day, n)).map((o) => value(o))),
    prev: sum(soldBefore.filter((o) => within(o.day, b.before[i])).map((o) => value(o))),
  }));
  const spark = (fn: (list: BIOrder[], r: Bucket) => number) => {
    // no máximo 12 pontos, juntando fatias vizinhas
    const step = Math.ceil(b.now.length / 12);
    const out: number[] = [];
    for (let i = 0; i < b.now.length; i += step) {
      const r: Bucket = { from: b.now[i].from, to: b.now[Math.min(i + step, b.now.length) - 1].to, label: "" };
      out.push(fn(sold.filter((o) => within(o.day, r)), r));
    }
    return out;
  };

  const revenue = sum(sold.map((o) => value(o)));
  const revenueBefore = sum(soldBefore.map((o) => value(o)));
  const ticket = (l: BIOrder[]) => (l.length ? Math.round(sum(l.map((o) => value(o))) / l.length) : 0);
  const views = sum(stats.map((s) => s.views));
  const viewsBefore = sum(statsBefore.map((s) => s.views));
  // Visita não tem cidade: com cidade escolhida, a conversão não existe.
  const rate = (orders: number, v: number) => (f.city || !v || orders > v ? null : orders / v);

  // Cliente que voltou: já tinha comprado antes desta compra.
  const firstDay = new Map<number, string>();
  for (const o of d.orders) if (o.sold && (!firstDay.has(o.c) || o.day < firstDay.get(o.c)!)) firstDay.set(o.c, o.day);
  const back = (l: BIOrder[]) => {
    const people = new Set(l.map((o) => o.c));
    return people.size ? new Set(l.filter((o) => firstDay.get(o.c)! < o.day).map((o) => o.c)).size / people.size : null;
  };

  // Barras: cada uma ignora o próprio filtro, para as outras opções continuarem visíveis.
  const byCat = new Map<string, Bar>();
  for (const o of d.orders) {
    if (!o.sold || !within(o.day, range) || !match(o, "", f.city)) continue;
    const seen = new Set<string>();
    for (const i of o.items) {
      const x = byCat.get(i.cat) ?? { name: i.cat, value: 0, orders: 0 };
      x.value += i.v;
      if (!seen.has(i.cat)) x.orders++;
      seen.add(i.cat);
      byCat.set(i.cat, x);
    }
  }
  const byCity = new Map<string, Bar>();
  for (const o of d.orders) {
    if (!o.sold || !within(o.day, range) || !match(o, f.cat, "")) continue;
    const x = byCity.get(o.city) ?? { name: o.city, value: 0, orders: 0 };
    x.value += value(o);
    x.orders++;
    byCity.set(o.city, x);
  }
  const rank = (m: Map<string, Bar>) => [...m.values()].sort((a, z) => z.value - a.value);

  const heat = WEEKDAYS.map(() => HOURS.map(() => 0));
  for (const o of all) if (!o.cancelled) heat[weekday(o.day)][slot(o.hour)]++;

  const rows = new Map<number, ProductRow>();
  const row = (id: number, name: string, cat: string) => {
    const p = d.products.find((x) => x.id === id);
    const r = rows.get(id) ?? { id, name: p?.name ?? name, cat: p?.cat ?? cat, image: p?.image ?? null, value: 0, qty: 0, views: 0, rate: null };
    rows.set(id, r);
    return r;
  };
  const buyers = new Map<number, number>();
  for (const o of sold)
    for (const i of o.items) {
      if (f.cat && i.cat !== f.cat) continue;
      const r = row(i.p, i.name, i.cat);
      r.value += i.v;
      r.qty += i.qty;
      buyers.set(i.p, (buyers.get(i.p) ?? 0) + 1);
    }
  for (const s of stats) row(s.p, "", "").views += s.views;
  for (const r of rows.values()) r.rate = rate(buyers.get(r.id) ?? 0, r.views);
  const products = [...rows.values()].sort((a, z) => z.value - a.value || z.views - a.views);

  const placed = all.length;
  const funnel = [
    ...(f.city ? [] : [{ label: "Abriram um produto", value: views }, { label: "Colocaram no carrinho", value: sum(stats.map((s) => s.carts)) }]),
    { label: "Fizeram o pedido", value: placed },
    { label: "Pedido confirmado", value: sold.length },
  ];

  return {
    series, revenue, revenueBefore, sold: sold.length, soldBefore: soldBefore.length,
    kpis: {
      orders: { now: sold.length, before: soldBefore.length, spark: spark((l) => l.length) },
      ticket: { now: ticket(sold), before: ticket(soldBefore), spark: spark(ticket) },
      rate: { now: rate(sold.length, views), before: rate(soldBefore.length, viewsBefore), spark: spark((l, r) => rate(l.length, sum(stats.filter((s) => within(s.day, r)).map((s) => s.views))) ?? 0) },
      back: { now: back(sold), before: back(soldBefore), spark: spark((l) => back(l) ?? 0) },
    },
    cats: rank(byCat), cities: rank(byCity), heat, products, funnel,
    insights: insights({ sold, heat, products, revenue, cities: rank(byCity), f }),
  };
}

export type Result = ReturnType<typeof compute>;

/** Frases curtas com o que os números dizem. Só com vendas suficientes para significar algo. */
function insights({ sold, heat, products, revenue, cities, f }: { sold: BIOrder[]; heat: number[][]; products: ProductRow[]; revenue: number; cities: Bar[]; f: Filters }): { title: string; text: string }[] {
  if (sold.length < 8 || !revenue) return [];
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const out: { title: string; text: string }[] = [];

  const days = heat.map(sum);
  const best = days.indexOf(Math.max(...days));
  const slots = HOURS.map((_, h) => sum(heat.map((r) => r[h])));
  const hour = slots.indexOf(Math.max(...slots));
  const artigo = best === 0 || best === 6 ? "O" : "A";
  out.push({ title: `${artigo} ${WEEKDAY_LONG[best]} é o seu dia mais forte`, text: `${pct(days[best] / sum(days))} dos pedidos chegam nesse dia. O horário que mais vende é ${HOURS[hour]}: bom momento para postar e responder rápido.` });

  const top = products[0];
  if (top?.value) out.push({ title: `${top.name} puxa as vendas`, text: `Sozinho, responde por ${pct(top.value / sum(products.map((p) => p.value)))} do valor vendido em produtos.` });

  const rated = products.filter((p) => p.rate !== null && p.views >= 30);
  if (rated.length >= 3) {
    const avg = sum(rated.map((p) => p.rate!)) / rated.length;
    const weak = rated.filter((p) => p.rate! < avg * 0.6).sort((a, z) => z.views - a.views)[0];
    if (weak) out.push({ title: `${weak.name} é visto, mas vende pouco`, text: `${weak.views} visitas e ${weak.qty} vendidos. Vale rever foto, preço ou descrição.` });
  }
  if (!f.city && cities.length > 1) {
    const rest = sum(cities.slice(1).map((c) => c.value)) / sum(cities.map((c) => c.value));
    out.push({ title: `${cities[0].name} lidera entre as cidades`, text: `As outras cidades somam ${pct(rest)} do faturamento.` });
  }
  return out.slice(0, 4);
}
