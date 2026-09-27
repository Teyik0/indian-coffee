import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { Elysia } from "elysia";
import { db } from "@/api/lib/db";
import { env } from "@/api/lib/env";
import { schema } from "@/db/schema";

export const auth = betterAuth({
  appName: "Indian Coffee",
  baseURL: env.APP_URL,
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
  plugins: [admin()],
  rateLimit: {
    customRules: {
      "/sign-in/email": { max: 5, window: 60 },
    },
    enabled: true,
    max: 100,
    window: 60,
  },
  secret: env.BETTER_AUTH_SECRET as string,
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID as string,
      clientSecret: env.GOOGLE_CLIENT_SECRET as string,
    },
  },
});

export type AdminSession = Awaited<ReturnType<typeof auth.api.getSession>>;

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
      session: true,
      derive({ status, session, user }) {
        if (!(session && user)) {
          return status(401, {
            code: "UNAUTHORIZED",
            message: "Authentification requise.",
          });
        }
        if (user.banned) {
          return status(403, {
            code: "ACCOUNT_SUSPENDED",
            message: "Ce compte est suspendu.",
          });
        }
        if (user.role !== "admin") {
          return status(403, {
            code: "FORBIDDEN",
            message: "Accès refusé.",
          });
        }
        return { session, user };
      },
    },
  });
