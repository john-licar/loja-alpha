---
name: AlphaStore
description: Loja local de personalizados e ofertas de parceiros em Santa Inês (MA), no padrão de organização do Mercado Livre.
colors:
  logo-black: "#0b0b0b"
  black-raised: "#1c1c1c"
  black-line: "#2c2c2c"
  on-black: "#ffffff"
  on-black-muted: "#c9c6c1"
  action-red: "#e0000f"
  action-red-hover: "#c4000d"
  action-red-press: "#a8000b"
  red-tint: "#fdecec"
  delivery-green: "#00804a"
  green-tint: "#e6f4ed"
  caution-amber: "#8a5a00"
  amber-tint: "#fdf3dc"
  warm-page: "#efeeec"
  surface: "#ffffff"
  surface-sunk: "#f7f6f4"
  hairline: "#e3e1dd"
  hairline-strong: "#cfccc6"
  ink: "#161514"
  ink-soft: "#3d3a36"
  muted: "#66625c"
  whatsapp-green: "#1fa855"
typography:
  display:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(26px, 4.2vw, 42px)"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.2
  price-hero:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "36px"
    fontWeight: 400
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
  price:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
  chip:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  chip: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  pill: "999px"
spacing:
  gutter: "16px"
  wrap: "1200px"
  grid-gap: "12px"
  grid-gap-phone: "8px"
  section-gap: "28px"
components:
  button-primary:
    backgroundColor: "{colors.action-red}"
    textColor: "{colors.on-black}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.action-red-hover}"
  button-primary-active:
    backgroundColor: "{colors.action-red-press}"
  button-soft:
    backgroundColor: "{colors.red-tint}"
    textColor: "{colors.action-red-press}"
    rounded: "{rounded.md}"
    height: "40px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  button-dark:
    backgroundColor: "{colors.logo-black}"
    textColor: "{colors.on-black}"
    rounded: "{rounded.md}"
    height: "44px"
  header:
    backgroundColor: "{colors.logo-black}"
    textColor: "{colors.on-black}"
  search-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "44px"
  product-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "12px 14px 14px"
  chip-discount:
    backgroundColor: "{colors.action-red}"
    textColor: "{colors.on-black}"
    rounded: "{rounded.chip}"
    typography: "{typography.chip}"
  pill-filter:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    padding: "7px 14px"
  pill-filter-active:
    backgroundColor: "{colors.logo-black}"
    textColor: "{colors.on-black}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "44px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
---

# Design System: AlphaStore

## Overview

**Creative North Star: "The Local Counter, Organized Like a Marketplace"**

AlphaStore plays the e-commerce category standard straight, at Mercado Livre's level of organization: a black, search-first header, a warm light-gray page, dense white product tiles where price and delivery are always visible, and a cart that ends in a WhatsApp message. Novelty is refused on purpose; shoppers arriving from Instagram, WhatsApp links and Google on a phone should recognise every control on sight.

The identity comes from the logo, not from decoration. The logo's own black ground becomes the header, the admin sidebar and the login screen. Its red is held back for action: primary buttons, the cart count, discount chips, focus rings and the active state. Green belongs to delivery, as shoppers already read it. Everything else is paper, ink and 1px hairlines.

Density is the point. Five columns on desktop, two on phone, tight 8–12px gaps, small radii, soft two-layer shadows. The same vocabulary carries into the admin panel unchanged.

**Key Characteristics:**
- Black header band taken from the logo; white search field inside it.
- Warm-gray page (#efeeec) with white tiles and panels.
- Red reserved for action and urgency; green reserved for delivery and success.
- Tabular numerals on every price; large, light-weight hero price on the product page.
- Phone-first layout that reorders so products reach the first viewport.

## Colors

A three-voice palette on warm neutrals: logo black for structure, red for action, green for delivery.

### Primary
- **Logo Black** (logo-black): the header, mobile drawer head, admin sidebar, login screen, active filter pill, dark button. Raised hover states on black use **Black Raised** (black-raised) and **Black Line** (black-line) for the inset ring on the active admin item.
- **Action Red** (action-red): primary buttons, cart count badge, discount and "hot" chips, focus outline, caret, text selection, links in section heads ("Ver todos"), the active filter text, the selected radio and thumbnail border. Hover and press step down to action-red-hover and action-red-press. **Red Tint** (red-tint) backs the soft add-to-cart button, the "own product" chip, error alerts and pending order statuses.

### Secondary
- **Delivery Green** (delivery-green): "Entrega grátis" lines on cards and the product page, the free-shipping perk, the "% OFF" figure, the free-shipping progress bar, success alerts and the added-to-cart sheet header. **Green Tint** (green-tint) backs success alerts and the order-done icon.

### Tertiary
- **Caution Amber** (caution-amber) on **Amber Tint** (amber-tint): low stock, confirmed/out-for-delivery statuses, and the "Exemplo" chip that labels placeholder products.

### Neutral
- **Warm Page** (warm-page): the page ground behind all tiles, storefront and admin.
- **Surface** (surface): tiles, panels, header search, inputs, footer.
- **Surface Sunk** (surface-sunk): table heads, image placeholders, disclosure boxes, segmented-control track, ghost-button hover.
- **Hairline** (hairline) / **Hairline Strong** (hairline-strong): dividers inside tiles and panels / input and outline-button strokes.
- **Ink** (ink), **Ink Soft** (ink-soft), **Muted** (muted): body text, card names and secondary text, meta and strike-through prices.
- **WhatsApp Green** (whatsapp-green): retired with the floating WhatsApp button, now replaced by the black "Fale com a Ana" pill. On phones it never covers a buying control: it is hidden there on product and cart pages, and appears only after scrolling.

Affiliate store chips use each partner's own brand colors (Amazon #232f3e; Mercado Livre #ffe600 on #2d3277; Shopee #ee4d2d). They identify the partner and are not part of the AlphaStore palette.

### Named Rules
**The Red Means Act Rule.** Red appears only on things the shopper can press, on the cart count, on discount urgency, and on focus. Never as a section background tint, body text color or decorative stripe. The one sanctioned large red field is the default promo banner, which carries the store's primary call to action.

**The Green Means Delivered Rule.** Green is for free delivery, savings and success. Do not use it for generic positive decoration.

## Typography

**Display Font:** Figtree (with system-ui, -apple-system, Segoe UI, Roboto, sans-serif)
**Body Font:** Figtree (same stack)

**Character:** One workhorse geometric-humanist sans across the whole store and admin, from 800-weight banner headlines to 12px chips. Weight, not a second family, carries hierarchy.

### Hierarchy
- **Display** (800, clamp 26–42px, 1.2, -0.025em): promo banner headline; simple-page intros use the same weight at clamp(24px, 4vw, 32px).
- **Headline** (700, 22px, 1.2): section heads on the home, search page title.
- **Title** (700, 18px): panel heads in cart and admin; product page name at 24px/600.
- **Price hero** (400, 36px, -0.02em, tabular): the product-page price. Light weight at large size, the marketplace convention.
- **Price** (500, 22px, tabular; 19px on phone): card prices.
- **Body** (400, 15px, 1.5): base text; descriptions capped at 72ch.
- **Label** (600, 13–14px): category names, field labels, perk titles, link buttons.
- **Chip** (700, 12px): store, discount, sample and status chips. Sentence case, no tracking.

### Named Rules
**The Tabular Price Rule.** Every money value uses tabular numerals so columns of prices align in grids, cart lines and admin tables.

## Layout

A centered 1200px wrap with 16px side gutters. The home stacks banner, category row, product rails and grid with a 28px rhythm (18px on desktop, 14px on phone).

- **Product grid:** 5 columns, then 4 under 1100px, 3 under 860px, 2 under 600px (gap 12px, 8px on phone). Search results use a 240px filter column beside a 4-column grid; filters collapse to pills under 860px.
- **Rails:** horizontal snap-scrolling rows showing the same column count as the grid; on phone each tile is 41% wide so the next one peeks.
- **Hero:** on desktop (≥900px) the banner runs edge to edge, 320px tall, with half-round arrows on both sides and dots centered below; under 900px it is a rounded card inside the gutters, swiped by touch. No perks box beside or below it.
- **Header:** logo, inline search and actions on one row; under 820px search drops to a full-width second row and nav moves into a left drawer (min(86vw, 340px)).
- **Phone (up to 760px, src/app/celular.css, loaded last):** marketplace-app layout modelled on the Mercado Livre app. Header puts logo, pill search and Ana's avatar on one row, then the city line and category tabs. Home (components/mobile-home.tsx) is a red Ana strip, a shortcut row and a two-column feed: portrait banner and red Ofertas panel on the left, product tiles filling both sides. Tiles have a one-line name, small raised cents and a round 44px cart button on the photo. A fixed bottom bar holds Início, Categorias, Carrinho, Ofertas and Mais (opens the drawer). No countdowns or sales counts unless they are real. Desktop does not use this file.
- **Product page:** 1.2fr gallery / 1fr buy column; single column under 860px with thumbnails moving below the main image.
- **Cart:** lines beside a sticky 380px summary; stacked under 960px.
- **Admin:** 232px black sidebar; under 900px it becomes a sticky horizontal scroll bar.
- Safe-area insets are honored on the sticky header, drawer, bottom sheet and floating WhatsApp button.

## Elevation & Depth

Soft, ambient two-layer shadows lift white tiles off the warm page; hairlines separate content inside them. Depth responds to hover.

### Shadow Vocabulary
- **Resting** (`box-shadow: 0 1px 2px rgb(20 18 16 / 0.06), 0 2px 8px rgb(20 18 16 / 0.06)`): product cards, panels, perks, category circles, stats, empty states.
- **Lifted** (`box-shadow: 0 8px 28px rgb(20 18 16 / 0.18), 0 2px 6px rgb(20 18 16 / 0.08)`): card and stat hover, category hover, mini-cart sheet, floating WhatsApp button.

### Named Rules
**The Lift On Intent Rule.** Surfaces rest at the low shadow and rise to the lifted one only on hover or when they float above the page (sheet, floating button).

## Shapes

Small, consistent radii: 8px for controls, cards and inputs; 12px for large containers (banner, panels, perks strip, product page); 6px for thumbnails and image cells; 4px for chips and statuses. Category icons sit in 64px circles (50–54px responsive); filter pills are fully rounded. The default banner carries one geometric device: a red diagonal wedge cutting into the black logo panel. Product images sit on white with `object-fit: contain` and 10px padding, never cropped.

## Components

### Buttons
Plain, confident marketplace buttons.
- **Shape:** gently rounded (8px), 44px tall (36px small, 52px large), 600 weight, 15px.
- **Primary:** Action Red with white text; hover and press step darker; press nudges down 1px.
- **Soft:** red tint with deep-red text; the add-to-cart button on product cards.
- **Outline:** white with a strong hairline, ink border on hover; "Ver oferta na <loja>" on affiliate cards, with an external-link icon.
- **Dark / Ghost:** logo black for secondary emphasis; transparent with sunk hover for tertiary.
- **Disabled:** 50% opacity, no transform.

### Chips
- **Style:** 4px radius, 12px/700, 3px 8px padding, positioned at the tile's top corners.
- **Variants:** partner store chip (top-left, partner colors), discount "hot" chip (red), sample "Exemplo" chip (amber on amber tint with a border), own-product chip (red tint), muted chip (sunk with hairline).
- **Statuses (admin):** the same shape; red tint for new/pending, amber for confirmed/out for delivery, green for delivered/approved, sunk gray for cancelled.

### Cards / Containers
- **Product card:** white, 8px radius, resting shadow, square white image well with a hairline beneath, body padding 12px 14px 14px. Order inside: 2-line name, struck old price (space reserved), price with green "% OFF", delivery or "Oferta de parceiro" line, full-width action pinned to the bottom. The whole card is clickable.
- **Panels:** white, 12px radius, resting shadow, head 16px 20px over a hairline.

### Inputs / Fields
- **Style:** white, 1px strong hairline, 8px radius, 44px minimum, 10px 12px padding, 14px/600 label above.
- **Focus:** border goes to ink with a 3px red halo at 14% opacity.
- **Error:** red border; red-tint alert box with deep-red text.
- **Radios / segmented controls:** selected radio becomes red border on red tint; segmented control raises the selected item to white with the resting shadow.

### Navigation
- **Header:** sticky logo-black band, 44px logo and "Alpha**Store**" wordmark (the "Store" half in red), white search with the icon button on the right, icon buttons with the red cart badge (bumps on add). A sub-row shows the delivery location and muted nav links that brighten to white on hover.
- **Mobile:** hamburger opens a left drawer with a black head and 16px rows with icons.
- **Admin sidebar:** muted links on black; active item gets the raised black, an inset line and a red icon.

### Mini-cart sheet (signature)
Adding to cart bumps the header count and opens a compact sheet: a dropdown card under the header on desktop (380px, lifted shadow), a bottom sheet rising from the edge on phone. It confirms in green, shows the item, subtotal and the green progress bar toward free shipping or discount.

### Category row
Horizontally scrolling 64px white circles with a 26px line icon and a 13px/600 label; on hover the circle lifts and the icon turns red.

### Motion (src/app/efeitos.css)
- **Opening:** black curtain with the logo and a thin red bar, no name, once per visit, about 1.1s, never blocks clicks.
- **Ads:** hero carousel only (no header ticker); it can be paused and stops on hover.
- **Magnet:** product cards drift up to 3px toward a nearby mouse; mouse only.
- **Product open:** the page opens directly, with no flying photo or entrance motion.
- **Loader:** the logo and a thin red bar, no visible text, only when a wait passes 1.5s; never in the admin panel.
- All of it is removed or reduced under prefers-reduced-motion.

## Do's and Don'ts

### Do:
- **Do** keep the header and admin sidebar on Logo Black (#0b0b0b); it is the logo's own ground.
- **Do** keep price, delivery line and action visible on every product tile, with tabular numerals.
- **Do** label partner products with the partner store chip and a "Ver oferta" outline button that opens externally.
- **Do** label placeholder products with the amber "Exemplo" chip until the owner replaces them.
- **Do** show product photos uncropped on white (contain, 10px padding).
- **Do** keep touch targets at 44px and honor safe-area insets on anything fixed or sticky.

### Don't:
- **Don't** use red for decoration, section tints or body text; it means act, urgency or focus.
- **Don't** introduce a second typeface; Figtree weights carry the hierarchy.
- **Don't** add invented ratings, testimonials or sales counts to cards or the product page.
- **Don't** build sparse lookbook layouts with giant photos and hidden prices.
- **Don't** add hard offset shadows or heavy borders; depth is the soft two-layer shadow plus hairlines.
