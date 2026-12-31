"use client";

import { useEffect, useState } from "react";

/** Botão de submit que pede um segundo clique para confirmar ações destrutivas. */
export function ConfirmButton({
  children,
  className = "btn btn-ghost btn-sm",
  confirmLabel = "Confirmar",
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  confirmLabel?: string;
  ariaLabel?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  // As chaves são diferentes de propósito: com o mesmo elemento, o primeiro clique já enviava o formulário.
  if (!armed) {
    return (
      <button key="ask" type="button" className={className} aria-label={ariaLabel} onClick={() => setArmed(true)}>
        {children}
      </button>
    );
  }
  return (
    <button key="confirm" type="submit" className={className.replace("btn-ghost", "btn-primary").replace("btn-outline", "btn-primary")} autoFocus>
      {confirmLabel}
    </button>
  );
}
