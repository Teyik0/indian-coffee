import { Link } from "@teyik0/furin/link";
import { CheckIcon, PlusIcon } from "lucide-react";
import { useId, useState } from "react";
import { useOrdering } from "../../../components/shop";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import type { Dish } from "../../../lib/api";
import { formatPrice } from "../../../lib/format";
import type { Rechop } from "../../../lib/shop";
import { LOCALE, messageOf } from "../../../lib/shop";
import { cn } from "../../../lib/utils";

/** Adds a dish to the cart: absent while ordering is closed, or when the dish is sold out. */
export function AddDish({ dish }: { dish: Dish }) {
  const shop = useOrdering();
  if (!shop || dish.soldOut) {
    return null;
  }
  return dish.choices.length > 0 ? (
    <ChooseAndAdd dish={dish} rechop={shop.rechop} />
  ) : (
    <AddSingle dish={dish} rechop={shop.rechop} />
  );
}

type Outcome = { added: true } | { added: false; message: string } | null;

const FULL =
  "Votre panier est plein : retirez un plat avant d’en ajouter un autre.";

const outcomeOf = (added: string): Outcome =>
  added === "added"
    ? { added: true }
    : {
        added: false,
        message:
          added === "full"
            ? FULL
            : "Votre navigateur ne garde pas le panier : autorisez le stockage local pour commander.",
      };

function Said({ outcome }: { outcome: Outcome }) {
  return (
    <span className="text-sm" role="status">
      {outcome?.added ? (
        <span className="inline-flex items-center gap-1 text-leaf">
          <CheckIcon aria-hidden className="size-4" />
          Ajouté.{" "}
          <Link className="underline underline-offset-2" to="/panier">
            Voir le panier
          </Link>
        </span>
      ) : null}
      {outcome && !outcome.added ? (
        <span className="text-destructive">{outcome.message}</span>
      ) : null}
    </span>
  );
}

/** A dish with one price: its variant is read when the customer adds it, never before. */
function AddSingle({ dish, rechop }: { dish: Dish; rechop: Rechop }) {
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const read = async () => {
    setPending(true);
    setOutcome(null);
    try {
      return await rechop.products.get(dish.id, { locale: LOCALE });
    } finally {
      setPending(false);
    }
  };

  const add = async () => {
    const { data, error } = await read();
    if (error) {
      setOutcome({ added: false, message: messageOf(error, LOCALE) });
      return;
    }
    const [variant] = data.variants;
    if (!variant || variant.stockState === "out") {
      setOutcome({
        added: false,
        message: messageOf({ code: "UNAVAILABLE" }, LOCALE),
      });
      return;
    }
    if ("choice" in variant && variant.choice) {
      setOutcome({ added: false, message: COMPOSED });
      return;
    }
    setOutcome(
      outcomeOf(rechop.cart.add({ quantity: 1, variantId: variant.id }))
    );
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      <Said outcome={outcome} />
      <Button
        aria-label={`Ajouter ${dish.name} au panier`}
        disabled={pending}
        onClick={add}
        size="sm"
        variant="outline"
      >
        <PlusIcon data-icon="inline-start" />
        Ajouter
      </Button>
    </div>
  );
}

const COMPOSED =
  "Ce menu se compose sur place : commandez-le par téléphone ou au restaurant.";

/** A dish with choices: the customer picks one, a sold-out choice cannot be picked. */
function ChooseAndAdd({ dish, rechop }: { dish: Dish; rechop: Rechop }) {
  const [open, setOpen] = useState(false);
  const firstOpen = dish.choices.find(
    ({ composed, soldOut }) => !(composed || soldOut)
  );
  const [picked, setPicked] = useState(firstOpen?.id);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const name = useId();
  const choice = dish.choices.find(({ id }) => id === picked);

  const add = () => {
    if (!choice) {
      return;
    }
    const result = outcomeOf(
      rechop.cart.add({ quantity: 1, variantId: choice.id })
    );
    setOutcome(result);
    if (result?.added) {
      setOpen(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      <Said outcome={outcome} />
      <Dialog
        onOpenChange={(next) => {
          setOpen(next);
          if (next) {
            setOutcome(null);
          }
        }}
        open={open}
      >
        <Button
          aria-label={`Choisir et ajouter ${dish.name}`}
          disabled={!firstOpen}
          onClick={() => setOpen(true)}
          size="sm"
          variant="outline"
        >
          <PlusIcon data-icon="inline-start" />
          Ajouter
        </Button>
        <DialogContent
          className="maison-madras sm:max-w-md"
          showCloseButton={false}
        >
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {dish.name}
            </DialogTitle>
            <DialogDescription>Choisissez votre préparation.</DialogDescription>
          </DialogHeader>
          <fieldset className="flex flex-col gap-2">
            <legend className="sr-only">Choix pour {dish.name}</legend>
            {dish.choices.map(({ composed, id, label, price, soldOut }) => {
              const disabled = composed || soldOut;
              return (
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border bg-card px-3 py-3 transition-colors has-checked:border-primary has-checked:bg-secondary/60 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                    disabled && "cursor-not-allowed opacity-60"
                  )}
                  key={id}
                >
                  <input
                    checked={picked === id}
                    className="size-4 accent-primary"
                    disabled={disabled}
                    name={name}
                    onChange={() => setPicked(id)}
                    type="radio"
                    value={id}
                  />
                  <span className="flex-1">
                    {label}
                    {soldOut ? (
                      <span className="block text-xs text-destructive">
                        Indisponible
                      </span>
                    ) : null}
                    {composed && !soldOut ? (
                      <span className="block text-xs text-muted-foreground">
                        À composer au restaurant
                      </span>
                    ) : null}
                  </span>
                  <span className="numeric font-semibold">
                    {formatPrice(price)}
                  </span>
                </label>
              );
            })}
          </fieldset>
          {outcome && !outcome.added ? (
            <p className="text-sm text-destructive" role="alert">
              {outcome.message}
            </p>
          ) : null}
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>
              Annuler
            </DialogClose>
            <Button disabled={!choice} onClick={add}>
              Ajouter au panier
              {choice ? ` · ${formatPrice(choice.price)}` : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
