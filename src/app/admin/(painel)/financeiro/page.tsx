import Link from "next/link";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { dayStart, prettyDay, storeDay } from "@/lib/day";
import { money } from "@/lib/format";
import { SALE_CATEGORY } from "@/lib/finance-types";
import { orderItems, SOLD } from "@/lib/orders";
import { deleteEntry, setPaid, settleEntry } from "../../actions";
import { ConfirmButton } from "../confirm-button";
import { EntryForm } from "./entry-form";

const NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-12" + 1 → "2027-01" */
function shift(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export default async function FinanceAdmin({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const today = storeDay();
  const asked = (await searchParams).mes ?? "";
  const month = /^20\d{2}-(0[1-9]|1[0-2])$/.test(asked) ? asked : today.slice(0, 7);
  const months = [0, -1, -2, -3, -4, -5].map((n) => shift(month, n));
  const range = { gte: dayStart(`${months[5]}-01`), lt: dayStart(`${shift(month, 1)}-01`) };

  const [allOrders, allEntries, dueOrders, openEntries] = await Promise.all([
    // Pedido cancelado não conta: o dinheiro foi (ou será) devolvido.
    prisma.order.findMany({ where: { paid: true, status: { not: "CANCELADO" }, OR: [{ paidAt: range }, { paidAt: null, createdAt: range }] } }),
    prisma.entry.findMany({ where: { paidDay: { gte: `${months[5]}-01`, lt: `${shift(month, 1)}-01` } } }),
    prisma.order.findMany({ where: { paid: false, status: { in: SOLD } }, orderBy: { createdAt: "asc" } }),
    prisma.entry.findMany({ where: { paidDay: "" }, orderBy: { day: "asc" } }),
  ]);

  const orderDay = (o: (typeof allOrders)[number]) => storeDay(o.paidAt ?? o.createdAt);
  const add = (list: number[]) => list.reduce((a, n) => a + n, 0);

  // Resultado da loja em cada um dos seis meses
  const history = months.map((m) => {
    const os = allOrders.filter((o) => orderDay(o).startsWith(m));
    const es = allEntries.filter((e) => e.paidDay.startsWith(m));
    const site = add(os.map((o) => o.total));
    const outside = add(es.filter((e) => e.kind === "IN" && e.category === SALE_CATEGORY).map((e) => e.amount));
    const other = add(es.filter((e) => e.kind === "IN" && e.category !== SALE_CATEGORY).map((e) => e.amount));
    const spent = add(es.filter((e) => e.kind === "OUT").map((e) => e.amount));
    return { month: m, orders: os.length, site, outside, other, spent, sales: site + outside, result: site + outside + other - spent };
  });
  const now = history[0];
  const before = history[1];
  const hasOther = history.some((h) => h.other > 0);

  const orders = allOrders.filter((o) => orderDay(o).startsWith(month));
  const entries = allEntries.filter((e) => e.paidDay.startsWith(month));
  const rows = [
    ...orders.map((o) => ({ key: `o${o.id}`, id: 0, day: orderDay(o), text: `Pedido #${o.code} · ${o.customerName}`, group: `Site · ${o.payment}`, value: o.total })),
    ...entries.map((e) => ({ key: `e${e.id}`, id: e.id, day: e.paidDay, text: e.description, group: e.category, value: e.kind === "IN" ? e.amount : -e.amount })),
  ].sort((a, b) => b.day.localeCompare(a.day));

  const products = new Map<string, { qty: number; value: number }>();
  for (const o of orders)
    for (const i of orderItems(o.items)) {
      const p = products.get(i.name) ?? { qty: 0, value: 0 };
      products.set(i.name, { qty: p.qty + i.qty, value: p.value + i.price * i.qty });
    }
  const best = [...products].sort((a, b) => b[1].value - a[1].value).slice(0, 8);

  const toReceive = add(dueOrders.map((o) => o.total)) + add(openEntries.filter((e) => e.kind === "IN").map((e) => e.amount));
  const toPay = add(openEntries.filter((e) => e.kind === "OUT").map((e) => e.amount));
  const groups = [...rows.reduce((m, r) => m.set(r.group, (m.get(r.group) ?? 0) + r.value), new Map<string, number>())].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const label = (m: string) => `${NAMES[Number(m.slice(5)) - 1]} de ${m.slice(0, 4)}`;

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Financeiro</h1>
          <p>O resultado da loja no mês. Cada pedido entra sozinho quando você marca como pago.</p>
        </div>
        <nav className="month-nav" aria-label="Mês">
          <Link href={`/admin/financeiro?mes=${shift(month, -1)}`} className="btn btn-outline" aria-label="Mês anterior"><ChevronLeft aria-hidden="true" /></Link>
          <strong>{label(month)}</strong>
          <Link href={`/admin/financeiro?mes=${shift(month, 1)}`} className="btn btn-outline" aria-label="Próximo mês"><ChevronRight aria-hidden="true" /></Link>
        </nav>
      </div>

      <div className="stats">
        <div className="stat"><span>Vendas da loja</span><strong className="num">{money(now.sales)}</strong></div>
        <div className="stat"><span>Pedidos pagos</span><strong className="num">{now.orders}</strong></div>
        <div className="stat"><span>Gastos da loja</span><strong className="num">{money(now.spent)}</strong></div>
        <div className={`stat${now.result < 0 ? " attn" : ""}`}><span>Resultado do mês</span><strong className="num">{money(now.result)}</strong></div>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>
        Resultado é o que entrou menos os gastos lançados.
        {now.orders > 0 && ` Média por pedido: ${money(Math.round(now.site / now.orders))}.`}
        {now.outside > 0 && ` Vendas fora do site: ${money(now.outside)}.`}
        {before.sales > 0 && ` No mês anterior a loja vendeu ${money(before.sales)}.`}
      </p>

      <div className="adm-form">
        <div className="stack">
          <section className="panel">
            <div className="panel-head"><h2>Produtos que mais venderam</h2></div>
            {best.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Produto</th><th>Unidades</th><th>Valor</th></tr></thead>
                  <tbody>
                    {best.map(([name, b]) => (
                      <tr key={name}>
                        <td style={{ minWidth: 160 }}>{name}</td>
                        <td className="num">{b.qty}</td>
                        <td className="num" style={{ whiteSpace: "nowrap", fontWeight: 600 }}>{money(b.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="panel-body muted">Nenhum pedido pago neste mês. Em Pedidos, clique em “Marcar pago” quando o dinheiro cair.</p>
            )}
            {best.length > 0 && <p className="panel-body muted" style={{ fontSize: 13 }}>Pedidos pagos do site, pelo preço dos produtos, sem contar descontos e entrega.</p>}
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Mês a mês</h2></div>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Mês</th><th>Vendas</th><th>Pedidos</th>{hasOther && <th>Outras entradas</th>}<th>Gastos</th><th>Resultado</th></tr></thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.month} style={{ whiteSpace: "nowrap" }}>
                      <td>{label(h.month)}</td>
                      <td className="num">{money(h.sales)}</td>
                      <td className="num">{h.orders}</td>
                      {hasOther && <td className="num">{money(h.other)}</td>}
                      <td className="num">{money(h.spent)}</td>
                      <td className="num" style={{ fontWeight: 600, color: h.result < 0 ? "var(--red)" : undefined }}>{money(h.result)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Entradas e saídas do mês</h2></div>
            {rows.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Data</th><th>Descrição</th><th>Valor</th><th /></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.key}>
                        <td className="num">{prettyDay(r.day).slice(0, 5)}</td>
                        <td style={{ minWidth: 160 }}>{r.text}<div className="muted" style={{ fontSize: 12 }}>{r.group}</div></td>
                        <td className="num" style={{ whiteSpace: "nowrap", fontWeight: 600, color: r.value > 0 ? "var(--green)" : undefined }}>{r.value > 0 ? "+" : ""}{money(r.value)}</td>
                        <td>
                          {r.id > 0 && (
                            <form action={deleteEntry} className="actions">
                              <input type="hidden" name="id" value={r.id} />
                              <ConfirmButton ariaLabel={`Excluir ${r.text}`} confirmLabel="Excluir?"><Trash2 aria-hidden="true" /></ConfirmButton>
                            </form>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="panel-body muted">Nada neste mês ainda.</p>
            )}
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Lançar gasto ou venda fora do site</h2></div>
            <div className="panel-body"><EntryForm today={today} /></div>
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head"><h2>Em aberto</h2></div>
            {toReceive + toPay > 0 && (
              <ul className="stock-list open-list due-total">
                <li><span>A receber</span><strong className="num">{money(toReceive)}</strong></li>
                <li><span>A pagar</span><strong className="num">{money(toPay)}</strong></li>
              </ul>
            )}
            {dueOrders.length + openEntries.length ? (
              <ul className="stock-list open-list">
                {openEntries.map((e) => (
                  <li key={`e${e.id}`}>
                    <div>
                      <strong>{e.description}</strong>
                      <span className={e.day < today ? "late" : undefined}>
                        {e.kind === "OUT" ? "A pagar" : "A receber"} · {e.day < today ? "venceu" : "vence"} {prettyDay(e.day).slice(0, 5)}
                      </span>
                      <span className="num">{money(e.amount)}</span>
                    </div>
                    <div className="open-actions">
                      <form action={settleEntry}>
                        <input type="hidden" name="id" value={e.id} />
                        <button className="btn btn-outline btn-sm" aria-label={`${e.kind === "OUT" ? "Paguei" : "Recebi"}: ${e.description}`}>{e.kind === "OUT" ? "Paguei" : "Recebi"}</button>
                      </form>
                      <form action={deleteEntry}>
                        <input type="hidden" name="id" value={e.id} />
                        <ConfirmButton ariaLabel={`Excluir ${e.description}`} confirmLabel="Excluir?"><Trash2 aria-hidden="true" /></ConfirmButton>
                      </form>
                    </div>
                  </li>
                ))}
                {dueOrders.map((o) => (
                  <li key={`o${o.id}`}>
                    <div>
                      <strong>Pedido #{o.code}</strong>
                      <span>A receber · {o.customerName}</span>
                      <span className="num">{money(o.total)}</span>
                    </div>
                    <form action={setPaid}>
                      <input type="hidden" name="id" value={o.id} />
                      <input type="hidden" name="paid" value="1" />
                      <button className="btn btn-outline btn-sm" aria-label={`Recebi o pedido ${o.code}`}>Recebi</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="panel-body muted">Nada a pagar nem a receber.</p>
            )}
          </section>

          {groups.length > 0 && (
            <section className="panel">
              <div className="panel-head"><h2>Por categoria</h2></div>
              <ul className="stock-list open-list">
                {groups.map(([name, value]) => (
                  <li key={name}><span>{name}</span><strong className="num">{money(value)}</strong></li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
