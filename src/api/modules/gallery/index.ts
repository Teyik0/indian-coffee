import { furinSync } from "@teyik0/furin";
import { Elysia } from "elysia";
import { galleryService } from "@/api/modules/gallery/service";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { sync } from "@/sync";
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
  prefix: "/gallery",
}).get("/", { query: GalleryQuerySchema }, ({ query }) =>
  galleryService.getPage(query.page, query.collection, query.pageSize)
);

const invalidateGallery = { invalidate: { tags: ["gallery"] } } as const;

export const adminGalleryRouter = new Elysia({
  name: "admin-gallery",
  prefix: "/admin/gallery",
})
  .use(furinSync(sync))
  .use(betterAuthPlugin)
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
    ({ body, mutation }) =>
      mutation((tx) => galleryService.createCollection(tx, body))
  )
  .post(
    "/",
    {
      body: GalleryEntryCreateSchema,
      onlyAdmin: true,
      sync: invalidateGallery,
    },
    ({ body, mutation }) =>
      mutation((tx) => galleryService.createEntry(tx, body))
  )
  .patch(
    "/reorder",
    {
      body: GalleryReorderSchema,
      onlyAdmin: true,
      sync: invalidateGallery,
    },
    ({ body, mutation }) =>
      mutation((tx) => galleryService.reorder(tx, body.ids))
  )
  .patch(
    "/:id",
    {
      body: GalleryEntryUpdateSchema,
      onlyAdmin: true,
      params: GalleryParamsSchema,
      sync: invalidateGallery,
    },
    ({ params, body, mutation }) =>
      mutation((tx) => galleryService.updateEntry(tx, params.id, body))
  )
  .delete(
    "/:id",
    {
      onlyAdmin: true,
      params: GalleryParamsSchema,
      sync: invalidateGallery,
    },
    ({ params, mutation }) =>
      mutation((tx) => galleryService.deleteEntry(tx, params.id))
  );
