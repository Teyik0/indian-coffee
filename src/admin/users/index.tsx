import { defineRoute } from "@teyik0/furin";
import { Await } from "@teyik0/furin/client";
import { Suspense } from "react";
import { requireAdminUser } from "@/api/lib/protected-admin-page";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { UsersManager } from "@/components/admin/users-manager";
import { apiRequest, getApi } from "@/lib/api-client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .requestLoader(async ({ request }) => {
    const [pendingAccounts, users] = await Promise.all([
      apiRequest(
        (signal) =>
          getApi().api.admin.users.pending.get({
            fetch: { signal },
            headers: request.headers,
          }),
        request.signal
      ),
      apiRequest(
        (signal) =>
          getApi().api.admin.users.get({
            fetch: { signal },
            headers: request.headers,
          }),
        request.signal
      ),
    ]);
    return { pendingAccounts, users };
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
