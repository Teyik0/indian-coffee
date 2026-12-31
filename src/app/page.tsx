import { defineRoute } from "@teyik0/furin";
import { site } from "../content/site";
import { getSignatures } from "../lib/api";
import { pageHead } from "../lib/head";
import { jsonLd, restaurantJsonLd } from "../lib/structured-data";
import { Craving } from "./components/craving";
import { Hero } from "./components/hero";
import { Kitchen } from "./components/kitchen";
import { Signatures } from "./components/signatures";

export const route = defineRoute("/")
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => ({ signatures: await getSignatures() }))
  .head(({ contact, place }) => ({
    ...pageHead({
      description:
        "Restaurant et fast food indien à Savigny-le-Temple (77) : cheese naan, butter chicken, biryani et naandwichs faits maison, sur place ou à emporter.",
      image: "/public/cover.webp",
      path: "/",
      title: "Indian Coffee · Fast food indien à Savigny-le-Temple",
      type: "restaurant",
    }),
    scripts: [jsonLd(restaurantJsonLd(contact, place))],
  }))
  .page(({ place, signatures }) => (
    <>
      <Hero place={place} />
      <Kitchen />
      <Facts />
      <Signatures dishes={signatures} />
      <Craving />
    </>
  ));

const FACTS = [
  { detail: "Épices torréfiées, sauces mijotées", title: "Préparé maison" },
  {
    detail: `À Savigny-le-Temple depuis ${site.openedIn}`,
    title: "Une maison familiale",
  },
  { detail: "À quelques minutes de Carré Sénart", title: "Facile d’accès" },
];

const Facts = () => (
  <ul className="mx-auto grid max-w-[90rem] gap-x-10 gap-y-6 px-5 pt-16 sm:grid-cols-3 sm:pt-20 lg:px-8">
    {FACTS.map(({ detail, title }) => (
      <li key={title}>
        <strong className="block font-display text-heading font-normal">
          {title}
        </strong>
        <span className="text-muted-foreground">{detail}</span>
      </li>
    ))}
  </ul>
);
