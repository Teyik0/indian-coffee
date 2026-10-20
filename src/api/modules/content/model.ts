import { createSelectSchema } from "drizzle-orm/valibot";
import * as v from "valibot";
import { boundedInt, boundedString, IsoDate } from "@/api/lib/validation";
import { homeContent, siteSettings, specialHours } from "@/db/schema/content";
import { firstOverlappingService } from "@/lib/opening-hours-validation";
import { UuidSchema, VersionSchema } from "../shared";
import type { ResolvedDay } from "./opening-hours.service";

const UrlSchema = v.pipe(v.string(), v.url("Indiquez une URL valide."));
const OptionalUrlSchema = v.optional(v.union([UrlSchema, v.literal("")]));
const TimeSchema = v.pipe(
  v.string(),
  v.regex(/^\d{2}:\d{2}(:\d{2})?$/, "Utilisez le format HH:MM.")
);

export const SiteSettingsSchema = v.pick(
  createSelectSchema(siteSettings, {
    addressLine: boundedString(5, 160),
    city: boundedString(2, 80),
    email: v.pipe(v.string(), v.email("Indiquez une adresse email valide.")),
    facebookUrl: OptionalUrlSchema,
    instagramUrl: OptionalUrlSchema,
    mapUrl: UrlSchema,
    phone: boundedString(10, 30),
    postalCode: v.pipe(v.string(), v.regex(/^\d{5}$/)),
    reservationNotice: boundedString(10, 300),
    restaurantName: boundedString(2, 80),
    tagline: boundedString(10, 180),
    version: VersionSchema,
  }),
  [
    "addressLine",
    "city",
    "email",
    "facebookUrl",
    "instagramUrl",
    "mapUrl",
    "phone",
    "postalCode",
    "reservationNotice",
    "restaurantName",
    "tagline",
    "version",
  ]
);

export const HomeContentSchema = v.pick(
  createSelectSchema(homeContent, {
    eyebrow: boundedString(3, 80),
    heroIntro: boundedString(20, 400),
    heroMediaId: v.optional(v.union([UuidSchema, v.literal("")])),
    heroTitle: boundedString(5, 120),
    storyBody: boundedString(20, 1200),
    storyMediaId: v.optional(v.union([UuidSchema, v.literal("")])),
    storyTitle: boundedString(5, 120),
    version: VersionSchema,
  }),
  [
    "eyebrow",
    "heroIntro",
    "heroMediaId",
    "heroTitle",
    "storyBody",
    "storyMediaId",
    "storyTitle",
    "version",
  ]
);

export const ReservationSettingsSchema = v.pick(
  createSelectSchema(siteSettings, {
    bookingHorizonDays: boundedInt(1, 365),
    lastServiceMinutes: boundedInt(0, 180),
    leadTimeMinutes: boundedInt(0, 2880),
    maxCoversPerSlot: boundedInt(1, 500),
    maxPartySize: boundedInt(1, 100),
    slotMinutes: boundedInt(5, 120),
  }),
  [
    "bookingHorizonDays",
    "lastServiceMinutes",
    "leadTimeMinutes",
    "maxCoversPerSlot",
    "maxPartySize",
    "slotMinutes",
  ]
);

const HoursRangeSchema = v.pipe(
  v.object({
    closesAt: TimeSchema,
    label: v.optional(v.nullable(v.string())),
    opensAt: TimeSchema,
  }),
  v.check(
    (range) => range.opensAt < range.closesAt,
    "L’heure de fermeture doit suivre l’heure d’ouverture."
  )
);
const WeeklyDaySchema = v.pipe(
  v.object({
    dayOfWeek: boundedInt(1, 7),
    isClosed: v.boolean(),
    ranges: v.pipe(
      v.array(HoursRangeSchema),
      v.maxLength(3, "Trois services par jour au maximum.")
    ),
  }),
  v.check(
    (day) => firstOverlappingService(day.ranges) === null,
    "Les services doivent être dans l’ordre, sans chevauchement."
  )
);
export const WeeklyHoursSchema = v.object({
  days: v.pipe(
    v.array(WeeklyDaySchema),
    v.length(7, "La grille doit couvrir les sept jours.")
  ),
});
export const SpecialHoursSchema = v.pipe(
  v.object({
    day: IsoDate,
    kind: createSelectSchema(specialHours).entries.kind,
    label: v.optional(boundedString(0, 120)),
    ranges: v.pipe(
      v.array(HoursRangeSchema),
      v.maxLength(3, "Trois services par jour au maximum.")
    ),
  }),
  v.check(
    (input) =>
      input.kind === "CLOSED"
        ? input.ranges.length === 0
        : input.ranges.length > 0,
    "Une fermeture ne comporte aucun service ; une ouverture en exige au moins un."
  ),
  v.check(
    (input) => firstOverlappingService(input.ranges) === null,
    "Les services doivent être dans l’ordre, sans chevauchement."
  )
);
export const SpecialHoursParamsSchema = v.object({ id: UuidSchema });

export type SiteSettingsInput = v.InferOutput<typeof SiteSettingsSchema>;
export type HomeContentInput = v.InferOutput<typeof HomeContentSchema>;
export type ReservationSettingsInput = v.InferOutput<
  typeof ReservationSettingsSchema
>;
export type WeeklyHoursFormInput = v.InferOutput<typeof WeeklyHoursSchema>;
export type SpecialHoursInput = v.InferOutput<typeof SpecialHoursSchema>;

export interface OpenState {
  closesAt: string | null;
  exception: { label: string | null } | null;
  isOpen: boolean;
  nextOpensAt: string | null;
  nextOpensDay: string | null;

  todayClosesAt: string | null;
}

export type SiteContent = SiteSettingsInput & {
  id: string;
  hero: {
    eyebrow: string;
    title: string;
    intro: string;
  };
  story: {
    title: string;
    body: string;
  };

  homeVersion: number;

  hours: Array<{ day: string; value: string; isoDays: number[] }>;

  week: ResolvedDay[];
  openState: OpenState;
  todayIsoDay: number;
};
