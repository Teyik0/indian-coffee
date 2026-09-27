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
    ({ body, request }) => userService.create(body, request.headers)
  )
  .patch(
    "/:id/admin",
    {
      body: UserAdminUpdateSchema,
      onlyAdmin: true,
      params: UserParamsSchema,
      sync: false,
    },
    ({ params, body, request }) =>
      userService.setAdmin(params.id, body.isAdmin, request.headers)
  )
  .patch(
    "/:id/ban",
    {
      body: UserBanUpdateSchema,
      onlyAdmin: true,
      params: UserParamsSchema,
      sync: false,
    },
    ({ params, body, request }) =>
      userService.setBanned(
        params.id,
        body.banned,
        body.reason,
        request.headers
      )
  )
  .delete(
    "/:id",
    { onlyAdmin: true, params: UserParamsSchema, sync: false },
    ({ params, request }) => userService.remove(params.id, request.headers)
  );
