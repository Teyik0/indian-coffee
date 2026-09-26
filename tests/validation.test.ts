import { describe, expect, test } from "bun:test";
import { useForm } from "@formisch/react";
import { Elysia } from "elysia";
import * as v from "valibot";
import { env } from "@/api/lib/env";
import {
  DomainError,
  DomainErrorSchema,
  isDomainError,
} from "@/api/lib/errors";
import { GalleryAdminQuerySchema } from "@/api/modules/gallery/model";
import { MenuItemCreateSchema } from "@/api/modules/menu/model";
import { errorPlugin } from "@/api/plugins/error.plugin";
import {
  ApiClientError,
  apiClientErrorResponse,
  apiRequest,
} from "@/lib/api-client";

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

  test("maps client errors to the exact loader Response", () => {
    const response = new Response("redirect", {
      headers: { location: "/admin/login" },
      status: 302,
    });
    expect(
      apiClientErrorResponse(
        new ApiClientError({
          message: "redirect",
          status: 302,
          value: response,
        })
      )
    ).toBe(response);
    expect(
      apiClientErrorResponse(
        new ApiClientError({ message: "infrastructure hidden", status: 500 })
      ).status
    ).toBe(500);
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

  test("keeps database credentials redacted", () => {
    expect(String(env.DATABASE_URL)).not.toContain("postgres");
  });

  test("propagates abort signals", async () => {
    let aborted = false;
    const controller = new AbortController();
    const pending = apiRequest<never>(
      (signal) =>
        new Promise((_, reject) => {
          signal?.addEventListener("abort", () => {
            aborted = true;
            reject(new Error("aborted"));
          });
        }),
      controller.signal
    ).catch(() => undefined);
    controller.abort();
    await pending;
    expect(aborted).toBe(true);
  });

  test("does not retry a failed mutation", async () => {
    let attempts = 0;
    await expect(
      apiRequest(() => {
        attempts += 1;
        return Promise.reject(new Error("mutation failed"));
      })
    ).rejects.toBeInstanceOf(ApiClientError);
    expect(attempts).toBe(1);
  });

  test("remains the React form validation layer", () => {
    expect(typeof v.object).toBe("function");
    expect(typeof v.safeParse).toBe("function");
    expect(typeof useForm).toBe("function");
  });
});
