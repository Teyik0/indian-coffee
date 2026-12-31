import "@teyik0/furin/server-only";
import type { Data, RechopAdmin } from "@rechop/sdk/admin";
import { env } from "../../lib/env";
import { localNow } from "../../lib/opening-hours";
import type { Result } from "./catalog";
import type { Opening } from "./model";
import type { OpeningChanges } from "./schemas";

type Place = Data<"location">;

const TIME_ZONE = "Europe/Paris";
const CLOSED_WEEK = {
  fri: [],
  mon: [],
  sat: [],
  sun: [],
  thu: [],
  tue: [],
  wed: [],
};

/** Written here: a browser in another country would say another time. */
const pickupTime = (at: Date, timeZone: string) =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    month: "long",
    timeZone,
    weekday: "long",
  }).format(at);

function openingOf(place: Place): Opening {
  const timeZone = place.hours?.timeZone ?? TIME_ZONE;
  return {
    exceptions: place.exceptions
      .toSorted((a, b) => a.startsOn.localeCompare(b.startsOn))
      .map(({ label, ...exception }) => ({ ...exception, label: label ?? "" })),
    id: place.id,
    missed: place.missedPickups.map((order) => ({
      at: pickupTime(order.pickupAt, order.timeZone),
      number: order.number,
    })),
    published: place.hours !== null,
    timeZone,
    today: localNow(timeZone, new Date()).date,
    version: place.version,
    week: place.hours?.week ?? CLOSED_WEEK,
  };
}

/** The hours of the place the site shows. Null when the store has no place. */
export async function readOpening(
  rechop: RechopAdmin
): Promise<Result<Opening | null>> {
  const { data, error } = await rechop.locations.list();
  if (error) {
    return { data: null, error };
  }
  const places = data.filter(({ stores }) =>
    stores.includes(env.RECHOP_STORE_ID)
  );
  const place = places.find(({ hours }) => hours !== null) ?? places[0];
  return { data: place ? openingOf(place) : null, error: null };
}

export async function changeOpening(
  rechop: RechopAdmin,
  id: string,
  { version, ...changes }: OpeningChanges
): Promise<Result<Opening>> {
  const { data, error } = await rechop.locations.update(id, version, changes);
  return error ? { data: null, error } : { data: openingOf(data), error: null };
}
