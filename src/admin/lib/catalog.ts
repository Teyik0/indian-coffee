import "@teyik0/furin/server-only";
import type { Body, Data, Problem, RechopAdmin } from "@rechop/sdk/admin";
import { messageOf } from "@rechop/sdk/admin";
import { env } from "../../lib/env";
import { choiceLabel, displayName } from "../../lib/format";
import { isTag } from "../../lib/tags";
import { slotsOf, slotWrites } from "./composition";
import type {
  Choice,
  DishRow,
  DishSheet,
  Gallery,
  Office,
  Refusal,
  Status,
} from "./model";
import type { DishChanges, NewDish, NewMenu } from "./schemas";
import { storedName } from "./text";

const LOCALE = "fr";
const PAGE_SIZE = 100;
const storeId = env.RECHOP_STORE_ID;

export type Result<Value> =
  | { data: Value; error: null }
  | { data: null; error: Problem };
type Product = Data<"product">;
type CategoryPage = Data<"category">;

/** Every sentence Rechop gives: a refused change may have several reasons. */
export function refusalOf(error: Problem): Refusal {
  // One refusal of the contract has `code: string`, so its code cannot narrow it.
  const details = "details" in error ? error.details : null;
  let reasons: { code?: string; detail?: string }[] = [error];
  if (details && "problems" in details) {
    reasons = details.problems;
  } else if (details && "subErrors" in details) {
    reasons = details.subErrors;
  }
  return {
    code: error.code,
    // Rechop says « coffret » for what this restaurant calls « menu ».
    messages: [
      ...new Set(
        reasons.map((one) =>
          messageOf(one, LOCALE).replaceAll("coffret", "menu")
        )
      ),
    ],
  };
}

async function everyPage<Item>(
  page: (query: { skip: number; take: number }) => Promise<Result<Item[]>>,
  before: Item[] = []
): Promise<Result<Item[]>> {
  const { data, error } = await page({ skip: before.length, take: PAGE_SIZE });
  if (error) {
    return { data: null, error };
  }
  const items = [...before, ...data];
  return data.length < PAGE_SIZE
    ? { data: items, error: null }
    : everyPage(page, items);
}

const rowOf = (product: Data<"products">[number]): DishRow => ({
  categoryId: product.categoryId,
  choices: product.variantCount,
  id: product.id,
  isMenu: product.kind === "BUNDLE",
  name: displayName(product.name),
  photo: product.imgMedium,
  priceMax: product.priceMax,
  priceMin: product.priceMin,
  status: product.status,
  version: product.version,
});

type Menu = Pick<Office, "categories" | "dishes" | "tags">;

/** Every dish, drafts included, in the order of the site. */
async function readMenu(rechop: RechopAdmin): Promise<Result<Menu>> {
  const [categories, products, collections] = await Promise.all([
    everyPage((page) => rechop.categories.list({ ...page, locale: LOCALE })),
    everyPage((page) =>
      rechop.products.list({
        ...page,
        locale: LOCALE,
        sortBy: "createdAt",
        sortDir: "asc",
        storeId,
      })
    ),
    rechop.collections.list(),
  ]);
  if (categories.error) {
    return categories;
  }
  if (products.error) {
    return products;
  }
  if (collections.error) {
    return collections;
  }
  return {
    data: {
      categories: categories.data.map(({ id, name }) => ({
        id,
        name: displayName(name),
      })),
      dishes: products.data.map(rowOf),
      tags: Object.fromEntries(
        collections.data
          .filter(({ handle }) => isTag(handle))
          .map(({ handle, id }) => [handle, id])
      ),
    },
    error: null,
  };
}

const usedAttributes = (product: Extract<Product, { kind: "SINGLE" }>) => {
  const used = new Set(
    product.variants.flatMap(({ attributeValues }) =>
      attributeValues.map(({ attributeId }) => attributeId)
    )
  );
  return product.category.attributes.filter(({ id }) => used.has(id));
};

function choicesOf(product: Product): Choice[] {
  if (product.kind === "BUNDLE") {
    return product.variants.map(({ id, names, prices, slots }) => ({
      id,
      label: displayName(names.fr ?? ""),
      price: prices[storeId] ?? null,
      slots: slotsOf(slots),
    }));
  }
  return product.variants.map(({ attributeValues, id, prices }) => ({
    id,
    label: choiceLabel(attributeValues.map(({ value }) => value.fr ?? "")),
    price: prices[storeId] ?? null,
    slots: [],
  }));
}

const namesOf = (attributes: { name: { fr?: string } }[]) =>
  attributes.flatMap(({ name }) => (name.fr ? [displayName(name.fr)] : []));

const sheetOf = (product: Product): DishSheet => ({
  attributes: product.kind === "SINGLE" ? namesOf(usedAttributes(product)) : [],
  choices: choicesOf(product),
  collectionIds: product.collectionIds,
  description: product.translations.fr?.description ?? "",
  id: product.id,
  isMenu: product.kind === "BUNDLE",
  knownAttributes:
    product.kind === "SINGLE" ? namesOf(product.category.attributes) : [],
  name: displayName(product.translations.fr?.name ?? ""),
  photo:
    product.images.toSorted((a, b) => a.position - b.position)[0]?.urlMedium ??
    null,
  status: product.status,
  version: product.version,
});

const sheet = (answer: Result<Product>): Result<DishSheet> =>
  answer.error ? answer : { data: sheetOf(answer.data), error: null };

export const readDish = async (rechop: RechopAdmin, id: string) =>
  sheet(await rechop.products.get(id, { locale: LOCALE }));

export const changeStatus = async (
  rechop: RechopAdmin,
  id: string,
  { status, version }: { status: Status; version: number }
) => sheet(await rechop.products.update(id, version, { status }));

/** Added as a draft: nothing shows on the site before the member says so. */
const asDraft = (
  { description, name }: Pick<NewDish, "description" | "name">,
  photo: File | undefined
) =>
  ({
    ...(photo && { images: [{ file: photo, position: 0 }] }),
    // A prepared dish cannot be sent back: the terms of sale rely on it.
    perishable: true,
    status: "DRAFT",
    translations: [
      {
        description: description.trim(),
        locale: LOCALE,
        name: storedName(name),
      },
    ],
  }) satisfies Partial<Body<"productCreate">>;

export const addMenu = async (
  rechop: RechopAdmin,
  { amount, slots, ...texts }: NewMenu,
  photo: File | undefined
) =>
  sheet(
    await rechop.products.create({
      ...asDraft(texts, photo),
      kind: "BUNDLE",
      // Each dish keeps its own VAT rate: 20 % on the whole menu otherwise.
      taxRate: null,
      variants: [
        {
          names: [{ locale: LOCALE, name: storedName(texts.name) }],
          prices: [{ amount, storeId }],
          slots: slotWrites(slots),
        },
      ],
    })
  );

export const addDish = async (
  rechop: RechopAdmin,
  { amount, categoryId, ...texts }: NewDish,
  photo: File | undefined
) =>
  sheet(
    await rechop.products.create({
      ...asDraft(texts, photo),
      categoryId,
      variants: [
        { attributeValueIds: [], prices: [{ amount, storeId }], stock: null },
      ],
    })
  );

const inFrench = (name: string) => ({
  translations: [{ locale: LOCALE, name } as const],
});

const attributeNamed = (category: CategoryPage, name: string) =>
  category.attributes.find((attribute) => attribute.name.fr === name);

const valueNamed = (category: CategoryPage, attribute: string, value: string) =>
  attributeNamed(category, attribute)?.values.find(
    (known) => known.value.fr === value
  );

/** What the category lacks to name these choices. Null when it lacks nothing. */
function missingFrom(
  category: CategoryPage,
  attributes: string[],
  combinations: string[][]
): Body<"categoryUpdate"> | null {
  const create: NonNullable<
    NonNullable<Body<"categoryUpdate">["attributes"]>["create"]
  > = [];
  const values: NonNullable<
    NonNullable<Body<"categoryUpdate">["values"]>["create"]
  > = [];
  for (const [index, name] of attributes.entries()) {
    const wanted = [
      ...new Set(
        combinations.flatMap((combination) => combination[index] ?? [])
      ),
    ].filter((value) => !valueNamed(category, name, value));
    const attribute = attributeNamed(category, name);
    if (attribute) {
      values.push(
        ...wanted.map((value) => ({
          attributeId: attribute.id,
          ...inFrench(value),
        }))
      );
    } else {
      create.push({ ...inFrench(name), values: wanted.map(inFrench) });
    }
  }
  return create.length > 0 || values.length > 0
    ? {
        ...(create.length > 0 && { attributes: { create } }),
        ...(values.length > 0 && { values: { create: values } }),
      }
    : null;
}

/** The category once it holds every value these choices need. */
async function withValues(
  rechop: RechopAdmin,
  categoryId: string,
  attributes: string[],
  combinations: string[][]
): Promise<Result<CategoryPage>> {
  const answer = await rechop.categories.get(categoryId);
  if (answer.error) {
    return answer;
  }
  const missing = missingFrom(answer.data, attributes, combinations);
  return missing
    ? rechop.categories.update(categoryId, answer.data.version, missing)
    : answer;
}

type VariantEdits = NonNullable<Body<"productUpdate">["variants"]>;
type VariantEdit = NonNullable<VariantEdits["update"]>[number];

/** Creates the choices, and names the one that had no name until now. */
async function addedVariants(
  rechop: RechopAdmin,
  product: Product,
  added: NonNullable<DishChanges["added"]>
): Promise<Result<Pick<VariantEdits, "create" | "update">>> {
  if (product.kind === "BUNDLE") {
    return { data: {}, error: null };
  }
  const attributes = added.attributes.map(storedName);
  const current = added.current?.map(storedName);
  const choices = added.choices.map(({ amount, values }) => ({
    amount,
    values: values.map(storedName),
  }));
  const category = await withValues(rechop, product.category.id, attributes, [
    ...choices.map(({ values }) => values),
    ...(current ? [current] : []),
  ]);
  if (category.error) {
    return category;
  }
  const idsOf = (values: string[]) =>
    attributes.flatMap(
      (name, index) =>
        valueNamed(category.data, name, values[index] ?? "")?.id ?? []
    );
  const [only] = product.variants;
  return {
    data: {
      create: choices.map(({ amount, values }) => ({
        attributeValueIds: idsOf(values),
        prices: [{ amount, storeId }],
        stock: null,
      })),
      ...(current &&
        only && {
          update: [{ attributeValueIds: idsOf(current), id: only.id }],
        }),
    },
    error: null,
  };
}

function priceEdits(
  product: Product,
  prices: DishChanges["prices"] = []
): VariantEdit[] {
  const priced = new Set(
    product.variants
      .filter((variant) => storeId in variant.prices)
      .map(({ id }) => id)
  );
  return prices.map(({ amount, id }) => ({
    id,
    prices: { [priced.has(id) ? "update" : "create"]: [{ amount, storeId }] },
  }));
}

/** The content of a set menu, and its only version, which bears its name. */
function menuEdits(
  product: Product,
  { composed = [], name }: DishChanges
): VariantEdit[] {
  if (product.kind !== "BUNDLE") {
    return [];
  }
  const [only, ...others] = product.variants;
  const sameName =
    others.length === 0 && only?.names.fr === product.translations.fr?.name;
  return [
    ...composed.map(({ id, slots }) => ({
      id,
      slots: slotWrites(
        slots,
        product.variants.find((variant) => variant.id === id)?.slots
      ),
    })),
    ...(name !== undefined && only?.names.fr && sameName
      ? [
          {
            id: only.id,
            names: {
              update: [{ locale: LOCALE, name: storedName(name) } as const],
            },
          },
        ]
      : []),
  ];
}

/** One edit for each variant, whatever changed on it. */
function merged(edits: VariantEdit[]): VariantEdit[] {
  const byId = new Map<string, VariantEdit>();
  for (const edit of edits) {
    byId.set(edit.id, { ...byId.get(edit.id), ...edit });
  }
  return [...byId.values()];
}

function photoEdits(product: Product, photo: File) {
  const cover = product.images.find(({ position }) => position === 0);
  return cover
    ? { update: [{ file: photo, id: cover.id }] }
    : { create: [{ file: photo, position: 0 }] };
}

function textEdits(product: Product, { description, name }: DishChanges) {
  const text = {
    ...(description !== undefined && { description: description.trim() }),
    ...(name !== undefined && { name: storedName(name) }),
  };
  if (Object.keys(text).length === 0) {
    return null;
  }
  return product.translations.fr
    ? { update: [{ ...text, locale: LOCALE } as const] }
    : {
        create: [
          { description: "", name: "", ...text, locale: LOCALE } as const,
        ],
      };
}

/** Saves everything the member changed on a dish, in one version. */
export async function changeDish(
  rechop: RechopAdmin,
  id: string,
  changes: DishChanges,
  photo: File | undefined
): Promise<Result<DishSheet>> {
  const read = await rechop.products.get(id, { locale: LOCALE });
  if (read.error) {
    return read;
  }
  const product = read.data;
  // A stale form changes nothing: least of all the values of its category.
  const named =
    changes.added && product.version === changes.version
      ? await addedVariants(rechop, product, changes.added)
      : null;
  if (named?.error) {
    return named;
  }
  const update = merged([
    ...(named?.data?.update ?? []),
    ...priceEdits(product, changes.prices),
    ...menuEdits(product, changes),
  ]);
  const create = named?.data?.create ?? [];
  const removed = changes.removed ?? [];
  const translations = textEdits(product, changes);
  const body: Body<"productUpdate"> = {
    ...(changes.collections && { collections: changes.collections }),
    ...(changes.status && { status: changes.status }),
    ...(photo && { images: photoEdits(product, photo) }),
    ...(translations && { translations }),
    ...((create.length > 0 || update.length > 0 || removed.length > 0) && {
      variants: {
        ...(create.length > 0 && { create }),
        ...(update.length > 0 && { update }),
        ...(removed.length > 0 && { delete: removed }),
      },
    }),
  };
  return sheet(await rechop.products.update(id, changes.version, body));
}

const galleryOf = ({ gallery, version }: Data<"store">): Gallery => ({
  photos: gallery
    .toSorted((a, b) => a.position - b.position)
    .map(({ caption, id, url }) => ({ caption: caption.fr ?? "", id, url })),
  version,
});

const galleryAnswer = (answer: Result<Data<"store">>): Result<Gallery> =>
  answer.error ? answer : { data: galleryOf(answer.data), error: null };

export const readGallery = async (rechop: RechopAdmin) =>
  galleryAnswer(await rechop.stores.get(storeId));

/** Everything the back-office shows. */
export async function readOffice(rechop: RechopAdmin): Promise<Result<Office>> {
  const [menu, gallery] = await Promise.all([
    readMenu(rechop),
    readGallery(rechop),
  ]);
  if (menu.error) {
    return menu;
  }
  return gallery.error
    ? gallery
    : { data: { ...menu.data, gallery: gallery.data }, error: null };
}

type GalleryEdits = Body<"storeUpdate">["gallery"];

/** Positions go from 0 to the last without a gap: Rechop refuses the rest. */
const inOrder = (ids: string[]) =>
  ids.map((id, position) => ({ id, position }));

async function changeGallery(
  rechop: RechopAdmin,
  version: number,
  editsOf: (gallery: Gallery) => GalleryEdits
): Promise<Result<Gallery>> {
  const current = await readGallery(rechop);
  return current.error
    ? current
    : galleryAnswer(
        await rechop.stores.update(storeId, version, {
          gallery: editsOf(current.data),
        })
      );
}

export const addPhoto = (rechop: RechopAdmin, version: number, file: File) =>
  changeGallery(rechop, version, ({ photos }) => ({
    create: [{ file, position: photos.length }],
  }));

export const orderPhotos = (
  rechop: RechopAdmin,
  version: number,
  order: string[]
) => changeGallery(rechop, version, () => ({ update: inOrder(order) }));

export const removePhoto = (rechop: RechopAdmin, version: number, id: string) =>
  changeGallery(rechop, version, ({ photos }) => {
    const kept = photos.filter((photo) => photo.id !== id);
    const update = inOrder(kept.map((photo) => photo.id));
    return { delete: [id], ...(update.length > 0 && { update }) };
  });

export const captionPhoto = (
  rechop: RechopAdmin,
  version: number,
  id: string,
  typed: string
) =>
  changeGallery(rechop, version, ({ photos }) => {
    const caption = typed.trim();
    const had = photos.find((photo) => photo.id === id)?.caption;
    const text = [{ caption, locale: LOCALE } as const];
    if (!caption) {
      return { update: [{ id, translations: { delete: [LOCALE] } }] };
    }
    return {
      update: [{ id, translations: had ? { update: text } : { create: text } }],
    };
  });
