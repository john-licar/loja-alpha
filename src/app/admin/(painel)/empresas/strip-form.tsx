"use client";

import { startTransition, useActionState, useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useBusy } from "@/components/loading";
import { CompanyStrip } from "@/components/company-strip";
import { SPEED_LABELS, STRIP_STYLES, stripSpeed, stripStyle, type Company, type StripSpeed, type StripStyle } from "@/lib/empresas";
import { saveStrip, type FormState } from "../../actions";

/** Modelo, velocidade e textos da faixa, com a prévia mudando na hora. */
export function StripForm({ s, items }: { s: { on: boolean; title: string; text: string; style: string; speed: string }; items: Company[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveStrip, {});
  useBusy(pending, "Salvando a faixa");
  const [style, setStyle] = useState(stripStyle(s.style));
  const [speed, setSpeed] = useState(stripSpeed(s.speed));
  const [title, setTitle] = useState(s.title);
  const [text, setText] = useState(s.text);
  return (
    <section className="panel">
      <div className="panel-head"><h2>Aparência</h2></div>
      <form className="panel-body form" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }}>
        <fieldset className="co-models">
          <legend>Modelo</legend>
          {(Object.keys(STRIP_STYLES) as StripStyle[]).map((k) => (
            <label key={k}>
              <input type="radio" name="style" value={k} checked={style === k} onChange={() => setStyle(k)} />
              <span><strong>{STRIP_STYLES[k].label}</strong>{STRIP_STYLES[k].hint}</span>
            </label>
          ))}
        </fieldset>
        <div className="field">
          <span>Velocidade</span>
          <div className="seg" role="radiogroup" aria-label="Velocidade" style={{ justifySelf: "start" }}>
            {(Object.keys(SPEED_LABELS) as StripSpeed[]).map((k) => (
              <label key={k}><input type="radio" name="speed" value={k} checked={speed === k} onChange={() => setSpeed(k)} /><span>{SPEED_LABELS[k]}</span></label>
            ))}
          </div>
        </div>
        <div className="form-row">
          <label className="field"><span>Título</span><input name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={70} required /></label>
          <label className="field"><span>Texto de apoio <em>(opcional)</em></span><input name="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={120} /></label>
        </div>
        <label className="check"><input type="checkbox" name="on" defaultChecked={s.on} /> Mostrar a faixa na loja</label>
        {items.length > 0 && (
          <div className="co-preview">
            <small className="muted">Prévia</small>
            <CompanyStrip key={style} title={title || "Título"} text={text} style={style} speed={speed} items={items} />
          </div>
        )}
        {state.error && <div className="alert alert-error" role="alert"><CircleAlert aria-hidden="true" /> {state.error}</div>}
        {state.ok && <div className="alert alert-ok" role="status"><CircleCheck aria-hidden="true" /> {state.message}</div>}
        <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={pending}>{pending ? "Salvando..." : "Salvar aparência"}</button>
      </form>
    </section>
  );
}
