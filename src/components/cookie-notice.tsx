"use client";

import Link from "@/components/link";
import { useEffect, useState } from "react";

const KEY = "alphastore.cookies.v1";

/**
 * Aviso de cookies. A loja só guarda o essencial (carrinho, dados de entrega, conversa com a Ana),
 * por isso o aviso informa e não pede aceite. Se entrar Google Analytics, pixel ou parecido,
 * ele precisa virar um pedido de consentimento, com a opção de recusar, antes de carregar o rastreador.
 */
export function CookieNotice() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      setShow(!localStorage.getItem(KEY));
    } catch {
      setShow(true);
    }
  }, []);

  if (!show) return null;
  return (
    <section className="cookie" aria-label="Aviso de cookies">
      <p>
        Guardamos no seu aparelho só o necessário para a loja funcionar, como o carrinho e o endereço de entrega.{" "}
        <Link href="/privacidade">Privacidade e cookies</Link>
      </p>
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => {
          setShow(false);
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
        }}
      >
        Entendi
      </button>
    </section>
  );
}
