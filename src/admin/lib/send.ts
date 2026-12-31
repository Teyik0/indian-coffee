import type {
  DishSheet,
  FoundItems,
  Gallery,
  Opening,
  Refusal,
  Status,
} from "./model";
import type { DishChanges, NewDish, NewMenu, OpeningChanges } from "./schemas";

/** What the pages ask the routes of the back-office. It never throws. */

const UNAUTHORIZED = 401;
const SIGN_IN = "/admin/connexion?motif=SIGN_IN_ENDED";

export type Reply<Value> =
  | { refusal: null; value: Value }
  | { refusal: Refusal; value: null };

export const refusedWith = (code: string, message: string) => ({
  refusal: { code, messages: [message] },
  value: null,
});

const explains = (answer: unknown): answer is Refusal =>
  typeof answer === "object" &&
  answer !== null &&
  "code" in answer &&
  "messages" in answer;

async function send<Value>(
  method: "DELETE" | "GET" | "PATCH" | "POST" | "PUT",
  path: string,
  body?: FormData | object
): Promise<Reply<Value>> {
  const isForm = body instanceof FormData;
  try {
    const response = await fetch(`/admin/api${path}`, {
      body: isForm ? body : JSON.stringify(body),
      headers:
        body && !isForm ? { "content-type": "application/json" } : undefined,
      method,
    });
    if (response.status === UNAUTHORIZED) {
      location.assign(SIGN_IN);
      return refusedWith("SIGN_IN_REQUIRED", "Votre session est terminée.");
    }
    const answer: unknown = await response.json();
    if (response.ok) {
      return { refusal: null, value: answer as Value };
    }
    return explains(answer)
      ? { refusal: answer, value: null }
      : refusedWith("INVALID", "Vérifiez les champs, puis recommencez.");
  } catch {
    return refusedWith(
      "OFFLINE",
      "Le back-office ne répond pas. Vérifiez votre connexion, puis recommencez."
    );
  }
}

function form(name: string, value: object, photo: File | null) {
  const body = new FormData();
  body.set(name, JSON.stringify(value));
  if (photo) {
    body.set("photo", photo);
  }
  return body;
}

export const readDish = (id: string) => send<DishSheet>("GET", `/plats/${id}`);

export const addDish = (dish: NewDish, photo: File | null) =>
  send<DishSheet>("POST", "/plats", form("dish", dish, photo));

export const addMenu = (menu: NewMenu, photo: File | null) =>
  send<DishSheet>("POST", "/menus", form("menu", menu, photo));

export const findItems = (search: string) =>
  send<FoundItems>(
    "GET",
    `/menus/articles?${new URLSearchParams({ q: search })}`
  );

export const saveDish = (
  id: string,
  changes: DishChanges,
  photo: File | null
) => send<DishSheet>("PATCH", `/plats/${id}`, form("changes", changes, photo));

export const saveStatus = (id: string, status: Status, version: number) =>
  send<DishSheet>("PUT", `/plats/${id}/statut`, { status, version });

export function addPhoto(photo: File, version: number) {
  const body = new FormData();
  body.set("photo", photo);
  body.set("version", String(version));
  return send<Gallery>("POST", "/galerie", body);
}

export const orderPhotos = (order: string[], version: number) =>
  send<Gallery>("PUT", "/galerie/ordre", { order, version });

export const captionPhoto = (id: string, caption: string, version: number) =>
  send<Gallery>("PUT", `/galerie/${id}/legende`, { caption, version });

export const removePhoto = (id: string, version: number) =>
  send<Gallery>("DELETE", `/galerie/${id}?version=${version}`);

export const saveOpening = (id: string, changes: OpeningChanges) =>
  send<Opening>("PATCH", `/horaires/${id}`, changes);
