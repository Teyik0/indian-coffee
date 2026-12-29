import { Link } from "@teyik0/furin/link";
import { PhoneIcon } from "lucide-react";
import type { ReactNode } from "react";
import { formatPrice, telHref } from "../lib/format";
import type { Quote } from "../lib/shop";
import { LOCALE, messageOf } from "../lib/shop";
import { cn } from "../lib/utils";
import { buttonVariants } from "./ui/button";

/** The frame of the pages of an order: cart, checkout, thanks. */
export function OrderPage({
  children,
  eyebrow,
  title,
}: {
  children: ReactNode;
  eyebrow: string;
  title: string;
}) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8 lg:py-16">
      <p className="eyebrow text-primary">{eyebrow}</p>
      <h1 className="mt-3 mb-10 font-display text-title">{title}</h1>
      {children}
    </section>
  );
}

/** Shown instead of the cart and the checkout while Rechop takes no order. */
export function OrderingClosed({ phone }: { phone: string }) {
  return (
    <Notice>
      <p>La commande en ligne n’est pas ouverte pour le moment.</p>
      <p className="mt-2 text-muted-foreground">
        Pour emporter, appelez-nous : nous préparons votre commande.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a className={buttonVariants()} href={telHref(phone)}>
          <PhoneIcon data-icon="inline-start" />
          Appeler
        </a>
        <Link className={buttonVariants({ variant: "outline" })} to="/menu">
          Voir la carte
        </Link>
      </div>
    </Notice>
  );
}

export const Notice = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div className={cn("rounded-xl border bg-card/70 p-6 sm:p-8", className)}>
    {children}
  </div>
);

export function EmptyCart() {
  return (
    <Notice>
      <p>Votre panier est vide.</p>
      <Link className={cn(buttonVariants(), "mt-6")} to="/menu">
        Choisir des plats
      </Link>
    </Notice>
  );
}

type Line = Quote["lines"][number];

/** Why a line cannot be ordered as it is, in the words of the SDK. */
export function lineProblem({ available, issue }: Line) {
  if (!issue) {
    return null;
  }
  if (issue === "INSUFFICIENT_STOCK" && available !== null && available > 0) {
    return `Il n’en reste que ${available}.`;
  }
  return messageOf({ code: issue }, LOCALE);
}

/** The name of a line with its choice, « Badji · Aubergines 3 pièces ». */
export const lineName = ({ productName, variantName }: Line) =>
  [displayName(productName), variantName && displayName(variantName)]
    .filter(Boolean)
    .join(" · ");

/** Rechop keeps names in lowercase. */
const displayName = (name: string) =>
  (name.charAt(0).toLocaleUpperCase(LOCALE) + name.slice(1)).replaceAll(
    "'",
    "’"
  );

export function Totals({ quote }: { quote: Quote }) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-muted-foreground">Sous-total</dt>
        <dd className="numeric">{formatPrice(quote.subtotalAmount)}</dd>
      </div>
      {quote.discountAmount > 0 ? (
        <div className="flex justify-between gap-4 text-leaf">
          <dt>Réduction</dt>
          <dd className="numeric">−{formatPrice(quote.discountAmount)}</dd>
        </div>
      ) : null}
      <div className="mt-2 flex justify-between gap-4 border-t pt-3 text-base font-semibold">
        <dt>Total</dt>
        <dd className="numeric">{formatPrice(quote.totalAmount)}</dd>
      </div>
      <WithdrawalNote lines={quote.lines} />
      {quote.taxScheme === "FRANCHISE" ? (
        <p className="text-xs text-muted-foreground">
          TVA non applicable, article 293 B du CGI.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">Prix TTC.</p>
      )}
    </dl>
  );
}

/** What Rechop marks perishable gives no right of withdrawal: say it before paying. */
function WithdrawalNote({ lines }: { lines: Line[] }) {
  const perishable = lines.filter((line) => line.perishable);
  if (perishable.length === 0) {
    return null;
  }
  const names = [...new Set(perishable.map(lineName))].join(", ");
  return (
    <p className="text-xs text-muted-foreground">
      {perishable.length === lines.length
        ? "Plats préparés à la commande : sans droit de rétractation"
        : `Sans droit de rétractation : ${names}`}{" "}
      (article L221-28 du Code de la consommation).
    </p>
  );
}
