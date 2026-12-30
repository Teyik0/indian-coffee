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

export interface Choice {
  id: string;
  /** Empty for a dish with a single price. */
  label: string;
  /** Null when this store has no price for it yet. */
  price: number | null;
}

export interface DishSheet {
  /** What tells the choices apart, such as « Viande » and « Taille ». */
  attributes: string[];
  choices: Choice[];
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

/** Everything the back-office shows. */
export interface Office {
  categories: Category[];
  dishes: DishRow[];
  gallery: Gallery;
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
