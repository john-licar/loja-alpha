"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useGo } from "./loading";

export function SortSelect({ value }: { value: string }) {
  const go = useGo();
  const path = usePathname();
  const sp = useSearchParams();
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, marginLeft: "auto" }}>
      <span className="muted">Ordenar</span>
      <select
        value={value}
        onChange={(e) => {
          const u = new URLSearchParams(sp.toString());
          if (e.target.value) u.set("ordem", e.target.value);
          else u.delete("ordem");
          go(`${path}?${u.toString()}`);
        }}
      >
        <option value="">Mais relevantes</option>
        <option value="menor">Menor preço</option>
        <option value="maior">Maior preço</option>
        <option value="recentes">Mais recentes</option>
      </select>
    </label>
  );
}
