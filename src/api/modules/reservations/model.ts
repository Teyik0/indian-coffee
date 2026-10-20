import { createSelectSchema } from "drizzle-orm/valibot";
import * as v from "valibot";
import {
  boundedNumberInput,
  boundedString,
  IsoDate,
} from "@/api/lib/validation";
import {
  type reservationEvents,
  reservationStatus,
  type reservations,
} from "@/db/schema/reservations";
import { UuidSchema, VersionSchema } from "../shared";

export const ReservationCreateSchema = v.object({
  consent: v.pipe(
    v.boolean(),
    v.check(
      (value) => value === true,
      "Votre accord est nécessaire pour traiter la demande."
    )
  ),
  email: v.pipe(
    v.string(),
    v.trim(),
    v.email("Indiquez une adresse email valide.")
  ),
  fullName: boundedString(2, 100, {
    minimumMessage: "Indiquez votre nom.",
    trim: true,
  }),
  message: v.optional(boundedString(0, 1000), ""),
  occasion: v.optional(boundedString(0, 80), ""),
  partySize: boundedNumberInput(1, 100),
  phone: boundedString(10, 30, {
    minimumMessage: "Indiquez un numéro de téléphone.",
    trim: true,
  }),
  requestedDate: IsoDate,
  requestedTime: v.pipe(
    v.string(),
    v.regex(/^\d{2}:\d{2}$/, "Choisissez un horaire valide.")
  ),
  website: v.optional(v.string(), ""),
});
export const ReservationStatusSchema = createSelectSchema(reservationStatus);
export const ReservationStatusUpdateSchema = v.object({
  adminNote: v.optional(boundedString(0, 1000)),
  status: v.picklist(["CONFIRMED", "DECLINED", "CANCELLED"]),
  version: VersionSchema,
});
export const ReservationParamsSchema = v.object({ id: UuidSchema });

const NumericQuerySchema = boundedNumberInput(1, Number.MAX_SAFE_INTEGER);
const StatusQuerySchema = v.pipe(
  v.union([v.string(), v.array(v.string())]),
  v.transform((value) =>
    (Array.isArray(value) ? value : value.split(",")).filter(Boolean)
  ),
  v.check((values) =>
    values.every((value) =>
      ["PENDING", "CONFIRMED", "DECLINED", "CANCELLED"].includes(value)
    )
  ),
  v.transform(
    (values) => values as v.InferOutput<typeof ReservationStatusSchema>[]
  )
);
export const ReservationListQuerySchema = v.object({
  from: v.optional(IsoDate),
  order: v.optional(v.picklist(["asc", "desc"]), "desc"),
  page: v.optional(NumericQuerySchema, 1),
  pageSize: v.optional(NumericQuerySchema, 25),
  search: v.optional(boundedString(0, 120)),
  status: v.optional(StatusQuerySchema),
  to: v.optional(IsoDate),
});
export const AvailabilityQuerySchema = v.object({ date: IsoDate });
export const CalendarQuerySchema = v.object({
  days: v.optional(NumericQuerySchema, 60),
  from: v.optional(IsoDate),
});

export type ReservationCreateInput = v.InferOutput<
  typeof ReservationCreateSchema
>;
export type ReservationStatus = v.InferOutput<typeof ReservationStatusSchema>;
export type ReservationStatusUpdate = v.InferOutput<
  typeof ReservationStatusUpdateSchema
>;
export type ReservationListQuery = Partial<
  v.InferOutput<typeof ReservationListQuerySchema>
>;

export interface ReservationPublicResult {
  message: string;
  reservation: { id: string; reference: string; status: "PENDING" };
}
export type ReservationAdminView = typeof reservations.$inferSelect;
export type ReservationEventView = typeof reservationEvents.$inferSelect;

export interface ReservationSlot {
  isAvailable: boolean;
  remaining: number;
  time: string;
}

export interface ReservationServiceRange {
  closesAt: string;
  label: string | null;
  opensAt: string;
}

export interface ReservationAvailability {
  day: string;
  exception: { label: string | null } | null;
  isClosed: boolean;
  maxPartySize: number;
  reason: "OUT_OF_RANGE" | "CLOSED" | null;
  services: ReservationServiceRange[];
  slots: ReservationSlot[];
}
