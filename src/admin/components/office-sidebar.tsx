import { Link, useRouter } from "@teyik0/furin/link";
import {
  ArrowUpRightIcon,
  ClockIcon,
  ImagesIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  SquareMenuIcon,
  StoreIcon,
  UtensilsIcon,
} from "lucide-react";
import {
  GALLERY_HREF,
  GALLERY_PAGE,
  HOURS_HREF,
  HOURS_PAGE,
  MENU_PAGE,
} from "../lib/addresses";
import { MENUS } from "../lib/groups";
import type { Office } from "../lib/model";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "./ui/sidebar";

const LINKS = [
  { href: "/", icon: StoreIcon, label: "Voir le site" },
  {
    href: "https://dashboard.rechop.app",
    icon: LayoutDashboardIcon,
    label: "Dashboard Rechop",
  },
];

export function OfficeSidebar({ office }: { office: Office | null }) {
  const { currentHref, search } = useRouter();
  const { setOpenMobile } = useSidebar();
  const onGallery = currentHref.startsWith(GALLERY_HREF);
  const onHours = currentHref.startsWith(HOURS_HREF);
  const elsewhere = onGallery || onHours;
  const group = elsewhere ? null : (search.categorie ?? null);
  const onMenu = !elsewhere && group !== MENUS;
  const carried = (office?.dishes ?? []).filter(
    ({ status }) => status !== "ARCHIVED"
  );
  const close = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={close}
              render={<Link to={MENU_PAGE} />}
              size="lg"
            >
              <img
                alt=""
                className="size-8 shrink-0 rounded-full object-cover"
                height={32}
                src="/public/optimized/indian-coffee-logo-96.webp"
                width={32}
              />
              <span className="grid leading-tight">
                <span className="font-heading text-base font-semibold">
                  Indian Coffee
                </span>
                <span className="text-xs text-muted-foreground">
                  Back-office
                </span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Restaurant</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={onMenu && group === null}
                  onClick={close}
                  render={<Link to={MENU_PAGE} />}
                  tooltip="La carte"
                >
                  <UtensilsIcon />
                  <span>La carte</span>
                </SidebarMenuButton>
                <SidebarMenuBadge>
                  {carried.filter(({ isMenu }) => !isMenu).length}
                </SidebarMenuBadge>
                <SidebarMenuSub>
                  {office?.categories.map(({ id, name }) => (
                    <SidebarMenuSubItem key={id}>
                      <SidebarMenuSubButton
                        isActive={group === id}
                        onClick={close}
                        render={
                          <Link search={{ categorie: id }} to={MENU_PAGE} />
                        }
                      >
                        <span>{name}</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  ))}
                </SidebarMenuSub>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={group === MENUS}
                  onClick={close}
                  render={<Link search={{ categorie: MENUS }} to={MENU_PAGE} />}
                  tooltip="Menus"
                >
                  <SquareMenuIcon />
                  <span>Menus</span>
                </SidebarMenuButton>
                <SidebarMenuBadge>
                  {carried.filter(({ isMenu }) => isMenu).length}
                </SidebarMenuBadge>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={onGallery}
                  onClick={close}
                  render={<Link to={GALLERY_PAGE} />}
                  tooltip="Galerie"
                >
                  <ImagesIcon />
                  <span>Galerie</span>
                </SidebarMenuButton>
                <SidebarMenuBadge>
                  {office?.gallery.photos.length ?? 0}
                </SidebarMenuBadge>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={onHours}
                  onClick={close}
                  render={<Link to={HOURS_PAGE} />}
                  tooltip="Horaires"
                >
                  <ClockIcon />
                  <span>Horaires</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Liens</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {LINKS.map(({ href, icon: Icon, label }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton
                    render={<a href={href} rel="noreferrer" target="_blank" />}
                    tooltip={label}
                  >
                    <Icon />
                    <span>{label}</span>
                    <ArrowUpRightIcon className="ml-auto opacity-50" />
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <form action="/admin/sortir" method="post">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Se déconnecter" type="submit">
                <LogOutIcon />
                <span>Se déconnecter</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </form>
      </SidebarFooter>
    </Sidebar>
  );
}
