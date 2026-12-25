import { defineRoute, notFound } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { t } from "elysia";
import { pageHead } from "@/lib/head";
import { getMenu } from "@/lib/rechop";
import { breadcrumbJsonLd, jsonLd } from "@/lib/structured-data";
import { MenuCategoryHero } from "../_components/menu-category-hero";
import { MenuView } from "../_components/menu-view.client";

/** Search engines know these pages: without their category, they lead to the menu. */
const KNOWN_SLUGS = [
  "boissons",
  "desserts",
  "entrees",
  "menus",
  "plats",
  "plats-vegetariens",
  "specialites",
  "vins",
];

export const route = defineRoute("/menu/$slug/")
  .config({
    mode: "isr",
    params: t.Object({ slug: t.String() }),
    revalidate: 60,
  })
  .loader(async ({ params: { slug }, redirect }) => {
    const menu = await getMenu();
    const category = menu.find((entry) => entry.slug === slug);
    if (!category) {
      throw KNOWN_SLUGS.includes(slug) ? redirect("/menu", 308) : notFound();
    }
    return {
      category,
      hero: await renderServerComponent(
        <MenuCategoryHero title={category.name} />
      ),
    };
  })
  .head(({ category: { name, slug } }) => ({
    ...pageHead({
      description: `${name} : la sélection et les prix d’Indian Coffee, restaurant indien à Savigny-le-Temple.`,
      image: "/public/thali.webp",
      path: `/menu/${slug}`,
      title: `${name} · Indian Coffee`,
    }),
    scripts: [
      jsonLd(
        breadcrumbJsonLd([
          { name: "Accueil", path: "/" },
          { name: "La carte", path: "/menu" },
          { name, path: `/menu/${slug}` },
        ])
      ),
    ],
  }))
  .page(({ category, hero }) => (
    <>
      {hero}
      <MenuView categories={[category]} />
    </>
  ));
