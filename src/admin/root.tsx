import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { AdminShell } from "@/components/admin/admin-shell";
import { readThemeCookie } from "@/components/admin/theme-toggle";
import { PortalScope } from "@/components/ui/portal-scope";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";
import "@/styles/admin.css";

const TRAILING_SLASHES = /\/+$/;

export const route = defineRootRoute()
  .config({ mode: "ssr" })
  .loader(async ({ request, redirect }) => {
    const pathname =
      new URL(request.url).pathname.replace(TRAILING_SLASHES, "") || "/";
    const adminPrefix =
      pathname === "/admin" || pathname.startsWith("/admin/") ? "/admin" : "";
    const pagePath = pathname.slice(adminPrefix.length) || "/";
    const isOpenPage = pagePath === "/login" || pagePath === "/forbidden";
    const { data, error } = await api().admin.sidebar.get({
      headers: request.headers,
    });
    const theme = readThemeCookie(request.headers.get("cookie"));
    if (!data) {
      if (error?.status !== 401 && error?.status !== 403) {
        throw new Response("Impossible de charger l’administration.", {
          status: error?.status ?? 500,
        });
      }
      if (!isOpenPage) {
        throw redirect(
          `${adminPrefix}/${error.status === 403 ? "forbidden" : "login"}`,
          302
        );
      }
      return {
        adminAccess:
          error?.status === 403 ? ("forbidden" as const) : ("login" as const),
        adminUser: null,
        pendingReservations: 0,
        theme,
      };
    }

    return {
      adminAccess: "granted" as const,
      adminUser: {
        email: data.user.email,
        id: data.user.id,
        name: data.user.name,
        role: data.user.role,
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
