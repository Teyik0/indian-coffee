import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { defer } from "@teyik0/furin/client";
import { AdminShell } from "@/components/admin/admin-shell";
import { readThemeCookie } from "@/components/admin/theme-toggle";
import { PortalScope } from "@/components/ui/portal-scope";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { api } from "@/lib/client";
import "@/styles/admin.css";

export const route = defineRootRoute()
  .config({ mode: "ssr" })
  .loader(({ request }) => {
    const sidebar = (async () => {
      const { data, error } = await api.admin.sidebar.get({
        fetch: { signal: request.signal },
        headers: request.headers,
      });
      if (error && error.status !== 401 && error.status !== 403) {
        throw error;
      }
      return data;
    })();
    return defer({
      sidebar,
      theme: readThemeCookie(request.headers.get("cookie")),
    });
  })
  .layout(({ children, path, sidebar, theme }) => (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script>
          {
            'document.documentElement.classList.toggle("dark",document.cookie.split("; ").includes("ic-admin-theme=dark"))'
          }
        </script>
        <HeadContent />
      </head>
      <body>
        <TooltipProvider>
          <PortalScope className="admin-shell min-h-screen bg-background text-foreground">
            {path === "/admin/login" || path === "/admin/forbidden" ? (
              children
            ) : (
              <AdminShell sidebar={sidebar} theme={theme}>
                {children}
              </AdminShell>
            )}
            <Toaster position="top-right" />
          </PortalScope>
        </TooltipProvider>
        <Scripts />
      </body>
    </html>
  ));
