import { furin } from "@teyik0/furin";
import { Elysia } from "elysia";
import { apiPlugin } from "@/api";
import { assertDatabaseReady } from "@/api/lib/db";
import { assertProductionConfig, env } from "@/api/lib/env";
import { auth } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";

assertProductionConfig(env);
if (!process.env.VERCEL) {
  // Vercel initializes this module for every cold function instance. The build
  // validates the database while prerendering; repeat the startup check only for
  // the standalone Bun server so cached pages are not held behind a DB wake-up.
  await assertDatabaseReady();
}

const app = new Elysia()
  .mount(auth.handler)
  .use(apiPlugin)
  .use(await furin({ pagesDir: "./src/pages", sync }))
  .guard({ adminArea: true })
  // The current Vercel adapter returns 500 for the admin browser-events socket.
  // Avoid loading a client that reconnects continuously on every admin page.
  .use(
    await furin({
      pagesDir: "./src/admin",
      prefix: "/admin",
      sync: process.env.VERCEL ? undefined : sync,
    })
  );

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3000);
  app.listen(port);
  console.log(`server_started on port ${app.server?.port ?? port}`);
}

export default app;
