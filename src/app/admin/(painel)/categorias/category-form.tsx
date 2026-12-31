"use client";

import { useActionState, useEffect, useRef } from "react";
import type { Category } from "@prisma/client";
import { saveCategory, type FormState } from "../../actions";

export function CategoryForm({ category }: { category?: Category }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategory, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && !category) ref.current?.reset();
  }, [state, category]);

  return (
    <form ref={ref} action={action} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {category && <input type="hidden" name="id" value={category.id} />}
      <input
        name="name"
        defaultValue={category?.name}
        placeholder="Ex.: Quadros decorativos"
        aria-label="Nome da categoria"
        required
        style={{ height: 38, border: "1px solid var(--line-strong)", borderRadius: 8, padding: "0 10px", font: "inherit", minWidth: 200, flex: 1 }}
      />
      {category && (
        <input
          name="position"
          type="number"
          defaultValue={category.position}
          aria-label="Ordem"
          title="Ordem"
          style={{ height: 38, width: 70, border: "1px solid var(--line-strong)", borderRadius: 8, padding: "0 8px", font: "inherit" }}
        />
      )}
      <button className={`btn btn-sm ${category ? "btn-outline" : "btn-primary"}`} disabled={pending}>
        {pending ? "Salvando..." : category ? "Salvar" : "Adicionar"}
      </button>
      {state.error && <small style={{ color: "var(--red-press)", width: "100%" }}>{state.error}</small>}
      {state.ok && <small style={{ color: "var(--green)" }}>{state.message}</small>}
    </form>
  );
}
