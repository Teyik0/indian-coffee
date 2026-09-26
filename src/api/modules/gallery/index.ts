import { Elysia } from "elysia";
import { galleryService } from "@/api/modules/gallery/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import {
  GalleryAdminQuerySchema,
  GalleryCollectionSchema,
  GalleryEntryCreateSchema,
  GalleryEntryUpdateSchema,
  GalleryParamsSchema,
  GalleryQuerySchema,
  GalleryReorderSchema,
} from "./model";

export const galleryRouter = new Elysia({
  name: "gallery",
  prefix: "/api/gallery",
}).get("/", { query: GalleryQuerySchema }, ({ query }) =>
  galleryService.getPage(query.page, query.collection, query.pageSize)
);

const invalidateGallery = { invalidate: { tags: ["gallery"] } } as const;

export const adminGalleryRouter = new Elysia({
  name: "admin-gallery",
  prefix: "/api/admin/gallery",
})
  .use(betterAuthPlugin)
  // Paginé : la route précédente forçait la page 1 et rendait 28 des 40 images
  // inatteignables depuis le back-office.
  .get("/", { onlyAdmin: true, query: GalleryAdminQuerySchema }, ({ query }) =>
    galleryService.getAdminPage(query.page, query.pageSize, query.collection)
  )
  .get("/media", { onlyAdmin: true }, () => galleryService.listAvailableMedia())
  .get(
    "/collections",
    {
      onlyAdmin: true,
    },
    () => galleryService.listCollections()
  )
  .post(
    "/collections",
    {
      body: GalleryCollectionSchema,
      onlyAdmin: true,
      sync: invalidateGallery,
    },
    ({ body }) => galleryService.createCollection(body)
  )
  .post(
    "/",
    {
      body: GalleryEntryCreateSchema,
      onlyAdmin: true,
      sync: invalidateGallery,
    },
    ({ body }) => galleryService.createEntry(body)
  )
  .patch(
    "/reorder",
    {
      body: GalleryReorderSchema,
      onlyAdmin: true,
      sync: invalidateGallery,
    },
    ({ body }) => galleryService.reorder(body.ids)
  )
  .patch(
    "/:id",
    {
      body: GalleryEntryUpdateSchema,
      onlyAdmin: true,
      params: GalleryParamsSchema,
      sync: invalidateGallery,
    },
    ({ params, body }) => galleryService.updateEntry(params.id, body)
  )
  .delete(
    "/:id",
    {
      onlyAdmin: true,
      params: GalleryParamsSchema,
      sync: invalidateGallery,
    },
    ({ params }) => galleryService.deleteEntry(params.id)
  );
