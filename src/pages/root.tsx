import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { PublicFooter } from "@/components/public/public-footer";
import { api } from "@/lib/client";
import "@/styles/public.css";
import { Link } from "@teyik0/furin/link";
import {
  CompositeComponent,
  createCompositeComponent,
  renderServerComponent,
} from "@teyik0/furin/rsc";
import type { ReactNode } from "react";
import { Header } from "@/components/public/public-header";

export const route = defineRootRoute()
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content"],
  })
  .loader(async () => {
    const { data: content, error } = await api.content.get();
    if (error) {
      throw error;
    }

    const header = await createCompositeComponent<{ children: ReactNode }>(
      ({ children }) => (
        <>
          <a
            className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
            href="#contenu"
          >
            Aller au contenu
          </a>
          <header className="madras-header sticky top-0 z-40 border-paper/15 border-b bg-tamarind text-paper">
            <div className="mx-auto flex h-20 max-w-[90rem] items-center justify-between gap-4 px-5 lg:px-8">
              <Link className="group flex items-center gap-3" to="/">
                <img
                  alt="Indian Coffee"
                  className="size-12 rounded-full object-cover"
                  height={48}
                  src="/public/optimized/indian-coffee-logo-96.webp"
                  width={48}
                />
                <span className="flex flex-col">
                  <span className="font-display font-semibold text-xl leading-none tracking-tight transition group-hover:text-saffron">
                    Indian Coffee
                  </span>
                  <span className="mt-1 hidden text-[0.62rem] text-paper/55 uppercase tracking-[0.18em] sm:block">
                    Maison depuis 2012
                  </span>
                </span>
              </Link>

              {children}
            </div>
          </header>
        </>
      )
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
