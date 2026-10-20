import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { readMigrationFiles } from "drizzle-orm/migrator";

test("Drizzle v1 reads the converted history without changing existing SQL hashes", () => {
  const migrations = readMigrationFiles({
    migrationsFolder: fileURLToPath(
      new URL("../src/db/migrations", import.meta.url)
    ),
  });
  // Existing databases use these hashes to recognize already applied migrations.
  expect(
    migrations.slice(0, 6).map(({ name, hash }) => ({ name, hash }))
  ).toEqual([
    {
      name: "20260718153222_tense_the_captain",
      hash: "bb62e19d41113a93d11f0956ac33cd5f8ef6f9811bd60c46ab9b5cb2843da9a5",
    },
    {
      name: "20260726081153_greedy_scarlet_spider",
      hash: "58d75c5fa91c6627968381ca8a288b9ca21dfeb27f53e3ddc32549ec61609558",
    },
    {
      name: "20260916192941_tired_unus",
      hash: "466d377c6d633b4ad2ee3d32cefaa660dad52a1fb14beff93ee13cd8b9366441",
    },
    {
      name: "20260927114729_early_jazinda",
      hash: "19364c9ea60d03624d6544ced298ec16e42ed296e16a7c36d1469b88fade9988",
    },
    {
      name: "20260927123350_jazzy_living_tribunal",
      hash: "6d4496b682cecc8e9eb0909bb045e47cff8041fd1805cc6fde4f571f16fc63e5",
    },
    {
      name: "20260927141510_wandering_blazing_skull",
      hash: "2d1758d5accdc8b7548b2f5de5a8860246fcb9a7769f328fe9adf69de8bdd907",
    },
  ]);
});
