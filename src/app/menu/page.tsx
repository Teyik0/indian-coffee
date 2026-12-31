import { defineRoute } from "@teyik0/furin";
import { PageHero } from "../../components/page-hero";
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
  .page(({ categories }) => (
    <>
      <PageHero
        accent="au fil des saisons."
        eyebrow="Cuisine de maison"
        image={{
          alt: "Thali de spécialités indiennes",
          height: 667,
          src: "/public/cover4.webp",
          width: 400,
        }}
        title="La carte,"
      >
        <p>
          Tout est préparé sur place, et la carte est mise à jour au fil du
          service.
        </p>
      </PageHero>
      <Menu categories={categories} />
    </>
  ));
