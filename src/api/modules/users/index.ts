import { furinSync } from "@teyik0/furin";
import { Elysia } from "elysia";
import { userService } from "@/api/modules/users/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";
import {
  UserAdminUpdateSchema,
  UserBanUpdateSchema,
  UserCreateSchema,
  UserParamsSchema,
} from "./model";

export const adminUsersRouter = new Elysia({
  name: "admin-users",
  prefix: "/admin/users",
})
  .use(furinSync(sync))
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
      idempotent: false,
    },
    ({ body, request, invalidate }) => {
      invalidate("/api/admin/users");
      invalidate("/api/admin/users/pending");
      return userService.create(body, request.headers);
    }
  )
  .patch(
    "/:id/admin",
    {
      body: UserAdminUpdateSchema,
      onlyAdmin: true,
      params: UserParamsSchema,
      idempotent: false,
    },
    ({ params, body, request, invalidate }) => {
      invalidate("/api/admin/users");
      invalidate("/api/admin/users/pending");
      invalidate("/api/admin/session");
      invalidate("/api/admin/sidebar");
      return userService.setAdmin(params.id, body.isAdmin, request.headers);
    }
  )
  .patch(
    "/:id/ban",
    {
      body: UserBanUpdateSchema,
      onlyAdmin: true,
      params: UserParamsSchema,
      idempotent: false,
    },
    ({ params, body, request, invalidate }) => {
      invalidate("/api/admin/users");
      invalidate("/api/admin/users/pending");
      invalidate("/api/admin/session");
      invalidate("/api/admin/sidebar");
      return userService.setBanned(
        params.id,
        body.banned,
        body.reason,
        request.headers
      );
    }
  )
  .delete(
    "/:id",
    { onlyAdmin: true, params: UserParamsSchema, idempotent: false },
    ({ params, request, invalidate }) => {
      invalidate("/api/admin/users");
      invalidate("/api/admin/users/pending");
      invalidate("/api/admin/session");
      invalidate("/api/admin/sidebar");
      return userService.remove(params.id, request.headers);
    }
  );
