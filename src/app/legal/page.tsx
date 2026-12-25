import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { pageHead } from "@/lib/head";
import { LegalPage } from "./_components/legal-page";

export const route = defineRoute("/legal/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async ({ contact, seller }) => ({
    legal: await renderServerComponent(
      <LegalPage contact={await contact} seller={await seller} />
    ),
  }))
  .head(() =>
    pageHead({
      description:
        "Informations légales du restaurant Indian Coffee à Savigny-le-Temple.",
      image: "/public/cover.webp",
      path: "/legal",
      title: "Mentions légales · Indian Coffee",
    })
  )
  .page(({ legal }) => legal);
