"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { rememberOrder } from "@/app/actions/pedido";
import { LAST_ORDER } from "@/lib/pedido-types";

/** Traz para a lista o pedido que a versão anterior da loja guardou neste navegador. */
export function MigrateLast({ known }: { known: string[] }) {
  const router = useRouter();
  useEffect(() => {
    (async () => {
      try {
        const token = JSON.parse(localStorage.getItem(LAST_ORDER) ?? "null")?.token;
        if (!token) return;
        if (!known.includes(token)) {
          await rememberOrder(token);
          router.refresh();
        }
        localStorage.removeItem(LAST_ORDER);
      } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}