import type { Rechop } from "@rechop/sdk";
import { createRechop } from "@rechop/sdk";
import type { ShopAddress } from "./api";

/** The client of the browser: the cart, the quote and the order go through it. */

export type {
  CartItem,
  Problem,
  Quote,
  Rechop,
  Settled,
} from "@rechop/sdk";
export { MAX_QUANTITY, messageOf } from "@rechop/sdk";
export { useCart, useCheckout, useQuote } from "@rechop/sdk/react";

export const LOCALE = "fr";

const clients = new Map<string, Rechop>();

/** One client per store, so every component reads the same cart. */
export function shopOf({ apiUrl, storeId }: ShopAddress): Rechop {
  const known = clients.get(storeId);
  if (known) {
    return known;
  }
  // The site has no customer account: nothing to keep between two pages.
  const client = createRechop({ apiUrl, session: "memory", storeId });
  clients.set(storeId, client);
  return client;
}

export const countOf = (items: { quantity: number }[]) =>
  items.reduce((count, { quantity }) => count + quantity, 0);

/** « 2 plats », « 1 plat ». */
export const dishes = (count: number) =>
  `${count} ${count > 1 ? "plats" : "plat"}`;
