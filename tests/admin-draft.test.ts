import { expect, test } from "bun:test";
import { coursesOf } from "../src/admin/lib/courses";
import type { DishDraft } from "../src/admin/lib/draft";
import {
  changesOf,
  draftOf,
  newDishOf,
  newMenuOf,
} from "../src/admin/lib/draft";
import { dishesIn, MENUS } from "../src/admin/lib/groups";
import type { DraftSlot } from "../src/admin/lib/menu-draft";
import { newSlot, withItems } from "../src/admin/lib/menu-draft";
import type { DishRow, DishSheet, MenuItem } from "../src/admin/lib/model";
import { seal, unseal } from "../src/admin/lib/seal";
import { parsePrice, priceField, storedName } from "../src/admin/lib/text";

const TAG_IDS = {
  "allergene-lait": "id-lait",
  "allergenes-verifies": "id-verifies",
};

const changed = (dish: DishSheet, draft: DishDraft) =>
  changesOf(dish, draft, TAG_IDS);

const badji: DishSheet = {
  attributes: ["Type"],
  choices: [
    { id: "a", label: "Oignon", price: 500, slots: [] },
    { id: "b", label: "Aubergine", price: 750, slots: [] },
  ],
  collectionIds: ["signatures", "id-lait"],
  description: "Beignets",
  id: "badji",
  isMenu: false,
  knownAttributes: ["Type"],
  name: "Badji",
  photo: null,
  status: "PUBLISHED",
  version: 4,
};
const single: DishSheet = {
  ...badji,
  attributes: [],
  choices: [{ id: "a", label: "", price: 500, slots: [] }],
};

test("a price is read as it is typed in France", () => {
  expect(["12,90", "12.9", " 12 € ", "0"].map(parsePrice)).toEqual([
    1290, 1290, 1200, 0,
  ]);
  expect(["", "douze", "-3", "12,905", "1 200"].map(parsePrice)).toEqual(
    Array.from({ length: 5 }, () => null)
  );
  expect(priceField(1290)).toBe("12,90");
});

test("a name is stored as Rechop wants it", () => {
  expect(storedName("  Naan à  l’Ail ")).toBe("naan à l'ail");
  expect(storedName("Rouge 62,5 cl")).toBe("rouge 62.5 cl");
});

test("only what changed is sent", () => {
  const draft = draftOf(badji, TAG_IDS);
  expect(changed(badji, draft)).toEqual({
    changes: { version: 4 },
    problems: null,
  });
  expect(
    changed(badji, {
      ...draft,
      prices: { a: "5,50", b: "7,50" },
      status: "DRAFT",
    })
  ).toEqual({
    changes: {
      prices: [{ amount: 550, id: "a" }],
      status: "DRAFT",
      version: 4,
    },
    problems: null,
  });
});

test("a removed choice needs no price", () => {
  const { problems } = changed(badji, {
    ...draftOf(badji, TAG_IDS),
    prices: { a: "", b: "7,50" },
    removed: ["a"],
  });
  expect(problems).toBeNull();
});

test("a wrong field is named, and nothing is sent", () => {
  const { problems } = changed(badji, {
    ...draftOf(badji, TAG_IDS),
    added: [{ key: "k", price: "x", values: [""] }],
    description: " ",
    name: "b",
    prices: { a: "", b: "7,50" },
  });
  expect(Object.keys(problems ?? {}).toSorted()).toEqual([
    "description",
    "name",
    "price:a",
    "price:k",
    "values:k",
  ]);
});

test("the first added choice asks for the name of the one already there", () => {
  const draft = {
    ...draftOf(single, TAG_IDS),
    added: [{ key: "k", price: "9", values: ["Grand"] }],
  };
  expect(Object.keys(changed(single, draft).problems ?? {})).toEqual([
    "current",
  ]);
  expect(changed(single, { ...draft, current: "Petit" })).toEqual({
    changes: {
      added: {
        attributes: ["Type"],
        choices: [{ amount: 900, values: ["Grand"] }],
        current: ["Petit"],
      },
      version: 4,
    },
    problems: null,
  });
});

test("a tag is a collection the dish joins or leaves, and the others stay", () => {
  const draft = draftOf(badji, TAG_IDS);
  expect(draft.tags).toEqual(["allergene-lait"]);
  // `pimente` has no collection here: there is nothing to join.
  expect(
    changed(badji, { ...draft, tags: ["allergenes-verifies", "pimente"] })
  ).toEqual({
    changes: {
      collections: { add: ["id-verifies"], remove: ["id-lait"] },
      version: 4,
    },
    problems: null,
  });
});

test("a new dish needs every field", () => {
  const empty = { categoryId: "", description: "", name: "", price: "" };
  expect(Object.keys(newDishOf(empty).problems ?? {}).toSorted()).toEqual([
    "category",
    "description",
    "name",
    "price",
  ]);
});

const naan: MenuItem = {
  dishId: null,
  id: "naan",
  kind: "DISH",
  name: "Naan",
  online: true,
  photo: null,
};
const dosa: MenuItem = {
  dishId: null,
  id: "dosa",
  kind: "DISH",
  name: "Dosa",
  online: true,
  photo: null,
};
const menu: DishSheet = {
  ...badji,
  choices: [
    {
      id: "v",
      label: "Menu",
      price: 1500,
      slots: [
        {
          id: "s",
          items: [
            { ...naan, surcharge: 0 },
            { ...dosa, surcharge: 150 },
          ],
          quantity: 1,
        },
      ],
    },
  ],
  isMenu: true,
};
const composed = (edit: (slot: DraftSlot) => DraftSlot[]) => {
  const draft = draftOf(menu, TAG_IDS);
  return changed(menu, {
    ...draft,
    slots: { v: Object.values(draft.slots).flat().flatMap(edit) },
  });
};

test("a menu is only sent when its content changed", () => {
  expect(composed((slot) => [slot])).toEqual({
    changes: { version: 4 },
    problems: null,
  });
  // Alone, an item is always served: its surcharge would be refused.
  expect(composed((slot) => [withItems(slot, [dosa])])).toEqual({
    changes: {
      composed: [
        {
          id: "v",
          slots: [
            {
              id: "s",
              items: [{ id: "dosa", kind: "DISH", surcharge: 0 }],
              quantity: 1,
            },
          ],
        },
      ],
      version: 4,
    },
    problems: null,
  });
});

test("a step is called after the dishes it holds", () => {
  const categoryOf = new Map([
    ["badji", "Entrées"],
    ["thali", "Plats végétariens"],
    ["glace", "Desserts"],
    ["vin", "Vins"],
  ]);
  const names = (...steps: (string | null)[][]) =>
    coursesOf(
      steps.map((dishes) =>
        withItems(
          newSlot(),
          dishes.map((dishId, index) => ({ ...naan, dishId, id: `${index}` }))
        )
      ),
      categoryOf
    ).map(({ name }) => name);
  expect(names(["badji"], ["thali"], ["glace"], ["vin"])).toEqual([
    "Entrée",
    "Plat",
    "Dessert",
    "Boisson",
  ]);
  expect(names(["thali"], ["thali", "thali", "glace"])).toEqual([
    "Plat",
    "Plat 2",
  ]);
  // The items only a menu serves have no category: they follow the meal.
  expect(names([null, null], [null, "glace"], [null])).toEqual([
    "Plat",
    "Dessert",
    "Boisson",
  ]);
  expect(names([], [], [])).toEqual(["Entrée", "Plat", "Dessert"]);
});

test("a step to correct is named", () => {
  const wrong: ((slot: DraftSlot) => DraftSlot[])[] = [
    (slot) => [{ ...slot, items: [] }],
    (slot) => [{ ...slot, quantity: "0" }],
    (slot) => [
      {
        ...slot,
        items: slot.items.map((item) => ({ ...item, surcharge: "x" })),
      },
    ],
  ];
  for (const edit of wrong) {
    expect(Object.keys(composed(edit).problems ?? {})).toEqual(["slot:s"]);
  }
  expect(Object.keys(composed(() => []).problems ?? {})).toEqual(["steps:v"]);
  const step = newSlot();
  const typed = { description: "Un naan", name: "Midi", price: "9,90" };
  expect(
    Object.keys(newMenuOf({ ...typed, slots: [step] }).problems ?? {})
  ).toEqual([`slot:${step.key}`]);
  expect(newMenuOf({ ...typed, slots: [withItems(step, [naan])] })).toEqual({
    menu: {
      ...{ description: "Un naan", name: "Midi" },
      amount: 990,
      slots: [
        {
          items: [{ id: "naan", kind: "DISH", surcharge: 0 }],
          quantity: 1,
        },
      ],
    },
    problems: null,
  });
});

test("the table filters by group, status and name, without accents", () => {
  const row: DishRow = {
    categoryId: "plats",
    choices: 1,
    id: "1",
    isMenu: false,
    name: "Raïta",
    photo: null,
    priceMax: 500,
    priceMin: 500,
    status: "PUBLISHED",
    version: 1,
  };
  const rows: DishRow[] = [
    row,
    { ...row, id: "2", name: "Thali", status: "DRAFT" },
    { ...row, id: "3", name: "Rolls", status: "ARCHIVED" },
    { ...row, categoryId: null, id: "4", isMenu: true, name: "Menu midi" },
  ];
  const ids = (view: Partial<Parameters<typeof dishesIn>[1]>) =>
    dishesIn(rows, { filter: "EVERY", group: null, search: "", ...view }).map(
      ({ id }) => id
    );
  expect(ids({})).toEqual(["1", "2"]);
  expect(ids({ search: "RAITA" })).toEqual(["1"]);
  expect(ids({ filter: "ARCHIVED" })).toEqual(["3"]);
  expect(ids({ group: MENUS })).toEqual(["4"]);
  expect(ids({ group: "desserts" })).toEqual([]);
});

test("a sealed cookie opens with its own key and name only", () => {
  const key = Buffer.alloc(32, 1);
  const sealed = seal(key, "session", { token: "t" });
  expect(unseal<{ token: string }>(key, "session", sealed)).toEqual({
    token: "t",
  });
  expect(unseal(key, "other", sealed)).toBeNull();
  expect(unseal(Buffer.alloc(32, 2), "session", sealed)).toBeNull();
  expect(unseal(key, "session", `A${sealed.slice(1)}`)).toBeNull();
  expect(unseal(key, "session", "")).toBeNull();
});
