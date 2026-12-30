const priceFormatter = new Intl.NumberFormat("fr-FR", {
  currency: "EUR",
  style: "currency",
});

export const formatPrice = (cents: number) =>
  priceFormatter.format(cents / 100);

export const telHref = (phone: string) =>
  `tel:${phone.replace("(0)", "").replaceAll(/[^\d+]/gu, "")}`;

/** Rechop stores names in lowercase, with straight apostrophes. */
export const displayName = (name: string) =>
  (name.charAt(0).toLocaleUpperCase("fr") + name.slice(1)).replaceAll("'", "’");

const MEASURE = /^\d/u;

/** Says « Rouge 25 cl » whatever the order of the attributes, and « 62,5 cl ». */
export const choiceLabel = (values: string[]) =>
  displayName(
    values
      .toSorted((a, b) => Number(MEASURE.test(a)) - Number(MEASURE.test(b)))
      .join(" ")
  ).replaceAll(/(?<=\d)\.(?=\d)/gu, ",");
