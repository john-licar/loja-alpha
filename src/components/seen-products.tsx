"use client";

import { useEffect } from "react";
import { SEEN_COOKIE } from "@/lib/rodizio";

/** Anota o que esta página mostrou, para a próxima mostrar outros produtos. Some ao fechar o navegador. */
export function SeenProducts({ ids }: { ids: number[] }) {
  const v = ids.join(".");
  useEffect(() => {
    document.cookie = `${SEEN_COOKIE}=${v}; path=/; samesite=lax`;
  }, [v]);
  return null;
}
