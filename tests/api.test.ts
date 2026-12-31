import { afterAll, beforeEach, expect, test } from "bun:test";
import { STUB_STORE_ID, startStub } from "../scripts/rechop-stub";

const rechop = startStub();
process.env.RECHOP_API_URL = rechop.url;
process.env.RECHOP_STORE_ID = STUB_STORE_ID;
const {
  getCategory,
  getGallery,
  getLegal,
  getMenu,
  getPlace,
  getPlaces,
  getSeller,
  getSignatures,
  legalTextOf,
  orderingOf,
  slugOf,
} = await import("../src/lib/api");
const { legalBlocks } = await import("../src/lib/legal-text");

beforeEach(() => {
  rechop.state.down = false;
  rechop.state.empty = false;
  rechop.state.selling = false;
});

afterAll(() => rechop.server.stop(true));

test("the categories keep their order in Rechop and their known addresses", async () => {
  const menu = await getMenu();
  expect(menu.map(({ name, slug }) => [name, slug])).toEqual([
    ["Entrées", "entrees"],
    ["Plats", "plats"],
    ["Spécialités", "specialites"],
    ["Plats végétariens", "plats-vegetariens"],
    ["Desserts", "desserts"],
    ["Boissons", "boissons"],
    ["Menus", "menus"],
  ]);
  expect(slugOf("bœuf & œufs")).toBe("boeuf-oeufs");
  expect(slugOf("plats d'agneau st.")).toBe("plats-d-agneau-st");
});

test("dishes without a category are the set menus", async () => {
  const setMenus = (await getMenu()).at(-1);
  expect(setMenus?.dishes.map(({ name }) => name)).toEqual([
    "Menu indian coffee",
  ]);
});

test("a dish keeps its prices, its photo and its stock", async () => {
  const dishes = (await getMenu()).flatMap((category) => category.dishes);
  expect(dishes.find(({ name }) => name === "Badji")).toMatchObject({
    imgMedium: `${rechop.url}/photos/starters/4.webp`,
    priceMin: 500,
    soldOut: false,
  });
  expect(dishes.find(({ name }) => name === "Kessari")?.soldOut).toBe(true);
  expect(dishes.find(({ name }) => name === "Paneer tikka")?.imgMedium).toBe(
    null
  );
});

test("a dish names its choices, each with its price and its stock", async () => {
  const dishes = (await getMenu()).flatMap((category) => category.dishes);
  const choicesOf = (dish: string) =>
    dishes
      .find(({ name }) => name === dish)
      ?.choices.map(({ label, price, soldOut }) => [label, price, soldOut]);
  expect(choicesOf("Badji")).toEqual([
    ["Aubergines 3 pièces", 500, false],
    ["Pommes de terre", 500, true],
    ["Crevettes 3 pièces", 750, false],
  ]);
  expect(choicesOf("Butter chicken")).toEqual([]);
});

test("a dish says what it holds only once it was checked", async () => {
  const dishes = (await getMenu()).flatMap((category) => category.dishes);
  const tagsOf = (dish: string) => {
    const found = dishes.find(({ name }) => name === dish);
    return [found?.allergens, found?.spicy];
  };
  expect(tagsOf("Butter chicken")).toEqual([
    ["allergene-lait", "allergene-fruits-a-coque"],
    false,
  ]);
  expect(tagsOf("Thé masala")).toEqual([[], false]);
  // Milk is ticked on this one, but nobody said the list is complete.
  expect(tagsOf("Palak paneer")).toEqual([null, false]);
  expect(tagsOf("Vindaloo")).toEqual([null, true]);
});

test("a measure comes after what it measures, with a decimal comma", async () => {
  const drinks = await getCategory("boissons");
  const jug = drinks?.dishes.find(({ name }) => name === "Pichet de vin");
  expect(jug?.choices.map(({ label }) => label)).toEqual([
    "Rouge 25 cl",
    "Rouge 62,5 cl",
    "Rosé 25 cl",
  ]);
  expect(await getCategory("inconnue")).toBeUndefined();
});

test("a name keeps its digits and takes a typographic apostrophe", async () => {
  const names = (await getMenu())
    .flatMap(({ dishes }) => dishes)
    .map(({ name }) => name);
  expect(names).toContain("Chicken 65");
  expect(names).toContain("Naan à l’ail");
});

test("the gallery keeps its order, and a photo without caption is decorative", async () => {
  const photos = await getGallery();
  expect(photos).toHaveLength(14);
  expect(photos[0]).toMatchObject({
    alt: "Butter chicken et riz basmati",
    large: `${rechop.url}/photos/specialties/2.webp`,
  });
  expect(photos[3]?.alt).toBe("");
});

test("the home page shows the signatures collection", async () => {
  expect(await getSignatures()).toHaveLength(3);
});

test("an empty store is an empty site, not an error", async () => {
  rechop.state.empty = true;
  expect(await getGallery()).toEqual([]);
  expect(await getMenu()).toEqual([]);
  expect(await getPlace()).toBe(null);
  expect(await getSeller()).toBe(null);
});

test("an outage throws, so the cache keeps the last good page", () => {
  rechop.state.down = true;
  expect(getMenu()).rejects.toThrow("Rechop answered 503");
});

const orderingNow = async () => orderingOf(await getPlaces(), await getLegal());

test("nothing orders until Rechop has a pickup place and terms of sale", async () => {
  expect(await orderingNow()).toBeNull();
  rechop.state.selling = true;
  expect(await orderingNow()).toMatchObject({
    place: { instructions: "Au comptoir.", name: "Indian Coffee" },
    termsId: expect.any(String),
  });
});

test("the terms of sale are read in Rechop, with their date in Paris", async () => {
  expect(legalTextOf((await getLegal()).terms)).toBeNull();
  rechop.state.selling = true;
  expect(legalTextOf((await getLegal()).terms)).toMatchObject({
    date: "1 décembre 2026",
    version: 1,
  });
});

test("a legal text is read as its headings and paragraphs, nothing else", () => {
  expect(
    legalBlocks("Préambule.\n## Prix\nEn euros.\n\nTTC.\n\n## Retrait")
  ).toEqual([
    { id: "0", kind: "paragraph", text: "Préambule." },
    { id: "1", kind: "heading", text: "Prix" },
    { id: "1:text", kind: "paragraph", text: "En euros." },
    { id: "2", kind: "paragraph", text: "TTC." },
    { id: "3", kind: "heading", text: "Retrait" },
  ]);
});
