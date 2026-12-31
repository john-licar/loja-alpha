import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { prettyPhone } from "@/lib/format";

export const metadata: Metadata = {
  title: "Privacidade e cookies",
  description: "O que a AlphaStore guarda, para que usa e como pedir a exclusão dos seus dados.",
};
export const dynamic = "force-dynamic";

/* Este texto descreve o que o código faz hoje. Mudou o que a loja coleta ou para onde envia? Atualize aqui também. */
export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <div className="page-narrow">
      <div className="page-intro">
        <h1>Privacidade e cookies</h1>
        <p>O que a {s.storeName} guarda, para que usa e como você pode pedir para ver, corrigir ou apagar seus dados.</p>
      </div>
      <div className="panel panel-body legal">
        <h2>O que fica no seu aparelho</h2>
        <p>Usamos o armazenamento do navegador, que funciona como os cookies, só para a loja funcionar:</p>
        <ul>
          <li>os produtos do seu carrinho;</li>
          <li>nome, WhatsApp e endereço do último pedido, para você não digitar tudo de novo;</li>
          <li>um cookie com os códigos dos pedidos feitos neste aparelho, por até 400 dias, para mostrar Minhas compras;</li>
          <li>um cookie com os últimos produtos mostrados na página inicial, para ela variar, apagado quando você fecha o navegador;</li>
          <li>a conversa com a Ana, até você fechar a aba;</li>
          <li>a informação de que você já viu este aviso e a abertura da loja.</li>
        </ul>
        <p>Não usamos cookies de anúncios nem de análise de visitas. Contamos quantas vezes cada produto é aberto ou vai para o carrinho, sem registrar quem foi. Para apagar o que está guardado, limpe os dados deste site no seu navegador.</p>

        <h2>O que você envia para a loja</h2>
        <ul>
          <li><strong>Pedido:</strong> nome, WhatsApp, endereço, forma de pagamento, observações e produtos. Usamos para preparar, entregar e falar com você sobre o pedido.</li>
          <li><strong>Tela do pedido:</strong> mostra os itens, o valor, a cidade, a situação e o rastreio do pedido. O endereço dela é difícil de adivinhar, mas quem tiver o link consegue abrir. Antes de o pedido ser confirmado, o botão do WhatsApp dela leva também seu nome, telefone e endereço.</li>
          <li><strong>Foto para personalizar:</strong> usamos para produzir o seu produto. Ela fica em um endereço difícil de adivinhar, mas quem tiver o link consegue abrir.</li>
        </ul>

        <h2>Por quanto tempo guardamos</h2>
        <p>Guardamos os dados do pedido enquanto forem necessários para entregar, atender trocas e garantia e cumprir obrigações da lei. Depois disso, ou se você pedir antes e a lei permitir, eles são apagados.</p>

        <h2>Com quem os dados são compartilhados</h2>
        <ul>
          <li><strong>WhatsApp:</strong> o pedido é finalizado em uma conversa com a loja, e os dados dele vão na mensagem.</li>
          <li><strong>Ana, assistente virtual:</strong> as mensagens que você escreve e os itens do carrinho são processados pela OpenAI, empresa de inteligência artificial que pode tratar os dados fora do Brasil. Evite enviar documentos ou senhas no chat.</li>
          <li><strong>Google Maps:</strong> a página Sobre a empresa mostra um mapa do Google, que recebe dados do seu acesso, como o endereço IP, e pode usar cookies próprios.</li>
          <li><strong>Lojas parceiras:</strong> ao abrir uma oferta da Amazon, do Mercado Livre, da Shopee ou de outra loja, você sai do nosso site. Lá valem os cookies e as regras de privacidade dela.</li>
        </ul>

        <h2>Seus direitos</h2>
        <p>
          Pela Lei Geral de Proteção de Dados (LGPD), você pode pedir para ver, corrigir ou apagar seus dados. Fale com a loja pelo WhatsApp{" "}
          <a href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener">{prettyPhone(s.whatsapp)}</a>.
        </p>
      </div>
    </div>
  );
}
