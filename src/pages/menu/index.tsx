import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { env } from "@/api/lib/env";
import { api } from "@/lib/client";
import { headLinks, socialMeta } from "@/lib/head";
import { menuJsonLd } from "@/lib/structured-data";
import { MenuHero } from "./_menu-hero";
import { MenuView } from "./_menu-view.client";

export const route = defineRoute("/menu")
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content", "menu"],
  })
  .loader(async () => {
    const { data: categories, error } = await api.menu.get.live();
    if (error) {
      throw error;
    }
    return {
      categories,
      hero: await renderServerComponent(<MenuHero />),
      total: categories.reduce(
        (sum, category) =>
          sum +
          category.sections.reduce(
            (sectionSum, section) => sectionSum + section.items.length,
            0
          ),
        0
      ),
    };
  })
  .head(({ categories, content, total }) => ({
    links: headLinks({ href: `${env.APP_URL}/menu`, rel: "canonical" }),
    meta: socialMeta({
      description: `${total} plats indiens et sri-lankais préparés maison, à Savigny-le-Temple. Prix, régimes et niveaux d’épice.`,
      image: `${env.APP_URL}/public/thali.webp`,
      title: "La carte · Indian Coffee",
      url: `${env.APP_URL}/menu`,
    }),
    scripts: [
      {
        children: JSON.stringify(
          menuJsonLd(categories, content, env.APP_URL)
        ).replaceAll("<", "\\u003c"),
        type: "application/ld+json",
      },
    ],
  }))
  .page(({ categories, hero }) => (
    <>
      {hero}
      <MenuView categories={categories} />
    </>
  ));
