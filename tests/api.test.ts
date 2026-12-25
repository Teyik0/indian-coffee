import { afterAll, beforeEach, expect, test } from "bun:test";
import { STUB_STORE_ID, startStub } from "../scripts/rechop-stub";

const rechop = startStub();
process.env.RECHOP_API_URL = rechop.url;
process.env.RECHOP_STORE_ID = STUB_STORE_ID;
const { getMenu, getPlace, getSeller, getSignatures, slugOf } = await import(
  "../src/lib/api"
);

beforeEach(() => {
  rechop.state.down = false;
  rechop.state.empty = false;
});

afterAll(() => rechop.server.stop(true));

test("the categories keep the addresses search engines know", async () => {
  const menu = await getMenu();
  expect(menu.map(({ name, slug }) => [name, slug])).toEqual([
    ["Boissons", "boissons"],
    ["Desserts", "desserts"],
    ["Entrées", "entrees"],
    ["Plats", "plats"],
    ["Plats végétariens", "plats-vegetariens"],
    ["Spécialités", "specialites"],
    ["Menus", "menus"],
  ]);
  expect(slugOf("bœuf & œufs")).toBe("boeuf-oeufs");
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
    priceMax: 750,
    priceMin: 500,
    soldOut: false,
  });
  expect(dishes.find(({ name }) => name === "Kessari")?.soldOut).toBe(true);
  expect(dishes.find(({ name }) => name === "Paneer tikka")?.imgMedium).toBe(
    null
  );
});

test("the home page shows the signatures collection", async () => {
  expect(await getSignatures()).toHaveLength(3);
});

test("an empty store is an empty site, not an error", async () => {
  rechop.state.empty = true;
  expect(await getMenu()).toEqual([]);
  expect(await getPlace()).toBe(null);
  expect(await getSeller()).toBe(null);
});

test("an outage throws, so the cache keeps the last good page", () => {
  rechop.state.down = true;
  expect(getMenu()).rejects.toThrow("Rechop answered 503");
});
