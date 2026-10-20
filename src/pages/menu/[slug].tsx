import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import * as v from "valibot";
import { env } from "@/api/lib/env";
import { api } from "@/lib/client";
import { headLinks, socialMeta } from "@/lib/head";
import { routeParams } from "@/lib/route-params";
import { breadcrumbJsonLd } from "@/lib/structured-data";
import { MenuCategoryHero } from "./_menu-category-hero";
import { MenuView } from "./_menu-view.client";

const paramsSchema = routeParams(v.object({ slug: v.string() }));

export const route = defineRoute("/menu/[slug]")
  .config({
    mode: "isr",
    params: paramsSchema,
    revalidate: 300,
    tags: ["content", "menu"],
  })
  .loader(async ({ params }) => {
    const { slug } = params;
    const { data: categories, error } = await api.menu.get.live({
      query: { category: slug },
    });
    if (error) {
      throw error;
    }
    const title = categories[0]?.name ?? "La carte";
    const description = categories[0]?.description ?? "";
    return {
      categories,
      description,
      hero: await renderServerComponent(
        <MenuCategoryHero description={description} title={title} />
      ),
      slug,
      title,
    };
  })
  .head(({ title, description, slug }) => ({
    links: headLinks({
      href: `${env.APP_URL}/menu/${slug}`,
      rel: "canonical",
    }),
    meta: socialMeta({
      description:
        description ||
        `Découvrez notre sélection « ${title} » chez Indian Coffee à Savigny-le-Temple.`,
      image: `${env.APP_URL}/public/thali.webp`,
      title: `${title} · Indian Coffee`,
      url: `${env.APP_URL}/menu/${slug}`,
    }),
    scripts: [
      {
        children: JSON.stringify(
          breadcrumbJsonLd(
            [
              { name: "Accueil", path: "/" },
              { name: "La carte", path: "/menu" },
              { name: title, path: `/menu/${slug}` },
            ],
            env.APP_URL
          )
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
