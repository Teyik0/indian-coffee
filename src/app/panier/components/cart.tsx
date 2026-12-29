import { Link } from "@teyik0/furin/link";
import { MinusIcon, PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import {
  EmptyCart,
  lineName,
  lineProblem,
  Totals,
} from "../../../components/order";
import { Button, buttonVariants } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import type { Ordering } from "../../../lib/api";
import { formatPrice } from "../../../lib/format";
import type { CartItem, Quote, Rechop } from "../../../lib/shop";
import { LOCALE, MAX_QUANTITY, messageOf, useQuote } from "../../../lib/shop";
import { cn } from "../../../lib/utils";

type Line = Quote["lines"][number];

/** The item of the cart a line prices, to change its quantity. */
const itemOf = ({ quantity, selections, variantId }: Line): CartItem => ({
  quantity,
  variantId,
  ...(selections.length > 0 && {
    selections: selections.map((selection) => ({
      optionId: selection.optionId,
      quantity: selection.quantity,
      ...(selection.variantId && { variantId: selection.variantId }),
    })),
  }),
});

export function Cart({
  ordering,
  rechop,
}: {
  ordering: Ordering;
  rechop: Rechop;
}) {
  const { cart, failed, pending, quote, removed } = useQuote(rechop, {
    delivery: { delivery: "PICKUP", locationId: ordering.place.id },
    locale: LOCALE,
  });

  if (cart.items.length === 0 && !removed) {
    return <EmptyCart />;
  }

  const blocked = quote?.blockedBy
    ? messageOf({ code: quote.blockedBy }, LOCALE)
    : null;
  const lines = quote?.lines ?? [];

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        {removed ? (
          <p
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm"
            role="status"
          >
            Des plats qui ne sont plus servis ont été retirés de votre panier.
          </p>
        ) : null}
        {failed ? (
          <p
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm"
            role="alert"
          >
            {failed.message}
          </p>
        ) : null}
        {cart.items.length === 0 ? <EmptyCart /> : null}
        <ul
          aria-busy={pending}
          aria-label="Plats du panier"
          className="flex flex-col"
        >
          {lines.map((line) => (
            <CartLine
              key={
                line.giftOf ??
                line.id ??
                `${line.variantId}:${JSON.stringify(line.selections)}`
              }
              line={line}
              rechop={rechop}
            />
          ))}
        </ul>
        {!quote && pending ? (
          <p className="text-muted-foreground" role="status">
            Calcul des prix…
          </p>
        ) : null}
      </div>

      {quote && cart.items.length > 0 ? (
        <aside
          aria-busy={pending}
          aria-labelledby="recapitulatif"
          className="flex h-fit flex-col gap-6 rounded-xl border bg-card p-5 lg:sticky lg:top-24"
        >
          <h2 className="font-display text-heading" id="recapitulatif">
            Récapitulatif
          </h2>
          <DiscountCode
            quote={quote}
            rechop={rechop}
            saved={cart.discountCode}
          />
          <Totals quote={quote} />
          {blocked ? (
            <p className="text-sm text-destructive" role="alert">
              {blocked}
            </p>
          ) : null}
          {blocked || pending ? (
            <Button className="h-11 w-full" disabled>
              Commander
            </Button>
          ) : (
            <Link
              className={cn(buttonVariants(), "h-11 w-full")}
              to="/commande"
            >
              Commander
            </Link>
          )}
          <p className="text-xs text-muted-foreground">
            À retirer au restaurant,{" "}
            {ordering.place.address?.line1 ?? ordering.place.name}. Les prix
            sont ceux du restaurant au moment de la commande.
          </p>
        </aside>
      ) : null}
    </div>
  );
}

function CartLine({ line, rechop }: { line: Line; rechop: Rechop }) {
  const name = lineName(line);
  const problem = lineProblem(line);
  const gift = line.giftOf !== null;
  const item = itemOf(line);
  const setQuantity = (quantity: number) =>
    rechop.cart.setQuantity(item, quantity);

  return (
    <li className="flex flex-col gap-3 border-t py-4 last:border-b">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-semibold">{name}</p>
          {line.selections.length > 0 ? (
            <p className="text-sm text-muted-foreground">
              {line.selections.map(({ name: picked }) => picked).join(", ")}
            </p>
          ) : null}
          <p className="numeric text-sm text-muted-foreground">
            {gift ? "Offert" : `${formatPrice(line.unitPrice)} l’unité`}
          </p>
        </div>
        <p className="shrink-0 numeric font-semibold">
          {gift ? "Offert" : formatPrice(line.totalPrice)}
        </p>
      </div>
      {problem ? <p className="text-sm text-destructive">{problem}</p> : null}
      {gift ? null : (
        <div className="flex items-center justify-between gap-4">
          <fieldset className="flex items-center rounded-lg border bg-background">
            <legend className="sr-only">Quantité de {name}</legend>
            <Button
              aria-label={`Retirer un ${name}`}
              disabled={line.quantity <= 1}
              onClick={() => setQuantity(line.quantity - 1)}
              size="icon-lg"
              variant="ghost"
            >
              <MinusIcon />
            </Button>
            <output aria-live="polite" className="min-w-10 text-center numeric">
              {line.quantity}
            </output>
            <Button
              aria-label={`Ajouter un ${name}`}
              disabled={line.quantity >= MAX_QUANTITY}
              onClick={() => setQuantity(line.quantity + 1)}
              size="icon-lg"
              variant="ghost"
            >
              <PlusIcon />
            </Button>
          </fieldset>
          <Button onClick={() => setQuantity(0)} size="sm" variant="ghost">
            <Trash2Icon data-icon="inline-start" />
            Retirer<span className="sr-only"> {name} du panier</span>
          </Button>
        </div>
      )}
    </li>
  );
}

function DiscountCode({
  quote,
  rechop,
  saved,
}: {
  quote: Quote;
  rechop: Rechop;
  saved: string | undefined;
}) {
  const [typed, setTyped] = useState("");
  const problem = quote.discount?.problem
    ? messageOf({ code: quote.discount.problem }, LOCALE)
    : null;

  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = typed.trim();
    if (code) {
      rechop.cart.setCode(code);
      setTyped("");
    }
  };

  if (saved) {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-sm">
          <span>
            Code <strong className="tracking-wide">{saved}</strong>
          </span>
          <Button
            aria-label={`Retirer le code ${saved}`}
            onClick={() => rechop.cart.setCode(undefined)}
            size="icon-sm"
            variant="ghost"
          >
            <XIcon />
          </Button>
        </div>
        {problem ? (
          <p className="text-sm text-destructive" role="alert">
            {problem}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-2" onSubmit={apply}>
      <label className="text-sm font-medium" htmlFor="code-reduction">
        Code de réduction
      </label>
      <div className="flex gap-2">
        <Input
          autoCapitalize="characters"
          autoComplete="off"
          className="h-10"
          id="code-reduction"
          onChange={(event) => setTyped(event.currentTarget.value)}
          value={typed}
        />
        <Button className="h-10" type="submit" variant="outline">
          Appliquer
        </Button>
      </div>
    </form>
  );
}
