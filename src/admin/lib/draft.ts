import type { Tag } from "../../lib/tags";
import { TAGS } from "../../lib/tags";
import type { DraftSlot } from "./menu-draft";
import {
  draftSlots,
  isRecomposed,
  slotProblems,
  slotsToSend,
} from "./menu-draft";
import type { DishSheet, Status, TagIds } from "./model";
import { MIN_NAME } from "./model";
import type { DishChanges, NewDish, NewMenu } from "./schemas";
import { parsePrice, priceField, storedName } from "./text";

export interface AddedChoice {
  key: string;
  price: string;
  /** One per attribute of the dish. */
  values: string[];
}

/** What the member typed on a dish, before it is checked. */
export interface DishDraft {
  added: AddedChoice[];
  /** What tells the choices apart, for a dish that had a single price. */
  attribute: string;
  /** The name of the only choice so far, once there are several. */
  current: string;
  description: string;
  name: string;
  prices: Record<string, string>;
  removed: string[];
  /** What each version of a set menu is made of. */
  slots: Record<string, DraftSlot[]>;
  status: Status;
  /** Its spice and its allergens. */
  tags: Tag[];
}

/** A sentence for each field to correct. */
export type Problems = Record<string, string>;

const tagsOf = ({ collectionIds }: DishSheet, known: TagIds) =>
  TAGS.filter((tag) => collectionIds.includes(known[tag] ?? ""));

export const draftOf = (dish: DishSheet, known: TagIds): DishDraft => ({
  added: [],
  attribute: dish.knownAttributes[0] ?? "",
  current: "",
  description: dish.description,
  name: dish.name,
  prices: Object.fromEntries(
    dish.choices.map(({ id, price }) => [id, priceField(price)])
  ),
  removed: [],
  slots: Object.fromEntries(
    dish.isMenu
      ? dish.choices.map(({ id, slots }) => [id, draftSlots(slots)])
      : []
  ),
  status: dish.status,
  tags: tagsOf(dish, known),
});

const NAME = `Au moins ${MIN_NAME} lettres.`;
const PRICE = "Un prix comme 12,90.";
const isName = (typed: string) => storedName(typed).length >= MIN_NAME;

function textProblems({
  description,
  name,
}: Pick<DishDraft, "description" | "name">): Problems {
  return {
    ...(!isName(name) && { name: NAME }),
    ...(!description.trim() && {
      description: "Le site affiche cette phrase sous le nom du plat.",
    }),
  };
}

function addedProblems({ attributes }: DishSheet, draft: DishDraft): Problems {
  if (draft.added.length === 0) {
    return {};
  }
  const unnamed = attributes.length === 0;
  return {
    ...(unnamed && !isName(draft.attribute) && { attribute: NAME }),
    ...(unnamed &&
      !draft.current.trim() && { current: "Donnez aussi un nom à ce choix." }),
    ...Object.fromEntries(
      draft.added.flatMap(({ key, price, values }) => [
        ...(values.some((value) => !value.trim())
          ? [[`values:${key}`, "Donnez un nom à ce choix."]]
          : []),
        ...(parsePrice(price) === null ? [[`price:${key}`, PRICE]] : []),
      ])
    ),
  };
}

/** The collections the dish joins and leaves. Null when its tags are the same. */
function tagChanges(dish: DishSheet, { tags }: DishDraft, known: TagIds) {
  const before = tagsOf(dish, known);
  const idsOf = (changed: Tag[]) => changed.flatMap((tag) => known[tag] ?? []);
  const add = idsOf(tags.filter((tag) => !before.includes(tag)));
  const remove = idsOf(before.filter((tag) => !tags.includes(tag)));
  return add.length > 0 || remove.length > 0 ? { add, remove } : null;
}

/** Only what changed, or what to correct before it can be saved. */
export function changesOf(
  dish: DishSheet,
  draft: DishDraft,
  known: TagIds
): { changes: DishChanges; problems: null } | { problems: Problems } {
  const kept = dish.choices.filter(({ id }) => !draft.removed.includes(id));
  const priced = kept.filter(
    ({ id, price }) => draft.prices[id]?.trim() !== priceField(price)
  );
  const composed = dish.choices.flatMap(({ id, slots }) => {
    const edited = draft.slots[id];
    return edited && isRecomposed(slots, edited) ? [{ id, slots: edited }] : [];
  });
  const problems = {
    ...textProblems(draft),
    ...addedProblems(dish, draft),
    ...Object.assign(
      {},
      ...Object.entries(draft.slots).map(([id, slots]) =>
        slotProblems(slots, id)
      )
    ),
    ...Object.fromEntries(
      priced
        .filter(({ id }) => parsePrice(draft.prices[id] ?? "") === null)
        .map(({ id }) => [`price:${id}`, PRICE])
    ),
  };
  if (Object.keys(problems).length > 0) {
    return { problems };
  }
  const named = dish.attributes.length > 0;
  const prices = priced.map(({ id }) => ({
    amount: parsePrice(draft.prices[id] ?? "") ?? 0,
    id,
  }));
  const collections = tagChanges(dish, draft, known);
  return {
    changes: {
      ...(draft.added.length > 0 && {
        added: {
          attributes: named ? dish.attributes : [draft.attribute],
          choices: draft.added.map(({ price, values }) => ({
            amount: parsePrice(price) ?? 0,
            values,
          })),
          ...(!named && { current: [draft.current] }),
        },
      }),
      ...(collections && { collections }),
      ...(composed.length > 0 && {
        composed: composed.map(({ id, slots }) => ({
          id,
          slots: slotsToSend(slots),
        })),
      }),
      ...(draft.description.trim() !== dish.description.trim() && {
        description: draft.description,
      }),
      ...(storedName(draft.name) !== storedName(dish.name) && {
        name: draft.name,
      }),
      ...(prices.length > 0 && { prices }),
      ...(draft.removed.length > 0 && { removed: draft.removed }),
      ...(draft.status !== dish.status && { status: draft.status }),
      version: dish.version,
    },
    problems: null,
  };
}

/** A new dish, or what to correct before it can be added. */
export function newDishOf(typed: {
  categoryId: string;
  description: string;
  name: string;
  price: string;
}): { dish: NewDish; problems: null } | { problems: Problems } {
  const amount = parsePrice(typed.price);
  const problems = {
    ...textProblems(typed),
    ...(!typed.categoryId && { category: "Choisissez une catégorie." }),
    ...(amount === null && { price: PRICE }),
  };
  if (amount === null || Object.keys(problems).length > 0) {
    return { problems };
  }
  const { categoryId, description, name } = typed;
  return { dish: { amount, categoryId, description, name }, problems: null };
}

/** A new set menu, or what to correct before it can be added. */
export function newMenuOf(typed: {
  description: string;
  name: string;
  price: string;
  slots: DraftSlot[];
}): { menu: NewMenu; problems: null } | { problems: Problems } {
  const amount = parsePrice(typed.price);
  const problems = {
    ...textProblems(typed),
    ...slotProblems(typed.slots, "new"),
    ...(amount === null && { price: PRICE }),
  };
  if (amount === null || Object.keys(problems).length > 0) {
    return { problems };
  }
  const { description, name, slots } = typed;
  return {
    menu: { amount, description, name, slots: slotsToSend(slots) },
    problems: null,
  };
}
