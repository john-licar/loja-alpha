"use client";

import { Minus, Plus } from "lucide-react";

export function QtyStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  small,
  label = "Quantidade",
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (n: number) => void;
  small?: boolean;
  label?: string;
}) {
  return (
    <div className={`qty${small ? " sm" : ""}`} role="group" aria-label={label}>
      <button type="button" aria-label="Diminuir" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Minus aria-hidden="true" />
      </button>
      <output className="num" aria-live="polite">
        {value}
      </output>
      <button type="button" aria-label="Aumentar" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        <Plus aria-hidden="true" />
      </button>
    </div>
  );
}
