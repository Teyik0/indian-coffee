const priceFormatter = new Intl.NumberFormat("fr-FR", {
  currency: "EUR",
  style: "currency",
});

export const formatPrice = (cents: number) =>
  priceFormatter.format(cents / 100);

export const telHref = (phone: string) =>
  `tel:${phone.replace("(0)", "").replaceAll(/[^\d+]/gu, "")}`;
