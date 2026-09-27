import { describe, expect, test } from "bun:test";
import { useForm } from "@formisch/react";
import { APIError } from "better-auth/api";
import { Elysia, problem } from "elysia";
import * as v from "valibot";
import { GalleryAdminQuerySchema } from "@/api/modules/gallery/model";
import { MenuItemCreateSchema } from "@/api/modules/menu/model";
import { betterAuthPlugin } from "@/api/plugins/better-auth.plugin";

describe("Valibot validation and errors", () => {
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
});
