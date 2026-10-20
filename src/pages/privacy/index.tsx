import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { env } from "@/api/lib/env";
import { headLinks } from "@/lib/head";
import { PrivacyPage } from "./_privacy-page";

export const route = defineRoute("/privacy")
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content"],
  })
  .loader(async ({ content }) => ({
    privacy: await renderServerComponent(<PrivacyPage {...(await content)} />),
  }))
  .head(() => ({
    links: headLinks({ href: `${env.APP_URL}/privacy`, rel: "canonical" }),
    meta: [
      { title: "Politique de confidentialité · Indian Coffee" },
      {
        name: "description",
        content:
          "Comment Indian Coffee traite les données transmises via le formulaire de réservation.",
      },
      { name: "robots", content: "index, follow" },
    ],
  }))
  .page(({ privacy }) => privacy);
