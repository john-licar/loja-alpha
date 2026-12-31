import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { logout } from "../actions";
import { AdminNav } from "./nav";

export const metadata: Metadata = { title: "Painel", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const newOrders = await prisma.order.count({ where: { status: "NOVO" } });
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link href="/admin" className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" width={36} height={36} />
          <span className="brand-name" style={{ fontSize: 18 }}>
            Alpha<b>Store</b>
          </span>
        </Link>
        <AdminNav newOrders={newOrders} />
        <div className="adm-side-foot">
          <Link href="/" target="_blank" className="adm-nav-link" style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", color: "var(--on-black-muted)", textDecoration: "none" }}>
            <ExternalLink style={{ width: 19, height: 19 }} aria-hidden="true" />
            <span className="lbl">Ver loja</span>
          </Link>
          <form action={logout}>
            <button type="submit" aria-label="Sair">
              <LogOut aria-hidden="true" />
              <span className="lbl">Sair</span>
            </button>
          </form>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
