"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { saveEntry, type FormState } from "../../actions";
import { ENTRY_CATEGORIES } from "@/lib/finance-types";

export function EntryForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveEntry, {});
  const [kind, setKind] = useState<"OUT" | "IN">("OUT");
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.ok) return;
    ref.current?.reset();
    setKind("OUT");
  }, [state]);

  return (
    <form
      ref={ref}
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <div className="form-row">
        <label className="field">
          <span>Tipo</span>
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value as "OUT" | "IN")}>
            <option value="OUT">Gasto (sai dinheiro)</option>
            <option value="IN">Entrada (venda fora do site e outras)</option>
          </select>
        </label>
        <label className="field">
          <span>Categoria</span>
          <select name="category" key={kind}>
            {ENTRY_CATEGORIES[kind].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Descrição</span>
        <input name="description" placeholder={kind === "OUT" ? "Ex.: Caixa de canecas brancas" : "Ex.: Banner vendido no balcão"} maxLength={100} required />
      </label>
      <div className="form-row">
        <label className="field">
          <span>Valor (R$)</span>
          <input name="amount" inputMode="decimal" placeholder="120,00" required />
        </label>
        <label className="field">
          <span>Data ou vencimento</span>
          <input name="day" type="date" defaultValue={today} required />
        </label>
      </div>
      <label className="check">
        <input type="checkbox" name="paid" defaultChecked /> {kind === "OUT" ? "Já paguei" : "Já recebi"}
      </label>
      {state.error && <div className="alert alert-error" role="alert"><CircleAlert aria-hidden="true" /> {state.error}</div>}
      {state.ok && <div className="alert alert-ok" role="status"><CircleCheck aria-hidden="true" /> {state.message}</div>}
      <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={pending}>
        {pending ? "Salvando..." : "Lançar"}
      </button>
    </form>
  );
}
