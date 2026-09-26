import { defineRoute } from "@teyik0/furin";
import { Await } from "@teyik0/furin/client";
import { Suspense } from "react";
import { requireAdminUser } from "@/api/lib/protected-admin-page";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { UsersManager } from "@/components/admin/users-manager";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .requestLoader(async ({ request }) => {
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
    return { pendingAccounts: pendingResult.data, users: usersResult.data };
  })
  .loader(async ({ adminAccess, adminUser, redirect }) => {
    const user = await requireAdminUser(
      adminUser,
      adminAccess,
      redirect,
      "users:read"
    );
    return { currentUserId: user.id };
  })
  .head(() => ({
    meta: [
      { title: "Utilisateurs · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ currentUserId, requestData }) => (
    <Suspense
      fallback={<AdminPageSkeleton title="Utilisateurs" variant="table" />}
    >
      <Await resolve={requestData}>
        {({ users, pendingAccounts }) => (
          <AdminPage
            description="Les administrateurs gèrent tout ; l’équipe de salle gère la carte, les réservations, les horaires et le contenu, mais pas les comptes."
            title="Utilisateurs"
          >
            <UsersManager
              currentUserId={currentUserId}
              initialUsers={users}
              pendingAccounts={pendingAccounts}
            />
          </AdminPage>
        )}
      </Await>
    </Suspense>
  ));
