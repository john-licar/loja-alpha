"use client";

import Link from "@/components/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { House, LayoutGrid, Menu, ShoppingCart, Tag } from "lucide-react";
import { useCart } from "./cart";

export const MENU_EVENT = "alphastore:menu";

/** Barra fixa no rodapé do celular. "Mais" abre o menu lateral (mobile-menu.tsx). */
export function BottomNav() {
  const path = usePathname();
  const offers = useSearchParams().get("tipo") === "ofertas";
  const { count } = useCart();
  // O número só entra depois de a página montar: antes disso ele difere do que veio do servidor.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const on = (yes: boolean) => (yes ? ("page" as const) : undefined);

  return (
    <nav className="m-nav" aria-label="Principal">
      <Link href="/" aria-current={on(path === "/")}><House aria-hidden="true" /> Início</Link>
      <Link href="/categorias" aria-current={on(path === "/categorias")}><LayoutGrid aria-hidden="true" /> Categorias</Link>
      <Link href="/carrinho" aria-current={on(path === "/carrinho")}>
        <ShoppingCart aria-hidden="true" /> Carrinho
        {mounted && count > 0 && <span className="m-badge num"><span className="sr-only">, itens: </span>{count > 99 ? "99+" : count}</span>}
      </Link>
      <Link href="/busca?tipo=ofertas" aria-current={on(path === "/busca" && offers)}><Tag aria-hidden="true" /> Ofertas</Link>
      <button type="button" onClick={() => window.dispatchEvent(new Event(MENU_EVENT))}><Menu aria-hidden="true" /> Mais</button>
    </nav>
  );
}

/** Abas de categoria do cabeçalho, no celular: só na página inicial e na lista de produtos. */
export function CategoryTabs({ categories }: { categories: { name: string; slug: string }[] }) {
  const path = usePathname();
  const current = useSearchParams().get("categoria") ?? "";
  const box = useRef<HTMLElement>(null);
  const show = path === "/" || path === "/busca";

  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && box.current) box.current.scrollLeft = el.offsetLeft - (box.current.clientWidth - el.offsetWidth) / 2;
  }, [path, current]);

  if (!show) return null;
  return (
    <nav className="m-tabs" aria-label="Categorias" ref={box}>
      <Link href="/" aria-current={path === "/" ? "page" : undefined}>Tudo</Link>
      {categories.map((c) => (
        <Link key={c.slug} href={`/busca?categoria=${c.slug}`} aria-current={path === "/busca" && current === c.slug ? "page" : undefined}>
          {c.name}
        </Link>
      ))}
    </nav>
  );
}

/** Campo de busca: no celular o espaço é menor, então o texto de exemplo encurta. */
export function SearchInput({ query }: { query: string }) {
  const [text, setText] = useState("Buscar canecas, adesivos, brindes...");
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)");
    const update = () => setText(mq.matches ? "Buscar produtos" : "Buscar canecas, adesivos, brindes...");
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return <input id="q" name="q" type="search" placeholder={text} defaultValue={query} autoComplete="off" />;
}
