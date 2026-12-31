import "@teyik0/furin/server-only";
import type { UnwrapSchema } from "elysia";
import { t } from "elysia";
import {
  MAX_CAPTION,
  MAX_DESCRIPTION,
  MAX_ITEMS,
  MAX_NAME,
  MAX_PHOTOS,
  MAX_QUANTITY,
  MAX_RANGES,
  MAX_REASON,
  MAX_SLOTS,
} from "./model";

/** The bodies the routes of the back-office accept. */

const name = t.String({ maxLength: MAX_NAME, minLength: 1 });
const description = t.String({ maxLength: MAX_DESCRIPTION, minLength: 1 });
const id = t.String({ format: "uuid" });
const version = t.Integer({ minimum: 0 });
const amount = t.Integer({ maximum: 1_000_000, minimum: 0 });
const status = t.Union([
  t.Literal("ARCHIVED"),
  t.Literal("DRAFT"),
  t.Literal("PUBLISHED"),
]);

export const statusChange = t.Object({ status, version });

export const newDish = t.Object({
  amount,
  categoryId: id,
  description,
  name,
});
export type NewDish = UnwrapSchema<typeof newDish>;

const slot = t.Object({
  /** Missing for a new step. */
  id: t.Optional(id),
  items: t.Array(
    t.Object({
      id,
      kind: t.Union([
        t.Literal("COLLECTION"),
        t.Literal("DISH"),
        t.Literal("STOCK"),
      ]),
      surcharge: amount,
    }),
    { maxItems: MAX_ITEMS, minItems: 1 }
  ),
  quantity: t.Integer({ maximum: MAX_QUANTITY, minimum: 1 }),
});
export type NewSlot = UnwrapSchema<typeof slot>;
const slots = t.Array(slot, { maxItems: MAX_SLOTS, minItems: 1 });

export const newMenu = t.Object({ amount, description, name, slots });
export type NewMenu = UnwrapSchema<typeof newMenu>;

const collectionIds = t.Array(id, { maxItems: 20 });

/** Only what the member changed. */
export const dishChanges = t.Object({
  /** New choices, each with one value per name of `attributes`. */
  added: t.Optional(
    t.Object({
      attributes: t.Array(name, { maxItems: 5, minItems: 1 }),
      choices: t.Array(
        t.Object({ amount, values: t.Array(name, { minItems: 1 }) }),
        { maxItems: 50, minItems: 1 }
      ),
      /** The values of the only choice so far, which had no name. */
      current: t.Optional(t.Array(name, { minItems: 1 })),
    })
  ),
  /** The collections it joins and leaves: its spice and its allergens. */
  collections: t.Optional(
    t.Object({ add: collectionIds, remove: collectionIds })
  ),
  /** Every step of the set menus whose content changed. */
  composed: t.Optional(t.Array(t.Object({ id, slots }))),
  description: t.Optional(description),
  name: t.Optional(name),
  prices: t.Optional(t.Array(t.Object({ amount, id }))),
  removed: t.Optional(t.Array(id)),
  status: t.Optional(status),
  version,
});
export type DishChanges = UnwrapSchema<typeof dishChanges>;

export const galleryOrder = t.Object({
  order: t.Array(id, { maxItems: MAX_PHOTOS }),
  version,
});

export const captionChange = t.Object({
  caption: t.String({ maxLength: MAX_CAPTION }),
  version,
});

const day = t.String({ format: "date" });
const ranges = t.Array(
  t.Object({
    closes: t.String({ pattern: "^(?:[01]\\d|2[0-3]):[0-5]\\d$|^24:00$" }),
    opens: t.String({ pattern: "^(?:[01]\\d|2[0-3]):[0-5]\\d$" }),
  }),
  { maxItems: MAX_RANGES }
);

const exception = t.Object({
  endsOn: day,
  label: t.Union([t.String({ maxLength: MAX_REASON, minLength: 1 }), t.Null()]),
  ranges,
  startsOn: day,
});
export type NewException = UnwrapSchema<typeof exception>;

/** The whole week, or the exceptions that changed. */
export const openingChanges = t.Object({
  exceptions: t.Optional(
    t.Object({
      create: t.Optional(t.Array(exception, { maxItems: 1 })),
      delete: t.Optional(t.Array(id, { maxItems: 1 })),
      update: t.Optional(
        t.Array(t.Object({ ...exception.properties, id }), { maxItems: 1 })
      ),
    })
  ),
  hours: t.Optional(
    t.Object({
      timeZone: t.String({ maxLength: 64 }),
      week: t.Object({
        fri: ranges,
        mon: ranges,
        sat: ranges,
        sun: ranges,
        thu: ranges,
        tue: ranges,
        wed: ranges,
      }),
    })
  ),
  version,
});
export type OpeningChanges = UnwrapSchema<typeof openingChanges>;
