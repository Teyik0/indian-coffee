import * as v from "valibot";
import { databaseEnv } from "@/lib/database-env";

const secret = (minimum = 0) => v.pipe(v.string(), v.minLength(minimum));

const config = v.pipe(
  v.object({
    NODE_ENV: v.picklist(["development", "test", "production"]),
    APP_URL: v.optional(v.pipe(v.string(), v.url("Indiquez une URL valide."))),
    PORT: v.optional(
      v.pipe(
        v.string(),
        v.regex(/^\d+$/),
        v.transform(Number),
        v.minValue(1),
        v.maxValue(65_535)
      ),
      "3000"
    ),

    DATABASE_URL_UNPOOLED: secret(1),
    BETTER_AUTH_SECRET: secret(32),
    FURIN_SYNC_SECRET: secret(32),

    GOOGLE_CLIENT_ID: secret(),
    GOOGLE_CLIENT_SECRET: secret(),

    RESEND_API_KEY: secret(),
    RESEND_FROM: v.string(),
    RESTAURANT_NOTIFICATION_EMAIL: v.pipe(
      v.string(),
      v.email("Indiquez une adresse email valide.")
    ),

    CRON_SECRET: secret(),
    UPLOADTHING_TOKEN: secret(1),
  }),
  v.transform((parsed) => ({
    ...parsed,
    ...databaseEnv,
    APP_URL: parsed.APP_URL ?? `http://localhost:${parsed.PORT}`,
  }))
);

export const env = v.parse(config, process.env);
