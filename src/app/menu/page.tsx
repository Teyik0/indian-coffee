import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { pageHead } from "@/lib/head";
import { getMenu } from "@/lib/rechop";
import { jsonLd, menuJsonLd } from "@/lib/structured-data";
import { MenuHero } from "./_components/menu-hero";
import { MenuView } from "./_components/menu-view.client";

export const route = defineRoute("/menu/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => ({
    categories: await getMenu(),
    hero: await renderServerComponent(<MenuHero />),
  }))
  .head(({ categories }) => ({
    ...pageHead({
      description:
        "Entrées, plats, spécialités et desserts indiens et sri-lankais préparés maison à Savigny-le-Temple, avec leurs prix.",
      image: "/public/thali.webp",
      path: "/menu",
      title: "La carte · Indian Coffee",
    }),
    scripts: [jsonLd(menuJsonLd(categories))],
  }))
  .page(({ categories, hero }) => (
    <>
      {hero}
      <MenuView categories={categories} />
    </>
  ));
