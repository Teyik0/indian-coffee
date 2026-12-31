# Indian Coffee

The website of [Indian Coffee](https://indiancoffee.fr), a restaurant in Savigny-le-Temple: its menu, its opening hours, its photos and how to reach it.

The site has no database: everything lives in Rechop. The site reads the menu, the hours and the photos in Rechop's public API, and the team changes them in a [back-office](#back-office) of its own, at `/admin`. Orders stay in the dashboard of Rechop. Customers can order ahead and collect at the restaurant, once Rechop takes orders for the store.

## Stack

Bun, [Furin](https://www.npmjs.com/package/@teyik0/furin) and Elysia 2, React 19, Tailwind CSS 4, and shadcn components on Base UI.

## Development

```bash
bun install
cp .env.example .env
bun run rechop:stub   # a stand-in for Rechop, prints the variables to put in .env
bun run dev           # http://localhost:3000
```

| Variable               | Meaning                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `RECHOP_API_URL`       | The public API of Rechop. `https://api.rechop.app` by default.                                   |
| `RECHOP_STORE_ID`      | The id of the store. Required: without it, neither the build nor the server starts.              |
| `SITE_URL`             | The address of the site, without a final slash. `https://indiancoffee.fr` by default.            |
| `RECHOP_CLIENT_ID`     | The id Rechop gives to this site. Without it, `/admin` only says that the site is not connected. |
| `RECHOP_CLIENT_SECRET` | **Secret.** Given by Rechop with the id.                                                         |
| `SESSION_KEY`          | **Secret.** Encrypts the session cookie: `openssl rand -base64 32`.                              |
| `RECHOP_ADMIN_API_URL` | Only for the stand-in.                                                                           |
| `PORT`                 | `3000` by default.                                                                               |

## Layout

The same as the apps of Rechop:

```text
src/
  app/                  # Next.js style routes: layout.tsx, page.tsx, [slug]
    <route>/page.tsx    # the route and what only it shows
    <route>/components/ # its larger pieces
    <route>/constants.ts
    globals.css
  theme.css             # fonts and tokens shared with the back-office
  admin/                # the back-office, a second Furin app mounted at /admin
    (bureau)/           # its pages, behind the sign-in
    connexion/          # the sign-in page
    lib/                # session, routes and calls to Rechop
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

## Back-office

At `/admin`, the team adds dishes and their choices, composes the set menus (their steps, what the customer picks among, the surcharges), changes names, prices and photos, puts a dish online or back to draft, takes it off the menu, manages the gallery, and changes the opening hours and the closures. Members sign in with their Rechop account, and Rechop checks their rights on every change.

To connect the site, once: in Rechop, _Réglages › Équipe_, connect a site with the return address `https://indiancoffee.fr/admin/callback` and three rights: change the menu, the gallery and the opening hours (`catalog:write`, `gallery:write`, `hours:write`). Rechop refuses the sign-in when one is missing, and a right is only given when the site is connected: to add one, delete the site there and connect it again. Then give the host `RECHOP_CLIENT_ID`, `RECHOP_CLIENT_SECRET` and `SESSION_KEY`.

- The tokens of Rechop stay in an encrypted `HttpOnly` cookie, limited to `/admin`. The browser never reads them: it calls the routes of [src/admin/lib/routes.ts](./src/admin/lib/routes.ts), which call Rechop with `@rechop/sdk/admin`.
- Every change carries the version it was made on. When someone else changed the dish first, nothing is saved and the page offers to reload.
- Photos are made smaller in the browser before they are sent, because Vercel refuses a request over 4.5 MB.
- After a closure, the page lists the paid orders to collect while the restaurant is closed: Rechop neither moves them nor tells their customers.
- The public pages follow within one to two minutes.
- New categories, the order of the choices, a second version of a set menu, and the items only a set menu serves are created in Rechop. The back-office finds those items by name.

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

## Deploy

The site runs on the server of Rechop, at <https://nouveau.indiancoffee.fr> until it replaces the current `indiancoffee.fr`. `.github/workflows/deploy.yaml` builds each push to `test-rebuild-with-furin`, tests it, packs it (`scripts/pack.sh`) and sends it through the Cloudflare Tunnel of that server. It does nothing until the repository variable `SERVER_HOST_KEY` exists.

| GitHub                              | Names                                                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Repository variables                | `DOMAIN`, `RECHOP_STORE_ID`, `SERVER_HOST_KEY`, `SITE_URL`                                                                            |
| Secrets of the environment `Server` | `RECHOP_CLIENT_ID`, `RECHOP_CLIENT_SECRET`, `SERVER_SSH_KEY`, `SESSION_KEY`, `TUNNEL_SERVICE_TOKEN_ID`, `TUNNEL_SERVICE_TOKEN_SECRET` |

This repository is public: restrict the environment `Server` to the branch that deploys, and never make these repository secrets. A site connected in Rechop has a single return address: a new `SITE_URL` needs a new connection, with its own `RECHOP_CLIENT_ID` and `RECHOP_CLIENT_SECRET`.

To go back, re-run the workflow of an older commit.

The videos are on R2, in the bucket `rechop-media` of Rechop (`infra/README.md` there tells how to send one): Cloudflare's terms refuse videos through its cache. Their first images stay in `public/videos`.
