import assert from "node:assert/strict";
import { STUB_STORE_ID, startStub, stubBackOffice } from "./rechop-stub";

/** Runs the compiled server against a stand-in for Rechop. Build first. */

const READY_IN_MS = 30_000;
const rechop = startStub();
const port = 35_000 + Math.floor(Math.random() * 1000);
const origin = `http://127.0.0.1:${port}`;

const site = Bun.spawn(["./.furin/build/bun/server"], {
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: String(port),
    RECHOP_API_URL: rechop.url,
    RECHOP_STORE_ID: STUB_STORE_ID,
    SITE_URL: origin,
    ...stubBackOffice(rechop.url),
  },
  stderr: "inherit",
  stdout: "ignore",
});

async function answers() {
  try {
    const { ok } = await fetch(`${origin}/_furin/health/ready`);
    return ok;
  } catch {
    return false;
  }
}

async function waitUntilReady(deadline: number): Promise<void> {
  assert.equal(site.exitCode, null, "The server exited before being ready");
  assert.ok(Date.now() < deadline, "The server was not ready in time");
  if (!(await answers())) {
    await Bun.sleep(100);
    await waitUntilReady(deadline);
  }
}

async function visit(path: string, status = 200) {
  const response = await fetch(`${origin}${path}`, { redirect: "manual" });
  assert.equal(response.status, status, path);
  return { html: await response.text(), response };
}

const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");

/** The way to Rechop and back, as a browser follows it. */
async function signIn() {
  const { response: left } = await visit("/admin/entrer", 303);
  const consent = await fetch(left.headers.get("location") ?? "", {
    redirect: "manual",
  });
  const back = await fetch(consent.headers.get("location") ?? "", {
    headers: { cookie: cookiesOf(left) },
    redirect: "manual",
  });
  return cookiesOf(back);
}

/** Text that each page has to show, most of it read in Rechop. */
const PAGES: [path: string, ...texts: string[]][] = [
  [
    "/",
    '"@type":"Restaurant"',
    "Butter chicken",
    "Orée du Bois",
    "Nos plats indiens, en cuisine",
    "Manger indien à Savigny-le-Temple",
  ],
  ["/menu", "Samossa viande", '"name":"Crevettes 3 pièces","price":"7.50"'],
  ["/menu/", "La carte"],
  [
    "/menu/entrees",
    "au fil des saisons.",
    "Gambas tandoori",
    'href="/menu/plats-vegetariens#carte"',
  ],
  ["/menu/plats-vegetariens", "Thali"],
  ["/menu/boissons", "Rouge 62,5 cl"],
  ["/menu/menus", "Menu indian coffee"],
  ["/menu/specialites", "Chicken 65", "Naan à l’ail"],
  ["/galerie", "Butter chicken et riz basmati", "Agrandir : photo 4"],
  ["/contact", "+33 1 00 00 00 00", "Orée du Bois", "11h00"],
  ["/legal", "Société d’exemple", "Médiateur d’exemple"],
  ["/privacy", "aucun cookie"],
  ["/conditions-de-vente", "ne vend pas en ligne"],
  ["/panier", "La commande en ligne n’est pas ouverte", "noindex"],
  ["/commande", "La commande en ligne n’est pas ouverte", "noindex"],
  ["/merci", "noindex"],
  ["/sitemap.xml", "<urlset", "/menu/plats-vegetariens"],
  ["/robots.txt", "/sitemap.xml"],
];

try {
  await waitUntilReady(Date.now() + READY_IN_MS);

  await Promise.all(
    PAGES.map(async ([path, ...texts]) => {
      const { html } = await visit(path);
      for (const text of texts) {
        assert.ok(html.includes(text), `${path} shows ${text}`);
      }
      assert.ok(!html.includes("<form"), `${path} has no form`);
      // Rechop takes no order in the stub: nothing on the site offers one.
      assert.ok(!html.includes('href="/panier"'), `${path} has no cart`);
      assert.ok(!html.includes("Ajouter au panier"), `${path} sells nothing`);
    })
  );

  const { response: noWines } = await visit("/menu/vins", 308);
  assert.equal(
    new URL(noWines.headers.get("location") ?? "", origin).pathname,
    "/menu"
  );
  await Promise.all(
    ["/menu/inconnue", "/inconnue", "/api/menu"].map(async (path) => {
      const { html } = await visit(path, 404);
      assert.ok(html.includes("Cette table n’existe pas."), path);
    })
  );

  const { response: signedOut } = await visit("/admin", 303);
  assert.equal(
    new URL(signedOut.headers.get("location") ?? "", origin).pathname,
    "/admin/connexion"
  );
  const { html: signInPage } = await visit("/admin/connexion");
  assert.ok(signInPage.includes("Se connecter avec Rechop"), "Sign-in page");
  const cookie = await signIn();
  await Promise.all(
    [
      ["/admin", "Samossa viande"],
      ["/admin?categorie=menus", "Menu indian coffee"],
      ["/admin/galerie", "Butter chicken et riz basmati"],
      ["/admin/horaires", "Jour de l’An"],
    ].map(async ([path = "", text = ""]) => {
      const page = await fetch(`${origin}${path}`, { headers: { cookie } });
      assert.ok((await page.text()).includes(text), `${path} shows ${text}`);
      assert.ok(page.headers.get("cache-control")?.includes("no-store"), path);
      assert.equal(page.headers.get("x-frame-options"), "DENY", path);
    })
  );
  const dish = {
    amount: 950,
    categoryId: rechop.shelf.categories[0]?.id,
    description: "Crêpe de riz",
    name: "Dosa",
  };
  const body = new FormData();
  body.set("dish", JSON.stringify(dish));
  body.set("photo", new File(["photo"], "dosa.jpg", { type: "image/jpeg" }));
  const added = await fetch(`${origin}/admin/api/plats`, {
    body,
    headers: { cookie, origin },
    method: "POST",
  });
  assert.equal(added.status, 200, "A dish is added");
  assert.equal(rechop.shelf.dishes.at(-1)?.name, "dosa");

  rechop.state.down = true;
  await visit("/menu");
  const { html: outage } = await visit("/menu/desserts", 500);
  assert.ok(outage.includes("+33 (0)1 60 63 54 97"), "Phone during an outage");

  console.log(
    "Smoke passed: pages, order pages closed, known addresses, 404, back-office and Rechop outage."
  );
} finally {
  site.kill("SIGKILL");
  await rechop.server.stop(true);
}
