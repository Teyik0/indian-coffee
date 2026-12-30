import "@teyik0/furin/server-only";
import { t } from "elysia";
import { Value } from "typebox/value";
import { site } from "../content/site";

/** 32 random bytes in base64, as `openssl rand -base64 32` prints them. */
const SESSION_KEY = t.String({ pattern: "^[A-Za-z0-9+/]{43}=$" });

export const env = Value.Parse(
  t.Object({
    RECHOP_API_URL: t.String({ format: "uri", pattern: "[^/]$" }),
    RECHOP_STORE_ID: t.String({ format: "uuid" }),
    SITE_URL: t.String({ format: "uri", pattern: "[^/]$" }),
  }),
  {
    RECHOP_API_URL: process.env.RECHOP_API_URL ?? "https://api.rechop.app",
    RECHOP_STORE_ID: process.env.RECHOP_STORE_ID,
    SITE_URL: process.env.SITE_URL || site.url,
  }
);

/** The back-office, or null while no site is connected in Rechop. */
export const backOffice = process.env.RECHOP_CLIENT_ID
  ? Value.Parse(
      t.Object({
        RECHOP_ADMIN_API_URL: t.Optional(t.String({ format: "uri" })),
        RECHOP_CLIENT_ID: t.String({ minLength: 1 }),
        RECHOP_CLIENT_SECRET: t.String({ minLength: 1 }),
        SESSION_KEY,
      }),
      {
        ...(process.env.RECHOP_ADMIN_API_URL && {
          RECHOP_ADMIN_API_URL: process.env.RECHOP_ADMIN_API_URL,
        }),
        RECHOP_CLIENT_ID: process.env.RECHOP_CLIENT_ID,
        RECHOP_CLIENT_SECRET: process.env.RECHOP_CLIENT_SECRET,
        SESSION_KEY: process.env.SESSION_KEY,
      }
    )
  : null;
