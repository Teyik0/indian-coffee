import * as v from "valibot";
import { db, eq, sqlClient } from "@/api/lib/db";
import { boundedString, Email } from "@/api/lib/validation";
import { auth } from "@/api/plugins/better-auth.plugin";
import { user } from "@/db/schema/auth";

const InputSchema = v.object({
  email: Email,
  name: boundedString(2, 120),
  password: boundedString(12, 128),
});

try {
  const input = v.parse(InputSchema, {
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    name: process.env.BOOTSTRAP_ADMIN_NAME ?? "Administration Indian Coffee",
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  });
  const created = await auth.api.createUser({
    body: { ...input, role: "admin" },
  });
  await db
    .update(user)
    .set({ emailVerified: true, role: "admin" })
    .where(eq(user.id, created.user.id));
  console.info("administrator_created", { userId: created.user.id });
} catch (error) {
  console.error("bootstrap-admin failed", error);
  process.exitCode = 1;
} finally {
  await sqlClient.close({ timeout: 1 });
}
