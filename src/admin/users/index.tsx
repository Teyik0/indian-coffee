import { defineRoute } from "@teyik0/furin";
import { AdminPage } from "@/components/admin/page-shell";
import { UsersManager } from "@/components/admin/users-manager";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(async ({ adminUser, redirect, request }) => {
    const user = await adminUser;
    if (!user) {
      throw redirect("/admin/login", 302);
    }
    const [pendingResult, usersResult] = await Promise.all([
      api().admin.users.pending.get({
        fetch: { signal: request.signal },
        headers: request.headers,
      }),
      api().admin.users.get({
        fetch: { signal: request.signal },
        headers: request.headers,
      }),
    ]);
    if (
      [pendingResult.error, usersResult.error].some(
        (error) => error?.status === 401 || error?.status === 403
      )
    ) {
      throw redirect("/admin/login", 302);
    }
    if (pendingResult.error) {
      throw new Response(pendingResult.error.value.message, {
        status: pendingResult.error.status,
      });
    }
    if (usersResult.error) {
      throw new Response(usersResult.error.value.message, {
        status: usersResult.error.status,
      });
    }
    return {
      currentUserId: user.id,
      pendingAccounts: pendingResult.data,
      users: usersResult.data,
    };
  })
  .head(() => ({
    meta: [
      { title: "Utilisateurs · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ currentUserId, pendingAccounts, users }) => (
    <AdminPage
      description="Gérez les comptes qui ont accès à l’administration."
      title="Utilisateurs"
    >
      <UsersManager
        currentUserId={currentUserId}
        initialUsers={users}
        pendingAccounts={pendingAccounts}
      />
    </AdminPage>
  ));
