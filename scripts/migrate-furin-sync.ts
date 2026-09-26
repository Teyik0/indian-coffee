import { fileURLToPath } from "node:url";
import { sqlClient } from "@/api/lib/db";

try {
  const migrationPath = fileURLToPath(
    import.meta.resolve("@teyik0/furin/sync/postgres/migration.sql")
  );
  const migration = await Bun.file(migrationPath).text();
  await sqlClient.unsafe(migration);
  console.info("furin_sync_migrated");
} catch (error) {
  console.error("migrate-furin-sync failed", error);
  process.exitCode = 1;
} finally {
  await sqlClient.close({ timeout: 1 });
}
