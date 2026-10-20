import "@teyik0/furin/server-only";
import type { SyncRuntimeOptions } from "@teyik0/furin/sync";
import { drizzleSyncAdapter } from "@teyik0/furin/sync/drizzle";
import { postgresSyncNotifier } from "@teyik0/furin/sync/postgres";
import { SQL } from "bun";
import { db } from "@/api/lib/db";
import { env } from "@/api/lib/env";
import { auth } from "@/api/plugins/better-auth.plugin";

const namespace = "indian-coffee";

export const sync = {
  secret: env.FURIN_SYNC_SECRET,
  adapter: drizzleSyncAdapter({
    namespace,
    db,
  }),
  notifier: postgresSyncNotifier({
    namespace,
    sql: new SQL(env.DATABASE_URL_UNPOOLED, {
      connectionTimeout: 60,
      idleTimeout: 300,
      max: 2,
    }),
  }),
  principal: async ({ request }) => {
    const current = await auth.api.getSession({ headers: request.headers });
    return current?.user.id ?? "anonymous";
  },
} satisfies SyncRuntimeOptions;
