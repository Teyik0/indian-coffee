import { defineRoute } from "@teyik0/furin";
import { Await, defer } from "@teyik0/furin/client";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/page-shell";
import { AdminPageSkeleton } from "@/components/admin/page-skeleton";
import { UsersManager } from "@/components/admin/users-manager";
import { api } from "@/lib/client";
import { route as rootRoute } from "../root";

export const route = defineRoute()
  .config({ layout: rootRoute, mode: "ssr" })
  .loader(({ request }) => {
    const usersData = (async () => {
      const [sessionResult, pendingResult, usersResult] = await Promise.all([
        api.admin.session.get({
          fetch: { signal: request.signal },
          headers: request.headers,
        }),
        api.admin.users.pending.get({
          fetch: { signal: request.signal },
          headers: request.headers,
        }),
        api.admin.users.get({
          fetch: { signal: request.signal },
          headers: request.headers,
        }),
      ]);
      if (sessionResult.error) {
        throw sessionResult.error;
      }
      if (pendingResult.error) {
        throw pendingResult.error;
      }
      if (usersResult.error) {
        throw usersResult.error;
      }
      return {
        currentUserId: sessionResult.data.user.id,
        pendingAccounts: pendingResult.data,
        users: usersResult.data,
      };
    })();
    return defer({ usersData });
  })
  .head(() => ({
    meta: [
      { title: "Utilisateurs · Administration Indian Coffee" },
      { content: "noindex, nofollow", name: "robots" },
    ],
  }))
  .page(({ usersData }) => (
    <Suspense fallback={<AdminPageSkeleton title="Utilisateurs" />}>
      <Await resolve={usersData}>
        {({ currentUserId, pendingAccounts, users }) => (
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
        )}
      </Await>
    </Suspense>
  ));
