"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { centsToInput } from "@/lib/format";
import type { City } from "@/lib/delivery";

/** Cidades atendidas e a taxa de cada uma. */
export function CityFees({ cities }: { cities: City[] }) {
  const [rows, setRows] = useState(() => cities.map((c, i) => ({ id: i, name: c.name, fee: centsToInput(c.fee) })));
  const [next, setNext] = useState(cities.length);
  return (
    <div className="field">
      <span>Cidades e taxa de entrega <em>(a primeira com 0,00 aparece no topo do site)</em></span>
      {rows.map((r) => (
        <div key={r.id} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 110px 44px", gap: 8 }}>
          <input name="cityName" defaultValue={r.name} aria-label="Cidade" placeholder="Cidade" maxLength={80} />
          <input name="cityFee" defaultValue={r.fee} aria-label={`Taxa de ${r.name || "entrega"} em reais`} inputMode="decimal" placeholder="combinar" />
          <button type="button" className="icon-btn" style={{ color: "var(--ink-2)" }} aria-label={`Remover ${r.name || "cidade"}`} onClick={() => setRows((x) => x.filter((y) => y.id !== r.id))}>
            <X aria-hidden="true" />
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-outline btn-sm" style={{ justifySelf: "start" }} onClick={() => { setRows((x) => [...x, { id: next, name: "", fee: "" }]); setNext(next + 1); }}>
        <Plus aria-hidden="true" /> Adicionar cidade
      </button>
      <small>0,00 = grátis. Vazio = frete a combinar pelo WhatsApp.</small>
    </div>
  );
}
