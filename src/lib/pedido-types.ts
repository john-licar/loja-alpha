import type { PixInfo } from "./pix";

export type PedidoState = "frete" | "pagar" | "conferindo" | "combinar" | "confirmado" | "producao" | "saiu" | "entregue" | "cancelado";

export type Envio = {
  /** previsão já formatada, ex.: 04/01/2027 */
  due: string;
  carrier: string;
  code: string;
  url: string;
};

export type PedidoView = {
  code: string;
  state: PedidoState;
  paid: boolean;
  pickup: boolean;
  city: string;
  payment: string;
  leadTime: string;
  items: { qty: number; name: string; detail: string; total: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  shippingPending: boolean;
  total: number;
  pix: PixInfo | null;
  /** passou o prazo para pagar */
  late: boolean;
  deadline: string;
  waUrl: string;
  createdOn: string;
  /** dia de cada etapa: pedido, pagamento, produção, envio ou retirada, entrega */
  days: string[];
  envio: Envio;
};

/** Último pedido feito neste aparelho na versão anterior da tela; hoje a lista fica em um cookie (lib/compras). */
export const LAST_ORDER = "alphastore.pedido.v1";

export const WAITING: PedidoState[] = ["frete", "pagar", "conferindo", "combinar"];

/** Quem entrega. "Entrega da loja" não tem rastreio. */
export const OWN_DELIVERY = "Entrega da loja";
export const CARRIERS = [OWN_DELIVERY, "Correios", "Jadlog", "Ônibus ou van", "Outra transportadora"];

export function pedidoWords(v: PedidoView): { title: string; text: string } {
  switch (v.state) {
    case "frete":
      return { title: "Aguardando o valor do frete", text: "A loja vai calcular a entrega para a sua cidade. O valor final e o pagamento aparecem aqui." };
    case "pagar":
      return v.pix
        ? { title: "Aguardando pagamento", text: v.late ? "O prazo para pagar já passou. Fale com a loja antes de fazer o Pix." : `Pague com Pix até ${v.deadline}.` }
        : { title: "Aguardando pagamento", text: "Envie o pedido no WhatsApp. A loja passa a chave Pix por lá, e você volta para esta tela depois de pagar." };
    case "conferindo":
      return { title: "Conferindo seu pagamento", text: "A loja vai ver se o Pix caiu na conta. Para adiantar, envie o comprovante no WhatsApp." };
    case "combinar":
      return { title: "Aguardando a loja confirmar", text: `Pagamento: ${v.payment}. Combine os detalhes no WhatsApp.` };
    case "confirmado":
      return { title: v.paid ? "Pagamento confirmado!" : "Pedido confirmado!", text: `Seu pedido já está com a loja para ser preparado.${v.leadTime ? ` Prazo de produção: ${v.leadTime}.` : ""}` };
    case "producao":
      return { title: "Seu pedido está em produção", text: `A loja está preparando seu pedido.${v.leadTime ? ` Prazo de produção: ${v.leadTime}.` : ""}` };
    case "saiu":
      return v.pickup
        ? { title: "Pronto para retirada!", text: "Já pode buscar seu pedido na loja." }
        : v.envio.carrier && v.envio.carrier !== OWN_DELIVERY
          ? { title: "Seu pedido foi enviado!", text: `Ele está a caminho${v.city ? ` de ${v.city}` : ""}.` }
          : { title: "Seu pedido saiu para entrega!", text: `Ele está a caminho${v.city ? ` em ${v.city}` : ""}.` };
    case "entregue":
      return { title: "Pedido entregue", text: "Obrigado pela compra!" };
    case "cancelado":
      return { title: "Pedido cancelado", text: "Não faça o pagamento deste pedido. Se tiver dúvida, fale com a loja." };
  }
}