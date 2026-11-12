import { furin } from "@teyik0/furin";
import { Elysia } from "elysia";
import { initLogger } from "evlog";
import { apiPlugin } from "@/api";
import { assertDatabaseReady } from "@/api/lib/db";
import { env } from "@/api/lib/env";
import { auth } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";

initLogger({ env: { service: "indian-coffee" } });

const app = new Elysia({ name: "indian-coffee" })
  .onStart(async () => {
    await assertDatabaseReady();
  })
  .mount("/api/auth", (request) => {
    const url = new URL(request.url);
    url.pathname = `/api/auth${url.pathname === "/" ? "" : url.pathname}`;
    return auth.handler(new Request(url, request));
  })
  .use(apiPlugin)
  .use(await furin({ pagesDir: "./src/pages", style: "nextjs", sync }))
  .guard({ adminPath: true })
  .use(
    await furin({
      pagesDir: "./src/admin",
      prefix: "/admin",
      style: "nextjs",
      sync,
    })
  );

if (import.meta.main) {
  app.listen(env.PORT);
  console.log(`server_started on ${env.APP_URL}`);
}

export default app;
