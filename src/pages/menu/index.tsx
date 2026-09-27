import { defineRoute } from "@teyik0/furin";
import { env } from "@/api/lib/env";
import { MenuView } from "@/components/public/menu-view";
import { publicImageSources } from "@/components/public/responsive-image";
import { api } from "@/lib/client";
import { headLinks, socialMeta } from "@/lib/head";
import { menuJsonLd } from "@/lib/structured-data";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({
    layout: rootRoute,
    mode: "isr",
    revalidate: 300,
    tags: ["content", "menu"],
  })
  .loader(async () => {
    const { data: categories, error } = await api().menu.get();
    if (error) {
      throw new Response("La requête a échoué.", {
        status: error.status,
      });
    }
    return {
      categories,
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
  .head(({ categories, restaurantName, total }) => ({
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
          menuJsonLd(categories, { restaurantName }, env.APP_URL)
        ).replaceAll("<", "\\u003c"),
        type: "application/ld+json",
      },
    ],
  }))
  .page(({ categories }) => (
    <>
      <section className="madras-page-hero grain">
        <div className="madras-page-hero-inner">
          <div className="madras-page-hero-copy">
            <p className="eyebrow mb-5 text-saffron">Cuisine de maison</p>
            <h1>
              La carte,
              <br />
              <em>au fil des saisons.</em>
            </h1>
            <p>
              Tout est préparé sur place. Les plats marqués indisponibles
              reviendront : la carte est mise à jour au fil du service.
            </p>
          </div>
          <div className="madras-page-hero-image">
            <img
              alt="Thali de spécialités indiennes"
              decoding="async"
              fetchPriority="high"
              height={667}
              sizes="(max-width: 1024px) 100vw, 55vw"
              {...publicImageSources("/public/cover4.webp")}
              width={400}
            />
          </div>
        </div>
      </section>
      <MenuView categories={categories} />
    </>
  ));
