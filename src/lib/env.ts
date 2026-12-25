import "@teyik0/furin/server-only";
import { t } from "elysia";
import { Value } from "typebox/value";

export const env = Value.Parse(
  t.Object({
    RECHOP_API_URL: t.String({ format: "uri", pattern: "[^/]$" }),
    RECHOP_STORE_ID: t.String({ format: "uuid" }),
  }),
  {
    RECHOP_API_URL: process.env.RECHOP_API_URL ?? "https://api.rechop.app",
    RECHOP_STORE_ID: process.env.RECHOP_STORE_ID,
  }
);
