import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { Elysia, problem } from "elysia";
import { problemResponse } from "elysia/error";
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
  secret: env.BETTER_AUTH_SECRET,
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },
});

export type AdminSession = Awaited<ReturnType<typeof auth.api.getSession>>;

export const betterAuthPlugin = new Elysia({ name: "better-auth" })
  .onError("global", APIError, ({ error }) =>
    problemResponse({
      code: error.body?.code ?? "AUTH_ERROR",
      detail: error.message,
      status: error.statusCode,
    })
  )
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
    adminPath: {
      session: true,
      beforeHandle({ session, user, request, redirect }) {
        const { pathname } = new URL(request.url);
        if (pathname === "/admin/login" || pathname === "/admin/forbidden") {
          return;
        }
        if (!(session && user) || user.banned || user.role !== "admin") {
          return redirect("/admin/login", 302);
        }
      },
    },
  })
  .macro({
    onlyAdmin: {
      session: true,
      derive({ session, user }) {
        if (!(session && user)) {
          return problem(401, {
            code: "UNAUTHORIZED",
            detail: "Authentification requise.",
          });
        }
        if (user.banned) {
          return problem(403, {
            code: "ACCOUNT_SUSPENDED",
            detail: "Ce compte est suspendu.",
          });
        }
        if (user.role !== "admin") {
          return problem(403, {
            code: "FORBIDDEN",
            detail: "Accès refusé.",
          });
        }
        return { session, user };
      },
    },
  });
