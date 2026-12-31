"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Package, Table2, X } from "lucide-react";
import { money } from "@/lib/format";
import { PERIODS, compute, shortMonth, type BIData, type Filters } from "@/lib/bi";
import { CashChart, FilterBars, Funnel, Heat, RevenueChart, Spark } from "./charts";

const percent = (n: number | null) => (n === null ? "–" : `${(n * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`);

/** Variação contra o período anterior. `points` compara porcentagens em pontos. */
function Delta({ now, before, points }: { now: number | null; before: number | null; points?: boolean }) {
  if (now === null || before === null || (!points && !before)) return <span className="bi-delta">sem comparação</span>;
  const diff = points ? (now - before) * 100 : ((now - before) / before) * 100;
  const text = Math.abs(diff).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  if (text === "0") return <span className="bi-delta">igual ao anterior</span>;
  const up = diff > 0;
  return (
    <span className={`bi-delta ${up ? "up" : "down"}`}>
      {up ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}
      <span className="sr-only">{up ? "subiu" : "caiu"}</span> {text}{points ? " pontos" : "%"}
    </span>
  );
}

function Card({ title, note, className = "", table, children }: { title: string; note?: string; className?: string; table?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className={`bi-card ${className}`}>
      <header>
        <div><h2>{title}</h2>{note && <p>{note}</p>}</div>
        {table && (
          <button type="button" className="bi-table-btn" aria-pressed={open} onClick={() => setOpen(!open)} aria-label={`${open ? "Ver gráfico" : "Ver tabela"}: ${title}`}>
            <Table2 aria-hidden="true" /> {open ? "Gráfico" : "Tabela"}
          </button>
        )}
      </header>
      {open ? <div className="bi-scroll">{table}</div> : children}
    </section>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="bi-empty">{children}</p>;

export function Dashboard({ data }: { data: BIData }) {
  const [f, setF] = useState<Filters>({ period: "30", cat: "", city: "" });
  const [table, setTable] = useState(false);
  const set = (p: Partial<Filters>) => setF((x) => ({ ...x, ...p }));
  const r = useMemo(() => compute(data, f), [data, f]);
  const cats = useMemo(() => [...new Set(data.products.map((p) => p.cat))].sort(), [data]);
  const cities = useMemo(() => [...new Set(data.orders.map((o) => o.city))].sort(), [data]);
  const name = PERIODS.find((p) => p.id === f.period)!.name;
  const none = r.sold === 0;
  const topValue = r.products[0]?.value || 1;
  const kpis = [
    { label: "Pedidos confirmados", value: r.kpis.orders.now.toLocaleString("pt-BR"), k: r.kpis.orders },
    { label: "Valor médio por pedido", value: r.kpis.ticket.now ? money(r.kpis.ticket.now) : "–", k: r.kpis.ticket },
    { label: "Visitas que viram venda", value: percent(r.kpis.rate.now), k: r.kpis.rate, points: true },
    { label: "Clientes que voltaram", value: percent(r.kpis.back.now), k: r.kpis.back, points: true },
  ];

  return (
    <div className="bi">
      <div className="bi-filters" role="group" aria-label="Filtros do painel">
        <div className="bi-periods">
          {PERIODS.map((p) => (
            <button key={p.id} type="button" aria-pressed={f.period === p.id} onClick={() => set({ period: p.id })}>{p.label}</button>
          ))}
        </div>
        <select aria-label="Categoria" value={f.cat} onChange={(e) => set({ cat: e.target.value })}>
          <option value="">Todas as categorias</option>
          {cats.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Cidade" value={f.city} onChange={(e) => set({ city: e.target.value })}>
          <option value="">Todas as cidades</option>
          {cities.map((c) => <option key={c}>{c}</option>)}
        </select>
        {(f.cat || f.city) && (
          <button type="button" className="bi-clear" onClick={() => set({ cat: "", city: "" })}><X aria-hidden="true" /> Limpar filtros</button>
        )}
      </div>

      <section className="bi-hero" aria-label={`Faturamento, ${name}`}>
        <div className="bi-hero-main">
          <header>
            <div>
              <h2>Faturamento, {name}{f.cat && `, ${f.cat}`}{f.city && `, ${f.city}`}</h2>
              <p className="bi-big">{money(r.revenue)}</p>
              <p className="bi-vs"><Delta now={r.revenue} before={r.revenueBefore} /> {r.revenueBefore > 0 && <>contra {money(r.revenueBefore)} no período anterior</>}</p>
            </div>
            <div className="bi-legend">
              <span><i className="k-now" /> Este período</span>
              <span><i className="k-prev" /> Período anterior</span>
              <button type="button" className="bi-table-btn" aria-pressed={table} onClick={() => setTable(!table)}><Table2 aria-hidden="true" /> {table ? "Gráfico" : "Tabela"}</button>
            </div>
          </header>
          {table ? (
            <div className="bi-scroll">
              <table className="bi-table">
                <thead><tr><th>Data</th><th>Faturamento</th><th>Período anterior</th></tr></thead>
                <tbody>{r.series.map((p) => <tr key={p.label}><td>{p.label}</td><td className="num">{money(p.now)}</td><td className="num">{money(p.prev)}</td></tr>)}</tbody>
              </table>
            </div>
          ) : (
            <RevenueChart points={r.series} />
          )}
          {none && <p className="bi-hero-empty">Nenhuma venda confirmada neste período. O gráfico anda quando você confirma um pedido.</p>}
          {f.cat && !none && <p className="bi-foot">Com categoria escolhida, conta só o valor dos produtos, sem entrega nem desconto.</p>}
        </div>
        <div className="bi-kpis">
          {kpis.map((k) => (
            <div key={k.label}>
              <span>{k.label}</span>
              <strong>{k.value}</strong>
              <Delta now={k.k.now} before={k.k.before} points={k.points} />
              <Spark values={k.k.spark} />
            </div>
          ))}
        </div>
      </section>

      <div className="bi-grid">
        <Card title="Da visita à venda" note={f.city ? "Visitas não têm cidade; aqui só os pedidos." : "Onde os clientes param no caminho."} className="c5">
          <Funnel steps={r.funnel} />
        </Card>

        <Card title="Quando os clientes compram" note="Pedidos por dia da semana e horário." className="c7">
          {r.heat.flat().some(Boolean) ? <Heat cells={r.heat} /> : <Empty>Os horários aparecem com o primeiro pedido do período.</Empty>}
        </Card>

        <Card title="Categorias" note="Clique para filtrar o painel." className="c4">
          {r.cats.length ? <FilterBars rows={r.cats} picked={f.cat} onPick={(cat) => set({ cat })} rest="categorias" /> : <Empty>Nenhuma venda para dividir por categoria.</Empty>}
        </Card>

        <Card title="Cidades" note="Clique para filtrar o painel." className="c4">
          {r.cities.length ? <FilterBars rows={r.cities} picked={f.city} onPick={(city) => set({ city })} rest="cidades" /> : <Empty>Nenhuma venda para dividir por cidade.</Empty>}
        </Card>

        <Card title="O que os números dizem" className="c4 bi-read">
          {r.insights.length ? (
            <ul>{r.insights.map((i) => <li key={i.title}><strong>{i.title}</strong><span>{i.text}</span></li>)}</ul>
          ) : (
            <Empty>A partir de 8 vendas confirmadas no período, o painel aponta seu melhor dia, o produto que puxa as vendas e o que precisa de atenção.</Empty>
          )}
        </Card>

        <Card title="Produtos" note="Do que mais fatura ao que só é visto." className="c7">
          {r.products.length ? (
            <div className="bi-scroll">
              <table className="bi-table bi-products">
                <thead><tr><th>Produto</th><th>Faturou</th><th>Vendidos</th><th>Visitas</th><th>Viram venda</th></tr></thead>
                <tbody>
                  {r.products.slice(0, 8).map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/admin/produtos/${p.id}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {p.image ? <img src={p.image} alt="" width={36} height={36} /> : <i><Package aria-hidden="true" /></i>}
                          <span>{p.name}</span>
                        </Link>
                      </td>
                      <td className="num"><b>{money(p.value)}</b><span className="t"><i style={{ width: `${(p.value / topValue) * 100}%` }} /></span></td>
                      <td className="num">{p.qty}</td>
                      <td className="num">{f.city ? "–" : p.views}</td>
                      <td className="num">{percent(p.rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>Assim que alguém abrir um produto, ele aparece aqui.</Empty>
          )}
        </Card>

        <Card
          title="Entrou e saiu"
          note="Loja inteira, por mês. Não muda com os filtros."
          className="c5"
          table={
            <table className="bi-table">
              <thead><tr><th>Mês</th><th>Entrou</th><th>Saiu</th><th>Sobrou</th></tr></thead>
              <tbody>{data.cash.map((c) => <tr key={c.month}><td>{shortMonth(c.month)}</td><td className="num">{money(c.in)}</td><td className="num">{money(c.out)}</td><td className="num"><b>{money(c.in - c.out)}</b></td></tr>)}</tbody>
            </table>
          }
        >
          {data.cash.some((c) => c.in || c.out) ? (
            <>
              <div className="bi-legend"><span><i className="b-in" /> Entrou</span><span><i className="b-out" /> Saiu</span></div>
              <CashChart rows={data.cash} />
            </>
          ) : (
            <Empty>Marque pedidos como pagos e lance os gastos em Financeiro para ver quanto sobra por mês.</Empty>
          )}
        </Card>
      </div>
    </div>
  );
}
