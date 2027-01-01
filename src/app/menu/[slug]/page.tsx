import { defineRoute, notFound } from "@teyik0/furin";
import { t } from "elysia";
import { getMenu } from "../../../lib/api";
import { pageHead } from "../../../lib/head";
import { breadcrumbJsonLd, jsonLd } from "../../../lib/structured-data";
import { Menu } from "../components/menu";
import { KNOWN_SLUGS } from "../constants";

export const route = defineRoute("/menu/$slug/")
  .config({
    mode: "isr",
    params: t.Object({ slug: t.String() }),
    revalidate: 60,
  })
  .loader(async ({ params: { slug }, redirect }) => {
    const categories = await getMenu();
    const category = categories.find((entry) => entry.slug === slug);
    if (!category) {
      throw KNOWN_SLUGS.includes(slug) ? redirect("/menu", 308) : notFound();
    }
    return { categories, category };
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
  .page(({ categories, category }) => (
    <Menu categories={categories} slug={category.slug} />
  ));
