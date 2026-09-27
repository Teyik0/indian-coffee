import "@teyik0/furin/server-only";
import type { SyncRuntimeOptions } from "@teyik0/furin/sync";
import {
  postgresSyncAdapter,
  postgresSyncNotifier,
} from "@teyik0/furin/sync/postgres";
import { SQL } from "bun";
import { sqlClient } from "@/api/lib/db";
import { env, reveal } from "@/api/lib/env";
import { auth } from "@/api/plugins/better-auth.plugin";

const unpooledDatabaseUrl = env.DATABASE_URL_UNPOOLED;
if (!unpooledDatabaseUrl) {
  throw new Error(
    "DATABASE_URL_UNPOOLED is required for Furin sync notifications"
  );
}

const notifierSql = new SQL(reveal(unpooledDatabaseUrl), {
  connectionTimeout: 60,
  idleTimeout: 300,
  max: 2,
});

const syncStorage = {
  namespace: "indian-coffee-v1",
  sql: sqlClient,
};

export const sync = {
  adapter: postgresSyncAdapter(syncStorage),
  notifier: postgresSyncNotifier({ ...syncStorage, sql: notifierSql }),
  principal: async ({ request }) => {
    const current = await auth.api.getSession({ headers: request.headers });
    return current?.user.id ?? "anonymous";
  },
} satisfies SyncRuntimeOptions;
