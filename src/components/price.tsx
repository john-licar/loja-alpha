import { money } from "@/lib/format";

/** Preço com os centavos separados, para o celular mostrá-los pequenos no alto (celular.css). */
export function Price({ cents }: { cents: number }) {
  const [whole, dec] = money(cents).split(",");
  return (
    <strong className="num price">
      {whole}
      <span className="cents"><i>,</i>{dec}</span>
    </strong>
  );
}
