# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Next.js (App Router) + Prisma. SQLite for local development, to be migrated to a free hosted Postgres (Supabase/Neon) for deploy on Vercel. Chosen for SEO, a single codebase for storefront + admin, and free hosting at the start.

## Users

- **Primary:** residents of Santa Inês (MA) and the surrounding region who arrive mostly on a phone — from the @alphagrafiasti Instagram, from links shared on WhatsApp (groups, broadcast lists), and from Google searches.
- **Store owner/team:** manages products, orders, affiliate links and store settings from an admin panel, without touching code.

## Product Purpose

AlphaStore is the online store of a local graphics/custom-print business (gráfica / personalizados). It exists to (1) showcase and sell the company's own products and (2) earn commissions by promoting affiliate products from Amazon, Mercado Livre, Shopee and other programs. Success: visitors from Instagram/WhatsApp find a product and send a ready order to WhatsApp, or click through an affiliate link.

## Positioning

A local, personal store: orders close in a WhatsApp conversation with the owner, delivery is local and (currently) free in Santa Inês and region. Own products and curated affiliate offers live side by side in one storefront.

## Operating Context

- Orders for own products: customer builds a cart, fills name/address/payment preference, and the order is sent pre-formatted to WhatsApp (98) 98579-3545. Payment is Pix only for now: the site shows the QR code with the exact amount, the customer sends the receipt on WhatsApp, and the store checks its bank account before confirming. No payment gateway.
- Affiliate products: displayed with the source store identified; "Ver oferta" opens the affiliate link and the click is counted.
- Delivery: served area is Santa Inês and region. Shipping is free in Santa Inês and charged per city elsewhere; pickup at the store is free. A free-shipping threshold and a discount are configurable (both off).

## Decisions (2026-12-25)

- The store does not sell t-shirts or shirts.
- Ana, an AI assistant (OpenAI), replaces the floating WhatsApp link: answers questions, builds the cart and prepares the WhatsApp order. She always identifies herself as an AI.
- The owner wants visible motion: opening animation, product-open animation, magnetic product cards, rotating ads, and a running-dinosaur loader when something takes long.

## Decisions (2026-12-28)

- For now the store sells only its own products and affiliate products (Mercado Livre, Amazon, Shopee and similar).
- Delivery: free in Santa Inês, a fee per city elsewhere (placeholder values until the owner sets the real ones), store pickup with no fee. Customers can type an unlisted city; the store sets that shipping in the admin before charging. Coupons can grant free shipping.
- Purchase rules live at /trocas (7-day withdrawal, legal warranty, art approval before custom production). Seller identity (name, CPF for now instead of CNPJ, address, e-mail) is filled in by the owner in the admin settings.
- Payment is Pix only, always confirmed on WhatsApp. Marking an order as paid confirms it. Unpaid orders are flagged in the admin after 24 hours; the store decides whether to cancel.
- The delivery-driver area (public sign-up, admin screen, assignment on orders) was removed. The Driver table stays empty in the database. The "Seja um afiliado" page (other people selling in the store) was removed too. Both may return in a future version of the store.

## Capabilities and Constraints

- Storefront: categories, search, product pages, cart, WhatsApp checkout, affiliate redirect with click tracking.
- Admin (password-protected): products (own vs affiliate), categories, orders log, affiliate click stats, store settings (WhatsApp number, delivery fee, free-shipping threshold, discount rule, served cities, banners).
- Must be fully responsive; phone is the primary device.
- Language: Portuguese (Brazil), currency BRL.
- Undecided: online payment (not now), final hosting/database provider.

## Brand Commitments

- Name: **AlphaStore**.
- Logo: `logo.jpg` — a red and white stylised alpha (α) on black. Brand colors follow the logo (black, red, white). Binding.
- Instagram: @alphagrafiasti.
- Visual direction: the owner chose the familiar e-commerce standard on purpose (decided 2026-12-25), with **Mercado Livre** as the craft and organization bar — strong search, dense scannable product cards, price and delivery always visible. Convention is the commitment; no novelty concepts.

## Evidence on Hand

- `logo.jpg` (495×495, JPG on black background).
- No product photos, catalog, prices, testimonials or reviews yet. Do not fabricate testimonials, ratings, sales numbers or customer counts; sample products are placeholders to be replaced in the admin.

## Product Principles

1. The fastest path is phone → product → WhatsApp. Never add friction before the order message.
2. Be honest about what is ours and what is an affiliate offer; the source store is always visible.
3. The owner runs everything from the admin panel; no task should require editing code.
4. Local first: delivery area, free-shipping rules and contact are always clear.
