import { defineRoute } from "@teyik0/furin";
import { getMenu } from "../../lib/api";
import { pageHead } from "../../lib/head";
import { jsonLd, menuJsonLd } from "../../lib/structured-data";
import { Menu } from "./components/menu";

export const route = defineRoute("/menu/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => ({ categories: await getMenu() }))
  .head(({ categories }) => ({
    ...pageHead({
      description:
        "Entrées, plats, spécialités et desserts indiens et sri-lankais préparés maison à Savigny-le-Temple, avec leurs prix.",
      image: "/public/thali.webp",
      path: "/menu",
      title: "Carte du restaurant indien · Indian Coffee Savigny-le-Temple",
    }),
    scripts: [jsonLd(menuJsonLd(categories))],
  }))
  .page(({ categories }) => <Menu categories={categories} />);
