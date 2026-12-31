import type { Range, Week } from "../../lib/opening-hours";
import type { Tag } from "../../lib/tags";

/** What the server and the pages of the back-office share. No secret, no SDK. */

export type Status = "ARCHIVED" | "DRAFT" | "PUBLISHED";

export interface DishRow {
  /** Null for a set menu, which has no category in Rechop. */
  categoryId: string | null;
  choices: number;
  id: string;
  isMenu: boolean;
  name: string;
  photo: string | null;
  priceMax: number | null;
  priceMin: number | null;
  status: Status;
  version: number;
}

export interface Category {
  id: string;
  name: string;
}

/** What a step of a set menu may offer. */
export interface MenuItem {
  /** Null for what is not one dish. */
  dishId: string | null;
  id: string;
  /** A choice of a dish, an item not sold alone, or any dish of a collection. */
  kind: "COLLECTION" | "DISH" | "STOCK";
  name: string;
  /** False for a draft: a menu that holds one cannot go online. */
  online: boolean;
  photo: string | null;
}

/** A step of a set menu: always served with one item, picked among several. */
export interface Slot {
  id: string;
  items: (MenuItem & { surcharge: number })[];
  quantity: number;
}

export interface FoundItems {
  items: MenuItem[];
  /** True when a more precise search would show others. */
  more: boolean;
}

export interface Choice {
  id: string;
  /** Empty for a dish with a single price. */
  label: string;
  /** Null when this store has no price for it yet. */
  price: number | null;
  /** What a set menu is made of, in the order of the meal. Empty for a dish. */
  slots: Slot[];
}

export interface DishSheet {
  /** What tells the choices apart, such as « Viande » and « Taille ». */
  attributes: string[];
  choices: Choice[];
  /** The collections of Rechop it is in, those of `TagIds` included. */
  collectionIds: string[];
  description: string;
  id: string;
  isMenu: boolean;
  /** The attributes of the category, offered to a dish that has no choice yet. */
  knownAttributes: string[];
  name: string;
  photo: string | null;
  status: Status;
  version: number;
}

export interface GalleryPhoto {
  caption: string;
  id: string;
  url: string;
}

export interface Gallery {
  photos: GalleryPhoto[];
  version: number;
}

/** Days that replace the week, such as holidays. Closed when `ranges` is empty. */
export interface Exception {
  /** Included. */
  endsOn: string;
  id: string;
  /** Shown to the customers. Empty for none. */
  label: string;
  ranges: Range[];
  startsOn: string;
}

export interface Opening {
  exceptions: Exception[];
  /** The location in Rechop. */
  id: string;
  /** Paid orders to collect at a time the restaurant is now closed. */
  missed: { at: string; number: number }[];
  /** False until the restaurant has a week: the site then shows no hours. */
  published: boolean;
  timeZone: string;
  /** The date at the restaurant. */
  today: string;
  version: number;
  week: Week;
}

/** The collection of each tag. Missing when Rechop has none with its handle. */
export type TagIds = Partial<Record<Tag, string>>;

/** What every page of the back-office shows. */
export interface Office {
  categories: Category[];
  dishes: DishRow[];
  gallery: Gallery;
  tags: TagIds;
}

/** Why Rechop refused, in sentences to show. */
export interface Refusal {
  code: string;
  messages: string[];
}

export const MIN_NAME = 2;
export const MAX_NAME = 100;
export const MAX_DESCRIPTION = 5000;
export const MAX_CAPTION = 200;
export const MAX_PHOTOS = 100;
export const MAX_SLOTS = 20;
export const MAX_ITEMS = 20;
export const MAX_QUANTITY = 100;
export const MAX_RANGES = 3;
export const MAX_REASON = 120;
