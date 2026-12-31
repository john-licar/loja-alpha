import type { Metadata } from "next";
import Link from "@/components/link";
import { ChevronRight, LayoutGrid } from "lucide-react";
import { prisma } from "@/lib/db";
import { categoryIcon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Categorias" };

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    orderBy: { position: "asc" },
    include: { _count: { select: { products: { where: { active: true } } } } },
  });

  return (
    <div className="page-narrow">
      <div className="page-intro"><h1>Categorias</h1></div>
      <ul className="panel cat-list">
        {categories.map((c) => {
          const Icon = categoryIcon(c.slug);
          const n = c._count.products;
          return (
            <li key={c.id}>
              <Link href={`/busca?categoria=${c.slug}`}>
                <Icon aria-hidden="true" />
                <strong>{c.name}</strong>
                <span className="num">{n} {n === 1 ? "produto" : "produtos"}</span>
                <ChevronRight aria-hidden="true" />
              </Link>
            </li>
          );
        })}
        <li>
          <Link href="/busca">
            <LayoutGrid aria-hidden="true" />
            <strong>Todos os produtos</strong>
            <span />
            <ChevronRight aria-hidden="true" />
          </Link>
        </li>
      </ul>
    </div>
  );
}
