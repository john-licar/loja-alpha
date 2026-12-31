"use client";

import { createContext, useContext, useMemo, useState } from "react";

type Ctx = { color: string; setColor: (name: string) => void };
const ChoiceCtx = createContext<Ctx>({ color: "", setColor: () => {} });

/** Liga a cor escolhida no bloco de compra à foto da galeria. */
export function ProductChoice({ children }: { children: React.ReactNode }) {
  const [color, setColor] = useState("");
  const value = useMemo(() => ({ color, setColor }), [color]);
  return <ChoiceCtx.Provider value={value}>{children}</ChoiceCtx.Provider>;
}

export const useProductChoice = () => useContext(ChoiceCtx);
