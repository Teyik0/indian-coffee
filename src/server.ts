import { furin } from "@teyik0/furin";
import { Elysia } from "elysia";
import { initLogger } from "evlog";
import { site } from "@/content/site";
import { env } from "@/lib/env";
import { getMenu } from "@/lib/rechop";

initLogger({ env: { service: "indian-coffee" } });

const PAGES = ["/", "/menu", "/galerie", "/contact", "/legal", "/privacy"];

const app = new Elysia({ name: "indian-coffee" })
  .get(
    "/robots.txt",
    () => `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`
  )
  .get("/sitemap.xml", async ({ set }) => {
    const menu = await getMenu();
    const urls = [...PAGES, ...menu.map(({ slug }) => `/menu/${slug}`)].map(
      (path) => `<url><loc>${new URL(path, site.url).href}</loc></url>`
    );
    set.headers["content-type"] = "application/xml; charset=utf-8";
    return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`;
  })
  .use(await furin({ pagesDir: "./src/pages", style: "nextjs" }));

if (import.meta.main) {
  app.listen(env.PORT);
  console.log(`server_started on http://localhost:${env.PORT}`);
}

export default app;
