import { asc, count, db, desc, eq, sql } from "@/api/lib/db";
import { auth } from "@/api/plugins/better-auth.plugin";
import { session, user } from "@/db/schema/auth";
import { DomainError } from "../shared";
import type { BackOfficeUser, UserCreateInput } from "./model";

export async function createAdminAccount(input: UserCreateInput) {
  const context = await auth.$context;
  const password = await context.password.hash(input.password);
  const created = await context.internalAdapter.createUser(
    {
      email: input.email.toLowerCase(),
      emailVerified: true,
      isAdmin: true,
      name: input.name,
    },
    { method: "admin" }
  );
  if (!created) {
    throw new Error("Impossible de créer le compte administrateur.");
  }
  await context.internalAdapter.linkAccount({
    accountId: created.id,
    password,
    providerId: "credential",
    userId: created.id,
  });
  return created;
}

export const userService = {
  /** Empêche de se retrouver sans aucun administrateur actif. */
  async assertNotLastAdmin(id: string, willRemainAdmin: boolean) {
    if (willRemainAdmin) {
      return;
    }
    const [target] = await db
      .select({ banned: user.banned, isAdmin: user.isAdmin })
      .from(user)
      .where(eq(user.id, id))
      .limit(1);
    if (!target?.isAdmin || target.banned) {
      return;
    }

    const [row] = await db
      .select({ total: count() })
      .from(user)
      .where(sql`${user.isAdmin} = true and ${user.banned} is not true`);
    if (Number(row?.total ?? 0) <= 1) {
      throw new DomainError(
        "LAST_ADMIN",
        "Ce compte est le dernier administrateur : nommez-en un autre d’abord.",
        409
      );
    }
  },

  async create(input: UserCreateInput) {
    const existing = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, input.email))
      .limit(1);
    if (existing[0]) {
      throw new DomainError(
        "EMAIL_TAKEN",
        "Un compte utilise déjà cette adresse.",
        409,
        { email: ["Adresse déjà utilisée."] }
      );
    }

    const created = await createAdminAccount(input);
    return { email: created.email, id: created.id, isAdmin: true };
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
        isAdmin: user.isAdmin,
      })
      .from(user)
      .leftJoin(session, eq(session.userId, user.id))
      .where(eq(user.isAdmin, true))
      .groupBy(
        user.id,
        user.name,
        user.email,
        user.isAdmin,
        user.banned,
        user.banReason,
        user.emailVerified,
        user.createdAt
      )
      .orderBy(desc(user.createdAt));

    return rows.map((row) => ({
      ...row,
      banned: row.banned ?? false,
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
        isAdmin: user.isAdmin,
      })
      .from(user)
      .where(eq(user.isAdmin, false))
      .orderBy(asc(user.createdAt))
      .limit(20);
  },

  async remove(id: string, actorId: string) {
    if (id === actorId) {
      throw new DomainError(
        "CANNOT_DELETE_SELF",
        "Vous ne pouvez pas supprimer votre propre compte.",
        409
      );
    }
    await this.assertNotLastAdmin(id, false);
    const [row] = await db
      .delete(user)
      .where(eq(user.id, id))
      .returning({ id: user.id });
    if (!row) {
      throw new DomainError("USER_NOT_FOUND", "Ce compte n’existe plus.", 404);
    }
    return row;
  },

  async setBanned(
    id: string,
    banned: boolean,
    reason: string | undefined,
    actorId: string
  ) {
    if (id === actorId) {
      throw new DomainError(
        "CANNOT_BAN_SELF",
        "Vous ne pouvez pas suspendre votre propre compte.",
        409
      );
    }
    if (banned) {
      await this.assertNotLastAdmin(id, false);
    }
    const [row] = await db
      .update(user)
      .set({
        banExpires: null,
        banned,
        banReason: banned ? (reason ?? null) : null,
        updatedAt: new Date(),
      })
      .where(eq(user.id, id))
      .returning({ banned: user.banned, id: user.id });
    if (!row) {
      throw new DomainError("USER_NOT_FOUND", "Ce compte n’existe plus.", 404);
    }
    // Suspendre sans révoquer les sessions laisserait le compte actif.
    if (banned) {
      await db.delete(session).where(eq(session.userId, id));
    }
    return row;
  },

  async setAdmin(id: string, isAdmin: boolean, actorId: string) {
    if (id === actorId && !isAdmin) {
      throw new DomainError(
        "CANNOT_DEMOTE_SELF",
        "Vous ne pouvez pas retirer vos propres droits d’administration.",
        409
      );
    }
    await this.assertNotLastAdmin(id, isAdmin);
    const [row] = await db
      .update(user)
      .set({ isAdmin, updatedAt: new Date() })
      .where(eq(user.id, id))
      .returning({ id: user.id, isAdmin: user.isAdmin });
    if (!row) {
      throw new DomainError("USER_NOT_FOUND", "Ce compte n’existe plus.", 404);
    }
    return row;
  },
};
