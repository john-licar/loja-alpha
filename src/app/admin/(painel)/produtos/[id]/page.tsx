import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { ProductForm } from "../product-form";
import { deleteProduct } from "../../../actions";
import { ConfirmButton } from "../../confirm-button";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const [product, categories] = await Promise.all([
    Number.isInteger(id) ? prisma.product.findUnique({ where: { id } }) : null,
    prisma.category.findMany({ orderBy: { position: "asc" } }),
  ]);
  if (!product) notFound();

  return (
    <>
      <div className="adm-head">
        <div>
          <Link href="/admin/produtos" className="muted" style={{ fontSize: 14, display: "inline-flex", gap: 4, alignItems: "center" }}>
            <ArrowLeft aria-hidden="true" style={{ width: 16, height: 16 }} /> Produtos
          </Link>
          <h1>Editar produto</h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href={`/produto/${product.slug}`} target="_blank" className="btn btn-outline">
            <ExternalLink aria-hidden="true" /> Ver na loja
          </Link>
          <form action={deleteProduct}>
            <input type="hidden" name="id" value={product.id} />
            <ConfirmButton className="btn btn-ghost" confirmLabel={product.sheetKey ? "Confirmar" : "Confirmar exclusão"}>
              <Trash2 aria-hidden="true" /> {product.sheetKey ? "Tirar da loja" : "Excluir"}
            </ConfirmButton>
          </form>
        </div>
      </div>
      <ProductForm product={product} categories={categories} />
    </>
  );
}
