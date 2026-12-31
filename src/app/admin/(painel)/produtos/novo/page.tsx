import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { ProductForm } from "../product-form";

export default async function NewProduct() {
  const categories = await prisma.category.findMany({ orderBy: { position: "asc" } });
  return (
    <>
      <div className="adm-head">
        <div>
          <Link href="/admin/produtos" className="muted" style={{ fontSize: 14, display: "inline-flex", gap: 4, alignItems: "center" }}>
            <ArrowLeft aria-hidden="true" style={{ width: 16, height: 16 }} /> Produtos
          </Link>
          <h1>Novo produto</h1>
        </div>
      </div>
      <ProductForm categories={categories} />
    </>
  );
}
