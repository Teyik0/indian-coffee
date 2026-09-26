import { Elysia } from "elysia";
import { reservationService } from "@/api/modules/reservations/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import {
  AvailabilityQuerySchema,
  CalendarQuerySchema,
  ReservationCreateSchema,
  ReservationListQuerySchema,
  ReservationParamsSchema,
  ReservationStatusUpdateSchema,
} from "./model";

export const publicReservationRouter = new Elysia({
  name: "public-reservations",
  prefix: "/api/reservations",
})
  // Le formulaire interroge ces deux routes pour griser les jours fermés et
  // proposer des créneaux réels au lieu d'un champ heure libre.
  .get("/calendar", { query: CalendarQuerySchema }, ({ query }) =>
    reservationService.getCalendar(query.from, query.days)
  )
  .get("/availability", { query: AvailabilityQuerySchema }, ({ query }) =>
    reservationService.getAvailability(query.date)
  )
  .post(
    "/",
    {
      body: ReservationCreateSchema,
      sync: { invalidate: { tags: ["reservations"] } },
    },
    async ({ body, headers, request, set, status }) => {
      const { origin } = headers;
      if (origin && URL.parse(origin)?.origin !== new URL(request.url).origin) {
        return status(403, {
          code: "INVALID_ORIGIN",
          message: "Origine de la requête refusée.",
        });
      }
      const result = await reservationService.create(body, {
        idempotencyKey: headers["idempotency-key"] ?? crypto.randomUUID(),
        ip: headers["x-forwarded-for"]?.split(",")[0]?.trim() ?? "unknown",
      });
      set.status = 201;
      return result;
    }
  );

export const adminReservationRouter = new Elysia({
  name: "admin-reservations",
  prefix: "/api/admin/reservations",
})
  .use(betterAuthPlugin)
  .get(
    "/",
    {
      onlyAdmin: true,
      query: ReservationListQuerySchema,
    },
    ({ query }) => reservationService.list(query)
  )
  .get("/today", { onlyAdmin: true }, () => reservationService.listForDay())
  .get(
    "/:id",
    {
      onlyAdmin: true,
      params: ReservationParamsSchema,
    },
    ({ params }) => reservationService.getById(params.id)
  )
  .patch(
    "/:id/status",
    {
      body: ReservationStatusUpdateSchema,
      onlyAdmin: true,
      params: ReservationParamsSchema,
      sync: { invalidate: { tags: ["reservations"] } },
    },
    ({ params, body, user }) =>
      reservationService.updateStatus(params.id, body, {
        id: user.id,
        name: user.name,
      })
  );
