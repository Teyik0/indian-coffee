import { Await } from "@teyik0/furin/client";
import { useRouter } from "@teyik0/furin/link";
import {
  CalendarClockIcon,
  ChevronsUpDownIcon,
  ExternalLinkIcon,
  GalleryVerticalEndIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  NotebookTabsIcon,
  SoupIcon,
  UsersIcon,
  UtensilsCrossedIcon,
} from "lucide-react";
import { type ReactNode, Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  type AdminPath,
  adminRoutes,
  isActiveAdminPath,
} from "@/components/admin/routes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/client";
import { AdminLink } from "./admin-link";
import { AdminPageSkeleton } from "./page-skeleton";
import { type AdminTheme, ThemeToggle } from "./theme-toggle";

interface NavItem {
  icon: typeof LayoutDashboardIcon;
  label: string;
  to: AdminPath;
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    items: [
      {
        icon: LayoutDashboardIcon,
        label: "Vue d’ensemble",
        to: adminRoutes.dashboard,
      },
      {
        icon: UtensilsCrossedIcon,
        label: "Réservations",
        to: adminRoutes.reservations,
      },
      {
        icon: CalendarClockIcon,
        label: "Horaires",
        to: adminRoutes.hours,
      },
    ],
    label: "Service",
  },
  {
    items: [
      {
        icon: SoupIcon,
        label: "Carte",
        to: adminRoutes.menu,
      },
      {
        icon: GalleryVerticalEndIcon,
        label: "Galerie",
        to: adminRoutes.gallery,
      },
      {
        icon: NotebookTabsIcon,
        label: "Contenu",
        to: adminRoutes.content,
      },
    ],
    label: "Carte & médias",
  },
  {
    items: [
      {
        icon: UsersIcon,
        label: "Utilisateurs",
        to: adminRoutes.users,
      },
    ],
    label: "Administration",
  },
];

const HREF_SUFFIX_PATTERN = /[?#]/;
const WHITESPACE_PATTERN = /\s+/;

function initials(name: string) {
  return name
    .split(WHITESPACE_PATTERN)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("fr-FR") ?? "")
    .join("");
}

async function signOut() {
  try {
    const { error } = await authClient().signOut();
    if (error) {
      toast.error("Déconnexion impossible. Réessayez.");
      return;
    }
    window.location.href = "/admin/login";
  } catch {
    toast.error("Déconnexion impossible. Réessayez.");
  }
}

interface AdminShellProps {
  children: ReactNode;
  sidebar: Promise<{
    pendingReservations: number;
    user: { name: string; email: string };
  } | null>;
  theme: AdminTheme;
}

export function AdminShell({ children, sidebar, theme }: AdminShellProps) {
  const { currentHref, isNavigating } = useRouter();
  const pathname = currentHref.split(HREF_SUFFIX_PATTERN, 1)[0] || "/";
  const [showNavigationSkeleton, setShowNavigationSkeleton] = useState(false);

  useEffect(() => {
    if (!isNavigating) {
      setShowNavigationSkeleton(false);
      return;
    }
    const timer = window.setTimeout(() => setShowNavigationSkeleton(true), 120);
    return () => window.clearTimeout(timer);
  }, [isNavigating]);

  return (
    <SidebarProvider className="admin-comptoir">
      <Sidebar className="admin-sidebar" collapsible="icon">
        <SidebarHeader className="admin-sidebar-header">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                render={<AdminLink to={adminRoutes.dashboard} />}
                size="lg"
                tooltip="Indian Coffee"
              >
                <img
                  alt=""
                  className="admin-brand-logo size-8 rounded-lg"
                  height={32}
                  src="/admin/public/indian-coffee-logo.webp"
                  width={32}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-display text-base leading-tight">
                    Indian Coffee
                  </span>
                  <span className="truncate text-sidebar-foreground/60 text-xs">
                    Back-office
                  </span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {NAV_GROUPS.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        isActive={isActiveAdminPath(pathname, item.to)}
                        render={<AdminLink to={item.to} />}
                        tooltip={item.label}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                        {item.to === adminRoutes.reservations ? (
                          <Suspense fallback={null}>
                            <Await resolve={sidebar}>
                              {(data) => (
                                <Badge
                                  className="ml-auto group-data-[collapsible=icon]:hidden"
                                  variant="secondary"
                                >
                                  {data?.pendingReservations ?? 0}
                                </Badge>
                              )}
                            </Await>
                          </Suspense>
                        ) : null}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter>
          <Suspense fallback={null}>
            <Await resolve={sidebar}>
              {(data) =>
                data ? (
                  <SidebarMenu>
                    <SidebarMenuItem>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <SidebarMenuButton
                              size="lg"
                              tooltip={data.user.name}
                            >
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary font-semibold text-sidebar-primary-foreground text-xs">
                                {initials(data.user.name)}
                              </span>
                              <span className="flex min-w-0 flex-col text-left">
                                <span className="truncate font-medium text-sm">
                                  {data.user.name}
                                </span>
                                <span className="truncate text-sidebar-foreground/60 text-xs">
                                  {data.user.email}
                                </span>
                              </span>
                              <ChevronsUpDownIcon className="ml-auto size-4" />
                            </SidebarMenuButton>
                          }
                        />
                        <DropdownMenuContent
                          align="start"
                          className="w-56"
                          side="top"
                        >
                          <DropdownMenuGroup>
                            <DropdownMenuLabel className="font-normal">
                              <span className="block font-medium">
                                {data.user.name}
                              </span>
                              <span className="block text-muted-foreground text-xs">
                                Administrateur
                              </span>
                            </DropdownMenuLabel>
                          </DropdownMenuGroup>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={signOut}
                            variant="destructive"
                          >
                            <LogOutIcon />
                            Déconnexion
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </SidebarMenuItem>
                  </SidebarMenu>
                ) : null
              }
            </Await>
          </Suspense>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="admin-inset">
        <header className="admin-topbar sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-4 backdrop-blur-xl">
          <SidebarTrigger />
          <Suspense
            fallback={
              <span className="admin-service-status text-sm" role="status">
                Chargement des demandes…
              </span>
            }
          >
            <Await resolve={sidebar}>
              {(data) => {
                const count = data?.pendingReservations ?? 0;
                return count > 0 ? (
                  <Button
                    nativeButton={false}
                    render={<AdminLink to={adminRoutes.reservations} />}
                    size="sm"
                    variant="secondary"
                  >
                    <span
                      aria-hidden
                      className="admin-status-dot admin-status-dot--attention"
                    />
                    {count} demande{count > 1 ? "s" : ""} à confirmer
                  </Button>
                ) : (
                  <span className="admin-service-status text-sm">
                    <span aria-hidden className="admin-status-dot" />
                    Service prêt · aucune demande en attente
                  </span>
                );
              }}
            </Await>
          </Suspense>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle initialTheme={theme} />
            <Button
              className="gap-2"
              nativeButton={false}
              render={
                <a
                  aria-label="Ouvrir le site public dans un nouvel onglet"
                  href="/"
                  rel="noreferrer"
                  target="_blank"
                />
              }
              size="sm"
              variant="outline"
            >
              Voir le site
              <ExternalLinkIcon />
            </Button>
          </div>
        </header>
        <main className="admin-main flex-1 p-4 md:p-7">
          <div className={showNavigationSkeleton ? "hidden" : undefined}>
            {children}
          </div>
          {showNavigationSkeleton ? <AdminPageSkeleton /> : null}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
