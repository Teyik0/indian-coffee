import { furinSync } from "@teyik0/furin";
import { Elysia, ElysiaStatus, problem } from "elysia";
import { deferredJobs } from "@/api/modules/jobs";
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
  .use(deferredJobs)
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
      drainJobs: true,
    },
    ({ body, headers, request, status, mutation, invalidate }) => {
      const { origin } = headers;
      if (origin && URL.parse(origin)?.origin !== new URL(request.url).origin) {
        return problem(403, {
          code: "INVALID_ORIGIN",
          detail: "Origine de la requête refusée.",
        });
      }
      return mutation(async (tx) => {
        invalidate("/api/reservations/calendar");
        invalidate("/api/reservations/availability");
        invalidate("/api/admin/reservations");
        invalidate("/api/admin/reservations/today");
        invalidate("/api/admin/reservations/:id");
        invalidate("/api/admin/sidebar");
        invalidate("/api/admin/dashboard");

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
  .use(deferredJobs)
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
      drainJobs: true,
      onlyAdmin: true,
      params: ReservationParamsSchema,
    },
    ({ params, body, user, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/reservations/calendar");
        invalidate("/api/reservations/availability");
        invalidate("/api/admin/reservations");
        invalidate("/api/admin/reservations/today");
        invalidate("/api/admin/reservations/:id");
        invalidate("/api/admin/sidebar");
        invalidate("/api/admin/dashboard");
        return reservationService.updateStatus(tx, params.id, body, {
          id: user.id,
          name: user.name,
        });
      })
  );
