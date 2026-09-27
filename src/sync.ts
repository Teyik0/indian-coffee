import "@teyik0/furin/server-only";
import type { SyncRuntimeOptions } from "@teyik0/furin/sync";
import {
  postgresSyncAdapter,
  postgresSyncNotifier,
} from "@teyik0/furin/sync/postgres";
import { SQL } from "bun";
import { sqlClient } from "@/api/lib/db";
import { env } from "@/api/lib/env";
import { auth } from "@/api/plugins/better-auth.plugin";

const namespace = "indian-coffee";

export const sync = {
  adapter: postgresSyncAdapter({
    namespace,
    sql: sqlClient,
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
