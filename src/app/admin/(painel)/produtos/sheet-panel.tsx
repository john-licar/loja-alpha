"use client";

import { useActionState } from "react";
import { CircleAlert, Pause, Play, RefreshCw } from "lucide-react";
import { useBusy } from "@/components/loading";
import { pullSheet, toggleSheet, type FormState } from "../../actions";

type Props = { on: boolean; okAt: string; error: string; total: number; visible: number; warnings: string[]; changes: { at: string; text: string }[] };

/** Situação da ligação com a planilha, no topo da lista de produtos. */
export function SheetPanel({ on, okAt, error, total, visible, warnings, changes }: Props) {
  const [state, pull, pending] = useActionState<FormState, FormData>(pullSheet, {});
  useBusy(pending, "Lendo a planilha");
  return (
    <section className="panel" id="planilha">
      <div className="panel-head">
        <h2>Planilha</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <form action={toggleSheet}>
            <button className="btn btn-ghost btn-sm">{on ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />} {on ? "Pausar" : "Religar"}</button>
          </form>
          <form action={pull}>
            <button className="btn btn-outline btn-sm" disabled={pending}>
              <RefreshCw aria-hidden="true" /> {pending ? "Lendo..." : "Puxar agora"}
            </button>
          </form>
        </div>
      </div>
      <div className="panel-body form">
        {error ? (
          <div className="alert alert-error" role="alert"><CircleAlert aria-hidden="true" /> {error}</div>
        ) : state.ok ? (
          <div className="alert alert-ok" role="status">Planilha lida. A loja está atualizada.</div>
        ) : null}
        <p style={{ margin: 0 }}>
          {on ? "A loja lê a aba PRODUTOS a cada 5 minutos." : "Leitura automática pausada."} {okAt ? `Última leitura certa: ${okAt}.` : "Ainda não foi lida."}{" "}
          {total > 0 && `${total} produtos na planilha, ${visible} visíveis na loja.`}
        </p>
        <small className="muted">Preço, estoque e o que está à venda mudam lá. Fotos e descrição você pode melhorar aqui. Anote na planilha também o que vender pelo site.</small>
        {warnings.length > 0 && (
          <details>
            <summary>{warnings.length === 1 ? "1 ponto para corrigir na planilha" : `${warnings.length} pontos para corrigir na planilha`}</summary>
            <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          </details>
        )}
        {changes.length > 0 && (
          <details>
            <summary>Últimas mudanças</summary>
            <ul style={{ margin: "8px 0 0", paddingLeft: 20, maxHeight: 280, overflowY: "auto" }}>{changes.map((c, i) => <li key={i}><span className="muted num">{c.at}</span> {c.text}</li>)}</ul>
          </details>
        )}
      </div>
    </section>
  );
}
