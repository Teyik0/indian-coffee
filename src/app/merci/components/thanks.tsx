import { Link } from "@teyik0/furin/link";
import { CheckCircle2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { Notice } from "../../../components/order";
import { useShop } from "../../../components/shop";
import { buttonVariants } from "../../../components/ui/button";
import { telHref } from "../../../lib/format";
import type { Settled } from "../../../lib/shop";
import { LOCALE, messageOf } from "../../../lib/shop";
import { cn } from "../../../lib/utils";

type Seen =
  | { kind: "settling" }
  | { kind: "missing" }
  | { kind: "failed"; message: string }
  | { kind: "settled"; order: Settled };

/** The pickup time in the time zone of the restaurant, « mardi 30 décembre à 12:15 ». */
const pickupOf = ({ pickupAt, timeZone }: Settled) =>
  pickupAt &&
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "long",
    timeZone: timeZone ?? "Europe/Paris",
    weekday: "long",
  }).format(pickupAt);

export function Thanks({ phone }: { phone: string }) {
  // Each attempt mounts a new Settlement, which asks Rechop once.
  const [attempt, setAttempt] = useState(0);
  return (
    <Settlement
      key={attempt}
      onRetry={() => setAttempt((count) => count + 1)}
      phone={phone}
    />
  );
}

function Settlement({
  onRetry,
  phone,
}: {
  onRetry: () => void;
  phone: string;
}) {
  const { rechop } = useShop();
  const [seen, setSeen] = useState<Seen>({ kind: "settling" });

  useEffect(() => {
    const sessionId = new URL(window.location.href).searchParams.get(
      "session_id"
    );
    if (!sessionId) {
      setSeen({ kind: "missing" });
      return;
    }
    let current = true;
    const settle = async () => {
      const { data, error } = await rechop.settle({ sessionId });
      if (!current) {
        return;
      }
      if (error) {
        setSeen({ kind: "failed", message: messageOf(error, LOCALE) });
        return;
      }
      // The cart empties once the order is paid, and only that order's cart.
      rechop.cart.close(data);
      setSeen({ kind: "settled", order: data });
    };
    settle();
    return () => {
      current = false;
    };
  }, [rechop]);

  if (seen.kind === "settling") {
    return (
      <Notice>
        <p role="status">Vérification du paiement…</p>
      </Notice>
    );
  }
  if (seen.kind === "missing") {
    return (
      <Notice>
        <p>Aucune commande à afficher ici.</p>
        <p className="mt-2 text-muted-foreground">
          Cette page s’ouvre après le paiement d’une commande.
        </p>
        <Link className={cn(buttonVariants(), "mt-6")} to="/menu">
          Voir la carte
        </Link>
      </Notice>
    );
  }
  if (seen.kind === "failed") {
    return (
      <Notice>
        <p role="alert">{seen.message}</p>
        <p className="mt-2 text-muted-foreground">
          Si vous avez payé, votre commande est bien enregistrée : appelez-nous
          au{" "}
          <a className="underline underline-offset-2" href={telHref(phone)}>
            {phone}
          </a>
          .
        </p>
        <button
          className={cn(buttonVariants({ variant: "outline" }), "mt-6")}
          onClick={onRetry}
          type="button"
        >
          Réessayer
        </button>
      </Notice>
    );
  }

  const { order } = seen;
  if (order.status === "PAID") {
    const pickup = pickupOf(order);
    return (
      <Notice className="flex flex-col gap-3">
        <CheckCircle2Icon aria-hidden className="size-10 text-leaf" />
        <p className="font-display text-heading" role="status">
          Commande n° {order.orderNumber} confirmée
        </p>
        {pickup ? (
          <p>
            À retirer au restaurant <strong>{pickup}</strong>.
          </p>
        ) : null}
        <p className="text-muted-foreground">
          Un email de confirmation vous est envoyé. Merci, et à tout à l’heure !
        </p>
        <Link
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mt-3 self-start"
          )}
          to="/"
        >
          Retour à l’accueil
        </Link>
      </Notice>
    );
  }
  if (order.status === "PENDING") {
    return (
      <Notice>
        <p role="status">
          Votre paiement n’est pas encore confirmé (commande n°{" "}
          {order.orderNumber}).
        </p>
        <p className="mt-2 text-muted-foreground">
          Votre panier est gardé tant que le paiement n’est pas confirmé.
        </p>
        <button
          className={cn(buttonVariants(), "mt-6")}
          onClick={onRetry}
          type="button"
        >
          Vérifier à nouveau
        </button>
      </Notice>
    );
  }
  if (order.status === "REFUNDED") {
    return (
      <Notice>
        <p role="status">
          La commande n° {order.orderNumber} a été remboursée.
        </p>
      </Notice>
    );
  }
  return (
    <Notice>
      <p role="alert">
        Le paiement de la commande n° {order.orderNumber} n’a pas abouti : elle
        est annulée.
      </p>
      <p className="mt-2 text-muted-foreground">
        Rien n’a été débité. Votre panier vous attend.
      </p>
      <Link className={cn(buttonVariants(), "mt-6")} to="/panier">
        Revenir au panier
      </Link>
    </Notice>
  );
}
