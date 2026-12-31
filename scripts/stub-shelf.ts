import type { Place } from "../src/lib/api";

/** What the stand-in for Rechop holds, for its public API and its back-office. */

export interface ShelfSlot {
  id: string;
  /** Each `id` is the one of a choice of a dish, or of a stock of the shelf. */
  options: { id: string; surcharge: number }[];
  quantity: number;
}

export interface ShelfDish {
  categoryId: string | null;
  choices: {
    id: string;
    /** Only the versions of a set menu have a name of their own. */
    name?: string;
    price: number;
    /** What a set menu is made of. */
    slots?: ShelfSlot[];
    stockState: "in" | "low" | "out";
    /** One value per attribute, in the order of the category. */
    values: string[];
  }[];
  description: string;
  id: string;
  kind: "BUNDLE" | "SINGLE";
  name: string;
  /** Under `/photos/`: a file of `public/gallery`, or an upload. */
  photo: string | null;
  status: "ARCHIVED" | "DRAFT" | "PUBLISHED";
  stockState: "in" | "low" | "out";
  version: number;
}

export interface ShelfAttribute {
  id: string;
  name: string;
  values: { id: string; value: string }[];
}

export interface Shelf {
  categories: {
    attributes: ShelfAttribute[];
    id: string;
    name: string;
    version: number;
  }[];
  collections: { handle: string; id: string; productIds: string[] }[];
  dishes: ShelfDish[];
  gallery: { caption: string | null; id: string; photo: string }[];
  /** Paid orders to collect at the restaurant. */
  pickups: { number: number; orderId: string; pickupAt: Date }[];
  place: Place;
  placeVersion: number;
  /** Items a set menu holds that are not sold alone. */
  stocks: { id: string; name: string }[];
  storeVersion: number;
  uploads: Map<string, File>;
}

export const uuid = (group: number, index: number) =>
  `00000000-0000-4000-8000-${String(group * 1000 + index).padStart(12, "0")}`;

/** Sent as JSON, where the SDK turns them back into dates. */
export const TIMES = {
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T00:00:00.000Z"),
};

const ATTRIBUTES = ["type", "couleur"];

/** The attributes of a category, from the values its dishes use. */
export const categoryAttributes = (
  category: number,
  combinations: string[][]
): ShelfAttribute[] =>
  ATTRIBUTES.flatMap((name, position) => {
    const values = new Set(
      combinations.flatMap((combination) => combination[position] ?? [])
    );
    const base = category * 40 + position * 20;
    return values.size === 0
      ? []
      : {
          id: uuid(10, base),
          name,
          values: [...values].map((value, index) => ({
            id: uuid(11, base + index),
            value,
          })),
        };
  });
