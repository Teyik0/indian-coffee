import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import "@/styles/public.css";
import {
  CompositeComponent,
  createCompositeComponent,
  renderServerComponent,
} from "@teyik0/furin/rsc";
import type { ReactNode } from "react";
import { site } from "@/content/site";
import { getPlace, getSeller } from "@/lib/rechop";
import { PublicError } from "./_error";
import { HeaderShell } from "./_layout/header-shell";
import { PublicFooter } from "./_layout/public-footer";
import { Header } from "./_layout/public-header.client";
import { PublicNotFound } from "./_not-found";

export const route = defineRootRoute()
  .config({ mode: "isr", revalidate: 60 })
  .loader(async () => {
    const [place, seller] = await Promise.all([getPlace(), getSeller()]);
    const { email, phone } = seller ?? site;
    const contact = { email, phone };
    return {
      contact,
      footer: await renderServerComponent(
        <PublicFooter contact={contact} place={place} />
      ),
      header: await createCompositeComponent<{ children: ReactNode }>(
        ({ children }) => <HeaderShell>{children}</HeaderShell>
      ),
      place,
      seller,
    };
  })
  .error(PublicError)
  .notFound(PublicNotFound)
  .layout(({ children, contact, footer, header }) => (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body className="maison-madras isolate min-h-screen">
        <CompositeComponent src={header}>
          <Header phone={contact.phone} />
        </CompositeComponent>
        <main id="contenu">{children}</main>
        {footer}
        <Scripts />
      </body>
    </html>
  ));
