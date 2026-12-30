import type { ErrorProps } from "@teyik0/furin";
import { Link } from "@teyik0/furin/link";
import type { ReactNode } from "react";
import { Button, buttonVariants } from "../../components/ui/button";
import { MENU_PAGE } from "../lib/addresses";

/** A page of the back-office that holds one message, outside its sidebar. */
export function OfficeScreen({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <main className="grid min-h-svh place-items-center bg-sidebar p-5">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-xl bg-background p-8 text-center shadow-sm ring-1 ring-foreground/5">
        <img
          alt="Indian Coffee"
          className="size-14 rounded-full object-cover"
          height={56}
          src="/public/optimized/indian-coffee-logo-96.webp"
          width={56}
        />
        <h1 className="font-heading text-2xl font-semibold">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export const OfficeError = ({ error, reset }: ErrorProps) => (
  <OfficeScreen title="Le back-office a rencontré une erreur">
    <p className="text-muted-foreground">
      Rien n’a été perdu chez Rechop. Référence : {error.digest}
    </p>
    <Button onClick={reset}>Réessayer</Button>
  </OfficeScreen>
);

export const OfficeNotFound = () => (
  <OfficeScreen title="Cette page n’existe pas">
    <Link className={buttonVariants()} to={MENU_PAGE}>
      Revenir à la carte
    </Link>
  </OfficeScreen>
);
