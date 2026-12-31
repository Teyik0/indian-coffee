import type { Body, Data } from "@rechop/sdk/admin";
import { localNow, rangesOn } from "../src/lib/opening-hours";
import type { Shelf, ShelfDish } from "./stub-shelf";
import { TIMES } from "./stub-shelf";

/**
 * A stand-in for the API a connected site changes Rechop through: the sign-in,
 * the dishes, the attributes of a category, the gallery and the opening hours.
 * It refuses what Rechop refuses: a stale version, a wrong token, photos out of
 * sequence, two choices with the same values, two closures on the same day.
 */

/** 10 %, in hundredths of a percent. */
const TAX_RATE = 1000 as const;
const IMAGE = "https://example.com/category.webp";
const INDEXES = /\[(?<index>\d+)\]/gu;
const ACCESS = "stub-access-";
const REFRESH = "stub-refresh-";

const refused = (status: number, code: string, more: object = {}) =>
  Response.json(
    { code, detail: code, status, title: code, type: code, ...more },
    { headers: { "content-type": "application/problem+json" }, status }
  );

/** Puts a file sent as `images[0].file` where the body misses it. */
function place(body: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.replaceAll(INDEXES, ".$<index>").split(".");
  const last = keys.pop() ?? "";
  const holder = keys.reduce<Record<string, unknown>>((inner, name) => {
    inner[name] ??= {};
    return inner[name] as Record<string, unknown>;
  }, body);
  holder[last] = value;
}

/** Reads a body as the SDK sends it: JSON, or a form once it holds a file. */
async function bodyOf<Sent>(request: Request): Promise<Sent> {
  if (request.headers.get("content-type")?.startsWith("application/json")) {
    return (await request.json()) as Sent;
  }
  const body: Record<string, unknown> = {};
  const fields = [...(await request.formData())];
  for (const [name, value] of fields) {
    if (typeof value === "string") {
      try {
        body[name] = JSON.parse(value);
      } catch {
        body[name] = value;
      }
    }
  }
  for (const [name, value] of fields) {
    if (typeof value !== "string") {
      place(body, name, value);
    }
  }
  return body as Sent;
}

export function createAdminStub(shelf: Shelf, storeId: string) {
  /** What a test changes to see a member leave, or a token end. */
  const state: { lifetime: number; signedOut: boolean } = {
    lifetime: 3600,
    signedOut: false,
  };
  let issued = 0;

  const newId = () => crypto.randomUUID();

  const upload = (file: File) => {
    const name = `upload/${newId()}`;
    shelf.uploads.set(name, file);
    return name;
  };

  const categoryPage = (
    category: Shelf["categories"][number]
  ): Data<"category"> => ({
    ...TIMES,
    attributes: category.attributes.map(({ id, name, values }) => ({
      ...TIMES,
      id,
      name: { fr: name },
      values: values.map(({ id: valueId, value }) => ({
        ...TIMES,
        id: valueId,
        value: { fr: value },
      })),
    })),
    defaultTaxRate: TAX_RATE,
    id: category.id,
    image: {
      ...TIMES,
      id: category.id,
      keyLarge: "",
      keyMedium: "",
      keyThumb: "",
      position: 0,
      urlLarge: IMAGE,
      urlMedium: IMAGE,
      urlThumb: IMAGE,
    },
    name: { fr: category.name },
    version: category.version,
  });

  const row = (dish: ShelfDish, origin: string): Data<"products">[number] => {
    const img = dish.photo && `${origin}/photos/${dish.photo}`;
    const prices = dish.choices.map(({ price }) => price);
    return {
      ...TIMES,
      carried: true,
      categoryId: dish.categoryId,
      description: dish.description,
      id: dish.id,
      img,
      imgMedium: img,
      kind: dish.kind,
      lowestStock: null,
      name: dish.name,
      perishable: true,
      pieces: null,
      priceMax: Math.max(...prices),
      priceMin: Math.min(...prices),
      slug: dish.name,
      status: dish.status,
      stockCount: 0,
      stockDimension: null,
      stockState: dish.stockState,
      taxRate: TAX_RATE,
      totalStock: null,
      variantCount: dish.choices.length,
      version: dish.version,
    };
  };

  const page = (dish: ShelfDish, origin: string): Data<"product"> => {
    const url = `${origin}/photos/${dish.photo}`;
    const common = {
      ...TIMES,
      collectionIds: [],
      id: dish.id,
      images: dish.photo
        ? [
            {
              ...TIMES,
              id: dish.id,
              keyLarge: "",
              keyMedium: "",
              keyThumb: "",
              position: 0,
              urlLarge: url,
              urlMedium: url,
              urlThumb: url,
            },
          ]
        : [],
      perishable: true,
      status: dish.status,
      stockCount: 0,
      stockDimension: null,
      stockState: dish.stockState,
      taxRate: TAX_RATE,
      totalStock: null,
      translations: {
        fr: {
          description: dish.description,
          name: dish.name,
          slug: dish.name,
        },
      },
      variantCount: dish.choices.length,
      version: dish.version,
    };
    const category = shelf.categories.find(({ id }) => id === dish.categoryId);
    if (!category) {
      return {
        ...common,
        category: null,
        categoryId: null,
        kind: "BUNDLE",
        variants: dish.choices.map(({ id, price, stockState }) => ({
          available: null,
          choice: true,
          fromPrice: { [storeId]: price },
          id,
          images: [],
          names: { fr: dish.name },
          prices: { [storeId]: price },
          ready: null,
          sku: null,
          slots: [],
          stockState,
          value: {},
        })),
      };
    }
    return {
      ...common,
      category: categoryPage(category),
      categoryId: category.id,
      inventories: [],
      kind: "SINGLE",
      variants: dish.choices.map(({ id, price, stockState, values }) => ({
        attributeValues: category.attributes.flatMap((attribute) =>
          attribute.values
            .filter(({ value }) => values.includes(value))
            .map((value) => ({
              attributeId: attribute.id,
              id: value.id,
              value: { fr: value.value },
            }))
        ),
        available: null,
        bundles: [],
        id,
        images: [],
        prices: { [storeId]: price },
        sku: null,
        stock: null,
        stockState,
      })),
    };
  };

  const valuesOf = (ids: string[]) =>
    shelf.categories.flatMap(({ attributes }) =>
      attributes.flatMap(({ values }) =>
        values.filter(({ id }) => ids.includes(id)).map(({ value }) => value)
      )
    );

  function createDish(body: Body<"productCreate">): ShelfDish | null {
    const [text] = body.translations;
    if (body.kind === "BUNDLE" || !text) {
      return null;
    }
    const [image] = body.images ?? [];
    return {
      categoryId: body.categoryId,
      choices: body.variants.map(({ attributeValueIds, prices }) => ({
        id: newId(),
        price: prices[0]?.amount ?? 0,
        stockState: "in",
        values: valuesOf(attributeValueIds),
      })),
      description: text.description,
      id: newId(),
      kind: "SINGLE",
      name: text.name,
      photo: image && "file" in image ? upload(image.file) : null,
      status: body.status,
      stockState: "in",
      version: 1,
    };
  }

  function changedChoices(
    dish: ShelfDish,
    {
      create = [],
      delete: removed = [],
      update = [],
    }: NonNullable<Body<"productUpdate">["variants"]> = {}
  ): ShelfDish["choices"] {
    const kept = dish.choices
      .filter(({ id }) => !removed.includes(id))
      .map((choice) => {
        const edit = update.find(({ id }) => id === choice.id);
        const [price] = [
          ...(edit?.prices?.update ?? []),
          ...(edit?.prices?.create ?? []),
        ];
        return {
          ...choice,
          price: price?.amount ?? choice.price,
          values:
            edit && "attributeValueIds" in edit && edit.attributeValueIds
              ? valuesOf(edit.attributeValueIds)
              : choice.values,
        };
      });
    return [
      ...kept,
      ...create.map((choice) => ({
        id: newId(),
        price: choice.prices[0]?.amount ?? 0,
        stockState: "in" as const,
        values:
          "attributeValueIds" in choice
            ? valuesOf(choice.attributeValueIds)
            : [],
      })),
    ];
  }

  function changeDish(
    dish: ShelfDish,
    body: Body<"productUpdate">,
    origin: string
  ): Response {
    const choices = changedChoices(dish, body.variants);
    const combinations = new Set(choices.map(({ values }) => values.join("|")));
    if (choices.length === 0 || combinations.size < choices.length) {
      return refused(422, "VARIANTS_VALIDATION_FAILED", {
        details: {
          subErrors: [
            {
              code:
                choices.length === 0
                  ? "VARIANT_COUNT_OUT_OF_RANGE"
                  : "DUPLICATE_VARIANT_COMBINATION",
              field: "variants",
              message: "",
            },
          ],
        },
      });
    }
    const [text] = body.translations?.update ?? [];
    const [image] = [
      ...(body.images?.update ?? []),
      ...(body.images?.create ?? []),
    ];
    Object.assign(dish, {
      choices,
      description: text?.description ?? dish.description,
      name: text?.name ?? dish.name,
      photo:
        image && "file" in image && image.file
          ? upload(image.file)
          : dish.photo,
      status: body.status ?? dish.status,
      version: dish.version + 1,
    });
    return Response.json(page(dish, origin));
  }

  function changeCategory(
    category: Shelf["categories"][number],
    { attributes, values }: Body<"categoryUpdate">
  ): Response {
    const nameOf = (translations: { name: string }[]) =>
      translations[0]?.name ?? "";
    for (const { attributeId, translations } of values?.create ?? []) {
      category.attributes
        .find(({ id }) => id === attributeId)
        ?.values.push({ id: newId(), value: nameOf(translations) });
    }
    category.attributes.push(
      ...(attributes?.create ?? []).map((attribute) => ({
        id: newId(),
        name: nameOf(attribute.translations),
        values: attribute.values.map(({ translations }) => ({
          id: newId(),
          value: nameOf(translations),
        })),
      }))
    );
    category.version += 1;
    return Response.json(categoryPage(category));
  }

  const store = (origin: string): Data<"store"> => ({
    ...TIMES,
    assortment: "ALL",
    contactEmail: null,
    currency: "EUR",
    domains: [],
    exceptions: 0,
    gallery: shelf.gallery.map(({ caption, id, photo }, position) => ({
      caption: caption ? { fr: caption } : {},
      id,
      position,
      url: `${origin}/photos/${photo}`,
    })),
    handle: "indian-coffee",
    id: storeId,
    locales: [{ code: "fr", isDefault: true }],
    locations: [],
    name: "Indian Coffee",
    sharesPricesWith: [],
    shipping: [],
    sites: [],
    version: shelf.storeVersion,
  });

  function changeGallery(
    { gallery }: Body<"storeUpdate">,
    origin: string
  ): Response {
    const positioned = [
      ...shelf.gallery
        .map((photo, position) => ({ ...photo, position }))
        .filter(({ id }) => !gallery.delete?.includes(id))
        .map((photo) => {
          const edit = gallery.update?.find(({ id }) => id === photo.id);
          const { create, delete: removed, update } = edit?.translations ?? {};
          return {
            ...photo,
            caption: removed
              ? null
              : ((update ?? create)?.[0]?.caption ?? photo.caption),
            position: edit?.position ?? photo.position,
          };
        }),
      ...(gallery.create ?? []).map((photo) => ({
        caption: photo.translations?.[0]?.caption ?? null,
        id: newId(),
        photo: "file" in photo ? upload(photo.file) : "",
        position: photo.position,
      })),
    ].toSorted((a, b) => a.position - b.position);
    if (positioned.some(({ position }, index) => position !== index)) {
      return refused(422, "PATCH_REJECTED", {
        details: {
          problems: [{ code: "INVALID_PHOTO_POSITIONS", detail: "" }],
        },
      });
    }
    shelf.gallery = positioned.map(({ caption, id, photo }) => ({
      caption,
      id,
      photo,
    }));
    shelf.storeVersion += 1;
    return Response.json(store(origin));
  }

  function location(): Data<"location"> {
    const { address, exceptions, hours, id, name, pickup } = shelf.place;
    return {
      ...TIMES,
      address: address && { ...address, country: "FR" },
      exceptions,
      holdsStock: false,
      hours,
      id,
      missedPickups: shelf.pickups
        .filter(({ pickupAt }) => {
          const { date, time } = localNow(hours.timeZone, pickupAt);
          return !rangesOn(shelf.place, date).some(
            ({ closes, opens }) => opens <= time && time < closes
          );
        })
        .map((order) => ({ ...order, timeZone: hours.timeZone })),
      name,
      pickup,
      stores: [storeId],
      version: shelf.placeVersion,
    };
  }

  function changePlace({
    exceptions: { create = [], delete: removed = [], update = [] } = {},
    hours,
    ...others
  }: Body<"locationUpdate">): Response {
    if (Object.keys(others).length > 0) {
      return refused(403, "INSUFFICIENT_SCOPE");
    }
    const { date: today } = localNow(shelf.place.hours.timeZone, new Date());
    const known = new Set(shelf.place.exceptions.map(({ id }) => id));
    const gone = [...removed, ...update.map(({ id }) => id)].some(
      (id) => !known.has(id)
    );
    const past = create.some(({ endsOn }) => endsOn < today);
    if (gone || past) {
      const code = gone ? "EXCEPTION_NOT_FOUND" : "EXCEPTION_PAST";
      return refused(422, "PATCH_REJECTED", {
        details: { problems: [{ code, detail: "" }] },
      });
    }
    const next = [
      ...shelf.place.exceptions
        .filter(({ id }) => !removed.includes(id))
        .map((entry) => ({
          ...entry,
          ...update.find(({ id }) => id === entry.id),
        })),
      ...create.map((entry) => ({ label: null, ...entry, id: newId() })),
    ].toSorted((a, b) => a.startsOn.localeCompare(b.startsOn));
    if (next.some(({ endsOn, startsOn }) => endsOn < startsOn)) {
      return refused(422, "EXCEPTION_DATES");
    }
    if (
      next.some(
        ({ startsOn }, index) =>
          index > 0 && startsOn <= (next[index - 1]?.endsOn ?? "")
      )
    ) {
      return refused(409, "EXCEPTIONS_OVERLAP");
    }
    shelf.place = {
      ...shelf.place,
      exceptions: next,
      hours: hours ?? shelf.place.hours,
    };
    shelf.placeVersion += 1;
    return Response.json(location());
  }

  function tokens() {
    issued += 1;
    return Response.json({
      access_token: `${ACCESS}${issued}`,
      expires_in: state.lifetime,
      refresh_token: `${REFRESH}${issued}`,
      scope: "openid offline_access catalog:write gallery:write hours:write",
      token_type: "Bearer",
    });
  }

  function signIn(request: Request, path: string): Response {
    const { searchParams } = new URL(request.url);
    if (path === "/auth/oauth2/authorize") {
      const back = new URL(searchParams.get("redirect_uri") ?? "");
      back.searchParams.set("code", "stub-code");
      back.searchParams.set("state", searchParams.get("state") ?? "");
      return Response.redirect(back.href, 302);
    }
    return state.signedOut
      ? Response.json({ error: "invalid_grant" }, { status: 400 })
      : tokens();
  }

  const stale = (request: Request, version: number) =>
    Number(request.headers.get("x-version")) === version
      ? null
      : refused(409, "VERSION_CONFLICT", { version });

  async function products(request: Request, id: string | undefined) {
    const { origin, searchParams } = new URL(request.url);
    if (request.method === "POST") {
      const dish = createDish(await bodyOf(request));
      if (!dish) {
        return refused(422, "validation");
      }
      shelf.dishes.push(dish);
      return Response.json(page(dish, origin));
    }
    if (!id) {
      const skip = Number(searchParams.get("skip") ?? 0);
      return Response.json(
        shelf.dishes
          .slice(skip, skip + Number(searchParams.get("take") ?? 25))
          .map((entry) => row(entry, origin))
      );
    }
    const dish = shelf.dishes.find((entry) => entry.id === id);
    if (!dish) {
      return refused(404, "PRODUCT_NOT_FOUND");
    }
    return request.method === "PATCH"
      ? (stale(request, dish.version) ??
          changeDish(dish, await bodyOf(request), origin))
      : Response.json(page(dish, origin));
  }

  async function categories(request: Request, id: string | undefined) {
    if (!id) {
      return Response.json(
        shelf.categories.map((entry) => {
          const { attributes, name, ...rest } = categoryPage(entry);
          return { ...rest, attributes: [], name: name.fr };
        })
      );
    }
    const category = shelf.categories.find((entry) => entry.id === id);
    if (!category) {
      return refused(404, "CATEGORY_NOT_FOUND");
    }
    return request.method === "PATCH"
      ? (stale(request, category.version) ??
          changeCategory(category, await bodyOf(request)))
      : Response.json(categoryPage(category));
  }

  async function stores(request: Request) {
    const { origin } = new URL(request.url);
    return request.method === "PATCH"
      ? (stale(request, shelf.storeVersion) ??
          changeGallery(await bodyOf(request), origin))
      : Response.json(store(origin));
  }

  async function locations(request: Request, id: string | undefined) {
    if (!id) {
      return Response.json([location()]);
    }
    if (id !== shelf.place.id) {
      return refused(404, "LOCATION_NOT_FOUND");
    }
    return request.method === "PATCH"
      ? (stale(request, shelf.placeVersion) ??
          changePlace(await bodyOf(request)))
      : Response.json(location());
  }

  async function answer(request: Request, path: string): Promise<Response> {
    if (path.startsWith("/auth/oauth2/")) {
      return signIn(request, path);
    }
    const token = request.headers.get("authorization") ?? "";
    if (state.signedOut || !token.startsWith(`Bearer ${ACCESS}`)) {
      return refused(401, "SIGN_IN_REQUIRED");
    }
    const [, resource, id] = path.split("/");
    switch (resource) {
      case "products":
        return await products(request, id);
      case "categories":
        return await categories(request, id);
      case "stores":
        return await stores(request);
      case "locations":
        return await locations(request, id);
      default:
        return refused(404, "NOT_FOUND");
    }
  }

  return { answer, state };
}
