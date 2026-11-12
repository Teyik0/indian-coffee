import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { env } from "@/api/lib/env";
import { headLinks, socialMeta } from "@/lib/head";
import { VisualsPage } from "./_visuals-page";

export const route = defineRoute("/visuals/")
  .config({ mode: "isr", revalidate: 300 })
  .loader(async () => ({
    visuals: await renderServerComponent(<VisualsPage />),
  }))
  .head(() => ({
    links: headLinks({ href: `${env.APP_URL}/visuals`, rel: "canonical" }),
    meta: [
      ...socialMeta({
        description:
          "Trois directions artistiques proposées pour le site Indian Coffee.",
        image: `${env.APP_URL}/public/cover1.webp`,
        title: "Pistes visuelles · Indian Coffee",
        url: `${env.APP_URL}/visuals`,
      }),
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ visuals }) => visuals);
