"use client";

import { useActionState, useEffect, useRef } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import type { Ad } from "@prisma/client";
import { useBusy } from "@/components/loading";
import { useImageForm } from "@/components/use-image-form";
import { saveAd, type FormState } from "../../actions";

export function AdForm({ ad }: { ad?: Ad }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAd, {});
  const { submit, preparing, imageError } = useImageForm(action, 2000);
  const saving = pending || preparing;
  const error = imageError || state.error;
  useBusy(saving, "Salvando anúncio");
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && !ad) ref.current?.reset();
  }, [state, ad]);

  return (
    <form
      ref={ref}
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
    >
      {ad && <input type="hidden" name="id" value={ad.id} />}
      <div className="form-row">
        <label className="field">
          <span>Título</span>
          <input name="title" defaultValue={ad?.title} placeholder="Ex.: Volta às aulas" maxLength={60} required />
        </label>
        <label className="field">
          <span>Texto de apoio <em>(opcional)</em></span>
          <input name="subtitle" defaultValue={ad?.subtitle} placeholder="Ex.: Etiquetas e adesivos com o nome da criança" maxLength={120} />
        </label>
      </div>
      <div className="form-row">
        <label className="field">
          <span>Texto do botão</span>
          <input name="cta" defaultValue={ad?.cta ?? "Ver mais"} maxLength={30} />
        </label>
        <label className="field">
          <span>Link do botão</span>
          <input name="link" defaultValue={ad?.link ?? "/busca"} placeholder="/busca?categoria=adesivos" />
        </label>
      </div>
      <div className="form-row">
        <label className="field">
          <span>Imagem de fundo <em>(opcional, horizontal, ex.: 1600 × 600)</em></span>
          <input type="file" name="imageFile" accept="image/*" />
        </label>
        <label className="field">
          <span>Ordem</span>
          <input name="position" type="number" defaultValue={ad?.position ?? 0} />
        </label>
      </div>
      {ad?.image && (
        <div style={{ display: "grid", gap: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ad.image} alt="Imagem atual" style={{ borderRadius: 8, maxHeight: 140, objectFit: "cover", width: "100%" }} />
          <label className="check"><input type="checkbox" name="removeImage" /> Remover imagem</label>
        </div>
      )}
      <label className="check"><input type="checkbox" name="active" defaultChecked={ad?.active ?? true} /> Mostrar na loja</label>
      {error && <div className="alert alert-error" role="alert"><CircleAlert aria-hidden="true" /> {error}</div>}
      {state.ok && !error && <div className="alert alert-ok" role="status"><CircleCheck aria-hidden="true" /> {state.message}</div>}
      <button className="btn btn-primary" style={{ justifySelf: "start" }} disabled={saving}>
        {saving ? "Salvando..." : ad ? "Salvar anúncio" : "Criar anúncio"}
      </button>
    </form>
  );
}
