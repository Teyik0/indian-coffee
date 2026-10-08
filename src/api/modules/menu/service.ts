import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { problem } from "elysia";
import { type DatabaseTransaction, db } from "@/api/lib/db";
import { mediaAssets } from "@/db/schema/media";
import {
  menuCategories,
  menuItems,
  menuItemVariants,
  menuSections,
} from "@/db/schema/menu";
import type {
  MenuCategoryCreate,
  MenuCategoryUpdate,
  MenuCategoryView,
  MenuItemCreate,
  MenuItemUpdate,
  MenuItemView,
  MenuMediaView,
  MenuQuery,
  MenuReorder,
  MenuSectionCreate,
  MenuSectionUpdate,
  UpdateMenuStatus,
} from "./model";

type Scope = "public" | "admin";

function filterMenu(categories: MenuCategoryView[], query: MenuQuery) {
  const search = query.search?.trim().toLocaleLowerCase("fr-FR");
  return categories.flatMap((category) => {
    if (query.category && category.slug !== query.category) {
      return [];
    }
    const sections = category.sections.flatMap((section) => {
      const items = section.items.filter((item) => {
        if (item.status === "HIDDEN") {
          return false;
        }
        if (!search) {
          return true;
        }
        return `${item.name} ${item.description}`
          .toLocaleLowerCase("fr-FR")
          .includes(search);
      });
      return items.length > 0 ? [{ ...section, items }] : [];
    });
    return sections.length > 0 ? [{ ...category, sections }] : [];
  });
}

function toMediaView(row: {
  mediaId: string | null;
  mediaAlt: string | null;
  mediaPlaceholder: string | null;
  thumbUrl: string | null;
  thumbWidth: number | null;
  mediumUrl: string | null;
  mediumWidth: number | null;
  mediumHeight: number | null;
  largeUrl: string | null;
  largeWidth: number | null;
}): MenuMediaView | null {
  if (!(row.mediaId && row.mediumUrl)) {
    return null;
  }
  return {
    alt: row.mediaAlt ?? "",
    id: row.mediaId,
    largeUrl: row.largeUrl ?? row.mediumUrl,
    largeWidth: row.largeWidth ?? 1440,
    mediumHeight: row.mediumHeight ?? 512,
    mediumUrl: row.mediumUrl,
    mediumWidth: row.mediumWidth ?? 768,
    placeholder: row.mediaPlaceholder,
    thumbUrl: row.thumbUrl ?? row.mediumUrl,
    thumbWidth: row.thumbWidth ?? 320,
  };
}

async function readMenu(scope: Scope): Promise<MenuCategoryView[]> {
  const [categories, sections, items, variants] = await Promise.all([
    scope === "admin"
      ? db
          .select()
          .from(menuCategories)
          .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.name))
      : db
          .select()
          .from(menuCategories)
          .where(eq(menuCategories.isVisible, true))
          .orderBy(asc(menuCategories.sortOrder)),
    scope === "admin"
      ? db.select().from(menuSections).orderBy(asc(menuSections.sortOrder))
      : db
          .select()
          .from(menuSections)
          .where(eq(menuSections.isVisible, true))
          .orderBy(asc(menuSections.sortOrder)),
    db
      .select({
        description: menuItems.description,
        dietaryFlags: menuItems.dietaryFlags,
        featured: menuItems.featured,
        id: menuItems.id,
        largeUrl: mediaAssets.largeUrl,
        largeWidth: mediaAssets.largeWidth,
        mediaAlt: mediaAssets.alt,
        mediaId: mediaAssets.id,
        mediaPlaceholder: mediaAssets.placeholder,
        mediumHeight: mediaAssets.mediumHeight,
        mediumUrl: mediaAssets.mediumUrl,
        mediumWidth: mediaAssets.mediumWidth,
        name: menuItems.name,
        sectionId: menuItems.sectionId,
        sortOrder: menuItems.sortOrder,
        spiceLevel: menuItems.spiceLevel,
        status: menuItems.status,
        thumbUrl: mediaAssets.thumbUrl,
        thumbWidth: mediaAssets.thumbWidth,
        version: menuItems.version,
      })
      .from(menuItems)
      .leftJoin(mediaAssets, eq(menuItems.mediaId, mediaAssets.id))
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.name)),
    db.select().from(menuItemVariants).orderBy(asc(menuItemVariants.sortOrder)),
  ]);

  const variantsByItem = new Map<string, typeof variants>();
  for (const variant of variants) {
    const current = variantsByItem.get(variant.itemId) ?? [];
    current.push(variant);
    variantsByItem.set(variant.itemId, current);
  }

  const itemsBySection = new Map<string, MenuItemView[]>();
  for (const item of items) {
    const current = itemsBySection.get(item.sectionId) ?? [];
    current.push({
      description: item.description,
      dietaryFlags: item.dietaryFlags,
      featured: item.featured,
      id: item.id,
      media: toMediaView(item),
      name: item.name,
      sortOrder: item.sortOrder,
      spiceLevel: item.spiceLevel,
      status: item.status,
      variants: (variantsByItem.get(item.id) ?? []).map((variant) => ({
        detail: variant.detail,
        id: variant.id,
        label: variant.label,
        priceCents: variant.priceCents,
      })),
      version: item.version,
    });
    itemsBySection.set(item.sectionId, current);
  }

  return categories.map((category) => ({
    description: category.description,
    id: category.id,
    isVisible: category.isVisible,
    name: category.name,
    sections: sections.flatMap((section) =>
      section.categoryId === category.id
        ? [
            {
              description: section.description,
              id: section.id,
              isVisible: section.isVisible,
              items: itemsBySection.get(section.id) ?? [],
              name: section.name,
              sortOrder: section.sortOrder,
              version: section.version,
            },
          ]
        : []
    ),
    slug: category.slug,
    sortOrder: category.sortOrder,
    version: category.version,
  }));
}

async function nextCategoryOrder(tx: DatabaseTransaction) {
  const [row] = await tx
    .select({
      next: sql<number>`coalesce(max(${menuCategories.sortOrder}), -1) + 1`,
    })
    .from(menuCategories);
  return Number(row?.next ?? 0);
}

async function nextSectionOrder(tx: DatabaseTransaction, categoryId: string) {
  const [row] = await tx
    .select({
      next: sql<number>`coalesce(max(${menuSections.sortOrder}), -1) + 1`,
    })
    .from(menuSections)
    .where(eq(menuSections.categoryId, categoryId));
  return Number(row?.next ?? 0);
}

async function nextItemOrder(tx: DatabaseTransaction, sectionId: string) {
  const [row] = await tx
    .select({
      next: sql<number>`coalesce(max(${menuItems.sortOrder}), -1) + 1`,
    })
    .from(menuItems)
    .where(eq(menuItems.sectionId, sectionId));
  return Number(row?.next ?? 0);
}

function conflict(entity: string) {
  return problem(409, {
    code: "VERSION_CONFLICT",
    detail: `${entity} a été modifié dans une autre session. Rechargez les données.`,
  });
}

export const menuService = {
  async createCategory(tx: DatabaseTransaction, input: MenuCategoryCreate) {
    const sortOrder = await nextCategoryOrder(tx);
    try {
      const [row] = await tx
        .insert(menuCategories)
        .values({
          description: input.description ?? "",
          isVisible: input.isVisible ?? true,
          mediaId: input.mediaId || null,
          name: input.name,
          slug: input.slug,
          sortOrder,
        })
        .returning();
      return row;
    } catch (error) {
      if (String(error).includes("menu_categories_slug")) {
        return problem(409, {
          code: "SLUG_TAKEN",
          detail: "Cette adresse de catégorie est déjà utilisée.",
          fieldErrors: { slug: ["Adresse déjà prise."] },
        });
      }
      throw error;
    }
  },

  async createItem(tx: DatabaseTransaction, input: MenuItemCreate) {
    const sortOrder = await nextItemOrder(tx, input.sectionId);

    const [item] = await tx
      .insert(menuItems)
      .values({
        description: input.description ?? "",
        dietaryFlags: input.dietaryFlags ?? [],
        featured: input.featured ?? false,
        mediaId: input.mediaId || null,
        name: input.name,
        sectionId: input.sectionId,
        sortOrder,
        spiceLevel: input.spiceLevel ?? null,
        status: input.status ?? "AVAILABLE",
      })
      .returning();
    if (!item) {
      return problem(400, {
        code: "ITEM_NOT_CREATED",
        detail: "Le plat n’a pas pu être créé.",
      });
    }
    await tx.insert(menuItemVariants).values(
      input.variants.map((variant, index) => ({
        detail: variant.detail ?? null,
        itemId: item.id,
        label: variant.label ?? null,
        priceCents: variant.priceCents,
        sortOrder: index,
      }))
    );
    return item;
  },

  async createSection(tx: DatabaseTransaction, input: MenuSectionCreate) {
    const sortOrder = await nextSectionOrder(tx, input.categoryId);
    const [row] = await tx
      .insert(menuSections)
      .values({
        categoryId: input.categoryId,
        description: input.description ?? "",
        isVisible: input.isVisible ?? true,
        name: input.name,
        sortOrder,
      })
      .returning();
    return row;
  },

  async deleteCategory(tx: DatabaseTransaction, id: string) {
    const [row] = await tx
      .delete(menuCategories)
      .where(eq(menuCategories.id, id))
      .returning({ id: menuCategories.id });
    if (!row) {
      return problem(404, {
        code: "CATEGORY_NOT_FOUND",
        detail: "Cette catégorie n’existe plus.",
      });
    }
    return row;
  },

  deleteItems(tx: DatabaseTransaction, ids: string[]) {
    if (ids.length === 0) {
      return [];
    }
    return tx
      .delete(menuItems)
      .where(inArray(menuItems.id, ids))
      .returning({ id: menuItems.id });
  },

  async deleteSection(tx: DatabaseTransaction, id: string) {
    const [row] = await tx
      .delete(menuSections)
      .where(eq(menuSections.id, id))
      .returning({ id: menuSections.id });
    if (!row) {
      return problem(404, {
        code: "SECTION_NOT_FOUND",
        detail: "Cette section n’existe plus.",
      });
    }
    return row;
  },

  getAdmin() {
    return readMenu("admin");
  },

  async getAdminItem(id: string) {
    const [rows, variants] = await Promise.all([
      db
        .select({
          categoryName: menuCategories.name,
          description: menuItems.description,
          dietaryFlags: menuItems.dietaryFlags,
          featured: menuItems.featured,
          id: menuItems.id,
          largeUrl: mediaAssets.largeUrl,
          largeWidth: mediaAssets.largeWidth,
          mediaAlt: mediaAssets.alt,
          mediaId: mediaAssets.id,
          mediaPlaceholder: mediaAssets.placeholder,
          mediumHeight: mediaAssets.mediumHeight,
          mediumUrl: mediaAssets.mediumUrl,
          mediumWidth: mediaAssets.mediumWidth,
          name: menuItems.name,
          sectionName: menuSections.name,
          sortOrder: menuItems.sortOrder,
          spiceLevel: menuItems.spiceLevel,
          status: menuItems.status,
          thumbUrl: mediaAssets.thumbUrl,
          thumbWidth: mediaAssets.thumbWidth,
          version: menuItems.version,
        })
        .from(menuItems)
        .innerJoin(menuSections, eq(menuItems.sectionId, menuSections.id))
        .innerJoin(
          menuCategories,
          eq(menuSections.categoryId, menuCategories.id)
        )
        .leftJoin(mediaAssets, eq(menuItems.mediaId, mediaAssets.id))
        .where(eq(menuItems.id, id))
        .limit(1),
      db
        .select()
        .from(menuItemVariants)
        .where(eq(menuItemVariants.itemId, id))
        .orderBy(asc(menuItemVariants.sortOrder)),
    ]);
    const [row] = rows;
    if (!row) {
      return problem(404, {
        code: "ITEM_NOT_FOUND",
        detail: "Ce plat n’existe pas.",
      });
    }
    const item: MenuItemView = {
      description: row.description,
      dietaryFlags: row.dietaryFlags,
      featured: row.featured,
      id: row.id,
      media: toMediaView(row),
      name: row.name,
      sortOrder: row.sortOrder,
      spiceLevel: row.spiceLevel,
      status: row.status,
      variants: variants.map((variant) => ({
        detail: variant.detail,
        id: variant.id,
        label: variant.label,
        priceCents: variant.priceCents,
      })),
      version: row.version,
    };
    return {
      categoryName: row.categoryName,
      item,
      sectionName: row.sectionName,
    };
  },

  async getFeatured(limit = 3) {
    const categories = await readMenu("public");
    return categories
      .flatMap((category) =>
        category.sections.flatMap((section) =>
          section.items.filter(
            (item) => item.featured && item.status === "AVAILABLE"
          )
        )
      )
      .slice(0, limit);
  },
  async getPublic(query: MenuQuery = {}) {
    return filterMenu(await readMenu("public"), query);
  },

  async reorder(tx: DatabaseTransaction, input: MenuReorder) {
    const tables = {
      categories: menuCategories,
      items: menuItems,
      sections: menuSections,
    } as const;
    const table = tables[input.scope];

    await Promise.all(
      input.ids.map((id, index) =>
        tx.update(table).set({ sortOrder: index }).where(eq(table.id, id))
      )
    );
    return { reordered: input.ids.length };
  },

  async updateCategory(
    tx: DatabaseTransaction,
    id: string,
    input: MenuCategoryUpdate
  ) {
    const rows = await tx
      .update(menuCategories)
      .set({
        description: input.description ?? "",
        isVisible: input.isVisible ?? true,
        mediaId: input.mediaId || null,
        name: input.name,
        slug: input.slug,
        updatedAt: new Date(),
        version: input.version + 1,
      })
      .where(
        and(
          eq(menuCategories.id, id),
          eq(menuCategories.version, input.version)
        )
      )
      .returning();
    return rows[0] ?? conflict("Cette catégorie");
  },

  async updateItem(tx: DatabaseTransaction, id: string, input: MenuItemUpdate) {
    const rows = await tx
      .update(menuItems)
      .set({
        description: input.description ?? "",
        dietaryFlags: input.dietaryFlags ?? [],
        featured: input.featured ?? false,
        mediaId: input.mediaId || null,
        name: input.name,
        spiceLevel: input.spiceLevel ?? null,
        status: input.status,
        updatedAt: new Date(),
        version: input.version + 1,
      })
      .where(and(eq(menuItems.id, id), eq(menuItems.version, input.version)))
      .returning();
    const [item] = rows;
    if (!item) {
      return conflict("Ce plat");
    }

    await tx.delete(menuItemVariants).where(eq(menuItemVariants.itemId, id));
    await tx.insert(menuItemVariants).values(
      input.variants.map((variant, index) => ({
        detail: variant.detail ?? null,
        itemId: id,
        label: variant.label ?? null,
        priceCents: variant.priceCents,
        sortOrder: index,
      }))
    );
    return item;
  },

  async updateSection(
    tx: DatabaseTransaction,
    id: string,
    input: MenuSectionUpdate
  ) {
    const rows = await tx
      .update(menuSections)
      .set({
        description: input.description ?? "",
        isVisible: input.isVisible ?? true,
        name: input.name,
        version: input.version + 1,
      })
      .where(
        and(eq(menuSections.id, id), eq(menuSections.version, input.version))
      )
      .returning();
    return rows[0] ?? conflict("Cette section");
  },

  async updateStatus(
    tx: DatabaseTransaction,
    id: string,
    input: UpdateMenuStatus
  ) {
    const updated = await tx
      .update(menuItems)
      .set({
        status: input.status,
        updatedAt: new Date(),
        version: input.version + 1,
      })
      .where(and(eq(menuItems.id, id), eq(menuItems.version, input.version)))
      .returning();
    return updated[0] ?? conflict("Ce plat");
  },
};
