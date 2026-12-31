/* Categorias dos lançamentos do Financeiro (usadas no formulário e na conferência do servidor). */
export const ENTRY_CATEGORIES: Record<"OUT" | "IN", string[]> = {
  OUT: ["Material", "Produção", "Entrega", "Contas e aluguel", "Divulgação", "Funcionários", "Impostos e taxas", "Outros"],
  IN: ["Venda fora do site", "Outros"],
};

/** Entrada que conta como venda da loja; as outras só entram no resultado. */
export const SALE_CATEGORY = "Venda fora do site";
