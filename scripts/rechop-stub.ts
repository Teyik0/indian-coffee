import { join } from "node:path";
import type { Place, Seller } from "../src/lib/rechop";
import type { paths } from "../src/lib/rechop-openapi";

/**
 * A stand-in for the public API of Rechop, for development and smoke tests.
 * Every answer is checked against the types generated from its OpenAPI.
 */

type Answer<Path extends keyof paths> = paths[Path] extends {
  get: {
    responses: { 200: { content: { "application/json": infer Body } } };
  };
}
  ? Body
  : never;

type Product = Answer<"/stores/{storeId}/products">[number];
type Category = Answer<"/stores/{storeId}/categories">[number];

export const STUB_STORE_ID = "00000000-0000-4000-8000-000000000001";
const GALLERY = join(import.meta.dir, "../public/gallery");
const SIGNATURES = ["butter chicken", "biryani agneau", "gambas tandoori"];

type Dish = Pick<Product, "description" | "name"> &
  Partial<Pick<Product, "kind" | "priceMax" | "stockState">> & {
    photo?: string;
    price: number;
  };

const MENU: Record<string, Dish[]> = {
  boissons: [
    { description: "Yaourt, mangue", name: "lassi mangue", price: 500 },
    { description: "Thé aux épices", name: "thé masala", price: 300 },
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
      priceMax: 750,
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
      priceMax: 1500,
    },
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
  spécialités: [
    {
      description: "Galette hachée, légumes, œuf et poulet",
      name: "kottu roti",
      photo: "main-courses/6",
      price: 1400,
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

const TIMES = {
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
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
      pieces: dish.kind === "BUNDLE" ? 4 : null,
      priceMax: dish.priceMax ?? dish.price,
      priceMin: dish.price,
      slug: dish.name.replaceAll(" ", "-"),
      status: "PUBLISHED",
      stockState: dish.stockState ?? "in",
      variantCount: dish.priceMax ? 2 : 1,
    };
  };

const catalogue = (origin: string) =>
  [
    ...names.flatMap((name, index) =>
      (MENU[name] ?? []).map((dish) => ({ categoryId: id(1, index), dish }))
    ),
    ...PACKS.map((dish) => ({ categoryId: null, dish })),
  ].map(productOf(origin));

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

const refused = (status: number, title: string) =>
  Response.json(
    { status, title },
    { headers: { "content-type": "application/problem+json" }, status }
  );

export function startStub(port = 0) {
  /** What a test changes to see the site without Rechop, or half filled in. */
  const state: { down: boolean; empty: boolean } = {
    down: false,
    empty: false,
  };

  const answer = (path: string, query: URLSearchParams, origin: string) => {
    const skip = Number(query.get("skip") ?? 0);
    const page = <Item>(items: Item[]) =>
      items.slice(skip, skip + Number(query.get("take") ?? 25));
    switch (path) {
      case "products": {
        const products = state.empty ? [] : catalogue(origin);
        return page(
          query.get("collection") === "signatures"
            ? products.filter(({ name }) => SIGNATURES.includes(name))
            : products
        );
      }
      case "categories":
        return state.empty ? [] : page(categories);
      case "locations":
        return state.empty ? [] : [place];
      case "legal":
        return { seller: state.empty ? null : seller };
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
          Bun.file(join(GALLERY, pathname.slice("/photos/".length)))
        );
      }
      const [, stores, store, path = ""] = pathname.split("/");
      const body =
        stores === "stores" && store === STUB_STORE_ID
          ? answer(path, searchParams, origin)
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
