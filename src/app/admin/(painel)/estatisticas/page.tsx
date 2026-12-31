import Link from "next/link";
import { prisma } from "@/lib/db";
import { dayStart, daysAgo, prettyDay } from "@/lib/day";
import { money, storeLabel } from "@/lib/format";
import { orderItems, SOLD } from "@/lib/orders";

const PERIODS = [7, 30, 90];

export default async function StatsAdmin({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const asked = Number((await searchParams).dias);
  const days = PERIODS.includes(asked) ? asked : 30;
  const from = daysAgo(days - 1);

  const [stats, products, orders, first] = await Promise.all([
    prisma.productStat.groupBy({ by: ["productId"], where: { day: { gte: from } }, _sum: { views: true, carts: true, clicks: true } }),
    prisma.product.findMany({ select: { id: true, name: true, kind: true, affiliateStore: true, clicks: true } }),
    prisma.order.findMany({ where: { createdAt: { gte: dayStart(from) }, status: { in: SOLD } }, select: { items: true, total: true } }),
    prisma.productStat.aggregate({ _min: { day: true } }),
  ]);

  const sold = new Map<number, number>();
  for (const o of orders) for (const i of orderItems(o.items)) if (i.id) sold.set(i.id, (sold.get(i.id) ?? 0) + i.qty);
  const rows = products
    .map((p) => {
      const s = stats.find((x) => x.productId === p.id)?._sum;
      return { ...p, views: s?.views ?? 0, carts: s?.carts ?? 0, exits: s?.clicks ?? 0, sold: sold.get(p.id) ?? 0 };
    })
    .filter((r) => r.views + r.carts + r.exits + r.sold > 0)
    .sort((a, b) => b.views + b.exits - (a.views + a.exits) || b.sold - a.sold);
  const sum = (k: "views" | "carts") => rows.reduce((a, r) => a + r[k], 0);
  const partners = products.filter((p) => p.kind === "AFFILIATE" && p.clicks > 0).sort((a, b) => b.clicks - a.clicks);

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Estatísticas</h1>
          <p>O que os clientes mais abrem, colocam no carrinho e compram.</p>
        </div>
      </div>
      <div className="pills" aria-label="Período">
        {PERIODS.map((d) => (
          <Link key={d} className="pill" href={`/admin/estatisticas?dias=${d}`} aria-current={d === days}>
            {d} dias
          </Link>
        ))}
      </div>

      <div className="stats">
        <div className="stat"><span>Produtos abertos</span><strong className="num">{sum("views")}</strong></div>
        <div className="stat"><span>Idas ao carrinho</span><strong className="num">{sum("carts")}</strong></div>
        <div className="stat"><span>Pedidos confirmados</span><strong className="num">{orders.length}</strong></div>
        <div className="stat"><span>Total vendido</span><strong className="num">{money(orders.reduce((a, o) => a + o.total, 0))}</strong></div>
      </div>

      <section className="panel">
        <div className="panel-head"><h2>Produtos mais clicados</h2></div>
        {rows.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Produto</th><th>Abriram</th><th>Carrinho</th><th>Vendidos</th><th>Foram à parceira</th></tr>
              </thead>
              <tbody>
                {rows.slice(0, 50).map((r) => (
                  <tr key={r.id}>
                    <td style={{ minWidth: 200 }}><Link href={`/admin/produtos/${r.id}`} style={{ fontWeight: 600 }}>{r.name}</Link></td>
                    <td className="num"><strong>{r.views}</strong></td>
                    <td className="num">{r.kind === "OWN" ? r.carts : "–"}</td>
                    <td className="num">{r.kind === "OWN" ? r.sold : "–"}</td>
                    <td className="num">{r.kind === "AFFILIATE" ? r.exits : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="panel-body muted">Nada neste período ainda. Assim que um cliente abrir um produto, ele aparece aqui.</p>
        )}
      </section>

      {partners.length > 0 && (
        <section className="panel">
          <div className="panel-head">
            <h2>Cliques em parceiros</h2>
            <span className="muted" style={{ fontSize: 14 }}>desde o início</span>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Produto</th><th>Loja</th><th>Cliques</th></tr></thead>
              <tbody>
                {partners.map((p) => (
                  <tr key={p.id}><td>{p.name}</td><td>{storeLabel(p.affiliateStore)}</td><td className="num"><strong>{p.clicks}</strong></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="muted" style={{ fontSize: 13 }}>
        {first._min.day ? `Contagem iniciada em ${prettyDay(first._min.day)}. ` : ""}
        Suas próprias visitas não contam enquanto você estiver logado no painel neste navegador. Vendas são os pedidos que você marcou como confirmados, enviados ou entregues.
      </p>
    </>
  );
}
