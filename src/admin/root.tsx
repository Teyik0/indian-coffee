import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { defer } from "@teyik0/furin/client";
import { AdminShell } from "@/components/admin/admin-shell";
import { ThemeProvider } from "@/components/admin/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { readThemeCookie } from "@/lib/admin-theme";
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
    <html
      className={theme === "dark" ? "dark" : undefined}
      lang="fr"
      style={{ colorScheme: theme }}
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body className="admin-shell min-h-screen bg-background text-foreground">
        <ThemeProvider initialTheme={theme}>
          <TooltipProvider>
            {path === "/admin/login" || path === "/admin/forbidden" ? (
              children
            ) : (
              <AdminShell sidebar={sidebar}>{children}</AdminShell>
            )}
            <Toaster position="top-right" />
          </TooltipProvider>
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  ));
