"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { CircleAlert, ImagePlus, Link2, Store, X } from "lucide-react";
import type { Category, Product } from "@prisma/client";
import { useBusy } from "@/components/loading";
import { useImageForm } from "@/components/use-image-form";
import { saveProduct, type FormState } from "../../actions";
import { centsToInput, parseImages } from "@/lib/format";
import { OptionsFields } from "./options-fields";

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, {});
  useBusy(pending, "Salvando produto");
  const [kind, setKind] = useState(product?.kind ?? "OWN");
  const [images, setImages] = useState<string[]>(product ? parseImages(product.images) : []);
  const [previews, setPreviews] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const { submit, preparing, imageError } = useImageForm(action, 1600);
  const error = imageError || state.error;
  const fileRef = useRef<HTMLInputElement>(null);
  const sheet = !!product?.sheetKey; // preço e estoque vêm da planilha

  function onFiles(list: FileList | null) {
    if (!list) return;
    setPreviews(Array.from(list).map((f) => URL.createObjectURL(f)));
  }

  return (
    <form
      className="adm-form"
      onSubmit={(e) => {
        // envio manual: evita que o React limpe o formulário quando há erro
        e.preventDefault();
        submit(e.currentTarget);
      }}
    >
      {product && <input type="hidden" name="id" value={product.id} />}
      {images.map((src) => (
        <input key={src} type="hidden" name="keepImage" value={src} />
      ))}

      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2>Informações</h2>
          </div>
          <div className="panel-body form">
            <div className="field" hidden={sheet}>
              <span>Tipo de produto</span>
              <div className="seg" role="radiogroup">
                <label>
                  <input type="radio" name="kind" value="OWN" checked={kind === "OWN"} onChange={() => setKind("OWN")} />
                  <span><Store aria-hidden="true" /> Próprio (vendo pela loja)</span>
                </label>
                <label>
                  <input type="radio" name="kind" value="AFFILIATE" checked={kind === "AFFILIATE"} onChange={() => setKind("AFFILIATE")} />
                  <span><Link2 aria-hidden="true" /> Afiliado (link externo)</span>
                </label>
              </div>
            </div>
            <label className="field">
              <span>Nome do produto</span>
              <input name="name" defaultValue={product?.name} required placeholder="Ex.: Caneca personalizada com foto 325 ml" />
            </label>
            <label className="field">
              <span>Descrição <em>(opcional)</em></span>
              <textarea name="description" defaultValue={product?.description} rows={6} placeholder="Material, medidas, prazo de produção, como personalizar..." />
            </label>
          </div>
        </section>

        {kind === "AFFILIATE" && (
          <section className="panel">
            <div className="panel-head">
              <h2>Link de afiliado</h2>
            </div>
            <div className="panel-body form">
              <div className="form-row">
                <label className="field">
                  <span>Loja</span>
                  <select name="affiliateStore" defaultValue={product?.affiliateStore ?? "AMAZON"}>
                    <option value="AMAZON">Amazon</option>
                    <option value="MERCADO_LIVRE">Mercado Livre</option>
                    <option value="SHOPEE">Shopee</option>
                    <option value="OUTRO">Outra loja</option>
                  </select>
                </label>
                <label className="field">
                  <span>Link de afiliado</span>
                  <input name="affiliateUrl" type="url" defaultValue={product?.affiliateUrl ?? ""} placeholder="https://amzn.to/..." />
                </label>
              </div>
              <small className="muted">Use o link gerado no painel de afiliados da loja (com a sua tag). O cliente compra no site da loja parceira e cada clique é contado aqui.</small>
            </div>
          </section>
        )}

        <section className="panel">
          <div className="panel-head">
            <h2>Fotos</h2>
            <span className="muted" style={{ fontSize: 13 }}>A primeira é a capa</span>
          </div>
          <div className="panel-body form">
            {(images.length > 0 || previews.length > 0) && (
              <div className="imgs">
                {images.map((src, i) => (
                  <div className="img-tile" key={src}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" />
                    {i === 0 && <span className="first">Capa</span>}
                    <button type="button" aria-label="Remover foto" onClick={() => setImages((x) => x.filter((s) => s !== src))}>
                      <X aria-hidden="true" />
                    </button>
                  </div>
                ))}
                {previews.map((src) => (
                  <div className="img-tile" key={src} style={{ opacity: 0.75 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" />
                    <span className="first" style={{ background: "var(--green)" }}>Nova</span>
                  </div>
                ))}
              </div>
            )}
            <label
              className={`drop${over ? " over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                if (fileRef.current && e.dataTransfer.files.length) {
                  fileRef.current.files = e.dataTransfer.files;
                  onFiles(e.dataTransfer.files);
                }
              }}
            >
              <ImagePlus aria-hidden="true" />
              <strong>Enviar fotos</strong>
              <span>Toque para escolher ou arraste aqui. JPG, PNG ou WEBP; as grandes são reduzidas sozinhas.</span>
              <input ref={fileRef} type="file" name="files" accept="image/*" multiple onChange={(e) => onFiles(e.target.files)} />
            </label>
            <label className="field">
              <span>Ou cole links de imagens <em>(um por linha)</em></span>
              <textarea name="imageUrls" rows={2} placeholder="https://..." style={{ minHeight: 64 }} />
            </label>
          </div>
        </section>

        {kind === "OWN" && <OptionsFields product={product} />}
      </div>

      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2>Preço</h2>
          </div>
          <div className="panel-body form">
            <label className="field">
              <span>Preço (R$)</span>
              <input name="price" inputMode="decimal" defaultValue={centsToInput(product?.price)} required placeholder="34,90" readOnly={sheet} />
              {sheet && <small>Vem da planilha. Mude o preço lá.</small>}
            </label>
            <label className="field">
              <span>Preço antigo <em>(opcional)</em></span>
              <input name="comparePrice" inputMode="decimal" defaultValue={centsToInput(product?.comparePrice)} placeholder="39,90" />
              <small>Aparece riscado, com a % de desconto.</small>
            </label>
            {kind === "OWN" && (
              <label className="field">
                <span>Estoque <em>(opcional)</em></span>
                <input name="stock" type="number" min={0} defaultValue={product?.stock ?? ""} placeholder="Vazio = sob encomenda" readOnly={sheet} />
                <small>{sheet ? "Vem da planilha. Mude o estoque lá." : "Deixe vazio para produtos feitos sob encomenda."}</small>
              </label>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Organização</h2>
          </div>
          <div className="panel-body form">
            <label className="field">
              <span>Categoria</span>
              <select name="categoryId" defaultValue={product?.categoryId ?? ""}>
                <option value="">Sem categoria</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" name="active" defaultChecked={product?.active ?? true} /> Visível na loja
            </label>
            <label className="check">
              <input type="checkbox" name="featured" defaultChecked={product?.featured ?? false} /> Mostrar nos destaques
            </label>
          </div>
        </section>

        {error && (
          <div className="alert alert-error" role="alert">
            <CircleAlert aria-hidden="true" /> {error}
          </div>
        )}
        <div style={{ display: "grid", gap: 8 }}>
          <button className="btn btn-primary btn-lg" disabled={pending || preparing}>
            {pending || preparing ? "Salvando..." : product ? "Salvar alterações" : "Cadastrar produto"}
          </button>
          <Link href="/admin/produtos" className="btn btn-ghost">Cancelar</Link>
        </div>
      </div>
    </form>
  );
}
