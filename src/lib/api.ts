import "@teyik0/furin/server-only";
import createClient from "openapi-fetch";
import { env } from "./env";
import type { paths } from "./rechop-openapi";

type Answer<Path extends keyof paths> = paths[Path] extends {
  get: {
    responses: { 200: { content: { "application/json": infer Body } } };
  };
}
  ? Body
  : never;

type Product = Answer<"/stores/{storeId}/products">[number];
export type Place = Answer<"/stores/{storeId}/locations">[number];
export type Seller = NonNullable<Answer<"/stores/{storeId}/legal">["seller"]>;

/** A dish as the list gives it: how many variants it has, but not which ones. */
type ListedDish = Pick<
  Product,
  "description" | "id" | "imgMedium" | "name" | "priceMin" | "variantCount"
> & { soldOut: boolean };

/** `choices` is empty for a dish with a single price, which is `priceMin`. */
export type Dish = ListedDish & {
  choices: { id: string; label: string; price: number; soldOut: boolean }[];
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

const TIMEOUT_MS = 8000;
const PAGE_SIZE = 100;
const LOCALE = "fr";
/** The handle of the Rechop collection shown on the home page. */
const SIGNATURES = "signatures";
/** Packs have no category in Rechop: they are the set menus of the restaurant. */
const SET_MENUS = { id: "menus", name: "Menus", slug: "menus" };

const store = { storeId: env.RECHOP_STORE_ID };

const client = createClient<paths>({
  baseUrl: env.RECHOP_API_URL,
  fetch: (request) =>
    fetch(request, { signal: AbortSignal.timeout(TIMEOUT_MS) }),
});

async function read<Data>(
  call: Promise<{
    data?: Data;
    error?: { code?: string; title: string };
    response: Response;
  }>
) {
  const { data, error, response } = await call;
  if (data === undefined) {
    throw new Error(
      `Rechop answered ${response.status} ${error?.code ?? error?.title ?? ""} to ${response.url}`
    );
  }
  return data;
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

/** Rechop stores names in lowercase, with straight apostrophes. */
const displayName = (name: string) =>
  (name.charAt(0).toLocaleUpperCase(LOCALE) + name.slice(1)).replaceAll(
    "'",
    "’"
  );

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

const MEASURE = /^\d/u;

/** Says « Rouge 25 cl » whatever the order of the attributes, and « 62,5 cl ». */
const choiceLabel = (values: string[]) =>
  displayName(
    values
      .toSorted((a, b) => Number(MEASURE.test(a)) - Number(MEASURE.test(b)))
      .join(" ")
  ).replaceAll(/(?<=\d)\.(?=\d)/gu, ",");

/** Only the page of a product names its variants: read it when there are some. */
async function withChoices(dish: ListedDish): Promise<Dish> {
  if (dish.variantCount < 2) {
    return { ...dish, choices: [] };
  }
  const product = await read(
    client.GET("/stores/{storeId}/products/{id}", {
      params: { path: { ...store, id: dish.id }, query: { locale: LOCALE } },
    })
  );
  const choices =
    product.kind === "BUNDLE"
      ? product.variants.map(({ fromPrice, id, name, stockState }) => ({
          id,
          label: displayName(name),
          price: fromPrice,
          soldOut: stockState === "out",
        }))
      : product.variants.map(({ attributeValues, id, price, stockState }) => ({
          id,
          label: choiceLabel(attributeValues.map(({ value }) => value)),
          price,
          soldOut: stockState === "out",
        }));
  return { ...dish, choices };
}

const detailed = async (
  category: MenuCategory<ListedDish>
): Promise<MenuCategory> => ({
  ...category,
  dishes: await Promise.all(category.dishes.map(withChoices)),
});

export const getMenu = async () =>
  Promise.all((await getCategories()).map(detailed));

/** One category of the menu, without reading the choices of the others. */
export async function getCategory(slug: string) {
  const category = (await getCategories()).find((entry) => entry.slug === slug);
  return category && detailed(category);
}

/** The categories that hold a dish, in the order the restaurant gave them in Rechop. */
export async function getCategories(): Promise<MenuCategory<ListedDish>[]> {
  const [categories, products] = await Promise.all([
    everyPage((page) =>
      read(
        client.GET("/stores/{storeId}/categories", {
          params: { path: store, query: { ...page, locale: LOCALE } },
        })
      )
    ),
    everyPage((page) =>
      read(
        client.GET("/stores/{storeId}/products", {
          params: {
            path: store,
            query: {
              ...page,
              locale: LOCALE,
              sortBy: "createdAt",
              sortDir: "asc",
            },
          },
        })
      )
    ),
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

export async function getSignatures() {
  const products = await read(
    client.GET("/stores/{storeId}/products", {
      params: {
        path: store,
        query: { collection: SIGNATURES, locale: LOCALE, take: 3 },
      },
    })
  );
  return Promise.all(products.map(dishOf).map(withChoices));
}

/** The photos of the restaurant, in the order it gave them in Rechop. */
export async function getGallery(): Promise<GalleryPhoto[]> {
  const photos = await read(
    client.GET("/stores/{storeId}/gallery", {
      params: { path: store, query: { locale: LOCALE } },
    })
  );
  return photos.map(({ caption, id, urlLarge, urlMedium }) => ({
    alt: caption ?? "",
    id,
    large: urlLarge,
    medium: urlMedium,
  }));
}

/** The restaurant: the first location of the store that publishes its hours. */
export async function getPlace(): Promise<Place | null> {
  const [place] = await read(
    client.GET("/stores/{storeId}/locations", { params: { path: store } })
  );
  return place ?? null;
}

export async function getSeller(): Promise<Seller | null> {
  const { seller } = await read(
    client.GET("/stores/{storeId}/legal", {
      params: { path: store, query: { locale: LOCALE } },
    })
  );
  return seller;
}
