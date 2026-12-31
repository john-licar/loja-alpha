/** Roda uma vez quando a loja liga: começa a puxar os produtos da planilha. */
export async function register() {
  // O import precisa ficar dentro deste if, para não entrar na versão "edge".
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.NEXT_PHASE === "phase-production-build") return;
    const { startSheetSync } = await import("./lib/planilha");
    startSheetSync();
  }
}
