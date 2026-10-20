import { Link, useRouter } from "@teyik0/furin/link";
import { MenuIcon, PhoneIcon } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const navigation = [
  { label: "Accueil", to: "/" },
  { label: "La carte", to: "/menu" },
  { label: "Galerie", to: "/gallery" },
  { label: "Réserver", to: "/contact" },
] as const;

function isActivePath(pathname: string, target: string): boolean {
  return target === "/"
    ? pathname === target
    : pathname === target || pathname.startsWith(`${target}/`);
}

export function Header({ phone }: { phone: string }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { currentHref } = useRouter();
  const currentPath = currentHref.split("?")[0] ?? "/";

  const telHref = phone ? `tel:${phone.replace(/[^\d+]/g, "")}` : "/contact";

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

      <div className="hidden items-center gap-3 lg:flex">
        <a className={buttonVariants()} href={telHref}>
          <PhoneIcon data-icon="inline-start" />
          Appeler
        </a>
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

      <div className="print-hidden fixed inset-x-0 bottom-0 z-40 flex gap-2 border-paper/15 border-t bg-tamarind p-3 text-paper lg:hidden">
        <a className={cn(buttonVariants(), "flex-1")} href={telHref}>
          <PhoneIcon data-icon="inline-start" />
          Appeler
        </a>
        <Link
          className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
          to="/contact"
        >
          Réserver une table
        </Link>
      </div>
    </>
  );
}
