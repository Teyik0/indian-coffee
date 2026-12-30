import "@teyik0/furin/server-only";
import type { UnwrapSchema } from "elysia";
import { t } from "elysia";
import { MAX_CAPTION, MAX_DESCRIPTION, MAX_NAME, MAX_PHOTOS } from "./model";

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
