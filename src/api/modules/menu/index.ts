import { furinSync } from "@teyik0/furin";
import { Elysia } from "elysia";
import { menuService } from "@/api/modules/menu/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";
import {
  MenuCategoryCreateSchema,
  MenuCategoryUpdateSchema,
  MenuItemCreateSchema,
  MenuItemUpdateSchema,
  MenuParamsSchema,
  MenuQuerySchema,
  MenuReorderSchema,
  MenuSectionCreateSchema,
  MenuSectionUpdateSchema,
  UpdateMenuStatusSchema,
} from "./model";

export const publicMenuRouter = new Elysia({
  name: "public-menu",
  prefix: "/menu",
}).get(
  "/",
  {
    query: MenuQuerySchema,
  },
  ({ query }) => menuService.getPublic(query)
);

export const adminMenuRouter = new Elysia({
  name: "admin-menu",
  prefix: "/admin/menu",
})
  .use(furinSync(sync))
  .use(betterAuthPlugin)

  .get("/", { onlyAdmin: true }, () => menuService.getAdmin())

  .get(
    "/items/:id",
    { onlyAdmin: true, params: MenuParamsSchema },
    ({ params }) => menuService.getAdminItem(params.id)
  )

  .post(
    "/categories",
    {
      body: MenuCategoryCreateSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.createCategory(tx, body);
      })
  )
  .patch(
    "/categories/:id",
    {
      body: MenuCategoryUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
    },
    ({ params, body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.updateCategory(tx, params.id, body);
      })
  )
  .delete(
    "/categories/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
    },
    ({ params, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.deleteCategory(tx, params.id);
      })
  )

  .post(
    "/sections",
    {
      body: MenuSectionCreateSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.createSection(tx, body);
      })
  )
  .patch(
    "/sections/:id",
    {
      body: MenuSectionUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
    },
    ({ params, body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.updateSection(tx, params.id, body);
      })
  )
  .delete(
    "/sections/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
    },
    ({ params, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.deleteSection(tx, params.id);
      })
  )

  .post(
    "/items",
    {
      body: MenuItemCreateSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.createItem(tx, body);
      })
  )
  .patch(
    "/items/:id",
    {
      body: MenuItemUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
    },
    ({ params, body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.updateItem(tx, params.id, body);
      })
  )
  .patch(
    "/items/:id/status",
    {
      body: UpdateMenuStatusSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
    },
    ({ params, body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.updateStatus(tx, params.id, body);
      })
  )
  .delete(
    "/items/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
    },
    ({ params, mutation, invalidate }) =>
      mutation(async (tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");

        const [row] = await menuService.deleteItems(tx, [params.id]);
        return row ?? { id: params.id };
      })
  )

  .patch(
    "/reorder",
    {
      body: MenuReorderSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/admin/dashboard");
        invalidate("/api/admin/dashboard/unavailable");
        return menuService.reorder(tx, body);
      })
  );
