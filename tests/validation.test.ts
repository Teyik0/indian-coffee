import { describe, expect, test } from "bun:test";
import { useForm } from "@formisch/react";
import { APIError } from "better-auth/api";
import { Elysia, problem } from "elysia";
import * as v from "valibot";
import { apiPlugin } from "@/api";
import {
  HomeContentSchema,
  ReservationSettingsSchema,
  SiteSettingsSchema,
} from "@/api/modules/content/model";
import {
  GalleryAdminQuerySchema,
  GalleryCollectionSchema,
  GalleryEntryCreateSchema,
  GalleryEntryUpdateSchema,
} from "@/api/modules/gallery/model";
import {
  MenuCategoryCreateSchema,
  MenuItemCreateSchema,
  MenuSectionCreateSchema,
  MenuStatusSchema,
  SpiceLevelSchema,
} from "@/api/modules/menu/model";
import { ReservationStatusSchema } from "@/api/modules/reservations/model";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";
import { menuItemStatus, spiceLevel } from "@/db/schema/menu";
import { reservationStatus } from "@/db/schema/reservations";

describe("Valibot validation and errors", () => {
  test("the Vercel cron targets the protected jobs route", async () => {
    const config = (await Bun.file(
      new URL("../vercel.json", import.meta.url)
    ).json()) as { crons: { path: string }[] };
    const path = config.crons[0]?.path;
    expect(path).toBeDefined();
    const response = await apiPlugin.handle(
      new Request(`http://localhost${path}`)
    );
    expect(response.status).toBe(401);
  });
  test("Elysia returns a typed Problem Details response", async () => {
    const app = new Elysia().get("/domain-error", () =>
      problem(409, {
        code: "EMAIL_TAKEN",
        detail: "Adresse déjà utilisée.",
      })
    );
    const response = await app.handle(
      new Request("http://localhost/domain-error")
    );
    expect(response.status).toBe(409);
    expect(response.headers.get("content-type")).toBe(
      "application/problem+json"
    );
    expect(await response.json()).toMatchObject({
      code: "EMAIL_TAKEN",
      detail: "Adresse déjà utilisée.",
      status: 409,
    });
  });
  test("Elysia preserves Better Auth admin errors", async () => {
    const app = new Elysia().use(betterAuthPlugin).get("/auth-error", () => {
      throw new APIError("NOT_FOUND", {
        code: "USER_NOT_FOUND",
        message: "Compte introuvable.",
      });
    });
    const response = await app.handle(
      new Request("http://localhost/auth-error")
    );
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toBe(
      "application/problem+json"
    );
    expect(await response.json()).toMatchObject({
      code: "USER_NOT_FOUND",
      detail: "Compte introuvable.",
      status: 404,
    });
  });
  test("Elysia handles validation failures without a custom error plugin", async () => {
    const app = new Elysia().post(
      "/validate",
      { body: v.object({ name: v.string() }) },
      ({ body }) => body
    );
    const response = await app.handle(
      new Request("http://localhost/validate", {
        body: JSON.stringify({ name: 42 }),
        headers: { "content-type": "application/json" },
        method: "POST",
      })
    );
    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toBe(
      "application/problem+json"
    );
    expect(await response.json()).toMatchObject({ status: 422 });
  });
  test("applies query defaults and input transformations", () => {
    expect(v.parse(GalleryAdminQuerySchema, {})).toEqual({
      page: 1,
      pageSize: 24,
    });
    const menuItem = v.parse(MenuItemCreateSchema, {
      name: "  Dal maison  ",
      sectionId: "00000000-0000-0000-0000-000000000000",
      variants: [{ priceCents: "1250" }],
    });
    expect(menuItem.name).toBe("Dal maison");
    expect(menuItem.variants[0]?.priceCents).toBe(1250);
    expect(menuItem.status).toBe("AVAILABLE");
    expect(menuItem.dietaryFlags).toEqual([]);
  });

  test("remains the React form validation layer", () => {
    expect(typeof v.object).toBe("function");
    expect(typeof v.safeParse).toBe("function");
    expect(typeof useForm).toBe("function");
  });

  test("generated CRUD schemas preserve defaults and discard internal fields", () => {
    for (const schema of [MenuCategoryCreateSchema, GalleryCollectionSchema]) {
      const result = v.parse(schema, {
        id: crypto.randomUUID(),
        name: "  Desserts  ",
        slug: "desserts",
        sortOrder: 999,
        version: 999,
        createdAt: new Date(),
      });
      expect(result).toEqual({
        description: "",
        isVisible: true,
        name: "Desserts",
        slug: "desserts",
      });
      expect(
        v.safeParse(schema, { name: "x", slug: "invalid slug" }).success
      ).toBe(false);
    }
  });

  test("generated foreign keys remain required UUIDs", () => {
    const categoryId = crypto.randomUUID();
    expect(
      v.parse(MenuSectionCreateSchema, { categoryId, name: "Plats" })
    ).toEqual({
      categoryId,
      description: "",
      isVisible: true,
      name: "Plats",
    });
    expect(
      v.safeParse(MenuSectionCreateSchema, { name: "Plats" }).success
    ).toBe(false);
    expect(
      v.safeParse(MenuSectionCreateSchema, {
        categoryId: "invalid",
        name: "Plats",
      }).success
    ).toBe(false);
    expect(v.safeParse(GalleryEntryCreateSchema, {}).success).toBe(false);
    expect(
      v.safeParse(GalleryEntryCreateSchema, { mediaId: "invalid" }).success
    ).toBe(false);
    expect(v.parse(GalleryEntryCreateSchema, { mediaId: categoryId })).toEqual({
      mediaId: categoryId,
      caption: "",
      collectionSlug: "restaurant",
    });
    expect(
      v.safeParse(GalleryEntryUpdateSchema, { alt: "Une photo" }).success
    ).toBe(false);
  });

  test("database enums are the source of truth for validation", () => {
    expect(Object.values(MenuStatusSchema.enum)).toEqual(
      menuItemStatus.enumValues
    );
    expect(Object.values(SpiceLevelSchema.enum)).toEqual(spiceLevel.enumValues);
    expect(Object.values(ReservationStatusSchema.enum)).toEqual(
      reservationStatus.enumValues
    );
    expect(v.safeParse(MenuStatusSchema, "INVALID").success).toBe(false);
  });

  test("generated settings contracts keep business rules and writable allowlists", () => {
    for (const schema of [
      SiteSettingsSchema,
      HomeContentSchema,
      ReservationSettingsSchema,
    ]) {
      expect(Object.keys(schema.entries)).not.toContain("id");
      expect(Object.keys(schema.entries)).not.toContain("updatedAt");
    }
    const settings = {
      bookingHorizonDays: 90,
      lastServiceMinutes: 30,
      leadTimeMinutes: 60,
      maxCoversPerSlot: 40,
      maxPartySize: 20,
      slotMinutes: 30,
    };
    expect(v.parse(ReservationSettingsSchema, settings)).toEqual(settings);
    expect(
      v.safeParse(ReservationSettingsSchema, { ...settings, slotMinutes: 0 })
        .success
    ).toBe(false);
    expect(
      v.safeParse(ReservationSettingsSchema, { ...settings, maxPartySize: 1.5 })
        .success
    ).toBe(false);
    const { slotMinutes: _slotMinutes, ...incomplete } = settings;
    expect(v.safeParse(ReservationSettingsSchema, incomplete).success).toBe(
      false
    );
  });
});
