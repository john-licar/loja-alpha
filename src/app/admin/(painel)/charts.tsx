"use client";

import { useEffect, useRef, useState } from "react";
import { money } from "@/lib/format";
import { HOURS, WEEKDAYS, shortMonth, type Bar, type BICash, type Point } from "@/lib/bi";

/** "R$ 1,2 mil" para eixos. */
export function compact(cents: number) {
  const v = cents / 100;
  if (Math.abs(v) >= 1000) return `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return `R$ ${v.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}

function useWidth<T extends HTMLElement>(start: number) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(start);
  useEffect(() => {
    if (!ref.current) return;
    const o = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Marcas redondas do eixo: 0, 500, 1.000... */
function ticks(max: number, n = 4) {
  if (max <= 0) return [0];
  const raw = max / n;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

function Tip({ x, w, children }: { x: number; w: number; children: React.ReactNode }) {
  const right = x > w / 2;
  return <div className="bi-tip" role="presentation" style={right ? { right: w - x + 12 } : { left: x + 12 }}>{children}</div>;
}

/** Faturamento: período atual em vermelho, anterior em cinza. */
export function RevenueChart({ points }: { points: Point[] }) {
  const [ref, w] = useWidth<HTMLDivElement>(760);
  const [at, setAt] = useState(-1);
  const empty = points.every((p) => !p.now && !p.prev);
  const H = empty ? 120 : 268, L = 62, R = 14, T = 14, B = 28;
  const max = Math.max(...points.map((p) => Math.max(p.now, p.prev)));
  const ys = ticks(max);
  const top = ys[ys.length - 1] || 1;
  const x = (i: number) => L + (points.length === 1 ? 0 : (i * (w - L - R)) / (points.length - 1));
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const path = (k: "now" | "prev") => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`).join("");
  const every = Math.ceil(points.length / Math.max(2, Math.floor((w - L) / 92)));
  const p = points[at];
  const last = points.length - 1;
  return (
    <div
      className="bi-line"
      ref={ref}
      tabIndex={0}
      role="img"
      aria-label={`Faturamento por data. Use as setas para percorrer. ${p ? `${p.label}: ${money(p.now)}; antes, ${money(p.prev)}` : ""}`}
      onPointerMove={(e) => {
        const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
        setAt(Math.max(0, Math.min(last, Math.round(((px - L) / (w - L - R)) * last))));
      }}
      onPointerLeave={() => setAt(-1)}
      onBlur={() => setAt(-1)}
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        setAt((i) => (i < 0 ? last : Math.max(0, Math.min(last, i + (e.key === "ArrowRight" ? 1 : -1)))));
      }}
    >
      <svg width={w} height={H} aria-hidden="true">
        {ys.map((v) => (
          <g key={v}>
            <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} className="grid" />
            <text x={L - 10} y={y(v) + 4} textAnchor="end">{compact(v)}</text>
          </g>
        ))}
        {points.map((q, i) => (last - i) % every === 0 && (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === last ? "end" : i === 0 ? "start" : "middle"}>{q.label.split(" a ")[0]}</text>
        ))}
        <path d={path("prev")} className="prev" />
        <path d={`${path("now")}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`} className="wash" />
        <path d={path("now")} className="now" />
        {at >= 0 && <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} className="cross" />}
        {p && <circle cx={x(at)} cy={y(p.prev)} r={4} className="dot prev-dot" />}
        <circle cx={x(at < 0 ? last : at)} cy={y(points[at < 0 ? last : at].now)} r={5} className="dot" />
      </svg>
      {p && (
        <Tip x={x(at)} w={w}>
          <b>{money(p.now)}</b><span><i className="k-now" /> {p.label}</span>
          <b>{money(p.prev)}</b><span><i className="k-prev" /> {p.before}</span>
        </Tip>
      )}
    </div>
  );
}

export function Spark({ values }: { values: number[] }) {
  const max = Math.max(...values, 0);
  if (!max || values.length < 2) return <svg className="bi-spark" viewBox="0 0 84 28" aria-hidden="true"><line x1="2" x2="82" y1="25" y2="25" /></svg>;
  const pt = values.map((v, i) => [2 + (i * 78) / (values.length - 1), 25 - (v / max) * 21]);
  const [lx, ly] = pt[pt.length - 1];
  return (
    <svg className="bi-spark" viewBox="0 0 84 28" aria-hidden="true">
      <polyline points={pt.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ")} />
      <circle cx={lx} cy={ly} r="3" />
    </svg>
  );
}

/** Barras que também são filtro: clicar escolhe, clicar de novo solta. */
export function FilterBars({ rows, picked, onPick, max = 5, rest }: { rows: Bar[]; picked: string; onPick: (name: string) => void; max?: number; rest: string }) {
  const top = rows[0]?.value || 1;
  const total = rows.reduce((a, r) => a + r.value, 0) || 1;
  // O item escolhido nunca some da lista.
  const shown = rows.filter((r, i) => i < max || r.name === picked);
  const others = rows.filter((r) => !shown.includes(r));
  return (
    <ul className="bi-bars">
      {shown.map((r) => (
        <li key={r.name}>
          <button type="button" aria-pressed={picked === r.name} className={picked && picked !== r.name ? "dim" : ""} onClick={() => onPick(picked === r.name ? "" : r.name)}>
            <span className="n">{r.name}</span>
            <span className="v num">{money(r.value)}</span>
            <span className="t"><i style={{ width: `${Math.max(0.6, (r.value / top) * 100)}%` }} /></span>
            <span className="d num">{Math.round((r.value / total) * 100)}% do total, {r.orders} {r.orders === 1 ? "pedido" : "pedidos"}</span>
          </button>
        </li>
      ))}
      {others.length > 0 && <li className="rest"><span>{others.length === 1 ? others[0].name : `Outras ${others.length} ${rest}`}</span><span className="v num">{money(others.reduce((a, r) => a + r.value, 0))}</span></li>}
    </ul>
  );
}

export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const top = Math.max(...steps.map((s) => s.value), 1);
  return (
    <ol className="bi-funnel">
      {steps.map((s, i) => {
        const prev = steps[i - 1]?.value;
        const ok = i > 0 && !!prev && s.value <= prev;
        return (
          <li key={s.label}>
            {i > 0 && <small>{ok ? `${((s.value / prev) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% seguiram` : ""}</small>}
            <div><span>{s.label}</span><b className="num">{s.value.toLocaleString("pt-BR")}</b></div>
            <i style={{ width: s.value ? `${Math.max(0.6, (s.value / top) * 100)}%` : 0 }} />
          </li>
        );
      })}
    </ol>
  );
}

const STEPS = 6;
/** Pedidos por dia da semana e horário. Quanto mais escuro, mais pedidos. */
export function Heat({ cells }: { cells: number[][] }) {
  const [at, setAt] = useState<[number, number] | null>(null);
  const max = Math.max(...cells.flat());
  const level = (n: number) => (n ? Math.max(1, Math.ceil((n / Math.max(max, STEPS)) * STEPS)) : 0);
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="bi-heat" onPointerLeave={() => setAt(null)}>
      <table>
        <thead><tr><td />{HOURS.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>
          {order.map((d) => (
            <tr key={d}>
              <th scope="row">{WEEKDAYS[d]}</th>
              {HOURS.map((h, i) => (
                <td key={h} className={`h${level(cells[d][i])}`} onPointerEnter={() => setAt([d, i])}><span className="sr-only">{cells[d][i]}</span></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="bi-heat-foot">
        <span aria-live="off">{at ? <><b>{cells[at[0]][at[1]]} {cells[at[0]][at[1]] === 1 ? "pedido" : "pedidos"}</b> {WEEKDAYS[at[0]]}, {HOURS[at[1]]}</> : "Passe o mouse ou toque para ver a quantidade."}</span>
        <span className="scale" aria-hidden="true">menos {Array.from({ length: STEPS }, (_, i) => <i key={i} className={`h${i + 1}`} />)} mais</span>
      </div>
    </div>
  );
}

export function CashChart({ rows }: { rows: BICash[] }) {
  const [ref, w] = useWidth<HTMLDivElement>(420);
  const [at, setAt] = useState(-1);
  const H = 330, L = 62, T = 10, B = 26;
  const ys = ticks(Math.max(...rows.map((r) => Math.max(r.in, r.out))), 3);
  const top = ys[ys.length - 1] || 1;
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const band = (w - L) / rows.length;
  const bw = Math.min(20, (band - 14) / 2);
  const col = (x: number, v: number, cls: string) => {
    const h = y(0) - y(v), r = Math.min(4, h);
    return v > 0 && <path className={cls} d={`M${x} ${y(0)}V${y(v) + r}Q${x} ${y(v)} ${x + r} ${y(v)}H${x + bw - r}Q${x + bw} ${y(v)} ${x + bw} ${y(v) + r}V${y(0)}Z`} />;
  };
  const r = rows[at];
  return (
    <div className="bi-cash" ref={ref} onPointerLeave={() => setAt(-1)}>
      <svg width={w} height={H} role="img" aria-label="Entrou e saiu por mês">
        {ys.map((v) => (
          <g key={v}><line x1={L} x2={w} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 10} y={y(v) + 4} textAnchor="end">{compact(v)}</text></g>
        ))}
        {rows.map((q, i) => {
          const cx = L + band * i + band / 2;
          return (
            <g key={q.month} opacity={at >= 0 && at !== i ? 0.45 : 1}>
              {col(cx - bw - 1, q.in, "c-in")}
              {col(cx + 1, q.out, "c-out")}
              <text x={cx} y={H - 6} textAnchor="middle">{shortMonth(q.month).split("/")[0]}</text>
              <rect x={L + band * i} y={0} width={band} height={H} fill="transparent" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)} />
            </g>
          );
        })}
      </svg>
      {r && (
        <Tip x={L + band * at + band / 2} w={w}>
          <b>{money(r.in)}</b><span><i className="k-in" /> entrou</span>
          <b>{money(r.out)}</b><span><i className="k-out" /> saiu</span>
          <b>{money(r.in - r.out)}</b><span>sobrou em {shortMonth(r.month)}</span>
        </Tip>
      )}
    </div>
  );
}
