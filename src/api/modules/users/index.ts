import { Elysia } from "elysia";
import { userService } from "@/api/modules/users/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import {
  UserBanUpdateSchema,
  UserCreateSchema,
  UserParamsSchema,
  UserRoleUpdateSchema,
} from "./model";

/**
 * La gestion des comptes reste réservée aux administrateurs : la macro
 * `onlyUserAdmin` l'assure côté API et la même matrice garde les pages.
 */
export const adminUsersRouter = new Elysia({
  name: "admin-users",
  prefix: "/api/admin/users",
})
  .use(betterAuthPlugin)
  .get("/", { onlyUserAdmin: true }, () => userService.list())
  .get(
    "/pending",
    {
      onlyUserAdmin: true,
    },
    () => userService.listPendingAccess()
  )
  .post(
    "/",
    {
      body: UserCreateSchema,
      onlyUserAdmin: true,
      sync: false,
    },
    ({ body }) => userService.create(body)
  )
  .patch(
    "/:id/role",
    {
      body: UserRoleUpdateSchema,
      onlyUserAdmin: true,
      params: UserParamsSchema,
      sync: false,
    },
    ({ params, body, user: actor }) =>
      userService.setRole(params.id, body.role, actor.id)
  )
  .patch(
    "/:id/ban",
    {
      body: UserBanUpdateSchema,
      onlyUserAdmin: true,
      params: UserParamsSchema,
      sync: false,
    },
    ({ params, body, user: actor }) =>
      userService.setBanned(params.id, body.banned, body.reason, actor.id)
  )
  .delete(
    "/:id",
    { onlyUserAdmin: true, params: UserParamsSchema, sync: false },
    ({ params, user: actor }) => userService.remove(params.id, actor.id)
  );
