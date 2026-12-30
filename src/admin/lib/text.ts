const PRICE = /^(?<euros>\d{1,4})(?:[.,](?<cents>\d{1,2}))?$/u;
const SPACES = /\s+/gu;
const EURO = /\s*€$/u;

/** Cents of « 12,90 », « 12.9 » or « 12 € ». Null when it is no price. */
export function parsePrice(typed: string): number | null {
  const { euros, cents = "" } =
    PRICE.exec(typed.trim().replace(EURO, ""))?.groups ?? {};
  return euros === undefined
    ? null
    : Number(euros) * 100 + Number(cents.padEnd(2, "0"));
}

/** What a price field shows: « 12,90 ». */
export const priceField = (cents: number | null) =>
  cents === null ? "" : (cents / 100).toFixed(2).replace(".", ",");

/**
 * A name as Rechop stores it: lowercase, straight apostrophes, single spaces,
 * and « 62.5 cl » for « 62,5 cl ».
 */
export const storedName = (typed: string) =>
  typed
    .trim()
    .toLocaleLowerCase("fr")
    .replaceAll("’", "'")
    .replaceAll(SPACES, " ")
    .replaceAll(/(?<=\d),(?=\d)/gu, ".");
