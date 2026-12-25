import "./globals.css";
import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { SiteError } from "../components/error";
import { SiteNotFound } from "../components/not-found";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { site } from "../content/site";
import { getPlace, getSeller } from "../lib/api";

export const route = defineRootRoute()
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => {
    const [place, seller] = await Promise.all([getPlace(), getSeller()]);
    const { email, phone } = seller ?? site;
    return { contact: { email, phone }, place, seller };
  })
  .error(SiteError)
  .notFound(SiteNotFound)
  .layout(({ children, contact, place }) => (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body className="maison-madras isolate min-h-screen">
        <SiteHeader phone={contact.phone} />
        <main id="contenu">{children}</main>
        <SiteFooter contact={contact} place={place} />
        <Scripts />
      </body>
    </html>
  ));
