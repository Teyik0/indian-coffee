import { afterAll, beforeEach, expect, test } from "bun:test";
import {
  STUB_STORE_ID,
  startStub,
  stubBackOffice,
} from "../scripts/rechop-stub";
import type {
  DishSheet,
  Gallery,
  Office,
  Refusal,
} from "../src/admin/lib/model";
import type { DishChanges } from "../src/admin/lib/schemas";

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
const { getMenu } = await import("../src/lib/api");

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

async function office(): Promise<Office> {
  const session = await sessionOf(
    new Request(SITE, { headers: { cookie: signedIn } })
  );
  if (session.state !== "open") {
    throw new Error(session.state);
  }
  const { data } = await readOffice(session.rechop);
  if (!data) {
    throw new Error("Rechop refused");
  }
  return data;
}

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

test("signing out forgets the session", async () => {
  const response = await visit("/admin/sortir", signedIn, { method: "POST" });
  expect(response.headers.get("location")).toBe("/admin/connexion");
  expect(cookiesOf(response)).toBe("ic_session=");
});
