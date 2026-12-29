# Indian Coffee

The website of [Indian Coffee](https://indiancoffee.fr), a restaurant in Savigny-le-Temple: its menu, its opening hours, its photos and how to reach it.

The site has no API and no database. The restaurant manages its menu, its hours and its orders in the dashboard of Rechop, and the site reads them in Rechop's public API. Customers can order ahead and collect at the restaurant, once Rechop takes orders for the store.

## Stack

Bun, [Furin](https://www.npmjs.com/package/@teyik0/furin) and Elysia 2, React 19, Tailwind CSS 4, and shadcn components on Base UI.

## Development

```bash
bun install
cp .env.example .env
bun run rechop:stub   # a stand-in for Rechop, prints the two variables to put in .env
bun run dev           # http://localhost:3000
```

| Variable          | Meaning                                                                             |
| ----------------- | ----------------------------------------------------------------------------------- |
| `RECHOP_API_URL`  | The public API of Rechop. `https://api.rechop.app` by default.                      |
| `RECHOP_STORE_ID` | The id of the store. Required: without it, neither the build nor the server starts. |
| `PORT`            | `3000` by default.                                                                  |

None of them is a secret.

## Layout

The same as the apps of Rechop:

```text
src/
  app/                  # Next.js style routes: layout.tsx, page.tsx, [slug]
    <route>/page.tsx    # the route and what only it shows
    <route>/components/ # its larger pieces
    <route>/constants.ts
    globals.css
  components/           # shared by several routes
    ui/                 # shadcn
  content/              # texts and photos
  hooks/  lib/
  server.ts
```

Imports are relative; only the shadcn files use the `@/` alias their CLI writes.

## Where things come from

| On the site                              | Source                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------- |
| Menu, prices, photos of dishes, sold out | Rechop, products and categories, in the order of the categories            |
| Choices of a dish, each with its price   | Rechop, the variants of the product                                        |
| Signatures on the home page              | Rechop, the first three products of the collection `signatures`            |
| Address, hours, closures                 | Rechop, the first location that publishes its hours                        |
| Legal notice, phone, email               | Rechop, the legal settings of the merchant                                 |
| Texts, social links, fallback contact    | [src/content/site.ts](./src/content/site.ts)                               |
| Host named in the legal notice           | [src/app/legal/constants.ts](./src/app/legal/constants.ts)                 |
| Gallery, also previewed on the home page | Rechop, the gallery of the store: the caption of a photo is its `alt` text |
| Terms of sale, privacy policy            | Rechop, the legal texts of the store                                       |
| Pickup place and times, prices of a cart | Rechop, asked from the browser                                             |

`public/gallery` only feeds the stand-in: the site does not read it.

[src/lib/api.ts](./src/lib/api.ts) is the only module of the server that calls Rechop, with [`@rechop/sdk`](https://www.npmjs.com/package/@rechop/sdk), whose types come from Rechop itself. In the browser, the cart, its prices and the order go through [src/lib/shop.ts](./src/lib/shop.ts), with the same SDK.

## Ordering

The site sells only while Rechop takes orders for the store: a location that offers pickup, and terms of sale. Until then, the menu has no button to order, the header no cart, and `/panier` and `/commande` give the phone number. Once both exist in Rechop, everything shows within a minute, with no change to the site.

| Address                | What it does                                                                     |
| ---------------------- | -------------------------------------------------------------------------------- |
| `/menu`                | adds a dish to the cart, with its choice when it has several                     |
| `/panier`              | the cart, priced by Rechop, with a discount code                                 |
| `/commande`            | a pickup time offered by Rechop, name, email, the terms, then Stripe             |
| `/merci`               | where Stripe returns: it confirms the payment with Rechop, then empties the cart |
| `/conditions-de-vente` | the terms of sale of Rechop                                                      |

The cart lives in the browser's storage, so cached pages hold nothing about a customer. Prepared dishes give no right of withdrawal, so the site has no withdrawal form: mark every product perishable in Rechop, and the cart and the confirmation email say so.

## Caching

Pages are cached for a minute, as Rechop's own answers are. When Rechop does not answer, a page already in the cache stays as it was; any other shows the phone number of the restaurant. "Open now" is computed in the browser, since the page is cached.

## Addresses

`/menu/<category>` is made from the name of the category, so `Plats végétariens` is at `/menu/plats-vegetariens`. The eight addresses that search engines know redirect to `/menu` when their category does not exist.

## Checks

```bash
bun run ultracite check           # the rules of biome.jsonc and lint/
bun check                         # the types
bun run test
bun run doctor
bun run build && bun run smoke   # the compiled server, against the stand-in
```

[CI](./.github/workflows/ci.yaml) runs them on every pull request, but for `doctor`.

`bun run build:vercel` writes `.vercel/output`. It renders the pages, so Rechop has to answer during the build.
