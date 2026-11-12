import { furinSync } from "@teyik0/furin";
import { Elysia } from "elysia";
import { galleryService } from "@/api/modules/gallery/service";
import { deferredJobs } from "@/api/modules/jobs";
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

export const adminGalleryRouter = new Elysia({
  name: "admin-gallery",
  prefix: "/admin/gallery",
})
  .use(deferredJobs)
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
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/gallery");
        invalidate("/api/admin/gallery");
        invalidate("/api/admin/gallery/collections");
        invalidate("/api/admin/gallery/media");
        invalidate("/api/admin/dashboard");
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        return galleryService.createCollection(tx, body);
      })
  )
  .post(
    "/",
    {
      body: GalleryEntryCreateSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/gallery");
        invalidate("/api/admin/gallery");
        invalidate("/api/admin/gallery/collections");
        invalidate("/api/admin/gallery/media");
        invalidate("/api/admin/dashboard");
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        return galleryService.createEntry(tx, body);
      })
  )
  .patch(
    "/reorder",
    {
      body: GalleryReorderSchema,
      onlyAdmin: true,
    },
    ({ body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/gallery");
        invalidate("/api/admin/gallery");
        invalidate("/api/admin/gallery/collections");
        invalidate("/api/admin/gallery/media");
        invalidate("/api/admin/dashboard");
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        return galleryService.reorder(tx, body.ids);
      })
  )
  .patch(
    "/:id",
    {
      body: GalleryEntryUpdateSchema,
      onlyAdmin: true,
      params: GalleryParamsSchema,
    },
    ({ params, body, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/gallery");
        invalidate("/api/admin/gallery");
        invalidate("/api/admin/gallery/collections");
        invalidate("/api/admin/gallery/media");
        invalidate("/api/admin/dashboard");
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        return galleryService.updateEntry(tx, params.id, body);
      })
  )
  .delete(
    "/:id",
    {
      drainJobs: true,
      onlyAdmin: true,
      params: GalleryParamsSchema,
    },
    ({ params, mutation, invalidate }) =>
      mutation((tx) => {
        invalidate("/api/gallery");
        invalidate("/api/admin/gallery");
        invalidate("/api/admin/gallery/collections");
        invalidate("/api/admin/gallery/media");
        invalidate("/api/admin/dashboard");
        invalidate("/api/menu");
        invalidate("/api/admin/menu");
        invalidate("/api/admin/menu/items/:id");
        invalidate("/api/content");
        return galleryService.deleteEntry(tx, params.id);
      })
  );
