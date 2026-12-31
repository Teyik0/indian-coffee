import { afterAll, beforeEach, expect, test } from "bun:test";
import type { RechopAdmin } from "@rechop/sdk/admin";
import {
  STUB_STORE_ID,
  startStub,
  stubBackOffice,
} from "../scripts/rechop-stub";
import type { Result } from "../src/admin/lib/catalog";
import type {
  DishSheet,
  FoundItems,
  Gallery,
  Office,
  Opening,
  Refusal,
} from "../src/admin/lib/model";
import type { DishChanges, OpeningChanges } from "../src/admin/lib/schemas";
import type { Tag } from "../src/lib/tags";
import { TAGS } from "../src/lib/tags";

const SITE = "https://site.example";
const rechop = startStub();
Object.assign(process.env, {
  RECHOP_API_URL: rechop.url,
  RECHOP_STORE_ID: STUB_STORE_ID,
  SITE_URL: SITE,
  ...stubBackOffice(rechop.url),
});
const { adminRoutes } = await import("../src/admin/lib/routes");
const { readOffice } = await import("../src/admin/lib/catalog");
const { sessionOf } = await import("../src/admin/lib/session");
const { readOpening } = await import("../src/admin/lib/opening");
const { getMenu, getPlace } = await import("../src/lib/api");

const PHOTO = new File(["a photo"], "plat.jpg", { type: "image/jpeg" });

const cookiesOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0] ?? "")
    .join("; ");

const visit = (path: string, cookie = "", init: RequestInit = {}) =>
  adminRoutes.handle(
    new Request(`${SITE}${path}`, {
      ...init,
      headers: { cookie, origin: SITE, ...init.headers },
    })
  );

/** The whole way through Rechop and back, as a browser follows it. */
async function signIn() {
  const left = await visit("/admin/entrer");
  const rechopPage = await fetch(left.headers.get("location") ?? "", {
    redirect: "manual",
  });
  const back = new URL(rechopPage.headers.get("location") ?? "");
  return visit(`${back.pathname}${back.search}`, cookiesOf(left));
}

const signedIn = cookiesOf(await signIn());

async function send<Answer>(
  method: string,
  path: string,
  body: FormData | object | null = null,
  cookie = signedIn
) {
  const isForm = body instanceof FormData;
  const response = await visit(`/admin/api${path}`, cookie, {
    body: isForm || body === null ? body : JSON.stringify(body),
    headers: isForm ? {} : { "content-type": "application/json" },
    method,
  });
  return { answer: (await response.json()) as Answer, status: response.status };
}

function form(fields: Record<string, File | object>) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    body.set(name, value instanceof File ? value : JSON.stringify(value));
  }
  return body;
}

async function asMember<Value>(
  read: (rechop: RechopAdmin) => Promise<Result<Value>>
): Promise<NonNullable<Value>> {
  const session = await sessionOf(
    new Request(SITE, { headers: { cookie: signedIn } })
  );
  if (session.state !== "open") {
    throw new Error(session.state);
  }
  const { data } = await read(session.rechop);
  if (!data) {
    throw new Error("Rechop refused");
  }
  return data;
}

const office = (): Promise<Office> => asMember(readOffice);
const opening = (): Promise<Opening> => asMember(readOpening);

const changeHours = (
  { id }: Opening,
  changes: OpeningChanges,
  cookie = signedIn
) => send<Opening & Refusal>("PATCH", `/horaires/${id}`, changes, cookie);

const closure = (startsOn: string, endsOn = startsOn) => ({
  endsOn,
  label: "Travaux",
  ranges: [],
  startsOn,
});

async function dishNamed(name: string) {
  const { dishes } = await office();
  const row = dishes.find((dish) => dish.name === name);
  const { answer } = await send<DishSheet>("GET", `/plats/${row?.id}`);
  return answer;
}

const save = (
  dish: DishSheet,
  changes: Omit<DishChanges, "version">,
  photo?: File
) =>
  send<DishSheet & Refusal>(
    "PATCH",
    `/plats/${dish.id}`,
    form({
      changes: { ...changes, version: dish.version },
      ...(photo && { photo }),
    })
  );

const publicDish = async (name: string) =>
  (await getMenu())
    .flatMap(({ dishes }) => dishes)
    .find((dish) => dish.name === name);

beforeEach(() => {
  rechop.admin.state.lifetime = 3600;
  rechop.admin.state.signedOut = false;
});

afterAll(() => rechop.server.stop(true));

test("the sign-in ends in the back-office, with a cookie no script can read", async () => {
  const response = await signIn();
  expect(response.headers.get("location")).toBe("/admin");
  const session = response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith("ic_session="));
  for (const attribute of ["HttpOnly", "Secure", "SameSite=Lax"]) {
    expect(session).toContain(attribute);
  }
  expect(session).not.toContain("stub-access");
});

test("a sign-in this browser did not start opens nothing", async () => {
  const response = await visit("/admin/callback?code=stub-code&state=forged");
  expect(response.headers.get("location")).toStartWith(
    "/admin/connexion?motif="
  );
  expect(cookiesOf(response)).not.toContain("ic_session");
});

test("nobody changes a dish without a session, or from another site", async () => {
  const dish = await dishNamed("Raïta");
  const change = { status: "DRAFT", version: dish.version };
  const path = `/plats/${dish.id}/statut`;
  expect((await send<Refusal>("PUT", path, change, "")).status).toBe(401);
  expect(
    (await send<Refusal>("PUT", path, change, "ic_session=forged")).status
  ).toBe(401);
  const foreign = await visit(`/admin/api${path}`, signedIn, {
    body: JSON.stringify(change),
    headers: {
      "content-type": "application/json",
      origin: "https://elsewhere.example",
    },
    method: "PUT",
  });
  expect(foreign.status).toBe(403);
  expect((await dishNamed("Raïta")).status).toBe("PUBLISHED");
});

test("a session about to end is renewed, and the browser gets the new one", async () => {
  rechop.admin.state.lifetime = 30;
  const ending = cookiesOf(await signIn());
  rechop.admin.state.lifetime = 3600;
  const { id } = await dishNamed("Raïta");
  const response = await visit(`/admin/api/plats/${id}`, ending);
  expect(response.status).toBe(200);
  expect(cookiesOf(response)).toStartWith("ic_session=");
  rechop.admin.state.signedOut = true;
  expect((await send("GET", `/plats/${id}`, null, ending)).status).toBe(401);
});

test("a draft leaves the site, and comes back", async () => {
  const dish = await dishNamed("Raïta");
  const path = `/plats/${dish.id}/statut`;
  const { answer } = await send<DishSheet>("PUT", path, {
    status: "DRAFT",
    version: dish.version,
  });
  expect(await publicDish("Raïta")).toBeUndefined();
  expect((await office()).dishes.map(({ name }) => name)).toContain("Raïta");
  await send("PUT", path, { status: "PUBLISHED", version: answer.version });
  expect(await publicDish("Raïta")).toBeDefined();
});

test("a new dish waits as a draft, with its photo", async () => {
  const { categories } = await office();
  const { answer, status } = await send<DishSheet>(
    "POST",
    "/plats",
    form({
      dish: {
        amount: 1450,
        categoryId: categories[1]?.id,
        description: "Sauce coco, riz basmati",
        name: "Poulet de l’Île  62,5",
      },
      photo: PHOTO,
    })
  );
  expect(status).toBe(200);
  expect(answer).toMatchObject({
    choices: [{ label: "", price: 1450 }],
    name: "Poulet de l’île 62.5",
    status: "DRAFT",
  });
  const photo = await fetch(answer.photo ?? "");
  expect(await photo.text()).toBe("a photo");
  expect(await publicDish(answer.name)).toBeUndefined();
});

test("the spice and the allergens of a dish show on the site once saved", async () => {
  const { tags } = await office();
  const idsOf = (...wanted: Tag[]) => wanted.map((tag) => tags[tag] ?? "");
  expect(Object.keys(tags).toSorted()).toEqual([...TAGS].toSorted());

  const dish = await dishNamed("Paneer tikka");
  const { answer, status } = await save(dish, {
    collections: {
      add: idsOf("pimente", "allergenes-verifies", "allergene-lait"),
      remove: [],
    },
  });
  expect(status).toBe(200);
  expect(await publicDish("Paneer tikka")).toMatchObject({
    allergens: ["allergene-lait"],
    spicy: true,
  });

  await save(answer, {
    collections: { add: [], remove: idsOf("pimente", "allergenes-verifies") },
  });
  expect(await publicDish("Paneer tikka")).toMatchObject({
    allergens: null,
    spicy: false,
  });
});

test("a name, a price, a photo and a status are saved together", async () => {
  const dish = await dishNamed("Vindaloo");
  const [first] = dish.choices;
  const { answer } = await save(
    dish,
    {
      description: "Très relevée",
      name: "Vindaloo maison",
      prices: [{ amount: 1190, id: first?.id ?? "" }],
      status: "DRAFT",
    },
    PHOTO
  );
  expect(answer).toMatchObject({
    description: "Très relevée",
    name: "Vindaloo maison",
    status: "DRAFT",
    version: dish.version + 1,
  });
  expect(answer.choices.map(({ price }) => price)).toEqual([1190, 1300, 1500]);
  expect(answer.photo).toContain("/upload/");
});

test("a choice is added and another removed", async () => {
  const dish = await dishNamed("Badji");
  const [first] = dish.choices;
  const { answer } = await save(dish, {
    added: {
      attributes: dish.attributes,
      choices: [{ amount: 800, values: ["Mélange"] }],
    },
    removed: [first?.id ?? ""],
  });
  expect(answer.choices).toHaveLength(dish.choices.length);
  expect(answer.choices.at(-1)).toMatchObject({ label: "Mélange", price: 800 });
});

test("a dish with a single price gets choices, each with a name", async () => {
  const dish = await dishNamed("Butter chicken");
  expect(dish.attributes).toEqual([]);
  const { answer } = await save(dish, {
    added: {
      attributes: ["Taille"],
      choices: [{ amount: 1700, values: ["Grande"] }],
      current: ["Normale"],
    },
  });
  expect(answer.attributes).toEqual(["Taille"]);
  expect(answer.choices.map(({ label, price }) => [label, price])).toEqual([
    ["Normale", 1300],
    ["Grande", 1700],
  ]);
});

/** What a step offers, by name, with the surcharge of the items that have one. */
const stepsOf = ({ choices }: DishSheet) =>
  choices.flatMap(({ slots }) =>
    slots.map(({ items }) =>
      items.map(({ name, surcharge }) =>
        surcharge ? `${name} +${surcharge}` : name
      )
    )
  );

const find = async (search: string) => {
  const { answer } = await send<FoundItems>(
    "GET",
    `/menus/articles?q=${encodeURIComponent(search)}`
  );
  return answer.items;
};

test("a set menu is recomposed: a step changes, one goes, one comes", async () => {
  const menu = await dishNamed("Menu indian coffee");
  expect(stepsOf(menu)).toEqual([
    ["Samossa viande", "Badji (Crevettes 3 pièces)"],
    ["Kottu roti", "Biryani agneau +200"],
    ["Naan à l’ail"],
    ["Gulab jamun", "Boule de glace"],
  ]);
  const [thali, drink] = await Promise.all([find("thali"), find("lassi")]);
  const [version] = menu.choices;
  const [starter, main, , dessert] = version?.slots ?? [];
  const { answer, status } = await save(menu, {
    composed: [
      {
        id: version?.id ?? "",
        slots: [
          ...(dessert ? [dessert] : []),
          ...(starter ? [starter] : []),
          {
            ...(main && { id: main.id }),
            items: [
              ...(main?.items ?? []),
              ...thali.map((item) => ({ ...item, surcharge: 150 })),
            ],
            quantity: 2,
          },
          {
            items: drink.map((item) => ({ ...item, surcharge: 0 })),
            quantity: 1,
          },
        ],
      },
    ],
    name: "Menu du jour",
    prices: [{ amount: 2190, id: version?.id ?? "" }],
  });
  expect(status).toBe(200);
  expect(stepsOf(answer)).toEqual([
    ["Gulab jamun", "Boule de glace"],
    ["Samossa viande", "Badji (Crevettes 3 pièces)"],
    ["Kottu roti", "Biryani agneau +200", "Thali +150"],
    ["Lassi mangue"],
  ]);
  expect(answer.choices[0]).toMatchObject({
    // The only version of the menu follows its name.
    label: "Menu du jour",
    price: 2190,
  });
  // The steps that stay keep their identity in Rechop.
  expect(answer.choices[0]?.slots.slice(0, 3).map(({ id }) => id)).toEqual(
    [dessert, starter, main].map((slot) => slot?.id ?? "")
  );
});

test("a new set menu waits as a draft, then goes online", async () => {
  const [naan] = await find("naan");
  const { answer, status } = await send<DishSheet>(
    "POST",
    "/menus",
    form({
      menu: {
        amount: 990,
        description: "Un naan",
        name: "Menu étudiant",
        slots: [{ items: [{ ...naan, surcharge: 0 }], quantity: 1 }],
      },
      photo: PHOTO,
    })
  );
  expect(status).toBe(200);
  expect(answer).toMatchObject({ isMenu: true, status: "DRAFT" });
  expect(await publicDish("Menu étudiant")).toBeUndefined();
  await save(answer, { status: "PUBLISHED" });
  expect(await publicDish("Menu étudiant")).toMatchObject({ priceMin: 990 });
});

test("a set menu and its dishes go offline in the right order", async () => {
  const naan = await dishNamed("Naan à l’ail");
  const { answer, status } = await save(naan, { status: "DRAFT" });
  expect(status).toBe(409);
  expect(answer.messages.join(" ")).toContain("menus");
  expect(answer.messages.join(" ")).not.toContain("coffret");
});

test("the items of a menu are found by name, and only by a member", async () => {
  expect(await find("pichet rosé")).toMatchObject([
    { kind: "DISH", name: "Pichet de vin (25 cl rosé)", online: true },
  ]);
  expect((await find("samossa"))[0]?.photo).toEndWith("starters/1.webp");
  expect(await find("glace")).toMatchObject([
    { kind: "STOCK", name: "Boule de glace", photo: null },
  ]);
  const path = "/menus/articles?q=naan";
  expect((await send("GET", path, null, "")).status).toBe(401);
  expect((await send("GET", "/menus/articles?q=")).status).toBe(422);
});

test("a change made on an old version is refused, and says why", async () => {
  const dish = await dishNamed("Chicken 65");
  await save(dish, { description: "La première" });
  const { answer, status } = await save(dish, { description: "La seconde" });
  expect(status).toBe(409);
  expect(answer.code).toBe("VERSION_CONFLICT");
  expect(answer.messages[0]).toBeTruthy();
  expect((await dishNamed("Chicken 65")).description).toBe("La première");
});

test("two choices with the same name are refused with their own reason", async () => {
  const dish = await dishNamed("Badji");
  const { answer, status } = await save(dish, {
    added: {
      attributes: dish.attributes,
      choices: [{ amount: 900, values: [dish.choices[0]?.label ?? ""] }],
    },
  });
  expect(status).toBe(422);
  expect(answer.messages).toHaveLength(1);
});

test("the gallery takes, moves, captions and drops a photo", async () => {
  const before = (await office()).gallery;
  const body = form({ photo: PHOTO });
  body.set("version", String(before.version));
  const added = (await send<Gallery>("POST", "/galerie", body)).answer;
  expect(added.photos).toHaveLength(before.photos.length + 1);

  const ids = added.photos.map(({ id }) => id);
  const last = ids.at(-1) ?? "";
  const moved = (
    await send<Gallery>("PUT", "/galerie/ordre", {
      order: [last, ...ids.slice(0, -1)],
      version: added.version,
    })
  ).answer;
  expect(moved.photos[0]?.id).toBe(last);

  const captioned = (
    await send<Gallery>("PUT", `/galerie/${last}/legende`, {
      caption: " La salle ",
      version: moved.version,
    })
  ).answer;
  expect(captioned.photos[0]?.caption).toBe("La salle");
  const silent = (
    await send<Gallery>("PUT", `/galerie/${last}/legende`, {
      caption: "",
      version: captioned.version,
    })
  ).answer;
  expect(silent.photos[0]?.caption).toBe("");

  const { answer } = await send<Gallery>(
    "DELETE",
    `/galerie/${last}?version=${silent.version}`
  );
  expect(answer.photos).toEqual(before.photos);
});

test("the week is replaced whole, and the site shows the new one", async () => {
  const before = await opening();
  const week = {
    ...before.week,
    mon: [],
    tue: [
      { closes: "14:30", opens: "11:00" },
      { closes: "24:00", opens: "18:30" },
    ],
  };
  const { answer, status } = await changeHours(before, {
    hours: { timeZone: before.timeZone, week },
    version: before.version,
  });
  expect(status).toBe(200);
  expect(answer).toMatchObject({ version: before.version + 1, week });
  expect((await getPlace())?.hours.week).toEqual(week);
});

test("a closure is added, changed and deleted, and names the orders it leaves", async () => {
  const before = await opening();
  expect(before.missed).toEqual([]);
  const added = await changeHours(before, {
    exceptions: { create: [closure("2027-02-01", "2027-02-07")] },
    version: before.version,
  });
  expect(added.answer.missed).toEqual([
    { at: "vendredi 5 février à 12:30", number: 1042 },
  ]);
  const created = added.answer.exceptions.find(
    ({ label }) => label === "Travaux"
  );
  const changed = await changeHours(before, {
    exceptions: {
      update: [
        {
          ...closure("2027-02-01", "2027-02-07"),
          id: created?.id ?? "",
          label: null,
          ranges: [{ closes: "14:00", opens: "12:00" }],
        },
      ],
    },
    version: added.answer.version,
  });
  expect(changed.answer.missed).toEqual([]);
  expect((await getPlace())?.exceptions).toContainEqual({
    endsOn: "2027-02-07",
    id: created?.id ?? "",
    label: null,
    ranges: [{ closes: "14:00", opens: "12:00" }],
    startsOn: "2027-02-01",
  });
  const removed = await changeHours(before, {
    exceptions: { delete: [created?.id ?? ""] },
    version: changed.answer.version,
  });
  expect(removed.answer.exceptions).toEqual(before.exceptions);
});

test("a refused closure says why, and changes nothing", async () => {
  const before = await opening();
  const { version } = before;
  const taken = before.exceptions[0]?.startsOn ?? "";
  const answers = await Promise.all(
    [closure(taken), closure("2020-01-01"), closure("2099-02-02", "2099-02-01")]
      .map((exception) =>
        changeHours(before, { exceptions: { create: [exception] }, version })
      )
      .concat(
        changeHours(before, {
          exceptions: { create: [closure("2099-01-01")] },
          version: version - 1,
        })
      )
  );
  expect(
    answers.map(({ answer: { code, messages } }) => [code, messages[0]])
  ).toEqual([
    [
      "EXCEPTIONS_OVERLAP",
      "Deux dates spéciales de ce lieu couvrent le même jour : modifiez ou supprimez l’une des deux.",
    ],
    ["PATCH_REJECTED", "Ces dates sont déjà passées : vérifiez l’année."],
    ["EXCEPTION_DATES", "Le dernier jour est avant le premier."],
    ["VERSION_CONFLICT", expect.any(String)],
  ]);
  expect(await opening()).toEqual(before);
});

test("the hours are closed to strangers, and the rest of the place to all", async () => {
  const before = await opening();
  const { version } = before;
  const added = { exceptions: { create: [closure("2099-01-01")] }, version };
  expect((await changeHours(before, added, "")).status).toBe(401);
  await send("PATCH", `/horaires/${before.id}`, {
    address: null,
    exceptions: {},
    pickup: null,
    version,
  });
  expect(await opening()).toMatchObject({
    exceptions: before.exceptions,
    week: before.week,
  });
  expect((await getPlace())?.address).not.toBeNull();
});

test("signing out forgets the session", async () => {
  const response = await visit("/admin/sortir", signedIn, { method: "POST" });
  expect(response.headers.get("location")).toBe("/admin/connexion");
  expect(cookiesOf(response)).toBe("ic_session=");
});
