import { join } from "node:path";
import type { Data } from "@rechop/sdk";
import type { Place, Seller } from "../src/lib/api";

/**
 * A stand-in for the public API of Rechop, for development and smoke tests.
 * Every answer is checked against the types of `@rechop/sdk`.
 */

type Product = Data<"products">[number];
type ProductPage = Data<"product">;
type Category = Data<"categories">[number];
type Photo = Data<"gallery">[number];

export const STUB_STORE_ID = "00000000-0000-4000-8000-000000000001";
const PHOTOS = join(import.meta.dir, "../public/gallery");
const SIGNATURES = ["butter chicken", "biryani agneau", "gambas tandoori"];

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

const id = (group: number, index: number) =>
  `00000000-0000-4000-8000-${String(group * 1000 + index).padStart(12, "0")}`;

/** Sent as JSON, where the SDK turns them back into dates. */
const TIMES = {
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T00:00:00.000Z"),
};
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

const productOf =
  (origin: string) =>
  (
    { categoryId, dish }: { categoryId: string | null; dish: Dish },
    index: number
  ): Product => {
    const img = dish.photo ? `${origin}/photos/${dish.photo}.webp` : null;
    return {
      categoryId,
      ...TIMES,
      description: dish.description,
      id: id(2, index),
      img,
      imgMedium: img,
      kind: dish.kind ?? "SINGLE",
      name: dish.name,
      perishable: true,
      pieces: dish.kind === "BUNDLE" ? 4 : null,
      priceMax: Math.max(
        dish.price,
        ...(dish.choices ?? []).map(([, price]) => price)
      ),
      priceMin: dish.price,
      slug: dish.name.replaceAll(" ", "-"),
      status: "PUBLISHED",
      stockState: dish.stockState ?? "in",
      variantCount: dish.choices?.length ?? 1,
    };
  };

const DISHES = [
  ...names.flatMap((name, index) =>
    (MENU[name] ?? []).map((dish) => ({ categoryId: id(1, index), dish }))
  ),
  ...PACKS.map((dish) => ({ categoryId: null, dish })),
];

const catalogue = (origin: string) => DISHES.map(productOf(origin));

/** The page of a single product, the only answer that names its variants. */
function productPage(productId: string, origin: string): ProductPage | null {
  const index = catalogue(origin).findIndex((entry) => entry.id === productId);
  const { categoryId, dish } = DISHES[index] ?? {};
  if (!(dish && categoryId)) {
    return null;
  }
  const product = productOf(origin)({ categoryId, dish }, index);
  const choices: Choice[] = dish.choices ?? [[[], dish.price]];
  return {
    ...TIMES,
    bundles: [],
    category: { attributes: [], id: categoryId, name: "" },
    categoryId,
    collectionIds: [],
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
    variants: choices.map(([values, price, stock], position) => ({
      attributeValues: values.map((value, attribute) => ({
        attributeId: id(7, attribute),
        id: id(8, attribute),
        value,
      })),
      currency: "EUR",
      id: id(9, index * 10 + position),
      images: [],
      price,
      sku: null,
      stockState: stock ?? "in",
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
const sellingPlace: Place = {
  ...place,
  pickup: { instructions: "Au comptoir.", readyMinutes: 30 },
};

const photosOf = (origin: string) =>
  GALLERY.map(([photo, caption], index): Photo => {
    const url = `${origin}/photos/${photo}.webp`;
    return {
      caption,
      id: id(6, index),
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
      return path === "products" ? productPage(productId, origin) : null;
    }
    const skip = Number(query.get("skip") ?? 0);
    const page = <Item>(items: Item[]) =>
      items.slice(skip, skip + Number(query.get("take") ?? 25));
    switch (path) {
      case "products": {
        const products = catalogue(origin);
        return page(
          query.get("collection") === "signatures"
            ? products.filter(({ name }) => SIGNATURES.includes(name))
            : products
        );
      }
      case "categories":
        return page(categories);
      case "gallery":
        return photosOf(origin);
      case "locations":
        return [state.selling ? sellingPlace : place];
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
        return new Response(
          Bun.file(join(PHOTOS, pathname.slice("/photos/".length)))
        );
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
  return { server, state, url: `http://127.0.0.1:${server.port}` };
}

if (import.meta.main) {
  const { url } = startStub(Number(process.env.STUB_PORT ?? 4010));
  console.log(`RECHOP_API_URL=${url} RECHOP_STORE_ID=${STUB_STORE_ID}`);
}
