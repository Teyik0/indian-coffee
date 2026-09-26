import { defineRoute } from "@teyik0/furin";
import * as v from "valibot";
import { MenuView } from "@/components/public/menu-view";
import { apiRequest, getApi, runLoader } from "@/lib/api-client";
import { appUrl, headLinks, headScripts, socialMeta } from "@/lib/head";
import { routeParams } from "@/lib/route-params";
import { breadcrumbJsonLd, jsonLdScript } from "@/lib/structured-data";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({
    layout: rootRoute,
    mode: "isr",
    params: routeParams(v.object({ slug: v.string() })),
    revalidate: 300,
    tags: ["content", "menu"],
  })
  .loader(({ params }) =>
    runLoader(async () => {
      const { slug } = params;
      const categories = await apiRequest((signal) =>
        getApi().api.menu.get({
          fetch: { signal },
          query: { category: slug },
        })
      );
      const title = categories[0]?.name ?? "La carte";
      const description = categories[0]?.description ?? "";
      return {
        categories,
        description,
        jsonLd: jsonLdScript(
          breadcrumbJsonLd(
            [
              { name: "Accueil", path: "/" },
              { name: "La carte", path: "/menu" },
              { name: title, path: `/menu/${slug}` },
            ],
            appUrl
          )
        ),
        slug,
        title,
      };
    })
  )
  .head(({ title, description, slug, jsonLd }) => ({
    links: headLinks({
      href: `${appUrl}/menu/${slug}`,
      rel: "canonical",
    }),
    meta: socialMeta({
      description:
        description ||
        `Découvrez notre sélection « ${title} » chez Indian Coffee à Savigny-le-Temple.`,
      image: `${appUrl}/public/thali.webp`,
      title: `${title} · Indian Coffee`,
      url: `${appUrl}/menu/${slug}`,
    }),
    scripts: headScripts({
      children: jsonLd,
      type: "application/ld+json",
    }),
  }))
  .page(({ categories, title, description }) => (
    <>
      <MenuCategoryHero description={description} title={title} />
      <MenuView categories={categories} />
    </>
  ));

function MenuCategoryHero({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className="madras-page-hero madras-page-hero-compact grain">
      <div className="madras-page-hero-inner">
        <div className="madras-page-hero-copy">
          <nav aria-label="Fil d’Ariane" className="mb-6">
            <ol className="flex flex-wrap items-center gap-2 text-paper/70 text-sm">
              <li>
                <a className="hover:text-saffron" href="/">
                  Accueil
                </a>
              </li>
              <li aria-hidden>/</li>
              <li>
                <a className="hover:text-saffron" href="/menu">
                  La carte
                </a>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page">{title}</li>
            </ol>
          </nav>
          <h1>{title}</h1>
          {description ? <p>{description}</p> : null}
        </div>
      </div>
    </section>
  );
}
