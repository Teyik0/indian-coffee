import "@teyik0/furin/server-only";
import type { Body, Data, RechopAdmin } from "@rechop/sdk/admin";
import { env } from "../../lib/env";
import { choiceLabel, displayName } from "../../lib/format";
import type { Result } from "./catalog";
import type { FoundItems, MenuItem, Slot } from "./model";
import type { NewSlot } from "./schemas";

/** What a set menu is made of, read from Rechop and written back. */

const storeId = env.RECHOP_STORE_ID;

type SetMenu = Extract<Data<"product">, { kind: "BUNDLE" }>;
type SavedSlot = SetMenu["variants"][number]["slots"][number];
type SavedOption = SavedSlot["options"][number];
type SlotWrite = Extract<
  Body<"productCreate">,
  { kind: "BUNDLE" }
>["variants"][number]["slots"][number];
type Written = SlotWrite["options"][number];

const dishItem = ({
  label,
  productId,
  productImage,
  productName,
  productStatus,
  variantId,
}: Pick<
  Data<"components">["variants"][number],
  | "label"
  | "productId"
  | "productImage"
  | "productName"
  | "productStatus"
  | "variantId"
>): MenuItem => {
  const name = displayName(productName.fr ?? "");
  return {
    dishId: productId,
    id: variantId,
    kind: "DISH",
    name: label?.fr ? `${name} (${choiceLabel([label.fr])})` : name,
    online: productStatus === "PUBLISHED",
    photo: productImage,
  };
};

function itemOf(option: SavedOption): MenuItem {
  if ("variantId" in option) {
    return dishItem(option);
  }
  return "inventoryId" in option
    ? {
        dishId: null,
        id: option.inventoryId,
        kind: "STOCK",
        name: displayName(option.inventoryName),
        online: true,
        photo: null,
      }
    : {
        dishId: null,
        id: option.collectionId,
        kind: "COLLECTION",
        name: displayName(option.collectionName.fr ?? ""),
        online: true,
        photo: null,
      };
}

export const slotsOf = (slots: SavedSlot[]): Slot[] =>
  slots.map(({ id, options, quantity }) => ({
    id,
    items: options.map((option) => ({
      ...itemOf(option),
      surcharge: option.surcharges[storeId] ?? 0,
    })),
    quantity,
  }));

const TARGETS = {
  COLLECTION: (id: string) => ({ collectionId: id }),
  DISH: (id: string) => ({ variantId: id }),
  STOCK: (id: string) => ({ inventoryId: id }),
} satisfies Record<MenuItem["kind"], (id: string) => Written>;

/**
 * The whole content of a menu: what is left out is removed. The surcharges of
 * the other stores that sell it are sent back as they were.
 */
export const slotWrites = (slots: NewSlot[], saved: SavedSlot[] = []) =>
  slots.map(({ id, items, quantity }) => {
    const before = saved.find((slot) => slot.id === id)?.options ?? [];
    // Rechop refuses a surcharge on what every customer gets.
    const isChoice = items.length > 1 || items[0]?.kind === "COLLECTION";
    return {
      ...(id && { id }),
      options: items.map((item): Written => {
        const option = before.find((one) => itemOf(one).id === item.id);
        const surcharges = Object.entries(option?.surcharges ?? {})
          .filter(([store]) => store !== storeId)
          .map(([store, amount]) => ({ amount, storeId: store }));
        if (item.surcharge > 0 || surcharges.length > 0) {
          surcharges.push({ amount: item.surcharge, storeId });
        }
        return {
          ...TARGETS[item.kind](item.id),
          ...(isChoice && surcharges.length > 0 && { surcharges }),
        };
      }),
      quantity,
    };
  });

/** The dishes, and the items not sold alone, that a menu may hold. */
export async function findItems(
  rechop: RechopAdmin,
  q: string
): Promise<Result<FoundItems>> {
  const { data, error } = await rechop.products.components({ q });
  return error
    ? { data: null, error }
    : {
        data: {
          items: [
            ...data.variants.map(dishItem),
            ...data.stocks
              // The stock of a dish comes with the dish.
              .filter(({ owner }) => owner === null)
              .map(
                ({ inventoryId, name }): MenuItem => ({
                  dishId: null,
                  id: inventoryId,
                  kind: "STOCK",
                  name: displayName(name),
                  online: true,
                  photo: null,
                })
              ),
          ],
          more: data.more,
        },
        error: null,
      };
}
