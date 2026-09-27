import { asc, desc, eq, ne, sql } from "drizzle-orm";
import { problem } from "elysia";
import { db } from "@/api/lib/db";
import { auth } from "@/api/plugins/better-auth.plugin";
import { session, user } from "@/db/schema/auth";
import type { BackOfficeUser, UserCreateInput } from "./model";

export function createAdminAccount(input: UserCreateInput, headers?: Headers) {
  return auth.api.createUser({
    body: {
      data: { emailVerified: true },
      email: input.email,
      name: input.name,
      password: input.password,
      role: "admin",
    },
    ...(headers ? { headers } : {}),
  });
}

export const userService = {
  async create(input: UserCreateInput, headers: Headers) {
    const existing = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, input.email))
      .limit(1);
    if (existing[0]) {
      return problem(409, {
        code: "EMAIL_TAKEN",
        detail: "Un compte utilise déjà cette adresse.",
        fieldErrors: { email: ["Adresse déjà utilisée."] },
      });
    }

    const created = await createAdminAccount(input, headers);
    return { email: created.user.email, id: created.user.id, isAdmin: true };
  },
  async list(): Promise<BackOfficeUser[]> {
    const rows = await db
      .select({
        banned: user.banned,
        banReason: user.banReason,
        createdAt: user.createdAt,
        email: user.email,
        emailVerified: user.emailVerified,
        id: user.id,
        lastSessionAt: sql<Date | null>`max(${session.createdAt})`,
        name: user.name,
        role: user.role,
      })
      .from(user)
      .leftJoin(session, eq(session.userId, user.id))
      .where(eq(user.role, "admin"))
      .groupBy(
        user.id,
        user.name,
        user.email,
        user.role,
        user.banned,
        user.banReason,
        user.emailVerified,
        user.createdAt
      )
      .orderBy(desc(user.createdAt));

    return rows.map(({ role, ...row }) => ({
      ...row,
      banned: row.banned ?? false,
      isAdmin: role === "admin",
      lastSessionAt: row.lastSessionAt ? new Date(row.lastSessionAt) : null,
    }));
  },

  /** Comptes connectés récemment mais sans accès : diagnostic de l'écran 403. */
  listPendingAccess() {
    return db
      .select({
        createdAt: user.createdAt,
        email: user.email,
        id: user.id,
        name: user.name,
      })
      .from(user)
      .where(ne(user.role, "admin"))
      .orderBy(asc(user.createdAt))
      .limit(20);
  },

  async remove(id: string, headers: Headers) {
    await auth.api.removeUser({ body: { userId: id }, headers });
    return { id };
  },

  async setBanned(
    id: string,
    banned: boolean,
    reason: string | undefined,
    headers: Headers
  ) {
    if (banned) {
      await auth.api.banUser({
        body: { banReason: reason, userId: id },
        headers,
      });
    } else {
      await auth.api.unbanUser({ body: { userId: id }, headers });
    }
    return { banned, id };
  },

  async setAdmin(id: string, isAdmin: boolean, headers: Headers) {
    await auth.api.setRole({
      body: { role: isAdmin ? "admin" : "user", userId: id },
      headers,
    });
    return { id, isAdmin };
  },
};
