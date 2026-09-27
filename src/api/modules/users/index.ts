import { Elysia } from "elysia";
import { userService } from "@/api/modules/users/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import {
  UserAdminUpdateSchema,
  UserBanUpdateSchema,
  UserCreateSchema,
  UserParamsSchema,
} from "./model";

/**
 * La gestion des comptes est réservée aux administrateurs.
 */
export const adminUsersRouter = new Elysia({
  name: "admin-users",
  prefix: "/api/admin/users",
})
  .use(betterAuthPlugin)
  .get("/", { onlyAdmin: true }, () => userService.list())
  .get(
    "/pending",
    {
      onlyAdmin: true,
    },
    () => userService.listPendingAccess()
  )
  .post(
    "/",
    {
      body: UserCreateSchema,
      onlyAdmin: true,
      sync: false,
    },
    ({ body }) => userService.create(body)
  )
  .patch(
    "/:id/admin",
    {
      body: UserAdminUpdateSchema,
      onlyAdmin: true,
      params: UserParamsSchema,
      sync: false,
    },
    ({ params, body, user: actor }) =>
      userService.setAdmin(params.id, body.isAdmin, actor.id)
  )
  .patch(
    "/:id/ban",
    {
      body: UserBanUpdateSchema,
      onlyAdmin: true,
      params: UserParamsSchema,
      sync: false,
    },
    ({ params, body, user: actor }) =>
      userService.setBanned(params.id, body.banned, body.reason, actor.id)
  )
  .delete(
    "/:id",
    { onlyAdmin: true, params: UserParamsSchema, sync: false },
    ({ params, user: actor }) => userService.remove(params.id, actor.id)
  );
