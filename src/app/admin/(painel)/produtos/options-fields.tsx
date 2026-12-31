"use client";

import { useRef, useState } from "react";
import { ImagePlus, Plus, X } from "lucide-react";
import type { Product } from "@prisma/client";
import { PREVIEWS, parseColors, parseSizes } from "@/lib/options";

type Row = { key: string; name: string; hex: string; image: string; preview: string; available: boolean };

const QUICK: [string, string][] = [
  ["Branca", "#ffffff"],
  ["Preta", "#161514"],
  ["Azul", "#1f5fd0"],
  ["Verde", "#1c8a4b"],
  ["Amarela", "#f6c915"],
  ["Vermelha", "#d3121d"],
  ["Rosa", "#ee7fae"],
];

/** Cores (cada uma com a sua foto), tamanhos e foto do cliente. Os campos vão junto no formulário do produto. */
export function OptionsFields({ product }: { product?: Product }) {
  const seq = useRef(0);
  const newKey = () => `c${seq.current++}`;
  const [rows, setRows] = useState<Row[]>(() => parseColors(product?.colors).map((c) => ({ ...c, key: newKey(), preview: "" })));
  const [askSize, setAskSize] = useState(product?.askSize ?? false);

  const patch = (key: string, p: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const addRow = (name = "", hex = "#cccccc") => setRows((r) => [...r, { key: newKey(), name, hex, image: "", preview: "", available: true }]);
  const unused = QUICK.filter(([n]) => !rows.some((r) => r.name.trim().toLowerCase() === n.toLowerCase()));

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <h2>Cores</h2>
          <span className="muted" style={{ fontSize: 13 }}>O cliente escolhe na loja</span>
        </div>
        <div className="panel-body form">
          {rows.length > 0 && (
            <ul className="color-rows">
              {rows.map((r) => (
                <li key={r.key}>
                  <input type="hidden" name="colorKey" value={r.key} />
                  <input type="hidden" name={`colorImage_${r.key}`} value={r.image} />
                  <label className="color-photo" title="Foto desta cor">
                    {r.preview || r.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.preview || r.image} alt={`Foto da cor ${r.name}`} />
                    ) : (
                      <>
                        <ImagePlus aria-hidden="true" />
                        <span>Foto</span>
                      </>
                    )}
                    <input
                      type="file"
                      name={`colorFile_${r.key}`}
                      accept="image/*"
                      aria-label={`Enviar foto da cor ${r.name || "nova"}`}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        patch(r.key, { preview: f ? URL.createObjectURL(f) : "" });
                      }}
                    />
                  </label>
                  <div className="color-info">
                    <div className="color-name">
                      <input
                        type="color"
                        name={`colorHex_${r.key}`}
                        value={r.hex}
                        aria-label={`Amostra da cor ${r.name || "nova"}`}
                        onChange={(e) => patch(r.key, { hex: e.target.value })}
                      />
                      <input
                        name={`colorName_${r.key}`}
                        value={r.name}
                        maxLength={30}
                        required
                        placeholder="Nome da cor"
                        aria-label="Nome da cor"
                        onChange={(e) => patch(r.key, { name: e.target.value })}
                      />
                    </div>
                    <label className="check">
                      <input
                        type="checkbox"
                        name={`colorOn_${r.key}`}
                        checked={r.available}
                        onChange={(e) => patch(r.key, { available: e.target.checked })}
                      />{" "}
                      Disponível
                    </label>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remover cor ${r.name}`} onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))}>
                    <X aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="quick-colors">
            {unused.map(([name, hex]) => (
              <button key={name} type="button" className="pill" onClick={() => addRow(name, hex)}>
                <i style={{ background: hex }} aria-hidden="true" /> {name}
              </button>
            ))}
            <button type="button" className="pill" onClick={() => addRow()}>
              <Plus aria-hidden="true" /> Outra cor
            </button>
          </div>
          <small className="muted">Toque na cor para adicionar e depois envie a foto dela. Sem cores, o produto é vendido normalmente.</small>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Tamanho e personalização</h2>
        </div>
        <div className="panel-body form">
          <label className="field">
            <span>Tamanhos <em>(opcional, separados por vírgula)</em></span>
            <input name="sizes" defaultValue={parseSizes(product?.sizes).join(", ")} disabled={askSize} placeholder="Ex.: 325 ml, 500 ml" />
            <small>Todos os tamanhos têm o mesmo preço. Se o preço mudar, cadastre outro produto.</small>
          </label>
          <label className="check">
            <input type="checkbox" name="askSize" checked={askSize} onChange={(e) => setAskSize(e.target.checked)} /> O cliente escreve a medida (ex.: adesivo sob medida)
          </label>
          <label className="field">
            <span>Pedir um texto ao cliente <em>(opcional)</em></span>
            <input name="askText" defaultValue={product?.askText ?? ""} maxLength={60} placeholder="Ex.: Nome para a plaquinha" />
            <small>Escreva a pergunta que aparece para o cliente. Vazio = não pergunta.</small>
          </label>
          <label className="field">
            <span>Arte editável na foto</span>
            <select name="preview" defaultValue={product?.preview ?? ""}>
              <option value="">Não, só a pergunta acima</option>
              {Object.entries(PREVIEWS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <small>O cliente escreve e vê o produto pronto na hora. Precisa da pergunta acima preenchida.</small>
          </label>
          <label className="check">
            <input type="checkbox" name="askPhoto" defaultChecked={product?.askPhoto ?? false} /> O cliente pode enviar uma foto
          </label>
        </div>
      </section>
    </>
  );
}
