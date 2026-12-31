import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * Link da loja, sem pré-carregamento.
 * As páginas são montadas no servidor a cada acesso; pré-carregar os ~40 links visíveis
 * fazia cada visitante pesar como dezenas e travava a loja com poucas pessoas ao mesmo tempo.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
