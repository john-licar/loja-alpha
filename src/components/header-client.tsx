"use client";

import Link from "@/components/link";
import { useEffect, useRef, useState } from "react";
import { CircleCheck, ShoppingCart, X } from "lucide-react";
import { useCart } from "./cart";
import { ProductImage } from "./product-image";
import { money } from "@/lib/format";
import { choiceText } from "@/lib/options";
import { computeTotals, type PricingRules } from "@/lib/pricing";

export function CartButton() {
  const { count, ready } = useCart();
  const [bump, setBump] = useState(false);
  const prev = useRef(count);

  useEffect(() => {
    if (ready && count > prev.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 450);
      prev.current = count;
      return () => clearTimeout(t);
    }
    prev.current = count;
  }, [count, ready]);

  return (
    <Link href="/carrinho" className="icon-btn" aria-label={`Carrinho, ${count} ${count === 1 ? "item" : "itens"}`}>
      <ShoppingCart aria-hidden="true" />
      {ready && count > 0 && <span className={`cart-badge num${bump ? " bump" : ""}`}>{count > 99 ? "99+" : count}</span>}
    </Link>
  );
}

export function MiniCart({ rules }: { rules: PricingRules }) {
  const { sheetOpen, closeSheet, lastAdded, subtotal, count } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!sheetOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeSheet();
    window.addEventListener("keydown", onKey);
    const t = setTimeout(closeSheet, 7000);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [sheetOpen, closeSheet]);

  if (!sheetOpen || !lastAdded) return null;
  const t = computeTotals(subtotal, rules);

  return (
    <>
      <div className="sheet-backdrop" onClick={closeSheet} />
      <div className="sheet" role="dialog" aria-modal="false" aria-label="Produto adicionado ao carrinho">
        <div className="sheet-head">
          <p>
            <CircleCheck aria-hidden="true" /> Adicionado ao carrinho
          </p>
          <button ref={closeRef} className="icon-btn" style={{ color: "var(--ink-2)", width: 36, height: 36 }} onClick={closeSheet} aria-label="Fechar">
            <X aria-hidden="true" style={{ width: 20, height: 20 }} />
          </button>
        </div>
        <div className="sheet-item">
          <div className="line-img">
            <ProductImage src={lastAdded.image} alt={lastAdded.name} />
          </div>
          <div>
            <div className="line-name">{lastAdded.name}</div>
            {choiceText(lastAdded) && <div className="line-opt">{choiceText(lastAdded)}</div>}
            <div className="muted num" style={{ fontSize: 14 }}>
              {lastAdded.qty} × {money(lastAdded.price)}
            </div>
          </div>
        </div>
        <div className="sheet-foot">
          <div className="sum-row">
            <span>
              Subtotal ({count} {count === 1 ? "item" : "itens"})
            </span>
            <strong className="num">{money(subtotal)}</strong>
          </div>
          {t.missingForDiscount > 0 && (
            <p className="muted" style={{ fontSize: 13 }}>
              Faltam <strong className="num">{money(t.missingForDiscount)}</strong> para ganhar {rules.discountPercent}% de desconto.
            </p>
          )}
          {t.missingForFreeShipping > 0 && (
            <p className="muted" style={{ fontSize: 13 }}>
              Faltam <strong className="num">{money(t.missingForFreeShipping)}</strong> para a entrega grátis.
            </p>
          )}
          <Link href="/carrinho" className="btn btn-primary btn-block" onClick={closeSheet}>
            Ver carrinho e finalizar
          </Link>
          <button className="btn btn-ghost btn-block" onClick={closeSheet}>
            Continuar comprando
          </button>
        </div>
      </div>
    </>
  );
}
