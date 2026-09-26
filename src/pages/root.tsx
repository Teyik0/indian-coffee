import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { PortalScope } from "@/components/ui/portal-scope";
import { api } from "@/lib/client";
import { appUrl } from "@/lib/head";
import { jsonLdScript, restaurantJsonLd } from "@/lib/structured-data";
import "@/styles/public.css";

export const route = defineRootRoute()
  .config({
    mode: "isr",
    revalidate: 300,
    tags: ["content"],
  })
  .loader(async () => {
    const { data: content, error } = await api().content.get();
    if (error) {
      throw new Response(error.value.message, {
        status: error.status,
      });
    }
    return {
      ...content,
      jsonLd: jsonLdScript(restaurantJsonLd(content, appUrl)),
    };
  })
  .layout(
    ({ children, params: _params, path: _path, query: _query, ...content }) => (
      <html lang="fr">
        <head>
          <HeadContent />
        </head>
        <body>
          <PortalScope className="maison-madras isolate min-h-screen">
            <PublicHeader openState={content.openState} phone={content.phone} />
            <main id="contenu">{children}</main>
            <PublicFooter content={content} />
          </PortalScope>
          <Scripts />
        </body>
      </html>
    )
  );
