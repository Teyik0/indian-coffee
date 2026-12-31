import "@teyik0/furin/server-only";
import type { RechopAdmin } from "@rechop/sdk/admin";
import { Elysia, t } from "elysia";
import type { Result } from "./catalog";
import {
  addDish,
  addMenu,
  addPhoto,
  captionPhoto,
  changeDish,
  changeStatus,
  orderPhotos,
  readDish,
  refusalOf,
  removePhoto,
} from "./catalog";
import { findItems } from "./composition";
import type { Refusal } from "./model";
import { MAX_NAME } from "./model";
import { changeOpening } from "./opening";
import {
  captionChange,
  dishChanges,
  galleryOrder,
  newDish,
  newMenu,
  openingChanges,
  statusChange,
} from "./schemas";
import {
  finishSignIn,
  isOurs,
  sessionOf,
  signOut,
  startSignIn,
} from "./session";

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;
const UNAVAILABLE = 503;

const refuse = (status: number, refusal: Refusal, headers?: Headers) =>
  Response.json(refusal, { headers, status });

/** Runs a call to Rechop in the name of the member, and answers with its result. */
async function asMember<Value>(
  request: Request,
  call: (rechop: RechopAdmin) => Promise<Result<Value>>
): Promise<Response> {
  if (request.method !== "GET" && !isOurs(request)) {
    return refuse(FORBIDDEN, {
      code: "FOREIGN_ORIGIN",
      messages: ["Cette demande ne vient pas du back-office."],
    });
  }
  const session = await sessionOf(request);
  if (session.state === "signed-out") {
    return refuse(UNAUTHORIZED, { code: "SIGN_IN_REQUIRED", messages: [] });
  }
  if (session.state === "unavailable") {
    return refuse(UNAVAILABLE, {
      code: "UNAVAILABLE",
      messages: [session.message],
    });
  }
  const headers = new Headers({ "cache-control": "private, no-store" });
  if (session.cookie) {
    // Sent whatever Rechop answers: the refresh token it replaces is dead.
    headers.set("set-cookie", session.cookie);
  }
  try {
    const { data, error } = await call(session.rechop);
    return error
      ? refuse(error.status || UNAVAILABLE, refusalOf(error), headers)
      : Response.json(data ?? {}, { headers });
  } catch (error) {
    console.error(error);
    return refuse(
      500,
      { code: "FAILED", messages: ["Le back-office a rencontré une erreur."] },
      headers
    );
  }
}

const byId = t.Object({ id: t.String({ format: "uuid" }) });
/** Rechop checks that it is an image: its type here would need one more package. */
const photo = t.File({ maxSize: "7m" });

const dishes = new Elysia({ name: "admin-dishes", prefix: "/admin/api/plats" })
  .post(
    "/",
    {
      body: t.Object({
        dish: t.ObjectString(newDish.properties),
        photo: t.Optional(photo),
      }),
    },
    ({ body, request }) =>
      asMember(request, (rechop) => addDish(rechop, body.dish, body.photo))
  )
  .get("/:id", { params: byId }, ({ params, request }) =>
    asMember(request, (rechop) => readDish(rechop, params.id))
  )
  .patch(
    "/:id",
    {
      body: t.Object({
        changes: t.ObjectString(dishChanges.properties),
        photo: t.Optional(photo),
      }),
      params: byId,
    },
    ({ body, params, request }) =>
      asMember(request, (rechop) =>
        changeDish(rechop, params.id, body.changes, body.photo)
      )
  )
  .put(
    "/:id/statut",
    { body: statusChange, params: byId },
    ({ body, params, request }) =>
      asMember(request, (rechop) => changeStatus(rechop, params.id, body))
  );

const menus = new Elysia({ name: "admin-menus", prefix: "/admin/api/menus" })
  .post(
    "/",
    {
      body: t.Object({
        menu: t.ObjectString(newMenu.properties),
        photo: t.Optional(photo),
      }),
    },
    ({ body, request }) =>
      asMember(request, (rechop) => addMenu(rechop, body.menu, body.photo))
  )
  .get(
    "/articles",
    { query: t.Object({ q: t.String({ maxLength: MAX_NAME, minLength: 1 }) }) },
    ({ query, request }) =>
      asMember(request, (rechop) => findItems(rechop, query.q))
  );

const gallery = new Elysia({
  name: "admin-gallery",
  prefix: "/admin/api/galerie",
})
  .post(
    "/",
    { body: t.Object({ photo, version: t.Numeric() }) },
    ({ body, request }) =>
      asMember(request, (rechop) => addPhoto(rechop, body.version, body.photo))
  )
  .put("/ordre", { body: galleryOrder }, ({ body, request }) =>
    asMember(request, (rechop) => orderPhotos(rechop, body.version, body.order))
  )
  .put(
    "/:id/legende",
    { body: captionChange, params: byId },
    ({ body, params, request }) =>
      asMember(request, (rechop) =>
        captionPhoto(rechop, body.version, params.id, body.caption)
      )
  )
  .delete(
    "/:id",
    { params: byId, query: t.Object({ version: t.Numeric() }) },
    ({ params, query, request }) =>
      asMember(request, (rechop) =>
        removePhoto(rechop, query.version, params.id)
      )
  );

const hours = new Elysia({ name: "admin-hours", prefix: "/admin/api/horaires" })
  // Changed whole or one exception at a time: Rechop checks them together.
  .patch(
    "/:id",
    { body: openingChanges, params: byId },
    ({ body, params, request }) =>
      asMember(request, (rechop) => changeOpening(rechop, params.id, body))
  );

/** The sign-in with Rechop, and every change the pages of the back-office make. */
export const adminRoutes = new Elysia({ name: "admin" })
  .get("/admin/entrer", startSignIn)
  .get("/admin/callback", ({ request }) => finishSignIn(request))
  .post("/admin/sortir", ({ request }) =>
    isOurs(request) ? signOut() : new Response(null, { status: FORBIDDEN })
  )
  .use(dishes)
  .use(menus)
  .use(gallery)
  .use(hours);
