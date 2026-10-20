import { furin } from "@teyik0/furin";
import { Elysia } from "elysia";
import { apiPlugin } from "@/api";
import { assertDatabaseReady } from "@/api/lib/db";
import { env } from "@/api/lib/env";
import { auth } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";

const app = new Elysia({ name: "indian-coffee" })
  .onStart(async () => {
    await assertDatabaseReady();
  })
  .all("/api/auth/*", { parse: "none" }, ({ request }) => auth.handler(request))
  .use(apiPlugin)
  .use(await furin({ pagesDir: "./src/pages", sync }))
  .guard({ adminPath: true })
  .use(
    await furin({
      pagesDir: "./src/admin",
      prefix: "/admin",
      sync,
    })
  );

if (import.meta.main) {
  app.listen(env.PORT);
  console.log(`server_started on ${env.APP_URL}`);
}

export default app;
