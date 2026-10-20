import { expect, test } from "bun:test";
import * as v from "valibot";
import { DatabaseEnvSchema } from "@/lib/database-env";

test("database validation requires only a valid DATABASE_URL", () => {
  const DATABASE_URL = "postgresql://user:password@localhost:5432/coffee";
  expect(v.parse(DatabaseEnvSchema, { DATABASE_URL })).toEqual({
    DATABASE_URL,
  });
  for (const value of [undefined, "", "not-a-url"]) {
    expect(
      v.safeParse(DatabaseEnvSchema, { DATABASE_URL: value }).success
    ).toBe(false);
  }
});

test("Drizzle config loads without application secrets", async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      "--no-env-file",
      "--eval",
      'const { default: config } = await import("./drizzle.config.ts"); if (config.dbCredentials.url !== process.env.DATABASE_URL) process.exit(1);',
    ],
    {
      cwd: process.cwd(),
      env: { DATABASE_URL: "postgresql://user:password@localhost:5432/coffee" },
      stdout: "pipe",
      stderr: "pipe",
    }
  );
  const [exitCode, stderr] = await Promise.all([
    child.exited,
    new Response(child.stderr).text(),
  ]);
  expect(stderr).toBe("");
  expect(exitCode).toBe(0);
});
