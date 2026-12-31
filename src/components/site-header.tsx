import { Link, useRouter } from "@teyik0/furin/link";
import { MenuIcon, PhoneIcon } from "lucide-react";
import { useState } from "react";
import { site } from "../content/site";
import { telHref } from "../lib/format";
import { cn } from "../lib/utils";
import { CartLink } from "./cart-link";
import { Button, buttonVariants } from "./ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

const navigation = [
  { label: "Accueil", to: "/" },
  { label: "La carte", to: "/menu" },
  { label: "Galerie", to: "/galerie" },
  { label: "Contact", to: "/contact" },
] as const;

function isActivePath(pathname: string, target: string): boolean {
  return target === "/"
    ? pathname === target
    : pathname === target || pathname.startsWith(`${target}/`);
}

export function SiteHeader({ phone }: { phone: string }) {
  return (
    <>
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        href="#contenu"
      >
        Aller au contenu
      </a>
      <header className="madras-header sticky top-0 z-40 border-b border-paper/15 bg-tamarind text-paper">
        <div className="mx-auto flex h-20 max-w-[90rem] items-center justify-between gap-4 px-5 lg:px-8">
          <Link className="group flex items-center gap-3" to="/">
            <img
              alt="Indian Coffee"
              className="size-12 rounded-full object-cover"
              height={48}
              src="/public/optimized/indian-coffee-logo-96.webp"
              width={48}
            />
            <span className="flex flex-col">
              <span className="font-display text-xl leading-none font-semibold tracking-tight transition group-hover:text-saffron">
                Indian Coffee
              </span>
              <span className="mt-1 hidden text-[0.62rem] tracking-[0.18em] text-paper/55 uppercase sm:block">
                Maison depuis {site.openedIn}
              </span>
            </span>
          </Link>

          <Navigation phone={phone} />
        </div>
      </header>
    </>
  );
}

function Navigation({ phone }: { phone: string }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { currentHref } = useRouter();
  const currentPath = currentHref.split("?")[0] ?? "/";

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <>
      <nav
        aria-label="Navigation principale"
        className="hidden items-center gap-8 md:flex"
      >
        {navigation.map((item) => {
          const active = isActivePath(currentPath, item.to);
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={cn(
                "madras-nav-link",
                active && "madras-nav-link-active"
              )}
              key={item.to}
              to={item.to}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="ml-auto flex items-center gap-3 md:ml-0">
        <a
          className={cn(
            buttonVariants(),
            "hidden rounded-full px-4 lg:inline-flex"
          )}
          href={telHref(phone)}
        >
          <PhoneIcon data-icon="inline-start" />
          Appeler
        </a>
        <CartLink />
      </div>

      <div className="md:hidden">
        <Sheet onOpenChange={setMobileMenuOpen} open={mobileMenuOpen}>
          <SheetTrigger
            render={
              <Button
                aria-label="Ouvrir le menu"
                size="icon"
                variant="outline"
              />
            }
          >
            <MenuIcon />
          </SheetTrigger>
          <SheetContent className="maison-madras" side="right">
            <SheetHeader>
              <SheetTitle className="font-display text-2xl">
                Indian Coffee
              </SheetTitle>
              <SheetDescription>
                Restaurant indien à Savigny-le-Temple
              </SheetDescription>
            </SheetHeader>
            <nav
              aria-label="Navigation mobile"
              className="flex flex-col gap-2 px-4"
            >
              {navigation.map((item) => {
                const active = isActivePath(currentPath, item.to);
                return (
                  <Link
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      buttonVariants({ variant: "ghost" }),
                      "madras-mobile-nav-link",
                      active && "madras-mobile-nav-link-active"
                    )}
                    key={item.to}
                    onClick={closeMobileMenu}
                    to={item.to}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </SheetContent>
        </Sheet>
      </div>

      <div className="print-hidden fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-paper/15 bg-tamarind p-3 text-paper lg:hidden">
        <a
          className={cn(buttonVariants(), "flex-1 rounded-full")}
          href={telHref(phone)}
        >
          <PhoneIcon data-icon="inline-start" />
          Appeler
        </a>
        <Link
          className={cn(
            buttonVariants({ variant: "outline" }),
            "flex-1 rounded-full"
          )}
          to="/contact"
        >
          Nous trouver
        </Link>
      </div>
    </>
  );
}
