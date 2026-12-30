import { furin } from "@teyik0/furin";
import { Elysia } from "elysia";
import { initLogger } from "evlog";
import { guard } from "./admin/lib/load";
import { adminRoutes } from "./admin/lib/routes";
import { site } from "./content/site";
import { getCategories } from "./lib/api";

initLogger({ env: { service: "indian-coffee" } });

const PAGES = ["/", "/menu", "/galerie", "/contact", "/legal", "/privacy"];

const app = new Elysia()
  .get("/sitemap.xml", async () => {
    const categories = await getCategories();
    const urls = [
      ...PAGES,
      ...categories.map(({ slug }) => `/menu/${slug}`),
    ].map((path) => `<url><loc>${new URL(path, site.url).href}</loc></url>`);
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>
`,
      { headers: { "content-type": "application/xml; charset=utf-8" } }
    );
  })
  .get(
    "/robots.txt",
    () =>
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${site.url}/sitemap.xml\n`
  )
  .use(adminRoutes)
  .use(
    await furin({
      beforeHandle: guard,
      pagesDir: "./src/admin",
      prefix: "/admin",
      style: "nextjs",
    })
  )
  .use(await furin({ style: "nextjs" }));

export const port = Number(Bun.env.PORT ?? 3000);

if (import.meta.main) {
  app.listen(port, (server) => {
    console.info(`Indian Coffee : http://localhost:${server.port}`);
  });
}
export default app;
