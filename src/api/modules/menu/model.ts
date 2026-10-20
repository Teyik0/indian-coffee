import { createInsertSchema, createSelectSchema } from "drizzle-orm/valibot";
import * as v from "valibot";
import { boundedNumberInput, boundedString } from "@/api/lib/validation";
import {
  menuCategories,
  menuItemStatus,
  menuSections,
  spiceLevel,
} from "@/db/schema/menu";
import { UuidSchema, VersionSchema } from "../shared";

export const MenuStatusSchema = createSelectSchema(menuItemStatus);
export const SpiceLevelSchema = createSelectSchema(spiceLevel);

export const DIETARY_FLAGS = [
  "Végétarien",
  "Végétalien",
  "Sans gluten",
  "Sans lactose",
  "Halal",
  "Contient des fruits à coque",
] as const;

export const MenuQuerySchema = v.object({
  category: v.optional(v.string()),
  search: v.optional(v.string()),
});
export const UpdateMenuStatusSchema = v.object({
  status: MenuStatusSchema,
  version: VersionSchema,
});
export const MenuParamsSchema = v.object({ id: UuidSchema });

const SlugSchema = v.pipe(
  v.string(),
  v.trim(),
  v.minLength(2),
  v.maxLength(80),
  v.regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Utilisez des minuscules et des tirets."
  )
);
const OptionalMediaSchema = v.optional(v.union([UuidSchema, v.literal("")]));
const DescriptionSchema = v.optional(boundedString(0, 400), "");
const VisibleSchema = v.optional(v.boolean(), true);

export const MenuCategoryCreateSchema = v.pick(
  createInsertSchema(menuCategories, {
    description: DescriptionSchema,
    isVisible: VisibleSchema,
    mediaId: OptionalMediaSchema,
    name: boundedString(2, 80, { trim: true }),
    slug: SlugSchema,
  }),
  ["description", "isVisible", "mediaId", "name", "slug"]
);
export const MenuCategoryUpdateSchema = v.object({
  ...MenuCategoryCreateSchema.entries,
  version: VersionSchema,
});
export const MenuSectionCreateSchema = v.pick(
  createInsertSchema(menuSections, {
    description: DescriptionSchema,
    isVisible: VisibleSchema,
    name: boundedString(2, 80, { trim: true }),
  }),
  ["categoryId", "description", "isVisible", "name"]
);
export const MenuSectionUpdateSchema = v.object({
  description: DescriptionSchema,
  isVisible: VisibleSchema,
  name: boundedString(2, 80, { trim: true }),
  version: VersionSchema,
});

const VariantSchema = v.object({
  detail: v.optional(v.nullable(boundedString(0, 160))),
  id: v.optional(UuidSchema),
  label: v.optional(v.nullable(boundedString(0, 60))),
  priceCents: boundedNumberInput(0, 100_000, {
    maximum: "Vérifiez ce prix.",
    minimum: "Le prix ne peut pas être négatif.",
  }),
});
const VariantsSchema = v.pipe(
  v.array(VariantSchema),
  v.minLength(1, "Renseignez au moins un prix."),
  v.maxLength(12)
);
const DietaryFlagsSchema = v.optional(v.array(boundedString(0, 60)), []);
const ItemFields = {
  description: v.optional(boundedString(0, 600), ""),
  dietaryFlags: DietaryFlagsSchema,
  featured: v.optional(v.boolean(), false),
  mediaId: OptionalMediaSchema,
  name: boundedString(2, 120, { trim: true }),
  spiceLevel: v.optional(v.nullable(SpiceLevelSchema)),
  variants: VariantsSchema,
};
export const MenuItemCreateSchema = v.object({
  ...ItemFields,
  sectionId: UuidSchema,
  status: v.optional(MenuStatusSchema, "AVAILABLE"),
});
export const MenuItemUpdateSchema = v.object({
  ...ItemFields,
  status: MenuStatusSchema,
  version: VersionSchema,
});
export const MenuReorderSchema = v.object({
  ids: v.pipe(v.array(UuidSchema), v.minLength(1), v.maxLength(500)),
  scope: v.picklist(["categories", "sections", "items"]),
});

export type MenuStatus = v.InferOutput<typeof MenuStatusSchema>;
export type SpiceLevel = v.InferOutput<typeof SpiceLevelSchema>;
export type MenuQuery = v.InferOutput<typeof MenuQuerySchema>;
export type UpdateMenuStatus = v.InferOutput<typeof UpdateMenuStatusSchema>;
export type MenuCategoryCreate = v.InferOutput<typeof MenuCategoryCreateSchema>;
export type MenuCategoryUpdate = v.InferOutput<typeof MenuCategoryUpdateSchema>;
export type MenuSectionCreate = v.InferOutput<typeof MenuSectionCreateSchema>;
export type MenuSectionUpdate = v.InferOutput<typeof MenuSectionUpdateSchema>;
export type MenuItemCreate = v.InferOutput<typeof MenuItemCreateSchema>;
export type MenuItemUpdate = v.InferOutput<typeof MenuItemUpdateSchema>;
export type MenuReorder = v.InferOutput<typeof MenuReorderSchema>;

export interface MenuVariantView {
  detail: string | null;
  id: string;
  label: string | null;
  priceCents: number;
}

export interface MenuMediaView {
  alt: string;
  id: string;
  largeUrl: string;
  largeWidth: number;
  mediumHeight: number;
  mediumUrl: string;
  mediumWidth: number;
  placeholder: string | null;
  thumbUrl: string;
  thumbWidth: number;
}

export interface MenuItemView {
  description: string;
  dietaryFlags: string[];
  featured: boolean;
  id: string;
  media: MenuMediaView | null;
  name: string;
  sortOrder: number;
  spiceLevel: SpiceLevel | null;
  status: MenuStatus;
  variants: MenuVariantView[];
  version: number;
}

export interface MenuSectionView {
  description: string;
  id: string;
  isVisible: boolean;
  items: MenuItemView[];
  name: string;
  sortOrder: number;
  version: number;
}

export interface MenuCategoryView {
  description: string;
  id: string;
  isVisible: boolean;
  name: string;
  sections: MenuSectionView[];
  slug: string;
  sortOrder: number;
  version: number;
}
