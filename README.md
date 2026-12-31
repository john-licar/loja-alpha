# AlphaStore

Loja virtual da AlphaStore (Santa Inês - MA): produtos próprios com pedido pelo WhatsApp, produtos de afiliado (Amazon, Mercado Livre, Shopee e outros) e painel administrativo.

## Rodar no computador

Requisito: Node.js 20 ou mais novo.

```bash
npm install
npm run setup     # cria o banco e coloca os produtos de exemplo
npm run dev       # abre em http://localhost:3000
```

- Loja: http://localhost:3000
- Painel: http://localhost:3000/admin (senha definida em `ADMIN_PASSWORD` no arquivo `.env`)

## O que dá para fazer no painel

| Tela | Para quê |
|---|---|
| Resumo | Pedidos novos, valor do mês, cliques em afiliados |
| Pedidos | Pedidos que os clientes enviaram pelo site; mudar a situação |
| Produtos | Cadastrar/editar produtos **próprios** (vão para o carrinho) ou **afiliados** (abrem o link da loja parceira) |
| Anúncios | Criar os anúncios que passam no carrossel da página inicial |
| Empresas | Faixa animada da página inicial com as empresas atendidas: modelo, velocidade, textos e logos |
| Categorias | Criar, renomear, ordenar e excluir categorias |
| Configurações | Dados de quem vende (nome, CPF ou CNPJ, endereço, e-mail e prazo de produção), WhatsApp, Instagram, cidades atendidas, taxa de entrega, frete grátis acima de X, desconto acima de X, formas de pagamento, faixa de anúncios no topo e banner |

### Frete e descontos
- **Taxa por cidade**: em Configurações > Entrega. 0,00 = grátis; vazio = frete a combinar.
- **Outra cidade**: o cliente escreve a cidade e o pedido chega sem o frete. Em Pedidos, preencha **Falta o frete**, toque em **Somar frete** e depois em **Enviar valor ao cliente**.
- **Retirada na loja**: sem taxa e sem endereço.
- **Cupom de frete grátis**: em Cupons, tipo "Frete grátis". Vale para as cidades com taxa definida.
- **Entrega grátis acima de um valor**: opcional; 0 = desligado.
- **Desconto progressivo**: ex.: 5% em compras acima de R$ 100,00. O carrinho mostra quanto falta para o cliente ganhar.

### Produtos da planilha
A loja lê a aba **PRODUTOS** da planilha da gráfica a cada 5 minutos (`src/lib/planilha.ts`, ligada em `src/instrumentation.ts`). Ela só lê; nunca escreve na planilha.
- **A planilha manda em** preço, estoque e no que está à venda. Produto novo lá entra sozinho; o que sai de lá, fica sem preço ou recebe `NÃO` em ATIVO fica oculto.
- **O painel manda em** descrição, fotos extras, destaque e nome (até o nome mudar na planilha). Produto ocultado no painel continua oculto.
- **Estoque**: a venda do site baixa o estoque da loja, não o da planilha. Quando o estoque muda na planilha, vale o de lá; por isso, anote lá também as vendas do site.
- **Segurança**: se a planilha não abrir, perder uma coluna ou vier com menos da metade dos produtos, nada muda e o erro aparece em Produtos.
- Não mude os nomes das colunas. A planilha precisa estar liberada para quem tem o link. O endereço dela fica na tabela `SheetSync` do banco.

### Vitrine que muda
A cada vez que a página inicial é aberta ou recarregada, ela mostra outros produtos (`src/lib/rodizio.ts`). Os marcados como destaque têm preferência no primeiro quadro; esgotados ficam por último. Os produtos parecidos, na página do produto, também variam. A busca e as categorias mantêm a ordem.

### Anúncios
- **Faixa do topo**: frases de Configurações > Faixa de anúncios, mais as promoções dos produtos próprios (os que têm preço antigo).
- **Carrossel**: banner principal, anúncios da tela Anúncios e até 3 produtos em promoção.

### Painel de números (Resumo)
Faturamento, funil, horários, categorias, cidades, produtos e entradas e saídas, com filtros. As contas ficam em `src/lib/bi.ts`. `/admin?exemplo=1` mostra o painel com dados inventados, sem gravar nada.

### Ana, a atendente com IA
Tira dúvidas, mostra produtos, monta o carrinho e gera o pedido para o WhatsApp. Usa a API da OpenAI, que é paga por uso.
- `OPENAI_API_KEY` no `.env`: chave da OpenAI. Nunca publique essa chave.
- `ANA_MODEL` (opcional): modelo usado; o padrão é `gpt-5.6-luna`.
- Sem chave, sem crédito ou sem internet, a Ana continua com respostas prontas e busca de produtos.
- Limite: 20 mensagens por visitante e 200 na loja a cada 5 minutos (`src/app/api/ana/route.ts`).
- As regras e o jeito de falar ficam em `src/lib/ana.ts`; o guia de materiais e ideias, em `src/lib/ana-saber.ts`.
- O dono ensina informações da loja em Configurações > Ensinar a Ana.

### Como funciona o pedido
1. O cliente monta o carrinho e preenche nome e endereço. O pagamento é só por Pix.
2. O pedido fica salvo no painel e o cliente vai para a tela dele (`/pedido/...`), que mostra **Aguardando pagamento** com o QR Code no valor certo. Sem chave Pix em Configurações, o WhatsApp abre em outra guia para combinar o Pix, e a tela continua aberta na loja. Quando o cliente toca em **Já paguei**, o painel mostra um aviso no pedido; ele não prova o pagamento.
   O cliente reencontra os pedidos em **Minhas compras** (`/compras`), guardados em um cookie deste navegador (`src/lib/compras.ts`). Em Pedidos, mude a situação (Em produção, Enviado, Entregue) e preencha previsão, transportadora e rastreio: a tela dele muda sozinha.
3. A loja confere o dinheiro no app do banco e toca em **Marcar pago**: o pedido fica confirmado e o estoque baixa. O link **Avisar o cliente** abre o WhatsApp com a confirmação pronta.
4. Pedido novo sem pagamento há mais de 24 horas recebe um aviso no painel; quem cancela é a loja.

Os preços são sempre recalculados no servidor; o cliente não consegue alterar valores pelo navegador.

### Afiliados
Cole o link de afiliado gerado no painel de cada programa (Amazon Associados, Mercado Livre Afiliados, Shopee Afiliados). O botão "Ver na Amazon" passa por `/ir/<id>`, que conta o clique e redireciona.

## Antes de publicar (checklist)

1. **Troque a senha e a chave** no `.env`: `ADMIN_PASSWORD` e `SESSION_SECRET` (texto longo e aleatório).
2. **Banco de dados**: o SQLite (`prisma/dev.db`) serve para testar. Para hospedar na Vercel, crie um Postgres gratuito (Neon ou Supabase), troque `provider = "sqlite"` por `"postgresql"` em `prisma/schema.prisma` e coloque a URL em `DATABASE_URL`. Depois rode `npm run setup`.
3. **Fotos dos produtos**: o envio de fotos grava na pasta `uploads/`, o que funciona em servidor próprio/VPS. Na Vercel, a pasta não é permanente: use links de imagem (campo "cole links de imagens") ou integre um armazenamento (Supabase Storage, Cloudinary).
4. Configure `OPENAI_API_KEY` na hospedagem e defina um limite de gasto mensal no site da OpenAI.
5. Defina `SITE_URL` com o endereço final (ex.: `https://alphastore.com.br`).
6. Exclua os **produtos de exemplo** e cadastre os reais com fotos.

## Tecnologia
Next.js 15 (App Router), React 19, Prisma 6, SQLite (local), OpenAI (Ana). Sem gateway de pagamento: o fechamento é pelo WhatsApp.
