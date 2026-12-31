import "@teyik0/furin/server-only";
import type { Data, Problem, Route } from "@rechop/sdk";
import { createRechop } from "@rechop/sdk";
import { site } from "../content/site";
import { env } from "./env";
import { choiceLabel, displayName } from "./format";
import type { Allergen, Tag } from "./tags";
import { allergens, CHECKED, SPICY } from "./tags";

type Product = Data<"products">[number];
export type Place = Data<"locations">[number];
export type Seller = NonNullable<Data<"legal">["seller"]>;

/** A dish as the list gives it: how many variants it has, but not which ones. */
export type ListedDish = Pick<
  Product,
  "description" | "id" | "imgMedium" | "name" | "priceMin" | "variantCount"
> & { soldOut: boolean };

/**
 * `choices` is empty for a dish with a single price, which is `priceMin`.
 * A choice `composed` on the spot is a set menu whose dishes the customer picks.
 */
export type Dish = ListedDish & {
  /** Null until the restaurant checked them. Those of every choice together. */
  allergens: Allergen[] | null;
  choices: {
    composed: boolean;
    id: string;
    label: string;
    price: number;
    soldOut: boolean;
  }[];
  spicy: boolean;
};

export interface GalleryPhoto {
  /** Empty when the photo has no caption: it is then decorative. */
  alt: string;
  id: string;
  large: string;
  medium: string;
}

export interface MenuCategory<Item extends ListedDish = Dish> {
  dishes: Item[];
  id: string;
  name: string;
  slug: string;
}

const PAGE_SIZE = 100;
const LOCALE = "fr";
/** The handle of the Rechop collection shown on the home page. */
const SIGNATURES = "signatures";
/** Packs have no category in Rechop: they are the set menus of the restaurant. */
const SET_MENUS = { id: "menus", name: "Menus", slug: "menus" };

const rechop = createRechop({
  apiUrl: env.RECHOP_API_URL,
  storeId: env.RECHOP_STORE_ID,
});

/** Throws on a refusal, so the cache keeps the last good page. */
async function read<Answered>(
  route: Route,
  call: Promise<
    { data: Answered; error: null } | { data: null; error: Problem }
  >
): Promise<NonNullable<Answered>> {
  const answer = await call;
  if (answer.data !== null && answer.data !== undefined) {
    return answer.data;
  }
  const { error } = answer;
  throw new Error(
    `Rechop answered ${error?.status} ${error?.code} to ${route}`
  );
}

async function everyPage<Item>(
  page: (query: { skip: number; take: number }) => Promise<Item[]>,
  skip = 0
): Promise<Item[]> {
  const items = await page({ skip, take: PAGE_SIZE });
  return items.length < PAGE_SIZE
    ? items
    : [...items, ...(await everyPage(page, skip + PAGE_SIZE))];
}

export const slugOf = (name: string) =>
  name
    .toLocaleLowerCase(LOCALE)
    .replaceAll("œ", "oe")
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replace(/^-|-$/gu, "");

const dishOf = ({
  description,
  id,
  imgMedium,
  name,
  priceMin,
  stockState,
  variantCount,
}: Product): ListedDish => ({
  description,
  id,
  imgMedium,
  name: displayName(name),
  priceMin,
  soldOut: stockState === "out",
  variantCount,
});

/** Only the page of a product names its variants: read it when there are some. */
async function choicesOf(dish: ListedDish): Promise<Dish["choices"]> {
  if (dish.variantCount < 2) {
    return [];
  }
  const product = await read(
    "product",
    rechop.products.get(dish.id, { locale: LOCALE })
  );
  return product.kind === "BUNDLE"
    ? product.variants.map(({ choice, fromPrice, id, name, stockState }) => ({
        composed: choice,
        id,
        label: displayName(name),
        price: fromPrice,
        soldOut: stockState === "out",
      }))
    : product.variants.map(({ attributeValues, id, price, stockState }) => ({
        composed: false,
        id,
        label: choiceLabel(attributeValues.map(({ value }) => value)),
        price,
        soldOut: stockState === "out",
      }));
}

const allProducts = () =>
  everyPage((page) =>
    read(
      "products",
      rechop.products.list({
        ...page,
        locale: LOCALE,
        sortBy: "createdAt",
        sortDir: "asc",
      })
    )
  );

async function tagged(tag: Tag): Promise<Set<string>> {
  const products = await everyPage((page) =>
    read(
      "products",
      rechop.products.list({ ...page, collection: tag, locale: LOCALE })
    )
  );
  return new Set(products.map(({ id }) => id));
}

type TagsOf = (id: string) => Pick<Dish, "allergens" | "spicy">;

/** What each dish carries. Allergens are read only once a dish is checked. */
async function readTags(): Promise<TagsOf> {
  const [spicy, checked] = await Promise.all([tagged(SPICY), tagged(CHECKED)]);
  const holders =
    checked.size > 0
      ? await Promise.all(
          allergens.map(
            async (allergen) => [allergen, await tagged(allergen)] as const
          )
        )
      : [];
  return (id) => ({
    allergens: checked.has(id)
      ? holders.flatMap(([allergen, ids]) => (ids.has(id) ? [allergen] : []))
      : null,
    spicy: spicy.has(id),
  });
}

const detailed = async (
  category: MenuCategory<ListedDish>,
  tagsOf: TagsOf
): Promise<MenuCategory> => ({
  ...category,
  dishes: await Promise.all(
    category.dishes.map(async (dish) => ({
      ...dish,
      ...tagsOf(dish.id),
      choices: await choicesOf(dish),
    }))
  ),
});

export async function getMenu() {
  const [categories, tagsOf] = await Promise.all([getCategories(), readTags()]);
  return Promise.all(categories.map((one) => detailed(one, tagsOf)));
}

/** One category of the menu, without reading the choices of the others. */
export async function getCategory(slug: string) {
  const category = (await getCategories()).find((entry) => entry.slug === slug);
  return category && detailed(category, await readTags());
}

/** The categories that hold a dish, in the order the restaurant gave them in Rechop. */
export async function getCategories(): Promise<MenuCategory<ListedDish>[]> {
  const [categories, products] = await Promise.all([
    everyPage((page) =>
      read("categories", rechop.categories.list({ ...page, locale: LOCALE }))
    ),
    allProducts(),
  ]);
  const menu = categories.map(({ id, name }) => ({
    dishes: products.filter(({ categoryId }) => categoryId === id).map(dishOf),
    id,
    name: displayName(name),
    slug: slugOf(name),
  }));
  const setMenus = products
    .filter(({ categoryId }) => categoryId === null)
    .map(dishOf);
  const named = menu.find(({ slug }) => slug === SET_MENUS.slug);
  if (named) {
    named.dishes.push(...setMenus);
  } else {
    menu.push({ ...SET_MENUS, dishes: setMenus });
  }
  return menu.filter(({ dishes }) => dishes.length > 0);
}

export async function getSignatures(): Promise<ListedDish[]> {
  const chosen = await read(
    "products",
    rechop.products.list({ collection: SIGNATURES, locale: LOCALE, take: 3 })
  );
  if (chosen.length > 0) {
    return chosen.map(dishOf);
  }
  const products = await allProducts();
  return site.signatures.flatMap((wanted) =>
    products.filter(({ slug }) => slug === wanted).map(dishOf)
  );
}

/** The photos of the restaurant, in the order it gave them in Rechop. */
export async function getGallery(): Promise<GalleryPhoto[]> {
  const photos = await read("gallery", rechop.gallery({ locale: LOCALE }));
  return photos.map(({ caption, id, urlLarge, urlMedium }) => ({
    alt: caption ?? "",
    id,
    large: urlLarge,
    medium: urlMedium,
  }));
}

export const getPlaces = () => read("locations", rechop.locations());

/** The restaurant: the first location of the store that publishes its hours. */
export async function getPlace(): Promise<Place | null> {
  const [place] = await getPlaces();
  return place ?? null;
}

export type Legal = Data<"legal">;

/** The legal notice, the terms of sale and the privacy policy of the merchant. */
export const getLegal = () => read("legal", rechop.legal({ locale: LOCALE }));

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  timeZone: "Europe/Paris",
});

/** A legal text ready for a page: its date is said, since a page is sent as JSON. */
export const legalTextOf = (
  text: Legal["terms"]
): { date: string; id: string; text: string; version: number } | null =>
  text && {
    date: dateFormatter.format(text.createdAt),
    id: text.id,
    text: text.text,
    version: text.version,
  };

export const getSeller = async (): Promise<Seller | null> =>
  (await getLegal()).seller;

export type Profile = Data<"profile">;

export const getProfile = () => read("profile", rechop.store());

/** What the browser needs to reach the store. None of it is a secret. */
export interface ShopAddress {
  apiUrl: string;
  storeId: string;
}

export const shopAddress: ShopAddress = {
  apiUrl: env.RECHOP_API_URL,
  storeId: env.RECHOP_STORE_ID,
};

/** Where and under which terms a customer orders. */
export interface Ordering {
  place: Pick<Place, "address" | "id" | "name"> & {
    instructions: string | null;
    readyMinutes: number;
  };
  termsId: string;
}

/**
 * Null until Rechop takes orders for this store: a location that hands them
 * over, and terms of sale. Every button that orders shows from then on.
 */
export function orderingOf(places: Place[], { terms }: Legal): Ordering | null {
  const place = places.find((candidate) => candidate.pickup !== null);
  if (!(place?.pickup && terms)) {
    return null;
  }
  const { address, id, name, pickup } = place;
  return { place: { address, id, name, ...pickup }, termsId: terms.id };
}
