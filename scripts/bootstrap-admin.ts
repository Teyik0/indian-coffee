import * as v from "valibot";
import { sqlClient } from "@/api/lib/db";
import { boundedString } from "@/api/lib/validation";
import { createAdminAccount } from "@/api/modules/users/service";

const InputSchema = v.object({
  email: v.pipe(v.string(), v.email("Indiquez une adresse email valide.")),
  name: boundedString(2, 120),
  password: boundedString(12, 128),
});

try {
  const input = v.parse(InputSchema, {
    email: process.env.BOOTSTRAP_ADMIN_EMAIL,
    name: process.env.BOOTSTRAP_ADMIN_NAME ?? "Administration Indian Coffee",
    password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
  });
  const created = await createAdminAccount(input);
  console.info("administrator_created", { userId: created.user.id });
} catch (error) {
  console.error("bootstrap-admin failed", error);
  process.exitCode = 1;
} finally {
  await sqlClient.close({ timeout: 1 });
}
