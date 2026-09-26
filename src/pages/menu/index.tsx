import { defineRoute } from "@teyik0/furin";
import { MenuView } from "@/components/public/menu-view";
import { publicImageSources } from "@/components/public/responsive-image";
import { apiRequest, getApi, runLoader } from "@/lib/api-client";
import { appUrl, headLinks, headScripts, socialMeta } from "@/lib/head";
import { jsonLdScript, menuJsonLd } from "@/lib/structured-data";
import { route as rootRoute } from "../root";

const menuLoader = async () =>
  await runLoader(async () => {
    const categories = await apiRequest((signal) =>
      getApi().api.menu.get({ fetch: { signal } })
    );
    return {
      categories,
      jsonLd: jsonLdScript(
        menuJsonLd(categories, { restaurantName: "Indian Coffee" }, appUrl)
      ),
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
  });

export const route = defineRoute()
  .config({
    layout: rootRoute,
    mode: "isr",
    revalidate: 300,
    tags: ["content", "menu"],
  })
  .loader(menuLoader)
  .head(({ jsonLd, total }) => ({
    links: headLinks({ href: `${appUrl}/menu`, rel: "canonical" }),
    meta: socialMeta({
      description: `${total} plats indiens et sri-lankais préparés maison, à Savigny-le-Temple. Prix, régimes et niveaux d’épice.`,
      image: `${appUrl}/public/thali.webp`,
      title: "La carte · Indian Coffee",
      url: `${appUrl}/menu`,
    }),
    scripts: headScripts({
      children: jsonLd,
      type: "application/ld+json",
    }),
  }))
  .page(({ categories }) => (
    <>
      <MenuHero />
      <MenuView categories={categories} />
    </>
  ));

function MenuHero() {
  return (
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
  );
}
