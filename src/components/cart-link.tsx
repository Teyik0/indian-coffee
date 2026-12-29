import { Link } from "@teyik0/furin/link";
import { ShoppingBagIcon } from "lucide-react";
import type { Rechop } from "../lib/shop";
import { countOf, dishes, useCart } from "../lib/shop";
import { cn } from "../lib/utils";
import { useOrdering } from "./shop";
import { buttonVariants } from "./ui/button";

/** The cart in the header, with how many dishes it holds. Absent while ordering is closed. */
export function CartLink({ className }: { className?: string }) {
  const shop = useOrdering();
  return shop ? <CartCount className={className} rechop={shop.rechop} /> : null;
}

function CartCount({
  className,
  rechop,
}: {
  className?: string;
  rechop: Rechop;
}) {
  const count = countOf(useCart(rechop).items);
  return (
    <Link
      aria-label={count ? `Panier, ${dishes(count)}` : "Panier, vide"}
      className={cn(
        buttonVariants({ size: "icon-lg", variant: "outline" }),
        "relative border-paper/30 bg-transparent text-paper hover:bg-paper/10 hover:text-paper",
        className
      )}
      to="/panier"
    >
      <ShoppingBagIcon aria-hidden />
      {count ? (
        <span
          aria-hidden
          className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-saffron px-1 text-xs font-semibold text-tamarind tabular-nums"
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}
