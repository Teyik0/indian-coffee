import "./globals.css";
import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { OfficeError, OfficeNotFound } from "./components/office-screens";
import { TooltipProvider } from "./components/ui/tooltip";

export const route = defineRootRoute()
  .config({ mode: "ssr" })
  .error(OfficeError)
  .notFound(OfficeNotFound)
  .head(() => ({
    links: [{ href: "/public/favicon.webp", rel: "icon", type: "image/webp" }],
    meta: [{ title: "Back-office · Indian Coffee" }],
  }))
  .layout(({ children }) => (
    <html lang="fr">
      <head>
        <HeadContent />
      </head>
      <body className="isolate">
        <TooltipProvider>{children}</TooltipProvider>
        <Scripts />
      </body>
    </html>
  ));
