"use client";

import { useEffect } from "react";

let last = { key: "", at: 0 };

/** Avisa a loja que um produto foi aberto ou foi para o carrinho. Não identifica o visitante. */
export function track(id: number, tipo: "view" | "cart") {
  // O mesmo aviso repetido em seguida (recarga do React, clique duplo) conta uma vez.
  const key = `${tipo}:${id}`;
  if (last.key === key && Date.now() - last.at < 1500) return;
  last = { key, at: Date.now() };
  try {
    navigator.sendBeacon("/api/visita", JSON.stringify({ id, tipo }));
  } catch {}
}

export function TrackView({ id }: { id: number }) {
  useEffect(() => track(id, "view"), [id]);
  return null;
}
