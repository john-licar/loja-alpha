"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { House, Menu, Package, ShoppingCart, Store, Tag, X } from "lucide-react";
import { InstagramIcon } from "./icons";
import { AnaAvatar, openAna } from "./ana-link";
import { MENU_EVENT } from "./mobile-nav";

export function MobileMenu({
  categories,
  instagram,
}: {
  categories: { name: string; slug: string }[];
  instagram: string;
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  useEffect(() => setOpen(false), [path]);
  // O botão "Mais" da barra de baixo abre este menu por evento.
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(MENU_EVENT, onOpen);
    return () => window.removeEventListener(MENU_EVENT, onOpen);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button className="icon-btn only-mobile" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu aria-hidden="true" />
      </button>
      {open && (
        <>
          <div className="drawer-backdrop" onClick={() => setOpen(false)} />
          <div className="drawer" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="drawer-head">
              <span className="brand-name">
                Alpha<b>Store</b>
              </span>
              <button className="icon-btn" aria-label="Fechar menu" onClick={() => setOpen(false)}>
                <X aria-hidden="true" />
              </button>
            </div>
            <nav>
              <Link href="/">
                <House aria-hidden="true" /> Início
              </Link>
              <Link href="/compras">
                <Package aria-hidden="true" /> Minhas compras
              </Link>
              <Link href="/busca">
                <Store aria-hidden="true" /> Todos os produtos
              </Link>
              <Link href="/busca?tipo=parceiros">
                <Tag aria-hidden="true" /> Ofertas de parceiros
              </Link>
              <Link href="/carrinho">
                <ShoppingCart aria-hidden="true" /> Carrinho
              </Link>
              <hr />
              <div className="drawer-label">Categorias</div>
              {categories.map((c) => (
                <Link key={c.slug} href={`/busca?categoria=${c.slug}`}>
                  {c.name}
                </Link>
              ))}
              <hr />
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openAna();
                }}
              >
                <AnaAvatar size={24} /> Falar com a Ana
              </button>
              <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener">
                <InstagramIcon width={20} height={20} /> @{instagram}
              </a>
            </nav>
          </div>
        </>
      )}
    </>
  );
}
