import type { Metadata } from "next";
import Link from "@/components/link";
import { getSettings } from "@/lib/settings";
import { prettyPhone } from "@/lib/format";

export const metadata: Metadata = {
  title: "Trocas, devoluções e garantia",
  description: "Como desistir de uma compra, trocar um produto com defeito e usar a garantia na AlphaStore.",
};
export const dynamic = "force-dynamic";

/* Resume o Código de Defesa do Consumidor (arts. 18, 26 e 49) e o Decreto 7.962/2013. Não prometa menos do que a lei garante. */
export default async function ReturnsPage() {
  const s = await getSettings();
  const wa = (text: string) => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(text)}`;
  return (
    <div className="page-narrow">
      <div className="page-intro">
        <h1>Trocas, devoluções e garantia</h1>
        <p>Vale para os produtos vendidos pela {s.storeName}. Para qualquer pedido desta página, chame a loja no WhatsApp com o número do seu pedido.</p>
      </div>
      <a href={wa("Olá! Quero falar sobre troca, devolução ou garantia do pedido #")} target="_blank" rel="noopener" className="btn btn-primary" style={{ justifySelf: "start" }}>
        Falar com a loja no WhatsApp
      </a>
      <div className="panel panel-body legal">
        <h2>Desistir da compra</h2>
        <p>
          Você pode desistir em até <strong>7 dias corridos</strong> depois de receber o produto, sem precisar explicar o motivo. Devolvemos o valor
          pago, por Pix, e você não paga nada pela devolução. Também dá para desistir antes de receber.
        </p>
        <p>Combinamos a retirada ou a entrega do produto pelo WhatsApp. Guarde o produto com cuidado até lá.</p>

        <h2>Produtos personalizados</h2>
        <ul>
          <li>Antes de produzir, enviamos a arte no WhatsApp para você conferir nome, foto, cores e medidas.</li>
          <li>A produção só começa depois da sua aprovação{s.leadTime ? <> e do pagamento confirmado. Prazo de produção: <strong>{s.leadTime}</strong></> : " e do pagamento confirmado"}.</li>
          <li>Se o produto chegar diferente da arte aprovada, refazemos sem custo ou devolvemos o valor.</li>
        </ul>

        <h2>Produto com defeito</h2>
        <p>A garantia da lei vale para todos os nossos produtos, inclusive os personalizados. Você tem, a partir do recebimento:</p>
        <ul>
          <li><strong>90 dias</strong> para avisar sobre produtos duráveis, como canecas, squeezes e chaveiros;</li>
          <li><strong>30 dias</strong> para produtos não duráveis, que acabam com o uso.</li>
        </ul>
        <p>Se o defeito só aparecer depois, o prazo conta do dia em que ele apareceu. Mande uma foto no WhatsApp para adiantar o atendimento.</p>
        <p>
          Temos até 30 dias para resolver. Se não resolvermos nesse prazo, você escolhe: um produto novo, o dinheiro de volta ou um desconto no preço.
        </p>

        <h2>Ofertas de parceiros</h2>
        <p>
          Produtos com o selo da Amazon, do Mercado Livre, da Shopee ou de outra loja são vendidos e entregues por ela. Troca, devolução e garantia são
          pedidas no site da loja onde você comprou.
        </p>

        <h2>Quem vende</h2>
        <ul>
          <li>{s.companyName || s.storeName}{s.companyDoc && ` · ${s.companyDoc.length > 14 ? "CNPJ" : "CPF"} ${s.companyDoc}`}</li>
          {s.companyAddress && <li>{s.companyAddress}</li>}
          <li>
            WhatsApp: <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener">{prettyPhone(s.whatsapp)}</a>
          </li>
          {s.companyEmail && <li>E-mail: <a href={`mailto:${s.companyEmail}`}>{s.companyEmail}</a></li>}
        </ul>
        <p>
          Veja também <Link href="/privacidade">Privacidade e cookies</Link>.
        </p>
      </div>
    </div>
  );
}
