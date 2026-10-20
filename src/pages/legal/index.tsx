import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { env } from "@/api/lib/env";
import { headLinks, socialMeta } from "@/lib/head";
import { LegalPage } from "./_legal-page";

export const route = defineRoute("/legal")
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content"],
  })
  .loader(async ({ content }) => ({
    legal: await renderServerComponent(<LegalPage {...(await content)} />),
  }))
  .head(() => ({
    links: headLinks({ href: `${env.APP_URL}/legal`, rel: "canonical" }),
    meta: [
      ...socialMeta({
        description:
          "Informations légales du restaurant Indian Coffee à Savigny-le-Temple.",
        image: `${env.APP_URL}/public/cover.webp`,
        title: "Mentions légales · Indian Coffee",
        url: `${env.APP_URL}/legal`,
      }),
      { content: "index, follow", name: "robots" },
    ],
  }))
  .page(({ legal }) => legal);
