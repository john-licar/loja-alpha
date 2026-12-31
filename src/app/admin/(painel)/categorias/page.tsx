import { Trash2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { deleteCategory } from "../../actions";
import { ConfirmButton } from "../confirm-button";
import { CategoryForm } from "./category-form";

export default async function CategoriesAdmin() {
  const cats = await prisma.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Categorias</h1>
          <p>A ordem define como aparecem no menu e na página inicial.</p>
        </div>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Nova categoria</h2>
        </div>
        <div className="panel-body">
          <CategoryForm />
        </div>
      </section>
      <section className="panel">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nome e ordem</th>
                <th>Produtos</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {cats.map((c) => (
                <tr key={c.id}>
                  <td>
                    <CategoryForm category={c} />
                  </td>
                  <td className="num">{c._count.products}</td>
                  <td>
                    <form action={deleteCategory} className="actions">
                      <input type="hidden" name="id" value={c.id} />
                      <ConfirmButton ariaLabel={`Excluir ${c.name}`} confirmLabel="Excluir?">
                        <Trash2 aria-hidden="true" />
                      </ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {cats.length === 0 && <p className="panel-body muted">Nenhuma categoria ainda.</p>}
      </section>
      <p className="muted" style={{ fontSize: 13 }}>Ao excluir uma categoria, os produtos dela continuam cadastrados, só ficam sem categoria.</p>
    </>
  );
}
