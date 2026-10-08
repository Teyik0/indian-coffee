import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import { db } from "@/api/lib/db";
import { createAdminAccount } from "@/api/modules/users/service";
import { user } from "@/db/schema/auth";

const port = 35_000 + Math.floor(Math.random() * 1000);
const baseUrl = `http://127.0.0.1:${port}`;
const adminEmail = `smoke-${crypto.randomUUID()}@indiancoffee.test`;
const adminPassword = crypto.randomUUID();
const server = Bun.spawn(["./.furin/build/bun/server"], {
  env: {
    ...process.env,
    APP_URL: baseUrl,
    NODE_ENV: "production",
    PORT: String(port),
  },
  stderr: "pipe",
  stdout: "pipe",
});
const output = Promise.all([
  new Response(server.stdout).text(),
  new Response(server.stderr).text(),
]);

async function waitUntilReady() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error("The compiled server exited before becoming ready");
    }
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) {
        return;
      }
    } catch {}
    await Bun.sleep(100);
  }
  throw new Error("The compiled server did not become ready within 30 seconds");
}

try {
  await waitUntilReady();
  const paths = [
    "/",
    "/menu",
    "/menu/main-courses",
    "/gallery",
    "/contact",
    "/legal",
    "/privacy",
    "/admin/login",
  ];
  const pages = await Promise.all(
    paths.map(async (path) => {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, 200, path);
      return [path, await response.text()] as const;
    })
  );
  const home = pages.find(([path]) => path === "/")?.[1] ?? "";
  assert.ok(home.includes('"@type":"Restaurant"'), "Restaurant metadata");
  assert.ok(
    !home.includes('href="/admin'),
    "Public/admin navigation isolation"
  );
  assert.ok(!home.includes("/_client-admin/"), "Public/admin bundle isolation");

  const [sitemap, robots, session, admin, missing] = await Promise.all([
    fetch(`${baseUrl}/sitemap.xml`),
    fetch(`${baseUrl}/robots.txt`),
    fetch(`${baseUrl}/api/auth/get-session`),
    fetch(`${baseUrl}/admin/content`, { redirect: "manual" }),
    fetch(`${baseUrl}/smoke-missing-page`),
  ]);
  assert.equal(sitemap.status, 200, "Sitemap");
  assert.ok((await sitemap.text()).includes("<urlset"));
  assert.equal(robots.status, 200, "Robots");
  assert.ok((await robots.text()).includes("Disallow: /admin"));
  assert.equal(session.status, 200, "Better Auth routing");
  assert.equal(await session.text(), "null");
  assert.equal(admin.status, 302, "Unauthenticated admin redirect");
  assert.equal(
    new URL(admin.headers.get("location") ?? "", baseUrl).href,
    `${baseUrl}/admin/login`
  );
  assert.equal(missing.status, 404, "Public not-found boundary");
  assert.ok((await missing.text()).includes("Cette table n’existe pas."));

  await createAdminAccount({
    email: adminEmail,
    name: "Production Smoke",
    password: adminPassword,
  });
  const signIn = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
    body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    headers: { "content-type": "application/json", Origin: baseUrl },
    method: "POST",
  });
  assert.equal(signIn.status, 200, "Admin sign-in");
  const cookie = signIn.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  await Promise.all(
    [
      "/admin",
      "/admin/menu",
      "/admin/gallery",
      "/admin/content",
      "/admin/hours",
      "/admin/reservations",
      "/admin/users",
    ].map(async (path) => {
      const response = await fetch(`${baseUrl}${path}`, {
        headers: { Cookie: cookie },
        signal: AbortSignal.timeout(15_000),
      });
      assert.equal(response.status, 200, path);
      assert.ok((await response.text()).includes("Production Smoke"), path);
    })
  );
  console.log(
    "Production smoke passed: public pages, SEO, auth and boundaries."
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await db.delete(user).where(eq(user.email, adminEmail));
  server.kill();
  await server.exited;
  const logs = await output;
  if (process.exitCode) {
    console.error(logs.join("\n"));
  }
}
