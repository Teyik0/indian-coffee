import "@teyik0/furin/server-only";
import { SQL } from "bun";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sql";
import { schema } from "@/db/schema";
import { env } from "./env";

export const sqlClient = new SQL(env.DATABASE_URL, {
  connectionTimeout: 60,
  idleTimeout: 300,
  max: 5,
});

export const db = drizzle({ client: sqlClient });

export async function assertDatabaseReady() {
  const [settings, home] = await Promise.all([
    db
      .select({ id: schema.siteSettings.id })
      .from(schema.siteSettings)
      .where(eq(schema.siteSettings.id, "default"))
      .limit(1),
    db
      .select({ id: schema.homeContent.id })
      .from(schema.homeContent)
      .where(eq(schema.homeContent.id, "default"))
      .limit(1),
  ]);
  if (!(settings.length && home.length)) {
    throw new Error(
      "La base est migrée mais son contenu obligatoire est absent. Exécutez le seed."
    );
  }
}

export type DatabaseTransaction = Parameters<
  Parameters<typeof db.transaction>[0]
>[0];
