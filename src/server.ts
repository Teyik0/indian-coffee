import { furin } from "@teyik0/furin";
import { Elysia } from "elysia";
import { apiPlugin } from "@/api";
import { assertDatabaseReady } from "@/api/lib/db";
import { env } from "@/api/lib/env";
import { auth } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";

const app = new Elysia()
  .setup(async () => {
    await assertDatabaseReady();
  })
  .mount(auth.handler)
  .use(apiPlugin)
  .use(await furin({ pagesDir: "./src/pages", sync }))

  .beforeHandle("plugin", async ({ request, redirect }) => {
    const { pathname } = new URL(request.url);
    if (pathname === "/admin/login" || pathname === "/admin/forbidden") {
      return;
    }

    const { user, session } =
      (await auth.api.getSession({ headers: request.headers })) ?? {};

    if (!(session && user) || user.banned || user.role !== "admin") {
      return redirect("/admin/login", 302);
    }
  })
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
