import { join } from "node:path";
import type { Data } from "@rechop/sdk";
import type { Place, Seller } from "../src/lib/api";
import { TAGS } from "../src/lib/tags";
import { createAdminStub } from "./rechop-admin-stub";
import type { Shelf, ShelfDish, ShelfSlot } from "./stub-shelf";
import { categoryAttributes, TIMES, uuid } from "./stub-shelf";

/**
 * A stand-in for Rechop, for development and smoke tests: its public API, and
 * under `/admin-api` the one of the back-office, over the same dishes.
 * Every answer is checked against the types of `@rechop/sdk`.
 */

type Product = Data<"products">[number];
type ProductPage = Data<"product">;
type Category = Data<"categories">[number];
type Photo = Data<"gallery">[number];

export const STUB_STORE_ID = "00000000-0000-4000-8000-000000000001";
const PHOTOS = join(import.meta.dir, "../public/gallery");
/** The dishes of each collection, by name. */
const IN_COLLECTIONS: Record<string, string[]> = {
  "allergene-crustaces": ["badji"],
  "allergene-fruits-a-coque": ["butter chicken"],
  "allergene-lait": ["butter chicken", "palak paneer"],
  "allergenes-verifies": ["butter chicken", "badji", "thé masala"],
  pimente: ["vindaloo", "chicken 65"],
  signatures: ["butter chicken", "biryani agneau", "gambas tandoori"],
};

type Choice = [values: string[], price: number, stock?: "out"];

type Dish = Pick<Product, "description" | "name"> &
  Partial<Pick<Product, "kind" | "stockState">> & {
    /** The values of its attributes, in the order Rechop gives them. */
    choices?: Choice[];
    photo?: string;
    price: number;
  };

/** One page of the gallery and a bit more; a photo may have no caption. */
const GALLERY: [photo: string, caption: string | null][] = [
  ["specialties/2", "Butter chicken et riz basmati"],
  ["starters/6", "Assortiment de grillades tandoori"],
  ["vegetarian/1", "Thali végétarien"],
  ["main-courses/6", null],
  ["starters/5", "Gambas tandoori"],
  ["starters/2", "Agneau tikka grillé"],
  ["starters/8", "Poulet tikka et citron"],
  ["starters/1", "Assiette de samossas"],
  ["starters/3", "Badji aux aubergines"],
  ["starters/4", "Badji aux oignons"],
  ["dessert/6", "Deux faloodas à la rose"],
  ["dessert/7", "Gulab jamun"],
  ["dessert/8", "Kessari, gâteau de semoule"],
  ["dessert/5", "Salade de fruits frais"],
];

/** In the order the restaurant shows them, which is not by name. */
const MENU: Record<string, Dish[]> = {
  entrées: [
    {
      description: "Chausson de viande, petits pois et pommes de terre",
      name: "samossa viande",
      photo: "starters/1",
      price: 500,
    },
    {
      description: "Beignets à la farine de pois chiche",
      name: "badji",
      photo: "starters/4",
      price: 500,
      choices: [
        [["aubergines 3 pièces"], 500],
        [["pommes de terre"], 500, "out"],
        [["crevettes 3 pièces"], 750],
      ],
    },
    {
      description: "Gambas marinées, au four tandoor",
      name: "gambas tandoori",
      photo: "starters/5",
      price: 1500,
    },
    {
      description: "Blanc de poulet mariné",
      name: "poulet tikka",
      photo: "starters/8",
      price: 900,
    },
    {
      description: "Brochettes de fromage indien et légumes",
      name: "paneer tikka",
      price: 750,
    },
    {
      description: "Carottes, concombres, tomates, yaourt, oignons",
      name: "raïta",
      photo: "starters/9",
      price: 500,
    },
  ],
  plats: [
    {
      description: "Sauce douce à la tomate et aux épices, servie avec du riz",
      name: "butter chicken",
      photo: "specialties/2",
      price: 1300,
    },
    {
      description: "Riz basmati parfumé, agneau mijoté, raïta",
      name: "biryani agneau",
      photo: "main-courses/1",
      price: 1500,
    },
    {
      description: "Sauce relevée, sans accompagnement",
      name: "vindaloo",
      price: 1100,
      choices: [
        [["poulet"], 1100],
        [["agneau"], 1300],
        [["gambas"], 1500],
      ],
    },
  ],
  spécialités: [
    {
      description: "Galette hachée, légumes, œuf et poulet",
      name: "kottu roti",
      photo: "main-courses/6",
      price: 1400,
    },
    {
      description: "Poulet frit et épicé",
      name: "chicken 65",
      photo: "specialties/1",
      price: 900,
    },
    { description: "Pain naan à l'ail", name: "naan à l'ail", price: 350 },
  ],
  "plats végétariens": [
    {
      description: "Cinq légumes en sauce, riz basmati",
      name: "thali",
      photo: "vegetarian/1",
      price: 1300,
    },
    {
      description: "Épinards et fromage indien",
      name: "palak paneer",
      photo: "main-courses/3",
      price: 1100,
    },
  ],
  desserts: [
    {
      description: "Lait à la rose, vermicelles, glace",
      name: "falooda",
      photo: "dessert/6",
      price: 750,
    },
    {
      description: "Beignets au lait, sirop à la rose",
      name: "gulab jamun",
      photo: "dessert/7",
      price: 450,
    },
    {
      description: "Gâteau de semoule aux noix de cajou",
      name: "kessari",
      photo: "dessert/8",
      price: 450,
      stockState: "out",
    },
  ],
  boissons: [
    { description: "Yaourt, mangue", name: "lassi mangue", price: 500 },
    { description: "Thé aux épices", name: "thé masala", price: 300 },
    {
      description: "Vin rouge ou rosé en pichet",
      name: "pichet de vin",
      price: 600,
      choices: [
        [["25 cl", "rouge"], 650],
        [["62.5 cl", "rouge"], 1200],
        [["25 cl", "rosé"], 600],
      ],
    },
  ],
};

/** Not sold alone: only a set menu serves it. */
const STOCKS = [{ id: uuid(13, 1), name: "boule de glace" }];

/** What each step of the set menu offers, by name. */
const STEPS = [
  ["samossa viande", "badji crevettes 3 pièces"],
  ["kottu roti", "biryani agneau"],
  ["naan à l'ail"],
  ["gulab jamun", "boule de glace"],
];

/** A pack has no category in Rechop. */
const PACKS: Dish[] = [
  {
    description: "Une entrée, un plat, un naan, un dessert",
    kind: "BUNDLE",
    name: "menu indian coffee",
    price: 1990,
  },
];

/** Unused by the site, which shows no photo of a category. */
const NO_IMAGE = "https://example.com/category.webp";

const id = uuid;
const names = Object.keys(MENU);

const categories = names.map(
  (name, index): Category => ({
    ...TIMES,
    attributes: [],
    id: id(1, index),
    image: {
      ...TIMES,
      id: id(5, index),
      keyLarge: "",
      keyMedium: "",
      keyThumb: "",
      position: 0,
      urlLarge: NO_IMAGE,
      urlMedium: NO_IMAGE,
      urlThumb: NO_IMAGE,
    },
    name,
    version: 1,
  })
);

/** The steps of the set menu, among the dishes of a shelf. */
function stepsOf(dishes: ShelfDish[]): ShelfSlot[] {
  const named = new Map([
    ...dishes.flatMap(({ choices, name }) =>
      choices.map((choice): [string, string] => [
        [name, ...choice.values].join(" "),
        choice.id,
      ])
    ),
    ...STOCKS.map((stock): [string, string] => [stock.name, stock.id]),
  ]);
  return STEPS.map((offered, index) => ({
    id: uuid(14, index),
    options: offered.map((name) => ({
      id: named.get(name) ?? "",
      surcharge: name === "biryani agneau" ? 200 : 0,
    })),
    quantity: 1,
  }));
}

function composed(shelf: Shelf): Shelf {
  shelf.collections = ["signatures", ...TAGS].map((handle, index) => ({
    handle,
    id: uuid(15, index),
    productIds: shelf.dishes
      .filter(({ name }) => IN_COLLECTIONS[handle]?.includes(name))
      .map((dish) => dish.id),
  }));
  for (const { choices, kind } of shelf.dishes) {
    for (const choice of kind === "BUNDLE" ? choices : []) {
      choice.slots = stepsOf(shelf.dishes);
    }
  }
  return shelf;
}

/** The dishes and photos of one stand-in, which its back-office changes. */
const newShelf = (): Shelf =>
  composed({
    categories: names.map((name, index) => ({
      attributes: categoryAttributes(
        index,
        (MENU[name] ?? []).flatMap(({ choices = [] }) =>
          choices.map(([values]) => values)
        )
      ),
      id: id(1, index),
      name,
      version: 1,
    })),
    collections: [],
    dishes: [
      ...names.flatMap((name, index) =>
        (MENU[name] ?? []).map((dish) => ({ categoryId: id(1, index), dish }))
      ),
      ...PACKS.map((dish) => ({ categoryId: null, dish })),
    ].map(
      ({ categoryId, dish }, index): ShelfDish => ({
        categoryId,
        choices: (dish.choices ?? [[[], dish.price] satisfies Choice]).map(
          ([values, price, stock], position) => ({
            id: id(9, index * 10 + position),
            price,
            stockState: stock ?? dish.stockState ?? "in",
            values,
          })
        ),
        description: dish.description,
        id: id(2, index),
        kind: dish.kind ?? "SINGLE",
        name: dish.name,
        photo: dish.photo ? `${dish.photo}.webp` : null,
        status: "PUBLISHED",
        stockState: dish.stockState ?? "in",
        version: 1,
      })
    ),
    gallery: GALLERY.map(([photo, caption], index) => ({
      caption,
      id: id(6, index),
      photo: `${photo}.webp`,
    })),
    pickups: [
      // Two Fridays at 12:30: a closure then leaves them without anyone to serve them.
      {
        number: 1042,
        orderId: id(12, 1),
        pickupAt: new Date("2027-02-05T11:30Z"),
      },
      {
        number: 1047,
        orderId: id(12, 2),
        pickupAt: new Date("2027-02-12T11:30Z"),
      },
    ],
    place: structuredClone(place),
    placeVersion: 1,
    stocks: structuredClone(STOCKS),
    storeVersion: 1,
    uploads: new Map(),
  });

const productOf =
  (origin: string) =>
  (dish: ShelfDish): Product => {
    const img = dish.photo && `${origin}/photos/${dish.photo}`;
    const prices = dish.choices.map(({ price }) => price);
    return {
      ...TIMES,
      categoryId: dish.categoryId,
      description: dish.description,
      id: dish.id,
      img,
      imgMedium: img,
      kind: dish.kind,
      name: dish.name,
      perishable: true,
      pieces: dish.kind === "BUNDLE" ? 4 : null,
      priceMax: Math.max(...prices),
      priceMin: Math.min(...prices),
      slug: dish.name.replaceAll(" ", "-"),
      status: "PUBLISHED",
      stockState: dish.stockState,
      variantCount: dish.choices.length,
    };
  };

/** The dishes on the site. As in Rechop, an unknown collection is an empty one. */
function listed({ collections, dishes }: Shelf, handle: string | null) {
  const online = dishes.filter(({ status }) => status === "PUBLISHED");
  const held = collections.find((one) => one.handle === handle)?.productIds;
  return handle
    ? online.filter(({ id: dish }) => held?.includes(dish))
    : online;
}

/** The page of a single product, the only answer that names its variants. */
function productPage(
  { collections, dishes }: Shelf,
  productId: string,
  origin: string
): ProductPage | null {
  const dish = dishes.find((entry) => entry.id === productId);
  if (!dish?.categoryId || dish.status !== "PUBLISHED") {
    return null;
  }
  const product = productOf(origin)(dish);
  return {
    ...TIMES,
    bundles: [],
    category: { attributes: [], id: dish.categoryId, name: "" },
    categoryId: dish.categoryId,
    collectionIds: collections
      .filter(({ productIds }) => productIds.includes(dish.id))
      .map((collection) => collection.id),
    description: product.description,
    id: product.id,
    images: [],
    kind: "SINGLE",
    name: product.name,
    perishable: true,
    priceMax: product.priceMax,
    priceMin: product.priceMin,
    slug: product.slug,
    status: product.status,
    stockState: product.stockState,
    variantCount: product.variantCount,
    variants: dish.choices.map((choice) => ({
      attributeValues: choice.values.map((value, attribute) => ({
        attributeId: id(7, attribute),
        id: id(8, attribute),
        value,
      })),
      currency: "EUR",
      id: choice.id,
      images: [],
      price: choice.price,
      sku: null,
      stockState: choice.stockState,
    })),
  };
}

const day = [{ closes: "22:30", opens: "11:00" }];
const weekend = [{ closes: "23:00", opens: "11:00" }];

const place: Place = {
  address: {
    city: "Savigny-le-Temple",
    country: "FR",
    line1: "8 impasse de l’Orée du Bois",
    postalCode: "77176",
  },
  exceptions: [
    {
      endsOn: "2027-01-01",
      id: id(3, 1),
      label: "Jour de l’An",
      ranges: [],
      startsOn: "2027-01-01",
    },
  ],
  hours: {
    timeZone: "Europe/Paris",
    week: {
      fri: weekend,
      mon: day,
      sat: weekend,
      sun: [{ closes: "22:30", opens: "12:00" }],
      thu: day,
      tue: day,
      wed: day,
    },
  },
  id: id(4, 1),
  name: "Indian Coffee",
  pickup: null,
};

const seller: Seller = {
  address: {
    city: "Exempleville",
    line1: "1 rue de l’Exemple",
    postalCode: "00000",
  },
  email: "exemple@example.com",
  legalForm: "SARL",
  legalName: "Société d’exemple",
  mediator: { name: "Médiateur d’exemple", url: "https://example.com" },
  packagingId: null,
  phone: "+33 1 00 00 00 00",
  publisher: "Personne d’exemple",
  registry: "RCS Exempleville",
  shareCapital: 1000,
  siren: "000000000",
  vatExempt: true,
  vatNumber: null,
};

const profile: Data<"profile"> = {
  contactEmail: null,
  currency: "EUR",
  freeShippingFrom: null,
  googleSignIn: false,
  id: STUB_STORE_ID,
  locales: [{ code: "fr", isDefault: true }],
  mcpUrl: null,
  name: "Indian Coffee",
  shipping: [],
};

/** What Rechop answers once the store takes orders: pickup and terms. */
const terms: NonNullable<Data<"legal">["terms"]> = {
  id: id(7, 1),
  createdAt: new Date("2026-12-01T09:00:00Z"),
  text: "## Objet\n\nCes conditions d’exemple encadrent la vente à emporter.",
  version: 1,
};
const pickup = { instructions: "Au comptoir.", readyMinutes: 30 };

const photosOf = ({ gallery }: Shelf, origin: string) =>
  gallery.map(({ caption, id: photoId, photo }): Photo => {
    const url = `${origin}/photos/${photo}`;
    return {
      caption,
      id: photoId,
      urlLarge: url,
      urlMedium: url,
      urlThumb: url,
    };
  });

/** What a store with nothing filled in answers. */
const EMPTY = new Map<string, unknown>([
  ["categories", []],
  ["gallery", []],
  ["legal", { privacy: null, seller: null, terms: null }],
  ["locations", []],
  ["products", []],
]);

/** Rechop refuses these without the language of the texts. */
const TRANSLATED = new Set(["categories", "gallery", "legal", "products"]);

const refused = (status: number, title: string) =>
  Response.json(
    { status, title },
    { headers: { "content-type": "application/problem+json" }, status }
  );

const ADMIN_PATH = "/admin-api";

/** What the back-office needs to sign in to the stand-in. No secret here. */
export const stubBackOffice = (url: string) => ({
  RECHOP_ADMIN_API_URL: `${url}${ADMIN_PATH}`,
  RECHOP_CLIENT_ID: "stub-site",
  RECHOP_CLIENT_SECRET: "stub-secret",
  SESSION_KEY: Buffer.alloc(32, "indian-coffee").toString("base64"),
});

export function startStub(port = 0) {
  /**
   * What a test changes to see the site without Rechop, half filled in, or
   * taking orders.
   */
  const state: { down: boolean; empty: boolean; selling: boolean } = {
    down: false,
    empty: false,
    selling: false,
  };
  const shelf = newShelf();
  const admin = createAdminStub(shelf, STUB_STORE_ID);

  const answer = (
    path: string,
    query: URLSearchParams,
    origin: string,
    productId?: string
  ) => {
    if (state.empty) {
      return EMPTY.get(path) ?? null;
    }
    if (productId) {
      return path === "products" ? productPage(shelf, productId, origin) : null;
    }
    const skip = Number(query.get("skip") ?? 0);
    const page = <Item>(items: Item[]) =>
      items.slice(skip, skip + Number(query.get("take") ?? 25));
    switch (path) {
      case "products": {
        return page(
          listed(shelf, query.get("collection")).map(productOf(origin))
        );
      }
      case "categories":
        return page(categories);
      case "gallery":
        return photosOf(shelf, origin);
      case "locations":
        return [state.selling ? { ...shelf.place, pickup } : shelf.place];
      case "legal":
        return { privacy: null, seller, terms: state.selling ? terms : null };
      case "profile":
        return profile;
      default:
        return null;
    }
  };

  const server = Bun.serve({
    fetch(request) {
      const { origin, pathname, searchParams } = new URL(request.url);
      if (state.down) {
        return refused(503, "Service Unavailable");
      }
      if (pathname.startsWith("/photos/")) {
        const photo = pathname.slice("/photos/".length);
        return new Response(
          shelf.uploads.get(photo) ?? Bun.file(join(PHOTOS, photo))
        );
      }
      if (pathname.startsWith(ADMIN_PATH)) {
        return admin.answer(request, pathname.slice(ADMIN_PATH.length));
      }
      const [, stores, store, path = "", productId] = pathname.split("/");
      if (TRANSLATED.has(path) && !searchParams.has("locale")) {
        return refused(422, "Unprocessable Content");
      }
      const body =
        stores === "stores" && store === STUB_STORE_ID
          ? answer(path, searchParams, origin, productId)
          : null;
      return body
        ? Response.json(body, {
            headers: { "cache-control": "public, max-age=60" },
          })
        : refused(404, "Not Found");
    },
    hostname: "127.0.0.1",
    port,
  });
  return {
    admin,
    server,
    shelf,
    state,
    url: `http://127.0.0.1:${server.port}`,
  };
}

if (import.meta.main) {
  const { url } = startStub(Number(process.env.STUB_PORT ?? 4010));
  const variables = {
    RECHOP_API_URL: url,
    RECHOP_STORE_ID: STUB_STORE_ID,
    SITE_URL: "http://localhost:3000",
    ...stubBackOffice(url),
  };
  console.log(
    Object.entries(variables)
      .map(([name, value]) => `${name}=${value}`)
      .join("\n")
  );
}
