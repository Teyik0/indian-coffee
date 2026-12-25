import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { pageHead } from "@/lib/head";
import { PrivacyPage } from "./_components/privacy-page";

export const route = defineRoute("/privacy/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async ({ contact, seller }) => {
    const [{ email }, identity] = await Promise.all([contact, seller]);
    return {
      privacy: await renderServerComponent(
        <PrivacyPage email={email} seller={identity} />
      ),
    };
  })
  .head(() =>
    pageHead({
      description:
        "Le site d’Indian Coffee ne demande aucune donnée personnelle. Ce que votre visite transmet malgré tout, et à qui.",
      image: "/public/cover.webp",
      path: "/privacy",
      title: "Politique de confidentialité · Indian Coffee",
    })
  )
  .page(({ privacy }) => privacy);
