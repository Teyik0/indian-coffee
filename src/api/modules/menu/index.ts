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

const invalidateMenu = { invalidate: { tags: ["menu"] } } as const;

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
      sync: invalidateMenu,
    },
    ({ body, mutation }) =>
      mutation((tx) => menuService.createCategory(tx, body))
  )
  .patch(
    "/categories/:id",
    {
      body: MenuCategoryUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, body, mutation }) =>
      mutation((tx) => menuService.updateCategory(tx, params.id, body))
  )
  .delete(
    "/categories/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, mutation }) =>
      mutation((tx) => menuService.deleteCategory(tx, params.id))
  )

  .post(
    "/sections",
    {
      body: MenuSectionCreateSchema,
      onlyAdmin: true,
      sync: invalidateMenu,
    },
    ({ body, mutation }) =>
      mutation((tx) => menuService.createSection(tx, body))
  )
  .patch(
    "/sections/:id",
    {
      body: MenuSectionUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, body, mutation }) =>
      mutation((tx) => menuService.updateSection(tx, params.id, body))
  )
  .delete(
    "/sections/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, mutation }) =>
      mutation((tx) => menuService.deleteSection(tx, params.id))
  )

  .post(
    "/items",
    {
      body: MenuItemCreateSchema,
      onlyAdmin: true,
      sync: invalidateMenu,
    },
    ({ body, mutation }) => mutation((tx) => menuService.createItem(tx, body))
  )
  .patch(
    "/items/:id",
    {
      body: MenuItemUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, body, mutation }) =>
      mutation((tx) => menuService.updateItem(tx, params.id, body))
  )
  .patch(
    "/items/:id/status",
    {
      body: UpdateMenuStatusSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, body, mutation }) =>
      mutation((tx) => menuService.updateStatus(tx, params.id, body))
  )
  .delete(
    "/items/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, mutation }) =>
      mutation(async (tx) => {
        const [row] = await menuService.deleteItems(tx, [params.id]);
        return row ?? { id: params.id };
      })
  )

  .patch(
    "/reorder",
    {
      body: MenuReorderSchema,
      onlyAdmin: true,
      sync: invalidateMenu,
    },
    ({ body, mutation }) => mutation((tx) => menuService.reorder(tx, body))
  );
