import type { Problems } from "./draft";
import type { MenuItem, Slot } from "./model";
import { MAX_ITEMS, MAX_QUANTITY } from "./model";
import type { NewSlot } from "./schemas";
import { parsePrice, priceField } from "./text";

/** A step of a set menu as the member types it. */
export interface DraftSlot {
  /** Null until Rechop has it. */
  id: string | null;
  items: (MenuItem & { surcharge: string })[];
  key: string;
  quantity: string;
}

export const draftSlots = (slots: Slot[]): DraftSlot[] =>
  slots.map(({ id, items, quantity }) => ({
    id,
    items: items.map((item) => ({
      ...item,
      surcharge: item.surcharge > 0 ? priceField(item.surcharge) : "",
    })),
    key: id,
    quantity: String(quantity),
  }));

export const newSlot = (): DraftSlot => ({
  id: null,
  items: [],
  key: crypto.randomUUID(),
  quantity: "1",
});

/** Whether the customer picks, rather than always getting the same item. */
export const isChoice = ({ items }: Pick<DraftSlot, "items">) =>
  items.length > 1 || items[0]?.kind === "COLLECTION";

/** Keeps what was typed on the items that stay. */
export const withItems = (slot: DraftSlot, items: MenuItem[]): DraftSlot => ({
  ...slot,
  items: items.map(
    (item) =>
      slot.items.find(({ id }) => id === item.id) ?? { ...item, surcharge: "" }
  ),
});

/** Cents, or null when it is no price. Empty for none. */
export const surchargeOf = (typed: string) =>
  typed.trim() ? parsePrice(typed) : 0;

const DIGITS = /^\d{1,3}$/u;
export const quantityOf = (typed: string) => {
  const quantity = DIGITS.test(typed.trim()) ? Number(typed) : 0;
  return quantity >= 1 && quantity <= MAX_QUANTITY ? quantity : null;
};

function slotProblem(slot: DraftSlot): string | null {
  if (slot.items.length === 0) {
    return "Choisissez au moins un article, ou supprimez cette partie du menu.";
  }
  if (slot.items.length > MAX_ITEMS) {
    return `${MAX_ITEMS} articles au maximum dans une partie du menu.`;
  }
  if (quantityOf(slot.quantity) === null) {
    return "La quantité est un nombre, comme 1.";
  }
  return isChoice(slot) &&
    slot.items.some(({ surcharge }) => surchargeOf(surcharge) === null)
    ? "Un supplément est un prix comme 2,50. Laissez vide s’il n’y en a pas."
    : null;
}

/** What to correct, under `steps:<name>` for a menu that has none. */
export const slotProblems = (slots: DraftSlot[], name: string): Problems =>
  slots.length === 0
    ? { [`steps:${name}`]: "Un menu a au moins une partie, comme un plat." }
    : Object.fromEntries(
        slots.flatMap((slot) => {
          const problem = slotProblem(slot);
          return problem ? [[`slot:${slot.key}`, problem]] : [];
        })
      );

/** To send once nothing is left to correct. */
export const slotsToSend = (slots: DraftSlot[]): NewSlot[] =>
  slots.map((slot) => ({
    ...(slot.id && { id: slot.id }),
    items: slot.items.map(({ id, kind, surcharge }) => ({
      id,
      kind,
      surcharge: isChoice(slot) ? (surchargeOf(surcharge) ?? 0) : 0,
    })),
    quantity: quantityOf(slot.quantity) ?? 1,
  }));

/** The menus whose content is no longer the saved one. */
export const isRecomposed = (saved: Slot[], slots: DraftSlot[]) =>
  JSON.stringify(slotsToSend(draftSlots(saved))) !==
  JSON.stringify(slotsToSend(slots));
