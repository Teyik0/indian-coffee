import { createInsertSchema, createSelectSchema } from "drizzle-orm/valibot";
import * as v from "valibot";
import { boundedNumberInput, boundedString } from "@/api/lib/validation";
import { galleryCollections, galleryEntries } from "@/db/schema/gallery";
import { UuidSchema } from "../shared";

const PageSchema = v.optional(
  boundedNumberInput(1, Number.MAX_SAFE_INTEGER),
  1
);
export const GalleryQuerySchema = v.object({
  collection: v.optional(v.string()),
  page: PageSchema,
  pageSize: v.optional(boundedNumberInput(1, 96)),
});
export const GalleryAdminQuerySchema = v.object({
  collection: v.optional(v.string()),
  page: PageSchema,
  pageSize: v.optional(boundedNumberInput(1, 96), 24),
});
export const GalleryEntryUpdateSchema = v.object({
  ...v.pick(createSelectSchema(galleryEntries), ["isVisible"]).entries,
  alt: boundedString(3, 200, {
    minimumMessage: "Décrivez la photo pour les lecteurs d’écran.",
    trim: true,
  }),
  caption: v.optional(boundedString(0, 200), ""),
  collectionId: v.optional(UuidSchema),
});
export const GalleryEntryCreateSchema = v.object({
  ...v.pick(createInsertSchema(galleryEntries), ["mediaId"]).entries,
  caption: v.optional(boundedString(0, 200), ""),
  collectionSlug: v.optional(v.string(), "restaurant"),
});
export const GalleryReorderSchema = v.object({
  ids: v.pipe(v.array(UuidSchema), v.minLength(1), v.maxLength(500)),
});
export const GalleryCollectionSchema = v.pick(
  createInsertSchema(galleryCollections, {
    description: v.optional(boundedString(0, 300), ""),
    isVisible: v.optional(v.boolean(), true),
    name: boundedString(2, 80, { trim: true }),
    slug: v.pipe(
      v.string(),
      v.trim(),
      v.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Minuscules et tirets uniquement.")
    ),
  }),
  ["description", "isVisible", "name", "slug"]
);
export const GalleryParamsSchema = v.object({ id: UuidSchema });

export type GalleryEntryUpdate = v.InferOutput<typeof GalleryEntryUpdateSchema>;
export type GalleryEntryCreate = v.InferOutput<typeof GalleryEntryCreateSchema>;
export type GalleryCollectionInput = v.InferOutput<
  typeof GalleryCollectionSchema
>;

export interface GalleryImage {
  alt: string;
  caption: string;
  height: number;
  id: string;

  placeholder: string | null;
  src: string;
  srcSet: string;
  width: number;
}

export type GalleryAdminEntry = GalleryImage & {
  mediaId: string;
  collectionId: string;
  collectionSlug: string;
  sortOrder: number;
  isVisible: boolean;
  thumbUrl: string;
  createdAt: Date;
};
