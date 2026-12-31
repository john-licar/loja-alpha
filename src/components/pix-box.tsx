"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { money } from "@/lib/format";
import type { PixInfo } from "@/lib/pix";

/** QR Code e copia e cola do pedido. Quem confirma o recebimento é a loja, olhando a conta. */
export function PixBox({ pix }: { pix: PixInfo }) {
  const [copied, setCopied] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(pix.payload);
    } catch {
      // Sem permissão de área de transferência (loja aberta sem https): copia pela seleção.
      field.current?.select();
      if (!document.execCommand("copy")) return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="pix">
      <p className="pix-total">
        Pague com Pix <strong className="num">{money(pix.total)}</strong>
      </p>
      <svg className="pix-qr" viewBox={`0 0 ${pix.qr.size} ${pix.qr.size}`} shapeRendering="crispEdges" role="img" aria-label="QR Code do Pix">
        <rect width="100%" height="100%" fill="#fff" />
        <path d={pix.qr.d} fill="#000" />
      </svg>
      <p>Aponte a câmera do app do seu banco ou use o Pix copia e cola:</p>
      <textarea ref={field} readOnly rows={2} value={pix.payload} aria-label="Pix copia e cola" onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn btn-primary btn-block" onClick={copy}>
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        <span aria-live="polite">{copied ? "Código copiado" : "Copiar código Pix"}</span>
      </button>
    </div>
  );
}
