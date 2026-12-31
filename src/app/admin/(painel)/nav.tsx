"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, ChartNoAxesColumn, FolderTree, LayoutDashboard, Megaphone, Package, Receipt, Settings, TicketPercent, Wallet } from "lucide-react";

export function AdminNav({ newOrders }: { newOrders: number }) {
  const path = usePathname();
  const items = [
    { href: "/admin", label: "Resumo", icon: LayoutDashboard, exact: true },
    { href: "/admin/pedidos", label: "Pedidos", icon: Receipt, badge: newOrders },
    { href: "/admin/financeiro", label: "Financeiro", icon: Wallet },
    { href: "/admin/produtos", label: "Produtos", icon: Package },
    { href: "/admin/anuncios", label: "Anúncios", icon: Megaphone },
    { href: "/admin/empresas", label: "Empresas", icon: Building2 },
    { href: "/admin/cupons", label: "Cupons", icon: TicketPercent },
    { href: "/admin/categorias", label: "Categorias", icon: FolderTree },
    { href: "/admin/estatisticas", label: "Estatísticas", icon: ChartNoAxesColumn },
    { href: "/admin/configuracoes", label: "Configurações", icon: Settings },
  ];
  return (
    <nav className="adm-nav" aria-label="Painel">
      {items.map(({ href, label, icon: Icon, exact, badge }) => {
        const active = exact ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            <Icon aria-hidden="true" />
            {label}
            {!!badge && <span className="badge num">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
