import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { env } from "@/api/lib/env";
import { api } from "@/lib/client";
import { headLinks, socialMeta } from "@/lib/head";
import { restaurantJsonLd } from "@/lib/structured-data";
import { collectSignatures } from "./_home/collect-signatures";
import { HomeShell } from "./_home/home-shell";

export const route = defineRoute("/")
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content", "menu", "gallery"],
  })
  .loader(async ({ content }) => {
    const [menuResult, galleryResult, siteContent] = await Promise.all([
      api.menu.get.live(),
      api.gallery.get.live({ query: { page: 1 } }),
      content,
    ]);
    if (menuResult.error) {
      throw menuResult.error;
    }
    if (galleryResult.error) {
      throw galleryResult.error;
    }
    return {
      home: await renderServerComponent(
        <HomeShell
          content={siteContent}
          gallery={galleryResult.data.images.slice(0, 5)}
          signatures={collectSignatures(menuResult.data)}
        />
      ),
    };
  })
  .head(({ content }) => ({
    links: headLinks(
      { href: "/public/favicon.webp", rel: "icon", type: "image/webp" },
      { href: env.APP_URL, rel: "canonical" }
    ),
    meta: socialMeta({
      description:
        "Cuisine indienne et sri-lankaise faite maison à Savigny-le-Temple. Carte, horaires et demande de réservation en ligne.",
      image: `${env.APP_URL}/public/cover.webp`,
      title: "Indian Coffee · Restaurant indien à Savigny-le-Temple",
      type: "restaurant",
      url: env.APP_URL,
    }),
    scripts: [
      {
        children: JSON.stringify(
          restaurantJsonLd(content, env.APP_URL)
        ).replaceAll("<", "\\u003c"),
        type: "application/ld+json",
      },
    ],
  }))
  .page(({ home }) => home);
