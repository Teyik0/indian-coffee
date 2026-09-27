import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { AdminShell } from "@/components/admin/admin-shell";
import { readThemeCookie } from "@/components/admin/theme-toggle";
import { PortalScope } from "@/components/ui/portal-scope";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import "@/styles/admin.css";

export const route = defineRootRoute()
  .config({ mode: "ssr" })
  .loader(async ({ request }) => {
    const { data, error } = await api().admin.sidebar.get({
      headers: request.headers,
    });
    const theme = readThemeCookie(request.headers.get("cookie"));
    if (error) {
      const statusCode = Number(error.status);
      if (statusCode !== 401 && statusCode !== 403) {
        throw new Response("Impossible de charger l’administration.", {
          status: statusCode,
        });
      }
      return {
        adminUser: null,
        pendingReservations: 0,
        theme,
      };
    }

    return {
      adminUser: {
        email: data.user.email,
        id: data.user.id,
        name: data.user.name,
        isAdmin: data.user.isAdmin,
      },
      pendingReservations: data.pendingReservations,
      theme,
    };
  })
  .layout(({ children, adminUser, theme, pendingReservations }) => (
    <html className={cn(theme === "dark" && "dark")} lang="fr">
      <head>
        <HeadContent />
      </head>
      <body>
        <TooltipProvider>
          <PortalScope className="admin-shell min-h-screen bg-background text-foreground">
            {adminUser ? (
              <AdminShell
                pendingReservations={pendingReservations}
                theme={theme}
                user={adminUser}
              >
                {children}
              </AdminShell>
            ) : (
              children
            )}
            <Toaster position="top-right" />
          </PortalScope>
        </TooltipProvider>
        <Scripts />
      </body>
    </html>
  ));
