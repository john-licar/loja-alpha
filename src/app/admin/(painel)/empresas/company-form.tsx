"use client";

import { useActionState, useEffect, useRef } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import type { Company } from "@prisma/client";
import { useBusy } from "@/components/loading";
import { useImageForm } from "@/components/use-image-form";
import { TRADES } from "@/lib/empresas";
import { saveCompany, type FormState } from "../../actions";

export function CompanyForm({ company: c }: { company?: Company }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCompany, {});
  const { submit, preparing, imageError } = useImageForm(action, 600);
  const saving = pending || preparing;
  const error = imageError || state.error;
  useBusy(saving, "Salvando empresa");
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && !c) ref.current?.reset();
  }, [state, c]);

  return (
    <form ref={ref} className="form" onSubmit={(e) => { e.preventDefault(); submit(e.currentTarget); }}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="form-row" style={{ alignItems: "start" }}>
        <label className="field"><span>Nome da empresa</span><input name="name" defaultValue={c?.name} maxLength={50} required /></label>
        <label className="field">
          <span>Ramo</span>
          <select name="trade" defaultValue={c?.trade ?? "LOJA"}>{Object.entries(TRADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <small>Sem logo, aparece o nome com um desenho do ramo.</small>
        </label>
      </div>
      <div className="form-row">
        <label className="field"><span>Logo <em>(opcional)</em></span><input type="file" name="logoFile" accept="image/png,image/jpeg,image/webp" /></label>
        <label className="field"><span>Site ou Instagram <em>(opcional)</em></span><input name="link" defaultValue={c?.link} placeholder="https://instagram.com/empresa" maxLength={300} /></label>
      </div>
      {c?.logo && <label className="check"><input type="checkbox" name="removeLogo" /> Remover o logo atual</label>}
      <label className="field" style={{ maxWidth: 140 }}><span>Ordem</span><input name="position" type="number" defaultValue={c?.position ?? 0} /></label>
      <label className="check"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} /> Mostrar na faixa</label>
      {!c && <small className="muted">Peça autorização à empresa antes de mostrar o nome ou o logo dela.</small>}
      {error && <div className="alert alert-error" role="alert"><CircleAlert aria-hidden="true" /> {error}</div>}
      {state.ok && !error && <div className="alert alert-ok" role="status"><CircleCheck aria-hidden="true" /> {state.message}</div>}
      <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={saving}>{saving ? "Salvando..." : c ? "Salvar empresa" : "Adicionar empresa"}</button>
    </form>
  );
}
