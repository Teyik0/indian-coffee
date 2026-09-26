import { Elysia } from "elysia";
import { menuService } from "@/api/modules/menu/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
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
  prefix: "/api/menu",
}).get(
  "/",
  {
    query: MenuQuerySchema,
  },
  ({ query }) => menuService.getPublic(query)
);

/** Toute mutation de la carte invalide le tag `menu` consommé par l'ISR public. */
const invalidateMenu = { invalidate: { tags: ["menu"] } } as const;

export const adminMenuRouter = new Elysia({
  name: "admin-menu",
  prefix: "/api/admin/menu",
})
  .use(betterAuthPlugin)
  // `getAdmin` et non `getPublic` : le back-office doit voir les plats masqués.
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
    ({ body }) => menuService.createCategory(body)
  )
  .patch(
    "/categories/:id",
    {
      body: MenuCategoryUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, body }) => menuService.updateCategory(params.id, body)
  )
  .delete(
    "/categories/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params }) => menuService.deleteCategory(params.id)
  )

  .post(
    "/sections",
    {
      body: MenuSectionCreateSchema,
      onlyAdmin: true,
      sync: invalidateMenu,
    },
    ({ body }) => menuService.createSection(body)
  )
  .patch(
    "/sections/:id",
    {
      body: MenuSectionUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, body }) => menuService.updateSection(params.id, body)
  )
  .delete(
    "/sections/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params }) => menuService.deleteSection(params.id)
  )

  .post(
    "/items",
    {
      body: MenuItemCreateSchema,
      onlyAdmin: true,
      sync: invalidateMenu,
    },
    ({ body }) => menuService.createItem(body)
  )
  .patch(
    "/items/:id",
    {
      body: MenuItemUpdateSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, body }) => menuService.updateItem(params.id, body)
  )
  .patch(
    "/items/:id/status",
    {
      body: UpdateMenuStatusSchema,
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    ({ params, body }) => menuService.updateStatus(params.id, body)
  )
  .delete(
    "/items/:id",
    {
      onlyAdmin: true,
      params: MenuParamsSchema,
      sync: invalidateMenu,
    },
    async ({ params }) => {
      const [row] = await menuService.deleteItems([params.id]);
      return row ?? { id: params.id };
    }
  )

  .patch(
    "/reorder",
    {
      body: MenuReorderSchema,
      onlyAdmin: true,
      sync: invalidateMenu,
    },
    ({ body }) => menuService.reorder(body)
  );
