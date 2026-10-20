import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { api } from "@/lib/client";
import "@/styles/public.css";
import {
  CompositeComponent,
  createCompositeComponent,
  renderServerComponent,
} from "@teyik0/furin/rsc";
import type { ReactNode } from "react";
import { HeaderShell } from "./_layout/header-shell";
import { PublicFooter } from "./_layout/public-footer";
import { Header } from "./_layout/public-header.client";

export const route = defineRootRoute()
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content"],
  })
  .loader(async () => {
    const { data: content, error } = await api.content.get.live();
    if (error) {
      throw error;
    }

    const header = await createCompositeComponent<{ children: ReactNode }>(
      ({ children }) => <HeaderShell>{children}</HeaderShell>
    );
    const footer = await renderServerComponent(
      <PublicFooter content={content} />
    );
    return { content, header, footer };
  })
  .layout(({ children, content, header, footer }) => (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body className="maison-madras isolate min-h-screen">
        <CompositeComponent src={header}>
          <Header phone={content.phone} />
        </CompositeComponent>
        <main id="contenu">{children}</main>
        {footer}
        <Scripts />
      </body>
    </html>
  ));
