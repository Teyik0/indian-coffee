import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import type { ReactNode } from "react";
import type { SiteContent } from "@/api/modules/content/model";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { api } from "@/lib/client";
import "@/styles/public.css";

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
    return { content };
  })
  .layout(
    ({ children, content }: { children: ReactNode; content?: SiteContent }) => (
      <html lang="fr">
        <head>
          <HeadContent />
        </head>
        <body className="maison-madras isolate min-h-screen">
          {content ? <PublicHeader phone={content.phone} /> : null}
          <main id="contenu">{children}</main>
          {content ? <PublicFooter content={content} /> : null}
          <Scripts />
        </body>
      </html>
    )
  );
