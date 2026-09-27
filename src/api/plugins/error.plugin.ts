import { APIError } from "better-auth/api";
import { Elysia, NotFound, ParseError, ValidationError } from "elysia";
import { DomainError } from "@/api/lib/errors";

export const errorPlugin = new Elysia({ name: "domain-errors" })
  .error("global", APIError, ({ error }) =>
    Response.json(
      {
        code: error.body?.code ?? "AUTH_ERROR",
        message: error.message,
      },
      { status: error.statusCode }
    )
  )
  .error("global", DomainError, ({ error, status }) =>
    status(error.status, {
      code: error.code,
      fieldErrors: error.fieldErrors,
      message: error.message,
    })
  )
  .error("global", ({ error, status }) => {
    if (error instanceof ValidationError) {
      return status(422, {
        code: "VALIDATION_ERROR",
        message: "Certaines données sont invalides.",
      });
    }
    if (error instanceof ParseError) {
      return status(400, {
        code: "INVALID_BODY",
        message: "Le corps de la requête est invalide.",
      });
    }
    if (error instanceof NotFound) {
      return;
    }

    const cause =
      error instanceof Error ? error : new Error("Unknown request error");
    console.error("request_failed", {
      message: cause.message,
      name: cause.name,
    });

    return status(500, {
      code: "INTERNAL_ERROR",
      message: "Une erreur inattendue est survenue.",
    });
  });
