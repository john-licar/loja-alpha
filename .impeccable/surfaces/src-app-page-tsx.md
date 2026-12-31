---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/produto","src/app/carrinho"]
---

# Surface: storefront (home, listing, product, cart)

Mode: Persuade (home), with Operate behavior on listing/cart/checkout. Phone first.

Audience: Santa Inês (MA) and region, arriving from Instagram, WhatsApp links and Google. Job: find a product, see price and delivery, send the order to WhatsApp — or open an affiliate offer.

Primary action: "Adicionar ao carrinho" (own products) → cart → "Enviar pedido pelo WhatsApp". Affiliate cards: "Ver oferta na <loja>".

Constraints: brand colors from logo.jpg; no invented testimonials, ratings, sales counts; sample products are labelled placeholders until the owner adds real ones.

## Direction contract

THESIS: The category standard played straight, at Mercado Livre's organization level: search-first header, dense scannable product grid, price and delivery always visible. Refuses novelty concepts; refuses the sparse "brand lookbook" store with giant photos and hidden prices.

OWN-WORLD: Black header band carrying the logo (the logo's own black ground), white search field, light warm-gray page (#efeeec-ish) with white product tiles, 1px hairline borders, small radius. Brand red only for primary actions, discount badges and the cart count. Green for "Frete grátis" (semantic, as shoppers read it). Affiliate tiles carry a store chip (Amazon / Mercado Livre / Shopee). Workhorse UI sans, tabular numerals for prices.

STORY: Visitor sees it is a local store in Santa Inês with free delivery, finds products by search or category, understands which items AlphaStore sells directly and which are partner offers, adds to cart and sends a ready order to WhatsApp.

FIRST VIEWPORT: Mobile: black header (logo, search full width, cart with count), strip "Entrega grátis em Santa Inês e região" , a promo banner (owner-editable) at ~16:7, a horizontal row of category chips, then the first row of product tiles visible above the fold. Desktop: same header with inline search and nav, banner left with two stacked side promos, category row, 5-column grid.

FORM: canon (standing exit chosen by the owner), quality bar Mercado Livre. seed:e8c1d01315bf2f33

Signature interaction: adding to cart updates the header count and opens a compact bottom sheet (mobile) / mini-cart (desktop) with subtotal and the free-shipping progress toward R$ 100.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Other surfaces
- /entregadores — public driver signup form (Operate).
- /admin — owner panel (Operate): products, categories, orders, drivers, settings.
