import { defineRoute } from "@teyik0/furin";
import { renderServerComponent } from "@teyik0/furin/rsc";
import { pageHead } from "@/lib/head";
import { getSignatures } from "@/lib/rechop";
import { jsonLd, restaurantJsonLd } from "@/lib/structured-data";
import { HomeShell } from "./_components/home-shell";

export const route = defineRoute("/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async ({ contact, place }) => {
    const [signatures, { phone }, restaurant] = await Promise.all([
      getSignatures(),
      contact,
      place,
    ]);
    return {
      home: await renderServerComponent(
        <HomeShell phone={phone} place={restaurant} signatures={signatures} />
      ),
    };
  })
  .head(({ contact, place }) => ({
    ...pageHead({
      description:
        "Cuisine indienne et sri-lankaise faite maison à Savigny-le-Temple. Carte, prix, horaires et accès.",
      image: "/public/cover.webp",
      path: "/",
      title: "Indian Coffee · Restaurant indien à Savigny-le-Temple",
      type: "restaurant",
    }),
    scripts: [jsonLd(restaurantJsonLd(contact, place))],
  }))
  .page(({ home }) => home);
