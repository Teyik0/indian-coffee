# Indian Coffee

The website of [Indian Coffee](https://indiancoffee.fr), a restaurant in Savigny-le-Temple: its menu, its opening hours, its photos and how to reach it.

The site has no API, no database and no form. The restaurant manages its menu and its hours in the dashboard of Rechop, and the site reads them in Rechop's public API.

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

`public/gallery` only feeds the stand-in: the site does not read it.

[src/lib/api.ts](./src/lib/api.ts) is the only module that calls Rechop. Its types come from the public OpenAPI document: `bun run rechop:types` writes them again. Until that API is open, start Rechop locally and give `openapi-typescript` its `/openapi/public`.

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
