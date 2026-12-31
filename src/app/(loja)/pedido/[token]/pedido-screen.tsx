"use client";

import Link from "@/components/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, CircleX, Clock, Copy, ExternalLink, Hammer, PackageCheck, Truck } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons";
import { PixBox } from "@/components/pix-box";
import { money } from "@/lib/format";
import { pedidoWords, WAITING, type Envio, type PedidoState, type PedidoView } from "@/lib/pedido-types";
import { claimPaid, rememberOrder } from "@/app/actions/pedido";

/** Etapa em andamento em cada situação (a lista fica em `steps`). */
const AT: Record<PedidoState, number> = { frete: 1, pagar: 1, conferindo: 1, combinar: 1, confirmado: 2, producao: 2, saiu: 3, entregue: 5, cancelado: 0 };

/** Previsão, transportadora e rastreio, quando a loja preencheu. */
function EnvioBox({ e, pickup, done }: { e: Envio; pickup: boolean; done: boolean }) {
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  if (!e.due && !e.carrier && !e.code && !e.url) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(e.code);
    } catch {
      field.current?.select();
      if (!document.execCommand("copy")) return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <dl className="order-ship">
      {e.due && !done && <div><dt>{pickup ? "Pronto até" : "Chega até"}</dt><dd className="num">{e.due}</dd></div>}
      {e.carrier && !pickup && <div><dt>Envio</dt><dd>{e.carrier}</dd></div>}
      {e.code && (
        <div>
          <dt>Código de rastreio</dt>
          <dd className="order-code">
            <input ref={field} readOnly value={e.code} aria-label="Código de rastreio" onFocus={(x) => x.currentTarget.select()} />
            <button type="button" className="btn btn-outline btn-sm" onClick={copy}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} <span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span>
            </button>
          </dd>
        </div>
      )}
      {e.url && (
        <a href={e.url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-block">
          Rastrear entrega <ExternalLink aria-hidden="true" />
        </a>
      )}
    </dl>
  );
}

export function PedidoScreen({ token, first, saved }: { token: string; first: PedidoView; saved: boolean }) {
  const [v, setV] = useState(first);
  const [offline, setOffline] = useState(false);
  const { title, text } = pedidoWords(v);
  const waiting = WAITING.includes(v.state);
  const final = v.state === "entregue" || v.state === "cancelado";

  useEffect(() => {
    if (!saved) rememberOrder(token).catch(() => {});
  }, [token, saved]);

  // A guia mostra a novidade mesmo quando o cliente está em outra (no WhatsApp ou no banco).
  useEffect(() => {
    document.title = `${title} · Pedido #${v.code}`;
  }, [title, v.code]);

  const busy = useRef(false);
  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await fetch(`/api/pedido/${token}`, { cache: "no-store" });
      if (r.ok) setV(await r.json());
      setOffline(!r.ok);
    } catch {
      setOffline(true);
    } finally {
      busy.current = false;
    }
  }, [token]);

  useEffect(() => {
    if (final) return;
    const t = setInterval(refresh, waiting ? 5_000 : 30_000);
    const back = () => !document.hidden && refresh();
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, [refresh, waiting, final]);

  const claim = async () => {
    try {
      const next = await claimPaid(token);
      if (next) setV(next);
    } catch {
      setOffline(true);
    }
  };

  const at = AT[v.state];
  const steps = ["Pedido feito", "Pagamento", "Produção", v.pickup ? "Retirada" : "Envio", v.pickup ? "Retirado" : "Entregue"];
  const zap = (label: string, primary = true, onClick?: () => void) => (
    <a href={v.waUrl} target="_blank" rel="noopener" className={`btn btn-lg btn-block ${primary ? "btn-primary" : "btn-outline"}`} onClick={onClick}>
      <WhatsAppIcon /> {label}
    </a>
  );

  return (
    <div className="wrap order-page">
      <Link href="/compras" className="order-back"><ChevronLeft aria-hidden="true" /> Minhas compras</Link>
      <section className={`panel order-now is-${v.state}`}>
        <div className="order-top" role="status">
          <span className="order-ico" aria-hidden="true">
            {v.state === "cancelado" ? <CircleX /> : v.state === "saiu" ? (v.pickup ? <PackageCheck /> : <Truck />) : v.state === "producao" ? <Hammer /> : waiting ? <Clock /> : <Check />}
          </span>
          <h1>{title}</h1>
          <p>{text}</p>
        </div>

        {v.state !== "cancelado" && (
          <ol className="order-steps">
            {steps.map((s, i) => (
              <li key={s} className={i < at ? "ok" : i === at ? "now" : ""} aria-current={i === at ? "step" : undefined}>
                <i aria-hidden="true">{i < at ? <Check /> : i + 1}</i>
                {s}
                {v.days[i] && i <= at && <small className="num">{v.days[i]}</small>}
              </li>
            ))}
          </ol>
        )}

        {v.state !== "cancelado" && <EnvioBox e={v.envio} pickup={v.pickup} done={v.state === "entregue"} />}

        <div className="order-act">
          {v.state === "pagar" && v.pix && (
            <>
              <PixBox pix={v.pix} />
              {zap("Já paguei, enviar comprovante", false, claim)}
            </>
          )}
          {v.state === "pagar" && !v.pix && (
            <>
              {zap("Enviar pedido no WhatsApp")}
              <button type="button" className="btn btn-lg btn-block btn-outline" onClick={claim}>
                Já paguei
              </button>
            </>
          )}
          {v.state === "conferindo" && (
            <>
              {zap("Enviar comprovante no WhatsApp")}
              {v.pix && (
                <details className="order-again">
                  <summary>Ainda não pagou? Ver o Pix de novo</summary>
                  <PixBox pix={v.pix} />
                </details>
              )}
            </>
          )}
          {(v.state === "frete" || v.state === "combinar") && zap("Enviar pedido no WhatsApp")}
          {!waiting && zap("Falar com a loja", false)}
          {waiting && (
            <p className="order-live">{offline ? "Sem conexão agora. Tentando de novo..." : "Pode deixar esta tela aberta: ela muda sozinha quando a loja confirmar."}</p>
          )}
        </div>
      </section>

      <aside className="panel" aria-labelledby="h-order">
        <div className="panel-head">
          <h2 id="h-order">Pedido #{v.code}</h2>
        </div>
        <div className="panel-body order-sum">
          {v.items.map((i, n) => (
            <div className="sum-row" key={n}>
              <span>
                {i.qty}x {i.name}
                {i.detail && <span className="line-opt" style={{ display: "block" }}>{i.detail}</span>}
              </span>
              <span className="num">{money(i.total)}</span>
            </div>
          ))}
          {v.discount > 0 && (
            <div className="sum-row">
              <span>Desconto</span>
              <span className="num free">-{money(v.discount)}</span>
            </div>
          )}
          <div className="sum-row">
            <span>{v.pickup ? "Retirada na loja" : `Entrega${v.city ? ` em ${v.city}` : ""}`}</span>
            {v.shippingPending ? <span>A combinar</span> : v.shipping ? <span className="num">{money(v.shipping)}</span> : <span className="free">Grátis</span>}
          </div>
          <div className="sum-row total">
            <span>{v.shippingPending ? "Total sem a entrega" : "Total"}</span>
            <span className="num">{money(v.total)}</span>
          </div>
          <Link href="/" className="btn btn-ghost btn-block">Continuar comprando</Link>
        </div>
      </aside>
    </div>
  );
}