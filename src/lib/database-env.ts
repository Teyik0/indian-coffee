import * as v from "valibot";

export const DatabaseEnvSchema = v.object({
  DATABASE_URL: v.pipe(
    v.string(),
    v.url("DATABASE_URL doit être une URL valide.")
  ),
});

export const databaseEnv = v.parse(DatabaseEnvSchema, process.env);
