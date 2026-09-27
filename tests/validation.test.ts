import { describe, expect, test } from "bun:test";
import { useForm } from "@formisch/react";
import { APIError } from "better-auth/api";
import { Elysia } from "elysia";
import * as v from "valibot";
import {
  DomainError,
  DomainErrorSchema,
  isDomainError,
} from "@/api/lib/errors";
import { GalleryAdminQuerySchema } from "@/api/modules/gallery/model";
import { MenuItemCreateSchema } from "@/api/modules/menu/model";
import { errorPlugin } from "@/api/plugins/error.plugin";

describe("Valibot validation and errors", () => {
  test("Elysia maps a registered domain error to its typed HTTP response", async () => {
    const app = new Elysia().use(errorPlugin).get("/domain-error", () => {
      throw new DomainError("EMAIL_TAKEN", "Adresse déjà utilisée.", 409);
    });
    const response = await app.handle(
      new Request("http://localhost/domain-error")
    );
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      code: "EMAIL_TAKEN",
      message: "Adresse déjà utilisée.",
    });
  });
  test("Elysia preserves Better Auth admin errors", async () => {
    const app = new Elysia().use(errorPlugin).get("/auth-error", () => {
      throw new APIError("NOT_FOUND", {
        code: "USER_NOT_FOUND",
        message: "Compte introuvable.",
      });
    });
    const response = await app.handle(
      new Request("http://localhost/auth-error")
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      code: "USER_NOT_FOUND",
      message: "Compte introuvable.",
    });
  });
  test("validates public errors", () => {
    const error = new DomainError(
      "SLOT_UNAVAILABLE",
      "Créneau indisponible",
      409
    );
    expect(error._tag).toBe("DomainError");
    expect(v.safeParse(DomainErrorSchema, error).success).toBe(true);
    expect(
      isDomainError({ code: error.code, message: error.message, status: 409 })
    ).toBe(false);
    expect(
      () => new DomainError("INVALID_STATUS", "Statut invalide", 500 as never)
    ).toThrow();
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
});
