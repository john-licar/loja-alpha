import Link from "next/link";
import { CircleCheck, Eye, PackageOpen, Plus, Receipt, Truck, Wallet } from "lucide-react";
import { prisma } from "@/lib/db";
import { dayStart, storeDay } from "@/lib/day";
import { money, onlyDigits, ORDER_STATUS } from "@/lib/format";
import { coverImage } from "@/lib/options";
import { LOW_STOCK, orderItems, SOLD } from "@/lib/orders";
import { plusDays, plusMonths, type BIData } from "@/lib/bi";
import { demoData } from "@/lib/bi-demo";
import { Dashboard } from "./dashboard";
import "./bi.css";

const hourFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Fortaleza", hour: "2-digit", hourCycle: "h23" });
const NO_CAT = "Sem categoria";

export default async function Home({ searchParams }: { searchParams: Promise<{ exemplo?: string }> }) {
  const demo = (await searchParams).exemplo === "1";
  const today = storeDay();
  const since = plusDays(today, -760); // 12 meses e os 12 anteriores
  const months = Array.from({ length: 6 }, (_, i) => plusMonths(today.slice(0, 7), i - 5));

  const catalog = await prisma.product.findMany({ where: { kind: "OWN" }, include: { category: true }, orderBy: { id: "asc" } });
  const products = catalog.map((p) => ({ id: p.id, name: p.name, cat: p.category?.name ?? NO_CAT, image: coverImage(p), price: p.price }));

  if (demo) {
    return (
      <>
        <Head demo />
        <Dashboard key="exemplo" data={demoData(today, products)} />
      </>
    );
  }

  const [orders, stats, paid, entries, fresh, due, freight, recent] = await Promise.all([
    prisma.order.findMany({ where: { createdAt: { gte: dayStart(since) } }, select: { createdAt: true, city: true, total: true, status: true, phone: true, items: true } }),
    prisma.productStat.findMany({ where: { day: { gte: since } }, select: { productId: true, day: true, views: true, carts: true } }),
    prisma.order.findMany({ where: { paid: true, status: { not: "CANCELADO" }, OR: [{ paidAt: { gte: dayStart(`${months[0]}-01`) } }, { paidAt: null, createdAt: { gte: dayStart(`${months[0]}-01`) } }] }, select: { total: true, paidAt: true, createdAt: true } }),
    prisma.entry.findMany({ where: { paidDay: { gte: `${months[0]}-01` } }, select: { kind: true, amount: true, paidDay: true } }),
    prisma.order.count({ where: { status: "NOVO" } }),
    prisma.order.aggregate({ where: { paid: false, status: { in: SOLD } }, _sum: { total: true }, _count: true }),
    prisma.order.count({ where: { shippingPending: true, status: { not: "CANCELADO" } } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  // O telefone vira só um número de ordem: o navegador não recebe dado de cliente para as contas.
  const people = new Map<string, number>();
  const who = (phone: string) => {
    const k = onlyDigits(phone).slice(-11);
    if (!people.has(k)) people.set(k, people.size);
    return people.get(k)!;
  };
  const cat = new Map(products.map((p) => [p.id, p.cat]));
  const add = (l: number[]) => l.reduce((a, n) => a + n, 0);
  const data: BIData = {
    today,
    demo: false,
    products: products.map(({ id, name, cat, image }) => ({ id, name, cat, image })),
    orders: orders.map((o) => ({
      day: storeDay(o.createdAt),
      hour: Number(hourFmt.format(o.createdAt)),
      city: o.city || "Retirada na loja",
      total: o.total,
      sold: SOLD.includes(o.status),
      cancelled: o.status === "CANCELADO",
      c: who(o.phone),
      items: orderItems(o.items).map((i) => ({ p: i.id ?? 0, name: i.name, cat: cat.get(i.id ?? 0) ?? NO_CAT, qty: i.qty, v: i.price * i.qty })),
    })),
    stats: stats.map((s) => ({ p: s.productId, day: s.day, views: s.views, carts: s.carts })),
    cash: months.map((m) => ({
      month: m,
      in: add(paid.filter((o) => storeDay(o.paidAt ?? o.createdAt).startsWith(m)).map((o) => o.total)) + add(entries.filter((e) => e.kind === "IN" && e.paidDay.startsWith(m)).map((e) => e.amount)),
      out: add(entries.filter((e) => e.kind === "OUT" && e.paidDay.startsWith(m)).map((e) => e.amount)),
    })),
  };

  const low = catalog.filter((p) => p.active && p.stock !== null && p.stock <= LOW_STOCK).sort((a, b) => a.stock! - b.stock!);
  const todo = [
    fresh > 0 && { href: "/admin/pedidos?status=NOVO", icon: Receipt, value: String(fresh), text: fresh === 1 ? "pedido para confirmar" : "pedidos para confirmar" },
    freight > 0 && { href: "/admin/pedidos", icon: Truck, value: String(freight), text: freight === 1 ? "frete para calcular" : "fretes para calcular" },
    due._count > 0 && { href: "/admin/financeiro", icon: Wallet, value: money(due._sum.total ?? 0), text: "para receber" },
    low.length > 0 && { href: "#estoque", icon: PackageOpen, value: String(low.length), text: low.length === 1 ? "produto acabando" : "produtos acabando" },
  ].filter((x) => x !== false);

  return (
    <>
      <Head demo={false} few={orders.filter((o) => SOLD.includes(o.status)).length < 8} />

      <nav className="bi-todo" aria-label="Para resolver agora">
        {todo.length ? todo.map(({ href, icon: Icon, value, text }) => (
          <Link key={text} href={href}><Icon aria-hidden="true" /><strong className="num">{value}</strong> {text}</Link>
        )) : <span><CircleCheck aria-hidden="true" /> Nada pendente agora.</span>}
      </nav>

      <Dashboard key="real" data={data} />

      <div className="adm-form">
        <section className="panel">
          <div className="panel-head">
            <h2>Últimos pedidos</h2>
            <Link href="/admin/pedidos" className="bi-more">Ver todos</Link>
          </div>
          {recent.length ? (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Situação</th></tr></thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id}>
                      <td className="num">
                        <strong>#{o.code}</strong>
                        <div className="muted" style={{ fontSize: 12 }}>{o.createdAt.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Fortaleza" })}</div>
                      </td>
                      <td>{o.customerName}<div className="muted" style={{ fontSize: 12 }}>{[o.neighborhood, o.city].filter(Boolean).join(", ") || "Retirada na loja"}</div></td>
                      <td className="num">{money(o.total)}</td>
                      <td>
                        <span className={`status status-${o.status}`}>{ORDER_STATUS[o.status] ?? o.status}</span>
                        {o.paid && <> <span className="status status-on">Pago</span></>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="panel-body muted">Nenhum pedido ainda. Quando um cliente enviar um pedido pelo site, ele aparece aqui.</p>
          )}
        </section>

        <section className="panel" id="estoque">
          <div className="panel-head">
            <h2>Estoque acabando</h2>
            <Link href="/admin/produtos" className="bi-more">Produtos</Link>
          </div>
          {low.length ? (
            <ul className="stock-list">
              {low.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/produtos/${p.id}`}>{p.name}</Link>
                  <span className={`status status-${p.stock ? "SAIU" : "NOVO"} num`}>{p.stock ? `${p.stock} un.` : "Esgotado"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-body muted">Tudo certo. Um produto aparece aqui quando restam {LOW_STOCK} unidades ou menos.</p>
          )}
        </section>
      </div>
    </>
  );
}

function Head({ demo, few }: { demo: boolean; few?: boolean }) {
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Resumo</h1>
          <p>Vendas são os pedidos que você já confirmou.</p>
        </div>
        <div className="bi-head-actions">
          {few && <Link href="/admin?exemplo=1" className="btn btn-outline"><Eye aria-hidden="true" /> Ver com dados de exemplo</Link>}
          <Link href="/admin/produtos/novo" className="btn btn-primary"><Plus aria-hidden="true" /> Novo produto</Link>
        </div>
      </div>
      {demo && (
        <div className="bi-demo" role="status">
          <Eye aria-hidden="true" />
          <span><strong>Dados de exemplo.</strong> Estes números são inventados, só para mostrar o painel cheio. Nada foi gravado na loja.</span>
          <Link href="/admin" className="btn btn-outline btn-sm">Voltar aos dados reais</Link>
        </div>
      )}
    </>
  );
}
