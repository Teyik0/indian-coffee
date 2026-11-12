# 🍛 Indian Coffee

<div align="center">

![Indian Coffee Logo](https://img.shields.io/badge/Indian-Coffee-orange?style=for-the-badge&logo=restaurant)

**🌟 Découvrez l'authentique cuisine indienne à Savigny-le-Temple 🌟**
**🌟 Discover the authentic indian food at Savigny-le-Temple 🌟**

[![Website](https://img.shields.io/badge/Website-indiancoffee.fr-gold?style=flat-square&logo=web)](https://indiancoffee.fr/)
[![Location](https://img.shields.io/badge/📍-Savigny--le--Temple-red?style=flat-square)](https://maps.google.com/maps?q=8%20impasse%20de%20l'or%C3%A9e%20du%20bois%20Savigny%20Le%20Temple)
[![Phone](https://img.shields.io/badge/📞-01%2060%2063%2054%2097-green?style=flat-square)](tel:+33160635497)

</div>

---

## Stack

- Bun 1.4, `@teyik0/furin@0.7.0-alpha.3`, and Elysia 2;
- React 19.3, Tailwind CSS 4, and shadcn `base-nova` on Base UI;
- Valibot for Elysia validation and Formisch for React forms;
- Drizzle and Neon for persistence;
- Better Auth for administration authentication;
- UploadThing and `Bun.Image` for media processing;
- Resend and a transactional outbox for reservations;
- Biome and React Doctor for code quality.

## Development

```bash
bun install
cp .env.example .env
bun run db:migrate
bun run db:migrate:furin
bun run seed
bun run dev
```

The public website is available at `http://localhost:3000`, and the administration application is available at `http://localhost:3000/admin`.

Furin is installed from the npm registry and pinned exactly. Upgrading it requires the complete typecheck, test, Doctor, build, and smoke-test validation.

## Application structure

The public and administration page trees are intentionally isolated:

```text
src/
  pages/                 # Public Furin application
  admin/                 # Administration Furin application
  api/modules/           # Domain modules and Elysia API routes
  api/lib/               # Validation, configuration, database and shared errors
  components/public/     # Public-only compositions
  components/admin/      # Administration-only compositions
  components/ui/         # Shared shadcn Base UI primitives
  db/                    # Drizzle schemas and migrations
```

Public routes include `/`, `/menu`, `/menu/:slug`, `/gallery`, `/contact`, `/legal`, and `/privacy`, plus `/sitemap.xml` and `/robots.txt`. Administration routes include `/admin`, `/admin/menu`, `/admin/menu/:id`, `/admin/gallery`, `/admin/content`, `/admin/hours`, `/admin/reservations`, `/admin/reservations/:id`, `/admin/users`, and `/admin/forbidden`.

Better Auth's admin plugin manages account access and suspension. Its built-in `admin` role grants the entire back-office; other accounts, including those created by social sign-in, return to `/admin/login` until an administrator grants access.

Opening hours are the single source of truth for the public "open now" badge, the `Restaurant` structured data, and reservation validation: [src/api/modules/content/opening-hours.service.ts](./src/api/modules/content/opening-hours.service.ts) resolves the weekly grid against exceptional closures, and the reservation service derives its bookable slots from it. Editing the hours in the back office therefore changes which reservations are accepted.

### API conventions

Routes validate input with Valibot Standard Schema and call their domain services directly. Services return Promises; Furin loaders use the typed Eden client and convert API failures into HTTP responses at the loader boundary. Expected business failures return Elysia `problem(status, { code, detail })` responses, retaining their HTTP status and typed payload in Eden. Elysia handles unexpected failures as `500` Problem Details responses; Better Auth errors are adapted in its existing authentication plugin.

Tests use `bun:test` and exercise the same Valibot schemas and Promise boundaries as production.

Furin still inspects a `properties` key when checking dynamic route names, so [the route parameter adapter](./src/lib/route-params.ts) exposes Valibot object entries under that key. Validation itself remains Valibot.

## Database

```bash
bun run db:migrate
bun run db:migrate:furin
bun run seed:dry
bun run seed

BOOTSTRAP_ADMIN_EMAIL=admin@example.com \
BOOTSTRAP_ADMIN_PASSWORD='a-password-with-12-characters' \
BOOTSTRAP_ADMIN_NAME='Indian Coffee' \
bun run bootstrap:admin
```

`DATABASE_URL` is mandatory in every environment, including development and tests. The server validates the connection, the migrated schema, and the required seeded content before listening; public content never falls back to in-memory data.

Deployments must run Drizzle migrations first, then `bun run db:migrate:furin`, and only then start the server. The Furin migration owns its internal `furin_sync` schema, is idempotent, and is never run automatically by the application.

Drizzle ORM and Kit are pinned together to `1.0.0-rc.4` (release candidate). Migration history uses the v1 folder format, converted with `drizzle-kit up`: each timestamped folder contains the original SQL and its upgraded snapshot. The conversion does not apply application migrations. On an existing database, the next `db:migrate` also upgrades Drizzle's migration bookkeeping; run it as a separate deployment step, never on application startup. Schema management is restricted to `public`, leaving Furin's internal schema alone.

CRUD validation schemas are derived with `drizzle-orm/valibot`, with explicit writable-field allowlists and business-rule refinements. API-specific inputs (reservation forms, passwords, nested menu variants) remain dedicated Valibot schemas; SQL defaults and nullability do not replace form defaults or validation.

Compatibility note: Furin `0.8.0-alpha.0` still declares the optional Drizzle peer as `^0.45.4`. This application's transaction, rollback/replay, ISR invalidation, authentication, and production smoke tests pass with Drizzle `1.0.0-rc.4`, but Furin's upstream peer range still needs to be widened to officially declare v1 support.

The seed preserves all 215 historical menu entries and 40 existing images in PostgreSQL. It is safe to rerun: categories are updated by slug, their contents are recreated in a transaction, and the seven-day opening grid is filled in without overwriting hours already adjusted in the back office.

Migration `0001` normalises the legacy opening hours. Earlier rows only existed for days 1, 5 and 7, with the covered range encoded in the label (« Lundi — Jeudi »); the migration carries the last defined day forward so that the seven days are all present, then clears those labels, which now denote a service (« Midi », « Soir ») rather than a range of days. Without that step Tuesday, Wednesday, Thursday and Saturday would silently read as closed and reservations on those days would be refused.

## Quality and delivery

### Request-driven outbox

There is no worker, scheduled cron, or external drain endpoint. Successful reservation creation and status changes register an Elysia `defer()` through the `drainJobs` macro, after the business transaction has committed. Gallery deletion and media upload also trigger it because they can enqueue media cleanup tasks. Each invocation retries eligible pending jobs before newer jobs, claiming one at a time with `FOR UPDATE SKIP LOCKED`. Concurrent calls in one process share a drain; separate processes coordinate through PostgreSQL leases.

A drain handles at most ten jobs, stops starting work after twenty seconds, and times out each provider operation after ten seconds. Email requests pass the job's stable dedupe key to Resend and support cancellation. Timed-out media deletions may finish at the provider; deletion retries must remain safe. Failed jobs retain exponential backoff and become `FAILED` after ten attempts. An interrupted processing lease becomes eligible again after one minute, on the next qualifying request. There is no retry during idle periods and no guaranteed delivery deadline. On Vercel, the macro registers the drain with `waitUntil` so the Function stays alive until it finishes (up to the Function timeout); other serverless hosts may still interrupt deferred work. The database outbox remains the recovery source. Resend's provider-side idempotency window is finite, so this is not an exactly-once delivery guarantee.

Tests that exercise reservation/media mutations must stub job draining or provider calls when using real environment credentials: these routes can now send previously queued jobs, not just the current request's jobs.

```bash
bunx ultracite check
bun run tscheck
bun test
bun run doctor
bun run build
bun run smoke
```

The `furin build --target bun --compile server` command validates the configured environment while producing a compiled Bun binary with separate `client/`, `client-admin/`, and `public/` asset directories. Deploy the complete `.furin/build/bun` directory. The smoke test runs against the configured database and verifies public rendering, the administration login, unauthenticated redirects, the public not-found boundary, English route paths, bundle isolation, the legal pages, the sitemap and robots files, the `Restaurant` structured data, the absence of any administration link on public pages, and that `/api/auth/*` reaches Better Auth rather than the page catch-all.

Public pages use ISR with a five-minute TTL. Their `.get.live()` calls track cache dependencies automatically; mutation handlers call `invalidate()` with the affected GET route patterns, so pages need no manual tags. Administration pages remain uncached SSR, and replayable mutations use Furin's Drizzle sync adapter. Handlers return `mutation(tx => …)` and call `invalidate()` inside that callback, so business writes, outbox jobs, replay responses, and sync changes commit together. Uploads and Better Auth account operations use `idempotent: false` because their external effects cannot be replayed atomically by this adapter.

The isomorphic API uses Eden's `treaty(...).use(furinSync)` in both environments: server reads stay in-process, and mutations receive idempotency keys automatically. Optimistic updates use per-call `optimistic(cache)` projections on shared live queries.

Sync notifications use `DATABASE_URL_UNPOOLED` for a direct PostgreSQL `LISTEN/NOTIFY` connection. Set it in every environment where the server runs; `DATABASE_URL` remains the connection for regular queries and mutations.

Set `FURIN_SYNC_SECRET` to a stable random value of at least 32 characters (generate one with `openssl rand -hex 32`). Keep the same value across all instances of an environment; it keys the principal hashes used by sync.

Clean installs and deployments use the published Furin package; no adjacent Furin checkout or local Bun link is required.
