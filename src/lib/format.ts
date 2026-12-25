import type { Dish } from "./rechop";

const priceFormatter = new Intl.NumberFormat("fr-FR", {
  currency: "EUR",
  style: "currency",
});

const formatCents = (cents: number) => priceFormatter.format(cents / 100);

/** A dish with several prices shows the range: the list has no more detail. */
export function formatPrice({
  priceMax,
  priceMin,
}: Pick<Dish, "priceMax" | "priceMin">) {
  if (priceMin === null) {
    return null;
  }
  return priceMax === null || priceMax === priceMin
    ? formatCents(priceMin)
    : `${formatCents(priceMin)} – ${formatCents(priceMax)}`;
}

export const telHref = (phone: string) =>
  `tel:${phone.replace("(0)", "").replaceAll(/[^\d+]/g, "")}`;
