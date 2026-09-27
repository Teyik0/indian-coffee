import * as v from "valibot";
import { Email, UrlString } from "./validation";

class Secret {
  readonly #value: string;

  constructor(value: string) {
    this.#value = value;
  }

  reveal() {
    return this.#value;
  }

  toString() {
    return "[REDACTED]";
  }

  toJSON() {
    return "[REDACTED]";
  }
}

const secret = (minimum = 0) =>
  v.pipe(
    v.string(),
    v.minLength(minimum),
    v.transform((value) => new Secret(value))
  );

const AppConfigSchema = v.object({
  APP_URL: v.optional(UrlString, "http://localhost:3000"),
  BETTER_AUTH_SECRET: v.optional(secret(32)),
  CRON_SECRET: v.optional(secret()),
  DATABASE_URL: secret(1),
  DATABASE_URL_UNPOOLED: v.optional(secret(1)),
  GOOGLE_CLIENT_ID: v.optional(secret()),
  GOOGLE_CLIENT_SECRET: v.optional(secret()),
  NODE_ENV: v.optional(
    v.picklist(["development", "test", "production"]),
    "development"
  ),
  RESEND_API_KEY: v.optional(secret()),
  RESEND_FROM: v.optional(
    v.string(),
    "Indian Coffee <reservation@indiancoffee.fr>"
  ),
  RESTAURANT_NOTIFICATION_EMAIL: v.optional(Email, "indiancoffee77@gmail.com"),
  UPLOADTHING_TOKEN: v.optional(secret()),
});

export type AppConfig = v.InferOutput<typeof AppConfigSchema>;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}
export const env: AppConfig = v.parse(AppConfigSchema, process.env);

export function assertProductionConfig(config: AppConfig) {
  if (config.NODE_ENV !== "production") {
    return;
  }
  const missing = [
    ["BETTER_AUTH_SECRET", config.BETTER_AUTH_SECRET],
    ["UPLOADTHING_TOKEN", config.UPLOADTHING_TOKEN],
    ["RESEND_API_KEY", config.RESEND_API_KEY],
    ["CRON_SECRET", config.CRON_SECRET],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length > 0) {
    throw new Error(`Secrets de production manquants: ${missing.join(", ")}`);
  }
}

export function reveal(secretValue: Secret) {
  return secretValue.reveal();
}
