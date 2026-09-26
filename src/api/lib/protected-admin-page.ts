import { ApiClientError, apiClientErrorResponse } from "@/lib/api-client";
import { type AdminPermission, hasAdminPermission } from "./permissions";

type Redirect = (
  location: string,
  status?: 301 | 302 | 303 | 307 | 308
) => Response;

export async function requireAdminUser<
  T extends { role: string | null | undefined },
>(
  adminUser: Promise<T | null>,
  adminAccess: Promise<"granted" | "login" | "forbidden">,
  redirect: Redirect,
  permission: AdminPermission
): Promise<T> {
  const [user, access] = await Promise.all([adminUser, adminAccess]);
  if (!user) {
    throw redirect(
      access === "forbidden" ? "/admin/forbidden" : "/admin/login",
      302
    );
  }
  if (!hasAdminPermission(user.role, permission)) {
    throw redirect("/admin/forbidden", 302);
  }
  return user;
}

export async function runProtectedAdminLoader<T>(
  redirect: Redirect,
  loader: () => Promise<T>
): Promise<T> {
  try {
    return await loader();
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 401) {
      throw redirect("/admin/login", 302);
    }
    if (error instanceof ApiClientError && error.status === 403) {
      throw redirect("/admin/forbidden", 302);
    }
    if (error instanceof ApiClientError) {
      throw apiClientErrorResponse(error);
    }
    throw error;
  }
}
