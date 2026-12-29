import { Link } from "@teyik0/furin/link";
import { LockIcon, MapPinIcon } from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { EmptyCart, lineName, Totals } from "../../../components/order";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import type { Ordering, Profile } from "../../../lib/api";
import { formatPrice } from "../../../lib/format";
import type { Rechop } from "../../../lib/shop";
import { LOCALE, messageOf, useCheckout } from "../../../lib/shop";
import { PickupTimes } from "./pickup-times";
import { TermsDialog } from "./terms-dialog";

/**
 * Prepared dishes give no right of withdrawal, so the site has no withdrawal
 * form. Rechop still requires that page: it links it only for lines that are
 * not perishable, and the terms of sale say what applies to them.
 */
const PAGES = {
  cart: "/panier",
  thanks: "/merci",
  withdrawal: "/conditions-de-vente",
};

export function Checkout({
  ordering,
  rechop,
  store,
}: {
  ordering: Ordering;
  rechop: Rechop;
  store: Pick<Profile, "shipping">;
}) {
  const checkout = useCheckout(rechop, {
    locale: LOCALE,
    pages: PAGES,
    store,
    termsId: ordering.termsId,
  });
  const { collect } = checkout;
  const placeId = ordering.place.id;
  useEffect(() => {
    collect(placeId);
  }, [collect, placeId]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const { cart, quote } = checkout;
  if (cart.items.length === 0 && !checkout.leaving) {
    return <EmptyCart />;
  }

  const blocked = quote?.blockedBy
    ? messageOf({ code: quote.blockedBy }, LOCALE)
    : null;
  const problem = checkout.refusal ?? checkout.failed;

  const order = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await checkout.order({ email: email.trim(), name: name.trim() });
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <form className="flex min-w-0 flex-col gap-10" onSubmit={order}>
        <PickupSection checkout={checkout} ordering={ordering} />

        <section aria-labelledby="coordonnees" className="flex flex-col gap-4">
          <h2 className="font-display text-heading" id="coordonnees">
            Vos coordonnées
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium" htmlFor="nom">
                Nom
              </label>
              <Input
                autoComplete="name"
                className="h-11"
                disabled={checkout.leaving}
                id="nom"
                maxLength={120}
                onChange={(event) => setName(event.currentTarget.value)}
                required
                value={name}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium" htmlFor="email">
                Email
              </label>
              <Input
                aria-describedby="email-aide"
                autoComplete="email"
                className="h-11"
                disabled={checkout.leaving}
                id="email"
                inputMode="email"
                onChange={(event) => setEmail(event.currentTarget.value)}
                required
                type="email"
                value={email}
              />
              <p className="text-xs text-muted-foreground" id="email-aide">
                Pour la confirmation de votre commande.
              </p>
            </div>
          </div>
        </section>

        <section
          aria-label="Conditions et paiement"
          className="flex flex-col gap-4"
        >
          <div className="flex items-start gap-3">
            <input
              checked={checkout.accepted}
              className="mt-1 size-5 shrink-0 accent-primary"
              disabled={checkout.leaving}
              id="conditions"
              onChange={(event) => checkout.accept(event.currentTarget.checked)}
              type="checkbox"
            />
            <p className="text-sm">
              <label htmlFor="conditions">
                J’ai lu et j’accepte les conditions générales de vente du
                restaurant
              </label>{" "}
              (<TermsDialog rechop={rechop} termsId={checkout.termsId} />
              ).
            </p>
          </div>

          {problem ? (
            <div
              className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm"
              role="alert"
            >
              <p>{problem.message}</p>
              {problem.code === "PRICE_CHANGED" && quote ? (
                <p className="mt-1 font-semibold">
                  Nouveau total : {formatPrice(quote.totalAmount)}
                </p>
              ) : null}
            </div>
          ) : null}
          {blocked ? (
            <p className="text-sm text-destructive" role="alert">
              {blocked}{" "}
              <Link className="underline underline-offset-2" to="/panier">
                Modifier le panier
              </Link>
            </p>
          ) : null}

          <Button
            className="h-12 w-full text-base sm:w-auto sm:self-start sm:px-8"
            disabled={!checkout.ready}
            type="submit"
          >
            <LockIcon data-icon="inline-start" />
            {checkout.leaving
              ? "Redirection vers le paiement…"
              : `Payer ${quote ? formatPrice(quote.totalAmount) : ""}`}
          </Button>
          <p className="text-xs text-muted-foreground">
            Le paiement par carte se fait sur la page sécurisée de Stripe.
          </p>
        </section>
      </form>

      <Recap checkout={checkout} />
    </div>
  );
}

type Flow = ReturnType<typeof useCheckout>;

function PickupSection({
  checkout,
  ordering,
}: {
  checkout: Flow;
  ordering: Ordering;
}) {
  const pickup =
    checkout.method === "PICKUP" ? checkout.quote?.pickup : undefined;
  const address = pickup?.address ?? ordering.place.address;
  return (
    <section aria-labelledby="retrait" className="flex flex-col gap-4">
      <h2 className="font-display text-heading" id="retrait">
        Retrait au restaurant
      </h2>
      <p className="flex items-start gap-2 text-muted-foreground">
        <MapPinIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          {pickup?.name ?? ordering.place.name}
          {address
            ? `, ${address.line1}, ${address.postalCode} ${address.city}`
            : null}
        </span>
      </p>
      {pickup?.instructions ? (
        <p className="text-sm text-muted-foreground">{pickup.instructions}</p>
      ) : null}
      {pickup && pickup.times.length > 0 ? (
        <PickupTimes
          at={checkout.at}
          disabled={checkout.leaving}
          onPick={checkout.pickTime}
          times={pickup.times}
          timeZone={pickup.hours.timeZone}
        />
      ) : null}
      {pickup && pickup.times.length === 0 ? (
        <p className="rounded-lg border p-4" role="status">
          Le restaurant ne propose pas de créneau de retrait pour le moment.
          Réessayez plus tard, ou appelez-nous.
        </p>
      ) : null}
      {!pickup && checkout.pending ? (
        <p className="text-muted-foreground" role="status">
          Recherche des créneaux de retrait…
        </p>
      ) : null}
    </section>
  );
}

function Recap({ checkout }: { checkout: Flow }) {
  const { quote } = checkout;
  return (
    <aside
      aria-busy={checkout.pending}
      aria-labelledby="votre-commande"
      className="flex h-fit flex-col gap-5 rounded-xl border bg-card p-5 lg:sticky lg:top-24"
    >
      <h2 className="font-display text-heading" id="votre-commande">
        Votre commande
      </h2>
      <ul className="flex flex-col gap-2 text-sm">
        {(quote?.lines ?? []).map((line) => (
          <li
            className="flex justify-between gap-4"
            key={
              line.giftOf ??
              line.id ??
              `${line.variantId}:${JSON.stringify(line.selections)}`
            }
          >
            <span>
              {lineName(line)}
              <span className="text-muted-foreground"> × {line.quantity}</span>
            </span>
            <span className="numeric">
              {line.giftOf ? "Offert" : formatPrice(line.totalPrice)}
            </span>
          </li>
        ))}
      </ul>
      {quote ? <Totals quote={quote} /> : null}
      <Link className="text-sm underline underline-offset-2" to="/panier">
        Modifier le panier
      </Link>
    </aside>
  );
}
