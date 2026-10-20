import { defineConfig } from "drizzle-kit";
import { databaseEnv } from "./src/lib/database-env";

export default defineConfig({
  dbCredentials: {
    url: databaseEnv.DATABASE_URL,
  },
  dialect: "postgresql",
  out: "./src/db/migrations",
  schema: "./src/db/schema/index.ts",
  schemaFilter: ["public"],
  strict: true,
  verbose: true,
});
