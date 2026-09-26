import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { Elysia } from "elysia";
import { db } from "@/api/lib/db";
import { env, reveal } from "@/api/lib/env";
import { hasAdminPermission, isBackOfficeRole } from "@/api/lib/permissions";
import { schema } from "@/db/schema";

const trustedOrigins = new Set([
  env.APP_URL,
  env.BETTER_AUTH_URL ?? env.APP_URL,
]);
if (env.NODE_ENV === "development") {
  const appUrl = new URL(env.APP_URL);
  const ports = new Set(
    [appUrl.port ?? "3000", process.env.PORT].filter(Boolean) as string[]
  );
  for (const port of ports) {
    trustedOrigins.add(`${appUrl.protocol}//localhost:${port}`);
    trustedOrigins.add(`${appUrl.protocol}//127.0.0.1:${port}`);
  }
}

export const auth = betterAuth({
  appName: "Indian Coffee",
  baseURL: env.BETTER_AUTH_URL ?? env.APP_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    disableSignUp: true,
    enabled: true,
    minPasswordLength: 12,
    revokeSessionsOnPasswordReset: true,
  },
  plugins: [admin({ adminRoles: ["admin"], defaultRole: "customer" })],
  rateLimit: {
    customRules: {
      "/sign-in/email": { max: 5, window: 60 },
    },
    enabled: true,
    max: 100,
    window: 60,
  },
  secret:
    (env.BETTER_AUTH_SECRET ? reveal(env.BETTER_AUTH_SECRET) : undefined) ??
    "development-only-secret-change-before-production",
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID ? reveal(env.GOOGLE_CLIENT_ID) : "",
      clientSecret: env.GOOGLE_CLIENT_SECRET
        ? reveal(env.GOOGLE_CLIENT_SECRET)
        : "",
    },
  },
  trustedOrigins: [...trustedOrigins],
  user: {
    additionalFields: {
      role: {
        defaultValue: "customer",
        input: false,
        type: "string",
      },
    },
  },
});

export type AdminSession = Awaited<ReturnType<typeof auth.api.getSession>>;

const UNAUTHORIZED = {
  code: "UNAUTHORIZED",
  message: "Authentification requise.",
};
const SUSPENDED = {
  code: "ACCOUNT_SUSPENDED",
  message: "Ce compte est suspendu.",
};
const FORBIDDEN = { code: "FORBIDDEN", message: "Accès refusé." };
const LOGIN_PAGE = "/admin/login";
const FORBIDDEN_PAGE = "/admin/forbidden";
const OPEN_ADMIN_PAGES = new Set([LOGIN_PAGE, FORBIDDEN_PAGE]);

export const betterAuthPlugin = new Elysia({ name: "better-auth" })
  .macro({
    session: {
      async derive({ request: { headers } }) {
        const current = await auth.api.getSession({ headers });
        return {
          session: current?.session ?? null,
          user: current?.user ?? null,
        };
      },
    },
  })
  .macro({
    onlyAdmin: {
      async derive({ request: { headers }, status }) {
        const current = await auth.api.getSession({ headers });
        const session = current?.session;
        const user = current?.user;
        if (!(session && user)) {
          return status(401, UNAUTHORIZED);
        }
        if (user.banned) {
          return status(403, SUSPENDED);
        }
        if (!isBackOfficeRole(user.role)) {
          return status(403, FORBIDDEN);
        }
        return { session, user };
      },
    },
  })
  .macro({
    onlyUserAdmin: {
      async derive({ request: { headers }, status }) {
        const current = await auth.api.getSession({ headers });
        const session = current?.session;
        const user = current?.user;
        if (!(session && user)) {
          return status(401, UNAUTHORIZED);
        }
        if (user.banned || !hasAdminPermission(user.role, "users:write")) {
          return status(403, FORBIDDEN);
        }
        return { session, user };
      },
    },
  })
  .macro({
    adminArea: {
      session: true,
      afterHandle: ({ set }) => {
        set.headers["x-robots-tag"] = "noindex, nofollow";
      },
      derive: ({ path, redirect, request, status, user }) => {
        const isPageNavigation =
          request.headers.get("accept")?.includes("text/html") ?? false;

        if (!isPageNavigation || OPEN_ADMIN_PAGES.has(path)) {
          return {};
        }
        if (!user) {
          return redirect(LOGIN_PAGE, 302);
        }
        if (user.banned) {
          return status(403, SUSPENDED);
        }
        if (!isBackOfficeRole(user.role)) {
          return redirect(FORBIDDEN_PAGE, 302);
        }
        return {};
      },
    },
  });
