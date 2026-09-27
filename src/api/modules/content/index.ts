import { Elysia } from "elysia";
import { openingHoursService } from "@/api/modules/content/opening-hours.service";
import { contentService } from "@/api/modules/content/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import {
  HomeContentSchema,
  ReservationSettingsSchema,
  SiteSettingsSchema,
  SpecialHoursParamsSchema,
  SpecialHoursSchema,
  WeeklyHoursSchema,
} from "./model";

const invalidateContent = { invalidate: { tags: ["content"] } } as const;

export const contentRouter = new Elysia({
  name: "content",
  prefix: "/admin/content",
})
  .use(betterAuthPlugin)
  .patch(
    "/settings",
    {
      body: SiteSettingsSchema,
      onlyAdmin: true,
      sync: invalidateContent,
    },
    ({ body }) => contentService.updateSettings(body)
  )
  .patch(
    "/home",
    {
      body: HomeContentSchema,
      onlyAdmin: true,
      sync: invalidateContent,
    },
    ({ body }) => contentService.updateHome(body)
  )
  .patch(
    "/reservation-settings",
    {
      body: ReservationSettingsSchema,
      onlyAdmin: true,
      sync: invalidateContent,
    },
    ({ body }) => contentService.updateReservationSettings(body)
  )
  .put(
    "/hours",
    { body: WeeklyHoursSchema, onlyAdmin: true, sync: invalidateContent },
    ({ body }) =>
      openingHoursService.replaceWeek(
        body.days.map((day) => ({
          dayOfWeek: day.dayOfWeek,
          isClosed: day.isClosed,
          ranges: day.ranges,
        }))
      )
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
    { body: SpecialHoursSchema, onlyAdmin: true, sync: invalidateContent },
    ({ body }) => openingHoursService.upsertException(body)
  )
  .delete(
    "/special-hours/:id",
    {
      onlyAdmin: true,
      params: SpecialHoursParamsSchema,
      sync: invalidateContent,
    },
    ({ params }) => openingHoursService.deleteException(params.id)
  );
