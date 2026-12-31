"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import type { Coupon } from "@prisma/client";
import { useBusy } from "@/components/loading";
import { centsToInput } from "@/lib/format";
import { saveCoupon, type FormState } from "../../actions";

export function CouponForm({ coupon }: { coupon?: Coupon }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCoupon, {});
  const [kind, setKind] = useState(coupon?.kind ?? "PERCENT");
  useBusy(pending, "Salvando cupom");
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.ok || coupon) return;
    ref.current?.reset();
    setKind("PERCENT");
  }, [state, coupon]);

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
      {coupon && <input type="hidden" name="id" value={coupon.id} />}
      <div className="form-row">
        <label className="field">
          <span>Código</span>
          <input name="code" defaultValue={coupon?.code} placeholder="Ex.: ANONOVO10" maxLength={20} autoCapitalize="characters" autoComplete="off" required />
        </label>
        <label className="field">
          <span>Tipo de desconto</span>
          <select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="PERCENT">Porcentagem (%)</option>
            <option value="FIXED">Valor em reais (R$)</option>
            <option value="SHIPPING">Frete grátis</option>
          </select>
        </label>
      </div>
      <div className="form-row">
        {kind !== "SHIPPING" && <label className="field">
          <span>{kind === "PERCENT" ? "Desconto em %" : "Desconto em R$"}</span>
          <input name="value" inputMode="decimal" defaultValue={coupon?.value ? (coupon.kind === "FIXED" ? centsToInput(coupon.value) : coupon.value) : ""} placeholder={kind === "PERCENT" ? "10" : "15,00"} required />
        </label>}
        <label className="field">
          <span>Compra mínima em R$ <em>(vazio = sem mínimo)</em></span>
          <input name="minSubtotal" inputMode="decimal" defaultValue={coupon?.minSubtotal ? centsToInput(coupon.minSubtotal) : ""} placeholder="50,00" />
        </label>
      </div>
      <div className="form-row">
        <label className="field">
          <span>Vale até <em>(vazio = sem prazo)</em></span>
          <input name="expiresOn" type="date" defaultValue={coupon?.expiresOn} />
        </label>
        <label className="field">
          <span>Limite de usos <em>(vazio = sem limite)</em></span>
          <input name="maxUses" type="number" min={0} defaultValue={coupon?.maxUses || ""} />
        </label>
      </div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={coupon?.active ?? true} /> Aceitar este cupom na loja</label>
      {state.error && <div className="alert alert-error" role="alert"><CircleAlert aria-hidden="true" /> {state.error}</div>}
      {state.ok && <div className="alert alert-ok" role="status"><CircleCheck aria-hidden="true" /> {state.message}</div>}
      <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={pending}>
        {pending ? "Salvando..." : coupon ? "Salvar cupom" : "Criar cupom"}
      </button>
    </form>
  );
}
