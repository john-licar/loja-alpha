"use client";

/** Select que salva sozinho ao mudar (envia o form em volta). */
export function AutoSubmitSelect({
  name,
  defaultValue,
  label,
  children,
}: {
  name: string;
  defaultValue: string | number;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <select name={name} defaultValue={defaultValue} aria-label={label} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
      {children}
    </select>
  );
}
