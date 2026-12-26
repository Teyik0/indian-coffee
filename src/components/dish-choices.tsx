import type { Dish } from "../lib/api";
import { formatPrice } from "../lib/format";
import { cn } from "../lib/utils";

/** What the customer picks for a dish, each choice with its own price. */
export const DishChoices = ({
  choices,
  dishName,
}: {
  choices: Dish["choices"];
  dishName: string;
}) =>
  choices.length > 0 ? (
    <ul aria-label={`Choix pour ${dishName}`} className="mt-3 text-sm">
      {choices.map(({ id, label, price, soldOut }) => (
        <li
          className={cn(
            "flex items-baseline justify-between gap-3 py-0.5",
            soldOut && "opacity-70"
          )}
          key={id}
        >
          <span>
            {label}
            {soldOut ? (
              <span className="text-destructive"> · Indisponible</span>
            ) : null}
          </span>
          <span
            aria-hidden
            className="min-w-4 flex-1 border-b border-dotted border-foreground/25"
          />
          <span className="shrink-0 numeric font-semibold whitespace-nowrap">
            {formatPrice(price)}
          </span>
        </li>
      ))}
    </ul>
  ) : null;
