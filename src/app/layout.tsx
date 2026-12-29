import "./globals.css";
import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { SiteError } from "../components/error";
import { SiteNotFound } from "../components/not-found";
import { ShopProvider } from "../components/shop";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { site } from "../content/site";
import { getLegal, getPlaces, orderingOf, shopAddress } from "../lib/api";

export const route = defineRootRoute()
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => {
    const [places, legal] = await Promise.all([getPlaces(), getLegal()]);
    const { seller } = legal;
    const { email, phone } = seller ?? site;
    return {
      contact: { email, phone },
      ordering: orderingOf(places, legal),
      place: places[0] ?? null,
      seller,
      shop: shopAddress,
      hasTerms: legal.terms !== null,
    };
  })
  .error(SiteError)
  .notFound(SiteNotFound)
  .layout(({ children, contact, hasTerms, ordering, place, shop }) => (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body className="maison-madras isolate min-h-screen">
        <ShopProvider address={shop} ordering={ordering}>
          <SiteHeader phone={contact.phone} />
          <main id="contenu">{children}</main>
          <SiteFooter contact={contact} hasTerms={hasTerms} place={place} />
        </ShopProvider>
        <Scripts />
      </body>
    </html>
  ));
