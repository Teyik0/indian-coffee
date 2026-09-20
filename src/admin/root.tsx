import { defineRootRoute, HeadContent, Scripts } from "@teyik0/furin";
import { AdminShell } from "@/components/admin/admin-shell";
import { readThemeCookie } from "@/components/admin/theme-toggle";
import { PortalScope } from "@/components/ui/portal-scope";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getApi } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import "@/styles/admin.css";

export const route = defineRootRoute()
  .config({ mode: "ssr" })
  .loader(async ({ request }) => {
    const { data } = await getApi().api.admin.session.get({
      headers: request.headers,
    });
    const theme = readThemeCookie(request.headers.get("cookie"));
    if (!data) {
      return { adminUser: null, pendingReservations: 0, theme };
    }

    const pending = await getApi().api.admin.reservations.get({
      headers: request.headers,
      query: { order: "desc", page: 1, pageSize: 1, status: ["PENDING"] },
    });

    return {
      adminUser: {
        email: data.user.email,
        name: data.user.name,
        role: data.user.role,
      },
      pendingReservations: pending.data?.total ?? 0,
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
