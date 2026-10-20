import { furinSync } from "@teyik0/furin";
import { Elysia } from "elysia";
import { openingHoursService } from "@/api/modules/content/opening-hours.service";
import { contentService } from "@/api/modules/content/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";
import {
  HomeContentSchema,
  ReservationSettingsSchema,
  SiteSettingsSchema,
  SpecialHoursParamsSchema,
  SpecialHoursSchema,
  WeeklyHoursSchema,
} from "./model";

export const contentRouter = new Elysia({
  name: "content",
  prefix: "/content",
})
  .use(furinSync(sync))
  .use(betterAuthPlugin)
  .get("/", () => contentService.get())
  .patch(
    "/settings",
    {
      body: SiteSettingsSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/content");
        invalidate("/api/content/special-hours");
        invalidate("/api/reservations/calendar");
        invalidate("/api/reservations/availability");
        invalidate("/api/admin/dashboard");
        return contentService.updateSettings(tx, body);
      })
  )
  .patch(
    "/home",
    {
      body: HomeContentSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/content");
        invalidate("/api/content/special-hours");
        invalidate("/api/reservations/calendar");
        invalidate("/api/reservations/availability");
        invalidate("/api/admin/dashboard");
        return contentService.updateHome(tx, body);
      })
  )
  .patch(
    "/reservation-settings",
    {
      body: ReservationSettingsSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/content");
        invalidate("/api/content/special-hours");
        invalidate("/api/reservations/calendar");
        invalidate("/api/reservations/availability");
        invalidate("/api/admin/dashboard");
        return contentService.updateReservationSettings(tx, body);
      })
  )
  .put(
    "/hours",
    { body: WeeklyHoursSchema, onlyAdmin: true },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/content");
        invalidate("/api/content/special-hours");
        invalidate("/api/reservations/calendar");
        invalidate("/api/reservations/availability");
        invalidate("/api/admin/dashboard");
        return openingHoursService.replaceWeek(
          tx,
          body.days.map((day) => ({
            dayOfWeek: day.dayOfWeek,
            isClosed: day.isClosed,
            ranges: day.ranges,
          }))
        );
      })
  )
  .get(
    "/special-hours",
    {
      onlyAdmin: true,
    },
    () => openingHoursService.getUpcomingExceptions()
  )
  .put(
    "/special-hours",
    { body: SpecialHoursSchema, onlyAdmin: true },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/content");
        invalidate("/api/content/special-hours");
        invalidate("/api/reservations/calendar");
        invalidate("/api/reservations/availability");
        invalidate("/api/admin/dashboard");
        return openingHoursService.upsertException(tx, body);
      })
  )
  .delete(
    "/special-hours/:id",
    {
      onlyAdmin: true,
      params: SpecialHoursParamsSchema,
    },
    ({ params, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/content");
        invalidate("/api/content/special-hours");
        invalidate("/api/reservations/calendar");
        invalidate("/api/reservations/availability");
        invalidate("/api/admin/dashboard");
        return openingHoursService.deleteException(tx, params.id);
      })
  );
