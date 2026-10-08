import { furinSync } from "@teyik0/furin";
import { Elysia, ElysiaStatus, problem } from "elysia";
import { reservationService } from "@/api/modules/reservations/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";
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
  prefix: "/reservations",
})
  .use(furinSync(sync))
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
    ({ body, headers, request, status, mutation }) => {
      const { origin } = headers;
      if (origin && URL.parse(origin)?.origin !== new URL(request.url).origin) {
        return problem(403, {
          code: "INVALID_ORIGIN",
          detail: "Origine de la requête refusée.",
        });
      }
      return mutation(async (tx) => {
        const result = await reservationService.create(tx, body, {
          ip: headers["x-forwarded-for"]?.split(",")[0]?.trim() ?? "unknown",
        });
        return result instanceof ElysiaStatus ? result : status(201, result);
      });
    }
  );

export const adminReservationRouter = new Elysia({
  name: "admin-reservations",
  prefix: "/admin/reservations",
})
  .use(furinSync(sync))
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
    ({ params, body, user, mutation }) =>
      mutation((tx) =>
        reservationService.updateStatus(tx, params.id, body, {
          id: user.id,
          name: user.name,
        })
      )
  );
