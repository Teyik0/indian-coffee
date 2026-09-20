import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import * as Effect from "effect4/Effect";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { PortalScope } from "@/components/ui/portal-scope";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { apiEffect, getApi, runLoaderEffect } from "@/lib/api-client";
import { appUrl } from "@/lib/head";
import { jsonLdScript, restaurantJsonLd } from "@/lib/structured-data";
import "@/styles/public.css";

export const route = defineRootRoute()
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content"],
  })
  .loader(() =>
    runLoaderEffect(
      Effect.gen(function* () {
        const content = yield* apiEffect((signal) =>
          getApi().api.content.get({ fetch: { signal } })
        );
        return {
          ...content,
          jsonLd: jsonLdScript(restaurantJsonLd(content, appUrl)),
        };
      })
    )
  )
  .layout(
    ({ children, params: _params, path: _path, query: _query, ...content }) => (
      <html lang="fr">
        <head>
          <HeadContent />
        </head>
        <body>
          <TooltipProvider>
            <PortalScope className="maison-madras isolate min-h-screen">
              <PublicHeader
                openState={content.openState}
                phone={content.phone}
              />
              <main id="contenu">{children}</main>
              <PublicFooter content={content} />
              <Toaster position="top-right" />
            </PortalScope>
          </TooltipProvider>
          <Scripts />
        </body>
      </html>
    )
  );
