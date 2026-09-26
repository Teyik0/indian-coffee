import * as v from "valibot";
import { boundedString } from "@/api/lib/validation";

/** Deux rôles seulement dans le back-office. */
export const BackOfficeRoleSchema = v.picklist(["admin", "editor"]);
export const UserCreateSchema = v.object({
  email: v.pipe(
    v.string(),
    v.trim(),
    v.email("Indiquez une adresse email valide.")
  ),
  name: boundedString(2, 80, { trim: true }),
  password: boundedString(12, 128, {
    minimumMessage: "Le mot de passe contient au moins 12 caractères.",
  }),
  role: BackOfficeRoleSchema,
});
export const UserRoleUpdateSchema = v.object({ role: BackOfficeRoleSchema });
export const UserBanUpdateSchema = v.object({
  banned: v.boolean(),
  reason: v.optional(boundedString(0, 200)),
});
export const UserParamsSchema = v.object({
  id: v.pipe(v.string(), v.minLength(1)),
});

export type BackOfficeRole = v.InferOutput<typeof BackOfficeRoleSchema>;
export type UserCreateInput = v.InferOutput<typeof UserCreateSchema>;

export interface BackOfficeUser {
  banned: boolean;
  banReason: string | null;
  createdAt: Date;
  email: string;
  emailVerified: boolean;
  id: string;
  lastSessionAt: Date | null;
  name: string;
  role: string;
}
