/**
 * Rechop has no field for spice and allergens: each one is a collection, and a
 * dish carries it by being in the collection with this handle.
 */

export const SPICY = "pimente";
/** Somebody looked at the allergens of the dish: without it, the site says nothing. */
export const CHECKED = "allergenes-verifies";

/** The 14 allergens a restaurant has to declare in Europe. */
export const ALLERGENS = {
  "allergene-gluten": "gluten",
  "allergene-crustaces": "crustacés",
  "allergene-oeufs": "œufs",
  "allergene-poissons": "poissons",
  "allergene-arachides": "arachides",
  "allergene-soja": "soja",
  "allergene-lait": "lait",
  "allergene-fruits-a-coque": "fruits à coque",
  "allergene-celeri": "céleri",
  "allergene-moutarde": "moutarde",
  "allergene-sesame": "sésame",
  "allergene-sulfites": "sulfites",
  "allergene-lupin": "lupin",
  "allergene-mollusques": "mollusques",
} as const;

export type Allergen = keyof typeof ALLERGENS;
export type Tag = Allergen | typeof CHECKED | typeof SPICY;

export const allergens = Object.keys(ALLERGENS) as Allergen[];
export const TAGS: readonly Tag[] = [SPICY, CHECKED, ...allergens];

const known = new Set<string>(TAGS);
export const isTag = (handle: string): handle is Tag => known.has(handle);
