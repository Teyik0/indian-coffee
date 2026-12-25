import { Link } from "@teyik0/furin/link";
import type { ReactNode } from "react";

export function HeaderShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        href="#contenu"
      >
        Aller au contenu
      </a>
      <header className="madras-header sticky top-0 z-40 border-paper/15 border-b bg-tamarind text-paper">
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
              <span className="font-display font-semibold text-xl leading-none tracking-tight transition group-hover:text-saffron">
                Indian Coffee
              </span>
              <span className="mt-1 hidden text-[0.62rem] text-paper/55 uppercase tracking-[0.18em] sm:block">
                Maison depuis 2012
              </span>
            </span>
          </Link>

          {children}
        </div>
      </header>
    </>
  );
}
